import { Check, Lock, Pencil } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { PASSENGER, type AirportCode } from '../../data/scenarios'
import type { Constraints } from '../../logic/rules'
import { chipAirports, chipArriveBy, chipStops } from '../../logic/text'
import { fmt } from '../../logic/time'
import { useDemo, useDemoDispatch } from '../../state/store'

type Field = 'arriveBy' | 'airports' | 'maxStops'

const DEADLINES = [12, 13, 14, 15, 16, 17, 18, 19, 20].map((h) => h * 60)
const AIRPORTS: AirportCode[] = ['DCA', 'IAD', 'BWI']
const STOPS = [0, 1, 2]

/** "Here's what I understood" — each chip is editable; edits re-run the rules instantly. */
export function UnderstoodChips() {
  const { constraints } = useDemo()
  const dispatch = useDemoDispatch()
  const [editing, setEditing] = useState<Field | null>(null)
  if (!constraints) return null

  const update = (patch: Partial<Constraints>) =>
    dispatch({ type: 'EDIT_CONSTRAINTS', constraints: { ...constraints, ...patch } })

  const chips: [Field, string][] = [
    ['arriveBy', chipArriveBy(constraints)],
    ['airports', chipAirports(constraints)],
    ['maxStops', chipStops(constraints)],
  ]

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {chips.map(([field, label]) => (
          <button
            key={field}
            type="button"
            onClick={() => setEditing(editing === field ? null : field)}
            className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-[15px] font-semibold transition-colors ${
              editing === field
                ? 'border-primary bg-primary text-white'
                : 'border-primary/30 bg-tint text-primary-dark hover:border-primary'
            }`}
          >
            {label}
            <Pencil size={12} className="opacity-70" />
          </button>
        ))}
      </div>

      {editing && (
        <div className="animate-fade-in card p-3">
          {editing === 'arriveBy' && (
            <Grid>
              {DEADLINES.map((m) => (
                <Choice key={m} active={constraints.arriveBy === m} onClick={() => update({ arriveBy: m })}>
                  {m === 12 * 60 ? 'Noon' : fmt(m).replace(':00', '')}
                </Choice>
              ))}
            </Grid>
          )}
          {editing === 'airports' && (
            <Grid>
              {AIRPORTS.map((a) => {
                const locked = a === PASSENGER.ticket.originAirport
                const on = constraints.airports.includes(a)
                return (
                  <Choice
                    key={a}
                    active={on}
                    disabled={locked}
                    onClick={() =>
                      update({ airports: AIRPORTS.filter((x) => (x === a ? !on : constraints.airports.includes(x))) })
                    }
                  >
                    {locked ? <Lock size={13} /> : on ? <Check size={14} /> : null} {a}
                  </Choice>
                )
              })}
            </Grid>
          )}
          {editing === 'maxStops' && (
            <Grid>
              {STOPS.map((n) => (
                <Choice key={n} active={constraints.maxStops === n} onClick={() => update({ maxStops: n })}>
                  {n === 0 ? 'Nonstop' : `${n} stop${n === 1 ? '' : 's'}`}
                </Choice>
              ))}
            </Grid>
          )}
          <button type="button" onClick={() => setEditing(null)} className="mt-2 w-full text-[15px] font-bold text-primary">
            Done
          </button>
        </div>
      )}
    </div>
  )
}

function Grid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-3 gap-2">{children}</div>
}

function Choice({ active, disabled, onClick, children }: { active: boolean; disabled?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`flex items-center justify-center gap-1 rounded-md border px-2 py-2 text-[15px] font-semibold tabular-nums transition-colors ${
        active ? 'border-primary bg-primary text-white' : 'border-border bg-white text-ink hover:border-primary'
      } disabled:opacity-80`}
    >
      {children}
    </button>
  )
}
