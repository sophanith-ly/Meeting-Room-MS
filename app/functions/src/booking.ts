// Booking rules (spec M2). Pure: no Firestore here, so every rule is unit-tested.
// Times are Phnom Penh (UTC+7, no daylight saving). Slots are [start, end) in milliseconds.
import { isActingNow, type Acting } from './claims'

export const RANK_ORDER = ['chair', 'dg', 'ddg', 'head', 'dhead', 'ohead', 'odhead', 'staff', 'assistant']
export const TOP = ['chair', 'dg'] // book with no approval, take rooms at once
export const BOOK_BY_RANK = ['chair', 'dg', 'ddg', 'head'] // may book without the can_book permission
export const FORMATS = ['room', 'online', 'hybrid', 'outside'] as const
export const TYPES = ['regular', 'technical', 'workshop', 'training', 'guests'] as const
export const LAYOUTS = ['u', 'round', 'class', 'board', 'theatre'] as const
export const SERVICES = ['water', 'coffee', 'mic', 'plates', 'banner', 'print'] as const
export const LIVE = ['pending', 'approved', 'take-pending'] // these hold the room
export const MAX_DAYS = 14

export interface Slot { start: number; end: number }
export interface BookingInput {
  title: string
  purpose: string
  type: string
  secret: boolean
  format: string
  roomId: string | null
  date: string
  endDate: string
  start: string
  end: string
  headcount: number
  onBehalfOf: string | null
  dept: string | null
  platform: string
  link: string
  address: string
  layout: string | null
  services: string[]
  portable: Record<string, number>
  securityNotice: boolean
  prepNotes: string
}
export interface Rules { bufferMin: number; horizonDays: number; maxHours: number; urgentHours: number; approvalReminderHours: number }
export const DEFAULT_RULES: Rules = { bufferMin: 15, horizonDays: 90, maxHours: 9, urgentHours: 24, approvalReminderHours: 4 }

const DATE = /^\d{4}-\d{2}-\d{2}$/
const HM = /^([01]\d|2[0-3]):[0-5]\d$/
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
const DAY = 86400000

export const at = (date: string, hm: string) => Date.parse(`${date}T${hm}:00+07:00`)
export const dayOf = (ms: number) => new Date(ms + 7 * 3600000).toISOString().slice(0, 10)

/** Clean what the app sent; unknown values become safe defaults, then `inputErrors` judges the rest. */
export function cleanInput(raw: unknown): BookingInput {
  const r = (raw ?? {}) as Record<string, unknown>
  const pick = <T extends string>(v: unknown, list: readonly T[], def: T | null) => (list.includes(v as T) ? (v as T) : def)
  const portable: Record<string, number> = {}
  if (r.portable && typeof r.portable === 'object') {
    for (const [k, v] of Object.entries(r.portable as object)) if (/^[\w-]{1,40}$/.test(k) && Number.isInteger(v) && v > 0 && v <= 50) portable[k] = v
  }
  const format = pick(r.format, FORMATS, 'room')!
  const date = str(r.date, 10)
  return {
    title: str(r.title, 150),
    purpose: str(r.purpose, 1000),
    type: pick(r.type, TYPES, 'regular')!,
    secret: r.secret === true,
    format,
    roomId: format === 'room' || format === 'hybrid' ? str(r.roomId, 100) || null : null,
    date,
    endDate: str(r.endDate, 10) || date,
    start: str(r.start, 5),
    end: str(r.end, 5),
    headcount: Number.isInteger(r.headcount) ? (r.headcount as number) : 0,
    onBehalfOf: str(r.onBehalfOf, 100) || null,
    dept: str(r.dept, 40) || null,
    platform: format === 'online' || format === 'hybrid' ? str(r.platform, 40) : '',
    link: format === 'online' || format === 'hybrid' ? str(r.link, 500) : '',
    address: format === 'outside' ? str(r.address, 300) : '',
    layout: format === 'room' || format === 'hybrid' ? pick(r.layout, LAYOUTS, null) : null,
    services: format === 'room' || format === 'hybrid' ? [...new Set((Array.isArray(r.services) ? r.services : []).filter((s) => SERVICES.includes(s)))] : [],
    portable: format === 'room' || format === 'hybrid' ? portable : {},
    securityNotice: r.securityNotice !== false,
    prepNotes: str(r.prepNotes, 1000),
  }
}

/** One slot per day from date to endDate, same hours each day (multi-day workshops). */
export function slotsOf(b: Pick<BookingInput, 'date' | 'endDate' | 'start' | 'end'>): Slot[] {
  if (!DATE.test(b.date) || !DATE.test(b.endDate) || !HM.test(b.start) || !HM.test(b.end)) return []
  const out: Slot[] = []
  for (let d = at(b.date, '00:00'); d <= at(b.endDate, '00:00') && out.length <= MAX_DAYS; d += DAY) {
    const day = dayOf(d)
    out.push({ start: at(day, b.start), end: at(day, b.end) })
  }
  return out
}

