// QR attendance on the server (spec M3 §3).
// Rosters are written only here. Attendance records are written by the scanner app itself (so it works offline)
// and checked here when they reach the server: wrong day or meeting not approved → removed; late is worked out again.
import { FieldValue, getFirestore } from 'firebase-admin/firestore'
import { logger } from 'firebase-functions/v2'
import { onDocumentCreated } from 'firebase-functions/v2/firestore'
import { dayOf, type Slot } from './booking'
import { isLate, rosterOf, slotOn, type InviteRow } from './attendance'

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
  const r = rosterOf(b, inv.docs.map((d) => d.data() as InviteRow), (det.get('guests') ?? []) as { name: string; org: string }[])
  await db().doc(`rosters/${id}`).set({
    bookingId: id, status: b.status, slots: b.slots, secret: b.secret, title: b.title ?? null, roomName: b.roomName ?? null,
    ...r, updatedAt: FieldValue.serverTimestamp(),
  })
}

export const checkAttendance = onDocumentCreated('attendance/{id}', async (event) => {
  const s = event.data
  if (!s) return
  const d = s.data() as { bookingId: string; day: string; uid: string; at: number; late: boolean; by: string; method: string }
  const [bs, rs] = await Promise.all([db().doc(`bookings/${d.bookingId}`).get(), db().doc(`rosters/${d.bookingId}`).get()])
  const b = bs.data() as { status: string; slots: Slot[] } | undefined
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
  const fix: Record<string, unknown> = { late: isLate(d.at, slot!), invited, syncedAt: FieldValue.serverTimestamp() }
  if (user?.exists) Object.assign(fix, { name: String(user.get('name') ?? ''), rank: String(user.get('rank') ?? ''), dept: user.get('dept') ?? null })
  await s.ref.update(fix)
})
