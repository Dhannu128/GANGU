'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Check, Mic, Pause, Play, RotateCcw } from 'lucide-react'
import AgentFace from '@/components/agents/AgentFace'
import { AGENTS, type AgentId } from '@/lib/agents'

// An example run of the seven agents for the landing page. They stand around
// one spoken request and work one by one. The run always stops at Purchase
// until the visitor says yes, because GANGU never orders without one.

type Option = { name: string; store: string; price: number; eta: string; source: 'Live price' | 'Estimated' }
type Sample = { label: string; request: string; understood: string; options: Option[] }

const SAMPLES: Sample[] = [
  {
    label: 'White chickpeas',
    request: 'Safed chane order kar do',
    understood: 'White chickpeas, 1 kg',
    options: [
      { name: 'White chickpeas, 1 kg', store: 'Zepto', price: 139, eta: '12 min', source: 'Live price' },
      { name: 'Premium white chickpeas, 1 kg', store: 'Swiggy Instamart', price: 152, eta: '18 min', source: 'Estimated' },
      { name: 'White chickpeas, 500 g x 2', store: 'Zepto', price: 146, eta: '12 min', source: 'Live price' },
    ],
  },
  {
    label: 'Flour and milk',
    request: 'Do kilo atta aur ek litre doodh',
    understood: 'Wheat flour 2 kg, toned milk 1 litre',
    options: [
      { name: 'Wheat flour 2 kg + Toned milk 1 L', store: 'Zepto', price: 168, eta: '10 min', source: 'Live price' },
      { name: 'Wheat flour 2 kg + Toned milk 1 L', store: 'Swiggy Instamart', price: 174, eta: '16 min', source: 'Estimated' },
    ],
  },
  {
    label: 'Tea leaves',
    request: 'Chai patti chahiye, 250 gram',
    understood: 'Tea leaves, 250 g',
    options: [
      { name: 'Assam Tea Leaves, 250 g', store: 'Swiggy Instamart', price: 125, eta: '15 min', source: 'Estimated' },
      { name: 'Assam Tea Leaves, 250 g', store: 'Zepto', price: 118, eta: '11 min', source: 'Live price' },
    ],
  },
]

const STEP_MS = 1500
const PURCHASE = AGENTS.findIndex((a) => a.id === 'buy')
const RADIUS = 36.5
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

function bestIndex(options: Option[]) {
  // The suggestion is the cheapest option that has a live price.
  let best = 0
  options.forEach((o, i) => {
    const b = options[best]
    if ((o.source === 'Live price' && b.source !== 'Live price') || (o.source === b.source && o.price < b.price)) best = i
  })
  return best
}

function positionOf(index: number) {
  const angle = ((-90 + (index * 360) / AGENTS.length) * Math.PI) / 180
  // Rounded so the server and the browser print the same style string.
  return {
    left: `${(50 + RADIUS * Math.cos(angle)).toFixed(2)}%`,
    top: `${(48.7 + RADIUS * 1.015 * Math.sin(angle)).toFixed(2)}%`,
  }
}

