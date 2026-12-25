"""Tests for production security hardening: headers, docs disabling, authz, and rate limiting."""
from __future__ import annotations

import importlib
from fastapi.testclient import TestClient

import backend.main as main_mod


def test_security_headers_and_unauthorized_admin_routes():
    client = TestClient(main_mod.app)
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.headers.get("X-Content-Type-Options") == "nosniff"
    assert res.headers.get("X-Frame-Options") == "DENY"
    assert res.headers.get("Referrer-Policy") == "strict-origin-when-cross-origin"
    assert res.headers.get("Permissions-Policy") == "camera=(), microphone=(), geolocation=()"

    for path in (
        "/api/admin/conversations",
        "/api/admin/analytics/demand",
        "/api/database/status",
        "/api/rag/stats",
        "/api/sync/status",
    ):
        r = client.get(path)
        assert r.status_code == 401, f"{path} returned {r.status_code}"


def test_production_disables_openapi_and_docs(monkeypatch):
    monkeypatch.setenv("APP_ENV", "production")
    reloaded = importlib.reload(main_mod)
    try:
        client = TestClient(reloaded.app)
        assert client.get("/docs").status_code == 404
        assert client.get("/redoc").status_code == 404
        assert client.get("/openapi.json").status_code == 404
    finally:
        monkeypatch.delenv("APP_ENV", raising=False)
        importlib.reload(main_mod)


def test_rate_limit_triggers_429():
    main_mod._CHAT_RATE_BUCKETS.clear()
    for _ in range(main_mod._CHAT_RATE_LIMIT_PER_MIN):
        main_mod._check_rate_limit("test-rate-ip")
    try:
        main_mod._check_rate_limit("test-rate-ip")
        assert False, "Expected HTTPException 429"
    except Exception as exc:
        assert getattr(exc, "status_code", None) == 429
    finally:
        main_mod._CHAT_RATE_BUCKETS.clear()
