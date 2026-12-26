'use client'

import { Check, RotateCcw } from 'lucide-react'
import AgentFace from '@/components/agents/AgentFace'
import { useGANGUStore } from '@/lib/store'
import { useDialog } from '@/lib/useDialog'

export default function SuccessScreen({ onNewOrder, amount }: { onNewOrder: () => void; amount?: number }) {
  const { orderId, orderSimulated, comparison, recommendation } = useGANGUStore()
  const dialogRef = useDialog<HTMLDivElement>(onNewOrder)
  if (!orderId) return null
  const product = comparison?.products[recommendation?.selected_index || 0]
  const total = amount ?? product?.price ?? 0

  return (
    <div className="dialog-overlay">
      <div ref={dialogRef} className="dialog is-result animate-rise" role="dialog" aria-modal="true" aria-labelledby="result-heading">
        <div className="result-face">
          <AgentFace agent={orderSimulated ? 'decide' : 'notify'} />
          {!orderSimulated && <span className="agent-tick" aria-hidden><Check strokeWidth={4} /></span>}
        </div>
        <h2 id="result-heading">{orderSimulated ? 'Safe test finished' : 'Done! Your order is placed'}</h2>
        <p className="dialog-lede">
          {orderSimulated
            ? product?.swiggy
              ? 'This was your Swiggy cart and bill, but ordering is off. No real order was placed and you were not charged.'
              : 'GANGU ran the confirmation with estimated data. No real order was placed and you were not charged.'
            : `${product?.platform ?? 'The store'} accepted your order.`}
        </p>

        <dl className="bill">
          <div><dt>Reference</dt><dd className="bill-ref">{orderId}</dd></div>
          {product && (
            <>
              <div className="bill-item"><dt>Item</dt><dd><strong>{product.name}</strong><span>{product.platform}</span></dd></div>
              {product.delivery_time && <div><dt>Delivery estimate</dt><dd>{product.delivery_time}</dd></div>}
              <div className="bill-total"><dt>{orderSimulated && !product.swiggy ? 'Estimated total' : 'Total'}</dt><dd>₹{total.toLocaleString('en-IN')}</dd></div>
            </>
          )}
        </dl>

        <div className="dialog-actions">
          <button onClick={onNewOrder} className="btn-primary btn-large" data-autofocus>
            <RotateCcw aria-hidden /> Make a new request
          </button>
        </div>
      </div>
    </div>
  )
}
