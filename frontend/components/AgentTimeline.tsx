'use client'

import { useState } from 'react'
import { Check, Loader, X, AlertTriangle } from 'lucide-react'
import { useGANGUStore } from '@/lib/store'
import { cancelProcessing } from '@/lib/api'

// Plain-language names for each backend agent. The parchi lists them as
// lines GANGU ticks off, the way a shopkeeper ticks a handwritten slip.
const STEP_LABELS: Record<string, string> = {
  intent_extraction: 'Reading your list',
  task_planning: 'Planning what to look for',
  search: 'Checking stores',
  comparison: 'Comparing prices and delivery',
  decision: 'Choosing a suggestion',
  purchase: 'Placing the order',
  notification: 'Sending confirmation',
}

const STEP_ORDER = Object.keys(STEP_LABELS)

interface ParchiProps {
  request?: string
  children?: React.ReactNode
}

export default function AgentTimeline({ request, children }: ParchiProps) {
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

  const statusOf = (key: string) => agentSteps.find((s) => s.step === key)
  const completed = agentSteps.filter((s) => s.status === 'complete' && STEP_ORDER.includes(s.step)).length
  const hasError = agentSteps.some((s) => s.status === 'error')
  const started = agentSteps.length > 0 || isProcessing
  const working = started && !hasError && !isCancelling && completed < STEP_ORDER.length && isProcessing

  const status = isCancelling
    ? { text: 'Stopping', tone: 'stop' }
    : hasError
      ? { text: 'Needs attention', tone: 'stop' }
      : working
        ? { text: `${completed} of ${STEP_ORDER.length} done`, tone: 'busy' }
        : started
          ? { text: 'Ready for review', tone: 'done' }
          : { text: 'Waiting for your list', tone: 'idle' }

  return (
    <section className="parchi" aria-labelledby="parchi-title">
      <header className="parchi-head">
        <h2 id="parchi-title">Today&apos;s parchi</h2>
        <span className={`parchi-status is-${status.tone}`} role="status">{status.text}</span>
      </header>

      <div className="parchi-sheet is-list">
        {request ? (
          <p className="parchi-request"><span className="sr-only">Your request: </span>{request}</p>
        ) : (
          <p className="parchi-request is-placeholder">Jo bolenge, yahan likha jayega</p>
        )}

        <ol className="parchi-checks" aria-label="What GANGU checks">
          {STEP_ORDER.map((key) => {
            const step = statusOf(key)
            const state = step?.status ?? 'pending'
            return (
              <li key={key} className={`is-${state}`}>
                <span className="parchi-mark" aria-hidden>
                  {state === 'complete' && <Check strokeWidth={3} />}
                  {state === 'processing' && <Loader className="animate-spin" />}
                  {state === 'error' && <AlertTriangle />}
                </span>
                <span className="parchi-line">
                  <span className="parchi-label">
                    {STEP_LABELS[key]}
                    <span className="sr-only">
                      {state === 'complete' ? ', done' : state === 'processing' ? ', in progress' : state === 'error' ? ', failed' : ''}
                    </span>
                  </span>
                  {step?.message && state !== 'pending' && <span className="parchi-note">{step.message}</span>}
                  {key === 'search' && state === 'complete' && step?.data?.platforms && (
                    <span className="parchi-stores">
                      {step.data.platforms.map((platform: string) => <span key={platform}>{platform}</span>)}
                    </span>
                  )}
                </span>
              </li>
            )
          })}
        </ol>
      </div>

      {working && (
        <button type="button" onClick={handleCancel} className="btn-secondary parchi-stop">
          <X aria-hidden /> Stop this request
        </button>
      )}
      {isCancelling && (
        <p className="parchi-stopping" role="status"><Loader className="animate-spin" aria-hidden /> Stopping the request…</p>
      )}
      {cancelError && <p className="parchi-error">{cancelError}</p>}

      {children}
    </section>
  )
}
