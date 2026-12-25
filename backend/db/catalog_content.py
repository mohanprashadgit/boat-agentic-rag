"""Audit and optionally repair missing catalog fields using cached official HTML."""
import argparse
import json
from collections import Counter

from bs4 import BeautifulSoup
from pathlib import Path

from sqlalchemy import delete, select

from backend.db.database import SessionLocal
from backend.db.models import EmbeddingModel, ProductModel, VariantModel
from backend.rag.chunking import build_product_chunks
from backend.rag.embedder import _upsert_embedding_batch, embed_texts
from backend.scraper.extractors import extract_product_page_fields

FIELDS = ("description", "highlights", "specifications", "features", "warranty")


def audit(directory: Path, apply: bool):
    before, recovered, categories = Counter(), Counter(), Counter()
    failures = []
    raw = Path("scraped_data/raw/products.jsonl")
    raw_descriptions = {}
    if raw.is_file():
        for line in raw.read_text(encoding="utf8").splitlines():
            entry = json.loads(line)
            if entry.get("body_html"):
                raw_descriptions[entry["handle"]] = entry["body_html"]
    with SessionLocal() as db:
        db.expire_on_commit = False
        products = db.scalars(select(ProductModel)).all()
        for product in products:
            categories[product.category] += 1
            for field in FIELDS:
                before[field] += bool(getattr(product, field))
            path = directory / (product.product_id + ".html")
            official = extract_product_page_fields(
                path.read_text(encoding="utf8", errors="replace"), product.product_id
            ) if path.is_file() else {}
            body = raw_descriptions.get(product.product_id)
            if body and not product.description:
                description = BeautifulSoup(body, "lxml").get_text(" ", strip=True)
                if description:
                    official["description"] = description
            changes = {k: v for k, v in official.items() if v and not getattr(product, k)}
            added_specs = {k:v for k,v in official.get("specifications", {}).items() if k not in (product.specifications or {})}
            if added_specs:
                changes["specifications"] = {**(product.specifications or {}), **added_specs}
            for field in changes:
                recovered[field] += not bool(getattr(product, field))
            if apply and changes:
                pid = product.product_id
                try:
                    repair(db, product, changes)
                except Exception as error:
                    db.rollback()
                    failures.append(pid)
                    for field in changes:
                        recovered[field] -= not bool(getattr(product, field))
                    print(f"Skipped {pid}: {type(error).__name__}", flush=True)
        print("Products:", sum(categories.values()), "categories:", len(categories))
        print("Before:", dict(before), "after:" if apply else "recoverable:", dict(before + recovered))
        print("Failed repairs:", failures)
    print("Remaining:", {field: sum(categories.values()) - before[field] - recovered[field] for field in FIELDS})


def repair(db, product, changes):
    variants = db.scalars(select(VariantModel).where(VariantModel.product_id == product.product_id)).all()
    old = db.scalars(select(EmbeddingModel).where(
        EmbeddingModel.source_table == "products", EmbeddingModel.source_id == product.product_id)).all()
    hashes = {row.embedding_id: (row.metadata_json or {}).get("content_hash") for row in old}
    for field, value in changes.items():
        setattr(product, field, value)
    chunks = build_product_chunks(product, variants)
    changed = [c for c in chunks if hashes.get(c.embedding_id) != c.content_hash]
    if changed:
        vectors = embed_texts([c.chunk_text for c in changed])
        _upsert_embedding_batch(db, changed, vectors, commit=False)
    obsolete = hashes.keys() - {c.embedding_id for c in chunks}
    if obsolete:
        db.execute(delete(EmbeddingModel).where(EmbeddingModel.embedding_id.in_(obsolete)))
    db.commit()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path)
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    audit(args.directory, args.apply)
