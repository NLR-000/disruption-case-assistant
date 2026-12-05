import { createContext, useContext, useMemo, useReducer, type Dispatch, type ReactNode } from 'react'
import { AUTO_REBOOK, DEMO_SENTENCE, ORIGINAL_FLIGHT, PASSENGER, SCENARIOS } from '../data/scenarios'
import { parseIntake } from '../logic/intake'
import { mergeLive, type LiveConstraints } from '../logic/liveIntake'
import { evaluate, type Constraints, type Evaluation } from '../logic/rules'
import { chipAirports, chipArriveBy, chipStops, timelineText } from '../logic/text'
import type { CaseStatus, DemoState, TimelineEvent } from './types'

export type Action =
  | { type: 'LOAD_SCENARIO'; scenarioId: 1 | 2 }
  | { type: 'RESET' }
  | { type: 'JUMP_TO_OPTIONS'; scenarioId: 1 | 2 }
  | { type: 'OPEN_CASE' }
  | { type: 'AUTO_TYPE' }
  | { type: 'TYPE_CHAR' }
  | { type: 'SET_DRAFT'; text: string }
  | { type: 'SEND' }
  | { type: 'INTAKE_DONE'; live?: LiveConstraints | null }
  | { type: 'TOGGLE_LIVE_AI' }
  | { type: 'EDIT_CONSTRAINTS'; constraints: Constraints }
  | { type: 'REQUEST_APPROVAL'; optionId: string }
  | { type: 'BOOK_OPTION'; optionId: string }
  | { type: 'AGENT_APPROVE' }
  | { type: 'AGENT_DENY' }
  | { type: 'CONFIRM' }
  | { type: 'BACK_TO_OPTIONS' }
  | { type: 'OPEN_REFUND' }
  | { type: 'CANCEL_REFUND' }
  | { type: 'CONFIRM_REFUND' }
  | { type: 'TOGGLE_LATER_FLIGHTS' }
  | { type: 'TOGGLE_CONTROLS' }
  | { type: 'CLEAR_FLASH' }

const ticket = PASSENGER.ticket

function openingTimeline(scenarioId: 1 | 2): TimelineEvent[] {
  const { clock } = SCENARIOS[scenarioId]
  return [
    { id: 'canceled', kind: 'canceled', time: clock.canceled, text: timelineText.canceled(ORIGINAL_FLIGHT), actor: 'System', icon: 'canceled' },
    { id: 'auto-rebooked', kind: 'auto-rebooked', time: clock.canceled, text: timelineText.autoRebooked(AUTO_REBOOK), actor: 'System', icon: 'rebooked' },
  ]
}

export function initialState(scenarioId: 1 | 2, runId = 0, controlsVisible = true, liveAI = false): DemoState {
  return {
    scenarioId,
    runId,
    stage: 'notification',
    draft: '',
    typing: false,
    message: null,
    constraints: null,
    selectedOptionId: null,
    agent: 'idle',
    deniedOptionIds: [],
    refundSheet: false,
    showLaterFlights: false,
    timeline: openingTimeline(scenarioId),
    controlsVisible,
    liveAI,
    understoodBy: null,
    flash: null,
  }
}

function fresh(state: DemoState, scenarioId: 1 | 2): DemoState {
  return initialState(scenarioId, state.runId + 1, state.controlsVisible, state.liveAI)
}

/** Passenger sent a message: record it on the timeline and start "thinking". */
function send(state: DemoState, text: string): DemoState {
  const { clock } = SCENARIOS[state.scenarioId]
  const constraints = parseIntake(text, ticket).constraints
  return {
    ...state,
    stage: 'thinking',
    draft: '',
    typing: false,
    message: text,
    timeline: [
      ...state.timeline,
      { id: 'message', kind: 'message', time: clock.passengerMessage, text: timelineText.passengerMessage(constraints, ticket), actor: 'Passenger', icon: 'message' },
    ],
  }
}

