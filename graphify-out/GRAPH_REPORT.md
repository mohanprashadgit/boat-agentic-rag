# Graph Report - rag_project  (2026-12-25)

## Corpus Check
- 85 files · ~78,961 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 3, .example 1)

## Summary
- 960 nodes · 2802 edges · 45 communities (36 shown, 9 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 129 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `837937fc`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- package.json
- services
- useApp
- runner.py
- main.py
- compilerOptions
- adminMock.ts
- compilerOptions
- .oxlintrc.json
- boAt Agentic RAG — AI Shopping Assistant & Operations Studio
- tsconfig.json
- embedder.py
- AdminDatabasePage.tsx
- VectorType
- scraped_data/README.md
- AppContext.tsx
- ai/schemas.py
- offline.mjs
- scheduler.py
- api.ts
- AdminScrapingPage.tsx
- ChatbotPage
- App.tsx
- cn
- chat_store.py
- test_shopping.py
- typing
- ChatbotPage.tsx
- react
- repository.py
- re
- tools.py
- graph.py
- retriever.py
- config.py
- database.py
- config.py
- lucide-react
- ExplorePage.tsx
- isolate

## God Nodes (most connected - your core abstractions)
1. `is_tidb_configured()` - 38 edges
2. `cn()` - 37 edges
3. `react` - 31 edges
4. `useApp()` - 30 edges
5. `ProductModel` - 28 edges
6. `formatINR()` - 27 edges
7. `lucide-react` - 25 edges
8. `AnimatedRoutes()` - 23 edges
9. `react-router-dom` - 23 edges
10. `KnowledgeModel` - 22 edges

## Surprising Connections (you probably didn't know these)
- `ask()` --calls--> `run_agent_workflow()`  [EXTRACTED]
  tests/test_shopping.py → backend/ai/graph.py
- `test_chat_persistence_summary_analytics_and_delete()` --calls--> `run_agent_workflow()`  [EXTRACTED]
  tests/test_shopping.py → backend/ai/graph.py
- `test_langgraph_routing_and_missing_key_handling()` --calls--> `ChatRequest`  [EXTRACTED]
  tests/test_phase5_agents.py → backend/ai/schemas.py
- `ask()` --calls--> `ChatRequest`  [EXTRACTED]
  tests/test_shopping.py → backend/ai/schemas.py
- `test_chat_persistence_summary_analytics_and_delete()` --calls--> `ChatRequest`  [EXTRACTED]
  tests/test_shopping.py → backend/ai/schemas.py

## Import Cycles
- None detected.

## Communities (45 total, 9 thin omitted)

### Community 0 - "package.json"
Cohesion: 0.05
Nodes (47): dependencies, clsx@^2.1.1, framer-motion@^15.0.3, gsap@^3.15.1, lucide-react@^1.96.0, react@^19.3.1, react-dom@^19.3.1, react-markdown@^10.1.0 (+39 more)

### Community 1 - "services"
Cohesion: 0.11
Nodes (17): key, sync, value, destination, source, type, services, buildCommand (+9 more)

### Community 2 - "useApp"
Cohesion: 0.23
Nodes (17): CinematicMorphingHero(), CinematicCarousel(), Reel(), Discovery(), Photo(), shortName(), useRotation(), ProductCard() (+9 more)

### Community 3 - "runner.py"
Cohesion: 0.05
Nodes (49): ConflictRecord, ImageRecord, KnowledgeDocument, ProductRecord, ProductVariant, ScrapeStatus, ServiceCenterRecord, VideoRecord (+41 more)

### Community 4 - "main.py"
Cohesion: 0.09
Nodes (65): is_tidb_configured(), invalidate_repository_cache(), admin_conversation_delete(), admin_conversation_detail(), admin_conversation_summarize(), admin_conversations_bulk_delete(), admin_conversations_list(), admin_demand_analytics() (+57 more)

### Community 5 - "compilerOptions"
Cohesion: 0.10
Nodes (20): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+12 more)

### Community 6 - "adminMock.ts"
Cohesion: 0.14
Nodes (13): ADMIN_KPIS, AI_AGENTS, AIAgentInfo, CATEGORY_DISTRIBUTION_DATA, CHATBOT_USAGE_DATA, GEMINI_TOKEN_USAGE_DATA, INTEGRATIONS_LIST, KB_DOCUMENTS (+5 more)

