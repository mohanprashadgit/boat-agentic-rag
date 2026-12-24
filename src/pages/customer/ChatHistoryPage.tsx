import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, MessageSquare, Search } from 'lucide-react'
import {chatHistory} from '@/data/chatHistory'

export function ChatHistoryPage() {
  const [query, setQuery] = useState('')
  const navigate = useNavigate()

  const filtered = chatHistory.current.filter((s) =>
    s.title.toLowerCase().includes(query.toLowerCase())
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="heading-4">Chat History</h1>
          <p className="body-6 text-[var(--text-secondary)]">
            Resume shopping conversations from this tab.
          </p>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search conversations..."
            className="pl-9 pr-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {!filtered.length&&<p>No conversations found.</p>}
        {filtered.map((session) => {
          const lastAssistant = [...session.messages]
            .reverse()
            .find((m) => m.role === 'assistant')
          return (
            <div
              key={session.id}
              className="glass-panel rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-[#FF0033]/35 transition-colors"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="p-2 rounded-xl bg-[#FFF0F3] text-[#FF0033] dark:bg-[#FF0033]/15">
                    <MessageSquare className="w-4 h-4" />
                  </span>
                  <span className="caption-3 text-[var(--text-muted)]">{session.updatedAt}</span>
                </div>
                <h2 className="title-3">{session.title}</h2>
                <p className="body-6 text-[var(--text-secondary)] mt-1.5 line-clamp-3">
                  {lastAssistant?.content}
                </p>
              </div>

              <button
                type="button"
                onClick={() => navigate(`/chat?session=${encodeURIComponent(session.id)}`)}
                className="cursor-pointer inline-flex items-center justify-center gap-1.5 py-2 px-4 rounded-xl bg-[#FF0033]/10 text-[#FF0033] hover:bg-[#FF0033] hover:text-white text-xs font-semibold transition-colors"
              >
                <span>Resume Conversation</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
