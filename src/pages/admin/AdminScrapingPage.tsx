import { useEffect, useState } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Square,
} from 'lucide-react'
import { ADMIN_CHART_SERIES, cn } from '@/lib/utils'
import {
  type BackendScrapeStatus,
  fetchCoverageReport,
  fetchDiscoveredUrls,
  fetchScrapeLogs,
  fetchScrapeStatus,
  fetchSyncStatus,
  pauseAutoSync,
  postScrapeAction,
  resumeAutoSync,
  triggerSyncNow,
  updateSyncConfig,
} from '@/services/api'

const INITIAL_STATUS: BackendScrapeStatus = {
  state: 'idle',
  discovered_pages: 0,
  pending_pages: 0,
  crawled_pages: 0,
  failed_pages: 0,
  blocked_pages: 0,
  skipped_pages: 0,
  unique_products: 0,
  categories_count: 0,
  product_variants: 0,
  downloaded_images: 0,
  image_failures: 0,
  downloaded_documents: 0,
  faq_records: 0,
  customer_care_records: 0,
  service_centers: 0,
  policy_documents: 0,
  knowledge_records: 0,
  dataset_size_bytes: 0,
  speed_pages_per_min: 0,
  elapsed_seconds: 0,
  progress_percent: 0,
  recent_activity: [],
  last_updated: '',
}