/** The assistant answers: constraints become chips, rules produce the options. */
function answer(state: DemoState, live?: LiveConstraints | null): DemoState {
  const scenario = SCENARIOS[state.scenarioId]
  const scripted = parseIntake(state.message ?? DEMO_SENTENCE, ticket).constraints
  const constraints = live ? mergeLive(live, scripted, ticket) : scripted
  const ev = evaluate(scenario.options, constraints, ticket)
  return {
    ...state,
    stage: 'options',
    constraints,
    understoodBy: live ? 'live' : 'scripted',
    flash: state.liveAI && !live ? 'Live AI unavailable: used scripted' : state.flash,
    timeline: [
      // the passenger line reflects what was actually understood
      ...state.timeline.map((e) =>
        e.kind === 'message' ? { ...e, text: timelineText.passengerMessage(constraints, ticket) } : e,
      ),
      { id: 'results', kind: 'results', time: scenario.clock.answer, text: timelineText.results(ev, constraints), actor: 'Assistant', icon: 'search' },
    ],
  }
}

function findOption(state: DemoState, id: string | null) {
  return SCENARIOS[state.scenarioId].options.find((o) => o.id === id) ?? null
}

function event(
  state: DemoState,
  kind: TimelineEvent['kind'],
  clockKey: keyof (typeof SCENARIOS)[1]['clock'],
  text: string,
  actor: TimelineEvent['actor'],
  icon: TimelineEvent['icon'],
): TimelineEvent {
  const n = state.timeline.filter((e) => e.kind === kind).length
  return { id: n ? `${kind}-${n}` : kind, kind, time: SCENARIOS[state.scenarioId].clock[clockKey], text, actor, icon }
}

export function caseStatus(state: DemoState): CaseStatus {
  if (state.timeline.some((e) => e.kind === 'refunded')) return 'Closed · Refunded'
  if (state.stage === 'confirmed') return 'Closed · Rebooked'
  if (state.stage === 'awaiting') return 'Waiting on agent'
  if (state.stage === 'confirm' && state.agent === 'approved') return 'Waiting on passenger'
  return 'Open'
}

/** The flight the passenger selected, if any. */
export function useSelectedOption() {
  const state = useDemo()
  return findOption(state, state.selectedOptionId)
}

function describeEdit(before: Constraints, after: Constraints): string {
  if (before.arriveBy !== after.arriveBy) return chipArriveBy(after)
  if (before.maxStops !== after.maxStops) return chipStops(after)
  return chipAirports(after)
}

