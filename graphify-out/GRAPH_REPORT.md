# Graph Report - rag_project  (2026-12-25)

## Corpus Check
- 96 files · ~84,710 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 3, .example 1)

## Summary
- 1049 nodes · 3099 edges · 38 communities (31 shown, 7 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 141 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `16ecafa5`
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
- scheduler.py
- AdminDatabasePage.tsx
- ai/schemas.py
- scraped_data/README.md
- os
- ChatbotPage.tsx
- offline.mjs
- api.ts
- AdminScrapingPage.tsx
- sendMessage
- App.tsx
- cn
- AppContext.tsx
- test_shopping.py
- HomePage.tsx
- re
- AdminCustomerIntelligencePage.tsx
- graph.py
- tools.py
- chat_store.py
- config.py
- AdminAgentsPage.tsx
- isolate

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
10. `_require_admin_token()` - 23 edges

## Surprising Connections (you probably didn't know these)
- `test_cookie_samesite_matches_environment()` --calls--> `_cookie_samesite()`  [EXTRACTED]
  tests/test_persistence_ist.py → backend/access.py
- `test_to_ist_date_converts_utc_across_midnight()` --calls--> `_to_ist_date()`  [EXTRACTED]
  tests/test_persistence_ist.py → backend/ai/chat_store.py
- `test_ist_date_filtering_and_purchase_intent_analytics()` --uses--> `Base`  [INFERRED]
  tests/test_persistence_ist.py → backend/db/models.py
- `test_langgraph_routing_and_missing_key_handling()` --calls--> `ChatRequest`  [EXTRACTED]
  tests/test_phase5_agents.py → backend/ai/schemas.py
- `ask()` --calls--> `ChatRequest`  [EXTRACTED]
  tests/test_shopping.py → backend/ai/schemas.py

## Import Cycles
- None detected.

## Communities (38 total, 7 thin omitted)

### Community 0 - "package.json"
Cohesion: 0.05
Nodes (48): dependencies, clsx@^2.1.1, framer-motion@^15.0.3, gsap@^3.15.1, lucide-react@^1.96.0, react@^19.3.1, react-dom@^19.3.1, react-markdown@^10.1.0 (+40 more)

### Community 1 - "services"
Cohesion: 0.11
Nodes (17): key, sync, value, destination, source, type, services, buildCommand (+9 more)

### Community 2 - "useApp"
Cohesion: 0.17
Nodes (26): framer-motion, react, react-router-dom, scenes, Analysis, ChatResults(), Choice, detail() (+18 more)

### Community 3 - "runner.py"
Cohesion: 0.06
Nodes (46): ConflictRecord, ImageRecord, KnowledgeDocument, ProductRecord, ProductVariant, ScrapeStatus, ServiceCenterRecord, VideoRecord (+38 more)

### Community 4 - "main.py"
Cohesion: 0.08
Nodes (74): knowledge_gaps(), get_public_ai_status(), get_workflow_definition(), is_tidb_configured(), admin_conversation_delete(), admin_conversation_detail(), admin_conversation_summarize(), admin_conversations_bulk_delete() (+66 more)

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

### Community 11 - "scheduler.py"
Cohesion: 0.05
Nodes (67): audit(), repair(), _chunks(), run_migration(), EmbeddingModel, KnowledgeModel, MediaModel, ProductModel (+59 more)

### Community 12 - "AdminDatabasePage.tsx"
Cohesion: 0.14
Nodes (19): AdminDatabasePage(), handleRunEval(), handleStartEmbedding(), handleStopEmbedding(), handleVectorSearch(), CHART_COLORS, ColumnMeta, formatBytes() (+11 more)

### Community 13 - "ai/schemas.py"
Cohesion: 0.14
Nodes (15): run_agent_workflow(), AgentTestRequest, ChatRequest, ChatResponse, ComparisonMatrix, ComparisonRow, ConversationTurn, ExecutionStep (+7 more)

### Community 17 - "os"
Cohesion: 0.09
Nodes (22): connection(), consent(), consent_status(), _cookie_samesite(), customer(), digest(), identity(), issue() (+14 more)

### Community 18 - "ChatbotPage.tsx"
Cohesion: 0.13
Nodes (15): lucide-react, ChatPrivacy(), chatHistory, rememberChats(), ChatSession, blankSession, ChatbotPage(), handleCitationClick() (+7 more)

### Community 20 - "offline.mjs"
Cohesion: 0.07
Nodes (32): playwright@^1.66.1, playwright, btn(), errors, go(), loc(), old, py (+24 more)

### Community 22 - "api.ts"
Cohesion: 0.16
Nodes (18): AdminConversationsPage(), executeConfirmedDelete(), handleSummarize(), openDetail(), ACCENT_BY_CATEGORY, bulkDeleteAdminConversations(), deleteAdminConversation(), fetchAdminConversationDetail() (+10 more)

### Community 23 - "AdminScrapingPage.tsx"
Cohesion: 0.21
Nodes (15): ADMIN_CHART_SERIES, AdminScrapingPage(), handleAction(), refresh(), INITIAL_STATUS, BackendScrapeStatus, fetchCoverageReport(), fetchDiscoveredUrls() (+7 more)

### Community 24 - "sendMessage"
Cohesion: 0.40
Nodes (4): handleRegenerate(), sendMessage(), sendChatMessage(), streamChatMessage()

### Community 25 - "App.tsx"
Cohesion: 0.10
Nodes (26): AdminAgentsPage, AdminAnalyticsPage, AdminCatalogPage, AdminConversationsPage, AdminCustomerIntelligencePage, AdminDatabasePage, AdminGeminiPage, AdminIntegrationsPage (+18 more)

### Community 26 - "cn"
Cohesion: 0.11
Nodes (30): ADMIN_NAV, AppShell(), CUSTOMER_NAV, NavItem, AnimatedCounter(), FlowingRedWave(), MagneticButton(), SoundWaveVisualizer() (+22 more)

### Community 27 - "AppContext.tsx"
Cohesion: 0.20
Nodes (5): AppContext, AppContextValue, AppMode, AppProvider(), ThemeMode

### Community 28 - "test_shopping.py"
Cohesion: 0.12
Nodes (17): GeminiCallResult, ask(), catalog(), product(), test_conversational_understanding_and_no_forced_slots(), test_details_and_unknown_specs(), test_followup(), test_gift_and_reset() (+9 more)

### Community 31 - "HomePage.tsx"
Cohesion: 0.09
Nodes (29): CinematicMorphingHero(), CategoryTabsBar(), CategoryTabsBarProps, Props, collection(), images, order, Discovery() (+21 more)

### Community 33 - "re"
Cohesion: 0.09
Nodes (30): get_gemini_config(), assign_fit_labels(), _base_model_key(), build_clarification_payload(), build_requirement_summary(), deduplicate_listings(), enrich_specs_from_text(), find_verified_upgrade() (+22 more)

### Community 34 - "AdminCustomerIntelligencePage.tsx"
Cohesion: 0.32
Nodes (7): recharts, AdminCustomerIntelligencePage(), applyPreset(), COLORS, DatePreset, istDateString(), fetchCustomerDemandAnalytics()

### Community 35 - "graph.py"
Cohesion: 0.28
Nodes (15): AgentState, _build_graph(), _classify_intent(), _comparison_specialist_node(), _general_greeting_node(), _intent_router_node(), _product_specialist_node(), _response_generator_node() (+7 more)

### Community 37 - "tools.py"
Cohesion: 0.10
Nodes (18): retrieve(), build_comparison_matrix_data(), detect_language(), detect_prompt_injection(), extract_category_hint(), hybrid_search(), is_embedding_active(), live_product_verify_tool() (+10 more)

### Community 38 - "chat_store.py"
Cohesion: 0.08
Nodes (30): bulk_delete_conversations(), ConversationSummary, delete_conversation(), _derive_status(), get_admin_conversation(), get_customer_chat(), get_customer_demand_analytics(), list_admin_conversations() (+22 more)

### Community 40 - "AdminAgentsPage.tsx"
Cohesion: 0.32
Nodes (7): AdminAgentsPage(), handleRunTest(), AIAgentInfo, Step, Turn, fetchAgentsWorkflow(), testAgentWorkflow()

### Community 44 - "isolate"
Cohesion: 1.00
Nodes (3): isolate(), visit(), white()

## Knowledge Gaps
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `playwright` connect `offline.mjs` to `package.json`?**
  _High betweenness centrality (0.029) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.05333333333333334 - nodes in this community are weakly interconnected._
- **Why does `react` connect `useApp` to `package.json`, `AdminDatabasePage.tsx`, `ChatbotPage.tsx`, `AdminScrapingPage.tsx`, `App.tsx`, `cn`, `AppContext.tsx`, `HomePage.tsx`, `AdminCustomerIntelligencePage.tsx`, `AdminAgentsPage.tsx`?**
  _High betweenness centrality (0.019) - this node is a cross-community bridge._
- **Should `services` be split into smaller, more focused modules?**
  _Cohesion score 0.1111111111111111 - nodes in this community are weakly interconnected._
- **Why does `ProductModel` connect `scheduler.py` to `runner.py`, `graph.py`, `tools.py`, `chat_store.py`?**
  _High betweenness centrality (0.016) - this node is a cross-community bridge._
- **Should `runner.py` be split into smaller, more focused modules?**
  _Cohesion score 0.05898989898989899 - nodes in this community are weakly interconnected._
- **Should `main.py` be split into smaller, more focused modules?**
  _Cohesion score 0.0755873340143003 - nodes in this community are weakly interconnected._