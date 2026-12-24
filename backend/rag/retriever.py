from __future__ import annotations

import json
import re
import time
from functools import lru_cache
from typing import Any, Optional

from sqlalchemy import func, or_, select, text
from sqlalchemy.orm import Session

from backend.db.models import EmbeddingModel, KnowledgeModel, ProductModel
from backend.rag.embedder import EMBEDDING_DIM, MODEL_NAME, embed_texts

# Simple in-memory TTL cache for vector stats (60s)
_VECTOR_STATS_CACHE: dict[str, Any] = {"ts": 0.0, "data": None}
_STATS_TTL_SEC = 60.0


def invalidate_vector_stats_cache() -> None:
    _VECTOR_STATS_CACHE["ts"] = 0.0
    _VECTOR_STATS_CACHE["data"] = None


@lru_cache(maxsize=256)
def _cached_query_embedding(query_text: str) -> tuple[float, ...]:
    vec = embed_texts([query_text], batch_size=1)[0]
    return tuple(vec)


def get_vector_stats(db: Session, force_refresh: bool = False) -> dict[str, Any]:
    """Returns real TiDB embeddings statistics with 60s TTL cache."""
    now = time.monotonic()
    if not force_refresh and _VECTOR_STATS_CACHE["data"] and (now - _VECTOR_STATS_CACHE["ts"] < _STATS_TTL_SEC):
        return _VECTOR_STATS_CACHE["data"]

    t0 = time.perf_counter()
    total_embeddings = db.scalar(select(func.count()).select_from(EmbeddingModel)) or 0
    total_products = db.scalar(select(func.count()).select_from(ProductModel)) or 0
    total_knowledge = db.scalar(select(func.count()).select_from(KnowledgeModel)) or 0

    by_table_rows = db.execute(
        select(EmbeddingModel.source_table, func.count(), func.count(func.distinct(EmbeddingModel.source_id)))
        .group_by(EmbeddingModel.source_table)
    ).all()
    by_table = {
        str(r[0]): {"chunks": int(r[1]), "unique_sources": int(r[2])}
        for r in by_table_rows
    }

    doc_type_rows = db.execute(
        text(
            "SELECT JSON_UNQUOTE(JSON_EXTRACT(metadata, '$.document_type')) AS dtype, COUNT(*) "
            "FROM embeddings WHERE source_table = 'knowledge' "
            "GROUP BY dtype ORDER BY COUNT(*) DESC"
        )
    ).all()
    knowledge_breakdown = [
        {"type": str(r[0] or "other"), "chunks": int(r[1])} for r in doc_type_rows
    ]

    cat_rows = db.execute(
        text(
            "SELECT JSON_UNQUOTE(JSON_EXTRACT(metadata, '$.category')) AS cat, COUNT(*) "
            "FROM embeddings WHERE source_table = 'products' "
            "GROUP BY cat ORDER BY COUNT(*) DESC LIMIT 16"
        )
    ).all()
    product_category_breakdown = [
        {"category": str(r[0] or "Uncategorized"), "chunks": int(r[1])} for r in cat_rows
    ]

    latency_ms = round((time.perf_counter() - t0) * 1000, 1)
    data = {
        "model": MODEL_NAME,
        "dimensions": EMBEDDING_DIM,
        "total_embeddings": int(total_embeddings),
        "products_covered": by_table.get("products", {}).get("unique_sources", 0),
        "products_total": int(total_products),
        "knowledge_covered": by_table.get("knowledge", {}).get("unique_sources", 0),
        "knowledge_total": int(total_knowledge),
        "by_table": by_table,
        "product_category_breakdown": product_category_breakdown,
        "knowledge_breakdown": knowledge_breakdown,
        "stats_query_latency_ms": latency_ms,
    }
    _VECTOR_STATS_CACHE["ts"] = now
    _VECTOR_STATS_CACHE["data"] = data
    return data


def _tokenize(text_str: str) -> set[str]:
    return {t for t in re.findall(r"[a-z0-9]+", (text_str or "").lower()) if len(t) >= 2}


