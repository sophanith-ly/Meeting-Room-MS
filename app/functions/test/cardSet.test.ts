import { describe, expect, it } from 'vitest'
import { cardSetErrors, cardSetRoster, cleanCardSet, setGuestId, withCodes, type SetPerson } from '../src/cardSet'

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
    const base = { title: 'T', place: 'P', date: '2027-01-15', people: pp }
    const r = cardSetRoster({ ...base, time: '8:00 – 12:30' }, ['e1'], 'cs_x')!
    expect(r).toMatchObject({ bookingId: 'cs_x', kind: 'cardSet', status: 'approved', noLate: false, scanners: ['e1'], roomName: 'P', people: [] })
    expect(r.slots).toEqual([{ start: Date.parse('2027-01-15T08:00:00+07:00'), end: Date.parse('2027-01-15T12:30:00+07:00') }])
    expect(r.guests).toEqual([{ id: 'guest-m-a', name: 'A', org: 'មន្ត្រី', code: 'CODEA12345', category: 'vip' }])
    expect(setGuestId('m:a')).toBe('guest-m-a')
    const allDay = cardSetRoster({ ...base, time: '' }, ['e1'], 'cs_x')!
    expect(allDay.noLate).toBe(true)
    expect(allDay.slots[0]).toEqual({ start: Date.parse('2027-01-15T00:00:00+07:00'), end: Date.parse('2027-01-15T23:59:00+07:00') })
    expect(cardSetRoster({ ...base, date: '', time: '' }, ['e1'], 'cs_x')).toBeNull()
  })
})
