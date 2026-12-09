import { describe, expect, it } from 'vitest'
import { qrText } from '../web/src/lib/attendance'
import { cardPeople, pagesFor, qrFileName } from '../web/src/lib/cards'

const person = (uid: string, name: string, role: string, reply = 'yes', code: string | null = 'C' + uid) => ({ uid, name, rank: 'staff', dept: null, role, reply, code })

describe('Attendee cards (issue #35)', () => {
  it('lists staff by role (chair first), then guests; skips anyone without a code', () => {
    const r = {
      people: [person('m', 'ខ', 'member'), person('c', 'ក', 'chair'), person('x', 'គ', 'member', 'wait', null), person('n', 'ឃ', 'note', 'no')],
      guests: [{ id: 'g1', name: 'Mr Smith', org: 'UNFPA', code: 'G1' }, { id: 'g2', name: 'No code', org: '' }],
    }
    const ps = cardPeople(r)
    expect(ps.map((p) => p.key)).toEqual(['u:c', 'u:n', 'u:m', 'g:g1'])
    expect(ps[0]).toMatchObject({ sub: 'អធិបតី', code: 'Cc', guest: false, declined: false })
    expect(ps[1].declined).toBe(true) // printed only if ticked by hand
    expect(ps[3]).toMatchObject({ name: 'Mr Smith', sub: 'UNFPA', guest: true })
  })
  it('the printed QR is the same text the scanner reads from phones', () => {
    expect(qrText('B1', 'ABC')).toBe('NIS-A1:B1:ABC')
  })
  it('counts A4 pages and makes safe file names', () => {
    expect(pagesFor(0, 'cards')).toBe(0)
    expect(pagesFor(9, 'cards')).toBe(2)
    expect(pagesFor(24, 'labels')).toBe(1)
    expect(qrFileName('សុខា / ដារ៉ា', 'ប្រជុំ: CPI?')).toBe('QR-សុខា ដារ៉ា-ប្រជុំ CPI.png')
    expect(qrFileName('A', '')).toBe('QR-A.png')
  })
})
