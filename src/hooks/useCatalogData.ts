import { useEffect, useState } from 'react'
import { MOCK_PRODUCTS, type Product } from '@/data/products'
import { KB_DOCUMENTS, type KBDocument } from '@/data/adminMock'
import { fetchScrapedKnowledge, fetchScrapedProducts, fetchScrapeStatus } from '@/services/api'

// The shell and page subscribe together. Share only the in-flight request.
let pending:ReturnType<typeof fetchScrapedProducts>|undefined
function loadProducts(){
 return pending??=fetchScrapedProducts().finally(()=>{pending=undefined})
}

export function useCatalogData() {
  const [products, setProducts] = useState<Product[]>(MOCK_PRODUCTS)
  const [isLive, setIsLive] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let active = true
    const load = () => {
      loadProducts().then((res) => {
        if (active) {
          setProducts(res.products)
          setIsLive(res.isLive)
          setIsLoading(false)
        }
      })
    }
    load()
    const id = window.setInterval(async () => {
      const st = await fetchScrapeStatus()
      if (st?.state === 'running') load()
    }, 10000)
    return () => {
      active = false
      window.clearInterval(id)
    }
  }, [])

  return { products, isLive, isLoading }
}

export function useKnowledgeData() {
  const [docs, setDocs] = useState<KBDocument[]>(KB_DOCUMENTS)
  const [isLive, setIsLive] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let active = true
    const load = () => {
      fetchScrapedKnowledge().then((res) => {
        if (active) {
          setDocs(res.docs)
          setIsLive(res.isLive)
          setIsLoading(false)
        }
      })
    }
    load()
    const id = window.setInterval(async () => {
      const st = await fetchScrapeStatus()
      if (st?.state === 'running') load()
    }, 12000)
    return () => {
      active = false
      window.clearInterval(id)
    }
  }, [])

  return { docs, isLive, isLoading }
}
