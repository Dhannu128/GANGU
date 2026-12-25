'use client'

import { useMemo } from 'react'
import { RotateCcw } from 'lucide-react'
import { useGANGUStore } from '@/lib/store'

interface GreetingProps {
  onReorder?: () => void
}

const HINDI_GREETINGS = (h: number) => {
  if (h < 12) return 'सुप्रभात'
  if (h < 17) return 'नमस्ते'
  return 'शुभ संध्या'
}

const EN_GREETINGS = (h: number) => {
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

export default function Greeting({ onReorder }: GreetingProps) {
  const { user, pastOrders, settings } = useGANGUStore()
  const hour = new Date().getHours()
  const lang = settings.language

  const firstName = (user?.name || 'friend').split(' ')[0]
  const lastOrder = pastOrders[0]
  const daysAgo = useMemo(() => lastOrder
    ? Math.max(0, Math.floor((new Date().getTime() - new Date(lastOrder.date).getTime()) / 86400000))
    : null, [lastOrder])

  const hindiGreeting = lang !== 'en'
  const greeting = hindiGreeting ? HINDI_GREETINGS(hour) : EN_GREETINGS(hour)

  return (
    <header className="workspace-greeting">
      <h1>
        <span lang={hindiGreeting ? 'hi' : undefined}>{greeting}</span>, {firstName}
        {lang === 'hi' && <span lang="hi"> जी</span>}{'\u00a0'}
        <span className="workspace-dot" aria-hidden>·</span>{' '}
        {lang === 'hi'
          ? <span className="workspace-question" lang="hi">आज क्या चाहिए?</span>
          : <span className="workspace-question">What do you need?</span>}
      </h1>
      {lastOrder && (
        <p className="workspace-last-order">
          Last order {daysAgo === 0 ? 'today' : daysAgo === 1 ? 'yesterday' : `${daysAgo} days ago`}:{' '}
          <strong>{lastOrder.itemSummary}</strong> from {lastOrder.platform}.
          {onReorder && (
            <button onClick={onReorder} className="text-link">
              <RotateCcw aria-hidden /> Order it again
            </button>
          )}
        </p>
      )}
    </header>
  )
}
