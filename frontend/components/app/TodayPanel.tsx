'use client'

import { useGANGUStore } from '@/lib/store'

export default function TodayPanel() {
  const { pastOrders } = useGANGUStore()
  const today = new Date().toISOString().slice(0, 10)
  const todayOrders = pastOrders.filter((o) => o.date === today)
  const total = todayOrders.reduce((sum, o) => sum + o.total, 0)

  return (
    <p className="pipeline-today">
      <span>Today</span>
      <strong>
        {todayOrders.length === 0
          ? 'No orders yet'
          : `${todayOrders.length} ${todayOrders.length === 1 ? 'order' : 'orders'}, ₹${total.toLocaleString('en-IN')}`}
      </strong>
    </p>
  )
}
