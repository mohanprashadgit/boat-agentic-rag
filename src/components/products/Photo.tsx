import { imageSource } from './collection'
import { useEffect, useRef, useState, type ImgHTMLAttributes } from 'react'
import { useApp } from '@/context/AppContext'
import { useInView, useReducedMotion } from 'framer-motion'

// Trim only the white field connected to the frame. Keep enclosed highlights intact.
const cache = new Map<string, string>()
function isolate(img: HTMLImageElement) {
  const svg = img.src.endsWith('.svg')
  const size = Math.min(1, 740 / Math.max(img.naturalWidth, img.naturalHeight))
  const c = document.createElement('canvas'),
    w = (c.width = svg ? 400 : Math.round(img.naturalWidth * size)),
    h = (c.height = svg ? 400 : Math.round(img.naturalHeight * size))
  const ctx = c.getContext('2d')!
  ctx.drawImage(img, 0, 0, w, h)
  // Transparent catalog PNGs need no pixel processing.
  if (ctx.getImageData(0, 0, 1, 1).data[3] < 245) return
  const pixels = ctx.getImageData(0, 0, w, h),
    d = pixels.data
  const white = (i: number) => d[i * 4 + 3] > 245 && Math.min(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]) > 240
  if (![0, w - 1, w * (h - 1), w * h - 1].every(white)) return
  const queue = new Int32Array(w * h)
  let n = 0
  function visit(i: number) {
    if (white(i)) {
      queue[n++] = i
      d[i * 4 + 3] = 0
    }
  }
  for (let x = 0; x < w; x++) {
    visit(x)
    visit(w * (h - 1) + x)
  }
  for (let y = 0; y < h; y++) {
    visit(y * w)
    visit(y * w + w - 1)
  }
  for (let k = 0; k < n; k++) {
    const i = queue[k]
    if (i % w) visit(i - 1)
    if (i % w < w - 1) visit(i + 1)
    if (i >= w) visit(i - w)
    if (i < w * (h - 1)) visit(i + w)
  }
  if (n < w * h * 0.12 || n > w * h * 0.94) return
  ctx.putImageData(pixels, 0, 0)
  return c.toDataURL('image/webp', 0.94)
}
export const shortName = (name: string) => name.split(/\s*[|–]\s*/)[0].trim()
export function Photo({
  src: original = '',
  fallback = '/images/products/rockerz-450.jpg',
  ...props
}: ImgHTMLAttributes<HTMLImageElement> & { fallback?: string }) {
  const [failed, fail] = useState('')
  const src = imageSource(original === failed && fallback ? fallback : original)
  const [plain, setPlain] = useState('')
  return (
    <img
      key={src}
      loading="lazy"
      decoding="async"
      {...props}
      draggable={false}
      crossOrigin={plain === src ? undefined : 'anonymous'}
      src={cache.get(src) || src}
      onError={(e) => {
        if (plain !== src) setPlain(src)
        else if (fallback && original !== failed) fail(original)
        else if (e.currentTarget.src && !e.currentTarget.src.endsWith('/images/products/rockerz-450.jpg')) {
          e.currentTarget.src = '/images/products/rockerz-450.jpg'
        }
      }}
      onLoad={({ currentTarget: img }) => {
        if (plain === src || img.src.startsWith('data:')) return
        try {
          const clean = cache.get(src) || isolate(img)
          if (clean) {
            if (cache.size >= 28) cache.delete(cache.keys().next().value!)
            cache.set(src, clean)
            img.src = clean
          }
        } catch {
          /* Cross-origin photography stays intact. */
        }
      }}
    />
  )
}
export function useRotation(step: () => void, delay: number, paused: boolean) {
  const ref = useRef<HTMLElement>(null)
  const visible = useInView(ref)
  const { reducedMotion } = useApp()
  const reduced = useReducedMotion() || reducedMotion
  useEffect(() => {
    if (!visible || paused || reduced) return
    const timer = setInterval(() => {
      if (!document.hidden) step()
    }, delay)
    return () => clearInterval(timer)
  }, [step, delay, visible, paused, reduced])
  return { ref, reduced, visible }
}
