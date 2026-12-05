/**
 * Text builders: chips, explanations, the agent's AI case summary, timeline
 * lines and endings. All built from case data by templates — nothing hard-typed,
 * so editing scenarios.ts updates every sentence.
 */
import {
  AGENT_NAME, AIRPORT_NAMES, REFUND_DAYS,
  type FlightOption, type OriginalFlight, type Passenger, type Ticket,
} from '../data/scenarios'
import type { ClassifiedOption, Constraints, Evaluation, ReasonCode } from './rules'
import { fmt, type Minutes } from './time'

/** A piece of rich text; bold parts are emphasized in the UI. */
export interface Segment {
  text: string
  bold?: boolean
}

export const plain = (segments: Segment[]) => segments.map((s) => s.text).join('')

/** "5 p.m." for whole hours, otherwise "5:30 p.m." */
export function fmtShort(min: Minutes): string {
  return fmt(min).replace(':00 ', ' ')
}

/** "DCA", "DCA or IAD", "DCA, IAD or BWI" */
export function joinOr(items: string[]): string {
  if (items.length <= 1) return items.join('')
  return `${items.slice(0, -1).join(', ')} or ${items[items.length - 1]}`
}

// --- Intake chips -----------------------------------------------------------

export function chipArriveBy(c: Constraints) {
  return `Arrive by ${fmt(c.arriveBy)}`
}
export function chipAirports(c: Constraints) {
  return `From ${joinOr(c.airports)}`
}
export function chipStops(c: Constraints) {
  return c.maxStops === 0 ? 'Nonstop only' : `Up to ${c.maxStops} stop${c.maxStops === 1 ? '' : 's'}`
}

// --- Flights ----------------------------------------------------------------

export function routeLabel(o: FlightOption | OriginalFlight) {
  return o.route.join(' → ')
}

/** "IAD → CLE, 1:20 p.m., arriving 2:45 p.m." */
export function flightLine(o: FlightOption, verb = 'arriving') {
  return `${routeLabel(o)}, ${fmt(o.depart)}, ${verb} ${fmt(o.arrival)}`
}

/** "AA 4419" or, for a connection, "AA 1402 / 5127" */
export function flightNumbersLabel(o: FlightOption) {
  const [first, ...rest] = o.flightNumbers
  const prefix = first.split(' ')[0] + ' '
  return [first, ...rest.map((n) => (n.startsWith(prefix) ? n.slice(prefix.length) : n))].join(' / ')
}

export function stopsLabel(o: FlightOption) {
  if (o.stops === 0) return 'Nonstop'
  const via = o.connection ? ` · ${AIRPORT_NAMES[o.connection.airport]}` : ''
  return `${o.stops} stop${o.stops === 1 ? '' : 's'}${via}`
}

export const LABEL_TEXT = {
  BOOK_NOW: 'Book now',
  NEEDS_APPROVAL: 'Needs agent approval',
  TOO_LATE: 'Arrives too late',
  EXCLUDED: 'Not shown',
} as const

const EXCLUDED_SHORT: Partial<Record<ReasonCode, string>> = {
  OTHER_AIRLINE: 'other airline',
  NO_SEATS: 'no seats',
  TOO_MANY_STOPS: 'too many stops',
  AIRPORT_NOT_ALLOWED: 'airport not covered',
  AIRPORT_NOT_CHOSEN: 'airport not chosen',
}

/** "1 flight on another airline not shown (not covered by your ticket)" */
export function excludedLine(excluded: ClassifiedOption[]): string | null {
  if (excluded.length === 0) return null
  const n = excluded.length
  const s = n === 1 ? '' : 's'
  if (excluded.every((e) => e.code === 'OTHER_AIRLINE'))
    return `${n} flight${s} on another airline not shown (not covered by your ticket)`
  return `${n} flight${s} not shown by your ticket’s rules`
}

// --- "Nothing arrives in time" card -----------------------------------------

export function noneInTimeHeadline(c: Constraints, ticket: Ticket) {
  return `No eligible flight gets you to ${AIRPORT_NAMES[ticket.destinationAirport]} by ${fmt(c.arriveBy)}`
}

/** "Earliest possible arrival: 6:20 p.m. (from Dulles, needs agent approval)." */
export function earliestLine(ev: Evaluation, ticket: Ticket): string | null {
  if (!ev.earliest) return null
  const o = ev.earliest.option
  const approval = o.departureAirport !== ticket.originAirport ? ', needs agent approval' : ''
  return `Earliest possible arrival: ${fmt(o.arrival)} (from ${AIRPORT_NAMES[o.departureAirport]}${approval}).`
}

// --- What you're owed -------------------------------------------------------

export function owedLines(ticket: Ticket): { lead: string; value: string; rest?: string }[] {
  return [
    { lead: 'Full refund if you decline:', value: `$${ticket.fare}`, rest: 'to your original payment method' },
    { lead: 'Hotel and meals:', value: 'not included', rest: '(weather cancellations are outside the airline’s control)' },
    {
      lead: 'Checked bag fee:',
      value: ticket.checkedBagFeePaid > 0 ? `$${ticket.checkedBagFeePaid} refunded` : 'none paid',
    },
  ]
}
export const OWED_FOOTNOTE = `Refunds to a card are issued within ${REFUND_DAYS} business days.`

