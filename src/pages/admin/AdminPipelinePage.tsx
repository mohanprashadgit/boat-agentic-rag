import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Play, RotateCcw } from 'lucide-react'
import { runRagSearch } from '@/services/api'
import { cn } from '@/lib/utils'

interface PipelineNode {
  id: string
  label: string
  duration: string
  input: string
  output: string
  docs: string
}

function buildLiveNodes(query: string, res: Record<string, any> | null): PipelineNode[] {
  const timings = res?.timings_ms ?? {}
  const results = res?.results ?? []
  const topTitles = results
    .slice(0, 3)
    .map((r: any) => `${r.title} (${(r.rerank_score ?? r.semantic_score ?? 0).toFixed(3)})`)
    .join(', ')

  return [
    {
      id: 'query',
      label: 'User Query',
      duration: '1ms',
      input: `"${query}"`,
      output: 'Intent & filter extraction payload',
      docs: 'Passed to BGE-M3 encoder & SQL keyword/price extractor',
    },
    {
      id: 'embed',
      label: 'Intent & BGE-M3 Embed',
      duration: timings.embed_ms != null ? `${timings.embed_ms}ms` : '—',
      input: query,
      output: '1024-dimensional normalized vector + filters',
      docs: 'Model: BAAI/bge-m3 (LRU cached)',
    },
    {
      id: 'tidb',
      label: 'SQL + BGE-M3 Vector',
      duration:
        timings.tidb_vector_ms != null
          ? `${Math.round((timings.tidb_vector_ms + (timings.sql_ms ?? 0)) * 10) / 10}ms`
          : '—',
      input: 'VEC_COSINE_DISTANCE + SQL filter',
      output: `${res?.total ?? 0} candidate records retrieved`,
      docs: topTitles || 'Run trace to inspect live TiDB retrieval',
    },
    {
      id: 'rerank',
      label: 'Hybrid Ranking',
      duration: timings.rerank_ms != null ? `${timings.rerank_ms}ms` : '—',
      input: `${res?.total ?? 0} candidates`,
      output: `Top ${results.length} ranked by semantic + lexical + rating + stock`,
      docs: results[0]
        ? `Top #1: ${results[0].title} (${results[0].matched_via})`
        : 'Awaiting live execution',
    },
    {
      id: 'gemini',
      label: 'Evidence → LangGraph (pending)',
      duration: 'Pending LLM',
      input: `${results.length} grounded evidence chunks`,
      output: 'LangGraph and Gemini pending',
      docs: 'Phase 4 outputs verified TiDB evidence without fabricating LLM text',
    },
  ]
}

