import { describe, expect, it } from 'vitest'
import { normalizePhone } from '../src/phone'
import { CODE_TTL_MS, MAX_ATTEMPTS, RESEND_AFTER_MS, canResend, checkCode, makeRecord, newCode } from '../src/otp'

describe('normalizePhone', () => {
  it.each([
    ['012 345 678', '+85512345678'],
    ['+855 12 345 678', '+85512345678'],
    ['85512345678', '+85512345678'],
    ['097-654-3210', '+855976543210'],
    ['12345678', '+85512345678'],
  ])('%s -> %s', (input, out) => expect(normalizePhone(input)).toBe(out))

  it.each(['', 'abc', '012', '+855 012 345 678', '0123456789012'])('rejects %s', (input) =>
    expect(normalizePhone(input)).toBeNull())
})

describe('one-time code', () => {
  it('is six digits', () => {
    for (let i = 0; i < 50; i++) expect(newCode()).toMatch(/^\d{6}$/)
  })
  it('accepts the right code and stores no plain code', () => {
    const rec = makeRecord('123456', 0)
    expect(JSON.stringify(rec)).not.toContain('123456')
    expect(checkCode(rec, '123456', 1000)).toBe('ok')
    expect(checkCode(rec, '654321', 1000)).toBe('wrong')
  })
  it('expires', () => {
    expect(checkCode(makeRecord('123456', 0), '123456', CODE_TTL_MS + 1)).toBe('expired')
  })
  it('locks after too many wrong tries', () => {
    const rec = { ...makeRecord('123456', 0), attempts: MAX_ATTEMPTS }
    expect(checkCode(rec, '123456', 1000)).toBe('locked')
  })
  it('cannot be used twice', () => {
    expect(checkCode({ ...makeRecord('123456', 0), used: true }, '123456', 1000)).toBe('missing')
  })
  it('limits resends', () => {
    const rec = makeRecord('123456', 0)
    expect(canResend(rec, RESEND_AFTER_MS - 1)).toBe(false)
    expect(canResend(rec, RESEND_AFTER_MS)).toBe(true)
    expect(canResend(undefined, 0)).toBe(true)
  })
})
