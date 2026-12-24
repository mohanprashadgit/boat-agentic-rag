import { collection } from './collection'
import { Photo, shortName } from './Photo'
import { Link } from 'react-router-dom'
import { motion, useInView } from 'framer-motion'
import { useRef } from 'react'
import {
  Gift,
  Headphones,
  MapPin,
  Scale,
  ShieldCheck,
  Sparkles,
  Tag,
  Wrench,
} from 'lucide-react'
import type { Product } from '@/data/products'
import { formatINR } from '@/lib/utils'
import { useApp } from '@/context/AppContext'

const STARTER_CARDS = [
  { label: 'Budget Picks', q: 'Best earbuds under ₹1,500', icon: Tag },
  { label: 'Gift Finder', q: 'I need a birthday gift', icon: Gift },
  { label: 'Gaming Gear', q: 'Gaming headphones under ₹2,500', icon: Headphones },
  { label: 'Compare Models', q: 'Compare Rockerz 450 vs Rockerz 550', icon: Scale },
  { label: 'Warranty Claim', q: 'How do I claim my boAt warranty?', icon: ShieldCheck },
  { label: 'Troubleshooting', q: 'Bluetooth earbuds one side not working', icon: Wrench },
  { label: 'Service Centres', q: 'Authorized boAt service centres', icon: MapPin },
  { label: 'Smartwatches', q: 'Fitness smartwatch under ₹3,000', icon: Sparkles },
]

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
        <div className="questions flex-wrap">
          {STARTER_CARDS.map((card, i) => {
            const Icon = card.icon
            return (
              <motion.button
                key={card.label}
                type="button"
                initial={reducedMotion ? undefined : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18, delay: i * 0.03 }}
                onClick={() => ask(card.q)}
                className="inline-flex items-center gap-1.5"
              >
                <Icon className="w-3.5 h-3.5 text-[#FF0033] shrink-0" />
                <span>{card.label}</span>
              </motion.button>
            )
          })}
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
