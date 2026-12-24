from __future__ import annotations

import os
from pathlib import Path
from typing import Any, Generator

import certifi
from dotenv import load_dotenv
from sqlalchemy import create_engine, text
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session, sessionmaker

PROJECT_ROOT = Path(__file__).resolve().parents[2]
load_dotenv(PROJECT_ROOT / ".env")

TIDB_HOST = os.getenv("TIDB_HOST", "").strip()
TIDB_PORT = int(os.getenv("TIDB_PORT", "4000"))
TIDB_USER = os.getenv("TIDB_USER", "").strip()
TIDB_PASSWORD = os.getenv("TIDB_PASSWORD", "")
TIDB_DATABASE = os.getenv("TIDB_DATABASE", "BOAT_RAG").strip() or "BOAT_RAG"
TIDB_SSL_VERIFY = os.getenv("TIDB_SSL_VERIFY", "true").lower() != "false"


def is_tidb_configured() -> bool:
    return bool(TIDB_HOST and TIDB_USER and TIDB_PASSWORD)


def _ssl_connect_args() -> dict[str, Any]:
    if not TIDB_SSL_VERIFY:
        return {}
    return {"ssl": {"ca": certifi.where()}}


def create_server_engine() -> Engine:
    """Engine connected to TiDB server (no default DB) to safely CREATE DATABASE IF NOT EXISTS."""
    url = f"mysql+pymysql://{TIDB_USER}:{TIDB_PASSWORD}@{TIDB_HOST}:{TIDB_PORT}/?charset=utf8mb4"
    return create_engine(
        url,
        connect_args=_ssl_connect_args(),
        pool_pre_ping=True,
        pool_recycle=1800,
    )


def create_app_engine() -> Engine | None:
    if not is_tidb_configured():
        return None
    url = f"mysql+pymysql://{TIDB_USER}:{TIDB_PASSWORD}@{TIDB_HOST}:{TIDB_PORT}/{TIDB_DATABASE}?charset=utf8mb4"
    return create_engine(
        url,
        connect_args={**_ssl_connect_args(), "connect_timeout": 10, "read_timeout": 30},
        pool_size=10,
        max_overflow=20,
        pool_pre_ping=False,
        pool_recycle=300,
    )


engine: Engine | None = create_app_engine()
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False) if engine else None


def ensure_database_exists() -> None:
    if not is_tidb_configured():
        raise RuntimeError("TiDB credentials are not configured in .env")
    srv = create_server_engine()
    try:
        with srv.connect() as conn:
            conn.execute(text(f"CREATE DATABASE IF NOT EXISTS `{TIDB_DATABASE}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"))
            conn.commit()
    finally:
        srv.dispose()


def get_db() -> Generator[Session, None, None]:
    if SessionLocal is None:
        raise RuntimeError("Database engine not initialized")
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
