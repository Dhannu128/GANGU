'use client'

import { useEffect } from 'react'
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react'
import { useGANGUStore, type Toast as ToastType } from '@/lib/store'

const ICONS = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
}

const STYLES = {
  success: 'is-success',
  error: 'is-error',
  info: 'is-info',
}

function ToastItem({ toast }: { toast: ToastType }) {
  const dismissToast = useGANGUStore((s) => s.dismissToast)
  const Icon = ICONS[toast.variant]

  useEffect(() => {
    const id = setTimeout(() => dismissToast(toast.id), 6000)
    return () => clearTimeout(id)
  }, [toast.id, dismissToast])

  return (
    <div
      className={`toast ${STYLES[toast.variant]} animate-rise`}
      role={toast.variant === 'error' ? 'alert' : 'status'}
    >
      <Icon className="toast-icon" aria-hidden strokeWidth={2.2} />
      <div className="flex-1 min-w-0">
        <p className="toast-title">{toast.title}</p>
        {toast.description && (
          <p className="toast-text">{toast.description}</p>
        )}
      </div>
      <button
        onClick={() => dismissToast(toast.id)}
        aria-label="Dismiss message"
        className="toast-close"
      >
        <X aria-hidden />
      </button>
    </div>
  )
}

export default function ToastViewport() {
  const toasts = useGANGUStore((s) => s.toasts)
  if (toasts.length === 0) return null
  return (
    <div className="toast-stack">
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} />
      ))}
    </div>
  )
}
