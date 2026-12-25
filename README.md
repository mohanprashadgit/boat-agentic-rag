# boAt Agentic RAG — AI Shopping Assistant & Operations Studio

Full-stack Agentic RAG platform for discovering, comparing, and supporting official **boAt** products using **React + TypeScript + Tailwind CSS**, **FastAPI**, **TiDB Cloud Serverless (SQL + 1024-dim Vectors)**, **BAAI/bge-m3**, **LangGraph**, and **Google Gemini 3.5 Flash-Lite**.

> **Current Milestone Status:** Full-stack Agentic RAG platform is complete and verified locally. **10,084 `BAAI/bge-m3` 1024-dim vectors** (`2,023` products + `8,061` knowledge) are committed in TiDB `BOAT_RAG.embeddings`, **Hybrid RAG evaluation achieved `100.0% Hit@5`, `92.5% Recall@5`, `1.0 MRR`, and `305.5 ms` avg latency**, and Render production deployment is ready (not yet deployed).

---

## Architecture & Folder Structure

```text
rag_project/
├── backend/
│   ├── ai/                  # Phase 5: Gemini Flash wrapper, LangGraph 9-agent workflow, 16-category sales assistant, Pydantic schemas
│   ├── db/                  # Phase 3: TiDB Cloud TLS engine, 5 ORM tables, TTL-cached repository
│   ├── rag/                 # Phase 4: Intelligent chunking, BAAI/bge-m3 embedder, Hybrid RRF retriever
│   ├── scraper/             # Phase 2: Crawl4AI + Playwright scraper, media downloader, JSONL exports
│   ├── storage/             # Phase 8: Cloudflare R2 media sync helper
│   ├── sync/                # Phase 7: APScheduler incremental content-hash delta synchronization
│   ├── main.py              # FastAPI REST + SSE streaming API server
│   ├── schemas.py           # Core scraping & catalog Pydantic schemas
│   └── requirements.txt     # Python dependencies
├── src/
│   ├── components/
│   │   ├── hero/            # 10-stage sticky scroll 3D Morphing Bento Hero + Coral Mobile Hero
│   │   ├── layout/          # Collapsible sidebar & mobile bottom navigation (AppShell)
│   │   ├── products/        # 3D Coverflow Carousel, CategoryTabsBar, ProductCard, PreviewModal
│   │   └── ui/              # Motion primitives, SoundWaveVisualizer, SkeletonCard
│   ├── context/             # Theme, reduced motion, compare & wishlist state
│   ├── pages/
│   │   ├── customer/        # Home, Explore, ProductDetails, Compare, Chatbot (SSE), ChatHistory
│   │   └── admin/           # Overview, Catalog, Scraping & Sync, KB, TiDB & Vectors, Agents, Pipeline
│   ├── services/api.ts      # Typed frontend API + SSE streaming client
│   └── index.css            # Unified Light (#FFF5F1 / #FF1744) & Dark (#09090B) design tokens
├── tests/                   # Pytest unit & integration tests (Phase 2–7)
├── Dockerfile               # Production single-worker FastAPI container
├── .dockerignore
├── render.yaml              # Render Blueprint (Docker backend + Static React frontend)
├── .env.example             # Environment variable template (no secrets)
└── TASK_PROGRESS.json       # Live phase & verification tracker
```

---

## TiDB Cloud `BOAT_RAG` Schema (5 Core RAG Tables + 2 Chat/Analytics Tables)

1. `products` — 1,066 official boAt products (price, original_price, discount, rating, stock, specs, `content_hash`, `last_verified_at`)
2. `variants` — Product colour/SKU variants linked via `product_id`
3. `media` — Deduplicated product images & metadata (`content_hash`, `local_path`, `original_url`)
4. `knowledge` — 2,223 FAQs, warranty, return/refund, delivery, customer care, service centre & manual documents
5. `embeddings` — 1024-dimensional `VECTOR(1024)` `BAAI/bge-m3` chunks (`10,084` total chunks)
6. `chat_sessions` & `chat_messages` — Separate customer conversation persistence, cached Gemini summaries, and real Customer Demand Analytics (Admin-protected)

