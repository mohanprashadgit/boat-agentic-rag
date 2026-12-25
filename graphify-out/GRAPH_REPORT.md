# Graph Report - rag_project  (2026-12-25)

## Corpus Check
- 94 files · ~83,255 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 3, .example 1)

## Summary
- 1029 nodes · 3019 edges · 44 communities (36 shown, 8 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 135 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `4f27b1a2`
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
- os
- ChatbotPage.tsx
- offline.mjs
- scheduler.py
- api.ts
- AdminScrapingPage.tsx
- ChatbotPage
- App.tsx
- cn
- AppContext.tsx
- test_shopping.py
- repository.py
- ChatbotPage.tsx
- ExplorePage.tsx
- models.py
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
3. `react` - 35 edges
4. `ProductModel` - 30 edges
5. `useApp()` - 30 edges
6. `formatINR()` - 29 edges
7. `lucide-react` - 27 edges
8. `react-router-dom` - 26 edges
9. `AnimatedRoutes()` - 24 edges
10. `_require_admin_token()` - 23 edges

## Surprising Connections (you probably didn't know these)
- `test_chat_persistence_summary_analytics_and_delete()` --calls--> `run_agent_workflow()`  [EXTRACTED]
  tests/test_shopping.py → backend/ai/graph.py
- `test_language_detection_english_tamil_tanglish()` --calls--> `detect_language()`  [EXTRACTED]
  tests/test_phase5_agents.py → backend/ai/tools.py
- `test_prompt_injection_guard()` --calls--> `detect_prompt_injection()`  [EXTRACTED]
  tests/test_phase5_agents.py → backend/ai/tools.py
- `test_budget_parser_expressions()` --calls--> `parse_budget_constraints()`  [EXTRACTED]
  tests/test_phase5_agents.py → backend/ai/tools.py
- `test_shopify_product_extractor_and_validation()` --uses--> `ProductRecord`  [INFERRED]
  tests/test_scraper.py → backend/schemas.py

## Import Cycles
- None detected.

## Communities (44 total, 8 thin omitted)

### Community 0 - "package.json"
Cohesion: 0.05
Nodes (48): dependencies, clsx@^2.1.1, framer-motion@^15.0.3, gsap@^3.15.1, lucide-react@^1.96.0, react@^19.3.1, react-dom@^19.3.1, react-markdown@^10.1.0 (+40 more)

### Community 1 - "services"
Cohesion: 0.11
Nodes (17): key, sync, value, destination, source, type, services, buildCommand (+9 more)

### Community 2 - "useApp"
Cohesion: 0.19
Nodes (25): CinematicMorphingHero(), scenes, CinematicCarousel(), Reel(), collection(), images, imageSource(), order (+17 more)

### Community 3 - "runner.py"
Cohesion: 0.05
Nodes (48): ConflictRecord, ImageRecord, KnowledgeDocument, ProductRecord, ProductVariant, ScrapeStatus, ServiceCenterRecord, VideoRecord (+40 more)

### Community 4 - "main.py"
Cohesion: 0.06
Nodes (95): bulk_delete_conversations(), ConversationSummary, delete_conversation(), _derive_status(), get_admin_conversation(), get_customer_chat(), get_customer_demand_analytics(), knowledge_gaps() (+87 more)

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
Cohesion: 0.18
Nodes (10): Architecture & Folder Structure, boAt Agentic RAG — AI Shopping Assistant & Operations Studio, Deployment Steps (Render Blueprint `render.yaml`), Environment Variables (`.env`), Key API Endpoints, Local Development & Testing, Render Deployment & Hosting Cost Estimate, Staff access and customer privacy (+2 more)

### Community 11 - "embedder.py"
Cohesion: 0.15
Nodes (15): build_knowledge_chunks(), build_product_chunks(), _sha256(), split_text_intelligently(), TextChunk, embed_texts(), _embed_via_cloudflare(), _embed_via_hf_inference() (+7 more)

### Community 12 - "AdminDatabasePage.tsx"
Cohesion: 0.14
Nodes (19): AdminDatabasePage(), handleRunEval(), handleStartEmbedding(), handleStopEmbedding(), handleVectorSearch(), CHART_COLORS, ColumnMeta, formatBytes() (+11 more)

### Community 17 - "os"
Cohesion: 0.10
Nodes (18): connection(), consent(), consent_status(), customer(), digest(), identity(), issue(), login() (+10 more)

### Community 18 - "ChatbotPage.tsx"
Cohesion: 0.14
Nodes (12): ChatPrivacy(), chatHistory, rememberChats(), ChatMessage, ChatSession, ChatSource, INITIAL_WELCOME_MESSAGE, SUGGESTED_QUESTIONS (+4 more)

### Community 20 - "offline.mjs"
Cohesion: 0.07
Nodes (32): playwright@^1.66.1, playwright, btn(), errors, go(), loc(), old, py (+24 more)

### Community 21 - "scheduler.py"
Cohesion: 0.18
Nodes (17): invalidate_repository_cache(), _runner(), invalidate_vector_stats_cache(), _append_log(), apply_incremental_knowledge_delta(), apply_incremental_product_delta(), configure_scheduler(), _ensure_scheduler() (+9 more)

### Community 22 - "api.ts"
Cohesion: 0.16
Nodes (17): AdminConversationsPage(), executeConfirmedDelete(), handleSummarize(), openDetail(), ACCENT_BY_CATEGORY, bulkDeleteAdminConversations(), deleteAdminConversation(), fetchAdminConversationDetail() (+9 more)

### Community 23 - "AdminScrapingPage.tsx"
Cohesion: 0.24
Nodes (13): ADMIN_CHART_SERIES, AdminScrapingPage(), handleAction(), refresh(), INITIAL_STATUS, fetchDiscoveredUrls(), fetchScrapeLogs(), fetchSyncStatus() (+5 more)

### Community 24 - "ChatbotPage"
Cohesion: 0.15
Nodes (12): ChatbotPage(), handleCitationClick(), handleNewChat(), handleRegenerate(), renderMarkdownWithCitations(), sendMessage(), stopGeneration(), fetchAiStatus() (+4 more)

### Community 25 - "App.tsx"
Cohesion: 0.12
Nodes (25): react-router-dom, AdminAgentsPage, AdminAnalyticsPage, AdminCatalogPage, AdminConversationsPage, AdminCustomerIntelligencePage, AdminDatabasePage, AdminGeminiPage (+17 more)

### Community 26 - "cn"
Cohesion: 0.12
Nodes (23): ADMIN_NAV, AppShell(), CUSTOMER_NAV, NavItem, AnimatedCounter(), FlowingRedWave(), MagneticButton(), SoundWaveVisualizer() (+15 more)

### Community 27 - "AppContext.tsx"
Cohesion: 0.20
Nodes (5): AppContext, AppContextValue, AppMode, AppProvider(), ThemeMode

### Community 28 - "test_shopping.py"
Cohesion: 0.09
Nodes (23): GeminiCallResult, run_agent_workflow(), ChatRequest, run(), ask(), catalog(), product(), test_conversational_understanding_and_no_forced_slots() (+15 more)

### Community 29 - "repository.py"
Cohesion: 0.27
Nodes (17): ProductModel, _cache_get(), _cache_set(), _effective_product_offer(), get_category_price_stats(), get_database_status(), _is_valid_catalog_item(), _knowledge_to_dict() (+9 more)

### Community 30 - "ChatbotPage.tsx"
Cohesion: 0.35
Nodes (9): framer-motion, lucide-react, Analysis, ChatResults(), Choice, detail(), Picture(), ProductDetailChatCard() (+1 more)

### Community 31 - "ExplorePage.tsx"
Cohesion: 0.15
Nodes (14): CategoryTabsBar(), CategoryTabsBarProps, Props, ProductPreviewModalProps, SkeletonCard(), ChatComparisonData, Product, ProductCategory (+6 more)

### Community 32 - "models.py"
Cohesion: 0.23
Nodes (10): ensure_database_exists(), _chunks(), run_migration(), Base, EmbeddingModel, init_schema(), KnowledgeModel, MediaModel (+2 more)

### Community 33 - "re"
Cohesion: 0.09
Nodes (32): get_gemini_config(), assign_fit_labels(), _base_model_key(), build_clarification_payload(), build_requirement_summary(), deduplicate_listings(), enrich_specs_from_text(), find_verified_upgrade() (+24 more)

### Community 34 - "react"
Cohesion: 0.21
Nodes (7): react, recharts, BrandIntro(), PRODUCT_CATEGORIES, AdminCustomerIntelligencePage(), COLORS, fetchCustomerDemandAnalytics()

### Community 35 - "graph.py"
Cohesion: 0.17
Nodes (22): AgentState, _build_graph(), _classify_intent(), _comparison_specialist_node(), _general_greeting_node(), _intent_router_node(), _product_specialist_node(), _response_generator_node() (+14 more)

### Community 36 - "retriever.py"
Cohesion: 0.26
Nodes (7): _cached_query_embedding(), _eval_single_mode(), evaluate_retrieval(), get_vector_stats(), hybrid_search(), _rerank_score(), _tokenize()

### Community 37 - "tools.py"
Cohesion: 0.10
Nodes (17): build_comparison_matrix_data(), detect_language(), detect_prompt_injection(), extract_category_hint(), hybrid_search(), is_embedding_active(), live_product_verify_tool(), parse_budget_constraints() (+9 more)

### Community 38 - "database.py"
Cohesion: 0.21
Nodes (4): create_app_engine(), create_server_engine(), get_db(), _ssl_connect_args()

### Community 40 - "AdminAgentsPage.tsx"
Cohesion: 0.32
Nodes (7): AdminAgentsPage(), handleRunTest(), AIAgentInfo, Step, Turn, fetchAgentsWorkflow(), testAgentWorkflow()

### Community 41 - "AdminKnowledgeBasePage.tsx"
Cohesion: 0.29
Nodes (8): KBDocument, useKnowledgeData(), AdminKnowledgeBasePage(), refreshGaps(), CATEGORIES, fetchCustomerCare(), fetchServiceCenters(), knowledgeGaps()

### Community 44 - "isolate"
Cohesion: 1.00
Nodes (3): isolate(), visit(), white()

## Knowledge Gaps
- **8 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `playwright` connect `offline.mjs` to `package.json`?**
  _High betweenness centrality (0.031) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.05333333333333334 - nodes in this community are weakly interconnected._
- **Why does `react` connect `react` to `package.json`, `useApp`, `AdminDatabasePage.tsx`, `ChatbotPage.tsx`, `AdminScrapingPage.tsx`, `App.tsx`, `cn`, `AppContext.tsx`, `ChatbotPage.tsx`, `ExplorePage.tsx`, `AdminAgentsPage.tsx`, `AdminKnowledgeBasePage.tsx`?**
  _High betweenness centrality (0.018) - this node is a cross-community bridge._
- **Should `services` be split into smaller, more focused modules?**
  _Cohesion score 0.1111111111111111 - nodes in this community are weakly interconnected._
- **Why does `react-router-dom` connect `App.tsx` to `package.json`, `useApp`, `ChatbotPage.tsx`, `cn`, `ChatbotPage.tsx`, `ExplorePage.tsx`, `react`, `AdminAgentsPage.tsx`, `AdminKnowledgeBasePage.tsx`?**
  _High betweenness centrality (0.013) - this node is a cross-community bridge._
- **Should `runner.py` be split into smaller, more focused modules?**
  _Cohesion score 0.05444743935309973 - nodes in this community are weakly interconnected._
- **Should `main.py` be split into smaller, more focused modules?**
  _Cohesion score 0.05703834168811814 - nodes in this community are weakly interconnected._