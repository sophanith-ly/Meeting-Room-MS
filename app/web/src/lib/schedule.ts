// «កាលវិភាគរបស់ខ្ញុំ» (issue #9): my bookings, invitations I accepted or still have to answer, and entries
// logged in my schedule, in one list. Pure helpers (no Firebase), unit-tested in tests/schedule.unit.test.ts.
// The rules are enforced by Cloud Functions (functions/src/entry.ts) and firestore.rules.
import type { Booking, Slot } from './booking'
import type { Invite } from './meeting'

// Same time helpers as lib/booking.ts, kept here so this file stays free of Firebase (and unit-testable).
const at = (date: string, hm: string) => Date.parse(`${date}T${hm}:00+07:00`)
const dayOf = (ms: number) => new Date(ms + 7 * 3600e3).toISOString().slice(0, 10)
const today = () => dayOf(Date.now())
const weekday = (date: string) => new Date(date + 'T00:00:00Z').getUTCDay()
const plusDays = (date: string, n: number) => dayOf(at(date, '12:00') + n * 86400e3)
const LIVE = ['pending', 'approved', 'take-pending']

export const KINDS = ['IN', 'EX', 'ON', 'PB'] as const
export const PRIVACY = ['pub', 'dept', 'sec'] as const
export const RANGES = ['all', 'today', 'tomorrow', 'week', 'next', 'month'] as const
export const RESTORE_DAYS = 30
export type Kind = (typeof KINDS)[number]
export type Privacy = (typeof PRIVACY)[number]
export type Range = (typeof RANGES)[number]

/** Busy doc: entries/{id}. Only the time, never the topic. */
export interface EntryBusy { id: string; owner: string; createdBy: string; slots: Slot[]; deleted: boolean; deletedAt: number | null; deletedBy: string | null }
/** Details doc: entryDetails/{id}, readable as the privacy level allows. */
export interface EntryDetails {
  owner: string; ownerName: string; createdBy: string; createdByName?: string; updatedByName?: string; deletedByName?: string
  kind: Kind; privacy: Privacy; depts: string[]; title: string; place: string; link: string; chair: string; contact: string; notes: string
}

export interface Item {
  key: string
  source: 'booking' | 'invite' | 'entry'
  id: string // booking id, or entry id
  kind: Kind
  privacy: Privacy
  title: string | null // null: confidential, or details not readable
  place: string
  chair: string
  slots: Slot[]
  status: string // booking status, invite reply, or 'entry'
  by: string // who logged an entry ('' when it is mine)
  mine: boolean // I may edit / delete it here (an entry I own or logged)
}

export interface EntryForm {
  owner: string // '' = myself
  kind: Kind
  privacy: Privacy
  depts: string[]
  date: string
  endDate: string
  start: string
  end: string
  title: string
  place: string
  link: string
  chair: string
  contact: string
  notes: string
}

export const emptyEntry = (date = today()): EntryForm => ({
  owner: '', kind: 'IN', privacy: 'pub', depts: [], date, endDate: date, start: '09:00', end: '10:00', title: '', place: '', link: '', chair: '', contact: '', notes: '',
})

/** A booking's format as a schedule type: in a room (or hybrid) is in-house, outside is external. */
export const kindOfFormat = (format: string): Kind => (format === 'online' ? 'ON' : format === 'outside' ? 'EX' : 'IN')

export function fromBooking(b: Booking, title: string | null): Item {
  return {
    key: 'b:' + b.id, source: 'booking', id: b.id, kind: kindOfFormat(b.format), privacy: b.secret ? 'sec' : 'pub', title: title ?? b.title,
    place: b.roomName ?? '', chair: '', slots: b.slots, status: b.status, by: '', mine: false,
  }
}

export function fromInvite(i: Invite): Item {
  return {
    key: 'i:' + i.id, source: 'invite', id: i.bookingId, kind: kindOfFormat(i.format), privacy: i.secret ? 'sec' : 'pub', title: i.title,
    place: i.roomName ?? '', chair: '', slots: [{ start: i.start, end: i.end }], status: i.reply, by: '', mine: false,
  }
}

export function fromEntry(e: EntryBusy, d: EntryDetails | null, me: string): Item {
  return {
    key: 'e:' + e.id, source: 'entry', id: e.id, kind: d?.kind ?? 'PB', privacy: d?.privacy ?? 'sec', title: d?.title ?? null,
    place: d ? (d.kind === 'ON' ? d.link : d.place) : '', chair: d?.chair ?? '', slots: e.slots, status: 'entry',
    by: e.createdBy !== me ? d?.createdByName ?? '' : '', mine: e.owner === me || e.createdBy === me,
  }
}

/**
 * Everything on my schedule, earliest first. A meeting I organise and was also invited to shows once (as the booking).
 * Closed bookings, cancelled invitations and ones I declined or delegated are left out.
 */
export function mergeItems(bookings: Item[], invites: (Item & { cancelled?: boolean })[], entries: Item[]): Item[] {
  const mineB = bookings.filter((b) => LIVE.includes(b.status))
  const have = new Set(mineB.map((b) => b.id))
  const inv = invites.filter((i) => !i.cancelled && ['yes', 'wait'].includes(i.status) && !have.has(i.id))
  return [...mineB, ...inv, ...entries].sort((a, b) => a.slots[0].start - b.slots[0].start || a.key.localeCompare(b.key))
}

