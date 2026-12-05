import { Receipt } from 'lucide-react'
import { PASSENGER } from '../../data/scenarios'
import { OWED_FOOTNOTE, owedLines } from '../../logic/text'

export function OwedCard() {
  return (
    <section className="card p-3">
      <h3 className="mb-2 flex items-center gap-2 text-lg font-bold text-heading">
        <Receipt size={19} /> What you’re owed
      </h3>
      <ul className="flex flex-col gap-1.5 text-[15px] leading-snug">
        {owedLines(PASSENGER.ticket).map((l) => (
          <li key={l.lead}>
            <span className="text-muted">{l.lead}</span> <strong className="text-ink">{l.value}</strong>
            {l.rest && <span className="text-muted"> {l.rest}</span>}
          </li>
        ))}
      </ul>
      <p className="mt-2 border-t border-divider pt-2 text-[15px] text-muted">{OWED_FOOTNOTE}</p>
    </section>
  )
}
