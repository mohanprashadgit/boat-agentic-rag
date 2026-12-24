import { collection } from '../products/collection'
import { useState, useMemo, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'
import type { Product } from '@/data/products'
import { formatINR } from '@/lib/utils'
import { Photo, useRotation, shortName } from '../products/Photo'

const scenes = [
  ['Headphones', 'Feel every', 'beat.', 'BASS'],
  ['True Wireless Earbuds', 'Go fully', 'wireless.', 'AIR'],
  ['Wireless Speakers', 'Fill the', 'room.', 'PLAY'],
  ['Smart Watches', 'Own your', 'pace.', 'MOVE'],
  ['Headphones', 'Tune it', 'out.', 'FOCUS'],
  ['Neckbands', 'Move with', 'music.', 'FLOW'],
  ['Soundbars', 'Bring cinema', 'home.', 'FILM'],
  ['True Wireless Earbuds', 'Less cord.', 'More play.', 'BUDS'],
  ['Wireless Speakers', 'Take it', 'outside.', 'LOUD'],
  ['Headphones', 'Find your', 'sound.', 'boAt'],
]
export function CinematicMorphingHero({ products }: { products: Product[] }) {
  const [i, set] = useState(0),
    [paused, pause] = useState(false),
    [hover, over] = useState(false)
  const next = useCallback(() => set((x) => (x + 1) % 10), [])
  const { ref, reduced, visible } = useRotation(next, 5600, paused || hover)
  const picks = useMemo(
    () =>
      scenes.map(([cat], j) => {
        const list = collection(products, cat)
        return (
          list[scenes.slice(0, j).filter((s) => s[0] === cat).length % list.length] ||
          products[j % products.length]
        )
      }),
    [products],
  )
  const p = picks[i]
  if (!p) return null
  const extras = [0, 2, 1, 2, 0, 1, 0, 2, 1, 2][i]
  const items = [...new Set([p, ...picks.slice(i + 1), ...picks])].slice(0, extras + 1)
  return (
    <section
      ref={ref}
      aria-label="Featured collections"
      className={'stage scene' + i + (visible && !reduced ? ' flowing' : '')}
      onMouseEnter={() => over(true)}
      onMouseLeave={() => over(false)}
      style={{ '--tone': p.accent_color } as React.CSSProperties}
    >
      <strong aria-hidden className="echo">
        {scenes[i][3]}
      </strong>
      <svg viewBox="0 0 1000 400" preserveAspectRatio="none" aria-hidden>
        {Array.from({ length: 15 }, (_, k) => (
          <path
            key={k}
            d={`M-30 ${270 + k * 6} C370 440 490 ${-80 + k * 21} 720 180 S950 ${320 - k * 16} 1100 80`}
          />
        ))}
      </svg>
      <motion.div layout="position" transition={{ duration: reduced ? 0 : 0.72 }} className="headline">
        <small>boAt &nbsp; / &nbsp; {p.category}</small>
        <motion.h1 key={i} initial={{ opacity: 0, y: reduced ? 0 : 14 }} animate={{ opacity: 1, y: 0 }}>
          {scenes[i][1]}
          <br />
          <em>{scenes[i][2]}</em>
        </motion.h1>
        <Link className="pill" to={'/product/' + p.product_id}>
          View Details <ArrowRight size={17} />
        </Link>
        <Link className="browse" to="/explore">
          Explore all
        </Link>
      </motion.div>
      {items.map((item, j) => (
        <motion.div
          layout
          key={item.product_id}
          className={'cut cut' + j}
          initial={{ opacity: 0, scale: reduced ? 1 : 0.82 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: reduced ? 0 : 0.72, ease: [0.22, 1, 0.36, 1] }}
        >
          <Link to={'/product/' + item.product_id}>
            <Photo src={item.image_url} alt={item.name} />
          </Link>
        </motion.div>
      ))}
      <div className="transport">
        <button aria-label="Previous scene" onClick={() => set((i + 9) % 10)}>
          <ChevronLeft />
        </button>
        <b>{String(i + 1).padStart(2, '0')} / 10</b>
        <button aria-label="Next scene" onClick={next}>
          <ChevronRight />
        </button>
        {!reduced && (
          <button aria-label={paused ? 'Play' : 'Pause'} onClick={() => pause(!paused)}>
            {paused ? <Play size={15} /> : <Pause size={15} />}
          </button>
        )}
      </div>
      <Link className="caption" to={'/product/' + p.product_id}>
        {shortName(p.name)} <b>{formatINR(p.price)}</b>
      </Link>
    </section>
  )
}
