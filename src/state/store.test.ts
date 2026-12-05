import { describe, expect, it } from 'vitest'
import { fmt } from '../logic/time'
import { caseStatus, initialState, reducer, type Action } from './store'
import type { DemoState } from './types'

const run = (actions: Action[], s: DemoState = initialState(1)) => actions.reduce(reducer, s)
const lines = (s: DemoState) => s.timeline.map((e) => `${fmt(e.time)} · ${e.text} · ${e.actor}`)

describe('Scenario 1 story', () => {
  const toOptions: Action[] = [{ type: 'OPEN_CASE' }, { type: 'AUTO_TYPE' }, { type: 'SEND' }, { type: 'INTAKE_DONE' }]

  it('plays start to finish and produces the brief’s timeline', () => {
    const s = run([
      ...toOptions,
      { type: 'REQUEST_APPROVAL', optionId: 'opt2' },
      { type: 'AGENT_APPROVE' },
      { type: 'CONFIRM' },
    ])
    expect(lines(s)).toEqual([
      '5:30 a.m. · Flight AA 1873 canceled (weather) · System',
      '5:30 a.m. · Auto-rebooked to AA 2210, 6:40 p.m. · System',
      '5:42 a.m. · Need Cleveland by 5 p.m.; Dulles or BWI OK; 1 stop OK · Passenger',
      '5:42 a.m. · 3 eligible options found, 1 excluded (other airline) · Assistant',
      '5:44 a.m. · Approval requested: IAD → CLE 1:20 p.m. · Passenger',
      '5:45 a.m. · Approved by agent J. Ortiz · Agent',
      '5:45 a.m. · Passenger confirmed · case closed (rebooked) · Passenger',
    ])
    expect(caseStatus(s)).toBe('Closed · Rebooked')
  })

  it('statuses move Open → Waiting on agent → Waiting on passenger', () => {
    const opts = run(toOptions)
    expect(caseStatus(opts)).toBe('Open')
    const waiting = reducer(opts, { type: 'REQUEST_APPROVAL', optionId: 'opt2' })
    expect(caseStatus(waiting)).toBe('Waiting on agent')
    expect(caseStatus(reducer(waiting, { type: 'AGENT_APPROVE' }))).toBe('Waiting on passenger')
  })

  it('nothing is final until the passenger confirms', () => {
    const s = run([...toOptions, { type: 'REQUEST_APPROVAL', optionId: 'opt2' }, { type: 'AGENT_APPROVE' }])
    expect(s.timeline.some((e) => e.kind === 'confirmed')).toBe(false)
  })

  it('deny returns the passenger to options and blocks re-requesting that flight', () => {
    const s = run([...toOptions, { type: 'REQUEST_APPROVAL', optionId: 'opt2' }, { type: 'AGENT_DENY' }])
    expect(s.stage).toBe('options')
    expect(s.agent).toBe('denied')
    expect(reducer(s, { type: 'REQUEST_APPROVAL', optionId: 'opt2' })).toBe(s)
  })

  it('approve with nothing waiting does nothing but flash', () => {
    const s = run(toOptions)
    const after = reducer(s, { type: 'AGENT_APPROVE' })
    expect(after.stage).toBe('options')
    expect(after.timeline).toEqual(s.timeline)
  })

  it('Book now goes straight to Confirm with no agent', () => {
    const s = run([...toOptions, { type: 'BOOK_OPTION', optionId: 'opt1' }, { type: 'CONFIRM' }])
    expect(s.agent).toBe('idle')
    expect(caseStatus(s)).toBe('Closed · Rebooked')
  })

  it('reset and scenario load clear everything', () => {
    const done = run([...toOptions, { type: 'REQUEST_APPROVAL', optionId: 'opt2' }, { type: 'AGENT_APPROVE' }])
    for (const a of [{ type: 'RESET' }, { type: 'LOAD_SCENARIO', scenarioId: 2 }] as Action[]) {
      const r = reducer(done, a)
      expect(r.timeline).toHaveLength(2)
      expect([r.stage, r.agent, r.selectedOptionId, r.constraints]).toEqual(['notification', 'idle', null, null])
      expect(r.runId).toBe(done.runId + 1)
    }
  })
})

describe('Scenario 2 story', () => {
  const toOptions: Action[] = [
    { type: 'LOAD_SCENARIO', scenarioId: 2 }, { type: 'OPEN_CASE' }, { type: 'AUTO_TYPE' }, { type: 'SEND' }, { type: 'INTAKE_DONE' },
  ]

  it('plays start to finish and produces the brief’s timeline', () => {
    const s = run([...toOptions, { type: 'OPEN_REFUND' }, { type: 'CONFIRM_REFUND' }])
    expect(lines(s)).toEqual([
      '5:30 a.m. · Flight AA 1873 canceled (weather) · System',
      '5:30 a.m. · Auto-rebooked to AA 2210, 6:40 p.m. · System',
      '5:42 a.m. · Need Cleveland by 5 p.m.; Dulles or BWI OK; 1 stop OK · Passenger',
      '5:42 a.m. · No eligible flight before 5:00 p.m.; earliest 6:20 p.m. · Assistant',
      '5:43 a.m. · Passenger declined travel · Passenger',
      '5:43 a.m. · $312 refund started automatically · case closed (refunded) · System',
    ])
    expect(s.stage).toBe('refunded')
    expect(caseStatus(s)).toBe('Closed · Refunded')
  })

  it('"Go back" closes the sheet and refunds nothing', () => {
    const s = run([...toOptions, { type: 'OPEN_REFUND' }, { type: 'CANCEL_REFUND' }])
    expect(s.refundSheet).toBe(false)
    expect(s.stage).toBe('options')
    expect(s.timeline.some((e) => e.kind === 'refunded')).toBe(false)
  })

  it('refund cannot be confirmed without the confirm sheet', () => {
    const s = run(toOptions)
    expect(reducer(s, { type: 'CONFIRM_REFUND' })).toBe(s)
  })

  it('jump to options lands on the same state as playing it through', () => {
    const jumped = reducer(initialState(1), { type: 'JUMP_TO_OPTIONS', scenarioId: 2 })
    const played = run(toOptions)
    expect(lines(jumped)).toEqual(lines(played))
    expect(jumped.constraints).toEqual(played.constraints)
  })
})
