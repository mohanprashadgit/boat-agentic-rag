import { Link } from 'react-router-dom'
import {Photo,shortName} from '@/components/products/Photo'
import { Sparkles, Star, X } from 'lucide-react'
import { type Product } from '@/data/products'
import { useCatalogData } from '@/hooks/useCatalogData'
import { useApp } from '@/context/AppContext'
import { cn, formatINR } from '@/lib/utils'

export function ComparePage() {
  const { compareIds, toggleCompare } = useApp()
  const { products: allProducts } = useCatalogData()

  const selectedProducts = compareIds
    .map((id) => allProducts.find((p) => p.product_id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))

  const rows: { label: string; getValue: (p: Product) => string }[] = [
    { label: 'Price', getValue: (p) => formatINR(p.price) },
    { label: 'Rating', getValue: (p) => p.rating ? `${p.rating} ★ (${p.reviews_count})` : "Not rated" },
    { label: 'Battery Life', getValue: (p) => p.specifications.battery_life },
    { label: 'Bluetooth Version', getValue: (p) => p.specifications.bluetooth },
    { label: 'Driver Size', getValue: (p) => p.specifications.driver_size },
    { label: 'ANC', getValue: (p) => p.specifications.anc },
    { label: 'Water Resistance', getValue: (p) => p.specifications.water_resistance },
    { label: 'Gaming Latency', getValue: (p) => p.specifications.gaming_latency },
    { label: 'Warranty', getValue: (p) => p.specifications.warranty },
    { label: 'Availability', getValue: (p) => p.stock_status },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="heading-4">Product Comparison</h1>
          <p className="body-6 text-[var(--text-secondary)]">
            Compare up to 3 boAt products side by side.
          </p>
        </div>

        <select
          value=""
          onChange={(e) => {
            if (e.target.value) toggleCompare(e.target.value)
          }}
          aria-label="Add product to comparison"
          className="min-w-0 max-w-full sm:max-w-[45%] px-4 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm font-medium"
        >
          <option value="">+ Add product to compare ({selectedProducts.length}/3)</option>
          {allProducts.filter((p) => !compareIds.includes(p.product_id)).map((p) => (
            <option key={p.product_id} value={p.product_id}>
              {shortName(p.name)} ({formatINR(p.price)})
            </option>
          ))}
        </select>
      </div>

      {/* AI Recommendation Summary */}
      {selectedProducts.length >= 2 && (
        <div className="glass-panel-red rounded-2xl p-4 flex items-start gap-3">
          <div className="p-2 rounded-xl bg-[#FF0033] text-white shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <p className="title-4">Price comparison</p>
            <p className="body-6 text-[var(--text-secondary)] mt-0.5">
              Between {selectedProducts.map((p) => shortName(p.name)).join(' and ')},{' '}
              <strong>
                {selectedProducts.reduce((a, b) => (a.price <= b.price ? a : b)).name}
              </strong>{' '}
              is the most budget-friendly at{' '}
              {formatINR(Math.min(...selectedProducts.map((p) => p.price)))}.
            </p>
          </div>
        </div>
      )}

      {selectedProducts.length === 0 ? (
        <div className="glass-panel rounded-3xl p-10 text-center">
          <p className="title-2">No products selected</p>
          <p className="body-6 text-[var(--text-secondary)] mt-1">
            Use the dropdown above to select up to 3 boAt products.
          </p>
        </div>
      ) : (
        <div className="glass-panel rounded-3xl overflow-x-auto">
          <table className="compare-table w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-subtle)]">
                <th className="p-4 sm:w-48 text-xs font-bold uppercase text-[var(--text-muted)]">
                  Specification
                </th>
                {selectedProducts.map((p) => (
                  <th key={p.product_id} className="p-4 align-top">
                    <div className="relative rounded-2xl bg-[var(--bg-muted)]/60 p-3 text-center">
                      <button
                        type="button"
                        onClick={() => toggleCompare(p.product_id)}
                        aria-label={`Remove ${shortName(p.name)}`}
                        className="cursor-pointer absolute top-2 right-2 p-1 rounded-full hover:bg-[var(--bg-surface)]"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                      <Link to={'/product/'+encodeURIComponent(p.product_id)} className="h-44 rounded-xl bg-white flex items-center justify-center mb-2">
                        <Photo src={p.image_url} alt={shortName(p.name)} className="h-40 w-44 object-contain" />
                      </Link>
                      <p className="title-4">{shortName(p.name)}</p>
                      <p className="caption-2 text-[#FF0033] font-mono-data mt-0.5">
                        {formatINR(p.price)}
                      </p>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
              {rows.map((row) => {
                const vals = selectedProducts.map((p) => row.getValue(p))
                const hasDiff = new Set(vals).size > 1
                return (
                  <tr
                    key={row.label}
                    className={cn(hasDiff && 'bg-[#FFF0F3]/35 dark:bg-[#FF0033]/5')}
                  >
                    <td className="p-4 font-semibold text-[var(--text-secondary)]">
                      {row.label}
                    </td>
                    {selectedProducts.map((p) => (
                      <td key={p.product_id} className="p-4 font-medium">
                        {row.label === 'Rating' && p.rating>0 ? (
                          <span className="inline-flex items-center gap-1">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                            {row.getValue(p)}
                          </span>
                        ) : (
                          row.getValue(p)
                        )}
                      </td>
                    ))}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
