from __future__ import annotations

from io import BytesIO
import pytest
from fastapi.testclient import TestClient
from PIL import Image

from backend.main import app
from backend.schemas import KnowledgeDocument, ProductRecord
from backend.scraper.cleaner import detect_conflicts
from backend.scraper.discovery import (
    RobotsGuard,
    classify_url,
    is_allowed_page_url,
    is_regional_duplicate,
    normalize_url,
)
from backend.scraper.extractors import (
    extract_knowledge_from_html,
    extract_shopify_product,
    extract_specs_from_text,
    normalize_category,
)


@pytest.fixture
def staff(monkeypatch, tmp_path):
    import secrets
    from backend.access import password_hash
    salt = secrets.token_hex(16)
    password = secrets.token_urlsafe(24)
    monkeypatch.setenv("BOAT_CUSTOMER_SECRET",secrets.token_urlsafe(48))
    monkeypatch.setenv("BOAT_SESSION_DB", str(tmp_path / "session.db"))
    monkeypatch.setenv("BOAT_ADMIN_USER", "test-operator")
    monkeypatch.setenv("BOAT_ADMIN_HASH", salt + ":" + password_hash(password, salt))
    client = TestClient(app)
    assert client.get("/api/admin/knowledge-gaps").status_code == 401
    assert client.post("/api/access/login", json={"username":"test-operator","password":password}).is_success
    return client


def test_access_and_consent(staff):
    assert staff.get("/api/access/session").is_success
    assert staff.post("/api/access/logout").is_success
    assert staff.get("/api/access/session").status_code == 401
    assert staff.get("/api/access/customer").status_code == 401
    assert staff.post("/api/access/consent").is_success
    assert staff.get("/api/access/customer").is_success
    for _ in range(5):
        assert staff.post("/api/access/login", json={"username":"bad","password":"invalid"}).status_code == 401
    assert staff.post("/api/access/login", json={"username":"bad","password":"invalid"}).status_code == 429


def test_url_normalization_and_allowlist() -> None:
    raw = "https://boat-lifestyle.com/products/rockerz-450/?utm_source=google&oseid=123#top"
    norm = normalize_url(raw)
    assert norm == "https://www.boat-lifestyle.com/products/rockerz-450"
    assert is_allowed_page_url(norm)
    assert not is_allowed_page_url("https://evil.example.com/products/rockerz-450")
    assert classify_url(norm) == "product"


def test_robots_guard_blocks_restricted_paths() -> None:
    guard = RobotsGuard()
    assert not guard.can_fetch("https://www.boat-lifestyle.com/checkout")
    assert not guard.can_fetch("https://www.boat-lifestyle.com/cart/add")
    assert not guard.can_fetch("https://support.boat-lifestyle.com/login")
    assert guard.can_fetch("https://www.boat-lifestyle.com/products/rockerz-450")


def test_shopify_product_extractor_and_validation() -> None:
    sample = {
        "handle": "rockerz-450",
        "title": "boAt Rockerz 450",
        "product_type": "Wireless Headphones",
        "body_html": "<ul><li>40mm Dynamic Drivers</li><li>15 Hours Playback</li></ul><p>1 year warranty.</p>",
        "tags": ["Headphones", "Rockerz"],
        "variants": [
            {"id": 101, "sku": "R450-BLK", "title": "Luscious Black", "option1": "Black", "price": "999.00", "compare_at_price": "2990.00", "available": True}
        ],
        "images": [{"id": 1, "src": "https://cdn.shopify.com/s/files/1/rockerz.png"}],
    }
    prod, _ = extract_shopify_product(sample, None, "https://www.boat-lifestyle.com/products/rockerz-450")
    assert isinstance(prod, ProductRecord)
    assert prod.category == "Headphones"
    assert prod.price == 999.0
    assert prod.original_price == 2990.0
    assert prod.discount_percentage == 67
    assert prod.in_stock is True
    assert prod.warranty == "1 Year"
    assert "driver_size" in prod.specifications


