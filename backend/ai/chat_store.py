"""Persistent customer chat storage, cached Gemini summaries, and real Customer Demand Analytics."""
from __future__ import annotations

import hashlib
import re
from collections import Counter
from datetime import datetime, timedelta, timezone
from typing import Any, Literal, Optional

from pydantic import BaseModel, Field
from sqlalchemy import delete, desc, select
from sqlalchemy.orm import Session

from backend.ai.config import gemini_client, get_gemini_config
from backend.ai.schemas import ChatRequest, ChatResponse
from backend.db.models import ChatMessageModel, ChatSessionModel, ProductModel


class ConversationSummary(BaseModel):
    requirements_and_budget: str = Field(..., max_length=280)
    requested_products_categories: list[str] = Field(default_factory=list, max_length=8)
    preferred_features: list[str] = Field(default_factory=list, max_length=8)
    purchase_intent: Literal["high", "medium", "low", "support_only"] = "medium"
    unresolved_questions: list[str] = Field(default_factory=list, max_length=5)
    customer_feedback: str = Field(default="None recorded", max_length=160)
    suggested_followup: str = Field(..., max_length=240)


IST = timezone(timedelta(hours=5, minutes=30))


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _to_ist_date(iso_str: Optional[str]) -> str:
    """Convert an ISO-8601 timestamp string to YYYY-MM-DD in Asia/Kolkata (UTC+5:30)."""
    if not iso_str:
        return ""
    try:
        dt = datetime.fromisoformat(iso_str.replace("Z", "+00:00"))
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(IST).date().isoformat()
    except Exception:
        return str(iso_str)[:10]


def _derive_status(res: ChatResponse) -> str:
    if res.response_type == "blocked":
        return "blocked"
    if res.response_type == "zero_results" or res.diagnostics.get("knowledge_gap"):
        return "unresolved"
    if res.response_type in ("recommendation", "comparison", "details", "support"):
        return "completed"
    return "active"


def record_chat_turn(
    db: Session,
    req: ChatRequest,
    res: ChatResponse,
    customer_id: Optional[str] = None,
) -> Optional[str]:
    """Persist user + assistant messages and session metadata into TiDB chat_sessions/chat_messages."""
    sid = (req.session_id or "").strip()
    if not sid or sid == "start":
        return None
    cid = (customer_id or req.customer_id or "").strip() or None
    now = _now_iso()

    sess = db.get(ChatSessionModel, sid)
    if sess is not None and sess.customer_id is not None and sess.customer_id != cid:
        raise ValueError("Conversation owner mismatch")
    new_pids = [p.product_id for p in res.products]
    new_comp = new_pids if res.comparison else []

    if sess is None:
        sess = ChatSessionModel(
            session_id=sid,
            customer_id=cid,
            title=req.message.strip()[:120] or "boAt Chat",
            language=res.language or "English",
            status=_derive_status(res),
            requirements=res.context.model_dump(exclude={"product_ids"}),
            product_ids=new_pids[:12],
            compared_ids=new_comp[:8],
            feedback=None,
            summary_json=None,
            summary_msg_count=0,
            message_count=2,
            created_at=now,
            updated_at=now,
        )
        db.add(sess)
    else:
        if cid and not sess.customer_id:
            sess.customer_id = cid
        sess.language = res.language or sess.language
        sess.status = _derive_status(res)
        sess.requirements = res.context.model_dump(exclude={"product_ids"})
        if new_pids:
            sess.product_ids = list(dict.fromkeys([*(sess.product_ids or []), *new_pids]))[:16]
        if new_comp:
            sess.compared_ids = list(dict.fromkeys([*(sess.compared_ids or []), *new_comp]))[:12]
        sess.message_count = int(sess.message_count or 0) + 2
        sess.updated_at = now

    db.flush()
    question = ChatMessageModel(
            session_id=sid,
            role="user",
            content=req.message.strip()[:4000],
            response_type="gap_open" if res.diagnostics.get("knowledge_gap") else "evaluated",
            intent=res.intent,
            product_ids=list(req.selected_product_ids or []),
            sources=[{"category": res.context.category or res.intent, "missing": req.message.strip()[:4000]}] if res.diagnostics.get("knowledge_gap") else [],
            created_at=now,
        )
    db.add(question)
    db.flush()
    from backend.ai.notifications import enabled
    if res.diagnostics.get("knowledge_gap") and enabled():
        res.diagnostics["email_question"] = question.id
    db.add(
        ChatMessageModel(
            session_id=sid,
            role="assistant",
            content=(res.answer or "")[:8000],
            response_type=res.response_type,
            intent=res.intent,
            product_ids=new_pids,
            sources=[s.model_dump() for s in res.sources],
            created_at=now,
        )
    )
    db.commit()
    return sid


