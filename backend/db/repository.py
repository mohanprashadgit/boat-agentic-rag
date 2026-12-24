from __future__ import annotations

import re
import threading
import time
from typing import Any, Optional

_NON_PRODUCT_RE = re.compile(
    r"subscription|membership|standalone crest|crest ai (?:pack|plan|\(test)|sizing kit|gift card|extended warranty|protection plan|service plan|software license|monthly plan",
    re.I,
)
_WATCH_EXCLUDE_RE = re.compile(
    r"\b(?:cables?|chargers?|adapters?|straps?|docks?|cases?|covers?|pouches|earbuds?|airdopes?|headphones?|speakers?|earphones?|rings?|earpods?)\b",
    re.I,
)
_DEAL_STOCK_RE = re.compile(r"\s*\bdeal\s*stock\b", re.I)


def _is_valid_catalog_item(p: ProductModel) -> bool:
    head = (p.name or "").split("|")[0].lower()
    if _NON_PRODUCT_RE.search(head):
        return False
    if p.category == "Smart Watches" and _WATCH_EXCLUDE_RE.search(head):
        return False
    return True


def _effective_product_offer(p: ProductModel, variants: list[VariantModel]) -> tuple[Optional[float], Optional[bool]]:
    if not variants:
        return p.price, p.in_stock
    in_stock_vars = [v for v in variants if v.in_stock is True and v.price is not None and v.price > 0]
    if in_stock_vars:
        best_v = min(in_stock_vars, key=lambda v: float(v.price))
        return float(best_v.price), True
    priced_vars = [v for v in variants if v.price is not None and v.price > 0]
    if priced_vars:
        best_v = min(priced_vars, key=lambda v: float(v.price))
        return float(best_v.price), False if any(v.in_stock is False for v in variants) else p.in_stock
    return p.price, p.in_stock

from sqlalchemy import func, or_, select, text
from sqlalchemy.orm import Session

from backend.db.database import SessionLocal, TIDB_DATABASE, engine, is_tidb_configured
from backend.db.models import (
    EmbeddingModel,
    KnowledgeModel,
    MediaModel,
    ProductModel,
    VariantModel,
)

# Thread-safe TTL cache for fast TiDB reads (avoids repeated WAN round-trips)
_CACHE_LOCK = threading.Lock()
_READ_CACHE: dict[tuple[Any, ...], tuple[float, Any]] = {}
_READ_TTL_SEC = 60.0
_STATUS_TTL_SEC = 20.0


def _cache_get(key: tuple[Any, ...], ttl: float = _READ_TTL_SEC) -> Any:
    now = time.monotonic()
    with _CACHE_LOCK:
        entry = _READ_CACHE.get(key)
        if entry and (now - entry[0] < ttl):
            return entry[1]
    return None


def _cache_set(key: tuple[Any, ...], value: Any) -> None:
    with _CACHE_LOCK:
        if len(_READ_CACHE) > 256:
            _READ_CACHE.clear()
        _READ_CACHE[key] = (time.monotonic(), value)


def invalidate_repository_cache() -> None:
    with _CACHE_LOCK:
        _READ_CACHE.clear()


def _product_to_dict(p: ProductModel, variants: list[VariantModel]) -> dict[str, Any]:
    return {
        "product_id": p.product_id,
        "sku": p.sku,
        "name": p.name,
        "brand": p.brand,
        "category": p.category,
        "subcategory": p.subcategory,
        "series": p.series,
        "description": p.description,
        "highlights": p.highlights or [],
        "features": p.features or [],
        "tags": p.tags or [],
        "price": p.price,
        "original_price": p.original_price,
        "discount_percentage": p.discount_percentage,
        "currency": p.currency,
        "rating": p.rating,
        "review_count": p.review_count,
        "in_stock": p.in_stock,
        "variants": [
            {
                "variant_id": v.variant_id,
                "sku": v.sku,
                "title": v.title,
                "color": v.color,
                "price": v.price,
                "original_price": v.original_price,
                "in_stock": v.in_stock,
                "image_url": v.image_url,
                "local_image_path": v.local_image_path,
            }
            for v in variants
        ],
        "specifications": p.specifications or {},
        "offers": p.offers or [],
        "warranty": p.warranty,
        "image_url": p.image_url,
        "local_image_path": p.local_image_path,
        "gallery_images": p.gallery_images or [],
        "local_gallery_images": p.local_gallery_images or [],
        "video_urls": p.video_urls or [],
        "model_3d_url": p.model_3d_url,
        "product_url": p.product_url,
        "source_url": p.source_url,
        "scraped_at": p.scraped_at,
        "last_verified_at": p.last_verified_at,
        "content_hash": p.content_hash,
    }


