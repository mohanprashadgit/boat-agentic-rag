import { collection } from '@/components/products/collection'
import React, { useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Send, SlidersHorizontal, Sparkles } from 'lucide-react'
import { Discovery } from '@/components/products/Discovery'
import { SkeletonCard } from '@/components/ui/MotionPrimitives'
import { AnimatePresence, motion } from 'framer-motion'
import { PRODUCT_CATEGORIES, type ProductCategory } from '@/data/products'
import { useCatalogData } from '@/hooks/useCatalogData'
import { formatINR } from '@/lib/utils'
import { CinematicMorphingHero } from '@/components/hero/CinematicMorphingHero'
import { CategoryTabsBar } from '@/components/products/CategoryTabsBar'
import { CinematicCarousel } from '@/components/products/CinematicCarousel'
import { ProductCard } from '@/components/products/ProductCard'
export function HomePage() {
  const navigate = useNavigate()
  const { products: allProducts, isLoading } = useCatalogData()
  const [heroQuery, setHeroQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState<'Featured' | ProductCategory>('Featured')
  const [maxPrice, setMaxPrice] = useState(15000)
  const [selectedCats, setSelectedCats] = useState<ProductCategory[]>([])
  const [minRating, setMinRating] = useState<number>(0)
  const exploreSectionRef = useRef<HTMLDivElement | null>(null)

  const handleHeroSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!heroQuery.trim()) {
      navigate('/chat')
      return
    }
    navigate(`/chat?q=${encodeURIComponent(heroQuery.trim())}`)
  }

  const carouselProducts = useMemo(() => {
    if (activeCategory === 'Featured') {
      const featured = [
        'Headphones',
        'True Wireless Earbuds',
        'Wireless Speakers',
        'Smart Watches',
        'Soundbars',
        'Neckbands',
        'Party Speakers',
        'Gaming Series',
      ]
      const selected = featured.map((cat) => collection(allProducts, cat)[0]).filter((p) => !!p)
      return [...new Set([...selected, ...allProducts])].slice(0, 8)
    }
    const filtered = allProducts.filter((p) => p.category === activeCategory)
    return filtered
  }, [activeCategory, allProducts])

  const filteredProducts = useMemo(() => {
    return allProducts.filter((p) => {
      if (activeCategory !== 'Featured' && p.category !== activeCategory) return false
      if (selectedCats.length > 0 && !selectedCats.includes(p.category)) return false
      if (p.price > maxPrice) return false
      if (p.rating < minRating) return false
      return true
    })
  }, [activeCategory, allProducts, selectedCats, maxPrice, minRating])

  const toggleFilterCat = (cat: ProductCategory) => {
    setSelectedCats((prev) => (prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]))
  }

  return (
    <div className="space-y-6">
      <CinematicMorphingHero products={allProducts} />
      <div ref={exploreSectionRef} className="overflow-hidden max-w-full">
        <CategoryTabsBar
          products={allProducts}
          activeCategory={activeCategory}
          onSelect={(cat) => setActiveCategory(cat as 'Featured' | ProductCategory)}
          allLabel="Featured"
          layoutId="home-category-pill"
        />
      </div>

      {/* Cinematic 3D Coverflow Product Carousel */}
      <CinematicCarousel
        products={carouselProducts}
        carouselKey={activeCategory}
        title={`${activeCategory} 3D Showcase`}
      />
      <Discovery products={allProducts} ask={(q) => navigate('/chat?q=' + encodeURIComponent(q))}>
        <form onSubmit={handleHeroSubmit}>
          <input
            aria-label="Search the catalog"
            value={heroQuery}
            onChange={(e) => setHeroQuery(e.target.value)}
            placeholder="What are you looking for?"
          />
          <button className="pill">
            Ask boAt AI <Send size={15} />
          </button>
        </form>
      </Discovery>
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Filters Panel */}
        <aside className="home-filters lg:col-span-3 glass-panel rounded-2xl p-4 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-[#FF0033]" />
              <h2 className="title-3">Filters</h2>
            </div>
            <button
              type="button"
              onClick={() => {
                setMaxPrice(15000)
                setSelectedCats([])
                setMinRating(0)
                setActiveCategory('Featured')
              }}
              className="cursor-pointer text-xs font-semibold text-[#FF0033] hover:underline"
            >
              Reset
            </button>
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold mb-2">
              <span>Max Price</span>
              <span className="font-mono-data text-[#FF0033]">{formatINR(maxPrice)}</span>
            </div>
            <input
              type="range"
              min={499}
              max={15000}
              step={100}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              aria-label="Maximum price filter"
              className="w-full accent-[#FF0033] cursor-pointer"
            />
            <div className="flex justify-between caption-3 text-[var(--text-muted)] mt-1">
              <span>₹499</span>
              <span>₹15,000</span>
            </div>
          </div>

          <div>
            <p className="title-4 mb-2">Category</p>
            <div className="space-y-2">
              {PRODUCT_CATEGORIES.map((cat) => (
                <label key={cat} className="flex items-center gap-2.5 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedCats.includes(cat)}
                    onChange={() => toggleFilterCat(cat)}
                    className="rounded accent-[#FF0033] w-4 h-4"
                  />
                  <span className="text-[var(--text-secondary)]">{cat}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <p className="title-4 mb-2">Rating</p>
            <div className="space-y-2">
              {[4.0, 4.5].map((r) => (
                <label key={r} className="flex items-center gap-2.5 text-sm cursor-pointer">
                  <input
                    type="radio"
                    name="rating-filter"
                    checked={minRating === r}
                    onChange={() => setMinRating(r)}
                    className="accent-[#FF0033] w-4 h-4"
                  />
                  <span className="text-[var(--text-secondary)]">{r} ★ & above</span>
                </label>
              ))}
            </div>
          </div>
        </aside>

        {/* Product Grid */}
        <div className="results lg:col-span-9 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#FF0033]" />
              <h2 className="heading-6">Discover Products</h2>
              <span className="caption-2 px-2 py-0.5 rounded-full bg-[var(--bg-muted)] text-[var(--text-muted)]">
                {filteredProducts.length} items
              </span>
            </div>
            <Link
              to="/explore"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#FF0033] hover:underline"
            >
              <span>View All</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-2 xl:grid-cols-3 gap-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <SkeletonCard key={idx} />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="glass-panel rounded-2xl p-10 text-center space-y-2">
              <p className="title-2">No products match those filters</p>
              <p className="body-6 text-[var(--text-secondary)]">
                Try increasing the price ceiling or clearing category selections.
              </p>
            </div>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={`${activeCategory}-${filteredProducts.length}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
                className="grid grid-cols-2 xl:grid-cols-3 gap-4"
              >
                {filteredProducts.slice(0, 6).map((product) => (
                  <ProductCard key={product.product_id} product={product} />
                ))}
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      </section>
    </div>
  )
}
