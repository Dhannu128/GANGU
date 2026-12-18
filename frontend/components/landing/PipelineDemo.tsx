'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Bell, BadgeCheck, Brain, Check, ListChecks, Loader, Mic, Pause, Play, RotateCcw, Scale, Search, ShieldCheck, ShoppingBag,
} from 'lucide-react'

// An illustrative run of GANGU's agent pipeline for the landing page.
// Each agent goes Waiting -> Working -> Done in order, then the run stops
// at the review step, because GANGU never orders without a confirmation.

type Option = { name: string; store: string; price: number; eta: string; source: 'Live price' | 'Estimated' }
type Sample = {
  label: string
  request: string
  understood: string
  plan: string
  options: Option[]
  reason: string
}

const SAMPLES: Sample[] = [
  {
    label: 'Safed chane',
    request: 'Safed chane order kar do',
    understood: 'White chickpeas (kabuli chana), 1 kg',
    plan: '1 item to find, quantity 1 kg',
    options: [
      { name: 'Kabuli Chana, 1 kg', store: 'Zepto', price: 139, eta: '12 min', source: 'Live price' },
      { name: 'Kabuli Chana Premium, 1 kg', store: 'Swiggy Instamart', price: 152, eta: '18 min', source: 'Estimated' },
      { name: 'Kabuli Chana, 500 g x 2', store: 'Zepto', price: 146, eta: '12 min', source: 'Live price' },
    ],
    reason: 'Live price, in stock and the fastest delivery.',
  },
  {
    label: 'Atta and doodh',
    request: 'Do kilo atta aur ek litre doodh',
    understood: 'Wheat atta 2 kg, toned milk 1 litre',
    plan: '2 items to find, quantities kept',
    options: [
      { name: 'Atta 2 kg + Toned milk 1 L', store: 'Zepto', price: 168, eta: '10 min', source: 'Live price' },
      { name: 'Atta 2 kg + Toned milk 1 L', store: 'Swiggy Instamart', price: 174, eta: '16 min', source: 'Estimated' },
    ],
    reason: 'Both items in one order, lowest live total.',
  },
  {
    label: 'Chai patti',
    request: 'Chai patti chahiye, 250 gram',
    understood: 'Tea leaves, 250 g',
    plan: '1 item to find, quantity 250 g',
    options: [
      { name: 'Assam Tea Leaves, 250 g', store: 'Swiggy Instamart', price: 125, eta: '15 min', source: 'Estimated' },
      { name: 'Assam Tea Leaves, 250 g', store: 'Zepto', price: 118, eta: '11 min', source: 'Live price' },
    ],
    reason: 'Cheapest live price and it arrives first.',
  },
]

const AGENTS = [
  { key: 'intent', name: 'Intent agent', icon: Brain },
  { key: 'plan', name: 'Planner agent', icon: ListChecks },
  { key: 'search', name: 'Search agent', icon: Search },
  { key: 'compare', name: 'Comparison agent', icon: Scale },
  { key: 'decide', name: 'Decision agent', icon: BadgeCheck },
] as const

const AFTER_CONFIRM = [
  { name: 'Purchase agent', icon: ShoppingBag },
  { name: 'Notification agent', icon: Bell },
]

const STEP_MS = 1100

function bestIndex(options: Option[]) {
  // The suggestion is the first live-price option with the lowest price.
  let best = 0
  options.forEach((o, i) => {
    const b = options[best]
    if ((o.source === 'Live price' && b.source !== 'Live price') || (o.source === b.source && o.price < b.price)) best = i
  })
  return best
}

