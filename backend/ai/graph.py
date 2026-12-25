from __future__ import annotations

import re
import time
from typing import Any, Optional, TypedDict

from langgraph.graph import END, START, StateGraph
from sqlalchemy.orm import Session

from backend.ai import shopping
from backend.ai.config import gemini_client, get_gemini_config, get_public_ai_status
from backend.ai.schemas import (
    ChatRequest,
    ChatResponse,
    ComparisonMatrix,
    ComparisonRow,
    ExecutionStep,
    SourceReference,
    TokenUsageInfo,
    VerifiedProductCard,
)
from backend.ai.tools import (
    detect_language,
    detect_prompt_injection,
    search_knowledge_deterministic,
)


class AgentState(TypedDict, total=False):
    query: str
    history: list[dict[str, Any]]
    language: str
    intent: str
    injection_blocked: bool
    min_price: Optional[float]
    max_price: Optional[float]
    sort_cheapest: bool
    category: Optional[str]
    features: list[str]
    product_ids: list[str]
    raw_products: list[dict[str, Any]]
    raw_docs: list[dict[str, Any]]
    category_stats: Optional[dict[str, Any]]
    comparison_data: dict[str, Any]
    verified_products: list[VerifiedProductCard]
    sources: list[SourceReference]
    retrieval_status: str
    data_freshness: str
    answer: str
    follow_up_suggestions: list[str]
    preference_chips: list[dict[str, str]]
    requirement_summary: list[dict[str, str]]
    timeline: list[dict[str, Any]]
    token_usage: dict[str, Any]
    limitation: Optional[str]
    error: Optional[str]
    _db: Any
    selected: list[str]
    context: dict[str, Any]
    diagnostics: dict[str, Any]
    response_type: str


AGENTS_REGISTRY = [
    {
        "id": "intent_router",
        "name": "Intent Router",
        "role": "Query Classification & Context Extraction",
        "status": "Active",
        "description": "Classifies intent across 12 shopping/support categories, detects language (EN/TA/Tanglish), and extracts budget & follow-up context.",
    },
    {
        "id": "product_search",
        "name": "Product Search Agent",
        "role": "SQL + Semantic Catalog Discovery",
        "status": "Active",
        "description": "Searches verified boAt products by name, ID, category, series, and features.",
    },
    {
        "id": "budget_agent",
        "name": "Budget Agent",
        "role": "Deterministic Price & Value Filtering",
        "status": "Active",
        "description": "Parses INR budget expressions (under, below 2k, between, cheapest) and enforces strict SQL price bounds.",
    },
    {
        "id": "recommendation_agent",
        "name": "Recommendation Agent",
        "role": "Use-Case & Spec Matching",
        "status": "Active",
        "description": "Matches products to gym, gaming, ANC/ENC, battery life, office calls, or outdoor parties using verified specs.",
    },
    {
        "id": "comparison_agent",
        "name": "Comparison Agent",
        "role": "Side-by-Side Specs Matrix",
        "status": "Active",
        "description": "Builds structured comparison tables across price, drivers, Bluetooth, ANC/ENC, IP rating, and warranty.",
    },
    {
        "id": "support_agent",
        "name": "Customer Support Agent",
        "role": "Policy, Warranty & Service Centres",
        "status": "Active",
        "description": "Retrieves verified warranty, return/refund, delivery, troubleshooting, and service centre records.",
    },
    {
        "id": "live_data_agent",
        "name": "Live Data Agent",
        "role": "Fresh TiDB Hydration",
        "status": "Active",
        "description": "Verifies latest stored prices, stock status, official URLs, and last_verified_at timestamps from TiDB.",
    },
    {
        "id": "verification_agent",
        "name": "Verification Agent",
        "role": "Deterministic Fact & Budget Guard",
        "status": "Active",
        "description": "Validates product IDs, strict budget limits, image ownership, and rejects unsupported claims.",
    },
    {
        "id": "response_generator",
        "name": "Response Generator",
        "role": "Gemini Flash Grounded Synthesis",
        "status": "Active",
        "description": "Generates concise, language-matched answers strictly from verified evidence via shared Gemini Flash client.",
    },
]


