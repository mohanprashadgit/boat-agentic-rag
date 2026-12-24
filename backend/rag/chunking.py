from __future__ import annotations

import hashlib
import re
from dataclasses import dataclass
from typing import Any

from backend.db.models import KnowledgeModel, ProductModel, VariantModel


@dataclass
class TextChunk:
    embedding_id: str
    source_table: str  # "products" | "knowledge"
    source_id: str
    chunk_index: int
    chunk_text: str
    content_hash: str
    metadata: dict[str, Any]


def _sha256(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()[:24]


def split_text_intelligently(text: str, max_chars: int = 1200, overlap: int = 180) -> list[str]:
    """Splits long text on paragraph/sentence boundaries with overlap."""
    cleaned = re.sub(r"\n{3,}", "\n\n", (text or "").strip())
    if not cleaned:
        return []
    if len(cleaned) <= max_chars:
        return [cleaned]

    paragraphs = [p.strip() for p in re.split(r"\n\s*\n", cleaned) if p.strip()]
    chunks: list[str] = []
    current = ""

    for para in paragraphs:
        if len(para) > max_chars:
            # Split oversized paragraph by sentence
            sentences = re.split(r"(?<=[.!?])\s+", para)
            for sent in sentences:
                if not sent:
                    continue
                if len(current) + len(sent) + 1 <= max_chars:
                    current = f"{current} {sent}".strip() if current else sent
                else:
                    if current:
                        chunks.append(current)
                        tail = current[-overlap:] if overlap > 0 else ""
                        current = f"{tail} {sent}".strip()
                    else:
                        # Hard wrap single huge sentence
                        for i in range(0, len(sent), max_chars - overlap):
                            chunks.append(sent[i : i + max_chars])
                        current = ""
        elif len(current) + len(para) + 2 <= max_chars:
            current = f"{current}\n\n{para}".strip() if current else para
        else:
            if current:
                chunks.append(current)
                tail = current[-overlap:] if overlap > 0 else ""
                current = f"{tail}\n\n{para}".strip() if tail else para
            else:
                current = para

    if current:
        chunks.append(current)
    return chunks


def build_product_chunks(
    product: ProductModel,
    variants: list[VariantModel],
    max_chars: int = 1200,
) -> list[TextChunk]:
    """Builds rich semantic chunks for a product, including its variant attributes."""
    colors = sorted({v.color.strip() for v in variants if v.color and v.color.strip()})
    variant_prices = [v.price for v in variants if v.price is not None]
    min_v_price = min(variant_prices) if variant_prices else product.price
    max_v_price = max(variant_prices) if variant_prices else product.price
    in_stock_variants = sum(1 for v in variants if v.in_stock)

    specs = product.specifications or {}
    specs_text = "; ".join(f"{k}: {v}" for k, v in specs.items() if v is not None and str(v).strip())
    highlights_text = "; ".join(str(h) for h in (product.highlights or []) if str(h).strip())
    features_text = "; ".join(str(f) for f in (product.features or []) if str(f).strip())
    tags_text = ", ".join(str(t) for t in (product.tags or []) if str(t).strip())

    price_str = f"₹{int(product.price)}" if product.price is not None else "N/A"
    mrp_str = f"₹{int(product.original_price)}" if product.original_price is not None else "N/A"
    if min_v_price is not None and max_v_price is not None and min_v_price != max_v_price:
        price_range = f"₹{int(min_v_price)}–₹{int(max_v_price)}"
    else:
        price_range = price_str

    header_lines = [
        f"Product: {product.name}",
        f"Brand: {product.brand} | Category: {product.category}"
        + (f" | Subcategory: {product.subcategory}" if product.subcategory else "")
        + (f" | Series: {product.series}" if product.series else ""),
        f"Price: {price_str} (MRP: {mrp_str}, Variant Range: {price_range})"
        + (f" | Discount: {product.discount_percentage}%" if product.discount_percentage else ""),
        f"Rating: {product.rating or 'N/A'} ({product.review_count or 0} reviews) | "
        f"Stock: {'In Stock' if product.in_stock else 'Out of Stock'} ({in_stock_variants}/{len(variants)} variants in stock)",
    ]
    if colors:
        header_lines.append(f"Available Colors: {', '.join(colors)}")
    if product.warranty:
        header_lines.append(f"Warranty: {product.warranty}")
    if specs_text:
        header_lines.append(f"Specifications: {specs_text}")
    if highlights_text:
        header_lines.append(f"Highlights: {highlights_text}")
    if features_text:
        header_lines.append(f"Features: {features_text}")
    if tags_text:
        header_lines.append(f"Tags: {tags_text}")

    header_block = "\n".join(header_lines)
    desc_text = (product.description or "").strip()

    full_body = f"{header_block}\nDescription: {desc_text}" if desc_text else header_block
    raw_chunks = split_text_intelligently(full_body, max_chars=max_chars, overlap=150)
    if not raw_chunks:
        raw_chunks = [header_block]

    base_meta = {
        "source_table": "products",
        "product_id": product.product_id,
        "name": product.name,
        "category": product.category,
        "subcategory": product.subcategory,
        "price": product.price,
        "original_price": product.original_price,
        "rating": product.rating,
        "in_stock": product.in_stock,
        "colors": colors,
        "variant_count": len(variants),
        "source_url": product.product_url or product.source_url,
        "image_url": product.local_image_path or product.image_url,
    }

    out: list[TextChunk] = []
    for idx, text in enumerate(raw_chunks):
        # Ensure subsequent chunks still retain product name & category context
        chunk_text = text if idx == 0 else f"Product: {product.name} ({product.category}, {price_str})\n{text}"
        c_hash = _sha256(chunk_text)
        out.append(
            TextChunk(
                embedding_id=f"products:{product.product_id}:{idx}",
                source_table="products",
                source_id=product.product_id,
                chunk_index=idx,
                chunk_text=chunk_text,
                content_hash=c_hash,
                metadata={**base_meta, "content_hash": c_hash, "chunk_index": idx},
            )
        )
    return out


def build_knowledge_chunks(doc: KnowledgeModel, max_chars: int = 1200) -> list[TextChunk]:
    """Builds semantic chunks for a knowledge base document."""
    prefix_parts = [
        f"Title: {doc.title}",
        f"Type: {doc.document_type} | Category: {doc.category}"
        + (f" | Region: {doc.applicable_region}" if doc.applicable_region else ""),
    ]
    if doc.question:
        prefix_parts.append(f"Question: {doc.question}")
    if doc.conditions:
        prefix_parts.append(f"Conditions: {'; '.join(str(c) for c in doc.conditions)}")
    prefix = "\n".join(prefix_parts)

    body = (doc.markdown or doc.content or "").strip()
    if not body:
        body = doc.title

    text_chunks = split_text_intelligently(body, max_chars=max_chars, overlap=180)
    if not text_chunks:
        text_chunks = [body]

    base_meta = {
        "source_table": "knowledge",
        "document_id": doc.document_id,
        "document_type": doc.document_type,
        "title": doc.title,
        "category": doc.category,
        "applicable_region": doc.applicable_region,
        "source_url": doc.source_url,
    }

    out: list[TextChunk] = []
    for idx, chunk_body in enumerate(text_chunks):
        chunk_text = f"{prefix}\n{chunk_body}"
        c_hash = _sha256(chunk_text)
        out.append(
            TextChunk(
                embedding_id=f"knowledge:{doc.document_id}:{idx}",
                source_table="knowledge",
                source_id=doc.document_id,
                chunk_index=idx,
                chunk_text=chunk_text,
                content_hash=c_hash,
                metadata={**base_meta, "content_hash": c_hash, "chunk_index": idx},
            )
        )
    return out
