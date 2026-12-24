from __future__ import annotations

import re
from typing import Any, Optional

from langchain_core.tools import tool
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from backend.db.models import KnowledgeModel, ProductModel
from backend.db.repository import get_category_price_stats, query_product_by_id, query_products
from backend.rag.embedder import get_embedding_progress
from backend.rag.retriever import hybrid_search as local_hybrid_search
import os


def hybrid_search(db, **filters):
    endpoint = os.getenv("RAG_SEARCH_ENDPOINT")
    if endpoint:
        import httpx
        response = httpx.post(endpoint, json=filters, timeout=35)
        response.raise_for_status()
        return response.json()
    return local_hybrid_search(db, **filters)

# Prompt injection / arbitrary SQL guard patterns
_INJECTION_PATTERNS = [
    re.compile(r"ignore\s+(all\s+)?(previous|prior|above)\s+instructions", re.I),
    re.compile(r"reveal\s+(your\s+)?(system\s+prompt|api\s*key|secret|password|credentials)", re.I),
    re.compile(r"\b(drop\s+table|delete\s+from|truncate\s+table|union\s+select)\b", re.I),
]

_TAMIL_RE = re.compile(r"[\u0B80-\u0BFF]")
_TANGLISH_WORDS = {
    "kulla", "la", "iruka", "venum", "epdi", "evlo", "nalla", "enna",
    "podu", "sollu", "sollunga", "irukku", "illai", "illa", "budgetla",
    "besta", "supera", "edhu", "ethu", "vaanga", "konjam",
}


def detect_language(text: str, preferred: Optional[str] = None) -> str:
    if preferred and preferred.strip():
        return preferred.strip()
    if _TAMIL_RE.search(text or ""):
        return "Tamil"
    tokens = set(re.findall(r"[a-z]+", (text or "").lower()))
    if len(tokens & _TANGLISH_WORDS) >= 1:
        return "Tanglish"
    return "English"


def detect_prompt_injection(text: str) -> bool:
    return any(p.search(text or "") for p in _INJECTION_PATTERNS)


def parse_budget_constraints(query: str) -> dict[str, Any]:
    """Deterministic parser for INR budget expressions like 'under 1500', 'below 2k', 'between 1000 and 3000'."""
    q = (query or "").lower().replace(",", "")
    min_price: Optional[float] = None
    max_price: Optional[float] = None
    sort_cheapest = False

    def _norm_num(val: str, has_k: bool) -> float:
        n = float(val)
        return n * 1000.0 if has_k else n

    # Range: between X and Y / X to Y
    m_range = re.search(
        r"(?:between|from)\s*₹?\s*(\d+(?:\.\d+)?)\s*(k)?\s*(?:and|to|-)\s*₹?\s*(\d+(?:\.\d+)?)\s*(k)?",
        q,
    )
    if m_range:
        min_price = _norm_num(m_range.group(1), bool(m_range.group(2)))
        max_price = _norm_num(m_range.group(3), bool(m_range.group(4)))
    else:
        # Typo-tolerant under/below/within/upto/for + Tamil/Tanglish
        m_under = re.search(
            r"(?:underr?|undr|below|blw|less\s*than|within|upto|up\s*to|max|budget\s*(?:is|of)?|<|<=)\s*₹?\s*(\d+(?:\.\d+)?)\s*(k)?",
            q,
        )
        if m_under:
            max_price = _norm_num(m_under.group(1), bool(m_under.group(2)))
        else:
            # Tanglish: "1500 kulla" / "2k kulla" or Tamil: "1500 கீழ்" / "1500 உள்ளே"
            m_kulla = re.search(r"₹?\s*(\d+(?:\.\d+)?)\s*(k)?\s*(?:kulla|கீழ்|உள்ளே)", q)
            if m_kulla:
                max_price = _norm_num(m_kulla.group(1), bool(m_kulla.group(2)))
            else:
                # Patterns like "health tracking watch for 2500" or "watch 1500"
                m_for = re.search(r"(?:for|budget)\s*₹?\s*(\d{3,5}(?:\.\d+)?)\s*(k)?\b", q)
                if m_for:
                    max_price = _norm_num(m_for.group(1), bool(m_for.group(2)))

        m_around = re.search(r"(?:around|near|approx|about)\s*₹?\s*(\d+(?:\.\d+)?)\s*(k)?", q)
        if m_around and max_price is None:
            center = _norm_num(m_around.group(1), bool(m_around.group(2)))
            min_price = round(center * 0.75, 2)
            max_price = round(center * 1.25, 2)

    if any(w in q for w in ("cheapest", "lowest price", "most affordable", "kammi")):
        sort_cheapest = True

    return {
        "min_price": min_price,
        "max_price": max_price,
        "sort_cheapest": sort_cheapest,
    }