export function AdminPipelinePage() {
  const [query, setQuery] = useState('Best boAt wireless headphones under 1500')
  const [liveRes, setLiveRes] = useState<Record<string, any> | null>(null)
  const [activeStep, setActiveStep] = useState<number>(-1)
  const [isRunning, setIsRunning] = useState(false)
  const [selectedIdx, setSelectedIdx] = useState<number>(2)

  const nodes = buildLiveNodes(query, liveRes)
  const selectedNode = nodes[selectedIdx] ?? nodes[0]

  const runLiveTrace = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (!query.trim()) return
    setIsRunning(true)
    setActiveStep(0)
    const res = await runRagSearch({
      query: query.trim(),
      mode: 'hybrid',
      rerank: true,
      limit: 5,
    })
    setLiveRes(res)
    setActiveStep(4)
    setSelectedIdx(2)
    setIsRunning(false)
  }

  useEffect(() => {
    runLiveTrace()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="px-3 py-1 rounded-full bg-[#FF0033] text-white text-xs font-semibold">
              RAG Pipeline
            </span>
            <Link
              to="/admin/database"
              className="px-3 py-1 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[#FF0033]"
            >
              TiDB &amp; Vector Search
            </Link>
            <Link
              to="/admin/agents"
              className="px-3 py-1 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[#FF0033]"
            >
              Shopping agent diagnostics
            </Link>
          </div>
          <h1 className="heading-4">AI Studio · Hybrid retrieval</h1>
          <p className="body-6 text-[var(--text-secondary)]">
            Live BGE-M3 + TiDB Vector/SQL hybrid retrieval trace (Gemini LLM synthesis deferred to Phase 5).
          </p>
        </div>

        <button
          type="button"
          onClick={() => runLiveTrace()}
          disabled={isRunning}
          className="cursor-pointer disabled:opacity-50 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#FF0033] to-[#C90024] text-white text-xs font-semibold shadow-sm"
        >
          {isRunning ? <Play className="w-3.5 h-3.5" /> : <RotateCcw className="w-3.5 h-3.5" />}
          <span>{isRunning ? 'Executing…' : 'Run Live Trace'}</span>
        </button>
      </div>

      {/* Query Runner */}
      <form onSubmit={runLiveTrace} className="glass-panel rounded-2xl p-3 flex gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Enter a real query to trace against TiDB + BGE-M3..."
          className="flex-1 px-3 py-2 rounded-xl bg-[var(--bg-muted)] text-sm focus:outline-none"
        />
        <button
          type="submit"
          disabled={isRunning}
          className="cursor-pointer px-4 py-2 rounded-xl bg-[#101014] text-white dark:bg-white dark:text-[#101014] text-xs font-semibold"
        >
          Run Trace
        </button>
      </form>

      {/* Connected Workflow Nodes */}
      <div className="glass-panel rounded-3xl p-5 overflow-x-auto">
        <div className="flex items-center gap-2 min-w-[780px]">
          {nodes.map((node, idx) => {
            const done = !!liveRes && !liveRes.error && idx <= activeStep && node.id!=='gemini'
            const isCurrent = idx === selectedIdx
            return (
              <div key={node.id} className="flex items-center gap-2 flex-1">
                <button
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  className={cn(
                    'cursor-pointer w-full p-3 rounded-2xl border text-left transition-all',
                    isCurrent
                      ? 'border-[#FF0033] bg-[#FFF0F3] dark:bg-[#FF0033]/15 shadow-[0_0_24px_rgba(255,0,51,0.2)]'
                      : done
                        ? 'border-emerald-500/30 bg-emerald-500/5'
                        : 'border-[var(--border-subtle)] opacity-60'
                  )}
                >
                  <div className="flex items-center justify-between mb-1">
                    <CheckCircle2
                      className={cn('w-3.5 h-3.5', done ? 'text-emerald-500' : 'text-[var(--text-muted)]')}
                    />
                    <span className="text-[10px] font-mono-data text-[var(--text-muted)]">
                      {node.duration}
                    </span>
                  </div>
                  <p className="text-xs font-bold leading-tight">{node.label}</p>
                </button>
                {idx < nodes.length - 1 && (
                  <ArrowRight className="w-4 h-4 shrink-0 text-[#FF0033]" />
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Selected Node Inspector */}
      <div className="glass-panel rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="title-3">{selectedNode.label}</h2>
          <span className="font-mono-data text-xs px-2.5 py-1 rounded-full bg-[var(--surface-muted)]">
            {selectedNode.duration}
          </span>
        </div>
        <details open key={selectedNode.id}><summary className="cursor-pointer text-sm font-bold mb-3">Technical details</summary><div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-[var(--surface-muted)]">
            <p className="caption-2 text-[var(--text-muted)] mb-1">Input</p>
            <p className="font-mono-data">{selectedNode.input}</p>
          </div>
          <div className="p-3 rounded-xl bg-[var(--surface-muted)]">
            <p className="caption-2 text-[var(--text-muted)] mb-1">Output</p>
            <p className="font-mono-data">{selectedNode.output}</p>
          </div>
          <div className="p-3 rounded-xl bg-[var(--surface-muted)]">
            <p className="caption-2 text-[var(--text-muted)] mb-1">Details</p>
            <p className="font-mono-data">{selectedNode.docs}</p>
          </div>
        </div></details>
      </div>
    </div>
  )
}
