import { ChatPrivacy } from '@/components/ChatPrivacy'
import { chatHistory, rememberChats } from '@/data/chatHistory'
import { useCatalogData } from '@/hooks/useCatalogData'
import { Discovery } from '@/components/products/Discovery'
import { ChatResults } from '@/components/products/ChatResults'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import {
  AlertCircle,
  BatteryCharging,
  Bluetooth,
  Bot,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Droplets,
  FileText,
  Gamepad2,
  Gift,
  Headphones,
  Heart,
  Home,
  Mic,
  Music,
  PanelLeftClose,
  PanelLeftOpen,
  Paperclip,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Tag,
  ThumbsDown,
  ThumbsUp,
  Tv,
  Volume2,
  Wallet,
  Watch,
  Zap,
} from 'lucide-react'
import { motion } from 'framer-motion'
import { SoundWaveVisualizer } from '@/components/ui/MotionPrimitives'
import { API_BASE, fetchAiStatus, fetchCustomerChats, sendChatFeedback, sendChatMessage, streamChatMessage } from '@/services/api'
import { type ChatMessage, type ChatSession, INITIAL_WELCOME_MESSAGE } from '@/data/chatMock'
import { cn } from '@/lib/utils'

const blankSession: ChatSession = {
  id: 'start',
  title: 'New chat',
  updatedAt: 'Just now',
  messages: [INITIAL_WELCOME_MESSAGE],
}
export function ChatbotPage() {
  const [consent,setConsent]=useState(false)
  const [privacy,setPrivacy]=useState(false)
  const pending=useRef<null | (()=>void)>(null)
  useEffect(()=>{fetch(`${API_BASE}/api/access/customer`,{credentials:'include'}).then(r=>setConsent(r.ok)).catch(()=>{})},[])
  const [searchParams] = useSearchParams()

  const { products, isLoading } = useCatalogData()
  const [selected, select] = useState<string[]>([])
  const toggle = (id: string) =>
    select((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id].slice(0, 4)))
  const [sessions, setSessions] = useState<ChatSession[]>(() => [blankSession, ...chatHistory.current])
  const [activeSessionId, setActiveSessionId] = useState<string>(searchParams.get('session') || 'start')
  useEffect(() => {
    rememberChats(
      sessions
        .filter((s) => s.messages.length > 1)
        .map((s) => (s.id === 'start' ? { ...s, id: 'first-' + s.messages[1].id } : s)),
    )
  }, [sessions])
  const [historyOpen, setHistoryOpen] = useState(false)
  const [historySearch, setHistorySearch] = useState('')
  const [input, setInput] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<Record<string, 'up' | 'down'>>({})
  const [expandedSources, setExpandedSources] = useState<Record<string, boolean>>({})
  const [highlightedSource, setHighlightedSource] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [aiStatus, setAiStatus] = useState<Record<string, any> | null>(null)
  const [liveStep, setLiveStep] = useState<string | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const lastQueryParam = useRef<string | null>(null)

  useEffect(() => {
    fetchAiStatus().then((st) => {
      if (st) setAiStatus(st)
    })
    fetchCustomerChats().then((remote) => {
      if (!remote.length) return
      setSessions((prev) => {
        const known = new Set(prev.map((s) => s.id))
        const added: ChatSession[] = remote
          .filter((r) => !known.has(r.session_id))
          .map((r) => ({
            id: r.session_id,
            title: r.title || 'boAt Chat',
            updatedAt: r.updated_at?.slice(0, 10) || 'Saved',
            messages: [
              INITIAL_WELCOME_MESSAGE,
              {
                id: `saved-${r.session_id}`,
                role: 'assistant',
                content: r.summary?.requirements_and_budget || `Saved session (${r.message_count} messages)`,
                timestamp: r.updated_at?.slice(11, 16) || 'Saved',
              },
            ],
          }))
        return added.length ? [...prev, ...added] : prev
      })
    })
  }, [])

  const activeSession = sessions.find((s) => s.id === activeSessionId) ?? sessions[0]

  const filteredSessions = useMemo(() => {
    if (!historySearch.trim()) return sessions
    return sessions.filter((s) => s.title.toLowerCase().includes(historySearch.toLowerCase()))
  }, [sessions, historySearch])

  const stopGeneration = () => {
    abortRef.current?.abort()
    abortRef.current = null
    setIsTyping(false)
    setLiveStep(null)
  }

  const sendMessage = async (text: string, ids: string[] = [], retryAt?: number, accepted=false) => {
    if(!consent && !accepted){pending.current=()=>void sendMessage(text,ids,retryAt,true);setPrivacy(true);return}
    const prior = retryAt == null ? activeSession.messages : activeSession.messages.slice(0, retryAt)
    const context = [...prior].reverse().find((m) => m.context)?.context
    const trimmed = text.trim()
    if (!trimmed || isTyping || abortRef.current) return
    if (isLoading) {
      setInput(text)
      setNotice('The catalog is loading. Send your search when it finishes.')
      return
    }
    setNotice(null)

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      selectedIds: ids,
      timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    }

    const historyPayload = prior
      .filter((m) => m.id !== INITIAL_WELCOME_MESSAGE.id)
      .slice(-12)
      .map((m) => ({
        role: m.role,
        content: m.content.slice(0, 2000),
        product_ids: m.choices?.map((p) => p.product_id) ?? m.products?.map((p) => p.product_id) ?? [],
      }))

    const effectiveSessionId =
      activeSessionId === 'start' ? `session-${crypto.randomUUID()}` : activeSessionId
    if (activeSessionId === 'start') {
      setSessions((prev) =>
        prev.map((s) => (s.id === 'start' ? { ...s, id: effectiveSessionId } : s))
      )
      setActiveSessionId(effectiveSessionId)
    }

    setSessions((prev) =>
      prev.map((s) =>
        s.id === effectiveSessionId
          ? {
              ...s,
              title: s.messages.length <= 1 ? trimmed.slice(0, 34) : s.title,
              updatedAt: 'Just now',
              messages: [...prior, userMsg],
            }
          : s,
      ),
    )
    setInput('')
    setIsTyping(true)
    setLiveStep('Searching')

    const controller = new AbortController()
    abortRef.current = controller

    const buildAssistantReply = (apiRes: Record<string, any>): ChatMessage => ({
      id: `ai-${Date.now()}`,
      role: 'assistant',
      timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      content: apiRes.limitation
        ? `${apiRes.answer}\n\n> **Note:** ${apiRes.limitation}`
        : apiRes.answer,
      isError: Boolean(apiRes.error),
      responseType: apiRes.response_type,
      emailQuestion: apiRes.diagnostics?.email_question,
      context: apiRes.context,
      choices: apiRes.products,
      analysis: apiRes.comparison?.rows ? apiRes.comparison : undefined,
      preferenceChips: Array.isArray(apiRes.preference_chips) ? apiRes.preference_chips : undefined,
      requirementSummary: Array.isArray(apiRes.requirement_summary) ? apiRes.requirement_summary : undefined,
      sources: Array.isArray(apiRes.sources)
        ? apiRes.sources.map((s: Record<string, any>, idx: number) => {
            const rawUrl = String(s.source_url || 'https://www.boat-lifestyle.com')
            let domain = 'boat-lifestyle.com'
            try {
              domain = new URL(rawUrl).hostname.replace(/^www\./, '')
            } catch {
              // keep default
            }
            return {
              number: idx + 1,
              title: String(s.title || 'boAt Source'),
              domain,
              url: rawUrl,
              snippet: String(s.snippet || s.source_table || ''),
              verifiedAt: String(apiRes.data_freshness || 'TiDB Verified'),
              isDemo: false,
            }
          })
        : undefined,
      followUps: Array.isArray(apiRes.follow_up_suggestions) ? apiRes.follow_up_suggestions : undefined,
      agentSummary: `${apiRes.intent || 'search'} · ${apiRes.retrieval_status || 'TiDB'} · ${
        apiRes.token_usage?.total_tokens ?? 0
      } tokens`,
    })

    let finalHandled = false
    const streamed = await streamChatMessage(
      {
        message: trimmed,
        session_id: effectiveSessionId,
        history: historyPayload,
        context,
        selected_product_ids: ids,
      },
      {
        signal: controller.signal,
        onStep: (step) => setLiveStep(`${step.node} (${step.duration_ms}ms)`),
        onFinal: (data) => {
          if (controller.signal.aborted) return
          finalHandled = true
          const reply = buildAssistantReply(data)
          setSessions((prev) =>
            prev.map((s) => (s.id === effectiveSessionId ? { ...s, messages: [...s.messages, reply] } : s)),
          )
        },
        onError: (errMsg) => setNotice(errMsg),
      },
    )

    if (!finalHandled && !controller.signal.aborted) {
      const apiRes = streamed
        ? null
        : await sendChatMessage({
            message: trimmed,
            session_id: effectiveSessionId,
            history: historyPayload,
            context,
            selected_product_ids: ids,
          })
      if (controller.signal.aborted) return
      if (apiRes) {
        const reply = buildAssistantReply(apiRes)
        setSessions((prev) =>
          prev.map((s) => (s.id === effectiveSessionId ? { ...s, messages: [...s.messages, reply] } : s)),
        )
      } else {
        const reply: ChatMessage = {
          id: 'error-' + Date.now(),
          role: 'assistant',
          content: 'I couldn’t verify the catalog right now. Please retry.',
          timestamp: 'Just now',
          isError: true,
        }
        setSessions((prev) =>
          prev.map((s) => (s.id === effectiveSessionId ? { ...s, messages: [...s.messages, reply] } : s)),
        )
      }
    }

    if (abortRef.current !== controller) return
    abortRef.current = null
    setIsTyping(false)
    setLiveStep(null)
  }

  useEffect(() => {
    const q = searchParams.get('q')
    if (!isLoading && q && lastQueryParam.current !== q) {
      lastQueryParam.current = q
      void sendMessage(q)
    }
  }, [isLoading, searchParams])

  useEffect(() => {
    select([])
  }, [activeSessionId])

  useEffect(() => {
    const panel = bottomRef.current?.parentElement
    if (panel)
      panel.scrollTo({
        top:
          activeSession.messages.length > 1
            ? (panel.querySelector<HTMLElement>('[data-message]:last-of-type')?.offsetTop ??
              Array.from(panel.querySelectorAll<HTMLElement>('[data-message]')).at(-1)?.offsetTop ??
              0)
            : 0,
        behavior: 'instant',
      })
  }, [activeSession.id, activeSession.messages.length, isTyping])

  const handleNewChat = () => {
    stopGeneration()
    setInput('')
    setNotice(null)
    const newId = `session-${crypto.randomUUID()}`
    setSessions((prev) => [
      {
        id: newId,
        title: 'New boAt Chat',
        updatedAt: 'Just now',
        messages: [INITIAL_WELCOME_MESSAGE],
      },
      ...prev,
    ])
    setActiveSessionId(newId)
  }

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text)
    setCopiedId(id)
    window.setTimeout(() => setCopiedId(null), 1500)
  }

  const handleRegenerate = (msgIndex: number) => {
    const prev = activeSession.messages[msgIndex - 1]
    if (prev?.role === 'user') void sendMessage(prev.content, prev.selectedIds, msgIndex - 1)
  }

  const handleCitationClick = (msgId: string, sourceNumber: number) => {
    setExpandedSources((prev) => ({ ...prev, [msgId]: true }))
    const key = `${msgId}-${sourceNumber}`
    setHighlightedSource(key)
    window.setTimeout(() => setHighlightedSource(null), 2200)
  }

  const renderChipIcon = (icon?: string) => {
    const cls = 'w-3.5 h-3.5 shrink-0'
    switch (icon) {
      case 'watch': return <Watch className={cls} />
      case 'heart': return <Heart className={cls} />
      case 'phone': return <Phone className={cls} />
      case 'bluetooth': return <Bluetooth className={cls} />
      case 'headphones': return <Headphones className={cls} />
      case 'music': return <Music className={cls} />
      case 'gamepad': return <Gamepad2 className={cls} />
      case 'mic': return <Mic className={cls} />
      case 'volume': return <Volume2 className={cls} />
      case 'battery': return <BatteryCharging className={cls} />
      case 'zap': return <Zap className={cls} />
      case 'gift': return <Gift className={cls} />
      case 'tag': return <Tag className={cls} />
      case 'wallet': return <Wallet className={cls} />
      case 'tv': return <Tv className={cls} />
      case 'camera': return <Camera className={cls} />
      case 'droplets': return <Droplets className={cls} />
      case 'home': return <Home className={cls} />
      case 'check': return <Check className={cls} />
      default: return <Sparkles className={cls} />
    }
  }

  const activeRequirements = useMemo(() => {
    const latest = [...activeSession.messages].reverse().find((m) => m.requirementSummary?.length)
    return latest?.requirementSummary ?? []
  }, [activeSession.messages])

  const renderMarkdownWithCitations = (msg: ChatMessage) => {
    const content = msg.choices?.length ? msg.content.split('\n').filter(line =>
      !(/^[-*] /.test(line) && msg.choices?.some(p => line.includes(p.name)))).join('\n') : msg.content
    const markdown = content.replace(/\[(\d+)\](?!\()/g, (label, number) =>
      msg.sources?.some(source => source.number === Number(number)) ? `[${label}](#source-${number})` : label)
    return <div className="prose prose-sm dark:prose-invert max-w-none leading-relaxed">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={{ a: ({href, children}) =>
        href?.startsWith('#source-') ? <button type="button" className="text-[#ff1744] font-bold" onClick={() => handleCitationClick(msg.id, Number(href.slice(8)))}>{children}</button>
        : <a href={href} target="_blank" rel="noreferrer">{children}</a> }}>{markdown}</ReactMarkdown>
    </div>
  }

  return (
    <div className="assistant relative flex h-[calc(100dvh-176px)] min-h-[485px] rounded-3xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-sm">
      {privacy && <ChatPrivacy accepted={()=>{setConsent(true);setPrivacy(false);pending.current?.();pending.current=null}} declined={()=>{pending.current=null;setPrivacy(false)}}/>}
      {consent && <button className="absolute right-4 bottom-1 z-10 text-xs underline" onClick={async()=>{
        if(!window.confirm('Delete all saved conversations for this browser?'))return
        const r=await fetch(`${API_BASE}/api/customer/chats`,{method:'DELETE',credentials:'include'})
        if(r.ok){setSessions([blankSession]);setActiveSessionId('start');rememberChats([])}else setNotice('Deletion failed. Please try again.')
      }}>Delete chat history</button>}
      {/* Collapsible Conversation History Sidebar */}
      {historyOpen && (
        <aside className="hidden md:flex w-72 shrink-0 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-muted)]/50 p-3">
          <button
            type="button"
            onClick={handleNewChat}
            className="cursor-pointer flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#FF0033] to-[#C90024] text-white text-sm font-semibold shadow-sm hover:opacity-95 transition-opacity"
          >
            <Plus className="w-4 h-4" />
            <span>New Chat</span>
          </button>

          <div className="relative mt-3">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={historySearch}
              onChange={(e) => setHistorySearch(e.target.value)}
              placeholder="Search chats..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs focus:outline-none"
            />
          </div>

          <div className="flex-1 overflow-y-auto mt-3 space-y-1">
            {filteredSessions.map((session) => (
              <button
                key={session.id}
                type="button"
                onClick={() => {
                  stopGeneration()
                  setActiveSessionId(session.id)
                }}
                className={cn(
                  'cursor-pointer w-full text-left p-2.5 rounded-xl transition-colors',
                  session.id === activeSessionId
                    ? 'bg-[var(--bg-surface)] border border-[#FF0033]/30 shadow-xs'
                    : 'hover:bg-[var(--bg-surface)]/70',
                )}
              >
                <p className="title-4 truncate text-[var(--text-primary)]">{session.title}</p>
                <p className="caption-3 text-[var(--text-muted)] mt-0.5">{session.updatedAt}</p>
              </button>
            ))}
          </div>
        </aside>
      )}

      {/* Central Conversation Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Chat Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setHistoryOpen(!historyOpen)}
              aria-label="Toggle chat history"
              className="hidden md:inline-flex cursor-pointer p-1.5 rounded-lg hover:bg-[var(--bg-muted)] text-[var(--text-secondary)]"
            >
              {historyOpen ? (
                <PanelLeftClose className="w-4 h-4" />
              ) : (
                <PanelLeftOpen className="w-4 h-4" />
              )}
            </button>
            <div className="w-8 h-8 rounded-xl bg-[#FF1744] text-white flex items-center justify-center">
              <Bot className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="title-4">Ask boAt AI</h1>
                <span
                  className={cn(
                    'px-2 py-0.5 rounded-full text-[10px] font-bold',
                    aiStatus?.gemini_configured
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                      : 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
                  )}
                >
                  {aiStatus?.gemini_configured ? 'AI shopping' : 'Catalog search'}
                </span>
              </div>
              <p className="caption-3 text-[var(--text-muted)]">English · தமிழ் · Tanglish</p>
            </div>
            <SoundWaveVisualizer
              bars={5}
              color="#FF1744"
              paused={!isTyping}
              className="hidden sm:inline-flex h-4 ml-2"
            />
          </div>

          <button
            type="button"
            onClick={handleNewChat}
            className="cursor-pointer inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#FF0033] text-white text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" /> New
          </button>
        </div>

        {/* Compact Requirement Summary Bar */}
        {activeRequirements.length > 0 && (
          <div className="req-summary-bar" aria-label="Active shopping requirements">
            {activeRequirements.map((req) => (
              <span key={`${req.key}-${req.value}`} className="req-pill">
                {renderChipIcon(req.icon)}
                <span className="opacity-70">{req.key}:</span>
                <strong>{req.value}</strong>
              </span>
            ))}
          </div>
        )}

        {/* Messages Scroll Area */}
        <div className="conversation relative flex-1 overflow-y-auto p-3 md:p-5 space-y-6">
          {activeSession.messages.length === 1 && <Discovery products={products} ask={sendMessage} />}
          {activeSession.messages
            .filter((m) => m.id !== INITIAL_WELCOME_MESSAGE.id)
            .map((msg, idx) => (
              <div
                key={msg.id}
                data-message=""
                className={cn('flex gap-3', msg.role === 'user' ? 'justify-end' : 'justify-start')}
              >
                {msg.role === 'assistant' && (
                  <div className="w-8 h-8 rounded-xl bg-[#FF0033]/10 text-[#FF0033] flex items-center justify-center shrink-0 mt-1">
                    <Sparkles className="w-4 h-4" />
                  </div>
                )}

                <div
                  className={cn(
                    'min-w-0 space-y-3',
                    msg.role === 'user'
                      ? 'max-w-[88%] rounded-2xl px-4 py-3 bg-gradient-to-r from-[#FF0033] to-[#C90024] text-white rounded-tr-sm'
                      : msg.isError
                        ? 'bg-red-500/10 border border-red-500/30 text-[var(--text-primary)]'
                        : 'answer',
                  )}
                >
                  {msg.isError && (
                    <div className="flex items-center gap-2 text-red-500 text-xs font-semibold">
                      <AlertCircle className="w-4 h-4" />
                      <span>Search unavailable</span>
                    </div>
                  )}

                  {msg.role === 'user' ? (
                    <p className="body-5 text-white">{msg.content}</p>
                  ) : (
                    msg.responseType === 'support' ? (
                      <section className="rounded-xl border-l-2 border-[#ff1744] bg-[var(--bg-surface)] p-4">{renderMarkdownWithCitations(msg)}</section>
                    ) : renderMarkdownWithCitations(msg)
                  )}

                  {msg.choices && msg.choices.length > 0 && (
                    <ChatResults
                      items={msg.choices}
                      analysis={msg.analysis}
                      isDetails={msg.responseType === 'details'}
                      selected={selected}
                      toggle={toggle}
                    />
                  )}
                  {msg.emailQuestion && <form onSubmit={async e=>{
                    e.preventDefault()
                    const email=new FormData(e.currentTarget).get('email')
                    const r=await fetch(`${API_BASE}/api/customer/updates/`+msg.emailQuestion,{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,consent:true})})
                    setNotice(r.ok?'Email update requested.':'Could not save your request.')
                  }}><label>Email for this question only <input name="email" type="email" required/></label><button>Request email update</button></form>}
                  {/* Expandable Sources Used Section */}
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="pt-2 border-t border-[var(--border-subtle)]">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedSources((prev) => ({ ...prev, [msg.id]: !prev[msg.id] }))
                        }
                        className="cursor-pointer flex items-center justify-between w-full text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      >
                        <span className="flex items-center gap-1.5">
                          <FileText className="w-3.5 h-3.5 text-[#FF0033]" />
                          Sources used ({msg.sources.length} sources)
                        </span>
                        {expandedSources[msg.id] ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </button>

                      {expandedSources[msg.id] && (
                        <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {msg.sources.map((src) => {
                            const isHi = highlightedSource === `${msg.id}-${src.number}`
                            return (
                              <div
                                key={src.number}
                                className={cn(
                                  'flex items-center gap-2.5 p-2.5 rounded-xl border bg-[var(--bg-surface)] transition-all',
                                  isHi
                                    ? 'border-[#FF0033] ring-2 ring-[#FF0033]/30'
                                    : 'border-[var(--border-subtle)]',
                                )}
                              >
                                <span className="w-6 h-6 rounded-md bg-[#FF0033]/10 text-[#FF0033] text-xs font-bold flex items-center justify-center shrink-0">
                                  {src.number}
                                </span>
                                {src.thumbnail && (
                                  <img
                                    src={src.thumbnail}
                                    alt={src.title}
                                    className="w-8 h-8 rounded object-contain bg-white shrink-0"
                                  />
                                )}
                                <div className="min-w-0 flex-1">
                                  <p className="caption-1 truncate">{src.title}</p>
                                  <p className="caption-3 text-[var(--text-muted)] truncate">
                                    {src.domain} • Verified {src.verifiedAt}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() =>
                                    /^https?:\/\//i.test(src.url) &&
                                    window.open(src.url, '_blank', 'noopener,noreferrer')
                                  }
                                  className="cursor-pointer px-2 py-1 rounded-lg bg-[var(--bg-muted)] hover:bg-[#FF0033] hover:text-white text-[11px] font-semibold shrink-0 transition-colors"
                                >
                                  Open Source
                                </button>
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Animated Preference / Follow-up Suggestion Chips */}
                  {msg.role === 'assistant' && msg.preferenceChips && msg.preferenceChips.length > 0 ? (
                    <div className="pref-chips-wrap">
                      {msg.preferenceChips.map((chip, cIdx) => (
                        <motion.button
                          key={chip.label}
                          type="button"
                          initial={{ opacity: 0, y: 6, scale: 0.96 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          transition={{ duration: 0.18, delay: cIdx * 0.04 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => sendMessage(chip.value)}
                          className="chat-chip pref-chip"
                        >
                          {renderChipIcon(chip.icon)}
                          <span>{chip.label}</span>
                        </motion.button>
                      ))}
                    </div>
                  ) : (
                    msg.role === 'assistant' && msg.followUps && msg.followUps.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {msg.followUps.map((fu) => (
                          <button
                            key={fu}
                            type="button"
                            onClick={() => sendMessage(fu)}
                            className="chat-chip"
                          >
                            {fu}
                          </button>
                        ))}
                      </div>
                    )
                  )}

                  {/* Assistant Action Bar */}
                  {msg.role === 'assistant' && idx > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[var(--text-muted)]">
                      <span>{msg.timestamp}</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleCopy(msg.id, msg.content)}
                          aria-label="Copy response"
                          className="cursor-pointer p-1.5 rounded-lg hover:bg-[var(--bg-surface)]"
                        >
                          {copiedId === msg.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRegenerate(idx + 1)}
                          aria-label="Regenerate response"
                          className="cursor-pointer p-1.5 rounded-lg hover:bg-[var(--bg-surface)]"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setFeedback((f) => ({ ...f, [msg.id]: 'up' }))
                            void sendChatFeedback(activeSessionId, 'up')
                          }}
                          aria-label="Helpful response"
                          className={cn(
                            'cursor-pointer p-1.5 rounded-lg hover:bg-[var(--bg-surface)]',
                            feedback[msg.id] === 'up' && 'text-emerald-500',
                          )}
                        >
                          <ThumbsUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setFeedback((f) => ({ ...f, [msg.id]: 'down' }))
                            void sendChatFeedback(activeSessionId, 'down')
                          }}
                          aria-label="Unhelpful response"
                          className={cn(
                            'cursor-pointer p-1.5 rounded-lg hover:bg-[var(--bg-surface)]',
                            feedback[msg.id] === 'down' && 'text-[#FF0033]',
                          )}
                        >
                          <ThumbsDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}

          {/* Typing & Live LangGraph Step Indicator + Stop Control */}
          {isTyping && (
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-[#FF1744]/10 text-[#FF1744] flex items-center justify-center">
                <Bot className="w-4 h-4" />
              </div>
              <div className="px-4 py-2.5 rounded-2xl bg-[var(--bg-muted)] flex items-center gap-3">
                <div className="skeleton-shimmer flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#FF1744] animate-bounce" />
                  <span className="w-2 h-2 rounded-full bg-[#FF1744] animate-bounce [animation-delay:150ms]" />
                  <span className="w-2 h-2 rounded-full bg-[#FF1744] animate-bounce [animation-delay:300ms]" />
                </div>
                {liveStep && (
                  <span className="text-xs font-medium text-[var(--text-secondary)]">
                    Checking catalog…
                  </span>
                )}
                <button
                  type="button"
                  onClick={stopGeneration}
                  className="cursor-pointer px-2.5 py-0.5 rounded-full bg-[#FF1744]/15 text-[#FF1744] text-[11px] font-bold hover:bg-[#FF1744] hover:text-white transition-colors"
                >
                  Stop
                </button>
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Availability notice */}
        {notice && (
          <div className="mx-4 mb-2 px-3.5 py-2 rounded-xl bg-[#FFF0F3] dark:bg-[#FF0033]/15 text-[#C90024] dark:text-red-300 text-xs flex items-center justify-between">
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice(null)} className="cursor-pointer font-bold">
              Dismiss
            </button>
          </div>
        )}

        {selected.length > 0 && (
          <div className="selection">
            <span>{selected.length} of 4</span>
            <button onClick={() => select([])}>Clear</button>
            <button
              disabled={isTyping || selected.length < 2}
              onClick={() => {
                void sendMessage('Compare selected', selected)
                select([])
              }}
            >
              Compare selected
            </button>
          </div>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            sendMessage(input)
          }}
          className="p-3 md:p-4 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-1.5"
        >
          <p className="text-[10.5px] text-center text-[var(--text-muted)]">
            Chats may be saved &amp; reviewed to improve boAt AI service quality.
          </p>
          <div className="flex items-center gap-2 p-1.5 rounded-full bg-[var(--bg-muted)] border border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => setNotice('Attachments are unavailable.')}
              aria-label="Attach file placeholder"
              className="cursor-pointer p-2 rounded-full text-[var(--text-muted)] hover:text-[#FF0033]"
            >
              <Paperclip className="w-4 h-4" />
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={1500}
              placeholder={isLoading ? 'Loading catalog…' : 'Ask about boAt products…'}
              className="min-w-0 flex-1 bg-transparent text-sm px-2 py-1.5 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setNotice('Voice input is unavailable.')}
              aria-label="Voice input placeholder"
              className="cursor-pointer p-2 rounded-full text-[var(--text-muted)] hover:text-[#FF0033]"
            >
              <Mic className="w-4 h-4" />
            </button>
            <button
              type="submit"
              disabled={!input.trim() || isTyping || isLoading}
              aria-label="Send message"
              className="cursor-pointer p-2.5 rounded-full bg-gradient-to-r from-[#FF0033] to-[#C90024] text-white disabled:opacity-45 transition-opacity"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
