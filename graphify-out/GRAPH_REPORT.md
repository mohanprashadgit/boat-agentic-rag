# Graph Report - rag_project  (2026-12-25)

## Corpus Check
- 94 files · ~84,899 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 3, .example 1)

## Summary
- 1001 nodes · 3009 edges · 47 communities (37 shown, 10 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 140 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `eba0cbda`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- package.json
- services
- useApp
- App.tsx
- main.py
- compilerOptions
- adminMock.ts
- compilerOptions
- .oxlintrc.json
- boAt Agentic RAG — AI Shopping Assistant & Operations Studio
- cn
- useApp
- AdminDatabasePage.tsx
- ai/schemas.py
- scraped_data/README.md
- backend/__init__.py
- scraper/__init__.py
- os
- ChatbotPage.tsx
- rag/__init__.py
- offline.mjs
- dependencies
- api.ts
- AdminScrapingPage.tsx
- sendMessage
- App.tsx
- re
- AppContext.tsx
- test_shopping.py
- config.py
- vite.config.ts
- HomePage.tsx
- .oxlintrc.json
- re
- AdminCustomerIntelligencePage.tsx
- graph.py
- AdminCustomerIntelligencePage.tsx
- tools.py
- AdminAgentsPage.tsx
- utils.ts
- AdminAgentsPage.tsx
- AppProvider

## God Nodes (most connected - your core abstractions)
1. `is_tidb_configured()` - 38 edges
2. `cn()` - 37 edges
3. `react` - 35 edges
4. `ProductModel` - 32 edges
5. `useApp()` - 30 edges
6. `formatINR()` - 29 edges
7. `lucide-react` - 27 edges
8. `react-router-dom` - 26 edges
9. `AnimatedRoutes()` - 24 edges
10. `ChatSessionModel` - 23 edges

## Surprising Connections (you probably didn't know these)
- `test_ist_date_filtering_and_purchase_intent_analytics()` --uses--> `Base`  [INFERRED]
  tests/test_persistence_ist.py → backend/db/models.py
- `test_shopify_product_extractor_and_validation()` --uses--> `ProductRecord`  [INFERRED]
  tests/test_scraper.py → backend/schemas.py
- `test_langgraph_routing_and_missing_key_handling()` --calls--> `ChatRequest`  [EXTRACTED]
  tests/test_phase5_agents.py → backend/ai/schemas.py
- `test_chat_persistence_summary_analytics_and_delete()` --calls--> `ChatRequest`  [EXTRACTED]
  tests/test_shopping.py → backend/ai/schemas.py
- `test_rag_chunking_and_stats_endpoint()` --calls--> `ProductModel`  [EXTRACTED]
  tests/test_scraper.py → backend/db/models.py

## Import Cycles
- None detected.

## Communities (47 total, 10 thin omitted)

### Community 0 - "package.json"
Cohesion: 0.05
Nodes (49): ConflictRecord, ImageRecord, KnowledgeDocument, ProductRecord, ProductVariant, ScrapeStatus, ServiceCenterRecord, VideoRecord (+41 more)

### Community 1 - "services"
Cohesion: 0.08
Nodes (69): is_tidb_configured(), admin_conversation_delete(), admin_conversation_detail(), admin_conversation_summarize(), admin_conversations_bulk_delete(), admin_conversations_list(), admin_demand_analytics(), admin_knowledge_gaps() (+61 more)

### Community 2 - "useApp"
Cohesion: 0.11
Nodes (34): KB_DOCUMENTS, KBDocument, loadProducts(), useCatalogData(), useKnowledgeData(), AdminKnowledgeBasePage(), refreshGaps(), CATEGORIES (+26 more)

### Community 3 - "App.tsx"
Cohesion: 0.11
Nodes (29): AdminAgentsPage, AdminAnalyticsPage, AdminCatalogPage, AdminConversationsPage, AdminCustomerIntelligencePage, AdminDatabasePage, AdminGeminiPage, AdminIntegrationsPage (+21 more)

### Community 4 - "main.py"
Cohesion: 0.12
Nodes (16): assign_fit_labels(), _base_model_key(), build_clarification_payload(), build_requirement_summary(), deduplicate_listings(), enrich_specs_from_text(), find_verified_upgrade(), generate_sales_answer() (+8 more)

### Community 5 - "compilerOptions"
Cohesion: 0.14
Nodes (29): framer-motion, lucide-react, react, react-router-dom, CinematicMorphingHero(), scenes, Analysis, ChatResults() (+21 more)

### Community 6 - "adminMock.ts"
Cohesion: 0.13
Nodes (24): bulk_delete_conversations(), ConversationSummary, delete_conversation(), _derive_status(), get_admin_conversation(), get_customer_chat(), get_customer_demand_analytics(), knowledge_gaps() (+16 more)

### Community 7 - "compilerOptions"
Cohesion: 0.12
Nodes (18): connection(), consent(), consent_status(), _cookie_samesite(), customer(), digest(), identity(), issue() (+10 more)

### Community 8 - ".oxlintrc.json"
Cohesion: 0.10
Nodes (17): build_comparison_matrix_data(), detect_language(), detect_prompt_injection(), extract_category_hint(), hybrid_search(), is_embedding_active(), live_product_verify_tool(), parse_budget_constraints() (+9 more)

### Community 9 - "boAt Agentic RAG — AI Shopping Assistant & Operations Studio"
Cohesion: 0.12
Nodes (18): audit(), repair(), EmbeddingModel, build_knowledge_chunks(), build_product_chunks(), _sha256(), split_text_intelligently(), TextChunk (+10 more)

### Community 10 - "cn"
Cohesion: 0.16
Nodes (14): ADMIN_NAV, AppShell(), CUSTOMER_NAV, NavItem, AnimatedCounter(), FlowingRedWave(), MagneticButton(), TaglineReveal() (+6 more)

### Community 11 - "useApp"
Cohesion: 0.12
Nodes (27): CategoryTabsBar(), CategoryTabsBarProps, CinematicCarousel(), Props, Reel(), imageSource(), useRotation(), ProductPreviewModal() (+19 more)

### Community 12 - "AdminDatabasePage.tsx"
Cohesion: 0.11
Nodes (21): GeminiCallResult, ChatRequest, ask(), catalog(), product(), test_conversational_understanding_and_no_forced_slots(), test_details_and_unknown_specs(), test_followup() (+13 more)

### Community 13 - "ai/schemas.py"
Cohesion: 0.08
Nodes (26): ChatPrivacy(), SoundWaveVisualizer(), chatHistory, rememberChats(), ChatComparisonData, ChatMessage, ChatSession, ChatSource (+18 more)

### Community 14 - "scraped_data/README.md"
Cohesion: 0.18
Nodes (17): invalidate_repository_cache(), _runner(), invalidate_vector_stats_cache(), _append_log(), apply_incremental_knowledge_delta(), apply_incremental_product_delta(), configure_scheduler(), _ensure_scheduler() (+9 more)

### Community 15 - "backend/__init__.py"
Cohesion: 0.11
Nodes (23): AdminDatabasePage(), handleRunEval(), handleStartEmbedding(), handleStopEmbedding(), handleVectorSearch(), CHART_COLORS, ColumnMeta, formatBytes() (+15 more)

### Community 16 - "scraper/__init__.py"
Cohesion: 0.21
Nodes (13): run_agent_workflow(), AgentTestRequest, ChatResponse, ComparisonMatrix, ComparisonRow, ConversationTurn, ExecutionStep, IntentDelta (+5 more)

### Community 17 - "os"
Cohesion: 0.26
Nodes (19): ProductModel, VariantModel, _cache_get(), _cache_set(), _effective_product_offer(), get_category_price_stats(), get_database_status(), inspect_table_records() (+11 more)

### Community 18 - "ChatbotPage.tsx"
Cohesion: 0.10
Nodes (20): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+12 more)

