import React, { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  Activity,
  Calendar,
  Clock,
  Cpu,
  Database,
  FileText,
  Globe,
  Image as ImageIcon,
  Maximize2,
  Package,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react'
import { useCatalogData } from '@/hooks/useCatalogData'
import {
  knowledgeGaps,
  fetchCoverageReport,
  fetchDatabaseStatus,
  fetchRagStats,
  fetchScrapeStatus,
  type BackendScrapeStatus,
} from '@/services/api'
import { AnimatedCounter, FlowingRedWave } from '@/components/ui/MotionPrimitives'
import { cn, formatINR } from '@/lib/utils'

const SUB_TABS = ['Overview', 'Product Analytics', 'Crawl & Media', 'System Health'] as const

const CHART_PALETTE = [
  '#FF1744',
  '#38BDF8',
  '#10B981',
  '#A78BFA',
  '#F59E0B',
  '#2DD4BF',
  '#F472B6',
]

const KPI_ICONS = {
  products: Package,
  scraped: Globe,
  vectors: ImageIcon,
  conversations: FileText,
  gemini: Sparkles,
  tidb: Database,
  latency: Clock,
  success: Activity,
} as const

function ChartCard({
  title,
  subtitle,
  onExpand,
  className,
  children,
}: {
  title: string
  subtitle?: string
  onExpand?: () => void
  className?: string
  children: React.ReactNode
}) {
  return (
    <div className={cn('glass-panel rounded-2xl p-5 flex flex-col justify-between', className)}>
      <div className="flex items-start justify-between gap-2 mb-3">
        <div>
          <h2 className="title-3 text-[var(--text-primary)]">{title}</h2>
          {subtitle && <p className="caption-3 text-[var(--text-secondary)]">{subtitle}</p>}
        </div>
        {onExpand && (
          <button
            type="button"
            onClick={onExpand}
            aria-label={`Expand ${title}`}
            className="cursor-pointer p-1.5 rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[#FF1744] hover:border-[#FF1744]/40 transition-colors"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
      {children}
    </div>
  )
}

export function AdminOverviewPage() {
  const [support,setSupport]=useState<Awaited<ReturnType<typeof knowledgeGaps>>>()
  useEffect(()=>{knowledgeGaps().then(setSupport).catch(()=>{})},[])
  const gaps=support?.items || []
  const open=gaps.filter(g=>g.status==='open')

  const [activeTab, setActiveTab] = useState<(typeof SUB_TABS)[number]>('Overview')
  const [snapshotFilter, setSnapshotFilter] = useState<'latest' | '24h' | 'all'>('latest')
  const [expandedChart, setExpandedChart] = useState<{ title: string; content: React.ReactNode } | null>(null)
  const navigate = useNavigate()
  const { products: allProducts, isLive: catalogLive, isLoading: catalogLoading } = useCatalogData()
  const [liveStatus, setLiveStatus] = useState<BackendScrapeStatus | null>(null)
  const [coverage, setCoverage] = useState<Record<string, any> | null>(null)
  const [dbStatus, setDbStatus] = useState<Record<string, any> | null>(null)
  const [ragStats, setRagStats] = useState<Record<string, any> | null>(null)
  const [apiLatencyMs, setApiLatencyMs] = useState<number | null>(null)

  useEffect(() => {
    const t0 = performance.now()
    Promise.all([
      fetchScrapeStatus(),
      fetchCoverageReport(),
      fetchDatabaseStatus(),
      fetchRagStats(),
    ]).then(([st, cov, db, rag]) => {
      setApiLatencyMs(Math.round(performance.now() - t0))
      if (st) setLiveStatus(st)
      if (cov) setCoverage(cov)
      if (db) setDbStatus(db)
      if (rag) setRagStats(rag)
    })
  }, [])

  const categoryStats = useMemo(() => {
    const map: Record<
      string,
      { category: string; count: number; variants: number; inStock: number; outStock: number }
    > = {}
    for (const p of allProducts) {
      if (!map[p.category]) {
        map[p.category] = { category: p.category, count: 0, variants: 0, inStock: 0, outStock: 0 }
      }
      map[p.category].count += 1
      map[p.category].variants += p.variants?.length ?? 1
      if (p.stock_status === 'Out of Stock') map[p.category].outStock += 1
      else map[p.category].inStock += 1
    }
    return Object.values(map)
      .sort((a, b) => b.count - a.count)
      .map((item, idx) => ({ ...item, color: CHART_PALETTE[idx % CHART_PALETTE.length] }))
  }, [allProducts])

  const inventoryDonut = useMemo(() => {
    let inStock = 0
    let outStock = 0
    let unknown = 0
    for (const p of allProducts) {
      if (p.stock_status === 'In Stock') inStock++
      else if (p.stock_status === 'Out of Stock') outStock++
      else unknown++
    }
    return [
      { name: 'In Stock', value: inStock, color: '#10B981', filter: 'In Stock' },
      { name: 'Out of Stock', value: outStock, color: '#FF1744', filter: 'Out of Stock' },
      ...(unknown > 0 ? [{ name: 'Unknown', value: unknown, color: '#94A3B8', filter: 'All' }] : []),
    ]
  }, [allProducts])

  const priceDistribution = useMemo(() => {
    const buckets = [
      { range: 'Under ₹1K', count: 0, min: 0, max: 999, color: '#38BDF8' },
      { range: '₹1K–₹2.5K', count: 0, min: 1000, max: 2499, color: '#10B981' },
      { range: '₹2.5K–₹5K', count: 0, min: 2500, max: 4999, color: '#A78BFA' },
      { range: '₹5K–₹10K', count: 0, min: 5000, max: 9999, color: '#F59E0B' },
      { range: '₹10K+', count: 0, min: 10000, max: 999999, color: '#FF1744' },
    ]
    for (const p of allProducts) {
      const b = buckets.find((x) => p.price >= x.min && p.price <= x.max)
      if (b) b.count += 1
    }
    return buckets
  }, [allProducts])

  const kbDonut = useMemo(
    () => [
      { name: 'FAQs', value: liveStatus?.faq_records ?? 0, color: '#FF1744' },
      { name: 'Customer Care', value: liveStatus?.customer_care_records ?? 0, color: '#38BDF8' },
      { name: 'Policies', value: liveStatus?.policy_documents ?? 0, color: '#A78BFA' },
      { name: 'PDF Manuals', value: liveStatus?.downloaded_documents ?? 0, color: '#F59E0B' },
      { name: 'Service Centres', value: liveStatus?.service_centers ?? 0, color: '#10B981' },
    ],
    [liveStatus]
  )

  const completenessMatrix = useMemo(() => {
    const total = Math.max(1, allProducts.length)
    const countPrice = allProducts.filter((p) => p.price > 0).length
    const countImg = allProducts.filter((p) => Boolean(p.image_url)).length
    const countDesc = allProducts.filter((p) => (p.description || '').trim().length > 0).length
    const countRating = allProducts.filter((p) => p.rating > 0).length
    const countSpecs = allProducts.filter(
      (p) => Object.keys(p.raw_specifications || {}).length > 0
    ).length
    return [
      { field: 'Prices', count: countPrice, pct: Math.round((countPrice / total) * 100), color: '#10B981' },
      { field: 'Images', count: countImg, pct: Math.round((countImg / total) * 100), color: '#38BDF8' },
      { field: 'Specifications', count: countSpecs, pct: Math.round((countSpecs / total) * 100), color: '#A78BFA' },
      { field: 'Descriptions', count: countDesc, pct: Math.round((countDesc / total) * 100), color: '#F59E0B' },
      { field: 'Ratings', count: countRating, pct: Math.round((countRating / total) * 100), color: '#F472B6' },
    ]
  }, [allProducts])

  const mediaSuccessData = useMemo(
    () => [
      { name: 'Downloaded', value: liveStatus?.downloaded_images ?? 0, color: '#10B981' },
      { name: 'Failed', value: liveStatus?.image_failures ?? 0, color: '#FF1744' },
    ],
    [liveStatus]
  )

  const crawlBreakdownData = useMemo(() => {
    const bd = coverage?.url_status_breakdown || {}
    return [
      { status: 'Processed', count: bd.processed ?? liveStatus?.crawled_pages ?? 0, color: '#10B981' },
      { status: 'Skipped', count: bd.skipped ?? 0, color: '#38BDF8' },
      { status: 'Regional Dupes', count: bd.skipped_regional_duplicate ?? 0, color: '#A78BFA' },
      { status: 'Failed (404)', count: bd.failed ?? liveStatus?.failed_pages ?? 0, color: '#FF1744' },
    ]
  }, [coverage, liveStatus])

  const kpiCards = [
    {
      id: 'products',
      label: 'Total Products',
      numValue: liveStatus?.unique_products || allProducts.length,
      trend: `${liveStatus?.product_variants ?? 0} variants • ${categoryStats.length} categories`,
      to: '/admin/catalog',
    },
    {
      id: 'scraped',
      label: 'Scraped Pages',
      numValue: liveStatus?.crawled_pages ?? 0,
      trend: `${liveStatus?.discovered_pages ?? 0} discovered URLs`,
      to: '/admin/scraping',
    },
    {
      id: 'vectors',
      label: 'Downloaded Images',
      numValue: liveStatus?.downloaded_images ?? 0,
      trend: `${liveStatus?.image_failures ?? 0} failures`,
      to: '/admin/catalog?tab=media',
    },
    {
      id: 'conversations',
      label: 'Knowledge Documents',
      numValue: liveStatus?.knowledge_records ?? 0,
      trend: `${liveStatus?.faq_records ?? 0} FAQs • ${liveStatus?.service_centers ?? 0} centres`,
      to: '/admin/knowledge-base',
    },
    {
      id: 'gemini',
      label: 'Gemini API',
      statusText: 'Not Configured',
      statusTone: 'amber',
      trend: 'Phase 3 integration pending',
      to: '/admin/integrations',
    },
    {
      id: 'tidb',
      label: 'TiDB Cloud',
      statusText: dbStatus?.connected ? `Connected • ${dbStatus.database}` : 'Not Connected',
      statusTone: dbStatus?.connected ? 'emerald' : 'amber',
      trend: dbStatus?.connected
        ? `${dbStatus.tables?.length ?? 5} tables • ${dbStatus.query_latency_ms ?? '-'} ms`
        : 'Phase 3 integration pending',
      to: '/admin/database',
    },
    {
      id: 'latency',
      label: 'API Latency',
      statusText: apiLatencyMs !== null ? `${apiLatencyMs}ms (API)` : 'Not Measured',
      statusTone: apiLatencyMs !== null ? 'green' : 'muted',
      trend: 'AI latency: Not Measured',
      to: '/admin/scraping',
    },
    {
      id: 'success',
      label: 'Agent Success Rate',
      statusText: 'Not Measured',
      statusTone: 'muted',
      trend: 'Pending LangGraph evaluation',
      to: '/admin/agents',
    },
  ]

  const CategoryBarChart = (height = 430) => (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={categoryStats} layout="vertical" margin={{ left: 6, right: 18 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" horizontal={false} />
          <XAxis type="number" tick={{ fontSize: 12, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} />
          <YAxis
            dataKey="category"
            type="category"
            width={155}
            tick={{ fontSize: 12, fill: 'var(--text-primary)' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              borderRadius: '12px',
              color: 'var(--text-primary)',
            }}
          />
          <Bar
            dataKey="count"
            name="Products"
            minPointSize={6}
            radius={[0, 6, 6, 0]}
            className="cursor-pointer"
            onClick={(d: any) => {
              const cat = d?.category || d?.payload?.category
              if (cat) navigate(`/admin/catalog?category=${encodeURIComponent(cat)}`)
            }}
          >
            {categoryStats.map((d) => (
              <Cell key={d.category} fill={d.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )

  const coveragePct = Math.round(coverage?.permitted_coverage_percent ?? 0)

  return (
    <div className="space-y-5">
      <section className="glass-panel rounded-3xl p-5"><h2 className="heading-4">Support requests</h2>
        {support ? <><p>{open.length} open questions · {gaps.length ? Math.round(100*gaps.filter(g=>g.status==='resolved').length/gaps.length)+'%' : '—'} resolved · {open.reduce((sum,g)=>sum+g.pending,0)} pending email requests</p>
        {!!open.length && <ResponsiveContainer width="100%" height={160}><BarChart data={[...open].sort((a,b)=>b.frequency-a.frequency).slice(0,5)}><XAxis dataKey="category"/><Tooltip labelFormatter={(_,items)=>items[0]?.payload?.missing}/><Bar dataKey="frequency" fill="#bd092c"/></BarChart></ResponsiveContainer>}
        <Link to="/admin/knowledge-base">Review knowledge gaps →</Link></> : <p>Support statistics unavailable.</p>}</section>
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 md:p-6">
        <FlowingRedWave className="absolute right-0 top-0 w-2/3 h-full opacity-20" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="heading-4">Operations overview</h1>
              <span className="px-2.5 py-0.5 rounded-full bg-[#10B981]/15 text-[#10B981] text-xs font-bold">
                {catalogLoading?'Loading catalog':catalogLive?'Catalog connected':'Sample catalog'}
              </span>
            </div>
            <p className="caption-2 text-[var(--text-secondary)] mt-0.5">
              Catalog, media and knowledge coverage across {categoryStats.length} categories
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-xs">
              <Calendar className="w-3.5 h-3.5 text-[#FF1744]" />
              <select
                value={snapshotFilter}
                onChange={(e) => setSnapshotFilter(e.target.value as typeof snapshotFilter)}
                aria-label="Filter snapshot"
                className="bg-transparent font-semibold focus:outline-none"
              >
                <option value="latest">Latest Crawl</option>
                <option value="24h">Last 24 Hours</option>
                <option value="all">All Recorded</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {SUB_TABS.map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={cn(
                    'relative cursor-pointer px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors',
                    activeTab === tab
                      ? 'text-white'
                      : 'bg-[var(--bg-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  )}
                >
                  {activeTab === tab && (
                    <motion.span
                      layoutId="admin-overview-subtab"
                      className="absolute inset-0 rounded-full bg-gradient-to-r from-[#FF1744] to-[#C90024] -z-0"
                      transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                    />
                  )}
                  <span className="relative z-10">{tab}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 8 Interactive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {kpiCards.map((kpi) => {
          const Icon = KPI_ICONS[kpi.id as keyof typeof KPI_ICONS] ?? Cpu
          return (
            <button
              key={kpi.id}
              type="button"
              onClick={() => navigate(kpi.to)}
              className="cursor-pointer text-left glass-panel rounded-2xl p-4 flex items-center justify-between hover:border-[#FF1744]/50 hover:-translate-y-0.5 transition-all"
            >
              <div className="space-y-1 min-w-0">
                <p className="caption-2 text-[var(--text-secondary)]">{kpi.label}</p>
                <div className="heading-5">
                  {kpi.statusText ? (
                    <span
                      className={cn(
                        'inline-flex items-center gap-1.5 text-base font-bold',
                        kpi.statusTone === 'green'
                          ? 'text-[#10B981]'
                          : kpi.statusTone === 'amber'
                          ? 'text-[#F59E0B]'
                          : 'text-[var(--text-secondary)]'
                      )}
                    >
                      {kpi.statusText}
                    </span>
                  ) : (
                    <AnimatedCounter value={kpi.numValue ?? 0} />
                  )}
                </div>
                <p className="caption-3 text-[var(--text-secondary)] font-medium truncate">
                  {kpi.trend}
                </p>
              </div>
              <div className="p-3 rounded-2xl bg-[#FF1744]/12 text-[#FF1744] shrink-0">
                <Icon className="w-5 h-5" />
              </div>
            </button>
          )
        })}
      </div>

      {/* Animated Tabbed Analytics */}
      <AnimatePresence mode="wait">
        {activeTab === 'Overview' && (
          <motion.div
            key="tab-overview"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-5"
          >
            {/* Left 6 cols: All 16 Categories Horizontal Bar Chart */}
            <ChartCard
              title="Category Distribution (All 16 Categories)"
              subtitle="Click any bar to open matching products"
              onExpand={() =>
                setExpandedChart({
                  title: 'Category Distribution (All 16 Categories)',
                  content: CategoryBarChart(520),
                })
              }
              className="lg:col-span-6"
            >
              {CategoryBarChart(430)}
            </ChartCard>

            {/* Right 6 cols: Inventory Donut + Knowledge Base Donut + Price Histogram + Recent */}
            <div className="lg:col-span-6 grid grid-cols-1 md:grid-cols-2 gap-5">
              <ChartCard title="Inventory Availability" subtitle="Click slice to filter stock">
                <div className="flex items-center gap-3">
                  <div className="relative w-28 h-28 shrink-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={inventoryDonut}
                          innerRadius={34}
                          outerRadius={48}
                          dataKey="value"
                          stroke="none"
                          onClick={(d: any) => {
                            if (d?.filter) navigate(`/admin/catalog?stock=${encodeURIComponent(d.filter)}`)
                          }}
                          className="cursor-pointer"
                        >
                          {inventoryDonut.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span className="title-4 font-mono-data">{allProducts.length}</span>
                      <span className="text-[10px] text-[var(--text-secondary)]">SKUs</span>
                    </div>
                  </div>
                  <div className="flex-1 space-y-1.5 text-xs">
                    {inventoryDonut.map((item) => (
                      <button
                        key={item.name}
                        type="button"
                        onClick={() => navigate(`/admin/catalog?stock=${encodeURIComponent(item.filter)}`)}
                        className="cursor-pointer w-full flex items-center justify-between p-1.5 rounded-lg hover:bg-[var(--bg-muted)]"
                      >
                        <span className="flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                          {item.name}
                        </span>
                        <span className="font-mono-data font-bold">{item.value}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </ChartCard>

              <ChartCard title="Knowledge Base Breakdown" subtitle="Click to open Knowledge Explorer">
                <div className="flex items-center gap-3">
                  <div className="relative w-28 h-28 shrink-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={kbDonut}
                          innerRadius={34}
                          outerRadius={48}
                          dataKey="value"
                          stroke="none"
                          onClick={() => navigate('/admin/knowledge-base')}
                          className="cursor-pointer"
                        >
                          {kbDonut.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex-1 space-y-1 text-xs">
                    {kbDonut.map((kb) => (
                      <button
                        key={kb.name}
                        type="button"
                        onClick={() => navigate('/admin/knowledge-base')}
                        className="cursor-pointer w-full flex items-center justify-between hover:text-[#FF1744]"
                      >
                        <span className="flex items-center gap-1.5 truncate">
                          <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: kb.color }} />
                          {kb.name}
                        </span>
                        <span className="font-mono-data font-bold">{kb.value}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </ChartCard>

              <ChartCard title="Price Distribution" subtitle="INR catalog buckets" className="md:col-span-2">
                <div className="h-44">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={priceDistribution}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" vertical={false} />
                      <XAxis dataKey="range" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} />
                      <Tooltip />
                      <Bar
                        dataKey="count"
                        name="Products"
                        minPointSize={4}
                        radius={[6, 6, 0, 0]}
                        className="cursor-pointer"
                        onClick={() => navigate('/admin/catalog')}
                      >
                        {priceDistribution.map((b) => (
                          <Cell key={b.range} fill={b.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </ChartCard>

              <ChartCard title="Recent Scraped Products" className="md:col-span-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {allProducts.slice(0, 4).map((p) => (
                    <Link
                      key={p.product_id}
                      to={`/product/${p.product_id}`}
                      className="flex items-center justify-between p-2 rounded-xl bg-[var(--bg-muted)]/60 hover:border-[#FF1744]/40 border border-transparent text-xs transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={p.image_url}
                          alt={p.name}
                          className="w-9 h-9 rounded-lg object-contain bg-white p-0.5 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold truncate">{p.name}</p>
                          <p className="text-[10px] text-[var(--text-secondary)]">
                            {p.category} • {p.variants?.length ?? 1} variants
                          </p>
                        </div>
                      </div>
                      <span className="font-mono-data font-bold text-[#FF1744] shrink-0 ml-2">
                        {formatINR(p.price)}
                      </span>
                    </Link>
                  ))}
                </div>
              </ChartCard>
            </div>
          </motion.div>
        )}

        {activeTab === 'Product Analytics' && (
          <motion.div
            key="tab-product"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-5"
          >
            <ChartCard
              title="Products vs Variants by Category"
              subtitle="Grouped comparison across top categories"
              className="lg:col-span-7"
            >
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryStats.slice(0, 10)}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" vertical={false} />
                    <XAxis dataKey="category" tick={{ fontSize: 10, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="count" name="Products" fill="#38BDF8" minPointSize={4} radius={[4, 4, 0, 0]} />
                    <Bar dataKey="variants" name="Variants" fill="#A78BFA" minPointSize={4} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard
              title="Category-Wise Stock Availability"
              subtitle="In Stock vs Out of Stock"
              className="lg:col-span-5"
            >
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryStats.slice(0, 8)}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" vertical={false} />
                    <XAxis dataKey="category" tick={{ fontSize: 10, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="inStock" name="In Stock" stackId="a" fill="#10B981" />
                    <Bar dataKey="outStock" name="Out of Stock" stackId="a" fill="#FF1744" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            {/* Data Completeness Heatmap */}
            <ChartCard
              title="Data Completeness Heatmap"
              subtitle="Validated field coverage across all scraped products"
              className="lg:col-span-7"
            >
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {completenessMatrix.map((item) => (
                  <div
                    key={item.field}
                    className="rounded-2xl p-3.5 border border-[var(--border-subtle)] flex flex-col justify-between"
                    style={{
                      background: `linear-gradient(135deg, ${item.color}22 0%, transparent 100%)`,
                    }}
                  >
                    <span className="caption-2 text-[var(--text-secondary)]">{item.field}</span>
                    <span className="heading-5 font-mono-data mt-1" style={{ color: item.color }}>
                      {item.pct}%
                    </span>
                    <span className="text-[11px] text-[var(--text-secondary)]">
                      {item.count} / {allProducts.length}
                    </span>
                  </div>
                ))}
              </div>
            </ChartCard>

            <ChartCard
              title="Price History & Update Trends"
              subtitle="Historical snapshots"
              className="lg:col-span-5"
            >
              <div className="p-4 rounded-2xl bg-[var(--bg-muted)]/70 border border-[var(--border-subtle)] text-xs space-y-1.5">
                <p className="font-bold text-[#F59E0B]">Insufficient Historical Snapshots</p>
                <p className="text-[var(--text-secondary)]">
                  Only the initial Phase 2 full crawl snapshot is recorded. Multi-day price change and product update line charts will populate automatically after scheduled incremental crawls.
                </p>
              </div>
            </ChartCard>
          </motion.div>
        )}

        {activeTab === 'Crawl & Media' && (
          <motion.div
            key="tab-crawl"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-5"
          >
            <ChartCard
              title="Crawl Coverage Radial Progress"
              subtitle="Permitted official URLs"
              className="lg:col-span-4"
            >
              <div className="flex items-center gap-5">
                <div className="relative w-32 h-32 shrink-0">
                  <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                    <circle cx="60" cy="60" r="50" stroke="var(--border-subtle)" strokeWidth="10" fill="none" />
                    <circle
                      cx="60"
                      cy="60"
                      r="50"
                      stroke="#10B981"
                      strokeWidth="10"
                      strokeLinecap="round"
                      fill="none"
                      strokeDasharray={314}
                      strokeDashoffset={314 - (314 * coveragePct) / 100}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="heading-5 font-mono-data">{coveragePct}%</span>
                    <span className="text-[10px] text-[var(--text-secondary)]">Permitted</span>
                  </div>
                </div>
                <div className="text-xs space-y-1.5">
                  <p>Speed: <strong>{liveStatus?.speed_pages_per_min ?? 0} pages/min</strong></p>
                  <p>Duration: <strong>{liveStatus?.elapsed_seconds ?? 0}s</strong></p>
                  <p>Size: <strong>{((liveStatus?.dataset_size_bytes ?? 0) / (1024 * 1024)).toFixed(1)} MB</strong></p>
                </div>
              </div>
            </ChartCard>

            <ChartCard
              title="URL Processing Breakdown"
              subtitle="Reconciled across all discovered URLs"
              className="lg:col-span-5"
            >
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={crawlBreakdownData}>
                    <XAxis dataKey="status" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} />
                    <Tooltip />
                    <Bar dataKey="count" minPointSize={4} radius={[6, 6, 0, 0]}>
                      {crawlBreakdownData.map((d) => (
                        <Cell key={d.status} fill={d.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard title="Media Download Success" subtitle="Pillow + SHA-256 verified" className="lg:col-span-3">
              <div className="space-y-3 text-xs">
                {mediaSuccessData.map((m) => (
                  <div key={m.name} className="p-3 rounded-xl bg-[var(--bg-muted)]/70 flex justify-between items-center">
                    <span className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: m.color }} />
                      {m.name}
                    </span>
                    <span className="heading-6 font-mono-data">{m.value}</span>
                  </div>
                ))}
              </div>
            </ChartCard>
          </motion.div>
        )}

        {activeTab === 'System Health' && (
          <motion.div
            key="tab-health"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="grid grid-cols-1 md:grid-cols-3 gap-4"
          >
            <div className="glass-panel rounded-2xl p-5 space-y-2">
              <div className="flex items-center gap-2 text-[#10B981] font-bold text-sm">
                <ShieldCheck className="w-4 h-4" /> FastAPI Scraping & Media API
              </div>
              <p className="caption-2 text-[var(--text-secondary)]">
                Connected • Measured API latency: {apiLatencyMs ?? 'N/A'}ms
              </p>
            </div>
            <div className="glass-panel rounded-2xl p-5 space-y-2">
              <div
                className={cn(
                  'flex items-center gap-2 font-bold text-sm',
                  dbStatus?.connected ? 'text-[#10B981]' : 'text-[#F59E0B]'
                )}
              >
                <Database className="w-4 h-4" /> TiDB Cloud & BGE-M3
              </div>
              <p className="caption-2 text-[var(--text-secondary)]">
                {dbStatus?.connected
                  ? `Connected to ${dbStatus.database} (${dbStatus.tables?.length ?? 5} tables, ${dbStatus.query_latency_ms ?? '-'} ms) • BGE-M3: ${(ragStats?.total_embeddings ?? dbStatus.embedding_count ?? 0).toLocaleString()} vectors (1024-dim)`
                  : 'Not Connected • Scheduled for Phase 3'}
              </p>
            </div>
            <div className="glass-panel rounded-2xl p-5 space-y-2">
              <div className="flex items-center gap-2 text-[#F59E0B] font-bold text-sm">
                <Sparkles className="w-4 h-4" /> Gemini LLM & LangGraph
              </div>
              <p className="caption-2 text-[var(--text-secondary)]">
                Not Configured • Retrieval Accuracy: Not Evaluated
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Expandable Chart Modal */}
      {expandedChart && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-[92vw] max-w-[1000px] rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="heading-6">{expandedChart.title}</h2>
              <button
                type="button"
                onClick={() => setExpandedChart(null)}
                aria-label="Close expanded chart"
                className="cursor-pointer p-2 rounded-full hover:bg-[var(--bg-muted)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {expandedChart.content}
          </div>
        </div>
      )}
    </div>
  )
}
