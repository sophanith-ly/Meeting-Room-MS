import { describe, expect, it } from 'vitest'
import { isLate, parseQr, qrText, rosterOf, slotOn } from '../src/attendance'

const at = (d: string, hm: string) => Date.parse(`${d}T${hm}:00+07:00`)

describe('QR text', () => {
  it('round-trips and refuses anything else', () => {
    expect(parseQr(qrText('b1', 'abcdefgh123_-'))).toEqual({ bookingId: 'b1', code: 'abcdefgh123_-' })
    expect(parseQr(' NIS-A1:b1:abcdefgh ')).toEqual({ bookingId: 'b1', code: 'abcdefgh' })
    expect(parseQr('https://example.com')).toBeNull()
    expect(parseQr('NIS-A1:b1:short')).toBeNull()
    expect(parseQr('NIS-A1:b/1:abcdefgh')).toBeNull()
  })
})

describe('day and lateness', () => {
  const slots = [{ start: at('2027-03-04', '09:00'), end: at('2027-03-04', '11:00') }, { start: at('2027-03-05', '08:00'), end: at('2027-03-05', '12:00') }]
  it('finds the part of a workshop held that day', () => {
    expect(slotOn(slots, '2027-03-05')?.start).toBe(at('2027-03-05', '08:00'))
    expect(slotOn(slots, '2027-03-06')).toBeNull()
  })
  it('late is more than 10 minutes after the start', () => {
    expect(isLate(at('2027-03-04', '09:10'), slots[0])).toBe(false)
    expect(isLate(at('2027-03-04', '09:11'), slots[0])).toBe(true)
    expect(isLate(at('2027-03-04', '08:40'), slots[0])).toBe(false)
  })
})

describe('rosterOf', () => {
  const inv = (uid: string, role: string, reply = 'wait', extra = {}) => ({ uid, name: uid, rank: 'staff', dept: null, role, reply, code: 'c-' + uid, ...extra })
  it('scanners are the organisers and attendance-takers still taking part; delegators drop out', () => {
    const r = rosterOf({ bookedBy: 'sec', onBehalfOf: 'boss' }, [
      inv('a1', 'att'), inv('a2', 'att', 'no'), inv('a3', 'att', 'del'), inv('m1', 'member', 'yes'), inv('m2', 'member', 'wait', { cancelled: true }), inv('d1', 'att', 'wait', { delegateOf: 'a3' }),
    ], [{ name: 'Anna', org: 'UNFPA' }])
    expect(r.scanners.sort()).toEqual(['a1', 'boss', 'd1', 'sec'])
    expect(r.people.map((p) => p.uid).sort()).toEqual(['a1', 'a2', 'd1', 'm1'])
    expect(r.guests).toEqual([{ id: 'guest-0', name: 'Anna', org: 'UNFPA', code: null }])
  })
})
