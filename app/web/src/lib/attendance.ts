// QR attendance in the app (spec M3 §3). Same rules as functions/src/attendance.ts; the server checks again.
// No Firebase imports here, so the scan rules can be unit-tested.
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

export interface RosterPerson { uid: string; name: string; rank: string; dept: string | null; role: string; reply: string; code: string | null }
export interface RosterGuest { id: string; name: string; org: string; code?: string | null; category?: string; band?: { km: string; bg: string; fg: string } | null }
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
