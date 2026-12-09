import { describe, expect, it } from 'vitest'
import { qrText } from '../web/src/lib/attendance'
import { CATEGORIES, CATEGORY_LIST, fromRoster, mergeRoster, pagesFor, parsePasted, qrFileName, sortPeople, type SetPerson } from '../web/src/lib/cards'
import { CATEGORIES as SERVER_CATEGORIES } from '../functions/src/cardSet'

const person = (uid: string, name: string, role: string, reply = 'yes', code: string | null = 'C' + uid) => ({ uid, name, rank: 'staff', dept: null, role, reply, code })
const rankKm = (r: string) => ({ staff: 'មន្ត្រី', dg: 'អគ្គនាយក' })[r] ?? ''

describe('Attendee cards (issue #35)', () => {
  it("a meeting's people start with a category from their role; guests are guests of honour; the declined are left out", () => {
    const r = {
      people: [person('m', 'ខ', 'member'), person('c', 'ក', 'chair'), person('x', 'គ', 'member', 'wait', null), person('n', 'ឃ', 'note', 'no'), person('p', 'ង', 'presenter')],
      guests: [{ id: 'g1', name: 'Mr Smith', org: 'UNFPA', code: 'G1' }, { id: 'g2', name: 'No code', org: '' }],
    }
    const ps = fromRoster(r, rankKm)
    expect(ps.map((p) => [p.key, p.category])).toEqual([['u:c', 'chair'], ['g:g1', 'vip'], ['u:p', 'speaker'], ['u:m', 'participant']])
    expect(ps[0]).toMatchObject({ position: 'មន្ត្រី', code: 'Cc' })
    expect(ps[1]).toMatchObject({ name: 'Mr Smith', position: 'UNFPA' })
  })
  it('the web and the server know the same categories, each with a Khmer name and colours', () => {
    expect(CATEGORY_LIST.sort()).toEqual([...SERVER_CATEGORIES].sort())
    for (const c of CATEGORY_LIST) expect(CATEGORIES[c]).toMatchObject({ km: expect.any(String), bg: expect.stringMatching(/^#/), fg: expect.stringMatching(/^#/) })
  })
  it('updating from the meeting adds new people, drops those gone, and keeps edits and people added by hand', () => {
    const p = (key: string, name: string, code = 'X' + key): SetPerson => ({ key, name, position: '', category: 'participant', code })
    const list = [{ ...p('u:a', 'A (edited)'), category: 'vip' as const }, p('u:gone', 'Gone'), p('m:1', 'Hand')]
    const m = mergeRoster(list, [p('u:a', 'A', 'NEWCODE'), p('u:b', 'B')])
    expect(m.people.map((x) => [x.key, x.name, x.category, x.code])).toEqual([['u:a', 'A (edited)', 'vip', 'NEWCODE'], ['m:1', 'Hand', 'participant', 'Xm:1'], ['u:b', 'B', 'participant', 'Xu:b']])
    expect([m.added, m.removed]).toEqual([1, 1])
  })
  it('reads a pasted list, with the category in Khmer or as its code', () => {
    let i = 0
    const ps = parsePasted('ឯកឧត្តម ក | អគ្គនាយក | អធិបតី\nMs B\tUNFPA\tvip\n\n  \nលោក គ', () => 'm:' + i++)
    expect(ps.map((x) => [x.key, x.name, x.position, x.category])).toEqual([['m:0', 'ឯកឧត្តម ក', 'អគ្គនាយក', 'chair'], ['m:1', 'Ms B', 'UNFPA', 'vip'], ['m:2', 'លោក គ', '', 'participant']])
    expect(sortPeople(ps.reverse()).map((x) => x.category)).toEqual(['chair', 'vip', 'participant'])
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
