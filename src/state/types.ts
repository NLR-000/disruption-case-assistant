import type { Constraints } from '../logic/rules'
import type { Minutes } from '../logic/time'

export type Actor = 'System' | 'Passenger' | 'Assistant' | 'Agent'

export type TimelineIcon =
  | 'canceled'
  | 'rebooked'
  | 'message'
  | 'search'
  | 'edit'
  | 'handoff'
  | 'approved'
  | 'denied'
  | 'confirmed'
  | 'declined'
  | 'refund'

export type TimelineKind =
  | 'canceled'
  | 'auto-rebooked'
  | 'message'
  | 'results'
  | 'edit'
  | 'approval-requested'
  | 'approved'
  | 'denied'
  | 'confirmed'
  | 'declined'
  | 'refunded'

export interface TimelineEvent {
  id: string
  kind: TimelineKind
  time: Minutes
  text: string
  actor: Actor
  icon: TimelineIcon
}

/** Where the passenger is in the flow. Later milestones add more stages. */
export type PassengerStage =
  | 'notification'
  | 'case'
  | 'thinking'
  | 'options'
  /** waiting for the agent to approve the selected flight */
  | 'awaiting'
  /** "Confirm your new flight?" — nothing is final until the passenger taps Confirm */
  | 'confirm'
  | 'confirmed'
  /** refund started, case closed */
  | 'refunded'

export type AgentStatus = 'idle' | 'reviewing' | 'approved' | 'denied'

export type CaseStatus = 'Open' | 'Waiting on agent' | 'Waiting on passenger' | 'Closed · Rebooked' | 'Closed · Refunded'

export interface DemoState {
  scenarioId: 1 | 2
  /** Bumped on every reset/load; used as a React key so all local state and animations restart. */
  runId: number
  stage: PassengerStage
  /** Text in the passenger's message box. */
  draft: string
  /** True while the presenter auto-type is running. */
  typing: boolean
  /** The message the passenger sent. */
  message: string | null
  /** What the assistant understood (editable chips). */
  constraints: Constraints | null
  /** The flight the passenger picked (Request approval or Book this flight). */
  selectedOptionId: string | null
  agent: AgentStatus
  /** Options an agent has denied; the passenger can't request them again. */
  deniedOptionIds: string[]
  /** "Cancel your trip and get $312 back?" sheet is open */
  refundSheet: boolean
  /** Scenario 2: the passenger opened "See later flights" */
  showLaterFlights: boolean
  timeline: TimelineEvent[]
  controlsVisible: boolean
  /** Optional Live AI intake (local proxy only). Survives resets; off by default. */
  liveAI: boolean
  /** Who produced the current chips. */
  understoodBy: 'scripted' | 'live' | null
  /** Short presenter-only message shown in the control bar. */
  flash: string | null
}
