'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Check, X, Loader, MapPin, ShieldCheck } from 'lucide-react'
import { useGANGUStore } from '@/lib/store'
import { useDialog } from '@/lib/useDialog'

interface OrderConfirmationProps {
  selectedProductIndex: number
  onConfirm: () => void | Promise<void>
  onCancel: () => void
  onChangeSelection: () => void
}

const PAYMENT_LABELS = { cod: 'Cash on delivery', upi: 'UPI', card: 'Card' } as const

export default function OrderConfirmation({ selectedProductIndex, onConfirm, onCancel, onChangeSelection }: OrderConfirmationProps) {
  const { comparison, recommendation, settings } = useGANGUStore()
  const [loading, setLoading] = useState(false)
  const dialogRef = useDialog<HTMLDivElement>(loading ? undefined : onCancel)

  const product = comparison?.products?.[selectedProductIndex]
  if (!product) return null

  const isLive = product.source === 'live_zepto_mcp'
  const hasAddress = settings.address.trim().length > 0
  const suggested = (recommendation?.selected_index ?? comparison?.recommended_index) === selectedProductIndex

  const handleConfirm = async () => {
    setLoading(true)
    try {
      await onConfirm()
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="dialog-overlay" onClick={loading ? undefined : onCancel}>
      <div
        ref={dialogRef}
        className="dialog review-dialog animate-rise"
        role="dialog"
        aria-modal="true"
        aria-labelledby="review-title"
        aria-describedby="review-note"
        onClick={(e) => e.stopPropagation()}
      >
        <button onClick={onCancel} disabled={loading} aria-label="Close review" className="dialog-close">
          <X aria-hidden />
        </button>

        <h2 id="review-title">Check before you confirm</h2>
        <p id="review-note" className="dialog-lede">
          {isLive
            ? `This places a real order on ${product.platform}.`
            : 'This option uses estimated or demo data, so confirming runs a safe test. No real order is placed.'}
        </p>

        <dl className="bill">
          <div className="bill-item">
            <dt>Item</dt>
            <dd>
              <strong>{product.name}</strong>
              <span>{product.platform}{product.delivery_time ? `, arrives in ${product.delivery_time}` : ''}</span>
            </dd>
          </div>
          <div>
            <dt>Deliver to</dt>
            <dd>
              {hasAddress ? settings.address : <span className="bill-missing">No address saved</span>}
              <Link href="/app/settings" className="text-link">{hasAddress ? 'Change' : 'Add address'}</Link>
            </dd>
          </div>
          <div>
            <dt>Payment</dt>
            <dd>{PAYMENT_LABELS[settings.paymentMethod]}</dd>
          </div>
          <div>
            <dt>Price data</dt>
            <dd><span className={`data-source is-${isLive ? 'live' : 'estimate'}`}>{isLive ? 'Live from provider' : 'Estimated, not live'}</span></dd>
          </div>
          <div className="bill-total">
            <dt>{isLive ? 'Total' : 'Estimated total'}</dt>
            <dd>₹{product.price.toLocaleString('en-IN')}</dd>
          </div>
        </dl>

        {suggested && recommendation?.reasoning && (
          <p className="review-reason"><strong>Why GANGU suggested this:</strong> {recommendation.reasoning}</p>
        )}

        {!hasAddress && (
          <p className="review-warning" role="alert"><MapPin aria-hidden /> Add a delivery address in Settings before confirming.</p>
        )}

        <div className="dialog-actions">
          <button onClick={handleConfirm} disabled={loading || !hasAddress} className="btn-primary btn-large" data-autofocus>
            {loading ? <><Loader className="animate-spin" aria-hidden /> Confirming…</> : <><Check aria-hidden strokeWidth={3} /> {isLive ? `Confirm order, ₹${product.price.toLocaleString('en-IN')}` : 'Run safe test'}</>}
          </button>
          <button onClick={onChangeSelection} disabled={loading} className="btn-secondary btn-large">
            Choose another option
          </button>
        </div>

        <p className="dialog-footnote"><ShieldCheck aria-hidden /> GANGU never orders without this confirmation.</p>
      </div>
    </div>
  )
}
