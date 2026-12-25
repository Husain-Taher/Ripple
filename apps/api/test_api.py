from datetime import date
from fastapi.testclient import TestClient

from main import _daily_totals, _rate_buckets, _users, app

client = TestClient(app)


def reset_store():
    _users.clear()
    _daily_totals.clear()
    _rate_buckets.clear()


def test_factors_endpoint_returns_signed_payload():
    res = client.get("/v1/factors")
    assert res.status_code == 200
    body = res.json()
    assert body["factors"]["version"] == "2026.12.1"
    assert len(body["signature"]) == 64


def test_upload_rejects_extra_text_fields_and_delete_removes_rows():
    reset_store()
    bad = client.post(
        "/v1/daily-totals",
        headers={"X-Ripple-User": "user-1"},
        json={
            "day": str(date.today()),
            "provider": "chatgpt",
            "replies": 3,
            "energy_low": 0.5,
            "energy_likely": 1.0,
            "energy_high": 3.0,
            "water_low": 1.0,
            "water_likely": 2.5,
            "water_high": 10.0,
            "factor_version": "2026.12.1",
            "prompt_text": "never allowed",
        },
    )
    assert bad.status_code == 422

    ok = client.post(
        "/v1/daily-totals",
        headers={"X-Ripple-User": "user-1"},
        json={
            "day": str(date.today()),
            "provider": "chatgpt",
            "replies": 3,
            "energy_low": 0.5,
            "energy_likely": 1.0,
            "energy_high": 3.0,
            "water_low": 1.0,
            "water_likely": 2.5,
            "water_high": 10.0,
            "factor_version": "2026.12.1",
        },
    )
    assert ok.status_code == 204
    assert len(_daily_totals) == 1

    deleted = client.delete("/v1/me", headers={"X-Ripple-User": "user-1"})
    assert deleted.status_code == 204
    assert len(_daily_totals) == 0


def test_community_average_requires_50_contributors():
    reset_store()
    payload = {
        "day": str(date.today()),
        "provider": "chatgpt",
        "replies": 2,
        "energy_low": 0.3,
        "energy_likely": 0.6,
        "energy_high": 2.0,
        "water_low": 0.5,
        "water_likely": 1.8,
        "water_high": 8.0,
        "factor_version": "2026.12.1",
    }

    for i in range(49):
        res = client.post("/v1/daily-totals", headers={"X-Ripple-User": f"u-{i}"}, json=payload)
        assert res.status_code == 204

    under = client.get("/v1/community").json()
    assert under["available"] is False
    assert under["contributors"] == 49

    res_50 = client.post("/v1/daily-totals", headers={"X-Ripple-User": "u-49"}, json=payload)
    assert res_50.status_code == 204

    ready = client.get("/v1/community").json()
    assert ready["available"] is True
    assert ready["contributors"] == 50

