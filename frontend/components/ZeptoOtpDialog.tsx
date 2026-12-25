'use client'

import { useState } from 'react'
import { Loader, ShieldCheck, X } from 'lucide-react'
import AgentFace from '@/components/agents/AgentFace'
import { useDialog } from '@/lib/useDialog'

interface ZeptoOtpDialogProps {
  otpType: 'login' | 'payment'
  onSubmit: (otp: string) => Promise<void>
  onCancel: () => void
}

export default function ZeptoOtpDialog({ otpType, onSubmit, onCancel }: ZeptoOtpDialogProps) {
  const [otp, setOtp] = useState('')
  const [loading, setLoading] = useState(false)
  const dialogRef = useDialog<HTMLDivElement>(loading ? undefined : onCancel)
  const valid = /^\d{4,8}$/.test(otp)

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!valid) return
    setLoading(true)
    try {
      await onSubmit(otp)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="dialog-overlay">
      <div ref={dialogRef} className="dialog animate-rise" role="dialog" aria-modal="true" aria-labelledby="zepto-otp-title">
        <button onClick={onCancel} disabled={loading} aria-label="Cancel Zepto order" className="dialog-close"><X aria-hidden /></button>
        <div className="result-face"><AgentFace agent="buy" /></div>
        <h2 id="zepto-otp-title">Enter the code from Zepto</h2>
        <p className="dialog-lede">
          Zepto sent a {otpType === 'payment' ? 'payment' : 'sign-in'} code to your registered mobile number. GANGU uses it once and does not save it.
        </p>
        <form onSubmit={submit}>
          <label htmlFor="zepto-otp" className="field-label">Verification code</label>
          <input
            id="zepto-otp"
            className="otp-field"
            value={otp}
            onChange={(event) => setOtp(event.target.value.replace(/\D/g, '').slice(0, 8))}
            inputMode="numeric"
            autoComplete="one-time-code"
            data-autofocus
          />
          <div className="dialog-actions">
            <button type="submit" disabled={loading || !valid} className="btn-primary btn-large">
              {loading ? <><Loader className="animate-spin" aria-hidden /> Checking code…</> : 'Verify and continue'}
            </button>
          </div>
        </form>
        <p className="dialog-footnote"><ShieldCheck aria-hidden /> This continues only the item and address you already confirmed, paid by cash on delivery.</p>
      </div>
    </div>
  )
}
