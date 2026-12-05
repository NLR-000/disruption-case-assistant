import { CircleDollarSign, Clock3, FolderOpen, Inbox, LayoutGrid, Settings, UserRound } from 'lucide-react'
import { ORIGINAL_FLIGHT, PASSENGER } from '../../data/scenarios'
import { clearAnswerHeadline } from '../../logic/text'
import { fmt } from '../../logic/time'
import { caseStatus, useDemo } from '../../state/store'
import { CaseDetail } from './CaseDetail'
import type { TimelineEvent } from '../../state/types'
import { ConceptTag } from '../ConceptTag'
import { Timeline } from './Timeline'

export function AgentConsole() {
  const state = useDemo()
  const { timeline, scenarioId, agent } = state
  const status = caseStatus(state)
  const handedOff = agent !== 'idle'
  const closed = status.startsWith('Closed')
  const refunded = status === 'Closed · Refunded'
  // case detail gets room while the agent decides; the timeline gets it back once the case closes
  const cols = handedOff && !closed ? '1.25fr 1fr' : '1fr 1.15fr'
  const requestedAt = timeline.find((e) => e.kind === 'approval-requested')?.time

  return (
    <div className="flex h-full">
      {/* sidebar */}
      <nav className="flex w-16 shrink-0 flex-col bg-slate py-5 text-white">
        <SideItem icon={Inbox} label="Queue" active badge={agent === 'reviewing' ? 1 : 0} />
        <SideItem icon={FolderOpen} label="Cases" />
        <SideItem icon={LayoutGrid} label="Disruptions" />
        <SideItem icon={Settings} label="Settings" />
        <div title="Agent J. Ortiz" className="mt-auto flex items-center px-5 text-white/85">
          <UserRound size={18} />
        </div>
      </nav>

      <div className="flex min-w-0 flex-1 flex-col gap-4 p-6">
        <ClearAnswer timeline={timeline} />

        <div
          className="grid min-h-0 flex-1 gap-5 transition-[grid-template-columns] duration-300"
          style={{ gridTemplateColumns: cols.split(' ').map((c) => `minmax(0,${c})`).join(' ') }}
        >
          <div className="flex min-h-0 flex-col gap-5">
            <section className={`card ${handedOff ? 'p-3' : 'p-5'}`}>
              {!handedOff && <h2 className="mb-2 text-lg font-bold text-heading">Queue</h2>}
              {handedOff ? (
                <div
                  className={`animate-slide-in flex items-center gap-3 rounded-md border border-primary/40 bg-tint px-3 py-2 ${
                    agent === 'reviewing' ? 'ring-4 ring-primary/25' : ''
                  }`}
                >
                  <Inbox size={20} className="shrink-0 text-primary" />
                  <p className="min-w-0 flex-1 truncate">
                    <span className="font-bold text-heading">Queue</span>
                    <span className="text-muted"> · {PASSENGER.name} · approval needed</span>
                    {requestedAt !== undefined && <span className="text-muted"> · {fmt(requestedAt)}</span>}
                  </p>
                  <QueueStatus agent={agent} />
                </div>
              ) : (
                <div className="flex items-center gap-3 rounded-md bg-surface px-4 py-5 text-muted">
                  <Inbox size={22} />
                  <span className="text-[17px]">
                    {refunded ? 'No cases need you. This one closed automatically.' : 'No cases need you yet.'}
                  </span>
                </div>
              )}
            </section>
            {handedOff ? (
              <CaseDetail />
            ) : refunded ? (
              <RefundClosed />
            ) : (
              <section className="card flex flex-1 items-center justify-center p-5 text-center text-muted">
                Case detail and AI summary open here when a passenger requests approval.
              </section>
            )}
          </div>

          <section className="card flex min-h-0 flex-col p-5">
            <div className="mb-4">
              <h2 className="text-[22px] font-bold leading-tight text-heading">Shared case timeline</h2>
              <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <p className="text-[16px] text-muted">
                  {PASSENGER.name} · {PASSENGER.confirmation} · {ORIGINAL_FLIGHT.route.join(' → ')}
                </p>
                <span
                key={status}
                className={`animate-fade-in shrink-0 rounded-full px-3 py-1 text-[15px] font-semibold ${
                  status.startsWith('Closed') ? 'bg-ok text-white' : 'bg-tint text-primary-dark'
                }`}
              >
                  {status}
                </span>
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto pr-1">
              <Timeline events={timeline} />
            </div>
            <p className="mt-4 hidden border-t border-divider pt-3 text-[15px] text-muted">
              One record, visible to passenger and agent · Scenario {scenarioId}
            </p>
          </section>
        </div>

        <ConceptTag />
      </div>
    </div>
  )
}

function SideItem({ icon: Icon, label, active, badge }: { icon: typeof Inbox; label: string; active?: boolean; badge?: number }) {
  return (
    <div title={label} className={`flex items-center gap-3 px-5 py-2.5 text-[16px] ${active ? 'border-l-4 border-white bg-white/10 pl-4 font-semibold' : 'text-white/80'}`}>
      <span className="relative">
        <Icon size={18} />
        {!!badge && <span className="absolute -right-1.5 -top-1.5 h-3 w-3 rounded-full border-2 border-slate bg-warn" />}
      </span>
    </div>
  )
}

/** "Clear answer N minutes after cancellation" — computed from the timeline, shown once the passenger has an answer. */
function ClearAnswer({ timeline }: { timeline: TimelineEvent[] }) {
  const canceled = timeline.find((e) => e.kind === 'canceled')
  const answered = timeline.find((e) => e.kind === 'results')
  if (!canceled || !answered) return null
  return (
    <div className="animate-fade-in flex items-center gap-4 rounded-lg border border-primary/30 bg-tint px-5 py-3">
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-primary text-white">
        <Clock3 size={26} />
      </span>
      <div>
        <p className="text-[26px] font-bold leading-tight text-heading">
          {clearAnswerHeadline(canceled.time, answered.time)}
        </p>
        <p className="text-[16px] text-muted">
          Canceled {fmt(canceled.time)} → clear answer {fmt(answered.time)} · same outcome, sooner
        </p>
      </div>
    </div>
  )
}

function QueueStatus({ agent }: { agent: string }) {
  const map: Record<string, [string, string]> = {
    reviewing: ['Needs you', 'bg-warn text-white'],
    approved: ['Approved', 'bg-ok text-white'],
    denied: ['Denied', 'bg-slate text-white'],
  }
  const [text, cls] = map[agent] ?? ['', '']
  return <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[15px] font-bold ${cls}`}>{text}</span>
}

/** Scenario 2 ending on the agent side: closed by the case itself, no agent involved. */
function RefundClosed() {
  return (
    <section className="animate-slide-in card flex flex-1 flex-col justify-center gap-3 p-6">
      <span className="grid h-12 w-12 place-items-center rounded-full bg-ok text-white">
        <CircleDollarSign size={26} />
      </span>
      <p className="text-2xl font-bold text-ink">
        Case closed · ${PASSENGER.ticket.fare} refund started
      </p>
      <p className="text-[17px] leading-relaxed text-muted">
        No eligible flight arrived by the passenger’s deadline, so the case offered a refund. The passenger
        confirmed, and the refund was triggered from the case automatically: no form, no call, no agent time.
      </p>
    </section>
  )
}
