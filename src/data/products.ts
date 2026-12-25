export type ProductCategory =
  | 'True Wireless Earbuds'
  | 'Neckbands'
  | 'Smart Watches'
  | 'Headphones'
  | 'Wireless Speakers'
  | 'Soundbars'
  | 'Party Speakers'
  | 'Power Banks'
  | 'Dashcams'
  | 'Projectors'
  | 'Trimmers'
  | 'Gaming Series'
  | 'Chargers and Cables'
  | 'Wired Earphones'
  | 'Limited Edition'
  | 'Accessories'

export interface ProductSpecs {
  battery_life: string
  bluetooth: string
  driver_size: string
  anc: string
  water_resistance: string
  gaming_latency: string
  warranty: string
  weight: string
  charging: string
}

export interface ProductVariantItem {
  variant_id: string
  sku?: string | null
  title: string
  color?: string | null
  price?: number | null
  original_price?: number | null
  in_stock?: boolean | null
  image_url?: string | null
  local_image_path?: string | null
}

export interface Product {
  product_id: string
  sku?: string | null
  name: string
  subtitle: string
  category: ProductCategory
  subcategory?: string | null
  image_url: string
  gallery_images: string[]
  product_url: string
  price: number
  original_price: number
  rating: number
  reviews_count: string
  stock_status: 'In Stock' | 'Low Stock' | 'Out of Stock'
  specifications: ProductSpecs
  raw_specifications?: Record<string, string>
  variants?: ProductVariantItem[]
  warranty?: string | null
  offers?: string[]
  source_url: string
  scraped_at?: string
  last_updated: string
  badge?: 'Bestseller' | 'Popular' | 'New' | 'Gaming' | 'ANC Pro'
  accent_color: string
  embedding_status: 'Indexed' | 'Pending' | 'Syncing'
  description: string
  highlights: string[]
  video_url?: string
  model_3d_url?: string
  catalogDiscount?: number
  catalogPrice?: number
  catalogInStock?: boolean
}

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  'True Wireless Earbuds',
  'Neckbands',
  'Smart Watches',
  'Headphones',
  'Wireless Speakers',
  'Soundbars',
  'Party Speakers',
  'Power Banks',
  'Dashcams',
  'Projectors',
  'Trimmers',
  'Gaming Series',
  'Chargers and Cables',
  'Wired Earphones',
  'Limited Edition',
]