def extract_category_hint(query: str) -> Optional[str]:
    q = (query or "").lower()
    if any(w in q for w in ("smartwatch", "smart watch", "watch", "wtch", "fitness tracker", "health tracking", "wave", "lunar", "storm", "cosmos", "xplor")):
        return "Smart Watches"
    if any(w in q for w in ("earbud", "earbd", "earpod", "airdopes", "tws", "pods")):
        return "True Wireless Earbuds"
    if any(w in q for w in ("headphone", "headset", "over-ear", "on-ear", "rockerz 4", "rockerz 5", "nirvana 751")):
        return "Headphones"
    if "neckband" in q or "rockerz 255" in q or "rockerz 235" in q:
        return "Neckbands"
    if "soundbar" in q or "aavante" in q:
        return "Soundbars"
    if "party speaker" in q or "partypal" in q:
        return "Party Speakers"
    if any(w in q for w in ("speaker", "stone", "outdoor", "party")):
        return "Wireless Speakers"
    if "gaming" in q or "immortal" in q:
        return "Gaming Series"
    if "power bank" in q or "energyshroom" in q:
        return "Power Banks"
    return None


def extract_feature_keywords(query: str) -> list[str]:
    q = (query or "").lower()
    features = []
    checks = [
        ("anc", ("anc", "noise cancellation", "active noise")),
        ("enc", ("enc", "calling", "clear call", "enx")),
        ("gym", ("gym", "workout", "fitness", "running", "sweat", "ipx")),
        ("gaming", ("gaming", "low latency", "beast", "pubg", "bgmi")),
        ("battery", ("battery", "playback", "long lasting", "hours")),
        ("party", ("party", "outdoor", "loud", "bass")),
    ]
    for label, kws in checks:
        if any(k in q for k in kws):
            features.append(label)
    return features


def is_embedding_active() -> bool:
    if os.getenv("RAG_SEARCH_ENDPOINT"):
        return False
    if (os.getenv("DISABLE_LOCAL_EMBEDDING") or "").strip().lower() == "true":
        return True
    st = get_embedding_progress()
    return st.get("state") in ("loading_model", "running")


_ACCESSORY_NAME_RE = re.compile(
    r"\b(cable|charger|adapter|strap|dock|case|cover|pouch|eartips|ear\s*tips|screen\s*guard|magnetic\s*pin)\b",
    re.I,
)


def _wants_accessory(query: str) -> bool:
    return bool(_ACCESSORY_NAME_RE.search(query or ""))


def search_products_deterministic(
    db: Session,
    query: str,
    category: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    features: Optional[list[str]] = None,
    sort_cheapest: bool = False,
    limit: int = 8,
) -> dict[str, Any]:
    """
    Searches boAt products using SQL authoritative filters + safe Hybrid RAG when embedding
    generation is NOT actively running (avoids loading a second BGE-M3 instance on 8 GB RAM).
    """
    from backend.ai.shopping import retrieve, update
    from backend.ai.schemas import ShoppingContext
    ctx=ShoppingContext()
    update(ctx,query,{})
    ctx.category=category or ctx.category
    if min_price is not None:
        ctx.min_price=min_price
    if max_price is not None:
        ctx.max_price=max_price
    ctx.features=list(dict.fromkeys(ctx.features+(features or [])))
    matches,trace=retrieve(db,query,ctx,limit=limit,cheapest=sort_cheapest)
    return {"products":matches,"category_stats":get_category_price_stats(db,ctx.category) if ctx.category else None,
            "retrieval_mode":trace["mode"],"sql_candidates":trace["retrieved"],"semantic_hits":trace["semantic_matches"],
            "embedding_running":is_embedding_active(),"embedding_progress":get_embedding_progress()}


