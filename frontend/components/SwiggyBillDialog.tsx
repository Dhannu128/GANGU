'use client'

import { useState } from 'react'
import { Check, Loader, ShieldCheck, X } from 'lucide-react'
import { useDialog } from '@/lib/useDialog'
import type { SwiggyBill } from '@/lib/api'

interface SwiggyBillDialogProps {
  bill: SwiggyBill
  onPlace: () => Promise<void>
  onCancel: () => void
}

export default function SwiggyBillDialog({ bill, onPlace, onCancel }: SwiggyBillDialogProps) {
  const [loading, setLoading] = useState(false)
  const dialogRef = useDialog<HTMLDivElement>(loading ? undefined : onCancel)
  const amount = `₹${bill.amount.toLocaleString('en-IN')}`

  const place = async () => {
    setLoading(true)
    try {
      await onPlace()
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="dialog-overlay">
      <div ref={dialogRef} className="dialog review-dialog animate-rise" role="dialog" aria-modal="true" aria-labelledby="swiggy-bill-title" aria-describedby="swiggy-bill-note">
        <button onClick={onCancel} disabled={loading} aria-label="Close bill" className="dialog-close"><X aria-hidden /></button>
        <h2 id="swiggy-bill-title">{bill.changed ? 'The total has changed' : 'Your final bill'}</h2>
        <p id="swiggy-bill-note" className="dialog-lede">
          {bill.simulated
            ? 'This is the bill for your Swiggy cart. Ordering is off, so this is a safe test and nothing is bought.'
            : 'This is the exact bill from Swiggy. Swiggy orders cannot be cancelled after you place them.'}
        </p>

        <dl className="bill">
          <div className="bill-item">
            <dt>Item</dt>
            <dd><strong>{bill.item_name}</strong></dd>
          </div>
          <div><dt>Deliver to</dt><dd>{bill.address}</dd></div>
          <div><dt>Payment</dt><dd>{bill.payment}</dd></div>
          {bill.bill.map((line, index) => (
            <div key={`${line.label}-${index}`}><dt>{line.label}</dt><dd>{line.value}</dd></div>
          ))}
          <div className="bill-total"><dt>To pay</dt><dd>{amount}</dd></div>
        </dl>

        <div className="dialog-actions">
          <button onClick={place} disabled={loading} className="btn-primary btn-large" data-autofocus>
            {loading
              ? <><Loader className="animate-spin" aria-hidden /> {bill.simulated ? 'Finishing test…' : 'Placing order…'}</>
              : <><Check aria-hidden strokeWidth={3} /> {bill.simulated ? 'Finish safe test' : `Place order, ${amount}`}</>}
          </button>
          <button onClick={onCancel} disabled={loading} className="btn-secondary btn-large">Not now</button>
        </div>
        <p className="dialog-footnote"><ShieldCheck aria-hidden /> Nothing is ordered until you tap the button above.</p>
      </div>
    </div>
  )
}
