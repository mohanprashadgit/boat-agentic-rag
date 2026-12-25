# Threat Model: boAt Agentic RAG (`rag_project`)

## 1. Scope & System Model
- **Frontend (`src/`)**: React 19 + TypeScript + Tailwind CSS + Vite 8 SPA (`dist/`), served as a static site (`boat-rag-frontend` on Render) or via FastAPI static serving.
- **Backend (`backend/`)**: FastAPI (`backend/main.py`) with TiDB Cloud Serverless (`BOAT_RAG`, SQL + `VECTOR(1024)`), LangGraph + Google Gemini (`backend/ai/`), Hybrid RRF RAG (`backend/rag/`), Playwright/Crawl4AI scraper (`backend/scraper/`), and SQLite session store (`backend/access.py`).
- **Out of Scope**: TiDB Cloud infrastructure, Render platform networking, third-party Google Gemini / Cloudflare Workers AI internal infrastructure.

## 2. Trust Boundaries, Assets & Entry Points
- **Boundaries**:
  1. Browser <-> FastAPI Public API (`/api/products`, `/api/categories`, `/api/knowledge`, `/api/chat`, `/api/chat/stream`, `/api/access/*`).
  2. Browser <-> FastAPI Staff-Protected API (`/api/admin/*`, `/api/database/*`, `/api/rag/*`, `/api/agents/*`, `/api/scraping/*`, `/api/sync/*`).
  3. FastAPI <-> TiDB Cloud (`pymysql` over TLS), Google Gemini API, Cloudflare Workers AI, and local SQLite `.boat-sessions.sqlite`.
- **Critical Assets**:
  - `TIDB_PASSWORD`, `GEMINI_API_KEY`, `CLOUDFLARE_API_TOKEN`, `BOAT_ADMIN_HASH`, `BOAT_CUSTOMER_SECRET`, `SMTP_PASSWORD`.
  - 5 Core RAG tables (`products`, `variants`, `media`, `knowledge`, `embeddings` with 10,096 vectors) and 2 customer persistence tables (`chat_sessions`, `chat_messages`).
  - Proprietary AI system prompts (`MASTER_SYSTEM_INSTRUCTIONS`), LangGraph orchestration, and Hybrid RAG retrieval logic.

## 3. Threats & Abuse Paths
| ID | Threat | Likelihood | Impact | Existing & Added Mitigations |
|---|---|---|---|---|
| T1 | **Frontend bundle reverse engineering & source map leakage** | High | Medium | Disable `sourcemap` in `vite.config.ts`; strip `console`/`debugger`; apply safe `javascript-obfuscator` on app chunks; keep all prompts, RAG, and secrets exclusively on backend. |
| T2 | **Unauthorized admin/DB/RAG endpoint access** | Medium | High | `administrative_access` middleware enforces `require_admin()` (`boat_staff` HTTP-only signed session) on `/api/admin`, `/api/database`, `/api/rag`, `/api/agents`, `/api/scraping`, `/api/sync`, `/api/exports`, `/api/urls`. |
| T3 | **API schema & debug reconnaissance in production** | High | Low-Med | Disable `/docs`, `/redoc`, and `/openapi.json` when `RENDER` or `APP_ENV=production`; omit `/docs` link from `GET /`. |
| T4 | **API abuse / brute-force / chat flooding** | Medium | Medium | IP-based sliding-window rate limiting on `/api/chat`, `/api/chat/stream`, `/api/agents/test`, `/api/access/consent`, and `/api/customer/*`; 5-attempt / 15-min SQLite lockout on `/api/access/login`. |
| T5 | **Secret leakage in Git history or bundle** | Low-Med | Critical | `.env` and `.boat-sessions.sqlite` gitignored; Gitleaks scan; zero secrets in `src/` or `dist/`. |
| T6 | **Clickjacking / MIME sniffing / missing security headers** | Medium | Low-Med | Security headers middleware (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`). |
