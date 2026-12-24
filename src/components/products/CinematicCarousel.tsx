import { createPortal } from 'react-dom'
import { useCallback, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Scale } from 'lucide-react'
import type { Product } from '@/data/products'
import { calcDiscountPercent, formatINR } from '@/lib/utils'
import { useApp } from '@/context/AppContext'
import { Photo, useRotation, shortName } from './Photo'
import { ProductPreviewModal } from './ProductPreviewModal'

interface Props {
  products: Product[]
  carouselKey?: string
  title?: string
  subtitle?: string
}
export function CinematicCarousel(props: Props) {
  return (
    <AnimatePresence mode="wait">
      <Reel key={String(props.carouselKey) + (props.products.length ? '-items' : '-empty')} {...props} />
    </AnimatePresence>
  )
}
function Reel({ products, title }: Props) {
  const list = useMemo(
    () => Array.from(new Map(products.map((p) => [p.product_id, p])).values()),
    [products],
  )
  const [position, set] = useState(0),
    [preview, open] = useState<Product | null>(null)
  const [hover, over] = useState(false),
    [focus, focused] = useState(false),
    [drag, move] = useState(0)
  const start = useRef<{ x: number; t: number } | null>(null),
    skip = useRef(false)
  const { compareIds, toggleCompare } = useApp()
  const n = list.length
  const step = useCallback((by = 1) => set((x) => x + by), [])
  const { ref, reduced } = useRotation(step, 4000, n < 2 || hover || focus || !!preview || drag !== 0)
  if (!n) return <motion.p className="p-5 text-center">No products match this selection.</motion.p>
  const index = ((position % n) + n) % n,
    p = list[index]
  const discount = calcDiscountPercent(p.price, p.original_price)
  const left = Math.min(2, Math.floor((n - 1) / 2))
  return (
    <motion.section
      ref={ref}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduced ? 0 : 0.24 }}
      className="reel"
      aria-label={title}
      tabIndex={0}
      style={{ '--tone': p.accent_color } as React.CSSProperties}
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') over(true)
      }}
      onMouseLeave={() => over(false)}
      onTouchEnd={() => over(false)}
      onFocus={(e) => focused(e.target.matches(':focus-visible'))}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) focused(false)
      }}
      onKeyDown={(e) => {
        if (!preview && ['ArrowRight', 'ArrowLeft'].includes(e.key)) {
          e.preventDefault()
          step(e.key === 'ArrowRight' ? 1 : -1)
        }
      }}
    >
      <header>
        <h2>{title || 'Product spotlight'}</h2>
        <span>
          {index + 1} / {n}
        </span>
      </header>
      <div
        className="orbit"
        onPointerDown={(e) => {
          skip.current = false
          if (n < 2 || e.button !== 0) return
          start.current = { x: e.clientX, t: e.timeStamp }
        }}
        onPointerMove={(e) => {
          if (!start.current) return
          const dx = e.clientX - start.current.x
          if (Math.abs(dx) > 6) {
            skip.current = true
            e.currentTarget.setPointerCapture(e.pointerId)
            move(Math.max(-1, Math.min(1, dx / (e.currentTarget.clientWidth * 0.32))))
          }
        }}
        onPointerCancel={() => {
          start.current = null
          move(0)
        }}
        onPointerUp={(e) => {
          if (!start.current) return
          const dx = e.clientX - start.current.x
          if (Math.abs(dx) > Math.min(65, 18 + (e.timeStamp - start.current.t) * 0.12))
            step(dx < 0 ? 1 : -1)
          start.current = null
          move(0)
        }}
        onPointerLeave={() => {
          if (!drag) start.current = null
        }}
      >
        {Array.from({ length: Math.min(7, n) }, (_, k) => {
          const offset = k - (n >= 7 ? 3 : left)
          const item = list[(((index + offset) % n) + n) % n]
          const v = offset + drag,
            a = Math.abs(v)
          return (
            <button
              className={n > 2 && n < 7 ? 'appear' : undefined}
              key={n > 2 ? position + offset : item.product_id}
              data-product={item.product_id}
              aria-label={item.name}
              aria-hidden={a > 2.5}
              tabIndex={a > 2.5 ? -1 : 0}
              style={{
                zIndex: 10 - Math.round(a * 3),
                pointerEvents: a > 2.5 ? 'none' : 'auto',
                transform: `translateX(${v * (a > 1 ? 71 : 76)}%) translateZ(${-105 * a}px) rotateY(${-Math.sign(v) * Math.min(44, a * 27)}deg) scale(${1 - 0.15 * a})`,
                opacity: a > 2.5 ? 0 : 1 - 0.14 * a,
                transitionDuration: drag || reduced ? '0s' : undefined,
              }}
              onClick={(e) => {
                if (!skip.current || !e.detail) open(item)
              }}
            >
              <Photo src={item.image_url} alt={item.name} loading={a > 1 ? 'lazy' : 'eager'} />
            </button>
          )
        })}
      </div>
      {n > 1 && (
        <>
          <button aria-label="Previous product" className="prev" onClick={() => step(-1)}>
            <ChevronLeft />
          </button>
          <button aria-label="Next product" className="next" onClick={() => step()}>
            <ChevronRight />
          </button>
        </>
      )}
      <div className="specbar">
        <div>
          <small>{p.category}</small>
          <h3 title={p.name}>{shortName(p.name)}</h3>
          <b>{formatINR(p.price)}</b>{' '}
          {discount > 0 && (
            <>
              <s>{formatINR(p.original_price)}</s> · {discount}% off
            </>
          )}{' '}
          {p.rating > 0 && <> · ★ {p.rating}</>}
          <p>
            {[p.specifications.battery_life, p.specifications.driver_size, p.specifications.warranty]
              .filter((x) => x && x !== 'Not Available')
              .join(' · ')}
          </p>
        </div>
        <div>
          <button onClick={() => open(p)}>Quick Specs</button>
          <button
            aria-pressed={compareIds.includes(p.product_id)}
            onClick={() => toggleCompare(p.product_id)}
          >
            <Scale size={16} /> Compare
          </button>
          <Link className="pill" to={'/product/' + p.product_id}>
            View Details
          </Link>
        </div>
      </div>
      {preview &&
        createPortal(
          <ProductPreviewModal product={preview} onClose={() => open(null)} />,
          document.body,
        )}
    </motion.section>
  )
}
