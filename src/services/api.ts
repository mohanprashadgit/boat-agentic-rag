import { type Product, type ProductCategory } from '@/data/products'
import { type KBDocument, KB_DOCUMENTS } from '@/data/adminMock'

export interface BackendScrapeStatus {
  state: 'idle' | 'running' | 'paused' | 'stopped' | 'completed' | 'error'
  discovered_pages: number
  pending_pages: number
  crawled_pages: number
  failed_pages: number
  blocked_pages: number
  skipped_pages: number
  unique_products: number
  categories_count: number
  product_variants: number
  downloaded_images: number
  image_failures: number
  downloaded_documents: number
  faq_records: number
  customer_care_records: number
  service_centers: number
  policy_documents: number
  knowledge_records: number
  dataset_size_bytes: number
  speed_pages_per_min: number
  elapsed_seconds: number
  progress_percent: number
  recent_activity: string[]
  last_updated: string
}

export const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') || ''

const VALID_CATEGORIES = new Set<ProductCategory>([
  'True Wireless Earbuds',
  'Neckbands',
  'Smart Watches',
  'Headphones',
  'Wireless Speakers',
  'Soundbars',
  'Party Speakers',
  'Power Banks',
  'Dashcams',
  'Projectors',
  'Trimmers',
  'Gaming Series',
  'Chargers and Cables',
  'Wired Earphones',
  'Limited Edition',
  'Accessories',
])

const ACCENT_BY_CATEGORY: Record<string, string> = {
  Headphones: '#FF0033',
  'True Wireless Earbuds': '#C90024',
  Neckbands: '#E11D48',
  'Wireless Speakers': '#19191F',
  'Party Speakers': '#991B1B',
  'Smart Watches': '#FF0033',
  Soundbars: '#101014',
  'Gaming Series': '#DC2626',
  'Wired Earphones': '#525260',
}

function normalizeCategory(raw: string, title = ''): ProductCategory {
  if (VALID_CATEGORIES.has(raw as ProductCategory)) return raw as ProductCategory
  const combined = `${raw} ${title}`.toLowerCase()
  if (combined.includes('limited edition') || combined.includes('marvel')) return 'Limited Edition'
  if (combined.includes('dashcam') || combined.includes('dash cam')) return 'Dashcams'
  if (combined.includes('projector')) return 'Projectors'
  if (combined.includes('trimmer') || combined.includes('misfit')) return 'Trimmers'
  if (combined.includes('power bank') || combined.includes('energyshroom')) return 'Power Banks'
  if (combined.includes('charger') || combined.includes('cable') || combined.includes('adapter')) return 'Chargers and Cables'
  if (combined.includes('partypal') || combined.includes('party speaker')) return 'Party Speakers'
  if (combined.includes('soundbar') || combined.includes('aavante')) return 'Soundbars'
  if (combined.includes('speaker') || combined.includes('stone')) return 'Wireless Speakers'
  if (combined.includes('watch') || combined.includes('wave') || combined.includes('lunar') || combined.includes('storm')) return 'Smart Watches'
  if (combined.includes('immortal') || combined.includes('gaming')) return 'Gaming Series'
  if (combined.includes('neckband')) return 'Neckbands'
  if (combined.includes('wired earphone') || combined.includes('nirvanaa uno')) return 'Wired Earphones'
  if (combined.includes('earbud') || combined.includes('airdopes') || combined.includes('tws')) return 'True Wireless Earbuds'
  if (combined.includes('headphone') || combined.includes('rockerz')) return 'Headphones'
  return 'Accessories'
}

