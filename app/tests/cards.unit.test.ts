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
    expect(pagesFor(0, 'small')).toBe(0)
    expect(pagesFor(9, 'small')).toBe(1)
    expect(pagesFor(24, 'labels')).toBe(1)
    expect(qrFileName('សុខា / ដារ៉ា', 'ប្រជុំ: CPI?')).toBe('QR-សុខា ដារ៉ា-ប្រជុំ CPI.png')
    expect(qrFileName('A', '')).toBe('QR-A.png')
  })
})

describe('Card sizes and templates (issue #35)', () => {
  it('two portrait sizes fit an A4 page inside the print margins (200 × 281 mm)', async () => {
    const { SIZES, PER_PAGE } = await import('../web/src/lib/cards')
    for (const s of ['small', 'large'] as const) {
      const z = SIZES[s]
      expect(z.h).toBeGreaterThan(z.w)
      expect(z.w * z.cols).toBeLessThanOrEqual(200)
      expect(z.h * z.rows).toBeLessThanOrEqual(281)
      expect(PER_PAGE[s]).toBe(z.cols * z.rows)
    }
    expect(pagesFor(10, 'small')).toBe(2)
    expect(pagesFor(10, 'large')).toBe(3)
    expect(SIZES.large).toMatchObject({ w: 75, h: 110 })
    for (const s of ['small', 'large'] as const) expect(SIZES[s].reserve).toBeLessThan(SIZES[s].h - 25) // room left for the design
  })
  it('accepts PNG or JPG templates under 5 MB only', async () => {
    const { templateProblem } = await import('../web/src/lib/cards')
    expect(templateProblem({ type: 'image/png', size: 100 })).toBeNull()
    expect(templateProblem({ type: 'image/jpeg', size: 5 * 1024 * 1024 - 1 })).toBeNull()
    expect(templateProblem({ type: 'image/svg+xml', size: 100 })).toBe('type')
    expect(templateProblem({ type: 'image/png', size: 5 * 1024 * 1024 })).toBe('size')
  })
})
