import { Link } from 'react-router-dom'
import { Heart, Scale } from 'lucide-react'
import { useState } from 'react'
import { type Product } from '@/data/products'
import { calcDiscountPercent, formatINR } from '@/lib/utils'
import { useApp } from '@/context/AppContext'
import { Photo, shortName } from './Photo'

export function ProductCard({ product: p, compact = false }: { product: Product; compact?: boolean }) {
  const { wishlistIds, toggleWishlist, compareIds, toggleCompare } = useApp()
  const [choice, set] = useState(-1)
  const v = p.variants?.[choice],
    price = v?.price ?? p.price,
    original = v?.original_price ?? p.original_price
  const discount = calcDiscountPercent(price, original)
  const id = p.product_id,
    url = '/product/' + id
  return (
    <article
      className={'gear ' + (compact ? 'compact' : '')}
      style={{ '--tone': p.accent_color } as React.CSSProperties}
    >
      <Link className="pack" to={url}>
        <Photo
          fallback={p.image_url}
          loading="lazy"
          src={v?.local_image_path || v?.image_url || p.image_url}
          alt={p.name}
        />
      </Link>
      <button
        className="save"
        aria-label={'Save ' + p.name}
        aria-pressed={wishlistIds.includes(id)}
        onClick={() => toggleWishlist(id)}
      >
        <Heart size={17} />
      </button>
      <small>
        {v?.in_stock == null ? p.stock_status : v.in_stock ? 'In Stock' : 'Out of Stock'}{' '}
        {p.rating > 0 && ' · ★ ' + p.rating}
      </small>
      <Link to={url}>
        <h3 title={p.name}>{shortName(p.name)}</h3>
      </Link>
      {p.variants && p.variants.length > 1 && (
        <div className="choices">
          {p.variants.map((item, i) => (
            <button
              key={item.variant_id || i}
              title={item.color || item.title}
              aria-pressed={choice === i}
              onClick={() => set(i === choice ? -1 : i)}
            >
              {item.color || item.title}
            </button>
          ))}
        </div>
      )}
      <div className="cost">
        <b>{formatINR(price)}</b>{' '}
        {discount > 0 && (
          <>
            <s>{formatINR(original)}</s> −{discount}%
          </>
        )}
      </div>
      <div className="actions">
        <Link className="pill" to={url}>
          View Details
        </Link>
        <button
          aria-label={'Compare ' + p.name}
          aria-pressed={compareIds.includes(id)}
          onClick={() => toggleCompare(id)}
        >
          <Scale size={17} />
        </button>
      </div>
    </article>
  )
}
