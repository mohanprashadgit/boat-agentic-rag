import React, { createContext, useContext, useEffect, useState } from 'react'

export type AppMode = 'customer' | 'admin'
export type ThemeMode = 'light' | 'dark'

interface AppContextValue {
  mode: AppMode
  setMode: (mode: AppMode) => void
  theme: ThemeMode
  setTheme: (theme: ThemeMode) => void
  toggleTheme: () => void
  reducedMotion: boolean
  setReducedMotion: (val: boolean) => void
  sidebarCollapsed: boolean
  setSidebarCollapsed: (val: boolean) => void
  compareIds: string[]
  toggleCompare: (productId: string) => void
  clearCompare: () => void
  wishlistIds: string[]
  toggleWishlist: (productId: string) => void
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<AppMode>('customer')
  const [theme, setTheme] = useState<ThemeMode>('light')
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  )
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [compareIds, setCompareIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('boat_compare_ids')
      if (saved) return JSON.parse(saved)
    } catch {
      // ignore
    }
    return []
  })
  const [wishlistIds, setWishlistIds] = useState<string[]>(['boat-rockerz-450'])

  useEffect(() => {
    try {
      localStorage.setItem('boat_compare_ids', JSON.stringify(compareIds))
    } catch {
      // ignore
    }
  }, [compareIds])

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
  }, [theme])

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('reduced-motion', reducedMotion)
  }, [reducedMotion])

  const toggleTheme = () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))

  const toggleCompare = (productId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(productId)) return prev.filter((id) => id !== productId)
      if (prev.length >= 3) return [...prev.slice(1), productId]
      return [...prev, productId]
    })
  }

  const clearCompare = () => setCompareIds([])

  const toggleWishlist = (productId: string) => {
    setWishlistIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    )
  }

  return (
    <AppContext.Provider
      value={{
        mode,
        setMode,
        theme,
        setTheme,
        toggleTheme,
        reducedMotion,
        setReducedMotion,
        sidebarCollapsed,
        setSidebarCollapsed,
        compareIds,
        toggleCompare,
        clearCompare,
        wishlistIds,
        toggleWishlist,
      }}
    >
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}
