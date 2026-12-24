export const ADMIN_KPIS = [
  { id: 'products', label: 'Total Products', value: 428, display: '428', trend: '+12%', positive: true },
  { id: 'scraped', label: 'Scraped Pages', value: 3256, display: '3,256', trend: '+8%', positive: true },
  { id: 'vectors', label: 'Vector Embeddings', value: 428000, display: '428K', trend: '+15%', positive: true },
  { id: 'conversations', label: 'Active Conversations', value: 1842, display: '1,842', trend: '+24%', positive: true },
  { id: 'gemini', label: 'Gemini API', value: 100, display: 'Online', trend: '99.98% uptime', positive: true, status: 'Online' },
  { id: 'tidb', label: 'TiDB Cloud', value: 100, display: 'Connected', trend: '14ms latency', positive: true, status: 'Connected' },
  { id: 'latency', label: 'Avg Response Time', value: 1.18, display: '1.18s', trend: '-18% faster', positive: true },
  { id: 'success', label: 'Agent Success Rate', value: 96.8, display: '96.8%', trend: '+2.1%', positive: true },
]

export const PRODUCT_UPDATES_DATA = [
  { day: 'Dec 11', updates: 14 },
  { day: 'Dec 12', updates: 28 },
  { day: 'Dec 13', updates: 24 },
  { day: 'Dec 14', updates: 36 },
  { day: 'Dec 15', updates: 42 },
  { day: 'Dec 16', updates: 51 },
  { day: 'Dec 17', updates: 64 },
]

export const CHATBOT_USAGE_DATA = [
  { day: 'Dec 11', queries: 340, resolved: 326 },
  { day: 'Dec 12', queries: 780, resolved: 752 },
  { day: 'Dec 13', queries: 710, resolved: 688 },
  { day: 'Dec 14', queries: 1290, resolved: 1248 },
  { day: 'Dec 15', queries: 1180, resolved: 1142 },
  { day: 'Dec 16', queries: 1520, resolved: 1470 },
  { day: 'Dec 17', queries: 1842, resolved: 1783 },
]

export const PRICE_CHANGES_DATA = [
  { day: 'Dec 11', priceUp: 12, priceDown: 6 },
  { day: 'Dec 12', priceUp: 24, priceDown: 18 },
  { day: 'Dec 13', priceUp: 18, priceDown: 11 },
  { day: 'Dec 14', priceUp: 28, priceDown: 15 },
  { day: 'Dec 15', priceUp: 25, priceDown: 12 },
  { day: 'Dec 16', priceUp: 34, priceDown: 19 },
  { day: 'Dec 17', priceUp: 29, priceDown: 21 },
]

export const CATEGORY_DISTRIBUTION_DATA = [
  { category: 'Earbuds', count: 142, color: '#FF0033' },
  { category: 'Headphones', count: 96, color: '#C90024' },
  { category: 'Smartwatches', count: 78, color: '#19191F' },
  { category: 'Neckbands', count: 54, color: '#525260' },
  { category: 'Speakers', count: 38, color: '#8E8EA0' },
  { category: 'Soundbars', count: 20, color: '#D4D4DC' },
]

export const QUERY_INTENT_DATA = [
  { intent: 'Budget Search', share: 34 },
  { intent: 'Comparison', share: 22 },
  { intent: 'Specs & Battery', share: 19 },
  { intent: 'ANC / Gaming', share: 15 },
  { intent: 'Warranty & FAQ', share: 10 },
]

export const GEMINI_TOKEN_USAGE_DATA = [
  { day: 'Mon', promptTokens: 42000, completionTokens: 18500 },
  { day: 'Tue', promptTokens: 51000, completionTokens: 22400 },
  { day: 'Wed', promptTokens: 47800, completionTokens: 20100 },
  { day: 'Thu', promptTokens: 63200, completionTokens: 27900 },
  { day: 'Fri', promptTokens: 58900, completionTokens: 25400 },
  { day: 'Sat', promptTokens: 71400, completionTokens: 31200 },
  { day: 'Sun', promptTokens: 82100, completionTokens: 35800 },
]

export const LATENCY_DATA = [
  { stage: 'Intent', ms: 120 },
  { stage: 'SQL/Vector', ms: 185 },
  { stage: 'Rerank', ms: 140 },
  { stage: 'Verify', ms: 95 },
  { stage: 'Gemini', ms: 640 },
]

export const RECENT_ACTIVITY = [
  { id: 'act-1', text: 'Crawl4AI extracted 38 updated prices from boAt Headphones catalog', time: '2m ago', type: 'scrape' },
  { id: 'act-2', text: 'BGE-M3 generated 1,240 new vector embeddings in TiDB Cloud', time: '8m ago', type: 'vector' },
  { id: 'act-3', text: 'Verification Agent validated 99.1% spec accuracy on Nirvana Ion ANC', time: '14m ago', type: 'agent' },
  { id: 'act-4', text: 'Gemini 2.5 Flash served 184 concurrent shopping queries', time: '22m ago', type: 'llm' },
]

