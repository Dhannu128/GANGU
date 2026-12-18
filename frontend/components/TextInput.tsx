'use client'

import { useState } from 'react'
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

export default function TextInput({ onSend }: TextInputProps) {
  const [message, setMessage] = useState('')
  const { isProcessing } = useGANGUStore()

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (message.trim() && !isProcessing) {
      onSend(message.trim())
      setMessage('')
    }
  }

  return (
    <div className="type-block">
      <form onSubmit={handleSubmit} className="request-form">
        <label htmlFor="request-field" className="request-label">Or write it here</label>
        <div className="request-row">
          <input
            id="request-field"
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="2 kg atta aur ek litre doodh"
            disabled={isProcessing}
            autoComplete="off"
            className="request-field"
          />
          <button type="submit" disabled={!message.trim() || isProcessing} aria-label="Send list" className="request-send">
            <ArrowUp aria-hidden strokeWidth={2.6} />
          </button>
        </div>
      </form>

      {!isProcessing && message === '' && (
        <div className="request-suggestions" role="group" aria-label="Example requests">
          <span>Try one:</span>
          <div className="suggestion-row">
            {SUGGESTIONS.map((suggestion) => (
              <button key={suggestion} type="button" onClick={() => onSend(suggestion)} className="suggestion-chip">
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
