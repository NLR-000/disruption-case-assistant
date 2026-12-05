import { ArrowUp } from 'lucide-react'
import { useDemo, useDemoDispatch } from '../../state/store'

export function Composer() {
  const { draft, typing } = useDemo()
  const dispatch = useDemoDispatch()
  const ready = draft.trim().length > 0 && !typing

  return (
    <div className="shrink-0 border-t border-divider bg-white p-3">
      <div className="flex items-end gap-2">
        <textarea
          value={draft}
          rows={3}
          placeholder="Tell us what matters (when you need to arrive, airports, stops)…"
          onChange={(e) => dispatch({ type: 'SET_DRAFT', text: e.target.value })}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              dispatch({ type: 'SEND' })
            }
          }}
          className="input min-h-0 flex-1 resize-none text-[15px] leading-snug"
        />
        <button
          type="button"
          aria-label="Send"
          disabled={!draft.trim()}
          onClick={() => dispatch({ type: 'SEND' })}
          className={`grid h-11 w-11 shrink-0 place-items-center rounded-full bg-primary text-white transition hover:bg-primary-dark disabled:bg-divider ${
            ready ? 'ring-4 ring-primary/25' : ''
          }`}
        >
          <ArrowUp size={22} strokeWidth={2.5} />
        </button>
      </div>
    </div>
  )
}
