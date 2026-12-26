'use client'

import { useGANGUStore } from '@/lib/store'
import AgentFace from '@/components/agents/AgentFace'
import { Star, Clock, PackageCheck } from 'lucide-react'

interface ProductComparisonProps {
  onSelectProduct: (productIndex: number) => void
}

function sourceOf(source?: string) {
  if (source === 'live_zepto_mcp' || source === 'live_swiggy_mcp') return { label: 'Live price', tone: 'live', priceNote: 'current price' }
  if (source === 'catalog_estimate') return { label: 'Estimated', tone: 'estimate', priceNote: 'estimated' }
  return { label: 'Demo data', tone: 'demo', priceNote: 'demo price' }
}

export default function ProductComparison({ onSelectProduct }: ProductComparisonProps) {
  const { comparison, recommendation } = useGANGUStore()
  if (!comparison?.products?.length) return null

  const recommendedIndex = recommendation?.selected_index ?? comparison.recommended_index ?? 0
  const count = comparison.products.length

  return (
    <section className="options animate-rise" aria-labelledby="options-title">
      <header className="options-head">
        <h2 id="options-title">{count === 1 ? 'One option for you' : `${count} options for you`}</h2>
        <p>Tap Review to see the full details. Nothing is ordered until you say yes.</p>
      </header>

      <ol className="options-list">
        {comparison.products.map((product, index) => {
          const suggested = index === recommendedIndex
          const source = sourceOf(product.source)
          return (
            <li key={`${product.platform}-${product.name}-${index}`} className={suggested ? 'is-suggested' : ''}>
              {suggested && <p className="options-stamp"><AgentFace agent="decide" /> GANGU suggests this one</p>}
              <div className="option-row">
                <div className="option-thumb" aria-hidden>
                  {product.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={product.image} alt="" onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none' }} />
                  ) : (
                    <PackageCheck />
                  )}
                </div>

                <div className="option-main">
                  <h3>{product.name}</h3>
                  <p className="option-meta">
                    <span className="option-store">{product.platform}</span>
                    <span className={`data-source is-${source.tone}`}>{source.label}</span>
                    {product.delivery_time && <span><Clock aria-hidden /> {product.delivery_time}</span>}
                    {product.rating != null && <span><Star aria-hidden /> {product.rating}</span>}
                    {product.stock_status === 'in_stock' && <span className="option-stock">In stock</span>}
                  </p>
                </div>

                <div className="option-price">
                  <strong>₹{product.price.toLocaleString('en-IN')}</strong>
                  <small>{source.priceNote}</small>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectProduct(index)}
                  className={suggested ? 'btn-primary option-action' : 'btn-secondary option-action'}
                  aria-label={`Review ${product.name} from ${product.platform}, ₹${product.price}`}
                >
                  Review
                </button>
              </div>
              {suggested && recommendation?.reasoning && (
                <p className="option-reason"><strong>Why:</strong> {recommendation.reasoning}</p>
              )}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
