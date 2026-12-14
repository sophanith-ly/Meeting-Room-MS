import { describe, expect, it } from 'vitest'
import { qrText } from '../web/src/lib/attendance'
import { allShown, bandOf, CARD_TYPE, cleanShow, SHOW_KEYS, titleStep, DEFAULT_CATS, fgOf, fromRoster, mergeRoster, pagesFor, parsePasted, qrFileName, rowsToPeople, sortPeople, type SetPerson } from '../web/src/lib/cards'
import { datesLine, daysOf, fileBase, nameKey } from '../web/src/lib/cards'
import { crc32, readCsv, unzip, writeXlsx, zipFiles } from '../web/src/lib/sheetFiles'
import { SHOW_KEYS as SERVER_SHOW, CATEGORIES as SERVER_CATEGORIES, DEFAULT_CATS as SERVER_CATS, daysOf as serverDays, fgOf as serverFg } from '../functions/src/cardSet'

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
  it('the web and the server know the same categories, names and colours, and pick the same readable band text', () => {
    expect(DEFAULT_CATS).toEqual(SERVER_CATS)
    expect(DEFAULT_CATS.map((c) => c.key)).toEqual([...SERVER_CATEGORIES])
    for (const c of DEFAULT_CATS) expect(fgOf(c.bg)).toBe(serverFg(c.bg))
    expect(fgOf('#D4A017')).toBe('#1A1A1A') // gold: dark text
    expect(fgOf('#8E1B1B')).toBe('#FFFFFF')
    expect(fgOf('#FFFF00')).toBe('#1A1A1A')
  })
  it("a list's own categories: bands use its names and colours; unknown ones show as participants", () => {
    const cats = [{ key: 'chair', km: 'ប្រធាន', bg: '#000080' }, { key: 'cx1', km: 'ម្ចាស់ជំនួយ', bg: '#FFC0CB' }, { key: 'participant', km: 'អ្នកចូលរួម', bg: '#4A5568' }]
    expect(bandOf(cats, 'cx1')).toEqual({ km: 'ម្ចាស់ជំនួយ', bg: '#FFC0CB', fg: '#1A1A1A' })
    expect(bandOf(cats, 'gone').km).toBe('អ្នកចូលរួម')
    let i = 0
    const ps = parsePasted('A | x | ម្ចាស់ជំនួយ\nB | y | ប្រធាន\nC | z | អធិបតី', () => 'm:' + i++, cats)
    expect(ps.map((p) => p.category)).toEqual(['cx1', 'chair', 'participant'])
    expect(sortPeople(ps, cats).map((p) => p.name)).toEqual(['B', 'A', 'C'])
  })
  it('reads people from Excel or CSV rows: headings and a number column are skipped', () => {
    let i = 0
    const k = () => 'm:' + i++
    const rows = [['ល.រ', 'ឈ្មោះ', 'មុខតំណែង', 'ប្រភេទ'], ['1', 'ឯកឧត្តម ក', 'អគ្គនាយក', 'អធិបតី'], ['2', 'Ms B', 'UNFPA', 'ភ្ញៀវកិត្តិយស'], ['', '', '', '']]
    expect(rowsToPeople(rows, k).map((p) => [p.name, p.position, p.category])).toEqual([['ឯកឧត្តម ក', 'អគ្គនាយក', 'chair'], ['Ms B', 'UNFPA', 'vip']])
    expect(rowsToPeople([['Name', 'Position'], ['A', 'B']], k).map((p) => p.name)).toEqual(['A'])
    expect(rowsToPeople([['1', 'A', 'x'], ['2', 'B', 'y']], k).map((p) => [p.name, p.position])).toEqual([['A', 'x'], ['B', 'y']])
    expect(readCsv('﻿ឈ្មោះ,មុខតំណែង\r\n"Smith, John","Head ""A"""\r\nក,ខ\n')).toEqual([['ឈ្មោះ', 'មុខតំណែង'], ['Smith, John', 'Head "A"'], ['ក', 'ខ']])
    expect(readCsv('a;b\nc;d')).toEqual([['a', 'b'], ['c', 'd']])
  })
  it('a ZIP holds the files exactly; an Excel template opens as a workbook with the rows', async () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926)
    const files = await unzip(await zipFiles([{ name: '01-សុខា.png', data: new Uint8Array([1, 2, 3]) }, { name: 'b.txt', data: new TextEncoder().encode('hi') }]).arrayBuffer())
    expect([...files.keys()]).toEqual(['01-សុខា.png', 'b.txt'])
    expect([...files.get('01-សុខា.png')!]).toEqual([1, 2, 3])
    const x = await unzip(await writeXlsx([['ឈ្មោះ', 'A & <B>']]).arrayBuffer())
    expect(new TextDecoder().decode(x.get('xl/worksheets/sheet1.xml'))).toContain('<t xml:space="preserve">A &amp; &lt;B&gt;</t>')
    expect(x.has('[Content_Types].xml') && x.has('xl/workbook.xml')).toBe(true)
  })
  it('events over several days: every day, and one date line on the card', () => {
    expect(daysOf('2027-01-30', '2027-02-02')).toEqual(['2027-01-30', '2027-01-31', '2027-02-01', '2027-02-02'])
    expect(serverDays('2027-01-30', '2027-02-02')).toEqual(daysOf('2027-01-30', '2027-02-02'))
    expect(daysOf('2027-01-15')).toEqual(['2027-01-15'])
    expect(daysOf('')).toEqual([])
    expect(datesLine('2027-01-15', '2027-01-17')).toBe('ថ្ងៃទី១៥–១៧ ខែមករា ឆ្នាំ២០២៧')
    expect(datesLine('2027-01-30', '2027-02-02')).toBe('ថ្ងៃទី៣០ ខែមករា – ថ្ងៃទី០២ ខែកុម្ភៈ ឆ្នាំ២០២៧')
    expect(datesLine('2026-12-30', '2027-01-02')).toBe('ថ្ងៃទី៣០ ខែធ្នូ ឆ្នាំ២០២៦ – ថ្ងៃទី០២ ខែមករា ឆ្នាំ២០២៧')
    expect(fileBase('កាត', 'សិក្ខាសាលា: ជំរឿន/កសិកម្ម\nបន្ទាត់ទី២', '2027-01-30')).toBe('កាត-សិក្ខាសាលា ជំរឿនកសិកម្ម-2027-01-30')
    expect(fileBase('QR', '', '')).toBe('QR')
    expect(nameKey('ឯកឧត្តម ហង្ស  ច័ន្ទរតនា')).toBe(nameKey('ឯកឧត្តម\u200Bហង្ស ច័ន្ទរតនា'))
    expect(nameKey('Ms Sarah Johnson')).toBe(nameKey(' ms  sarah johnson '))
    expect(nameKey('សុខា')).not.toBe(nameKey('សុខ'))
    expect(datesLine('2027-01-05', '2027-02-02')).toBe('ថ្ងៃទី០៥ ខែមករា – ថ្ងៃទី០២ ខែកុម្ភៈ ឆ្នាំ២០២៧')
    expect(datesLine('2027-01-05', '2027-01-29')).toBe('ថ្ងៃទី០៥–២៩ ខែមករា ឆ្នាំ២០២៧')
    expect(datesLine('2027-01-05', '2027-01-01')).toBe('ថ្ងៃទី០៥ ខែមករា ឆ្នាំ២០២៧')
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
    expect(qrFileName('សុខា / ដារ៉ា?', 3, 40)).toBe('03-សុខា ដារ៉ា.png')
    expect(qrFileName('A', 7, 120)).toBe('007-A.png')
    expect(qrFileName('', 1)).toBe('001-QR.png')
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
  it('what prints on a card: the same choices as the server, all on by default; long titles step down', () => {
    expect([...SHOW_KEYS]).toEqual([...SERVER_SHOW])
    expect(Object.values(allShown()).every(Boolean)).toBe(true)
    expect(cleanShow({ title: false })).toMatchObject({ title: false, logo: true })
    expect(cleanShow(undefined)).toEqual(allShown())
    expect([titleStep('x'.repeat(40)), titleStep('x'.repeat(60)), titleStep('x'.repeat(100))]).toEqual([0, 1, 2])
    expect(CARD_TYPE.large.title[0]).toBeGreaterThan(CARD_TYPE.small.title[0])
  })
  it('attendance report: every day, arrival times, late, absent, walk-ins and totals', async () => {
    const { attendanceSheet } = await import('../web/src/lib/attendance')
    const day = (d: string, h: number, m = 0) => Date.parse(`${d}T00:00:00Z`) - 7 * 3600e3 + (h * 60 + m) * 60000
    const slots = [{ start: day('2027-01-30', 8), end: day('2027-01-30', 11) }, { start: day('2027-02-01', 8), end: day('2027-02-01', 11) }]
    const rec = (d: string, uid: string, at: number, late = false, name = uid) => ({ id: '', bookingId: 'b', day: d, uid, name, rank: '', dept: null, role: 'member', at, late, method: 'qr' as const, by: 'x', invited: true })
    const rows = attendanceSheet(
      { slots, people: [], guests: [{ id: 'g1', name: 'សុខា', org: 'NIS', gender: 'f', band: { km: 'អធិបតី', bg: '#000', fg: '#fff' } }, { id: 'g2', name: 'Sarah', org: 'UNFPA' }], kind: 'cardSet' },
      [rec('2027-01-30', 'g1', day('2027-01-30', 7, 55)), rec('2027-02-01', 'g1', day('2027-02-01', 8, 20), true), rec('2027-02-01', 'w1', day('2027-02-01', 9), false, 'ភ្ញៀវថ្មី')],
      () => '',
    )
    expect(rows[0]).toEqual(['ល.រ', 'ឈ្មោះ', 'ភេទ', 'មុខតំណែង / អង្គភាព', 'ប្រភេទ', '៣០/០១/២០២៧', '០១/០២/២០២៧', 'ចំនួនថ្ងៃមក'])
    expect(rows[1]).toEqual(['១', 'សុខា', 'ស្រី', 'NIS', 'អធិបតី', '០៧:៥៥', '០៨:២០ (យឺត)', '២ / ២'])
    expect(rows[2]).toEqual(['២', 'Sarah', '', 'UNFPA', '', 'អវត្តមាន', 'អវត្តមាន', '០ / ២'])
    expect(rows[3].slice(1, 7)).toEqual(['ភ្ញៀវថ្មី', '', '', 'មកដោយមិនមានក្នុងបញ្ជី', 'អវត្តមាន', '០៩:០០'])
    expect(rows[4]).toEqual(['', 'សរុបមកដល់', '', '', '', '១ / ៣', '២ / ៣', ''])
    // Women: chosen, or from the title in the name; staff from their user record as it is now.
    expect(rows[5]).toEqual(['', 'ក្នុងនោះស្ត្រី', '', '', '', '១ / ១', '១ / ១', ''])
  })
})
