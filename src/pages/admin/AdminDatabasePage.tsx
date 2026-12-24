import { useCallback, useEffect, useState } from 'react'
import {
  Activity,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Database,
  FileCode2,
  HardDrive,
  Layers,
  Play,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Square,
  Table2,
  Zap,
} from 'lucide-react'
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
  evaluateRagRetrieval,
  fetchDatabaseStatus,
  fetchDatabaseTable,
  fetchEmbedStatus,
  fetchRagStats,
  fetchTiDBExports,
  runRagSearch,
  startEmbeddingJob,
  stopEmbeddingJob,
} from '@/services/api'
import { cn, formatINR } from '@/lib/utils'

interface TableSummary {
  name: string
  rows: number
  description: string
}

interface ColumnMeta {
  name: string
  type: string
}

const CHART_COLORS = ['#FF1744', '#38BDF8', '#10B981', '#A78BFA', '#F59E0B', '#2DD4BF', '#F472B6']

function formatBytes(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  let val = bytes
  let idx = 0
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024
    idx++
  }
  return `${val.toFixed(idx === 0 ? 0 : 2)} ${units[idx]}`
}

function formatCellValue(value: unknown): string {
  if (value === null || value === undefined) return '—'
  if (typeof value === 'object') {
    const s = JSON.stringify(value)
    return s.length > 90 ? `${s.slice(0, 90)}…` : s
  }
  const s = String(value)
  return s.length > 90 ? `${s.slice(0, 90)}…` : s
}

