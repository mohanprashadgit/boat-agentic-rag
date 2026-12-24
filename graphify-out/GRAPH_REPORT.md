# Graph Report - rag_project  (2026-12-24)

## Corpus Check
- 94 files · ~83,114 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 14 file(s) not represented in the graph (top: .log 10, (none) 3, .example 1)

## Summary
- 890 nodes · 2530 edges · 40 communities (32 shown, 8 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 103 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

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
- scheduler.py
- AdminDatabasePage.tsx
- VectorType
- scraped_data/README.md
- AppContext.tsx
- ai/schemas.py
- offline.mjs
- cn
- useCatalogData.ts
- AdminScrapingPage.tsx
- ChatbotPage
- App.tsx
- AdminOverviewPage.tsx
- tools.py
- test_shopping.py
- graph.py
- Product
- react
- AdminCatalogPage.tsx
- os
- ChatbotPage.tsx
- isolate
- config.py
- AdminAgentsPage.tsx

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
- `test_langgraph_routing_and_missing_key_handling()` --calls--> `ChatRequest`  [EXTRACTED]
  tests/test_phase5_agents.py → backend/ai/schemas.py
- `ask()` --calls--> `ChatRequest`  [EXTRACTED]
  tests/test_shopping.py → backend/ai/schemas.py
- `ask()` --calls--> `run_agent_workflow()`  [EXTRACTED]
  tests/test_shopping.py → backend/ai/graph.py
- `test_shopify_product_extractor_and_validation()` --uses--> `ProductRecord`  [INFERRED]
  tests/test_scraper.py → backend/schemas.py
- `test_price_stock_only_change_skips_reembedding()` --calls--> `apply_incremental_product_delta()`  [EXTRACTED]
  tests/test_phase7_sync.py → backend/sync/scheduler.py

## Import Cycles
- None detected.

## Communities (40 total, 8 thin omitted)

### Community 0 - "package.json"
Cohesion: 0.05
Nodes (47): dependencies, clsx@^2.1.1, framer-motion@^15.0.3, gsap@^3.15.1, lucide-react@^1.96.0, react@^19.3.1, react-dom@^19.3.1, react-markdown@^10.1.0 (+39 more)

### Community 1 - "services"
Cohesion: 0.11
Nodes (17): key, sync, value, destination, source, type, services, buildCommand (+9 more)

### Community 2 - "useApp"
Cohesion: 0.37
Nodes (15): CinematicMorphingHero(), CinematicCarousel(), Reel(), Photo(), shortName(), useRotation(), ProductCard(), ProductPreviewModal() (+7 more)

### Community 3 - "runner.py"
Cohesion: 0.06
Nodes (46): ConflictRecord, ImageRecord, KnowledgeDocument, ProductRecord, ProductVariant, ScrapeStatus, ServiceCenterRecord, VideoRecord (+38 more)

### Community 4 - "main.py"
Cohesion: 0.09
Nodes (62): is_tidb_configured(), _cache_get(), _cache_set(), get_category_price_stats(), get_database_status(), _knowledge_to_dict(), _product_to_dict(), query_categories() (+54 more)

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

### Community 11 - "scheduler.py"
Cohesion: 0.05
Nodes (53): create_app_engine(), create_server_engine(), ensure_database_exists(), get_db(), _ssl_connect_args(), _chunks(), run_migration(), Base (+45 more)

### Community 12 - "AdminDatabasePage.tsx"
Cohesion: 0.15
Nodes (17): AdminDatabasePage(), handleRunEval(), handleStartEmbedding(), handleStopEmbedding(), handleVectorSearch(), CHART_COLORS, ColumnMeta, formatBytes() (+9 more)

### Community 17 - "AppContext.tsx"
Cohesion: 0.20
Nodes (5): AppContext, AppContextValue, AppMode, AppProvider(), ThemeMode

### Community 18 - "ai/schemas.py"
Cohesion: 0.17
Nodes (16): run_agent_workflow(), AgentTestRequest, ChatRequest, ChatResponse, ComparisonMatrix, ComparisonRow, ConversationTurn, ExecutionStep (+8 more)

### Community 20 - "offline.mjs"
Cohesion: 0.07
Nodes (32): playwright@^1.66.1, playwright, btn(), errors, go(), loc(), old, py (+24 more)

### Community 21 - "cn"
Cohesion: 0.24
Nodes (8): MagneticButton(), SoundWaveVisualizer(), TaglineReveal(), cn(), AdminPipelinePage(), runLiveTrace(), buildLiveNodes(), PipelineNode

### Community 22 - "useCatalogData.ts"
Cohesion: 0.14
Nodes (15): ADMIN_NAV, AppShell(), CUSTOMER_NAV, NavItem, KBDocument, MOCK_PRODUCTS, loadProducts(), useKnowledgeData() (+7 more)

### Community 23 - "AdminScrapingPage.tsx"
Cohesion: 0.21
Nodes (18): ADMIN_CHART_SERIES, AdminScrapingPage(), handleAction(), refresh(), INITIAL_STATUS, ACCENT_BY_CATEGORY, fetchCoverageReport(), fetchDiscoveredUrls() (+10 more)

### Community 24 - "ChatbotPage"
Cohesion: 0.18
Nodes (10): ChatbotPage(), handleCitationClick(), handleNewChat(), handleRegenerate(), renderMarkdownWithCitations(), sendMessage(), stopGeneration(), fetchAiStatus() (+2 more)

### Community 25 - "App.tsx"
Cohesion: 0.15
Nodes (19): AdminAgentsPage, AdminAnalyticsPage, AdminCatalogPage, AdminConversationsPage, AdminDatabasePage, AdminGeminiPage, AdminIntegrationsPage, AdminKnowledgeBasePage (+11 more)

### Community 26 - "AdminOverviewPage.tsx"
Cohesion: 0.17
Nodes (14): recharts@^3.11.3, recharts, AnimatedCounter(), FlowingRedWave(), AdminAnalyticsPage(), AdminOverviewPage(), CHART_PALETTE, ChartCard() (+6 more)

### Community 27 - "tools.py"
Cohesion: 0.06
Nodes (42): get_gemini_config(), assign_fit_labels(), _base_model_key(), build_clarification_payload(), build_requirement_summary(), deduplicate_listings(), enrich_specs_from_text(), find_verified_upgrade() (+34 more)

### Community 28 - "test_shopping.py"
Cohesion: 0.14
Nodes (16): GeminiCallResult, ask(), catalog(), product(), test_conversational_understanding_and_no_forced_slots(), test_details_and_unknown_specs(), test_followup(), test_gift_and_reset() (+8 more)

### Community 29 - "graph.py"
Cohesion: 0.28
Nodes (15): AgentState, _build_graph(), _classify_intent(), _comparison_specialist_node(), _general_greeting_node(), _intent_router_node(), _product_specialist_node(), _response_generator_node() (+7 more)

### Community 30 - "Product"
Cohesion: 0.20
Nodes (10): CategoryTabsBarProps, Props, ProductPreviewModalProps, ChatComparisonData, ChatMessage, ChatSource, INITIAL_WELCOME_MESSAGE, SUGGESTED_QUESTIONS (+2 more)

### Community 31 - "react"
Cohesion: 0.19
Nodes (14): framer-motion, react, scenes, collection(), images, imageSource(), order, Discovery() (+6 more)

### Community 32 - "AdminCatalogPage.tsx"
Cohesion: 0.31
Nodes (6): CategoryTabsBar(), SkeletonCard(), useCatalogData(), AdminCatalogPage(), ExplorePage(), fetchMediaLibrary()

### Community 34 - "os"
Cohesion: 0.39
Nodes (3): get_r2_config(), resolve_media_url(), upload_media_directory_to_r2()

### Community 35 - "ChatbotPage.tsx"
Cohesion: 0.18
Nodes (12): lucide-react, react-router-dom, Analysis, ChatResults(), Choice, detail(), Picture(), chatHistory (+4 more)

### Community 36 - "isolate"
Cohesion: 1.00
Nodes (3): isolate(), visit(), white()

### Community 39 - "config.py"
Cohesion: 0.17
Nodes (8): GeminiClientWrapper, get_public_ai_status(), get_workflow_definition(), detect_language(), detect_prompt_injection(), test_langgraph_routing_and_missing_key_handling(), test_language_detection_english_tamil_tanglish(), test_prompt_injection_guard()

### Community 40 - "AdminAgentsPage.tsx"
Cohesion: 0.32
Nodes (7): AdminAgentsPage(), handleRunTest(), AIAgentInfo, Step, Turn, fetchAgentsWorkflow(), testAgentWorkflow()

## Knowledge Gaps
- **8 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `playwright` connect `offline.mjs` to `package.json`?**
  _High betweenness centrality (0.034) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.054693877551020405 - nodes in this community are weakly interconnected._
- **Why does `react` connect `react` to `package.json`, `useApp`, `AdminDatabasePage.tsx`, `AppContext.tsx`, `cn`, `useCatalogData.ts`, `AdminScrapingPage.tsx`, `App.tsx`, `AdminOverviewPage.tsx`, `AdminCatalogPage.tsx`, `ChatbotPage.tsx`, `AdminAgentsPage.tsx`?**
  _High betweenness centrality (0.022) - this node is a cross-community bridge._
- **Should `services` be split into smaller, more focused modules?**
  _Cohesion score 0.1111111111111111 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `ChatbotPage.tsx` to `package.json`, `useApp`, `AdminDatabasePage.tsx`, `cn`, `useCatalogData.ts`, `AdminScrapingPage.tsx`, `App.tsx`, `AdminOverviewPage.tsx`, `react`, `AdminCatalogPage.tsx`, `AdminAgentsPage.tsx`?**
  _High betweenness centrality (0.014) - this node is a cross-community bridge._
- **Should `runner.py` be split into smaller, more focused modules?**
  _Cohesion score 0.05797979797979798 - nodes in this community are weakly interconnected._
- **Should `main.py` be split into smaller, more focused modules?**
  _Cohesion score 0.08591408591408592 - nodes in this community are weakly interconnected._