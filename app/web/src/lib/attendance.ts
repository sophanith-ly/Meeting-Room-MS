// QR attendance in the app (spec M3 §3). Same rules as functions/src/attendance.ts; the server checks again.
// No Firebase imports here, so the scan rules can be unit-tested.
import { guessGender } from './gender'
export interface Slot { start: number; end: number }
const dayOf = (ms: number) => new Date(ms + 7 * 3600e3).toISOString().slice(0, 10)

export const LATE_MS = 10 * 60000
export const qrText = (bookingId: string, code: string) => `NIS-A1:${bookingId}:${code}`
export function parseQr(text: string): { bookingId: string; code: string } | null {
  const m = /^NIS-A1:([\w-]{1,128}):([\w-]{8,64})$/.exec(text.trim())
  return m ? { bookingId: m[1], code: m[2] } : null
}
export const slotOn = (slots: Slot[], day: string) => slots.find((s) => dayOf(s.start) === day) ?? null
export const isLate = (at: number, slot: Slot) => at > slot.start + LATE_MS

export interface RosterPerson { uid: string; name: string; rank: string; dept: string | null; role: string; reply: string; code: string | null; gender?: string }
export interface RosterGuest { id: string; name: string; org: string; gender?: string; code?: string | null; category?: string; band?: { km: string; bg: string; fg: string } | null }
export interface Roster {
  bookingId: string
  status: string
  slots: Slot[]
  title: string | null
  roomName: string | null
  scanners: string[]
  people: RosterPerson[]
  guests: RosterGuest[]
  /** "cardSet": a card list made on its own, before or without a meeting (issue #35). */
  kind?: 'cardSet'
  /** No start time was given, so nobody counts as late. */
  noLate?: boolean
}
export interface Attendance {
  id: string
  bookingId: string
  day: string
  uid: string
  name: string
  rank: string
  dept: string | null
  role: string
  at: number
  late: boolean
  method: 'qr' | 'hand' | 'walkin'
  by: string
  invited: boolean
}

export type Verdict =
  | { kind: 'ok' | 'late'; person: RosterPerson; at: number; guest?: boolean; category?: string }
  | { kind: 'dup'; person: RosterPerson; prev: Attendance; guest?: boolean }
  | { kind: 'other' | 'unknown' | 'bad' | 'not-today' }

/** What a scanned QR means for this meeting today. Nothing is written for anything but ok and late. */
export function judge(text: string, bookingId: string, roster: Pick<Roster, 'people' | 'slots'> & { guests?: RosterGuest[]; noLate?: boolean }, present: Map<string, Attendance>, now: number): Verdict {
  const q = parseQr(text)
  if (!q) return { kind: 'bad' }
  if (q.bookingId !== bookingId) return { kind: 'other' }
  const slot = slotOn(roster.slots, dayOf(now))
  if (!slot) return { kind: 'not-today' }
  let person = roster.people.find((p) => p.code === q.code)
  // An external guest's QR comes from their guest card (issue #1).
  const g = person ? undefined : (roster.guests ?? []).find((x) => x.code && x.code === q.code)
  if (g) person = { uid: g.id, name: g.name, rank: '', dept: null, role: 'member', reply: 'yes', code: g.code ?? null }
  if (!person) return { kind: 'unknown' }
  const guest = !!g
  const prev = present.get(person.uid)
  if (prev) return { kind: 'dup', person, prev, guest }
  return { kind: !roster.noLate && isLate(now, slot) ? 'late' : 'ok', person, at: now, guest, category: g?.category }
}

export const attendanceId = (bookingId: string, day: string, uid: string) => `${bookingId}_${day}_${uid}`

const KM_DIGITS = '០១២៣៤៥៦៧៨៩'
const kmNum = (s: string | number) => String(s).replace(/\d/g, (d) => KM_DIGITS[+d])
const hm = (ms: number) => new Date(ms + 7 * 3600e3).toISOString().slice(11, 16)

/**
 * The attendance report as sheet rows (Khmer): one row per person on the list (staff, then guests in list order),
 * then walk-ins; their gender; one column per day with the arrival time ("យឺត" when late, "អវត្តមាន" when absent);
 * a count per person, a total row per day and how many of those were women. `who(rank, role)` turns a staff
 * member's rank and role into words; `genders` holds staff genders as they are now (users/{uid}.gender).
 */
export function attendanceSheet(r: Pick<Roster, 'slots' | 'people' | 'guests' | 'kind' | 'noLate'>, records: Attendance[], who: (rank: string, role: string) => string, genders: Map<string, string> = new Map()): string[][] {
  const days = r.slots.map((s) => dayOf(s.start))
  const at = new Map(records.map((a) => [a.day + '|' + a.uid, a]))
  const rows: { uid: string; name: string; sub: string; cat: string; gender: string; walkin?: boolean }[] = [
    ...r.people.map((p) => ({ uid: p.uid, name: p.name, sub: who(p.rank, p.role), cat: '', gender: genders.get(p.uid) || p.gender || '' })),
    ...(r.guests ?? []).map((g) => ({ uid: g.id, name: g.name, sub: g.org, cat: g.band?.km ?? (r.kind === 'cardSet' ? '' : 'ភ្ញៀវ'), gender: g.gender || guessGender(g.name) })),
  ]
  const known = new Set(rows.map((x) => x.uid))
  const extra = new Map<string, Attendance>()
  for (const a of records) if (!known.has(a.uid) && !extra.has(a.uid)) extra.set(a.uid, a)
  for (const a of extra.values()) rows.push({ uid: a.uid, name: a.name, sub: a.rank ? who(a.rank, a.role) : '', cat: 'មកដោយមិនមានក្នុងបញ្ជី', gender: genders.get(a.uid) || guessGender(a.name), walkin: true })
  const dayHead = days.map((d) => `${kmNum(d.slice(8, 10))}/${kmNum(d.slice(5, 7))}/${kmNum(d.slice(0, 4))}`)
  const out: string[][] = [['ល.រ', 'ឈ្មោះ', 'ភេទ', 'មុខតំណែង / អង្គភាព', 'ប្រភេទ', ...dayHead, 'ចំនួនថ្ងៃមក']]
  const perDay = days.map(() => 0)
  const womenPerDay = days.map(() => 0)
  rows.forEach((x, i) => {
    let came = 0
    const cells = days.map((d, k) => {
      const a = at.get(d + '|' + x.uid)
      if (!a) return 'អវត្តមាន'
      came++
      perDay[k]++
      if (x.gender === 'f') womenPerDay[k]++
      return kmNum(hm(a.at)) + (a.late && !r.noLate ? ' (យឺត)' : '')
    })
    out.push([kmNum(i + 1), x.name, GENDER_KM[x.gender] ?? '', x.sub, x.cat, ...cells, `${kmNum(came)} / ${kmNum(days.length)}`])
  })
  const women = rows.filter((x) => x.gender === 'f').length
  out.push(['', 'សរុបមកដល់', '', '', '', ...perDay.map((v) => `${kmNum(v)} / ${kmNum(rows.length)}`), ''])
  out.push(['', 'ក្នុងនោះស្ត្រី', '', '', '', ...womenPerDay.map((v) => `${kmNum(v)} / ${kmNum(women)}`), ''])
  return out
}
const GENDER_KM: Record<string, string> = { m: 'ប្រុស', f: 'ស្រី' }
