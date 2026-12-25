'use client'

import { useEffect, useState } from 'react'
import { Check, Loader, X } from 'lucide-react'
import AgentFace, { type AgentFaceState } from '@/components/agents/AgentFace'
import { AGENTS } from '@/lib/agents'
import { useGANGUStore } from '@/lib/store'
import { cancelProcessing } from '@/lib/api'

// 'turn' means the agents have finished and the person has to decide.
type AgentState = 'pending' | 'processing' | 'complete' | 'error' | 'turn'

const STATE_LABEL: Record<AgentState, string> = {
  pending: 'Waiting',
  processing: 'Working',
  complete: 'Done',
  error: 'Stopped',
  turn: 'Your turn',
}

const FACE: Record<AgentState, AgentFaceState> = {
  pending: 'waiting',
  processing: 'working',
  complete: 'done',
  error: 'idle',
  turn: 'idle',
}

interface AgentPipelineProps {
  request?: string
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

export default function AgentTimeline({ request }: AgentPipelineProps) {
  const {
    agentSteps,
    sessionId,
    isCancelling,
    isProcessing,
    setCancelling,
    setCancelled,
    abortController,
    comparison,
    orderPlaced,
    orderSimulated,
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

  const awaitingYes = !isProcessing && !orderPlaced && Boolean(comparison?.products?.length)
  const stateOf = (step: string): AgentState => {
    const reported = agentSteps.find((s) => s.step === step)?.status
    if (step === 'purchase' && orderPlaced) return 'complete'
    if (step === 'purchase' && awaitingYes && reported !== 'error') return 'turn'
    // The request ended while this agent was still working, so it stopped here.
    // Purchase is different: it also works after the request, once you say yes.
    if (reported === 'processing' && !isProcessing && step !== 'purchase') return 'error'
    return reported ?? 'pending'
  }
  const jobOf = (step: string, state: AgentState, job: string) => {
    if (step === 'purchase' && state === 'turn') return 'Needs your yes to order'
    if (step === 'purchase' && orderPlaced) return orderSimulated ? 'Safe test, nothing was bought' : 'Order placed'
    return (state !== 'pending' && agentSteps.find((s) => s.step === step)?.message) || job
  }

  const completed = AGENTS.filter((a) => stateOf(a.step) === 'complete').length
  const hasError = agentSteps.some((s) => s.status === 'error') || AGENTS.some((a) => stateOf(a.step) === 'error')
  const started = agentSteps.length > 0 || isProcessing
  const working = isProcessing && !hasError && !isCancelling
  const elapsed = useElapsed(working)
  const progress = Math.round((completed / AGENTS.length) * 100)

  const status = isCancelling
    ? { text: 'Stopping', tone: 'stop' }
    : hasError
      ? { text: 'Needs a look', tone: 'stop' }
      : working
        ? { text: 'Working', tone: 'busy' }
        : awaitingYes
          ? { text: 'Your turn', tone: 'turn' }
          : started
            ? { text: 'Finished', tone: 'done' }
            : { text: 'Idle', tone: 'idle' }

  return (
    <section className="surface-card pipeline" aria-labelledby="pipeline-title">
      <header className="pipeline-head">
        <h2 id="pipeline-title">Request progress</h2>
        <span className={`pipeline-status is-${status.tone}`} role="status">{status.text}</span>
      </header>

      {started ? (
        <>
          {request && <p className="pipeline-request">&ldquo;{request}&rdquo;</p>}
          <p className="pipeline-count">
            <span>{completed} of {AGENTS.length} agents done</span>
            {working && elapsed > 0 && <span>{elapsed} seconds</span>}
          </p>
          <div className="pipeline-progress" role="progressbar" aria-label="Agents finished" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
            <span style={{ width: `${progress}%` }} />
          </div>
        </>
      ) : (
        <p className="pipeline-intro">Seven agents are ready. They start when you ask for something.</p>
      )}

      <ol className="pipeline-steps">
        {AGENTS.map((agent) => {
          const state = stateOf(agent.step)
          const platforms = agent.step === 'search' && state === 'complete'
            ? agentSteps.find((s) => s.step === 'search')?.data?.platforms
            : undefined
          return (
            <li key={agent.id} className={`is-${state}`} aria-current={state === 'processing' || state === 'turn' ? 'step' : undefined}>
              <span className="pipeline-face">
                <AgentFace agent={agent.id} state={started ? FACE[state] : 'idle'} />
                {state === 'complete' && <span className="agent-tick" aria-hidden><Check strokeWidth={4} /></span>}
              </span>
              <div className="pipeline-body">
                <p className="pipeline-name">{agent.name}<span className="sr-only"> agent</span></p>
                <p className="pipeline-job">{jobOf(agent.step, state, agent.job)}</p>
                {platforms && platforms.length > 0 && (
                  <p className="pipeline-stores">{platforms.map((platform) => <span key={platform}>{platform}</span>)}</p>
                )}
              </div>
              {started && <span className="pipeline-state">{STATE_LABEL[state]}</span>}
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
        <p className="pipeline-note" role="status"><Loader className="animate-spin" aria-hidden /> Stopping the request…</p>
      )}
      {cancelError && <p className="pipeline-note">{cancelError}</p>}
    </section>
  )
}
