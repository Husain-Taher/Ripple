from __future__ import annotations

import hashlib
import hmac
import json
import os
import time
from datetime import date
from pathlib import Path
from typing import Dict, Tuple

from fastapi import Depends, FastAPI, Header, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, Field

MIN_COMMUNITY_USERS = 50
RATE_LIMIT_MAX_PER_MIN = 60
FACTORS_PATH = Path(__file__).resolve().parents[2] / "data" / "factors" / "v1.json"
SIGNING_SECRET = os.environ.get("RIPPLE_FACTOR_SIGNING_SECRET", "ripple-dev-signing-secret")

app = FastAPI(title="Ripple Optional Sync API", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://ripple-4ij.pages.dev",
        "http://localhost:5173",
        "http://localhost:5174",
        "http://localhost:5175",
    ],
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "X-Ripple-User"],
)

# In-memory store for local dev/tests; swap for Postgres pool in production.
_users: set[str] = set()
_daily_totals: Dict[Tuple[str, date, str], "DailyTotal"] = {}
_rate_buckets: Dict[str, list[float]] = {}


class DailyTotal(BaseModel):
    model_config = ConfigDict(extra="forbid")

    day: date
    provider: str = Field(pattern="^(chatgpt|claude|gemini|perplexity|copilot|other)$")
    replies: int = Field(ge=0, le=10000)
    energy_low: float = Field(ge=0)
    energy_likely: float = Field(ge=0)
    energy_high: float = Field(ge=0)
    water_low: float = Field(ge=0)
    water_likely: float = Field(ge=0)
    water_high: float = Field(ge=0)
    factor_version: str = Field(max_length=20)


def current_user(x_ripple_user: str = Header(..., min_length=1)) -> str:
    now = time.time()
    bucket = [t for t in _rate_buckets.get(x_ripple_user, []) if now - t < 60]
    if len(bucket) >= RATE_LIMIT_MAX_PER_MIN:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Rate limit exceeded",
        )
    bucket.append(now)
    _rate_buckets[x_ripple_user] = bucket
    _users.add(x_ripple_user)
    return x_ripple_user


@app.get("/v1/factors")
def get_factors():
    raw = FACTORS_PATH.read_bytes()
    signature = hmac.new(SIGNING_SECRET.encode("utf-8"), raw, hashlib.sha256).hexdigest()
    return {
        "factors": json.loads(raw.decode("utf-8")),
        "signature": signature,
        "algorithm": "hmac-sha256",
    }


@app.post("/v1/daily-totals", status_code=204)
def upload_daily_total(total: DailyTotal, user_id: str = Depends(current_user)):
    _daily_totals[(user_id, total.day, total.provider)] = total


@app.get("/v1/community")
def get_community_average():
    distinct_users = {uid for (uid, _, _) in _daily_totals.keys()}
    count = len(distinct_users)
    if count < MIN_COMMUNITY_USERS:
        return {
            "available": False,
            "contributors": count,
            "required": MIN_COMMUNITY_USERS,
        }

    rows = list(_daily_totals.values())
    n = len(rows)
    return {
        "available": True,
        "contributors": count,
        "avg_energy_likely": sum(r.energy_likely for r in rows) / n,
        "avg_water_likely": sum(r.water_likely for r in rows) / n,
    }


@app.delete("/v1/me", status_code=204)
def delete_me(user_id: str = Depends(current_user)):
    _users.discard(user_id)
    for key in [k for k in _daily_totals if k[0] == user_id]:
        del _daily_totals[key]
