import { CheckCircle2, Clock3, ShieldCheck, Sparkles, XCircle } from 'lucide-react'
import { AIRPORT_NAMES, AUTO_REBOOK, ORIGINAL_FLIGHT, PASSENGER } from '../../data/scenarios'
import { classify } from '../../logic/rules'
import { caseSummary, flightNumbersLabel, routeLabel, stopsLabel } from '../../logic/text'
import { fmt } from '../../logic/time'
import { useDemo, useDemoDispatch, useEvaluation, useSelectedOption } from '../../state/store'

/** Agent view of the case: header, AI summary (built from case data), rules check, Approve / Deny. */
export function CaseDetail() {
  const { agent, constraints, stage } = useDemo()
  const dispatch = useDemoDispatch()
  const evaluation = useEvaluation()
  const requested = useSelectedOption()
  if (!requested || !constraints || !evaluation) return null

  const summary = caseSummary({
    passenger: PASSENGER, original: ORIGINAL_FLIGHT, autoRebook: AUTO_REBOOK,
    constraints, evaluation, requested,
  })
  const rule = classify(requested, constraints, PASSENGER.ticket)

  return (
    <section
      className={`animate-slide-in card flex min-h-0 flex-1 flex-col overflow-hidden ${
        agent === 'reviewing' ? 'ring-4 ring-primary/25' : ''
      }`}
    >
      <header className="border-b border-divider bg-surface/60 px-5 py-3">
        <p className="text-xl font-bold text-ink">
          {PASSENGER.name} · {PASSENGER.confirmation}
        </p>
        <p className="text-[16px] text-muted">
          Weather cancellation · {routeLabel(ORIGINAL_FLIGHT)}
        </p>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        <span className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-primary px-2.5 py-0.5 text-[15px] font-bold text-white">
          <Sparkles size={14} /> AI summary
        </span>
        <p className="text-[17px] leading-relaxed text-ink">
          {summary.map((s, i) => (s.bold ? <strong key={i}>{s.text}</strong> : <span key={i}>{s.text}</span>))}
        </p>

        <div className="mt-4 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 rounded-md border border-divider p-3 text-[16px]">
          <span className="text-muted">Requested</span>
          <span className="font-semibold">
            {flightNumbersLabel(requested)} · {fmt(requested.depart)} → {fmt(requested.arrival)} · {stopsLabel(requested)}
          </span>
          <span className="text-muted">Rules check</span>
          <span className="flex items-start gap-1.5">
            <ShieldCheck size={17} className="mt-0.5 shrink-0 text-warn" />
            {rule.label === 'NEEDS_APPROVAL'
              ? `Alternate airport (${AIRPORT_NAMES[requested.departureAirport]}): allowed with agent sign-off`
              : rule.reason}
          </span>
        </div>
      </div>

      <footer className="border-t border-divider px-5 py-3">
        {agent === 'reviewing' && (
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => dispatch({ type: 'AGENT_APPROVE' })}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-md bg-ok px-4 py-3 text-lg font-bold text-white transition hover:brightness-110"
            >
              <CheckCircle2 size={20} /> Approve
            </button>
            <button
              type="button"
              onClick={() => dispatch({ type: 'AGENT_DENY' })}
              className="inline-flex items-center justify-center gap-2 rounded-md border border-border bg-white px-6 py-3 text-lg font-bold text-slate transition hover:bg-surface"
            >
              Deny
            </button>
          </div>
        )}
        {agent === 'approved' && (
          <p className="animate-fade-in flex items-center gap-2 text-lg font-bold text-ok">
            {stage === 'confirmed' ? (
              <><CheckCircle2 size={21} /> Approved · passenger confirmed · case closed</>
            ) : (
              <><Clock3 size={21} /> Approved · sent to passenger for confirmation</>
            )}
          </p>
        )}
        {agent === 'denied' && (
          <p className="animate-fade-in flex items-center gap-2 text-lg font-bold text-slate">
            <XCircle size={21} /> Denied · passenger notified, other options and refund still available
          </p>
        )}
      </footer>
    </section>
  )
}
