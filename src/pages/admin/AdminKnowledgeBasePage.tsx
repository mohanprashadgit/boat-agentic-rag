import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, ExternalLink, FileText, MapPin, Phone, Search } from 'lucide-react'
import { type KBDocument } from '@/data/adminMock'
import { useKnowledgeData } from '@/hooks/useCatalogData'
import { fetchCustomerCare, fetchServiceCenters, knowledgeGaps } from '@/services/api'
import { cn } from '@/lib/utils'

const CATEGORIES = [
  'All',
  'FAQ',
  'Warranty',
  'Delivery & Orders',
  'Returns & Refunds',
  'Troubleshooting',
  'Policy',
  'Support',
  'Company',
  'Customer Care',
  'Service Centres',
] as const

export function AdminKnowledgeBasePage() {
  const { docs: allDocs } = useKnowledgeData()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('All')
  const [selectedDoc, setSelectedDoc] = useState<KBDocument>(allDocs[0])
  const [careRecords, setCareRecords] = useState<any[]>([])
  const [serviceCenters, setServiceCenters] = useState<any[]>([])
  const [showRawJson, setShowRawJson] = useState(false)

  useEffect(() => {
    fetchCustomerCare().then(setCareRecords)
    fetchServiceCenters().then(setServiceCenters)
  }, [])

  const [gaps, setGaps] = useState<Awaited<ReturnType<typeof knowledgeGaps>>>()
  const [gapError, setGapError] = useState(false)
  const refreshGaps = (id?: string, action?: 'resolved' | 'dismissed', resolution='') =>
    knowledgeGaps(id, action, resolution).then(data => { setGaps(data); setGapError(false) }).catch(() => setGapError(true))
  useEffect(() => { void refreshGaps() }, [])
  const filtered = useMemo(() => {
    return allDocs.filter((doc) => {
      if (category !== 'All' && category !== 'Customer Care' && category !== 'Service Centres') {
        if (!doc.category.toLowerCase().includes(category.toLowerCase())) return false
      }
      if (
        query.trim() &&
        !doc.title.toLowerCase().includes(query.toLowerCase()) &&
        !doc.previewChunks.some((c) => c.text.toLowerCase().includes(query.toLowerCase()))
      ) {
        return false
      }
      return true
    })
  }, [allDocs, category, query])

  const filteredCentres = useMemo(() => {
    if (!query.trim()) return serviceCenters
    const q = query.toLowerCase()
    return serviceCenters.filter(
      (c) =>
        String(c.centre_name || '').toLowerCase().includes(q) ||
        String(c.address || '').toLowerCase().includes(q) ||
        String(c.pin_code || '').includes(q)
    )
  }, [query, serviceCenters])

  const activeDoc = allDocs.find((d) => d.id === selectedDoc?.id) ?? filtered[0] ?? allDocs[0]

  const downloadDoc = () => {
    if (!activeDoc) return
    const blob = new Blob([JSON.stringify(activeDoc, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${activeDoc.id}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      <details className="glass-panel rounded-2xl p-4"><summary className="cursor-pointer font-bold">Knowledge Gaps</summary>
        {gapError && <button onClick={() => refreshGaps()}>Unable to load alerts · Retry</button>}
        {gaps && <><p className="my-3">{gaps.rate === null ? 'No evaluated queries yet' : `${gaps.rate}% unanswered · ${gaps.unanswered} of ${gaps.evaluated} evaluated queries`}</p>
          {gaps.items.map(g => <article className="border-t py-3" key={g.id}><strong>{g.missing}</strong>
            <p>{g.category} · {g.frequency} occurrences · {new Date(g.timestamp).toLocaleString()} · {g.status}</p>
            {g.status === 'open' && <div className="flex gap-4"><button onClick={() => refreshGaps(g.id,'resolved',g.pending ? window.prompt('Verified resolution to email subscribers') || '' : '')}>Resolve</button><button onClick={() => refreshGaps(g.id,'dismissed')}>Dismiss</button></div>}
          </article>)}</>}
      </details>
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Link
            to="/admin/catalog"
            className="px-3 py-1 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[#FF0033]"
          >
            Product Catalog
          </Link>
          <span className="px-3 py-1 rounded-full bg-[#FF0033] text-white text-xs font-semibold">
            Knowledge Base ({allDocs.length})
          </span>
        </div>
        <h1 className="heading-4">Knowledge Base Explorer</h1>
        <p className="body-6 text-[var(--text-secondary)]">
          Verified FAQs, warranty, delivery, returns, customer care contacts, and authorized service centres.
        </p>
      </div>

      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={cn(
                'cursor-pointer px-3 py-1.5 rounded-full text-xs font-semibold transition-colors',
                category === cat
                  ? 'bg-[#FF0033] text-white'
                  : 'bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)]'
              )}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative min-w-[240px]">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search docs, city, or PIN..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs focus:outline-none"
          />
        </div>
      </div>

      {category === 'Customer Care' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {careRecords.map((c, idx) => (
            <div key={idx} className="glass-panel rounded-2xl p-4 space-y-2 text-xs">
              <div className="flex items-center gap-2 text-[#FF0033] font-bold">
                <Phone className="w-4 h-4" /> Official Contact Record
              </div>
              {c.phones?.length > 0 && <p><strong>Phones:</strong> {c.phones.join(', ')}</p>}
              {c.emails?.length > 0 && <p><strong>Emails:</strong> {c.emails.join(', ')}</p>}
              {c.whatsapp_links?.length > 0 && <p className="truncate"><strong>WhatsApp:</strong> {c.whatsapp_links[0]}</p>}
              <a href={c.source_url} target="_blank" rel="noreferrer" className="text-[#FF0033] underline block truncate">
                {c.source_url}
              </a>
            </div>
          ))}
        </div>
      ) : category === 'Service Centres' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCentres.map((sc) => (
            <div key={sc.service_center_id} className="glass-panel rounded-2xl p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-bold text-[#FF0033]">
                  <MapPin className="w-4 h-4" /> {sc.centre_name}
                </span>
                {sc.pin_code && (
                  <span className="px-2 py-0.5 rounded-full bg-[var(--bg-muted)] font-mono-data">
                    PIN {sc.pin_code}
                  </span>
                )}
              </div>
              <p className="text-[var(--text-secondary)]">{sc.address}</p>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[600px] overflow-y-auto pr-1">
            {filtered.slice(0, 40).map((doc) => (
              <button
                key={doc.id}
                type="button"
                onClick={() => setSelectedDoc(doc)}
                className={cn(
                  'cursor-pointer text-left glass-panel rounded-2xl p-4 transition-all',
                  activeDoc?.id === doc.id
                    ? 'border-[#FF0033] ring-2 ring-[#FF0033]/20'
                    : 'hover:border-[#FF0033]/35'
                )}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="p-2 rounded-xl bg-[#FFF0F3] text-[#FF0033] dark:bg-[#FF0033]/15">
                    <FileText className="w-4 h-4" />
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 text-[10px] font-bold">
                    Not Embedded
                  </span>
                </div>
                <h2 className="title-4 line-clamp-2">{doc.title}</h2>
                <p className="caption-3 text-[var(--text-muted)] mt-1">
                  {doc.category} • {doc.chunks} chunks
                </p>
              </button>
            ))}
          </div>

          {activeDoc && (
            <div className="lg:col-span-6 glass-panel rounded-2xl p-5 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="caption-1 text-[#FF0033]">{activeDoc.category}</span>
                  <h2 className="heading-6 mt-0.5">{activeDoc.title}</h2>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowRawJson(!showRawJson)}
                    className="cursor-pointer px-2.5 py-1 rounded-lg border border-[var(--border-subtle)] text-xs font-semibold"
                  >
                    {showRawJson ? 'Formatted' : 'Raw JSON'}
                  </button>
                  <button
                    type="button"
                    onClick={downloadDoc}
                    aria-label="Download document JSON"
                    className="cursor-pointer p-1.5 rounded-lg border border-[var(--border-subtle)]"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {showRawJson ? (
                <pre className="p-3.5 rounded-xl bg-[#101014] text-emerald-400 font-mono-data text-xs overflow-x-auto max-h-80">
                  {JSON.stringify(activeDoc, null, 2)}
                </pre>
              ) : (
                <div className="space-y-3">
                  <p className="title-4">Extracted Content</p>
                  {activeDoc.previewChunks.map((chunk) => (
                    <div
                      key={chunk.id}
                      className="p-3.5 rounded-xl bg-[var(--bg-muted)]/70 border border-[var(--border-subtle)] text-xs leading-relaxed"
                    >
                      {chunk.text}
                      <mark className="bg-[#FF0033]/15 text-[#C90024] dark:text-red-300 px-1 rounded">
                        {chunk.highlight}
                      </mark>
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-muted)]">
                <a
                  href={activeDoc.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono-data truncate hover:text-[#FF0033]"
                >
                  {activeDoc.sourceUrl}
                </a>
                <ExternalLink className="w-3.5 h-3.5 text-[#FF0033] shrink-0" />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
