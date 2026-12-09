// QR attendance on the server (spec M3 §3).
// Rosters are written only here. Attendance records are written by the scanner app itself (so it works offline)
// and checked here when they reach the server: wrong day or meeting not approved → removed; late is worked out again.
import { randomBytes } from 'node:crypto'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'
import { logger } from 'firebase-functions/v2'
import { onDocumentCreated } from 'firebase-functions/v2/firestore'
import { dayOf, type Slot } from './booking'
import { isLate, rosterOf, slotOn, type InviteRow } from './attendance'
import { planCards, withIds, type CardRow, type GuestRow } from './guest'

const db = () => getFirestore()

/** Rebuild rosters/{bookingId}: who may scan, and the codes of everyone invited. */
export async function rebuildRoster(id: string) {
  const [bs, inv, det] = await Promise.all([
    db().doc(`bookings/${id}`).get(),
    db().collection('invites').where('bookingId', '==', id).get(),
    db().doc(`bookingDetails/${id}`).get(),
  ])
  if (!bs.exists) return
  const b = bs.data() as { bookedBy: string; onBehalfOf: string | null; status: string; slots: Slot[]; secret: boolean; title: string | null; roomName: string | null }
  const { guests, codes } = await syncGuestCards(id, bs, det)
  const r = rosterOf(b, inv.docs.map((d) => d.data() as InviteRow), guests, codes)
  await db().doc(`rosters/${id}`).set({
    bookingId: id, status: b.status, slots: b.slots, secret: b.secret, title: b.title ?? null, roomName: b.roomName ?? null,
    ...r, updatedAt: FieldValue.serverTimestamp(),
  })
}

const rand = (n: number) => randomBytes(n).toString('base64url')

/**
 * Keep guestCards in step with the meeting (issue #1): one card per guest, with the facts a guest needs and their
 * attendance code; cards of removed guests, or of a meeting that closed, are emptied to "no longer valid".
 * Called by rebuildRoster, so it runs whenever the meeting is saved, moved, approved or cancelled.
 */
async function syncGuestCards(id: string, bs: FirebaseFirestore.DocumentSnapshot, det: FirebaseFirestore.DocumentSnapshot) {
  const b = bs.data() as { bookedBy: string; onBehalfOf: string | null; bookedByName?: string; status: string; slots: { start: number; end: number }[]; secret: boolean; title: string | null; roomId: string | null; roomName: string | null; format?: string }
  const fixed = withIds((det.get('guests') ?? []) as GuestRow[], () => 'g' + rand(9))
  if (fixed.changed) await det.ref.set({ guests: fixed.guests }, { merge: true })
  const old = await db().collection('guestCards').where('bookingId', '==', id).get()
  const cards = old.docs.map((d) => ({ token: d.id, guestId: String(d.get('guestId')), state: d.get('state') as CardRow['state'], code: (d.get('code') as string | undefined) ?? null }))
  const plan = planCards(fixed.guests, cards, b.status, () => rand(18), () => rand(18))
  const room = b.roomId ? await db().doc(`rooms/${b.roomId}`).get() : null
  const organisers = [...new Set([b.bookedBy, b.onBehalfOf].filter((x): x is string => !!x))]
  // A confidential meeting's card leaves out the title; documents and the agenda are never on a card.
  const facts = {
    secret: b.secret === true, title: b.secret ? null : (det.get('title') ?? b.title ?? null), slots: b.slots,
    format: det.get('format') ?? b.format ?? 'room', roomName: b.roomName ?? null, roomFloor: room?.get('floor') ?? null, mapUrl: room?.get('mapUrl') || null,
    platform: det.get('platform') ?? '', link: det.get('link') ?? '', address: det.get('address') ?? '', dress: det.get('dress') ?? '',
    organiserName: b.bookedByName ?? null,
  }
  const batch = db().batch()
  const codes = new Map<string, string>()
  for (const u of plan.upserts) {
    const ref = db().doc(`guestCards/${u.token}`)
    if (u.state === 'void') {
      batch.set(ref, { bookingId: id, guestId: u.guestId, organisers, state: 'void', updatedAt: Date.now() })
      continue
    }
    codes.set(u.guestId, u.code)
    batch.set(ref, { bookingId: id, guestId: u.guestId, organisers, state: u.state, name: u.name, org: u.org, code: u.code, ...facts, updatedAt: Date.now() })
  }
  for (const t of plan.voids) batch.set(db().doc(`guestCards/${t}`), { bookingId: id, guestId: cards.find((c) => c.token === t)!.guestId, organisers, state: 'void', updatedAt: Date.now() })
  await batch.commit()
  return { guests: fixed.guests, codes }
}

export const checkAttendance = onDocumentCreated('attendance/{id}', async (event) => {
  const s = event.data
  if (!s) return
  const d = s.data() as { bookingId: string; day: string; uid: string; at: number; late: boolean; by: string; method: string }
  const [bs, rs] = await Promise.all([db().doc(`bookings/${d.bookingId}`).get(), db().doc(`rosters/${d.bookingId}`).get()])
  // A card list made on its own (issue #35) has no booking: its roster holds the day and hours.
  const b = (bs.data() ?? (rs.get('kind') === 'cardSet' ? rs.data() : undefined)) as { status: string; slots: Slot[] } | undefined
  const slot = b ? slotOn(b.slots, d.day) : null
  let why = ''
  if (!b || b.status !== 'approved') why = 'not-approved'
  else if (!slot || dayOf(d.at) !== d.day) why = 'wrong-day'
  const guest = d.uid.startsWith('guest-')
  const user = guest ? null : await db().doc(`users/${d.uid}`).get()
  if (!why && !guest && !user?.exists) why = 'unknown-person'
  if (why) {
    await s.ref.delete()
    await db().collection('auditLog').add({ action: 'attendance-void', uid: d.by, at: new Date(), bookingId: d.bookingId, person: d.uid, day: d.day, why })
    logger.warn('attendance removed', { id: s.id, why })
    return
  }
  const invited = ((rs.get('people') ?? []) as { uid: string }[]).some((p) => p.uid === d.uid) || guest
  const fix: Record<string, unknown> = { late: rs.get('noLate') === true ? false : isLate(d.at, slot!), invited, syncedAt: FieldValue.serverTimestamp() }
  if (user?.exists) Object.assign(fix, { name: String(user.get('name') ?? ''), rank: String(user.get('rank') ?? ''), dept: user.get('dept') ?? null })
  await s.ref.update(fix)
})
