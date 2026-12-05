/**
 * Optional "Live AI" intake. Only used when the presenter turns the toggle on
 * while running locally with the proxy (npm run live). Any error, or no answer
 * within 3 seconds, returns null and the scripted parser is used instead.
 * The AI only interprets words; rules.ts still decides every label.
 */
import type { AirportCode, Ticket } from '../data/scenarios'
import type { Constraints } from './rules'

export interface LiveConstraints {
  arriveBy: number | null
  airports: AirportCode[] | null
  maxStops: number | null
}

export const LIVE_TIMEOUT_MS = 3000
const ORDER: AirportCode[] = ['DCA', 'IAD', 'BWI']

/** Live AI is offered only on a local server (never on the web link or the offline file). */
export function liveAvailable(): boolean {
  return location.protocol.startsWith('http') && ['localhost', '127.0.0.1'].includes(location.hostname)
}

export async function fetchLiveConstraints(message: string, timeoutMs = LIVE_TIMEOUT_MS): Promise<LiveConstraints | null> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch('/api/intake', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ message }),
      signal: ctrl.signal,
    })
    if (!res.ok) return null
    const data = (await res.json()) as { constraints?: LiveConstraints }
    return data.constraints ?? null
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

/** Use each field Claude understood; fall back to the scripted parse for the rest. Origin airport always included. */
export function mergeLive(live: LiveConstraints, scripted: Constraints, ticket: Ticket): Constraints {
  const valid = (a: string): a is AirportCode => (ORDER as string[]).includes(a)
  const airports = live.airports?.filter(valid)
  const chosen = airports && airports.length ? new Set<AirportCode>([ticket.originAirport, ...airports]) : null
  return {
    arriveBy:
      typeof live.arriveBy === 'number' && live.arriveBy >= 0 && live.arriveBy < 24 * 60 ? live.arriveBy : scripted.arriveBy,
    airports: chosen ? ORDER.filter((a) => chosen.has(a)) : scripted.airports,
    maxStops:
      typeof live.maxStops === 'number' && Number.isInteger(live.maxStops) && live.maxStops >= 0 && live.maxStops <= 2
        ? live.maxStops
        : scripted.maxStops,
  }
}