def test_spec_and_category_normalization() -> None:
    assert normalize_category("", "boAt Airdopes 161") == "True Wireless Earbuds"
    assert normalize_category("", "boAt Stone 352") == "Wireless Speakers"
    assert normalize_category("", "boAt Bassheads 102") == "Wired Earphones"
    assert normalize_category("", "boAt Wave Call 2") == "Smart Watches"
    specs = extract_specs_from_text("Features 40ms BEAST Mode, IPX5 water resistance, and 10mm drivers.")
    assert "gaming_latency" in specs
    assert "water_resistance" in specs


def test_conflict_detection() -> None:
    d1 = KnowledgeDocument(
        document_id="w1",
        document_type="policy",
        title="Warranty A",
        category="Policy",
        content="Standard 1 year warranty on all audio devices.",
        source_url="https://www.boat-lifestyle.com/pages/warranty-a",
        source_title="Warranty A",
        scraped_at="2026-12-24T00:00:00Z",
        last_verified_at="2026-12-24T00:00:00Z",
        content_hash="aaa",
    )
    d2 = KnowledgeDocument(
        document_id="w2",
        document_type="policy",
        title="Warranty B",
        category="Policy",
        content="Extended 2 year warranty on select Nirvana models.",
        source_url="https://www.boat-lifestyle.com/pages/warranty-b",
        source_title="Warranty B",
        scraped_at="2026-12-24T00:00:00Z",
        last_verified_at="2026-12-24T00:00:00Z",
        content_hash="bbb",
    )
    conflicts = detect_conflicts([d1, d2])
    assert len(conflicts) == 1
    assert conflicts[0].field == "warranty_policy_summary"


def test_pillow_image_integrity_check() -> None:
    buf = BytesIO()
    Image.new("RGB", (64, 64), color=(255, 0, 51)).save(buf, format="PNG")
    raw = buf.getvalue()
    with Image.open(BytesIO(raw)) as im:
        im.verify()


def test_fastapi_endpoints_and_traversal_guard(staff) -> None:
    client = staff
    r_status = client.get("/api/scraping/status")
    assert r_status.status_code == 200
    assert "state" in r_status.json()

    r_prods = client.get("/api/products")
    assert r_prods.status_code == 200
    assert "products" in r_prods.json()

    r_trav = client.get("/api/media/../../backend/main.py")
    assert r_trav.status_code == 404


def test_regional_duplicate_and_faq_extraction() -> None:
    assert is_regional_duplicate("https://www.boat-lifestyle.com/en-ae/products/rockerz-450")
    assert not is_regional_duplicate("https://www.boat-lifestyle.com/products/rockerz-450")

    html = """
    <html><head><title>boAt FAQs</title></head><body><main>
      <h3>How do I claim my boAt warranty?</h3>
      <p>Register on support.boat-lifestyle.com with your invoice and serial number.</p>
    </main></body></html>
    """
    docs, _, _, _ = extract_knowledge_from_html(
        "https://www.boat-lifestyle.com/pages/frequently-asked-questions",
        html,
        "",
        "faq",
        "FAQ",
    )
    assert any(d.document_type == "faq" and "warranty" in (d.question or "").lower() for d in docs)


