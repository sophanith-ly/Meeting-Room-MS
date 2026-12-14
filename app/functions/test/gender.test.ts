import { describe, expect, it } from 'vitest'
import { genderOf, guessGender, parseGender } from '../src/gender'
import { rosterOf } from '../src/attendance'
import { cleanCardSet } from '../src/cardSet'
import { cleanMeeting } from '../src/meeting'

describe('gender (ប្រុស / ស្រី)', () => {
  it('the title in front of a name tells it; other titles do not', () => {
    expect(['លោក', 'ឯកឧត្តម', 'ឯកឧត្តមបណ្ឌិត', 'លោក សុខា', 'Mr. Dara'].map(guessGender)).toEqual(['m', 'm', 'm', 'm', 'm'])
    expect(['លោកស្រី', 'លោកជំទាវ', 'កញ្ញា', 'អ្នកស្រី', 'លោកស្រីបណ្ឌិត', 'Ms Sarah', 'Mrs. Lee', 'Miss Kim'].map(guessGender)).toEqual(['f', 'f', 'f', 'f', 'f', 'f', 'f', 'f'])
    expect(['', 'បណ្ឌិត', 'សម្តេច', 'Dr. Sok', 'Mrsx', 'Mr', undefined].map(guessGender)).toEqual(['', '', '', '', '', 'm', ''])
  })
  it('reads what was typed or chosen; anything else is refused', () => {
    expect(['ប្រុស', ' ស្រី ', 'M', 'female', '', '  '].map(parseGender)).toEqual(['m', 'f', 'm', 'f', '', ''])
    expect(parseGender('ផ្សេង')).toBeNull()
    expect([genderOf('m'), genderOf('f'), genderOf('x'), genderOf(undefined)]).toEqual(['m', 'f', '', ''])
  })
  it('meeting guests and card-list people keep a gender, chosen or from the title in the name', () => {
    const m = cleanMeeting({ invitees: [], guests: [{ name: 'លោកស្រី ចាន់ធី', org: 'UNFPA' }, { name: 'Sarah Lee', org: 'WB', gender: 'f' }, { name: 'Dara', org: 'x', gender: 'z' }], agenda: [] })
    expect(m.guests.map((g) => g.gender)).toEqual(['f', 'f', undefined])
    const s = cleanCardSet({ title: 't', date: '2027-01-30', people: [{ key: 'p1', name: 'ឯកឧត្តម ហុង', position: '', code: '' }, { key: 'p2', name: 'Kim', position: '', code: '', gender: 'f' }] })
    expect(s.people.map((p) => p.gender)).toEqual(['m', 'f'])
  })
  it('the scanning list carries staff gender from their records, and known guest genders only', () => {
    const inv = (uid: string) => ({ uid, name: uid, rank: 'staff', dept: null, role: 'member', reply: 'yes', code: 'c-' + uid })
    const r = rosterOf({ bookedBy: 'a' }, [inv('a'), inv('b')], [{ name: 'លោក ដារ៉ា', org: 'x' }, { name: 'Sok', org: 'y' }], new Map(), new Map([['a', 'f'], ['b', '']]))
    expect(r.people.map((p) => p.gender)).toEqual(['f', undefined])
    expect(r.guests.map((g) => g.gender)).toEqual(['m', undefined])
  })
})