/** First and last day (inclusive) a range covers, from `day` (Phnom Penh). Weeks start on Monday. */
export function rangeDays(r: Range, day: string): { from: string; to: string } {
  const monday = plusDays(day, -((weekday(day) + 6) % 7))
  switch (r) {
    case 'today': return { from: day, to: day }
    case 'tomorrow': return { from: plusDays(day, 1), to: plusDays(day, 1) }
    case 'week': return { from: day, to: plusDays(monday, 6) }
    case 'next': return { from: plusDays(monday, 7), to: plusDays(monday, 13) }
    case 'month': {
      const next = new Date(Date.UTC(+day.slice(0, 4), +day.slice(5, 7), 1)).toISOString().slice(0, 10)
      return { from: day, to: plusDays(next, -1) }
    }
    default: return { from: day, to: '9999-12-31' }
  }
}

export interface DayRow { item: Item; slot: Slot; n: number; of: number; clash: boolean }
export interface DayGroup { day: string; rows: DayRow[] }

/**
 * Upcoming items grouped by day, one row per day an item covers (a 3-day workshop shows on each day as 1/3, 2/3, 3/3).
 * Rows that have ended are dropped. `clash` marks rows that overlap another row the same day.
 */
export function groupByDay(items: Item[], r: Range, now: number, kind: Kind | 'all' = 'all'): DayGroup[] {
  const { from, to } = rangeDays(r, dayOf(now))
  const byDay = new Map<string, DayRow[]>()
  for (const item of items) {
    if (kind !== 'all' && item.kind !== kind) continue
    item.slots.forEach((slot, i) => {
      const day = dayOf(slot.start)
      if (slot.end <= now || day < from || day > to) return
      const rows = byDay.get(day) ?? []
      rows.push({ item, slot, n: i + 1, of: item.slots.length, clash: false })
      byDay.set(day, rows)
    })
  }
  return [...byDay.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([day, rows]) => {
    rows.sort((a, b) => a.slot.start - b.slot.start)
    for (const a of rows) a.clash = rows.some((b) => b !== a && a.slot.start < b.slot.end && b.slot.start < a.slot.end)
    return { day, rows }
  })
}

/** Days left before a deleted entry is purged (0 = today is the last day). */
export const daysLeft = (deletedAt: number, now: number) => Math.max(0, RESTORE_DAYS - Math.ceil((now - deletedAt) / 86400e3))

export function formFromEntry(e: EntryBusy, d: EntryDetails): EntryForm {
  const first = e.slots[0], last = e.slots[e.slots.length - 1]
  const hm = (ms: number) => new Date(ms + 7 * 3600e3).toISOString().slice(11, 16)
  return {
    owner: e.owner, kind: d.kind, privacy: d.privacy, depts: [...d.depts], date: dayOf(first.start), endDate: dayOf(last.start),
    start: hm(first.start), end: hm(first.end), title: d.title, place: d.place, link: d.link, chair: d.chair, contact: d.contact, notes: d.notes,
  }
}

/** The same checks as functions/src/entry.ts entryErrors, so the form can show them before saving. */
export function entryFormErrors(f: EntryForm): string[] {
  const out: string[] = []
  if (!f.title.trim()) out.push('title-missing')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.date)) out.push('date-bad')
  else if (f.endDate && f.endDate < f.date) out.push('end-date-before')
  else if (f.endDate && (at(f.endDate, '12:00') - at(f.date, '12:00')) / 86400e3 >= 14) out.push('too-many-days')
  if (!/^\d{2}:\d{2}$/.test(f.start) || !/^\d{2}:\d{2}$/.test(f.end)) out.push('time-bad')
  else if (f.end <= f.start) out.push('end-before-start')
  if (f.kind !== 'PB' && f.privacy === 'dept' && !f.depts.length) out.push('depts-missing')
  if (f.kind === 'ON' && f.link && !/^https:\/\/\S+$/.test(f.link.trim())) out.push('link-bad')
  return out
}

/**
 * Home page month calendar (UX review, 14 Dec 2026): the days of month `ym` ('2026-12') in weeks starting on Monday,
 * with null for the blank cells before the 1st and after the last day.
 */
export function monthCells(ym: string): (string | null)[] {
  const first = ym + '-01'
  const lead = (weekday(first) + 6) % 7
  const out: (string | null)[] = Array(lead).fill(null)
  for (let d = first; d.slice(0, 7) === ym; d = plusDays(d, 1)) out.push(d)
  while (out.length % 7) out.push(null)
  return out
}

/** The month before or after `ym`. */
export const shiftMonth = (ym: string, n: number) => {
  const d = new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1))
  return d.toISOString().slice(0, 7)
}

/** Each day of the month that has at least one of these items, with how many. */
export function daysWithItems(items: Item[], ym: string): Map<string, number> {
  const out = new Map<string, number>()
  for (const it of items) {
    for (const s of it.slots) {
      const d = dayOf(s.start)
      if (d.slice(0, 7) === ym) out.set(d, (out.get(d) ?? 0) + 1)
    }
  }
  return out
}
