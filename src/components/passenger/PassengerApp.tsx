import { Sparkles, XCircle } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { PASSENGER } from '../../data/scenarios'
import { fetchLiveConstraints } from '../../logic/liveIntake'
import { caseStatus, useDemo, useDemoDispatch, useEvaluation } from '../../state/store'
import { UnderstoodChips } from './Chips'
import { Composer } from './Composer'
import { AwaitingView, ConfirmView, SuccessView } from './HandoffViews'
import { DeclineLink, NoneInTimeCard, RefundedView, RefundSheet } from './RefundViews'
import { LockScreen } from './LockScreen'
import { OptionsList } from './OptionsList'
import { OwedCard } from './OwedCard'
import { TripCardCompact, TripCardFull } from './TripCard'

const TYPE_MS = 35
const THINK_MS = 1200

export function PassengerApp() {
  const { stage, typing, liveAI, message } = useDemo()
  const dispatch = useDemoDispatch()

  // Presenter auto-type: one character every ~35 ms.
  useEffect(() => {
    if (!typing) return
    const id = window.setInterval(() => dispatch({ type: 'TYPE_CHAR' }), TYPE_MS)
    return () => window.clearInterval(id)
  }, [typing, dispatch])

  // Assistant "thinking" for ~1.2 s, then answers. With Live AI on, it also waits
  // (up to 3 s) for Claude; any failure silently falls back to the scripted parser.
  useEffect(() => {
    if (stage !== 'thinking') return
    let cancelled = false
    const minDelay = new Promise((r) => window.setTimeout(r, THINK_MS))
    const live = liveAI && message ? fetchLiveConstraints(message) : Promise.resolve(null)
    void Promise.all([minDelay, live]).then(([, result]) => {
      if (!cancelled) dispatch({ type: 'INTAKE_DONE', live: result })
    })
    return () => {
      cancelled = true
    }
  }, [stage, dispatch])

  if (stage === 'notification') return <LockScreen />
  return <CaseView />
}

const HANDOFF_STAGES = ['awaiting', 'confirm', 'confirmed', 'refunded']

function CaseView() {
  const state = useDemo()
  const { stage, refundSheet } = state
  const status = caseStatus(state)
  const closed = status.startsWith('Closed')
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (stage === 'thinking') scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
    if (HANDOFF_STAGES.includes(stage)) scrollRef.current?.scrollTo({ top: 0 })
  }, [stage])

  return (
    <div className="relative flex h-full flex-col">
      <header className="flex shrink-0 items-center justify-between border-b border-divider bg-white px-4 py-2.5">
        <div>
          <h2 className="text-xl font-bold leading-tight text-heading">Your case</h2>
          <p className="text-[15px] text-muted">
            {PASSENGER.name} · {PASSENGER.confirmation}
          </p>
        </div>
        <span
          key={status}
          className={`animate-fade-in rounded-full px-2.5 py-1 text-[15px] font-bold ${
            closed ? 'bg-ok text-white' : 'bg-tint text-primary-dark'
          }`}
        >
          {status === 'Open' ? 'Case open' : status}
        </span>
      </header>

      <div ref={scrollRef} className="phone-scroll min-h-0 flex-1 overflow-y-auto">
        <div className="flex flex-col gap-3 p-3">
          {stage === 'awaiting' && <AwaitingView />}
          {stage === 'confirm' && <ConfirmView />}
          {stage === 'confirmed' && <SuccessView />}
          {stage === 'refunded' && <RefundedView />}
          {!HANDOFF_STAGES.includes(stage) && <Conversation />}
        </div>
      </div>

      {stage === 'case' && <Composer />}
      {refundSheet && <RefundSheet />}
    </div>
  )
}

function Conversation() {
  const { stage, message, agent, constraints, showLaterFlights } = useDemo()
  const evaluation = useEvaluation()
  const understoodRef = useRef<HTMLDivElement>(null)
  const resultRef = useRef<HTMLDivElement>(null)
  const noneInTime = evaluation?.inTime.length === 0

  // When the answer arrives, bring "Here's what I understood" + options into view
  // (Scenario 2: the "no eligible flight" card + "What you're owed").
  useEffect(() => {
    if (stage !== 'options' || agent === 'denied') return
    const target = noneInTime ? resultRef.current : understoodRef.current
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [stage, agent])

  return (
        <>
          {stage === 'case' ? <TripCardFull /> : <TripCardCompact />}

          {message && (
            <div className="animate-fade-in ml-8 self-end rounded-2xl rounded-br-md bg-primary px-3.5 py-2.5 text-[15px] leading-snug text-white">
              {message}
            </div>
          )}

          {stage === 'thinking' && (
            <AssistantBubble>
              <span className="flex h-5 items-center gap-1.5 px-1" aria-label="Assistant is thinking">
                {[0, 150, 300].map((d) => (
                  <span key={d} className="thinking-dot h-2 w-2 rounded-full bg-primary" style={{ animationDelay: `${d}ms` }} />
                ))}
              </span>
            </AssistantBubble>
          )}

          {stage === 'options' && evaluation && (
            <>
              <div ref={understoodRef} className="scroll-mt-3">
                <AssistantBubble>
                  <p className="mb-2 font-semibold text-ink">Here’s what I understood:</p>
                  <UnderstoodChips />
                  <p className="mt-2 text-[15px] text-muted">Tap a chip to change it.</p>
                </AssistantBubble>
              </div>
              {agent === 'denied' && (
                <div className="animate-fade-in flex items-start gap-2 rounded-lg border border-alert/30 bg-white p-3 text-[15px]">
                  <XCircle size={19} className="mt-0.5 shrink-0 text-alert" />
                  <span>An agent couldn’t approve that flight. Your other options are below, and your refund is always available.</span>
                </div>
              )}
              {evaluation.inTime.length === 0 && constraints ? (
                <>
                  <div ref={resultRef} className="scroll-mt-3">
                    <NoneInTimeCard evaluation={evaluation} constraints={constraints} />
                  </div>
                  {showLaterFlights && <OptionsList evaluation={evaluation} title="Later flights" />}
                  <OwedCard />
                </>
              ) : (
                <>
                  <OptionsList evaluation={evaluation} />
                  <OwedCard />
                  <DeclineLink />
                </>
              )}
            </>
          )}
        </>
  )
}

function AssistantBubble({ children }: { children: ReactNode }) {
  const { understoodBy } = useDemo()
  return (
    <div className="animate-fade-in rounded-2xl rounded-tl-md border border-divider bg-white px-3 py-2.5 text-[15px]">
      <p className="mb-1.5 flex items-center gap-1.5 text-[15px] font-bold text-primary">
        <span className="grid h-5 w-5 place-items-center rounded-full bg-primary text-white">
          <Sparkles size={12} />
        </span>
        Assistant
        {understoodBy === 'live' && (
          <span className="ml-auto rounded-full bg-tint px-2 text-[15px] font-semibold text-primary-dark">Live · Claude</span>
        )}
      </p>
      {children}
    </div>
  )
}