// --- Agent AI case summary --------------------------------------------------

export interface SummaryInput {
  passenger: Passenger
  original: OriginalFlight
  autoRebook: FlightOption
  constraints: Constraints
  evaluation: Evaluation
  requested: FlightOption
}

export function caseSummary(x: SummaryInput): Segment[] {
  const { passenger, original, autoRebook, constraints: c, evaluation, requested } = x
  const dest = AIRPORT_NAMES[passenger.ticket.destinationAirport]
  const autoLate = autoRebook.arrival > c.arriveBy
  const alternate = requested.departureAirport !== passenger.ticket.originAirport
  const checked = evaluation.shown.length

  return [
    { text: `Passenger must arrive in ${dest} by ${fmt(c.arriveBy)} today for ${passenger.purpose}. ` },
    {
      text:
        `Original ${original.flightNumber} canceled (weather); auto-rebooked to ${autoRebook.flightNumbers[0]}, ` +
        `which lands at ${fmt(autoRebook.arrival)}${autoLate ? ' (too late)' : ''}. `,
    },
    { text: `${passenger.pronoun} requests ` },
    { text: flightLine(requested), bold: true },
    { text: alternate ? ' (alternate airport, within policy). ' : '. ' },
    { text: `Already checked: ${checked} eligible option${checked === 1 ? '' : 's'}. ` },
    { text: 'Decision needed:', bold: true },
    { text: alternate ? ' approve the alternate airport.' : ' approve the change.' },
  ]
}

// --- Shared timeline lines --------------------------------------------------

export const timelineText = {
  canceled: (original: OriginalFlight) => `Flight ${original.flightNumber} canceled (weather)`,
  autoRebooked: (o: FlightOption) => `Auto-rebooked to ${o.flightNumbers[0]}, ${fmt(o.depart)}`,

  /** Passenger: "Need Cleveland by 5 p.m.; Dulles or BWI OK; 1 stop OK" */
  passengerMessage(c: Constraints, ticket: Ticket) {
    const parts = [`Need ${AIRPORT_NAMES[ticket.destinationAirport]} by ${fmtShort(c.arriveBy)}`]
    const alts = c.airports.filter((a) => a !== ticket.originAirport)
    if (alts.length) parts.push(`${joinOr(alts.map((a) => (a === 'BWI' ? 'BWI' : AIRPORT_NAMES[a])))} OK`)
    parts.push(c.maxStops === 0 ? 'nonstop only' : `${c.maxStops} stop${c.maxStops === 1 ? '' : 's'} OK`)
    return parts.join('; ')
  },

  /** "3 eligible options found, 1 excluded (other airline)" or "No eligible flight before 5:00 p.m.; earliest 6:20 p.m." */
  results(ev: Evaluation, c: Constraints) {
    if (ev.inTime.length === 0) {
      const earliest = ev.earliest ? `; earliest ${fmt(ev.earliest.option.arrival)}` : ''
      return `No eligible flight before ${fmt(c.arriveBy)}${earliest}`
    }
    const n = ev.shown.length
    let line = `${n} eligible option${n === 1 ? '' : 's'} found`
    if (ev.excluded.length) {
      const reasons = [...new Set(ev.excluded.map((e) => EXCLUDED_SHORT[e.code] ?? 'rules'))]
      line += `, ${ev.excluded.length} excluded (${reasons.join(', ')})`
    }
    return line
  },

  approvalRequested: (o: FlightOption) => `Approval requested: ${routeLabel(o)} ${fmt(o.depart)}`,
  approved: () => `Approved by agent ${AGENT_NAME}`,
  denied: () => `Denied by agent ${AGENT_NAME}`,
  confirmed: () => 'Passenger confirmed · case closed (rebooked)',
  declined: () => 'Passenger declined travel',
  refunded: (ticket: Ticket) => `$${ticket.fare} refund started automatically · case closed (refunded)`,
}

/** "Clear answer 12 minutes after cancellation" */
export function clearAnswerHeadline(canceledAt: Minutes, answeredAt: Minutes) {
  const n = Math.max(0, answeredAt - canceledAt)
  return `Clear answer ${n} minute${n === 1 ? '' : 's'} after cancellation`
}

// --- Endings ----------------------------------------------------------------

export const endingText = {
  approvalSent: 'Sent to an agent with your case. You won’t need to explain anything again.',
  approvalWaiting: 'Agent reviewing… usually under 2 minutes',
  approvedPrompt: 'Approved. Confirm your new flight?',
  rebooked: (o: FlightOption) => `You’re rebooked: ${flightLine(o, 'arrives')}`,
  refundConfirm: (ticket: Ticket) => `Cancel your trip and get $${ticket.fare} back? This can’t be undone.`,
  refundStarted: (ticket: Ticket) =>
    `Your $${ticket.fare} refund has started. It goes back to your original card within ${REFUND_DAYS} business days.`,
}
