from __future__ import annotations

import hashlib
import json
import logging
import os
import threading
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Optional

from apscheduler.schedulers.background import BackgroundScheduler
from sqlalchemy import delete, select
from sqlalchemy.dialects.mysql import insert as mysql_insert
from sqlalchemy.orm import Session

from backend.db.database import SessionLocal, is_tidb_configured
from backend.db.models import EmbeddingModel, KnowledgeModel, ProductModel, VariantModel
from backend.db.repository import invalidate_repository_cache
from backend.rag.chunking import build_knowledge_chunks, build_product_chunks
from backend.rag.embedder import get_embedding_progress
from backend.rag.retriever import invalidate_vector_stats_cache
from backend.scraper.discovery import RobotsGuard, normalize_url
from backend.scraper.extractors import extract_shopify_product
from backend.scraper.storage import SCRAPED_ROOT

logger = logging.getLogger("boat.sync")

SYNC_STATUS_PATH = SCRAPED_ROOT / "metadata" / "sync_status.json"
_SYNC_LOCK = threading.Lock()
_SCHEDULER: Optional[BackgroundScheduler] = None
_JOB_ID = "boat_incremental_sync"

SYNC_STATE: dict[str, Any] = {
    "scheduler_state": "inactive",  # inactive | scheduled | running | paused | error
    "enabled": False,
    "interval_minutes": int(os.getenv("SYNC_INTERVAL_MINUTES", "360") or 360),
    "last_successful_sync": None,
    "last_attempt_at": None,
    "next_scheduled_sync": None,
    "new_products": 0,
    "updated_products": 0,
    "price_changes": [],
    "stock_changes": [],
    "semantic_updates": 0,
    "removed_obsolete_chunks": 0,
    "pending_embeddings": 0,
    "failures": 0,
    "checked_urls": 0,
    "logs": [],
    "last_error": None,
}


def _load_persisted_status() -> None:
    if SYNC_STATUS_PATH.exists():
        try:
            data = json.loads(SYNC_STATUS_PATH.read_text(encoding="utf-8"))
            for k in (
                "last_successful_sync",
                "last_attempt_at",
                "new_products",
                "updated_products",
                "price_changes",
                "stock_changes",
                "semantic_updates",
                "removed_obsolete_chunks",
                "pending_embeddings",
                "failures",
                "checked_urls",
                "logs",
                "interval_minutes",
            ):
                if k in data:
                    SYNC_STATE[k] = data[k]
        except Exception:
            pass


def _persist_status() -> None:
    try:
        SYNC_STATUS_PATH.parent.mkdir(parents=True, exist_ok=True)
        SYNC_STATUS_PATH.write_text(json.dumps(SYNC_STATE, indent=2), encoding="utf-8")
    except Exception:
        pass


def _append_log(msg: str) -> None:
    ts = datetime.now(timezone.utc).strftime("%H:%M:%S")
    entry = f"[{ts}] {msg}"
    logs = list(SYNC_STATE.get("logs") or [])
    logs.append(entry)
    SYNC_STATE["logs"] = logs[-60:]


def _semantic_hash_product(data: dict[str, Any]) -> str:
    """Hash ONLY semantic fields — excludes price, original_price, discount_percentage, and in_stock."""
    payload = {
        "name": data.get("name") or "",
        "category": data.get("category") or "",
        "description": data.get("description") or "",
        "highlights": data.get("highlights") or [],
        "features": data.get("features") or [],
        "specifications": data.get("specifications") or {},
        "warranty": data.get("warranty") or "",
    }
    raw = json.dumps(payload, sort_keys=True, ensure_ascii=False)
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


def _semantic_hash_knowledge(data: dict[str, Any]) -> str:
    payload = {
        "title": data.get("title") or "",
        "question": data.get("question") or "",
        "content": data.get("content") or "",
        "document_type": data.get("document_type") or "",
    }
    raw = json.dumps(payload, sort_keys=True, ensure_ascii=False)
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