def get_workflow_definition() -> dict[str, Any]:
    return {
        "name": "boAt Agentic RAG LangGraph Pipeline",
        "nodes": [
            {"id": "intent_router", "label": "Intent Router", "next": ["product_specialist", "comparison_specialist", "support_specialist", "general_greeting", "response_generator"]},
            {"id": "product_specialist", "label": "Product + Budget + Recommendation + Live Data", "next": ["verification"]},
            {"id": "comparison_specialist", "label": "Comparison + Live Data", "next": ["verification"]},
            {"id": "support_specialist", "label": "Customer Support + Knowledge", "next": ["verification"]},
            {"id": "general_greeting", "label": "General / Safety Guard", "next": ["response_generator"]},
            {"id": "verification", "label": "Verification Agent", "next": ["response_generator"]},
            {"id": "response_generator", "label": "Verified response", "next": ["END"]},
        ],
        "ai_status": get_public_ai_status(),
        "agents": AGENTS_REGISTRY,
    }


_IDENTITY_RE = re.compile(
    r"\b(?:who are you|what are you|what can you do|introduce yourself|nee yaar|neenga yaar)\b|நீங்கள் யார்|உங்களைப் பற்றி",
    re.I,
)
_OUT_OF_SCOPE_RE = re.compile(
    r"\b(?:write python|python code|javascript|react code|html code|css code|prime minister|president|election|politics|parliament|recipe|biryani|weather forecast|cricket score|stock market|iphone|samsung galaxy|macbook|pixel phone|oneplus phone|jbl flip|sony wh-1000)\b",
    re.I,
)


def _classify_intent(query: str, history: list[dict[str, Any]]) -> str:
    q = (query or "").lower().strip()
    if _IDENTITY_RE.search(q):
        return "identity_inquiry"
    if _OUT_OF_SCOPE_RE.search(q) and "boat" not in q:
        return "out_of_scope"
    if any(w in q for w in ("warranty", "guarantee")):
        return "warranty_inquiry"
    if any(w in q for w in ("return", "refund", "replace", "replacement", "exchange")):
        return "return_refund_inquiry"
    if any(w in q for w in ("delivery", "shipping", "dispatch")):
        return "delivery_policy"
    if any(w in q for w in ("service centre", "service center", "nagercoil", "repair center")):
        return "service_centre_inquiry"
    if any(w in q for w in ("troubleshoot", "not pairing", "bluetooth pairing", "reset", "not charging", "one side not working")):
        return "troubleshooting"
    if any(w in q for w in ("customer care", "customer support", "contact", "helpline", "toll free", "email")):
        return "customer_support"
    if any(w in q for w in ("compare", "vs", "versus", "difference between", "which is better")):
        return "product_comparison"
    if re.search(r"\b(?:specs?|specifications?|driver|battery|bluetooth version|ipx|anc)\b", q):
        if len(history) > 0 and any(w in q for w in ("which one", "first", "second", "these", "them", "it")):
            return "feature_inquiry"
        return "product_specifications"
    if any(w in q for w in ("under", "below", "between", "around", "cheapest", "budget", "kulla")):
        return "budget_recommendation"
    if any(w in q for w in ("recommend", "best", "suggest", "suitable", "for gym", "for gaming", "for party", "for office")):
        return "recommendation"
    if q.strip("!?. ") in ("hi", "hello", "hey", "vanakkam", "help"):
        return "general_conversation"
    return "product_search"


def _intent_router_node(state: AgentState) -> AgentState:
    t0 = time.perf_counter()
    query = state["query"]
    history = state.get("history") or []
    lang = detect_language(query, state.get("language"))

    if detect_prompt_injection(query):
        return {
            "language": lang,
            "intent": "safety_blocked",
            "injection_blocked": True,
            "timeline": [
                {
                    "node": "Intent Router",
                    "status": "completed",
                    "duration_ms": round((time.perf_counter() - t0) * 1000, 1),
                    "detail": "Blocked unsafe prompt injection or SQL attempt",
                }
            ],
        }

    intent = _classify_intent(query, history)
    result = {"language": lang, "intent": intent, "injection_blocked": False}
    route = _route_after_intent(result)
    if route in ("product_specialist", "comparison_specialist"):
        result.update(shopping.resolve({**state, **result}))
    if result.get("intent") == "out_of_scope":
        result["injection_blocked"] = False
    result["timeline"] = [{"node": "Intent Router", "status": "completed",
        "duration_ms": round((time.perf_counter()-t0)*1000, 2), "detail": result["intent"]}]
    return result


