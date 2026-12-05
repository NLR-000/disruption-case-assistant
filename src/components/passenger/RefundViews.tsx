import { CalendarX2, CircleDollarSign, CreditCard } from 'lucide-react'
import { PASSENGER } from '../../data/scenarios'
import type { Constraints, Evaluation } from '../../logic/rules'
import { earliestLine, endingText, noneInTimeHeadline } from '../../logic/text'
import { useDemo, useDemoDispatch } from '../../state/store'
import { RulesTag } from './OptionsList'

const ticket = PASSENGER.ticket

/** Scenario 2: shown instead of a list-first view when nothing arrives in time. */
export function NoneInTimeCard({ evaluation, constraints }: { evaluation: Evaluation; constraints: Constraints }) {
  const { showLaterFlights } = useDemo()
  const dispatch = useDemoDispatch()
  const earliest = earliestLine(evaluation, ticket)
  return (
    <section className="animate-fade-in flex flex-col gap-2">
      <RulesTag />
      <div className="card border-l-4 border-l-late p-3">
      <h3 className="flex items-start gap-2 text-[20px] font-bold leading-snug text-ink">
        <CalendarX2 size={22} className="mt-0.5 shrink-0 text-muted" />
        {noneInTimeHeadline(constraints, ticket)}
      </h3>
      {earliest && <p className="mt-1 text-[15px] text-muted">{earliest}</p>}
      <div className="mt-3 flex flex-col gap-2">
        <button type="button" className="btn-primary w-full py-3" onClick={() => dispatch({ type: 'OPEN_REFUND' })}>
          Decline travel and get a refund
        </button>
        <button type="button" className="btn-secondary w-full" onClick={() => dispatch({ type: 'TOGGLE_LATER_FLIGHTS' })}>
          {showLaterFlights ? 'Hide later flights' : 'See later flights'}
        </button>
      </div>
      </div>
    </section>
  )
}

/** Small "decline" entry point under the options when flights are available (Scenario 1). */
export function DeclineLink() {
  const dispatch = useDemoDispatch()
  return (
    <button
      type="button"
      onClick={() => dispatch({ type: 'OPEN_REFUND' })}
      className="w-full rounded-md py-2 text-center text-[15px] font-semibold text-primary hover:bg-tint"
    >
      None of these work? Decline travel and get a ${ticket.fare} refund
    </button>
  )
}

/** Bottom sheet: "Cancel your trip and get $312 back? This can't be undone." */
export function RefundSheet() {
  const dispatch = useDemoDispatch()
  return (
    <div className="absolute inset-0 z-20 flex items-end">
      <button
        type="button"
        aria-label="Close"
        className="animate-[fade-in_200ms_ease-out_both] absolute inset-0 bg-ink/45"
        onClick={() => dispatch({ type: 'CANCEL_REFUND' })}
      />
      <div className="animate-sheet relative w-full rounded-t-3xl bg-white px-4 pb-5 pt-3 shadow-2xl">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-divider" />
        <span className="mb-2 grid h-11 w-11 place-items-center rounded-full bg-tint text-primary">
          <CircleDollarSign size={24} />
        </span>
        <p className="text-[19px] font-bold leading-snug text-ink">{endingText.refundConfirm(ticket)}</p>
        <p className="mt-1 text-[15px] text-muted">Goes back to your original payment method. No form, no call.</p>
        <div className="mt-4 flex flex-col gap-2">
          <button type="button" className="btn-primary w-full py-3 text-lg" onClick={() => dispatch({ type: 'CONFIRM_REFUND' })}>
            Yes, refund me
          </button>
          <button type="button" className="btn-secondary w-full" onClick={() => dispatch({ type: 'CANCEL_REFUND' })}>
            Go back
          </button>
        </div>
      </div>
    </div>
  )
}

/** Scenario 2 ending. */
export function RefundedView() {
  return (
    <div className="animate-fade-in flex flex-col gap-3">
      <div className="flex flex-col items-center gap-2 pt-2 text-center">
        <span className="grid h-14 w-14 place-items-center rounded-full bg-ok text-white">
          <CircleDollarSign size={30} />
        </span>
        <p className="text-xl font-bold leading-snug text-ink">{endingText.refundStarted(ticket)}</p>
      </div>
      <div className="card flex items-center gap-3 p-3">
        <CreditCard size={26} className="shrink-0 text-primary" />
        <div>
          <p className="text-[22px] font-bold tabular-nums text-ink">${ticket.fare}.00</p>
          <p className="text-[15px] text-muted">Refund to original card · started automatically</p>
        </div>
      </div>
      <p className="text-center font-semibold text-ok">Case closed · Refunded</p>
    </div>
  )
}