### Community 7 - "compilerOptions"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 8 - ".oxlintrc.json"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 9 - "boAt Agentic RAG — AI Shopping Assistant & Operations Studio"
Cohesion: 0.20
Nodes (9): Architecture & Folder Structure, boAt Agentic RAG — AI Shopping Assistant & Operations Studio, Deployment Steps (Render Blueprint `render.yaml`), Environment Variables (`.env`), Key API Endpoints, Local Development & Testing, Render Deployment & Hosting Cost Estimate, TiDB Cloud `BOAT_RAG` Schema (5 Core RAG Tables + 2 Chat/Analytics Tables) (+1 more)

### Community 11 - "embedder.py"
Cohesion: 0.21
Nodes (12): VariantModel, build_knowledge_chunks(), build_product_chunks(), _sha256(), split_text_intelligently(), TextChunk, _fetch_existing_hashes(), get_bge_m3_model() (+4 more)

### Community 12 - "AdminDatabasePage.tsx"
Cohesion: 0.14
Nodes (19): AdminDatabasePage(), handleRunEval(), handleStartEmbedding(), handleStopEmbedding(), handleVectorSearch(), CHART_COLORS, ColumnMeta, formatBytes() (+11 more)

### Community 17 - "AppContext.tsx"
Cohesion: 0.40
Nodes (4): AppContext, AppContextValue, AppMode, ThemeMode

### Community 18 - "ai/schemas.py"
Cohesion: 0.17
Nodes (18): run_agent_workflow(), AgentTestRequest, ChatRequest, ChatResponse, ComparisonMatrix, ComparisonRow, ConversationTurn, ExecutionStep (+10 more)

### Community 20 - "offline.mjs"
Cohesion: 0.07
Nodes (32): playwright@^1.66.1, playwright, btn(), errors, go(), loc(), old, py (+24 more)

### Community 21 - "scheduler.py"
Cohesion: 0.20
Nodes (14): _append_log(), apply_incremental_knowledge_delta(), apply_incremental_product_delta(), configure_scheduler(), _ensure_scheduler(), get_sync_status(), _load_persisted_status(), _persist_status() (+6 more)

### Community 22 - "api.ts"
Cohesion: 0.17
Nodes (18): handleRunTest(), AdminConversationsPage(), executeConfirmedDelete(), handleSummarize(), openDetail(), ACCENT_BY_CATEGORY, adminAuthHeaders(), bulkDeleteAdminConversations() (+10 more)

### Community 23 - "AdminScrapingPage.tsx"
Cohesion: 0.21
Nodes (15): ADMIN_CHART_SERIES, AdminScrapingPage(), handleAction(), refresh(), INITIAL_STATUS, BackendScrapeStatus, fetchCoverageReport(), fetchDiscoveredUrls() (+7 more)

### Community 24 - "ChatbotPage"
Cohesion: 0.15
Nodes (14): rememberChats(), ChatbotPage(), handleCitationClick(), handleNewChat(), handleRegenerate(), renderMarkdownWithCitations(), sendMessage(), stopGeneration() (+6 more)

### Community 25 - "App.tsx"
Cohesion: 0.13
Nodes (20): react-dom, AdminAgentsPage, AdminAnalyticsPage, AdminCatalogPage, AdminConversationsPage, AdminCustomerIntelligencePage, AdminDatabasePage, AdminGeminiPage (+12 more)

### Community 26 - "cn"
Cohesion: 0.11
Nodes (29): ADMIN_NAV, AppShell(), CUSTOMER_NAV, NavItem, AnimatedCounter(), FlowingRedWave(), MagneticButton(), SoundWaveVisualizer() (+21 more)

### Community 27 - "chat_store.py"
Cohesion: 0.19
Nodes (18): bulk_delete_conversations(), ConversationSummary, delete_conversation(), _derive_status(), get_admin_conversation(), get_customer_chat(), get_customer_demand_analytics(), list_admin_conversations() (+10 more)

### Community 28 - "test_shopping.py"
Cohesion: 0.14
Nodes (16): GeminiCallResult, ask(), catalog(), product(), test_conversational_understanding_and_no_forced_slots(), test_details_and_unknown_specs(), test_followup(), test_gift_and_reset() (+8 more)

