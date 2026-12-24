from __future__ import annotations

from datetime import datetime, timezone
import json
from typing import Any

from sqlalchemy.dialects.mysql import insert as mysql_insert

from backend.db.database import SessionLocal
from backend.db.models import (
    KnowledgeModel,
    MediaModel,
    ProductModel,
    VariantModel,
    init_schema,
)
from backend.scraper.storage import SCRAPED_ROOT, read_jsonl, sha256_text


def _chunks(items: list[dict[str, Any]], size: int = 200):
    for i in range(0, len(items), size):
        yield items[i : i + size]


def run_migration() -> dict[str, Any]:
    """Idempotently imports all validated Phase 2 JSONL exports into TiDB BOAT_RAG."""
    schema_info = init_schema()
    if SessionLocal is None:
        raise RuntimeError("TiDB SessionLocal not initialized")

    exports = SCRAPED_ROOT / "exports"
    raw_products = read_jsonl(exports / "tidb_products.jsonl")
    raw_variants = read_jsonl(exports / "tidb_variants.jsonl")
    raw_media = read_jsonl(exports / "tidb_media.jsonl")
    raw_knowledge = read_jsonl(exports / "tidb_knowledge.jsonl")
    raw_centres = read_jsonl(exports / "tidb_service_centers.jsonl")
    care_path = SCRAPED_ROOT / "customer_care" / "contacts.json"
    raw_care = json.loads(care_path.read_text(encoding="utf-8")) if care_path.exists() else []

    now = datetime.now(timezone.utc).isoformat()

    # Prepare products
    product_rows = []
    seen_pids: set[str] = set()
    for p in raw_products:
        pid = str(p.get("product_id") or "")
        if not pid or pid in seen_pids:
            continue
        seen_pids.add(pid)
        product_rows.append(
            {
                "product_id": pid,
                "sku": p.get("sku"),
                "name": str(p.get("name") or pid)[:512],
                "brand": str(p.get("brand") or "boAt")[:64],
                "category": str(p.get("category") or "Accessories")[:128],
                "subcategory": p.get("subcategory"),
                "series": p.get("series"),
                "description": str(p.get("description") or ""),
                "highlights": p.get("highlights") or [],
                "features": p.get("features") or [],
                "tags": p.get("tags") or [],
                "price": p.get("price"),
                "original_price": p.get("original_price"),
                "discount_percentage": p.get("discount_percentage"),
                "currency": str(p.get("currency") or "INR")[:16],
                "rating": p.get("rating"),
                "review_count": p.get("review_count"),
                "in_stock": p.get("in_stock"),
                "specifications": p.get("specifications") or {},
                "offers": p.get("offers") or [],
                "warranty": p.get("warranty"),
                "image_url": p.get("image_url"),
                "local_image_path": p.get("local_image_path"),
                "gallery_images": p.get("gallery_images") or [],
                "local_gallery_images": p.get("local_gallery_images") or [],
                "video_urls": p.get("video_urls") or [],
                "model_3d_url": p.get("model_3d_url"),
                "product_url": str(p.get("product_url") or ""),
                "source_url": str(p.get("source_url") or ""),
                "scraped_at": str(p.get("scraped_at") or now),
                "last_verified_at": str(p.get("last_verified_at") or now),
                "content_hash": str(p.get("content_hash") or ""),
            }
        )

    # Prepare variants (deduplicated by variant_id)
    variant_rows = []
    seen_vids: set[str] = set()
    for v in raw_variants:
        vid = str(v.get("variant_id") or "")
        pid = str(v.get("product_id") or "")
        if not vid or pid not in seen_pids or vid in seen_vids:
            continue
        seen_vids.add(vid)
        variant_rows.append(
            {
                "variant_id": vid,
                "product_id": pid,
                "sku": v.get("sku"),
                "title": str(v.get("title") or "Default")[:256],
                "color": v.get("color"),
                "price": v.get("price"),
                "original_price": v.get("original_price"),
                "in_stock": v.get("in_stock"),
                "image_url": v.get("image_url"),
                "local_image_path": v.get("local_image_path"),
            }
        )

    # Prepare media (deduplicated by image_id)
    media_rows = []
    seen_mids: set[str] = set()
    for m in raw_media:
        mid = str(m.get("image_id") or "")
        if not mid or mid in seen_mids:
            continue
        seen_mids.add(mid)
        pid = m.get("product_id")
        media_rows.append(
            {
                "image_id": mid,
                "product_id": pid if pid in seen_pids else None,
                "variant_id": m.get("variant_id"),
                "original_url": str(m.get("original_url") or ""),
                "local_path": str(m.get("local_path") or ""),
                "source_page_url": str(m.get("source_page_url") or ""),
                "image_type": str(m.get("image_type") or "gallery")[:32],
                "mime_type": str(m.get("mime_type") or "image/png")[:64],
                "file_size": int(m.get("file_size") or 0),
                "width": m.get("width"),
                "height": m.get("height"),
                "content_hash": str(m.get("content_hash") or ""),
                "alt_text": m.get("alt_text"),
                "downloaded_at": str(m.get("downloaded_at") or now),
            }
        )

    # Prepare knowledge (FAQs, policies, manuals, plus customer care & service centres)
    knowledge_rows = []
    seen_kids: set[str] = set()
    for k in raw_knowledge:
        kid = str(k.get("document_id") or "")
        if not kid or kid in seen_kids:
            continue
        seen_kids.add(kid)
        knowledge_rows.append(
            {
                "document_id": kid,
                "document_type": str(k.get("document_type") or "faq")[:64],
                "title": str(k.get("title") or kid)[:512],
                "category": str(k.get("category") or "General")[:128],
                "subcategory": k.get("subcategory"),
                "question": k.get("question"),
                "content": str(k.get("content") or ""),
                "markdown": str(k.get("markdown") or ""),
                "related_product_ids": k.get("related_product_ids") or [],
                "applicable_region": k.get("applicable_region"),
                "conditions": k.get("conditions") or [],
                "source_url": str(k.get("source_url") or ""),
                "source_title": str(k.get("source_title") or "")[:512],
                "source_section": k.get("source_section"),
                "page_number": k.get("page_number"),
                "published_at": k.get("published_at"),
                "scraped_at": str(k.get("scraped_at") or now),
                "last_verified_at": str(k.get("last_verified_at") or now),
                "content_hash": str(k.get("content_hash") or ""),
                "metadata": {},
            }
        )

    # Add customer care & service centre records into knowledge table cleanly
    for idx, care in enumerate(raw_care):
        cid = f"care-{sha256_text(json.dumps(care, sort_keys=True))[:10]}"
        if cid in seen_kids:
            continue
        seen_kids.add(cid)
        phones = ", ".join(care.get("phones") or [])
        emails = ", ".join(care.get("emails") or [])
        content = f"Official boAt Customer Care — Phones: {phones or 'N/A'} | Emails: {emails or 'N/A'}"
        knowledge_rows.append(
            {
                "document_id": cid,
                "document_type": "customer_care",
                "title": f"boAt Customer Care Contact #{idx + 1}",
                "category": "Customer Care",
                "subcategory": None,
                "question": None,
                "content": content,
                "markdown": content,
                "related_product_ids": [],
                "applicable_region": "India",
                "conditions": [],
                "source_url": str(care.get("source_url") or "https://support.boat-lifestyle.com/"),
                "source_title": "boAt Customer Care",
                "source_section": None,
                "page_number": None,
                "published_at": None,
                "scraped_at": str(care.get("verified_at") or now),
                "last_verified_at": str(care.get("verified_at") or now),
                "content_hash": sha256_text(content),
                "metadata": care,
            }
        )

    for sc in raw_centres:
        sid = str(sc.get("service_center_id") or "")
        if not sid or sid in seen_kids:
            continue
        seen_kids.add(sid)
        knowledge_rows.append(
            {
                "document_id": sid,
                "document_type": "service_center",
                "title": str(sc.get("centre_name") or "Authorized Service Centre")[:512],
                "category": "Service Centres",
                "subcategory": sc.get("city"),
                "question": None,
                "content": str(sc.get("address") or ""),
                "markdown": str(sc.get("address") or ""),
                "related_product_ids": [],
                "applicable_region": sc.get("state") or "India",
                "conditions": [],
                "source_url": str(sc.get("source_url") or ""),
                "source_title": str(sc.get("centre_name") or "")[:512],
                "source_section": sc.get("pin_code"),
                "page_number": None,
                "published_at": None,
                "scraped_at": str(sc.get("last_verified_at") or now),
                "last_verified_at": str(sc.get("last_verified_at") or now),
                "content_hash": sha256_text(str(sc.get("address") or sid)),
                "metadata": sc,
            }
        )

    db = SessionLocal()
    try:
        for batch in _chunks(product_rows, 150):
            stmt = mysql_insert(ProductModel.__table__).values(batch)
            update_cols = {
                c.name: stmt.inserted[c.name]
                for c in ProductModel.__table__.columns
                if c.name != "product_id"
            }
            db.execute(stmt.on_duplicate_key_update(**update_cols))

        for batch in _chunks(variant_rows, 250):
            stmt = mysql_insert(VariantModel.__table__).values(batch)
            update_cols = {
                c.name: stmt.inserted[c.name]
                for c in VariantModel.__table__.columns
                if c.name != "variant_id"
            }
            db.execute(stmt.on_duplicate_key_update(**update_cols))

        for batch in _chunks(media_rows, 250):
            stmt = mysql_insert(MediaModel.__table__).values(batch)
            update_cols = {
                c.name: stmt.inserted[c.name]
                for c in MediaModel.__table__.columns
                if c.name != "image_id"
            }
            db.execute(stmt.on_duplicate_key_update(**update_cols))

        for batch in _chunks(knowledge_rows, 200):
            stmt = mysql_insert(KnowledgeModel.__table__).values(batch)
            update_cols = {
                c.name: stmt.inserted[c.name]
                for c in KnowledgeModel.__table__.columns
                if c.name != "document_id"
            }
            db.execute(stmt.on_duplicate_key_update(**update_cols))

        db.commit()
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()

    return {
        **schema_info,
        "imported": {
            "products": len(product_rows),
            "variants": len(variant_rows),
            "media": len(media_rows),
            "knowledge": len(knowledge_rows),
            "embeddings": 0,
        },
    }


if __name__ == "__main__":
    print(json.dumps(run_migration(), indent=2))
