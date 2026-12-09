import { FieldValue, getFirestore, Timestamp } from 'firebase-admin/firestore'
import { logger } from 'firebase-functions/v2'
import { HttpsError as BaseError, onCall, type FunctionsErrorCode } from 'firebase-functions/v2/https'
import { LIVE, type Slot } from './booking'

class HttpsError extends BaseError {
  constructor(code: FunctionsErrorCode, reason: string) {
    super(code, reason, { reason })
  }
}

export interface LeaverBooking { id: string; bookedBy: string; onBehalfOf: string | null; status: string; slots: Slot[] }
export interface Person { id: string; name: string; rank: string }

/**
 * What happens to a leaver's upcoming bookings: each one they made or that was made for them
 * moves to `to`, or is cancelled when no one is chosen. Past and closed bookings keep their name.
 */
export function planBookings(list: LeaverBooking[], uid: string, to: Person | null, now: number) {
  return list
    .filter((b) => LIVE.includes(b.status) && b.slots[b.slots.length - 1].end > now && (b.bookedBy === uid || b.onBehalfOf === uid))
    .map((b) => {
      if (!to) return { id: b.id, cancel: true as const }
      const bookedBy = b.bookedBy === uid ? to.id : b.bookedBy
      // Booking for oneself is not "on behalf"; drop it when the new owner is the one it was for.
      let onBehalfOf = b.onBehalfOf === uid ? to.id : b.onBehalfOf
      if (onBehalfOf === bookedBy) onBehalfOf = null
      const change: Record<string, unknown> = { bookedBy, onBehalfOf, people: [...new Set([bookedBy, onBehalfOf].filter(Boolean))] }
      if (b.bookedBy === uid) change.bookedByName = to.name
      if (b.onBehalfOf === uid || (b.bookedBy === uid && !b.onBehalfOf)) Object.assign(change, { forName: to.name, forRank: to.rank })
      return { id: b.id, cancel: false as const, change, notify: to.id }
    })
}

/** Admin moves a leaver's items to someone else, ends their acting periods, then switches the account off. */
export const offboardStaff = onCall(async (req) => {
  if (req.auth?.token.admin !== true) throw new HttpsError('permission-denied', 'not-admin')
  const { uid, bookingsTo, ddgTo } = (req.data ?? {}) as { uid?: unknown; bookingsTo?: unknown; ddgTo?: unknown }
  if (typeof uid !== 'string' || !uid) throw new HttpsError('invalid-argument', 'person-missing')
  if (uid === req.auth.uid) throw new HttpsError('failed-precondition', 'self')
  const db = getFirestore()
  const user = await db.doc(`users/${uid}`).get()
  if (!user.exists) throw new HttpsError('not-found', 'person-missing')

  const person = async (v: unknown): Promise<Person | null> => {
    if (typeof v !== 'string' || !v) return null
    if (v === uid) throw new HttpsError('invalid-argument', 'same-person')
    const s = await db.doc(`users/${v}`).get()
    if (!s.exists || s.get('active') === false) throw new HttpsError('invalid-argument', 'target-inactive')
    return { id: v, name: String(s.get('name') ?? v), rank: String(s.get('rank') ?? '') }
  }
  const [toB, toD] = [await person(bookingsTo), await person(ddgTo)]
  const now = Date.now()

  const [bk, actings, depts] = await Promise.all([
    db.collection('bookings').where('people', 'array-contains', uid).where('start', '>=', Timestamp.fromMillis(now - 15 * 86400e3)).get(),
    db.collection('actings').where('uid', '==', uid).get(),
    db.collection('departments').where('ddgStaffId', '==', uid).get(),
  ])
  const plan = planBookings(bk.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LeaverBooking, 'id'>) })), uid, toB, now)
  const byId = new Map(bk.docs.map((d) => [d.id, d]))

  const batch = db.batch()
  for (const p of plan) {
    const ref = db.doc(`bookings/${p.id}`)
    const b = byId.get(p.id)!
    const about = { title: b.get('secret') ? null : b.get('title'), room: b.get('roomName') ?? null, start: b.get('slots')[0]?.start ?? null }
    if (p.cancel) {
      batch.update(ref, { status: 'cancelled', cancelledBy: req.auth.uid, cancelReason: 'staff-left', closedAt: FieldValue.serverTimestamp() })
      for (const other of (b.get('people') as string[]).filter((x) => x !== uid)) {
        batch.set(db.collection('notifications').doc(), { uid: other, kind: 'cancelled', bookingId: p.id, data: about, read: false, at: FieldValue.serverTimestamp() })
      }
    } else {
      batch.update(ref, { ...p.change, movedFrom: uid, updatedAt: FieldValue.serverTimestamp() })
      batch.set(db.doc(`bookingDetails/${p.id}`), { people: p.change.people }, { merge: true })
      batch.set(db.collection('notifications').doc(), { uid: p.notify, kind: 'booking-moved', bookingId: p.id, data: { ...about, from: user.get('name') ?? uid }, read: false, at: FieldValue.serverTimestamp() })
    }
  }
  const today = new Date(now + 7 * 3600e3).toISOString().slice(0, 10)
  const endedActing = actings.docs.filter((a) => a.get('active') !== false && a.get('to') >= today)
  for (const a of endedActing) batch.update(a.ref, { active: false, endedBy: req.auth.uid, endedAt: FieldValue.serverTimestamp() })
  for (const d of depts.docs) batch.update(d.ref, { ddgStaffId: toD?.id ?? '' })
  // Switched off, never deleted: past meetings, minutes and attendance keep the name.
  batch.update(user.ref, { active: false, leftAt: FieldValue.serverTimestamp(), leftBy: req.auth.uid })
  const result = { moved: plan.filter((p) => !p.cancel).length, cancelled: plan.filter((p) => p.cancel).length, acting: endedActing.length, departments: depts.size }
  batch.set(db.collection('auditLog').doc(), { action: 'staff-leave', uid: req.auth.uid, target: uid, to: toB?.id ?? null, ...result, at: new Date() })
  await batch.commit()
  logger.info('staff left', { target: uid, ...result })
  return result
})