export function inputErrors(b: BookingInput, rules: Rules, now: number): string[] {
  const e: string[] = []
  if (!b.title) e.push('title-missing')
  const slots = slotsOf(b)
  if (!slots.length || b.end <= b.start) e.push('time-bad')
  else {
    if (b.endDate < b.date) e.push('time-bad')
    if (slots.length > MAX_DAYS) e.push('too-many-days')
    if (slots[0].start < now) e.push('in-past')
    if (slots[slots.length - 1].start > now + rules.horizonDays * DAY) e.push('too-far')
    if (slots[0].end - slots[0].start > rules.maxHours * 3600000) e.push('too-long')
  }
  if ((b.format === 'room' || b.format === 'hybrid') && !b.roomId) e.push('room-missing')
  if (b.headcount < 1 || b.headcount > 2000) e.push('headcount-bad')
  if ((b.format === 'online' || b.format === 'hybrid') && b.link && !/^https:\/\/\S+$/.test(b.link)) e.push('link-bad')
  if (b.format === 'outside' && !b.address) e.push('address-missing')
  return [...new Set(e)]
}

/** Highest of the person's own rank and any acting rank that is in force now. */
export function effectiveRank(rank: string, acting: Acting[] | undefined, now: number): string {
  const held = [rank, ...RANK_ORDER.filter((r) => isActingNow(acting, r, now))]
  return held.filter((r) => RANK_ORDER.includes(r)).sort((a, b) => RANK_ORDER.indexOf(a) - RANK_ORDER.indexOf(b))[0] ?? rank
}
export const level = (rank: string) => (RANK_ORDER.includes(rank) ? RANK_ORDER.indexOf(rank) : RANK_ORDER.length)

export function mayBook(rank: string, perms: Record<string, boolean> | undefined, admin: boolean): boolean {
  return admin || BOOK_BY_RANK.includes(rank) || perms?.can_book === true
}

/** Room rule set by the Admin (M1): everyone, leaders, or the Director General's office. */
export function roomAllows(bookRule: string, forRank: string): boolean {
  if (bookRule === 'dg') return TOP.includes(forRank)
  if (bookRule === 'leaders') return BOOK_BY_RANK.includes(forRank)
  return true
}

/** Online and outside meetings use no room, and the Chair and Director General book with no approval. */
export function needsApproval(format: string, forRank: string): boolean {
  return (format === 'room' || format === 'hybrid') && !TOP.includes(forRank)
}

/** Slots clash if they overlap once the buffer between meetings is added. */
export function clash(a: Slot[], b: Slot[], bufferMs: number): boolean {
  return a.some((x) => b.some((y) => x.start < y.end + bufferMs && y.start < x.end + bufferMs))
}

/** Taking a room from an earlier booking: now (Chair, DG), with Admin's OK (other higher rank), or not at all. */
export function takeMode(myRank: string, theirRank: string): 'now' | 'admin' | 'no' {
  if (level(myRank) >= level(theirRank)) return 'no'
  return TOP.includes(myRank) ? 'now' : 'admin'
}

/** Approve: can_approve any time; a backup approver once the request is overdue or urgent. Never one's own. */
export function mayApprove(
  uid: string,
  perms: Record<string, boolean> | undefined,
  b: { bookedBy: string; onBehalfOf?: string | null; createdAt: number; start: number },
  rules: Rules,
  now: number,
): 'ok' | 'own' | 'not-approver' {
  if (b.bookedBy === uid || b.onBehalfOf === uid) return 'own'
  if (perms?.can_approve) return 'ok'
  const overdue = now - b.createdAt >= rules.approvalReminderHours * 3600000
  const urgent = b.start - now <= rules.urgentHours * 3600000
  return perms?.backup_approver && (overdue || urgent) ? 'ok' : 'not-approver'
}

/** Portable items free during `slots`: total minus in repair minus what overlapping live bookings borrow. */
export function portableShort(
  want: Record<string, number>,
  stock: Record<string, { total: number; repair: number }>,
  others: { slots: Slot[]; portable?: Record<string, number> }[],
  slots: Slot[],
): string[] {
  const short: string[] = []
  for (const [item, n] of Object.entries(want)) {
    const s = stock[item]
    if (!s) { short.push(item); continue }
    const used = others.filter((o) => clash(o.slots, slots, 0)).reduce((sum, o) => sum + (o.portable?.[item] ?? 0), 0)
    if (n > s.total - s.repair - used) short.push(item)
  }
  return short
}

/** An approved booking that moves room or time goes back for approval; title, people or files do not. */
export function needsReapproval(before: { roomId: string | null; slots: Slot[] }, after: { roomId: string | null; slots: Slot[] }): boolean {
  return before.roomId !== after.roomId || JSON.stringify(before.slots) !== JSON.stringify(after.slots)
}
