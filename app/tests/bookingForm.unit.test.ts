// The new-booking form's first hour (found in the new-user test, issue #55): it never starts at a time already past.
import { describe, expect, it, vi } from 'vitest'

vi.mock('../web/src/lib/firebase', () => ({ db: {}, auth: {}, functions: {}, storage: {} }))
const { firstHour } = await import('../web/src/lib/booking')

// Phnom Penh time, whatever the zone of the machine running the test.
const at = (hm: string) => Date.parse(`2026-12-14T${hm}:00+07:00`)

describe('booking form first hour', () => {
  it('is 09:00 on another day, or before 08:30 today', () => {
    expect(firstHour('2026-12-15', at('12:40'))).toEqual({ start: '09:00', end: '10:00' })
    expect(firstHour('2026-12-14', at('07:10'))).toEqual({ start: '09:00', end: '10:00' })
    expect(firstHour('2026-12-14', at('08:30'))).toEqual({ start: '09:00', end: '10:00' })
  })
  it('is the next half hour once the morning has started', () => {
    expect(firstHour('2026-12-14', at('09:00'))).toEqual({ start: '09:30', end: '10:30' })
    expect(firstHour('2026-12-14', at('12:40'))).toEqual({ start: '13:00', end: '14:00' })
    expect(firstHour('2026-12-14', at('13:29'))).toEqual({ start: '13:30', end: '14:30' })
  })
  it('goes back to 09:00 after 17:00, when today is over', () => {
    expect(firstHour('2026-12-14', at('16:50'))).toEqual({ start: '17:00', end: '18:00' })
    expect(firstHour('2026-12-14', at('17:10'))).toEqual({ start: '09:00', end: '10:00' })
  })
})