### Community 29 - "typing"
Cohesion: 0.22
Nodes (9): ensure_database_exists(), _chunks(), run_migration(), Base, EmbeddingModel, init_schema(), KnowledgeModel, MediaModel (+1 more)

### Community 30 - "ChatbotPage.tsx"
Cohesion: 0.15
Nodes (14): Analysis, ChatResults(), Choice, detail(), Picture(), chatHistory, ChatMessage, ChatSession (+6 more)

### Community 31 - "react"
Cohesion: 0.18
Nodes (18): framer-motion, react, scenes, CategoryTabsBarProps, Props, collection(), images, imageSource() (+10 more)

### Community 32 - "repository.py"
Cohesion: 0.27
Nodes (17): ProductModel, _cache_get(), _cache_set(), _effective_product_offer(), get_category_price_stats(), get_database_status(), _is_valid_catalog_item(), _knowledge_to_dict() (+9 more)

### Community 33 - "re"
Cohesion: 0.09
Nodes (32): get_gemini_config(), assign_fit_labels(), _base_model_key(), build_clarification_payload(), build_requirement_summary(), deduplicate_listings(), enrich_specs_from_text(), find_verified_upgrade() (+24 more)

### Community 34 - "tools.py"
Cohesion: 0.13
Nodes (8): build_comparison_matrix_data(), is_embedding_active(), live_product_verify_tool(), product_search_tool(), search_knowledge_deterministic(), search_products_deterministic(), support_knowledge_tool(), get_embedding_progress()

### Community 35 - "graph.py"
Cohesion: 0.29
Nodes (14): AgentState, _build_graph(), _classify_intent(), _comparison_specialist_node(), _general_greeting_node(), _intent_router_node(), _product_specialist_node(), _response_generator_node() (+6 more)

### Community 36 - "retriever.py"
Cohesion: 0.16
Nodes (11): embed_texts(), _embed_via_cloudflare(), _embed_via_hf_inference(), _l2_normalize(), _cached_query_embedding(), _eval_single_mode(), evaluate_retrieval(), get_vector_stats() (+3 more)

### Community 37 - "config.py"
Cohesion: 0.22
Nodes (9): get_public_ai_status(), get_workflow_definition(), detect_language(), detect_prompt_injection(), extract_category_hint(), test_category_hints_and_comparison_matrix(), test_langgraph_routing_and_missing_key_handling(), test_language_detection_english_tamil_tanglish() (+1 more)

### Community 38 - "database.py"
Cohesion: 0.23
Nodes (4): create_app_engine(), create_server_engine(), get_db(), _ssl_connect_args()

### Community 40 - "lucide-react"
Cohesion: 0.12
Nodes (16): lucide-react, react-router-dom, recharts, AdminAgentsPage(), AIAgentInfo, Step, Turn, AdminCustomerIntelligencePage() (+8 more)

### Community 41 - "ExplorePage.tsx"
Cohesion: 0.31
Nodes (5): CategoryTabsBar(), SkeletonCard(), ExplorePage(), FEATURE_OPTIONS, matchesFeature()

### Community 44 - "isolate"
Cohesion: 1.00
Nodes (3): isolate(), visit(), white()

## Knowledge Gaps
- **9 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `playwright` connect `offline.mjs` to `package.json`?**
  _High betweenness centrality (0.031) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.053877551020408164 - nodes in this community are weakly interconnected._
- **Why does `react` connect `react` to `package.json`, `useApp`, `AdminDatabasePage.tsx`, `AppContext.tsx`, `AdminScrapingPage.tsx`, `App.tsx`, `cn`, `ChatbotPage.tsx`, `lucide-react`, `ExplorePage.tsx`?**
  _High betweenness centrality (0.020) - this node is a cross-community bridge._
- **Should `services` be split into smaller, more focused modules?**
  _Cohesion score 0.1111111111111111 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `lucide-react` to `package.json`, `useApp`, `AdminDatabasePage.tsx`, `AdminScrapingPage.tsx`, `cn`, `ChatbotPage.tsx`, `react`, `ExplorePage.tsx`?**
  _High betweenness centrality (0.013) - this node is a cross-community bridge._
- **Should `runner.py` be split into smaller, more focused modules?**
  _Cohesion score 0.05334692490655794 - nodes in this community are weakly interconnected._
- **Should `main.py` be split into smaller, more focused modules?**
  _Cohesion score 0.08568646543330087 - nodes in this community are weakly interconnected._