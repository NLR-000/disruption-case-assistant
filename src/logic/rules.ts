/**
 * American's rebooking rules — plain, deterministic code. NOT AI.
 * The AI only interprets the passenger's words (intake) and phrases text;
 * every eligibility label shown to the passenger comes from classify() below.
 */
import { AIRPORT_NAMES, type AirportCode, type FlightOption, type Ticket } from '../data/scenarios'
import { fmt, type Minutes } from './time'

export interface Constraints {
  /** Latest acceptable arrival at the destination. */
  arriveBy: Minutes
  /** Departure airports the passenger will accept. */
  airports: AirportCode[]
  /** Maximum number of stops the passenger will accept. */
  maxStops: number
}

export type Label = 'BOOK_NOW' | 'NEEDS_APPROVAL' | 'TOO_LATE' | 'EXCLUDED'

/** Machine-readable reason, used for summaries like "1 excluded (other airline)". */
export type ReasonCode =
  | 'OTHER_AIRLINE'
  | 'NO_SEATS'
  | 'TOO_MANY_STOPS'
  | 'AIRPORT_NOT_ALLOWED'
  | 'AIRPORT_NOT_CHOSEN'
  | 'ARRIVES_TOO_LATE'
  | 'ALTERNATE_AIRPORT'
  | 'SAME_AIRPORT'

export interface Classification {
  label: Label
  code: ReasonCode
  reason: string
}

export interface ClassifiedOption extends Classification {
  option: FlightOption
}

/** Airports this ticket may leave from at all (origin + Washington-area alternates). */
export function ticketAirports(ticket: Ticket): AirportCode[] {
  return [ticket.originAirport, ...ticket.alternateAirports]
}

export function classify(option: FlightOption, c: Constraints, ticket: Ticket): Classification {
  if (option.operatedBy !== 'American')
    return { label: 'EXCLUDED', code: 'OTHER_AIRLINE', reason: 'Not covered by your ticket (other airline).' }

  if (option.seats <= 0)
    return { label: 'EXCLUDED', code: 'NO_SEATS', reason: 'No seats available.' }

  if (!ticketAirports(ticket).includes(option.departureAirport))
    return { label: 'EXCLUDED', code: 'AIRPORT_NOT_ALLOWED', reason: 'Leaves from an airport your ticket doesn’t cover.' }

  if (option.stops > c.maxStops)
    return { label: 'EXCLUDED', code: 'TOO_MANY_STOPS', reason: 'More stops than you said you’d accept.' }

  if (!c.airports.includes(option.departureAirport))
    return { label: 'EXCLUDED', code: 'AIRPORT_NOT_CHOSEN', reason: 'Leaves from an airport you didn’t choose.' }

  if (option.arrival > c.arriveBy)
    return {
      label: 'TOO_LATE',
      code: 'ARRIVES_TOO_LATE',
      reason: `Lands at ${fmt(option.arrival)}, after your ${fmt(c.arriveBy)} deadline.`,
    }

  if (option.departureAirport !== ticket.originAirport)
    return {
      label: 'NEEDS_APPROVAL',
      code: 'ALTERNATE_AIRPORT',
      reason: `Leaves from ${AIRPORT_NAMES[option.departureAirport]}, a different airport than your ticket. American’s rules allow it with agent sign-off.`,
    }

  return { label: 'BOOK_NOW', code: 'SAME_AIRPORT', reason: 'Same airport, seats available, and your ticket allows this change.' }
}

/** Would this option need agent sign-off regardless of the deadline? */
export function needsApproval(option: FlightOption, ticket: Ticket): boolean {
  return option.departureAirport !== ticket.originAirport
}

export interface Evaluation {
  /** Options shown to the passenger, sorted: in-time by arrival, then too-late by arrival. */
  shown: ClassifiedOption[]
  /** Options hidden by the rules (other airline, no seats, ...). */
  excluded: ClassifiedOption[]
  /** Shown options that arrive in time (Book now or Needs approval). */
  inTime: ClassifiedOption[]
  /** Earliest-arriving shown option, in time or not. */
  earliest: ClassifiedOption | null
}

const isInTime = (r: ClassifiedOption) => r.label === 'BOOK_NOW' || r.label === 'NEEDS_APPROVAL'

export function evaluate(options: FlightOption[], c: Constraints, ticket: Ticket): Evaluation {
  const all = options.map((option) => ({ option, ...classify(option, c, ticket) }))
  const byArrival = (a: ClassifiedOption, b: ClassifiedOption) => a.option.arrival - b.option.arrival
  const inTime = all.filter(isInTime).sort(byArrival)
  const tooLate = all.filter((r) => r.label === 'TOO_LATE').sort(byArrival)
  const shown = [...inTime, ...tooLate]
  const earliest = [...shown].sort(byArrival)[0] ?? null
  return { shown, excluded: all.filter((r) => r.label === 'EXCLUDED'), inTime, earliest }
}
