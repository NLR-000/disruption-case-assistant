import { useEffect } from 'react'
import { useDemoDispatch, type Action } from './store'

export function toggleFullscreen() {
  if (document.fullscreenElement) void document.exitFullscreen()
  else void document.documentElement.requestFullscreen?.().catch(() => {})
}

const KEYMAP: Record<string, Action | 'fullscreen'> = {
  '1': { type: 'LOAD_SCENARIO', scenarioId: 1 },
  '2': { type: 'LOAD_SCENARIO', scenarioId: 2 },
  r: { type: 'RESET' },
  t: { type: 'AUTO_TYPE' },
  a: { type: 'AGENT_APPROVE' },
  h: { type: 'TOGGLE_CONTROLS' },
  f: 'fullscreen',
}

function isEditable(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false
  return el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName)
}

/** Global presenter shortcuts. Ignored while the user is typing in a field. */
export function useShortcuts() {
  const dispatch = useDemoDispatch()
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return
      if (isEditable(e.target)) return
      if (e.key === 'Enter') {
        // Enter sends the passenger's message (unless a button has focus).
        if (e.target instanceof HTMLButtonElement) return
        e.preventDefault()
        dispatch({ type: 'SEND' })
        return
      }
      const action = KEYMAP[e.key.toLowerCase()]
      if (!action) return
      e.preventDefault()
      if (action === 'fullscreen') toggleFullscreen()
      else dispatch(action)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [dispatch])
}
