import { MOCK_PRODUCTS, type Product } from './products'

export interface ChatSource {
  number: number
  title: string
  domain: string
  url: string
  thumbnail?: string
  verifiedAt: string
  isDemo: boolean
}

export interface ChatComparisonData {
  products: Product[]
}

export interface ChatMessage {
  emailQuestion?: number
  context?: Record<string,unknown>
  responseType?: string
  choices?: import('@/components/products/ChatResults').Choice[]
  analysis?: import('@/components/products/ChatResults').Analysis
  preferenceChips?: { label: string; value: string; icon?: string }[]
  requirementSummary?: { key: string; value: string; icon?: string }[]
  selectedIds?:string[]
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
  products?: Product[]
  reasons?: Record<string, string>
  comparison?: ChatComparisonData
  sources?: ChatSource[]
  followUps?: string[]
  isError?: boolean
  agentSummary?: string
}

export interface ChatSession {
  id: string
  title: string
  updatedAt: string
  messages: ChatMessage[]
}

export const SUGGESTED_QUESTIONS = [
  'Best headphones under ₹1,000',
  'Earbuds with long battery life',
  'Best headphones for gaming',
  'Compare Rockerz and Airdopes',
  'Which earbuds support ANC?',
  'How do I claim my warranty?',
]

export const INITIAL_WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome-msg',
  role: 'assistant',
  content: "Vanakkam! I'm your boAt AI Sales Assistant — tell me what you're looking for, who it's for, or your budget, and I'll help you pick the right match.",
  timestamp: 'Just now',
  agentSummary: 'Orchestrator Ready • TiDB Vector + SQL Demo',
}

