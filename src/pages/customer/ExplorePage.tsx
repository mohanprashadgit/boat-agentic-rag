import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, RotateCcw, Scale, Search, SlidersHorizontal, Sparkles, X } from 'lucide-react'
import { type Product, type ProductCategory } from '@/data/products'
import { useCatalogData } from '@/hooks/useCatalogData'
import { useApp } from '@/context/AppContext'
import { CategoryTabsBar } from '@/components/products/CategoryTabsBar'
import { CinematicCarousel } from '@/components/products/CinematicCarousel'
import { ProductCard } from '@/components/products/ProductCard'
import { SkeletonCard } from '@/components/ui/MotionPrimitives'
import { formatINR } from '@/lib/utils'

const FEATURE_OPTIONS = [
  { id: 'all', label: 'All Features' },
  { id: 'anc', label: 'ANC' },
  { id: 'amoled', label: 'AMOLED' },
  { id: 'calling', label: 'BT Calling' },
  { id: 'water', label: 'Water Resistant' },
  { id: 'gaming', label: 'Low Latency' },
  { id: 'fast', label: 'Fast Charging' },
] as const

function matchesFeature(p: Product, feat: string): boolean {
  if (feat === 'all') return true
  const specs = p.specifications || ({} as Product['specifications'])
  const raw = p.raw_specifications || {}
  const blob = `${p.name} ${p.subtitle} ${p.description} ${JSON.stringify(specs)} ${JSON.stringify(raw)}`.toLowerCase()
  switch (feat) {
    case 'anc':
      return /\banc\b|active noise/.test(blob) && !/anc:\s*none|anc:\s*no\b/.test(blob)
    case 'amoled':
      return /\bamoled\b/.test(blob)
    case 'calling':
      return /bluetooth calling|bt calling/.test(blob)
    case 'water':
      return /\bipx?[1-9]|\bip6[78]\b|water\s*resis|sweat/.test(blob)
    case 'gaming':
      return /low latency|beast|gaming|\b[1-9]\d\s*ms\b/.test(blob)
    case 'fast':
      return /asap|fast charg/.test(blob)
    default:
      return true
  }
}

