from __future__ import annotations

import json
import logging
import os
import threading
import time
from collections import defaultdict, deque
from pathlib import Path
from typing import Any, Optional

from fastapi import Body, FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from backend.ai.config import get_public_ai_status
from backend.ai.chat_store import (
    bulk_delete_conversations,
    delete_conversation,
    get_admin_conversation,
    get_customer_chat,
    get_customer_demand_analytics,
    list_admin_conversations,
    list_customer_chats,
    record_chat_feedback,
    record_chat_turn,
    summarize_conversation,
)
from backend.ai.graph import AGENTS_REGISTRY, get_workflow_definition, run_agent_workflow
from backend.ai.schemas import AgentTestRequest, ChatRequest, ChatResponse
from backend.sync.scheduler import configure_scheduler, get_sync_status, run_incremental_sync

from backend.db.database import SessionLocal, is_tidb_configured
from backend.db.repository import (
    get_database_status,
    inspect_table_records,
    invalidate_repository_cache,
    query_categories,
    query_knowledge,
    query_knowledge_by_id,
    query_media,
    query_product_by_id,
    query_products,
)
from backend.rag.embedder import (
    get_embedding_progress,
    request_stop_embedding,
    run_embedding_pipeline,
)
from backend.rag.retriever import (
    evaluate_retrieval,
    get_vector_stats,
    hybrid_search,
    invalidate_vector_stats_cache,
)
from backend.scraper.runner import scrape_manager
from backend.scraper.storage import SCRAPED_ROOT, read_jsonl

def _is_production() -> bool:
    return bool(os.getenv("RENDER")) or os.getenv("APP_ENV") == "production"


app = FastAPI(
    title="boAt Agentic RAG API",
    version="0.2.0",
    docs_url=None if _is_production() else "/docs",
    redoc_url=None if _is_production() else "/redoc",
    openapi_url=None if _is_production() else "/openapi.json",
)

_origins = ["http://localhost:5173", "http://127.0.0.1:5173"]
if os.getenv("FRONTEND_ORIGIN"):
    _origins.append(os.environ["FRONTEND_ORIGIN"])

