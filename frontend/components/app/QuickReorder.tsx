'use client'

import { useGANGUStore } from '@/lib/store'
import { RotateCcw } from 'lucide-react'

interface QuickReorderProps {
  onPick: (item: string) => void
}

export default function QuickReorder({ onPick }: QuickReorderProps) {
  const { pastOrders, isProcessing } = useGANGUStore()

  // The three items ordered most often on this browser.
  const counts = new Map<string, number>()
  pastOrders.forEach((o) => {
    o.itemSummary.split('·').forEach((part) => {
      const key = part.trim()
      if (key) counts.set(key, (counts.get(key) || 0) + 1)
    })
  })
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3)
  if (top.length === 0) return null

  return (
    <section className="surface-card reorder" aria-labelledby="reorder-title">
      <h2 id="reorder-title">You often order</h2>
      <ul>
        {top.map(([item]) => (
          <li key={item}>
            <button type="button" disabled={isProcessing} onClick={() => onPick(`Order ${item}`)}>
              <span>{item}</span>
              <RotateCcw aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
