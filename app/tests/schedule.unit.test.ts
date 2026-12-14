import { describe, expect, it } from 'vitest'
import type { Booking } from '../web/src/lib/booking'
import type { Invite } from '../web/src/lib/meeting'
import { daysLeft, daysWithItems, emptyEntry, entryFormErrors, formFromEntry, fromBooking, fromEntry, fromInvite, groupByDay, kindOfFormat, mergeItems, monthCells, rangeDays, shiftMonth, type EntryBusy, type EntryDetails } from '../web/src/lib/schedule'

const at = (d: string, hm: string) => Date.parse(`${d}T${hm}:00+07:00`)
const NOW = at('2027-03-04', '08:00') // a Thursday
const booking = (id: string, d: string, extra: Partial<Booking> = {}) =>
  ({ id, title: 'ប្រជុំ ' + id, secret: false, format: 'room', roomName: 'បាយ័ន', slots: [{ start: at(d, '09:00'), end: at(d, '10:00') }], status: 'approved', ...extra }) as Booking
const invite = (bookingId: string, d: string, reply: Invite['reply'], extra: Partial<Invite> = {}) =>
  ({ id: bookingId + '_me', bookingId, title: 'អញ្ជើញ ' + bookingId, secret: false, format: 'online', roomName: null, start: at(d, '14:00'), end: at(d, '15:00'), reply, cancelled: false, ...extra }) as Invite
const busy = (id: string, slots: { start: number; end: number }[], extra: Partial<EntryBusy> = {}): EntryBusy => ({ id, owner: 'me', createdBy: 'me', slots, deleted: false, deletedAt: null, deletedBy: null, ...extra })
const det = (extra: Partial<EntryDetails> = {}): EntryDetails => ({ owner: 'me', ownerName: 'ខ្ញុំ', createdBy: 'me', kind: 'EX', privacy: 'pub', depts: [], title: 'សិក្ខាសាលា', place: 'ក្រសួងផែនការ', link: '', chair: '', contact: '', notes: '', ...extra })

describe('items', () => {
  it('maps a booking format to a schedule type', () => {
    expect(['room', 'hybrid', 'online', 'outside'].map(kindOfFormat)).toEqual(['IN', 'IN', 'ON', 'EX'])
  })
  it('a confidential booking keeps its title only when the details were readable', () => {
    expect(fromBooking(booking('b', '2027-03-04', { secret: true, title: null }), null).title).toBeNull()
    expect(fromBooking(booking('b', '2027-03-04', { secret: true, title: null }), 'ប្រជុំ UNFPA').title).toBe('ប្រជុំ UNFPA')
  })
  it('an entry whose details are not readable shows as Busy, and names who logged it for me', () => {
    expect(fromEntry(busy('e', []), null, 'me')).toMatchObject({ title: null, kind: 'PB', privacy: 'sec' })
    expect(fromEntry(busy('e', [], { createdBy: 'asst' }), det({ createdByName: 'ចាន់ធី' }), 'me')).toMatchObject({ by: 'ចាន់ធី', mine: true })
    expect(fromEntry(busy('e', [], { owner: 'dg', createdBy: 'x' }), det(), 'me').mine).toBe(false)
  })
  it('merges in time order, keeps accepted and unanswered invitations, and shows a meeting I organise once', () => {
    const items = mergeItems(
      [fromBooking(booking('b1', '2027-03-05'), null), fromBooking(booking('b2', '2027-03-04', { status: 'cancelled' }), null)],
      [invite('b1', '2027-03-05', 'yes'), invite('b3', '2027-03-04', 'wait'), invite('b4', '2027-03-04', 'no'), invite('b5', '2027-03-04', 'yes', { cancelled: true })]
        .map((i) => ({ ...fromInvite(i), cancelled: i.cancelled })),
      [fromEntry(busy('e1', [{ start: at('2027-03-04', '07:00'), end: at('2027-03-04', '07:30') }]), det(), 'me')],
    )
    expect(items.map((i) => i.key)).toEqual(['e:e1', 'i:b3_me', 'b:b1'])
  })
})

describe('rangeDays', () => {
  it('weeks run Monday to Sunday', () => {
    expect(rangeDays('week', '2027-03-04')).toEqual({ from: '2027-03-04', to: '2027-03-07' })
    expect(rangeDays('next', '2027-03-04')).toEqual({ from: '2027-03-08', to: '2027-03-14' })
    expect(rangeDays('month', '2027-02-10')).toEqual({ from: '2027-02-10', to: '2027-02-28' })
    expect(rangeDays('tomorrow', '2027-03-31')).toEqual({ from: '2027-04-01', to: '2027-04-01' })
  })
})