export function ExplorePage() {
  const [searchParams] = useSearchParams()
  const { products: allProducts, isLoading } = useCatalogData()
  const { compareIds, clearCompare } = useApp()
  const [query, setQuery] = useState(searchParams.get('q') ?? '')
  const [categories, setCategories] = useState<ProductCategory[]>([])
  const [stockFilter, setStockFilter] = useState<'All' | 'In Stock' | 'Out of Stock'>('All')
  const [featureFilter, setFeatureFilter] = useState<string>('all')
  const [maxPrice, setMaxPrice] = useState(25000)
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'rating'>('featured')
  const [page, setPage] = useState(1)
  const pageSize = 24

  const toggleCategory = (cat: string) => {
    setPage(1)
    if (cat === 'All') {
      setCategories([])
      return
    }
    const c = cat as ProductCategory
    setCategories((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]))
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = allProducts.filter((p) => {
      if (categories.length > 0 && !categories.includes(p.category)) return false
      if (stockFilter !== 'All' && p.stock_status !== stockFilter) return false
      if (p.price > maxPrice) return false
      if (!matchesFeature(p, featureFilter)) return false
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.subtitle.toLowerCase().includes(q) &&
        !p.category.toLowerCase().includes(q) &&
        !p.description.toLowerCase().includes(q)
      ) {
        return false
      }
      return true
    })

    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.price - b.price || a.product_id.localeCompare(b.product_id))
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.price - a.price || a.product_id.localeCompare(b.product_id))
    if (sortBy === 'rating') return [...list].sort((a, b) => b.rating - a.rating || a.price - b.price)
    return list
  }, [allProducts, categories, featureFilter, maxPrice, query, sortBy, stockFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const paginated = filtered.slice((safePage - 1) * pageSize, safePage * pageSize)
  const hasActiveFilters =
    categories.length > 0 || stockFilter !== 'All' || featureFilter !== 'all' || maxPrice < 25000 || query.trim() !== '' || sortBy !== 'featured'

  const resetFilters = () => {
    setQuery('')
    setCategories([])
    setStockFilter('All')
    setFeatureFilter('all')
    setMaxPrice(25000)
    setSortBy('featured')
    setPage(1)
  }

  const activeLabel = categories.length === 0 ? 'All' : categories.length === 1 ? categories[0] : `${categories.length} Categories`

  return (
    <div className="space-y-5">
      {/* Coral-inspired Floating Search & Header */}
      <div className="rounded-[28px] coral-hero-surface p-5 sm:p-6 border border-[#FFB5A7]/40 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/80 dark:bg-[#151B28]/85 text-[#FF1744] text-[11px] font-bold mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              boAt collection
            </span>
            <h1 className="heading-4 text-[#171717] dark:text-white">Explore boAt Products</h1>
            <p className="body-6 text-[#71717A] dark:text-[#94A3B8]">
              Browse all 16 boAt categories with live TiDB pricing, stock, and feature filters.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:flex-initial min-w-0">
              <Search className="w-4 h-4 text-[#FF1744] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setPage(1)
                }}
                placeholder="Search boAt gear..."
                className="w-full sm:w-56 pl-10 pr-3.5 py-2.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-[#FF1744]/30"
              />
            </div>
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as typeof sortBy)
                setPage(1)
              }}
              aria-label="Sort products"
              className="px-3.5 py-2.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm shadow-sm max-w-full cursor-pointer"
            >
              <option value="featured">Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating">Highest Rated</option>
            </select>
          </div>
        </div>
      </div>

      <CategoryTabsBar
        products={allProducts}
        activeCategory={categories.length === 0 ? 'All' : categories[0]}
        selectedCategories={categories}
        onSelect={toggleCategory}
        allLabel="All"
        layoutId="explore-category-pill"
      />

      <CinematicCarousel
        products={filtered}
        carouselKey={`${categories.join(',')}-${stockFilter}-${featureFilter}-${query}-${sortBy}-${maxPrice}-${allProducts.length}`}
        title={activeLabel === 'All' ? '3D Product Spotlight' : `${activeLabel} 3D Spotlight`}
      />

      {/* Large Rounded Content Panel */}
      <div className="rounded-[28px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 sm:p-6 space-y-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <span className="text-xs font-medium text-[var(--text-muted)]">
            Showing <strong className="text-[var(--text-primary)]">{filtered.length}</strong> matching products
          </span>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={stockFilter}
              onChange={(e) => {
                setStockFilter(e.target.value as typeof stockFilter)
                setPage(1)
              }}
              aria-label="Filter by stock"
              className="px-3 py-1.5 rounded-full bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-xs font-medium cursor-pointer"
            >
              <option value="All">All Stock</option>
              <option value="In Stock">In Stock</option>
              <option value="Out of Stock">Out of Stock</option>
            </select>

            <select
              value={featureFilter}
              onChange={(e) => {
                setFeatureFilter(e.target.value)
                setPage(1)
              }}
              aria-label="Filter by feature"
              className="px-3 py-1.5 rounded-full bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-xs font-medium cursor-pointer"
            >
              {FEATURE_OPTIONS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-[#FF1744]" />
              <span className="text-xs font-semibold font-mono-data">Up to {formatINR(maxPrice)}</span>
              <input
                type="range"
                min={499}
                max={25000}
                step={250}
                value={maxPrice}
                onChange={(e) => {
                  setMaxPrice(Number(e.target.value))
                  setPage(1)
                }}
                aria-label="Max price"
                className="accent-[#FF1744] cursor-pointer"
              />
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="cursor-pointer inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#FF1744]/10 text-[#FF1744] text-xs font-semibold hover:bg-[#FF1744] hover:text-white transition-colors"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </button>
            )}
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 min-[380px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <SkeletonCard key={idx} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl bg-[var(--bg-muted)]/60 p-10 text-center space-y-3">
            <p className="title-2">No products match your filters</p>
            <p className="body-6 text-[var(--text-secondary)]">
              Try raising the price ceiling, changing stock/feature filters, or clearing your search query.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="cursor-pointer px-4 py-2 rounded-full bg-[#FF1744] text-white text-xs font-semibold"
            >
              Reset all filters
            </button>
          </div>
        ) : (
          <>
            <AnimatePresence mode="wait">
              <motion.div
                key={`${categories.join(',')}-${stockFilter}-${featureFilter}-${query}-${sortBy}-${safePage}-${filtered.length}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
                className="grid grid-cols-1 min-[380px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4"
              >
                {paginated.map((product) => (
                  <ProductCard key={product.product_id} product={product} />
                ))}
              </motion.div>
            </AnimatePresence>

            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-2 text-xs">
                <span className="text-[var(--text-muted)]">
                  Page {safePage} of {totalPages} ({filtered.length} products)
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    aria-label="Previous page"
                    className="cursor-pointer p-2 rounded-lg border border-[var(--border-subtle)] disabled:opacity-40"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    aria-label="Next page"
                    className="cursor-pointer p-2 rounded-lg border border-[var(--border-subtle)] disabled:opacity-40"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Floating Comparison Tray */}
      {compareIds.length > 0 && (
        <div className="fixed bottom-20 lg:bottom-6 right-4 z-30 flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#171717] text-white dark:bg-white dark:text-[#171717] shadow-xl border border-white/15">
          <Scale className="w-4 h-4 text-[#FF1744]" />
          <span className="text-xs font-bold">{compareIds.length} selected</span>
          <Link
            to="/compare"
            className="px-3 py-1 rounded-full bg-[#FF1744] text-white text-xs font-semibold"
          >
            Compare
          </Link>
          <button
            type="button"
            onClick={clearCompare}
            aria-label="Clear comparison tray"
            className="cursor-pointer p-1 rounded-full hover:bg-white/15 dark:hover:bg-black/10"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  )
}
