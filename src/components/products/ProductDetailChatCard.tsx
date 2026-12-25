import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  BatteryCharging,
  Bluetooth,
  Check,
  ChevronDown,
  Droplets,
  ExternalLink,
  Plus,
  ShieldCheck,
  Sparkles,
  Volume2,
} from 'lucide-react'
import { Photo } from './Photo'
import type { Choice } from './ChatResults'
import { formatINR } from '@/lib/utils'

function specIcon(key: string) {
  const k = key.toLowerCase()
  if (k.includes('battery') || k.includes('playback') || k.includes('usage') || k.includes('standby') || k.includes('charging'))
    return <BatteryCharging className="w-3.5 h-3.5 text-[#FF0033] shrink-0" />
  if (k.includes('bluetooth') || k.includes('wireless'))
    return <Bluetooth className="w-3.5 h-3.5 text-sky-500 shrink-0" />
  if (k.includes('water') || k.includes('ip'))
    return <Droplets className="w-3.5 h-3.5 text-cyan-500 shrink-0" />
  if (k.includes('driver') || k.includes('anc') || k.includes('enc') || k.includes('watt'))
    return <Volume2 className="w-3.5 h-3.5 text-amber-500 shrink-0" />
  if (k.includes('warranty'))
    return <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
  return <Sparkles className="w-3.5 h-3.5 text-[#FF0033] shrink-0" />
}

export function ProductDetailChatCard({
  item,
  selected,
  toggle,
}: {
  item: Choice
  selected: string[]
  toggle: (id: string) => void
}) {
  const primaryImg = item.image_url || (item.local_image_path ? '/api/media/' + item.local_image_path : '')
  const gallery = Array.from(new Set([primaryImg, ...(item.gallery_images || [])].filter(Boolean)))
  const [activeImg, setActiveImg] = useState(gallery[0] || primaryImg)
  const [showAllSpecs, setShowAllSpecs] = useState(false)
  const chosen = selected.includes(item.product_id)

  const specEntries = Object.entries(item.specifications || {})
  const visibleSpecs = showAllSpecs ? specEntries : specEntries.slice(0, 6)
  const detailUrl =
    '/product/' +
    encodeURIComponent(item.product_id) +
    (item.variant_id ? '?variant=' + encodeURIComponent(item.variant_id) : '')

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5 shadow-sm space-y-4"
    >
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
        {/* Image Gallery */}
        <div className="md:col-span-5 space-y-2">
          <Link to={detailUrl} className="rounded-2xl bg-[var(--bg-muted)]/60 p-3 flex items-center justify-center h-48">
            <Photo
              src={activeImg}
              fallback={item.local_image_path ? '/api/media/' + item.local_image_path : undefined}
              alt={item.name}
              className="h-40 w-full object-contain"
            />
          </Link>
          {gallery.length > 1 && (
            <div className="flex flex-wrap gap-1.5">
              {gallery.slice(0, 5).map((img) => (
                <button
                  key={img}
                  type="button"
                  onClick={() => setActiveImg(img)}
                  className={`cursor-pointer w-11 h-11 rounded-xl border p-1 bg-white ${
                    activeImg === img ? 'border-[#FF0033] ring-1 ring-[#FF0033]/40' : 'border-[var(--border-subtle)]'
                  }`}
                >
                  <img src={img} alt="" loading="lazy" className="w-full h-full object-contain" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="md:col-span-7 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <Link to={detailUrl} className="hover:text-[#FF0033] transition-colors">
                <h3 className="title-3">{item.name}</h3>
              </Link>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                <strong className="text-lg font-extrabold text-[#FF0033]">{formatINR(item.price)}</strong>
                {item.original_price && item.original_price > item.price && (
                  <span className="text-xs line-through text-[var(--text-muted)]">
                    {formatINR(item.original_price)}
                  </span>
                )}
                {item.discount_percentage && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 text-[11px] font-bold">
                    {Math.round(item.discount_percentage)}% off
                  </span>
                )}
                <span className="px-2 py-0.5 rounded-full bg-[var(--bg-muted)] text-[11px] font-semibold">
                  {item.in_stock === true ? 'In stock' : item.in_stock === false ? 'Out of stock' : 'Stock not specified'}
                </span>
              </div>
            </div>
          </div>

          {item.description && (
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed line-clamp-3">
              {item.description}
            </p>
          )}

          {/* Colour Variants */}
          {item.variants && item.variants.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-[var(--text-muted)]">Variants:</span>
              {item.variants.slice(0, 6).map((v, idx) => (
                <span
                  key={v.variant_id || idx}
                  className="px-2 py-0.5 rounded-lg bg-[var(--bg-muted)] text-[11px] font-medium"
                >
                  {v.color || v.title}
                </span>
              ))}
            </div>
          )}

          {/* Spec Tiles */}
          {visibleSpecs.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {visibleSpecs.map(([k, v]) => (
                <div
                  key={k}
                  className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-[var(--bg-muted)]/60 text-xs"
                >
                  {specIcon(k)}
                  <span className="capitalize text-[var(--text-muted)]">{k.replaceAll('_', ' ')}:</span>
                  <strong className="ml-auto truncate">{v || 'Not specified'}</strong>
                </div>
              ))}
            </div>
          )}

          {item.warranty && (
            <p className="text-[11px] text-[var(--text-secondary)] flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              Warranty: <strong>{item.warranty}</strong>
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {specEntries.length > 6 && (
              <button
                type="button"
                onClick={() => setShowAllSpecs((s) => !s)}
                className="cursor-pointer inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[var(--bg-muted)] text-xs font-semibold"
              >
                {showAllSpecs ? 'Fewer specs' : `All specs (${specEntries.length})`}
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showAllSpecs ? 'rotate-180' : ''}`} />
              </button>
            )}
            <button
              type="button"
              onClick={() => toggle(item.product_id)}
              disabled={!chosen && selected.length === 4}
              className={`cursor-pointer inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold ${
                chosen ? 'bg-[#FF0033] text-white' : 'bg-[#FF0033]/12 text-[#FF0033]'
              }`}
            >
              {chosen ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              {chosen ? 'Selected' : 'Compare'}
            </button>
            {item.product_url && (
              <a
                href={item.product_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[var(--border-subtle)] text-xs font-semibold hover:text-[#FF0033]"
              >
                Official boAt Page <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  )
}