describe('groupByDay', () => {
  const multi = fromEntry(busy('w', ['2027-03-04', '2027-03-05', '2027-03-06'].map((d) => ({ start: at(d, '08:00'), end: at(d, '11:00') }))), det(), 'me')
  const mtg = fromBooking(booking('k', '2027-03-04', { slots: [{ start: at('2027-03-04', '10:30'), end: at('2027-03-04', '12:00') }] }), null)
  it('shows a multi-day item on each day, marks clashes and drops what has ended', () => {
    const g = groupByDay([multi, mtg], 'all', at('2027-03-04', '11:30'))
    // Day 1 of the workshop ended at 11:00, so only the meeting is left today.
    expect(g.map((x) => [x.day, x.rows.map((r) => `${r.item.key}:${r.n}/${r.of}:${r.clash}`)])).toEqual([
      ['2027-03-04', ['b:k:1/1:false']],
      ['2027-03-05', ['e:w:2/3:false']],
      ['2027-03-06', ['e:w:3/3:false']],
    ])
    const early = groupByDay([multi, mtg], 'today', NOW)
    expect(early[0].rows.map((r) => r.clash)).toEqual([true, true])
  })
  it('filters by type and range', () => {
    expect(groupByDay([multi, mtg], 'tomorrow', NOW).map((x) => x.day)).toEqual(['2027-03-05'])
    expect(groupByDay([multi, mtg], 'all', NOW, 'IN').flatMap((x) => x.rows.map((r) => r.item.key))).toEqual(['b:k'])
  })
})

describe('form', () => {
  it('checks the same things as the server', () => {
    const f = { ...emptyEntry('2027-03-04'), title: 'x' }
    expect(entryFormErrors(f)).toEqual([])
    expect(entryFormErrors({ ...f, title: '', end: '08:00' })).toEqual(['title-missing', 'end-before-start'])
    expect(entryFormErrors({ ...f, privacy: 'dept' })).toEqual(['depts-missing'])
    expect(entryFormErrors({ ...f, kind: 'PB', privacy: 'dept' })).toEqual([])
    expect(entryFormErrors({ ...f, endDate: '2027-03-18' })).toEqual(['too-many-days'])
  })
  it('fills the form back from a saved entry', () => {
    const e = busy('e', ['2027-03-04', '2027-03-05'].map((d) => ({ start: at(d, '14:00'), end: at(d, '16:30') })))
    expect(formFromEntry(e, det({ kind: 'ON', link: 'https://x.example' }))).toMatchObject({ date: '2027-03-04', endDate: '2027-03-05', start: '14:00', end: '16:30', kind: 'ON', link: 'https://x.example' })
  })
  it('counts the days left in the bin', () => {
    expect(daysLeft(NOW, NOW + 3600e3)).toBe(29)
    expect(daysLeft(NOW, NOW + 30 * 86400e3)).toBe(0)
  })
})

describe('home page month calendar (UX review)', () => {
  it('lays a month out in Monday-first weeks', () => {
    const c = monthCells('2026-12') // 1 Dec 2026 is a Tuesday
    expect(c.length % 7).toBe(0)
    expect(c.slice(0, 2)).toEqual([null, '2026-12-01'])
    expect(c.filter(Boolean)).toHaveLength(31)
    expect(c.filter(Boolean).at(-1)).toBe('2026-12-31')
    expect(monthCells('2027-02').filter(Boolean)).toHaveLength(28)
  })
  it('moves across years', () => {
    expect(shiftMonth('2026-12', 1)).toBe('2027-01')
    expect(shiftMonth('2027-01', -1)).toBe('2026-12')
  })
  it('counts meetings per day, each day of a multi-day one', () => {
    const two = fromBooking(booking('w', '2027-03-04', { slots: [{ start: at('2027-03-04', '09:00'), end: at('2027-03-04', '12:00') }, { start: at('2027-03-05', '09:00'), end: at('2027-03-05', '12:00') }] }), null)
    const other = fromInvite(invite('x', '2027-03-04', 'yes'))
    const april = fromBooking(booking('y', '2027-04-01'), null)
    const m = daysWithItems([two, other, april], '2027-03')
    expect(Object.fromEntries(m)).toEqual({ '2027-03-04': 2, '2027-03-05': 1 })
  })
})
