'use client'

import { CheckCircle2, FlaskConical, RotateCcw } from 'lucide-react'
import { useGANGUStore } from '@/lib/store'
import { useDialog } from '@/lib/useDialog'

export default function SuccessScreen({ onNewOrder }: { onNewOrder: () => void }) {
  const { orderId, orderSimulated, comparison, recommendation } = useGANGUStore()
  const dialogRef = useDialog<HTMLDivElement>(onNewOrder)
  if (!orderId) return null
  const product = comparison?.products[recommendation?.selected_index || 0]

  return (
    <div className="dialog-overlay">
      <div ref={dialogRef} className="dialog result-dialog animate-rise" role="dialog" aria-modal="true" aria-labelledby="result-heading">
        <span className={`result-badge ${orderSimulated ? 'is-test' : 'is-done'}`} aria-hidden>
          {orderSimulated ? <FlaskConical /> : <CheckCircle2 />}
        </span>
        <h2 id="result-heading">{orderSimulated ? 'Safe test finished' : 'Order placed'}</h2>
        <p className="dialog-lede">
          {orderSimulated
            ? 'GANGU ran the confirmation with estimated data. No real order was placed and you were not charged.'
            : `${product?.platform ?? 'The store'} accepted your order.`}
        </p>

        <dl className="bill">
          <div><dt>Reference</dt><dd className="bill-ref">{orderId}</dd></div>
          {product && (
            <>
              <div className="bill-item"><dt>Item</dt><dd><strong>{product.name}</strong><span>{product.platform}</span></dd></div>
              {product.delivery_time && <div><dt>Delivery estimate</dt><dd>{product.delivery_time}</dd></div>}
              <div className="bill-total"><dt>{orderSimulated ? 'Estimated total' : 'Total'}</dt><dd>₹{product.price.toLocaleString('en-IN')}</dd></div>
            </>
          )}
        </dl>

        <div className="dialog-actions">
          <button onClick={onNewOrder} className="btn-primary btn-large" data-autofocus>
            <RotateCcw aria-hidden /> Start a new list
          </button>
        </div>
      </div>
    </div>
  )
}
