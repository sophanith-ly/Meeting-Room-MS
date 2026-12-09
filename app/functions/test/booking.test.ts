import { describe, expect, it } from 'vitest'
import {
  at, clash, cleanInput, DEFAULT_RULES, effectiveRank, inputErrors, mayApprove, mayBook, needsApproval, needsReapproval,
  portableShort, roomAllows, slotsOf, takeMode,
} from '../src/booking'

const NOW = at('2027-02-01', '08:00')
const base = { title: 'ពិនិត្យផែនការ', date: '2027-02-03', start: '09:00', end: '10:30', headcount: 10, format: 'room', roomId: 'r1' }

describe('booking input', () => {
  it('cleans unknown values and drops room extras for online meetings', () => {
    const b = cleanInput({ ...base, format: 'online', link: 'https://zoom.us/j/1', services: ['water'], portable: { proj: 1 }, layout: 'u', type: 'party' })
    expect(b).toMatchObject({ roomId: null, services: [], portable: {}, layout: null, type: 'regular', link: 'https://zoom.us/j/1', endDate: '2027-02-03', securityNotice: true })
  })
  it('makes one slot per day, Phnom Penh time', () => {
    const s = slotsOf({ date: '2027-02-03', endDate: '2027-02-05', start: '08:00', end: '17:00' })
    expect(s).toHaveLength(3)
    expect(new Date(s[0].start).toISOString()).toBe('2027-02-03T01:00:00.000Z')
    expect(new Date(s[2].end).toISOString()).toBe('2027-02-05T10:00:00.000Z')
  })
  it('applies the booking rules', () => {
    const err = (o: object) => inputErrors(cleanInput({ ...base, ...o }), DEFAULT_RULES, NOW)
    expect(err({})).toEqual([])
    expect(err({ title: ' ' })).toContain('title-missing')
    expect(err({ end: '08:00' })).toContain('time-bad')
    expect(err({ date: '2027-01-31' })).toContain('in-past')
    expect(err({ date: '2027-06-01' })).toContain('too-far')
    expect(err({ start: '07:00', end: '17:00' })).toContain('too-long')
    expect(err({ roomId: '' })).toContain('room-missing')
    expect(err({ headcount: 0 })).toContain('headcount-bad')
    expect(err({ format: 'outside', address: '' })).toContain('address-missing')
    expect(err({ format: 'online', link: 'http://x' })).toContain('link-bad')
  })
})

describe('who may book and who must wait for approval', () => {
  it('leaders book by rank, others need can_book', () => {
    expect(mayBook('head', {}, false)).toBe(true)
    expect(mayBook('staff', {}, false)).toBe(false)
    expect(mayBook('staff', { can_book: true }, false)).toBe(true)
  })
  it('acting as Director General counts while it lasts', () => {
    const acting = [{ as: 'dg', from: at('2027-02-01', '00:00') / 1000, to: at('2027-02-02', '23:59') / 1000 }]
    expect(effectiveRank('ddg', acting, NOW)).toBe('dg')
    expect(effectiveRank('ddg', acting, at('2027-02-03', '08:00'))).toBe('ddg')
    expect(effectiveRank('dg', [{ as: 'ddg', from: 0, to: 9e12 }], NOW)).toBe('dg')
  })
  it('only room meetings below the Chair and Director General need approval', () => {
    expect(needsApproval('room', 'head')).toBe(true)
    expect(needsApproval('hybrid', 'ddg')).toBe(true)
    expect(needsApproval('room', 'dg')).toBe(false)
    expect(needsApproval('online', 'staff')).toBe(false)
    expect(needsApproval('outside', 'staff')).toBe(false)
  })
  it('room rules', () => {
    expect(roomAllows('all', 'staff')).toBe(true)
    expect(roomAllows('leaders', 'staff')).toBe(false)
    expect(roomAllows('leaders', 'head')).toBe(true)
    expect(roomAllows('dg', 'ddg')).toBe(false)
    expect(roomAllows('dg', 'chair')).toBe(true)
  })
})

describe('clashes, buffer and taking a room', () => {
  const a = slotsOf({ date: '2027-02-03', endDate: '2027-02-03', start: '09:00', end: '10:00' })
  const b = slotsOf({ date: '2027-02-03', endDate: '2027-02-03', start: '10:10', end: '11:00' })
  const c = slotsOf({ date: '2027-02-03', endDate: '2027-02-03', start: '10:15', end: '11:00' })
  it('keeps the 15 minute gap between meetings', () => {
    expect(clash(a, b, 15 * 60000)).toBe(true)
    expect(clash(a, c, 15 * 60000)).toBe(false)
    expect(clash(a, b, 0)).toBe(false)
  })
  it('Chair and DG take at once, other higher ranks need Admin, equals keep first come', () => {
    expect(takeMode('dg', 'head')).toBe('now')
    expect(takeMode('ddg', 'head')).toBe('admin')
    expect(takeMode('head', 'head')).toBe('no')
    expect(takeMode('dg', 'chair')).toBe('no')
  })
  it('a moved booking goes back for approval, a renamed one does not', () => {
    expect(needsReapproval({ roomId: 'r1', slots: a }, { roomId: 'r1', slots: a })).toBe(false)
    expect(needsReapproval({ roomId: 'r1', slots: a }, { roomId: 'r2', slots: a })).toBe(true)
    expect(needsReapproval({ roomId: 'r1', slots: a }, { roomId: 'r1', slots: c })).toBe(true)
  })
})

describe('approval', () => {
  const b = { bookedBy: 'u1', onBehalfOf: 'dg1', createdAt: NOW, start: NOW + 3 * 86400000 }
  it('never one’s own, including bookings made for you', () => {
    expect(mayApprove('u1', { can_approve: true }, b, DEFAULT_RULES, NOW)).toBe('own')
    expect(mayApprove('dg1', { can_approve: true }, b, DEFAULT_RULES, NOW)).toBe('own')
    expect(mayApprove('u2', { can_approve: true }, b, DEFAULT_RULES, NOW)).toBe('ok')
  })
  it('backup approvers step in after the reminder time or when urgent', () => {
    expect(mayApprove('u3', { backup_approver: true }, b, DEFAULT_RULES, NOW + 3600000)).toBe('not-approver')
    expect(mayApprove('u3', { backup_approver: true }, b, DEFAULT_RULES, NOW + 4 * 3600000)).toBe('ok')
    expect(mayApprove('u3', { backup_approver: true }, { ...b, start: NOW + 3600000 }, DEFAULT_RULES, NOW)).toBe('ok')
    expect(mayApprove('u3', {}, b, DEFAULT_RULES, NOW + 9 * 3600000)).toBe('not-approver')
  })
})

describe('portable equipment', () => {
  const slot = slotsOf({ date: '2027-02-03', endDate: '2027-02-03', start: '09:00', end: '10:00' })
  const later = slotsOf({ date: '2027-02-03', endDate: '2027-02-03', start: '13:00', end: '14:00' })
  const stock = { proj: { total: 3, repair: 1 } }
  it('cannot borrow more than is free at that time', () => {
    expect(portableShort({ proj: 2 }, stock, [], slot)).toEqual([])
    expect(portableShort({ proj: 2 }, stock, [{ slots: slot, portable: { proj: 1 } }], slot)).toEqual(['proj'])
    expect(portableShort({ proj: 2 }, stock, [{ slots: later, portable: { proj: 2 } }], slot)).toEqual([])
    expect(portableShort({ laptop: 1 }, stock, [], slot)).toEqual(['laptop'])
  })
})
