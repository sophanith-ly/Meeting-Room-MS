// «ប្រតិទិនថ្នាក់ដឹកនាំ» (issue #10, design/canvas/build/leaders.py): who among the leaders is busy or free in a week,
// a common free time for several of them, and the weekly programme to print. Pure helpers (no Firebase),
// unit-tested in tests/leaders.unit.test.ts. What each person may read is decided by firestore.rules:
// a confidential meeting or entry the reader may not see arrives with no title and shows as "Busy".
import type { Booking, Slot } from './booking'
import type { EntryBusy, EntryDetails, Kind } from './schedule'

const at = (date: string, hm: string) => Date.parse(`${date}T${hm}:00+07:00`)
const dayOf = (ms: number) => new Date(ms + 7 * 3600e3).toISOString().slice(0, 10)
const hmOf = (ms: number) => new Date(ms + 7 * 3600e3).toISOString().slice(11, 16)
const plusDays = (date: string, n: number) => dayOf(at(date, '12:00') + n * 86400e3)
const weekday = (date: string) => new Date(date + 'T00:00:00Z').getUTCDay()
const LIVE = ['pending', 'approved', 'take-pending']

/** Leaders shown on the calendar, in this order. */
export const LEADER_RANKS = ['chair', 'dg', 'ddg', 'head']
export const DAY_START = '08:00'
export const DAY_END = '17:00'
export const MIN_FREE = 30 * 60e3

export interface Leader { id: string; name: string; title: string; rank: string }
export interface Acting { uid: string; as: string; from: string; to: string; active?: boolean }
/** One thing in a leader's day. `title` null = the reader may not see it ("Busy"). */
export interface CellItem { key: string; kind: Kind; title: string | null; start: number; end: number; allDay: boolean }
export interface Row { leader: Leader; acting: Acting | null; days: string[]; cells: CellItem[][] }

/** Monday of the week `day` falls in. */
export const mondayOf = (day: string) => plusDays(day, -((weekday(day) + 6) % 7))
/** The five working days, Monday to Friday. */
export const weekDays = (monday: string) => [0, 1, 2, 3, 4].map((i) => plusDays(monday, i))

export function sortLeaders(list: Leader[]): Leader[] {
  return list.filter((l) => LEADER_RANKS.includes(l.rank)).sort((a, b) => LEADER_RANKS.indexOf(a.rank) - LEADER_RANKS.indexOf(b.rank) || a.name.localeCompare(b.name))
}

const kindOfFormat = (format: string): Kind => (format === 'online' ? 'ON' : format === 'outside' ? 'EX' : 'IN')
const covers = (s: Slot, day: string) => s.end > at(day, '00:00') && s.start < at(day, '00:00') + 86400e3
const isAllDay = (s: Slot, day: string) => s.start <= at(day, DAY_START) && s.end >= at(day, DAY_END)

/** Each leader's items for each day. A booking counts for everyone on it (booker, the leader it is for, invitees). */
export function buildRows(
  leaders: Leader[], days: string[], bookings: Booking[], titles: Record<string, string>,
  entries: EntryBusy[], details: Record<string, EntryDetails | null>, actings: Acting[],
): Row[] {
  const first = days[0], last = days[days.length - 1]
  return sortLeaders(leaders).map((leader) => {
    const items: (CellItem & { day: string })[] = []
    for (const b of bookings) {
      if (!LIVE.includes(b.status) || !b.people?.includes(leader.id)) continue
      const title = b.secret ? titles[b.id] || null : b.title
      for (const s of b.slots) for (const day of days) if (covers(s, day)) items.push({ key: 'b:' + b.id + ':' + s.start, kind: kindOfFormat(b.format), title, start: s.start, end: s.end, allDay: isAllDay(s, day), day })
    }
    for (const e of entries) {
      if (e.deleted || e.owner !== leader.id) continue
      const d = details[e.id] ?? null
      for (const s of e.slots) for (const day of days) if (covers(s, day)) items.push({ key: 'e:' + e.id + ':' + s.start, kind: d?.kind ?? 'PB', title: d?.title ?? null, start: s.start, end: s.end, allDay: isAllDay(s, day), day })
    }
    const acting = actings.find((a) => a.uid === leader.id && a.active !== false && a.from <= last && a.to >= first) ?? null
    return {
      leader, acting, days,
      cells: days.map((day) => items.filter((i) => i.day === day).sort((a, b) => a.start - b.start).map(({ day: _d, ...i }) => i)),
    }
  })
}

/** Times inside working hours when everyone picked is free, at least 30 minutes, from `now` on. */
export function commonFree(rows: Row[], picked: string[], days: string[], now: number, holidays: Record<string, string> = {}): { day: string; start: number; end: number }[] {
  const chosen = rows.filter((r) => picked.includes(r.leader.id))
  if (!chosen.length) return []
  const out: { day: string; start: number; end: number }[] = []
  for (const day of days) {
    if (holidays[day]) continue
    const busy = chosen.flatMap((r) => r.cells[r.days.indexOf(day)] ?? []).map((c) => [c.start, c.end] as const).sort((a, b) => a[0] - b[0])
    let from = Math.max(at(day, DAY_START), Math.ceil(now / (15 * 60e3)) * 15 * 60e3)
    const end = at(day, DAY_END)
    for (const [s, e] of busy) {
      if (s > from && Math.min(s, end) - from >= MIN_FREE) out.push({ day, start: from, end: Math.min(s, end) })
      from = Math.max(from, e)
      if (from >= end) break
    }
    if (end - from >= MIN_FREE) out.push({ day, start: from, end })
  }
  return out
}

export const timeOf = (c: { start: number; end: number }) => `${hmOf(c.start)}–${hmOf(c.end)}`
export { hmOf }
