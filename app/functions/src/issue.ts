// Room problem reports (issue #11). Pure, so it is unit-tested (test/issue.test.ts).
// Staff report from the meeting page or the QR at the room door, with an optional photo;
// the Admin sends it to the maintenance team, blocks the room, or marks it fixed (the reporter is told).

export const ISSUE_KINDS = ['ac', 'light', 'screen', 'sound', 'other'] as const
export type IssueKind = (typeof ISSUE_KINDS)[number]
export const ISSUE_STATES = ['new', 'sent', 'blocked', 'fixed'] as const
export type IssueState = (typeof ISSUE_STATES)[number]
export const ACTIONS = ['sent', 'blocked', 'fixed'] as const
export type Action = (typeof ACTIONS)[number]
export const MAX_PHOTO = 5 * 1024 * 1024

export interface IssueInput { roomId: string; kind: IssueKind; note: string; photo: string | null; bookingId: string | null }

const ID_RE = /^[A-Za-z0-9_-]{1,60}$/
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

/** A photo must be one the reporter uploaded to their own folder: roomIssues/{uid}/{name}.{jpg|png|webp}. */
export const photoOk = (path: string, uid: string) => new RegExp(`^roomIssues/${uid.replace(/[^A-Za-z0-9_-]/g, '')}/[A-Za-z0-9_-]{1,60}\\.(jpg|jpeg|png|webp)$`).test(path)

export function cleanIssue(raw: unknown, uid: string): IssueInput {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const roomId = typeof r.roomId === 'string' && ID_RE.test(r.roomId) ? r.roomId : ''
  const kind = ISSUE_KINDS.includes(r.kind as IssueKind) ? (r.kind as IssueKind) : 'other'
  const photo = typeof r.photo === 'string' && photoOk(r.photo, uid) ? r.photo : null
  const bookingId = typeof r.bookingId === 'string' && ID_RE.test(r.bookingId) ? r.bookingId : null
  return { roomId, kind, note: str(r.note, 500), photo, bookingId }
}

/** Reasons the form shows; "other" needs a few words, the named kinds do not. */
export function issueErrors(i: IssueInput): string[] {
  const out: string[] = []
  if (!i.roomId) out.push('room-missing')
  if (i.kind === 'other' && !i.note) out.push('note-missing')
  return out
}

/** What the Admin may do next. A fixed report is closed. */
export function canMove(from: IssueState, to: Action): boolean {
  if (from === 'fixed') return false
  if (to === 'sent') return from === 'new'
  if (to === 'blocked') return from === 'new' || from === 'sent'
  return true // fixed, from new, sent or blocked
}

const KIND_KM: Record<IssueKind, string> = { ac: 'ម៉ាស៊ីនត្រជាក់', light: 'ភ្លើង', screen: 'អេក្រង់ / ម៉ាស៊ីនបញ្ចាំង', sound: 'សំឡេង / មីក្រូ', other: 'ផ្សេងៗ' }
export const kindKm = (k: IssueKind) => KIND_KM[k]

/** The Telegram message to the maintenance team (Khmer; the photo goes as a separate message link when there is one). */
export function maintText(i: { roomName: string; kind: IssueKind; note: string; byName: string; at: number }): string {
  const when = new Date(i.at + 7 * 3600e3).toISOString().slice(0, 16).replace('T', ' ')
  return [`បញ្ហាបន្ទប់៖ ${i.roomName}`, `ប្រភេទ៖ ${kindKm(i.kind)}`, i.note ? `ពិពណ៌នា៖ ${i.note}` : '', `រាយការណ៍ដោយ ${i.byName} · ${when}`].filter(Boolean).join('\n')
}
