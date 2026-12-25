// The seven agents, in pipeline order. `step` is the key the backend sends
// over the WebSocket; `action` names the step on the order screen and
// `job` says in plain words what the agent does.

export type AgentId = 'intent' | 'plan' | 'search' | 'compare' | 'decide' | 'buy' | 'notify'

export interface Agent {
  id: AgentId
  step: string
  name: string
  action: string
  job: string
}

export const AGENTS: Agent[] = [
  { id: 'intent', step: 'intent_extraction', name: 'Intent', action: 'Understanding request', job: 'Understands what you asked for' },
  { id: 'plan', step: 'task_planning', name: 'Planner', action: 'Planning tasks', job: 'Turns it into a clear list' },
  { id: 'search', step: 'search', name: 'Search', action: 'Searching stores', job: 'Looks for each item in the stores' },
  { id: 'compare', step: 'comparison', name: 'Comparison', action: 'Comparing products', job: 'Weighs price, time and stock' },
  { id: 'decide', step: 'decision', name: 'Decision', action: 'Selecting best option', job: 'Picks one and tells you why' },
  { id: 'buy', step: 'purchase', name: 'Purchase', action: 'Processing order', job: 'Orders only after your yes' },
  { id: 'notify', step: 'notification', name: 'Notification', action: 'Sending confirmation', job: 'Tells you when it is ordered' },
]

// GANGU's full name, one letter at a time.
export const FULL_NAME = 'Geriatric Assistant for Networked Guidance and Utility'
