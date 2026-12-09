// Room problem reports (issue #11). Pure helpers (no Firebase), unit-tested in tests/issues.unit.test.ts.
// The rules are enforced by Cloud Functions (functions/src/issue.ts), firestore.rules and storage.rules.

export const ISSUE_KINDS = ['ac', 'light', 'screen', 'sound', 'other'] as const
export type IssueKind = (typeof ISSUE_KINDS)[number]
export type IssueState = 'new' | 'sent' | 'blocked' | 'fixed'
export const MAX_PHOTO = 5 * 1024 * 1024
const TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }

export interface Issue {
  id: string; roomId: string; roomName: string; kind: IssueKind; note: string; photo: string | null; bookingId: string | null
  by: string; byName: string; state: IssueState; at: number; fixedAt?: number
}

export function issueFormErrors(f: { roomId: string; kind: IssueKind; note: string }): string[] {
  const out: string[] = []
  if (!f.roomId) out.push('room-missing')
  if (f.kind === 'other' && !f.note.trim()) out.push('note-missing')
  return out
}

/** Why a picked photo cannot be sent, or null. */
export function photoError(file: { size: number; type: string }): string | null {
  if (!TYPES[file.type]) return 'photo-type'
  if (file.size >= MAX_PHOTO) return 'photo-big'
  return null
}

/** Where the photo goes in Storage: the reporter's own folder (storage.rules), a random name, the right extension. */
export const photoPath = (uid: string, type: string, rand: string) => `roomIssues/${uid}/${rand.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40) || 'photo'}.${TYPES[type] ?? 'jpg'}`

/** What the Admin may do with a report in this state. */
export const actionsFor = (s: IssueState) => ({ send: s === 'new', block: s === 'new' || s === 'sent', fix: s !== 'fixed' })

/** Open ones first (new, then sent and blocked), newest first within each. */
export function sortIssues(list: Issue[]): Issue[] {
  const rank: Record<IssueState, number> = { new: 0, sent: 1, blocked: 1, fixed: 2 }
  return [...list].sort((a, b) => rank[a.state] - rank[b.state] || b.at - a.at)
}

/** The Telegram chat for the maintenance team: a numeric chat ID, or a public channel name starting with the at sign. */
export const maintChatOk = (v: string) => /^(-?\d{1,20}|@[A-Za-z0-9_]{5,32})$/.test(v.trim())
