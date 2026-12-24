import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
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
import { CheckCircle2, MessageSquare, Plug, Search, Settings } from 'lucide-react'
import { INITIAL_CHAT_SESSIONS } from '@/data/chatMock'
import { INTEGRATIONS_LIST } from '@/data/adminMock'
import { useCatalogData } from '@/hooks/useCatalogData'
import { fetchScrapeStatus, type BackendScrapeStatus } from '@/services/api'
import { useApp } from '@/context/AppContext'
import { cn } from '@/lib/utils'

export function AdminConversationsPage() {
  const [query, setQuery] = useState('')
  const filtered = INITIAL_CHAT_SESSIONS.filter((s) =>
    s.title.toLowerCase().includes(query.toLowerCase())
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="heading-4">Conversations Log</h1>
          <p className="body-6 text-[var(--text-secondary)]">
            Searchable customer AI sessions, citations, and agent execution summaries (Demo).
          </p>
        </div>
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search logs..."
            className="pl-9 pr-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs"
          />
        </div>
      </div>

      <div className="space-y-3">
        {filtered.map((s) => {
          const last = [...s.messages].reverse().find((m) => m.role === 'assistant')
          return (
            <div key={s.id} className="glass-panel rounded-2xl p-4 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-[#FF0033]" />
                  <h2 className="title-4">{s.title}</h2>
                </div>
                <span className="caption-3 text-[var(--text-muted)]">{s.updatedAt}</span>
              </div>
              <p className="body-6 text-[var(--text-secondary)] line-clamp-2">{last?.content}</p>
              <div className="flex flex-wrap gap-2 text-[11px]">
                <span className="px-2 py-0.5 rounded-full bg-[#FFF0F3] text-[#C90024] font-semibold">
                  {last?.agentSummary ?? 'Orchestrator Agent'}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[var(--bg-muted)]">
                  {last?.sources?.length ?? 0} citations
                </span>
              </div>
            </div>
          )
        })}
      </div>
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
