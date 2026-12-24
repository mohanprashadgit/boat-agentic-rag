# boAt Agentic RAG — AI Shopping Assistant & Operations Studio

Full-stack Agentic RAG platform for discovering, comparing, and supporting official **boAt** products using **React + TypeScript + Tailwind CSS**, **FastAPI**, **TiDB Cloud Serverless (SQL + 1024-dim Vectors)**, **BAAI/bge-m3**, **LangGraph**, and **Google Gemini 3.5 Flash-Lite**.

> **Current Milestone Status:** Frontend, backend, Gemini + LangGraph conversational sales assistant, Hybrid RAG retrieval, incremental sync, tests, and deployment configuration are complete. **BAAI/bge-m3 embedding generation is currently in progress** (resuming remaining chunks in TiDB `BOAT_RAG.embeddings`); **full 8-query Hybrid RAG evaluation and Render production deployment are pending** completion of vector indexing.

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

## TiDB Cloud `BOAT_RAG` Schema (5 Tables)

1. `products` — 1,066 official boAt products (price, original_price, discount, rating, stock, specs, `content_hash`, `last_verified_at`)
2. `variants` — Product colour/SKU variants linked via `product_id`
3. `media` — Deduplicated product images & metadata (`content_hash`, `local_path`, `original_url`)
4. `knowledge` — 2,223 FAQs, warranty, return/refund, delivery, customer care, service centre & manual documents
5. `embeddings` — 1024-dimensional `VECTOR(1024)` `BAAI/bge-m3` chunks (`10,084` total chunks)

---

## Environment Variables (`.env`)

Copy `.env.example` to `.env` and configure:
- **TiDB Cloud**: `TIDB_HOST`, `TIDB_PORT=4000`, `TIDB_USER`, `TIDB_PASSWORD`, `TIDB_DATABASE=BOAT_RAG`, `TIDB_SSL_VERIFY=true`
- **Gemini AI**: `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-3.5-flash-lite`
- **Security & CORS**: `FRONTEND_ORIGIN`, `ADMIN_API_TOKEN` (protects `/api/scraping/*`, `/api/rag/embed/*`, `/api/agents/test`, `/api/sync/*`)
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

- **Frontend (`boat-rag-frontend`)**: Render **Static Site** — **$0 / month** (free tier with SPA rewrite `/* -> /index.html`).
- **Backend (`boat-rag-backend`)**: Render **Web Service (Docker, `--workers 1`)**:
  - `BAAI/bge-m3` + PyTorch CPU + FastAPI consumes **~1.5–1.9 GB RAM** at runtime, so Render Free (512 MB) will OOM.
  - Recommended: Render **Standard** (2 GB RAM, 1 CPU) at **~$25 / month** (or **Starter** 512 MB at ~$7/mo *only* if BGE-M3 inference is offloaded to an external API/service).
- **Database**: **TiDB Cloud Serverless** — **$0 / month** free tier (up to 5 GiB storage + RU quota).
- **Persistent Media (~814 MB)**: **Cloudflare R2** — **$0 / month** (free tier covers 10 GB storage and 0 egress fees).
- **LLM**: **Google Gemini 3.5 Flash-Lite** — Free tier / pay-as-you-go per token.
