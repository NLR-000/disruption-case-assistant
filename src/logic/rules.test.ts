import { describe, expect, it } from 'vitest'
import { PASSENGER, SCENARIO_1, SCENARIO_2, SCRIPTED_CONSTRAINTS, type FlightOption } from '../data/scenarios'
import { classify, evaluate, type Constraints } from './rules'
import { t } from './time'

const ticket = PASSENGER.ticket
const c = SCRIPTED_CONSTRAINTS
const byId = (opts: FlightOption[], id: string) => opts.find((o) => o.id === id)!
const labels = (opts: FlightOption[], cons: Constraints = c) =>
  Object.fromEntries(opts.map((o) => [o.id, classify(o, cons, ticket).label]))

describe('Scenario 1: options available', () => {
  const opts = SCENARIO_1.options

  it('labels every option as the brief expects', () => {
    expect(labels(opts)).toEqual({ opt1: 'BOOK_NOW', opt2: 'NEEDS_APPROVAL', opt3: 'TOO_LATE', opt4: 'EXCLUDED' })
  })

  it('gives the expected reasons', () => {
    expect(classify(byId(opts, 'opt2'), c, ticket).reason).toBe(
      'Leaves from Dulles, a different airport than your ticket. American’s rules allow it with agent sign-off.',
    )
    expect(classify(byId(opts, 'opt1'), c, ticket).reason).toBe(
      'Same airport, seats available, and your ticket allows this change.',
    )
    expect(classify(byId(opts, 'opt3'), c, ticket).reason).toBe('Lands at 8:05 p.m., after your 5:00 p.m. deadline.')
    expect(classify(byId(opts, 'opt4'), c, ticket)).toMatchObject({ code: 'OTHER_AIRLINE' })
  })

  it('sorts in-time options by arrival, then too-late, and hides excluded', () => {
    const ev = evaluate(opts, c, ticket)
    expect(ev.shown.map((r) => r.option.id)).toEqual(['opt2', 'opt1', 'opt3'])
    expect(ev.excluded.map((r) => r.option.id)).toEqual(['opt4'])
    expect(ev.inTime).toHaveLength(2)
    expect(ev.earliest?.option.id).toBe('opt2')
  })

  it('re-labels when the passenger edits the deadline to 3:00 p.m.', () => {
    expect(labels(opts, { ...c, arriveBy: t('3:00 p.m.') })).toEqual({
      opt1: 'TOO_LATE', opt2: 'NEEDS_APPROVAL', opt3: 'TOO_LATE', opt4: 'EXCLUDED',
    })
  })

  it('excludes the connection when the passenger asks for nonstop only', () => {
    expect(labels(opts, { ...c, maxStops: 0 }).opt1).toBe('EXCLUDED')
  })

  it('excludes Dulles when the passenger removes it', () => {
    expect(labels(opts, { ...c, airports: ['DCA', 'BWI'] }).opt2).toBe('EXCLUDED')
  })
})

describe('Scenario 2: nothing arrives in time', () => {
  const opts = SCENARIO_2.options

  it('labels every option too late', () => {
    expect(labels(opts)).toEqual({ opt1: 'TOO_LATE', opt2: 'TOO_LATE', opt3: 'TOO_LATE' })
  })

  it('has no in-time option and reports the earliest arrival (Dulles, 6:20 p.m.)', () => {
    const ev = evaluate(opts, c, ticket)
    expect(ev.inTime).toHaveLength(0)
    expect(ev.excluded).toHaveLength(0)
    expect(ev.shown.map((r) => r.option.id)).toEqual(['opt2', 'opt1', 'opt3'])
    expect(ev.earliest?.option.arrival).toBe(t('6:20 p.m.'))
  })

  it('a later deadline makes options eligible again', () => {
    expect(labels(opts, { ...c, arriveBy: t('7:30 p.m.') })).toEqual({
      opt1: 'BOOK_NOW', opt2: 'NEEDS_APPROVAL', opt3: 'TOO_LATE',
    })
  })
})

describe('rule guards', () => {
  const base = byId(SCENARIO_1.options, 'opt1')

  it('excludes a flight with no seats', () => {
    expect(classify({ ...base, seats: 0 }, c, ticket).code).toBe('NO_SEATS')
  })

  it('excludes an airport the ticket does not cover, even if the passenger chose it', () => {
    const charlotte = { ...base, departureAirport: 'CLT' as const }
    expect(classify(charlotte, { ...c, airports: [...c.airports, 'CLT'] }, ticket).code).toBe('AIRPORT_NOT_ALLOWED')
  })

  it('arriving exactly at the deadline is in time', () => {
    expect(classify(base, { ...c, arriveBy: base.arrival }, ticket).label).toBe('BOOK_NOW')
  })
})