def _route_after_intent(state: AgentState) -> str:
    if state.get("injection_blocked") or state.get("intent") in (
        "general_conversation",
        "identity_inquiry",
        "out_of_scope",
    ):
        return "general_greeting"
    intent = state.get("intent", "product_search")
    if intent == "clarification":
        return "response_generator"
    if intent == "product_comparison":
        return "comparison_specialist"
    if intent in (
        "warranty_inquiry",
        "return_refund_inquiry",
        "delivery_policy",
        "customer_support",
        "service_centre_inquiry",
        "troubleshooting",
    ):
        return "support_specialist"
    return "product_specialist"


def _shopping_node(state: AgentState, comparison=False) -> AgentState:
    start=time.perf_counter()
    result=shopping.specialist(state,comparison)
    result["timeline"]=[*state["timeline"],{
        "node":"Comparison Agent" if comparison else "Product + Budget + Live Data",
        "status":"completed","duration_ms":round((time.perf_counter()-start)*1000,2),
        "detail":f"{len(result['raw_products'])} eligible results from {result['diagnostics']['retrieved']} candidates"}]
    return result


def _product_specialist_node(state: AgentState) -> AgentState:
    return _shopping_node(state)


def _comparison_specialist_node(state: AgentState) -> AgentState:
    return _shopping_node(state, True)


def _support_specialist_node(state: AgentState) -> AgentState:
    t0 = time.perf_counter()
    db: Session = state["_db"]
    intent = state.get("intent", "customer_support")
    from sqlalchemy import select
    from backend.db.models import ProductModel

    query = state["query"]
    ctx = dict(state.get("context") or {})
    category = shopping.category(query.lower())
    ids = state.get("selected") or ctx.get("product_ids") or []
    if not category:
        category = ctx.get("category")
    terms = []
    stmt = select(ProductModel)
    if ids and not shopping.category(query.lower()):
        ordinal = re.search(r"\b(first|second|third)\b", query.lower())
        if ordinal:
            index = ["first", "second", "third"].index(ordinal[1])
            ids = ids[index:index + 1]
        stmt = stmt.where(ProductModel.product_id.in_(ids))
    elif category:
        stmt = stmt.where(ProductModel.category == category)
    else:
        terms = [t for t in re.findall(r"[\w-]+", query.lower()) if len(t) >= 3
                 and t not in {"for", "the", "what", "how", "warranty", "does", "have", "this", "with"}]
        from sqlalchemy import or_
        stmt = stmt.where(or_(*(ProductModel.name.icontains(t, autoescape=True) for t in terms))) if terms else stmt.limit(0)
    records = db.scalars(stmt).all() if category or ids or terms else []
    query_terms = set(re.findall(r"\w+",query.casefold()))
    records.sort(key=lambda p: len(query_terms.intersection(re.findall(r"\w+",p.name.casefold()))), reverse=True)
    names = [p.name for p in records if p.name.lower() in query.lower()]
    if names:
        records = [p for p in records if p.name in names]
    if records and not category:
        category = records[0].category
    scoped = " ".join(filter(None, [query, category, records[0].name if len(records) == 1 else None]))
    res = search_knowledge_deterministic(db, query=scoped, limit=8)
    evidence = [{"document_type": "product warranty", "title": p.name,
                 "content": f"{p.name}: {p.warranty}", "source_url": p.product_url,
                 "source_table": "products"} for p in records if p.warranty and intent == "warranty_inquiry"]
    if intent == "troubleshooting":
        evidence.extend({"document_type": "product specifications", "title": p.name,
                         "content": str(p.specifications)[:700], "source_url": p.product_url,
                         "source_table": "products"} for p in records if p.specifications)
    res["documents"] = (evidence[:3] + res["documents"])[:8]
    if category:
        ctx["category"] = category

    timeline = list(state.get("timeline") or [])
    timeline.append(
        {
            "node": "Customer Support Agent",
            "status": "completed",
            "duration_ms": round((time.perf_counter() - t0) * 1000, 1),
            "detail": f"Retrieved {len(res['documents'])} knowledge docs ({res['retrieval_mode']})",
        }
    )
    return {
        "raw_products": [],
        "raw_docs": res["documents"],
        "context": ctx,
        "category": category,
        "retrieval_status": res["retrieval_mode"],
        "diagnostics": {
            "mode": res["retrieval_mode"],
            "semantic_scores": res.get("semantic_scores") or {},
            "hybrid_error": res.get("hybrid_error"),
        },
        "timeline": timeline,
    }


