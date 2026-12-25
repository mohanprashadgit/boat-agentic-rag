# Graph Report - rag_project  (2026-12-25)

## Corpus Check
- 99 files · ~87,078 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 3, .example 1)

## Summary
- 1043 nodes · 3092 edges · 51 communities (40 shown, 11 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 140 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `df55145d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- runner.py
- services
- useApp
- re
- models.py
- test_phase5_agents.py
- chat_store.py
- repository.py
- embedder.py
- boAt Agentic RAG — AI Shopping Assistant & Operations Studio
- cn
- cn
- HomePage.tsx
- ai/schemas.py
- utils.ts
- ChatbotPage
- scraper/__init__.py
- os
- ChatbotPage.tsx
- lucide-react
- offline.mjs
- api.ts
- AdminScrapingPage.tsx
- AdminScrapingPage.tsx
- sendMessage
- adminMock.ts
- re
- retriever.py
- test_shopping.py
- config.py
- vite.config.ts
- VirtualShowroom.tsx
- AppContext.tsx
- test_security_hardening.py
- ShowroomModel.tsx
- react
- chat_store.py
- AdminAgentsPage.tsx
- useCatalogData.ts
- backend/__init__.py
- sync/__init__.py
- AppProvider
- AdminCustomerIntelligencePage.tsx
- VectorType
- live_product_verify_tool
- ExplorePage

## God Nodes (most connected - your core abstractions)
1. `is_tidb_configured()` - 38 edges
2. `cn()` - 37 edges
3. `react` - 37 edges
4. `ProductModel` - 32 edges
5. `useApp()` - 32 edges
6. `formatINR()` - 31 edges
7. `lucide-react` - 28 edges
8. `react-router-dom` - 27 edges
9. `AnimatedRoutes()` - 25 edges
10. `ChatSessionModel` - 23 edges

## Surprising Connections (you probably didn't know these)
- `test_ist_date_filtering_and_purchase_intent_analytics()` --uses--> `Base`  [INFERRED]
  tests/test_persistence_ist.py → backend/db/models.py
- `test_rate_limit_triggers_429()` --calls--> `_check_rate_limit()`  [EXTRACTED]
  tests/test_security_hardening.py → backend/main.py
- `test_shopify_product_extractor_and_validation()` --uses--> `ProductRecord`  [INFERRED]
  tests/test_scraper.py → backend/schemas.py
- `test_langgraph_routing_and_missing_key_handling()` --calls--> `ChatRequest`  [EXTRACTED]
  tests/test_phase5_agents.py → backend/ai/schemas.py
- `ask()` --calls--> `ChatRequest`  [EXTRACTED]
  tests/test_shopping.py → backend/ai/schemas.py

## Import Cycles
- None detected.

## Communities (51 total, 11 thin omitted)

### Community 0 - "runner.py"
Cohesion: 0.06
Nodes (47): ConflictRecord, ImageRecord, KnowledgeDocument, ProductRecord, ProductVariant, ScrapeStatus, ServiceCenterRecord, VideoRecord (+39 more)

### Community 1 - "services"
Cohesion: 0.07
Nodes (73): is_tidb_configured(), admin_conversation_delete(), admin_conversation_detail(), admin_conversation_summarize(), admin_conversations_bulk_delete(), admin_conversations_list(), admin_demand_analytics(), admin_knowledge_gaps() (+65 more)

### Community 2 - "useApp"
Cohesion: 0.10
Nodes (20): connection(), consent(), consent_status(), _cookie_samesite(), customer(), digest(), identity(), issue() (+12 more)

### Community 3 - "re"
Cohesion: 0.10
Nodes (30): assign_fit_labels(), _base_model_key(), build_clarification_payload(), build_requirement_summary(), deduplicate_listings(), enrich_specs_from_text(), find_verified_upgrade(), generate_sales_answer() (+22 more)

### Community 4 - "models.py"
Cohesion: 0.11
Nodes (10): create_app_engine(), create_server_engine(), ensure_database_exists(), get_db(), _ssl_connect_args(), _chunks(), run_migration(), Base (+2 more)

### Community 5 - "test_phase5_agents.py"
Cohesion: 0.13
Nodes (13): GeminiClientWrapper, get_gemini_config(), get_public_ai_status(), get_workflow_definition(), detect_language(), detect_prompt_injection(), extract_category_hint(), parse_budget_constraints() (+5 more)

### Community 6 - "chat_store.py"
Cohesion: 0.12
Nodes (25): bulk_delete_conversations(), ConversationSummary, delete_conversation(), _derive_status(), get_admin_conversation(), get_customer_chat(), get_customer_demand_analytics(), knowledge_gaps() (+17 more)

### Community 7 - "repository.py"
Cohesion: 0.26
Nodes (19): ProductModel, VariantModel, _cache_get(), _cache_set(), _effective_product_offer(), get_category_price_stats(), get_database_status(), inspect_table_records() (+11 more)

### Community 8 - "embedder.py"
Cohesion: 0.13
Nodes (19): audit(), repair(), EmbeddingModel, KnowledgeModel, build_knowledge_chunks(), build_product_chunks(), _sha256(), split_text_intelligently() (+11 more)

### Community 9 - "boAt Agentic RAG — AI Shopping Assistant & Operations Studio"
Cohesion: 0.12
Nodes (25): react-router-dom, AdminAgentsPage, AdminAnalyticsPage, AdminCatalogPage, AdminConversationsPage, AdminCustomerIntelligencePage, AdminDatabasePage, AdminGeminiPage (+17 more)

### Community 10 - "cn"
Cohesion: 0.12
Nodes (17): GeminiCallResult, ask(), catalog(), product(), test_conversational_understanding_and_no_forced_slots(), test_details_and_unknown_specs(), test_followup(), test_gift_and_reset() (+9 more)

### Community 11 - "cn"
Cohesion: 0.13
Nodes (23): ADMIN_NAV, AppShell(), CUSTOMER_NAV, NavItem, AnimatedCounter(), FlowingRedWave(), MagneticButton(), SkeletonCard() (+15 more)

### Community 12 - "HomePage.tsx"
Cohesion: 0.16
Nodes (19): framer-motion, lucide-react, scenes, CategoryTabsBar(), CategoryTabsBarProps, collection(), images, imageSource() (+11 more)

### Community 13 - "ai/schemas.py"
Cohesion: 0.17
Nodes (17): invalidate_repository_cache(), _runner(), invalidate_vector_stats_cache(), _append_log(), apply_incremental_knowledge_delta(), apply_incremental_product_delta(), configure_scheduler(), _ensure_scheduler() (+9 more)

### Community 14 - "utils.ts"
Cohesion: 0.19
Nodes (23): CinematicMorphingHero(), CinematicCarousel(), Props, Reel(), Discovery(), cache, isolate(), visit() (+15 more)

### Community 15 - "ChatbotPage"
Cohesion: 0.08
Nodes (25): ChatPrivacy(), chatHistory, rememberChats(), ChatComparisonData, ChatMessage, ChatSession, ChatSource, INITIAL_CHAT_SESSIONS (+17 more)

### Community 16 - "scraper/__init__.py"
Cohesion: 0.13
Nodes (20): AdminDatabasePage(), handleRunEval(), handleStartEmbedding(), handleStopEmbedding(), handleVectorSearch(), CHART_COLORS, ColumnMeta, formatBytes() (+12 more)

### Community 17 - "os"
Cohesion: 0.10
Nodes (20): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+12 more)

### Community 18 - "ChatbotPage.tsx"
Cohesion: 0.28
Nodes (15): AgentState, _build_graph(), _classify_intent(), _comparison_specialist_node(), _general_greeting_node(), _intent_router_node(), _product_specialist_node(), _response_generator_node() (+7 more)

### Community 19 - "lucide-react"
Cohesion: 0.23
Nodes (9): react, BrandIntro(), Analysis, ChatResults(), Choice, detail(), Picture(), ProductDetailChatCard() (+1 more)

### Community 20 - "offline.mjs"
Cohesion: 0.11
Nodes (18): generateValue, key, sync, value, destination, source, type, services (+10 more)

### Community 21 - "api.ts"
Cohesion: 0.16
Nodes (18): AdminConversationsPage(), executeConfirmedDelete(), handleSummarize(), openDetail(), ACCENT_BY_CATEGORY, bulkDeleteAdminConversations(), deleteAdminConversation(), fetchAdminConversationDetail() (+10 more)

### Community 22 - "AdminScrapingPage.tsx"
Cohesion: 0.23
Nodes (14): ADMIN_CHART_SERIES, AdminScrapingPage(), handleAction(), refresh(), INITIAL_STATUS, fetchCoverageReport(), fetchDiscoveredUrls(), fetchScrapeLogs() (+6 more)

### Community 23 - "AdminScrapingPage.tsx"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 24 - "sendMessage"
Cohesion: 0.10
Nodes (21): dependencies, clsx@^2.1.1, framer-motion@^15.0.3, gsap@^3.15.1, lucide-react@^1.96.0, react@^19.3.1, react-dom@^19.3.1, react-markdown@^10.1.0 (+13 more)

### Community 25 - "adminMock.ts"
Cohesion: 0.14
Nodes (13): ADMIN_KPIS, AI_AGENTS, AIAgentInfo, CATEGORY_DISTRIBUTION_DATA, CHATBOT_USAGE_DATA, GEMINI_TOKEN_USAGE_DATA, INTEGRATIONS_LIST, KB_DOCUMENTS (+5 more)

### Community 26 - "re"
Cohesion: 0.22
Nodes (13): run_agent_workflow(), AgentTestRequest, ChatRequest, ChatResponse, ComparisonMatrix, ComparisonRow, ConversationTurn, ExecutionStep (+5 more)

### Community 27 - "retriever.py"
Cohesion: 0.26
Nodes (7): _cached_query_embedding(), _eval_single_mode(), evaluate_retrieval(), get_vector_stats(), hybrid_search(), _rerank_score(), _tokenize()

### Community 28 - "test_shopping.py"
Cohesion: 0.14
Nodes (19): devDependencies, oxlint@^1.98.0, tailwindcss@^4.3.5, @types/node@^26.6.12, @types/react@^19.3.4, @types/react-dom@^19.3.0, @types/three@^0.188.0, typescript@~7.1.2 (+11 more)

### Community 29 - "config.py"
Cohesion: 0.17
Nodes (9): javascript-obfuscator@^5.12.2, @tailwindcss/vite@^4.3.5, vite@^8.4.5, @vitejs/plugin-react@^6.3.1, javascript-obfuscator, @tailwindcss/vite, vite, @vitejs/plugin-react (+1 more)

### Community 30 - "vite.config.ts"
Cohesion: 0.18
Nodes (10): Architecture & Folder Structure, boAt Agentic RAG — AI Shopping Assistant & Operations Studio, Deployment Steps (Render Blueprint `render.yaml`), Environment Variables (`.env`), Key API Endpoints, Local Development & Testing, Render Deployment & Hosting Cost Estimate, Staff access and customer privacy (+2 more)

### Community 31 - "VirtualShowroom.tsx"
Cohesion: 0.16
Nodes (7): ShowroomAsset, showroomAssets, components, ExperienceStudio(), Model, ModelFallback, tabs

### Community 32 - "AppContext.tsx"
Cohesion: 0.20
Nodes (5): AppContext, AppContextValue, AppMode, AppProvider(), ThemeMode

### Community 34 - "ShowroomModel.tsx"
Cohesion: 0.24
Nodes (8): @react-three/drei@^10.7.9, @react-three/fiber@^9.8.2, @react-three/drei, @react-three/fiber, three, Loading(), ProductModel(), ShowroomModel()

### Community 37 - "react"
Cohesion: 0.32
Nodes (7): AdminAgentsPage(), handleRunTest(), AIAgentInfo, Step, Turn, fetchAgentsWorkflow(), testAgentWorkflow()

### Community 38 - "chat_store.py"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 40 - "AdminAgentsPage.tsx"
Cohesion: 0.40
Nodes (5): scripts, build, dev, lint, preview

### Community 41 - "useCatalogData.ts"
Cohesion: 0.29
Nodes (8): KBDocument, useKnowledgeData(), AdminKnowledgeBasePage(), refreshGaps(), CATEGORIES, fetchCustomerCare(), fetchServiceCenters(), knowledgeGaps()

### Community 50 - "AdminCustomerIntelligencePage.tsx"
Cohesion: 0.32
Nodes (7): recharts, AdminCustomerIntelligencePage(), applyPreset(), COLORS, DatePreset, istDateString(), fetchCustomerDemandAnalytics()

### Community 52 - "live_product_verify_tool"
Cohesion: 0.13
Nodes (9): build_comparison_matrix_data(), hybrid_search(), is_embedding_active(), live_product_verify_tool(), product_search_tool(), search_knowledge_deterministic(), search_products_deterministic(), support_knowledge_tool() (+1 more)

## Knowledge Gaps
- **11 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `lucide-react` to `boAt Agentic RAG — AI Shopping Assistant & Operations Studio`, `cn`, `HomePage.tsx`, `utils.ts`, `ChatbotPage`, `scraper/__init__.py`, `AdminScrapingPage.tsx`, `sendMessage`, `test_shopping.py`, `VirtualShowroom.tsx`, `AppContext.tsx`, `ShowroomModel.tsx`, `react`, `useCatalogData.ts`, `AdminCustomerIntelligencePage.tsx`?**
  _High betweenness centrality (0.018) - this node is a cross-community bridge._
- **Should `runner.py` be split into smaller, more focused modules?**
  _Cohesion score 0.05813234384662956 - nodes in this community are weakly interconnected._
- **Why does `cn()` connect `cn` to `boAt Agentic RAG — AI Shopping Assistant & Operations Studio`, `HomePage.tsx`, `utils.ts`, `ChatbotPage`, `scraper/__init__.py`, `api.ts`, `AdminScrapingPage.tsx`, `react`, `useCatalogData.ts`, `AdminCustomerIntelligencePage.tsx`?**
  _High betweenness centrality (0.012) - this node is a cross-community bridge._
- **Should `services` be split into smaller, more focused modules?**
  _Cohesion score 0.07465667915106117 - nodes in this community are weakly interconnected._
- **Why does `ProductModel` connect `repository.py` to `runner.py`, `models.py`, `chat_store.py`, `embedder.py`, `ai/schemas.py`, `ChatbotPage.tsx`, `retriever.py`, `live_product_verify_tool`?**
  _High betweenness centrality (0.011) - this node is a cross-community bridge._
- **Should `useApp` be split into smaller, more focused modules?**
  _Cohesion score 0.10299003322259136 - nodes in this community are weakly interconnected._
- **Should `re` be split into smaller, more focused modules?**
  _Cohesion score 0.0975177304964539 - nodes in this community are weakly interconnected._