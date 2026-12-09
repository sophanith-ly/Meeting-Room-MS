import { describe, expect, it } from 'vitest'
import type { Booking } from '../web/src/lib/booking'
import { buildRows, commonFree, mondayOf, sortLeaders, weekDays, type Leader } from '../web/src/lib/leaders'
import type { EntryBusy, EntryDetails } from '../web/src/lib/schedule'

const at = (d: string, hm: string) => Date.parse(`${d}T${hm}:00+07:00`)
const MON = '2026-11-30'
const DAYS = weekDays(MON)
const L = (id: string, rank: string, name = id): Leader => ({ id, name, title: 'លោក', rank })
const leaders = [L('head1', 'head', 'សុខា'), L('ddg1', 'ddg', 'វិចិត្រ'), L('dg1', 'dg', 'នាយក'), L('staff1', 'staff'), L('chair1', 'chair')]
const booking = (id: string, people: string[], slots: [string, string, string][], extra: Partial<Booking> = {}) =>
  ({ id, title: 'ប្រជុំ ' + id, secret: false, format: 'room', status: 'approved', people, slots: slots.map(([d, s, e]) => ({ start: at(d, s), end: at(d, e) })), ...extra }) as Booking
const entry = (id: string, owner: string, d: string, s: string, e: string, extra: Partial<EntryBusy> = {}): EntryBusy =>
  ({ id, owner, createdBy: owner, slots: [{ start: at(d, s), end: at(d, e) }], deleted: false, deletedAt: null, deletedBy: null, ...extra })
const det = (kind: EntryDetails['kind'], title: string): EntryDetails => ({ owner: '', ownerName: '', createdBy: '', kind, privacy: 'pub', depts: [], title, place: '', link: '', chair: '', contact: '', notes: '' })

describe('week', () => {
  it('starts on Monday and shows five working days', () => {
    expect(mondayOf('2026-12-03')).toBe(MON)
    expect(mondayOf('2026-12-06')).toBe(MON) // Sunday belongs to the week before
    expect(mondayOf(MON)).toBe(MON)
    expect(DAYS).toEqual(['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'])
  })
  it('lists only leaders, chair first, then DG, Deputy DGs and heads', () => {
    expect(sortLeaders(leaders).map((l) => l.id)).toEqual(['chair1', 'dg1', 'ddg1', 'head1'])
  })
})

describe('buildRows', () => {
  const bookings = [
    booking('b1', ['dg1', 'ddg1'], [['2026-12-03', '10:30', '12:00']]),
    booking('s1', ['dg1'], [['2026-11-30', '14:00', '15:00']], { secret: true, title: null }),
    booking('w', ['head1'], [['2026-12-01', '08:00', '17:00'], ['2026-12-02', '08:00', '17:00']], { format: 'outside' }),
    booking('x', ['dg1'], [['2026-12-01', '09:00', '10:00']], { status: 'cancelled' }),
  ]
  const entries = [entry('e1', 'dg1', '2026-12-02', '10:00', '11:00'), entry('e2', 'dg1', '2026-12-04', '08:00', '09:00'), entry('e3', 'dg1', '2026-12-04', '07:00', '07:30', { deleted: true })]
  const rows = buildRows(leaders, DAYS, bookings, {}, entries, { e1: det('EX', 'ក្រសួងផែនការ'), e2: null }, [{ uid: 'ddg1', as: 'dg', from: '2026-12-03', to: '2026-12-04' }])
  const dg = rows.find((r) => r.leader.id === 'dg1')!
  it('puts bookings and entries on the right day, and leaves out closed or deleted ones', () => {
    expect(dg.cells.map((c) => c.map((i) => i.title))).toEqual([[null], [], ['ក្រសួងផែនការ'], ['ប្រជុំ b1'], [null]])
    expect(dg.cells[2][0].kind).toBe('EX')
  })
  it('a confidential meeting keeps its title only when the reader could read it', () => {
    const r = buildRows(leaders, DAYS, bookings, { s1: 'ជួបរដ្ឋមន្ត្រី' }, [], {}, [])
    expect(r.find((x) => x.leader.id === 'dg1')!.cells[0][0].title).toBe('ជួបរដ្ឋមន្ត្រី')
  })
  it('shows a full working day as all day, and an acting period that overlaps the week', () => {
    const head = rows.find((r) => r.leader.id === 'head1')!
    expect(head.cells[1][0]).toMatchObject({ allDay: true, kind: 'EX' })
    expect(rows.find((r) => r.leader.id === 'ddg1')!.acting?.as).toBe('dg')
    expect(dg.acting).toBeNull()
  })
})

describe('commonFree', () => {
  const rows = buildRows(leaders, DAYS, [booking('b1', ['dg1'], [['2026-12-01', '09:00', '10:00']]), booking('b2', ['ddg1'], [['2026-12-01', '09:30', '12:00']])], {}, [entry('e', 'ddg1', '2026-12-01', '16:45', '18:00')], {}, [])
  it('finds the gaps everyone picked shares, within 08:00–17:00, at least 30 minutes', () => {
    const f = commonFree(rows, ['dg1', 'ddg1'], ['2026-12-01'], at('2026-11-30', '12:00'))
    expect(f.map((x) => [x.start, x.end])).toEqual([[at('2026-12-01', '08:00'), at('2026-12-01', '09:00')], [at('2026-12-01', '12:00'), at('2026-12-01', '16:45')]])
  })
  it('starts from now, skips holidays, and needs someone picked', () => {
    const f = commonFree(rows, ['dg1'], ['2026-12-01', '2026-12-02'], at('2026-12-01', '15:10'), { '2026-12-02': 'ថ្ងៃឈប់' })
    expect(f.map((x) => [x.day, x.start])).toEqual([['2026-12-01', at('2026-12-01', '15:15')]])
    expect(commonFree(rows, [], DAYS, 0)).toEqual([])
  })
})