def list_customer_chats(db: Session, customer_id: str, limit: int = 30) -> list[dict[str, Any]]:
    cid = (customer_id or "").strip()
    if not cid:
        return []
    rows = db.scalars(
        select(ChatSessionModel)
        .where(ChatSessionModel.customer_id == cid)
        .order_by(desc(ChatSessionModel.updated_at))
        .limit(limit)
    ).all()
    return [_session_to_dict(s) for s in rows]


def get_customer_chat(db: Session, session_id: str, customer_id: str) -> Optional[dict[str, Any]]:
    cid = (customer_id or "").strip()
    if not cid:
        return None
    sess = db.get(ChatSessionModel, session_id)
    if not sess or sess.customer_id != cid:
        return None
    msgs = db.scalars(
        select(ChatMessageModel)
        .where(ChatMessageModel.session_id == session_id)
        .order_by(ChatMessageModel.id.asc())
    ).all()
    return {**_session_to_dict(sess), "messages": [_msg_to_dict(m) for m in msgs]}


def record_chat_feedback(
    db: Session, session_id: str, customer_id: Optional[str], feedback: Literal["up", "down"]
) -> bool:
    sess = db.get(ChatSessionModel, session_id)
    if not sess:
        return False
    if customer_id and sess.customer_id and sess.customer_id != customer_id:
        return False
    sess.feedback = feedback
    sess.updated_at = _now_iso()
    db.commit()
    return True


def _session_to_dict(s: ChatSessionModel) -> dict[str, Any]:
    return {
        "session_id": s.session_id,
        "customer_id": s.customer_id,
        "title": s.title,
        "language": s.language,
        "status": s.status,
        "requirements": s.requirements or {},
        "product_ids": s.product_ids or [],
        "compared_ids": s.compared_ids or [],
        "feedback": s.feedback,
        "summary": s.summary_json,
        "summary_msg_count": s.summary_msg_count or 0,
        "message_count": s.message_count or 0,
        "created_at": s.created_at,
        "updated_at": s.updated_at,
    }


def _msg_to_dict(m: ChatMessageModel) -> dict[str, Any]:
    return {
        "id": m.id,
        "role": m.role,
        "content": m.content,
        "response_type": m.response_type,
        "intent": m.intent,
        "product_ids": m.product_ids or [],
        "sources": m.sources or [],
        "created_at": m.created_at,
    }


