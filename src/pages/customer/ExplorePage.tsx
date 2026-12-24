import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Scale, Search, SlidersHorizontal, Sparkles, X } from 'lucide-react'
import { type ProductCategory } from '@/data/products'
import { useCatalogData } from '@/hooks/useCatalogData'
import { useApp } from '@/context/AppContext'
import { CategoryTabsBar } from '@/components/products/CategoryTabsBar'
import { CinematicCarousel } from '@/components/products/CinematicCarousel'
import { ProductCard } from '@/components/products/ProductCard'
import { SkeletonCard } from '@/components/ui/MotionPrimitives'
import { formatINR } from '@/lib/utils'

export function ExplorePage() {
  const [searchParams] = useSearchParams()
  const { products: allProducts, isLoading } = useCatalogData()
  const { compareIds, clearCompare } = useApp()
  const [query, setQuery] = useState(searchParams.get('q') ?? '')
  const [category, setCategory] = useState<'All' | ProductCategory>('All')
  const [maxPrice, setMaxPrice] = useState(25000)
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'rating'>('featured')

  const filtered = useMemo(() => {
    const list = allProducts.filter((p) => {
      if (category !== 'All' && p.category !== category) return false
      if (p.price > maxPrice) return false
      if (
        query.trim() &&
        !p.name.toLowerCase().includes(query.toLowerCase()) &&
        !p.category.toLowerCase().includes(query.toLowerCase()) &&
        !p.description.toLowerCase().includes(query.toLowerCase())
      ) {
        return false
      }
      return true
    })

    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.price - b.price)
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.price - a.price)
    if (sortBy === 'rating') return [...list].sort((a, b) => b.rating - a.rating)
    return list
  }, [allProducts, category, maxPrice, query, sortBy])

  const resetFilters = () => {
    setQuery('')
    setCategory('All')
    setMaxPrice(25000)
    setSortBy('featured')
  }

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
              Browse headphones, earbuds, neckbands, speakers, smartwatches, and soundbars.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:flex-initial min-w-0">
              <Search className="w-4 h-4 text-[#FF1744] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search boAt gear..."
                className="w-full sm:w-56 pl-10 pr-3.5 py-2.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-[#FF1744]/30"
              />
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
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
          activeCategory={category}
          onSelect={(c) => setCategory(c as 'All' | ProductCategory)}
          allLabel="All"
          layoutId="explore-category-pill"
        />
      <CinematicCarousel
        products={filtered}
        carouselKey={`${category}-${query}-${sortBy}-${maxPrice}-${allProducts.length}`}
        title={category === 'All' ? '3D Product Spotlight' : `${category} 3D Spotlight`}
      />

      {/* Large Rounded Content Panel */}
      <div className="rounded-[28px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 sm:p-6 space-y-5 shadow-sm">

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--border-subtle)]">
          <span className="text-xs font-medium text-[var(--text-muted)]">
            Showing <strong className="text-[var(--text-primary)]">{filtered.length}</strong> matching products
          </span>
          <div className="flex items-center gap-3">
            <SlidersHorizontal className="w-4 h-4 text-[#FF1744]" />
            <span className="text-xs font-semibold font-mono-data">Up to {formatINR(maxPrice)}</span>
            <input
              type="range"
              min={499}
              max={25000}
              step={250}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              aria-label="Max price"
              className="accent-[#FF1744] cursor-pointer"
            />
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
              Try raising the price ceiling or clearing your search query.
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
          <AnimatePresence mode="wait">
            <motion.div
              key={`${category}-${query}-${sortBy}-${filtered.length}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="grid grid-cols-1 min-[380px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4"
            >
              {filtered.slice(0, 48).map((product) => (
                <ProductCard key={product.product_id} product={product} />
              ))}
            </motion.div>
          </AnimatePresence>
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
