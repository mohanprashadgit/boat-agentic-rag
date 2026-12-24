from __future__ import annotations

from datetime import datetime, timezone
from io import BytesIO
from pathlib import Path
from typing import Optional

import httpx
from PIL import Image

from backend.schemas import ImageRecord
from backend.scraper.discovery import is_allowed_media_url
from backend.scraper.storage import SCRAPED_ROOT, sanitize_slug, sha256_bytes

MAX_IMAGE_BYTES = 15 * 1024 * 1024  # 15 MB safety limit
ALLOWED_IMAGE_FORMATS = {
    "PNG": ("png", "image/png"),
    "JPEG": ("jpg", "image/jpeg"),
    "WEBP": ("webp", "image/webp"),
    "GIF": ("gif", "image/gif"),
}


class MediaDownloader:
    def __init__(self) -> None:
        self.hash_to_local: dict[str, str] = {}

    async def download_image(
        self,
        client: httpx.AsyncClient,
        url: str,
        category: str,
        product_id: str,
        source_page_url: str,
        filename_stem: str = "main",
        image_type: str = "gallery",
        variant_id: Optional[str] = None,
        alt_text: Optional[str] = None,
    ) -> Optional[ImageRecord]:
        if not url or not is_allowed_media_url(url):
            return None
        # Skip tracking pixels / tiny icons
        lower = url.lower()
        if any(skip in lower for skip in ["pixel", "favicon", "1x1", "spacer"]):
            return None

        try:
            resp = await client.get(url, timeout=20, follow_redirects=True)
            if resp.status_code != 200:
                return None
            content_type = resp.headers.get("content-type", "").lower()
            if "text/html" in content_type:
                return None
            raw = resp.content
            if not raw or len(raw) > MAX_IMAGE_BYTES or len(raw) < 256:
                return None
        except Exception:
            return None

        content_hash = sha256_bytes(raw)
        cat_slug = sanitize_slug(category, "accessories")
        prod_slug = sanitize_slug(product_id, "product")
        stem_slug = sanitize_slug(filename_stem, "img")

        # Validate actual image integrity via Pillow (or SVG header)
        width: Optional[int] = None
        height: Optional[int] = None
        if "svg" in content_type or lower.endswith(".svg"):
            if b"<svg" not in raw[:512].lower():
                return None
            ext, mime = "svg", "image/svg+xml"
        else:
            try:
                with Image.open(BytesIO(raw)) as im:
                    im.verify()
                with Image.open(BytesIO(raw)) as im2:
                    fmt = (im2.format or "").upper()
                    if fmt not in ALLOWED_IMAGE_FORMATS:
                        return None
                    ext, mime = ALLOWED_IMAGE_FORMATS[fmt]
                    width, height = im2.size
            except Exception:
                return None

        # Deduplicate by content hash
        if content_hash in self.hash_to_local:
            local_rel = self.hash_to_local[content_hash]
        else:
            target_dir = SCRAPED_ROOT / "images" / cat_slug / prod_slug
            if variant_id:
                target_dir = target_dir / "variants"
            target_dir.mkdir(parents=True, exist_ok=True)
            target_file = target_dir / f"{stem_slug}.{ext}"
            target_file.write_bytes(raw)
            local_rel = target_file.relative_to(SCRAPED_ROOT).as_posix()
            self.hash_to_local[content_hash] = local_rel

        return ImageRecord(
            image_id=f"{prod_slug}-{stem_slug}-{content_hash[:8]}",
            product_id=product_id,
            variant_id=variant_id,
            original_url=url,
            local_path=local_rel,
            source_page_url=source_page_url,
            image_type=image_type,  # type: ignore[arg-type]
            mime_type=mime,
            file_size=len(raw),
            width=width,
            height=height,
            content_hash=content_hash,
            alt_text=alt_text,
            downloaded_at=datetime.now(timezone.utc).isoformat(),
        )