export const MOCK_PRODUCTS: Product[] = [
  {
    product_id: 'boat-rockerz-450',
    name: 'boAt Rockerz 450',
    subtitle: 'Wireless On-Ear Headphones',
    category: 'Headphones',
    image_url: '/images/products/rockerz-450.jpg',
    gallery_images: ['/images/products/rockerz-450.jpg', '/images/products/hero-headphones.jpg'],
    product_url: 'https://demo.boat-lifestyle.local/products/rockerz-450',
    price: 999,
    original_price: 2990,
    rating: 4.4,
    reviews_count: '58.4K',
    stock_status: 'In Stock',
    specifications: {
      battery_life: 'Up to 15 Hours',
      bluetooth: 'v4.2 / Dual Mode',
      driver_size: '40mm Dynamic',
      anc: 'Passive Isolation',
      water_resistance: 'No',
      gaming_latency: 'Standard (120ms)',
      warranty: '1 Year',
      weight: '168g',
      charging: 'Micro USB (2 hrs)',
    },
    source_url: 'https://demo.boat-lifestyle.local/products/rockerz-450',
    last_updated: 'Dec 17, 10:24 AM',
    badge: 'Bestseller',
    accent_color: '#FF0033',
    embedding_status: 'Indexed',
    description:
      'Iconic lightweight wireless headphones powered by 40mm dynamic drivers, plush adaptive earcups, and dual Bluetooth + AUX connectivity.',
    highlights: ['40mm boAt Signature Sound', '15H Non-Stop Playback', 'Dual Mode AUX & Wireless'],
  },
  {
    product_id: 'boat-rockerz-450-pro',
    name: 'boAt Rockerz 450 Pro',
    subtitle: '70H Playback Wireless Headphones',
    category: 'Headphones',
    image_url: '/images/products/hero-headphones.jpg',
    gallery_images: ['/images/products/hero-headphones.jpg', '/images/products/rockerz-450.jpg'],
    product_url: 'https://demo.boat-lifestyle.local/products/rockerz-450-pro',
    price: 1799,
    original_price: 3990,
    rating: 4.6,
    reviews_count: '42.1K',
    stock_status: 'In Stock',
    specifications: {
      battery_life: 'Up to 70 Hours',
      bluetooth: 'v5.0',
      driver_size: '40mm Dynamic',
      anc: 'ENx Clear Voice',
      water_resistance: 'IPX4',
      gaming_latency: '80ms Low Latency',
      warranty: '1 Year',
      weight: '175g',
      charging: 'USB-C ASAP Charge',
    },
    source_url: 'https://demo.boat-lifestyle.local/products/rockerz-450-pro',
    last_updated: 'Dec 17, 10:24 AM',
    badge: 'Popular',
    accent_color: '#C90024',
    embedding_status: 'Indexed',
    description:
      'Upgraded marathon wireless headphones delivering 70 hours of battery life and USB-C ASAP fast charging (10 mins = 10 hours).',
    highlights: ['70H Mega Battery', 'ASAP Fast Charge USB-C', '40mm Bass Drivers'],
  },
  {
    product_id: 'boat-rockerz-550',
    name: 'boAt Rockerz 550',
    subtitle: 'Over-Ear Wireless Headphones',
    category: 'Headphones',
    image_url: '/images/products/rockerz-450.jpg',
    gallery_images: ['/images/products/rockerz-450.jpg'],
    product_url: 'https://demo.boat-lifestyle.local/products/rockerz-550',
    price: 1999,
    original_price: 4999,
    rating: 4.5,
    reviews_count: '39.2K',
    stock_status: 'In Stock',
    specifications: {
      battery_life: 'Up to 20 Hours',
      bluetooth: 'v5.0',
      driver_size: '50mm Dynamic',
      anc: 'Physical Noise Isolation',
      water_resistance: 'IPX5',
      gaming_latency: '85ms',
      warranty: '1 Year',
      weight: '245g',
      charging: 'Micro USB',
    },
    source_url: 'https://demo.boat-lifestyle.local/products/rockerz-550',
    last_updated: 'Dec 16, 11:40 PM',
    badge: 'Popular',
    accent_color: '#2563EB',
    embedding_status: 'Indexed',
    description:
      'Over-ear studio comfort with oversized 50mm drivers for deep punchy bass and physical ambient noise isolation.',
    highlights: ['50mm Thumping Drivers', 'Ergonomic Over-Ear Cups', '20H Playback'],
  },
  {
    product_id: 'boat-immortal-121',
    name: 'boAt Immortal 121',
    subtitle: 'BEAST Mode Gaming Headphones',
    category: 'Headphones',
    image_url: '/images/products/hero-headphones.jpg',
    gallery_images: ['/images/products/hero-headphones.jpg'],
    product_url: 'https://demo.boat-lifestyle.local/products/immortal-121',
    price: 949,
    original_price: 2499,
    rating: 4.3,
    reviews_count: '18.7K',
    stock_status: 'In Stock',
    specifications: {
      battery_life: 'Up to 40 Hours',
      bluetooth: 'v5.3',
      driver_size: '40mm Gaming',
      anc: 'ENx Quad Mic',
      water_resistance: 'IPX4',
      gaming_latency: '40ms BEAST Mode',
      warranty: '1 Year',
      weight: '190g',
      charging: 'USB-C Fast Charge',
    },
    source_url: 'https://demo.boat-lifestyle.local/products/immortal-121',
    last_updated: 'Dec 17, 09:12 AM',
    badge: 'Gaming',
    accent_color: '#FF0033',
    embedding_status: 'Indexed',
    description:
      'Built for mobile and PC gamers under ₹1,000 with 40ms ultra-low latency BEAST Mode, RGB breathing LEDs, and ENx team voice clarity.',
    highlights: ['40ms BEAST Mode', 'RGB Breathing LEDs', 'Under ₹1,000 Value'],
  },
  {
    product_id: 'boat-airdopes-161',
    name: 'boAt Airdopes 161',
    subtitle: 'True Wireless Earbuds',
    category: 'True Wireless Earbuds',
    image_url: '/images/products/airdopes-161.svg',
    gallery_images: ['/images/products/airdopes-161.svg'],
    product_url: 'https://demo.boat-lifestyle.local/products/airdopes-161',
    price: 899,
    original_price: 2490,
    rating: 4.3,
    reviews_count: '72.6K',
    stock_status: 'In Stock',
    specifications: {
      battery_life: 'Up to 40 Hours',
      bluetooth: 'v5.1',
      driver_size: '10mm Dynamic',
      anc: 'Passive',
      water_resistance: 'IPX5',
      gaming_latency: '65ms BEAST Mode',
      warranty: '1 Year',
      weight: '42g (with case)',
      charging: 'USB-C ASAP Charge',
    },
    source_url: 'https://demo.boat-lifestyle.local/products/airdopes-161',
    last_updated: 'Dec 17, 09:56 AM',
    badge: 'Popular',
    accent_color: '#101014',
    embedding_status: 'Indexed',
    description:
      'India’s favorite everyday TWS earbuds featuring 40H total playback, 10mm drivers, IWP instant pairing, and IPX5 sweat resistance.',
    highlights: ['40H Total Playback', 'ASAP Charge 10m = 180m', 'IPX5 Water Resistant'],
  },
  {
    product_id: 'boat-airdopes-141-anc',
    name: 'boAt Airdopes 141 ANC',
    subtitle: '32dB Active Noise Cancellation TWS',
    category: 'True Wireless Earbuds',
    image_url: '/images/products/airdopes-121v2.svg',
    gallery_images: ['/images/products/airdopes-121v2.svg'],
    product_url: 'https://demo.boat-lifestyle.local/products/airdopes-141-anc',
    price: 1599,
    original_price: 4990,
    rating: 4.5,
    reviews_count: '31.4K',
    stock_status: 'In Stock',
    specifications: {
      battery_life: 'Up to 42 Hours',
      bluetooth: 'v5.3',
      driver_size: '10mm Dual EQ',
      anc: '32dB Active ANC',
      water_resistance: 'IPX5',
      gaming_latency: '50ms BEAST Mode',
      warranty: '1 Year',
      weight: '44g',
      charging: 'USB-C ASAP Charge',
    },
    source_url: 'https://demo.boat-lifestyle.local/products/airdopes-141-anc',
    last_updated: 'Dec 17, 08:40 AM',
    badge: 'ANC Pro',
    accent_color: '#C90024',
    embedding_status: 'Indexed',
    description:
      'Block out commute and office chatter with up to 32dB Active Noise Cancellation, 42H playback, and dual EQ modes.',
    highlights: ['32dB Active ANC', '42H Battery Life', '50ms Low Latency'],
  },
  {
    product_id: 'boat-nirvana-ion-anc',
    name: 'boAt Nirvana Ion ANC',
    subtitle: '120H Playback + 32dB ANC Earbuds',
    category: 'True Wireless Earbuds',
    image_url: '/images/products/airdopes-161.svg',
    gallery_images: ['/images/products/airdopes-161.svg'],
    product_url: 'https://demo.boat-lifestyle.local/products/nirvana-ion-anc',
    price: 2299,
    original_price: 9990,
    rating: 4.7,
    reviews_count: '24.8K',
    stock_status: 'In Stock',
    specifications: {
      battery_life: 'Up to 120 Hours',
      bluetooth: 'v5.2 Multipoint',
      driver_size: '10mm HiFi',
      anc: '32dB Hybrid ANC',
      water_resistance: 'IPX4',
      gaming_latency: '60ms BEAST Mode',
      warranty: '1 Year',
      weight: '52g',
      charging: 'USB-C Fast Charge',
    },
    source_url: 'https://demo.boat-lifestyle.local/products/nirvana-ion-anc',
    last_updated: 'Dec 16, 05:18 PM',
    badge: 'Bestseller',
    accent_color: '#FF0033',
    embedding_status: 'Indexed',
    description:
      'Unmatched 120 hours of total battery life with Crystal Bionic Sound powered by HiFi DSP, in-ear detection, and 32dB ANC.',
    highlights: ['120H Marathon Battery', '32dB Hybrid ANC', 'In-Ear Detection'],
  },
  {
    product_id: 'boat-rockerz-255-pro-plus',
    name: 'boAt Rockerz 255 Pro+',
    subtitle: 'Neckband Earphones',
    category: 'Neckbands',
    image_url: '/images/products/rockerz-255-pro.svg',
    gallery_images: ['/images/products/rockerz-255-pro.svg'],
    product_url: 'https://demo.boat-lifestyle.local/products/rockerz-255-pro-plus',
    price: 1299,
    original_price: 3990,
    rating: 4.5,
    reviews_count: '61.2K',
    stock_status: 'In Stock',
    specifications: {
      battery_life: 'Up to 60 Hours',
      bluetooth: 'v5.2',
      driver_size: '10mm Dynamic',
      anc: 'ENx Call Tech',
      water_resistance: 'IPX7',
      gaming_latency: '65ms',
      warranty: '1 Year',
      weight: '28g',
      charging: 'USB-C ASAP Charge',
    },
    source_url: 'https://demo.boat-lifestyle.local/products/rockerz-255-pro-plus',
    last_updated: 'Dec 17, 11:05 AM',
    badge: 'New',
    accent_color: '#FF0033',
    embedding_status: 'Indexed',
    description:
      'Rugged IPX7 waterproof wireless neckband with 60 hours of playback, magnetic earbuds, and ASAP fast charging.',
    highlights: ['60H Playback', 'IPX7 Waterproof', 'Magnetic Power Earbuds'],
  },
  {
    product_id: 'boat-stone-352',
    name: 'boAt Stone 352',
    subtitle: '10W Portable Bluetooth Speaker',
    category: 'Wireless Speakers',
    image_url: '/images/products/stone-352.svg',
    gallery_images: ['/images/products/stone-352.svg'],
    product_url: 'https://demo.boat-lifestyle.local/products/stone-352',
    price: 1499,
    original_price: 3490,
    rating: 4.4,
    reviews_count: '28.9K',
    stock_status: 'In Stock',
    specifications: {
      battery_life: 'Up to 12 Hours',
      bluetooth: 'v5.0 + TWS',
      driver_size: '10W RMS Stereo',
      anc: 'N/A',
      water_resistance: 'IPX7',
      gaming_latency: 'N/A',
      warranty: '1 Year',
      weight: '540g',
      charging: 'USB-C',
    },
    source_url: 'https://demo.boat-lifestyle.local/products/stone-352',
    last_updated: 'Dec 16, 02:15 PM',
    badge: 'Bestseller',
    accent_color: '#19191F',
    embedding_status: 'Indexed',
    description:
      'Compact cylindrical 10W RMS speaker with TWS stereo pairing, IPX7 splash & water resistance, and 12H battery.',
    highlights: ['10W RMS Stereo', 'IPX7 Water Resistant', 'TWS Dual Pairing'],
  },
  {
    product_id: 'boat-wave-call-2',
    name: 'boAt Wave Call 2',
    subtitle: '1.83" HD Bluetooth Calling Smartwatch',
    category: 'Smart Watches',
    image_url: '/images/products/wave-call-2.svg',
    gallery_images: ['/images/products/wave-call-2.svg'],
    product_url: 'https://demo.boat-lifestyle.local/products/wave-call-2',
    price: 1299,
    original_price: 6990,
    rating: 4.2,
    reviews_count: '19.3K',
    stock_status: 'Low Stock',
    specifications: {
      battery_life: 'Up to 7 Days',
      bluetooth: 'v5.2 Calling',
      driver_size: '1.83" HD Display',
      anc: 'Single-Chip BT Call',
      water_resistance: 'IP67',
      gaming_latency: 'N/A',
      warranty: '1 Year',
      weight: '45g',
      charging: 'Magnetic Pin',
    },
    source_url: 'https://demo.boat-lifestyle.local/products/wave-call-2',
    last_updated: 'Dec 15, 07:30 PM',
    badge: 'Popular',
    accent_color: '#FF0033',
    embedding_status: 'Indexed',
    description:
      'Crisp 1.83-inch HD display smartwatch with single-chip Bluetooth calling, 700+ active modes, and Crest+ OS.',
    highlights: ['1.83" HD Display', 'Bluetooth Calling', '700+ Active Modes'],
  },
  {
    product_id: 'boat-aavante-bar-900',
    name: 'boAt Aavante Bar 900',
    subtitle: '30W RMS 2.0 Channel Soundbar',
    category: 'Soundbars',
    image_url: '/images/products/aavante-bar.svg',
    gallery_images: ['/images/products/aavante-bar.svg'],
    product_url: 'https://demo.boat-lifestyle.local/products/aavante-bar-900',
    price: 2999,
    original_price: 6990,
    rating: 4.4,
    reviews_count: '11.5K',
    stock_status: 'In Stock',
    specifications: {
      battery_life: 'Wired AC Power',
      bluetooth: 'v5.0 + HDMI ARC',
      driver_size: '30W Dual Drivers',
      anc: 'N/A',
      water_resistance: 'Indoor',
      gaming_latency: 'Zero Wired / 45ms BT',
      warranty: '1 Year',
      weight: '1.4kg',
      charging: 'AC Adapter',
    },
    source_url: 'https://demo.boat-lifestyle.local/products/aavante-bar-900',
    last_updated: 'Dec 14, 04:10 PM',
    badge: 'New',
    accent_color: '#101014',
    embedding_status: 'Pending',
    description:
      'Sleek 30W RMS cinematic soundbar with EQ modes (Music, Movies, News, 3D), Bluetooth v5.0, USB, and AUX inputs.',
    highlights: ['30W Cinematic Sound', '4 EQ Modes', 'HDMI / AUX / BT'],
  },
]