export interface AIAgentInfo {
  id: string
  name: string
  role: string
  description: string
  status: 'Active' | 'Idle' | 'Processing'
  executions: number
  avgTime: string
  successRate: string
  recentActivity: string
  tools: string[]
}

export const AI_AGENTS: AIAgentInfo[] = [
  {
    id: 'orchestrator',
    name: 'Orchestrator Agent',
    role: 'LangGraph Supervisor',
    description: 'Routes user queries to specialized retrieval, budget, comparison, or support nodes.',
    status: 'Active',
    executions: 18420,
    avgTime: '110ms',
    successRate: '98.4%',
    recentActivity: 'Routed "headphones under ₹1,000" to Budget + Product Search',
    tools: ['intent_classifier', 'graph_router', 'state_memory'],
  },
  {
    id: 'product-search',
    name: 'Product Search Agent',
    role: 'Hybrid SQL + Vector',
    description: 'Executes TiDB Vector Search (BGE-M3) combined with structured category filters.',
    status: 'Active',
    executions: 14210,
    avgTime: '185ms',
    successRate: '97.2%',
    recentActivity: 'Matched 4 headphones with 0.94 cosine similarity',
    tools: ['tidb_vector_search', 'sql_catalog_query'],
  },
  {
    id: 'budget',
    name: 'Budget Agent',
    role: 'Price & Discount Guard',
    description: 'Strictly enforces price ceilings, discount thresholds, and value-for-money ranking.',
    status: 'Active',
    executions: 8940,
    avgTime: '78ms',
    successRate: '99.1%',
    recentActivity: 'Filtered out products > ₹1,000 for budget query',
    tools: ['price_filter_sql', 'discount_ranker'],
  },
  {
    id: 'recommendation',
    name: 'Recommendation Agent',
    role: 'Use-Case Matcher',
    description: 'Matches user personas (gaming, commuting, workout, WFH) to ideal audio specs.',
    status: 'Processing',
    executions: 11320,
    avgTime: '160ms',
    successRate: '96.5%',
    recentActivity: 'Ranked BEAST Mode latency for gaming query',
    tools: ['persona_scorer', 'spec_reranker'],
  },
  {
    id: 'comparison',
    name: 'Comparison Agent',
    role: 'Multi-Product Diff',
    description: 'Builds structured side-by-side feature matrices across headphones, earbuds, and wearables.',
    status: 'Active',
    executions: 5410,
    avgTime: '210ms',
    successRate: '97.8%',
    recentActivity: 'Generated Rockerz 450 vs Airdopes 161 matrix',
    tools: ['spec_normalizer', 'diff_highlighter'],
  },
  {
    id: 'support',
    name: 'Customer Support Agent',
    role: 'Policy & Warranty RAG',
    description: 'Retrieves verified warranty registration, shipping, return, and troubleshooting docs.',
    status: 'Idle',
    executions: 4180,
    avgTime: '145ms',
    successRate: '95.9%',
    recentActivity: 'Served 1-year warranty claim steps with citation [1]',
    tools: ['kb_policy_search', 'warranty_lookup'],
  },
  {
    id: 'live-data',
    name: 'Live Data Agent',
    role: 'Crawl4AI Sync',
    description: 'Monitors freshness of scraped prices, stock availability, and new product launches.',
    status: 'Active',
    executions: 3256,
    avgTime: '320ms',
    successRate: '94.8%',
    recentActivity: 'Verified In Stock status for 428 SKUs',
    tools: ['crawl4ai_trigger', 'freshness_check'],
  },
  {
    id: 'verification',
    name: 'Verification Agent',
    role: 'Hallucination Guard',
    description: 'Cross-checks every generated price, spec, and citation against retrieved TiDB records.',
    status: 'Active',
    executions: 18420,
    avgTime: '95ms',
    successRate: '99.4%',
    recentActivity: 'Verified 100% citation grounding for last 50 responses',
    tools: ['fact_grounding_check', 'citation_binder'],
  },
]

export interface KBDocument {
  id: string
  title: string
  category: 'Product Description' | 'FAQ' | 'Warranty Policy' | 'Shipping Policy' | 'Return Policy' | 'Troubleshooting'
  chunks: number
  embeddingStatus: 'Indexed' | 'Syncing' | 'Pending'
  sourceUrl: string
  lastUpdated: string
  previewChunks: { id: string; text: string; highlight: string }[]
}