---

## Environment Variables (`.env`)

Copy `.env.example` to `.env` and configure:
- **TiDB Cloud**: `TIDB_HOST`, `TIDB_PORT=4000`, `TIDB_USER`, `TIDB_PASSWORD`, `TIDB_DATABASE=BOAT_RAG`, `TIDB_SSL_VERIFY=true`
- **Gemini AI**: `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-3.5-flash-lite`
- **Security & CORS**: `FRONTEND_ORIGIN`, `BOAT_ADMIN_USER`, `BOAT_ADMIN_HASH` (staff sessions protect `/api/scraping/*`, `/api/rag/embed/*`, `/api/agents/test`, `/api/sync/*`)
- **Incremental Sync**: `ENABLE_AUTO_SYNC=false`, `SYNC_INTERVAL_MINUTES=360`
- **Object Storage (Cloudflare R2)**: `MEDIA_PUBLIC_BASE_URL`, `R2_ENDPOINT_URL`, `R2_BUCKET_NAME`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`
- **Frontend**: `VITE_API_BASE_URL` (for production builds pointing to the Render backend)

---

## Local Development & Testing

```powershell
# 1. Start FastAPI backend (port 8000)
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000

# 2. Start React + Vite frontend (port 5173)
npm run dev

# 3. Run unit & integration tests
python -m pytest -q

