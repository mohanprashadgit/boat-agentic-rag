import { collection } from './collection'
import { Photo, shortName } from './Photo'
import { Link } from 'react-router-dom'
import { useInView } from 'framer-motion'
import { useRef } from 'react'
import type { Product } from '@/data/products'
import { formatINR } from '@/lib/utils'
import { useApp } from '@/context/AppContext'
export function Discovery({
  products,
  ask,
  children,
}: {
  products: Product[]
  ask: (text: string) => void
  children?: React.ReactNode
}) {
  const ref = useRef<HTMLElement>(null)
  const inView = useInView(ref)
  const { reducedMotion } = useApp()
  return (
    <section ref={ref} className={'discover ' + (inView && !reducedMotion ? 'flowing' : '')}>
      <div>
        <i className="orb" aria-hidden /> boAt AI
        <h2>Find your perfect sound.</h2>
        <p>Tell me your budget, your favourite features or who you’re shopping for.</p>
        {children}
        <div className="questions">
          {['Headphones under ₹1,000', 'Earbuds with ANC', 'I need a birthday gift'].map((q) => (
            <button key={q} onClick={() => ask(q)}>
              {q}
            </button>
          ))}
        </div>
      </div>
      <div className="samples">
        {['Headphones', 'True Wireless Earbuds', 'Smart Watches', 'Wireless Speakers'].map((cat, i) => {
          const p = collection(products, cat)[0]
          return (
            p && (
              <div key={cat}>
                <button onClick={() => ask(cat)}>
                  <Photo src={p.image_url} loading="lazy" alt="" />
                  {['Headphones', 'Earbuds', 'Watches', 'Speakers'][i]}
                </button>
                <Link to={'/product/' + p.product_id}>
                  {shortName(p.name)} · {formatINR(p.price)}
                </Link>
              </div>
            )
          )
        })}
      </div>
    </section>
  )
}
