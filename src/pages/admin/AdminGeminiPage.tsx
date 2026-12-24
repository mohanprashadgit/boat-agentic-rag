import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Play, Sparkles } from 'lucide-react'

export function AdminGeminiPage() {
  const [model, setModel] = useState('gemini-2.5-flash')
  const [temperature, setTemperature] = useState(0.3)
  const [maxTokens, setMaxTokens] = useState(1024)
  const [prompt, setPrompt] = useState(
    'Recommend the best boAt wireless headphones under ₹1,000 using the retrieved TiDB context.'
  )
  const [response, setResponse] = useState(
    'Based on the retrieved boAt catalog records, **boAt Rockerz 450 (₹999)** and **boAt Immortal 121 (₹949)** both satisfy the ₹1,000 ceiling with verified 40mm drivers and 1-year warranty.'
  )

  const handleRun = (e: React.FormEvent) => {
    e.preventDefault()
    setResponse(
      `[Simulated ${model} @ temp=${temperature}, max_tokens=${maxTokens}]\n\nGrounded Answer for: "${prompt}"\n\n• **boAt Rockerz 450** — ₹999 (40mm drivers, 15H playback)\n• **boAt Immortal 121** — ₹949 (40ms BEAST Mode gaming, 40H playback)`
    )
  }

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
          <Link
            to="/admin/agents"
            className="px-3 py-1 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[#FF0033]"
          >
            AI Agents (8)
          </Link>
          <span className="px-3 py-1 rounded-full bg-[#FF0033] text-white text-xs font-semibold">
            Gemini Studio
          </span>
        </div>
        <h1 className="heading-4">Gemini Playground</h1>
        <p className="body-6 text-[var(--text-secondary)]">
          Architecture preview (Not Configured — Gemini API integration scheduled for Phase 3).
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form onSubmit={handleRun} className="lg:col-span-5 glass-panel rounded-2xl p-5 space-y-4">
          <div>
            <label className="title-4 block mb-1.5">Model</label>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-muted)] text-sm"
            >
              <option value="gemini-2.5-flash">Gemini 2.5 Flash (Recommended)</option>
              <option value="gemini-2.5-pro">Gemini 2.5 Pro</option>
            </select>
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold mb-1">
              <span>Temperature</span>
              <span className="font-mono-data text-[#FF0033]">{temperature}</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.1}
              value={temperature}
              onChange={(e) => setTemperature(Number(e.target.value))}
              className="w-full accent-[#FF0033]"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold mb-1">
              <span>Max Output Tokens</span>
              <span className="font-mono-data text-[#FF0033]">{maxTokens}</span>
            </div>
            <input
              type="range"
              min={256}
              max={4096}
              step={128}
              value={maxTokens}
              onChange={(e) => setMaxTokens(Number(e.target.value))}
              className="w-full accent-[#FF0033]"
            />
          </div>

          <div>
            <label className="title-4 block mb-1.5">Prompt</label>
            <textarea
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="w-full p-3 rounded-xl bg-[var(--bg-muted)] text-xs focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="cursor-pointer w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-r from-[#FF0033] to-[#C90024] text-white text-sm font-semibold"
          >
            <Play className="w-4 h-4" /> Simulate Gemini Run
          </button>
        </form>

        <div className="lg:col-span-7 space-y-4">
          <div className="glass-panel rounded-2xl p-5 space-y-2">
            <h2 className="title-4">Retrieved Context & Tool Call Preview</h2>
            <pre className="p-3 rounded-xl bg-[#101014] text-zinc-300 font-mono-data text-xs overflow-x-auto">
{`tool_call: tidb_sql_vector_search(category="Headphones", max_price=1000)
→ returned 2 verified records (Rockerz 450, Immortal 121)`}
            </pre>
          </div>

          <div className="glass-panel rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 title-4">
                <Sparkles className="w-4 h-4 text-[#FF0033]" /> Response Preview
              </span>
              <span className="caption-3 font-mono-data text-[var(--text-muted)]">
                342 tokens • 610ms
              </span>
            </div>
            <p className="body-6 whitespace-pre-line text-[var(--text-primary)]">{response}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
