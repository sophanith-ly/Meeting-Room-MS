// The meeting results report (របាយការណ៍លទ្ធផលកិច្ចប្រជុំ) on the NIS template: a letter to a leader with a
// reference number and a subject, then ១) agenda ២) purpose ៣) presentations ៤) results, the closing lines, and the
// signatures of the author and of each person who reviews it and sends it up. Built from an approved minutes version;
// everything stays editable on the page before printing. Pure, so it is unit-tested (tests/report.unit.test.ts).
import { dateLong, handDate, km, startTime } from './letter'
import type { MinutesVersion } from './minutes'

export interface Reviewer { head: string; title: string; name: string }
export interface ReportForm {
  to: string; no: string; subject: string; intro: string
  agenda: string; purpose: string; talks: string; results: string; closing: string
  authorTitle: string; author: string; reviewers: Reviewer[]
}

export const DEFAULT_REPORT_TO = 'ឯកឧត្តមរដ្ឋមន្ត្រីក្រសួងផែនការ'
const LETTERS = 'កខគឃងចឆជឈញដឋឌឍណតថទធន'
/** ក) ខ) គ) … for the agenda, as on the NIS template. */
export const letterOf = (i: number) => `${LETTERS[i] ?? km(i + 1)})`
/** One entry per non-empty line. */
export const lines = (s: string) => s.split('\n').map((l) => l.trim()).filter(Boolean)

/** "ម៉ោង ៩:០០ ព្រឹក ថ្ងៃព្រហស្បតិ៍ ទី១០ ខែធ្នូ ឆ្នាំ២០២៦" from the minutes' closing time ("11:50"). */
function closedLine(closedAt: string, start: number) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(closedAt)
  if (!m) return ''
  const h = Number(m[1])
  return `ម៉ោង ${km(`${h % 12 || 12}:${m[2]}`)} ${h < 12 ? 'ព្រឹក' : h < 17 ? 'រសៀល' : 'ល្ងាច'} ${dateLong(start)}`
}

export function reportDefaults(v: MinutesVersion, purpose = '', to = DEFAULT_REPORT_TO): ReportForm {
  const chair = v.attendees.find((a) => a.role === 'chair')?.name ?? v.approvedByName
  const present = v.attendees.filter((a) => a.present).length
  const guests = v.guests.length ? ` និងភ្ញៀវកិត្តិយសចំនួន ${km(v.guests.length)} រូប` : ''
  const closed = closedLine(v.closedAt, v.start)
  const results = [
    ...v.items.filter((i) => i.decision.trim()).map((i) => i.decision.trim().replace(/\n+/g, ' ')),
    ...v.tasks.map((x) => `${x.title}${x.owner ? ` (${x.owner}${x.due ? ` · ${dateLong(Date.parse(`${x.due}T12:00:00+07:00`), false)}` : ''})` : ''}`),
  ]
  return {
    to,
    no: '',
    subject: `របាយការណ៍លទ្ធផលកិច្ចប្រជុំ${v.title}។`,
    intro: `តបតាមកម្មវត្ថុខាងលើ ខ្ញុំសូមគោរពជូន${to} មេត្តាជ្រាបដ៏ខ្ពង់ខ្ពស់ថា នៅវេលា${startTime(v.start)} ${dateLong(v.start)} ${chair} បានដឹកនាំកិច្ចប្រជុំស្តីពី${v.title}${v.roomName ? ` នៅបន្ទប់${v.roomName}` : ''}។ កិច្ចប្រជុំនេះមានការចូលរួមពីមន្ត្រីចំនួន ${km(present)} រូប${guests}។ សម្រាប់គោលបំណង និងលទ្ធផលនៃកិច្ចប្រជុំ ខ្ញុំសូមអនុញ្ញាតរាយការណ៍ជូន${to} មេត្តាជ្រាបដូចតទៅ៖`,
    agenda: v.items.map((i) => i.topic.trim()).filter(Boolean).join('\n'),
    purpose: lines(purpose).join('\n'),
    talks: v.items.filter((i) => i.body.trim()).map((i) => `${i.topic.trim()}៖ ${i.body.trim().replace(/\n+/g, ' ')}`).join('\n'),
    results: results.join('\n'),
    closing: closed ? `កិច្ចប្រជុំបានបញ្ចប់នៅ${closed}។` : '',
    authorTitle: 'អ្នកធ្វើរបាយការណ៍',
    author: v.writtenBy,
    reviewers: [{ head: `បានពិនិត្យ និងបញ្ជូនមក${to} ដើម្បីពិនិត្យ និងផ្តល់អនុសាសន៍ណែនាំ។`, title: 'អធិបតីកិច្ចប្រជុំ', name: chair }],
  }
}

/** The fixed closing lines, which name the recipient. */
export const endLines = (to: string) => [
  `សេចក្តីដូចបានគោរពជម្រាបជូនខាងលើ សូម${to} មេត្តាជ្រាបជារបាយការណ៍ និងផ្តល់អនុសាសន៍ណែនាំដ៏ខ្ពង់ខ្ពស់សម្រាប់អនុវត្តបន្ត។`,
  `សូម${to} មេត្តាទទួលនូវការគោរពដ៏ខ្ពង់ខ្ពស់អំពីខ្ញុំ។`,
]

/**
 * Where each signature goes on the two-column grid, as on the NIS template: the author on the right of the first row
 * with the first reviewer on its left, then each later reviewer on a row of its own, alternating right and left.
 */
export function sigSlots(reviewers: number): { who: 'author' | number; col: 1 | 2; row: number }[] {
  const out: { who: 'author' | number; col: 1 | 2; row: number }[] = [{ who: 'author', col: 2, row: 1 }]
  for (let i = 0; i < reviewers; i++) out.push({ who: i, col: i === 0 ? 1 : i % 2 === 1 ? 2 : 1, row: i === 0 ? 1 : i + 1 })
  return out
}

/** "របាយការណ៍-<title>.docx", without characters file systems reject. */
export const reportName = (title: string) => `របាយការណ៍-${title.replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60)}.docx`

/** The signing date left to write by hand, with less room for the lunar month so the line fits a half-width column. */
export const reportHandDate = (ms: number) => handDate(ms, 7, 10, 20)