def _rerank_score(
    query: str,
    item: dict[str, Any],
    semantic_sim: float,
    keyword_sim: float,
) -> float:
    """Lightweight multi-signal reranker combining semantic, lexical, rating, and stock."""
    q_tokens = _tokenize(query)
    title_tokens = _tokenize(item.get("title") or "")
    chunk_tokens = _tokenize(item.get("chunk_text") or "")

    title_overlap = len(q_tokens & title_tokens) / max(1, len(q_tokens))
    body_overlap = len(q_tokens & chunk_tokens) / max(1, len(q_tokens))

    score = 0.60 * semantic_sim + 0.20 * keyword_sim + 0.14 * title_overlap + 0.06 * body_overlap
    if item.get("source_table") == "products":
        if item.get("in_stock") is True:
            score += 0.02
        rating = item.get("rating")
        if isinstance(rating, (int, float)) and rating > 0:
            score += min(0.03, (rating / 5.0) * 0.03)
    return round(min(1.0, score), 4)


def hybrid_search(
    db: Session,
    query: str,
    *,
    mode: str = "hybrid",  # semantic | sql | hybrid
    rerank: bool = True,
    source_table: Optional[str] = None,  # products | knowledge | None
    category: Optional[str] = None,
    doc_type: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    in_stock: Optional[bool] = None,
    min_rating: Optional[float] = None,
    limit: int = 10,
) -> dict[str, Any]:
    """Executes SQL filtering, TiDB VEC_COSINE_DISTANCE vector search, hybrid RRF, and optional reranking."""
    t_start = time.perf_counter()
    query = (query or "").strip()
    if not query:
        return {"query": "", "mode": mode, "rerank": rerank, "total": 0, "results": [], "timings_ms": {}}

    embed_ms = 0.0
    vector_ms = 0.0
    sql_ms = 0.0
    rerank_ms = 0.0

    # 1. Build shared SQL filter conditions on embeddings.metadata for vector search
    vec_filters = ["e.embedding IS NOT NULL"]
    vec_params: dict[str, Any] = {"top_k": max(limit * 3, 25)}

    if source_table in ("products", "knowledge"):
        vec_filters.append("e.source_table = :source_table")
        vec_params["source_table"] = source_table
    if category and category.lower() != "all":
        vec_filters.append("JSON_UNQUOTE(JSON_EXTRACT(e.metadata, '$.category')) = :category")
        vec_params["category"] = category
    if doc_type and doc_type.lower() != "all":
        vec_filters.append("JSON_UNQUOTE(JSON_EXTRACT(e.metadata, '$.document_type')) = :doc_type")
        vec_params["doc_type"] = doc_type
    if min_price is not None:
        vec_filters.append("CAST(JSON_EXTRACT(e.metadata, '$.price') AS DECIMAL(10,2)) >= :min_price")
        vec_params["min_price"] = min_price
    if max_price is not None:
        vec_filters.append("CAST(JSON_EXTRACT(e.metadata, '$.price') AS DECIMAL(10,2)) <= :max_price")
        vec_params["max_price"] = max_price
    if in_stock is not None:
        vec_filters.append("JSON_EXTRACT(e.metadata, '$.in_stock') = :in_stock")
        vec_params["in_stock"] = in_stock
    if min_rating is not None:
        vec_filters.append("CAST(JSON_EXTRACT(e.metadata, '$.rating') AS DECIMAL(4,2)) >= :min_rating")
        vec_params["min_rating"] = min_rating

    candidates: dict[str, dict[str, Any]] = {}

    # 2. Semantic Vector Search via TiDB VEC_COSINE_DISTANCE
    if mode in ("semantic", "hybrid"):
        te = time.perf_counter()
        q_vec = list(_cached_query_embedding(query))
        embed_ms = round((time.perf_counter() - te) * 1000, 1)

        tv = time.perf_counter()
        vec_params["qvec"] = json.dumps(q_vec)
        where_sql = " AND ".join(vec_filters)
        sql_vec = text(
            f"SELECT e.embedding_id, e.source_table, e.source_id, e.chunk_index, e.chunk_text, "
            f"e.metadata, VEC_COSINE_DISTANCE(e.embedding, :qvec) AS dist "
            f"FROM embeddings e WHERE {where_sql} "
            f"ORDER BY dist ASC LIMIT :top_k"
        )
        rows = db.execute(sql_vec, vec_params).all()
        vector_ms = round((time.perf_counter() - tv) * 1000, 1)

        for rank_idx, r in enumerate(rows):
            meta = r[5] if isinstance(r[5], dict) else (json.loads(r[5]) if r[5] else {})
            dist = float(r[6]) if r[6] is not None else 1.0
            sim = round(max(0.0, min(1.0, 1.0 - dist)), 4)
            key = f"{r[1]}:{r[2]}"
            existing = candidates.get(key)
            if not existing or sim > existing["semantic_score"]:
                candidates[key] = {
                    "embedding_id": r[0],
                    "source_table": r[1],
                    "source_id": r[2],
                    "chunk_index": r[3],
                    "title": meta.get("name") or meta.get("title") or r[2],
                    "category": meta.get("category"),
                    "document_type": meta.get("document_type"),
                    "price": meta.get("price"),
                    "original_price": meta.get("original_price"),
                    "rating": meta.get("rating"),
                    "in_stock": meta.get("in_stock"),
                    "colors": meta.get("colors", []),
                    "source_url": meta.get("source_url"),
                    "image_url": meta.get("image_url"),
                    "chunk_text": r[4],
                    "semantic_score": sim,
                    "keyword_score": 0.0,
                    "vec_rank": rank_idx + 1,
                    "sql_rank": None,
                }

    # 3. SQL Filtered Keyword Search (for mode == "sql" or "hybrid")
    if mode in ("sql", "hybrid"):
        ts = time.perf_counter()
        q_tokens = sorted(_tokenize(query), key=len, reverse=True)[:5]
        sql_rank_counter = 0

        if source_table in (None, "products"):
            p_stmt = select(ProductModel)
            if category and category.lower() != "all":
                p_stmt = p_stmt.where(ProductModel.category == category)
            if min_price is not None:
                p_stmt = p_stmt.where(ProductModel.price >= min_price)
            if max_price is not None:
                p_stmt = p_stmt.where(ProductModel.price <= max_price)
            if in_stock is not None:
                p_stmt = p_stmt.where(ProductModel.in_stock == in_stock)
            if min_rating is not None:
                p_stmt = p_stmt.where(ProductModel.rating >= min_rating)
            if q_tokens:
                tok_clauses = [
                    or_(
                        ProductModel.name.ilike(f"%{tok}%"),
                        ProductModel.category.ilike(f"%{tok}%"),
                        ProductModel.description.ilike(f"%{tok}%"),
                    )
                    for tok in q_tokens[:3]
                ]
                p_stmt = p_stmt.where(or_(*tok_clauses))
            p_stmt = p_stmt.limit(max(limit * 2, 20))
            for p in db.scalars(p_stmt).all():
                sql_rank_counter += 1
                key = f"products:{p.product_id}"
                overlap = len(q_tokens and (_tokenize(f"{p.name} {p.category} {p.description}") & set(q_tokens))) / max(1, len(q_tokens))
                kw_score = round(min(1.0, overlap), 4)
                if key in candidates:
                    candidates[key]["keyword_score"] = kw_score
                    candidates[key]["sql_rank"] = sql_rank_counter
                else:
                    candidates[key] = {
                        "embedding_id": f"products:{p.product_id}:0",
                        "source_table": "products",
                        "source_id": p.product_id,
                        "chunk_index": 0,
                        "title": p.name,
                        "category": p.category,
                        "document_type": None,
                        "price": p.price,
                        "original_price": p.original_price,
                        "rating": p.rating,
                        "in_stock": p.in_stock,
                        "colors": [],
                        "source_url": p.product_url or p.source_url,
                        "image_url": p.local_image_path or p.image_url,
                        "chunk_text": (p.description or "")[:500],
                        "semantic_score": 0.0,
                        "keyword_score": kw_score,
                        "vec_rank": None,
                        "sql_rank": sql_rank_counter,
                    }

        if source_table in (None, "knowledge") and min_price is None and max_price is None:
            k_stmt = select(KnowledgeModel)
            if doc_type and doc_type.lower() != "all":
                k_stmt = k_stmt.where(KnowledgeModel.document_type == doc_type)
            if category and category.lower() != "all":
                k_stmt = k_stmt.where(KnowledgeModel.category == category)
            if q_tokens:
                tok_clauses = [
                    or_(
                        KnowledgeModel.title.ilike(f"%{tok}%"),
                        KnowledgeModel.content.ilike(f"%{tok}%"),
                    )
                    for tok in q_tokens[:3]
                ]
                k_stmt = k_stmt.where(or_(*tok_clauses))
            k_stmt = k_stmt.limit(max(limit * 2, 20))
            for k in db.scalars(k_stmt).all():
                sql_rank_counter += 1
                key = f"knowledge:{k.document_id}"
                overlap = len(_tokenize(f"{k.title} {k.content}") & set(q_tokens)) / max(1, len(q_tokens))
                kw_score = round(min(1.0, overlap), 4)
                if key in candidates:
                    candidates[key]["keyword_score"] = kw_score
                    candidates[key]["sql_rank"] = sql_rank_counter
                else:
                    candidates[key] = {
                        "embedding_id": f"knowledge:{k.document_id}:0",
                        "source_table": "knowledge",
                        "source_id": k.document_id,
                        "chunk_index": 0,
                        "title": k.title,
                        "category": k.category,
                        "document_type": k.document_type,
                        "price": None,
                        "original_price": None,
                        "rating": None,
                        "in_stock": None,
                        "colors": [],
                        "source_url": k.source_url,
                        "image_url": None,
                        "chunk_text": (k.content or "")[:500],
                        "semantic_score": 0.0,
                        "keyword_score": kw_score,
                        "vec_rank": None,
                        "sql_rank": sql_rank_counter,
                    }

        sql_ms = round((time.perf_counter() - ts) * 1000, 1)

    # 4. Hybrid RRF Fusion + Optional Reranking
    tr = time.perf_counter()
    results = list(candidates.values())
    for item in results:
        rrf = 0.0
        if item["vec_rank"] is not None:
            rrf += 1.0 / (60.0 + item["vec_rank"])
        if item["sql_rank"] is not None:
            rrf += 0.6 / (60.0 + item["sql_rank"])
        item["hybrid_score"] = round(rrf * 60.0, 4)
        item["rerank_score"] = (
            _rerank_score(query, item, item["semantic_score"], item["keyword_score"])
            if rerank
            else round(item["semantic_score"] if mode == "semantic" else item["hybrid_score"], 4)
        )
        matched_via = []
        if item["vec_rank"] is not None:
            matched_via.append("vector")
        if item["sql_rank"] is not None:
            matched_via.append("sql")
        item["matched_via"] = "+".join(matched_via) or mode

    if rerank:
        results.sort(key=lambda x: (x["rerank_score"], x["semantic_score"]), reverse=True)
    elif mode == "semantic":
        results.sort(key=lambda x: x["semantic_score"], reverse=True)
    elif mode == "sql":
        results.sort(key=lambda x: x["keyword_score"], reverse=True)
    else:
        results.sort(key=lambda x: (x["hybrid_score"], x["semantic_score"]), reverse=True)

    rerank_ms = round((time.perf_counter() - tr) * 1000, 1)
    total_ms = round((time.perf_counter() - t_start) * 1000, 1)

    return {
        "query": query,
        "mode": mode,
        "rerank": rerank,
        "total": len(results),
        "results": results[:limit],
        "timings_ms": {
            "embed_ms": embed_ms,
            "tidb_vector_ms": vector_ms,
            "sql_ms": sql_ms,
            "rerank_ms": rerank_ms,
            "total_ms": total_ms,
        },
    }


