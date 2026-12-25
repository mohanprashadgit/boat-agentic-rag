# Graph Report - rag_project  (2026-12-25)

## Corpus Check
- 99 files · ~86,788 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 3, .example 1)

## Summary
- 1041 nodes · 3090 edges · 53 communities (42 shown, 11 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 140 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `799eb980`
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
- useApp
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
- config.py
- ShowroomModel.tsx
- chatMock.ts
- sales.py
- tools.py
- chat_store.py
- isolate
- AdminAgentsPage.tsx
- AdminKnowledgeBasePage.tsx
- backend/__init__.py
- sync/__init__.py
- AppProvider
- AdminCustomerIntelligencePage.tsx
- VectorType
- live_product_verify_tool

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
- `test_chat_persistence_summary_analytics_and_delete()` --calls--> `ChatRequest`  [EXTRACTED]
  tests/test_shopping.py → backend/ai/schemas.py

## Import Cycles
- None detected.

## Communities (53 total, 11 thin omitted)

### Community 0 - "runner.py"
Cohesion: 0.06
Nodes (48): ConflictRecord, ImageRecord, KnowledgeDocument, ProductRecord, ProductVariant, ScrapeStatus, ServiceCenterRecord, VideoRecord (+40 more)

### Community 1 - "services"
Cohesion: 0.07
Nodes (76): knowledge_gaps(), get_public_ai_status(), get_workflow_definition(), is_tidb_configured(), admin_conversation_delete(), admin_conversation_detail(), admin_conversation_summarize(), admin_conversations_bulk_delete() (+68 more)

### Community 2 - "useApp"
Cohesion: 0.10
Nodes (20): connection(), consent(), consent_status(), _cookie_samesite(), customer(), digest(), identity(), issue() (+12 more)

### Community 3 - "re"
Cohesion: 0.12
Nodes (24): build_clarification_payload(), build_requirement_summary(), next_discovery_question(), ShoppingContext, category(), _classify_message_fallback(), compare(), extract() (+16 more)

### Community 4 - "models.py"
Cohesion: 0.11
Nodes (11): create_app_engine(), create_server_engine(), ensure_database_exists(), get_db(), _ssl_connect_args(), _chunks(), run_migration(), Base (+3 more)

### Community 5 - "test_phase5_agents.py"
Cohesion: 0.19
Nodes (9): build_comparison_matrix_data(), detect_language(), detect_prompt_injection(), extract_category_hint(), parse_budget_constraints(), test_budget_parser_expressions(), test_category_hints_and_comparison_matrix(), test_language_detection_english_tamil_tanglish() (+1 more)

### Community 6 - "chat_store.py"
Cohesion: 0.17
Nodes (21): bulk_delete_conversations(), ConversationSummary, delete_conversation(), _derive_status(), get_admin_conversation(), get_customer_chat(), get_customer_demand_analytics(), list_admin_conversations() (+13 more)

### Community 7 - "repository.py"
Cohesion: 0.26
Nodes (18): ProductModel, _cache_get(), _cache_set(), _effective_product_offer(), get_category_price_stats(), get_database_status(), inspect_table_records(), _is_valid_catalog_item() (+10 more)

### Community 8 - "embedder.py"
Cohesion: 0.12
Nodes (19): audit(), repair(), VariantModel, build_knowledge_chunks(), build_product_chunks(), _sha256(), split_text_intelligently(), TextChunk (+11 more)

### Community 9 - "boAt Agentic RAG — AI Shopping Assistant & Operations Studio"
Cohesion: 0.10
Nodes (29): react, react-router-dom, AdminAgentsPage, AdminAnalyticsPage, AdminCatalogPage, AdminConversationsPage, AdminCustomerIntelligencePage, AdminDatabasePage (+21 more)

### Community 10 - "cn"
Cohesion: 0.12
Nodes (21): GeminiCallResult, ChatRequest, ask(), catalog(), product(), test_conversational_understanding_and_no_forced_slots(), test_details_and_unknown_specs(), test_followup() (+13 more)

### Community 11 - "useApp"
Cohesion: 0.13
Nodes (22): ADMIN_NAV, AppShell(), CUSTOMER_NAV, NavItem, AnimatedCounter(), FlowingRedWave(), MagneticButton(), SoundWaveVisualizer() (+14 more)

### Community 12 - "HomePage.tsx"
Cohesion: 0.11
Nodes (24): framer-motion, CategoryTabsBar(), CategoryTabsBarProps, Props, collection(), images, imageSource(), order (+16 more)

### Community 13 - "ai/schemas.py"
Cohesion: 0.17
Nodes (19): invalidate_repository_cache(), rag_embed_start(), _runner(), get_embedding_progress(), invalidate_vector_stats_cache(), _append_log(), apply_incremental_knowledge_delta(), apply_incremental_product_delta() (+11 more)

### Community 14 - "utils.ts"
Cohesion: 0.28
Nodes (18): CinematicMorphingHero(), scenes, CinematicCarousel(), Reel(), cache, Photo(), shortName(), useRotation() (+10 more)

### Community 15 - "ChatbotPage"
Cohesion: 0.11
Nodes (18): ChatPrivacy(), chatHistory, rememberChats(), ChatSession, blankSession, ChatbotPage(), handleCitationClick(), handleNewChat() (+10 more)

### Community 16 - "scraper/__init__.py"
Cohesion: 0.14
Nodes (19): AdminDatabasePage(), handleRunEval(), handleStartEmbedding(), handleStopEmbedding(), handleVectorSearch(), CHART_COLORS, ColumnMeta, formatBytes() (+11 more)

### Community 17 - "os"
Cohesion: 0.10
Nodes (20): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+12 more)