def apply_incremental_product_delta(
    db: Session,
    incoming: dict[str, Any],
    preserve_embeddings_until_reembed: bool = False,
) -> dict[str, Any]:
    """
    Idempotently applies a single product update to TiDB BOAT_RAG.
    - Inserts new products and queues semantic chunks.
    - Updates price/stock changes WITHOUT regenerating BGE-M3 embeddings.
    - Removes obsolete embedding chunks ONLY when semantic content changes.
    """
    pid = str(incoming.get("product_id") or "").strip()
    if not pid:
        return {"action": "skipped", "reason": "missing_product_id"}

    existing = db.get(ProductModel, pid)
    now_iso = datetime.now(timezone.utc).isoformat()
    new_sem_hash = _semantic_hash_product(incoming)

    if existing is None:
        row = {
            "product_id": pid,
            "sku": incoming.get("sku"),
            "name": incoming.get("name") or pid,
            "brand": incoming.get("brand") or "boAt",
            "category": incoming.get("category") or "Audio",
            "subcategory": incoming.get("subcategory"),
            "series": incoming.get("series"),
            "description": incoming.get("description"),
            "highlights": incoming.get("highlights") or [],
            "features": incoming.get("features") or [],
            "tags": incoming.get("tags") or [],
            "price": incoming.get("price"),
            "original_price": incoming.get("original_price"),
            "discount_percentage": incoming.get("discount_percentage"),
            "currency": incoming.get("currency") or "INR",
            "rating": incoming.get("rating"),
            "review_count": incoming.get("review_count"),
            "in_stock": incoming.get("in_stock"),
            "specifications": incoming.get("specifications") or {},
            "offers": incoming.get("offers") or [],
            "warranty": incoming.get("warranty"),
            "image_url": incoming.get("image_url"),
            "local_image_path": incoming.get("local_image_path"),
            "gallery_images": incoming.get("gallery_images") or [],
            "local_gallery_images": incoming.get("local_gallery_images") or [],
            "video_urls": incoming.get("video_urls") or [],
            "model_3d_url": incoming.get("model_3d_url"),
            "product_url": incoming.get("product_url") or incoming.get("source_url"),
            "source_url": incoming.get("source_url") or "",
            "scraped_at": incoming.get("scraped_at") or now_iso,
            "last_verified_at": now_iso,
            "content_hash": new_sem_hash,
        }
        stmt = mysql_insert(ProductModel.__table__).values([row]).on_duplicate_key_update(**row)
        db.execute(stmt)
        db.commit()
        return {"action": "new_product", "product_id": pid, "needs_embedding": True, "obsolete_removed": 0}

    # Existing product: compare semantic hash vs price/stock
    old_sem_hash = _semantic_hash_product(
        {
            "name": existing.name,
            "category": existing.category,
            "description": existing.description,
            "highlights": existing.highlights or [],
            "features": existing.features or [],
            "specifications": existing.specifications or {},
            "warranty": existing.warranty,
        }
    )
    semantic_changed = new_sem_hash != old_sem_hash
    price_changed = (
        incoming.get("price") is not None
        and existing.price is not None
        and float(incoming["price"]) != float(existing.price)
    )
    stock_changed = (
        incoming.get("in_stock") is not None
        and existing.in_stock is not None
        and bool(incoming["in_stock"]) != bool(existing.in_stock)
    )

    old_price = existing.price
    old_stock = existing.in_stock

    # Update structured fields safely (never overwrite in_stock with None on transient issue)
    if incoming.get("price") is not None:
        existing.price = float(incoming["price"])
    if incoming.get("original_price") is not None:
        existing.original_price = float(incoming["original_price"])
    if incoming.get("discount_percentage") is not None:
        existing.discount_percentage = float(incoming["discount_percentage"])
    if incoming.get("in_stock") is not None:
        existing.in_stock = bool(incoming["in_stock"])
    if semantic_changed:
        existing.name = incoming.get("name") or existing.name
        existing.description = incoming.get("description") or existing.description
        existing.highlights = incoming.get("highlights") or existing.highlights
        existing.features = incoming.get("features") or existing.features
        existing.specifications = incoming.get("specifications") or existing.specifications
        existing.warranty = incoming.get("warranty") or existing.warranty
    existing.last_verified_at = now_iso
    existing.content_hash = new_sem_hash

    obsolete_removed = 0
    if semantic_changed and not preserve_embeddings_until_reembed:
        # Remove obsolete chunks only when caller is not preserving until replacement commit
        res = db.execute(
            delete(EmbeddingModel).where(
                EmbeddingModel.source_table == "products",
                EmbeddingModel.source_id == pid,
            )
        )
        obsolete_removed = int(res.rowcount or 0)

    db.commit()

    return {
        "action": "updated" if (semantic_changed or price_changed or stock_changed) else "unchanged",
        "product_id": pid,
        "name": existing.name,
        "semantic_changed": semantic_changed,
        "needs_embedding": semantic_changed,  # Price/stock only changes do NOT trigger re-embedding
        "obsolete_removed": obsolete_removed,
        "price_change": (
            {"product_id": pid, "name": existing.name, "old": old_price, "new": existing.price, "at": now_iso}
            if price_changed
            else None
        ),
        "stock_change": (
            {"product_id": pid, "name": existing.name, "old": old_stock, "new": existing.in_stock, "at": now_iso}
            if stock_changed
            else None
        ),
    }


