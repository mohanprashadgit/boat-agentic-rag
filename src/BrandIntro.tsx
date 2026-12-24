import { useEffect, useState, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import './brand-intro.css'

export function BrandIntro({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion()
  const [playing, setPlaying] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    if (reduced) setPlaying(false)
    const timer = window.setTimeout(() => setPlaying(false), 3650)
    return () => clearTimeout(timer)
  }, [reduced])
  return <>
    <div inert={playing} className={playing ? 'brand-home-enter' : undefined}>{children}</div>
    {playing && <div className="brand-intro" aria-label="boAt AI Shopping Assistant">
      <div className="brand-stage">
        <i className="brand-streak" />
        <motion.div className="brand-lockup" initial={{ opacity: 0, scale: .84, rotateX: 18, filter: 'blur(7px)' }} animate={{ opacity: 1, scale: 1, rotateX: 0, filter: 'blur(0px)' }} transition={{ duration: .85 }}>
          <div className="brand-mark"><img src="/boat-brand.svg" alt="boAt" /></div>
          <p>AI SHOPPING ASSISTANT</p>
        </motion.div>
        <div className="brand-credit"><small>DEVELOPED BY</small><strong>R.Mohanprashad</strong><span>B.Tech AI &amp; DS</span></div>
      </div>
      <div className="brand-wipes" aria-hidden="true">{['#080809','#FF1744','#BD092C','#FF8D9C','#FFE8E1'].map((color,i) => <i key={color} style={{ background:color, animationDelay: (2.55 + i*.08)+'s' }} />)}</div>
    </div>}
  </>
}