export function AdminScrapingPage() {
  const [url, setUrl] = useState('https://www.boat-lifestyle.com/')
  const [scrapeStatus, setScrapeStatus] = useState<BackendScrapeStatus>(INITIAL_STATUS)
  const [logs, setLogs] = useState<string[]>([])
  const [logsOpen, setLogsOpen] = useState(true)
  const [coverage, setCoverage] = useState<Record<string, any> | null>(null)
  const [urlRows, setUrlRows] = useState<any[]>([])
  const [urlFilter, setUrlFilter] = useState('processed')
  const [syncStatus, setSyncStatus] = useState<Record<string, any> | null>(null)
  const [syncBusy, setSyncBusy] = useState(false)

  const refresh = async () => {
    const [st, lg, cov, urlsRes, sy] = await Promise.all([
      fetchScrapeStatus(),
      fetchScrapeLogs(),
      fetchCoverageReport(),
      fetchDiscoveredUrls(urlFilter),
      fetchSyncStatus(),
    ])
    if (st) setScrapeStatus(st)
    if (lg?.logs) setLogs(lg.logs)
    if (cov) setCoverage(cov)
    if (urlsRes?.urls) setUrlRows(urlsRes.urls)
    if (sy) setSyncStatus(sy)
  }

  useEffect(() => {
    refresh()
    const id = window.setInterval(refresh, 3000)
    return () => window.clearInterval(id)
  }, [urlFilter])

  const handleAction = async (action: 'start' | 'pause' | 'resume' | 'stop') => {
    const res = await postScrapeAction(action)
    if (res) setScrapeStatus(res)
    refresh()
  }

  const progress = Math.round(scrapeStatus.progress_percent || (scrapeStatus.unique_products > 0 ? 100 : 0))
  const sizeMb = (scrapeStatus.dataset_size_bytes / (1024 * 1024)).toFixed(2)
  const speedChart = [
    { t: 'T-3', pages: Math.max(0, Math.round(scrapeStatus.speed_pages_per_min * 0.6)) },
    { t: 'T-2', pages: Math.max(0, Math.round(scrapeStatus.speed_pages_per_min * 0.8)) },
    { t: 'T-1', pages: Math.max(0, Math.round(scrapeStatus.speed_pages_per_min * 0.95)) },
    { t: 'Now', pages: Math.round(scrapeStatus.speed_pages_per_min) },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="heading-4">Web Scraping Monitor</h1>
          <p className="body-6 text-[var(--text-secondary)]">
            Crawl4AI + Playwright live boAt catalog, image, FAQ, and policy extraction.
          </p>
        </div>
        <span
          className={cn(
            'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold capitalize',
            scrapeStatus.state === 'running'
              ? 'bg-emerald-500/10 text-emerald-600'
              : scrapeStatus.state === 'paused'
              ? 'bg-amber-500/10 text-amber-600'
              : scrapeStatus.state === 'completed'
              ? 'bg-blue-500/10 text-blue-600'
              : 'bg-zinc-500/10 text-zinc-500'
          )}
        >
          <span className="w-2 h-2 rounded-full bg-current animate-pulse" />
          {scrapeStatus.state}
        </span>
      </div>

      {/* URL & Controls */}
      <div className="glass-panel rounded-2xl p-4 flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <input
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          aria-label="Target website URL"
          readOnly
          className="flex-1 px-4 py-2.5 rounded-xl bg-[var(--bg-muted)] text-sm font-mono-data focus:outline-none"
        />
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleAction('start')}
            className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FF0033] text-white text-xs font-semibold hover:bg-[#C90024]"
          >
            <Play className="w-3.5 h-3.5" /> Start Scraping
          </button>
          <button
            type="button"
            onClick={() => handleAction(scrapeStatus.state === 'paused' ? 'resume' : 'pause')}
            className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold"
          >
            {scrapeStatus.state === 'paused' ? (
              <>
                <RotateCcw className="w-3.5 h-3.5" /> Resume
              </>
            ) : (
              <>
                <Pause className="w-3.5 h-3.5" /> Pause
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => handleAction('stop')}
            className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold"
          >
            <Square className="w-3.5 h-3.5" /> Stop
          </button>
        </div>
      </div>

      {/* Progress Ring + Counters */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 glass-panel rounded-2xl p-5 flex items-center gap-6">
          <div className="relative w-32 h-32 shrink-0">
            <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
              <circle cx="60" cy="60" r="50" stroke="rgba(120,120,140,0.16)" strokeWidth="10" fill="none" />
              <circle
                cx="60"
                cy="60"
                r="50"
                stroke="#FF0033"
                strokeWidth="10"
                strokeLinecap="round"
                fill="none"
                strokeDasharray={314}
                strokeDashoffset={314 - (314 * progress) / 100}
                className="transition-all duration-700"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="heading-5 font-mono-data">{progress}%</span>
              <span className="text-[10px] text-[var(--text-muted)]">
                {scrapeStatus.elapsed_seconds}s elapsed
              </span>
            </div>
          </div>

          <div className="space-y-2 text-xs flex-1">
            <div className="flex items-center gap-2 text-emerald-600 font-semibold">
              <CheckCircle2 className="w-4 h-4" /> Categories ({scrapeStatus.categories_count})
            </div>
            <div className="flex items-center gap-2 text-emerald-600 font-semibold">
              <CheckCircle2 className="w-4 h-4" /> Unique Products ({scrapeStatus.unique_products})
            </div>
            <div className="flex items-center gap-2 text-emerald-600 font-semibold">
              <CheckCircle2 className="w-4 h-4" /> FAQs Extracted ({scrapeStatus.faq_records})
            </div>
            <div className="flex items-center gap-2 text-[var(--text-secondary)]">
              <CheckCircle2 className="w-4 h-4 text-[#FF0033]" /> Policies ({scrapeStatus.policy_documents}) • Centres ({scrapeStatus.service_centers})
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            ['Discovered URLs', scrapeStatus.discovered_pages],
            ['Crawled Pages', scrapeStatus.crawled_pages],
            ['Failed / Blocked', `${scrapeStatus.failed_pages} / ${scrapeStatus.blocked_pages}`],
            ['Variants', scrapeStatus.product_variants],
            ['Images Saved', scrapeStatus.downloaded_images],
            ['Image Failures', scrapeStatus.image_failures],
            ['Knowledge Docs', scrapeStatus.knowledge_records],
            ['Dataset Size', `${sizeMb} MB`],
          ].map(([label, val]) => (
            <div key={String(label)} className="glass-panel rounded-2xl p-3.5">
              <p className="caption-3 text-[var(--text-muted)]">{label}</p>
              <p className="heading-6 font-mono-data mt-1">{String(val)}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Speed Chart + Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="glass-panel rounded-2xl p-5">
          <h2 className="title-3 mb-3">Scraping Speed ({scrapeStatus.speed_pages_per_min} pages/min)</h2>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={speedChart}>
                <XAxis dataKey="t" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Area type="monotone" dataKey="pages" stroke="#FF0033" fill="#FF0033" fillOpacity={0.18} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <h2 className="title-3 mb-3">Recent Crawl Activity</h2>
          <div className="p-3.5 rounded-xl bg-[#101014] text-emerald-400 text-xs font-mono-data h-48 overflow-y-auto space-y-1">
            {scrapeStatus.recent_activity.length > 0 ? (
              scrapeStatus.recent_activity.map((line, i) => <p key={i}>{line}</p>)
            ) : (
              <p className="text-zinc-400">Ready. Click Start Scraping or run the CLI crawl.</p>
            )}
          </div>
        </div>
      </div>

      {/* Coverage Report & Discovered URLs Explorer */}
      <div className="glass-panel rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="title-3">Coverage Report & URL Registry</h2>
            <p className="caption-3 text-[var(--text-muted)]">
              Permitted coverage: {coverage?.permitted_coverage_percent ?? 0}% • Total discovered: {coverage?.total_discovered_urls ?? scrapeStatus.discovered_pages}
            </p>
          </div>
          <select
            value={urlFilter}
            onChange={(e) => setUrlFilter(e.target.value)}
            aria-label="Filter discovered URLs by status"
            className="px-3 py-1.5 rounded-xl bg-[var(--bg-muted)] text-xs font-semibold"
          >
            <option value="all">All Statuses</option>
            <option value="processed">Processed</option>
            <option value="failed">Failed</option>
            <option value="restricted">Restricted</option>
            <option value="skipped_regional_duplicate">Skipped (Regional)</option>
            <option value="irrelevant">Irrelevant</option>
          </select>
        </div>

        <div className="max-h-52 overflow-y-auto rounded-xl border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)] text-xs">
          {urlRows.slice(0, 60).map((r, i) => (
            <div key={i} className="flex items-center justify-between gap-3 px-3 py-2">
              <a href={r.url} target="_blank" rel="noreferrer" className="truncate font-mono-data hover:text-[#FF0033]">
                {r.url}
              </a>
              <span className="px-2 py-0.5 rounded-full bg-[var(--bg-muted)] text-[10px] font-semibold shrink-0">
                {r.status} • {r.type}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Incremental Synchronization Dashboard (Phase 7) */}
      <section className="glass-panel rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <RefreshCw className="w-4 h-4 text-[#FF1744]" />
              <h2 className="title-3">Automatic Incremental Synchronization (APScheduler)</h2>
            </div>
            <p className="caption-3 text-[var(--text-secondary)] mt-0.5">
              Content-hash delta sync — skips BGE-M3 re-embedding on price/stock-only updates and removes obsolete chunks on semantic changes.
            </p>
          </div>
          <span
            className={cn(
              'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold capitalize self-start',
              syncStatus?.scheduler_state === 'scheduled' || syncStatus?.scheduler_state === 'running'
                ? 'bg-emerald-500/15 text-emerald-600'
                : 'bg-amber-500/15 text-amber-600'
            )}
          >
            <Clock className="w-3.5 h-3.5" />
            {syncStatus?.scheduler_state ?? 'inactive (standby)'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={syncBusy}
            onClick={async () => {
              setSyncBusy(true)
              const r = await triggerSyncNow(10)
              if (r?.status) setSyncStatus(r.status)
              setSyncBusy(false)
            }}
            className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF1744] text-white text-xs font-semibold disabled:opacity-50"
          >
            <RefreshCw className={cn('w-3.5 h-3.5', syncBusy && 'animate-spin')} />
            <span>Sync Now (Sample)</span>
          </button>
          <button
            type="button"
            onClick={async () => {
              const r = await resumeAutoSync()
              if (r) setSyncStatus(r)
            }}
            className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Resume Schedule</span>
          </button>
          <button
            type="button"
            onClick={async () => {
              const r = await pauseAutoSync()
              if (r) setSyncStatus(r)
            }}
            className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold"
          >
            <Pause className="w-3.5 h-3.5" />
            <span>Pause</span>
          </button>
          <select
            aria-label="Sync interval"
            value={syncStatus?.interval_minutes ?? 360}
            onChange={async (e) => {
              const r = await updateSyncConfig(Number(e.target.value))
              if (r) setSyncStatus(r)
            }}
            className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-semibold"
          >
            <option value={60}>Every 1 hour</option>
            <option value={360}>Every 6 hours</option>
            <option value={720}>Every 12 hours</option>
            <option value={1440}>Every 24 hours</option>
          </select>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-[var(--bg-muted)]/60">
            <p className="text-[var(--text-muted)]">New Products</p>
            <p className="title-3 font-mono-data">{syncStatus?.new_products ?? 0}</p>
          </div>
          <div className="p-3 rounded-xl bg-[var(--bg-muted)]/60">
            <p className="text-[var(--text-muted)]">Updated Products</p>
            <p className="title-3 font-mono-data">{syncStatus?.updated_products ?? 0}</p>
          </div>
          <div className="p-3 rounded-xl bg-[var(--bg-muted)]/60">
            <p className="text-[var(--text-muted)]">Price Changes</p>
            <p className="title-3 font-mono-data">{syncStatus?.price_changes?.length ?? 0}</p>
          </div>
          <div className="p-3 rounded-xl bg-[var(--bg-muted)]/60">
            <p className="text-[var(--text-muted)]">Stock Changes</p>
            <p className="title-3 font-mono-data">{syncStatus?.stock_changes?.length ?? 0}</p>
          </div>
          <div className="p-3 rounded-xl bg-[var(--bg-muted)]/60">
            <p className="text-[var(--text-muted)]">Pending Embeddings</p>
            <p className="title-3 font-mono-data">{syncStatus?.pending_embeddings ?? 0}</p>
          </div>
          <div className="p-3 rounded-xl bg-[var(--bg-muted)]/60">
            <p className="text-[var(--text-muted)]">Failures</p>
            <p className="title-3 font-mono-data text-[#FF1744]">{syncStatus?.failures ?? 0}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="h-44 rounded-xl border border-[var(--border-subtle)] p-3">
            <p className="caption-2 font-semibold mb-2">Last Sync Delta Breakdown</p>
            <ResponsiveContainer width="100%" height="85%">
              <BarChart
                data={[
                  { name: 'New', value: syncStatus?.new_products ?? 0 },
                  { name: 'Updated', value: syncStatus?.updated_products ?? 0 },
                  { name: 'Price', value: syncStatus?.price_changes?.length ?? 0 },
                  { name: 'Stock', value: syncStatus?.stock_changes?.length ?? 0 },
                  { name: 'Pending Emb', value: syncStatus?.pending_embeddings ?? 0 },
                  { name: 'Failures', value: syncStatus?.failures ?? 0 },
                ]}
              >
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                  {[0, 1, 2, 3, 4, 5].map((idx) => (
                    <Cell key={idx} fill={ADMIN_CHART_SERIES[idx % ADMIN_CHART_SERIES.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="rounded-xl bg-[#101014] text-zinc-300 p-3 font-mono-data text-xs h-44 overflow-y-auto space-y-1">
            <p className="text-white/70">
              Last successful: {syncStatus?.last_successful_sync || 'Not run yet'} · Next:{' '}
              {syncStatus?.next_scheduled_sync || 'Paused / Inactive'}
            </p>
            {(syncStatus?.logs || []).length > 0 ? (
              syncStatus!.logs.slice(-12).map((line: string, i: number) => <p key={i}>{line}</p>)
            ) : (
              <p className="text-zinc-500">Scheduler in standby until Phase 4 embedding completes.</p>
            )}
          </div>
        </div>
      </section>

      {/* Expandable Logs */}
      <div className="glass-panel rounded-2xl p-4">
        <button
          type="button"
          onClick={() => setLogsOpen(!logsOpen)}
          className="cursor-pointer flex items-center justify-between w-full title-4"
        >
          <span>Execution Logs ({logs.length} lines)</span>
          {logsOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
        {logsOpen && (
          <div className="mt-3 p-3 rounded-xl bg-[#101014] text-zinc-300 font-mono-data text-xs max-h-56 overflow-y-auto space-y-1">
            {logs.length > 0 ? (
              logs.slice(-40).map((l, i) => <p key={i}>{l}</p>)
            ) : (
              <p className="text-zinc-500">No logs recorded yet.</p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
