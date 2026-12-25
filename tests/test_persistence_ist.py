"""Tests for Asia/Kolkata timezone filtering, cookie SameSite policy, and demand analytics."""
from __future__ import annotations

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from backend.access import _cookie_samesite
from backend.ai.chat_store import (
    _to_ist_date,
    get_customer_demand_analytics,
    list_admin_conversations,
)
from backend.db.models import Base, ChatSessionModel


def test_to_ist_date_converts_utc_across_midnight():
    # 2026-12-24 20:00:00 UTC == 2026-12-25 01:30:00 IST
    assert _to_ist_date("2026-12-24T20:00:00+00:00") == "2026-12-25"
    # 2026-12-24 18:00:00 UTC == 2026-12-24 23:30:00 IST
    assert _to_ist_date("2026-12-24T18:00:00+00:00") == "2026-12-24"


def test_cookie_samesite_matches_environment(monkeypatch):
    monkeypatch.delenv("RENDER", raising=False)
    monkeypatch.delenv("APP_ENV", raising=False)
    assert _cookie_samesite() == "lax"

    monkeypatch.setenv("RENDER", "true")
    assert _cookie_samesite() == "none"


def test_ist_date_filtering_and_purchase_intent_analytics():
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(bind=engine)
    Session = sessionmaker(bind=engine)
    with Session() as db:
        db.add(
            ChatSessionModel(
                session_id="s-ist-1",
                customer_id="c-1",
                title="Airdopes under 2000",
                language="English",
                status="completed",
                requirements={"category": "True Wireless Earbuds", "max_price": 2000, "features": ["ANC"]},
                product_ids=["p1"],
                compared_ids=[],
                message_count=2,
                created_at="2026-12-24T20:00:00+00:00",
                updated_at="2026-12-24T20:00:00+00:00",
            )
        )
        db.commit()

        res = list_admin_conversations(db, date_from="2026-12-25", date_to="2026-12-25")
        assert res["total"] == 1
        assert res["conversations"][0]["session_id"] == "s-ist-1"

        analytics = get_customer_demand_analytics(db, date_from="2026-12-25", date_to="2026-12-25")
        assert analytics["total_conversations"] == 1
        assert analytics["daily_frequency"] == [{"date": "2026-12-25", "conversations": 1}]
        assert analytics["high_intent_conversations"] == 1
        assert analytics["purchase_intent"] == [{"intent": "high", "count": 1}]
