import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  MessageSquare,
  Plug,
  Search,
  Settings,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import { INITIAL_CHAT_SESSIONS } from '@/data/chatMock'
import { INTEGRATIONS_LIST } from '@/data/adminMock'
import { PRODUCT_CATEGORIES } from '@/data/products'
import { useCatalogData } from '@/hooks/useCatalogData'
import {
  bulkDeleteAdminConversations,
  deleteAdminConversation,
  fetchAdminConversationDetail,
  fetchAdminConversations,
  fetchScrapeStatus,
  summarizeAdminConversation,
  type BackendScrapeStatus,
} from '@/services/api'
import { useApp } from '@/context/AppContext'
import { cn } from '@/lib/utils'

export function AdminConversationsPage() {
  const [searchParams] = useSearchParams()
  const [query, setQuery] = useState(searchParams.get('q') ?? '')
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') ?? 'all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [data, setData] = useState<{ total: number; conversations: any[] }>({ total: 0, conversations: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [detail, setDetail] = useState<any | null>(null)
  const [summarizing, setSummarizing] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState<{ type: 'single' | 'bulk' | 'retention'; id?: string; days?: number } | null>(null)
  const pageSize = 15

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetchAdminConversations({
        q: query || undefined,
        status: statusFilter,
        category: categoryFilter,
        page,
        page_size: pageSize,
      })
      setData(res)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load conversations from backend.')
    } finally {
      setLoading(false)
    }
  }, [categoryFilter, page, query, statusFilter])

  useEffect(() => {
    load()
  }, [load])

  const openDetail = async (sid: string) => {
    const d = await fetchAdminConversationDetail(sid)
    if (d) setDetail(d)
  }

  const handleSummarize = async (sid: string, force = false) => {
    setSummarizing(true)
    const res = await summarizeAdminConversation(sid, force)
    if (res?.summary && detail?.session_id === sid) {
      setDetail({ ...detail, summary: res.summary })
    }
    setSummarizing(false)
    load()
  }

  const executeConfirmedDelete = async () => {
    if (!confirmDelete) return
    if (confirmDelete.type === 'single' && confirmDelete.id) {
      await deleteAdminConversation(confirmDelete.id)
      if (detail?.session_id === confirmDelete.id) setDetail(null)
    } else if (confirmDelete.type === 'bulk') {
      await bulkDeleteAdminConversations({ session_ids: selectedIds })
      setSelectedIds([])
    } else if (confirmDelete.type === 'retention' && confirmDelete.days != null) {
      await bulkDeleteAdminConversations({ older_than_days: confirmDelete.days })
    }
    setConfirmDelete(null)
    load()
  }

  const totalPages = Math.max(1, Math.ceil(data.total / pageSize))

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="heading-4">Customer Conversations</h1>
          <p className="body-6 text-[var(--text-secondary)]">
            Admin-only persisted TiDB chat history, cached AI summaries, and retention controls ({data.total} total).
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={() => setConfirmDelete({ type: 'bulk' })}
              className="cursor-pointer inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete Selected ({selectedIds.length})
            </button>
          )}
          <button
            type="button"
            onClick={() => setConfirmDelete({ type: 'retention', days: 30 })}
            className="cursor-pointer px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-semibold hover:text-red-500"
          >
            Purge &gt;30d
          </button>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="glass-panel rounded-2xl p-3.5 grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div className="relative sm:col-span-2">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setPage(1)
            }}
            placeholder="Search session, customer, or topic..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--bg-muted)] text-xs focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value)
            setPage(1)
          }}
          aria-label="Filter by status"
          className="px-3 py-2 rounded-xl bg-[var(--bg-muted)] text-xs"
        >
          <option value="all">All Status</option>
          <option value="completed">Completed</option>
          <option value="active">Active</option>
          <option value="unresolved">Unresolved</option>
          <option value="blocked">Blocked / Out-of-Scope</option>
        </select>
        <select
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value)
            setPage(1)
          }}
          aria-label="Filter by category"
          className="px-3 py-2 rounded-xl bg-[var(--bg-muted)] text-xs"
        >
          <option value="all">All Categories</option>
          {PRODUCT_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* Conversation List */}
      {error && (
        <div role="alert" className="glass-panel rounded-2xl p-4 border border-red-500/40 bg-red-500/10 flex items-center justify-between gap-3 text-xs">
          <span className="text-red-500 font-medium">{error}</span>
          <button
            type="button"
            onClick={load}
            className="cursor-pointer px-3 py-1.5 rounded-lg bg-red-600 text-white font-semibold shrink-0"
          >
            Retry
          </button>
        </div>
      )}
      <div className="space-y-2.5">
        {loading && data.conversations.length === 0 ? (
          <div className="glass-panel rounded-2xl p-8 text-center text-xs text-[var(--text-muted)]">
            Loading persisted TiDB conversations…
          </div>
        ) : !error && data.conversations.length === 0 ? (
          <div className="glass-panel rounded-2xl p-8 text-center text-xs text-[var(--text-muted)]">
            No persisted conversations match these filters yet.
          </div>
        ) : (
          data.conversations.map((s) => {
            const checked = selectedIds.includes(s.session_id)
            return (
              <div key={s.session_id} className="glass-panel rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      setSelectedIds((prev) =>
                        checked ? prev.filter((x) => x !== s.session_id) : [...prev, s.session_id]
                      )
                    }
                    className="mt-1 accent-[#FF0033]"
                  />
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <MessageSquare className="w-4 h-4 text-[#FF0033] shrink-0" />
                      <h2 className="title-4 truncate">{s.title}</h2>
                      <span className="px-2 py-0.5 rounded-full bg-[var(--bg-muted)] text-[10px] font-semibold uppercase">
                        {s.status}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-[#FFF0F3] text-[#C90024] text-[10px] font-semibold">
                        {s.language}
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--text-muted)] font-mono-data truncate">
                      {s.session_id} · {s.message_count} msgs · {s.requirements?.category || 'General'}
                      {s.requirements?.max_price ? ` · ≤ ₹${s.requirements.max_price}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openDetail(s.session_id)}
                    className="cursor-pointer inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--bg-muted)] text-xs font-semibold hover:text-[#FF0033]"
                  >
                    <Eye className="w-3.5 h-3.5" /> View
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete({ type: 'single', id: s.session_id })}
                    aria-label="Delete conversation"
                    className="cursor-pointer p-1.5 rounded-xl border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-red-500"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs">
          <span className="text-[var(--text-muted)]">
            Page {page} of {totalPages}
          </span>
          <div className="flex gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="cursor-pointer p-2 rounded-lg border border-[var(--border-subtle)] disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="cursor-pointer p-2 rounded-lg border border-[var(--border-subtle)] disabled:opacity-40"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Full Conversation & AI Summary Modal */}
      {detail && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-3xl max-h-[88vh] rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex flex-col overflow-hidden">
            <div className="p-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
              <div>
                <h2 className="title-3">{detail.title}</h2>
                <p className="text-[11px] text-[var(--text-muted)] font-mono-data">
                  {detail.session_id} · Customer: {detail.customer_id || 'Anonymous'}
                </p>
              </div>
              <button type="button" onClick={() => setDetail(null)} className="cursor-pointer p-1.5 rounded-lg hover:bg-[var(--bg-muted)]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
              <div className="p-3.5 rounded-2xl bg-[var(--bg-muted)]/70 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#FF0033]" /> AI Conversation Summary
                  </span>
                  <button
                    type="button"
                    disabled={summarizing}
                    onClick={() => handleSummarize(detail.session_id, Boolean(detail.summary))}
                    className="cursor-pointer px-3 py-1 rounded-lg bg-[#FF0033] text-white font-semibold disabled:opacity-50"
                  >
                    {summarizing ? 'Summarizing…' : detail.summary ? 'Refresh Summary' : 'Generate Summary'}
                  </button>
                </div>
                {detail.summary && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    <p><strong>Requirements:</strong> {detail.summary.requirements_and_budget}</p>
                    <p><strong>Purchase Intent:</strong> {detail.summary.purchase_intent}</p>
                    <p><strong>Requested:</strong> {(detail.summary.requested_products_categories || []).join(', ') || 'None'}</p>
                    <p><strong>Features:</strong> {(detail.summary.preferred_features || []).join(', ') || 'None'}</p>
                    <p><strong>Feedback:</strong> {detail.summary.customer_feedback}</p>
                    <p><strong>Follow-up:</strong> {detail.summary.suggested_followup}</p>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                {(detail.messages || []).map((m: any) => (
                  <div
                    key={m.id}
                    className={cn(
                      'p-3 rounded-2xl',
                      m.role === 'user' ? 'bg-[#FF0033]/10 ml-8' : 'bg-[var(--bg-muted)] mr-8'
                    )}
                  >
                    <p className="font-bold uppercase text-[10px] text-[var(--text-muted)] mb-1">
                      {m.role} {m.intent ? `· ${m.intent}` : ''}
                    </p>
                    <p className="whitespace-pre-wrap">{m.content}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Dialog */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 space-y-4">
            <h3 className="title-3">Confirm Deletion</h3>
            <p className="text-xs text-[var(--text-secondary)]">
              {confirmDelete.type === 'single'
                ? 'Permanently delete this conversation and all its messages?'
                : confirmDelete.type === 'bulk'
                  ? `Permanently delete ${selectedIds.length} selected conversations?`
                  : `Permanently delete conversations older than ${confirmDelete.days} days?`}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="cursor-pointer px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeConfirmedDelete}
                className="cursor-pointer px-3 py-1.5 rounded-xl bg-red-600 text-white text-xs font-semibold"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export function AdminAnalyticsPage() {
  const { products: allProducts } = useCatalogData()
  const navigate = useNavigate()
  const [status, setStatus] = useState<BackendScrapeStatus | null>(null)

  useEffect(() => {
    fetchScrapeStatus().then(setStatus)
  }, [])

  const categoryData = Object.entries(
    allProducts.reduce<Record<string, number>>((acc, p) => {
      acc[p.category] = (acc[p.category] || 0) + 1
      return acc
    }, {})
  ).map(([category, count], i) => ({
    category,
    count,
    color: ['#FF0033', '#C90024', '#19191F', '#525260', '#8E8EA0', '#D4D4DC', '#E11D48'][i % 7],
  }))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="heading-4">Analytics</h1>
        <p className="body-6 text-[var(--text-secondary)]">
          Actual scraped catalog & crawl metrics. AI & RAG evaluation metrics remain Pending Phase 3.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          ['Unique Products', String(status?.unique_products ?? allProducts.length)],
          ['Crawled Pages', String(status?.crawled_pages ?? 0)],
          ['Retrieval Accuracy', 'Not Evaluated'],
          ['AI Response Time', 'Not Measured'],
        ].map(([label, val]) => (
          <div key={label} className="glass-panel rounded-2xl p-4">
            <p className="caption-2 text-[var(--text-muted)]">{label}</p>
            <p className="heading-5 font-mono-data mt-1">{val}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="glass-panel rounded-2xl p-5">
          <h2 className="title-3 mb-4">Product Categories (Click bar to filter)</h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(120,120,140,0.12)" vertical={false} />
                <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar
                  dataKey="count"
                  radius={[6, 6, 0, 0]}
                  className="cursor-pointer"
                  onClick={(d: any) => {
                    const cat = d?.category || d?.payload?.category
                    if (cat) navigate(`/admin/catalog?category=${encodeURIComponent(cat)}`)
                  }}
                >
                  {categoryData.map((c) => (
                    <Cell key={c.category} fill={c.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <h2 className="title-3 mb-2">Price History & Chatbot Telemetry</h2>
            <p className="body-6 text-[var(--text-secondary)]">
              Price Changes: <strong>Insufficient History</strong> (only initial Phase 2 crawl snapshot recorded).
            </p>
            <p className="body-6 text-[var(--text-secondary)] mt-2">
              Gemini Token Usage & Agent Latency: <strong>Not Configured</strong> (pending Phase 3 integration).
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[var(--bg-muted)] text-xs text-[var(--text-muted)]">
            Local demo chat sessions stored: {INITIAL_CHAT_SESSIONS.length}
          </div>
        </div>
      </div>
    </div>
  )
}

export function AdminIntegrationsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="heading-4">Integrations</h1>
        <p className="body-6 text-[var(--text-secondary)]">
          Phase 2 backend stack configuration placeholders (no live connections in Phase 1).
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {INTEGRATIONS_LIST.map((item) => (
          <div key={item.id} className="glass-panel rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="p-2.5 rounded-xl bg-[#FFF0F3] text-[#FF0033] dark:bg-[#FF0033]/15">
                  <Plug className="w-5 h-5" />
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-[var(--bg-muted)] text-[11px] font-semibold">
                  {item.status}
                </span>
              </div>
              <h2 className="title-3">{item.name}</h2>
              <p className="caption-2 text-[#FF0033]">
                {item.category} • {item.version}
              </p>
              <p className="body-6 text-[var(--text-secondary)] mt-2">{item.desc}</p>
            </div>
            <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center gap-1.5 text-xs text-emerald-600 font-semibold">
              <CheckCircle2 className="w-4 h-4" /> Phase 1 Mock Ready
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function AdminSettingsPage() {
  const { theme, setTheme, reducedMotion, setReducedMotion } = useApp()
  const [scrapeFreq, setScrapeFreq] = useState('Every 6 hours')
  const [notifications, setNotifications] = useState(true)
  const [streamChat, setStreamChat] = useState(true)

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <span className="px-3 py-1 rounded-full bg-[#FF0033] text-white text-xs font-semibold">
            Preferences
          </span>
          <Link
            to="/admin/integrations"
            className="px-3 py-1 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[#FF0033]"
          >
            Integrations
          </Link>
        </div>
        <h1 className="heading-4 flex items-center gap-2">
          <Settings className="w-6 h-6 text-[#FF0033]" /> Settings
        </h1>
        <p className="body-6 text-[var(--text-secondary)]">
          Appearance, accessibility, chat, and simulated scraping preferences.
        </p>
      </div>

      <div className="glass-panel rounded-2xl p-5 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="title-4">Theme Mode</p>
            <p className="caption-3 text-[var(--text-muted)]">Switch between Light and Dark studio</p>
          </div>
          <div className="inline-flex p-1 rounded-xl bg-[var(--bg-muted)]">
            {(['light', 'dark'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTheme(t)}
                className={cn(
                  'cursor-pointer px-3 py-1 rounded-lg text-xs font-semibold capitalize',
                  theme === t && 'bg-[#FF0033] text-white'
                )}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-center justify-between cursor-pointer">
          <div>
            <p className="title-4">Reduced Motion</p>
            <p className="caption-3 text-[var(--text-muted)]">Disable floating and carousel autoplay motion</p>
          </div>
          <input
            type="checkbox"
            checked={reducedMotion}
            onChange={(e) => setReducedMotion(e.target.checked)}
            className="w-4 h-4 accent-[#FF0033]"
          />
        </label>

        <label className="flex items-center justify-between cursor-pointer">
          <div>
            <p className="title-4">Streaming Chat Simulation</p>
            <p className="caption-3 text-[var(--text-muted)]">Show typing indicator before AI responses</p>
          </div>
          <input
            type="checkbox"
            checked={streamChat}
            onChange={(e) => setStreamChat(e.target.checked)}
            className="w-4 h-4 accent-[#FF0033]"
          />
        </label>

        <div className="flex items-center justify-between">
          <div>
            <p className="title-4">Scraping Frequency (Demo)</p>
            <p className="caption-3 text-[var(--text-muted)]">Scheduled Crawl4AI refresh interval</p>
          </div>
          <select
            value={scrapeFreq}
            onChange={(e) => setScrapeFreq(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-[var(--bg-muted)] text-xs"
          >
            <option>Every 6 hours</option>
            <option>Daily at 2:00 AM IST</option>
            <option>Manual Trigger Only</option>
          </select>
        </div>

        <label className="flex items-center justify-between cursor-pointer">
          <div>
            <p className="title-4">System Alerts</p>
            <p className="caption-3 text-[var(--text-muted)]">Notify on simulated price drops or crawl errors</p>
          </div>
          <input
            type="checkbox"
            checked={notifications}
            onChange={(e) => setNotifications(e.target.checked)}
            className="w-4 h-4 accent-[#FF0033]"
          />
        </label>
      </div>
    </div>
  )
}
