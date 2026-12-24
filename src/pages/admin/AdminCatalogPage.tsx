import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Image as ImageIcon,
  LayoutGrid,
  List,
  RotateCcw,
  Search,
  X,
  ZoomIn,
} from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import { type Product, type ProductCategory } from '@/data/products'
import { useCatalogData } from '@/hooks/useCatalogData'
import { fetchMediaLibrary } from '@/services/api'
import { CategoryTabsBar } from '@/components/products/CategoryTabsBar'
import { CinematicCarousel } from '@/components/products/CinematicCarousel'
import { ProductPreviewModal } from '@/components/products/ProductPreviewModal'
import { cn, formatINR } from '@/lib/utils'

interface MediaGroup {
  product_id: string
  product?: Product
  category: ProductCategory
  images: any[]
}

export function AdminCatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { products: allProducts, isLoading } = useCatalogData()
  const initialTab = searchParams.get('tab') === 'media' ? 'media' : 'catalog'
  const [activeSubView, setActiveSubView] = useState<'catalog' | 'media'>(initialTab)
  const [view, setView] = useState<'table' | 'grid'>('table')
  const [query, setQuery] = useState(searchParams.get('q') ?? '')
  const initialCat = searchParams.get('category') as ProductCategory | null
  const [categories, setCategories] = useState<ProductCategory[]>(initialCat && initialCat !== ('All' as any) ? [initialCat] : [])
  const category: 'All' | ProductCategory = categories.length === 0 ? 'All' : categories[0]
  const [stockFilter, setStockFilter] = useState<'All' | 'In Stock' | 'Out of Stock'>(
    (searchParams.get('stock') as 'In Stock' | 'Out of Stock') || 'All'
  )
  const [featureFilter, setFeatureFilter] = useState<string>('all')
  const [sortBy, setSortBy] = useState<'name' | 'price-asc' | 'price-desc' | 'rating'>('name')
  const [page, setPage] = useState(1)
  const [mediaPage, setMediaPage] = useState(1)
  const [drawerProduct, setDrawerProduct] = useState<Product | null>(null)
  const [mediaImages, setMediaImages] = useState<any[]>([])
  const [selectedMediaGroup, setSelectedMediaGroup] = useState<MediaGroup | null>(null)
  const [galleryIdx, setGalleryIdx] = useState(0)
  const [zoomed, setZoomed] = useState(false)
  const pageSize = 12
  const mediaPageSize = 24

  useEffect(() => {
    fetchMediaLibrary().then(setMediaImages)
  }, [])

  const productById = useMemo(() => {
    const map = new Map<string, Product>()
    for (const p of allProducts) map.set(p.product_id, p)
    return map
  }, [allProducts])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = allProducts.filter((p) => {
      if (categories.length > 0 && !categories.includes(p.category)) return false
      if (stockFilter !== 'All' && p.stock_status !== stockFilter) return false
      if (featureFilter !== 'all') {
        const blob = `${p.name} ${p.subtitle} ${p.description} ${JSON.stringify(p.specifications || {})} ${JSON.stringify(p.raw_specifications || {})}`.toLowerCase()
        if (featureFilter === 'anc' && !/\banc\b|active noise/.test(blob)) return false
        if (featureFilter === 'amoled' && !/\bamoled\b/.test(blob)) return false
        if (featureFilter === 'calling' && !/bluetooth calling|bt calling/.test(blob)) return false
        if (featureFilter === 'water' && !/\bipx?[1-9]|\bip6[78]\b|water\s*resis|sweat/.test(blob)) return false
        if (featureFilter === 'gaming' && !/low latency|beast|gaming|\b[1-9]\d\s*ms\b/.test(blob)) return false
      }
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.product_id.toLowerCase().includes(q) &&
        !p.subtitle.toLowerCase().includes(q)
      ) {
        return false
      }
      return true
    })
    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.price - b.price || a.product_id.localeCompare(b.product_id))
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.price - a.price || a.product_id.localeCompare(b.product_id))
    if (sortBy === 'rating') return [...list].sort((a, b) => b.rating - a.rating || a.price - b.price)
    return [...list].sort((a, b) => a.name.localeCompare(b.name))
  }, [allProducts, categories, featureFilter, query, sortBy, stockFilter])

  // Group media images by product_id and filter by active category & search query
  const mediaGroups = useMemo(() => {
    const groups = new Map<string, MediaGroup>()
    for (const img of mediaImages) {
      const pid = String(img.product_id || 'unknown')
      const prod = productById.get(pid)
      const cat: ProductCategory = prod?.category ?? 'Accessories'
      if (categories.length > 0 && !categories.includes(cat)) continue
      if (
        query.trim() &&
        !pid.toLowerCase().includes(query.toLowerCase()) &&
        !(prod?.name || '').toLowerCase().includes(query.toLowerCase())
      ) {
        continue
      }
      if (!groups.has(pid)) {
        groups.set(pid, { product_id: pid, product: prod, category: cat, images: [] })
      }
      groups.get(pid)!.images.push(img)
    }
    return Array.from(groups.values())
  }, [categories, mediaImages, productById, query])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const paginated = filtered.slice((safePage - 1) * pageSize, safePage * pageSize)

  const totalMediaPages = Math.max(1, Math.ceil(mediaGroups.length / mediaPageSize))
  const safeMediaPage = Math.min(mediaPage, totalMediaPages)
  const paginatedMedia = mediaGroups.slice(
    (safeMediaPage - 1) * mediaPageSize,
    safeMediaPage * mediaPageSize
  )

  const resetCatalogFilters = () => {
    setQuery('')
    setCategories([])
    setStockFilter('All')
    setFeatureFilter('all')
    setSortBy('name')
    setPage(1)
    setMediaPage(1)
  }

  const downloadFilteredJson = () => {
    const blob = new Blob([JSON.stringify(filtered, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `boat-catalog-${category.toLowerCase()}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <button
              type="button"
              onClick={() => {
                setActiveSubView('catalog')
                setSearchParams({})
              }}
              className={cn(
                'cursor-pointer px-3 py-1 rounded-full text-xs font-semibold transition-colors',
                activeSubView === 'catalog'
                  ? 'bg-[#FF0033] text-white'
                  : 'bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)]'
              )}
            >
              Product Catalog ({allProducts.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveSubView('media')
                setSearchParams({ tab: 'media' })
              }}
              className={cn(
                'cursor-pointer px-3 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1 transition-colors',
                activeSubView === 'media'
                  ? 'bg-[#FF0033] text-white'
                  : 'bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)]'
              )}
            >
              <ImageIcon className="w-3.5 h-3.5" /> Media Library ({mediaImages.length})
            </button>
            <Link
              to="/admin/knowledge-base"
              className="px-3 py-1 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[#FF0033]"
            >
              Knowledge Base
            </Link>
          </div>
          <h1 className="heading-4">
            {activeSubView === 'media' ? 'Official Media Library' : 'Product Catalog'}
          </h1>
          <p className="body-6 text-[var(--text-secondary)]">
            {activeSubView === 'media'
              ? `${mediaGroups.length} products with ${mediaImages.length} Pillow-verified official images.`
              : 'Canonical scraped products, variants, prices, and official source links.'}
          </p>
        </div>

        {activeSubView === 'catalog' && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={downloadFilteredJson}
              className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-semibold hover:border-[#FF0033]/40"
            >
              <Download className="w-3.5 h-3.5" /> Export JSON
            </button>
            <div className="inline-flex p-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => setView('table')}
                className={cn(
                  'cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors',
                  view === 'table' ? 'bg-[#FF0033] text-white' : 'text-[var(--text-secondary)]'
                )}
              >
                <List className="w-3.5 h-3.5" /> Table
              </button>
              <button
                type="button"
                onClick={() => setView('grid')}
                className={cn(
                  'cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors',
                  view === 'grid' ? 'bg-[#FF0033] text-white' : 'text-[var(--text-secondary)]'
                )}
              >
                <LayoutGrid className="w-3.5 h-3.5" /> Grid
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Compact Horizontally Scrollable Category Tabs (Shared with Customer Home) */}
      <CategoryTabsBar
        products={allProducts}
        activeCategory={category}
        selectedCategories={categories}
        onSelect={(cat) => {
          if (cat === 'All') {
            setCategories([])
          } else {
            const c = cat as ProductCategory
            setCategories((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]))
          }
          setPage(1)
          setMediaPage(1)
        }}
        allLabel="All"
        layoutId="admin-category-pill"
      />

      {activeSubView === 'media' ? (
        <div className="space-y-4">
          {/* Media Search Bar */}
          <div className="glass-panel rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-md">
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setMediaPage(1)
                }}
                placeholder="Search product name or ID..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--bg-muted)] text-xs focus:outline-none"
              />
            </div>
            <span className="caption-2 text-[var(--text-muted)]">
              Showing {paginatedMedia.length} of {mediaGroups.length} product galleries
            </span>
          </div>

          {/* Product-Wise Grouped Media Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {paginatedMedia.map((grp) => {
              const first = grp.images[0]
              return (
                <button
                  key={grp.product_id}
                  type="button"
                  onClick={() => {
                    setSelectedMediaGroup(grp)
                    setGalleryIdx(0)
                    setZoomed(false)
                  }}
                  className="cursor-pointer group glass-panel rounded-2xl p-3 text-left hover:border-[#FF0033]/40 hover:-translate-y-0.5 transition-all"
                >
                  <div className="relative h-28 rounded-xl bg-white flex items-center justify-center mb-2 overflow-hidden">
                    <span className="absolute top-1.5 right-1.5 px-2 py-0.5 rounded-full bg-[#101014]/80 text-white text-[10px] font-bold">
                      {grp.images.length} img
                    </span>
                    <img
                      src={first.original_url || `/api/media/${first.local_path}`}
                      onError={(e) => {
                        if (first.local_path && !e.currentTarget.src.includes('/api/media/')) {
                          e.currentTarget.src = `/api/media/${first.local_path}`
                        }
                      }}
                      alt={grp.product?.name || grp.product_id}
                      loading="lazy"
                      className="h-44 w-full object-contain transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <p className="caption-1 truncate">{grp.product?.name || grp.product_id}</p>
                  <p className="caption-3 text-[var(--text-muted)] truncate">
                    {grp.category} • {first.width}×{first.height}
                  </p>
                </button>
              )
            })}
          </div>

          {/* Media Pagination */}
          <div className="flex items-center justify-between text-xs">
            <span className="text-[var(--text-muted)]">
              Page {mediaPage} of {totalMediaPages}
            </span>
            <div className="flex gap-1.5">
              <button
                type="button"
                disabled={mediaPage <= 1}
                onClick={() => setMediaPage((p) => p - 1)}
                className="cursor-pointer px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={mediaPage >= totalMediaPages}
                onClick={() => setMediaPage((p) => p + 1)}
                className="cursor-pointer px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>

          {/* Animated Image Gallery & Product Detail Modal */}
          {selectedMediaGroup && (
            <div
              role="dialog"
              aria-modal="true"
              className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
            >
              <div
                className="fixed inset-0 bg-black/75 backdrop-blur-xs"
                onClick={() => setSelectedMediaGroup(null)}
              />
              <div className="relative z-10 w-[94vw] md:w-[88vw] max-w-[1040px] max-h-[90dvh] flex flex-col rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-2xl overflow-hidden">
                <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--border-subtle)]">
                  <div>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#FFF0F3] text-[#C90024] text-xs font-semibold">
                      {selectedMediaGroup.category}
                    </span>
                    <h2 className="title-2 mt-1">
                      {selectedMediaGroup.product?.name || selectedMediaGroup.product_id}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedMediaGroup(null)}
                    aria-label="Close media gallery"
                    className="cursor-pointer p-2 rounded-full hover:bg-[var(--bg-muted)]"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 md:grid-cols-12 gap-5">
                  {/* Left: Animated Image Viewer + Thumbnails */}
                  <div className="md:col-span-6 space-y-3">
                    <div className="relative h-[clamp(300px,44vh,540px)] rounded-3xl bg-white flex items-center justify-center p-4 overflow-hidden">
                      <img
                        src={
                          selectedMediaGroup.images[galleryIdx]?.original_url ||
                          `/api/media/${selectedMediaGroup.images[galleryIdx]?.local_path}`
                        }
                        onError={(e) => {
                          const lp = selectedMediaGroup.images[galleryIdx]?.local_path
                          if (lp && !e.currentTarget.src.includes('/api/media/')) {
                            e.currentTarget.src = `/api/media/${lp}`
                          }
                        }}
                        alt={selectedMediaGroup.product_id}
                        loading="lazy"
                        className={cn(
                          'w-full h-full object-contain transition-transform duration-300',
                          zoomed && 'scale-150 cursor-zoom-out'
                        )}
                        onClick={() => setZoomed(!zoomed)}
                      />
                      {selectedMediaGroup.images.length > 1 && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              setGalleryIdx(
                                (i) =>
                                  (i - 1 + selectedMediaGroup.images.length) %
                                  selectedMediaGroup.images.length
                              )
                            }
                            aria-label="Previous image"
                            className="cursor-pointer absolute left-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-black/15 text-[#101014]"
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setGalleryIdx((i) => (i + 1) % selectedMediaGroup.images.length)
                            }
                            aria-label="Next image"
                            className="cursor-pointer absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-black/15 text-[#101014]"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => setZoomed(!zoomed)}
                        aria-label="Toggle zoom"
                        className="cursor-pointer absolute bottom-2 right-2 p-2 rounded-full bg-[#101014]/75 text-white"
                      >
                        <ZoomIn className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex gap-2 overflow-x-auto">
                      {selectedMediaGroup.images.map((im, idx) => (
                        <button
                          key={im.image_id}
                          type="button"
                          onClick={() => setGalleryIdx(idx)}
                          className={cn(
                            'cursor-pointer w-14 h-14 shrink-0 rounded-xl bg-white p-1 border',
                            galleryIdx === idx
                              ? 'border-[#FF0033] ring-2 ring-[#FF0033]/25'
                              : 'border-[var(--border-subtle)]'
                          )}
                        >
                          <img
                            src={im.original_url || `/api/media/${im.local_path}`}
                            onError={(e) => {
                              if (im.local_path && !e.currentTarget.src.includes('/api/media/')) {
                                e.currentTarget.src = `/api/media/${im.local_path}`
                              }
                            }}
                            alt=""
                            loading="lazy"
                            className="w-full h-full object-contain"
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Right: Product Info, Variants & Image Metadata */}
                  <div className="md:col-span-6 space-y-4 text-xs">
                    {selectedMediaGroup.product && (
                      <div className="space-y-2">
                        <p className="heading-5 text-[#FF0033] font-mono-data">
                          {formatINR(selectedMediaGroup.product.price)}
                        </p>
                        {selectedMediaGroup.product.variants &&
                          selectedMediaGroup.product.variants.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {selectedMediaGroup.product.variants.map((v, i) => (
                                <span
                                  key={v.variant_id || i}
                                  className="px-2.5 py-1 rounded-lg bg-[var(--bg-muted)] font-semibold"
                                >
                                  {v.color || v.title}
                                </span>
                              ))}
                            </div>
                          )}
                      </div>
                    )}

                    <div className="p-3.5 rounded-2xl bg-[var(--bg-muted)] space-y-1.5">
                      <p className="font-bold">Image Metadata ({galleryIdx + 1}/{selectedMediaGroup.images.length})</p>
                      <p>Dimensions: {selectedMediaGroup.images[galleryIdx]?.width}×{selectedMediaGroup.images[galleryIdx]?.height}</p>
                      <p>MIME: {selectedMediaGroup.images[galleryIdx]?.mime_type}</p>
                      <p>Size: {((selectedMediaGroup.images[galleryIdx]?.file_size || 0) / 1024).toFixed(1)} KB</p>
                      <p className="truncate font-mono-data">
                        SHA-256: {selectedMediaGroup.images[galleryIdx]?.content_hash}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {selectedMediaGroup.product && (
                        <Link
                          to={`/product/${selectedMediaGroup.product.product_id}`}
                          onClick={() => setSelectedMediaGroup(null)}
                          className="px-4 py-2 rounded-xl bg-[#FF0033] text-white font-semibold"
                        >
                          Open Product Details
                        </Link>
                      )}
                      <a
                        href={selectedMediaGroup.images[galleryIdx]?.source_page_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-4 py-2 rounded-xl border border-[var(--border-subtle)] font-semibold hover:text-[#FF0033]"
                      >
                        Official Source <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Shared 3D Showcase strictly filtered to active category */}
          <CinematicCarousel
            products={filtered}
            carouselKey={`admin-${category}-${filtered.length}`}
            title={`${category === 'All' ? 'Catalog' : category} 3D Showcase`}
          />

          {/* Filters Toolbar */}
          <div className="glass-panel rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setPage(1)
                }}
                placeholder="Search SKU or name..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--bg-muted)] text-xs focus:outline-none"
              />
            </div>

            <select
              value={stockFilter}
              onChange={(e) => {
                setStockFilter(e.target.value as typeof stockFilter)
                setPage(1)
              }}
              aria-label="Filter by stock"
              className="px-3 py-2 rounded-xl bg-[var(--bg-muted)] text-xs"
            >
              <option value="All">All Stock Status</option>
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
              className="px-3 py-2 rounded-xl bg-[var(--bg-muted)] text-xs"
            >
              <option value="all">All Features</option>
              <option value="anc">ANC</option>
              <option value="amoled">AMOLED</option>
              <option value="calling">BT Calling</option>
              <option value="water">Water Resistant</option>
              <option value="gaming">Low Latency</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              aria-label="Sort catalog"
              className="px-3 py-2 rounded-xl bg-[var(--bg-muted)] text-xs"
            >
              <option value="name">Sort: Name</option>
              <option value="price-asc">Price: Low → High</option>
              <option value="price-desc">Price: High → Low</option>
              <option value="rating">Highest Rated</option>
            </select>

            <button
              type="button"
              onClick={resetCatalogFilters}
              className="cursor-pointer inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-semibold hover:text-[#FF0033]"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset ({filtered.length})
            </button>
          </div>

          {/* Animated View Switch + Skeleton Loader */}
          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-48 rounded-2xl bg-[var(--bg-muted)] animate-pulse" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="glass-panel rounded-2xl p-10 text-center space-y-3">
              <p className="title-3">No products match your filters</p>
              <button
                type="button"
                onClick={resetCatalogFilters}
                className="cursor-pointer px-4 py-2 rounded-full bg-[#FF0033] text-white text-xs font-semibold"
              >
                Reset all filters
              </button>
            </div>
          ) : (
            <AnimatePresence mode="wait">
              {view === 'table' ? (
                <motion.div
                  key="table"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22 }}
                  className="glass-panel rounded-2xl overflow-x-auto"
                >
                  <table className="w-full text-left text-xs min-w-[720px]">
                    <thead className="bg-[var(--bg-muted)]/60 text-[var(--text-muted)]">
                      <tr>
                        <th className="p-3.5">Product</th>
                        <th className="p-3.5">Category</th>
                        <th className="p-3.5">Variants</th>
                        <th className="p-3.5">Price</th>
                        <th className="p-3.5">Stock</th>
                        <th className="p-3.5">Verified</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {paginated.map((p) => (
                        <tr
                          key={p.product_id}
                          onClick={() => setDrawerProduct(p)}
                          className="cursor-pointer hover:bg-[var(--bg-muted)]/40 transition-colors"
                        >
                          <td className="p-3.5 flex items-center gap-3">
                            <img src={p.image_url} alt={p.name} loading="lazy" className="w-14 h-14 rounded-xl object-contain bg-white p-0.5" />
                            <div>
                              <p className="font-semibold">{p.name}</p>
                              <p className="text-[11px] text-[var(--text-muted)] font-mono-data">{p.product_id}</p>
                            </div>
                          </td>
                          <td className="p-3.5">{p.category}</td>
                          <td className="p-3.5 font-mono-data">{p.variants?.length ?? 1}</td>
                          <td className="p-3.5 font-mono-data font-semibold text-[#FF0033]">{formatINR(p.price)}</td>
                          <td className="p-3.5">
                            <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 font-semibold">
                              {p.stock_status}
                            </span>
                          </td>
                          <td className="p-3.5 text-[var(--text-muted)]">{p.last_updated}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </motion.div>
              ) : (
                <motion.div
                  key="grid"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22 }}
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
                >
                  {paginated.map((p) => (
                    <div
                      key={p.product_id}
                      onClick={() => setDrawerProduct(p)}
                      className="cursor-pointer glass-panel rounded-2xl p-4 hover:border-[#FF0033]/35 transition-colors"
                    >
                      <div className="h-32 rounded-xl bg-white flex items-center justify-center mb-3">
                        <img src={p.image_url} alt={p.name} loading="lazy" className="h-44 w-full object-contain" />
                      </div>
                      <div className="flex items-center justify-between">
                        <h3 className="title-4 truncate">{p.name}</h3>
                        <span className="font-mono-data text-xs font-bold text-[#FF0033]">{formatINR(p.price)}</span>
                      </div>
                      <p className="caption-3 text-[var(--text-muted)] mt-1">
                        {p.category} • {p.variants?.length ?? 1} variants • {p.last_updated}
                      </p>
                    </div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          )}

          {/* Pagination */}
          <div className="flex items-center justify-between text-xs">
            <span className="text-[var(--text-muted)]">
              Page {page} of {totalPages} ({filtered.length} products)
            </span>
            <div className="flex gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="cursor-pointer px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="cursor-pointer px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}

      {/* Shared Wide Responsive Product Preview Modal */}
      <ProductPreviewModal
        product={drawerProduct}
        onClose={() => setDrawerProduct(null)}
        showAdminMeta
      />
    </div>
  )
}