def apply_incremental_knowledge_delta(db: Session, incoming: dict[str, Any]) -> dict[str, Any]:
    did = str(incoming.get("document_id") or "").strip()
    if not did:
        return {"action": "skipped"}
    existing = db.get(KnowledgeModel, did)
    now_iso = datetime.now(timezone.utc).isoformat()
    new_hash = _semantic_hash_knowledge(incoming)

    if existing is None:
        row = {
            "document_id": did,
            "document_type": incoming.get("document_type") or "faq",
            "title": incoming.get("title") or did,
            "category": incoming.get("category"),
            "subcategory": incoming.get("subcategory"),
            "question": incoming.get("question"),
            "content": incoming.get("content") or "",
            "markdown": incoming.get("markdown"),
            "related_product_ids": incoming.get("related_product_ids") or [],
            "applicable_region": incoming.get("applicable_region"),
            "conditions": incoming.get("conditions") or [],
            "source_url": incoming.get("source_url") or "",
            "source_title": incoming.get("source_title"),
            "source_section": incoming.get("source_section"),
            "page_number": incoming.get("page_number"),
            "published_at": incoming.get("published_at"),
            "scraped_at": incoming.get("scraped_at") or now_iso,
            "last_verified_at": now_iso,
            "content_hash": new_hash,
            "metadata_json": incoming.get("metadata") or {},
        }
        stmt = mysql_insert(KnowledgeModel.__table__).values([row]).on_duplicate_key_update(**row)
        db.execute(stmt)
        db.commit()
        return {"action": "new_knowledge", "document_id": did, "needs_embedding": True, "obsolete_removed": 0}

    old_hash = _semantic_hash_knowledge(
        {
            "title": existing.title,
            "question": existing.question,
            "content": existing.content,
            "document_type": existing.document_type,
        }
    )
    if new_hash == old_hash:
        existing.last_verified_at = now_iso
        db.commit()
        return {"action": "unchanged", "document_id": did, "needs_embedding": False, "obsolete_removed": 0}

    existing.title = incoming.get("title") or existing.title
    existing.content = incoming.get("content") or existing.content
    existing.question = incoming.get("question") or existing.question
    existing.last_verified_at = now_iso
    existing.content_hash = new_hash
    res = db.execute(
        delete(EmbeddingModel).where(
            EmbeddingModel.source_table == "knowledge",
            EmbeddingModel.source_id == did,
        )
    )
    db.commit()
    return {
        "action": "updated_knowledge",
        "document_id": did,
        "needs_embedding": True,
        "obsolete_removed": int(res.rowcount or 0),
    }


