from __future__ import annotations

import json
import threading
import time
from datetime import datetime, timezone
from typing import Any, Callable, Optional

from sqlalchemy import select, text
from sqlalchemy.dialects.mysql import insert as mysql_insert

from backend.db.database import SessionLocal, is_tidb_configured
from backend.db.models import EmbeddingModel, KnowledgeModel, ProductModel, VariantModel
from backend.rag.chunking import TextChunk, build_knowledge_chunks, build_product_chunks

MODEL_NAME = "BAAI/bge-m3"
EMBEDDING_DIM = 1024

_MODEL_LOCK = threading.Lock()
_MODEL_INSTANCE: Any = None

EMBEDDING_STATE: dict[str, Any] = {
    "state": "idle",  # idle | loading_model | running | completed | paused | error
    "model": MODEL_NAME,
    "dimensions": EMBEDDING_DIM,
    "total_chunks": 0,
    "processed_chunks": 0,
    "skipped_chunks": 0,
    "failed_chunks": 0,
    "products_total": 0,
    "knowledge_total": 0,
    "products_chunks": 0,
    "knowledge_chunks": 0,
    "elapsed_seconds": 0.0,
    "chunks_per_sec": 0.0,
    "started_at": None,
    "finished_at": None,
    "last_error": None,
}
_STOP_FLAG = threading.Event()
_JOB_LOCK = threading.Lock()


def get_bge_m3_model() -> Any:
    """Lazy-loads BAAI/bge-m3 once and reuses it across requests and batches."""
    import os

    provider = (os.getenv("EMBEDDING_PROVIDER") or "local").strip().lower()
    if provider == "cloudflare":
        raise RuntimeError("Local BGE-M3 loading is disabled when EMBEDDING_PROVIDER=cloudflare.")
    global _MODEL_INSTANCE
    if _MODEL_INSTANCE is not None:
        return _MODEL_INSTANCE
    with _MODEL_LOCK:
        if _MODEL_INSTANCE is not None:
            return _MODEL_INSTANCE
        import os
        import torch
        from sentence_transformers import SentenceTransformer

        device = "cuda" if torch.cuda.is_available() else "cpu"
        if device == "cpu":
            # Benchmarked optimal for Intel i5-1155G7 (4C/8T): 6 threads avoids OS/DB contention (4.36 chunks/s)
            torch.set_num_threads(min(6, os.cpu_count() or 6))
        _MODEL_INSTANCE = SentenceTransformer(MODEL_NAME, device=device, local_files_only=True)
        # Dynamic padding up to 384 tokens covers <=1200-char chunks without 8192-token overhead
        _MODEL_INSTANCE.max_seq_length = 384
        return _MODEL_INSTANCE


def _l2_normalize(vec: list[float]) -> list[float]:
    import math

    norm = math.sqrt(sum(x * x for x in vec))
    if norm <= 0:
        return vec
    return [x / norm for x in vec]


def _embed_via_hf_inference(texts: list[str], token: str) -> list[list[float]]:
    """Remote BAAI/bge-m3 1024-dim inference via Hugging Face Router (keeps backend RAM < 250 MB)."""
    import httpx

    url = f"https://router.huggingface.co/hf-inference/models/{MODEL_NAME}/pipeline/feature-extraction"
    resp = httpx.post(
        url,
        headers={"Authorization": f"Bearer {token}"},
        json={"inputs": texts},
        timeout=15.0,
    )
    resp.raise_for_status()
    data = resp.json()
    vectors: list[list[float]] = []
    for row in data:
        # Handle either [1024] or [seq_len, 1024] (mean-pool if token-level)
        if row and isinstance(row[0], list):
            dim = len(row[0])
            pooled = [sum(tok[d] for tok in row) / len(row) for d in range(dim)]
            vec = _l2_normalize([float(v) for v in pooled])
        else:
            vec = _l2_normalize([float(v) for v in row])
        if len(vec) != EMBEDDING_DIM:
            raise ValueError(f"Expected {EMBEDDING_DIM}-dim vector, got {len(vec)}")
        vectors.append(vec)
    return vectors


def _embed_via_cloudflare(texts: list[str], account_id: str, token: str) -> list[list[float]]:
    """Remote BAAI/bge-m3 1024-dim inference via Cloudflare Workers AI (keeps backend RAM < 220 MB)."""
    import httpx

    url = f"https://api.cloudflare.com/client/v4/accounts/{account_id}/ai/run/@cf/baai/bge-m3"
    resp = httpx.post(
        url,
        headers={"Authorization": f"Bearer {token}"},
        json={"text": texts},
        timeout=15.0,
    )
    resp.raise_for_status()
    payload = resp.json()
    rows = (payload.get("result") or {}).get("data") or []
    vectors: list[list[float]] = []
    for row in rows:
        vec = _l2_normalize([float(v) for v in row])
        if len(vec) != EMBEDDING_DIM:
            raise ValueError(f"Expected {EMBEDDING_DIM}-dim vector, got {len(vec)}")
        vectors.append(vec)
    if len(vectors) != len(texts):
        raise ValueError(f"Expected {len(texts)} vectors, got {len(vectors)}")
    return vectors


