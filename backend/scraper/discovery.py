from __future__ import annotations

import re
from typing import Literal
from urllib.parse import parse_qsl, urlencode, urlparse, urlunparse
from urllib.robotparser import RobotFileParser
import xml.etree.ElementTree as ET

import httpx

ALLOWED_PAGE_DOMAINS = {
    "www.boat-lifestyle.com",
    "boat-lifestyle.com",
    "support.boat-lifestyle.com",
}

ALLOWED_MEDIA_DOMAINS = ALLOWED_PAGE_DOMAINS | {
    "cdn.shopify.com",
    "cdn.accentuate.io",
}

LOCALE_PREFIXES = (
    "/en-my/",
    "/en-sg/",
    "/en-ae/",
    "/en-bh/",
    "/en-kw/",
    "/en-om/",
    "/en-qa/",
    "/en-sa/",
    "/en-lk/",
)

SEED_URLS = [
    "https://www.boat-lifestyle.com/",
    "https://www.boat-lifestyle.com/pages/frequently-asked-questions",
    "https://www.boat-lifestyle.com/pages/service-center-list",
    "https://www.boat-lifestyle.com/pages/warranty-support",
    "https://www.boat-lifestyle.com/pages/return-policy",
    "https://www.boat-lifestyle.com/pages/shipping-policy",
    "https://www.boat-lifestyle.com/pages/about-us",
    "https://www.boat-lifestyle.com/pages/terms-of-use",
    "https://www.boat-lifestyle.com/pages/privacy-policy",
    "https://support.boat-lifestyle.com/",
    "https://support.boat-lifestyle.com/categories/popular-help-topics/6241a85a2224dd24dfcca614",
    "https://support.boat-lifestyle.com/categories/knowledge-corner/6241a5f2c0446b3185d51829/",
]

TRACKING_PARAMS = {
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_term",
    "utm_content",
    "gclid",
    "fbclid",
    "oseid",
    "preview_theme_id",
    "preview_script_id",
    "srsltid",
    "ref",
}

PageType = Literal[
    "product",
    "collection",
    "faq",
    "policy",
    "delivery",
    "service_center",
    "support",
    "company",
    "document",
    "other",
]


def normalize_url(raw_url: str) -> str:
    parsed = urlparse(raw_url.strip())
    scheme = "https" if parsed.scheme in ("http", "https", "") else parsed.scheme
    netloc = parsed.netloc.lower()
    if netloc == "boat-lifestyle.com":
        netloc = "www.boat-lifestyle.com"
    path = re.sub(r"/{2,}", "/", parsed.path or "/")
    if path != "/" and path.endswith("/"):
        path = path[:-1]
    query_pairs = [
        (k, v)
        for k, v in parse_qsl(parsed.query, keep_blank_values=False)
        if k.lower() not in TRACKING_PARAMS
    ]
    query = urlencode(sorted(query_pairs))
    return urlunparse((scheme, netloc, path, "", query, ""))


def is_allowed_page_url(url: str) -> bool:
    parsed = urlparse(url)
    return parsed.scheme == "https" and parsed.netloc.lower() in ALLOWED_PAGE_DOMAINS


def is_allowed_media_url(url: str) -> bool:
    parsed = urlparse(url)
    return parsed.scheme == "https" and parsed.netloc.lower() in ALLOWED_MEDIA_DOMAINS


def is_regional_duplicate(url: str) -> bool:
    path = urlparse(url).path.lower()
    return any(path.startswith(pref) for pref in LOCALE_PREFIXES)


def classify_url(url: str) -> PageType:
    lower = url.lower()
    if lower.endswith(".pdf"):
        return "document"
    if "/products/" in lower:
        return "product"
    if "/collections/" in lower:
        return "collection"
    if "service-center" in lower or "service-centre" in lower:
        return "service_center"
    if any(k in lower for k in ["faq", "frequently-asked-questions", "question"]):
        return "faq"
    if any(k in lower for k in ["shipping", "delivery", "track-order", "order-tracking"]):
        return "delivery"
    if any(
        k in lower
        for k in ["warranty", "return", "refund", "replacement", "privacy", "terms", "policy", "cancel"]
    ):
        return "policy"
    if "support.boat-lifestyle.com" in lower or "/pages/contact" in lower or "support" in lower:
        return "support"
    if any(k in lower for k in ["about", "career", "blog", "news", "bulk", "corporate", "technology"]):
        return "company"
    return "other"


class RobotsGuard:
    """Fetches and enforces robots.txt rules per allowed domain."""

    def __init__(self, user_agent: str = "boAt-RAG-ResearchBot/1.0") -> None:
        self.user_agent = user_agent
        self.parsers: dict[str, RobotFileParser] = {}
        self.raw_texts: dict[str, str] = {}

    async def load(self, client: httpx.AsyncClient) -> dict[str, str]:
        for domain in ["www.boat-lifestyle.com", "support.boat-lifestyle.com"]:
            robots_url = f"https://{domain}/robots.txt"
            rp = RobotFileParser()
            rp.set_url(robots_url)
            try:
                resp = await client.get(robots_url, timeout=15)
                if resp.status_code == 200:
                    self.raw_texts[domain] = resp.text
                    rp.parse(resp.text.splitlines())
                else:
                    rp.allow_all = True
            except Exception:
                rp.allow_all = True
            self.parsers[domain] = rp
        return self.raw_texts

    def can_fetch(self, url: str) -> bool:
        parsed = urlparse(url)
        domain = parsed.netloc.lower()
        if domain not in ALLOWED_PAGE_DOMAINS:
            return False
        lower = url.lower()
        blocked_fragments = [
            "/admin",
            "/cart/",
            "/checkout",
            "/checkouts/",
            "/orders",
            "/account",
            "sort_by",
            "/recommendations/products",
            "/leaderboard",
            "/login",
        ]
        if any(frag in lower for frag in blocked_fragments):
            return False
        rp = self.parsers.get(domain)
        if rp is None:
            return True
        return rp.can_fetch(self.user_agent, url)


async def fetch_sitemap_urls(
    client: httpx.AsyncClient,
    sitemap_url: str,
    skip_regional: bool = True,
) -> tuple[list[str], list[str]]:
    """Parses primary sitemaps and nested sitemaps. Returns (urls, skipped_regional_urls)."""
    discovered: list[str] = []
    skipped_regional: list[str] = []
    seen_sitemaps: set[str] = set()

    async def _parse(url: str, depth: int) -> None:
        if url in seen_sitemaps:
            return
        seen_sitemaps.add(url)
        try:
            resp = await client.get(url, timeout=25)
            if resp.status_code != 200:
                return
            root = ET.fromstring(resp.text)
        except Exception:
            return

        ns_locs = [el.text.strip() for el in root.findall(".//{*}loc") if el.text]
        is_index = root.tag.endswith("sitemapindex")
        if is_index and depth < 2:
            for child_sm in ns_locs:
                if skip_regional and is_regional_duplicate(child_sm):
                    skipped_regional.append(child_sm)
                    continue
                await _parse(child_sm, depth + 1)
        else:
            for loc in ns_locs:
                norm = normalize_url(loc)
                if is_allowed_page_url(norm):
                    if skip_regional and is_regional_duplicate(norm):
                        skipped_regional.append(norm)
                    else:
                        discovered.append(norm)

    await _parse(sitemap_url, 0)
    return list(dict.fromkeys(discovered)), list(dict.fromkeys(skipped_regional))