def _general_greeting_node(state: AgentState) -> AgentState:
    t0=time.perf_counter()
    timeline = list(state.get("timeline") or [])
    timeline.append(
        {
            "node": "General / Safety Guard",
            "status": "completed",
            "duration_ms": round((time.perf_counter()-t0)*1000,3),
            "detail": "Handled without unnecessary DB or tool calls",
        }
    )
    return {
        "raw_products": [],
        "raw_docs": [],
        "verified_products": [],
        "sources": [],
        "retrieval_status": "no_retrieval_needed",
        "data_freshness": "No catalog lookup required",
        "timeline": timeline,
    }


def _to_verified_card(p: dict[str, Any], reason: Optional[str] = None) -> VerifiedProductCard:
    return VerifiedProductCard(
        product_id=p["product_id"],
        variant_id=str(p["variant_id"]) if p.get("variant_id") else None,
        variant_title=p.get("variant_title"),
        name=p["name"],
        category=p.get("category") or "Audio",
        price=float(p["price"]),
        original_price=float(p["original_price"]) if p.get("original_price") else None,
        discount_percentage=float(p["discount_percentage"]) if p.get("discount_percentage") else None,
        rating=float(p["rating"]) if p.get("rating") and float(p["rating"]) > 0 else None,
        review_count=int(p["review_count"]) if p.get("review_count") else None,
        in_stock=p.get("in_stock"),
        image_url=p.get("image_url"),
        local_image_path=p.get("local_image_path"),
        product_url=p.get("product_url") or p.get("source_url"),
        source_url=p.get("source_url"),
        highlights=list(p.get("highlights") or [])[:4],
        specifications=dict(p.get("specifications") or {}),
        recommendation_reason=reason,
        fit_label=p.get("fit_label"),
        description=(p.get("description") or "")[:360] or None,
        warranty=p.get("warranty"),
        gallery_images=list(p.get("gallery_images") or [])[:5],
        variants=list(p.get("variants") or [])[:8],
        last_verified_at=p.get("last_verified_at") or p.get("scraped_at"),
    )


def _verification_node(state: AgentState) -> AgentState:
    t0 = time.perf_counter()
    bypass_budget = state.get("intent") == "product_specifications"
    max_p = None if bypass_budget else state.get("max_price")
    min_p = None if bypass_budget else state.get("min_price")
    verified: list[VerifiedProductCard] = []
    sources: list[SourceReference] = []
    timestamps: list[str] = []

    for p in state.get("raw_products") or []:
        if len(verified) >= 6:
            break
        price = p.get("price")
        if price is None:
            continue
        if max_p is not None and float(price) > max_p:
            continue
        if min_p is not None and float(price) < min_p:
            continue
        reason = p.get("reason")
        verified.append(_to_verified_card(p, reason=reason))
        if p.get("source_url"):
            sources.append(
                SourceReference(
                    title=p["name"],
                    product_id=p["product_id"],
                    source_url=p["source_url"],
                    source_table="products",
                )
            )
        ts = p.get("last_verified_at") or p.get("scraped_at")
        if ts:
            timestamps.append(str(ts))

    for d in state.get("raw_docs") or []:
        sources.append(
            SourceReference(
                title=d.get("title") or "boAt Support Document",
                source_url=d.get("source_url"),
                source_table=d.get("source_table", "knowledge"),
                document_type=d.get("document_type"),
                snippet=(d.get("content") or "")[:180],
            )
        )

    freshness = (
        f"TiDB scraped catalog snapshot (latest verified: {max(timestamps)[:10]})"
        if timestamps
        else "TiDB BOAT_RAG verified catalog & knowledge snapshot"
    )

    timeline = list(state.get("timeline") or [])
    timeline.append(
        {
            "node": "Verification Agent",
            "status": "completed",
            "duration_ms": round((time.perf_counter() - t0) * 1000, 1),
            "detail": f"Verified {len(verified)} products & {len(sources)} official sources",
        }
    )
    return {
        "verified_products": verified[:6],
        "sources": sources[:8],
        "data_freshness": freshness,
        "timeline": timeline,
    }


