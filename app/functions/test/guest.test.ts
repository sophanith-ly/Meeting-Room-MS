import { describe, expect, it } from 'vitest'
import { rosterOf } from '../src/attendance'
import { cardState, planCards, rosterGuestId, withIds } from '../src/guest'
import { cleanMeeting } from '../src/meeting'

let n = 0
const gen = () => `gNEW${String(++n).padStart(4, '0')}`

describe('guest cards', () => {
  it('a guest keeps their id across saves; new or forged ids are replaced', () => {
    const m = cleanMeeting({ guests: [{ id: 'gabc12345', name: 'Anna', org: 'UNFPA' }, { id: '../x', name: 'Bo', org: '' }, { name: 'Chan', org: '' }] })
    expect(m.guests.map((g) => g.id)).toEqual(['gabc12345', undefined, undefined])
    const r = withIds([...m.guests, { id: 'gabc12345', name: 'Copy', org: '' }], gen)
    expect(r.changed).toBe(true)
    expect(r.guests[0].id).toBe('gabc12345')
    expect(new Set(r.guests.map((g) => g.id)).size).toBe(4)
    expect(withIds(r.guests, gen).changed).toBe(false)
  })
  it('works only once the meeting is approved, and never after it closes', () => {
    expect(cardState('approved', true)).toBe('ok')
    expect(cardState('pending', true)).toBe('wait')
    expect(cardState('cancelled', true)).toBe('void')
    expect(cardState('approved', false)).toBe('void')
  })
  it('existing cards keep their link and code; removed guests are voided', () => {
    const guests = [{ id: 'gaaaaaaaa', name: 'Anna', org: 'UNFPA' }, { id: 'gbbbbbbbb', name: 'Bo', org: '' }]
    const cards = [
      { token: 'T1', guestId: 'gaaaaaaaa', state: 'ok' as const, code: 'CODE-anna-1' },
      { token: 'T9', guestId: 'gzzzzzzzz', state: 'ok' as const, code: 'CODE-gone-9' },
    ]
    const p = planCards(guests, cards, 'approved', () => 'T2', () => 'CODE-bo-2')
    expect(p.upserts.map((u) => [u.token, u.code, u.state])).toEqual([['T1', 'CODE-anna-1', 'ok'], ['T2', 'CODE-bo-2', 'ok']])
    expect(p.voids).toEqual(['T9'])
    expect(planCards(guests, cards, 'cancelled', () => 'x', () => 'y').upserts.every((u) => u.state === 'void')).toBe(true)
  })
  it('the roster carries each guest code, under a stable id', () => {
    const r = rosterOf({ bookedBy: 'org' }, [], [{ id: 'gaaaaaaaa', name: 'Anna', org: 'UNFPA' }, { name: 'Old', org: '' }], new Map([['gaaaaaaaa', 'CODE-anna-1']]))
    expect(r.guests).toEqual([
      { id: 'guest-gaaaaaaaa', name: 'Anna', org: 'UNFPA', code: 'CODE-anna-1' },
      { id: 'guest-1', name: 'Old', org: '', code: null },
    ])
    expect(rosterGuestId({}, 3)).toBe('guest-3')
  })
})
