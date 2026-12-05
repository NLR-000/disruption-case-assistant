import { useEffect, useRef } from 'react'
import {
  Ban, CalendarCheck, PencilLine, CheckCircle2, CircleDollarSign, LogOut, MessageSquare,
  Search, Send, ShieldCheck, XCircle, type LucideIcon,
} from 'lucide-react'
import { fmt } from '../../logic/time'
import type { Actor, TimelineEvent, TimelineIcon } from '../../state/types'

const ICONS: Record<TimelineIcon, LucideIcon> = {
  canceled: Ban,
  rebooked: CalendarCheck,
  message: MessageSquare,
  search: Search,
  edit: PencilLine,
  handoff: Send,
  approved: ShieldCheck,
  denied: XCircle,
  confirmed: CheckCircle2,
  declined: LogOut,
  refund: CircleDollarSign,
}

const ACTOR_STYLE: Record<Actor, string> = {
  System: 'bg-surface text-slate',
  Passenger: 'bg-tint text-primary-dark',
  Assistant: 'bg-primary text-white',
  Agent: 'bg-slate text-white',
}

export function Timeline({ events }: { events: TimelineEvent[] }) {
  const endRef = useRef<HTMLLIElement>(null)
  // keep the newest event in view
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [events.length])
  return (
    <ol className="relative flex flex-col gap-3">
      <span className="absolute bottom-3 left-[94px] top-3 w-px bg-divider" aria-hidden />
      {events.map((e) => {
        const Icon = ICONS[e.icon]
        return (
          <li key={e.id} className="animate-fade-in relative grid grid-cols-[76px_36px_minmax(0,1fr)] items-start gap-x-2">
            <span className="pt-1.5 text-right text-[15px] font-semibold tabular-nums text-muted">{fmt(e.time)}</span>
            <span className={`z-10 grid h-9 w-9 place-items-center rounded-full border border-divider ${ACTOR_STYLE[e.actor]}`}>
              <Icon size={17} />
            </span>
            <p className="pt-1 text-[16px] leading-snug text-ink 2xl:text-[17px]">
              {e.text}
              <span className="whitespace-nowrap text-[15px] text-muted"> · {e.actor}</span>
            </p>
          </li>
        )
      })}
      <li ref={endRef} aria-hidden className="h-0" />
    </ol>
  )
}
