from __future__ import annotations

import json
import re
from datetime import datetime, timezone
from typing import Any, Optional

from bs4 import BeautifulSoup

from backend.schemas import (
    KnowledgeDocument,
    ProductRecord,
    ProductVariant,
    ServiceCenterRecord,
    VideoRecord,
)
from backend.scraper.storage import sanitize_slug, sha256_text


CATEGORY_MAP = {
    "wireless headphones": "Headphones",
    "headphones": "Headphones",
    "rockerz": "Headphones",
    "immortal": "Headphones",
    "bassheads": "Headphones",
    "true wireless earbuds": "Earbuds",
    "airdopes": "Earbuds",
    "earbuds": "Earbuds",
    "tws": "Earbuds",
    "nirvana": "Earbuds",
    "neckbands": "Neckbands",
    "neckband": "Neckbands",
    "wireless earphones": "Neckbands",
    "wireless speakers": "Speakers",
    "speakers": "Speakers",
    "stone": "Speakers",
    "party": "Speakers",
    "smart watches": "Smartwatches",
    "smartwatches": "Smartwatches",
    "smartwatch": "Smartwatches",
    "wave": "Smartwatches",
    "lunar": "Smartwatches",
    "storm": "Smartwatches",
    "watch": "Smartwatches",
    "soundbars": "Soundbars",
    "soundbar": "Soundbars",
    "aavante": "Soundbars",
    "home audio": "Soundbars",
}


def normalize_category(raw_type: str, title: str = "", tags: list[str] | None = None) -> str:
    combined = f"{raw_type} {title} {' '.join(tags or [])}".lower()
    if any(k in combined for k in ["limited edition", "marvel", "dc edition", "ipl edition", "netflix", "archies"]):
        return "Limited Edition"
    if any(k in combined for k in ["dashcam", "dash cam", "hive cam"]):
        return "Dashcams"
    if "projector" in combined:
        return "Projectors"
    if any(k in combined for k in ["misfit", "trimmer", "shaver", "grooming"]):
        return "Trimmers"
    if any(k in combined for k in ["energyshroom", "power bank", "powerbank"]):
        return "Power Banks"
    if any(k in combined for k in ["charger", "adapter", "data cable", "usb cable", "type-c cable", "lightning cable", "aux cable"]):
        return "Chargers and Cables"
    if any(k in combined for k in ["partypal", "party pal", "party speaker"]):
        return "Party Speakers"
    if "soundbar" in combined or "aavante" in combined:
        return "Soundbars"
    if any(k in combined for k in ["speaker", "stone ", "rugby", "blitz"]):
        return "Wireless Speakers"
    if any(k in combined for k in ["smart watch", "smartwatch", "watch ", "wave ", "lunar ", "storm ", "xplorer", "matrix", "enigma", "ultima", "crest", "cosmos", "xtend", "primia"]):
        return "Smart Watches"
    if any(k in combined for k in ["immortal", "gaming headphone", "gaming earbud"]):
        return "Gaming Series"
    if any(k in combined for k in ["neckband", "rockerz 255", "rockerz 245", "rockerz 261", "rockerz 235", "rockerz 330", "rockerz 333", "rockerz 103", "rockerz 110", "wireless earphone"]):
        return "Neckbands"
    if any(k in combined for k in ["wired earphone", "nirvanaa uno", "bassheads 100", "bassheads 102", "bassheads 103", "bassheads 122", "bassheads 152", "bassheads 162", "bassheads 172", "bassheads 225", "bassheads 242"]) or ("bassheads" in combined and "900" not in combined and "950" not in combined):
        return "Wired Earphones"
    if any(k in combined for k in ["airdopes", "nirvana ion", "tws", "true wireless", "earbud"]):
        return "True Wireless Earbuds"
    if any(k in combined for k in ["headphone", "rockerz", "bassheads 900", "bassheads 950", "nirvana 751"]):
        return "Headphones"
    return "Accessories"


