import {useLayoutEffect} from 'react'
import React, { useMemo, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { motion, MotionConfig } from 'framer-motion'
import { useCatalogData, useKnowledgeData } from '@/hooks/useCatalogData'
import {
  Activity,
  Bell,
  ChevronLeft,
  ChevronRight,
  Compass,
  Database,
  GitBranch,
  History,
  Home,
  Layers,
  Menu,
  MessageSquare,
  Moon,
  Package,
  Scale,
  Search,
  Settings,
  Sparkles,
  Sun,
  TrendingUp,
  X,
} from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { cn } from '@/lib/utils'
import { FlowingRedWave } from '@/components/ui/MotionPrimitives'

interface NavItem {
  label: string
  to: string
  icon: React.ComponentType<{ className?: string }>
  badge?: string
}

const CUSTOMER_NAV: NavItem[] = [
  { label: 'Home', to: '/', icon: Home },
  { label: 'AI Chatbot', to: '/chat', icon: MessageSquare, badge: 'AI' },
  { label: 'Explore Products', to: '/explore', icon: Compass },
  { label: 'Experience Studio', to: '/experience-studio', icon: Package },
  { label: 'Compare', to: '/compare', icon: Scale },
  { label: 'Chat History', to: '/history', icon: History },
]

const ADMIN_NAV: NavItem[] = [
  { label: 'Overview', to: '/admin', icon: Activity },
  { label: 'Catalog & KB', to: '/admin/catalog', icon: Package },
  { label: 'Web Scraping', to: '/admin/scraping', icon: Layers },
  { label: 'TiDB & Vectors', to: '/admin/database', icon: Database },
  { label: 'AI Studio', to: '/admin/pipeline', icon: GitBranch },
  { label: 'Conversations', to: '/admin/conversations', icon: MessageSquare },
  { label: 'Customer Intel', to: '/admin/intelligence', icon: TrendingUp },
  { label: 'Settings', to: '/admin/settings', icon: Settings },
]

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    mode,
    setMode,
    theme,
    toggleTheme,
    sidebarCollapsed,
    setSidebarCollapsed,
    compareIds,
  } = useApp()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [globalSearch, setGlobalSearch] = useState('')
  const [searchFocused, setSearchFocused] = useState(false)
  const { products: allProducts } = useCatalogData()
  const { docs: allDocs } = useKnowledgeData()
  const navigate = useNavigate()
  const location = useLocation()
  useLayoutEffect(()=>{window.scrollTo({top:0,behavior:'instant'})},[location.pathname])

  const searchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase()
    if (!q) return { products: [], docs: [] }
    return {
      products: allProducts
        .filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q) ||
            (p.sku || '').toLowerCase().includes(q)
        )
        .slice(0, 4),
      docs: allDocs
        .filter(
          (d) =>
            d.title.toLowerCase().includes(q) || d.category.toLowerCase().includes(q)
        )
        .slice(0, 3),
    }
  }, [allDocs, allProducts, globalSearch])

  const isAdminRoute = location.pathname.startsWith('/admin')
  const activeMode = isAdminRoute ? 'admin' : mode
  const navItems = activeMode === 'admin' ? ADMIN_NAV : CUSTOMER_NAV

  const handleModeSwitch = (target: 'customer' | 'admin') => {
    setMode(target)
    setMobileOpen(false)
    navigate(target === 'admin' ? '/admin' : '/')
  }

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!globalSearch.trim()) return
    if (activeMode === 'admin') {
      navigate(`/admin/catalog?q=${encodeURIComponent(globalSearch.trim())}`)
    } else {
      navigate(`/explore?q=${encodeURIComponent(globalSearch.trim())}`)
    }
    setGlobalSearch('')
  }

  const SidebarContent = (
    <div className="relative flex flex-col h-full bg-[#101014] text-white overflow-hidden select-none">
      {/* Subtle top-left glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 -left-16 w-48 h-48 rounded-full bg-[#FF0033]/20 blur-3xl"
      />

      {/* Brand Header */}
      <div className="relative z-10 flex items-center justify-between px-4 pt-5 pb-4">
        <Link
          to={activeMode === 'admin' ? '/admin' : '/'}
          className="flex items-center gap-2.5 focus:outline-none"
        >
          <span className="text-2xl font-extrabold tracking-tight">
            bo<span className="text-[#FF0033]">A</span>t
          </span>
          {!sidebarCollapsed && (
            <span className="px-2 py-0.5 rounded-full bg-white/10 text-[10px] font-semibold tracking-wide text-white/80">
              {activeMode === 'admin' ? 'RAG Studio' : 'Audio'}
            </span>
          )}
        </Link>

        <button
          type="button"
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden lg:inline-flex cursor-pointer p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors"
        >
          {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden cursor-pointer p-1.5 rounded-lg text-white/70 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav aria-label="Primary navigation" className="relative z-10 flex-1 overflow-y-auto px-3 space-y-1 py-2">
        {navItems.map((item) => {
          const Icon = item.icon
          const badge =
            item.to === '/compare' && compareIds.length > 0
              ? String(compareIds.length)
              : item.badge

          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/' || item.to === '/admin'}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                cn(
                  'relative group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors duration-200',
                  isActive
                    ? 'text-white'
                    : 'text-white/70 hover:text-white hover:bg-white/8'
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span
                      layoutId={`sidebar-active-pill-${activeMode}`}
                      transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                      className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#FF1744] to-[#D5002B] shadow-[0_8px_20px_-6px_rgba(255,23,68,0.55)]"
                    />
                  )}
                  <Icon className="relative z-10 w-4 h-4 shrink-0" />
                  {!sidebarCollapsed && (
                    <span className="relative z-10 truncate flex-1">{item.label}</span>
                  )}
                  {!sidebarCollapsed && badge && (
                    <span
                      className={cn(
                        'relative z-10 px-1.5 py-0.5 rounded-full text-[10px] font-bold',
                        isActive ? 'bg-white text-[#FF1744]' : 'bg-[#FF1744] text-white'
                      )}
                    >
                      {badge}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          )
        })}
      </nav>

      {/* Flowing red wave at bottom of sidebar */}
      <FlowingRedWave className="absolute bottom-0 left-0 w-full h-24 opacity-40" />
    </div>
  )

  return (
    <div className="min-h-screen flex bg-[var(--bg-page)] text-[var(--text-primary)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#FF0033] focus:text-white"
      >
        Skip to content
      </a>

      {/* Desktop Collapsible Sidebar */}
      <aside
        className={cn(
          'hidden lg:block shrink-0 sticky top-0 h-screen transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] z-30',
          sidebarCollapsed ? 'w-[74px]' : 'w-[248px]'
        )}
      >
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-[264px] max-w-[85vw] h-full z-10">{SidebarContent}</aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 glass-panel border-b border-[var(--border-subtle)] px-4 md:px-6 py-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 flex-1 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden cursor-pointer p-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
              >
                <Menu className="w-5 h-5" />
              </button>

              <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#FF0033] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={globalSearch}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  placeholder={
                    activeMode === 'admin'
                      ? 'Search products, knowledge docs, or logs...'
                      : 'Search products, categories or ask anything...'
                  }
                  className="w-full pl-10 pr-4 py-2 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[#FF0033]/30"
                />
                {searchFocused && globalSearch.trim().length > 0 && (
                  <div className="absolute left-0 right-0 mt-2 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-2xl p-2 z-50 space-y-2 max-h-80 overflow-y-auto">
                    {searchResults.products.length > 0 && (
                      <div>
                        <p className="px-2.5 py-1 text-[10px] font-bold uppercase text-[var(--text-muted)]">
                          Products
                        </p>
                        {searchResults.products.map((p) => (
                          <button
                            key={p.product_id}
                            type="button"
                            onMouseDown={() => {
                              navigate(`/product/${p.product_id}`)
                              setGlobalSearch('')
                            }}
                            className="cursor-pointer w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl hover:bg-[var(--bg-muted)] text-left text-xs"
                          >
                            <span className="font-semibold truncate">{p.name}</span>
                            <span className="text-[11px] text-[#FF0033] font-mono-data shrink-0 ml-2">
                              {p.category}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                    {searchResults.docs.length > 0 && (
                      <div>
                        <p className="px-2.5 py-1 text-[10px] font-bold uppercase text-[var(--text-muted)]">
                          Knowledge Base
                        </p>
                        {searchResults.docs.map((d) => (
                          <button
                            key={d.id}
                            type="button"
                            onMouseDown={() => {
                              navigate('/admin/knowledge-base')
                              setGlobalSearch('')
                            }}
                            className="cursor-pointer w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl hover:bg-[var(--bg-muted)] text-left text-xs"
                          >
                            <span className="truncate">{d.title}</span>
                            <span className="text-[11px] text-[var(--text-muted)] shrink-0 ml-2">
                              {d.category}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                    {searchResults.products.length === 0 && searchResults.docs.length === 0 && (
                      <p className="px-3 py-2 text-xs text-[var(--text-muted)]">
                        Press Enter to filter {activeMode === 'admin' ? 'Catalog' : 'Explore'}.
                      </p>
                    )}
                  </div>
                )}
              </form>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {/* Dev-only Customer <-> Admin View Switcher */}
              <div
                role="group"
                aria-label="Experience mode switch"
                className="inline-flex items-center p-1 rounded-full bg-[var(--bg-muted)] border border-[var(--border-subtle)]"
              >
                <button
                  type="button"
                  onClick={() => handleModeSwitch('customer')}
                  className={cn(
                    'cursor-pointer px-2.5 sm:px-3 py-1 rounded-full text-xs font-semibold transition-all',
                    activeMode === 'customer'
                      ? 'text-white shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  )}
                >
                  {activeMode==='customer'&&<motion.i layoutId="mode" className="absolute inset-0 rounded-full bg-red-600 -z-10" />}
                  Customer
                </button>
                <button
                  type="button"
                  onClick={() => handleModeSwitch('admin')}
                  className={cn(
                    'cursor-pointer px-2.5 sm:px-3 py-1 rounded-full text-xs font-semibold transition-all',
                    activeMode === 'admin'
                      ? 'bg-[#101014] text-white dark:bg-white dark:text-[#101014] shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  )}
                >
                  {activeMode==="admin"&&<motion.i layoutId="mode" className="absolute inset-0 rounded-full bg-zinc-900 -z-10" />} Admin
                </button>
              </div>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
                className="cursor-pointer p-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-muted)] transition-colors"
              >
                {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen(!notifOpen)}
                  aria-label="Notifications"
                  className="cursor-pointer relative p-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-muted)] transition-colors"
                >
                  <Bell className="w-4 h-4" />
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#FF0033]" />
                </button>
                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-xl p-3 z-50">
                    <div className="flex items-center justify-between mb-2">
                      <span className="title-4">Shopping updates</span>
                      <span className="caption-2 px-2 py-0.5 rounded-full bg-[#FFF0F3] text-[#C90024]">
                        Shopping
                      </span>
                    </div>
                    <ul className="space-y-2 text-xs text-[var(--text-secondary)]">
                      <li className="p-2 rounded-xl bg-[var(--bg-muted)]">
                        <Sparkles className="w-3.5 h-3.5 text-[#FF0033] inline mr-1.5" />
                        Browse products and compare specifications.
                      </li>
                      <li className="p-2 rounded-xl bg-[var(--bg-muted)]">
                        AI replies are currently unavailable.
                      </li>
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        <main
          id="main-content" data-mode={activeMode}
          className={cn(
            'flex-1 p-3.5 sm:p-4 md:p-6 max-w-[1600px] w-full mx-auto',
            activeMode === 'customer' && 'pb-24 lg:pb-6'
          )}
        >
          <MotionConfig reducedMotion="user">{children}</MotionConfig>
        </main>

        {/* Mobile Bottom Navigation for Customer Shopping Experience */}
        {activeMode === 'customer' && (
          <nav
            aria-label="Mobile bottom navigation"
            className="lg:hidden fixed bottom-3 left-3 right-3 z-40 rounded-2xl glass-panel shadow-[0_12px_32px_-8px_rgba(23,23,23,0.22)] px-2 py-1.5 flex items-center justify-around"
          >
            {CUSTOMER_NAV.map((item) => {
              const Icon = item.icon
              const badge =
                item.to === '/compare' && compareIds.length > 0
                  ? String(compareIds.length)
                  : undefined
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    cn(
                      'relative flex flex-col items-center justify-center gap-0.5 px-2.5 py-1.5 rounded-xl min-w-[52px] min-h-[44px] text-[10px] font-semibold transition-colors',
                      isActive
                        ? 'text-[#FF1744] bg-[#FCE4DE]/80 dark:bg-[#FF1744]/15'
                        : 'text-[var(--text-secondary)]'
                    )
                  }
                >
                  {location.pathname===item.to&&<motion.i layoutId="mobile-active" className="absolute inset-x-3 bottom-0 h-0.5 bg-red-500" transition={{type:'spring',stiffness:340,damping:32}}/>}
                  <Icon className="w-4 h-4" />
                  <span className="truncate max-w-[56px]">
                    {item.label === 'Explore Products' ? 'Explore' : item.label === 'AI Chatbot' ? 'Ask AI' : item.label === 'Chat History' ? 'History' : item.label}
                  </span>
                  {badge && (
                    <span className="absolute top-1 right-1.5 px-1 min-w-[14px] h-[14px] rounded-full bg-[#FF1744] text-white text-[9px] font-bold flex items-center justify-center">
                      {badge}
                    </span>
                  )}
                </NavLink>
              )
            })}
          </nav>
        )}

        <footer className="border-t border-[var(--border-subtle)] px-6 py-4 text-xs text-[var(--text-muted)] flex flex-wrap items-center justify-between gap-2 pb-24 lg:pb-4">
          <span>boAt · Audio & wearables</span>
          <div className="flex items-center gap-4">
            <Link to="/admin/integrations" className="hover:text-[#FF1744] transition-colors">
              Architecture
            </Link>
            <Link to="/admin/settings" className="hover:text-[#FF1744] transition-colors">
              Preferences
            </Link>
          </div>
        </footer>
      </div>
    </div>
  )
}
