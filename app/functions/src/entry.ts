// Personal schedule entries (issue #9, "My schedule"). Pure: no Firestore here, so it is unit-tested.
// An entry is stored in two docs: entries/{id} holds only the busy time (safe for every device),
// entryDetails/{id} holds the topic and the rest, readable only as the privacy level allows.
import { at, dayOf, type Slot } from './booking'

export const KINDS = ['IN', 'EX', 'ON', 'PB'] as const // in-house, external, online, personal busy
export const PRIVACY = ['pub', 'dept', 'sec'] as const // all NIS staff, chosen departments, confidential
export const MAX_DEPTS = 20
export const MAX_DAYS = 14
export const RESTORE_DAYS = 30
const DAY = 86400000

export type Kind = (typeof KINDS)[number]
export type Privacy = (typeof PRIVACY)[number]

export interface EntryInput {
  owner: string | null // null = the caller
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

const DATE = /^\d{4}-\d{2}-\d{2}$/
const HM = /^([01]\d|2[0-3]):[0-5]\d$/
const ID = /^[\w-]{1,128}$/
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

/** Clean what the app sent; unknown values become safe defaults, then `entryErrors` judges the rest. */
export function cleanEntry(raw: unknown): EntryInput {
  const r = (raw ?? {}) as Record<string, unknown>
  const pick = <T extends string>(v: unknown, list: readonly T[], def: T) => (list.includes(v as T) ? (v as T) : def)
  const kind = pick(r.kind, KINDS, 'IN')
  // A personal busy entry is never shown with details to anyone but its owner and the one who logged it.
  const privacy = kind === 'PB' ? 'sec' : pick(r.privacy, PRIVACY, 'pub')
  const depts = privacy === 'dept' && Array.isArray(r.depts) ? [...new Set(r.depts.filter((d): d is string => typeof d === 'string' && ID.test(d)))].slice(0, MAX_DEPTS) : []
  const owner = typeof r.owner === 'string' && ID.test(r.owner) ? r.owner : null
  const date = str(r.date, 10)
  return {
    owner,
    kind,
    privacy,
    depts,
    date,
    endDate: DATE.test(str(r.endDate, 10)) ? str(r.endDate, 10) : date,
    start: str(r.start, 5),
    end: str(r.end, 5),
    title: str(r.title, 200),
    place: kind === 'ON' ? '' : str(r.place, 200),
    link: kind === 'ON' ? str(r.link, 500) : '',
    chair: str(r.chair, 120),
    contact: str(r.contact, 120),
    notes: str(r.notes, 2000),
  }
}

/** Error keys (i18n sc.err.<key>), in the order the form shows them. */
export function entryErrors(e: EntryInput): string[] {
  const out: string[] = []
  if (!e.title) out.push('title-missing')
  if (!DATE.test(e.date) || Number.isNaN(at(e.date, '00:00'))) out.push('date-bad')
  else if (e.endDate < e.date) out.push('end-date-before')
  else if ((at(e.endDate, '12:00') - at(e.date, '12:00')) / DAY >= MAX_DAYS) out.push('too-many-days')
  if (!HM.test(e.start) || !HM.test(e.end)) out.push('time-bad')
  else if (e.end <= e.start) out.push('end-before-start')
  if (e.privacy === 'dept' && !e.depts.length) out.push('depts-missing')
  if (e.link && !/^https:\/\/\S+$/.test(e.link)) out.push('link-bad')
  return out
}

/** One slot per day, same hours each day, like a multi-day booking (functions/src/booking.ts slotsOf). */
export function slotsOf(e: Pick<EntryInput, 'date' | 'endDate' | 'start' | 'end'>): Slot[] {
  const out: Slot[] = []
  for (let d = e.date; d <= e.endDate && out.length < MAX_DAYS; d = dayOf(at(d, '12:00') + DAY)) out.push({ start: at(d, e.start), end: at(d, e.end) })
  return out
}

/** Who may create or change an entry for `owner`: the owner, someone allowed to act for others, or the owner's assistant. */
export function mayWriteFor(me: { uid: string; admin: boolean; perms: Record<string, boolean> }, owner: string, assists: string[] = []): boolean {
  return me.uid === owner || me.admin || me.perms.can_book_on_behalf === true || assists.includes(owner)
}

/** Who may edit, delete or restore an existing entry: its owner, whoever logged it, or an Admin. */
export const mayChange = (me: { uid: string; admin: boolean }, e: { owner: string; createdBy: string }) =>
  me.admin || me.uid === e.owner || me.uid === e.createdBy

/**
 * People who always read the details, whatever the privacy level: the owner and whoever logged it,
 * plus, for a department-only entry, the Deputy Directors over the chosen departments (structure.ts deptDdgs).
 * Everyone else is judged by firestore.rules from privacy, depts and their own claims.
 */
export function detailReaders(owner: string, createdBy: string, privacy: Privacy, depts: string[], ddgOf: Record<string, string[] | undefined>): string[] {
  const extra = privacy === 'dept' ? depts.flatMap((d) => ddgOf[d] ?? []).filter((u) => !!u) : []
  return [...new Set([owner, createdBy, ...extra])]
}

/** A deleted entry can be restored for 30 days; after that it is purged. */
export const restorable = (deletedAt: number, now: number) => now - deletedAt < RESTORE_DAYS * DAY
