import { fetchProduct } from '@/services/api'
import type { Product } from '@/data/products'
import {Photo,shortName} from '@/components/products/Photo'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Heart,
  Maximize2,
  Scale,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react'
import { useCatalogData } from '@/hooks/useCatalogData'
import { CinematicCarousel } from '@/components/products/CinematicCarousel'
import { calcDiscountPercent, cn, formatINR, getProductBackdropStyle } from '@/lib/utils'
import { useApp } from '@/context/AppContext'

export function ProductDetailsPage() {
  const { id } = useParams()
  const { products, isLoading } = useCatalogData()
  const [remote, setRemote] = useState<Product | null>(null)
  const [failed, setFailed] = useState(false)
  const cached = products.find(p => p.product_id === id)
  useEffect(() => {
    if (cached || !id) return
    const controller = new AbortController()
    setFailed(false)
    fetchProduct(id, controller.signal).then(setRemote).catch(() => {
      if (!controller.signal.aborted) setFailed(true)
    })
    return () => controller.abort()
  }, [cached, id])
  const product = cached || (remote?.product_id === id ? remote : null)
  if (!product) return <section className="p-8 text-center" role="status">{failed && !isLoading ? <>Product unavailable. <a href="/explore">Browse the catalog</a></> : 'Loading product…'}</section>
  return <ProductView key={product.product_id} product={product} allProducts={products} />
}