EVAL_BENCHMARK_QUERIES = [
    {
        "query": "Best boAt wireless headphones under 1500",
        "source_table": "products",
        "category": "Headphones",
        "max_price": 1500,
        "expected_terms": ["rockerz", "headphone"],
    },
    {
        "query": "True wireless earbuds with active noise cancellation ANC",
        "source_table": "products",
        "category": "True Wireless Earbuds",
        "expected_terms": ["anc", "airdopes", "nirvana"],
    },
    {
        "query": "Smartwatch with Bluetooth calling and AMOLED display",
        "source_table": "products",
        "category": "Smart Watches",
        "expected_terms": ["watch", "calling", "amoled"],
    },
    {
        "query": "How do I claim my boAt product warranty?",
        "source_table": "knowledge",
        "expected_terms": ["warranty", "claim", "invoice"],
    },
    {
        "query": "boAt customer care phone number and support hours",
        "source_table": "knowledge",
        "expected_terms": ["support", "customer", "care", "boat"],
    },
    {
        "query": "Return and replacement policy for damaged product",
        "source_table": "knowledge",
        "expected_terms": ["return", "replacement", "refund"],
    },
    {
        "query": "Authorized boAt service centre address",
        "source_table": "knowledge",
        "expected_terms": ["service", "centre", "center"],
    },
    {
        "query": "Soundbar for home theatre with Dolby Audio",
        "source_table": "products",
        "category": "Soundbars",
        "expected_terms": ["aavante", "soundbar"],
    },
]