def _knowledge_to_dict(k: KnowledgeModel) -> dict[str, Any]:
    return {
        "document_id": k.document_id,
        "document_type": k.document_type,
        "title": k.title,
        "category": k.category,
        "subcategory": k.subcategory,
        "question": k.question,
        "content": k.content,
        "markdown": k.markdown,
        "related_product_ids": k.related_product_ids or [],
        "applicable_region": k.applicable_region,
        "conditions": k.conditions or [],
        "source_url": k.source_url,
        "source_title": k.source_title,
        "source_section": k.source_section,
        "page_number": k.page_number,
        "published_at": k.published_at,
        "scraped_at": k.scraped_at,
        "last_verified_at": k.last_verified_at,
        "content_hash": k.content_hash,
        "metadata": k.metadata_json or {},
    }


def query_products(
    db: Session,
    category: Optional[str] = None,
    q: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    in_stock: Optional[bool] = None,
    min_rating: Optional[float] = None,
    limit: int = 1200,
    offset: int = 0,
) -> dict[str, Any]:
    cache_key = ("products", category, q, min_price, max_price, in_stock, min_rating, limit, offset)
    cached = _cache_get(cache_key)
    if cached is not None:
        return cached

    stmt = select(ProductModel)
    if category and category.lower() != "all":
        stmt = stmt.where(ProductModel.category == category)
    if q:
        like = f"%{q.strip()}%"
        stmt = stmt.where(
            or_(
                ProductModel.name.ilike(like),
                ProductModel.description.ilike(like),
                ProductModel.category.ilike(like),
                ProductModel.product_id.ilike(like),
            )
        )
    if min_price is not None:
        stmt = stmt.where(ProductModel.price >= min_price)
    if max_price is not None:
        stmt = stmt.where(ProductModel.price <= max_price)
    if in_stock is not None:
        stmt = stmt.where(ProductModel.in_stock == in_stock)
    if min_rating is not None:
        stmt = stmt.where(ProductModel.rating >= min_rating)

    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.scalars(stmt.offset(offset).limit(limit)).all()

    pids = [r.product_id for r in rows]
    variants_by_pid: dict[str, list[VariantModel]] = {}
    if pids:
        vrows = db.scalars(select(VariantModel).where(VariantModel.product_id.in_(pids))).all()
        for v in vrows:
            variants_by_pid.setdefault(v.product_id, []).append(v)

    seen_models: dict[str, dict[str, Any]] = {}
    ordered_products: list[dict[str, Any]] = []
    for p in rows:
        if not _is_valid_catalog_item(p):
            continue
        p_vars = variants_by_pid.get(p.product_id, [])
        eff_price, eff_stock = _effective_product_offer(p, p_vars)
        if min_price is not None and (eff_price is None or eff_price < min_price):
            continue
        if max_price is not None and (eff_price is None or eff_price > max_price):
            continue
        if in_stock is not None and eff_stock is not in_stock:
            continue
        item = _product_to_dict(p, p_vars)
        item["price"] = eff_price
        item["in_stock"] = eff_stock
        base_key = f"{p.category}:{re.sub(r'[^a-z0-9]+', ' ', _DEAL_STOCK_RE.sub('', (p.name or '').split('|')[0].lower())).strip()}"
        is_deal = bool(_DEAL_STOCK_RE.search(p.name or ""))
        if base_key in seen_models:
            prev = seen_models[base_key]
            # Keep Deal Stock duplicate only if significantly cheaper (> ₹100)
            if is_deal and eff_price is not None and prev["price"] is not None and eff_price < prev["price"] - 100:
                idx = ordered_products.index(prev)
                ordered_products[idx] = item
                seen_models[base_key] = item
            continue
        seen_models[base_key] = item
        ordered_products.append(item)

    res = {
        "total": len(ordered_products) if offset == 0 and len(rows) < limit else total,
        "products": ordered_products,
    }
    _cache_set(cache_key, res)
    return res


