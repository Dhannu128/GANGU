'use client'

import { useEffect, useState } from 'react'
import {
  Check, Loader, X, AlertTriangle, Brain, ListChecks, Search, Scale, BadgeCheck, ShoppingBag, Bell,
} from 'lucide-react'
import { useGANGUStore } from '@/lib/store'
import { cancelProcessing } from '@/lib/api'

// One entry per backend agent, in pipeline order. `name` is the agent,
// `job` says in plain words what it does for the person.
const AGENTS = [
  { key: 'intent_extraction', name: 'Intent agent', job: 'Understands what you asked for', icon: Brain },
  { key: 'task_planning', name: 'Planner agent', job: 'Breaks the request into items to find', icon: ListChecks },
  { key: 'search', name: 'Search agent', job: 'Looks for each item in connected stores', icon: Search },
  { key: 'comparison', name: 'Comparison agent', job: 'Compares price, delivery and stock', icon: Scale },
  { key: 'decision', name: 'Decision agent', job: 'Picks a suggestion and explains why', icon: BadgeCheck },
  { key: 'purchase', name: 'Purchase agent', job: 'Places the order after you confirm', icon: ShoppingBag },
  { key: 'notification', name: 'Notification agent', job: 'Sends you the confirmation', icon: Bell },
] as const

type AgentState = 'pending' | 'processing' | 'complete' | 'error'

interface AgentPipelineProps {
  request?: string
  children?: React.ReactNode
}

function useElapsed(running: boolean) {
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    if (!running) return
    const started = Date.now()
    const timer = window.setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 1000)
    return () => {
      window.clearInterval(timer)
      setSeconds(0)
    }
  }, [running])
  return seconds
}

export default function AgentTimeline({ request, children }: AgentPipelineProps) {
  const {
    agentSteps,
    sessionId,
    isCancelling,
    isProcessing,
    setCancelling,
    setCancelled,
    abortController,
    pushToast,
  } = useGANGUStore()
  const [cancelError, setCancelError] = useState('')

  const handleCancel = async () => {
    if (!sessionId) return
    // Abort the in-flight HTTP call so the screen frees up at once, then
    // ask the backend to stop the running pipeline.
    abortController?.abort()
    setCancelling(true)
    setCancelError('')
    try {
      await cancelProcessing(sessionId)
      setCancelled(true)
      pushToast({ variant: 'info', title: 'Request stopped', description: 'Nothing was ordered.' })
    } catch (error) {
      console.error('Cancel error:', error)
      setCancelled(true)
      setCancelError('Stopped on this screen. The server may take a moment to finish cleaning up.')
    }
  }

  const stateOf = (key: string): AgentState =>
    (agentSteps.find((s) => s.step === key)?.status as AgentState | undefined) ?? 'pending'
  const completed = AGENTS.filter((a) => stateOf(a.key) === 'complete').length
  const hasError = agentSteps.some((s) => s.status === 'error')
  const started = agentSteps.length > 0 || isProcessing
  const working = isProcessing && !hasError && !isCancelling
  const elapsed = useElapsed(working)
  const progress = Math.round((completed / AGENTS.length) * 100)

  const status = isCancelling
    ? { text: 'Stopping', tone: 'stop' }
    : hasError
      ? { text: 'Needs attention', tone: 'stop' }
      : working
        ? { text: 'Working', tone: 'busy' }
        : started
          ? { text: 'Ready for review', tone: 'done' }
          : { text: 'Idle', tone: 'idle' }

  return (
    <section className="pipeline" aria-labelledby="pipeline-title">
      <header className="pipeline-head">
        <div>
          <h2 id="pipeline-title">Agent pipeline</h2>
          <p>{started ? `${completed} of ${AGENTS.length} agents done${working && elapsed > 0 ? `, ${elapsed}s` : ''}` : `${AGENTS.length} agents ready for your request`}</p>
        </div>
        <span className={`pipeline-status is-${status.tone}`} role="status">
          {status.tone === 'busy' && <span className="pipeline-pulse" aria-hidden />}
          {status.text}
        </span>
      </header>

      <div className="pipeline-progress" role="progressbar" aria-label="Pipeline progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
        <span style={{ width: `${progress}%` }} />
      </div>

      {request && (
        <div className="pipeline-request">
          <span>Your request</span>
          <p>&ldquo;{request}&rdquo;</p>
        </div>
      )}

      <ol className="pipeline-steps">
        {AGENTS.map((agent) => {
          const step = agentSteps.find((s) => s.step === agent.key)
          const state = stateOf(agent.key)
          const Icon = agent.icon
          return (
            <li key={agent.key} className={`is-${state}`}>
              <span className="pipeline-node" aria-hidden>
                {state === 'complete' ? <Check strokeWidth={3} /> : state === 'processing' ? <Loader className="animate-spin" /> : state === 'error' ? <AlertTriangle /> : <Icon />}
              </span>
              <div className="pipeline-body">
                <p className="pipeline-name">
                  {agent.name}
                  <span className="pipeline-state">
                    {state === 'complete' ? 'Done' : state === 'processing' ? 'Working' : state === 'error' ? 'Failed' : 'Waiting'}
                  </span>
                </p>
                <p className="pipeline-job">{state !== 'pending' && step?.message ? step.message : agent.job}</p>
                {agent.key === 'search' && state === 'complete' && step?.data?.platforms && (
                  <p className="pipeline-stores">
                    {step.data.platforms.map((platform: string) => <span key={platform}>{platform}</span>)}
                  </p>
                )}
              </div>
            </li>
          )
        })}
      </ol>

      {working && (
        <button type="button" onClick={handleCancel} className="btn-secondary pipeline-stop">
          <X aria-hidden /> Stop this request
        </button>
      )}
      {isCancelling && (
        <p className="pipeline-note is-stop" role="status"><Loader className="animate-spin" aria-hidden /> Stopping the request…</p>
      )}
      {cancelError && <p className="pipeline-note">{cancelError}</p>}

      {children}
    </section>
  )
}
