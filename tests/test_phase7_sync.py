from __future__ import annotations

from unittest.mock import MagicMock, patch

from backend.sync.scheduler import (
    apply_incremental_product_delta,
    configure_scheduler,
    get_sync_status,
    run_incremental_sync,
)


def test_price_stock_only_change_skips_reembedding():
    db = MagicMock()
    existing = MagicMock()
    existing.product_id = "boat-rockerz-450"
    existing.name = "boAt Rockerz 450"
    existing.category = "Headphones"
    existing.description = "40mm drivers"
    existing.highlights = ["15H playback"]
    existing.features = ["Bluetooth"]
    existing.specifications = {"driver_size": "40mm"}
    existing.warranty = "1 Year"
    existing.price = 999.0
    existing.in_stock = True
    db.get.return_value = existing

    delta = apply_incremental_product_delta(
        db,
        {
            "product_id": "boat-rockerz-450",
            "name": "boAt Rockerz 450",
            "category": "Headphones",
            "description": "40mm drivers",
            "highlights": ["15H playback"],
            "features": ["Bluetooth"],
            "specifications": {"driver_size": "40mm"},
            "warranty": "1 Year",
            "price": 899.0,
            "in_stock": False,
        },
    )
    assert delta["action"] == "updated"
    assert delta["needs_embedding"] is False
    assert delta["obsolete_removed"] == 0
    assert delta["price_change"]["old"] == 999.0
    assert delta["price_change"]["new"] == 899.0
    assert delta["stock_change"]["old"] is True
    assert delta["stock_change"]["new"] is False


def test_semantic_change_removes_obsolete_chunks_and_queues_embedding():
    db = MagicMock()
    existing = MagicMock()
    existing.product_id = "boat-rockerz-450"
    existing.name = "boAt Rockerz 450"
    existing.category = "Headphones"
    existing.description = "40mm drivers"
    existing.highlights = ["15H playback"]
    existing.features = ["Bluetooth"]
    existing.specifications = {"driver_size": "40mm"}
    existing.warranty = "1 Year"
    existing.price = 999.0
    existing.in_stock = True
    db.get.return_value = existing
    db.execute.return_value.rowcount = 2

    delta = apply_incremental_product_delta(
        db,
        {
            "product_id": "boat-rockerz-450",
            "name": "boAt Rockerz 450 Pro",
            "category": "Headphones",
            "description": "40mm drivers with ASAP Charge",
            "highlights": ["70H playback"],
            "features": ["Bluetooth v5.3"],
            "specifications": {"driver_size": "40mm"},
            "warranty": "1 Year",
            "price": 999.0,
            "in_stock": True,
        },
    )
    assert delta["action"] == "updated"
    assert delta["semantic_changed"] is True
    assert delta["needs_embedding"] is True
    assert delta["obsolete_removed"] == 2


def test_sync_defers_while_embedding_active_and_scheduler_starts_inactive():
    st = get_sync_status()
    assert st["enabled"] is False
    assert st["scheduler_state"] in ("inactive", "paused")

    with patch("backend.sync.scheduler.get_embedding_progress", return_value={"state": "running"}):
        res = run_incremental_sync(sample_limit=5)
        assert res["started"] is False
        assert res["reason"] == "embedding_active"

    # Configure and pause cleanly without leaving background jobs active
    res_on = configure_scheduler(enabled=True, interval_minutes=120)
    assert res_on["scheduler_state"] == "scheduled"
    assert res_on["interval_minutes"] == 120
    res_off = configure_scheduler(enabled=False)
    assert res_off["enabled"] is False
