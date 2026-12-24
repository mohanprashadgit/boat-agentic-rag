import type { Product } from '@/data/products'

// Only promote items actually returned by the catalog. Retain original IDs and prices.
const order = [
  'boat-rockerz-430-gen-2',
  'boat-airdopes-423-anc',
  'boat-stone-r',
  'boat-wave-fury-pro',
  'boat-aavante-bar-prime-b160',
  'boat-rockerz-255-pro-plus',
  'boat-partypal-390-plus',
  'immortal-100-gaming-earbuds',
  'boat-rockerz-plus-450-anc',
  'boat-rockerz-plus-442-bluetooth-headphones',
  'boat-airdopes-plus-221',
  'boat-stone-edge',
]
export function collection(products: Product[], category: string) {
  const items = products.filter((p) => p.category === category)
  const rank = (p: Product) => order.indexOf(p.product_id)
  const featured = items.filter((p) => rank(p) >= 0).sort((a, b) => rank(a) - rank(b))
  return [...featured, ...items.filter((p) => rank(p) < 0)]
}
// Local copies of the catalog's original lead images avoid competing with API traffic.
const images: Record<string, string> = {
  '/api/media/images/headphones/boat-rockerz-430-gen-2/main.png':
    '/images/collection/boat-rockerz-430-gen-2.png',
  '/api/media/images/earbuds/boat-airdopes-423-anc/main.png':
    '/images/collection/boat-airdopes-423-anc.png',
  '/api/media/images/earbuds/boat-stone-r-deal-stock/main.png': '/images/collection/boat-stone-r.png',
  '/api/media/images/smartwatches/boat-wave-fury-pro/main.png':
    '/images/collection/boat-wave-fury-pro.png',
  '/api/media/images/soundbars/boat-aavante-bar-prime-b160/main.png':
    '/images/collection/boat-aavante-bar-prime-b160.png',
  '/api/media/images/neckbands/boat-rockerz-255-pro-plus/main.png':
    '/images/collection/boat-rockerz-255-pro-plus.png',
  '/api/media/images/earbuds/boat-partypal-390-plus/main.png':
    '/images/collection/boat-partypal-390-plus.png',
  '/api/media/images/earbuds/immortal-100-gaming-earbuds/main.png':
    '/images/collection/immortal-100-gaming-earbuds.png',
  '/api/media/images/headphones/boat-rockerz-plus-450-anc/main.png':
    '/images/collection/boat-rockerz-plus-450-anc.png',
  '/api/media/images/headphones/boat-rockerz-plus-442-bluetooth-headphones/main.png':
    '/images/collection/boat-rockerz-plus-442-bluetooth-headphones.png',
  '/api/media/images/earbuds/boat-airdopes-plus-221/main.png':
    '/images/collection/boat-airdopes-plus-221.png',
  '/api/media/images/earbuds/boat-stone-edge/main.png': '/images/collection/boat-stone-edge.png',
}
export function imageSource(src: string) {
  return images[src] || src
}