### Community 18 - "ChatbotPage.tsx"
Cohesion: 0.23
Nodes (15): AgentState, _build_graph(), _classify_intent(), _comparison_specialist_node(), _general_greeting_node(), _intent_router_node(), _product_specialist_node(), _response_generator_node() (+7 more)

### Community 19 - "lucide-react"
Cohesion: 0.18
Nodes (15): lucide-react, Analysis, ChatResults(), Choice, detail(), Picture(), ProductDetailChatCard(), specIcon() (+7 more)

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
Cohesion: 0.24
Nodes (10): run_agent_workflow(), AgentTestRequest, ChatResponse, ComparisonMatrix, ComparisonRow, ConversationTurn, ExecutionStep, IntentDelta (+2 more)

### Community 27 - "retriever.py"
Cohesion: 0.24
Nodes (8): EmbeddingModel, _cached_query_embedding(), _eval_single_mode(), evaluate_retrieval(), get_vector_stats(), hybrid_search(), _rerank_score(), _tokenize()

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
Cohesion: 0.20
Nodes (6): ShowroomAsset, showroomAssets, components, Model, ModelFallback, tabs

### Community 32 - "AppContext.tsx"
Cohesion: 0.20
Nodes (5): AppContext, AppContextValue, AppMode, AppProvider(), ThemeMode

### Community 34 - "ShowroomModel.tsx"
Cohesion: 0.24
Nodes (8): @react-three/drei@^10.7.9, @react-three/fiber@^9.8.2, @react-three/drei, @react-three/fiber, three, Loading(), ProductModel(), ShowroomModel()

### Community 35 - "chatMock.ts"
Cohesion: 0.22
Nodes (7): ChatComparisonData, ChatMessage, ChatSource, INITIAL_CHAT_SESSIONS, INITIAL_WELCOME_MESSAGE, SUGGESTED_QUESTIONS, MOCK_PRODUCTS

### Community 36 - "sales.py"
Cohesion: 0.15
Nodes (10): assign_fit_labels(), _base_model_key(), deduplicate_listings(), enrich_specs_from_text(), find_verified_upgrade(), generate_sales_answer(), is_any_or_skip(), sanitize_spec_value() (+2 more)

### Community 38 - "chat_store.py"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 39 - "isolate"
Cohesion: 1.00
Nodes (3): isolate(), visit(), white()

### Community 40 - "AdminAgentsPage.tsx"
Cohesion: 0.40
Nodes (5): scripts, build, dev, lint, preview

### Community 41 - "AdminKnowledgeBasePage.tsx"
Cohesion: 0.31
Nodes (7): KBDocument, AdminKnowledgeBasePage(), refreshGaps(), CATEGORIES, fetchCustomerCare(), fetchServiceCenters(), knowledgeGaps()

### Community 50 - "AdminCustomerIntelligencePage.tsx"
Cohesion: 0.32
Nodes (7): recharts, AdminCustomerIntelligencePage(), applyPreset(), COLORS, DatePreset, istDateString(), fetchCustomerDemandAnalytics()

### Community 52 - "live_product_verify_tool"
Cohesion: 0.29
Nodes (3): live_product_verify_tool(), product_search_tool(), support_knowledge_tool()

## Knowledge Gaps
- **11 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `boAt Agentic RAG — AI Shopping Assistant & Operations Studio` to `useApp`, `HomePage.tsx`, `utils.ts`, `ChatbotPage`, `scraper/__init__.py`, `lucide-react`, `AdminScrapingPage.tsx`, `sendMessage`, `test_shopping.py`, `VirtualShowroom.tsx`, `AppContext.tsx`, `ShowroomModel.tsx`, `AdminKnowledgeBasePage.tsx`, `AdminCustomerIntelligencePage.tsx`?**
  _High betweenness centrality (0.019) - this node is a cross-community bridge._
- **Should `runner.py` be split into smaller, more focused modules?**
  _Cohesion score 0.05638536221060493 - nodes in this community are weakly interconnected._
- **Why does `ProductModel` connect `repository.py` to `runner.py`, `models.py`, `chat_store.py`, `embedder.py`, `ai/schemas.py`, `ChatbotPage.tsx`, `retriever.py`?**
  _High betweenness centrality (0.012) - this node is a cross-community bridge._
- **Should `services` be split into smaller, more focused modules?**
  _Cohesion score 0.07129499766245909 - nodes in this community are weakly interconnected._
- **Why does `cn()` connect `useApp` to `boAt Agentic RAG — AI Shopping Assistant & Operations Studio`, `HomePage.tsx`, `utils.ts`, `ChatbotPage`, `scraper/__init__.py`, `lucide-react`, `api.ts`, `AdminScrapingPage.tsx`, `AdminKnowledgeBasePage.tsx`, `AdminCustomerIntelligencePage.tsx`?**
  _High betweenness centrality (0.011) - this node is a cross-community bridge._
- **Should `useApp` be split into smaller, more focused modules?**
  _Cohesion score 0.10253699788583509 - nodes in this community are weakly interconnected._
- **Should `re` be split into smaller, more focused modules?**
  _Cohesion score 0.11904761904761904 - nodes in this community are weakly interconnected._