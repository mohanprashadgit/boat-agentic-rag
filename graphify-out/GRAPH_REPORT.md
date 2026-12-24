# Graph Report - rag_project  (2026-12-25)

## Corpus Check
- 86 files · ~80,644 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 3, .example 1)

## Summary
- 969 nodes · 2836 edges · 51 communities (41 shown, 10 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 129 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `8e99ae45`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- package.json
- services
- useApp
- test_scraper.py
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
- storage.py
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
- migrate.py
- ChatbotPage.tsx
- react
- repository.py
- re
- search_knowledge_deterministic
- graph.py
- retriever.py
- test_phase5_agents.py
- database.py
- config.py
- AdminAgentsPage.tsx
- ExplorePage.tsx
- dialog.py
- isolate
- runner.py
- extractors.py
- ScrapeManager
- .run_crawl
- api.ts
- live_product_verify_tool

## God Nodes (most connected - your core abstractions)
1. `is_tidb_configured()` - 38 edges
2. `cn()` - 37 edges
3. `react` - 32 edges
4. `useApp()` - 30 edges
5. `formatINR()` - 29 edges
6. `ProductModel` - 28 edges
7. `lucide-react` - 27 edges
8. `react-router-dom` - 24 edges
9. `AnimatedRoutes()` - 23 edges
10. `run_agent_workflow()` - 22 edges

## Surprising Connections (you probably didn't know these)
- `test_shopify_product_extractor_and_validation()` --uses--> `ProductRecord`  [INFERRED]
  tests/test_scraper.py → backend/schemas.py
- `run()` --calls--> `run_agent_workflow()`  [EXTRACTED]
  review/intelligence/dialog.py → backend/ai/graph.py
- `ask()` --calls--> `run_agent_workflow()`  [EXTRACTED]
  tests/test_shopping.py → backend/ai/graph.py
- `test_chat_persistence_summary_analytics_and_delete()` --calls--> `run_agent_workflow()`  [EXTRACTED]
  tests/test_shopping.py → backend/ai/graph.py
- `test_product_details_routing_ignores_prior_budget_and_category()` --calls--> `run_agent_workflow()`  [EXTRACTED]
  tests/test_shopping.py → backend/ai/graph.py

## Import Cycles
- None detected.

## Communities (51 total, 10 thin omitted)

### Community 0 - "package.json"
Cohesion: 0.05
Nodes (48): dependencies, clsx@^2.1.1, framer-motion@^15.0.3, gsap@^3.15.1, lucide-react@^1.96.0, react@^19.3.1, react-dom@^19.3.1, react-markdown@^10.1.0 (+40 more)

### Community 1 - "services"
Cohesion: 0.11
Nodes (17): key, sync, value, destination, source, type, services, buildCommand (+9 more)

### Community 2 - "useApp"
Cohesion: 0.27
Nodes (19): CinematicCarousel(), Reel(), cache, Photo(), shortName(), useRotation(), ProductCard(), ProductPreviewModal() (+11 more)

### Community 3 - "test_scraper.py"
Cohesion: 0.12
Nodes (10): ImageRecord, classify_url(), _parse(), is_allowed_media_url(), is_allowed_page_url(), is_regional_duplicate(), normalize_url(), MediaDownloader (+2 more)

### Community 4 - "main.py"
Cohesion: 0.08
Nodes (70): get_public_ai_status(), get_workflow_definition(), is_tidb_configured(), admin_conversation_delete(), admin_conversation_detail(), admin_conversation_summarize(), admin_conversations_bulk_delete(), admin_conversations_list() (+62 more)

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
Cohesion: 0.14
Nodes (17): VariantModel, build_knowledge_chunks(), build_product_chunks(), _sha256(), split_text_intelligently(), TextChunk, embed_texts(), _embed_via_cloudflare() (+9 more)

### Community 12 - "AdminDatabasePage.tsx"
Cohesion: 0.14
Nodes (19): AdminDatabasePage(), handleRunEval(), handleStartEmbedding(), handleStopEmbedding(), handleVectorSearch(), CHART_COLORS, ColumnMeta, formatBytes() (+11 more)

### Community 17 - "storage.py"
Cohesion: 0.22
Nodes (9): append_jsonl(), atomic_write_json(), atomic_write_jsonl(), atomic_write_text(), dir_size_bytes(), ensure_scraped_dirs(), get_r2_config(), resolve_media_url() (+1 more)

### Community 18 - "ai/schemas.py"
Cohesion: 0.21
Nodes (11): run_agent_workflow(), _to_verified_card(), AgentTestRequest, ComparisonMatrix, ComparisonRow, ConversationTurn, ExecutionStep, IntentDelta (+3 more)

### Community 20 - "offline.mjs"
Cohesion: 0.07
Nodes (32): playwright@^1.66.1, playwright, btn(), errors, go(), loc(), old, py (+24 more)

### Community 21 - "scheduler.py"
Cohesion: 0.18
Nodes (17): invalidate_repository_cache(), _runner(), invalidate_vector_stats_cache(), _append_log(), apply_incremental_knowledge_delta(), apply_incremental_product_delta(), configure_scheduler(), _ensure_scheduler() (+9 more)

### Community 22 - "api.ts"
Cohesion: 0.29
Nodes (10): AdminConversationsPage(), executeConfirmedDelete(), handleSummarize(), openDetail(), adminAuthHeaders(), bulkDeleteAdminConversations(), deleteAdminConversation(), fetchAdminConversationDetail() (+2 more)

### Community 23 - "AdminScrapingPage.tsx"
Cohesion: 0.23
Nodes (14): ADMIN_CHART_SERIES, AdminScrapingPage(), handleAction(), refresh(), INITIAL_STATUS, fetchCoverageReport(), fetchDiscoveredUrls(), fetchScrapeLogs() (+6 more)

### Community 24 - "ChatbotPage"
Cohesion: 0.21
Nodes (8): ChatbotPage(), handleCitationClick(), handleNewChat(), handleRegenerate(), renderMarkdownWithCitations(), sendMessage(), stopGeneration(), fetchAiStatus()

### Community 25 - "App.tsx"
Cohesion: 0.11
Nodes (24): recharts, AdminAgentsPage, AdminAnalyticsPage, AdminCatalogPage, AdminConversationsPage, AdminCustomerIntelligencePage, AdminDatabasePage, AdminGeminiPage (+16 more)

### Community 26 - "cn"
Cohesion: 0.10
Nodes (28): ADMIN_NAV, AppShell(), CUSTOMER_NAV, NavItem, AnimatedCounter(), FlowingRedWave(), MagneticButton(), SoundWaveVisualizer() (+20 more)

### Community 27 - "chat_store.py"
Cohesion: 0.18
Nodes (19): bulk_delete_conversations(), ConversationSummary, delete_conversation(), _derive_status(), get_admin_conversation(), get_customer_chat(), get_customer_demand_analytics(), list_admin_conversations() (+11 more)

### Community 28 - "test_shopping.py"
Cohesion: 0.12
Nodes (21): GeminiCallResult, ChatRequest, ask(), catalog(), product(), test_conversational_understanding_and_no_forced_slots(), test_details_and_unknown_specs(), test_followup() (+13 more)

### Community 29 - "migrate.py"
Cohesion: 0.29
Nodes (5): _chunks(), run_migration(), init_schema(), sha256_bytes(), sha256_text()

### Community 30 - "ChatbotPage.tsx"
Cohesion: 0.10
Nodes (25): lucide-react, react, react-router-dom, Analysis, ChatResults(), Choice, detail(), Picture() (+17 more)

### Community 31 - "react"
Cohesion: 0.12
Nodes (22): framer-motion, CinematicMorphingHero(), scenes, CategoryTabsBar(), CategoryTabsBarProps, Props, collection(), images (+14 more)

### Community 32 - "repository.py"
Cohesion: 0.25
Nodes (19): MediaModel, ProductModel, _cache_get(), _cache_set(), _effective_product_offer(), get_category_price_stats(), get_database_status(), inspect_table_records() (+11 more)

### Community 33 - "re"
Cohesion: 0.10
Nodes (30): assign_fit_labels(), _base_model_key(), build_clarification_payload(), build_requirement_summary(), deduplicate_listings(), enrich_specs_from_text(), find_verified_upgrade(), generate_sales_answer() (+22 more)

### Community 34 - "search_knowledge_deterministic"
Cohesion: 0.28
Nodes (4): build_comparison_matrix_data(), is_embedding_active(), search_knowledge_deterministic(), search_products_deterministic()

### Community 35 - "graph.py"
Cohesion: 0.33
Nodes (13): AgentState, _build_graph(), _classify_intent(), _comparison_specialist_node(), _general_greeting_node(), _intent_router_node(), _product_specialist_node(), _response_generator_node() (+5 more)

### Community 36 - "retriever.py"
Cohesion: 0.16
Nodes (9): Base, EmbeddingModel, KnowledgeModel, _eval_single_mode(), evaluate_retrieval(), get_vector_stats(), hybrid_search(), _rerank_score() (+1 more)

### Community 37 - "test_phase5_agents.py"
Cohesion: 0.25
Nodes (8): detect_language(), detect_prompt_injection(), extract_category_hint(), parse_budget_constraints(), test_budget_parser_expressions(), test_category_hints_and_comparison_matrix(), test_language_detection_english_tamil_tanglish(), test_prompt_injection_guard()

### Community 38 - "database.py"
Cohesion: 0.24
Nodes (5): create_app_engine(), create_server_engine(), ensure_database_exists(), get_db(), _ssl_connect_args()

### Community 40 - "AdminAgentsPage.tsx"
Cohesion: 0.32
Nodes (7): AdminAgentsPage(), handleRunTest(), AIAgentInfo, Step, Turn, fetchAgentsWorkflow(), testAgentWorkflow()

### Community 41 - "ExplorePage.tsx"
Cohesion: 0.38
Nodes (4): SkeletonCard(), ExplorePage(), FEATURE_OPTIONS, matchesFeature()

### Community 44 - "isolate"
Cohesion: 1.00
Nodes (3): isolate(), visit(), white()

### Community 45 - "runner.py"
Cohesion: 0.26
Nodes (10): ConflictRecord, KnowledgeDocument, ProductRecord, deduplicate_knowledge(), deduplicate_products(), detect_conflicts(), write_reports(), write_tidb_exports() (+2 more)

### Community 46 - "extractors.py"
Cohesion: 0.25
Nodes (12): ProductVariant, ServiceCenterRecord, VideoRecord, _classify_faq_topic(), extract_knowledge_from_html(), extract_shopify_product(), extract_specs_from_text(), normalize_category() (+4 more)

### Community 48 - ".run_crawl"
Cohesion: 0.23
Nodes (4): fetch_sitemap_urls(), RobotsGuard, _process_product(), test_robots_guard_blocks_restricted_paths()

### Community 49 - "api.ts"
Cohesion: 0.26
Nodes (11): ACCENT_BY_CATEGORY, fetchCustomerChats(), fetchScrapedKnowledge(), getCustomerId(), mapBackendKnowledge(), mapBackendProduct(), normalizeCategory(), sendChatFeedback() (+3 more)

### Community 50 - "live_product_verify_tool"
Cohesion: 0.29
Nodes (3): live_product_verify_tool(), product_search_tool(), support_knowledge_tool()

## Knowledge Gaps
- **10 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `playwright` connect `offline.mjs` to `package.json`?**
  _High betweenness centrality (0.031) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.05333333333333334 - nodes in this community are weakly interconnected._
- **Why does `react` connect `ChatbotPage.tsx` to `package.json`, `useApp`, `AdminDatabasePage.tsx`, `AdminScrapingPage.tsx`, `App.tsx`, `cn`, `react`, `AdminAgentsPage.tsx`, `ExplorePage.tsx`?**
  _High betweenness centrality (0.020) - this node is a cross-community bridge._
- **Should `services` be split into smaller, more focused modules?**
  _Cohesion score 0.1111111111111111 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `ChatbotPage.tsx` to `package.json`, `useApp`, `AdminDatabasePage.tsx`, `AdminScrapingPage.tsx`, `App.tsx`, `cn`, `react`, `AdminAgentsPage.tsx`, `ExplorePage.tsx`?**
  _High betweenness centrality (0.013) - this node is a cross-community bridge._
- **Should `test_scraper.py` be split into smaller, more focused modules?**
  _Cohesion score 0.1225071225071225 - nodes in this community are weakly interconnected._
- **Should `main.py` be split into smaller, more focused modules?**
  _Cohesion score 0.08067226890756303 - nodes in this community are weakly interconnected._