def embed_texts(texts: list[str], batch_size: int = 32) -> list[list[float]]:
    """Encodes texts into normalized 1024-dimensional BGE-M3 vectors."""
    if not texts:
        return []
    import os

    provider = (os.getenv("EMBEDDING_PROVIDER") or "local").strip().lower()
    cf_account = (os.getenv("CLOUDFLARE_ACCOUNT_ID") or "").strip()
    cf_token = (os.getenv("CLOUDFLARE_API_TOKEN") or "").strip()
    if provider == "cloudflare" and cf_account and cf_token:
        return _embed_via_cloudflare(texts, cf_account, cf_token)

    hf_token = (os.getenv("HF_API_TOKEN") or "").strip()
    if provider == "hf_inference" and hf_token:
        return _embed_via_hf_inference(texts, hf_token)

    model = get_bge_m3_model()
    vectors = model.encode(
        texts,
        batch_size=batch_size,
        normalize_embeddings=True,
        show_progress_bar=False,
    )
    return [v.tolist() for v in vectors]


def request_stop_embedding() -> None:
    _STOP_FLAG.set()


def get_embedding_progress() -> dict[str, Any]:
    return dict(EMBEDDING_STATE)


def _fetch_existing_hashes(db) -> dict[str, str]:
    rows = db.execute(
        text(
            "SELECT embedding_id, JSON_UNQUOTE(JSON_EXTRACT(metadata, '$.content_hash')) "
            "FROM embeddings "
            "WHERE embedding IS NOT NULL AND VEC_DIMS(embedding) = 1024"
        )
    ).all()
    return {str(r[0]): str(r[1] or "") for r in rows}


def _upsert_embedding_batch(db, chunks: list[TextChunk], vectors: list[list[float]], *, commit: bool = True) -> None:
    now_iso = datetime.now(timezone.utc).isoformat()
    payload = []
    for chunk, vec in zip(chunks, vectors):
        payload.append(
            {
                "embedding_id": chunk.embedding_id,
                "source_table": chunk.source_table,
                "source_id": chunk.source_id,
                "chunk_index": chunk.chunk_index,
                "chunk_text": chunk.chunk_text,
                "embedding_model": MODEL_NAME,
                "embedding": json.dumps(vec),
                "metadata": chunk.metadata,
                "created_at": now_iso,
            }
        )

    stmt = mysql_insert(EmbeddingModel.__table__).values(payload)
    stmt = stmt.on_duplicate_key_update(
        source_table=stmt.inserted.source_table,
        source_id=stmt.inserted.source_id,
        chunk_index=stmt.inserted.chunk_index,
        chunk_text=stmt.inserted.chunk_text,
        embedding_model=stmt.inserted.embedding_model,
        embedding=stmt.inserted.embedding,
        metadata=stmt.inserted.metadata,
        created_at=stmt.inserted.created_at,
    )
    db.execute(stmt)
    if commit:
        db.commit()


