from __future__ import annotations

from sqlalchemy import (
    Boolean,
    Float,
    ForeignKey,
    Index,
    Integer,
    JSON,
    String,
    Text,
    text,
)
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column
from sqlalchemy.types import UserDefinedType

from backend.db.database import engine, ensure_database_exists


class VectorType(UserDefinedType):
    """TiDB VECTOR(dim) column type."""

    cache_ok = True

    def __init__(self, dim: int = 1024) -> None:
        self.dim = dim

    def get_col_spec(self, **kw: object) -> str:
        return f"VECTOR({self.dim})"


class Base(DeclarativeBase):
    pass


class ProductModel(Base):
    __tablename__ = "products"

    product_id: Mapped[str] = mapped_column(String(256), primary_key=True)
    sku: Mapped[str | None] = mapped_column(String(128), nullable=True)
    name: Mapped[str] = mapped_column(String(512), nullable=False)
    brand: Mapped[str] = mapped_column(String(64), default="boAt")
    category: Mapped[str] = mapped_column(String(128), nullable=False, index=True)
    subcategory: Mapped[str | None] = mapped_column(String(128), nullable=True)
    series: Mapped[str | None] = mapped_column(String(128), nullable=True)
    description: Mapped[str] = mapped_column(Text, default="")
    highlights: Mapped[list] = mapped_column(JSON, default=list)
    features: Mapped[list] = mapped_column(JSON, default=list)
    tags: Mapped[list] = mapped_column(JSON, default=list)
    price: Mapped[float | None] = mapped_column(Float, nullable=True, index=True)
    original_price: Mapped[float | None] = mapped_column(Float, nullable=True)
    discount_percentage: Mapped[int | None] = mapped_column(Integer, nullable=True)
    currency: Mapped[str] = mapped_column(String(16), default="INR")
    rating: Mapped[float | None] = mapped_column(Float, nullable=True, index=True)
    review_count: Mapped[int | None] = mapped_column(Integer, nullable=True)
    in_stock: Mapped[bool | None] = mapped_column(Boolean, nullable=True, index=True)
    specifications: Mapped[dict] = mapped_column(JSON, default=dict)
    offers: Mapped[list] = mapped_column(JSON, default=list)
    warranty: Mapped[str | None] = mapped_column(String(256), nullable=True)
    image_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    local_image_path: Mapped[str | None] = mapped_column(String(512), nullable=True)
    gallery_images: Mapped[list] = mapped_column(JSON, default=list)
    local_gallery_images: Mapped[list] = mapped_column(JSON, default=list)
    video_urls: Mapped[list] = mapped_column(JSON, default=list)
    model_3d_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    product_url: Mapped[str] = mapped_column(Text, nullable=False)
    source_url: Mapped[str] = mapped_column(Text, nullable=False)
    scraped_at: Mapped[str] = mapped_column(String(64), nullable=False)
    last_verified_at: Mapped[str] = mapped_column(String(64), nullable=False)
    content_hash: Mapped[str] = mapped_column(String(64), nullable=False)

    __table_args__ = (
        Index("idx_products_cat_price", "category", "price"),
    )


class VariantModel(Base):
    __tablename__ = "variants"

    variant_id: Mapped[str] = mapped_column(String(256), primary_key=True)
    product_id: Mapped[str] = mapped_column(
        String(256), ForeignKey("products.product_id", ondelete="CASCADE"), nullable=False, index=True
    )
    sku: Mapped[str | None] = mapped_column(String(128), nullable=True)
    title: Mapped[str] = mapped_column(String(256), nullable=False)
    color: Mapped[str | None] = mapped_column(String(128), nullable=True, index=True)
    price: Mapped[float | None] = mapped_column(Float, nullable=True)
    original_price: Mapped[float | None] = mapped_column(Float, nullable=True)
    in_stock: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    image_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    local_image_path: Mapped[str | None] = mapped_column(String(512), nullable=True)


class MediaModel(Base):
    __tablename__ = "media"

    image_id: Mapped[str] = mapped_column(String(256), primary_key=True)
    product_id: Mapped[str | None] = mapped_column(
        String(256), ForeignKey("products.product_id", ondelete="CASCADE"), nullable=True, index=True
    )
    variant_id: Mapped[str | None] = mapped_column(String(256), nullable=True)
    original_url: Mapped[str] = mapped_column(Text, nullable=False)
    local_path: Mapped[str] = mapped_column(String(512), nullable=False)
    source_page_url: Mapped[str] = mapped_column(Text, nullable=False)
    image_type: Mapped[str] = mapped_column(String(32), default="gallery")
    mime_type: Mapped[str] = mapped_column(String(64), nullable=False)
    file_size: Mapped[int] = mapped_column(Integer, default=0)
    width: Mapped[int | None] = mapped_column(Integer, nullable=True)
    height: Mapped[int | None] = mapped_column(Integer, nullable=True)
    content_hash: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    alt_text: Mapped[str | None] = mapped_column(String(512), nullable=True)
    downloaded_at: Mapped[str] = mapped_column(String(64), nullable=False)