app.add_middleware(
    CORSMiddleware,
    allow_origins=_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
async def root_status():
    dist_index = Path("dist/index.html")
    if dist_index.is_file():
        return FileResponse(dist_index)
    if _is_production():
        return {"service": "boAt Agentic RAG API", "status": "ok", "health": "/api/health"}
    return {
        "service": "boAt Agentic RAG API",
        "status": "ok",
        "health": "/api/health",
        "docs": "/docs",
    }


class StartScrapeRequest(BaseModel):
    max_products: int = Field(default=0, ge=0, le=5000)
    max_support: int = Field(default=0, ge=0, le=1000)


def _read_json(path: Path, default: Any) -> Any:
    if not path.exists():
        return default
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return default


def _require_admin_token(request: Request) -> None:
    require_admin(request)


from backend.access import router as access_router, customer, require_admin
from fastapi.responses import JSONResponse, RedirectResponse
app.include_router(access_router)


@app.middleware("http")
async def administrative_access(request: Request, call_next):
    path = request.url.path.rstrip("/")
    if path == "/admin" or path.startswith("/admin/"):
        try:
            require_admin(request)
        except HTTPException:
            from urllib.parse import quote
            return RedirectResponse("/staff-login?next=" + quote(path, safe=""), status_code=303)
    protected = ("/api/admin", "/api/database", "/api/scraping", "/api/sync", "/api/exports",
                 "/api/urls", "/api/agents", "/api/rag")
    if request.method != "OPTIONS" and any(path == root or path.startswith(root + "/") for root in protected):
        try:
            require_admin(request)
        except HTTPException as exc:
            return JSONResponse({"detail": exc.detail}, status_code=exc.status_code)
    if request.method in ("POST", "PUT", "PATCH", "DELETE") and (
        path == "/api/access/consent" or path.startswith("/api/customer/")
    ):
        client_ip = request.client.host if request.client else "unknown"
        try:
            _check_rate_limit(client_ip)
        except HTTPException as exc:
            return JSONResponse({"detail": exc.detail}, status_code=exc.status_code)
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    response.headers.setdefault("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
    return response


@app.delete("/api/customer/chats")
def erase_history(request: Request):
    from sqlalchemy import select, delete
    from backend.db.models import ChatSessionModel, ChatMessageModel
    cid = customer(request)
    if SessionLocal is None:
        raise HTTPException(503, "Chat storage unavailable")
    with SessionLocal() as db:
        ids = select(ChatSessionModel.session_id).where(ChatSessionModel.customer_id == cid)
        db.execute(delete(ChatMessageModel).where(ChatMessageModel.session_id.in_(ids)))
        db.execute(delete(ChatSessionModel).where(ChatSessionModel.customer_id == cid))
        db.commit()
    return {"deleted": True}


@app.get("/api/health")
async def health_check() -> dict[str, Any]:
    return {
        "status": "ok",
        "tidb_configured": is_tidb_configured(),
        "ai": get_public_ai_status(),
    }


@app.post("/api/scraping/start")
async def start_scraping(request: Request, req: Optional[StartScrapeRequest] = None) -> dict[str, Any]:
    _require_admin_token(request)
    cfg = req or StartScrapeRequest()
    status = scrape_manager.start(max_products=cfg.max_products, max_support=cfg.max_support)
    return status.model_dump()


@app.post("/api/scraping/pause")
async def pause_scraping(request: Request) -> dict[str, Any]:
    _require_admin_token(request)
    return scrape_manager.pause().model_dump()


@app.post("/api/scraping/resume")
async def resume_scraping(request: Request) -> dict[str, Any]:
    _require_admin_token(request)
    return scrape_manager.resume().model_dump()


@app.post("/api/scraping/stop")
async def stop_scraping(request: Request) -> dict[str, Any]:
    _require_admin_token(request)
    return scrape_manager.stop().model_dump()


@app.get("/api/scraping/status")
async def get_scraping_status() -> dict[str, Any]:
    return scrape_manager.status.model_dump()


@app.get("/api/scraping/logs")
async def get_scraping_logs(limit: int = Query(default=100, ge=1, le=500)) -> dict[str, Any]:
    log_path = SCRAPED_ROOT / "logs" / "scraping.log"
    lines: list[str] = []
    if log_path.exists():
        lines = log_path.read_text(encoding="utf-8", errors="ignore").splitlines()[-limit:]
    return {"logs": lines, "failed_urls": read_jsonl(SCRAPED_ROOT / "logs" / "failed_urls.jsonl")}


@app.get("/api/scraping/summary")
async def get_scraping_summary() -> dict[str, Any]:
    return _read_json(SCRAPED_ROOT / "metadata" / "scrape_summary.json", scrape_manager.status.model_dump())


@app.get("/api/scraping/coverage")
async def get_scraping_coverage() -> dict[str, Any]:
    return _read_json(SCRAPED_ROOT / "metadata" / "coverage_report.json", {})


@app.get("/api/products")
async def list_products(
    category: Optional[str] = None,
    q: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    in_stock: Optional[bool] = None,
    min_rating: Optional[float] = None,
    limit: int = Query(default=1200, ge=1, le=2000),
    offset: int = Query(default=0, ge=0),
) -> dict[str, Any]:
    if is_tidb_configured() and SessionLocal is not None:
        db = SessionLocal()
        try:
            res = query_products(
                db,
                category=category,
                q=q,
                min_price=min_price,
                max_price=max_price,
                in_stock=in_stock,
                min_rating=min_rating,
                limit=limit,
                offset=offset,
            )
            if res["total"] > 0 or q or (category and category.lower() != "all"):
                return res
        finally:
            db.close()

    items = read_jsonl(SCRAPED_ROOT / "products" / "products.jsonl")
    if category and category.lower() != "all":
        items = [p for p in items if str(p.get("category", "")).lower() == category.lower()]
    if q:
        ql = q.lower()
        items = [
            p
            for p in items
            if ql in str(p.get("name", "")).lower()
            or ql in str(p.get("description", "")).lower()
            or ql in str(p.get("category", "")).lower()
        ]
    return {"total": len(items), "products": items[offset : offset + limit]}


@app.get("/api/products/{product_id}")
async def get_product(product_id: str) -> dict[str, Any]:
    if is_tidb_configured() and SessionLocal is not None:
        db = SessionLocal()
        try:
            found = query_product_by_id(db, product_id)
            if found:
                return found
        finally:
            db.close()

    items = read_jsonl(SCRAPED_ROOT / "products" / "products.jsonl")
    for p in items:
        if p.get("product_id") == product_id:
            return p
    raise HTTPException(status_code=404, detail="Product not found")


@app.get("/api/categories")
async def list_categories() -> dict[str, Any]:
    if is_tidb_configured() and SessionLocal is not None:
        db = SessionLocal()
        try:
            cats = query_categories(db)
            if cats:
                return {"categories": cats}
        finally:
            db.close()
    cats = _read_json(SCRAPED_ROOT / "products" / "categories.json", [])
    return {"categories": cats}


def _all_knowledge() -> list[dict[str, Any]]:
    return (
        read_jsonl(SCRAPED_ROOT / "knowledge_base" / "faqs.jsonl")
        + read_jsonl(SCRAPED_ROOT / "policies" / "policies.jsonl")
        + read_jsonl(SCRAPED_ROOT / "knowledge_base" / "product_guides.jsonl")
    )


@app.get("/api/knowledge")
async def list_knowledge(
    doc_type: Optional[str] = None,
    q: Optional[str] = None,
) -> dict[str, Any]:
    if is_tidb_configured() and SessionLocal is not None:
        db = SessionLocal()
        try:
            res = query_knowledge(db, doc_type=doc_type, q=q)
            if res["total"] > 0 or q or doc_type:
                return res
        finally:
            db.close()

    docs = _all_knowledge()
    if doc_type:
        docs = [d for d in docs if str(d.get("document_type", "")).lower() == doc_type.lower()]
    if q:
        ql = q.lower()
        docs = [
            d
            for d in docs
            if ql in str(d.get("title", "")).lower() or ql in str(d.get("content", "")).lower()
        ]
    return {"total": len(docs), "documents": docs}


@app.get("/api/knowledge/{document_id}")
async def get_knowledge(document_id: str) -> dict[str, Any]:
    if is_tidb_configured() and SessionLocal is not None:
        db = SessionLocal()
        try:
            found = query_knowledge_by_id(db, document_id)
            if found:
                return found
        finally:
            db.close()
    for d in _all_knowledge():
        if d.get("document_id") == document_id:
            return d
    raise HTTPException(status_code=404, detail="Knowledge document not found")


@app.get("/api/customer-care")
async def get_customer_care() -> dict[str, Any]:
    if is_tidb_configured() and SessionLocal is not None:
        db = SessionLocal()
        try:
            res = query_knowledge(db, doc_type="customer_care")
            if res["total"] > 0:
                return {"records": [d.get("metadata") or d for d in res["documents"]]}
        finally:
            db.close()
    return {"records": _read_json(SCRAPED_ROOT / "customer_care" / "contacts.json", [])}


@app.get("/api/service-centers")
async def get_service_centers() -> dict[str, Any]:
    if is_tidb_configured() and SessionLocal is not None:
        db = SessionLocal()
        try:
            res = query_knowledge(db, doc_type="service_center")
            if res["total"] > 0:
                return {"total": res["total"], "service_centers": [d.get("metadata") or d for d in res["documents"]]}
        finally:
            db.close()
    centres = read_jsonl(SCRAPED_ROOT / "customer_care" / "service_centers.jsonl")
    return {"total": len(centres), "service_centers": centres}


@app.get("/api/policies")
async def get_policies() -> dict[str, Any]:
    if is_tidb_configured() and SessionLocal is not None:
        db = SessionLocal()
        try:
            res = query_knowledge(db, doc_type="policy")
            if res["total"] > 0:
                return {"total": res["total"], "policies": res["documents"]}
        finally:
            db.close()
    pols = read_jsonl(SCRAPED_ROOT / "policies" / "policies.jsonl")
    return {"total": len(pols), "policies": pols}


@app.get("/api/delivery/policies")
async def get_delivery_policies() -> dict[str, Any]:
    if is_tidb_configured() and SessionLocal is not None:
        db = SessionLocal()
        try:
            res = query_knowledge(db, doc_type="delivery")
            if res["total"] > 0:
                return {"total": res["total"], "policies": res["documents"]}
        finally:
            db.close()
    pols = [
        p
        for p in read_jsonl(SCRAPED_ROOT / "policies" / "policies.jsonl")
        if p.get("document_type") == "delivery"
        or "shipping" in str(p.get("source_url", "")).lower()
        or "delivery" in str(p.get("title", "")).lower()
    ]
    return {"total": len(pols), "policies": pols}


@app.get("/api/media")
async def list_media(product_id: Optional[str] = None) -> dict[str, Any]:
    if is_tidb_configured() and SessionLocal is not None:
        db = SessionLocal()
        try:
            imgs = query_media(db, product_id=product_id)
            if imgs:
                return {"total": len(imgs), "images": imgs}
        finally:
            db.close()
    imgs = read_jsonl(SCRAPED_ROOT / "images" / "image_mapping.jsonl")
    return {"total": len(imgs), "images": imgs}


@app.get("/api/database/status")
async def database_status() -> dict[str, Any]:
    return get_database_status()


@app.get("/api/database/table/{table_name}")
async def database_table_records(
    table_name: str,
    request: Request,
    q: Optional[str] = None,
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
) -> dict[str, Any]:
    _require_admin_token(request)
    return inspect_table_records(table_name, q=q, limit=limit, offset=offset)


@app.get("/api/media/{subpath:path}")
async def serve_media(subpath: str) -> FileResponse:
    images_root = (SCRAPED_ROOT / "images").resolve()
    rel = subpath.removeprefix("images/")
    target = (images_root / rel).resolve()
    if not target.is_relative_to(images_root) or not target.is_file():
        raise HTTPException(status_code=404, detail="Media file not found")
    return FileResponse(target, headers={"Cache-Control": "public, max-age=86400"})


@app.get("/api/urls")
async def list_discovered_urls(
    status: Optional[str] = None,
    limit: int = Query(default=200, ge=1, le=2000),
) -> dict[str, Any]:
    rows = read_jsonl(SCRAPED_ROOT / "raw" / "url_registry.jsonl")
    if status and status.lower() != "all":
        rows = [r for r in rows if str(r.get("status", "")).lower() == status.lower()]
    return {"total": len(rows), "urls": rows[:limit]}


@app.get("/api/exports")
async def list_tidb_exports() -> dict[str, Any]:
    exports_dir = SCRAPED_ROOT / "exports"
    files = [
        "tidb_products.jsonl",
        "tidb_variants.jsonl",
        "tidb_media.jsonl",
        "tidb_knowledge.jsonl",
        "tidb_service_centers.jsonl",
        "rag_documents.jsonl",
    ]
    summary = []
    for fname in files:
        fpath = exports_dir / fname
        rows = read_jsonl(fpath)
        summary.append({
            "file": fname,
            "records": len(rows),
            "size_bytes": fpath.stat().st_size if fpath.exists() else 0,
            "sample": rows[:2],
        })
    return {"exports": summary}


class RagSearchRequest(BaseModel):
    query: str = Field(..., min_length=1)
    mode: str = "hybrid"  # hybrid | semantic | sql
    rerank: bool = True
    source_table: Optional[str] = None
    category: Optional[str] = None
    doc_type: Optional[str] = None
    min_price: Optional[float] = None
    max_price: Optional[float] = None
    in_stock: Optional[bool] = None
    min_rating: Optional[float] = None
    limit: int = Field(default=10, ge=1, le=50)


class EmbedStartRequest(BaseModel):
    batch_size: int = Field(default=32, ge=4, le=128)
    source_filter: Optional[str] = "all"
    force_rebuild: bool = False


@app.get("/api/rag/stats")
async def rag_stats(refresh: bool = False) -> dict[str, Any]:
    if not is_tidb_configured() or SessionLocal is None:
        raise HTTPException(status_code=503, detail="TiDB is not configured")
    db = SessionLocal()
    try:
        return get_vector_stats(db, force_refresh=refresh)
    finally:
        db.close()


@app.get("/api/rag/embed/status")
async def rag_embed_status() -> dict[str, Any]:
    return get_embedding_progress()


@app.on_event("startup")
async def _warmup_tidb_pool() -> None:
    def _warm() -> None:
        if is_tidb_configured() and SessionLocal is not None:
            try:
                from backend.db.database import engine
                from backend.db.models import ChatMessageModel, ChatSessionModel
                if engine is not None:
                    ChatSessionModel.__table__.create(bind=engine, checkfirst=True)
                    ChatMessageModel.__table__.create(bind=engine, checkfirst=True)
                get_database_status()
                db = SessionLocal()
                try:
                    query_categories(db)
                finally:
                    db.close()
            except Exception as exc:
                logging.getLogger("boat.startup").warning("TiDB warmup warning: %s", exc)

    threading.Thread(target=_warm, daemon=True).start()


@app.post("/api/rag/embed/start")
async def rag_embed_start(req: EmbedStartRequest, request: Request) -> dict[str, Any]:
    _require_admin_token(request)
    prog = get_embedding_progress()
    if prog.get("state") in ("loading_model", "running"):
        return {"started": False, "message": "Embedding job already running", "status": prog}

    def _runner() -> None:
        try:
            run_embedding_pipeline(
                batch_size=req.batch_size,
                source_filter=req.source_filter,
                force_rebuild=req.force_rebuild,
            )
            invalidate_vector_stats_cache()
            invalidate_repository_cache()
        except Exception:
            pass

    threading.Thread(target=_runner, daemon=True).start()
    return {"started": True, "status": get_embedding_progress()}


@app.post("/api/rag/embed/stop")
async def rag_embed_stop(request: Request) -> dict[str, Any]:
    _require_admin_token(request)
    request_stop_embedding()
    return {"stopping": True, "status": get_embedding_progress()}


@app.post("/api/rag/search")
async def rag_search(req: RagSearchRequest) -> dict[str, Any]:
    if not is_tidb_configured() or SessionLocal is None:
        raise HTTPException(status_code=503, detail="TiDB is not configured")
    db = SessionLocal()
    try:
        return hybrid_search(
            db,
            req.query,
            mode=req.mode,
            rerank=req.rerank,
            source_table=req.source_table,
            category=req.category,
            doc_type=req.doc_type,
            min_price=req.min_price,
            max_price=req.max_price,
            in_stock=req.in_stock,
            min_rating=req.min_rating,
            limit=req.limit,
        )
    finally:
        db.close()


@app.get("/api/rag/evaluate")
async def rag_evaluate() -> dict[str, Any]:
    if not is_tidb_configured() or SessionLocal is None:
        raise HTTPException(status_code=503, detail="TiDB is not configured")
    db = SessionLocal()
    try:
        return evaluate_retrieval(db)
    finally:
        db.close()


# =========================================================
# Phase 5: Gemini Flash + LangGraph Agentic RAG Endpoints
# =========================================================
_CHAT_RATE_LOCK = threading.Lock()
_CHAT_RATE_BUCKETS: dict[str, deque[float]] = defaultdict(deque)
_CHAT_RATE_LIMIT_PER_MIN = 30


def _check_rate_limit(client_ip: str) -> None:
    now = time.monotonic()
    with _CHAT_RATE_LOCK:
        bucket = _CHAT_RATE_BUCKETS[client_ip]
        while bucket and now - bucket[0] > 60.0:
            bucket.popleft()
        if len(bucket) >= _CHAT_RATE_LIMIT_PER_MIN:
            raise HTTPException(status_code=429, detail="Rate limit exceeded. Please wait a moment.")
        bucket.append(now)


@app.get("/api/ai/status")
async def ai_status() -> dict[str, Any]:
    return get_public_ai_status()


@app.get("/api/agents/status")
async def agents_status() -> dict[str, Any]:
    return {"agents": AGENTS_REGISTRY, "ai_status": get_public_ai_status()}


@app.get("/api/agents/workflow")
async def agents_workflow() -> dict[str, Any]:
    return get_workflow_definition()


@app.post("/api/chat", response_model=ChatResponse)
async def chat_endpoint(req: ChatRequest, request: Request) -> ChatResponse:
    client_ip = request.client.host if request.client else "unknown"
    _check_rate_limit(client_ip)
    if not is_tidb_configured() or SessionLocal is None:
        raise HTTPException(status_code=503, detail="TiDB is not configured")
    cid = customer(request)
    db = SessionLocal()
    try:
        res = run_agent_workflow(db, req)
        try:
            record_chat_turn(db, req, res, customer_id=cid)
        except Exception as exc:
            logging.getLogger("boat.chat").exception("Failed to persist chat turn: %s", exc)
            db.rollback()
        return res
    finally:
        db.close()


@app.post("/api/chat/stream")
async def chat_stream_endpoint(req: ChatRequest, request: Request) -> StreamingResponse:
    client_ip = request.client.host if request.client else "unknown"
    _check_rate_limit(client_ip)
    if not is_tidb_configured() or SessionLocal is None:
        raise HTTPException(status_code=503, detail="TiDB is not configured")
    cid = customer(request)

    def _event_gen():
        db = SessionLocal()
        try:
            res = run_agent_workflow(db, req)
            try:
                record_chat_turn(db, req, res, customer_id=cid)
            except Exception:
                db.rollback()
            for step in res.execution_timeline:
                yield f"event: step\ndata: {step.model_dump_json()}\n\n"
            yield f"event: final\ndata: {res.model_dump_json()}\n\n"
        finally:
            db.close()

    return StreamingResponse(_event_gen(), media_type="text/event-stream")


class FeedbackRequest(BaseModel):
    feedback: str = Field(..., pattern="^(up|down)$")


class BulkDeleteRequest(BaseModel):
    session_ids: list[str] = Field(default_factory=list)
    older_than_days: Optional[int] = Field(default=None, ge=0, le=3650)


@app.get("/api/customer/chats")
async def customer_chats_list(request: Request) -> dict[str, Any]:
    cid = customer(request)
    if not cid or not is_tidb_configured() or SessionLocal is None:
        return {"sessions": []}
    db = SessionLocal()
    try:
        return {"sessions": list_customer_chats(db, cid)}
    finally:
        db.close()


@app.get("/api/customer/chats/{session_id}")
async def customer_chat_detail(session_id: str, request: Request) -> dict[str, Any]:
    cid = customer(request)
    if not cid:
        raise HTTPException(status_code=401, detail="X-Customer-Id header required")
    if not is_tidb_configured() or SessionLocal is None:
        raise HTTPException(status_code=503, detail="TiDB is not configured")
    db = SessionLocal()
    try:
        item = get_customer_chat(db, session_id, cid)
        if not item:
            raise HTTPException(status_code=404, detail="Conversation not found")
        return item
    finally:
        db.close()


@app.post("/api/customer/chats/{session_id}/feedback")
async def customer_chat_feedback(session_id: str, req: FeedbackRequest, request: Request) -> dict[str, Any]:
    cid = customer(request)
    if not is_tidb_configured() or SessionLocal is None:
        raise HTTPException(status_code=503, detail="TiDB is not configured")
    db = SessionLocal()
    try:
        ok = record_chat_feedback(db, session_id, cid, req.feedback)  # type: ignore[arg-type]
        return {"ok": ok}
    finally:
        db.close()


@app.get("/api/admin/conversations")
async def admin_conversations_list(
    request: Request,
    q: Optional[str] = None,
    status: Optional[str] = None,
    category: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
) -> dict[str, Any]:
    _require_admin_token(request)
    if not is_tidb_configured() or SessionLocal is None:
        return {"total": 0, "page": page, "page_size": page_size, "conversations": []}
    db = SessionLocal()
    try:
        return list_admin_conversations(db, q=q, status=status, category=category, date_from=date_from, date_to=date_to, page=page, page_size=page_size)
    finally:
        db.close()


@app.get("/api/admin/conversations/{session_id}")
async def admin_conversation_detail(session_id: str, request: Request) -> dict[str, Any]:
    _require_admin_token(request)
    if not is_tidb_configured() or SessionLocal is None:
        raise HTTPException(status_code=503, detail="TiDB is not configured")
    db = SessionLocal()
    try:
        item = get_admin_conversation(db, session_id)
        if not item:
            raise HTTPException(status_code=404, detail="Conversation not found")
        return item
    finally:
        db.close()


@app.post("/api/admin/conversations/{session_id}/summarize")
async def admin_conversation_summarize(session_id: str, request: Request, force: bool = False) -> dict[str, Any]:
    _require_admin_token(request)
    if not is_tidb_configured() or SessionLocal is None:
        raise HTTPException(status_code=503, detail="TiDB is not configured")
    db = SessionLocal()
    try:
        res = summarize_conversation(db, session_id, force=force)
        if not res:
            raise HTTPException(status_code=404, detail="Conversation not found")
        return res
    finally:
        db.close()


@app.delete("/api/admin/conversations/{session_id}")
async def admin_conversation_delete(session_id: str, request: Request) -> dict[str, Any]:
    _require_admin_token(request)
    if not is_tidb_configured() or SessionLocal is None:
        raise HTTPException(status_code=503, detail="TiDB is not configured")
    db = SessionLocal()
    try:
        ok = delete_conversation(db, session_id)
        if not ok:
            raise HTTPException(status_code=404, detail="Conversation not found")
        return {"deleted": True, "session_id": session_id}
    finally:
        db.close()


@app.post("/api/admin/conversations/bulk-delete")
async def admin_conversations_bulk_delete(req: BulkDeleteRequest, request: Request) -> dict[str, Any]:
    _require_admin_token(request)
    if not is_tidb_configured() or SessionLocal is None:
        raise HTTPException(status_code=503, detail="TiDB is not configured")
    db = SessionLocal()
    try:
        count = bulk_delete_conversations(db, session_ids=req.session_ids, older_than_days=req.older_than_days)
        return {"deleted_count": count}
    finally:
        db.close()


@app.get("/api/admin/analytics/demand")
async def admin_demand_analytics(
    request: Request,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    category: Optional[str] = None,
) -> dict[str, Any]:
    _require_admin_token(request)
    if not is_tidb_configured() or SessionLocal is None:
        return {"total_conversations": 0}
    db = SessionLocal()
    try:
        return get_customer_demand_analytics(db, date_from=date_from, date_to=date_to, category=category)
    finally:
        db.close()


@app.post("/api/agents/test", response_model=ChatResponse)
async def agents_test_endpoint(req: AgentTestRequest, request: Request) -> ChatResponse:
    _require_admin_token(request)
    client_ip = request.client.host if request.client else "unknown"
    _check_rate_limit(client_ip)
    if not is_tidb_configured() or SessionLocal is None:
        raise HTTPException(status_code=503, detail="TiDB is not configured")
    db = SessionLocal()
    try:
        return run_agent_workflow(db, ChatRequest(message=req.query, history=req.history))
    finally:
        db.close()


# =========================================================
# Phase 7: Automatic Incremental Data Synchronization
# =========================================================
class SyncConfigRequest(BaseModel):
    enabled: Optional[bool] = None
    interval_minutes: Optional[int] = Field(default=None, ge=15, le=10080)


class SyncNowRequest(BaseModel):
    sample_limit: int = Field(default=10, ge=1, le=50)


@app.get("/api/sync/status")
async def sync_status() -> dict[str, Any]:
    return get_sync_status()


@app.post("/api/sync/now")
async def sync_now(req: SyncNowRequest, request: Request) -> dict[str, Any]:
    _require_admin_token(request)
    return run_incremental_sync(sample_limit=req.sample_limit)


@app.post("/api/sync/pause")
async def sync_pause(request: Request) -> dict[str, Any]:
    _require_admin_token(request)
    return configure_scheduler(enabled=False)


@app.post("/api/sync/resume")
async def sync_resume(request: Request) -> dict[str, Any]:
    _require_admin_token(request)
    return configure_scheduler(enabled=True)


@app.put("/api/sync/config")
async def sync_config(req: SyncConfigRequest, request: Request) -> dict[str, Any]:
    _require_admin_token(request)
    return configure_scheduler(enabled=req.enabled, interval_minutes=req.interval_minutes)


class EmailOptIn(BaseModel):
    email: str = Field(max_length=254, pattern=r"^[^\s@<>;,]+@[^\s@<>;,]+\.[^\s@<>;,]+$")
    consent: bool


@app.post("/api/customer/updates/{question_id}")
def subscribe(question_id: int, body: EmailOptIn, request: Request):
    from backend.db.models import ChatMessageModel, ChatSessionModel
    from backend.ai.notifications import enabled
    from sqlalchemy import select
    owner = customer(request)
    if not body.consent or not enabled() or SessionLocal is None:
        raise HTTPException(409, "Email updates unavailable")
    with SessionLocal() as db:
        row = db.scalar(select(ChatMessageModel).join(ChatSessionModel).where(
            ChatMessageModel.id == question_id, ChatSessionModel.customer_id == owner,
            ChatMessageModel.response_type == "gap_open").with_for_update())
        if not row:
            raise HTTPException(404, "Open question not found")
        row.sources = [{**row.sources[0], "email": body.email}]
        db.commit()
    return {"subscribed": True}


@app.get("/api/admin/knowledge-gaps")
def admin_knowledge_gaps(request: Request):
    _require_admin_token(request)
    from backend.ai.chat_store import knowledge_gaps
    if SessionLocal is None:
        raise HTTPException(503, "TiDB unavailable")
    with SessionLocal() as db:
        return knowledge_gaps(db)


@app.patch("/api/admin/knowledge-gaps/{gap_id}/{action}")
def review_knowledge_gap(request: Request, gap_id: str, action: str, resolution: str = Body(default="", max_length=2000)):
    _require_admin_token(request)
    if action not in {"resolved", "dismissed"}:
        raise HTTPException(422, "Unknown action")
    from backend.ai.chat_store import knowledge_gaps
    if SessionLocal is None:
        raise HTTPException(503, "TiDB unavailable")
    with SessionLocal() as db:
        return knowledge_gaps(db, gap_id, action, resolution)


_DIST_DIR = Path("dist").resolve()
if (_DIST_DIR / "assets").is_dir():
    app.mount("/assets", StaticFiles(directory=str(_DIST_DIR / "assets")), name="frontend-assets")


@app.get("/{full_path:path}")
async def serve_spa(full_path: str):
    if full_path.startswith(("api/", "api", "backend/", "scraped_data/")) or full_path in ("docs", "redoc", "openapi.json"):
        raise HTTPException(status_code=404, detail="Not Found")
    if _DIST_DIR.is_dir():
        candidate = (_DIST_DIR / full_path).resolve()
        if candidate.is_relative_to(_DIST_DIR) and candidate.is_file():
            return FileResponse(candidate)
        if "." in Path(full_path).name:
            raise HTTPException(status_code=404, detail="Not Found")
        index_file = _DIST_DIR / "index.html"
        if index_file.is_file():
            return FileResponse(index_file)
    raise HTTPException(status_code=404, detail="Not Found")

