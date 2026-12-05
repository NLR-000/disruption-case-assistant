import { AlertTriangle, CalendarClock } from 'lucide-react'
import { AUTO_REBOOK, CASE_BANNER, ORIGINAL_FLIGHT, PASSENGER } from '../../data/scenarios'
import { routeLabel } from '../../logic/text'
import { fmt } from '../../logic/time'

/** Full trip status, shown when the case first opens. */
export function TripCardFull() {
  return (
    <div className="animate-fade-in flex flex-col gap-3">
      <div className="card border-l-4 border-l-alert p-3">
        <p className="flex items-center gap-1.5 font-bold text-alert">
          <AlertTriangle size={17} /> {ORIGINAL_FLIGHT.flightNumber} canceled · weather
        </p>
        <p className="text-muted">
          {routeLabel(ORIGINAL_FLIGHT)} · was {fmt(ORIGINAL_FLIGHT.depart)} → {fmt(ORIGINAL_FLIGHT.arrival)}
        </p>
      </div>
      <div className="card p-3">
        <p className="text-[13px] font-semibold uppercase tracking-wide text-muted">Rebooked automatically</p>
        <p className="text-[19px] font-bold tabular-nums">
          {fmt(AUTO_REBOOK.depart)} → {fmt(AUTO_REBOOK.arrival)}
        </p>
        <p className="text-muted">
          {AUTO_REBOOK.flightNumbers[0]} · {routeLabel(AUTO_REBOOK)} · nonstop
        </p>
      </div>
      <p className="flex items-start gap-2 px-1 text-muted">
        <CalendarClock size={17} className="mt-0.5 shrink-0" /> {PASSENGER.why}
      </p>
      <div className="rounded-lg bg-tint p-3 font-semibold text-primary-dark">{CASE_BANNER}</div>
    </div>
  )
}

/** One-line trip status, once the conversation has started. */
export function TripCardCompact() {
  return (
    <div className="card border-l-4 border-l-alert px-3 py-2">
      <p className="flex items-center gap-1.5 font-bold text-alert">
        <AlertTriangle size={16} /> {ORIGINAL_FLIGHT.flightNumber} canceled · weather
      </p>
      <p className="text-muted">
        Auto-rebooked: {AUTO_REBOOK.flightNumbers[0]}, {fmt(AUTO_REBOOK.depart)} → {fmt(AUTO_REBOOK.arrival)}
      </p>
    </div>
  )
}
