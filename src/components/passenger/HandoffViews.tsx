import { CheckCircle2, Loader2, Plane, ShieldCheck, UserRoundCheck } from 'lucide-react'
import { AIRPORT_NAMES, BOARDING_PASS, PASSENGER, type FlightOption } from '../../data/scenarios'
import { endingText, flightNumbersLabel, routeLabel, stopsLabel } from '../../logic/text'
import { fmt } from '../../logic/time'
import { useDemo, useDemoDispatch, useSelectedOption } from '../../state/store'
import { OwedCard } from './OwedCard'

function FlightSummary({ o }: { o: FlightOption }) {
  return (
    <div className="card p-3">
      <p className="text-[22px] font-bold leading-tight tabular-nums">
        {fmt(o.depart)} → {fmt(o.arrival)}
      </p>
      <p className="text-[15px] text-muted">
        {routeLabel(o)} · {stopsLabel(o)} · {flightNumbersLabel(o)}
      </p>
      <p className="text-[15px] text-muted">From {AIRPORT_NAMES[o.departureAirport]}</p>
    </div>
  )
}

/** After "Request approval": the case is with an agent. */
export function AwaitingView() {
  const o = useSelectedOption()
  if (!o) return null
  return (
    <div className="animate-fade-in flex flex-col gap-3">
      <div className="rounded-lg bg-tint p-3">
        <p className="flex items-start gap-2 font-semibold text-primary-dark">
          <UserRoundCheck size={20} className="mt-0.5 shrink-0" />
          {endingText.approvalSent}
        </p>
      </div>
      <FlightSummary o={o} />
      <div className="card flex items-center gap-3 p-3 text-[15px]">
        <Loader2 size={22} className="shrink-0 animate-spin text-warn" />
        <span className="font-semibold text-ink">{endingText.approvalWaiting}</span>
      </div>
      <OwedCard />
    </div>
  )
}

/** "Approved. Confirm your new flight?" — or, for a Book-now flight, just "Confirm your new flight?". */
export function ConfirmView() {
  const { agent } = useDemo()
  const dispatch = useDemoDispatch()
  const o = useSelectedOption()
  if (!o) return null
  const approved = agent === 'approved'
  return (
    <div className="animate-fade-in flex flex-col gap-3">
      {approved ? (
        <div className="rounded-lg border border-ok/30 bg-ok/10 p-3">
          <p className="flex items-center gap-2 text-lg font-bold text-ok">
            <ShieldCheck size={21} /> {endingText.approvedPrompt}
          </p>
          <p className="text-[15px] text-ink">An agent approved leaving from {AIRPORT_NAMES[o.departureAirport]}.</p>
        </div>
      ) : (
        <h3 className="text-xl font-bold text-heading">Confirm your new flight?</h3>
      )}
      <FlightSummary o={o} />
      <button type="button" className="btn-primary w-full py-3 text-lg" onClick={() => dispatch({ type: 'CONFIRM' })}>
        Confirm
      </button>
      {!approved && (
        <button type="button" className="btn-secondary w-full" onClick={() => dispatch({ type: 'BACK_TO_OPTIONS' })}>
          Back to options
        </button>
      )}
      <p className="text-center text-[15px] text-muted">Nothing changes until you tap Confirm.</p>
    </div>
  )
}

/** Scenario 1 ending: confirmed flight with a boarding-pass-style summary. */
export function SuccessView() {
  const o = useSelectedOption()
  if (!o) return null
  const [from, to] = [o.route[0], o.route[o.route.length - 1]]
  return (
    <div className="animate-fade-in flex flex-col gap-3">
      <div className="flex flex-col items-center gap-1 pt-2 text-center">
        <CheckCircle2 size={46} className="text-ok" />
        <p className="text-xl font-bold leading-snug text-ink">{endingText.rebooked(o)}</p>
      </div>

      <div className="overflow-hidden rounded-xl border border-divider bg-white shadow-sm">
        <div className="flex items-center justify-between bg-primary-dark px-4 py-2 text-white">
          <span className="flex items-center gap-2 font-bold">
            <Plane size={17} /> Boarding pass
          </span>
          <span className="text-[15px] text-white/85">Illustrative</span>
        </div>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center px-4 pt-3">
          <div>
            <p className="text-3xl font-bold">{from}</p>
            <p className="text-[15px] text-muted">{fmt(o.depart)}</p>
          </div>
          <Plane size={22} className="text-primary" />
          <div className="text-right">
            <p className="text-3xl font-bold">{to}</p>
            <p className="text-[15px] text-muted">{fmt(o.arrival)}</p>
          </div>
        </div>
        <div className="mx-4 my-3 border-t border-dashed border-divider" />
        <dl className="grid grid-cols-3 gap-y-2 px-4 pb-4 text-[15px]">
          <Field k="Passenger" v={PASSENGER.name} wide />
          <Field k="Flight" v={flightNumbersLabel(o)} />
          <Field k="Seat" v={BOARDING_PASS.seat} />
          <Field k="Group" v={BOARDING_PASS.group} />
          <Field k="Confirmation" v={PASSENGER.confirmation} />
        </dl>
      </div>

      <p className="text-center font-semibold text-ok">Case closed · Rebooked</p>
    </div>
  )
}

function Field({ k, v, wide }: { k: string; v: string; wide?: boolean }) {
  return (
    <div className={wide ? 'col-span-2' : ''}>
      <dt className="text-[15px] uppercase tracking-wide text-muted">{k}</dt>
      <dd className="font-bold text-ink">{v}</dd>
    </div>
  )
}
