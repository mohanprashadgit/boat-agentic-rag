from __future__ import annotations

from typing import Any, Literal, Optional
from pydantic import BaseModel, Field


class ProductVariant(BaseModel):
    variant_id: str
    sku: Optional[str] = None
    title: str
    color: Optional[str] = None
    price: Optional[float] = None
    original_price: Optional[float] = None
    in_stock: Optional[bool] = None
    image_url: Optional[str] = None
    local_image_path: Optional[str] = None


class ProductRecord(BaseModel):
    product_id: str
    sku: Optional[str] = None
    name: str
    brand: str = "boAt"
    category: str
    subcategory: Optional[str] = None
    series: Optional[str] = None
    description: str = ""
    highlights: list[str] = Field(default_factory=list)
    features: list[str] = Field(default_factory=list)
    tags: list[str] = Field(default_factory=list)
    price: Optional[float] = None
    original_price: Optional[float] = None
    discount_percentage: Optional[int] = None
    currency: str = "INR"
    rating: Optional[float] = None
    review_count: Optional[int] = None
    in_stock: Optional[bool] = None
    variants: list[ProductVariant] = Field(default_factory=list)
    specifications: dict[str, Any] = Field(default_factory=dict)
    offers: list[str] = Field(default_factory=list)
    warranty: Optional[str] = None
    package_contents: list[str] = Field(default_factory=list)
    country_of_origin: Optional[str] = None
    manufacturer: Optional[str] = None
    image_url: Optional[str] = None
    local_image_path: Optional[str] = None
    gallery_images: list[str] = Field(default_factory=list)
    local_gallery_images: list[str] = Field(default_factory=list)
    video_urls: list[str] = Field(default_factory=list)
    model_3d_url: Optional[str] = None
    product_url: str
    source_url: str
    scraped_at: str
    last_verified_at: str
    content_hash: str


class KnowledgeDocument(BaseModel):
    document_id: str
    document_type: str
    title: str
    category: str
    subcategory: Optional[str] = None
    question: Optional[str] = None
    content: str
    markdown: str = ""
    related_product_ids: list[str] = Field(default_factory=list)
    applicable_region: Optional[str] = None
    conditions: list[str] = Field(default_factory=list)
    source_url: str
    source_title: str
    source_section: Optional[str] = None
    page_number: Optional[int] = None
    published_at: Optional[str] = None
    scraped_at: str
    last_verified_at: str
    content_hash: str


class ImageRecord(BaseModel):
    image_id: str
    product_id: Optional[str] = None
    variant_id: Optional[str] = None
    original_url: str
    local_path: str
    source_page_url: str
    image_type: Literal[
        "main", "gallery", "variant", "banner", "support", "troubleshooting", "brand"
    ] = "gallery"
    mime_type: str
    file_size: int
    width: Optional[int] = None
    height: Optional[int] = None
    content_hash: str
    alt_text: Optional[str] = None
    downloaded_at: str


class VideoRecord(BaseModel):
    video_id: str
    title: str
    video_url: str
    thumbnail_url: Optional[str] = None
    related_product_id: Optional[str] = None
    source_url: str
    duration: Optional[str] = None
    local_path: Optional[str] = None


class ServiceCenterRecord(BaseModel):
    service_center_id: str
    centre_name: str
    state: Optional[str] = None
    city: Optional[str] = None
    address: str
    pin_code: Optional[str] = None
    contact_number: Optional[str] = None
    working_hours: Optional[str] = None
    supported_services: list[str] = Field(default_factory=list)
    supported_categories: list[str] = Field(default_factory=list)
    map_url: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    source_url: str
    last_verified_at: str


class ConflictRecord(BaseModel):
    conflict_id: str
    field: str
    source_a: str
    source_b: str
    value_a: Any
    value_b: Any
    publication_date_a: Optional[str] = None
    publication_date_b: Optional[str] = None
    conditions: list[str] = Field(default_factory=list)
    extracted_at: str
    resolution_status: Literal["unresolved", "preferred_a", "preferred_b"] = "unresolved"


class ScrapeStatus(BaseModel):
    state: Literal["idle", "running", "paused", "stopped", "completed", "error"] = "idle"
    discovered_pages: int = 0
    pending_pages: int = 0
    crawled_pages: int = 0
    failed_pages: int = 0
    blocked_pages: int = 0
    skipped_pages: int = 0
    unique_products: int = 0
    categories_count: int = 0
    product_variants: int = 0
    downloaded_images: int = 0
    image_failures: int = 0
    downloaded_documents: int = 0
    faq_records: int = 0
    customer_care_records: int = 0
    service_centers: int = 0
    policy_documents: int = 0
    knowledge_records: int = 0
    dataset_size_bytes: int = 0
    speed_pages_per_min: float = 0.0
    elapsed_seconds: float = 0.0
    progress_percent: float = 0.0
    recent_activity: list[str] = Field(default_factory=list)
    last_updated: str = ""
