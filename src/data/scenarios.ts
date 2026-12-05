/**
 * ALL demo data lives here. Edit flights, times and the passenger freely.
 * Times are written as plain strings like "4:52 p.m." and converted with t().
 * Everything is illustrative — not real American Airlines data.
 */
import { t, type Minutes } from '../logic/time'
import type { Constraints } from '../logic/rules'

export type AirportCode = 'DCA' | 'IAD' | 'BWI' | 'CLT' | 'CLE'

export const AIRPORT_NAMES: Record<AirportCode, string> = {
  DCA: 'Reagan National',
  IAD: 'Dulles',
  BWI: 'Baltimore/Washington',
  CLT: 'Charlotte',
  CLE: 'Cleveland',
}

export interface Ticket {
  originAirport: AirportCode
  destinationAirport: AirportCode
  /** Airports the rules allow as an alternate origin (with agent sign-off). */
  alternateAirports: AirportCode[]
  cabin: string
  tripType: string
  fare: number
  checkedBagFeePaid: number
}

export interface Passenger {
  name: string
  confirmation: string
  why: string
  /** Used in the agent's AI summary: "...by 5:00 p.m. today for a client meeting." */
  purpose: string
  /** Pronoun used in the agent summary ("She requests ..."). */
  pronoun: string
  ticket: Ticket
}

export interface FlightOption {
  id: string
  flightNumbers: string[]
  route: AirportCode[]
  departureAirport: AirportCode
  depart: Minutes
  connection?: { airport: AirportCode; time: Minutes }
  arrival: Minutes
  stops: number
  seats: number
  operatedBy: 'American' | 'Other airline'
}

export interface OriginalFlight {
  flightNumber: string
  route: AirportCode[]
  depart: Minutes
  arrival: Minutes
}

/** Clock times used when timeline events are stamped during the demo. */
export interface ScenarioClock {
  canceled: Minutes
  passengerMessage: Minutes
  answer: Minutes
  approvalRequested: Minutes
  approved: Minutes
  confirmed: Minutes
  declined: Minutes
  refunded: Minutes
}

export interface Scenario {
  id: 1 | 2
  name: string
  storyNote: string
  options: FlightOption[]
  clock: ScenarioClock
}

// ---------------------------------------------------------------------------

export const PASSENGER: Passenger = {
  name: 'Maya Chen',
  confirmation: 'QX7R4T',
  why: 'Presenting to a client in Cleveland at 6:00 p.m.',
  purpose: 'a client meeting',
  pronoun: 'She',
  ticket: {
    originAirport: 'DCA',
    destinationAirport: 'CLE',
    alternateAirports: ['IAD', 'BWI'],
    cabin: 'Main Cabin',
    tripType: 'One-way',
    fare: 312,
    checkedBagFeePaid: 0,
  },
}

export const ORIGINAL_FLIGHT: OriginalFlight = {
  flightNumber: 'AA 1873',
  route: ['DCA', 'CLE'],
  depart: t('7:00 a.m.'),
  arrival: t('8:35 a.m.'),
}

export const AUTO_REBOOK: FlightOption = {
  id: 'opt3',
  flightNumbers: ['AA 2210'],
  route: ['DCA', 'CLE'],
  departureAirport: 'DCA',
  depart: t('6:40 p.m.'),
  arrival: t('8:05 p.m.'),
  stops: 0,
  seats: 12,
  operatedBy: 'American',
}

export const NOTIFICATION = {
  time: t('5:30 a.m.'),
  text: 'AA 1873 to Cleveland is canceled due to weather. We’ve rebooked you on AA 2210 at 6:40 p.m. Tap to view your case.',
}

export const CASE_BANNER =
  'Doesn’t work for you? Tell us what matters and we’ll check every option your ticket allows.'

export const DEMO_SENTENCE =
  'I need to be in Cleveland by 5 p.m. today. I can leave from Dulles or BWI. One stop is fine.'

/**
 * What the scripted "AI" understands from the demo sentence. Also the fallback
 * for anything the intake parser can't read.
 */
export const SCRIPTED_CONSTRAINTS: Constraints = {
  arriveBy: t('5:00 p.m.'),
  airports: ['DCA', 'IAD', 'BWI'],
  maxStops: 1,
}

export const AGENT_NAME = 'J. Ortiz'

export const BOARDING_PASS = { seat: '14C', group: '5' }

export const REFUND_DAYS = 7

// --- Scenario 1: options available ----------------------------------------

export const SCENARIO_1: Scenario = {
  id: 1,
  name: 'Options available',
  storyNote: 'Main demo: an alternate-airport flight needs agent approval.',
  options: [
    {
      id: 'opt1',
      flightNumbers: ['AA 1402', 'AA 5127'],
      route: ['DCA', 'CLT', 'CLE'],
      departureAirport: 'DCA',
      depart: t('12:15 p.m.'),
      connection: { airport: 'CLT', time: t('3:10 p.m.') },
      arrival: t('4:52 p.m.'),
      stops: 1,
      seats: 4,
      operatedBy: 'American',
    },
    {
      id: 'opt2',
      flightNumbers: ['AA 4419'],
      route: ['IAD', 'CLE'],
      departureAirport: 'IAD',
      depart: t('1:20 p.m.'),
      arrival: t('2:45 p.m.'),
      stops: 0,
      seats: 9,
      operatedBy: 'American',
    },
    AUTO_REBOOK,
    {
      id: 'opt4',
      flightNumbers: ['Partner 318'],
      route: ['DCA', 'CLE'],
      departureAirport: 'DCA',
      depart: t('10:05 a.m.'),
      arrival: t('11:30 a.m.'),
      stops: 0,
      seats: 6,
      operatedBy: 'Other airline',
    },
  ],
  clock: {
    canceled: t('5:30 a.m.'),
    passengerMessage: t('5:42 a.m.'),
    answer: t('5:42 a.m.'),
    approvalRequested: t('5:44 a.m.'),
    approved: t('5:45 a.m.'),
    confirmed: t('5:45 a.m.'),
    declined: t('5:43 a.m.'),
    refunded: t('5:43 a.m.'),
  },
}

// --- Scenario 2: nothing arrives in time -----------------------------------

export const SCENARIO_2: Scenario = {
  id: 2,
  name: 'Nothing arrives in time',
  storyNote: 'Storm spread to Charlotte; every option lands after 5:00 p.m.',
  options: [
    {
      id: 'opt1',
      flightNumbers: ['AA 1418', 'AA 5133'],
      route: ['DCA', 'CLT', 'CLE'],
      departureAirport: 'DCA',
      depart: t('2:30 p.m.'),
      connection: { airport: 'CLT', time: t('5:40 p.m.') },
      arrival: t('7:15 p.m.'),
      stops: 1,
      seats: 4,
      operatedBy: 'American',
    },
    {
      id: 'opt2',
      flightNumbers: ['AA 4427'],
      route: ['IAD', 'CLE'],
      departureAirport: 'IAD',
      depart: t('4:55 p.m.'),
      arrival: t('6:20 p.m.'),
      stops: 0,
      seats: 9,
      operatedBy: 'American',
    },
    AUTO_REBOOK,
  ],
  clock: SCENARIO_1.clock,
}

export const SCENARIOS: Record<1 | 2, Scenario> = { 1: SCENARIO_1, 2: SCENARIO_2 }
