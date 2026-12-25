'use client'

import { useEffect, useRef, useState } from 'react'
import { useGANGUStore } from '@/lib/store'
import { ArrowUp } from 'lucide-react'

interface TextInputProps {
  onSend: (message: string) => void
}

const SUGGESTIONS = [
  '2 kg atta order karo',
  'Doodh khatam ho gaya',
  'Ek litre sarson ka tel',
  'Chai patti chahiye',
  'Order milk and bread',
]

const PREFILL_KEY = 'gangu-prefill'

function takePrefill() {
  return typeof window === 'undefined' ? '' : sessionStorage.getItem(PREFILL_KEY) ?? ''
}

export default function TextInput({ onSend }: TextInputProps) {
  // "Use this list" on the Saved lists page leaves its request here.
  const [message, setMessage] = useState(takePrefill)
  const fieldRef = useRef<HTMLInputElement | null>(null)
  const { isProcessing } = useGANGUStore()

  useEffect(() => {
    if (!sessionStorage.getItem(PREFILL_KEY)) return
    sessionStorage.removeItem(PREFILL_KEY)
    fieldRef.current?.focus()
  }, [])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (message.trim() && !isProcessing) {
      onSend(message.trim())
      setMessage('')
    }
  }

  return (
    <div>
      {!isProcessing && message === '' && (
        <div className="request-suggestions" role="group" aria-label="Example requests">
          <span aria-hidden>Try saying</span>
          {SUGGESTIONS.map((suggestion) => (
            <button key={suggestion} type="button" onClick={() => onSend(suggestion)} className="suggestion-chip">
              {suggestion}
            </button>
          ))}
        </div>
      )}
      <form onSubmit={handleSubmit}>
        <label htmlFor="request-field" className="sr-only">Type your request</label>
        <div className="request-row">
          <input
            ref={fieldRef}
            id="request-field"
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Type here, like 2 kg atta"
            disabled={isProcessing}
            autoComplete="off"
            className="request-field"
          />
          <button type="submit" disabled={!message.trim() || isProcessing} aria-label="Send request" className="request-send">
            <ArrowUp aria-hidden strokeWidth={2.6} />
          </button>
        </div>
      </form>
    </div>
  )
}
