import { describe, expect, it } from 'vitest'
import { DEMO_SENTENCE, PASSENGER, SCRIPTED_CONSTRAINTS } from '../data/scenarios'
import { parseAirports, parseArriveBy, parseIntake, parseMaxStops } from './intake'
import { t } from './time'

const ticket = PASSENGER.ticket

describe('intake parser', () => {
  it('reads the demo sentence exactly', () => {
    const r = parseIntake(DEMO_SENTENCE, ticket)
    expect(r.constraints).toEqual({ arriveBy: t('5:00 p.m.'), airports: ['DCA', 'IAD', 'BWI'], maxStops: 1 })
    expect(r.parsed).toEqual({ arriveBy: true, airports: true, maxStops: true })
  })

  it.each([
    ['by 5', '5:00 p.m.'],
    ['by 5pm', '5:00 p.m.'],
    ['by 5 p.m. today', '5:00 p.m.'],
    ['by 4:30 PM', '4:30 p.m.'],
    ['before 17:00', '5:00 p.m.'],
    ['before 15:00 please', '3:00 p.m.'],
    ['no later than 3', '3:00 p.m.'],
    ['by 10 am', '10:00 a.m.'],
    ['by noon', '12:00 p.m.'],
  ])('time: "%s" → %s', (text, expected) => {
    expect(parseArriveBy(text)).toBe(t(expected))
  })

  it.each([
    ['I can leave from Dulles', ['DCA', 'IAD']],
    ['Baltimore works', ['DCA', 'BWI']],
    ['Reagan or BWI', ['DCA', 'BWI']],
    ['National, IAD or bwi', ['DCA', 'IAD', 'BWI']],
  ])('airports: "%s"', (text, expected) => {
    expect(parseAirports(text, ticket)).toEqual(expected)
  })

  it('does not confuse "international" with National', () => {
    expect(parseAirports('any international hub', ticket)).toBeNull()
  })

  it.each([
    ['One stop is fine', 1],
    ['1 stop ok', 1],
    ['a single connection', 1],
    ['two stops is fine', 2],
    ['nonstop only', 0],
    ['non-stop please', 0],
    ['direct flights', 0],
    ['no connections', 0],
  ])('stops: "%s" → %i', (text, expected) => {
    expect(parseMaxStops(text)).toBe(expected)
  })

  it('falls back to the scripted constraints for anything it cannot read', () => {
    const r = parseIntake('please help, I really need to get there', ticket)
    expect(r.constraints).toEqual(SCRIPTED_CONSTRAINTS)
    expect(r.parsed).toEqual({ arriveBy: false, airports: false, maxStops: false })
  })

  it('falls back field by field and always includes the origin airport', () => {
    const r = parseIntake('Nonstop from Dulles by 3pm', ticket)
    expect(r.constraints).toEqual({ arriveBy: t('3:00 p.m.'), airports: ['DCA', 'IAD'], maxStops: 0 })
  })
})
