import { describe, expect, it } from 'vitest'
import { actingWindow, claimsFieldsChanged, computeClaims, isActingNow } from '../src/claims'

const at = (s: string) => Date.parse(s)

describe('claims', () => {
  it('keeps only true permissions', () => {
    const c = computeClaims({ rank: 'staff', dept: 'POP', perms: { can_book: true, can_approve: false }, admin: true }, [], at('2026-12-09T00:00:00Z'))
    expect(c).toEqual({ admin: true, rank: 'staff', dept: 'POP', perms: { can_book: true }, acting: [] })
  })
  it('acting runs from the first day 00:00 to the last day 23:59:59 Phnom Penh time', () => {
    const w = actingWindow('2026-12-14', '2026-12-18')
    expect(new Date(w.from * 1000).toISOString()).toBe('2026-12-13T17:00:00.000Z')
    expect(new Date(w.to * 1000).toISOString()).toBe('2026-12-18T16:59:59.000Z')
  })
  it('acting rights end by themselves after the last day', () => {
    const c = computeClaims({ rank: 'ddg' }, [{ uid: 'x', as: 'dg', from: '2026-12-14', to: '2026-12-18' }], at('2026-12-09T00:00:00Z'))
    expect(isActingNow(c.acting, 'dg', at('2026-12-13T16:59:00Z'))).toBe(false) // 23:59 on the 13th in Phnom Penh
    expect(isActingNow(c.acting, 'dg', at('2026-12-14T02:00:00Z'))).toBe(true)
    expect(isActingNow(c.acting, 'dg', at('2026-12-18T16:59:00Z'))).toBe(true)
    expect(isActingNow(c.acting, 'dg', at('2026-12-18T17:00:00Z'))).toBe(false)
    expect(isActingNow(c.acting, 'head', at('2026-12-15T02:00:00Z'))).toBe(false)
  })
  it('drops ended, stopped and non-leader acting periods, at most three', () => {
    const now = at('2026-12-20T00:00:00Z')
    const c = computeClaims({ rank: 'ddg' }, [
      { uid: 'x', as: 'dg', from: '2026-12-01', to: '2026-12-05' },
      { uid: 'x', as: 'dg', from: '2026-12-21', to: '2026-12-22', active: false },
      { uid: 'x', as: 'staff', from: '2026-12-21', to: '2026-12-22' },
      ...['2027-01-05', '2027-01-01', '2027-02-01', '2027-03-01'].map((d) => ({ uid: 'x', as: 'dg', from: d, to: d })),
    ], now)
    expect(c.acting.map((a) => new Date(a.from * 1000 + 7 * 3600e3).toISOString().slice(0, 10))).toEqual(['2027-01-01', '2027-01-05', '2027-02-01'])
  })
  it('only role, permission and status changes resync claims', () => {
    const u = { name: 'a', rank: 'staff', perms: { can_book: true } }
    expect(claimsFieldsChanged(u, { ...u, name: 'b', telegramChatId: 5 })).toBe(false)
    expect(claimsFieldsChanged(u, { ...u, perms: { can_book: true, can_approve: true } })).toBe(true)
    expect(claimsFieldsChanged(u, { ...u, active: false })).toBe(true)
    expect(claimsFieldsChanged(undefined, u)).toBe(true)
  })
})