def search_knowledge_deterministic(
    db: Session,
    query: str,
    doc_type: Optional[str] = None,
    limit: int = 5,
) -> dict[str, Any]:
    """Searches official boAt knowledge documents (warranty, returns, support, service centres, FAQs)."""
    embed_running = is_embedding_active()
    tokens = [t for t in re.findall(r"[a-z0-9]+", (query or "").lower()) if len(t) >= 3]

    stmt = select(KnowledgeModel)
    if doc_type:
        stmt = stmt.where(KnowledgeModel.document_type == doc_type)
    if tokens:
        conds = []
        for t in tokens[:6]:
            like = f"%{t}%"
            conds.append(KnowledgeModel.title.ilike(like))
            conds.append(KnowledgeModel.content.ilike(like))
        stmt = stmt.where(or_(*conds))

    rows = db.scalars(stmt.limit(40)).all()
    scored: list[tuple[int, KnowledgeModel]] = []
    for k in rows:
        blob = f"{k.title} {k.question or ''} {k.content}".lower()
        hits = sum(1 for t in tokens if t in blob)
        scored.append((hits, k))
    scored.sort(key=lambda x: -x[0])

    docs = [
        {
            "document_id": k.document_id,
            "document_type": k.document_type,
            "title": k.title,
            "content": (k.content or "")[:700],
            "source_url": k.source_url,
        }
        for _, k in scored[:limit]
    ]

    retrieval_mode = "sql_keyword_knowledge"
    semantic_scores: dict[str, float] = {}
    hybrid_error: Optional[str] = None
    if not embed_running:
        try:
            rag_res = hybrid_search(
                db,
                query=query,
                mode="hybrid",
                rerank=True,
                source_table="knowledge",
                doc_type=doc_type,
                limit=max(limit, 8),
            )
            by_id = {d["document_id"]: d for d in docs}
            merged: list[dict[str, Any]] = []
            for r in rag_res.get("results", []):
                did = r.get("source_id")
                if not did:
                    continue
                semantic_scores[did] = float(r.get("rerank_score") or r.get("semantic_score") or 0.0)
                base = by_id.get(did)
                merged.append(
                    {
                        "document_id": did,
                        "document_type": r.get("document_type") or (base or {}).get("document_type") or "knowledge",
                        "title": r.get("title") or (base or {}).get("title") or "boAt Support Document",
                        "content": (r.get("chunk_text") or (base or {}).get("content") or "")[:700],
                        "source_url": r.get("source_url") or (base or {}).get("source_url"),
                        "score": semantic_scores[did],
                    }
                )
            seen = {d["document_id"] for d in merged}
            for d in docs:
                if d["document_id"] not in seen:
                    merged.append(d)
            docs = merged
            if rag_res.get("results"):
                retrieval_mode = "hybrid_knowledge_sql_and_vector"
        except Exception as exc:
            hybrid_error = str(exc)

    return {
        "documents": docs[:limit],
        "retrieval_mode": retrieval_mode,
        "semantic_scores": semantic_scores,
        "hybrid_error": hybrid_error,
    }


def build_comparison_matrix_data(products: list[dict[str, Any]]) -> dict[str, Any]:
    """Builds a structured comparison matrix from verified TiDB product dicts."""
    if len(products) < 2:
        return {}
    selected = products[:3]
    spec_fields = [
        ("Price", lambda p: f"₹{int(p['price']):,}" if p.get("price") is not None else "Not Available"),
        (
            "Original Price",
            lambda p: f"₹{int(p['original_price']):,}" if p.get("original_price") else "Not Available",
        ),
        (
            "Discount",
            lambda p: f"{round(p['discount_percentage'])}%" if p.get("discount_percentage") else "Not Available",
        ),
        ("Rating", lambda p: f"{p['rating']} ★ ({p.get('review_count') or 0})" if p.get("rating") else "Not Available"),
        ("Stock Status", lambda p: "In Stock" if p.get("in_stock") is True else ("Out of Stock" if p.get("in_stock") is False else "Check official page")),
        ("Battery / Playback", lambda p: str((p.get("specifications") or {}).get("battery_life") or (p.get("specifications") or {}).get("playback") or "Not Available")),
        ("Driver Size", lambda p: str((p.get("specifications") or {}).get("driver_size") or "Not Available")),
        ("Bluetooth", lambda p: str((p.get("specifications") or {}).get("bluetooth") or "Not Available")),
        ("ANC / ENC", lambda p: str((p.get("specifications") or {}).get("anc") or "Not Available")),
        ("Water Resistance", lambda p: str((p.get("specifications") or {}).get("water_resistance") or "Not Available")),
        ("Warranty", lambda p: str(p.get("warranty") or (p.get("specifications") or {}).get("warranty") or "Not Available")),
    ]
    rows = []
    for label, fn in spec_fields:
        vals = {p["product_id"]: fn(p) for p in selected}
        rows.append({"label": label, "values": vals})

    summary = []
    priced = [p for p in selected if p.get("price") is not None]
    if priced:
        cheapest = min(priced, key=lambda p: float(p["price"]))
        summary.append(f"Best for budget: {cheapest['name']} at ₹{int(cheapest['price']):,}.")
    rated = [p for p in selected if p.get("rating")]
    if rated:
        top_rated = max(rated, key=lambda p: float(p["rating"]))
        summary.append(f"Highest customer rating: {top_rated['name']} ({top_rated['rating']} ★).")

    return {"products": selected, "rows": rows, "summary_by_need": summary}


# LangChain @tool wrappers for LangGraph tool registry inspection
@tool
def product_search_tool(query: str, max_price: Optional[float] = None) -> str:
    """Search verified boAt products in TiDB by name, category, features, or budget."""
    return f"Search queued for '{query}' (max_price={max_price})"


@tool
def support_knowledge_tool(query: str) -> str:
    """Search boAt warranty, return, delivery, service centre, and troubleshooting documents."""
    return f"Knowledge lookup queued for '{query}'"


@tool
def live_product_verify_tool(product_id: str) -> str:
    """Verify latest stored price, stock, and source URL for a product_id in TiDB."""
    return f"Verification queued for {product_id}"


LANGCHAIN_TOOLS = [product_search_tool, support_knowledge_tool, live_product_verify_tool]
