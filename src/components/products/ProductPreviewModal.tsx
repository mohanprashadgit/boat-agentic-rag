import {Photo} from './Photo'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Bot,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Scale,
  ShieldCheck,
  X,
} from 'lucide-react'
import { type Product } from '@/data/products'
import { calcDiscountPercent, cn, formatINR } from '@/lib/utils'
import { useApp } from '@/context/AppContext'

interface ProductPreviewModalProps {
  product: Product | null
  onClose: () => void
  showAdminMeta?: boolean
}

export function ProductPreviewModal({
  product,
  onClose,
  showAdminMeta = false,
}: ProductPreviewModalProps) {
  const { compareIds, toggleCompare } = useApp()
  const navigate = useNavigate()
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0)
  const [selectedImage, setSelectedImage] = useState(0)
  const [expandedDesc, setExpandedDesc] = useState(false)

  useEffect(() => {
    setSelectedVariantIdx(0)
    setSelectedImage(0)
    setExpandedDesc(false)
  }, [product?.product_id])

  useEffect(() => {
    if (!product) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, product])

  const variants = product?.variants ?? []
  const activeVariant = variants[selectedVariantIdx] ?? null

  const gallery = useMemo(() => {
    if (!product) return []
    const imgs = [...(product.gallery_images ?? [])]
    const vImg = activeVariant?.local_image_path || (selectedVariantIdx===0 ? product.image_url : activeVariant?.image_url)
    return [...new Set([vImg || product.image_url, ...imgs])]
  }, [activeVariant, selectedVariantIdx, product])

  if (!product) return null

  const displayPrice = activeVariant?.price ?? product.price
  const displayOrigPrice = activeVariant?.original_price ?? product.original_price
  const discount = calcDiscountPercent(displayPrice, displayOrigPrice)
  const displayStock =
    activeVariant?.in_stock === false
      ? 'Out of Stock'
      : activeVariant?.in_stock === true
      ? 'In Stock'
      : product.stock_status
  const displaySku = activeVariant?.sku ?? product.sku ?? product.product_id
  const isCompared = compareIds.includes(product.product_id)

  const rawSpecItems: [string, string][] = [
    ['Battery', product.specifications.battery_life],
    ['Driver / Display', product.specifications.driver_size],
    ['Connectivity', product.specifications.bluetooth],
    ['ANC / Calling', product.specifications.anc],
    ['Water Resistance', product.specifications.water_resistance],
    ['Warranty', product.warranty || product.specifications.warranty],
  ]
  const displayed = new Set(rawSpecItems.map(([, value]) => value))
  const additional = Object.entries(product.raw_specifications ?? {}).filter(([, value]) => !displayed.has(value))
  const specItems = [...rawSpecItems, ...additional.map(([key, value]) => [key.replaceAll('_', ' '), value])].filter(([, val]) => val && val !== 'Not Available' && val !== 'N/A')

  const desc = product.description || ''
  const isLongDesc = desc.length > 180
  const shownDesc = expandedDesc || !isLongDesc ? desc : `${desc.slice(0, 180).trim()}...`

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${product.name} preview`}
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4"
    >
      <div
        className="fixed inset-0 bg-black/65 backdrop-blur-xs"
        onClick={onClose}
      />

      <div className="relative z-10 w-[94vw] md:w-[88vw] max-w-[1100px] max-h-[90dvh] flex flex-col rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-2xl overflow-hidden">
        {/* Sticky Top Bar */}
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-[var(--border-subtle)] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="px-2.5 py-0.5 rounded-full bg-[#FFF0F3] text-[#C90024] text-xs font-semibold shrink-0">
              {product.category}
            </span>
            <span
              className={cn(
                'px-2.5 py-0.5 rounded-full text-xs font-semibold shrink-0',
                displayStock === 'In Stock'
                  ? 'bg-emerald-500/10 text-emerald-600'
                  : 'bg-amber-500/10 text-amber-600'
              )}
            >
              {displayStock}
            </span>
            <span className="hidden sm:inline caption-3 text-[var(--text-muted)] font-mono-data truncate">
              SKU: {displaySku}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close product preview"
            className="cursor-pointer p-2 rounded-full hover:bg-[var(--bg-muted)] text-[var(--text-secondary)] transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Two-Column Body */}
        <div className="flex-1 overflow-y-auto p-5 md:p-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            {/* Left Column: Large Product Image & Gallery */}
            <div className="md:col-span-5 space-y-3">
              <div className="relative h-72 sm:h-80 md:h-96 rounded-2xl bg-[var(--bg-muted)] border border-[var(--border-subtle)] flex items-center justify-center p-5 overflow-hidden">
                <Photo
                  key={gallery[selectedImage] ?? product.image_url}
                  fallback={product.image_url} src={gallery[selectedImage] ?? product.image_url}
                  alt={product.name}
                  className="h-full max-w-full w-auto object-contain transition-all duration-300"
                />
                {gallery.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setSelectedImage((i) => (i - 1 + gallery.length) % gallery.length)}
                      aria-label="Previous image"
                      className="cursor-pointer absolute left-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-black/10 hover:bg-black/20 text-[#101014]"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedImage((i) => (i + 1) % gallery.length)}
                      aria-label="Next image"
                      className="cursor-pointer absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-black/10 hover:bg-black/20 text-[#101014]"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>

              {gallery.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {gallery.map((img, i) => (
                    <button
                      key={img + i}
                      type="button"
                      onClick={() => setSelectedImage(i)}
                      className={cn(
                        'cursor-pointer w-14 h-14 shrink-0 rounded-xl bg-white p-1.5 border transition-all',
                        selectedImage === i
                          ? 'border-[#FF0033] ring-2 ring-[#FF0033]/25'
                          : 'border-[var(--border-subtle)]'
                      )}
                    >
                      <Photo fallback={product.image_url} src={img} alt="" className="w-full h-full object-contain" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Right Column: Name, Price, Variants, Description, Specs */}
            <div className="md:col-span-7 space-y-4">
              <div>
                <h2 className="text-xl sm:text-2xl md:text-3xl font-bold leading-tight text-[var(--text-primary)]">{product.name}</h2>
                <p className="caption-2 text-[var(--text-muted)] mt-0.5">
                  {activeVariant ? activeVariant.title : product.subtitle}
                </p>
              </div>

              <div className="flex flex-wrap items-baseline gap-2.5">
                <span className="heading-4 text-[#FF0033] font-mono-data">
                  {formatINR(displayPrice)}
                </span>
                {displayOrigPrice > displayPrice && (
                  <span className="text-base line-through text-[var(--text-muted)] font-mono-data">
                    {formatINR(displayOrigPrice)}
                  </span>
                )}
                {discount > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full bg-[#FFF0F3] text-[#C90024] text-xs font-bold">
                    {discount}% OFF
                  </span>
                )}
              </div>

              {/* Colors / Variants */}
              {variants.length > 0 && (
                <div className="space-y-1.5">
                  <p className="caption-1 text-[var(--text-secondary)]">
                    Colors / Variants ({variants.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {variants.map((v, idx) => {
                      const active = idx === selectedVariantIdx
                      const disabled = v.in_stock === false
                      return (
                        <button
                          key={v.variant_id || v.title + idx}
                          type="button"
                          disabled={disabled}
                          onClick={() => {
                            setSelectedVariantIdx(idx)
                            setSelectedImage(0)
                          }}
                          className={cn(
                            'cursor-pointer px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all',
                            active
                              ? 'border-[#FF0033] bg-[#FFF0F3] text-[#C90024] dark:bg-[#FF0033]/15'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-muted)]/40 hover:border-[#FF0033]/40',
                            disabled && 'opacity-45 cursor-not-allowed line-through'
                          )}
                        >
                          {v.color || v.title}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Shortened Description with Expandable Read More */}
              {desc && (
                <div className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  <p>{shownDesc}</p>
                  {isLongDesc && (
                    <button
                      type="button"
                      onClick={() => setExpandedDesc(!expandedDesc)}
                      className="cursor-pointer mt-1 text-xs font-bold text-[#FF0033] hover:underline"
                    >
                      {expandedDesc ? 'Show Less' : 'Read More'}
                    </button>
                  )}
                </div>
              )}

              {/* Clean Responsive Specifications Grid */}
              {specItems.length > 0 && (
                <div className="space-y-1.5">
                  <p className="caption-1 text-[var(--text-secondary)]">Specifications</p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                    {specItems.map(([label, val]) => (
                      <div
                        key={label}
                        className="p-2.5 rounded-xl bg-[var(--bg-muted)]/60 border border-[var(--border-subtle)]"
                      >
                        <span className="text-[10px] text-[var(--text-muted)] block">{label}</span>
                        <span className="font-semibold line-clamp-1">{val}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Admin Extraction Metadata (when opened from Admin Catalog) */}
              {showAdminMeta && (
                <div className="p-3 rounded-xl bg-[var(--bg-muted)]/60 border border-[var(--border-subtle)] text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-600">
                      <ShieldCheck className="w-3.5 h-3.5" /> Verified: {product.last_updated}
                    </span>
                    <a
                      href={product.source_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[#FF0033] font-semibold hover:underline"
                    >
                      Official Source <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sticky Footer Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-5 py-3.5 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] shrink-0">
          <div className="flex flex-wrap items-center gap-2 flex-1">
            <Link
              to={`/product/${product.product_id}`}
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FF0033] to-[#C90024] text-white text-xs font-semibold hover:opacity-95 transition-opacity"
            >
              Open Full Product Page
            </Link>
            <button
              type="button"
              onClick={() => toggleCompare(product.product_id)}
              className={cn(
                'cursor-pointer inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border text-xs font-semibold',
                isCompared
                  ? 'border-[#FF0033] bg-[#FF0033]/10 text-[#FF0033]'
                  : 'border-[var(--border-subtle)] hover:bg-[var(--bg-muted)]'
              )}
            >
              <Scale className="w-3.5 h-3.5" />
              {isCompared ? 'Compared' : 'Compare'}
            </button>
            <button
              type="button"
              onClick={() => {
                onClose()
                navigate(`/chat?q=${encodeURIComponent(`Tell me about ${product.name}`)}`)
              }}
              className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#101014] text-white dark:bg-white dark:text-[#101014] text-xs font-semibold"
            >
              <Bot className="w-3.5 h-3.5" /> Ask AI
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
