'use client'

import { Mic } from 'lucide-react'
import AgentFace from '@/components/agents/AgentFace'

interface EmptyStateProps {
  onTry: (prompt: string) => void
}

const SAMPLE = 'Order 2 litres of milk'

export default function EmptyState({ onTry }: EmptyStateProps) {
  return (
    <section className="surface-card first-help" aria-labelledby="first-help-title">
      <AgentFace agent="intent" />
      <h2 id="first-help-title">Not sure what to say?</h2>
      <p>Start with something simple from the kitchen.</p>
      <button type="button" onClick={() => onTry(SAMPLE)} className="btn-example">
        <Mic aria-hidden /> &ldquo;{SAMPLE}&rdquo;
      </button>
    </section>
  )
}
