import { describe, expect, it } from 'vitest'
import { judge, qrText, type Attendance } from '../web/src/lib/attendance'

const at = (d: string, hm: string) => Date.parse(`${d}T${hm}:00+07:00`)
const roster = {
  slots: [{ start: at('2027-03-04', '14:00'), end: at('2027-03-04', '16:00') }],
  people: [{ uid: 'u1', name: 'សុខា', rank: 'head', dept: null, role: 'presenter', reply: 'yes', code: 'code-u1-xyz' }],
}
const none = new Map<string, Attendance>()
const withGuest = { ...roster, guests: [{ id: 'guest-gaaaaaaaa', name: 'Anna Lee', org: 'UNFPA', code: 'code-guest-anna' }, { id: 'guest-1', name: 'Old', org: '', code: null }] }

describe('judge a scanned QR', () => {
  it('a card list with no start time never marks anyone late, and says the guest category', () => {
    const r = { people: [], slots: [{ start: at('2027-03-04', '00:00'), end: at('2027-03-04', '23:59') }], guests: [{ id: 'guest-m-a', name: 'A', org: 'X', code: 'code-a-12345', category: 'chair' }], noLate: true }
    const v = judge(qrText('cs_1', 'code-a-12345'), 'cs_1', r, new Map(), at('2027-03-04', '15:00'))
    expect(v).toMatchObject({ kind: 'ok', guest: true, category: 'chair', person: { uid: 'guest-m-a' } })
  })
  it('on time, then late after 10 minutes', () => {
    expect(judge(qrText('b1', 'code-u1-xyz'), 'b1', roster, none, at('2027-03-04', '13:56')).kind).toBe('ok')
    expect(judge(qrText('b1', 'code-u1-xyz'), 'b1', roster, none, at('2027-03-04', '14:11')).kind).toBe('late')
  })
  it('a second scan warns and is not counted', () => {
    const prev = { uid: 'u1', at: at('2027-03-04', '13:56') } as Attendance
    const v = judge(qrText('b1', 'code-u1-xyz'), 'b1', roster, new Map([['u1', prev]]), at('2027-03-04', '14:02'))
    expect(v.kind).toBe('dup')
  })
  it('refuses another meeting, another day, an old or unknown code, and other QR codes', () => {
    expect(judge(qrText('b2', 'code-u1-xyz'), 'b1', roster, none, at('2027-03-04', '14:00')).kind).toBe('other')
    expect(judge(qrText('b1', 'code-u1-xyz'), 'b1', roster, none, at('2027-03-05', '14:00')).kind).toBe('not-today')
    expect(judge(qrText('b1', 'replaced-code'), 'b1', roster, none, at('2027-03-04', '14:00')).kind).toBe('unknown')
    expect(judge('https://maps.google.com/x', 'b1', roster, none, at('2027-03-04', '14:00')).kind).toBe('bad')
  })
  it('a guest QR from their card checks the guest in, once', () => {
    const v = judge(qrText('b1', 'code-guest-anna'), 'b1', withGuest, none, at('2027-03-04', '13:58'))
    expect(v.kind).toBe('ok')
    if (v.kind !== 'ok') return
    expect(v.guest).toBe(true)
    expect(v.person.uid).toBe('guest-gaaaaaaaa')
    const prev = { uid: 'guest-gaaaaaaaa', at: at('2027-03-04', '13:58') } as Attendance
    expect(judge(qrText('b1', 'code-guest-anna'), 'b1', withGuest, new Map([['guest-gaaaaaaaa', prev]]), at('2027-03-04', '14:05')).kind).toBe('dup')
    expect(judge(qrText('b1', 'code-u1-xyz'), 'b1', withGuest, none, at('2027-03-04', '13:58'))).toMatchObject({ kind: 'ok', guest: false })
  })
})
