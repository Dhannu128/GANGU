'use client'

import { useState } from 'react'
import { Check, Loader, X } from 'lucide-react'
import AgentFace, { type AgentFaceState } from '@/components/agents/AgentFace'
import { AGENTS, type Agent } from '@/lib/agents'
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

export default function AgentTimeline({ request }: AgentPipelineProps) {
  const {
    agentSteps,
    sessionId,
    isCancelling,
    isCancelled,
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
      pushToast({ variant: 'info', title: 'Order cancelled', description: 'Nothing was ordered.' })
    } catch (error) {
      console.error('Cancel error:', error)
      setCancelled(true)
      setCancelError('Cancelled on this screen. The server may take a moment to finish cleaning up.')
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
  const noteOf = ({ step, name }: Agent, state: AgentState) => {
    if (step === 'purchase' && state === 'turn') return 'Needs your yes to order'
    if (step === 'purchase' && orderPlaced) return orderSimulated ? 'Safe test, nothing was bought' : 'Order placed'
    return (state !== 'pending' && agentSteps.find((s) => s.step === step)?.message) || `${name} agent`
  }

  const completed = AGENTS.filter((a) => stateOf(a.step) === 'complete').length
  const hasError = agentSteps.some((s) => s.status === 'error') || AGENTS.some((a) => stateOf(a.step) === 'error')
  const started = agentSteps.length > 0 || isProcessing
  const working = isProcessing && !hasError && !isCancelling
  const progress = Math.round((completed / AGENTS.length) * 100)

  const status = isCancelling
    ? { text: 'Cancelling', tone: 'stop' }
    : isCancelled
      ? { text: 'Cancelled', tone: 'stop' }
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

      {working && (
        <button type="button" onClick={handleCancel} className="pipeline-cancel">
          <X aria-hidden /> Cancel order
        </button>
      )}
      {isCancelling && (
        <p className="pipeline-cancel is-busy" role="status"><Loader className="animate-spin" aria-hidden /> Cancelling order…</p>
      )}
      {cancelError && <p className="pipeline-note">{cancelError}</p>}

      {started ? (
        <>
          {request && <p className="pipeline-request">&ldquo;{request}&rdquo;</p>}
          <p className="pipeline-count">
            <span>{completed} of {AGENTS.length} checks</span>
            <strong>{progress}%</strong>
          </p>
          <div className="pipeline-progress" role="progressbar" aria-label="Checks finished" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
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
                <p className="pipeline-name">{agent.action}</p>
                <p className="pipeline-job">{noteOf(agent, state)}</p>
                {platforms && platforms.length > 0 && (
                  <p className="pipeline-stores">{platforms.map((platform) => <span key={platform}>{platform}</span>)}</p>
                )}
                {started && <span className={state === 'turn' || state === 'error' ? 'pipeline-state' : 'sr-only'}>{STATE_LABEL[state]}</span>}
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
