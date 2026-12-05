/**
 * Scripted "AI" intake: a small, deterministic parser that turns the
 * passenger's plain English into Constraints. It handles the demo sentence
 * and simple variations. Anything it can't read falls back to the scripted
 * constraints, field by field. The ticket's origin airport is always included.
 */
import { SCRIPTED_CONSTRAINTS, type AirportCode, type Ticket } from '../data/scenarios'
import type { Constraints } from './rules'
import type { Minutes } from './time'

export interface IntakeResult {
  constraints: Constraints
  /** Which fields were read from the text (true) vs. taken from the fallback (false). */
  parsed: { arriveBy: boolean; airports: boolean; maxStops: boolean }
}

const AIRPORT_WORDS: [RegExp, AirportCode][] = [
  [/\b(reagan|national|dca)\b/i, 'DCA'],
  [/\b(dulles|iad)\b/i, 'IAD'],
  [/\b(bwi|baltimore)\b/i, 'BWI'],
]

const AIRPORT_ORDER: AirportCode[] = ['DCA', 'IAD', 'BWI']

const NUMBER_WORDS: Record<string, number> = { one: 1, a: 1, single: 1, two: 2, '1': 1, '2': 2 }

/**
 * Times: "by 5", "by 5pm", "by 5 p.m.", "by 5:30 pm", "before 17:00", "no later than 4", "by noon".
 * A bare hour with no a.m./p.m. under 8 is read as p.m. ("by 5" → 5:00 p.m.); 8–11 as a.m.
 */
export function parseArriveBy(text: string): Minutes | null {
  const s = text.toLowerCase()
  if (/\b(by|before|until|no later than)\s+noon\b/.test(s)) return 12 * 60

  const m = s.match(/\b(?:by|before|until|no later than)\s+(\d{1,2})(?::(\d{2}))?\s*(a\.?\s?m\.?|p\.?\s?m\.?)?(?![\d:])/)
  if (!m) return null
  let h = Number(m[1])
  const min = m[2] ? Number(m[2]) : 0
  if (h > 23 || min > 59) return null
  const meridiem = m[3]?.[0] as 'a' | 'p' | undefined

  if (meridiem) {
    if (h < 1 || h > 12) return null
    h = h % 12 + (meridiem === 'p' ? 12 : 0)
  } else if (h >= 1 && h < 8) {
    h += 12 // "by 5" → 5 p.m.
  }
  return h * 60 + min
}

export function parseAirports(text: string, ticket: Ticket): AirportCode[] | null {
  const found = AIRPORT_WORDS.filter(([re]) => re.test(text)).map(([, code]) => code)
  if (found.length === 0) return null
  const set = new Set<AirportCode>([ticket.originAirport, ...found])
  return AIRPORT_ORDER.filter((a) => set.has(a))
}

export function parseMaxStops(text: string): number | null {
  const s = text.toLowerCase()
  const n = s.match(/\b(one|a single|a|two|1|2)[\s-]+(?:stop|stops|connection|connections|layover|layovers)\b/)
  if (n) return NUMBER_WORDS[n[1].replace('a single', 'single')]
  if (/\b(non-?stop|direct)\b|\bno (?:stops|connections|layovers)\b/.test(s)) return 0
  return null
}

export function parseIntake(text: string, ticket: Ticket, fallback: Constraints = SCRIPTED_CONSTRAINTS): IntakeResult {
  const arriveBy = parseArriveBy(text)
  const airports = parseAirports(text, ticket)
  const maxStops = parseMaxStops(text)

  const fallbackAirports = fallback.airports.includes(ticket.originAirport)
    ? fallback.airports
    : [ticket.originAirport, ...fallback.airports]

  return {
    constraints: {
      arriveBy: arriveBy ?? fallback.arriveBy,
      airports: airports ?? fallbackAirports,
      maxStops: maxStops ?? fallback.maxStops,
    },
    parsed: { arriveBy: arriveBy !== null, airports: airports !== null, maxStops: maxStops !== null },
  }
}
