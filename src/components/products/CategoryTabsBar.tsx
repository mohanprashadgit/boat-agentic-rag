import { imageSource } from './collection'
import { useRef, useMemo, useEffect } from 'react'
import { motion, useInView, useReducedMotion } from 'framer-motion'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { PRODUCT_CATEGORIES, type Product, type ProductCategory } from '@/data/products'
import { useApp } from '@/context/AppContext'
interface CategoryTabsBarProps {
  products: Product[]
  activeCategory: string
  selectedCategories?: string[]
  onSelect: (category: string) => void
  allLabel?: string
  layoutId?: string
}

export function CategoryTabsBar({
  products,
  activeCategory,
  selectedCategories,
  onSelect,
  allLabel = 'Featured',
  layoutId = 'category-active-pill',
}: CategoryTabsBarProps) {
  const { reducedMotion: preference } = useApp()
  const reducedMotion = useReducedMotion() || preference
  const categories = useMemo(() => {
    const map = new Map<ProductCategory, { count: number; img: string }>()
    for (const p of products) {
      if (!map.has(p.category)) {
        map.set(p.category, { count: 0, img: p.image_url })
      }
      map.get(p.category)!.count += 1
    }
    const ordered: { label: ProductCategory; count: number; img: string }[] = []
    for (const cat of PRODUCT_CATEGORIES) {
      const entry = map.get(cat)
      if (entry) ordered.push({ label: cat, count: entry.count, img: entry.img })
    }
    for (const [cat, entry] of map.entries()) {
      if (!PRODUCT_CATEGORIES.includes(cat)) {
        ordered.push({ label: cat, count: entry.count, img: entry.img })
      }
    }
    return ordered
  }, [products])

  const rail = useRef<HTMLDivElement>(null)
  const drag = useRef({ x: 0, left: 0, down: false, moved: false })
  const visible = useInView(rail)
  const direction = useRef(1)
  const resumeAt = useRef(0)
  const interacting = useRef(false)
  const hold = () => {
    resumeAt.current = performance.now() + 2000
  }

  // Keep the native scroller and one button per category. Reverse at the ends
  // without cloning filters, changing the selection, or jumping to the start.
  useEffect(() => {
    const el = rail.current
    if (!el || !visible || reducedMotion) return
    let frame = 0
    let previous = performance.now()
    let fraction = 0
    let limit = 0
    const resize = () => {
      limit = el.scrollWidth - el.clientWidth
    }
    const observer = new ResizeObserver(resize)
    observer.observe(el)
    resize()
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      const elapsed = Math.min(80, now - previous)
      previous = now
      if (limit <= 0 || interacting.current || now < resumeAt.current || document.hidden) return
      fraction += elapsed * 0.032
      const pixels = Math.floor(fraction)
      if (!pixels) return
      fraction -= pixels
      const next = el.scrollLeft + direction.current * pixels
      el.scrollLeft = Math.max(0, Math.min(limit, next))
      if (next >= limit) direction.current = -1
      if (next <= 0) direction.current = 1
    }
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [visible, reducedMotion, categories])

  const behavior = reducedMotion ? 'instant' : 'smooth'
  useEffect(() => {
    const el = rail.current,
      selected = el?.querySelector<HTMLElement>('[aria-pressed=true]')
    if (!el?.querySelector(':focus-visible')) hold()
    if (el && selected)
      el.scrollTo({ left: selected.offsetLeft - (el.clientWidth - selected.offsetWidth) / 2, behavior })
  }, [activeCategory, behavior, categories])
  return (
    <div
      className="categories"
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') interacting.current = true
      }}
      onPointerLeave={() => {
        interacting.current = false
        hold()
      }}
      onTouchStart={() => {
        interacting.current = true
      }}
      onTouchEnd={() => {
        interacting.current = false
        hold()
      }}
      onTouchCancel={() => {
        interacting.current = false
        hold()
      }}
      onWheel={hold}
      onFocus={(e) => {
        if (e.target.matches(':focus-visible')) resumeAt.current = Infinity
      }}
      onBlur={hold}
      onKeyDown={() => {
        resumeAt.current = Infinity
      }}
    >
      <button
        aria-label="Scroll categories left"
        onClick={() => rail.current?.scrollBy({ left: -350, behavior })}
      >
        <ChevronLeft />
      </button>
      <div
        ref={rail}
        onPointerLeave={() => (drag.current.down = false)}
        onPointerDown={(e) => {
          drag.current = {
            x: e.clientX,
            left: e.currentTarget.scrollLeft,
            down: e.pointerType === 'mouse',
            moved: false,
          }
        }}
        onPointerMove={(e) => {
          const d = drag.current
          if (d.down && Math.abs(e.clientX - d.x) > 6) {
            d.moved = true
            e.currentTarget.setPointerCapture(e.pointerId)
            e.currentTarget.scrollLeft = d.left + d.x - e.clientX
          }
        }}
        onPointerUp={() => (drag.current.down = false)}
        onPointerCancel={() => (drag.current.down = false)}
      >
        {[
          {
            label: allLabel,
            count: allLabel === 'Featured' ? Math.min(products.length, 8) : products.length,
            img: products[0]?.image_url,
          },
          ...categories,
        ].map(({ label, count, img }) => {
          const isSelected =
            selectedCategories && selectedCategories.length > 0
              ? selectedCategories.includes(label)
              : activeCategory === label
          return (
            <button
              key={label}
              aria-pressed={isSelected}
              onClick={(e) => {
                if (!e.detail || !drag.current.moved) onSelect(label)
              }}
            >
              {isSelected && (
                <motion.i
                  layoutId={selectedCategories && selectedCategories.length > 1 ? undefined : layoutId}
                  transition={
                    reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 360, damping: 32 }
                  }
                />
              )}
              {img && <img draggable={false} alt="" src={imageSource(img)} loading="lazy" />}
              {label} <span>{count}</span>
            </button>
          )
        })}
      </div>
      <button
        aria-label="Scroll categories right"
        onClick={() => rail.current?.scrollBy({ left: 350, behavior })}
      >
        <ChevronRight />
      </button>
    </div>
  )
}
