import { Navigate } from 'react-router-dom'
import { StaffAccess } from '@/components/StaffAccess'
import { lazy, Suspense } from 'react'
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { AppProvider, useApp } from '@/context/AppContext'
import { AppShell } from '@/components/layout/AppShell'
import { HomePage } from '@/pages/customer/HomePage'
import { ExplorePage } from '@/pages/customer/ExplorePage'
import { ProductDetailsPage } from '@/pages/customer/ProductDetailsPage'
import { ComparePage } from '@/pages/customer/ComparePage'
import { ChatHistoryPage } from '@/pages/customer/ChatHistoryPage'

const ChatbotPage = lazy(() =>
  import('@/pages/customer/ChatbotPage').then((m) => ({ default: m.ChatbotPage })),
)
const AdminOverviewPage = lazy(() =>
  import('@/pages/admin/AdminOverviewPage').then((m) => ({ default: m.AdminOverviewPage })),
)
const AdminCatalogPage = lazy(() =>
  import('@/pages/admin/AdminCatalogPage').then((m) => ({ default: m.AdminCatalogPage })),
)
const AdminScrapingPage = lazy(() =>
  import('@/pages/admin/AdminScrapingPage').then((m) => ({ default: m.AdminScrapingPage })),
)
const AdminDatabasePage = lazy(() =>
  import('@/pages/admin/AdminDatabasePage').then((m) => ({ default: m.AdminDatabasePage })),
)
const AdminKnowledgeBasePage = lazy(() =>
  import('@/pages/admin/AdminKnowledgeBasePage').then((m) => ({ default: m.AdminKnowledgeBasePage })),
)
const AdminAgentsPage = lazy(() =>
  import('@/pages/admin/AdminAgentsPage').then((m) => ({ default: m.AdminAgentsPage })),
)
const AdminPipelinePage = lazy(() =>
  import('@/pages/admin/AdminPipelinePage').then((m) => ({ default: m.AdminPipelinePage })),
)
const AdminGeminiPage = lazy(() =>
  import('@/pages/admin/AdminGeminiPage').then((m) => ({ default: m.AdminGeminiPage })),
)
const AdminAnalyticsPage = lazy(() =>
  import('@/pages/admin/AdminOpsPages').then((m) => ({ default: m.AdminAnalyticsPage })),
)
const AdminCustomerIntelligencePage = lazy(() =>
  import('@/pages/admin/AdminCustomerIntelligencePage').then((m) => ({ default: m.AdminCustomerIntelligencePage })),
)
const AdminConversationsPage = lazy(() =>
  import('@/pages/admin/AdminOpsPages').then((m) => ({ default: m.AdminConversationsPage })),
)
const AdminIntegrationsPage = lazy(() =>
  import('@/pages/admin/AdminOpsPages').then((m) => ({ default: m.AdminIntegrationsPage })),
)
const AdminSettingsPage = lazy(() =>
  import('@/pages/admin/AdminOpsPages').then((m) => ({ default: m.AdminSettingsPage })),
)

function NotFoundPage() {
  return (
    <div className="glass-panel rounded-3xl p-12 text-center max-w-lg mx-auto my-12 space-y-4">
      <p className="text-5xl font-extrabold text-[#FF0033]">404</p>
      <h1 className="heading-5">Page not found</h1>
      <p className="body-6 text-[var(--text-secondary)]">
        The boAt AI page you requested does not exist.
      </p>
      <Link
        to="/"
        className="inline-block px-5 py-2.5 rounded-full bg-[#FF0033] text-white text-sm font-semibold"
      >
        Back to Home
      </Link>
    </div>
  )
}

const ExperienceStudio = lazy(() => import('@/pages/customer/VirtualShowroom'))

function AnimatedRoutes() {
  const location = useLocation()
  const { reducedMotion } = useApp()

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      >
        <Suspense
          fallback={
            <div role="status" className="p-6">
              Loading…
            </div>
          }
        >
          <Routes location={location}>
            {/* Customer Shopping Experience */}
            <Route path="/" element={<HomePage />} />
            <Route path="/chat" element={<ChatbotPage />} />
            <Route path="/explore" element={<ExplorePage />} />
            <Route path="/showroom" element={<Navigate to="/experience-studio" replace />} />
            <Route path="/experience-studio" element={<ExperienceStudio />} />
            <Route path="/product/:id" element={<ProductDetailsPage />} />
            <Route path="/compare" element={<ComparePage />} />
            <Route path="/history" element={<ChatHistoryPage />} />

            {/* Administration & RAG Studio */}
            <Route path="/staff-login" element={<StaffAccess/>}/>
            <Route element={<StaffAccess/>}>
            <Route path="/admin" element={<AdminOverviewPage />} />
            <Route path="/admin/catalog" element={<AdminCatalogPage />} />
            <Route path="/admin/scraping" element={<AdminScrapingPage />} />
            <Route path="/admin/knowledge-base" element={<AdminKnowledgeBasePage />} />
            <Route path="/admin/database" element={<AdminDatabasePage />} />
            <Route path="/admin/agents" element={<AdminAgentsPage />} />
            <Route path="/admin/pipeline" element={<AdminPipelinePage />} />
            <Route path="/admin/gemini" element={<AdminGeminiPage />} />
            <Route path="/admin/conversations" element={<AdminConversationsPage />} />
            <Route path="/admin/intelligence" element={<AdminCustomerIntelligencePage />} />
            <Route path="/admin/analytics" element={<AdminAnalyticsPage />} />
            <Route path="/admin/integrations" element={<AdminIntegrationsPage />} />
            <Route path="/admin/settings" element={<AdminSettingsPage />} />

            </Route>
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </motion.div>
    </AnimatePresence>
  )
}

export function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <AppShell>
          <AnimatedRoutes />
        </AppShell>
      </AppProvider>
    </BrowserRouter>
  )
}

export default App
