import { Plane } from 'lucide-react'
import { NOTIFICATION } from '../../data/scenarios'
import { fmt } from '../../logic/time'
import { useDemoDispatch } from '../../state/store'

export function LockScreen() {
  const dispatch = useDemoDispatch()
  const clock = fmt(NOTIFICATION.time).split(' ')[0]
  return (
    <div className="flex h-full flex-col items-center bg-gradient-to-b from-slate to-ink px-4 pt-8 text-white">
      <p className="text-[17px] text-white/80">Today</p>
      <p className="text-7xl font-semibold tabular-nums tracking-tight">{clock}</p>
      <button
        type="button"
        onClick={() => dispatch({ type: 'OPEN_CASE' })}
        className="animate-fade-in mt-10 w-full rounded-2xl bg-white/95 p-4 text-left text-ink shadow-lg transition-transform hover:scale-[1.01] active:scale-[0.99]"
      >
        <div className="mb-1 flex items-center justify-between text-[13px] text-muted">
          <span className="flex items-center gap-1.5 font-semibold uppercase tracking-wide">
            <span className="grid h-5 w-5 place-items-center rounded bg-primary text-white">
              <Plane size={12} />
            </span>
            Trip alerts
          </span>
          <span>now</span>
        </div>
        <p className="text-[15px] leading-snug">{NOTIFICATION.text}</p>
      </button>
    </div>
  )
}