export function mapBackendProduct(raw: Record<string, any>): Product {
  const cat = normalizeCategory(String(raw.category || 'Headphones'), String(raw.name || ''))
  const localImg = raw.local_image_path ? `${API_BASE}/api/media/${String(raw.local_image_path)}` : null
  const primaryImg = raw.image_url || localImg || '/product-placeholder.svg'
  const localGallery: string[] = Array.isArray(raw.local_gallery_images)
    ? raw.local_gallery_images.map((p: string) => `${API_BASE}/api/media/${p}`)
    : []
  const remoteGallery: string[] = Array.isArray(raw.gallery_images) ? raw.gallery_images : []
  const gallery = remoteGallery.length > 0 ? remoteGallery : localGallery.length > 0 ? [primaryImg, ...localGallery] : [primaryImg]

  const specs = (raw.specifications && typeof raw.specifications === 'object') ? raw.specifications : {}

  const rawSpecs: Record<string, string> = {}
  for (const [k, v] of Object.entries(specs)) {
    if (v !== null && v !== undefined && String(v).trim()) {
      rawSpecs[k] = String(v)
    }
  }

  const mappedVariantsRaw = Array.isArray(raw.variants)
    ? raw.variants.map((v: any) => ({
        variant_id: String(v.variant_id || ''),
        sku: v.sku || null,
        title: String(v.title || 'Default').trim(),
        color: v.color ? String(v.color).trim() : null,
        price: typeof v.price === 'number' ? v.price : null,
        original_price: typeof v.original_price === 'number' ? v.original_price : null,
        in_stock: typeof v.in_stock === 'boolean' ? v.in_stock : null,
        image_url: v.image_url || null,
        local_image_path: v.local_image_path ? `${API_BASE}/api/media/${v.local_image_path}` : null,
      }))
    : []

  const seenVarLabels = new Set<string>()
  const mappedVariants = mappedVariantsRaw.filter((v: any) => {
    const label = (v.color || v.title || '').toLowerCase()
    if (!label || seenVarLabels.has(label)) return false
    seenVarLabels.add(label)
    return true
  })

  const inStockVar = mappedVariants.filter((v: any) => v.in_stock === true && typeof v.price === 'number' && v.price > 0)
  const pricedVar = mappedVariants.filter((v: any) => typeof v.price === 'number' && v.price > 0)
  const effectivePrice =
    inStockVar.length > 0
      ? Math.min(...inStockVar.map((v: any) => v.price as number))
      : typeof raw.price === 'number' && raw.price > 0
        ? raw.price
        : pricedVar.length > 0
          ? Math.min(...pricedVar.map((v: any) => v.price as number))
          : 999
  const price = effectivePrice
  const orig = typeof raw.original_price === 'number' && raw.original_price > price ? raw.original_price : Math.round(price * 2.2)
  const effectiveInStock =
    mappedVariants.length > 0
      ? mappedVariants.some((v: any) => v.in_stock === true)
      : raw.in_stock === true

  const rawTitle = String(raw.name || raw.product_id)
  const [cleanName, titleSub] = rawTitle.includes('|')
    ? [rawTitle.split('|')[0].trim(), rawTitle.split('|').slice(1).join(' | ').trim()]
    : [rawTitle.trim(), '']

  return {
    product_id: String(raw.product_id),
    sku: raw.sku || null,
    name: cleanName,
    subtitle: String(raw.subcategory || titleSub || `${cat} • Official Catalog`),
    category: cat,
    subcategory: raw.subcategory || null,
    image_url: primaryImg,
    gallery_images: gallery,
    product_url: String(raw.product_url || raw.source_url || ''),
    price,
    catalogDiscount: typeof raw.discount_percentage === 'number' ? raw.discount_percentage : undefined,
    catalogPrice: effectivePrice === 999 && !pricedVar.length &&
      !(typeof raw.price === 'number' && raw.price > 0) ? undefined : effectivePrice,
    catalogInStock: effectiveInStock || (raw.in_stock === true ? true
      : raw.in_stock === false || (mappedVariants.length > 0 && mappedVariants.every(v => v.in_stock === false)) ? false : undefined),
    original_price: orig,
    rating: typeof raw.rating === 'number' ? raw.rating : 0,
    reviews_count: typeof raw.review_count === 'number' ? `${raw.review_count}` : 'N/A',
    stock_status: effectiveInStock ? 'In Stock' : 'Out of Stock',
    specifications: {
      battery_life: String(specs.battery_life || 'Not Available'),
      bluetooth: String(specs.bluetooth_version || 'Not Available'),
      driver_size: String(specs.driver_size || 'Not Available'),
      anc: String(specs.anc || 'Not Available'),
      water_resistance: String(specs.water_resistance || 'Not Available'),
      gaming_latency: String(specs.gaming_latency || 'Not Available'),
      warranty: String(raw.warranty || 'Not Available'),
      weight: String(specs.weight || 'Not Available'),
      charging: String(specs.fast_charging || 'Not Available'),
    },
    raw_specifications: rawSpecs,
    variants: mappedVariants,
    warranty: raw.warranty || null,
    offers: Array.isArray(raw.offers) ? raw.offers : [],
    source_url: String(raw.source_url || raw.product_url || ''),
    scraped_at: raw.scraped_at || undefined,
    last_updated: raw.last_verified_at ? new Date(raw.last_verified_at).toLocaleDateString('en-IN') : 'Today',
    badge: raw.discount_percentage && raw.discount_percentage >= 50 ? 'Bestseller' : undefined,
    accent_color: ACCENT_BY_CATEGORY[cat] || '#FF0033',
    embedding_status: 'Pending',
    description: String(raw.description || ''),
    model_3d_url: typeof raw.model_3d_url === 'string' && /\.(?:glb|gltf)(?:[?#]|$)/i.test(raw.model_3d_url)
      ? raw.model_3d_url : undefined,
    highlights: Array.isArray(raw.highlights) && raw.highlights.length > 0 ? raw.highlights : [],
  }
}

export function mapBackendKnowledge(raw: Record<string, any>): KBDocument {
  const typeStr = String(raw.document_type || 'faq').toLowerCase()
  let category: KBDocument['category'] = 'FAQ'
  if (typeStr.includes('warranty')) category = 'Warranty Policy'
  else if (typeStr.includes('shipping') || typeStr.includes('delivery')) category = 'Shipping Policy'
  else if (typeStr.includes('return') || typeStr.includes('policy')) category = 'Return Policy'
  else if (typeStr.includes('trouble')) category = 'Troubleshooting'
  else if (typeStr.includes('guide') || typeStr.includes('manual')) category = 'Product Description'

  const content = String(raw.content || '')
  return {
    id: String(raw.document_id),
    title: String(raw.title || 'boAt Knowledge Document'),
    category,
    chunks: Math.max(1, Math.ceil(content.length / 500)),
    embeddingStatus: 'Pending',
    sourceUrl: String(raw.source_url || ''),
    lastUpdated: raw.last_verified_at ? new Date(raw.last_verified_at).toLocaleDateString('en-IN') : 'Today',
    previewChunks: [
      {
        id: 'chunk-1',
        text: content.slice(0, 240) + (content.length > 240 ? ' ' : ''),
        highlight: content.slice(240, 480) || content.slice(0, 120),
      },
    ],
  }
}

export async function fetchScrapedProducts(signal?: AbortSignal): Promise<{ products: Product[]; isLive: boolean }> {
  const res = await fetch(`${API_BASE}/api/products?limit=1500`, { signal })
  if (!res.ok) throw new Error(`Catalog API returned ${res.status}`)
  const data = await res.json()
  const rows = Array.isArray(data.products) ? data.products.map(mapBackendProduct) : []
  return { products: rows, isLive: true }
}

export async function fetchScrapedKnowledge(): Promise<{ docs: KBDocument[]; isLive: boolean }> {
  try {
    const res = await fetch(`${API_BASE}/api/knowledge`)
    if (!res.ok) throw new Error('API unavailable')
    const data = await res.json()
    if (Array.isArray(data.documents) && data.documents.length > 0) {
      return { docs: data.documents.map(mapBackendKnowledge), isLive: true }
    }
  } catch {
    // Fallback
  }
  return { docs: KB_DOCUMENTS, isLive: false }
}

export async function fetchScrapeStatus(): Promise<BackendScrapeStatus | null> {
  try {
    const res = await fetch(`${API_BASE}/api/scraping/status`)
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

export async function fetchScrapeLogs(): Promise<{ logs: string[]; failed_urls: any[] } | null> {
  try {
    const res = await fetch(`${API_BASE}/api/scraping/logs`)
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

export async function postScrapeAction(action: 'start' | 'pause' | 'resume' | 'stop'): Promise<BackendScrapeStatus | null> {
  try {
    const res = await fetch(`${API_BASE}/api/scraping/${action}`, { method: 'POST' })
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

export async function fetchMediaLibrary(): Promise<any[]> {
  try {
    const res = await fetch(`${API_BASE}/api/media`)
    if (!res.ok) return []
    const data = await res.json()
    return Array.isArray(data.images) ? data.images : []
  } catch {
    return []
  }
}

export async function fetchCoverageReport(): Promise<Record<string, any> | null> {
  try {
    const res = await fetch(`${API_BASE}/api/scraping/coverage`)
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

export async function fetchDiscoveredUrls(status = 'all'): Promise<{ total: number; urls: any[] }> {
  try {
    const res = await fetch(`${API_BASE}/api/urls?status=${encodeURIComponent(status)}&limit=500`)
    if (!res.ok) return { total: 0, urls: [] }
    return await res.json()
  } catch {
    return { total: 0, urls: [] }
  }
}

export async function fetchCustomerCare(): Promise<any[]> {
  try {
    const res = await fetch(`${API_BASE}/api/customer-care`)
    if (!res.ok) return []
    const data = await res.json()
    return Array.isArray(data.records) ? data.records : []
  } catch {
    return []
  }
}

export async function fetchServiceCenters(): Promise<any[]> {
  try {
    const res = await fetch(`${API_BASE}/api/service-centers`)
    if (!res.ok) return []
    const data = await res.json()
    return Array.isArray(data.service_centers) ? data.service_centers : []
  } catch {
    return []
  }
}

export async function fetchTiDBExports(): Promise<any[]> {
  try {
    const res = await fetch(`${API_BASE}/api/exports`)
    if (!res.ok) return []
    const data = await res.json()
    return Array.isArray(data.exports) ? data.exports : []
  } catch {
    return []
  }
}

export async function fetchDatabaseStatus(): Promise<Record<string, any> | null> {
  try {
    const res = await fetch(`${API_BASE}/api/database/status`)
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

export async function fetchDatabaseTable(
  tableName: string,
  q = '',
  limit = 20,
  offset = 0
): Promise<{ columns: { name: string; type: string }[]; total: number; rows: any[] }> {
  try {
    const res = await fetch(
      `${API_BASE}/api/database/table/${encodeURIComponent(tableName)}?q=${encodeURIComponent(q)}&limit=${limit}&offset=${offset}`
    )
    if (!res.ok) return { columns: [], total: 0, rows: [] }
    return await res.json()
  } catch {
    return { columns: [], total: 0, rows: [] }
  }
}

export async function fetchRagStats(refresh = false): Promise<Record<string, any> | null> {
  try {
    const res = await fetch(`${API_BASE}/api/rag/stats?refresh=${refresh}`)
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

export async function fetchEmbedStatus(): Promise<Record<string, any> | null> {
  try {
    const res = await fetch(`${API_BASE}/api/rag/embed/status`)
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

export async function startEmbeddingJob(payload: {
  batch_size?: number
  source_filter?: string
  force_rebuild?: boolean
} = {}): Promise<Record<string, any> | null> {
  try {
    const res = await fetch(`${API_BASE}/api/rag/embed/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

export async function stopEmbeddingJob(): Promise<Record<string, any> | null> {
  try {
    const res = await fetch(`${API_BASE}/api/rag/embed/stop`, { method: 'POST' })
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

export async function runRagSearch(payload: {
  query: string
  mode?: 'hybrid' | 'semantic' | 'sql'
  rerank?: boolean
  source_table?: string | null
  category?: string | null
  doc_type?: string | null
  min_price?: number | null
  max_price?: number | null
  in_stock?: boolean | null
  min_rating?: number | null
  limit?: number
}): Promise<Record<string, any> | null> {
  try {
    const res = await fetch(`${API_BASE}/api/rag/search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

export async function evaluateRagRetrieval(): Promise<Record<string, any> | null> {
  try {
    const res = await fetch(`${API_BASE}/api/rag/evaluate`)
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

export async function fetchAiStatus(): Promise<Record<string, any> | null> {
  try {
    const res = await fetch(`${API_BASE}/api/ai/status`)
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

export async function fetchAgentsWorkflow(): Promise<Record<string, any> | null> {
  try {
    const res = await fetch(`${API_BASE}/api/agents/workflow`)
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}


export async function sendChatMessage(payload: {
  message: string
  session_id?: string
  context?: Record<string, unknown>
  selected_product_ids?: string[]
  history?: { role: 'user' | 'assistant'; content: string; product_ids?: string[] }[]
  language?: string
}): Promise<Record<string, any> | null> {
  try {
    const res = await fetch(`${API_BASE}/api/chat`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

export async function testAgentWorkflow(query: string,history:{role:'user'|'assistant';content:string;product_ids?:string[]}[]=[]): Promise<Record<string, any> | null> {
  try {
    const res = await fetch(`${API_BASE}/api/agents/test`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query,history }),
    })
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

export async function streamChatMessage(
  payload: {
    message: string
    session_id?: string
    context?: Record<string,unknown>
    selected_product_ids?: string[]
    history?: { role: 'user' | 'assistant'; content: string; product_ids?: string[] }[]
    language?: string
  },
  handlers: {
    signal?: AbortSignal
    onStep?: (step: { node: string; status: string; duration_ms: number; detail: string }) => void
    onFinal?: (data: Record<string, any>) => void
    onError?: (err: string) => void
  }
): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/api/chat/stream`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: handlers.signal,
    })
    if (!res.ok || !res.body) {
      if (res.status === 429) handlers.onError?.('Rate limit exceeded. Please wait a moment.')
      return false
    }

    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    let eventName = 'message'

    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''

      for (const rawLine of lines) {
        const line = rawLine.trimEnd()
        if (!line) {
          eventName = 'message'
          continue
        }
        if (line.startsWith('event:')) {
          eventName = line.slice(6).trim()
        } else if (line.startsWith('data:')) {
          const rawJson = line.slice(5).trim()
          try {
            const parsed = JSON.parse(rawJson)
            if (eventName === 'step') handlers.onStep?.(parsed)
            else if (eventName === 'final') handlers.onFinal?.(parsed)
          } catch {
            // ignore partial SSE line
          }
        }
      }
    }
    return true
  } catch (err: any) {
    if (err?.name === 'AbortError') return true
    return false
  }
}

export async function fetchSyncStatus(): Promise<Record<string, any> | null> {
  try {
    const res = await fetch(`${API_BASE}/api/sync/status`)
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

export async function triggerSyncNow(sampleLimit = 10): Promise<Record<string, any> | null> {
  try {
    const res = await fetch(`${API_BASE}/api/sync/now`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sample_limit: sampleLimit }),
    })
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

export async function pauseAutoSync(): Promise<Record<string, any> | null> {
  try {
    const res = await fetch(`${API_BASE}/api/sync/pause`, { method: 'POST' })
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

export async function resumeAutoSync(): Promise<Record<string, any> | null> {
  try {
    const res = await fetch(`${API_BASE}/api/sync/resume`, { method: 'POST' })
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

export async function updateSyncConfig(intervalMinutes: number): Promise<Record<string, any> | null> {
  try {
    const res = await fetch(`${API_BASE}/api/sync/config`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ interval_minutes: intervalMinutes }),
    })
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

export async function fetchCustomerChats(): Promise<any[]> {
  try {
    const res = await fetch(`${API_BASE}/api/customer/chats`, {
      credentials: 'include',
      headers: {},
    })
    if (!res.ok) return []
    const data = await res.json()
    return Array.isArray(data.sessions) ? data.sessions : []
  } catch {
    return []
  }
}

export async function sendChatFeedback(sessionId: string, feedback: 'up' | 'down'): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/api/customer/chats/${encodeURIComponent(sessionId)}/feedback`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ feedback }),
    })
    return res.ok
  } catch {
    return false
  }
}

async function readErrorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const body = await res.json()
    if (body?.detail) return `${fallback} (${res.status}: ${body.detail})`
  } catch {
    // ignore non-JSON body
  }
  return `${fallback} (HTTP ${res.status})`
}

export async function fetchAdminConversations(params: {
  q?: string
  status?: string
  category?: string
  date_from?: string
  date_to?: string
  page?: number
  page_size?: number
} = {}): Promise<{ total: number; page: number; page_size: number; conversations: any[] }> {
  const qs = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '' && v !== 'all') qs.set(k, String(v))
  }
  const res = await fetch(`${API_BASE}/api/admin/conversations?${qs.toString()}`, {
    credentials: 'include',
    cache: 'no-store',
  })
  if (!res.ok) throw new Error(await readErrorMessage(res, 'Failed to load conversations'))
  return await res.json()
}

export async function fetchAdminConversationDetail(sessionId: string): Promise<any | null> {
  const res = await fetch(`${API_BASE}/api/admin/conversations/${encodeURIComponent(sessionId)}`, {
    credentials: 'include',
    cache: 'no-store',
  })
  if (!res.ok) return null
  return await res.json()
}

export async function summarizeAdminConversation(sessionId: string, force = false): Promise<any | null> {
  const res = await fetch(
    `${API_BASE}/api/admin/conversations/${encodeURIComponent(sessionId)}/summarize?force=${force}`,
    { method: 'POST', credentials: 'include' }
  )
  if (!res.ok) return null
  return await res.json()
}

export async function deleteAdminConversation(sessionId: string): Promise<boolean> {
  const res = await fetch(`${API_BASE}/api/admin/conversations/${encodeURIComponent(sessionId)}`, {
    method: 'DELETE',
    credentials: 'include',
  })
  return res.ok
}

export async function bulkDeleteAdminConversations(body: {
  session_ids?: string[]
  older_than_days?: number
}): Promise<{ deleted_count: number } | null> {
  const res = await fetch(`${API_BASE}/api/admin/conversations/bulk-delete`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) return null
  return await res.json()
}

export async function fetchCustomerDemandAnalytics(params: {
  date_from?: string
  date_to?: string
  category?: string
} = {}): Promise<Record<string, any>> {
  const qs = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v && v !== 'all') qs.set(k, v)
  }
  const res = await fetch(`${API_BASE}/api/admin/analytics/demand?${qs.toString()}`, {
    credentials: 'include',
    cache: 'no-store',
  })
  if (!res.ok) throw new Error(await readErrorMessage(res, 'Failed to load Customer Intelligence'))
  return await res.json()
}

export async function knowledgeGaps(id?: string, action?: 'resolved' | 'dismissed', resolution = '') {
  const path = id && action ? `/${id}/${action}` : ''
  const res = await fetch(`${API_BASE}/api/admin/knowledge-gaps${path}`, {
    method: path ? 'PATCH' : 'GET',
    credentials: 'include',
    headers: {'Content-Type':'application/json'},
    body: path ? JSON.stringify(resolution) : undefined,
  })
  if (!res.ok) throw new Error('Could not load knowledge gaps')
  return await res.json() as {rate: number | null; evaluated: number; unanswered: number; items: {
    id: string; pending: number; missing: string; category: string; frequency: number; timestamp: string; status: string
  }[]}
}

export async function fetchProduct(id: string, signal: AbortSignal) {
  const response = await fetch(`${API_BASE}/api/products/${encodeURIComponent(id)}`, {signal})
  if (!response.ok) throw new Error('Product unavailable')
  return mapBackendProduct(await response.json())
}