function ProductView({product, allProducts}: {product: Product; allProducts: Product[]}) {
  const [params]=useSearchParams()
  const requestedVariant=params.get('variant')
  const navigate = useNavigate()
  const { compareIds, toggleCompare, wishlistIds, toggleWishlist } = useApp()
  const variants = product.variants ?? []
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0)
  const [selectedImage, setSelectedImage] = useState(0)
  const [zoomOpen, setZoomOpen] = useState(false)
  const [sourceMsg, setSourceMsg] = useState(false)
  const [specsOpen, setSpecsOpen] = useState(true)
  const touchStartX = useRef<number | null>(null)

  useEffect(() => {
    setSelectedVariantIdx(Math.max(0,variants.findIndex(v=>v.variant_id===requestedVariant)))
    setSelectedImage(0)
  }, [product.product_id,requestedVariant,product.variants])

  const activeVariant = variants[selectedVariantIdx] ?? null
  const displayPrice = activeVariant?.price ?? product.price
  const displayOrigPrice = activeVariant?.original_price ?? product.original_price
  const displayStock =
    activeVariant?.in_stock === false
      ? 'Out of Stock'
      : activeVariant?.in_stock === true
      ? 'In Stock'
      : product.stock_status
  const displaySku = activeVariant?.sku ?? product.sku ?? product.product_id

  const gallery = useMemo(() => {
    const imgs = [...product.gallery_images]
    const vImg = activeVariant?.local_image_path || (selectedVariantIdx===0 ? product.image_url : activeVariant?.image_url)
    return [...new Set([vImg || product.image_url, ...imgs])]
  }, [activeVariant, selectedVariantIdx, product.gallery_images, product.image_url])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') setSelectedImage((i) => (i + 1) % gallery.length)
      if (e.key === 'ArrowLeft') setSelectedImage((i) => (i - 1 + gallery.length) % gallery.length)
      if (e.key === 'Escape') setZoomOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [gallery.length])

  const discount = calcDiscountPercent(displayPrice, displayOrigPrice)
  const isCompared = compareIds.includes(product.product_id)
  const isWished = wishlistIds.includes(product.product_id)

  // Dynamic category-specific specifications (never apply headphone specs to speakers/smartwatches)
  const specRows: [string, string][] = useMemo(() => {
    const s = product.specifications
    const base: [string, string][] = []
    if (
      product.category === 'Headphones' ||
      product.category === 'True Wireless Earbuds' ||
      product.category === 'Neckbands' ||
      product.category === 'Wired Earphones' ||
      product.category === 'Gaming Series'
    ) {
      base.push(
        ['Battery Life', s.battery_life],
        ['Driver Size', s.driver_size],
        ['Bluetooth Version', s.bluetooth],
        ['ANC / Calling', s.anc],
        ['Gaming Latency', s.gaming_latency],
        ['Water Resistance', s.water_resistance],
        ['Charging', s.charging]
      )
    } else if (
      product.category === 'Wireless Speakers' ||
      product.category === 'Party Speakers' ||
      product.category === 'Soundbars'
    ) {
      base.push(
        ['Playback / Power', s.battery_life],
        ['Output / Drivers', s.driver_size],
        ['Bluetooth / Connectivity', s.bluetooth],
        ['Water Resistance', s.water_resistance],
        ['Charging', s.charging]
      )
    } else if (product.category === 'Smart Watches') {
      base.push(
        ['Battery Life', s.battery_life],
        ['Display / Size', s.driver_size],
        ['Bluetooth Calling', s.bluetooth],
        ['Water Resistance', s.water_resistance],
        ['Charging', s.charging]
      )
    } else {
      base.push(['Connectivity', s.bluetooth], ['Charging / Power', s.charging])
    }
    base.push(['Warranty', product.warranty || s.warranty], ['SKU', displaySku])
    const shown = new Set(base.map(([, value]) => value))
    for (const [key, value] of Object.entries(product.raw_specifications ?? {})) {
      if (!shown.has(value)) base.push([key.replaceAll("_", " "), value])
    }
    return base.filter(([, val]) => val && val !== 'Not Available' && val !== 'N/A')
  }, [displaySku, product])

  const relatedProducts = useMemo(
    () => allProducts.filter((p) => p.category === product.category && p.product_id !== product.product_id),
    [allProducts, product.category, product.product_id]
  )

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="cursor-pointer inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--text-secondary)] hover:text-[#FF0033]"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Interactive Gallery (Product-colour-inspired backdrop + swipe) */}
        <div
          className="min-w-0 lg:col-span-5 rounded-[28px] border border-[var(--border-subtle)] p-5 space-y-4 shadow-sm"
          style={getProductBackdropStyle(product.accent_color)}
        >
          <div
            onTouchStart={(e) => {
              touchStartX.current = e.touches[0]?.clientX ?? null
            }}
            onTouchEnd={(e) => {
              if (touchStartX.current === null || gallery.length <= 1) return
              const diff = touchStartX.current - (e.changedTouches[0]?.clientX ?? touchStartX.current)
              touchStartX.current = null
              if (Math.abs(diff) > 36) {
                setSelectedImage((i) =>
                  diff > 0 ? (i + 1) % gallery.length : (i - 1 + gallery.length) % gallery.length
                )
              }
            }}
            className="relative h-[clamp(310px,40vw,530px)] rounded-2xl bg-white/50 flex items-center justify-center p-6 overflow-hidden group"
          >
            <Photo
              key={gallery[selectedImage] ?? product.image_url}
              fallback={product.image_url} src={gallery[selectedImage] ?? product.image_url}
              alt={product.name}
              className="w-full h-full object-contain transition-all duration-300"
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
            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              aria-label="Zoom product image"
              className="cursor-pointer absolute bottom-2.5 right-2.5 p-2 rounded-full bg-[#101014]/75 text-white opacity-80 group-hover:opacity-100 transition-opacity"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>

          <div className="flex gap-2.5 overflow-x-auto pb-1">
            {gallery.map((img, i) => (
              <button
                key={img + i}
                type="button"
                onClick={() => setSelectedImage(i)}
                className={cn(
                  'cursor-pointer w-16 h-16 shrink-0 rounded-xl bg-white p-2 border transition-all',
                  selectedImage === i
                    ? 'border-[#FF0033] ring-2 ring-[#FF0033]/25'
                    : 'border-[var(--border-subtle)]'
                )}
              >
                <Photo fallback={product.image_url} src={img} alt="" className="w-full h-full object-contain" />
              </button>
            ))}
          </div>
        </div>

        {/* Right Info + Interactive Variants (Curved Bottom Panel aesthetic) */}
        <div className="min-w-0 lg:col-span-7 glass-panel rounded-[28px] p-5 sm:p-6 space-y-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="px-3 py-1 rounded-full bg-[#FFF0F3] text-[#C90024] text-xs font-semibold">
              {product.category}{product.subcategory ? ` • ${product.subcategory}` : ''}
            </span>
            <span
              className={cn(
                'px-3 py-1 rounded-full text-xs font-semibold',
                displayStock === 'In Stock'
                  ? 'bg-emerald-500/10 text-emerald-600'
                  : 'bg-amber-500/10 text-amber-600'
              )}
            >
              {displayStock}
            </span>
          </div>

          <div>
            <h1 className="heading-3">{shortName(product.name)}</h1>
            <p className="body-2 text-[var(--text-secondary)] mt-1">
              {activeVariant ? `${activeVariant.title} • SKU: ${displaySku}` : product.name.split('|').slice(1).join(' · ')||product.subtitle.replace(' • Official Scraped','')}
            </p>
          </div>

          {product.rating > 0 && (
            <div className="flex items-center gap-2">
              <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/10 text-amber-600 text-xs font-bold">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                {product.rating}
              </div>
              <span className="caption-2 text-[var(--text-muted)]">
                {product.reviews_count} ratings
              </span>
            </div>
          )}

          <div className="flex items-baseline gap-3">
            <span className="heading-3 text-[#FF0033] font-mono-data">
              {formatINR(displayPrice)}
            </span>
            {displayOrigPrice > displayPrice && (
              <span className="text-lg line-through text-[var(--text-muted)] font-mono-data">
                {formatINR(displayOrigPrice)}
              </span>
            )}
            {discount > 0 && (
              <span className="px-2.5 py-1 rounded-full bg-[#FFF0F3] text-[#C90024] text-xs font-bold">
                {discount}% OFF
              </span>
            )}
          </div>

          {/* Interactive Color / Variant Selector */}
          {variants.length > 0 && (
            <div className="space-y-2">
              <p className="title-4">
                Available Colors / Variants ({variants.length})
              </p>
              <div className="flex flex-wrap gap-2">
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
                        'cursor-pointer px-3.5 py-2 rounded-xl border text-xs font-semibold transition-all',
                        active
                          ? 'border-[#FF0033] bg-[#FFF0F3] text-[#C90024] dark:bg-[#FF0033]/15'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[#FF0033]/40',
                        disabled && 'opacity-45 cursor-not-allowed line-through'
                      )}
                    >
                      {v.color || v.title}
                      {typeof v.price === 'number' ? ` • ${formatINR(v.price)}` : ''}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {product.description && (
            <details className="body-3 break-words text-[var(--text-secondary)]" open={product.description.length < 220}><summary className="cursor-pointer font-semibold">Product description</summary><p className="mt-2">{product.description}</p></details>
          )}

          {product.highlights.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {product.highlights.map((h) => (
                <span
                  key={h}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-muted)] text-xs font-semibold"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />
                  {h}
                </span>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() =>
                navigate(`/chat?q=${encodeURIComponent(`Tell me about ${product.name}`)}`)
              }
              className="cursor-pointer inline-flex items-center gap-2 px-5 py-3 rounded-full bg-gradient-to-r from-[#FF0033] to-[#C90024] text-white text-sm font-semibold shadow-md hover:opacity-95"
            >
              <Bot className="w-4 h-4" />
              <span>Ask AI About This Product</span>
            </button>

            <button
              type="button"
              onClick={() => toggleCompare(product.product_id)}
              className={cn(
                'cursor-pointer inline-flex items-center gap-2 px-5 py-3 rounded-full border text-sm font-semibold transition-colors',
                isCompared
                  ? 'border-[#FF0033] bg-[#FF0033]/10 text-[#FF0033]'
                  : 'border-[var(--border-subtle)] hover:bg-[var(--bg-muted)]'
              )}
            >
              <Scale className="w-4 h-4" />
              <span>{isCompared ? 'Added to Compare' : 'Add to Compare'}</span>
            </button>

            <button
              type="button"
              onClick={() => toggleWishlist(product.product_id)}
              aria-label="Toggle wishlist"
              className="cursor-pointer p-3 rounded-full border border-[var(--border-subtle)] hover:bg-[var(--bg-muted)]"
            >
              <Heart
                className={cn('w-4 h-4', isWished && 'fill-[#FF0033] text-[#FF0033]')}
              />
            </button>
          </div>

          <div className="pt-4 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#16A34A]" />
              Last verified: {product.last_updated} • ID: {product.product_id}
            </span>
            <button
              type="button"
              onClick={() => setSourceMsg(!sourceMsg)}
              className="cursor-pointer inline-flex items-center gap-1 text-[#FF0033] font-semibold hover:underline"
            >
              <span>Official Source URL</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
          {sourceMsg && (
            <p className="text-xs p-2.5 rounded-xl bg-[var(--bg-muted)] text-[var(--text-secondary)]">
              <a
                href={product.source_url}
                target="_blank"
                rel="noreferrer"
                className="font-mono-data text-[#FF0033] underline break-all"
              >
                {product.source_url}
              </a>
            </p>
          )}
        </div>
      </div>

      {/* Category-Specific Expandable Technical Specifications */}
      <section className="glass-panel rounded-[28px] p-5 sm:p-6">
        <button
          type="button"
          onClick={() => setSpecsOpen((v) => !v)}
          aria-expanded={specsOpen}
          className="cursor-pointer w-full flex items-center justify-between gap-2 text-left"
        >
          <h2 className="heading-6">Technical Specifications ({product.category})</h2>
          <ChevronDown
            className={cn(
              'w-5 h-5 text-[var(--text-secondary)] transition-transform duration-300',
              specsOpen && 'rotate-180'
            )}
          />
        </button>
        {specsOpen && (
          <div className="mt-4">
            {specRows.length === 0 ? (
              <p className="body-6 text-[var(--text-muted)]">
                No additional specifications extracted from the official source page.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {specRows.map(([label, val]) => (
                  <div
                    key={label}
                    className="p-3.5 rounded-2xl bg-[var(--bg-muted)]/60 border border-[var(--border-subtle)] flex justify-between items-center gap-2"
                  >
                    <span className="caption-2 text-[var(--text-muted)]">{label}</span>
                    <span className="title-4 text-right">{val}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Shared 3D Showcase for Related Category Products */}
      {relatedProducts.length > 0 && (
        <CinematicCarousel
          products={relatedProducts}
          carouselKey={`related-${product.product_id}`}
          title={`More in ${product.category}`}
          subtitle="Explore related boAt models in 3D perspective"
        />
      )}

      {/* Full-Screen Zoom Modal */}
      {zoomOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4">
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label="Close zoom preview"
            className="cursor-pointer absolute top-4 right-4 p-2.5 rounded-full bg-white/15 text-white hover:bg-white/25"
          >
            <X className="w-5 h-5" />
          </button>
          <Photo
            fallback={product.image_url} src={gallery[selectedImage] ?? product.image_url}
            alt={product.name}
            className="max-h-[85vh] max-w-[90vw] object-contain rounded-2xl bg-white p-6"
          />
        </div>
      )}
    </div>
  )
}
