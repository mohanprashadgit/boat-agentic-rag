import React, { useEffect, useRef, useState } from 'react'
import { useApp } from '@/context/AppContext'
import { cn } from '@/lib/utils'

export function AnimatedCounter({
  value,
  prefix = '',
  suffix = '',
  decimals = 0,
}: {
  value: number
  prefix?: string
  suffix?: string
  decimals?: number
}) {
  const { reducedMotion } = useApp()
  const [display, setDisplay] = useState(reducedMotion ? value : 0)

  useEffect(() => {
    if (reducedMotion) {
      setDisplay(value)
      return
    }
    let start: number | null = null
    const duration = 850
    let raf = 0

    const step = (ts: number) => {
      if (!start) start = ts
      const progress = Math.min((ts - start) / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplay(value * eased)
      if (progress < 1) {
        raf = requestAnimationFrame(step)
      }
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [value, reducedMotion])

  const formatted =
    decimals > 0
      ? display.toFixed(decimals)
      : Math.round(display).toLocaleString('en-IN')

  return (
    <span className="font-mono-data tabular-nums">
      {prefix}
      {formatted}
      {suffix}
    </span>
  )
}

export function MagneticButton({
  children,
  className,
  onClick,
  type = 'button',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const ref = useRef<HTMLButtonElement>(null)
  const { reducedMotion } = useApp()

  const handleMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (reducedMotion || !ref.current || window.innerWidth < 1024) return
    const rect = ref.current.getBoundingClientRect()
    const x = (e.clientX - rect.left - rect.width / 2) * 0.14
    const y = (e.clientY - rect.top - rect.height / 2) * 0.14
    ref.current.style.transform = `translate3d(${x}px, ${y}px, 0)`
  }

  const handleLeave = () => {
    if (ref.current) ref.current.style.transform = 'translate3d(0, 0, 0)'
  }

  return (
    <button
      ref={ref}
      type={type}
      onClick={onClick}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={cn(
        'cursor-pointer transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98]',
        className
      )}
      {...props}
    >
      {children}
    </button>
  )
}

export function FlowingRedWave({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 1200 220"
      fill="none"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={cn('pointer-events-none select-none animate-wave', className)}
    >
      <defs>
        <linearGradient id="boatWaveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#FF0033" stopOpacity="0.35" />
          <stop offset="50%" stopColor="#C90024" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#FF0033" stopOpacity="0.2" />
        </linearGradient>
      </defs>
      <path
        d="M0 140C220 60 420 200 660 120C900 40 1050 170 1200 95V220H0V140Z"
        fill="url(#boatWaveGrad)"
      />
      <path
        d="M0 170C260 95 480 215 740 145C960 85 1100 185 1200 135"
        stroke="#FF0033"
        strokeOpacity="0.45"
        strokeWidth="2"
      />
    </svg>
  )
}

export function TaglineReveal({ text }: { text: string }) {
  const { reducedMotion } = useApp()
  const containerRef = useRef<HTMLDivElement>(null)
  const [visibleCount, setVisibleCount] = useState(reducedMotion ? 999 : 0)
  const words = text.split(' ')

  useEffect(() => {
    if (reducedMotion) {
      setVisibleCount(words.length)
      return
    }
    const el = containerRef.current
    if (!el) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          let i = 0
          const timer = window.setInterval(() => {
            i += 1
            setVisibleCount(i)
            if (i >= words.length) window.clearInterval(timer)
          }, 55)
          observer.disconnect()
        }
      },
      { threshold: 0.35 }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [reducedMotion, words.length])

  return (
    <div ref={containerRef} className="max-w-[680px] mx-auto text-center py-8 px-4">
      <p className="heading-3 leading-tight">
        {words.map((word, idx) => (
          <span
            key={`${word}-${idx}`}
            className={cn(
              'inline-block mr-2.5 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]',
              idx < visibleCount
                ? 'opacity-100 text-[var(--text-primary)] translate-y-0'
                : 'opacity-25 text-[var(--text-muted)] translate-y-1'
            )}
          >
            {word}
          </span>
        ))}
      </p>
    </div>
  )
}

export function SoundWaveVisualizer({
  bars = 7,
  color = '#FF1744',
  className,
  paused = false,
}: {
  bars?: number
  color?: string
  className?: string
  paused?: boolean
}) {
  const { reducedMotion } = useApp()
  const heights = [0.45, 0.8, 1, 0.65, 0.92, 0.55, 0.78, 0.5, 0.85]
  return (
    <div
      aria-hidden="true"
      className={cn('inline-flex items-end gap-1 h-5', className)}
    >
      {Array.from({ length: bars }).map((_, idx) => (
        <span
          key={idx}
          className={cn(
            'w-1 rounded-full h-full transition-transform',
            !reducedMotion && !paused && 'animate-sound-bar'
          )}
          style={{
            backgroundColor: color,
            animationDelay: `${idx * 110}ms`,
            transform: reducedMotion || paused ? `scaleY(${heights[idx % heights.length]})` : undefined,
          }}
        />
      ))}
    </div>
  )
}

export function SkeletonCard({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3',
        className
      )}
    >
      <div className="h-44 rounded-2xl skeleton-shimmer" />
      <div className="h-3 w-1/3 rounded-full skeleton-shimmer" />
      <div className="h-4 w-3/4 rounded-full skeleton-shimmer" />
      <div className="h-5 w-1/2 rounded-full skeleton-shimmer" />
    </div>
  )
}