export function generateMockChatResponse(query: string): ChatMessage {
  const q = query.toLowerCase()
  const now = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })

  if (q.includes('error') && q.includes('test')) {
    return {
      id: `msg-${Date.now()}`,
      role: 'assistant',
      content: 'Unable to reach the simulated retrieval node. Please retry your query.',
      timestamp: now,
      isError: true,
    }
  }

  // 1. Headphones under ₹1,000
  if (q.includes('under') && (q.includes('1,000') || q.includes('1000')) && q.includes('headphone')) {
    const matches = MOCK_PRODUCTS.filter(
      (p) => p.category === 'Headphones' && p.price <= 1000
    )
    return {
      id: `msg-${Date.now()}`,
      role: 'assistant',
      content: `Here are the top **boAt wireless headphones under ₹1,000** verified from our catalog:\n\n- **boAt Rockerz 450** (₹999) delivers 40mm Signature Sound drivers and dual Bluetooth/AUX support [1].\n- **boAt Immortal 121** (₹949) adds 40ms BEAST™ Mode low-latency audio and 40H playback for gaming [2].`,
      timestamp: now,
      products: matches,
      reasons: {
        'boat-rockerz-450': 'Best overall value under ₹1,000 with 40mm drivers and 58K+ reviews.',
        'boat-immortal-121': 'Lowest price gaming headphone under ₹1,000 with 40ms BEAST Mode.',
      },
      sources: [
        {
          number: 1,
          title: 'boAt Rockerz 450 Official Spec Sheet (Demo)',
          domain: 'demo.boat-lifestyle.local',
          url: 'https://demo.boat-lifestyle.local/products/rockerz-450',
          thumbnail: '/images/products/rockerz-450.jpg',
          verifiedAt: 'Dec 17, 10:24 AM',
          isDemo: true,
        },
        {
          number: 2,
          title: 'boAt Immortal 121 Gaming Edition (Demo)',
          domain: 'demo.boat-lifestyle.local',
          url: 'https://demo.boat-lifestyle.local/products/immortal-121',
          thumbnail: '/images/products/hero-headphones.jpg',
          verifiedAt: 'Dec 17, 09:12 AM',
          isDemo: true,
        },
      ],
      agentSummary: 'Budget Agent + Product Search Agent • 2 matches under ₹1,000',
    }
  }

  // 2. Earbuds with long battery life
  if (q.includes('battery') && q.includes('earbud')) {
    const matches = MOCK_PRODUCTS.filter((p) => p.category === 'True Wireless Earbuds')
    return {
      id: `msg-${Date.now()}`,
      role: 'assistant',
      content: `If battery longevity is your priority, **boAt Nirvana Ion ANC** leads with an extraordinary **120 hours** of total playback [1], followed by **Airdopes 141 ANC** (42H) [2] and **Airdopes 161** (40H + ASAP Charge) [3].`,
      timestamp: now,
      products: matches,
      reasons: {
        'boat-nirvana-ion-anc': 'Industry-leading 120H playback + 32dB Hybrid ANC.',
        'boat-airdopes-141-anc': '42H battery with 32dB ANC under ₹1,600.',
        'boat-airdopes-161': 'Best budget 40H TWS with 10-min ASAP Charge.',
      },
      sources: [
        {
          number: 1,
          title: 'boAt Nirvana Ion ANC 120H Battery Specs (Demo)',
          domain: 'demo.boat-lifestyle.local',
          url: 'https://demo.boat-lifestyle.local/products/nirvana-ion-anc',
          thumbnail: '/images/products/airdopes-161.svg',
          verifiedAt: 'Dec 16, 05:18 PM',
          isDemo: true,
        },
        {
          number: 2,
          title: 'boAt Airdopes 141 ANC Product Page (Demo)',
          domain: 'demo.boat-lifestyle.local',
          url: 'https://demo.boat-lifestyle.local/products/airdopes-141-anc',
          thumbnail: '/images/products/airdopes-121v2.svg',
          verifiedAt: 'Dec 17, 08:40 AM',
          isDemo: true,
        },
        {
          number: 3,
          title: 'boAt Airdopes 161 Specs (Demo)',
          domain: 'demo.boat-lifestyle.local',
          url: 'https://demo.boat-lifestyle.local/products/airdopes-161',
          thumbnail: '/images/products/airdopes-161.svg',
          verifiedAt: 'Dec 17, 09:56 AM',
          isDemo: true,
        },
      ],
      agentSummary: 'Recommendation Agent • Ranked by battery_life DESC',
    }
  }

  // 3. Best headphones for gaming
  if (q.includes('gaming')) {
    const matches = MOCK_PRODUCTS.filter(
      (p) => p.product_id === 'boat-immortal-121' || p.product_id === 'boat-rockerz-450-pro'
    )
    return {
      id: `msg-${Date.now()}`,
      role: 'assistant',
      content: `For low-latency competitive gaming, look for **BEAST™ Mode** and **ENx™ mic clarity**:\n\n1. **boAt Immortal 121** — 40ms ultra-low latency + RGB LEDs at ₹949 [1].\n2. **boAt Rockerz 450 Pro** — 80ms latency with marathon 70H playback for long sessions [2].`,
      timestamp: now,
      products: matches,
      reasons: {
        'boat-immortal-121': '40ms BEAST Mode latency engineered specifically for mobile/PC gaming.',
        'boat-rockerz-450-pro': '70H battery + comfortable over-head fit for extended gaming.',
      },
      sources: [
        {
          number: 1,
          title: 'boAt Immortal 121 Gaming Specs (Demo)',
          domain: 'demo.boat-lifestyle.local',
          url: 'https://demo.boat-lifestyle.local/products/immortal-121',
          thumbnail: '/images/products/hero-headphones.jpg',
          verifiedAt: 'Dec 17, 09:12 AM',
          isDemo: true,
        },
        {
          number: 2,
          title: 'boAt Rockerz 450 Pro Specs (Demo)',
          domain: 'demo.boat-lifestyle.local',
          url: 'https://demo.boat-lifestyle.local/products/rockerz-450-pro',
          thumbnail: '/images/products/hero-headphones.jpg',
          verifiedAt: 'Dec 17, 10:24 AM',
          isDemo: true,
        },
      ],
      agentSummary: 'Recommendation Agent • Filtered by low-latency BEAST Mode',
    }
  }

  // 4. Compare Rockerz and Airdopes
  if (q.includes('compare')) {
    const p1 = MOCK_PRODUCTS.find((p) => p.product_id === 'boat-rockerz-450')!
    const p2 = MOCK_PRODUCTS.find((p) => p.product_id === 'boat-airdopes-161')!
    return {
      id: `msg-${Date.now()}`,
      role: 'assistant',
      content: `Here is a direct comparison between **boAt Rockerz 450** (On-Ear Headphones) [1] and **boAt Airdopes 161** (True Wireless Earbuds) [2]:\n\nChoose **Rockerz 450** if you prefer plush 40mm over-ear bass and AUX support; choose **Airdopes 161** for pocketable 40H battery, IPX5 sweat resistance, and USB-C ASAP Charge.`,
      timestamp: now,
      comparison: { products: [p1, p2] },
      products: [p1, p2],
      reasons: {
        'boat-rockerz-450': '40mm drivers + AUX wired fallback for desk & travel.',
        'boat-airdopes-161': '40H battery + IPX5 water resistance for workouts & commute.',
      },
      sources: [
        {
          number: 1,
          title: 'boAt Rockerz 450 Technical Specifications (Demo)',
          domain: 'demo.boat-lifestyle.local',
          url: 'https://demo.boat-lifestyle.local/products/rockerz-450',
          thumbnail: '/images/products/rockerz-450.jpg',
          verifiedAt: 'Dec 17, 10:24 AM',
          isDemo: true,
        },
        {
          number: 2,
          title: 'boAt Airdopes 161 Technical Specifications (Demo)',
          domain: 'demo.boat-lifestyle.local',
          url: 'https://demo.boat-lifestyle.local/products/airdopes-161',
          thumbnail: '/images/products/airdopes-161.svg',
          verifiedAt: 'Dec 17, 09:56 AM',
          isDemo: true,
        },
      ],
      agentSummary: 'Comparison Agent • Side-by-side matrix generated',
    }
  }

  // 5. Which earbuds support ANC?
  if (q.includes('anc')) {
    const matches = MOCK_PRODUCTS.filter(
      (p) => p.category === 'True Wireless Earbuds' && p.specifications.anc.toLowerCase().includes('anc')
    )
    return {
      id: `msg-${Date.now()}`,
      role: 'assistant',
      content: `These **boAt Airdopes & Nirvana earbuds** feature Active Noise Cancellation (ANC):\n\n- **boAt Airdopes 141 ANC** (₹1,599) — 32dB Active ANC + 42H playback [1].\n- **boAt Nirvana Ion ANC** (₹2,299) — 32dB Hybrid ANC + 120H battery + In-Ear Detection [2].`,
      timestamp: now,
      products: matches,
      reasons: {
        'boat-airdopes-141-anc': 'Most affordable 32dB ANC earbuds in the lineup.',
        'boat-nirvana-ion-anc': 'Flagship Hybrid ANC with Crystal Bionic HiFi DSP.',
      },
      sources: [
        {
          number: 1,
          title: 'boAt Airdopes 141 ANC Specifications (Demo)',
          domain: 'demo.boat-lifestyle.local',
          url: 'https://demo.boat-lifestyle.local/products/airdopes-141-anc',
          thumbnail: '/images/products/airdopes-121v2.svg',
          verifiedAt: 'Dec 17, 08:40 AM',
          isDemo: true,
        },
        {
          number: 2,
          title: 'boAt Nirvana Ion ANC Specifications (Demo)',
          domain: 'demo.boat-lifestyle.local',
          url: 'https://demo.boat-lifestyle.local/products/nirvana-ion-anc',
          thumbnail: '/images/products/airdopes-161.svg',
          verifiedAt: 'Dec 16, 05:18 PM',
          isDemo: true,
        },
      ],
      agentSummary: 'Product Search Agent • Filtered by Active Noise Cancellation',
    }
  }

  // 6. Warranty claim
  if (q.includes('warranty') || q.includes('claim') || q.includes('support')) {
    return {
      id: `msg-${Date.now()}`,
      role: 'assistant',
      content: `### How to Claim Your boAt Warranty\n\nAll boAt audio & wearable products include a **1-Year Standard Manufacturing Warranty** from the invoice date [1].\n\n1. **Keep your invoice ready** (Amazon, Flipkart, or boAt Lifestyle order PDF).\n2. **Visit the boAt Support Portal** and select *Register a Warranty Claim*.\n3. **Enter product model & issue**, then schedule free doorstep pickup (available across 19,000+ pin codes) [1].\n4. **Replacement / Repair** is dispatched within 5–7 business days after inspection [2].`,
      timestamp: now,
      sources: [
        {
          number: 1,
          title: 'boAt 1-Year Standard Warranty & Claim Guide (Demo)',
          domain: 'demo.boat-lifestyle.local',
          url: 'https://demo.boat-lifestyle.local/pages/warranty',
          verifiedAt: 'Dec 17, 2026',
          isDemo: true,
        },
        {
          number: 2,
          title: '7-Day Replacement & Service Turnaround Policy (Demo)',
          domain: 'demo.boat-lifestyle.local',
          url: 'https://demo.boat-lifestyle.local/pages/returns',
          verifiedAt: 'Dec 15, 2026',
          isDemo: true,
        },
      ],
      agentSummary: 'Customer Support Agent • Retrieved 2 verified policy chunks',
    }
  }

  // General keyword fallback
  const keywordMatches = MOCK_PRODUCTS.filter(
    (p) =>
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q)
  )

  if (keywordMatches.length > 0) {
    return {
      id: `msg-${Date.now()}`,
      role: 'assistant',
      content: `I found **${keywordMatches.length} matching boAt product${keywordMatches.length > 1 ? 's' : ''}** for *"${query}"* using hybrid TiDB Vector + SQL search [1]:`,
      timestamp: now,
      products: keywordMatches.slice(0, 4),
      reasons: Object.fromEntries(
        keywordMatches.slice(0, 4).map((p) => [p.product_id, p.highlights[0] || p.subtitle])
      ),
      sources: [
        {
          number: 1,
          title: `${keywordMatches[0].name} Catalog Record (Demo)`,
          domain: 'demo.boat-lifestyle.local',
          url: keywordMatches[0].source_url,
          thumbnail: keywordMatches[0].image_url,
          verifiedAt: keywordMatches[0].last_updated,
          isDemo: true,
        },
      ],
      agentSummary: 'Product Search Agent • Hybrid SQL + BGE-M3 Demo',
    }
  }

  // No matching products state
  return {
    id: `msg-${Date.now()}`,
    role: 'assistant',
    content: `I couldn't find an exact boAt product matching **"${query}"** in the Phase 1 demo catalog. Try asking about **headphones under ₹1,000**, **ANC earbuds**, **gaming headsets**, or **warranty claims**.`,
    timestamp: now,
    agentSummary: 'Verification Agent • 0 matching catalog records',
  }
}