def query_product_by_id(db: Session, product_id: str) -> Optional[dict[str, Any]]:
    cache_key = ("product_id", product_id)
    cached = _cache_get(cache_key)
    if cached is not None:
        return cached
    p = db.get(ProductModel, product_id)
    if not p:
        return None
    vrows = db.scalars(select(VariantModel).where(VariantModel.product_id == product_id)).all()
    res = _product_to_dict(p, list(vrows))
    _cache_set(cache_key, res)
    return res


def query_categories(db: Session) -> list[str]:
    cached = _cache_get(("categories",))
    if cached is not None:
        return cached
    rows = list(db.scalars(select(ProductModel.category).distinct().order_by(ProductModel.category)).all())
    _cache_set(("categories",), rows)
    return rows


def get_category_price_stats(db: Session, category: str) -> dict[str, Any]:
    """Queries TiDB directly for the true minimum price and total count of a category (excluding accessories)."""
    cache_key = ("cat_price_stats_v2", category)
    cached = _cache_get(cache_key)
    if cached is not None:
        return cached
    rows = db.execute(
        select(ProductModel.name, ProductModel.price).where(
            ProductModel.category == category, ProductModel.price > 0
        )
    ).all()
    acc_words = ("cable", "charger", "adapter", "strap", "dock", "case", "cover", "pouch")
    prices = [
        float(r[1])
        for r in rows
        if r[1] is not None
        and (
            category in ("Chargers and Cables", "Accessories")
            or not any(w in str(r[0] or "").lower() for w in acc_words)
        )
    ]
    res = {
        "category": category,
        "total": len(prices),
        "min_price": min(prices) if prices else None,
        "max_price": max(prices) if prices else None,
    }
    _cache_set(cache_key, res)
    return res


def query_knowledge(
    db: Session,
    doc_type: Optional[str] = None,
    q: Optional[str] = None,
    limit: int = 3000,
) -> dict[str, Any]:
    cache_key = ("knowledge", doc_type, q, limit)
    cached = _cache_get(cache_key)
    if cached is not None:
        return cached
    stmt = select(KnowledgeModel)
    if doc_type:
        stmt = stmt.where(KnowledgeModel.document_type == doc_type)
    if q:
        like = f"%{q.strip()}%"
        stmt = stmt.where(
            or_(
                KnowledgeModel.title.ilike(like),
                KnowledgeModel.content.ilike(like),
                KnowledgeModel.category.ilike(like),
            )
        )
    rows = db.scalars(stmt.limit(limit)).all()
    res = {"total": len(rows), "documents": [_knowledge_to_dict(k) for k in rows]}
    _cache_set(cache_key, res)
    return res


def query_knowledge_by_id(db: Session, document_id: str) -> Optional[dict[str, Any]]:
    k = db.get(KnowledgeModel, document_id)
    return _knowledge_to_dict(k) if k else None


def query_media(db: Session, product_id: Optional[str] = None) -> list[dict[str, Any]]:
    cache_key = ("media", product_id)
    cached = _cache_get(cache_key)
    if cached is not None:
        return cached
    stmt = select(MediaModel)
    if product_id:
        stmt = stmt.where(MediaModel.product_id == product_id)
    rows = db.scalars(stmt).all()
    res = [
        {
            "image_id": m.image_id,
            "product_id": m.product_id,
            "variant_id": m.variant_id,
            "original_url": m.original_url,
            "local_path": m.local_path,
            "source_page_url": m.source_page_url,
            "image_type": m.image_type,
            "mime_type": m.mime_type,
            "file_size": m.file_size,
            "width": m.width,
            "height": m.height,
            "content_hash": m.content_hash,
            "alt_text": m.alt_text,
            "downloaded_at": m.downloaded_at,
        }
        for m in rows
    ]
    _cache_set(cache_key, res)
    return res


