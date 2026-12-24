import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Check, Plus, ChevronDown } from 'lucide-react'
import { Photo } from './Photo'
import { ProductDetailChatCard } from './ProductDetailChatCard'
import { formatINR } from '@/lib/utils'

export type Choice = {
  product_id: string
  name: string
  price: number
  original_price?: number
  discount_percentage?: number
  in_stock: boolean | null
  variant_id?: string
  variant_title?: string
  local_image_path?: string
  image_url?: string
  product_url?: string
  specifications: Record<string, string>
  recommendation_reason?: string
  fit_label?: string
  description?: string
  warranty?: string
  gallery_images?: string[]
  variants?: { variant_id?: string; title?: string; color?: string }[]
}
export type Analysis = {
  rows: { label: string; values: Record<string, string> }[]
  summary_by_need: string[]
  verdict: string
  tradeoffs: Record<string, { pros: string[]; cons: string[] }>
}
function detail(p: Choice) {
  return (
    '/product/' +
    encodeURIComponent(p.product_id) +
    (p.variant_id ? '?variant=' + encodeURIComponent(p.variant_id) : '')
  )
}
function Picture({ p }: { p: Choice }) {
  return (
    <Link to={detail(p)}>
      <Photo
        loading="lazy"
        src={p.image_url || (p.local_image_path ? '/api/media/' + p.local_image_path : undefined)}
        fallback={p.local_image_path ? '/api/media/' + p.local_image_path : '/images/products/rockerz-450.jpg'}
        alt={p.name}
      />
    </Link>
  )
}
export function ChatResults({
  items,
  analysis,
  isDetails,
  selected,
  toggle,
}: {
  items: Choice[]
  analysis?: Analysis
  isDetails?: boolean
  selected: string[]
  toggle: (id: string) => void
}) {
  const [more, show] = useState(false)
  const [open, expand] = useState('')
  const [diff, filter] = useState(false)
  if (isDetails && items.length === 1 && !analysis) {
    return <ProductDetailChatCard item={items[0]} selected={selected} toggle={toggle} />
  }
  if (analysis) {
    const rows = analysis.rows.filter((r) => !diff || new Set(Object.values(r.values)).size > 1)
    return (
      <section className="matrix">
        <div className="matrix-title">
          <h3>Side by side</h3>
          <label>
            <input type="checkbox" checked={diff} onChange={(e) => filter(e.target.checked)} />{' '}
            Differences only
          </label>
        </div>
        <div className="models" style={{ '--n': items.length } as React.CSSProperties}>
          {items.map((p, i) => (
            <div key={p.product_id}>
              <Picture p={p} />
              <b>
                {i + 1}. {p.name}
              </b>
              <strong>{formatINR(p.price)}</strong>
            </div>
          ))}
        </div>
        <table>
          <thead>
            <tr>
              <th>Specification</th>
              {items.map((p) => (
                <th key={p.product_id}>{p.name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label} className={new Set(Object.values(r.values)).size > 1 ? 'different' : ''}>
                <th>{r.label}</th>
                {items.map((p, i) => (
                  <td key={p.product_id} data-model={i + 1 + '. ' + p.name}>
                    {r.values[p.product_id] || 'Not specified'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p>No verified differences in these fields.</p>}
        <h3>Trade-offs</h3>
        <div className="trade">
          {items.map((p) => {
            const t = analysis.tradeoffs[p.product_id]
            return (
              <div key={p.product_id}>
                <b>{p.name}</b>
                <p>
                  <strong>Advantage</strong> · {t?.pros.join(', ') || 'Not specified'}
                </p>
                <p>
                  <strong>Drawback</strong> · {t?.cons.join(', ') || 'Not specified'}
                </p>
              </div>
            )
          })}
        </div>
        {analysis.summary_by_need.slice(1).map((x) => (
          <p key={x}>{x}</p>
        ))}
        <div className="verdict">
          <small>boAt AI · Verdict</small>
          <p>{analysis.verdict}</p>
        </div>
      </section>
    )
  }
  return (
    <section className="answers">
      <div className="choices-grid">
        <AnimatePresence initial>
          {items.slice(0, more ? items.length : 3).map((p, i) => {
            const id = p.product_id,
              chosen = selected.includes(id)
            return (
              <motion.article
                layout="position"
                key={id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ type: 'spring', stiffness: 320, damping: 30, delay: (i % 3) * 0.05 }}
                whileHover={{ rotateX: 1.5, rotateY: -2, y: -3 }}
                className={chosen ? 'picked' : ''}
              >
                <Picture p={p} />
                {p.fit_label && (
                  <span className="fit-badge">{p.fit_label}</span>
                )}
                {p.product_url && (
                  <a
                    className="evidence-link"
                    aria-label={'Official source ' + (i + 1)}
                    href={p.product_url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    [{i + 1}] ↗
                  </a>
                )}
                <div className="choice-body">
                  <Link to={detail(p)}>
                    <h4>{p.name}</h4>
                  </Link>
                  <div>
                    <strong>{formatINR(p.price)}</strong> ·{' '}
                    {p.in_stock === true
                      ? 'In stock'
                      : p.in_stock === false
                        ? 'Out of stock'
                        : 'Stock not specified'}
                  </div>
                  <dl>{Object.entries(p.specifications).slice(0, 2).map(([key, value]) => (
                    <div key={key}><dt className="text-xs opacity-70">{key.replaceAll('_', ' ')}</dt><dd>{value}</dd></div>
                  ))}</dl>
                  <p>{p.recommendation_reason}</p>
                  <div className="choice-actions">
                    <button onClick={() => expand(open === id ? '' : id)} aria-expanded={open === id}>
                      Specs <ChevronDown size={14} />
                    </button>
                    <motion.button
                      whileTap={{ scale: 0.92 }}
                      aria-pressed={chosen}
                      disabled={!chosen && selected.length === 4}
                      onClick={() => toggle(id)}
                    >
                      {chosen ? <Check size={14} /> : <Plus size={14} />}
                      {chosen ? 'Selected' : 'Compare'}
                    </motion.button>
                  </div>
                  <AnimatePresence>
                    {open === id && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="choice-specs"
                      >
                        {p.variant_title && <p>Variant · {p.variant_title}</p>}
                        {Object.entries(p.specifications).map(([key, v]) => (
                          <p key={key}>
                            {key.replaceAll('_', ' ')} · {v}
                          </p>
                        ))}
                        {!Object.keys(p.specifications).length && <p>Not specified</p>}
                        <Link to={detail(p)}>View details →</Link>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.article>
            )
          })}
        </AnimatePresence>
      </div>
      {items.length > 3 && (
        <button className="expand-list" onClick={() => show(!more)}>
          {more ? 'Show less' : 'Show more (' + (items.length - 3) + ')'}
        </button>
      )}
    </section>
  )
}
