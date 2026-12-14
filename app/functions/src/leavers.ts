import { randomBytes } from 'node:crypto'
import { deptDdgs, MAX_DDGS } from './structure'
import { FieldValue, getFirestore, Timestamp } from 'firebase-admin/firestore'
import { logger } from 'firebase-functions/v2'
import { HttpsError as BaseError, onCall, type FunctionsErrorCode } from 'firebase-functions/v2/https'
import { rebuildRoster } from './attendanceApi'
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

export interface LeaverInvite { id: string; bookingId: string; reply: string; sent: boolean; cancelled: boolean; delegateOf: string | null; delegateTo?: string | null }

/**
 * What happens to a leaver's invitations (issue #5): those to meetings that are still open and not over are cancelled,
 * so their QR stops working and organisers see they will not come. When the leaver was someone's delegate,
 * that person's invitation opens again (they must answer, or send someone else). Past meetings keep their name.
 */
export function planInvites(list: LeaverInvite[], meetings: Map<string, { status: string; slots: Slot[] }>, now: number) {
  const open = list.filter((i) => {
    const m = meetings.get(i.bookingId)
    return !i.cancelled && !!m && LIVE.includes(m.status) && m.slots[m.slots.length - 1].end > now
  })
  return {
    cancel: open.map((i) => ({ id: i.id, bookingId: i.bookingId, tell: i.sent && i.reply !== 'del' })),
    reopen: open.filter((i) => i.delegateOf).map((i) => ({ bookingId: i.bookingId, uid: i.delegateOf! })),
    // Someone the leaver sent in their place stays, now as an invitee in their own right.
    promote: open.filter((i) => i.reply === 'del' && i.delegateTo).map((i) => ({ bookingId: i.bookingId, uid: i.delegateTo! })),
    bookings: [...new Set(open.map((i) => i.bookingId))],
  }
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

  const [bk, actings, depts, invs] = await Promise.all([
    db.collection('bookings').where('people', 'array-contains', uid).where('start', '>=', Timestamp.fromMillis(now - 15 * 86400e3)).get(),
    db.collection('actings').where('uid', '==', uid).get(),
    // Departments this person is a deputy over: the list, or the single field older data has.
    Promise.all([db.collection('departments').where('ddgStaffIds', 'array-contains', uid).get(), db.collection('departments').where('ddgStaffId', '==', uid).get()])
      .then(([a, b]) => [...new Map([...a.docs, ...b.docs].map((d) => [d.id, d])).values()]),
    db.collection('invites').where('uid', '==', uid).where('cancelled', '==', false).get(),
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
  // Invitations (issue #5). The meetings are read for their status and dates; the invite's own copy may be old.
  const meetingIds = [...new Set(invs.docs.map((d) => String(d.get('bookingId'))))]
  const meetings = new Map((await Promise.all(meetingIds.map((id) => db.doc(`bookings/${id}`).get()))).filter((s) => s.exists).map((s) => [s.id, s]))
  const iplan = planInvites(
    invs.docs.map((d) => ({ id: d.id, bookingId: String(d.get('bookingId')), reply: String(d.get('reply') ?? 'wait'), sent: d.get('sent') === true, cancelled: false, delegateOf: (d.get('delegateOf') as string | null) ?? null, delegateTo: (d.get('delegateTo') as string | null) ?? null })),
    new Map([...meetings].map(([id, s]) => [id, { status: String(s.get('status')), slots: s.get('slots') as Slot[] }])), now)
  const leaverName = String(user.get('name') ?? uid)
  const cancelledHere = new Set(plan.filter((p) => p.cancel).map((p) => p.id))
  for (const c of iplan.cancel) {
    batch.update(db.doc(`invites/${c.id}`), { cancelled: true, cancelReason: 'staff-left', code: FieldValue.delete() })
    const m = meetings.get(c.bookingId)!
    if (cancelledHere.has(c.bookingId)) continue // the whole meeting is cancelled above
    batch.update(m.ref, { invitees: FieldValue.arrayRemove(uid), people: FieldValue.arrayRemove(uid) })
    batch.set(db.doc(`bookingDetails/${c.bookingId}`), { people: FieldValue.arrayRemove(uid) }, { merge: true })
    if (!c.tell) continue
    const about = { title: m.get('secret') ? null : m.get('title'), room: m.get('roomName') ?? null, start: m.get('slots')[0]?.start ?? null, who: leaverName }
    for (const o of new Set([m.get('bookedBy'), m.get('onBehalfOf')].filter((x): x is string => !!x && x !== uid))) {
      batch.set(db.collection('notifications').doc(), { uid: o, kind: 'invitee-left', bookingId: c.bookingId, data: about, read: false, at: FieldValue.serverTimestamp() })
    }
  }
  for (const r of iplan.reopen) {
    if (cancelledHere.has(r.bookingId)) continue
    const m = meetings.get(r.bookingId)!
    batch.update(db.doc(`invites/${r.bookingId}_${r.uid}`), { reply: 'wait', delegateTo: null, delegateToName: null, code: randomBytes(18).toString('base64url'), repliedAt: null })
    batch.set(db.collection('notifications').doc(), { uid: r.uid, kind: 'delegate-left', bookingId: r.bookingId, data: { title: m.get('secret') ? null : m.get('title'), room: m.get('roomName') ?? null, start: m.get('slots')[0]?.start ?? null, who: leaverName }, read: false, at: FieldValue.serverTimestamp() })
  }
  for (const p of iplan.promote) {
    if (!cancelledHere.has(p.bookingId)) batch.update(db.doc(`invites/${p.bookingId}_${p.uid}`), { delegateOf: null, delegateOfName: null })
  }
  const today = new Date(now + 7 * 3600e3).toISOString().slice(0, 10)
  const endedActing = actings.docs.filter((a) => a.get('active') !== false && a.get('to') >= today)
  for (const a of endedActing) batch.update(a.ref, { active: false, endedBy: req.auth.uid, endedAt: FieldValue.serverTimestamp() })
  for (const d of depts) {
    const rest = deptDdgs(d.data()).filter((x) => x !== uid)
    batch.update(d.ref, { ddgStaffIds: toD && !rest.includes(toD.id) ? [...rest, toD.id].slice(0, MAX_DDGS) : rest, ddgStaffId: FieldValue.delete() })
  }
  // Switched off, never deleted: past meetings, minutes and attendance keep the name.
  batch.update(user.ref, { active: false, leftAt: FieldValue.serverTimestamp(), leftBy: req.auth.uid })
  const result = { moved: plan.filter((p) => !p.cancel).length, cancelled: plan.filter((p) => p.cancel).length, acting: endedActing.length, departments: depts.length, invites: iplan.cancel.length }
  batch.set(db.collection('auditLog').doc(), { action: 'staff-leave', uid: req.auth.uid, target: uid, to: toB?.id ?? null, ...result, at: new Date() })
  await batch.commit()
  // The scanners' rosters drop the leaver's code (and take back the reopened person's).
  for (const id of iplan.bookings) await rebuildRoster(id)
  logger.info('staff left', { target: uid, ...result })
  return result
})
