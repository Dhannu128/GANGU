'use client'

import { Calendar } from 'lucide-react'
import { localDate } from '@/lib/dates'
import { useGANGUStore } from '@/lib/store'

export default function TodayPanel() {
  const { pastOrders } = useGANGUStore()
  const today = localDate()
  const todayOrders = pastOrders.filter((o) => o.date === today)
  if (todayOrders.length === 0) return null
  const total = todayOrders.reduce((sum, o) => sum + o.total, 0)

  return (
    <section className="surface-card today" aria-labelledby="today-title">
      <h2 id="today-title"><Calendar aria-hidden /> Today</h2>
      <dl>
        <div><dt>Orders</dt><dd>{todayOrders.length}</dd></div>
        <div><dt>Spent</dt><dd className="today-spent">₹{total.toLocaleString('en-IN')}</dd></div>
      </dl>
    </section>
  )
}
