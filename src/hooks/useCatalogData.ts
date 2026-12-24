import { useEffect, useState } from 'react'
import { type Product } from '@/data/products'
import { KB_DOCUMENTS, type KBDocument } from '@/data/adminMock'
import { fetchScrapedKnowledge, fetchScrapedProducts, fetchScrapeStatus } from '@/services/api'

let pendingReqId = 0
let pendingPromise: Promise<{ products: Product[]; isLive: boolean; reqId: number }> | undefined

function loadProducts() {
  if (!pendingPromise) {
    const reqId = ++pendingReqId
    pendingPromise = fetchScrapedProducts()
      .then((res) => ({ ...res, reqId }))
      .catch(() => ({ products: [], isLive: false, reqId }))
      .finally(() => {
        pendingPromise = undefined
      })
  }
  return pendingPromise
}

export function useCatalogData() {
  const [products, setProducts] = useState<Product[]>([])
  const [isLive, setIsLive] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let active = true
    let latestReqId = 0
    const load = () => {
      loadProducts().then((res) => {
        if (active && res.reqId >= latestReqId) {
          latestReqId = res.reqId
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
