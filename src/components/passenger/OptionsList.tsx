import { ChevronDown, Info, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import type { ClassifiedOption, Evaluation, Label } from '../../logic/rules'
import { excludedLine, flightNumbersLabel, LABEL_TEXT, routeLabel, stopsLabel } from '../../logic/text'
import { fmt } from '../../logic/time'
import { useDemo, useDemoDispatch } from '../../state/store'

const LABEL_STYLE: Record<Label, { badge: string; edge: string }> = {
  BOOK_NOW: { badge: 'bg-ok text-white', edge: 'border-l-ok' },
  NEEDS_APPROVAL: { badge: 'bg-warn text-white', edge: 'border-l-warn' },
  TOO_LATE: { badge: 'bg-late text-white', edge: 'border-l-late' },
  EXCLUDED: { badge: 'bg-divider text-ink', edge: 'border-l-divider' },
}

export function RulesTag() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-slate/25 bg-white px-2.5 py-1 text-[15px] font-semibold text-slate">
      <ShieldCheck size={15} /> Decided by American’s rebooking rules
    </span>
  )
}

export function OptionsList({ evaluation, title = 'Your options' }: { evaluation: Evaluation; title?: string }) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <h3 className="text-xl font-bold text-heading">{title}</h3>
        {title === 'Your options' && <RulesTag />}
      </div>
      {evaluation.shown.map((r, i) => (
        <OptionCard key={r.option.id} result={r} index={i} />
      ))}
      <ExcludedLine excluded={evaluation.excluded} />
    </section>
  )
}

function OptionCard({ result, index }: { result: ClassifiedOption; index: number }) {
  const dispatch = useDemoDispatch()
  const { deniedOptionIds } = useDemo()
  const denied = deniedOptionIds.includes(result.option.id)
  const { option: o, label, reason } = result
  const late = label === 'TOO_LATE'
  const style = LABEL_STYLE[label]

  return (
    <article
      className={`animate-fade-in card border-l-4 p-3 ${style.edge} ${late ? 'bg-white/70' : ''}`}
      style={{ animationDelay: `${index * 70}ms` }}
    >
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className={`rounded-full px-2.5 py-0.5 text-[15px] font-bold ${style.badge}`}>{LABEL_TEXT[label]}</span>
        <span className="text-[15px] text-muted">{o.seats} seats left</span>
      </div>
      <p className={`text-[22px] font-bold leading-tight tabular-nums ${late ? 'text-muted' : 'text-ink'}`}>
        {fmt(o.depart)} → {fmt(o.arrival)}
      </p>
      <p className="text-[15px] text-muted">
        {routeLabel(o)} · {stopsLabel(o)} · {flightNumbersLabel(o)}
      </p>
      <p className="mt-1.5 flex items-start gap-1.5 text-[15px] leading-snug text-ink">
        <Info size={15} className="mt-[3px] shrink-0 text-muted" />
        <span>{reason}</span>
      </p>
      {label === 'NEEDS_APPROVAL' && (
        <button
          type="button"
          disabled={denied}
          className="btn-primary mt-2.5 w-full"
          onClick={() => dispatch({ type: 'REQUEST_APPROVAL', optionId: o.id })}
        >
          {denied ? 'Not approved by agent' : 'Request approval'}
        </button>
      )}
      {label === 'BOOK_NOW' && (
        <button type="button" className="btn-secondary mt-2.5 w-full" onClick={() => dispatch({ type: 'BOOK_OPTION', optionId: o.id })}>
          Book this flight
        </button>
      )}
    </article>
  )
}

function ExcludedLine({ excluded }: { excluded: ClassifiedOption[] }) {
  const [open, setOpen] = useState(false)
  const line = excludedLine(excluded)
  if (!line) return null
  return (
    <div className="text-[15px] text-muted">
      <button type="button" onClick={() => setOpen(!open)} className="flex w-full items-start gap-1.5 text-left hover:text-ink">
        <ChevronDown size={17} className={`mt-0.5 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
        {line}
      </button>
      {open && (
        <ul className="animate-fade-in mt-2 flex flex-col gap-1.5 pl-6">
          {excluded.map((r) => (
            <li key={r.option.id} className="rounded-md border border-dashed border-divider bg-white/60 p-2">
              <span className="font-semibold text-ink">
                {r.option.flightNumbers.join(' / ')} · {fmt(r.option.depart)} → {fmt(r.option.arrival)}
              </span>
              <br />
              {r.reason}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
