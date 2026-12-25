'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Check, ChevronDown, Mic } from 'lucide-react'
import AgentFace from '@/components/agents/AgentFace'
import { useGANGUStore, type PastOrder } from '@/lib/store'

const STATUS_META: Record<PastOrder['status'], { label: string; tone: string }> = {
  delivered: { label: 'Delivered', tone: 'is-ok' },
  in_transit: { label: 'On the way', tone: 'is-wait' },
  cancelled: { label: 'Cancelled', tone: 'is-bad' },
}

function readableDate(date: string) {
  const parsed = new Date(date)
  return Number.isNaN(parsed.getTime())
    ? date
    : parsed.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
}

export default function OrdersPage() {
  const { pastOrders } = useGANGUStore()
  const [platformFilter, setPlatformFilter] = useState<string>('all')
  const [expanded, setExpanded] = useState<string | null>(null)

  const platforms = useMemo(
    () => ['all', ...Array.from(new Set(pastOrders.map((o) => o.platform)))],
    [pastOrders]
  )
  const filtered = pastOrders.filter((o) => platformFilter === 'all' || o.platform === platformFilter)
  const totalSpent = filtered.reduce((s, o) => s + o.total, 0)

  return (
    <main className="account-page">
      <header className="account-head">
        <div>
          <h1>Past orders</h1>
          <p>Orders saved on this device. Orders you made in the store&apos;s own app are not shown here.</p>
        </div>
      </header>

      {pastOrders.length === 0 ? (
        <section className="surface-card empty">
          <AgentFace agent="notify" />
          <h2>No orders yet</h2>
          <p>When you order something, you will find it here with its price and status.</p>
          <Link href="/app" className="btn-primary"><Mic aria-hidden /> Make a request</Link>
        </section>
      ) : (
        <>
          <section className="surface-card panel order-summary" aria-label="Summary">
            <dl>
              <div><dt>Orders</dt><dd>{filtered.length}</dd></div>
              <div><dt>Spent</dt><dd>₹{totalSpent.toLocaleString('en-IN')}</dd></div>
            </dl>
            {platforms.length > 2 && (
              <div className="choice-row" role="group" aria-label="Show orders from">
                {platforms.map((p) => (
                  <button key={p} type="button" onClick={() => setPlatformFilter(p)} aria-pressed={platformFilter === p} className="choice-button">
                    {p === 'all' ? 'All stores' : p}
                  </button>
                ))}
              </div>
            )}
          </section>

          <ul className="order-list">
            {filtered.map((order) => {
              const isOpen = expanded === order.id
              const status = STATUS_META[order.status]
              return (
                <li key={order.id}>
                  <button
                    type="button"
                    className="order-row"
                    onClick={() => setExpanded(isOpen ? null : order.id)}
                    aria-expanded={isOpen}
                    aria-controls={`order-${order.id}`}
                  >
                    <span>
                      <span className="order-item">{order.itemSummary}</span>
                      <span className="order-meta">
                        <span className={`pill ${status.tone}`}>{status.label}</span>
                        <span>{order.platform}</span>
                        <span>{readableDate(order.date)}</span>
                      </span>
                    </span>
                    <span className="order-total">₹{order.total.toLocaleString('en-IN')}</span>
                    <ChevronDown aria-hidden />
                  </button>
                  {isOpen && (
                    <div id={`order-${order.id}`} className="order-detail animate-fade-in">
                      <h3>What the agents did</h3>
                      {order.steps?.length ? (
                        <ul>
                          {order.steps.map((step, i) => (
                            <li key={i}><Check aria-hidden strokeWidth={3} /> {step.message || step.step}</li>
                          ))}
                        </ul>
                      ) : (
                        <p>The steps were not saved for this order.</p>
                      )}
                      <p>Order number {order.id}</p>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </>
      )}
    </main>
  )
}