export default function PipelineDemo() {
  const [sampleIndex, setSampleIndex] = useState(0)
  const [step, setStep] = useState(-1) // -1 = not started, AGENTS.length = finished
  const [playing, setPlaying] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const startedRef = useRef(false)

  const sample = SAMPLES[sampleIndex]
  const suggested = bestIndex(sample.options)
  const done = step >= AGENTS.length
  const running = playing && !done

  const start = useCallback((index: number) => {
    setSampleIndex(index)
    if (reducedMotion) {
      setStep(AGENTS.length)
      setPlaying(false)
      return
    }
    setStep(0)
    setPlaying(true)
  }, [reducedMotion])

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReducedMotion(media.matches)
    sync()
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [])

  // Start the first run when the demo scrolls into view.
  useEffect(() => {
    const node = rootRef.current
    if (!node) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !startedRef.current) {
        startedRef.current = true
        start(0)
      }
    }, { threshold: 0.4 })
    observer.observe(node)
    return () => observer.disconnect()
  }, [start])

  useEffect(() => {
    if (!playing || done) return
    const timer = window.setTimeout(() => setStep((s) => s + 1), STEP_MS)
    return () => window.clearTimeout(timer)
  }, [playing, step, done])

  const stateOf = (i: number) => (i < step ? 'complete' : i === step && !done ? 'processing' : 'pending')

  const detail = (key: string) => {
    switch (key) {
      case 'intent': return `Understood: ${sample.understood}`
      case 'plan': return sample.plan
      case 'search': return `Found ${sample.options.length} matches`
      case 'compare': return 'Compared price, delivery time and stock'
      case 'decide': return `Suggests ${sample.options[suggested].store}, ₹${sample.options[suggested].price}`
      default: return ''
    }
  }
  const workingText = (key: string) => {
    switch (key) {
      case 'intent': return 'Reading your words…'
      case 'plan': return 'Working out what to look for…'
      case 'search': return 'Checking Zepto and Swiggy Instamart…'
      case 'compare': return 'Lining up the options…'
      case 'decide': return 'Choosing the best option…'
      default: return ''
    }
  }

  const current = done ? 'All agents done. Waiting for your confirmation.' : step >= 0 ? `${AGENTS[step].name}: ${workingText(AGENTS[step].key)}` : 'Ready'
  const progress = Math.max(0, Math.min(step, AGENTS.length)) / AGENTS.length

  return (
    <div className="demo" ref={rootRef}>
      <div className="demo-samples" role="group" aria-label="Try another request">
        {SAMPLES.map((s, i) => (
          <button key={s.label} type="button" aria-pressed={sampleIndex === i} onClick={() => start(i)}>
            {s.label}
          </button>
        ))}
      </div>

      <div className="demo-card">
        <div className="demo-top">
          <span className="demo-mic" aria-hidden><Mic /></span>
          <div className="demo-said">
            <p className="demo-label">You say</p>
            <p className="demo-request" key={`${sampleIndex}-${step < 0 ? 'x' : 'y'}`}>&ldquo;{sample.request}&rdquo;</p>
          </div>
          <button
            type="button"
            className="demo-control"
            onClick={() => (done || step < 0 ? start(sampleIndex) : setPlaying(!running))}
            aria-label={done || step < 0 ? 'Play the run again' : running ? 'Pause the run' : 'Resume the run'}
          >
            {done || step < 0 ? <RotateCcw aria-hidden /> : running ? <Pause aria-hidden /> : <Play aria-hidden />}
          </button>
        </div>

        <div className="demo-progress" aria-hidden><span style={{ transform: `scaleX(${progress})` }} /></div>
        <p className="demo-now" aria-live="polite">{current}</p>

        <ol className="demo-steps">
          {AGENTS.map((agent, i) => {
            const state = stateOf(i)
            const Icon = agent.icon
            return (
              <li key={agent.key} className={`is-${state}`}>
                <span className="demo-node" aria-hidden>
                  {state === 'complete' ? <Check strokeWidth={3} /> : state === 'processing' ? <Loader className="animate-spin" /> : <Icon />}
                </span>
                <div className="demo-body">
                  <p className="demo-name">
                    {agent.name}
                    <span>{state === 'complete' ? 'Done' : state === 'processing' ? 'Working' : 'Waiting'}</span>
                  </p>
                  {state !== 'pending' && (
                    <p className="demo-detail">{state === 'processing' ? workingText(agent.key) : detail(agent.key)}</p>
                  )}
                  {agent.key === 'search' && state !== 'pending' && (
                    <p className="demo-stores"><span>Zepto</span><span>Swiggy Instamart</span></p>
                  )}
                </div>
              </li>
            )
          })}
          {AFTER_CONFIRM.map((agent) => (
            <li key={agent.name} className="is-later">
              <span className="demo-node" aria-hidden><agent.icon /></span>
              <div className="demo-body">
                <p className="demo-name">{agent.name}<span>After you confirm</span></p>
              </div>
            </li>
          ))}
        </ol>

        {done && (
          <div className="demo-result">
            <p className="demo-label">GANGU suggests</p>
            <div className="demo-pick">
              <div>
                <p className="demo-pick-name">{sample.options[suggested].name}</p>
                <p className="demo-pick-meta">
                  {sample.options[suggested].store}, {sample.options[suggested].eta},{' '}
                  <span className={sample.options[suggested].source === 'Live price' ? 'is-live' : 'is-est'}>{sample.options[suggested].source.toLowerCase()}</span>
                </p>
              </div>
              <strong>₹{sample.options[suggested].price}</strong>
            </div>
            <p className="demo-why">{sample.reason}</p>
            <p className="demo-confirm"><ShieldCheck aria-hidden /> Nothing is ordered until you tap Confirm.</p>
          </div>
        )}
      </div>
      <p className="demo-caption">An example run. Prices are for illustration and are not live store data.</p>
    </div>
  )
}
