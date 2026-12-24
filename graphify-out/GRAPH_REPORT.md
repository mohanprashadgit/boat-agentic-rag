# Graph Report - rag_project  (2026-12-25)

## Corpus Check
- 88 files · ~81,498 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 3, .example 1)

## Summary
- 979 nodes · 2873 edges · 45 communities (36 shown, 9 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 131 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `1c205a7e`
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
- re
- ai/schemas.py
- offline.mjs
- scheduler.py
- api.ts
- AdminScrapingPage.tsx
- ChatbotPage
- App.tsx
- cn
- ExplorePage.tsx
- test_shopping.py
- repository.py
- ChatbotPage.tsx
- react
- test_phase5_agents.py
- re
- react
- graph.py
- retriever.py
- tools.py
- database.py
- config.py
- AdminAgentsPage.tsx
- AdminKnowledgeBasePage.tsx
- isolate

## God Nodes (most connected - your core abstractions)
1. `is_tidb_configured()` - 38 edges
2. `cn()` - 37 edges
3. `react` - 33 edges
4. `ProductModel` - 30 edges
5. `useApp()` - 30 edges
6. `formatINR()` - 29 edges
7. `lucide-react` - 27 edges
8. `react-router-dom` - 24 edges
9. `_require_admin_token()` - 23 edges
10. `AnimatedRoutes()` - 23 edges

## Surprising Connections (you probably didn't know these)
- `test_langgraph_routing_and_missing_key_handling()` --calls--> `ChatRequest`  [EXTRACTED]
  tests/test_phase5_agents.py → backend/ai/schemas.py
- `test_chat_persistence_summary_analytics_and_delete()` --uses--> `ChatMessageModel`  [INFERRED]
  tests/test_shopping.py → backend/db/models.py
- `test_chat_persistence_summary_analytics_and_delete()` --uses--> `ChatSessionModel`  [INFERRED]
  tests/test_shopping.py → backend/db/models.py
- `test_rag_chunking_and_stats_endpoint()` --calls--> `ProductModel`  [EXTRACTED]
  tests/test_scraper.py → backend/db/models.py
- `test_rag_chunking_and_stats_endpoint()` --calls--> `VariantModel`  [EXTRACTED]
  tests/test_scraper.py → backend/db/models.py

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
Cohesion: 0.20
Nodes (24): framer-motion, CinematicMorphingHero(), scenes, CinematicCarousel(), Reel(), collection(), images, order (+16 more)

### Community 3 - "runner.py"
Cohesion: 0.05
Nodes (49): ConflictRecord, ImageRecord, KnowledgeDocument, ProductRecord, ProductVariant, ScrapeStatus, ServiceCenterRecord, VideoRecord (+41 more)

### Community 4 - "main.py"
Cohesion: 0.08
Nodes (67): knowledge_gaps(), get_public_ai_status(), get_workflow_definition(), is_tidb_configured(), admin_conversation_delete(), admin_conversation_detail(), admin_conversation_summarize(), admin_conversations_bulk_delete() (+59 more)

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
Nodes (12): KnowledgeModel, build_knowledge_chunks(), build_product_chunks(), _sha256(), split_text_intelligently(), TextChunk, _fetch_existing_hashes(), get_bge_m3_model() (+4 more)

### Community 12 - "AdminDatabasePage.tsx"
Cohesion: 0.14
Nodes (19): AdminDatabasePage(), handleRunEval(), handleStartEmbedding(), handleStopEmbedding(), handleVectorSearch(), CHART_COLORS, ColumnMeta, formatBytes() (+11 more)

### Community 17 - "re"
Cohesion: 0.26
Nodes (13): category(), _classify_message_fallback(), compare(), _fallback_conversational_reply(), has_feature(), _is_valid_recipient(), money(), response() (+5 more)

### Community 18 - "ai/schemas.py"
Cohesion: 0.33
Nodes (7): AgentTestRequest, ComparisonMatrix, ComparisonRow, ConversationTurn, ExecutionStep, IntentDelta, TokenUsageInfo

### Community 20 - "offline.mjs"
Cohesion: 0.07
Nodes (32): playwright@^1.66.1, playwright, btn(), errors, go(), loc(), old, py (+24 more)

### Community 21 - "scheduler.py"
Cohesion: 0.17
Nodes (19): EmbeddingModel, invalidate_repository_cache(), rag_embed_start(), _runner(), invalidate_vector_stats_cache(), _append_log(), apply_incremental_knowledge_delta(), apply_incremental_product_delta() (+11 more)

### Community 22 - "api.ts"
Cohesion: 0.20
Nodes (16): AdminConversationsPage(), executeConfirmedDelete(), handleSummarize(), openDetail(), ACCENT_BY_CATEGORY, adminAuthHeaders(), bulkDeleteAdminConversations(), deleteAdminConversation() (+8 more)

### Community 23 - "AdminScrapingPage.tsx"
Cohesion: 0.18
Nodes (17): recharts@^3.11.3, recharts, ADMIN_CHART_SERIES, AdminScrapingPage(), handleAction(), refresh(), INITIAL_STATUS, BackendScrapeStatus (+9 more)

### Community 24 - "ChatbotPage"
Cohesion: 0.16
Nodes (13): ChatbotPage(), handleCitationClick(), handleNewChat(), handleRegenerate(), renderMarkdownWithCitations(), sendMessage(), stopGeneration(), fetchAiStatus() (+5 more)

### Community 25 - "App.tsx"
Cohesion: 0.13
Nodes (20): AdminAgentsPage, AdminAnalyticsPage, AdminCatalogPage, AdminConversationsPage, AdminCustomerIntelligencePage, AdminDatabasePage, AdminGeminiPage, AdminIntegrationsPage (+12 more)

### Community 26 - "cn"
Cohesion: 0.15
Nodes (19): ADMIN_NAV, AppShell(), CUSTOMER_NAV, NavItem, AnimatedCounter(), FlowingRedWave(), loadProducts(), useCatalogData() (+11 more)

### Community 27 - "ExplorePage.tsx"
Cohesion: 0.14
Nodes (11): MagneticButton(), SkeletonCard(), SoundWaveVisualizer(), TaglineReveal(), AppContext, AppContextValue, AppMode, ThemeMode (+3 more)

### Community 28 - "test_shopping.py"
Cohesion: 0.07
Nodes (47): bulk_delete_conversations(), ConversationSummary, delete_conversation(), _derive_status(), get_admin_conversation(), get_customer_chat(), get_customer_demand_analytics(), list_admin_conversations() (+39 more)

### Community 29 - "repository.py"
Cohesion: 0.22
Nodes (21): Base, MediaModel, ProductModel, VariantModel, _cache_get(), _cache_set(), _effective_product_offer(), get_category_price_stats() (+13 more)

### Community 30 - "ChatbotPage.tsx"
Cohesion: 0.21
Nodes (13): lucide-react, react-router-dom, Analysis, ChatResults(), Choice, detail(), Picture(), ProductDetailChatCard() (+5 more)

### Community 31 - "react"
Cohesion: 0.10
Nodes (23): CategoryTabsBar(), CategoryTabsBarProps, Props, imageSource(), ProductPreviewModalProps, ChatComparisonData, ChatMessage, ChatSource (+15 more)

### Community 32 - "test_phase5_agents.py"
Cohesion: 0.21
Nodes (9): build_comparison_matrix_data(), detect_language(), detect_prompt_injection(), extract_category_hint(), parse_budget_constraints(), test_budget_parser_expressions(), test_category_hints_and_comparison_matrix(), test_language_detection_english_tamil_tanglish() (+1 more)

### Community 33 - "re"
Cohesion: 0.11
Nodes (18): get_gemini_config(), assign_fit_labels(), _base_model_key(), build_clarification_payload(), build_requirement_summary(), deduplicate_listings(), enrich_specs_from_text(), find_verified_upgrade() (+10 more)

### Community 34 - "react"
Cohesion: 0.24
Nodes (6): react, BrandIntro(), AdminPipelinePage(), runLiveTrace(), buildLiveNodes(), PipelineNode

### Community 35 - "graph.py"
Cohesion: 0.28
Nodes (15): AgentState, _build_graph(), _classify_intent(), _comparison_specialist_node(), _general_greeting_node(), _intent_router_node(), _product_specialist_node(), _response_generator_node() (+7 more)

### Community 36 - "retriever.py"
Cohesion: 0.16
Nodes (11): embed_texts(), _embed_via_cloudflare(), _embed_via_hf_inference(), _l2_normalize(), _cached_query_embedding(), _eval_single_mode(), evaluate_retrieval(), get_vector_stats() (+3 more)

### Community 37 - "tools.py"
Cohesion: 0.15
Nodes (8): hybrid_search(), is_embedding_active(), live_product_verify_tool(), product_search_tool(), search_knowledge_deterministic(), search_products_deterministic(), support_knowledge_tool(), get_embedding_progress()

### Community 38 - "database.py"
Cohesion: 0.13
Nodes (8): create_app_engine(), create_server_engine(), ensure_database_exists(), get_db(), _ssl_connect_args(), _chunks(), run_migration(), init_schema()

### Community 40 - "AdminAgentsPage.tsx"
Cohesion: 0.32
Nodes (7): AdminAgentsPage(), handleRunTest(), AIAgentInfo, Step, Turn, fetchAgentsWorkflow(), testAgentWorkflow()

### Community 41 - "AdminKnowledgeBasePage.tsx"
Cohesion: 0.31
Nodes (7): KBDocument, AdminKnowledgeBasePage(), refreshGaps(), CATEGORIES, fetchCustomerCare(), fetchServiceCenters(), knowledgeGaps()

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
  _Cohesion score 0.054693877551020405 - nodes in this community are weakly interconnected._
- **Why does `react` connect `react` to `package.json`, `useApp`, `AdminDatabasePage.tsx`, `AdminScrapingPage.tsx`, `App.tsx`, `cn`, `ExplorePage.tsx`, `ChatbotPage.tsx`, `react`, `AdminAgentsPage.tsx`, `AdminKnowledgeBasePage.tsx`?**
  _High betweenness centrality (0.022) - this node is a cross-community bridge._
- **Should `services` be split into smaller, more focused modules?**
  _Cohesion score 0.1111111111111111 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `ChatbotPage.tsx` to `package.json`, `useApp`, `AdminDatabasePage.tsx`, `AdminScrapingPage.tsx`, `App.tsx`, `cn`, `ExplorePage.tsx`, `react`, `react`, `AdminAgentsPage.tsx`, `AdminKnowledgeBasePage.tsx`?**
  _High betweenness centrality (0.013) - this node is a cross-community bridge._
- **Should `runner.py` be split into smaller, more focused modules?**
  _Cohesion score 0.05287739783152627 - nodes in this community are weakly interconnected._
- **Should `main.py` be split into smaller, more focused modules?**
  _Cohesion score 0.08160192713038242 - nodes in this community are weakly interconnected._