def get_database_status() -> dict[str, Any]:
    if not is_tidb_configured() or engine is None or SessionLocal is None:
        return {
            "connected": False,
            "database": TIDB_DATABASE,
            "error": "TiDB credentials not configured",
            "tables": [],
            "query_latency_ms": None,
            "vector_compatible": False,
            "embedding_count": 0,
        }

    cached = _cache_get(("db_status",), ttl=_STATUS_TTL_SEC)
    if cached is not None:
        return cached

    t0 = time.perf_counter()
    db = SessionLocal()
    try:
        # Single round-trip for all 5 table counts
        counts_row = db.execute(
            text(
                "SELECT "
                "(SELECT COUNT(*) FROM products), "
                "(SELECT COUNT(*) FROM variants), "
                "(SELECT COUNT(*) FROM media), "
                "(SELECT COUNT(*) FROM knowledge), "
                "(SELECT COUNT(*) FROM embeddings)"
            )
        ).fetchone()
        p_cnt, v_cnt, m_cnt, k_cnt, e_cnt = [int(x or 0) for x in counts_row]

        # Single round-trip for vector column type & DB size
        meta_row = db.execute(
            text(
                "SELECT "
                "(SELECT COLUMN_TYPE FROM information_schema.COLUMNS "
                " WHERE TABLE_SCHEMA = :db AND TABLE_NAME = 'embeddings' AND COLUMN_NAME = 'embedding' LIMIT 1), "
                "(SELECT COALESCE(SUM(DATA_LENGTH + INDEX_LENGTH), 0) "
                " FROM information_schema.TABLES WHERE TABLE_SCHEMA = :db)"
            ),
            {"db": TIDB_DATABASE},
        ).fetchone()
        col_type = str(meta_row[0]) if meta_row and meta_row[0] else "unknown"
        vector_compatible = "vector" in col_type.lower()
        db_size_bytes = int(meta_row[1]) if meta_row and meta_row[1] else 0

        latency_ms = round((time.perf_counter() - t0) * 1000, 1)
        res = {
            "connected": True,
            "database": TIDB_DATABASE,
            "health": "Healthy (TLS Verified)",
            "query_latency_ms": latency_ms,
            "database_size_bytes": db_size_bytes,
            "vector_compatible": vector_compatible,
            "vector_column_type": col_type,
            "embedding_count": e_cnt,
            "tables": [
                {"name": "products", "rows": p_cnt, "description": "Canonical boAt product catalog"},
                {"name": "variants", "rows": v_cnt, "description": "Color, SKU, price & stock variants"},
                {"name": "media", "rows": m_cnt, "description": "Official downloaded image metadata"},
                {"name": "knowledge", "rows": k_cnt, "description": "FAQs, policies, manuals, care & centres"},
                {"name": "embeddings", "rows": e_cnt, "description": "1024-dim BAAI/bge-m3 vectors"},
            ],
        }
        _cache_set(("db_status",), res)
        return res
    except Exception as exc:
        return {
            "connected": False,
            "database": TIDB_DATABASE,
            "error": str(exc),
            "tables": [],
            "query_latency_ms": None,
            "vector_compatible": False,
            "embedding_count": 0,
        }
    finally:
        db.close()


def inspect_table_records(
    table_name: str,
    q: Optional[str] = None,
    limit: int = 20,
    offset: int = 0,
) -> dict[str, Any]:
    allowed = {
        "products": ProductModel,
        "variants": VariantModel,
        "media": MediaModel,
        "knowledge": KnowledgeModel,
        "embeddings": EmbeddingModel,
    }
    if table_name not in allowed or SessionLocal is None:
        return {"columns": [], "total": 0, "rows": []}

    model = allowed[table_name]
    cols = [{"name": c.name, "type": str(c.type)} for c in model.__table__.columns]
    db = SessionLocal()
    try:
        stmt = select(model)
        if q and table_name == "products":
            stmt = stmt.where(ProductModel.name.ilike(f"%{q}%"))
        elif q and table_name == "variants":
            stmt = stmt.where(
                or_(VariantModel.title.ilike(f"%{q}%"), VariantModel.color.ilike(f"%{q}%"))
            )
        elif q and table_name == "media":
            stmt = stmt.where(MediaModel.product_id.ilike(f"%{q}%"))
        elif q and table_name == "knowledge":
            stmt = stmt.where(
                or_(KnowledgeModel.title.ilike(f"%{q}%"), KnowledgeModel.category.ilike(f"%{q}%"))
            )

        total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
        rows_obj = db.scalars(stmt.offset(offset).limit(limit)).all()
        rows = []
        for r in rows_obj:
            d = {}
            for c in model.__table__.columns:
                val = getattr(r, c.name, None)
                if isinstance(val, (dict, list)):
                    d[c.name] = f"JSON ({len(val)} items)"
                elif isinstance(val, str) and len(val) > 120:
                    d[c.name] = val[:120] + "..."
                else:
                    d[c.name] = val
            rows.append(d)
        return {"columns": cols, "total": total, "rows": rows}
    finally:
        db.close()
