// Invitations and agenda in the app. The rules are enforced in Cloud Functions
// (functions/src/meeting.ts); the app mirrors them to guide people.
export const ROLES = ['chair', 'presenter', 'note', 'att', 'member'] as const
export type Role = (typeof ROLES)[number]

export interface Invite {
  id: string
  bookingId: string
  uid: string
  name: string
  rank: string
  dept: string | null
  role: Role
  reply: 'wait' | 'yes' | 'no' | 'del'
  reason: string
  delegateTo: string | null
  delegateToName?: string | null
  delegateOf: string | null
  delegateOfName?: string | null
  code?: string
  sent: boolean
  cancelled: boolean
  cancelReason?: string
  title: string | null
  secret: boolean
  format: string
  start: number
  end: number
  roomName: string | null
}
/** gender: 'm' ប្រុស or 'f' ស្រី when known (chosen, or from the title in the name). */
export interface Guest { id?: string; name: string; org: string; gender?: string }
export interface AgendaItem { topic: string; min: number; presenter: string }
export interface Details {
  title?: string
  purpose?: string
  platform?: string
  link?: string
  address?: string
  agenda?: AgendaItem[]
  guests?: Guest[]
  dress?: string
  prepare?: string
  replyBy?: number | null
  agendaSentAt?: number
  securitySent?: { at: number; n: number; kind: 'list' | 'again' | 'cancelled'; telegram: boolean; chat: boolean; staff: number } | null
  people?: string[]
  minutesApprovedAt?: number | null
  changes?: { what: string[]; from: { start: number; roomName: string | null }; to: { start: number; roomName: string | null }; at: number }[]
}

/** Start time of each item, the total, and whether it runs past the booked end (same as the server). */
export function agendaPlan(agenda: Pick<AgendaItem, 'min'>[], start: number, end: number) {
  let t = start
  const starts = agenda.map((a) => {
    const s = t
    t += (Number(a.min) || 0) * 60000
    return s
  })
  return { starts, total: (t - start) / 60000, booked: (end - start) / 60000, over: t > end }
}

/** "YYYY-MM-DDTHH:mm" in Phnom Penh time, for <input type="datetime-local">. */
export const localInput = (ms: number | null | undefined) => (ms ? new Date(ms + 7 * 3600e3).toISOString().slice(0, 16) : '')
