import { describe, expect, it } from 'vitest'
import {
  AUTO_REBOOK, ORIGINAL_FLIGHT, PASSENGER, SCENARIO_1, SCENARIO_2, SCRIPTED_CONSTRAINTS,
} from '../data/scenarios'
import { evaluate } from './rules'
import {
  caseSummary, chipAirports, chipArriveBy, chipStops, clearAnswerHeadline, earliestLine,
  endingText, excludedLine, noneInTimeHeadline, plain, timelineText,
} from './text'

const ticket = PASSENGER.ticket
const c = SCRIPTED_CONSTRAINTS
const ev1 = evaluate(SCENARIO_1.options, c, ticket)
const ev2 = evaluate(SCENARIO_2.options, c, ticket)

describe('text builders', () => {
  it('chips', () => {
    expect([chipArriveBy(c), chipAirports(c), chipStops(c)]).toEqual([
      'Arrive by 5:00 p.m.', 'From DCA, IAD or BWI', 'Up to 1 stop',
    ])
    expect(chipStops({ ...c, maxStops: 0 })).toBe('Nonstop only')
  })

  it('AI case summary matches the brief', () => {
    const requested = SCENARIO_1.options.find((o) => o.id === 'opt2')!
    const s = caseSummary({
      passenger: PASSENGER, original: ORIGINAL_FLIGHT, autoRebook: AUTO_REBOOK,
      constraints: c, evaluation: ev1, requested,
    })
    expect(plain(s)).toBe(
      'Passenger must arrive in Cleveland by 5:00 p.m. today for a client meeting. ' +
        'Original AA 1873 canceled (weather); auto-rebooked to AA 2210, which lands at 8:05 p.m. (too late). ' +
        'She requests IAD → CLE, 1:20 p.m., arriving 2:45 p.m. (alternate airport, within policy). ' +
        'Already checked: 3 eligible options. Decision needed: approve the alternate airport.',
    )
    expect(s.filter((x) => x.bold).map((x) => x.text)).toEqual([
      'IAD → CLE, 1:20 p.m., arriving 2:45 p.m.', 'Decision needed:',
    ])
  })

  it('timeline lines for scenario 1', () => {
    expect(timelineText.canceled(ORIGINAL_FLIGHT)).toBe('Flight AA 1873 canceled (weather)')
    expect(timelineText.autoRebooked(AUTO_REBOOK)).toBe('Auto-rebooked to AA 2210, 6:40 p.m.')
    expect(timelineText.passengerMessage(c, ticket)).toBe('Need Cleveland by 5 p.m.; Dulles or BWI OK; 1 stop OK')
    expect(timelineText.results(ev1, c)).toBe('3 eligible options found, 1 excluded (other airline)')
    expect(timelineText.approvalRequested(ev1.inTime[0].option)).toBe('Approval requested: IAD → CLE 1:20 p.m.')
    expect(timelineText.approved()).toBe('Approved by agent J. Ortiz')
  })

  it('timeline lines for scenario 2', () => {
    expect(timelineText.results(ev2, c)).toBe('No eligible flight before 5:00 p.m.; earliest 6:20 p.m.')
    expect(timelineText.refunded(ticket)).toBe('$312 refund started automatically · case closed (refunded)')
  })

  it('"nothing arrives in time" card', () => {
    expect(noneInTimeHeadline(c, ticket)).toBe('No eligible flight gets you to Cleveland by 5:00 p.m.')
    expect(earliestLine(ev2, ticket)).toBe('Earliest possible arrival: 6:20 p.m. (from Dulles, needs agent approval).')
  })

  it('excluded line and endings', () => {
    expect(excludedLine(ev1.excluded)).toBe('1 flight on another airline not shown (not covered by your ticket)')
    expect(excludedLine(ev2.excluded)).toBeNull()
    expect(endingText.rebooked(ev1.inTime[0].option)).toBe('You’re rebooked: IAD → CLE, 1:20 p.m., arrives 2:45 p.m.')
    expect(endingText.refundStarted(ticket)).toBe(
      'Your $312 refund has started. It goes back to your original card within 7 business days.',
    )
  })

  it('clear-answer headline is computed from times', () => {
    expect(clearAnswerHeadline(SCENARIO_1.clock.canceled, SCENARIO_1.clock.answer)).toBe(
      'Clear answer 12 minutes after cancellation',
    )
    expect(clearAnswerHeadline(330, 331)).toBe('Clear answer 1 minute after cancellation')
  })
})