export function AdminDatabasePage() {
  const [status, setStatus] = useState<Record<string, any> | null>(null)
  const [ragStats, setRagStats] = useState<Record<string, any> | null>(null)
  const [embedProg, setEmbedProg] = useState<Record<string, any> | null>(null)
  const [loadingStatus, setLoadingStatus] = useState(true)

  // Table Inspector
  const [selectedTable, setSelectedTable] = useState<string>('products')
  const [tableData, setTableData] = useState<{
    columns: ColumnMeta[]
    total: number
    rows: Record<string, any>[]
  }>({ columns: [], total: 0, rows: [] })
  const [loadingTable, setLoadingTable] = useState(false)
  const [searchInput, setSearchInput] = useState('')
  const [activeQuery, setActiveQuery] = useState('')
  const [page, setPage] = useState(0)
  const pageSize = 15
  const [showSchema, setShowSchema] = useState(true)

  // Hybrid Vector Search Playground
  const [vecQuery, setVecQuery] = useState('Best boAt wireless headphones under 1500')
  const [vecMode, setVecMode] = useState<'hybrid' | 'semantic' | 'sql'>('hybrid')
  const [vecRerank, setVecRerank] = useState(true)
  const [vecSource, setVecSource] = useState<string>('all')
  const [vecMaxPrice, setVecMaxPrice] = useState<string>('')
  const [vecResults, setVecResults] = useState<Record<string, any> | null>(null)
  const [searchingVec, setSearchingVec] = useState(false)

  // Evaluation Benchmark
  const [evalResult, setEvalResult] = useState<Record<string, any> | null>(null)
  const [runningEval, setRunningEval] = useState(false)

  // JSONL Export Archive
  const [exportsList, setExportsList] = useState<any[]>([])
  const [selectedExport, setSelectedExport] = useState<any | null>(null)

  const loadAllStatus = useCallback(async (refreshRag = false) => {
    setLoadingStatus(true)
    const [dbData, statsData, progData] = await Promise.all([
      fetchDatabaseStatus(),
      fetchRagStats(refreshRag),
      fetchEmbedStatus(),
    ])
    setStatus(dbData)
    setRagStats(statsData)
    setEmbedProg(progData)
    setLoadingStatus(false)
  }, [])

  const loadTable = useCallback(
    async (tableName: string, q: string, offset: number) => {
      setLoadingTable(true)
      const data = await fetchDatabaseTable(tableName, q, pageSize, offset)
      setTableData(data)
      setLoadingTable(false)
    },
    []
  )

  useEffect(() => {
    loadAllStatus(false)
    fetchTiDBExports().then((rows) => {
      setExportsList(rows)
      if (rows.length > 0) setSelectedExport(rows[0])
    })
  }, [loadAllStatus])

  // Poll live embedding progress while running
  useEffect(() => {
    if (!embedProg || !['loading_model', 'running'].includes(embedProg.state)) return
    const timer = window.setInterval(async () => {
      const prog = await fetchEmbedStatus()
      if (prog) {
        setEmbedProg(prog)
        if (!['loading_model', 'running'].includes(prog.state)) {
          loadAllStatus(true)
        }
      }
    }, 2000)
    return () => window.clearInterval(timer)
  }, [embedProg?.state, loadAllStatus])

  useEffect(() => {
    if (status?.connected) {
      loadTable(selectedTable, activeQuery, page * pageSize)
    }
  }, [status?.connected, selectedTable, activeQuery, page, loadTable])

  const handleSelectTable = (name: string) => {
    setSelectedTable(name)
    setPage(0)
    setSearchInput('')
    setActiveQuery('')
  }

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setPage(0)
    setActiveQuery(searchInput.trim())
  }

  const handleStartEmbedding = async (forceRebuild = false) => {
    const res = await startEmbeddingJob({ batch_size: 32, source_filter: 'all', force_rebuild: forceRebuild })
    if (res?.status) setEmbedProg(res.status)
  }

  const handleStopEmbedding = async () => {
    const res = await stopEmbeddingJob()
    if (res?.status) setEmbedProg(res.status)
  }

  const handleVectorSearch = async (e?: React.FormEvent, overrideQuery?: string) => {
    if (e) e.preventDefault()
    const q = (overrideQuery ?? vecQuery).trim()
    if (!q) return
    if (overrideQuery) setVecQuery(overrideQuery)
    setSearchingVec(true)
    const maxP = vecMaxPrice.trim() ? Number(vecMaxPrice) : null
    const res = await runRagSearch({
      query: q,
      mode: vecMode,
      rerank: vecRerank,
      source_table: vecSource === 'all' ? null : vecSource,
      max_price: maxP && !Number.isNaN(maxP) ? maxP : null,
      limit: 8,
    })
    setVecResults(res)
    setSearchingVec(false)
  }

  const handleRunEval = async () => {
    setRunningEval(true)
    const res = await evaluateRagRetrieval()
    setEvalResult(res)
    setRunningEval(false)
  }

  const tables: TableSummary[] = status?.tables ?? []
  const totalPages = Math.max(1, Math.ceil(tableData.total / pageSize))
  const totalRowsAllTables = tables.reduce((acc, t) => acc + (t.rows ?? 0), 0)
  const isEmbeddingActive = ['loading_model', 'running'].includes(embedProg?.state ?? '')
  const embedTotal = embedProg?.total_chunks || 0
  const embedDone = (embedProg?.processed_chunks || 0) + (embedProg?.skipped_chunks || 0)
  const embedPct = embedTotal > 0 ? Math.min(100, Math.round((embedDone / embedTotal) * 100)) : 0

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="heading-4">TiDB Cloud &amp; BGE-M3 Vector Search</h1>
          <p className="body-6 text-[var(--text-secondary)]">
            Live TiDB Cloud Serverless ({status?.database ?? 'BOAT_RAG'}) with 5 canonical tables and 1024-dim{' '}
            <span className="font-mono-data">BAAI/bge-m3</span> hybrid vector retrieval.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => loadAllStatus(true)}
            disabled={loadingStatus}
            className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--border-subtle)] text-xs font-medium hover:bg-[var(--surface-hover)] transition-colors"
          >
            <RefreshCw className={cn('w-3.5 h-3.5', loadingStatus && 'animate-spin')} />
            Refresh
          </button>
          <span
            className={cn(
              'inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold',
              status?.connected
                ? 'bg-emerald-500/10 text-emerald-500'
                : 'bg-amber-500/10 text-amber-500'
            )}
          >
            <Database className="w-4 h-4" />
            {loadingStatus
              ? 'Checking TiDB…'
              : status?.connected
                ? `Connected • ${status.database}`
                : 'TiDB Cloud: Disconnected'}
          </span>
        </div>
      </div>

      {/* Primary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="glass-panel rounded-2xl p-4">
          <div className="flex items-center justify-between text-[var(--text-muted)]">
            <span className="caption-2">Database &amp; Health</span>
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
          </div>
          <p
            className={cn(
              'heading-5 mt-1',
              status?.connected ? 'text-emerald-500' : 'text-amber-500'
            )}
          >
            {status?.connected ? status.database : 'Not Connected'}
          </p>
          <p className="caption-2 text-[var(--text-secondary)] mt-1">
            TLS verified • {status?.health ?? 'unknown'}
          </p>
        </div>

        <div className="glass-panel rounded-2xl p-4">
          <div className="flex items-center justify-between text-[var(--text-muted)]">
            <span className="caption-2">Query Latency</span>
            <Activity className="w-4 h-4 text-sky-400" />
          </div>
          <p className="heading-5 font-mono-data mt-1">
            {status?.query_latency_ms != null ? `${status.query_latency_ms} ms` : '—'}
          </p>
          <p className="caption-2 text-[var(--text-secondary)] mt-1">
            Live TiDB round-trip
          </p>
        </div>

        <div className="glass-panel rounded-2xl p-4">
          <div className="flex items-center justify-between text-[var(--text-muted)]">
            <span className="caption-2">Database Size</span>
            <HardDrive className="w-4 h-4 text-violet-400" />
          </div>
          <p className="heading-5 font-mono-data mt-1">
            {formatBytes(status?.database_size_bytes)}
          </p>
          <p className="caption-2 text-[var(--text-secondary)] mt-1">
            {totalRowsAllTables.toLocaleString()} total rows (5 tables)
          </p>
        </div>

        <div className="glass-panel rounded-2xl p-4">
          <div className="flex items-center justify-between text-[var(--text-muted)]">
            <span className="caption-2">Vector Compatibility</span>
            <Sparkles className="w-4 h-4 text-sky-400" />
          </div>
          <p
            className={cn(
              'heading-5 mt-1',
              status?.vector_compatible ? 'text-emerald-500' : 'text-amber-500'
            )}
          >
            {status?.vector_compatible ? 'Supported' : 'Unavailable'}
          </p>
          <p className="caption-2 text-[var(--text-secondary)] mt-1 font-mono-data">
            {status?.vector_column_type ?? 'VECTOR(1024)'}
          </p>
        </div>

        <div className="glass-panel rounded-2xl p-4">
          <div className="flex items-center justify-between text-[var(--text-muted)]">
            <span className="caption-2">BGE-M3 Embeddings</span>
            <Layers className="w-4 h-4 text-[#FF1744]" />
          </div>
          <p className="heading-5 font-mono-data mt-1">
            {(ragStats?.total_embeddings ?? status?.embedding_count ?? 0).toLocaleString()}
          </p>
          <p className="caption-2 text-emerald-500 mt-1">
            {ragStats
              ? `${ragStats.products_covered}/${ragStats.products_total} products • ${ragStats.knowledge_covered}/${ragStats.knowledge_total} KB`
              : 'BAAI/bge-m3 (1024-dim)'}
          </p>
        </div>
      </div>

      {/* BGE-M3 Embedding Pipeline & Real Coverage Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Embedding Controls & Live Progress */}
        <div className="lg:col-span-5 glass-panel rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="title-3">BGE-M3 Embedding Pipeline</h2>
              <p className="caption-2 text-[var(--text-secondary)]">
                Resumable 1024-dim vector generation with duplicate prevention
              </p>
            </div>
            <span
              className={cn(
                'px-2.5 py-1 rounded-full text-[11px] font-bold uppercase',
                isEmbeddingActive
                  ? 'bg-sky-500/15 text-sky-400'
                  : (ragStats?.total_embeddings ?? 0) > 0
                    ? 'bg-emerald-500/15 text-emerald-500'
                    : 'bg-amber-500/15 text-amber-500'
              )}
            >
              {embedProg?.state && embedProg.state !== 'idle'
                ? embedProg.state
                : (ragStats?.total_embeddings ?? 0) > 0
                  ? 'indexed'
                  : 'ready'}
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={isEmbeddingActive}
              onClick={() => handleStartEmbedding(false)}
              className="cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FF1744] text-white text-xs font-semibold hover:bg-[#D50032] transition-colors"
            >
              <Play className="w-3.5 h-3.5" />
              {isEmbeddingActive ? 'Embedding Running…' : 'Sync / Resume Embeddings'}
            </button>
            <button
              type="button"
              disabled={!isEmbeddingActive}
              onClick={handleStopEmbedding}
              className="cursor-pointer disabled:opacity-40 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold hover:bg-[var(--surface-hover)]"
            >
              <Square className="w-3.5 h-3.5" /> Stop
            </button>
            <button
              type="button"
              disabled={isEmbeddingActive}
              onClick={() => handleStartEmbedding(true)}
              className="cursor-pointer disabled:opacity-40 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border-subtle)] text-xs font-medium hover:bg-[var(--surface-hover)]"
            >
              Force Rebuild
            </button>
          </div>

          {embedProg && embedProg.total_chunks > 0 && (
            <div className="space-y-2 pt-1">
              <div className="flex justify-between text-xs font-mono-data">
                <span>
                  {embedDone.toLocaleString()} / {embedTotal.toLocaleString()} chunks ({embedPct}%)
                </span>
                <span>{embedProg.chunks_per_sec ?? '—'} chunks/s</span>
              </div>
              <div className="h-2 rounded-full bg-[var(--surface-muted)] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#6757e9] via-[#38BDF8] to-[#00b792] transition-all duration-500"
                  style={{ width: `${embedPct}%` }}
                />
              </div>
              <div className="flex flex-wrap gap-3 text-[11px] text-[var(--text-secondary)] font-mono-data">
                <span>New: {embedProg.processed_chunks}</span>
                <span>Skipped: {embedProg.skipped_chunks}</span>
                <span>Failed: {embedProg.failed_chunks}</span>
                <span>Elapsed: {embedProg.elapsed_seconds}s</span>
                {embedProg.ram_mb != null && <span>RAM: {embedProg.ram_mb} MB</span>}
                {embedProg.eta_minutes != null && <span>ETA: {embedProg.eta_minutes} min</span>}
              </div>
            </div>
          )}

          {/* Retrieval Accuracy Benchmark */}
          <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                Retrieval Accuracy Benchmark (8 Queries)
              </span>
              <button
                type="button"
                disabled={runningEval || (ragStats?.total_embeddings ?? 0) === 0}
                onClick={handleRunEval}
                className="cursor-pointer disabled:opacity-40 px-3 py-1.5 rounded-lg bg-[var(--surface-muted)] hover:bg-[var(--surface-hover)] text-xs font-semibold"
              >
                {runningEval ? 'Evaluating…' : 'Run Evaluation'}
              </button>
            </div>
            {evalResult && (
              <div className="space-y-2 pt-1">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div className="p-2.5 rounded-xl bg-[var(--surface-muted)]">
                    <p className="caption-2 text-[var(--text-muted)]">Hit@5 (Hybrid)</p>
                    <p className="text-sm font-bold font-mono-data text-emerald-500">
                      {evalResult.hit_at_5}%
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[var(--surface-muted)]">
                    <p className="caption-2 text-[var(--text-muted)]">Recall@5</p>
                    <p className="text-sm font-bold font-mono-data text-emerald-500">
                      {evalResult.recall_at_5 ?? '—'}%
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[var(--surface-muted)]">
                    <p className="caption-2 text-[var(--text-muted)]">MRR</p>
                    <p className="text-sm font-bold font-mono-data text-sky-400">
                      {evalResult.mrr}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[var(--surface-muted)]">
                    <p className="caption-2 text-[var(--text-muted)]">Avg Latency</p>
                    <p className="text-sm font-bold font-mono-data">
                      {evalResult.avg_latency_ms} ms
                    </p>
                  </div>
                </div>
                {evalResult.modes && (
                  <div className="grid grid-cols-3 gap-2 text-[11px] font-mono-data">
                    {(['sql', 'semantic', 'hybrid'] as const).map((m) => (
                      <div key={m} className="p-2 rounded-lg bg-[var(--surface-muted)]/70">
                        <span className="uppercase font-bold text-[var(--text-primary)]">{m}</span>
                        <div className="text-[var(--text-secondary)]">
                          Hit {evalResult.modes[m]?.hit_at_5}% · MRR {evalResult.modes[m]?.mrr} · {evalResult.modes[m]?.avg_latency_ms}ms
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Real Vector Distribution Chart */}
        <div className="lg:col-span-7 glass-panel rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="title-3">Vector Chunks by Product Category</h2>
              <p className="caption-2 text-[var(--text-secondary)]">
                Live counts from <span className="font-mono-data">BOAT_RAG.embeddings</span>
              </p>
            </div>
            <span className="caption-2 font-mono-data text-[var(--text-muted)]">
              {ragStats?.knowledge_breakdown?.length ?? 0} KB types indexed
            </span>
          </div>
          <div className="h-64">
            {ragStats?.product_category_breakdown?.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={ragStats.product_category_breakdown.slice(0, 10)}
                  margin={{ top: 8, right: 12, left: 0, bottom: 24 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" vertical={false} />
                  <XAxis
                    dataKey="category"
                    tick={{ fontSize: 10, fill: 'var(--text-secondary)' }}
                    angle={-20}
                    textAnchor="end"
                    interval={0}
                  />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                  <Tooltip />
                  <Bar dataKey="chunks" name="Vector Chunks" radius={[6, 6, 0, 0]}>
                    {ragStats.product_category_breakdown.slice(0, 10).map((_: any, i: number) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-[var(--text-muted)]">
                No product vector chunks indexed yet. Click Sync / Resume Embeddings to generate.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Hybrid Vector Search Playground */}
      <div className="glass-panel rounded-2xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="title-3 flex items-center gap-2">
              <Zap className="w-4 h-4 text-[#FF1744]" />
              TiDB Hybrid Vector Search Playground
            </h2>
            <p className="caption-2 text-[var(--text-secondary)]">
              Test SQL filtering, BGE-M3 <span className="font-mono-data">VEC_COSINE_DISTANCE</span>, hybrid RRF fusion, and reranking.
            </p>
          </div>
          {vecResults?.timings_ms && (
            <div className="flex flex-wrap gap-2 text-[11px] font-mono-data">
              <span className="px-2.5 py-1 rounded-full bg-[var(--surface-muted)]">
                Embed: {vecResults.timings_ms.embed_ms}ms
              </span>
              <span className="px-2.5 py-1 rounded-full bg-[var(--surface-muted)]">
                TiDB Vec: {vecResults.timings_ms.tidb_vector_ms}ms
              </span>
              <span className="px-2.5 py-1 rounded-full bg-[var(--surface-muted)]">
                SQL: {vecResults.timings_ms.sql_ms}ms
              </span>
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-500 font-bold">
                Total: {vecResults.timings_ms.total_ms}ms
              </span>
            </div>
          )}
        </div>

        <form onSubmit={(e) => handleVectorSearch(e)} className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          <div className="md:col-span-5 relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={vecQuery}
              onChange={(e) => setVecQuery(e.target.value)}
              placeholder="Ask a product or support question..."
              className="w-full pl-8 pr-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] text-xs focus:outline-none focus:border-[#FF1744]"
            />
          </div>
          <select
            value={vecMode}
            onChange={(e) => setVecMode(e.target.value as 'hybrid' | 'semantic' | 'sql')}
            className="md:col-span-2 px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] text-xs"
          >
            <option value="hybrid">Hybrid (Vector + SQL)</option>
            <option value="semantic">Semantic Vector Only</option>
            <option value="sql">SQL Keyword Only</option>
          </select>
          <select
            value={vecSource}
            onChange={(e) => setVecSource(e.target.value)}
            className="md:col-span-2 px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] text-xs"
          >
            <option value="all">All Sources</option>
            <option value="products">Products Only</option>
            <option value="knowledge">Knowledge Base Only</option>
          </select>
          <input
            type="number"
            value={vecMaxPrice}
            onChange={(e) => setVecMaxPrice(e.target.value)}
            placeholder="Max ₹"
            className="md:col-span-1 px-2.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] text-xs"
          />
          <button
            type="submit"
            disabled={searchingVec}
            className="md:col-span-2 cursor-pointer px-4 py-2 rounded-xl bg-[#FF1744] text-white text-xs font-semibold hover:bg-[#D50032] transition-colors"
          >
            {searchingVec ? 'Searching…' : 'Run Search'}
          </button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {[
              'Best boAt wireless headphones under 1500',
              'Earbuds with active noise cancellation ANC',
              'How do I claim my boAt warranty?',
              'Authorized boAt service centre',
            ].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => handleVectorSearch(undefined, preset)}
                className="cursor-pointer px-2.5 py-1 rounded-full bg-[var(--surface-muted)] hover:bg-[#FF1744]/10 hover:text-[#FF1744] text-[11px] transition-colors"
              >
                {preset}
              </button>
            ))}
          </div>
          <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={vecRerank}
              onChange={(e) => setVecRerank(e.target.checked)}
              className="accent-[#FF1744]"
            />
            Enable Cross-Signal Reranker
          </label>
        </div>

        {vecResults && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
            {vecResults.results?.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] col-span-2">No matching records found.</p>
            ) : (
              vecResults.results?.map((item: any, idx: number) => (
                <div
                  key={`${item.embedding_id}-${idx}`}
                  className="p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#FF1744]/10 text-[#FF1744]">
                          {item.source_table}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-mono-data bg-[var(--surface-muted)]">
                          {item.matched_via}
                        </span>
                        {item.category && (
                          <span className="text-[11px] text-[var(--text-muted)]">{item.category}</span>
                        )}
                      </div>
                      <h3 className="text-xs font-bold mt-1">{item.title}</h3>
                    </div>
                    <div className="text-right font-mono-data text-[11px] shrink-0">
                      <div className="text-emerald-500 font-bold">
                        Score: {(item.rerank_score ?? item.semantic_score ?? 0).toFixed(3)}
                      </div>
                      <div className="text-[var(--text-muted)]">
                        Cos: {(item.semantic_score ?? 0).toFixed(3)}
                      </div>
                    </div>
                  </div>
                  {item.price != null && (
                    <div className="text-xs font-mono-data font-semibold">
                      {formatINR(item.price)}
                      {item.rating ? ` • ★ ${item.rating}` : ''}
                      {item.in_stock != null ? (item.in_stock ? ' • In Stock' : ' • Out of Stock') : ''}
                    </div>
                  )}
                  <p className="text-[11px] text-[var(--text-secondary)] line-clamp-3">
                    {item.chunk_text}
                  </p>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Interactive 5-Table Cards */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="title-3">BOAT_RAG Schema Tables ({tables.length})</h2>
          <span className="caption-2 text-[var(--text-muted)]">
            Click any table card to inspect schema &amp; live records
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {tables.map((tbl) => {
            const active = selectedTable === tbl.name
            return (
              <button
                key={tbl.name}
                type="button"
                onClick={() => handleSelectTable(tbl.name)}
                className={cn(
                  'cursor-pointer text-left glass-panel rounded-2xl p-4 border transition-all',
                  active
                    ? 'border-[#FF1744] bg-[#FF1744]/5 ring-1 ring-[#FF1744]/40'
                    : 'border-[var(--border-subtle)] hover:border-[#FF1744]/50'
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-mono-data text-xs font-bold">
                    <Table2
                      className={cn(
                        'w-3.5 h-3.5',
                        active ? 'text-[#FF1744]' : 'text-[var(--text-muted)]'
                      )}
                    />
                    {tbl.name}
                  </span>
                  <span className="font-mono-data text-xs font-bold px-2 py-0.5 rounded-full bg-[var(--surface-muted)]">
                    {tbl.rows.toLocaleString()}
                  </span>
                </div>
                <p className="caption-2 text-[var(--text-secondary)] mt-2 line-clamp-2">
                  {tbl.description}
                </p>
              </button>
            )
          })}
        </div>
      </div>

      {/* Table Inspector */}
      <div className="glass-panel rounded-2xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="title-3 font-mono-data">{selectedTable}</h2>
              <span className="caption-2 px-2 py-0.5 rounded-full bg-[var(--surface-muted)] font-mono-data">
                {tableData.total.toLocaleString()} matching rows
              </span>
            </div>
            <p className="caption-2 text-[var(--text-secondary)] mt-0.5">
              {tableData.columns.length} columns • Live TiDB SQL query
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder={`Search ${selectedTable}…`}
                  className="pl-8 pr-3 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] text-xs focus:outline-none focus:border-[#FF1744] w-52 sm:w-64"
                />
              </div>
              <button
                type="submit"
                className="cursor-pointer px-3 py-1.5 rounded-xl bg-[#FF1744] text-white text-xs font-semibold hover:bg-[#D50032] transition-colors"
              >
                Search
              </button>
              {activeQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('')
                    setActiveQuery('')
                    setPage(0)
                  }}
                  className="cursor-pointer px-2.5 py-1.5 rounded-xl border border-[var(--border-subtle)] text-xs hover:bg-[var(--surface-hover)]"
                >
                  Clear
                </button>
              )}
            </form>

            <button
              type="button"
              onClick={() => setShowSchema((s) => !s)}
              className="cursor-pointer px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] text-xs font-medium hover:bg-[var(--surface-hover)]"
            >
              {showSchema ? 'Hide Columns' : 'Show Columns'}
            </button>
          </div>
        </div>

        {showSchema && tableData.columns.length > 0 && (
          <div className="flex flex-wrap gap-2 p-3 rounded-xl bg-[var(--surface-muted)]/60 border border-[var(--border-subtle)]">
            {tableData.columns.map((col) => (
              <span
                key={col.name}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[11px] font-mono-data"
              >
                <span className="font-semibold text-[var(--text-primary)]">{col.name}</span>
                <span className="text-[var(--text-muted)]">{col.type}</span>
              </span>
            ))}
          </div>
        )}

        <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)]">
          {loadingTable ? (
            <div className="p-8 text-center text-xs text-[var(--text-muted)]">
              Querying TiDB table <span className="font-mono-data">{selectedTable}</span>…
            </div>
          ) : tableData.rows.length === 0 ? (
            <div className="p-8 text-center text-xs text-[var(--text-muted)]">
              No matching rows found in this table.
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[var(--surface-muted)] border-b border-[var(--border-subtle)]">
                  {tableData.columns.map((col) => (
                    <th
                      key={col.name}
                      className="px-3 py-2.5 font-mono-data font-semibold text-[var(--text-secondary)] whitespace-nowrap"
                    >
                      {col.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {tableData.rows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-[var(--surface-hover)]/60 transition-colors">
                    {tableData.columns.map((col) => (
                      <td
                        key={col.name}
                        className="px-3 py-2 font-mono-data text-[11px] text-[var(--text-primary)] max-w-[260px] truncate"
                        title={
                          typeof row[col.name] === 'object'
                            ? JSON.stringify(row[col.name])
                            : String(row[col.name] ?? '')
                        }
                      >
                        {formatCellValue(row[col.name])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
          <span>
            Page {page + 1} of {totalPages} ({tableData.total.toLocaleString()} records)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page === 0 || loadingTable}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--surface-hover)]"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Prev
            </button>
            <button
              type="button"
              disabled={page + 1 >= totalPages || loadingTable}
              onClick={() => setPage((p) => p + 1)}
              className="cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--surface-hover)]"
            >
              Next <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Phase 2 Archive Reference */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 glass-panel rounded-2xl p-5 space-y-3">
          <h2 className="title-3">Migration Source Archive (scraped_data/exports/)</h2>
          <div className="space-y-2">
            {exportsList.map((exp) => (
              <button
                key={exp.file}
                type="button"
                onClick={() => setSelectedExport(exp)}
                className={cn(
                  'cursor-pointer w-full flex items-center justify-between p-3 rounded-xl border text-left text-xs transition-colors',
                  selectedExport?.file === exp.file
                    ? 'border-[#FF1744] bg-[#FF1744]/5'
                    : 'border-[var(--border-subtle)] hover:bg-[var(--surface-hover)]'
                )}
              >
                <span className="flex items-center gap-2 font-mono-data font-medium">
                  <FileCode2 className="w-4 h-4 text-[#FF1744]" />
                  {exp.file}
                </span>
                <span className="font-mono-data text-[var(--text-muted)]">
                  {exp.records} rows • {exp.size_kb} KB
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 glass-panel rounded-2xl p-5 space-y-3">
          <h2 className="title-3">
            JSONL Source Preview {selectedExport ? `— ${selectedExport.file}` : ''}
          </h2>
          {selectedExport ? (
            <pre className="p-3 rounded-xl bg-[var(--surface-muted)] text-[11px] font-mono-data overflow-x-auto max-h-64">
              {JSON.stringify(selectedExport.preview, null, 2)}
            </pre>
          ) : (
            <p className="body-6 text-[var(--text-muted)]">Select an export file to inspect.</p>
          )}
        </div>
      </div>
    </div>
  )
}
