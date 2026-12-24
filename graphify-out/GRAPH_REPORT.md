# Graph Report - rag_project  (2026-12-24)

## Corpus Check
- 83 files · ~72,312 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 3, .example 1)

## Summary
- 891 nodes · 2534 edges · 44 communities (35 shown, 9 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 103 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `e4ffda2e`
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
- graph.py
- offline.mjs
- scheduler.py
- api.ts
- AdminScrapingPage.tsx
- ChatbotPage
- App.tsx
- cn
- shopping.py
- test_shopping.py
- typing
- ChatbotPage.tsx
- react
- repository.py
- sales.py
- tools.py
- ChatResults.tsx
- retriever.py
- ShoppingContext
- database.py
- config.py
- AdminAgentsPage.tsx
- retrieve
- catalog

## God Nodes (most connected - your core abstractions)
1. `cn()` - 34 edges
2. `useApp()` - 30 edges
3. `react` - 30 edges
4. `is_tidb_configured()` - 29 edges
5. `formatINR()` - 27 edges
6. `ProductModel` - 24 edges
7. `lucide-react` - 24 edges
8. `KnowledgeModel` - 22 edges
9. `AnimatedRoutes()` - 22 edges
10. `react-router-dom` - 22 edges

## Surprising Connections (you probably didn't know these)
- `ask()` --calls--> `run_agent_workflow()`  [EXTRACTED]
  tests/test_shopping.py → backend/ai/graph.py
- `test_language_detection_english_tamil_tanglish()` --calls--> `detect_language()`  [EXTRACTED]
  tests/test_phase5_agents.py → backend/ai/tools.py
- `test_prompt_injection_guard()` --calls--> `detect_prompt_injection()`  [EXTRACTED]
  tests/test_phase5_agents.py → backend/ai/tools.py
- `test_budget_parser_expressions()` --calls--> `parse_budget_constraints()`  [EXTRACTED]
  tests/test_phase5_agents.py → backend/ai/tools.py
- `test_rag_chunking_and_stats_endpoint()` --calls--> `ProductModel`  [EXTRACTED]
  tests/test_scraper.py → backend/db/models.py

## Import Cycles
- None detected.

## Communities (44 total, 9 thin omitted)

### Community 0 - "package.json"
Cohesion: 0.05
Nodes (47): dependencies, clsx@^2.1.1, framer-motion@^15.0.3, gsap@^3.15.1, lucide-react@^1.96.0, react@^19.3.1, react-dom@^19.3.1, react-markdown@^10.1.0 (+39 more)

### Community 1 - "services"
Cohesion: 0.11
Nodes (17): key, sync, value, destination, source, type, services, buildCommand (+9 more)

### Community 2 - "useApp"
Cohesion: 0.34
Nodes (12): lucide-react, react-router-dom, CinematicCarousel(), Reel(), ProductPreviewModal(), ADMIN_CHART_PALETTE, calcDiscountPercent(), formatINR() (+4 more)

### Community 3 - "runner.py"
Cohesion: 0.05
Nodes (49): ConflictRecord, ImageRecord, KnowledgeDocument, ProductRecord, ProductVariant, ScrapeStatus, ServiceCenterRecord, VideoRecord (+41 more)

### Community 4 - "main.py"
Cohesion: 0.09
Nodes (59): get_public_ai_status(), get_workflow_definition(), is_tidb_configured(), get_database_status(), invalidate_repository_cache(), query_knowledge(), agents_status(), agents_workflow() (+51 more)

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
Cohesion: 0.25
Nodes (7): Architecture & Folder Structure, boAt Agentic RAG — AI Shopping Assistant & Operations Studio, Environment Variables (`.env`), Key API Endpoints, Local Development & Testing, Render Deployment & Hosting Cost Estimate, TiDB Cloud `BOAT_RAG` Schema (5 Tables)

### Community 11 - "embedder.py"
Cohesion: 0.16
Nodes (16): KnowledgeModel, VariantModel, build_knowledge_chunks(), build_product_chunks(), _sha256(), split_text_intelligently(), TextChunk, embed_texts() (+8 more)

### Community 12 - "AdminDatabasePage.tsx"
Cohesion: 0.14
Nodes (19): AdminDatabasePage(), handleRunEval(), handleStartEmbedding(), handleStopEmbedding(), handleVectorSearch(), CHART_COLORS, ColumnMeta, formatBytes() (+11 more)

### Community 17 - "AppContext.tsx"
Cohesion: 0.20
Nodes (5): AppContext, AppContextValue, AppMode, AppProvider(), ThemeMode

### Community 18 - "graph.py"
Cohesion: 0.08
Nodes (39): AgentState, _build_graph(), _classify_intent(), _comparison_specialist_node(), _general_greeting_node(), _intent_router_node(), _product_specialist_node(), _response_generator_node() (+31 more)

### Community 20 - "offline.mjs"
Cohesion: 0.07
Nodes (32): playwright@^1.66.1, playwright, btn(), errors, go(), loc(), old, py (+24 more)

### Community 21 - "scheduler.py"
Cohesion: 0.19
Nodes (14): _append_log(), apply_incremental_knowledge_delta(), apply_incremental_product_delta(), configure_scheduler(), _ensure_scheduler(), get_sync_status(), _load_persisted_status(), _persist_status() (+6 more)

### Community 22 - "api.ts"
Cohesion: 0.22
Nodes (11): KBDocument, AdminKnowledgeBasePage(), CATEGORIES, ACCENT_BY_CATEGORY, fetchCustomerCare(), fetchScrapedKnowledge(), fetchServiceCenters(), mapBackendKnowledge() (+3 more)

### Community 23 - "AdminScrapingPage.tsx"
Cohesion: 0.19
Nodes (16): recharts@^3.11.3, recharts, ADMIN_CHART_SERIES, AdminScrapingPage(), handleAction(), refresh(), INITIAL_STATUS, fetchCoverageReport() (+8 more)

### Community 24 - "ChatbotPage"
Cohesion: 0.16
Nodes (11): rememberChats(), ChatbotPage(), handleCitationClick(), handleNewChat(), handleRegenerate(), renderMarkdownWithCitations(), sendMessage(), stopGeneration() (+3 more)

### Community 25 - "App.tsx"
Cohesion: 0.11
Nodes (24): react, AdminAgentsPage, AdminAnalyticsPage, AdminCatalogPage, AdminConversationsPage, AdminDatabasePage, AdminGeminiPage, AdminIntegrationsPage (+16 more)

### Community 26 - "cn"
Cohesion: 0.12
Nodes (27): ADMIN_NAV, AppShell(), CUSTOMER_NAV, NavItem, AnimatedCounter(), FlowingRedWave(), MagneticButton(), SkeletonCard() (+19 more)

### Community 27 - "shopping.py"
Cohesion: 0.17
Nodes (9): is_any_or_skip(), next_discovery_question(), category(), _classify_message_fallback(), _fallback_conversational_reply(), _is_valid_recipient(), update(), parse_budget_constraints() (+1 more)

### Community 28 - "test_shopping.py"
Cohesion: 0.18
Nodes (15): GeminiCallResult, ask(), product(), test_conversational_understanding_and_no_forced_slots(), test_details_and_unknown_specs(), test_followup(), test_gift_and_reset(), test_hybrid_only_reorders_valid() (+7 more)

### Community 29 - "typing"
Cohesion: 0.19
Nodes (6): _chunks(), run_migration(), Base, EmbeddingModel, init_schema(), MediaModel

### Community 30 - "ChatbotPage.tsx"
Cohesion: 0.13
Nodes (17): CategoryTabsBarProps, Props, ProductPreviewModalProps, chatHistory, ChatComparisonData, ChatMessage, ChatSession, ChatSource (+9 more)

### Community 31 - "react"
Cohesion: 0.17
Nodes (19): framer-motion, CinematicMorphingHero(), scenes, CategoryTabsBar(), collection(), images, imageSource(), order (+11 more)

### Community 32 - "repository.py"
Cohesion: 0.40
Nodes (12): ProductModel, _cache_get(), _cache_set(), get_category_price_stats(), inspect_table_records(), _knowledge_to_dict(), _product_to_dict(), query_categories() (+4 more)

### Community 33 - "sales.py"
Cohesion: 0.20
Nodes (7): assign_fit_labels(), _base_model_key(), deduplicate_listings(), enrich_specs_from_text(), find_verified_upgrade(), sanitize_spec_value(), clean_specs()

### Community 34 - "tools.py"
Cohesion: 0.18
Nodes (6): is_embedding_active(), live_product_verify_tool(), product_search_tool(), search_products_deterministic(), support_knowledge_tool(), get_embedding_progress()

### Community 35 - "ChatResults.tsx"
Cohesion: 0.53
Nodes (5): Analysis, ChatResults(), Choice, detail(), Picture()

### Community 36 - "retriever.py"
Cohesion: 0.26
Nodes (7): _cached_query_embedding(), _eval_single_mode(), evaluate_retrieval(), get_vector_stats(), hybrid_search(), _rerank_score(), _tokenize()

### Community 37 - "ShoppingContext"
Cohesion: 0.22
Nodes (10): get_gemini_config(), build_clarification_payload(), build_requirement_summary(), generate_sales_answer(), ShoppingContext, compare(), extract(), money() (+2 more)

### Community 38 - "database.py"
Cohesion: 0.20
Nodes (5): create_app_engine(), create_server_engine(), ensure_database_exists(), get_db(), _ssl_connect_args()

### Community 40 - "AdminAgentsPage.tsx"
Cohesion: 0.32
Nodes (7): AdminAgentsPage(), handleRunTest(), AIAgentInfo, Step, Turn, fetchAgentsWorkflow(), testAgentWorkflow()

### Community 41 - "retrieve"
Cohesion: 0.33
Nodes (6): has_feature(), retrieve(), rank(), specialist(), verify(), test_variant()

## Knowledge Gaps
- **9 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `playwright` connect `offline.mjs` to `package.json`?**
  _High betweenness centrality (0.034) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.054693877551020405 - nodes in this community are weakly interconnected._
- **Why does `react` connect `App.tsx` to `package.json`, `useApp`, `AdminDatabasePage.tsx`, `AppContext.tsx`, `api.ts`, `AdminScrapingPage.tsx`, `cn`, `ChatbotPage.tsx`, `react`, `ChatResults.tsx`, `AdminAgentsPage.tsx`?**
  _High betweenness centrality (0.022) - this node is a cross-community bridge._
- **Should `services` be split into smaller, more focused modules?**
  _Cohesion score 0.1111111111111111 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `useApp` to `package.json`, `AdminDatabasePage.tsx`, `api.ts`, `AdminScrapingPage.tsx`, `App.tsx`, `cn`, `ChatbotPage.tsx`, `react`, `ChatResults.tsx`, `AdminAgentsPage.tsx`?**
  _High betweenness centrality (0.014) - this node is a cross-community bridge._
- **Should `runner.py` be split into smaller, more focused modules?**
  _Cohesion score 0.05221017514595496 - nodes in this community are weakly interconnected._
- **Should `main.py` be split into smaller, more focused modules?**
  _Cohesion score 0.08959311424100157 - nodes in this community are weakly interconnected._