def parse_float(val: Any) -> Optional[float]:
    if val is None:
        return None
    try:
        cleaned = re.sub(r"[^\d.]", "", str(val))
        return float(cleaned) if cleaned else None
    except ValueError:
        return None


def extract_specs_from_text(text: str) -> dict[str, Any]:
    specs: dict[str, Any] = {}
    patterns = {
        "battery_life": r"(\d+\s*(?:hours|hrs|h)\s*(?:playback|battery|total playback)?)",
        "driver_size": r"(\d+(?:\.\d+)?\s*mm\s*(?:dynamic\s*)?drivers?)",
        "bluetooth_version": r"(bluetooth\s*v?\d+\.\d+)",
        "gaming_latency": r"(\d+\s*ms\s*(?:low\s*latency|beast\s*mode)?)",
        "water_resistance": r"(ipx?\d{1,2})",
        "anc": r"(\d+\s*db\s*(?:hybrid\s*)?anc|active noise cancellation)",
        "fast_charging": r"(asap\s*charge[^.,;\n]*)",
    }
    lower = text.lower()
    for key, pat in patterns.items():
        m = re.search(pat, lower, re.IGNORECASE)
        if m:
            specs[key] = m.group(1).strip()
    return specs


def extract_product_page_fields(html: str, handle: str) -> dict:
    """Read product-scoped metadata and specification rows from the canonical page."""
    from lxml import html as lxml_html

    if not html.strip():
        return {}
    tree = lxml_html.fromstring(html)
    canonical = tree.xpath('//link[@rel="canonical"]/@href')
    if not canonical or canonical[0].rstrip("/").split("/")[-1] != handle:
        return {}
    meta = tree.xpath('//meta[@property="og:description" or @name="description"]/@content')
    description = next((value.strip() for value in meta if value.strip()), "")
    specs = {}
    highlights = []
    aliases = {"playtime": "battery_life", "playback_time": "battery_life", "beast_mode": "gaming_latency"}
    warranty = None
    for row in tree.xpath('//*[contains(concat(" ", normalize-space(@class), " "), " specs-item ")]'):
        label = row.xpath('.//*[contains(concat(" ", normalize-space(@class), " "), " spec-type ")]')
        value = row.xpath('.//*[contains(concat(" ", normalize-space(@class), " "), " spec ")]')
        if not label or not value:
            continue
        label_text = " ".join(label[0].text_content().split())
        key = re.sub(r"[^a-z0-9]+", "_", label_text.lower()).strip("_")
        text = " ".join(value[0].text_content().split())
        if not text or not key or key in {"name", "category"} or key.startswith(("mrp", "for_consumer")):
            continue
        if key == "warranty":
            warranty = text
        key = aliases.get(key, key)
        specs[key] = text
        if key in {"battery_life", "driver_size", "gaming_latency", "bluetooth_version", "water_resistance", "anc"}:
            highlights.append(f"{label_text}: {text}")
    return dict(description=description, specifications=specs, highlights=highlights,
                features=highlights, warranty=warranty)