export function reducer(state: DemoState, action: Action): DemoState {
  switch (action.type) {
    case 'LOAD_SCENARIO':
      return { ...fresh(state, action.scenarioId), flash: `Scenario ${action.scenarioId} loaded` }
    case 'RESET':
      return { ...fresh(state, state.scenarioId), flash: 'Reset' }
    case 'JUMP_TO_OPTIONS': {
      const opened = { ...fresh(state, action.scenarioId), stage: 'case' as const }
      return { ...answer(send(opened, DEMO_SENTENCE)), flash: `Scenario ${action.scenarioId}: options` }
    }
    case 'OPEN_CASE':
      return state.stage === 'notification' ? { ...state, stage: 'case' } : state
    case 'AUTO_TYPE': {
      if (state.stage !== 'notification' && state.stage !== 'case') return state
      return { ...state, stage: 'case', draft: '', typing: true }
    }
    case 'TYPE_CHAR': {
      if (!state.typing) return state
      const draft = DEMO_SENTENCE.slice(0, state.draft.length + 1)
      return { ...state, draft, typing: draft.length < DEMO_SENTENCE.length }
    }
    case 'SET_DRAFT':
      return state.stage === 'case' ? { ...state, draft: action.text, typing: false } : state
    case 'SEND': {
      if (state.stage !== 'case') return state
      // Enter during auto-type sends the whole demo sentence.
      const text = state.typing ? DEMO_SENTENCE : state.draft.trim()
      return text ? send(state, text) : state
    }
    case 'INTAKE_DONE':
      return state.stage === 'thinking' ? answer(state, action.live) : state
    case 'TOGGLE_LIVE_AI':
      return { ...state, liveAI: !state.liveAI, flash: state.liveAI ? 'Live AI off (scripted)' : 'Live AI on' }
    case 'EDIT_CONSTRAINTS': {
      if (!state.constraints) return state
      const { clock } = SCENARIOS[state.scenarioId]
      const n = state.timeline.filter((e) => e.kind === 'edit').length
      return {
        ...state,
        constraints: action.constraints,
        timeline: [
          ...state.timeline,
          { id: `edit-${n}`, kind: 'edit', time: clock.answer, text: `Passenger corrected: ${describeEdit(state.constraints, action.constraints)} · rules re-run`, actor: 'Passenger', icon: 'edit' },
        ],
      }
    }
    case 'REQUEST_APPROVAL': {
      const option = findOption(state, action.optionId)
      if (state.stage !== 'options' || !option || state.deniedOptionIds.includes(option.id)) return state
      return {
        ...state,
        stage: 'awaiting',
        selectedOptionId: option.id,
        agent: 'reviewing',
        timeline: [...state.timeline, event(state, 'approval-requested', 'approvalRequested', timelineText.approvalRequested(option), 'Passenger', 'handoff')],
      }
    }
    case 'BOOK_OPTION':
      return state.stage === 'options' && findOption(state, action.optionId)
        ? { ...state, stage: 'confirm', selectedOptionId: action.optionId }
        : state
    case 'AGENT_APPROVE':
      if (state.agent !== 'reviewing') return { ...state, flash: 'Nothing waiting for the agent' }
      return {
        ...state,
        stage: 'confirm',
        agent: 'approved',
        timeline: [...state.timeline, event(state, 'approved', 'approved', timelineText.approved(), 'Agent', 'approved')],
      }
    case 'AGENT_DENY':
      if (state.agent !== 'reviewing' || !state.selectedOptionId) return state
      return {
        ...state,
        stage: 'options',
        agent: 'denied',
        deniedOptionIds: [...state.deniedOptionIds, state.selectedOptionId],
        timeline: [...state.timeline, event(state, 'denied', 'approved', timelineText.denied(), 'Agent', 'denied')],
      }
    case 'CONFIRM':
      if (state.stage !== 'confirm') return state
      return {
        ...state,
        stage: 'confirmed',
        timeline: [...state.timeline, event(state, 'confirmed', 'confirmed', timelineText.confirmed(), 'Passenger', 'confirmed')],
      }
    case 'OPEN_REFUND':
      return state.stage === 'options' ? { ...state, refundSheet: true } : state
    case 'CANCEL_REFUND':
      return { ...state, refundSheet: false }
    case 'CONFIRM_REFUND':
      if (!state.refundSheet || state.stage !== 'options') return state
      return {
        ...state,
        stage: 'refunded',
        refundSheet: false,
        timeline: [
          ...state.timeline,
          event(state, 'declined', 'declined', timelineText.declined(), 'Passenger', 'declined'),
          event(state, 'refunded', 'refunded', timelineText.refunded(ticket), 'System', 'refund'),
        ],
      }
    case 'TOGGLE_LATER_FLIGHTS':
      return { ...state, showLaterFlights: !state.showLaterFlights }
    case 'BACK_TO_OPTIONS':
      // only for "Book now" flights, where no agent is involved
      return state.stage === 'confirm' && state.agent !== 'approved'
        ? { ...state, stage: 'options', selectedOptionId: null }
        : state
    case 'TOGGLE_CONTROLS':
      return { ...state, controlsVisible: !state.controlsVisible }
    case 'CLEAR_FLASH':
      return { ...state, flash: null }
  }
}

const StateCtx = createContext<DemoState | null>(null)
const DispatchCtx = createContext<Dispatch<Action> | null>(null)

export function DemoProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, 1, (id: 1 | 2) => initialState(id))
  return (
    <StateCtx.Provider value={state}>
      <DispatchCtx.Provider value={dispatch}>{children}</DispatchCtx.Provider>
    </StateCtx.Provider>
  )
}

export function useDemo(): DemoState {
  const s = useContext(StateCtx)
  if (!s) throw new Error('useDemo outside DemoProvider')
  return s
}

export function useDemoDispatch(): Dispatch<Action> {
  const d = useContext(DispatchCtx)
  if (!d) throw new Error('useDemoDispatch outside DemoProvider')
  return d
}

/** Rules output for the current scenario and constraints (null before the assistant answers). */
export function useEvaluation(): Evaluation | null {
  const { scenarioId, constraints } = useDemo()
  return useMemo(
    () => (constraints ? evaluate(SCENARIOS[scenarioId].options, constraints, ticket) : null),
    [scenarioId, constraints],
  )
}
