import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Area,
  AreaChart,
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
  AlertTriangle,
  Flame,
  MessageSquare,
  RefreshCw,
  Scale,
  Sparkles,
  ThumbsUp,
  TrendingUp,
  Users,
} from 'lucide-react'
import { PRODUCT_CATEGORIES } from '@/data/products'
import { fetchCustomerDemandAnalytics } from '@/services/api'
import { cn } from '@/lib/utils'

const COLORS = ['#FF1744', '#38BDF8', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#14B8A6']

export function AdminCustomerIntelligencePage() {
  const navigate = useNavigate()
  const [data, setData] = useState<Record<string, any> | null>(null)
  const [loading, setLoading] = useState(true)
  const [category, setCategory] = useState('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    const res = await fetchCustomerDemandAnalytics({
      category,
      date_from: dateFrom || undefined,
      date_to: dateTo || undefined,
    })
    setData(res)
    setLoading(false)
  }, [category, dateFrom, dateTo])

  useEffect(() => {
    load()
  }, [load])

  const up = data?.feedback?.up ?? 0
  const down = data?.feedback?.down ?? 0
  const satPct = up + down > 0 ? `${Math.round((up / (up + down)) * 100)}%` : 'Not rated yet'

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="heading-4 flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-[#FF1744]" /> Customer Intelligence
          </h1>
          <p className="body-6 text-[var(--text-secondary)]">
            Real-time demand analytics aggregated from persisted TiDB customer conversations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Filter analytics by category"
            className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs"
          >
            <option value="all">All 16 Categories</option>
            {PRODUCT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            aria-label="From date"
            className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs"
          />
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            aria-label="To date"
            className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs"
          />
          <button
            type="button"
            onClick={load}
            disabled={loading}
            className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FF1744] text-white text-xs font-semibold"
          >
            <RefreshCw className={cn('w-3.5 h-3.5', loading && 'animate-spin')} /> Refresh
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        {[
          { label: 'Conversations', val: data?.total_conversations ?? 0, icon: MessageSquare, color: 'text-[#FF1744]' },
          { label: 'Unique Customers', val: data?.unique_customers ?? 0, icon: Users, color: 'text-sky-500' },
          { label: 'Returning', val: data?.returning_customers ?? 0, icon: Users, color: 'text-emerald-500' },
          { label: 'High Purchase Intent', val: data?.high_intent_conversations ?? 0, icon: Flame, color: 'text-amber-500' },
          { label: 'Unresolved / 0-Res', val: data?.unresolved_count ?? 0, icon: AlertTriangle, color: 'text-rose-500' },
          { label: 'Satisfaction', val: satPct, icon: ThumbsUp, color: 'text-emerald-500' },
        ].map((k) => {
          const Icon = k.icon
          return (
            <div key={k.label} className="glass-panel rounded-2xl p-4">
              <div className="flex items-center justify-between text-[var(--text-muted)]">
                <span className="caption-2">{k.label}</span>
                <Icon className={cn('w-4 h-4', k.color)} />
              </div>
              <p className="heading-5 font-mono-data mt-1">{k.val}</p>
            </div>
          )
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 glass-panel rounded-2xl p-5">
          <h2 className="title-3 mb-3">Daily Chat Frequency</h2>
          <div className="h-56">
            {data?.daily_frequency?.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.daily_frequency}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(120,120,140,0.14)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                  <Tooltip />
                  <Area type="monotone" dataKey="conversations" stroke="#FF1744" fill="#FF1744" fillOpacity={0.18} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-[var(--text-muted)]">
                No conversation history in selected range yet.
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-6 glass-panel rounded-2xl p-5">
          <h2 className="title-3 mb-3">Most Requested Categories (Click to Drill Down)</h2>
          <div className="h-56">
            {data?.top_categories?.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.top_categories}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(120,120,140,0.14)" vertical={false} />
                  <XAxis dataKey="category" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                  <Tooltip />
                  <Bar
                    dataKey="count"
                    radius={[6, 6, 0, 0]}
                    className="cursor-pointer"
                    onClick={(d: any) => {
                      const c = d?.category || d?.payload?.category
                      if (c) navigate(`/admin/catalog?category=${encodeURIComponent(c)}`)
                    }}
                  >
                    {data.top_categories.map((entry: any, i: number) => (
                      <Cell key={entry.category} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-[var(--text-muted)]">
                No category demand recorded yet.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Budgets, Features, Products & Comparisons */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel rounded-2xl p-4 space-y-2">
          <h3 className="title-4">Popular Budget Ranges</h3>
          {(data?.budget_ranges ?? []).length ? (
            data!.budget_ranges.map((b: any) => (
              <div key={b.range} className="flex justify-between text-xs py-1 border-b border-[var(--border-subtle)]/50">
                <span>{b.range}</span>
                <span className="font-mono-data font-bold">{b.count}</span>
              </div>
            ))
          ) : (
            <p className="text-xs text-[var(--text-muted)]">No budgets recorded yet.</p>
          )}
        </div>

        <div className="glass-panel rounded-2xl p-4 space-y-2">
          <h3 className="title-4 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-[#FF1744]" /> Demanded Features
          </h3>
          {(data?.demanded_features ?? []).length ? (
            data!.demanded_features.map((f: any) => (
              <div key={f.feature} className="flex justify-between text-xs py-1 border-b border-[var(--border-subtle)]/50">
                <span>{f.feature}</span>
                <span className="font-mono-data font-bold">{f.count}</span>
              </div>
            ))
          ) : (
            <p className="text-xs text-[var(--text-muted)]">No features recorded yet.</p>
          )}
        </div>

        <div className="glass-panel rounded-2xl p-4 space-y-2">
          <h3 className="title-4">Top Requested Products</h3>
          {(data?.top_products ?? []).length ? (
            data!.top_products.map((p: any) => (
              <button
                key={p.product_id}
                type="button"
                onClick={() => navigate(`/product/${encodeURIComponent(p.product_id)}`)}
                className="cursor-pointer w-full flex justify-between text-xs py-1 border-b border-[var(--border-subtle)]/50 hover:text-[#FF1744] text-left"
              >
                <span className="truncate pr-2">{p.name}</span>
                <span className="font-mono-data font-bold shrink-0">{p.count}</span>
              </button>
            ))
          ) : (
            <p className="text-xs text-[var(--text-muted)]">No products requested yet.</p>
          )}
        </div>

        <div className="glass-panel rounded-2xl p-4 space-y-2">
          <h3 className="title-4 flex items-center gap-1.5">
            <Scale className="w-4 h-4 text-sky-500" /> Frequently Compared
          </h3>
          {(data?.frequently_compared ?? []).length ? (
            data!.frequently_compared.map((p: any) => (
              <button
                key={p.product_id}
                type="button"
                onClick={() => navigate(`/product/${encodeURIComponent(p.product_id)}`)}
                className="cursor-pointer w-full flex justify-between text-xs py-1 border-b border-[var(--border-subtle)]/50 hover:text-[#FF1744] text-left"
              >
                <span className="truncate pr-2">{p.name}</span>
                <span className="font-mono-data font-bold shrink-0">{p.count}</span>
              </button>
            ))
          ) : (
            <p className="text-xs text-[var(--text-muted)]">No comparisons recorded yet.</p>
          )}
        </div>
      </div>

      {/* Unresolved / Zero-Result Queries */}
      <div className="glass-panel rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="title-3">Unresolved &amp; Zero-Result Queries</h2>
          <button
            type="button"
            onClick={() => navigate('/admin/conversations?status=unresolved')}
            className="cursor-pointer text-xs font-semibold text-[#FF1744]"
          >
            View in Conversations →
          </button>
        </div>
        {(data?.unresolved_queries ?? []).length ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {data!.unresolved_queries.map((u: any) => (
              <button
                key={u.session_id}
                type="button"
                onClick={() => navigate(`/admin/conversations?q=${encodeURIComponent(u.session_id)}`)}
                className="cursor-pointer text-left p-3 rounded-xl bg-[var(--bg-muted)]/60 hover:border-[#FF1744]/40 border border-transparent text-xs space-y-1"
              >
                <p className="font-semibold truncate">{u.title}</p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  {u.category} {u.budget ? `· ≤ ₹${u.budget}` : ''}
                </p>
              </button>
            ))}
          </div>
        ) : (
          <p className="text-xs text-[var(--text-muted)]">No unresolved or zero-result searches recorded.</p>
        )}
      </div>
    </div>
  )
}