# 4. Production frontend build
npm run build
```

---

## Key API Endpoints

- **Health & Catalog**: `GET /api/health`, `GET /api/products`, `GET /api/products/{id}`, `GET /api/categories`, `GET /api/knowledge`, `GET /api/media/{path}`
- **Database & Hybrid RAG**: `GET /api/database/status`, `GET /api/database/table/{name}`, `GET /api/rag/stats`, `POST /api/rag/search`, `GET /api/rag/evaluate`
- **Embeddings (Admin)**: `GET /api/rag/embed/status`, `POST /api/rag/embed/start`, `POST /api/rag/embed/stop`
- **Agentic AI (Phase 5 & 6)**: `POST /api/chat`, `POST /api/chat/stream` (SSE), `GET /api/ai/status`, `GET /api/agents/status`, `GET /api/agents/workflow`, `POST /api/agents/test`
- **Incremental Sync (Phase 7, Admin)**: `GET /api/sync/status`, `POST /api/sync/now`, `POST /api/sync/pause`, `POST /api/sync/resume`, `PUT /api/sync/config`

---

## Render Deployment & Hosting Cost Estimate

### Verified Hybrid RAG Benchmark (8 Queries, 10,084 `BAAI/bge-m3` Vectors)
| Retrieval Mode | Hit@5 | Recall@5 | MRR | Avg Relevance | Avg Latency |
|---|---|---|---|---|---|
| **SQL-only** | `62.5%` | `60.0%` | `0.625` | `0.5577` | `168.1 ms` |
| **Semantic-only (BGE-M3)** | `100.0%` | `92.5%` | `0.9375` | `0.7063` | `4611.2 ms` *(cold load)* |
| **Hybrid RAG (SQL + BGE-M3 + RRF)** | **`100.0%`** | **`92.5%`** | **`1.0`** | `0.6274` | **`305.5 ms`** |

### Deployment Steps (Render Blueprint `render.yaml`)
1. Connect the GitHub repository (`mohanprashadgit/boat-agentic-rag`) in Render using `render.yaml`.
2. **Backend (`boat-rag-backend`, Docker `--workers 1`, health check `/api/health`)**:
   - Plan: **Render Free (512 MB RAM)** at **$0 / month** when using `EMBEDDING_PROVIDER=cloudflare` (`@cf/baai/bge-m3`, `84.7 MB` RSS measured without local PyTorch; `cos_vs_local = 0.999999`, `100% Hit@5`, `92.5% Recall@5`, `1.0 MRR`, `353.1 ms` avg latency; 10,000 free Neurons/day). Switch to `EMBEDDING_PROVIDER=local` on Render Standard (2 GB RAM) if running BGE-M3 in-process.
   - Required Env Vars: `TIDB_HOST`, `TIDB_PORT=4000`, `TIDB_USER`, `TIDB_PASSWORD`, `TIDB_DATABASE=BOAT_RAG`, `TIDB_SSL_VERIFY=true`, `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-3.5-flash-lite`, `EMBEDDING_PROVIDER=cloudflare`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `FRONTEND_ORIGIN`, `BOAT_ADMIN_USER`, `BOAT_ADMIN_HASH`, `BOAT_CUSTOMER_SECRET`, `ENABLE_AUTO_SYNC=false`, `SYNC_INTERVAL_MINUTES=360`.
3. **Frontend (`boat-rag-frontend`, Static Site)**:
   - Build Command: `npm ci && npm run build`, Publish Dir: `dist`, SPA rewrite `/* -> /index.html` (**$0 / month**).
   - Required Env Var: `VITE_API_BASE_URL` pointing to the deployed `boat-rag-backend` URL.
4. **Database & Media**:
   - **TiDB Cloud Serverless**: **$0 / month** free tier (up to 5 GiB storage).
   - **Product Images**: **$0 / month** — serves official verified boAt CDN `image_url`s stored in TiDB (`1,066 / 1,066` products) with lazy loading, in-memory caching, and local `/api/media/*` dev fallback. Cloudflare R2 is completely optional and not required.

## Staff access and customer privacy

Configure staff credentials in backend environment variables. Generate a salted PBKDF2 hash with
`python -m backend.staff_password` and store the output as `BOAT_ADMIN_HASH`. Set
`BOAT_ADMIN_USER` separately. For production, replace the initial password with a unique password
of at least 14 characters and restart the service. Short bootstrap passwords cannot sign in to production.
Use HTTPS. Staff sessions expire after one hour. Five failed sign-ins from a client within
15 minutes trigger throttling. Session and throttle state use a local SQLite file selected by
`BOAT_SESSION_DB`. For multiple workers share that file on the same host.

Set a stable random `BOAT_CUSTOMER_SECRET` in the backend secret store before enabling chat.
The signed, HTTP-only consent cookie identifies the browser for saved chats and deletion.
Cross-origin frontend builds (`VITE_API_BASE_URL` pointing to Render backend) send `credentials: 'include'` and receive `SameSite=None; Secure` session/consent cookies in production (`RENDER=true` or `APP_ENV=production`).
Admin Conversations and Customer Intelligence filter and bucket timestamps in `Asia/Kolkata` (`IST`, UTC+5:30), support Today / Yesterday / Last 7 Days / Last 30 Days / All Time / Custom Date presets, auto-refresh on focus/interval, and surface API/authentication errors separately from empty datasets.
Production builds disable source maps (`sourcemap: false`), apply safe `javascript-obfuscator` on app chunks (`vite.config.ts`), disable `/docs`/`/redoc`/`/openapi.json` when `RENDER` or `APP_ENV=production` is set, enforce security response headers, and apply IP rate limiting on chat, consent, and customer mutation endpoints (see `rag_project-threat-model.md`).
Chats created before this change retain their original ownership. Staff can handle deletion requests
for those records through the protected conversations page.

Knowledge Gaps counts actual recorded turns. Email opt-in is offered only with
`SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD` and `SMTP_FROM` set. The optional
`SMTP_PORT` defaults to 465 for implicit TLS. On resolution, enter a verified answer for
subscribed customers. To run browser checks against a local production build, set
`BOAT_TEST_ORIGIN` and run `node tests/storefront-access.mjs`.
