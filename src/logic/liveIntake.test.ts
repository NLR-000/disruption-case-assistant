import { describe, expect, it } from 'vitest'
import { PASSENGER, SCRIPTED_CONSTRAINTS } from '../data/scenarios'
import { mergeLive } from './liveIntake'

const ticket = PASSENGER.ticket

describe('mergeLive', () => {
  it('uses what Claude understood and always includes the origin airport', () => {
    expect(mergeLive({ arriveBy: 15 * 60, airports: ['IAD'], maxStops: 0 }, SCRIPTED_CONSTRAINTS, ticket)).toEqual({
      arriveBy: 900, airports: ['DCA', 'IAD'], maxStops: 0,
    })
  })

  it('falls back to the scripted value for each missing or invalid field', () => {
    const bad = { arriveBy: 9999, airports: [] as never[], maxStops: 7 }
    expect(mergeLive(bad, SCRIPTED_CONSTRAINTS, ticket)).toEqual(SCRIPTED_CONSTRAINTS)
    expect(mergeLive({ arriveBy: null, airports: null, maxStops: null }, SCRIPTED_CONSTRAINTS, ticket)).toEqual(SCRIPTED_CONSTRAINTS)
  })
})