def _eval_single_mode(db: Session, mode: str) -> dict[str, Any]:
    cases = []
    hits = 0
    recall_sum = 0.0
    mrr_sum = 0.0
    rel_sum = 0.0
    latencies = []

    for spec in EVAL_BENCHMARK_QUERIES:
        res = hybrid_search(
            db,
            spec["query"],
            mode=mode,
            rerank=(mode == "hybrid"),
            source_table=spec.get("source_table"),
            category=spec.get("category"),
            max_price=spec.get("max_price"),
            limit=5,
        )
        latencies.append(res["timings_ms"]["total_ms"])
        expected = spec["expected_terms"]
        first_rank = None
        matched_rows = 0
        for idx, item in enumerate(res["results"], start=1):
            blob = f"{item.get('title', '')} {item.get('chunk_text', '')}".lower()
            if any(term in blob for term in expected):
                matched_rows += 1
                if first_rank is None:
                    first_rank = idx
        is_hit = first_rank is not None
        if is_hit:
            hits += 1
            mrr_sum += 1.0 / first_rank
        recall_sum += matched_rows / max(1, len(res["results"])) if res["results"] else 0.0
        top_score = (
            float(res["results"][0].get("rerank_score") or res["results"][0].get("semantic_score") or res["results"][0].get("keyword_score") or 0.0)
            if res["results"]
            else 0.0
        )
        rel_sum += top_score
        cases.append(
            {
                "query": spec["query"],
                "hit": is_hit,
                "first_relevant_rank": first_rank,
                "relevant_in_top5": matched_rows,
                "top_result": res["results"][0]["title"] if res["results"] else None,
                "top_score": round(top_score, 4),
                "latency_ms": res["timings_ms"]["total_ms"],
            }
        )

    total = len(EVAL_BENCHMARK_QUERIES)
    return {
        "mode": mode,
        "total_queries": total,
        "hit_at_5": round((hits / total) * 100, 1) if total else 0.0,
        "recall_at_5": round((recall_sum / total) * 100, 1) if total else 0.0,
        "mrr": round(mrr_sum / total, 4) if total else 0.0,
        "avg_relevance": round(rel_sum / total, 4) if total else 0.0,
        "avg_latency_ms": round(sum(latencies) / len(latencies), 1) if latencies else 0.0,
        "cases": cases,
    }


def evaluate_retrieval(db: Session) -> dict[str, Any]:
    """Evaluates SQL-only, semantic-only, and Hybrid RAG across verified benchmark queries."""
    sql_eval = _eval_single_mode(db, "sql")
    sem_eval = _eval_single_mode(db, "semantic")
    hyb_eval = _eval_single_mode(db, "hybrid")
    return {
        "total_queries": hyb_eval["total_queries"],
        "hit_at_5": hyb_eval["hit_at_5"],
        "recall_at_5": hyb_eval["recall_at_5"],
        "mrr": hyb_eval["mrr"],
        "avg_relevance": hyb_eval["avg_relevance"],
        "avg_latency_ms": hyb_eval["avg_latency_ms"],
        "cases": hyb_eval["cases"],
        "modes": {
            "sql": {k: v for k, v in sql_eval.items() if k != "cases"},
            "semantic": {k: v for k, v in sem_eval.items() if k != "cases"},
            "hybrid": {k: v for k, v in hyb_eval.items() if k != "cases"},
        },
    }