export const KB_DOCUMENTS: KBDocument[] = [
  {
    id: 'kb-warranty-01',
    title: 'boAt 1-Year Standard Warranty & Claim Guide',
    category: 'Warranty Policy',
    chunks: 18,
    embeddingStatus: 'Indexed',
    sourceUrl: 'https://demo.boat-lifestyle.local/pages/warranty',
    lastUpdated: 'Dec 17, 2026',
    previewChunks: [
      {
        id: 'c-101',
        text: 'All boAt audio products carry a standard 1-year manufacturing warranty from the date of invoice. ',
        highlight: 'Register your claim on the official support portal with your order invoice and serial number for free pickup and replacement.',
      },
      {
        id: 'c-102',
        text: 'Physical damage, liquid submersion beyond rated IPX limits, and unauthorized repairs are excluded from warranty coverage.',
        highlight: 'Doorstep pickup is available across 19,000+ pin codes.',
      },
    ],
  },
  {
    id: 'kb-shipping-02',
    title: 'Express Shipping & Order Tracking Policy',
    category: 'Shipping Policy',
    chunks: 11,
    embeddingStatus: 'Indexed',
    sourceUrl: 'https://demo.boat-lifestyle.local/pages/shipping',
    lastUpdated: 'Dec 16, 2026',
    previewChunks: [
      {
        id: 'c-201',
        text: 'Orders placed before 2:00 PM IST ship the same business day. ',
        highlight: 'Free standard delivery in 2–4 business days across metro cities.',
      },
    ],
  },
  {
    id: 'kb-return-03',
    title: '7-Day Replacement & Return Policy',
    category: 'Return Policy',
    chunks: 14,
    embeddingStatus: 'Indexed',
    sourceUrl: 'https://demo.boat-lifestyle.local/pages/returns',
    lastUpdated: 'Dec 15, 2026',
    previewChunks: [
      {
        id: 'c-301',
        text: 'Defective or wrong items delivered can be replaced within 7 days of delivery. ',
        highlight: 'Original packaging, charging cable, and ear tips must be intact.',
      },
    ],
  },
  {
    id: 'kb-troubleshoot-04',
    title: 'Airdopes & Rockerz Bluetooth Pairing Reset Guide',
    category: 'Troubleshooting',
    chunks: 24,
    embeddingStatus: 'Indexed',
    sourceUrl: 'https://demo.boat-lifestyle.local/pages/troubleshooting-bt',
    lastUpdated: 'Dec 17, 2026',
    previewChunks: [
      {
        id: 'c-401',
        text: 'If only one earbud connects, place both buds in the charging case, ',
        highlight: 'press and hold both touch sensors for 5 seconds until the red LED flashes 3 times to factory reset.',
      },
    ],
  },
  {
    id: 'kb-faq-05',
    title: 'ANC, BEAST Mode & ASAP Charge FAQs',
    category: 'FAQ',
    chunks: 32,
    embeddingStatus: 'Indexed',
    sourceUrl: 'https://demo.boat-lifestyle.local/pages/audio-tech-faq',
    lastUpdated: 'Dec 17, 2026',
    previewChunks: [
      {
        id: 'c-501',
        text: 'BEAST Mode reduces Bluetooth audio latency down to 40ms–65ms for synchronized gaming footsteps. ',
        highlight: 'ASAP Charge delivers up to 180 minutes of playback in just 10 minutes of USB-C charging.',
      },
    ],
  },
  {
    id: 'kb-prod-06',
    title: 'Nirvana Ion ANC Technical Spec Sheet',
    category: 'Product Description',
    chunks: 21,
    embeddingStatus: 'Syncing',
    sourceUrl: 'https://demo.boat-lifestyle.local/products/nirvana-ion-anc',
    lastUpdated: 'Dec 17, 2026',
    previewChunks: [
      {
        id: 'c-601',
        text: 'Equipped with Crystal Bionic Sound powered by HiFi DSP and ',
        highlight: 'dual EQ modes (boAt Signature Sound & Balanced) plus 32dB Hybrid Active Noise Cancellation.',
      },
    ],
  },
]

export const INTEGRATIONS_LIST = [
  { id: 'crawl4ai', name: 'Crawl4AI', category: 'Web Crawling', status: 'Demo Mode', version: 'v0.4.x', desc: 'LLM-ready Markdown & structured product extraction from boAt pages.' },
  { id: 'playwright', name: 'Playwright', category: 'Headless Browser', status: 'Demo Mode', version: 'v1.50', desc: 'Dynamic JS rendering for variant prices, stock badges, and lazy reviews.' },
  { id: 'tidb', name: 'TiDB Cloud', category: 'HTAP + Vector DB', status: 'Demo Mode', version: 'Serverless', desc: 'Unified SQL catalog + HNSW vector index for hybrid RAG retrieval.' },
  { id: 'bgem3', name: 'BGE-M3', category: 'Embeddings', status: 'Demo Mode', version: '1024-dim', desc: 'Multilingual dense + sparse embeddings for specs and customer queries.' },
  { id: 'langgraph', name: 'LangGraph', category: 'Agent Orchestration', status: 'Demo Mode', version: 'v0.3', desc: 'Stateful multi-agent cyclic workflow with verification and tool routing.' },
  { id: 'gemini', name: 'Google Gemini', category: 'LLM Reasoning', status: 'Demo Mode', version: '2.5 Flash', desc: 'Grounded response generation, tool calling, and structured recommendations.' },
  { id: 'fastapi', name: 'FastAPI', category: 'Backend API', status: 'Planned Phase 2', version: 'v0.115', desc: 'Async SSE streaming endpoints for chat, scraping triggers, and telemetry.' },
]