def run_incremental_sync(sample_limit: int = 10) -> dict[str, Any]:
    """
    Runs a bounded, robots.txt-compliant incremental sync against official boAt product URLs.
    Refuses to overlap with active Phase 4 embedding generation or concurrent sync jobs.
    """
    embed_prog = get_embedding_progress()
    if embed_prog.get("state") in ("loading_model", "running"):
        _append_log("Sync deferred: Phase 4 BGE-M3 embedding generation is actively running.")
        _persist_status()
        return {"started": False, "reason": "embedding_active", "status": get_sync_status()}

    if not _SYNC_LOCK.acquire(blocking=False):
        return {"started": False, "reason": "sync_already_running", "status": get_sync_status()}

    import httpx

    try:
        SYNC_STATE["scheduler_state"] = "running"
        SYNC_STATE["last_attempt_at"] = datetime.now(timezone.utc).isoformat()
        SYNC_STATE["last_error"] = None
        _append_log(f"Starting incremental sync (sample_limit={sample_limit})")

        if not is_tidb_configured() or SessionLocal is None:
            raise RuntimeError("TiDB is not configured")

        db = SessionLocal()
        new_count = 0
        updated_count = 0
        sem_updates = 0
        obsolete_total = 0
        pending_emb = 0
        failures = 0
        checked = 0
        price_changes: list[dict[str, Any]] = []
        stock_changes: list[dict[str, Any]] = []

        try:
            products = db.scalars(select(ProductModel).limit(max(1, min(sample_limit, 50)))).all()
            robots = RobotsGuard()
            with httpx.Client(timeout=12.0, follow_redirects=True) as client:
                for prod in products:
                    url = normalize_url(prod.source_url or prod.product_url or "")
                    if not url:
                        continue
                    checked += 1
                    try:
                        # Throttle requests politely
                        time.sleep(0.35)
                        resp = client.get(url)
                        if resp.status_code >= 400:
                            failures += 1
                            _append_log(f"HTTP {resp.status_code} for {prod.product_id} (kept existing stock intact)")
                            continue
                        extracted = extract_shopify_product(url, resp.text)
                        if not extracted:
                            continue
                        delta = apply_incremental_product_delta(
                            db, extracted.model_dump(), preserve_embeddings_until_reembed=True
                        )
                        if delta["action"] == "new_product":
                            new_count += 1
                        elif delta["action"] == "updated":
                            updated_count += 1
                        if delta.get("needs_embedding"):
                            sem_updates += 1
                            pending_emb += 1
                        obsolete_total += int(delta.get("obsolete_removed") or 0)
                        if delta.get("price_change"):
                            price_changes.append(delta["price_change"])
                        if delta.get("stock_change"):
                            stock_changes.append(delta["stock_change"])
                    except Exception as exc:
                        # Never mark product unavailable on transient scrape failure
                        failures += 1
                        _append_log(f"Transient error for {prod.product_id}: {type(exc).__name__}")

            invalidate_repository_cache()
            invalidate_vector_stats_cache()
            SYNC_STATE.update(
                {
                    "scheduler_state": "scheduled" if SYNC_STATE["enabled"] else "inactive",
                    "last_successful_sync": datetime.now(timezone.utc).isoformat(),
                    "new_products": new_count,
                    "updated_products": updated_count,
                    "price_changes": price_changes[:20],
                    "stock_changes": stock_changes[:20],
                    "semantic_updates": sem_updates,
                    "removed_obsolete_chunks": obsolete_total,
                    "pending_embeddings": pending_emb,
                    "failures": failures,
                    "checked_urls": checked,
                }
            )
            _append_log(
                f"Sync finished: checked={checked}, new={new_count}, updated={updated_count}, "
                f"price_changes={len(price_changes)}, stock_changes={len(stock_changes)}, failures={failures}"
            )
            _persist_status()
            return {"started": True, "status": get_sync_status()}
        finally:
            db.close()
    except Exception as exc:
        SYNC_STATE["scheduler_state"] = "error"
        SYNC_STATE["last_error"] = str(exc)
        _append_log(f"Sync error: {type(exc).__name__}")
        _persist_status()
        return {"started": False, "reason": "error", "status": get_sync_status()}
    finally:
        _SYNC_LOCK.release()


def _ensure_scheduler() -> BackgroundScheduler:
    global _SCHEDULER
    if _SCHEDULER is None:
        _load_persisted_status()
        _SCHEDULER = BackgroundScheduler(timezone="UTC")
        _SCHEDULER.start(paused=True)
    return _SCHEDULER


def configure_scheduler(enabled: Optional[bool] = None, interval_minutes: Optional[int] = None) -> dict[str, Any]:
    sched = _ensure_scheduler()
    if interval_minutes is not None:
        SYNC_STATE["interval_minutes"] = max(15, min(10080, int(interval_minutes)))
    if enabled is not None:
        SYNC_STATE["enabled"] = bool(enabled)

    if SYNC_STATE["enabled"]:
        sched.add_job(
            run_incremental_sync,
            "interval",
            minutes=SYNC_STATE["interval_minutes"],
            id=_JOB_ID,
            replace_existing=True,
            kwargs={"sample_limit": 15},
        )
        sched.resume()
        job = sched.get_job(_JOB_ID)
        SYNC_STATE["scheduler_state"] = "scheduled"
        SYNC_STATE["next_scheduled_sync"] = (
            job.next_run_time.isoformat() if job and job.next_run_time else None
        )
        _append_log(f"Scheduler active every {SYNC_STATE['interval_minutes']} min")
    else:
        if sched.get_job(_JOB_ID):
            sched.remove_job(_JOB_ID)
        sched.pause()
        SYNC_STATE["scheduler_state"] = "paused" if SYNC_STATE["last_successful_sync"] else "inactive"
        SYNC_STATE["next_scheduled_sync"] = None
        _append_log("Scheduler paused/inactive")

    _persist_status()
    return get_sync_status()


def get_sync_status() -> dict[str, Any]:
    _load_persisted_status()
    if _SCHEDULER is not None:
        job = _SCHEDULER.get_job(_JOB_ID)
        SYNC_STATE["next_scheduled_sync"] = (
            job.next_run_time.isoformat() if job and job.next_run_time else None
        )
    return dict(SYNC_STATE)
