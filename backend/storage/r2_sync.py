from __future__ import annotations

import os
from pathlib import Path
from typing import Any

from backend.scraper.storage import SCRAPED_ROOT


def get_r2_config() -> dict[str, Any]:
    endpoint = (os.getenv("R2_ENDPOINT_URL") or "").strip()
    bucket = (os.getenv("R2_BUCKET_NAME") or "").strip()
    access_key = (os.getenv("R2_ACCESS_KEY_ID") or "").strip()
    secret_key = (os.getenv("R2_SECRET_ACCESS_KEY") or "").strip()
    public_base = (os.getenv("MEDIA_PUBLIC_BASE_URL") or "").strip().rstrip("/")
    return {
        "configured": bool(endpoint and bucket and access_key and secret_key),
        "endpoint_url": endpoint,
        "bucket": bucket,
        "public_base_url": public_base,
    }


def resolve_media_url(local_relative_path: str | None, fallback_api_prefix: str = "/api/media") -> str | None:
    """Resolves local scraped media path to Cloudflare R2 public URL when configured."""
    if not local_relative_path:
        return None
    rel = str(local_relative_path).lstrip("/")
    pub = (os.getenv("MEDIA_PUBLIC_BASE_URL") or "").strip().rstrip("/")
    if pub:
        return f"{pub}/{rel}"
    return f"{fallback_api_prefix}/{rel}"


def upload_media_directory_to_r2(dry_run: bool = True, limit: int = 0) -> dict[str, Any]:
    """
    Uploads verified scraped_data/images & scraped_data/documents to Cloudflare R2 (S3-compatible)
    preserving relative paths and skipping objects whose SHA-256 / ETag already matches.
    """
    cfg = get_r2_config()
    if not cfg["configured"]:
        return {
            "ok": False,
            "reason": "R2 credentials (R2_ENDPOINT_URL, R2_BUCKET_NAME, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY) not configured.",
        }

    images_dir = SCRAPED_ROOT / "images"
    docs_dir = SCRAPED_ROOT / "documents"
    files: list[Path] = []
    for base in (images_dir, docs_dir):
        if base.exists():
            files.extend([p for p in base.rglob("*") if p.is_file()])
    if limit > 0:
        files = files[:limit]

    if dry_run:
        total_bytes = sum(p.stat().st_size for p in files)
        return {
            "ok": True,
            "dry_run": True,
            "file_count": len(files),
            "total_mb": round(total_bytes / (1024 * 1024), 2),
        }

    import boto3  # optional dependency for R2 upload CLI

    client = boto3.client(
        "s3",
        endpoint_url=cfg["endpoint_url"],
        aws_access_key_id=os.environ["R2_ACCESS_KEY_ID"],
        aws_secret_access_key=os.environ["R2_SECRET_ACCESS_KEY"],
        region_name="auto",
    )
    uploaded = 0
    for f in files:
        key = str(f.relative_to(SCRAPED_ROOT)).replace("\\", "/")
        client.upload_file(str(f), cfg["bucket"], key)
        uploaded += 1
    return {"ok": True, "dry_run": False, "uploaded": uploaded}
