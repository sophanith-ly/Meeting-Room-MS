import { describe, expect, it } from 'vitest'
import { cardSetErrors, cardSetRoster, cleanCardSet, cleanCats, cleanShow, titleText, DEFAULT_CATS, SHOW_KEYS, setGuestId, withCodes, type SetPerson } from '../src/cardSet'

const p = (key: string, name = 'សុខា', code = ''): SetPerson => ({ key, name, position: '', category: 'participant', code })

describe('Attendee card lists (issue #35)', () => {
  it('cleans what the app sends, and unknown categories become participant', () => {
    const s = cleanCardSet({ title: '  សិក្ខាសាលា   ២០២៧ ', people: [{ key: 'm:a', name: ' ដារ៉ា ', category: 'king' }, { key: 'm:b', name: 'x', category: 'vip' }] })
    expect(s.title).toBe('សិក្ខាសាលា ២០២៧')
    expect(s.people.map((x) => [x.name, x.category])).toEqual([['ដារ៉ា', 'participant'], ['x', 'vip']])
    expect(cleanCardSet(null)).toMatchObject({ title: '', people: [] })
  })
  it('needs a title and names, well-formed unique keys, at most 500 people', () => {
    expect(cardSetErrors(cleanCardSet({ title: 'x', people: [p('m:a')] }))).toEqual([])
    expect(cardSetErrors(cleanCardSet({ title: '' }))).toContain('title-required')
    expect(cardSetErrors(cleanCardSet({ title: 'x', people: [p('m:a', '')] }))).toContain('name-required')
    expect(cardSetErrors(cleanCardSet({ title: 'x', people: [p('m:a'), p('m:a')] }))).toContain('key-duplicate')
    expect(cardSetErrors(cleanCardSet({ title: 'x', people: [p('x/y')] }))).toContain('key-bad')
    expect(cardSetErrors(cleanCardSet({ title: 'x', date: '9/12' }))).toContain('date-bad')
    expect(cardSetErrors(cleanCardSet({ title: 'x', people: Array.from({ length: 501 }, (_, i) => p('m:' + i)) }))).toContain('too-many')
  })
  it("a meeting's staff and guests get the meeting's codes; others keep or get their own, never repeated", () => {
    let n = 0
    const fresh = () => 'NEWCODE' + n++ + 'xx'
    const meeting = new Map([['u:a', 'MEETCODEA1'], ['g:g1', 'MEETCODEG1']])
    const out = withCodes([p('u:a', 'A', 'FORGED1234'), p('u:gone'), p('g:g1'), p('m:x', 'X', 'KEEPME1234'), p('m:y', 'Y', 'KEEPME1234'), p('m:z', 'Z', 'MEETCODEA1'), p('m:w', 'W', 'bad')], meeting, fresh)
    expect(out.map((x) => [x.key, x.code])).toEqual([['u:a', 'MEETCODEA1'], ['g:g1', 'MEETCODEG1'], ['m:x', 'KEEPME1234'], ['m:y', 'NEWCODE0xx'], ['m:z', 'NEWCODE1xx'], ['m:w', 'NEWCODE2xx']])
    expect(withCodes([p('u:a', 'A', 'OWNCODE123')], null, fresh)[0].code).toBe('OWNCODE123') // a list without a meeting
  })
  it("a list on its own is scanned on its day: its hours set who is late; with no time, open all day and nobody late", () => {
    const pp = [{ ...p('m:a', 'A'), code: 'CODEA12345', position: 'មន្ត្រី', category: 'vip' as const }]
    const base = { title: 'T', place: 'P', date: '2027-01-15', endDate: '', categories: DEFAULT_CATS, people: pp }
    const r = cardSetRoster({ ...base, time: '8:00 – 12:30' }, ['e1'], 'cs_x')!
    expect(r).toMatchObject({ bookingId: 'cs_x', kind: 'cardSet', status: 'approved', noLate: false, scanners: ['e1'], roomName: 'P', people: [] })
    expect(r.slots).toEqual([{ start: Date.parse('2027-01-15T08:00:00+07:00'), end: Date.parse('2027-01-15T12:30:00+07:00') }])
    expect(r.guests).toEqual([{ id: 'guest-m-a', name: 'A', org: 'មន្ត្រី', code: 'CODEA12345', category: 'vip', band: { km: 'ភ្ញៀវកិត្តិយស', bg: '#D4A017', fg: '#1A1A1A' } }])
    expect(setGuestId('m:a')).toBe('guest-m-a')
    const allDay = cardSetRoster({ ...base, time: '' }, ['e1'], 'cs_x')!
    expect(allDay.noLate).toBe(true)
    expect(allDay.slots[0]).toEqual({ start: Date.parse('2027-01-15T00:00:00+07:00'), end: Date.parse('2027-01-15T23:59:00+07:00') })
    expect(cardSetRoster({ ...base, date: '', time: '' }, ['e1'], 'cs_x')).toBeNull()
  })
  it("a list keeps its own categories: renamed, recoloured, added; bad ones are dropped; people in a missing one become participants", () => {
    const s = cleanCardSet({ title: 'x', categories: [{ key: 'chair', km: 'ប្រធាន', bg: '#000080' }, { key: 'cx1', km: 'ម្ចាស់ជំនួយ', bg: '#ffc0cb' }, { key: 'BAD KEY', km: 'x', bg: '#000000' }, { key: 'cx1', km: 'dup', bg: '#000000' }, { key: 'cx2', km: '', bg: '#000000' }, { key: 'cx3', km: 'ពណ៌ខុស', bg: 'red' }], people: [{ ...p('m:a'), category: 'cx1' }, { ...p('m:b'), category: 'vip' }] })
    expect(s.categories).toEqual([{ key: 'chair', km: 'ប្រធាន', bg: '#000080' }, { key: 'cx1', km: 'ម្ចាស់ជំនួយ', bg: '#FFC0CB' }, { key: 'cx3', km: 'ពណ៌ខុស', bg: '#4A5568' }])
    expect(s.people.map((x) => x.category)).toEqual(['cx1', 'chair']) // no participant here: the first category
    expect(cleanCardSet({ title: 'x' }).categories).toEqual(DEFAULT_CATS)
    expect(cleanCats(Array.from({ length: 30 }, (_, i) => ({ key: 'c' + i, km: 'k' + i, bg: '#000000' }))).length).toBe(20)
  })
  it('an event over several days: a roster slot each day, with the category band of each guest', () => {
    const s = cleanCardSet({ title: 'T', date: '2027-01-30', endDate: '2027-02-01', time: '08:00-12:00', categories: [{ key: 'cx1', km: 'ម្ចាស់ជំនួយ', bg: '#FFC0CB' }], people: [{ ...p('m:a'), category: 'cx1', code: 'CODEA12345' }] })
    expect(cardSetErrors(s)).toEqual([])
    const r = cardSetRoster(s, ['e'], 'cs_y')!
    expect(r.slots.map((x) => x.start)).toEqual(['2027-01-30', '2027-01-31', '2027-02-01'].map((d) => Date.parse(`${d}T08:00:00+07:00`)))
    expect(r.guests[0].band).toEqual({ km: 'ម្ចាស់ជំនួយ', bg: '#FFC0CB', fg: '#1A1A1A' })
    expect(cleanCardSet({ title: 'x', date: '2027-01-15', endDate: '2027-01-15' }).endDate).toBe('')
    expect(cardSetErrors(cleanCardSet({ title: 'x', date: '2027-01-15', endDate: '2027-01-10' }))).toContain('end-bad')
    expect(cardSetErrors(cleanCardSet({ title: 'x', endDate: '2027-01-10' }))).toContain('end-bad')
    expect(cardSetErrors(cleanCardSet({ title: 'x', date: '2027-01-01', endDate: '2027-02-05' }))).toContain('too-long')
  })
  it('remembers what prints on the cards: everything unless ticked off', () => {
    expect(cleanCardSet({ title: 'x' }).show).toEqual(Object.fromEntries(SHOW_KEYS.map((k) => [k, true])))
    expect(cleanShow({ title: false, logo: false, junk: false, date: 'no' })).toMatchObject({ title: false, logo: false, date: true, hint: true })
    expect(Object.keys(cleanShow({ junk: true }))).toEqual([...SHOW_KEYS])
  })
  it('keeps a text colour only when it is a "#RRGGBB" colour, else the standard', () => {
    expect(cleanCardSet({ title: 'x' }).ink).toBe('')
    expect(cleanCardSet({ title: 'x', ink: '#ffffff' }).ink).toBe('#FFFFFF')
    expect(cleanCardSet({ title: 'x', ink: 'red' }).ink).toBe('')
    expect(cleanCardSet({ title: 'x', ink: '#FFF' }).ink).toBe('')
  })
  it('keeps the line breaks typed into the title, at most 4 lines', () => {
    expect(titleText('សិក្ខាសាលា \r\n\n  ផ្សព្វផ្សាយ   លទ្ធផល\nជំរឿន\nបន្ថែម\nលើស', 200)).toBe('សិក្ខាសាលា\nផ្សព្វផ្សាយ លទ្ធផល\nជំរឿន\nបន្ថែម')
    expect(cleanCardSet({ title: 'ក\nខ' }).title).toBe('ក\nខ')
    expect(cleanShow({ band: false })).toMatchObject({ band: false, category: true })
  })
  it('an event may run up to 31 days', () => {
    expect(cardSetErrors(cleanCardSet({ title: 'x', date: '2027-01-05', endDate: '2027-02-04', people: [] }))).not.toContain('too-long')
    expect(cardSetErrors(cleanCardSet({ title: 'x', date: '2027-01-05', endDate: '2027-02-05', people: [] }))).toContain('too-long')
  })
})