def extract_shopify_product(
    product_json: dict[str, Any],
    html_text: Optional[str],
    source_url: str,
) -> tuple[ProductRecord, list[VideoRecord]]:
    now = datetime.now(timezone.utc).isoformat()
    handle = str(product_json.get("handle") or sanitize_slug(product_json.get("title", "product")))
    title = str(product_json.get("title") or handle).strip()
    body_html = str(product_json.get("body_html") or "")
    soup_body = BeautifulSoup(body_html, "lxml")
    description = re.sub(r"\s+", " ", soup_body.get_text(" ", strip=True))

    tags_raw = product_json.get("tags") or []
    tags = [t.strip() for t in tags_raw] if isinstance(tags_raw, list) else [
        t.strip() for t in str(tags_raw).split(",") if t.strip()
    ]
    raw_type = str(product_json.get("product_type") or "")
    category = normalize_category(raw_type, title, tags)

    variants_raw = product_json.get("variants") or []
    variants: list[ProductVariant] = []
    prices: list[float] = []
    orig_prices: list[float] = []
    any_in_stock = False

    images_raw = product_json.get("images") or []
    image_id_to_src = {str(img.get("id")): img.get("src") for img in images_raw if img.get("src")}
    gallery_images = [img.get("src") for img in images_raw if img.get("src")]

    for v in variants_raw:
        p = parse_float(v.get("price"))
        cp = parse_float(v.get("compare_at_price"))
        avail = v.get("available")
        if avail is None and isinstance(v.get("inventory_quantity"), int):
            avail = v["inventory_quantity"] > 0
        if avail:
            any_in_stock = True
        if p is not None and p > 0:
            prices.append(p)
        if cp is not None and cp > 0:
            orig_prices.append(cp)
        v_img = image_id_to_src.get(str(v.get("image_id"))) if v.get("image_id") else None
        if not v_img and isinstance(v.get("featured_image"), dict):
            v_img = v["featured_image"].get("src")
        variants.append(
            ProductVariant(
                variant_id=str(v.get("id") or sanitize_slug(str(v.get("title", "default")))),
                sku=v.get("sku") or None,
                title=str(v.get("title") or "Default"),
                color=str(v.get("option1") or "").strip() or None,
                price=p,
                original_price=cp,
                in_stock=avail,
                image_url=v_img,
            )
        )

    main_price = min(prices) if prices else None
    orig_price = max(orig_prices) if orig_prices else None
    discount_pct: Optional[int] = None
    if main_price is not None and orig_price is not None and orig_price > main_price:
        discount_pct = round(((orig_price - main_price) / orig_price) * 100)

    rating: Optional[float] = None
    review_count: Optional[int] = None
    video_records: list[VideoRecord] = []
    extra_text = description

    if html_text:
        soup = BeautifulSoup(html_text, "lxml")
        for script in soup.find_all("script", attrs={"type": "application/ld+json"}):
            try:
                ld = json.loads(script.string or "{}")
                items = ld if isinstance(ld, list) else [ld]
                for item in items:
                    agg = item.get("aggregateRating") if isinstance(item, dict) else None
                    if isinstance(agg, dict):
                        rating = parse_float(agg.get("ratingValue")) or rating
                        rc = parse_float(agg.get("reviewCount"))
                        if rc is not None:
                            review_count = int(rc)
            except Exception:
                pass
        for vid in soup.find_all(["video", "source"]):
            vsrc = vid.get("src")
            if vsrc and vsrc.startswith("http"):
                video_records.append(
                    VideoRecord(
                        video_id=f"{handle}-{sha256_text(vsrc)[:8]}",
                        title=f"{title} Video",
                        video_url=vsrc,
                        related_product_id=handle,
                        source_url=source_url,
                    )
                )
        extra_text = f"{description} {soup.get_text(' ', strip=True)[:4000]}"

    specs = extract_specs_from_text(extra_text)
    highlights = [li.get_text(" ", strip=True) for li in soup_body.find_all("li") if li.get_text(strip=True)][:6]
    content_hash = sha256_text(json.dumps({"id": handle, "price": main_price, "desc": description}, sort_keys=True))

    page = extract_product_page_fields(html_text, handle) if html_text else {}
    description = description or page.get("description", "")
    specs.update(page.get("specifications", {}))
    highlights = highlights or page.get("highlights", [])
    warranty_match = re.search(r"\b(\d+)\s*[- ]?\s*(years?|months?)\s+(?:manufacturer(?:’s|\x27s)?\s+)?warranty\b", description, re.I)
    warranty = page.get("warranty") or specs.get("warranty")
    if not warranty and warranty_match:
        warranty = f"{warranty_match[1]} {warranty_match[2].title()}"

    record = ProductRecord(
        product_id=handle,
        sku=variants[0].sku if variants else None,
        name=title,
        brand="boAt",
        category=category,
        subcategory=raw_type or None,
        description=description,
        highlights=highlights,
        features=page.get("features", []),
        tags=tags[:12],
        price=main_price,
        original_price=orig_price,
        discount_percentage=discount_pct,
        currency="INR",
        rating=rating,
        review_count=review_count,
        in_stock=any_in_stock if variants else None,
        variants=variants,
        specifications=specs,
        warranty=warranty,
        image_url=gallery_images[0] if gallery_images else None,
        gallery_images=gallery_images[:8],
        video_urls=[v.video_url for v in video_records],
        model_3d_url=None,
        product_url=source_url,
        source_url=source_url,
        scraped_at=now,
        last_verified_at=now,
        content_hash=content_hash,
    )
    return record, video_records