export default function PipelineDemo() {
  const [sampleIndex, setSampleIndex] = useState(0)
  const [step, setStep] = useState(0) // AGENTS.length means the run has finished
  const [confirmed, setConfirmed] = useState(false)
  const [playing, setPlaying] = useState(false)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const startedRef = useRef(false)

  const sample = SAMPLES[sampleIndex]
  const pick = sample.options[bestIndex(sample.options)]
  const finished = step >= AGENTS.length
  const yourTurn = step === PURCHASE && !confirmed

  const start = useCallback((index: number) => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    startedRef.current = true
    setSampleIndex(index)
    setConfirmed(false)
    // With reduced motion, go straight to the moment that needs a decision.
    setStep(reduced ? PURCHASE : 0)
    setPlaying(!reduced)
  }, [])

  // The first run starts when the demo scrolls into view.
  useEffect(() => {
    const node = rootRef.current
    if (!node) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !startedRef.current) start(0)
    }, { threshold: 0.3 })
    observer.observe(node)
    return () => observer.disconnect()
  }, [start])

  useEffect(() => {
    if (!playing || finished || yourTurn) return
    const timer = window.setTimeout(() => setStep((s) => s + 1), STEP_MS)
    return () => window.clearTimeout(timer)
  }, [playing, step, finished, yourTurn])

  const sayYes = () => {
    setConfirmed(true)
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) setStep(AGENTS.length)
    else setPlaying(true)
  }

  const working: Record<AgentId, string> = {
    intent: 'Listening to your words',
    plan: sample.understood,
    search: 'Looking in Zepto and Swiggy Instamart',
    compare: `Weighing ${sample.options.length} choices`,
    decide: `${pick.store}, ₹${pick.price}, ${pick.eta}`,
    buy: 'Placing the order',
    notify: 'Sending you the good news',
  }

  const stateOf = (i: number) => {
    if (i < step) return 'done'
    if (i > step) return 'waiting'
    return yourTurn ? 'turn' : 'working'
  }

  return (
    <div className="demo" id="demo" ref={rootRef}>
      <div className="demo-samples" role="group" aria-label="Try a request">
        {SAMPLES.map((s, i) => (
          <button key={s.label} type="button" aria-pressed={sampleIndex === i} onClick={() => start(i)}>{s.label}</button>
        ))}
      </div>

      <div className="demo-ring">
        <svg className="demo-track" viewBox="0 0 100 98.5" aria-hidden="true">
          <circle className="track-base" cx="50" cy="48" r={RADIUS} />
          <circle
            className="track-done" cx="50" cy="48" r={RADIUS} transform="rotate(-90 50 48)"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={CIRCUMFERENCE * (1 - Math.min(step, AGENTS.length) / AGENTS.length)}
          />
        </svg>
        <div className="demo-hub">
          <Mic aria-hidden />
          <strong>&ldquo;{sample.request}&rdquo;</strong>
          <span>{finished ? 'All seven are done' : yourTurn ? 'Waiting for your yes' : `${step} of ${AGENTS.length} done`}</span>
        </div>
        <ol aria-label="The seven agents">
          {AGENTS.map((agent, i) => {
            const state = stateOf(i)
            return (
              <li key={agent.id} className={`demo-agent is-${state}`} style={positionOf(i)}>
                <div className="demo-pic">
                  <AgentFace agent={agent.id} state={state === 'turn' ? 'idle' : state} />
                  {state === 'done' && <span className="agent-tick" aria-hidden><Check strokeWidth={4} /></span>}
                </div>
                <span className="demo-agent-name">{agent.name}<span className="sr-only">, {state === 'turn' ? 'waiting for your yes' : state}</span></span>
              </li>
            )
          })}
        </ol>
      </div>

      <div className={`surface-card demo-card${yourTurn ? ' is-turn' : ''}`} aria-live={yourTurn || finished ? 'polite' : 'off'}>
        <AgentFace agent={finished ? 'notify' : AGENTS[step].id} state={finished || yourTurn ? 'idle' : 'working'} />
        {finished ? (
          <div><strong>Done! It arrives in {pick.eta}</strong><p>{pick.name}, ₹{pick.price}</p></div>
        ) : yourTurn ? (
          <div><strong>{pick.name}</strong><p>{pick.store}, {pick.eta}, {pick.source.toLowerCase()}</p></div>
        ) : (
          <div><strong>{AGENTS[step].name} agent</strong><p>{working[AGENTS[step].id]}</p></div>
        )}
        {yourTurn ? (
          <button type="button" className="btn-primary" onClick={sayYes}>Yes, order for ₹{pick.price}</button>
        ) : (
          <button
            type="button"
            className="demo-control"
            onClick={() => (finished ? start(sampleIndex) : setPlaying((p) => !p))}
            aria-label={finished ? 'Play the example again' : playing ? 'Pause the example' : 'Play the example'}
          >
            {finished ? <RotateCcw aria-hidden /> : playing ? <Pause aria-hidden /> : <Play aria-hidden />}
          </button>
        )}
      </div>
      <p className="demo-caption">This is an example. The prices are not live and nothing is ordered.</p>
    </div>
  )
}