### Community 19 - "rag/__init__.py"
Cohesion: 0.28
Nodes (15): AgentState, _build_graph(), _classify_intent(), _comparison_specialist_node(), _general_greeting_node(), _intent_router_node(), _product_specialist_node(), _response_generator_node() (+7 more)

### Community 20 - "offline.mjs"
Cohesion: 0.15
Nodes (17): devDependencies, oxlint@^1.98.0, tailwindcss@^4.3.5, @types/node@^26.6.12, @types/react@^19.3.4, @types/react-dom@^19.3.0, typescript@~7.1.2, name (+9 more)

### Community 21 - "dependencies"
Cohesion: 0.11
Nodes (18): dependencies, clsx@^2.1.1, framer-motion@^15.0.3, gsap@^3.15.1, lucide-react@^1.96.0, react@^19.3.1, react-markdown@^10.1.0, react-router-dom@^7.18.8 (+10 more)

### Community 22 - "api.ts"
Cohesion: 0.11
Nodes (17): key, sync, value, destination, source, type, services, buildCommand (+9 more)

### Community 23 - "AdminScrapingPage.tsx"
Cohesion: 0.14
Nodes (11): create_app_engine(), create_server_engine(), ensure_database_exists(), get_db(), _ssl_connect_args(), _chunks(), run_migration(), Base (+3 more)