def test_tidb_database_status_and_queries(staff) -> None:
    client = staff
    r_db = client.get("/api/database/status")
    assert r_db.status_code == 200
    data = r_db.json()
    assert data["connected"] is True
    assert data["database"] == "BOAT_RAG"
    assert data["vector_compatible"] is True
    assert data["embedding_count"] >= 0
    table_map = {t["name"]: t["rows"] for t in data["tables"]}
    assert set(table_map.keys()) == {"products", "variants", "media", "knowledge", "embeddings"}
    assert table_map["products"] == 1066
    assert table_map["variants"] == 2930
    assert table_map["media"] == 2114
    assert table_map["knowledge"] == 2223
    assert table_map["embeddings"] == data["embedding_count"]

    # SQL filter queries & relationships
    r_prods = client.get("/api/products", params={"category": "Headphones", "max_price": 2000, "limit": 5})
    assert r_prods.status_code == 200
    prods = r_prods.json()["products"]
    assert len(prods) > 0
    for p in prods:
        assert p["category"] == "Headphones"
        assert (p["price"] or 0) <= 2000

    # Product detail with variants and media
    first_id = prods[0]["product_id"]
    r_detail = client.get(f"/api/products/{first_id}")
    assert r_detail.status_code == 200
    detail = r_detail.json()
    assert detail["product_id"] == first_id
    assert isinstance(detail.get("variants"), list)

    # Table inspector endpoint
    r_tbl = client.get("/api/database/table/products", params={"q": "Rockerz", "limit": 5})
    assert r_tbl.status_code == 200
    tbl = r_tbl.json()
    assert tbl["total"] > 0
    assert len(tbl["rows"]) > 0
    assert any(c["name"] == "product_id" for c in tbl["columns"])


def test_rag_chunking_and_stats_endpoint(staff) -> None:
    from backend.db.models import KnowledgeModel, ProductModel, VariantModel
    from backend.rag.chunking import (
        build_knowledge_chunks,
        build_product_chunks,
        split_text_intelligently,
    )

    long_text = "\n\n".join([f"Paragraph {i}: boAt Signature Sound with 40mm drivers." for i in range(40)])
    parts = split_text_intelligently(long_text, max_chars=500, overlap=80)
    assert len(parts) > 2
    assert all(len(p) <= 650 for p in parts)

    p = ProductModel(
        product_id="test-rockerz-450",
        name="boAt Rockerz 450",
        brand="boAt",
        category="Headphones",
        price=1499.0,
        original_price=3990.0,
        discount_percentage=62,
        rating=4.4,
        review_count=1200,
        in_stock=True,
        description="Wireless Bluetooth headphones with 15 hours playback.",
        highlights=["40mm Drivers", "15H Playback"],
        features=["Bluetooth v4.2"],
        tags=["headphones", "wireless"],
        specifications={"Driver Size": "40mm", "Playback": "15 Hours"},
        offers=[],
        warranty="1 Year",
        gallery_images=[],
        local_gallery_images=[],
        video_urls=[],
        product_url="https://www.boat-lifestyle.com/products/rockerz-450",
        source_url="https://www.boat-lifestyle.com/products/rockerz-450",
        scraped_at="2026-12-24T00:00:00Z",
        last_verified_at="2026-12-24T00:00:00Z",
        content_hash="abc123",
    )
    v = VariantModel(
        variant_id="v1",
        product_id="test-rockerz-450",
        title="Luscious Black",
        color="Luscious Black",
        price=1499.0,
        in_stock=True,
    )
    p_chunks = build_product_chunks(p, [v])
    assert len(p_chunks) >= 1
    assert p_chunks[0].embedding_id == "products:test-rockerz-450:0"
    assert "Luscious Black" in p_chunks[0].chunk_text
    assert p_chunks[0].metadata["content_hash"] == p_chunks[0].content_hash

    k = KnowledgeModel(
        document_id="doc-warranty-1",
        document_type="policy",
        title="boAt Warranty Policy",
        category="Warranty",
        content="All boAt products carry a 1-year manufacturing defect warranty.",
        markdown="All boAt products carry a 1-year manufacturing defect warranty.",
        related_product_ids=[],
        conditions=["Invoice required"],
        source_url="https://www.boat-lifestyle.com/pages/warranty-support",
        scraped_at="2026-12-24T00:00:00Z",
        last_verified_at="2026-12-24T00:00:00Z",
        content_hash="k123",
        metadata_json={},
    )
    k_chunks = build_knowledge_chunks(k)
    assert len(k_chunks) == 1
    assert k_chunks[0].embedding_id == "knowledge:doc-warranty-1:0"

    client = staff
    r_stats = client.get("/api/rag/stats")
    assert r_stats.status_code == 200
    st = r_stats.json()
    assert st["model"] == "BAAI/bge-m3"
    assert st["dimensions"] == 1024


