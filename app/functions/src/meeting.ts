// Invitations and agenda (spec M3 §1 and §4). Pure: no Firestore here, so the rules are unit-tested.
import { genderOf, guessGender } from './gender'
import { GUEST_ID } from './guest'
export const ROLES = ['chair', 'presenter', 'note', 'att', 'member'] as const // note = minute-taker, att = attendance-taker
export type Role = (typeof ROLES)[number]
export const REPLIES = ['yes', 'no', 'del'] as const
export const MAX_INVITEES = 300
export const MAX_GUESTS = 50
export const MAX_AGENDA = 30

export interface InviteeIn { uid: string; role: Role }
export interface Guest { id?: string; name: string; org: string; gender?: 'm' | 'f' }
export interface AgendaItem { topic: string; min: number; presenter: string }
export interface MeetingInput {
  invitees: InviteeIn[]
  guests: Guest[]
  agenda: AgendaItem[]
  dress: string
  prepare: string
  replyBy: number | null
}

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
const ID = /^[\w-]{1,128}$/
const DT = /^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/

/** Clean what the app sent. Duplicates keep the first; at most one chair. */
export function cleanMeeting(raw: unknown): MeetingInput {
  const r = (raw ?? {}) as Record<string, unknown>
  const seen = new Set<string>()
  let chair = false
  const invitees: InviteeIn[] = []
  for (const x of Array.isArray(r.invitees) ? r.invitees : []) {
    const uid = str((x as InviteeIn)?.uid, 128)
    if (!ID.test(uid) || seen.has(uid)) continue
    let role = (ROLES as readonly string[]).includes((x as InviteeIn).role) ? (x as InviteeIn).role : 'member'
    if (role === 'chair') role = chair ? 'member' : ((chair = true), 'chair')
    seen.add(uid)
    invitees.push({ uid, role })
  }
  const guests = (Array.isArray(r.guests) ? r.guests : [])
    .map((g) => {
      // A guest keeps their id (and so their card and QR) across saves; new guests get one in syncGuestCards.
      const id = str((g as Guest)?.id, 32)
      const name = str((g as Guest)?.name, 120)
      const gender = genderOf((g as Guest)?.gender) || guessGender(name)
      return { ...(GUEST_ID.test(id) ? { id } : {}), name, org: str((g as Guest)?.org, 120), ...(gender ? { gender } : {}) }
    })
    .filter((g) => g.name)
  const agenda = (Array.isArray(r.agenda) ? r.agenda : [])
    .map((a) => ({ topic: str((a as AgendaItem)?.topic, 200), min: Number((a as AgendaItem)?.min), presenter: str((a as AgendaItem)?.presenter, 120) }))
    .filter((a) => a.topic)
    .map((a) => ({ ...a, min: Number.isInteger(a.min) && a.min > 0 ? Math.min(a.min, 600) : 0 }))
  const rb = str(r.replyBy, 16)
  return {
    invitees,
    guests,
    agenda,
    dress: str(r.dress, 120),
    prepare: str(r.prepare, 500),
    replyBy: DT.test(rb) ? Date.parse(`${rb}:00+07:00`) : null,
  }
}

/** What is wrong with a cleaned meeting, given the booking's first slot. */
export function meetingErrors(m: MeetingInput, start: number): string[] {
  const e: string[] = []
  if (m.invitees.length > MAX_INVITEES) e.push('too-many-invitees')
  if (m.guests.length > MAX_GUESTS) e.push('too-many-guests')
  if (m.agenda.length > MAX_AGENDA) e.push('too-many-items')
  if (m.agenda.some((a) => !a.min)) e.push('item-minutes')
  if (m.replyBy !== null && m.replyBy > start) e.push('reply-after-start')
  return e
}

/** Start time of each agenda item, the total, and whether it runs past the booked end. */
export function agendaPlan(agenda: Pick<AgendaItem, 'min'>[], start: number, end: number) {
  let t = start
  const starts = agenda.map((a) => {
    const s = t
    t += a.min * 60000
    return s
  })
  const total = (t - start) / 60000
  return { starts, total, booked: (end - start) / 60000, over: t > end }
}

export interface InviteSnap { start: number; end: number; roomName: string | null }
/** What attendees must be told about when an approved meeting moves. */
export function changesOf(old: InviteSnap, now: InviteSnap): ('time' | 'room')[] {
  const out: ('time' | 'room')[] = []
  if (old.start !== now.start || old.end !== now.end) out.push('time')
  if ((old.roomName ?? null) !== (now.roomName ?? null)) out.push('room')
  return out
}

/** Who may change a meeting's attendees and agenda: the person who booked, the leader it is for, or Admin. */
export const isOrganiser = (b: { bookedBy: string; onBehalfOf?: string | null }, uid: string, admin: boolean) =>
  admin || b.bookedBy === uid || b.onBehalfOf === uid