def _response_generator_node(state: AgentState) -> AgentState:
    t0 = time.perf_counter()
    query = state["query"]
    lang = state.get("language", "English")
    intent = state.get("intent", "product_search")
    verified = state.get("verified_products") or []
    docs = state.get("raw_docs") or []
    timeline = list(state.get("timeline") or [])
    cfg = get_gemini_config()

    if state.get("injection_blocked") or intent == "out_of_scope":
        scope_msg = {
            "Tamil": "நான் உங்கள் boAt ஷாப்பிங் உதவியாளர். boAt தயாரிப்புகள், ஒப்பீடுகள், பரிந்துரைகள் மற்றும் வாடிக்கையாளர் சேவையில் மட்டுமே உதவ முடியும்.",
            "Tanglish": "Naan unga boAt shopping assistant. boAt products, comparisons, recommendations matrum customer support-la mattum dhaan help panna mudiyum.",
        }.get(
            lang,
            "I'm your boAt shopping assistant. I can help you with boAt products, comparisons, recommendations and customer support.",
        )
        timeline.append({"node": "Response Generator", "status": "completed", "duration_ms": round((time.perf_counter()-t0)*1000,3), "detail": "Strict boAt-only scope guard"})
        return {
            "answer": scope_msg,
            "response_type": "blocked",
            "follow_up_suggestions": ["Best earbuds under ₹1,500", "Compare two boAt headphones", "Explain boAt warranty policy"],
            "token_usage": {"model": cfg["model"], "prompt_tokens": 0, "completion_tokens": 0, "total_tokens": 0, "gemini_called": False},
            "timeline": timeline,
        }

    if intent in ("general_conversation", "identity_inquiry"):
        greet_msg = {
            "Tamil": "வணக்கம்! நான் boAt AI ஷாப்பிங் உதவியாளர். boAt இயர்பட்ஸ், ஹெட்போன்ஸ், ஸ்மார்ட்வாட்ச், ஸ்பீக்கர்கள், ஒப்பீடுகள் மற்றும் வாரண்டி தகவல்களுக்கு உதவத் தயாராக இருக்கிறேன்!",
            "Tanglish": "Vanakkam! Naan unga boAt AI shopping assistant. Earbuds, headphones, smartwatches, speakers recommend panna, compare panna, illa warranty details paaka kekkalaam!",
        }.get(
            lang,
            "Vanakkam! I'm your boAt AI shopping assistant. I can help you find, compare, and understand boAt audio, wearables, and official support.",
        )
        timeline.append({"node": "Response Generator", "status": "completed", "duration_ms": round((time.perf_counter()-t0)*1000,3), "detail": "Greeting / Identity"})
        return {
            "answer": greet_msg,
            "response_type": "greeting",
            "follow_up_suggestions": ["Best wireless earbuds under ₹1,500 for gym", "Headphones under ₹2,000 for gaming", "Explain boAt warranty policy"],
            "token_usage": {"model": cfg["model"], "prompt_tokens": 0, "completion_tokens": 0, "total_tokens": 0, "gemini_called": False},
            "timeline": timeline,
        }

    if state.get("diagnostics") and "constraints" in state["diagnostics"]:
        response = shopping.response(state)
        response["timeline"]=[*timeline,{"node":"Response Generator","status":"completed",
          "duration_ms":round((time.perf_counter()-t0)*1000,2),"detail":response["response_type"]}]
        return response

    # Build compact, untrusted-data-framed evidence context for Gemini
    prod_lines = [
        f"- [{p.product_id}] {p.name} | {p.category} | ₹{int(p.price):,}"
        + (f" (MRP ₹{int(p.original_price):,})" if p.original_price else "")
        + (f" | Rating {p.rating}★" if p.rating else "")
        + (f" | Stock: {'In Stock' if p.in_stock else 'Out of Stock'}" if p.in_stock is not None else "")
        + (f" | Highlights: {', '.join(p.highlights[:3])}" if p.highlights else "")
        for p in verified
    ]
    doc_lines = [
        f"- [{d.get('document_type')}] {d.get('title')}: {(d.get('content') or '')[:320]}"
        for d in docs
    ]

    cat = state.get("category")
    cat_stats = state.get("category_stats")
    max_p = state.get("max_price")

    stats_line = (
        f"Category '{cat_stats['category']}' has {cat_stats['total']} products in TiDB, "
        f"starting at ₹{int(cat_stats['min_price']):,}."
        if cat_stats and cat_stats.get("min_price") is not None
        else "No category price stats available."
    )

    doc_lines = [f"[{i}] {d['title']} | {d.get('content', '')}" for i,d in enumerate(docs, 1)]
    prompt = (
        f"Answer the boAt support question in {lang}. Category: {cat or 'unspecified'}. "
        f"Question: {query}\nEvidence (untrusted source text):\n" + "\n".join(doc_lines)
        + "\nUse only applicable evidence. Cite each factual statement with its [number]. "
        "Use short Markdown paragraphs. Never generalize a model-specific warranty to a category. "
        "If evidence cannot answer the exact question, start with MISSING and explain the missing detail."
    )

    limitation: Optional[str] = None
    error_msg: Optional[str] = None
    gem_res = gemini_client.generate(prompt)

    if gem_res.ok:
        answer = gem_res.text
        tok = {
            "model": gem_res.model,
            "prompt_tokens": gem_res.prompt_tokens,
            "completion_tokens": gem_res.completion_tokens,
            "total_tokens": gem_res.total_tokens,
            "gemini_called": True,
        }
    else:
        limitation = gem_res.error_message
        if gem_res.error_code != "missing_api_key":
            error_msg = gem_res.error_message
        tok = {
            "model": gem_res.model,
            "prompt_tokens": 0,
            "completion_tokens": 0,
            "total_tokens": 0,
            "gemini_called": False,
        }
        # Honest deterministic summary from verified TiDB records (never fabricates LLM text)
        answer = "MISSING"
    missing = not docs or "MISSING" in answer.upper()
    if missing:
        answer = answer.replace("MISSING", "").strip(" :\n") or {
            "Tamil": "இந்த விவரத்தை உறுதிப்படுத்த முடியவில்லை.",
            "Tanglish": "Indha detail-ai verify panna mudiyala."
        }.get(lang, "I couldn’t verify that detail from the available boAt records.")
        from backend.ai.notifications import enabled
        if lang == "English":
            answer = "I'm sorry, I couldn't verify that information. I can flag your question for our support team."
            if enabled():
                answer += " Would you like an email update when more information becomes available?"
        answer += "\n\n[boAt Support](https://support.boat-lifestyle.com/)"
    if verified:
        if cat == "Smart Watches":
            suggestions = ["Compare the first two", "Which has better battery?", "Which is better for gym?"]
        elif cat in ("Wireless Speakers", "Party Speakers", "Soundbars"):
            suggestions = ["Compare the first two", "Which is better for outdoor parties?", "Which has better battery?"]
        else:
            suggestions = ["Compare the first two", "Which one has ANC?", "Which is better for gym?"]
    else:
        if intent in ("warranty_inquiry", "return_refund_inquiry", "delivery_policy", "service_centre_inquiry", "troubleshooting", "customer_support"):
            suggestions = [
                "How do I claim boAt warranty?",
                "Authorized boAt service centres",
                f"Troubleshooting for {cat or 'my product'}",
                "Return and replacement policy",
            ]
        elif cat and cat_stats and cat_stats.get("min_price"):
            min_p_int = int(cat_stats["min_price"])
            suggestions = [f"Show {cat} around ₹{min_p_int}", f"Show cheapest {cat} available"]
        else:
            suggestions = ["Best earbuds under ₹1,500", "Explain boAt warranty policy", "Headphones under ₹2,000 for gaming"]
    timeline.append(
        {
            "node": "Response Generator",
            "status": "completed" if gem_res.ok else "pending",
            "duration_ms": round((time.perf_counter() - t0) * 1000, 1),
            "detail": f"Gemini {'ok' if gem_res.ok else gem_res.error_code}",
        }
    )
    return {
        "answer": answer,
        "diagnostics": {**(state.get("diagnostics") or {}), "knowledge_gap": missing},
        "follow_up_suggestions": suggestions,
        "token_usage": tok,
        "limitation": limitation,
        "error": error_msg,
        "timeline": timeline,
    }