export const INITIAL_CHAT_SESSIONS: ChatSession[] = [
  {
    id: 'session-1',
    title: 'Headphones under ₹1,000',
    updatedAt: 'Today, 10:30 AM',
    messages: [
      INITIAL_WELCOME_MESSAGE,
      {
        id: 'u-1',
        role: 'user',
        content: 'Best headphones under ₹1,000',
        timestamp: '10:30 AM',
      },
      generateMockChatResponse('Best headphones under ₹1,000'),
    ],
  },
  {
    id: 'session-2',
    title: 'ANC Earbuds Comparison',
    updatedAt: 'Yesterday',
    messages: [
      INITIAL_WELCOME_MESSAGE,
      {
        id: 'u-2',
        role: 'user',
        content: 'Which earbuds support ANC?',
        timestamp: 'Yesterday',
      },
      generateMockChatResponse('Which earbuds support ANC?'),
    ],
  },
  {
    id: 'session-3',
    title: 'Warranty Claim Steps',
    updatedAt: 'Dec 15',
    messages: [
      INITIAL_WELCOME_MESSAGE,
      {
        id: 'u-3',
        role: 'user',
        content: 'How do I claim my warranty?',
        timestamp: 'Dec 15',
      },
      generateMockChatResponse('How do I claim my warranty?'),
    ],
  },
]
