// Guest cards (issue #1). Pure: no Firestore here, so the rules are unit-tested.
// External guests have no account. Each guest on a meeting gets a stable id and a card at guestCards/{token}:
// a page anyone with the link can open (/g/{token}), with the meeting facts and the guest's attendance QR.
// Cards are written only by Cloud Functions; the token is the only key, so the page needs no sign-in.
import { LIVE } from './booking'

export const GUEST_ID = /^g[A-Za-z0-9_-]{6,24}$/
export interface GuestRow { id?: string; name: string; org: string }
export interface CardRow { token: string; guestId: string; state: CardState }
export type CardState = 'ok' | 'wait' | 'void'

/** ok: the meeting is approved, the QR works. wait: not approved yet. void: the guest was removed or the meeting closed. */
export const cardState = (status: string, present: boolean): CardState =>
  !present || !LIVE.includes(status) ? 'void' : status === 'approved' ? 'ok' : 'wait'

/** The id a guest has on the roster and in attendance. Guests saved before ids existed keep their old one. */
export const rosterGuestId = (g: { id?: string }, n: number) => (g.id ? `guest-${g.id}` : `guest-${n}`)

/** Give every guest an id (keeping the ones they have). changed says whether anything had to be added. */
export function withIds<T extends GuestRow>(guests: T[], gen: () => string): { guests: (T & { id: string })[]; changed: boolean } {
  const seen = new Set<string>()
  let changed = false
  const out = guests.map((g) => {
    let id = g.id && GUEST_ID.test(g.id) && !seen.has(g.id) ? g.id : ''
    if (!id) {
      id = gen()
      changed = true
    }
    seen.add(id)
    return { ...g, id }
  })
  return { guests: out, changed }
}

/**
 * Which cards to write: one per guest (an existing one keeps its token and code), and every other card voided.
 * newToken and newCode make fresh random values for guests who have no card yet.
 */
export function planCards(guests: (GuestRow & { id: string })[], cards: (CardRow & { code?: string | null })[], status: string, newToken: () => string, newCode: () => string) {
  const byGuest = new Map(cards.map((c) => [c.guestId, c]))
  const upserts = guests.map((g) => {
    const c = byGuest.get(g.id)
    const state = cardState(status, true)
    return { token: c?.token ?? newToken(), guestId: g.id, name: g.name, org: g.org, code: (c?.code && c.state !== 'void' ? c.code : null) ?? newCode(), state, isNew: !c }
  })
  const keep = new Set(guests.map((g) => g.id))
  const voids = cards.filter((c) => !keep.has(c.guestId) && c.state !== 'void').map((c) => c.token)
  return { upserts, voids }
}