def list_admin_conversations(
    db: Session,
    q: Optional[str] = None,
    status: Optional[str] = None,
    category: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict[str, Any]:
    rows = db.scalars(select(ChatSessionModel).order_by(desc(ChatSessionModel.updated_at))).all()
    ql = (q or "").strip().lower()
    filtered = []
    for s in rows:
        req = s.requirements or {}
        if status and status != "all" and s.status != status:
            continue
        if category and category != "all" and req.get("category") != category:
            continue
        ist_date = _to_ist_date(s.updated_at)
        if date_from and ist_date < date_from[:10]:
            continue
        if date_to and ist_date > date_to[:10]:
            continue
        if ql:
            blob = f"{s.title} {s.session_id} {s.customer_id or ''} {req}".lower()
            if ql not in blob:
                continue
        filtered.append(s)
    total = len(filtered)
    start = max(0, (page - 1) * page_size)
    items = [_session_to_dict(s) for s in filtered[start : start + page_size]]
    return {"total": total, "page": page, "page_size": page_size, "conversations": items}


def get_admin_conversation(db: Session, session_id: str) -> Optional[dict[str, Any]]:
    sess = db.get(ChatSessionModel, session_id)
    if not sess:
        return None
    msgs = db.scalars(
        select(ChatMessageModel)
        .where(ChatMessageModel.session_id == session_id)
        .order_by(ChatMessageModel.id.asc())
    ).all()
    return {**_session_to_dict(sess), "messages": [_msg_to_dict(m) for m in msgs]}


def summarize_conversation(db: Session, session_id: str, force: bool = False) -> Optional[dict[str, Any]]:
    """Return cached Gemini summary unless new messages arrived or force=True."""
    sess = db.get(ChatSessionModel, session_id)
    if not sess:
        return None
    if (
        not force
        and sess.summary_json
        and int(sess.summary_msg_count or 0) >= int(sess.message_count or 0)
    ):
        return {"cached": True, "summary": sess.summary_json}

    msgs = db.scalars(
        select(ChatMessageModel)
        .where(ChatMessageModel.session_id == session_id)
        .order_by(ChatMessageModel.id.asc())
    ).all()
    req = sess.requirements or {}
    cfg = get_gemini_config()
    transcript = "\n".join(f"{m.role.upper()}: {m.content[:350]}" for m in msgs[-16:])

    summary_dict: Optional[dict[str, Any]] = None
    if cfg["configured"] and transcript:
        r = gemini_client.generate(
            prompt=(
                f"Session status: {sess.status}, Feedback: {sess.feedback or 'none'}, "
                f"Context: {req}\n\nTranscript:\n{transcript}"
            ),
            system_instruction=(
                "Summarize this boAt customer chat concisely from the transcript and context only. "
                "Never invent details."
            ),
            response_schema=ConversationSummary,
            temperature=0,
            max_output_tokens=450,
        )
        if r.ok:
            try:
                summary_dict = ConversationSummary.model_validate_json(r.text).model_dump()
            except Exception:
                summary_dict = None

    if not summary_dict:
        unresolved = [
            m.content[:140]
            for m in msgs
            if m.role == "user" and sess.status == "unresolved"
        ][-2:]
        cat = req.get("category")
        bud = f"≤ ₹{int(req['max_price']):,}" if req.get("max_price") else "Not specified"
        summary_dict = ConversationSummary(
            requirements_and_budget=f"Category: {cat or 'Any'}, Budget: {bud}, Use: {req.get('use_case') or 'General'}",
            requested_products_categories=[c for c in ([cat] if cat else []) + list(sess.product_ids or [])[:4]],
            preferred_features=list(req.get("features") or []),
            purchase_intent="high" if (sess.compared_ids or req.get("max_price")) else ("support_only" if sess.status == "active" and not cat else "medium"),
            unresolved_questions=unresolved,
            customer_feedback=f"Explicit rating: {sess.feedback}" if sess.feedback else "None recorded",
            suggested_followup="Follow up with verified in-stock options or clarify missing preference." if unresolved else "No action needed.",
        ).model_dump()

    sess.summary_json = summary_dict
    sess.summary_msg_count = int(sess.message_count or 0)
    db.commit()
    return {"cached": False, "summary": summary_dict}


def delete_conversation(db: Session, session_id: str) -> bool:
    sess = db.get(ChatSessionModel, session_id)
    if not sess:
        return False
    db.execute(delete(ChatMessageModel).where(ChatMessageModel.session_id == session_id))
    db.execute(delete(ChatSessionModel).where(ChatSessionModel.session_id == session_id))
    db.commit()
    return True


def bulk_delete_conversations(
    db: Session,
    session_ids: Optional[list[str]] = None,
    older_than_days: Optional[int] = None,
) -> int:
    targets: list[str] = []
    if session_ids:
        targets.extend([s.strip() for s in session_ids if s.strip()])
    if older_than_days is not None and older_than_days >= 0:
        cutoff = (datetime.now(timezone.utc) - timedelta(days=older_than_days)).isoformat()
        old_ids = db.scalars(
            select(ChatSessionModel.session_id).where(ChatSessionModel.updated_at < cutoff)
        ).all()
        targets.extend(list(old_ids))
    unique_ids = list(dict.fromkeys(targets))
    if not unique_ids:
        return 0
    db.execute(delete(ChatMessageModel).where(ChatMessageModel.session_id.in_(unique_ids)))
    res = db.execute(delete(ChatSessionModel).where(ChatSessionModel.session_id.in_(unique_ids)))
    db.commit()
    return int(res.rowcount or 0)


def get_customer_demand_analytics(
    db: Session,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    category: Optional[str] = None,
) -> dict[str, Any]:
    """Compute real Customer Demand Analytics from TiDB chat_sessions & chat_messages."""
    sessions = db.scalars(select(ChatSessionModel).order_by(ChatSessionModel.updated_at.asc())).all()
    filtered = []
    for s in sessions:
        req = s.requirements or {}
        ist_date = _to_ist_date(s.updated_at)
        if date_from and ist_date < date_from[:10]:
            continue
        if date_to and ist_date > date_to[:10]:
            continue
        if category and category != "all" and req.get("category") != category:
            continue
        filtered.append(s)

    session_ids = [s.session_id for s in filtered]
    msgs = (
        db.scalars(select(ChatMessageModel).where(ChatMessageModel.session_id.in_(session_ids))).all()
        if session_ids
        else []
    )

    cust_counts = Counter(s.customer_id for s in filtered if s.customer_id)
    returning_customers = sum(1 for _, c in cust_counts.items() if c > 1)

    daily_counts: Counter[str] = Counter()
    cat_counts: Counter[str] = Counter()
    prod_counts: Counter[str] = Counter()
    comp_counts: Counter[str] = Counter()
    feat_counts: Counter[str] = Counter()
    budget_counts: Counter[str] = Counter()
    lang_counts: Counter[str] = Counter()
    feedback_counts: Counter[str] = Counter()
    intent_counts: Counter[str] = Counter()
    high_intent = 0
    unresolved_sessions = []

    for s in filtered:
        daily_counts[_to_ist_date(s.updated_at)] += 1
        lang_counts[s.language or "English"] += 1
        if s.feedback in ("up", "down"):
            feedback_counts[s.feedback] += 1
        req = s.requirements or {}
        if req.get("category"):
            cat_counts[req["category"]] += 1
        for f in req.get("features") or []:
            feat_counts[str(f).replace("_", " ").title()] += 1
        if req.get("use_case"):
            feat_counts[str(req["use_case"]).title()] += 1
        max_p = req.get("max_price")
        if isinstance(max_p, (int, float)):
            if max_p <= 1000:
                budget_counts["Under ₹1,000"] += 1
            elif max_p <= 2000:
                budget_counts["₹1,001–₹2,000"] += 1
            elif max_p <= 3500:
                budget_counts["₹2,001–₹3,500"] += 1
            else:
                budget_counts["Above ₹3,500"] += 1
        for pid in s.product_ids or []:
            prod_counts[pid] += 1
        for pid in s.compared_ids or []:
            comp_counts[pid] += 1
        if s.compared_ids or (req.get("max_price") and s.status == "completed"):
            high_intent += 1
            intent_counts["high"] += 1
        elif s.status == "active" and not req.get("category"):
            intent_counts["support_only"] += 1
        else:
            intent_counts["medium"] += 1
        if s.status == "unresolved":
            unresolved_sessions.append(
                {
                    "session_id": s.session_id,
                    "title": s.title,
                    "category": req.get("category") or "Any",
                    "budget": max_p,
                    "updated_at": s.updated_at,
                }
            )

    # Map product IDs to human names
    all_pids = list(set(prod_counts) | set(comp_counts))
    pid_names: dict[str, str] = {}
    if all_pids:
        try:
            prows = db.execute(
                select(ProductModel.product_id, ProductModel.name).where(ProductModel.product_id.in_(all_pids))
            ).all()
            pid_names = {r[0]: str(r[1]).split("|")[0].strip() for r in prows}
        except Exception:
            pid_names = {}

    return {
        "total_conversations": len(filtered),
        "total_messages": len(msgs),
        "unique_customers": len(cust_counts),
        "returning_customers": returning_customers,
        "high_intent_conversations": high_intent,
        "unresolved_count": len(unresolved_sessions),
        "feedback": {
            "up": feedback_counts.get("up", 0),
            "down": feedback_counts.get("down", 0),
        },
        "daily_frequency": [{"date": d, "conversations": c} for d, c in sorted(daily_counts.items())],
        "top_categories": [{"category": k, "count": v} for k, v in cat_counts.most_common(10)],
        "top_products": [
            {"product_id": pid, "name": pid_names.get(pid, pid), "count": v}
            for pid, v in prod_counts.most_common(8)
        ],
        "frequently_compared": [
            {"product_id": pid, "name": pid_names.get(pid, pid), "count": v}
            for pid, v in comp_counts.most_common(8)
        ],
        "budget_ranges": [{"range": k, "count": v} for k, v in budget_counts.most_common()],
        "demanded_features": [{"feature": k, "count": v} for k, v in feat_counts.most_common(10)],
        "purchase_intent": [{"intent": k, "count": v} for k, v in intent_counts.most_common()],
        "languages": [{"language": k, "count": v} for k, v in lang_counts.most_common()],
        "unresolved_queries": unresolved_sessions[:12],
    }

def knowledge_gaps(db, gap_id=None, action=None, resolution=""):
    from sqlalchemy import func
    stmt = select(ChatMessageModel).where(ChatMessageModel.role == "user",
        ChatMessageModel.response_type.in_(["gap_open", "gap_resolved", "gap_dismissed"])).order_by(ChatMessageModel.id)
    rows = db.scalars(stmt.with_for_update() if action else stmt).all()
    groups = {}
    for row in rows:
        meta = (row.sources or [{}])[0]
        category = meta.get("category") or row.intent
        normalized = " ".join(re.findall(r"[^\W_]+", row.content.casefold()))
        key = hashlib.sha256(f"{category}|{normalized}".encode()).hexdigest()
        if key == gap_id and action:
            if action == "resolved" and meta.get("email"):
                from backend.ai.notifications import notify
                if not resolution.strip():
                    from fastapi import HTTPException
                    raise HTTPException(422, "Enter a verified resolution for subscribed customers")
                notify(meta["email"], row.content, resolution.strip())
                row.sources = [{k:v for k,v in meta.items() if k != "email"}]
            row.response_type = "gap_" + action
        group = groups.setdefault(key, {"id": key, "frequency": 0, "category": category,
            "pending": 0, "missing": meta.get("missing") or row.content})
        group["pending"] += int(bool(meta.get("email")) and row.response_type == "gap_open")
        group.update(frequency=group["frequency"] + 1, timestamp=row.created_at, status=row.response_type[4:])
    if action:
        db.commit()
    answered = db.scalar(select(func.count(ChatMessageModel.id)).where(
        ChatMessageModel.role == "user", ChatMessageModel.response_type == "evaluated")) or 0
    total = answered + len(rows)
    return {"items": sorted(groups.values(), key=lambda g: g["timestamp"], reverse=True),
            "unanswered": len(rows), "evaluated": total, "rate": round(100 * len(rows) / total, 1) if total else None}
