import { describe, expect, it } from 'vitest'
import { planBookings, type LeaverBooking } from '../src/leavers'

const NOW = 1_000_000
const slot = (s: number) => [{ start: s, end: s + 3600e3 }]
const b = (id: string, o: Partial<LeaverBooking>): LeaverBooking => ({ id, bookedBy: 'x', onBehalfOf: null, status: 'approved', slots: slot(NOW + 3600e3), ...o })
const heng = { id: 'heng', name: 'ហេង', rank: 'staff' }

describe('moving a leaver’s bookings', () => {
  const list = [
    b('own', { bookedBy: 'sinat' }),
    b('forBoss', { bookedBy: 'sinat', onBehalfOf: 'dg' }),
    b('forMe', { bookedBy: 'asst', onBehalfOf: 'sinat' }),
    b('past', { bookedBy: 'sinat', slots: slot(NOW - 7200e3) }),
    b('closed', { bookedBy: 'sinat', status: 'rejected' }),
    b('other', { bookedBy: 'someone' }),
  ]
  it('moves only upcoming live bookings they made or that were made for them', () => {
    expect(planBookings(list, 'sinat', heng, NOW).map((p) => p.id)).toEqual(['own', 'forBoss', 'forMe'])
  })
  it('keeps who it was for, and replaces the leaver wherever they appear', () => {
    const [own, forBoss, forMe] = planBookings(list, 'sinat', heng, NOW)
    expect(own).toMatchObject({ change: { bookedBy: 'heng', onBehalfOf: null, people: ['heng'], bookedByName: 'ហេង', forName: 'ហេង', forRank: 'staff' }, notify: 'heng' })
    expect(forBoss).toMatchObject({ change: { bookedBy: 'heng', onBehalfOf: 'dg', people: ['heng', 'dg'] } })
    expect(forBoss.cancel === false && forBoss.change.forName).toBeUndefined()
    expect(forMe).toMatchObject({ change: { bookedBy: 'asst', onBehalfOf: 'heng', forName: 'ហេង' } })
  })
  it('drops "on behalf" when the new owner is the person it was for', () => {
    const [p] = planBookings([b('a', { bookedBy: 'sinat', onBehalfOf: 'heng' })], 'sinat', heng, NOW)
    expect(p).toMatchObject({ change: { bookedBy: 'heng', onBehalfOf: null, people: ['heng'] } })
  })
  it('cancels them when no one is chosen', () => {
    expect(planBookings(list, 'sinat', null, NOW).every((p) => p.cancel)).toBe(true)
  })
})
