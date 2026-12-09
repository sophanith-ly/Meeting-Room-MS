import { describe, expect, it } from 'vitest'
import { judge, qrText, type Attendance } from '../web/src/lib/attendance'

const at = (d: string, hm: string) => Date.parse(`${d}T${hm}:00+07:00`)
const roster = {
  slots: [{ start: at('2027-03-04', '14:00'), end: at('2027-03-04', '16:00') }],
  people: [{ uid: 'u1', name: 'សុខា', rank: 'head', dept: null, role: 'presenter', reply: 'yes', code: 'code-u1-xyz' }],
}
const none = new Map<string, Attendance>()

describe('judge a scanned QR', () => {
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
})
