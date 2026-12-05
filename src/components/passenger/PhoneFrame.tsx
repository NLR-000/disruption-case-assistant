import type { ReactNode } from 'react'
import { BatteryFull, Signal, Wifi } from 'lucide-react'

export function PhoneFrame({ clock, dark = false, children }: { clock: string; dark?: boolean; children: ReactNode }) {
  return (
    <div className="relative aspect-[9/18.5] h-full max-w-full rounded-[52px] bg-ink p-3 shadow-[0_20px_50px_-12px_rgba(24,30,37,0.45)]">
      <div className={`relative flex h-full flex-col overflow-hidden rounded-[42px] text-[15px] ${dark ? 'bg-ink' : 'bg-surface'}`}>
        {/* status bar */}
        <div className={`relative z-10 flex h-11 shrink-0 items-center justify-between px-7 text-[15px] font-semibold ${dark ? 'bg-slate text-white' : 'text-ink'}`}>
          <span className="tabular-nums">{clock}</span>
          <div className="absolute left-1/2 top-2.5 h-7 w-28 -translate-x-1/2 rounded-full bg-black" />
          <span className="flex items-center gap-1.5">
            <Signal size={16} strokeWidth={2.5} />
            <Wifi size={16} strokeWidth={2.5} />
            <BatteryFull size={20} strokeWidth={2} />
          </span>
        </div>
        <div className="min-h-0 flex-1 overflow-hidden">{children}</div>
        <div className="flex h-6 shrink-0 items-center justify-center">
          <div className={`h-1.5 w-32 rounded-full ${dark ? 'bg-white/70' : 'bg-ink/80'}`} />
        </div>
      </div>
    </div>
  )
}