def run_embedding_pipeline(
    batch_size: int = 16,
    source_filter: Optional[str] = None,
    force_rebuild: bool = False,
    limit: Optional[int] = None,
    progress_cb: Optional[Callable[[dict[str, Any]], None]] = None,
) -> dict[str, Any]:
    """Generates and stores 1024-dim BGE-M3 embeddings into TiDB BOAT_RAG.embeddings."""
    if not is_tidb_configured() or SessionLocal is None:
        raise RuntimeError("TiDB is not configured")

    with _JOB_LOCK:
        _STOP_FLAG.clear()
        t0 = time.perf_counter()
        EMBEDDING_STATE.update(
            {
                "state": "loading_model",
                "total_chunks": 0,
                "processed_chunks": 0,
                "skipped_chunks": 0,
                "failed_chunks": 0,
                "products_total": 0,
                "knowledge_total": 0,
                "products_chunks": 0,
                "knowledge_chunks": 0,
                "elapsed_seconds": 0.0,
                "chunks_per_sec": 0.0,
                "started_at": datetime.now(timezone.utc).isoformat(),
                "finished_at": None,
                "last_error": None,
            }
        )

        db = SessionLocal()
        try:
            all_chunks: list[TextChunk] = []

            if source_filter in (None, "all", "products"):
                products = db.scalars(select(ProductModel)).all()
                variants = db.scalars(select(VariantModel)).all()
                v_map: dict[str, list[VariantModel]] = {}
                for v in variants:
                    v_map.setdefault(v.product_id, []).append(v)
                EMBEDDING_STATE["products_total"] = len(products)
                for p in products:
                    p_chunks = build_product_chunks(p, v_map.get(p.product_id, []))
                    all_chunks.extend(p_chunks)
                    EMBEDDING_STATE["products_chunks"] += len(p_chunks)

            if source_filter in (None, "all", "knowledge"):
                docs = db.scalars(select(KnowledgeModel)).all()
                EMBEDDING_STATE["knowledge_total"] = len(docs)
                for d in docs:
                    k_chunks = build_knowledge_chunks(d)
                    all_chunks.extend(k_chunks)
                    EMBEDDING_STATE["knowledge_chunks"] += len(k_chunks)

            if limit is not None and limit > 0:
                all_chunks = all_chunks[:limit]

            EMBEDDING_STATE["total_chunks"] = len(all_chunks)

            existing_hashes = {} if force_rebuild else _fetch_existing_hashes(db)
            pending_chunks: list[TextChunk] = []
            for ch in all_chunks:
                if not force_rebuild and existing_hashes.get(ch.embedding_id) == ch.content_hash:
                    EMBEDDING_STATE["skipped_chunks"] += 1
                else:
                    pending_chunks.append(ch)

            # Warm up model before entering batch loop
            get_bge_m3_model()
            EMBEDDING_STATE["state"] = "running"

            from tqdm import tqdm
            import psutil

            proc = psutil.Process()
            pbar = tqdm(
                total=len(pending_chunks),
                desc="BGE-M3 (PyTorch CPU t=6, bs=16)",
                unit="chunk",
                dynamic_ncols=True,
            )
            for i in range(0, len(pending_chunks), batch_size):
                if _STOP_FLAG.is_set():
                    EMBEDDING_STATE["state"] = "paused"
                    break

                batch = pending_chunks[i : i + batch_size]
                vecs = embed_texts([c.chunk_text for c in batch], batch_size=batch_size)
                saved = False
                last_exc: Optional[Exception] = None
                for attempt in range(3):
                    try:
                        _upsert_embedding_batch(db, batch, vecs)
                        saved = True
                        break
                    except Exception as exc:
                        db.rollback()
                        last_exc = exc
                        if attempt < 2:
                            time.sleep(2.0 * (attempt + 1))
                if saved:
                    EMBEDDING_STATE["processed_chunks"] += len(batch)
                    pbar.update(len(batch))
                else:
                    EMBEDDING_STATE["failed_chunks"] += len(batch)
                    EMBEDDING_STATE["last_error"] = str(last_exc)

                elapsed = max(0.01, time.perf_counter() - t0)
                cps = round(EMBEDDING_STATE["processed_chunks"] / elapsed, 2)
                ram_mb = round(proc.memory_info().rss / (1024 * 1024), 1)
                remaining = len(pending_chunks) - EMBEDDING_STATE["processed_chunks"]
                eta_min = round((remaining / cps) / 60, 1) if cps > 0 else None
                EMBEDDING_STATE["elapsed_seconds"] = round(elapsed, 2)
                EMBEDDING_STATE["chunks_per_sec"] = cps
                EMBEDDING_STATE["ram_mb"] = ram_mb
                EMBEDDING_STATE["eta_minutes"] = eta_min
                pbar.set_postfix({"cps": cps, "ram_mb": ram_mb, "eta_m": eta_min})
                if progress_cb:
                    progress_cb(dict(EMBEDDING_STATE))
            pbar.close()

            if EMBEDDING_STATE["state"] == "running":
                EMBEDDING_STATE["state"] = "completed"
            EMBEDDING_STATE["elapsed_seconds"] = round(time.perf_counter() - t0, 2)
            EMBEDDING_STATE["finished_at"] = datetime.now(timezone.utc).isoformat()
            return dict(EMBEDDING_STATE)
        except Exception as exc:
            EMBEDDING_STATE["state"] = "error"
            EMBEDDING_STATE["last_error"] = str(exc)
            EMBEDDING_STATE["elapsed_seconds"] = round(time.perf_counter() - t0, 2)
            raise
        finally:
            db.close()


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description="Generate BAAI/bge-m3 embeddings into TiDB BOAT_RAG")
    parser.add_argument("--batch-size", type=int, default=16)
    parser.add_argument("--source", choices=["all", "products", "knowledge"], default="all")
    parser.add_argument("--force", action="store_true")
    parser.add_argument("--limit", type=int, default=None)
    args = parser.parse_args()

    def _log(st: dict[str, Any]) -> None:
        done = st["processed_chunks"] + st["skipped_chunks"]
        print(
            f"[{st['state']}] {done}/{st['total_chunks']} "
            f"(new={st['processed_chunks']}, skipped={st['skipped_chunks']}, "
            f"failed={st['failed_chunks']}, {st['chunks_per_sec']} chunks/s, {st['elapsed_seconds']}s)",
            flush=True,
        )

    result = run_embedding_pipeline(
        batch_size=args.batch_size,
        source_filter=args.source,
        force_rebuild=args.force,
        limit=args.limit,
        progress_cb=_log,
    )
    print(json.dumps(result, indent=2))
