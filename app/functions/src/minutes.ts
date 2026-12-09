// Meeting minutes (issue #6, spec M4 §1). Pure rules, so they can be tested without Firebase.
//   minutes/{bookingId}               the working copy: writers and chairs only (editors)
//   minutes/{bookingId}/versions/{v}  each approved and shared version, locked: its recipients read it
// Flow: the minute-taker writes (draft) → sends to the chair (review) → the chair approves and shares with the
// recipients they tick (shared), or asks for changes (draft again, with a note). Changing shared minutes starts the
// next version as a draft; the shared one stays as it was.

export const STATES = ['draft', 'review', 'shared'] as const
export type MinutesState = (typeof STATES)[number]
export interface MinutesItem { topic: string; body: string; decision: string }
export interface MinutesIn { items: MinutesItem[]; present: string[]; closedAt: string }
export interface InviteLite { uid: string; name: string; role: string; reply: string; cancelled: boolean; sent: boolean }

const ID = /^[A-Za-z0-9_-]{1,128}$/
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

/** Tidies what the browser sends. Unknown fields are dropped; text is trimmed and capped. */
export function cleanMinutes(raw: unknown): MinutesIn {
  const r = (raw ?? {}) as Record<string, unknown>
  const items = (Array.isArray(r.items) ? r.items : []).slice(0, 50).map((x) => {
    const i = (x ?? {}) as Record<string, unknown>
    return { topic: str(i.topic, 200), body: str(i.body, 5000), decision: str(i.decision, 2000) }
  })
  const present = [...new Set((Array.isArray(r.present) ? r.present : []).filter((u): u is string => typeof u === 'string' && ID.test(u)))].slice(0, 300)
  const closedAt = typeof r.closedAt === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(r.closedAt) ? r.closedAt : ''
  return { items, present, closedAt }
}

/** What stops minutes from being saved, or (forSubmit) sent to the chair. */
export function minutesErrors(m: MinutesIn, forSubmit = false): string[] {
  const e: string[] = []
  if (m.items.some((i) => !i.topic)) e.push('topic-missing')
  if (forSubmit) {
    if (!m.items.some((i) => i.body || i.decision)) e.push('minutes-empty')
    if (!m.closedAt) e.push('closed-missing')
  }
  return e
}

/** Whoever writes the minutes: the organisers and anyone invited as minute-taker. Chairs approve; with no chair invited, the organisers do. */
export function rolesOf(invites: InviteLite[], organisers: string[]) {
  const live = invites.filter((i) => !i.cancelled && i.reply !== 'del')
  const writers = [...new Set([...organisers, ...live.filter((i) => i.role === 'note').map((i) => i.uid)])]
  const chairs = live.filter((i) => i.role === 'chair').map((i) => i.uid)
  const approvers = chairs.length ? [...new Set(chairs)] : [...organisers]
  return { writers, approvers, editors: [...new Set([...writers, ...approvers])] }
}

/** The outline after the meeting is the agenda. */
export const seedItems = (agenda: { topic: string }[]): MinutesItem[] => agenda.map((a) => ({ topic: str(a.topic, 200), body: '', decision: '' }))

/** Present people, from QR or hand attendance, kept to those still on the meeting. */
export const presentFrom = (attended: string[], invites: InviteLite[]) => {
  const on = new Set(invites.filter((i) => !i.cancelled).map((i) => i.uid))
  return [...new Set(attended)].filter((u) => on.has(u))
}

/**
 * Who reads a shared version: the people the chair ticked, plus the writers and approvers.
 * Recipients must be on the meeting or staff the chair picks; the caller checks they exist and are active.
 */
export const readersOf = (recipients: string[], roles: { editors: string[] }) => [...new Set([...recipients, ...roles.editors])]

/** What a writer may do in each state. Saving shared minutes opens the next version. */
export function nextOnSave(state: MinutesState | null, version: number) {
  if (state === 'review') return null // with the chair: wait for their answer
  if (state === 'shared') return { state: 'draft' as const, version: version + 1 }
  return { state: 'draft' as const, version: version || 1 }
}

/**
 * Who may choose (and later add) recipients of a version: the approvers, and for a meeting that is not confidential
 * also Administration & Finance (staff with the minutes_share permission). Confidential: the chair alone.
 */
export const sharersOf = (approvers: string[], finance: string[], secret: boolean) => [...new Set([...approvers, ...(secret ? [] : finance)])]