### Community 24 - "sendMessage"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 25 - "App.tsx"
Cohesion: 0.26
Nodes (7): _cached_query_embedding(), _eval_single_mode(), evaluate_retrieval(), get_vector_stats(), hybrid_search(), _rerank_score(), _tokenize()

### Community 26 - "re"
Cohesion: 0.25
Nodes (14): category(), _classify_message_fallback(), compare(), extract(), _fallback_conversational_reply(), has_feature(), _is_valid_recipient(), money() (+6 more)

### Community 27 - "AppContext.tsx"
Cohesion: 0.15
Nodes (12): ADMIN_KPIS, AI_AGENTS, AIAgentInfo, CATEGORY_DISTRIBUTION_DATA, CHATBOT_USAGE_DATA, GEMINI_TOKEN_USAGE_DATA, INTEGRATIONS_LIST, LATENCY_DATA (+4 more)

### Community 28 - "test_shopping.py"
Cohesion: 0.18
Nodes (10): Architecture & Folder Structure, boAt Agentic RAG — AI Shopping Assistant & Operations Studio, Deployment Steps (Render Blueprint `render.yaml`), Environment Variables (`.env`), Key API Endpoints, Local Development & Testing, Render Deployment & Hosting Cost Estimate, Staff access and customer privacy (+2 more)

### Community 29 - "config.py"
Cohesion: 0.22
Nodes (5): GeminiClientWrapper, get_gemini_config(), get_public_ai_status(), get_workflow_definition(), test_langgraph_routing_and_missing_key_handling()

### Community 30 - "vite.config.ts"
Cohesion: 0.25
Nodes (6): @tailwindcss/vite@^4.3.5, vite@^8.4.5, @vitejs/plugin-react@^6.3.1, @tailwindcss/vite, vite, @vitejs/plugin-react

### Community 31 - "HomePage.tsx"
Cohesion: 0.33
Nodes (3): react-dom@^19.3.1, react-dom, BrandIntro()

### Community 32 - ".oxlintrc.json"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 34 - "AdminCustomerIntelligencePage.tsx"
Cohesion: 0.40
Nodes (5): scripts, build, dev, lint, preview

### Community 36 - "AdminCustomerIntelligencePage.tsx"
Cohesion: 0.28
Nodes (8): recharts, AdminCustomerIntelligencePage(), applyPreset(), COLORS, DatePreset, istDateString(), fetchCustomerDemandAnalytics(), readErrorMessage()

### Community 44 - "utils.ts"
Cohesion: 0.39
Nodes (6): ADMIN_CHART_PALETTE, ADMIN_CHART_SERIES, getProductBackdropStyle(), ProductDetailsPage(), ProductView(), fetchProduct()

### Community 45 - "AdminAgentsPage.tsx"
Cohesion: 0.32
Nodes (7): AdminAgentsPage(), handleRunTest(), AIAgentInfo, Step, Turn, fetchAgentsWorkflow(), testAgentWorkflow()

## Knowledge Gaps
- **10 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `compilerOptions` to `useApp`, `App.tsx`, `cn`, `useApp`, `ai/schemas.py`, `backend/__init__.py`, `offline.mjs`, `dependencies`, `HomePage.tsx`, `AdminCustomerIntelligencePage.tsx`, `utils.ts`, `AdminAgentsPage.tsx`?**
  _High betweenness centrality (0.017) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.05395873743607829 - nodes in this community are weakly interconnected._
- **Why does `cn()` connect `cn` to `useApp`, `App.tsx`, `compilerOptions`, `useApp`, `ai/schemas.py`, `backend/__init__.py`, `AdminCustomerIntelligencePage.tsx`, `utils.ts`, `AdminAgentsPage.tsx`?**
  _High betweenness centrality (0.012) - this node is a cross-community bridge._
- **Should `services` be split into smaller, more focused modules?**
  _Cohesion score 0.07871148459383753 - nodes in this community are weakly interconnected._
- **Why does `ProductModel` connect `os` to `package.json`, `adminMock.ts`, `.oxlintrc.json`, `boAt Agentic RAG — AI Shopping Assistant & Operations Studio`, `scraped_data/README.md`, `rag/__init__.py`, `AdminScrapingPage.tsx`, `App.tsx`?**
  _High betweenness centrality (0.009) - this node is a cross-community bridge._
- **Should `useApp` be split into smaller, more focused modules?**
  _Cohesion score 0.11336032388663968 - nodes in this community are weakly interconnected._
- **Should `App.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.11174242424242424 - nodes in this community are weakly interconnected._