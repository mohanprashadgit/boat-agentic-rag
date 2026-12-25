"""Same-origin browser sessions. Keep credentials and runtime state outside Git."""
import hashlib
import hmac
import os
import secrets
import sqlite3
import time
from contextlib import closing

from fastapi import APIRouter, HTTPException, Request, Response
from pydantic import BaseModel, Field

router = APIRouter()
COOKIE = "boat_staff"
CUSTOMER = "boat_customer"
TTL = 3600


def production():
    return bool(os.getenv("RENDER")) or os.getenv("APP_ENV") == "production"


def digest(token):
    return hashlib.sha256(token.encode()).hexdigest()


def password_hash(password, salt):
    return hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt), 600000).hex()


def connection():
    db = sqlite3.connect(os.getenv("BOAT_SESSION_DB", ".boat-sessions.sqlite"), timeout=10)
    db.execute("CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, expiry INTEGER, role TEXT)")
    db.execute("CREATE TABLE IF NOT EXISTS attempts (client TEXT, at INTEGER)")
    return db


def _cookie_samesite() -> str:
    return "none" if production() else "lax"


def issue(response, cookie, role, ttl):
    token = secrets.token_urlsafe(32)
    with closing(connection()) as db, db:
        db.execute("DELETE FROM sessions WHERE expiry <= ?", (time.time(),))
        db.execute("INSERT INTO sessions VALUES (?,?,?)", (digest(token), time.time()+ttl, role))
    response.set_cookie(cookie, token, max_age=ttl, httponly=True, secure=production(), samesite=_cookie_samesite())


def identity(request, cookie, role):
    token = request.cookies.get(cookie)
    if token:
        key = digest(token)
        with closing(connection()) as db:
            if db.execute("SELECT 1 FROM sessions WHERE id=? AND role=? AND expiry>?", (key,role,time.time())).fetchone():
                return key
    raise HTTPException(401, "Session required")


def require_admin(request):
    return identity(request, COOKIE, "staff")


class Login(BaseModel):
    username: str = Field(max_length=128)
    password: str = Field(max_length=256)


@router.post("/api/access/login")
def login(body: Login, request: Request, response: Response):
    client = request.client.host if request.client else "unknown"
    now = time.time()
    with closing(connection()) as db, db:
        db.execute("DELETE FROM attempts WHERE at<?", (now-900,))
        if db.execute("SELECT COUNT(*) FROM attempts WHERE client=?", (client,)).fetchone()[0] >= 5:
            raise HTTPException(429, "Try again in 15 minutes")
        db.execute("INSERT INTO attempts VALUES (?,?)", (client,now))
    admin_user = os.getenv("BOAT_ADMIN_USER", "")
    admin_password = os.getenv("BOAT_ADMIN_PASSWORD", "")
    configured = os.getenv("BOAT_ADMIN_HASH", "").split(":")
    if not admin_user or (not admin_password and len(configured) != 2):
        raise HTTPException(503, "Staff access needs configuration")
    if admin_password:
        valid = secrets.compare_digest(body.password.encode(), admin_password.encode())
    else:
        valid = secrets.compare_digest(password_hash(body.password, configured[0]), configured[1])
    if not valid or not secrets.compare_digest(body.username.encode(), admin_user.encode()):
        raise HTTPException(401, "Invalid credentials")
    with closing(connection()) as db, db:
        db.execute("DELETE FROM attempts WHERE client=?", (client,))
    issue(response, COOKIE, "staff", TTL)
    return {"authenticated": True}


@router.get("/api/access/session")
def session(request: Request):
    require_admin(request)
    return {"authenticated": True}


@router.post("/api/access/logout")
def logout(request: Request, response: Response):
    with closing(connection()) as db, db:
        db.execute("DELETE FROM sessions WHERE id=?", (digest(request.cookies.get(COOKIE,"")),))
    response.delete_cookie(COOKIE, httponly=True, secure=production(), samesite=_cookie_samesite())
    return {"ok": True}


@router.post("/api/access/consent")
def consent(request: Request, response: Response):
    try:
        customer(request)
    except HTTPException:
        key = os.getenv("BOAT_CUSTOMER_SECRET")
        if not key:
            raise HTTPException(503, "Chat consent needs configuration")
        token = secrets.token_urlsafe(32)
        signature = hmac.digest(key.encode(), token.encode(), "sha256").hex()
        response.set_cookie(CUSTOMER, f"{token}.{signature}", max_age=365*86400,
                            httponly=True, secure=production(), samesite=_cookie_samesite())
    return {"accepted": True}


def customer(request):
    token, _, signature = request.cookies.get(CUSTOMER, "").partition(".")
    key = os.getenv("BOAT_CUSTOMER_SECRET")
    if token and key and secrets.compare_digest(signature.encode(), hmac.digest(key.encode(), token.encode(), "sha256").hex().encode()):
        return digest(token)
    raise HTTPException(401, "Chat consent required")


@router.get("/api/access/customer")
def consent_status(request: Request):
    customer(request)
    return {"accepted": True}
