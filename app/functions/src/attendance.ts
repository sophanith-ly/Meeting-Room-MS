// QR attendance (spec M3 §3). Pure: no Firestore here, so the rules are unit-tested.
// Each invitation has a secret code; its QR is "NIS-A1:<bookingId>:<code>". The scanner app keeps a roster of the
// meeting (rosters/{bookingId}) so it can check codes with no internet, and writes attendance/{bookingId}_{day}_{uid}.
// The fixed document id is what stops a person being counted twice, even from two phones that were offline.
import { dayOf, type Slot } from './booking'
import { genderOf, guessGender } from './gender'
import { rosterGuestId } from './guest'

export const QR_PREFIX = 'NIS-A1'
export const LATE_MS = 10 * 60000 // late = more than 10 minutes after the start
export const METHODS = ['qr', 'hand', 'walkin'] as const

export const qrText = (bookingId: string, code: string) => `${QR_PREFIX}:${bookingId}:${code}`
export function parseQr(text: string): { bookingId: string; code: string } | null {
  const m = /^NIS-A1:([\w-]{1,128}):([\w-]{8,64})$/.exec(text.trim())
  return m ? { bookingId: m[1], code: m[2] } : null
}

/** The part of a booking held on the given day (Phnom Penh), if any. */
export const slotOn = (slots: Slot[], day: string) => slots.find((s) => dayOf(s.start) === day) ?? null
export const isLate = (at: number, slot: Slot) => at > slot.start + LATE_MS

export interface InviteRow { uid: string; name: string; rank: string; dept: string | null; role: string; reply: string; code?: string; cancelled?: boolean }
export interface RosterPerson { uid: string; name: string; rank: string; dept: string | null; role: string; reply: string; code: string | null; gender?: 'm' | 'f' }

/**
 * Who may scan (the organisers and the attendance-takers still taking part) and who can be checked in.
 * A person who sent a delegate is left out: their code no longer works, the delegate's does.
 */
export function rosterOf(b: { bookedBy: string; onBehalfOf?: string | null }, invites: InviteRow[], guests: { id?: string; name: string; org: string; gender?: string }[], guestCodes: Map<string, string> = new Map(), genders: Map<string, string> = new Map()) {
  const live = invites.filter((i) => !i.cancelled && i.reply !== 'del')
  const scanners = [...new Set([b.bookedBy, b.onBehalfOf, ...live.filter((i) => i.role === 'att' && i.reply !== 'no').map((i) => i.uid)].filter((x): x is string => !!x))]
  // Staff gender comes from their user records (genders), for the women count in reports.
  const people: RosterPerson[] = live.map((i) => {
    const gender = genderOf(genders.get(i.uid))
    return { uid: i.uid, name: i.name, rank: i.rank, dept: i.dept ?? null, role: i.role, reply: i.reply, code: i.code ?? null, ...(gender ? { gender } : {}) }
  })
  return {
    scanners, people,
    guests: guests.map((g, n) => {
      const gender = genderOf(g.gender) || guessGender(g.name)
      return { id: rosterGuestId(g, n), name: g.name, org: g.org, ...(gender ? { gender } : {}), code: (g.id && guestCodes.get(g.id)) || null }
    }),
  }
}
