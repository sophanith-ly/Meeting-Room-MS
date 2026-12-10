import { describe, expect, it } from 'vitest'
import { endLines, letterOf, lines, reportDefaults, reportName, sigSlots } from '../web/src/lib/report'
import type { MinutesVersion } from '../web/src/lib/minutes'

const start = Date.parse('2026-12-10T09:00:00+07:00')
const v = {
  v: 1, bookingId: 'b1', secret: false, title: 'ស្ថិតិសេដ្ឋកិច្ច', start, roomName: 'ប្រជុំធំ', closedAt: '11:50',
  items: [
    { topic: 'មតិបើក', body: '', decision: '' },
    { topic: 'បទបង្ហាញលទ្ធផល', body: 'បង្ហាញតារាង\nនិងក្រាហ្វ', decision: 'ត្រូវកែតារាងទី ២' },
  ],
  attendees: [
    { uid: 'a', name: 'លោក ក', role: 'chair', present: true },
    { uid: 'b', name: 'លោក ខ', role: 'note', present: true },
    { uid: 'c', name: 'លោក គ', role: 'member', present: false },
  ],
  guests: [{ name: 'ភ្ញៀវ', org: 'ក្រសួង' }],
  tasks: [{ title: 'ផ្ញើរបាយការណ៍', owner: 'លោក ខ', due: '2026-12-20', done: false }],
  writtenBy: 'លោក ខ', approvedByName: 'លោក ក', approvedAt: null, recipients: [],
} as unknown as MinutesVersion

describe('meeting results report', () => {
  it('fills the template from the minutes', () => {
    const f = reportDefaults(v, 'ពិនិត្យលទ្ធផល\n\nកំណត់ថ្ងៃប្រជុំបន្ទាប់')
    expect(f.subject).toBe('របាយការណ៍លទ្ធផលកិច្ចប្រជុំស្ថិតិសេដ្ឋកិច្ច។')
    expect(f.intro).toContain('ម៉ោង ៩:០០ ព្រឹក')
    expect(f.intro).toContain('លោក ក បានដឹកនាំ')
    expect(f.intro).toContain('ចំនួន ២ រូប និងភ្ញៀវកិត្តិយសចំនួន ១ រូប')
    expect(lines(f.agenda)).toEqual(['មតិបើក', 'បទបង្ហាញលទ្ធផល'])
    expect(lines(f.purpose)).toEqual(['ពិនិត្យលទ្ធផល', 'កំណត់ថ្ងៃប្រជុំបន្ទាប់'])
    expect(lines(f.talks)).toEqual(['បទបង្ហាញលទ្ធផល៖ បង្ហាញតារាង និងក្រាហ្វ'])
    expect(lines(f.results)).toEqual(['ត្រូវកែតារាងទី ២', 'ផ្ញើរបាយការណ៍ (លោក ខ · ថ្ងៃទី២០ ខែធ្នូ ឆ្នាំ២០២៦)'])
    expect(f.closing).toBe('កិច្ចប្រជុំបានបញ្ចប់នៅម៉ោង ១១:៥០ ព្រឹក ថ្ងៃព្រហស្បតិ៍ ទី១០ ខែធ្នូ ឆ្នាំ២០២៦។')
    expect(f.author).toBe('លោក ខ')
    expect(f.reviewers).toHaveLength(1)
    expect(f.reviewers[0].name).toBe('លោក ក')
  })
  it('names the recipient in the closing lines', () => {
    expect(endLines('ឯកឧត្តមអគ្គនាយក')[1]).toBe('សូមឯកឧត្តមអគ្គនាយក មេត្តាទទួលនូវការគោរពដ៏ខ្ពង់ខ្ពស់អំពីខ្ញុំ។')
  })
  it('letters the agenda and places signatures as on the NIS sample', () => {
    expect([0, 1, 2].map(letterOf)).toEqual(['ក)', 'ខ)', 'គ)'])
    expect(sigSlots(3)).toEqual([
      { who: 'author', col: 2, row: 1 }, { who: 0, col: 1, row: 1 }, { who: 1, col: 2, row: 2 }, { who: 2, col: 1, row: 3 },
    ])
    expect(reportName('a/b: c')).toBe('របាយការណ៍-a b c.docx')
  })
})