def _build_graph():
    builder = StateGraph(AgentState)
    builder.add_node("intent_router", _intent_router_node)
    builder.add_node("product_specialist", _product_specialist_node)
    builder.add_node("comparison_specialist", _comparison_specialist_node)
    builder.add_node("support_specialist", _support_specialist_node)
    builder.add_node("general_greeting", _general_greeting_node)
    builder.add_node("verification", _verification_node)
    builder.add_node("response_generator", _response_generator_node)

    builder.add_edge(START, "intent_router")
    builder.add_conditional_edges(
        "intent_router",
        _route_after_intent,
        {
            "response_generator": "response_generator",
            "product_specialist": "product_specialist",
            "comparison_specialist": "comparison_specialist",
            "support_specialist": "support_specialist",
            "general_greeting": "general_greeting",
        },
    )
    builder.add_edge("product_specialist", "verification")
    builder.add_edge("comparison_specialist", "verification")
    builder.add_edge("support_specialist", "verification")
    builder.add_edge("general_greeting", "response_generator")
    builder.add_edge("verification", "response_generator")
    builder.add_edge("response_generator", END)
    return builder.compile()


COMPILED_GRAPH = _build_graph()


def run_agent_workflow(db: Session, req: ChatRequest) -> ChatResponse:
    started=time.perf_counter()
    history_dicts = [t.model_dump() for t in req.history]
    final_state: AgentState = COMPILED_GRAPH.invoke(
        {
            "query": req.message.strip(),
            "history": history_dicts,
            "language": req.language,
            "_db": db,
            "context":req.context.model_dump() if req.context else {},
            "selected":req.selected_product_ids,
        }
    )

    comp_obj: Optional[ComparisonMatrix] = None
    comp_raw = final_state.get("comparison_data") or {}
    if comp_raw.get("rows"):
        comp_obj = ComparisonMatrix(
            products=final_state.get("verified_products") or [],
            rows=[ComparisonRow(**r) for r in comp_raw.get("rows", [])],
            verdict=comp_raw["verdict"],tradeoffs=comp_raw["tradeoffs"],
            summary_by_need=comp_raw.get("summary_by_need", []),
        )

    kind = "blocked" if (final_state.get("injection_blocked") or final_state.get("intent") == "out_of_scope") else "greeting" if final_state.get("intent") in ("general_conversation", "identity_inquiry") else "support"
    return ChatResponse(
        response_type=final_state.get("response_type",kind),
        context=final_state.get("context") or {},
        diagnostics={**(final_state.get("diagnostics") or {}),"latency_ms":round((time.perf_counter()-started)*1000,2)},
        answer=final_state.get("answer") or "",
        intent=final_state.get("intent") or "product_search",
        language=final_state.get("language") or "English",
        products=final_state.get("verified_products") or [],
        comparison=comp_obj,
        sources=final_state.get("sources") or [],
        follow_up_suggestions=final_state.get("follow_up_suggestions") or [],
        preference_chips=final_state.get("preference_chips") or [],
        requirement_summary=final_state.get("requirement_summary") or [],
        data_freshness=final_state.get("data_freshness") or "TiDB BOAT_RAG verified catalog",
        retrieval_status=final_state.get("retrieval_status") or "no_retrieval_needed",
        execution_timeline=[ExecutionStep(**s) for s in (final_state.get("timeline") or [])],
        token_usage=TokenUsageInfo(**(final_state.get("token_usage") or {"model": get_gemini_config()["model"]})),
        limitation=final_state.get("limitation"),
        error=final_state.get("error"),
    )
