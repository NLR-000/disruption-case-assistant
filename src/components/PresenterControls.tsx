import { useEffect } from 'react'
import { useDemo, useDemoDispatch, type Action } from '../state/store'
import { liveAvailable } from '../logic/liveIntake'
import { toggleFullscreen } from '../state/useShortcuts'

interface Ctl {
  label: string
  keyHint?: string
  action: Action | 'fullscreen'
  active?: boolean
}

export function PresenterControls() {
  const { controlsVisible, scenarioId, flash, liveAI } = useDemo()
  const dispatch = useDemoDispatch()

  useEffect(() => {
    if (!flash) return
    const id = window.setTimeout(() => dispatch({ type: 'CLEAR_FLASH' }), 1600)
    return () => window.clearTimeout(id)
  }, [flash, dispatch])

  if (!controlsVisible) return null

  const groups: Ctl[][] = [
    [
      { label: 'Scenario 1', keyHint: '1', action: { type: 'LOAD_SCENARIO', scenarioId: 1 }, active: scenarioId === 1 },
      { label: 'Scenario 2', keyHint: '2', action: { type: 'LOAD_SCENARIO', scenarioId: 2 }, active: scenarioId === 2 },
      { label: 'Reset', keyHint: 'R', action: { type: 'RESET' } },
    ],
    [
      { label: '→ Options S1', action: { type: 'JUMP_TO_OPTIONS', scenarioId: 1 } },
      { label: '→ Options S2', action: { type: 'JUMP_TO_OPTIONS', scenarioId: 2 } },
    ],
    [
      { label: 'Type', keyHint: 'T', action: { type: 'AUTO_TYPE' } },
      { label: 'Approve', keyHint: 'A', action: { type: 'AGENT_APPROVE' } },
      { label: 'Fullscreen', keyHint: 'F', action: 'fullscreen' },
      { label: 'Hide', keyHint: 'H', action: { type: 'TOGGLE_CONTROLS' } },
    ],
  ]
  // Optional Live AI: only offered when running locally with the proxy (npm run live)
  if (liveAvailable()) groups.splice(2, 0, [{ label: liveAI ? 'Live AI: on' : 'Live AI: off', action: { type: 'TOGGLE_LIVE_AI' }, active: liveAI }])

  return (
    <div className="flex items-center gap-2 text-[13px]" aria-label="Presenter controls">
      {flash && (
        <span key={flash} className="animate-fade-in rounded bg-white/90 px-2 py-1 font-semibold text-primary-dark">
          {flash}
        </span>
      )}
      {groups.map((g, i) => (
        <div key={i} className="flex overflow-hidden rounded-md border border-white/25 bg-white/10">
          {g.map((c) => (
            <button
              key={c.label}
              type="button"
              // keep focus off buttons so Space/Enter don't re-trigger them
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => (c.action === 'fullscreen' ? toggleFullscreen() : dispatch(c.action))}
              className={`flex items-center gap-1.5 border-r border-white/20 px-2.5 py-1 text-white last:border-r-0 hover:bg-white/20 ${
                c.active ? 'bg-white/25 font-bold' : ''
              }`}
            >
              {c.label}
              {c.keyHint && (
                <kbd className="rounded bg-white/20 px-1 font-mono text-[11px] leading-4">{c.keyHint}</kbd>
              )}
            </button>
          ))}
        </div>
      ))}
    </div>
  )
}
