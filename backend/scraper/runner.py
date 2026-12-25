from __future__ import annotations

import asyncio
from datetime import datetime, timezone
import os
import time
from typing import Any

import httpx
from tenacity import retry, stop_after_attempt, wait_exponential

from backend.schemas import (
    KnowledgeDocument,
    ProductRecord,
    ScrapeStatus,
    ServiceCenterRecord,
    VideoRecord,
)
from backend.scraper.cleaner import (
    deduplicate_knowledge,
    deduplicate_products,
    detect_conflicts,
    write_reports,
    write_tidb_exports,
)
from backend.scraper.discovery import (
    RobotsGuard,
    SEED_URLS,
    classify_url,
    fetch_sitemap_urls,
    normalize_url,
)
from backend.scraper.extractors import (
    extract_knowledge_from_html,
    extract_pdf_text,
    extract_shopify_product,
)
from backend.scraper.media import MediaDownloader
from backend.scraper.storage import (
    SCRAPED_ROOT,
    append_jsonl,
    atomic_write_json,
    atomic_write_jsonl,
    dir_size_bytes,
    ensure_scraped_dirs,
    read_jsonl,
    sanitize_slug,
    sha256_bytes,
)

os.environ.setdefault("CRAWL4AI_NO_CLOUD_NOTICE", "1")