class KnowledgeModel(Base):
    __tablename__ = "knowledge"

    document_id: Mapped[str] = mapped_column(String(256), primary_key=True)
    document_type: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(512), nullable=False)
    category: Mapped[str] = mapped_column(String(128), nullable=False, index=True)
    subcategory: Mapped[str | None] = mapped_column(String(128), nullable=True)
    question: Mapped[str | None] = mapped_column(Text, nullable=True)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    markdown: Mapped[str] = mapped_column(Text, default="")
    related_product_ids: Mapped[list] = mapped_column(JSON, default=list)
    applicable_region: Mapped[str | None] = mapped_column(String(128), nullable=True)
    conditions: Mapped[list] = mapped_column(JSON, default=list)
    source_url: Mapped[str] = mapped_column(Text, nullable=False)
    source_title: Mapped[str] = mapped_column(String(512), default="")
    source_section: Mapped[str | None] = mapped_column(String(256), nullable=True)
    page_number: Mapped[int | None] = mapped_column(Integer, nullable=True)
    published_at: Mapped[str | None] = mapped_column(String(64), nullable=True)
    scraped_at: Mapped[str] = mapped_column(String(64), nullable=False)
    last_verified_at: Mapped[str] = mapped_column(String(64), nullable=False)
    content_hash: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    metadata_json: Mapped[dict] = mapped_column("metadata", JSON, default=dict)


class EmbeddingModel(Base):
    __tablename__ = "embeddings"

    embedding_id: Mapped[str] = mapped_column(String(256), primary_key=True)
    source_table: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    source_id: Mapped[str] = mapped_column(String(256), nullable=False, index=True)
    chunk_index: Mapped[int] = mapped_column(Integer, default=0)
    chunk_text: Mapped[str] = mapped_column(Text, nullable=False)
    embedding_model: Mapped[str] = mapped_column(String(64), default="BAAI/bge-m3")
    embedding: Mapped[object | None] = mapped_column(VectorType(1024), nullable=True)
    metadata_json: Mapped[dict] = mapped_column("metadata", JSON, default=dict)
    created_at: Mapped[str] = mapped_column(String(64), nullable=False)


class ChatSessionModel(Base):
    """Separate customer conversation persistence (does not touch the 5 RAG tables)."""

    __tablename__ = "chat_sessions"

    session_id: Mapped[str] = mapped_column(String(128), primary_key=True)
    customer_id: Mapped[str | None] = mapped_column(String(128), nullable=True, index=True)
    title: Mapped[str] = mapped_column(String(256), default="boAt Chat")
    language: Mapped[str] = mapped_column(String(32), default="English")
    status: Mapped[str] = mapped_column(String(32), default="active", index=True)
    requirements: Mapped[dict] = mapped_column(JSON, default=dict)
    product_ids: Mapped[list] = mapped_column(JSON, default=list)
    compared_ids: Mapped[list] = mapped_column(JSON, default=list)
    feedback: Mapped[str | None] = mapped_column(String(16), nullable=True)
    summary_json: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    summary_msg_count: Mapped[int] = mapped_column(Integer, default=0)
    message_count: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[str] = mapped_column(String(64), nullable=False)
    updated_at: Mapped[str] = mapped_column(String(64), nullable=False, index=True)


class ChatMessageModel(Base):
    """Individual messages linked to chat_sessions."""

    __tablename__ = "chat_messages"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    session_id: Mapped[str] = mapped_column(
        String(128), ForeignKey("chat_sessions.session_id", ondelete="CASCADE"), nullable=False, index=True
    )
    role: Mapped[str] = mapped_column(String(16), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    response_type: Mapped[str | None] = mapped_column(String(32), nullable=True)
    intent: Mapped[str | None] = mapped_column(String(64), nullable=True)
    product_ids: Mapped[list] = mapped_column(JSON, default=list)
    sources: Mapped[list] = mapped_column(JSON, default=list)
    created_at: Mapped[str] = mapped_column(String(64), nullable=False)


def init_schema() -> dict[str, object]:
    """Creates BOAT_RAG database and the exact 5 tables, verifying VECTOR(1024) compatibility."""
    if engine is None:
        raise RuntimeError("TiDB engine is not configured")
    ensure_database_exists()

    vector_supported = True
    try:
        Base.metadata.create_all(bind=engine)
    except Exception:
        # Fallback if VECTOR(1024) DDL isn't supported on a given cluster tier
        vector_supported = False
        with engine.connect() as conn:
            conn.execute(text("DROP TABLE IF EXISTS embeddings"))
            conn.commit()
        EmbeddingModel.__table__.c.embedding.type = JSON()  # type: ignore[assignment]
        Base.metadata.create_all(bind=engine)

    return {"database": engine.url.database, "vector_1024_supported": vector_supported}
