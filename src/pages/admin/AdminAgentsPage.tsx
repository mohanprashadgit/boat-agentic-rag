import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Bot, CheckCircle2, Clock, GitBranch, Play, Sparkles, X } from 'lucide-react'
type AIAgentInfo = {id:string;name:string;role:string;description:string;status:string}
import { fetchAgentsWorkflow, testAgentWorkflow } from '@/services/api'
import { cn } from '@/lib/utils'

type Step={node:string;status:string;duration_ms:number;detail:string}
type Turn={role:'user'|'assistant';content:string;product_ids?:string[]}

export function AdminAgentsPage() {
  const [selectedAgent, setSelectedAgent] = useState<AIAgentInfo | null>(null)
  const [workflowInfo, setWorkflowInfo] = useState<Record<string, any> | null>(null)
  const [testQuery, setTestQuery] = useState('Best wireless earbuds under ₹1,500 for gym')
  const [testResult, setTestResult] = useState<Record<string, any> | null>(null)
  const [runningTest, setRunningTest] = useState(false)

  useEffect(() => {
    fetchAgentsWorkflow().then((wf) => {
      if (wf) setWorkflowInfo(wf)
    })
  }, [])

  const [history, setHistory]=useState<Turn[]>([])
  const [failed,setFailed]=useState(false)
  const timeline:Step[]=testResult?.execution_timeline??[]
  const registry:AIAgentInfo[]=workflowInfo?.agents??[]
  const handleRunTest = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!testQuery.trim() || runningTest) return
    setFailed(false)
    setRunningTest(true)
    setTestResult(null)
    const res = await testAgentWorkflow(testQuery.trim(),history)
    if (res) {
      setTestResult(res)
      const turns:Turn[]=[...history,{role:"user",content:testQuery},{role:"assistant",content:res.answer.slice(0,2000),product_ids:res.context?.product_ids||[]}]
      setHistory(turns.slice(-6))
    }else setFailed(true)
    setRunningTest(false)
  }

  const aiStatus = workflowInfo?.ai_status

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-2 mb-1">
          <Link
            to="/admin/pipeline"
            className="px-3 py-1 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[#FF0033]"
          >
            RAG Pipeline
          </Link>
          <span className="px-3 py-1 rounded-full bg-[#FF0033] text-white text-xs font-semibold">
            AI Agents (9)
          </span>
          <Link
            to="/admin/gemini"
            className="px-3 py-1 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[#FF0033]"
          >
            Gemini Studio
          </Link>
        </div>
        <h1 className="heading-4">AI Agent Studio</h1>
        <p className="body-6 text-[var(--text-secondary)]">
          Stateful LangGraph conditional workflow connected to TiDB BOAT_RAG &amp; Gemini Flash.
        </p>
      </div>

      {/* Connected 9-Node LangGraph Workflow Visualization + Live Test */}
      <section className="glass-panel rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <GitBranch className="w-4 h-4 text-[#FF1744]" />
            <h2 className="title-3">LangGraph Orchestration Pipeline</h2>
          </div>
          <span
            className={cn(
              'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold',
              aiStatus?.gemini_configured
                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                : 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
            )}
          >
            {aiStatus?.gemini_configured ? (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                Gemini configured · {aiStatus.active_model}
              </>
            ) : (
              <>
                <Clock className="w-3.5 h-3.5" />
                {aiStatus ? aiStatus.key_status : 'Checking AI service'}
              </>
            )}
          </span>
        </div>

        <form onSubmit={handleRunTest} className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={testQuery}
            onChange={(e) => setTestQuery(e.target.value)}
            placeholder="Test LangGraph routing & verification..."
            className="flex-1 min-w-[220px] px-3.5 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs focus:outline-none focus:ring-2 focus:ring-[#FF1744]/30"
          />
          <button
            type="submit"
            disabled={runningTest}
            className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF1744] text-white text-xs font-semibold disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5" />
            <span>{runningTest ? 'Running...' : 'Run Agent Trace'}</span>
          </button>
          <button type="button" disabled={runningTest} onClick={()=>{setHistory([]);setTestResult(null);setFailed(false);setTestQuery('')}} className="cursor-pointer text-xs font-bold p-2">New trace</button>
        </form>
        {failed&&<p role="alert">Trace unavailable. Check the service and admin authorization.</p>}
        {history.length>0&&<p className="text-xs break-words">{history.filter(t=>t.role==='user').map(t=>t.content).join(" → ")}</p>}

        <div className="flex flex-wrap items-center gap-2">
          {timeline.map((matchedStep,idx)=>{
            const node={id:matchedStep.node,label:matchedStep.node,role:matchedStep.status}
            const badgeText=matchedStep.duration_ms+" ms"
            return (
              <div key={node.id} className="flex items-center gap-2">
                <div
                  className={cn(
                    'rounded-xl border bg-[var(--bg-surface)] px-3 py-2 min-w-[140px] transition-colors',
                    matchedStep ? 'border-[#10B981]/60' : 'border-[var(--border-subtle)]',
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[var(--text-primary)]">{node.label}</span>
                    <span
                      className={cn(
                        'px-1.5 py-0.5 rounded-full text-[10px] font-bold',
                        matchedStep
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                          : 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
                      )}
                    >
                      {badgeText}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                    {matchedStep?.detail || node.role}
                  </p>
                </div>
                {idx < timeline.length - 1 && (
                  <ArrowRight className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                )}
              </div>
            )
          })}
        </div>

        {testResult && (
          <div className="rounded-xl bg-[var(--bg-muted)]/60 border border-[var(--border-subtle)] p-3.5 text-xs space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold">
                Intent: <span className="text-[#FF1744]">{testResult.intent}</span> · Retrieval:{' '}
                <span className="font-mono-data">{testResult.retrieval_status}</span>
              </span>
              <span className="font-mono-data text-[var(--text-muted)]">
                Tokens: {testResult.token_usage?.total_tokens ?? 0} · Products:{' '}
                {testResult.products?.length ?? 0}
              </span>
            </div>
            <p className="text-[var(--text-secondary)]">{testResult.answer}</p>
            {testResult.diagnostics && (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {Object.entries({
                  ...testResult.diagnostics,
                  context: testResult.context,
                  usage: testResult.token_usage,
                }).map(([key, value]) => (
                  <div key={key} className="rounded-xl p-3 bg-[var(--bg-muted)] min-w-0">
                    <h4 className="font-bold capitalize">{key.replaceAll('_', ' ')}</h4>
                    <pre className="text-xs whitespace-pre-wrap break-all mt-1">
                      {JSON.stringify(value, null, 2)}
                    </pre>
                  </div>
                ))}
              </div>
            )}
            {testResult.limitation && (
              <p className="text-amber-600 dark:text-amber-400 font-medium">{testResult.limitation}</p>
            )}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {registry.map((agent) => (
          <button
            key={agent.id}
            type="button"
            onClick={() => setSelectedAgent(agent)}
            className="cursor-pointer text-left glass-panel rounded-2xl p-4 hover:border-[#FF0033]/40 hover:shadow-[0_12px_30px_-10px_rgba(255,0,51,0.2)] transition-all flex flex-col justify-between gap-3"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="p-2.5 rounded-xl bg-[#FFF0F3] text-[#FF0033] dark:bg-[#FF0033]/15">
                  <Bot className="w-5 h-5" />
                </div>
                <span
                  className={cn(
                    'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold',
                    agent.status === 'Active'
                      ? 'bg-emerald-500/10 text-emerald-600'
                      : agent.status === 'Processing'
                        ? 'bg-[#FF0033]/10 text-[#FF0033]'
                        : 'bg-zinc-500/10 text-zinc-500',
                  )}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
                  {agent.status}
                </span>
              </div>

              <h2 className="title-3">{agent.name}</h2>
              <p className="caption-2 text-[#FF0033]">{agent.role}</p>
              <p className="caption-3 text-[var(--text-secondary)] mt-1.5 line-clamp-2">
                {agent.description}
              </p>
            </div>

          </button>
        ))}
      </div>

      {/* Agent Detail Panel */}
      {selectedAgent && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setSelectedAgent(null)}
          />
          <div className="relative w-full max-w-md bg-[var(--bg-surface)] h-full overflow-y-auto p-6 shadow-2xl z-10 space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-xl bg-[#FF0033] text-white">
                  <Bot className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="title-2">{selectedAgent.name}</h2>
                  <p className="caption-2 text-[#FF0033]">{selectedAgent.role}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAgent(null)}
                aria-label="Close agent details"
                className="cursor-pointer p-1.5 rounded-lg hover:bg-[var(--bg-muted)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="body-6 text-[var(--text-secondary)]">{selectedAgent.description}</p>
            <h3 className="font-bold">Last execution</h3>
            {timeline.length===0&&<p>Run a trace to see which nodes executed.</p>}
            {timeline.map(step=><div key={step.node} className="flex items-start gap-2 text-sm">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <div><strong>{step.node}</strong> · {step.duration_ms} ms<p>{step.detail}</p></div>
            </div>)}
          </div>
        </div>
      )}
    </div>
  )
}