def _classify_faq_topic(q: str, url: str) -> str:
    combined = f"{q} {url}".lower()
    if any(k in combined for k in ["warranty", "claim", "guarantee"]):
        return "Warranty"
    if any(k in combined for k in ["return", "refund", "replace", "cancel"]):
        return "Returns & Refunds"
    if any(k in combined for k in ["deliver", "ship", "pin", "track", "dispatch", "order"]):
        return "Delivery & Orders"
    if any(k in combined for k in ["pay", "cod", "emi", "upi", "card"]):
        return "Payment"
    if any(k in combined for k in ["bluetooth", "pair", "reset", "charge", "earbud", "connect", "trouble"]):
        return "Troubleshooting"
    return "FAQ"


def extract_knowledge_from_html(
    url: str,
    html_text: str,
    markdown_text: str,
    doc_type: str,
    category: str,
) -> tuple[list[KnowledgeDocument], dict[str, Any], list[ServiceCenterRecord], list[str]]:
    now = datetime.now(timezone.utc).isoformat()
    soup = BeautifulSoup(html_text, "lxml")
    title = soup.title.get_text(" ", strip=True) if soup.title else url

    # Discover any PDF links before decomposing
    pdf_urls: list[str] = []
    for a in soup.find_all("a", href=True):
        href = str(a["href"]).strip()
        if ".pdf" in href.lower() and href.startswith("http"):
            pdf_urls.append(href)

    for tag in soup(["script", "style", "noscript"]):
        tag.decompose()

    main = soup.find("main") or soup.body or soup
    clean_text = re.sub(r"\s+", " ", main.get_text(" ", strip=True)).strip()

    docs: list[KnowledgeDocument] = []
    if clean_text and len(clean_text) > 40:
        doc_id = f"{sanitize_slug(doc_type)}-{sha256_text(url)[:10]}"
        docs.append(
            KnowledgeDocument(
                document_id=doc_id,
                document_type=doc_type,
                title=title[:180],
                category=category,
                content=clean_text[:8000],
                markdown=markdown_text[:10000],
                source_url=url,
                source_title=title[:180],
                scraped_at=now,
                last_verified_at=now,
                content_hash=sha256_text(clean_text),
            )
        )

    # 1. Extract structured FAQ Q&A pairs from headings, summaries, dt/dd, and strong/b question lines
    seen_q: set[str] = set()
    for q_el in main.find_all(["h2", "h3", "h4", "summary", "button", "dt", "strong", "p"]):
        q_text = re.sub(r"\s+", " ", q_el.get_text(" ", strip=True))
        if not (12 < len(q_text) < 220 and q_text.endswith("?")):
            continue
        if q_text in seen_q:
            continue
        ans_el = q_el.find_next_sibling(["p", "div", "ul", "dd", "ol"])
        ans_text = re.sub(r"\s+", " ", ans_el.get_text(" ", strip=True)) if ans_el else ""
        if len(ans_text) >= 15:
            seen_q.add(q_text)
            docs.append(
                KnowledgeDocument(
                    document_id=f"faq-{sha256_text(url + q_text)[:10]}",
                    document_type="faq",
                    title=q_text[:180],
                    category=_classify_faq_topic(q_text, url),
                    question=q_text,
                    content=ans_text[:2000],
                    markdown=f"### {q_text}\n\n{ans_text[:2000]}",
                    source_url=url,
                    source_title=title[:180],
                    source_section=q_text[:120],
                    scraped_at=now,
                    last_verified_at=now,
                    content_hash=sha256_text(q_text + ans_text),
                )
            )

    # 2. Extract Q&A from Markdown headings/questions as fallback
    for m in re.finditer(r"(?:^|\n)#{1,4}\s+([^\n?]{10,180}\?)\s*\n+([^\n#]{15,1200})", markdown_text):
        q_text = m.group(1).strip()
        ans_text = re.sub(r"\s+", " ", m.group(2)).strip()
        if q_text not in seen_q:
            seen_q.add(q_text)
            docs.append(
                KnowledgeDocument(
                    document_id=f"faq-{sha256_text(url + q_text)[:10]}",
                    document_type="faq",
                    title=q_text[:180],
                    category=_classify_faq_topic(q_text, url),
                    question=q_text,
                    content=ans_text[:2000],
                    markdown=f"### {q_text}\n\n{ans_text[:2000]}",
                    source_url=url,
                    source_title=title[:180],
                    source_section=q_text[:120],
                    scraped_at=now,
                    last_verified_at=now,
                    content_hash=sha256_text(q_text + ans_text),
                )
            )

    # Customer care contacts
    phones = sorted(set(re.findall(r"(?:\+91[\s-]?)?[0-9]{3,5}[\s-]?[0-9]{6,8}", clean_text)))
    emails = sorted(set(re.findall(r"[a-zA-Z0-9._%+-]+@imaginemarketingindia\.com|[a-zA-Z0-9._%+-]+@boat-lifestyle\.com", clean_text, re.I)))
    wa_links = [a.get("href") for a in soup.find_all("a", href=True) if "wa.me" in a["href"] or "whatsapp" in a["href"].lower()]
    care_info = {
        "phones": [p.strip() for p in phones if len(re.sub(r"\D", "", p)) >= 10][:10],
        "emails": emails[:10],
        "whatsapp_links": list(dict.fromkeys(wa_links))[:5],
        "source_url": url,
        "verified_at": now,
    }

    # Service centres
    centres: list[ServiceCenterRecord] = []
    if "service-center" in url.lower() or "service centre" in clean_text.lower():
        for block in main.find_all(["tr", "li", "div"]):
            b_text = re.sub(r"\s+", " ", block.get_text(" ", strip=True))
            pin_m = re.search(r"\b([1-9][0-9]{5})\b", b_text)
            if pin_m and 30 < len(b_text) < 400:
                centres.append(
                    ServiceCenterRecord(
                        service_center_id=f"sc-{sha256_text(b_text)[:10]}",
                        centre_name=b_text.split(",")[0][:80],
                        address=b_text,
                        pin_code=pin_m.group(1),
                        source_url=url,
                        last_verified_at=now,
                    )
                )
    return docs, care_info, centres[:200], list(dict.fromkeys(pdf_urls))


def extract_pdf_text(pdf_bytes: bytes, url: str, title: str) -> list[KnowledgeDocument]:
    import pymupdf

    now = datetime.now(timezone.utc).isoformat()
    out: list[KnowledgeDocument] = []
    with pymupdf.open(stream=pdf_bytes, filetype="pdf") as doc:
        for idx, page in enumerate(doc, start=1):
            text = re.sub(r"\s+", " ", page.get_text("text") or "").strip()
            if text:
                out.append(
                    KnowledgeDocument(
                        document_id=f"pdf-{sha256_text(url)[:8]}-p{idx}",
                        document_type="manual_pdf",
                        title=title,
                        category="Product Guide",
                        content=text[:6000],
                        markdown=text[:6000],
                        source_url=url,
                        source_title=title,
                        page_number=idx,
                        scraped_at=now,
                        last_verified_at=now,
                        content_hash=sha256_text(text),
                    )
                )
    return out