class ScrapeManager:
    def __init__(self) -> None:
        ensure_scraped_dirs()
        self.status = ScrapeStatus(last_updated=datetime.now(timezone.utc).isoformat())
        self._pause_event = asyncio.Event()
        self._pause_event.set()
        self._stop_requested = False
        self._task: asyncio.Task[None] | None = None
        self._logs: list[str] = []
        self._load_existing_summary()

    def _log(self, msg: str) -> None:
        ts = datetime.now().strftime("%H:%M:%S")
        line = f"[{ts}] {msg}"
        self._logs.append(line)
        self._logs = self._logs[-250:]
        self.status.recent_activity = self._logs[-10:]
        self.status.last_updated = datetime.now(timezone.utc).isoformat()
        with (SCRAPED_ROOT / "logs" / "scraping.log").open("a", encoding="utf-8") as fh:
            fh.write(line + "\n")

    def _load_existing_summary(self) -> None:
        summary_path = SCRAPED_ROOT / "metadata" / "scrape_summary.json"
        if summary_path.exists():
            try:
                import json

                data = json.loads(summary_path.read_text(encoding="utf-8"))
                self.status = ScrapeStatus(**data)
                return
            except Exception:
                pass
        products = read_jsonl(SCRAPED_ROOT / "products" / "products.jsonl")
        if products:
            self.status.unique_products = len(products)
            self.status.categories_count = len({p.get("category") for p in products if p.get("category")})
            self.status.product_variants = sum(len(p.get("variants", [])) for p in products)
            self.status.dataset_size_bytes = dir_size_bytes(SCRAPED_ROOT)

    def start(self, max_products: int = 0, max_support: int = 0) -> ScrapeStatus:
        if self._task and not self._task.done():
            return self.status
        self._stop_requested = False
        self._pause_event.set()
        self._task = asyncio.create_task(self.run_crawl(max_products=max_products, max_support=max_support))
        return self.status

    def pause(self) -> ScrapeStatus:
        self._pause_event.clear()
        self.status.state = "paused"
        self._log("INFO Crawl paused by operator")
        return self.status

    def resume(self) -> ScrapeStatus:
        self._pause_event.set()
        if self._task and not self._task.done():
            self.status.state = "running"
        self._log("INFO Crawl resumed by operator")
        return self.status

    def stop(self) -> ScrapeStatus:
        self._stop_requested = True
        self._pause_event.set()
        self.status.state = "stopped"
        self._log("INFO Stop requested by operator")
        return self.status

    @retry(stop=stop_after_attempt(3), wait=wait_exponential(min=1, max=6))
    async def _get_with_retry(self, client: httpx.AsyncClient, url: str) -> httpx.Response:
        resp = await client.get(url, timeout=25, follow_redirects=True)
        if resp.status_code == 429:
            raise RuntimeError("Rate limited (429)")
        return resp

    async def run_crawl(self, max_products: int = 0, max_support: int = 0) -> None:
        """Full permitted boAt crawl. max_products=0 / max_support=0 means no artificial cap."""
        start_time = time.monotonic()
        self.status.state = "running"
        self.status.failed_pages = 0
        self.status.blocked_pages = 0
        self.status.crawled_pages = 0
        self.status.image_failures = 0
        self._log("INFO Starting Phase 2.1 full permitted Crawl4AI + Playwright boAt crawl")

        headers = {"User-Agent": "boAt-RAG-ResearchBot/1.0 (+local-phase2-dev)"}
        robots = RobotsGuard(headers["User-Agent"])
        media = MediaDownloader()

        # Pre-seed hash map from existing image_mapping.jsonl to reuse downloaded images
        existing_images = read_jsonl(SCRAPED_ROOT / "images" / "image_mapping.jsonl")
        for im in existing_images:
            rel = im.get("local_path")
            h = im.get("content_hash")
            if rel and h and (SCRAPED_ROOT / rel).exists():
                media.hash_to_local[h] = rel

        products: list[ProductRecord] = []
        knowledge: list[KnowledgeDocument] = []
        images_meta = []
        videos_meta: list[VideoRecord] = []
        service_centers: list[ServiceCenterRecord] = []
        care_records: list[dict[str, Any]] = []
        failed_urls: list[dict[str, str]] = []
        url_registry: list[dict[str, str]] = []
        downloaded_pdfs = 0

        async with httpx.AsyncClient(headers=headers) as client:
            await robots.load(client)
            self._log("INFO Loaded robots.txt for www.boat-lifestyle.com & support.boat-lifestyle.com")

            # 1. Discover ALL primary URLs from sitemaps
            www_urls, skipped_regional = await fetch_sitemap_urls(
                client, "https://www.boat-lifestyle.com/sitemap.xml", skip_regional=True
            )
            support_urls, _ = await fetch_sitemap_urls(
                client, "https://support.boat-lifestyle.com/sitemap_posts.xml", skip_regional=True
            )

            for r_url in skipped_regional:
                url_registry.append({"url": r_url, "status": "skipped_regional_duplicate", "type": "sitemap"})

            all_primary = list(dict.fromkeys([normalize_url(u) for u in SEED_URLS + www_urls + support_urls]))
            atomic_write_json(SCRAPED_ROOT / "raw" / "discovered_urls.json", all_primary)
            self.status.discovered_pages = len(all_primary) + len(skipped_regional)

            # 2. Fetch complete Shopify catalog via paginated /products.json?limit=250&page=N
            self._log("INFO Fetching full Shopify product catalog (/products.json)...")
            raw_products_by_handle: dict[str, dict[str, Any]] = {}
            page_num = 1
            while not self._stop_requested:
                await self._pause_event.wait()
                cat_url = f"https://www.boat-lifestyle.com/products.json?limit=250&page={page_num}"
                try:
                    resp = await self._get_with_retry(client, cat_url)
                    if resp.status_code != 200:
                        break
                    batch = resp.json().get("products", [])
                    if not batch:
                        break
                    for item in batch:
                        handle = str(item.get("handle") or "")
                        if handle:
                            raw_products_by_handle[handle] = item
                    self._log(f"INFO Catalog page {page_num}: +{len(batch)} products (total {len(raw_products_by_handle)})")
                    if max_products and len(raw_products_by_handle) >= max_products:
                        break
                    page_num += 1
                    await asyncio.sleep(0.35)
                except Exception as exc:
                    self._log(f"WARN Catalog page {page_num} stopped: {exc}")
                    break

            handles = list(raw_products_by_handle.keys())
            if max_products:
                handles = handles[:max_products]

            # Download product images concurrently (bounded semaphore) & build validated ProductRecords
            sem = asyncio.Semaphore(8)

            page_lock = asyncio.Lock()
            product_pages_throttled = False

            async def _process_product(handle: str) -> None:
                nonlocal product_pages_throttled
                pdata = raw_products_by_handle[handle]
                p_url = f"https://www.boat-lifestyle.com/products/{handle}"
                html = None
                if not pdata.get("body_html") and not product_pages_throttled:
                    async with page_lock:
                        if not product_pages_throttled:
                            try:
                                response = await client.get(p_url, timeout=15, follow_redirects=True)
                                if response.status_code == 429:
                                    product_pages_throttled = True
                                    self._log("WARN Official product pages rate-limited; skipping page enrichment")
                                elif response.is_success:
                                    html = response.text
                            except httpx.RequestError:
                                self._log(f"WARN Could not enrich {handle}")
                            await asyncio.sleep(0.35)
                prod, vids = extract_shopify_product(pdata, html, p_url)
                async with sem:
                    if prod.image_url:
                        img_rec = await media.download_image(
                            client,
                            prod.image_url,
                            prod.category,
                            prod.product_id,
                            p_url,
                            filename_stem="main",
                            image_type="main",
                            alt_text=prod.name,
                        )
                        if img_rec:
                            prod.local_image_path = img_rec.local_path
                            images_meta.append(img_rec)
                        else:
                            self.status.image_failures += 1

                    # Also download 1 gallery image per product to balance speed & richness
                    if len(prod.gallery_images) > 1:
                        g_rec = await media.download_image(
                            client,
                            prod.gallery_images[1],
                            prod.category,
                            prod.product_id,
                            p_url,
                            filename_stem="gallery-01",
                            image_type="gallery",
                            alt_text=prod.name,
                        )
                        if g_rec:
                            prod.local_gallery_images.append(g_rec.local_path)
                            images_meta.append(g_rec)

                products.append(prod)
                videos_meta.extend(vids)
                url_registry.append({"url": p_url, "status": "processed", "type": "product"})

            # Process in chunks to update status smoothly
            chunk_size = 40
            for i in range(0, len(handles), chunk_size):
                await self._pause_event.wait()
                if self._stop_requested:
                    break
                chunk = handles[i : i + chunk_size]
                await asyncio.gather(*[_process_product(h) for h in chunk])
                self.status.unique_products = len(products)
                self.status.downloaded_images = len(images_meta)
                self.status.crawled_pages = len(products)
                self._log(f"INFO Processed {len(products)}/{len(handles)} products & {len(images_meta)} images")

            atomic_write_jsonl(SCRAPED_ROOT / "raw" / "products.jsonl", [raw_products_by_handle[h] for h in handles])

            # Mark any product sitemap URLs not in active products.json as archived/irrelevant or processed
            processed_set = {r["url"] for r in url_registry}
            for u in all_primary:
                if classify_url(u) == "product" and u not in processed_set:
                    url_registry.append({"url": u, "status": "skipped", "type": "product_archived"})

            # 3. Crawl ALL official support, FAQ, policy, delivery, service centre, company pages
            info_urls = [
                u
                for u in all_primary
                if classify_url(u) in {"faq", "policy", "delivery", "service_center", "support", "company"}
            ]
            # Also include collection pages & blog technology guides (capped reasonably if huge)
            blog_tech_urls = [
                u
                for u in all_primary
                if "/blogs/" in u.lower()
                and any(k in u.lower() for k in ["anc", "beast", "asap", "enx", "guide", "compare", "bluetooth", "warranty", "watch", "airdopes", "rockerz"])
            ][:40]
            support_queue = list(dict.fromkeys(info_urls + blog_tech_urls))
            if max_support:
                support_queue = support_queue[:max_support]

            # Record remaining blog/collection URLs in registry so 100% of discovered URLs are accounted for
            queue_set = set(support_queue)
            for u in all_primary:
                t = classify_url(u)
                if t != "product" and u not in queue_set:
                    url_registry.append({"url": u, "status": "irrelevant" if "/blogs/" in u.lower() else "skipped", "type": t})

            self._log(f"INFO Crawling {len(support_queue)} support, FAQ, policy, service centre & tech pages...")
            from crawl4ai import AsyncWebCrawler, BrowserConfig, CrawlerRunConfig

            browser_cfg = BrowserConfig(headless=True, verbose=False)
            crawl_cfg = CrawlerRunConfig(verbose=False)
            discovered_pdfs: set[str] = set()

            async with AsyncWebCrawler(config=browser_cfg) as crawler:
                for idx, url in enumerate(support_queue, start=1):
                    await self._pause_event.wait()
                    if self._stop_requested:
                        url_registry.append({"url": url, "status": "pending", "type": classify_url(url)})
                        continue

                    if not robots.can_fetch(url):
                        url_registry.append({"url": url, "status": "restricted", "type": classify_url(url)})
                        self.status.blocked_pages += 1
                        continue

                    ptype = classify_url(url)
                    try:
                        # Fast path for www.boat-lifestyle.com/pages/*; Playwright Crawl4AI for support.boat-lifestyle.com
                        html_text = ""
                        md_text = ""
                        if "support.boat-lifestyle.com" in url or "service-center" in url or "faq" in url:
                            res = await crawler.arun(url=url, config=crawl_cfg)
                            if res.success:
                                html_text = res.html or ""
                                md_text = str(res.markdown or "")
                            else:
                                failed_urls.append({"url": url, "reason": str(res.error_message or "Crawl4AI error")})
                                url_registry.append({"url": url, "status": "failed", "type": ptype})
                                self.status.failed_pages += 1
                                continue
                        else:
                            hr = await self._get_with_retry(client, url)
                            if hr.status_code != 200:
                                failed_urls.append({"url": url, "reason": f"HTTP {hr.status_code}"})
                                url_registry.append({"url": url, "status": "failed", "type": ptype})
                                self.status.failed_pages += 1
                                continue
                            html_text = hr.text

                        docs, care, centres, pdf_links = extract_knowledge_from_html(
                            url, html_text, md_text, doc_type=ptype, category=ptype.replace("_", " ").title()
                        )
                        knowledge.extend(docs)
                        if care["phones"] or care["emails"] or care["whatsapp_links"]:
                            care_records.append(care)
                        service_centers.extend(centres)
                        discovered_pdfs.update(pdf_links)
                        url_registry.append({"url": url, "status": "processed", "type": ptype})
                        append_jsonl(
                            SCRAPED_ROOT / "raw" / "support_pages.jsonl",
                            {"url": url, "type": ptype, "docs_extracted": len(docs)},
                        )
                    except Exception as exc:
                        failed_urls.append({"url": url, "reason": str(exc)})
                        url_registry.append({"url": url, "status": "failed", "type": ptype})
                        self.status.failed_pages += 1

                    elapsed = max(0.1, time.monotonic() - start_time)
                    self.status.elapsed_seconds = round(elapsed, 1)
                    self.status.crawled_pages = len(products) + idx
                    self.status.pending_pages = max(0, len(support_queue) - idx)
                    self.status.progress_percent = round((idx / max(1, len(support_queue))) * 100, 1)
                    self.status.speed_pages_per_min = round((self.status.crawled_pages / elapsed) * 60, 1)
                    self.status.knowledge_records = len(knowledge)
                    if idx % 10 == 0 or idx == len(support_queue):
                        self._log(f"INFO Support/Policy crawl {idx}/{len(support_queue)} ({len(knowledge)} knowledge docs)")
                    await asyncio.sleep(0.2)

            # 4. Download & extract any discovered official PDF manuals
            for pdf_url in list(discovered_pdfs)[:20]:
                try:
                    pr = await self._get_with_retry(client, pdf_url)
                    if pr.status_code == 200 and b"%PDF" in pr.content[:16]:
                        pdf_name = sanitize_slug(pdf_url.split("/")[-1].replace(".pdf", ""), "manual")
                        pdf_path = SCRAPED_ROOT / "documents" / "manuals" / f"{pdf_name}-{sha256_bytes(pr.content)[:6]}.pdf"
                        pdf_path.write_bytes(pr.content)
                        pdf_docs = extract_pdf_text(pr.content, pdf_url, pdf_name)
                        knowledge.extend(pdf_docs)
                        downloaded_pdfs += 1
                except Exception:
                    pass

        # 5. Clean, deduplicate, validate, write canonical files & TiDB exports
        clean_products = deduplicate_products(products)
        clean_knowledge = deduplicate_knowledge(knowledge)
        conflicts = detect_conflicts(clean_knowledge)

        atomic_write_jsonl(SCRAPED_ROOT / "raw" / "url_registry.jsonl", url_registry)
        atomic_write_jsonl(SCRAPED_ROOT / "products" / "products.jsonl", clean_products)
        atomic_write_json(
            SCRAPED_ROOT / "products" / "categories.json",
            sorted({p.category for p in clean_products}),
        )
        atomic_write_jsonl(SCRAPED_ROOT / "images" / "image_mapping.jsonl", images_meta)
        atomic_write_jsonl(SCRAPED_ROOT / "videos" / "video_mapping.jsonl", videos_meta)

        faqs = [d for d in clean_knowledge if d.document_type == "faq"]
        policies = [d for d in clean_knowledge if d.document_type in {"policy", "delivery"}]
        other_kb = [d for d in clean_knowledge if d.document_type not in {"faq", "policy", "delivery"}]

        atomic_write_jsonl(SCRAPED_ROOT / "knowledge_base" / "faqs.jsonl", faqs)
        atomic_write_jsonl(SCRAPED_ROOT / "policies" / "policies.jsonl", policies)
        atomic_write_jsonl(SCRAPED_ROOT / "knowledge_base" / "product_guides.jsonl", other_kb)
        atomic_write_json(SCRAPED_ROOT / "customer_care" / "contacts.json", care_records)
        atomic_write_jsonl(SCRAPED_ROOT / "customer_care" / "service_centers.jsonl", service_centers)
        atomic_write_jsonl(SCRAPED_ROOT / "metadata" / "conflicting_data.jsonl", conflicts)
        atomic_write_jsonl(SCRAPED_ROOT / "logs" / "failed_urls.jsonl", failed_urls)

        write_tidb_exports(
            clean_products,
            clean_knowledge,
            [i.model_dump() for i in images_meta],
            [s.model_dump() for s in service_centers],
        )
        reports = write_reports(
            clean_products,
            clean_knowledge,
            conflicts,
            url_registry,
            len(images_meta),
            self.status.image_failures,
            downloaded_pdfs,
        )

        self.status.unique_products = len(clean_products)
        self.status.categories_count = len({p.category for p in clean_products})
        self.status.product_variants = sum(len(p.variants) for p in clean_products)
        self.status.downloaded_images = len(images_meta)
        self.status.downloaded_documents = downloaded_pdfs
        self.status.faq_records = len(faqs)
        self.status.policy_documents = len(policies)
        self.status.service_centers = len(service_centers)
        self.status.customer_care_records = len(care_records)
        self.status.knowledge_records = len(clean_knowledge)
        self.status.dataset_size_bytes = dir_size_bytes(SCRAPED_ROOT)
        self.status.progress_percent = 100.0
        atomic_write_json(SCRAPED_ROOT / "metadata" / "scrape_summary.json", self.status.model_dump())

        if not self._stop_requested:
            self.status.state = "completed"
        self._log(
            f"DONE {len(clean_products)} products, {len(images_meta)} images, "
            f"{len(clean_knowledge)} knowledge docs ({faqs.__len__()} FAQs), "
            f"{downloaded_pdfs} PDFs ({reports['validation']['schema_validation']})"
        )


scrape_manager = ScrapeManager()
