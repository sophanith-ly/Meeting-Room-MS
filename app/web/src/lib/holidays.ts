// Holiday list helpers: Khmer numerals, date labels, parsing pasted lists, grouping days into ranges.
// One Firestore doc per day: holidays/{YYYY-MM-DD} { date, name, year }.

const KM_DIGITS = '០១២៣៤៥៦៧៨៩'
export const MONTHS_KM = ['មករា', 'កុម្ភៈ', 'មីនា', 'មេសា', 'ឧសភា', 'មិថុនា', 'កក្កដា', 'សីហា', 'កញ្ញា', 'តុលា', 'វិច្ឆិកា', 'ធ្នូ']
export const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export const kmNum = (v: number | string) => String(v).replace(/\d/g, (d) => KM_DIGITS[+d])
export const toLatinDigits = (s: string) => s.replace(/[០-៩]/g, (d) => String(KM_DIGITS.indexOf(d)))
export const num = (v: number | string, lang: string) => (lang === 'km' ? kmNum(v) : String(v))

export function iso(y: number, m: number, d: number): string | null {
  const dt = new Date(Date.UTC(y, m - 1, d))
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null
  return dt.toISOString().slice(0, 10)
}

export function addDays(date: string, n: number): string {
  const dt = new Date(date + 'T00:00:00Z')
  dt.setUTCDate(dt.getUTCDate() + n)
  return dt.toISOString().slice(0, 10)
}

/** Every date from start to end inclusive (max 31 days). */
export function daysBetween(start: string, end: string): string[] {
  const out: string[] = []
  for (let d = start; d <= end && out.length < 31; d = addDays(d, 1)) out.push(d)
  return out
}

function monthOf(word: string): number {
  const w = word.toLowerCase()
  const km = MONTHS_KM.indexOf(word)
  if (km >= 0) return km + 1
  const en = MONTHS_EN.findIndex((m) => w.startsWith(m.toLowerCase()))
  return en >= 0 ? en + 1 : 0
}

export interface ParsedLine {
  line: string
  dates: string[]
  name: string
  error?: 'format' | 'date'
}

/**
 * One holiday per line, for example:
 *   ១៤-១៥-១៦ មេសា ២០២៧ ពិធីបុណ្យចូលឆ្នាំថ្មី   (Khmer digits and month)
 *   14-16 April 2027 Khmer New Year
 *   9 Nov Independence Day                     (year defaults to `year`)
 *   2027-04-14 Khmer New Year  /  2027-04-14 – 2027-04-16 Khmer New Year
 * "a-b" is a range, "a, b" a list.
 */
export function parseHolidayLines(text: string, year: number): ParsedLine[] {
  const out: ParsedLine[] = []
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line) continue
    const s = toLatinDigits(line).replace(/[–—]/g, '-').replace(/\s+/g, ' ')

    const isoM = s.match(/^(\d{4}-\d{2}-\d{2})(?: ?- ?(\d{4}-\d{2}-\d{2}))? (.+)$/)
    if (isoM) {
      const [a, b] = [isoM[1], isoM[2] ?? isoM[1]]
      const okA = iso(+a.slice(0, 4), +a.slice(5, 7), +a.slice(8, 10))
      const okB = iso(+b.slice(0, 4), +b.slice(5, 7), +b.slice(8, 10))
      if (!okA || !okB || okB < okA) out.push({ line, dates: [], name: isoM[3], error: 'date' })
      else out.push({ line, dates: daysBetween(okA, okB), name: isoM[3].trim() })
      continue
    }

    const m = s.match(/^(\d{1,2}(?: ?[-,] ?\d{1,2})*) (\S+) (?:(\d{4}) )?(.+)$/)
    const month = m ? monthOf(m[2]) : 0
    if (!m || !month) {
      out.push({ line, dates: [], name: '', error: 'format' })
      continue
    }
    const y = m[3] ? +m[3] : year
    const dates: string[] = []
    let bad = false
    for (const group of m[1].split(',')) {
      const parts = group.split('-').map((p) => +p.trim())
      const from = iso(y, month, parts[0])
      const to = iso(y, month, parts[parts.length - 1])
      if (!from || !to || to < from) bad = true
      else dates.push(...daysBetween(from, to))
    }
    out.push(bad ? { line, dates: [], name: m[4].trim(), error: 'date' } : { line, dates: [...new Set(dates)].sort(), name: m[4].trim() })
  }
  return out
}

export interface Holiday {
  date: string
  name: string
}
export interface HolidayGroup {
  start: string
  end: string
  name: string
  dates: string[]
}

/** Consecutive days with the same name become one range. */
export function groupHolidays(list: Holiday[]): HolidayGroup[] {
  const sorted = [...list].sort((a, b) => a.date.localeCompare(b.date))
  const groups: HolidayGroup[] = []
  for (const h of sorted) {
    const last = groups[groups.length - 1]
    if (last && last.name === h.name && addDays(last.end, 1) === h.date) {
      last.end = h.date
      last.dates.push(h.date)
    } else groups.push({ start: h.date, end: h.date, name: h.name, dates: [h.date] })
  }
  return groups
}

/** "១៤–១៦ មេសា", "30 Apr – 2 May", with the year when asked. */
export function rangeLabel(start: string, end: string, lang: string, withYear = false): string {
  const [y1, m1, d1] = start.split('-').map(Number)
  const [y2, m2, d2] = end.split('-').map(Number)
  const mon = (m: number) => (lang === 'km' ? MONTHS_KM : MONTHS_EN)[m - 1]
  const yr = withYear ? ' ' + num(y2, lang) : ''
  if (start === end) return `${num(d1, lang)} ${mon(m1)}${yr}`
  if (y1 === y2 && m1 === m2) return `${num(d1, lang)}–${num(d2, lang)} ${mon(m1)}${yr}`
  return `${num(d1, lang)} ${mon(m1)} – ${num(d2, lang)} ${mon(m2)}${yr}`
}

/** Last year's days moved to the same date this year (29 Feb is dropped). Lunar holidays must be checked by hand. */
export function copyToYear(list: Holiday[], year: number): Holiday[] {
  return list.flatMap((h) => {
    const d = iso(year, +h.date.slice(5, 7), +h.date.slice(8, 10))
    return d ? [{ date: d, name: h.name }] : []
  })
}
