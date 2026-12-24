import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`
}

export function calcDiscountPercent(price: number, originalPrice: number): number {
  if (!originalPrice || originalPrice <= price) return 0
  return Math.round(((originalPrice - price) / originalPrice) * 100)
}

export const ADMIN_CHART_PALETTE = {
  cyan: '#38BDF8',
  emerald: '#10B981',
  violet: '#A78BFA',
  amber: '#F59E0B',
  teal: '#2DD4BF',
  pink: '#F472B6',
  red: '#FF1744',
} as const

export const ADMIN_CHART_SERIES = [
  ADMIN_CHART_PALETTE.cyan,
  ADMIN_CHART_PALETTE.emerald,
  ADMIN_CHART_PALETTE.violet,
  ADMIN_CHART_PALETTE.amber,
  ADMIN_CHART_PALETTE.teal,
  ADMIN_CHART_PALETTE.pink,
]

export function getProductBackdropStyle(accentColor?: string) {
  const accent = accentColor || '#FFB5A7'
  return {
    background: `radial-gradient(circle at 50% 38%, ${accent}28 0%, rgba(252, 228, 222, 0.52) 55%, rgba(255, 245, 241, 0.9) 100%)`,
  }
}
