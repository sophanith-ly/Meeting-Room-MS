import { FieldValue, getFirestore, Timestamp, type DocumentReference, type Transaction } from 'firebase-admin/firestore'
import { logger } from 'firebase-functions/v2'
import { onDocumentWritten } from 'firebase-functions/v2/firestore'
import { HttpsError as BaseError, onCall, type CallableRequest, type FunctionsErrorCode } from 'firebase-functions/v2/https'
import {
  clash, cleanInput, dayOf, DEFAULT_RULES, effectiveRank, inputErrors, LIVE, mayApprove, mayBook, needsApproval, needsReapproval,
  portableShort, roomAllows, slotsOf, takeMode, type BookingInput, type Rules, type Slot,
} from './booking'
import type { Acting, ActingDoc } from './claims'
import { computeClaims } from './claims'

class HttpsError extends BaseError {
  constructor(code: FunctionsErrorCode, reason: string, extra: Record<string, unknown> = {}) {
    super(code, reason, { reason, ...extra })
  }
}

const DAY = 86400000
const db = () => getFirestore()

interface Caller { uid: string; rank: string; admin: boolean; perms: Record<string, boolean>; acting: Acting[]; dept: string | null }
function caller(req: CallableRequest): Caller {
  const t = req.auth?.token
  if (!req.auth || !t) throw new HttpsError('unauthenticated', 'signed-out')
  return { uid: req.auth.uid, rank: String(t.rank ?? ''), admin: t.admin === true, perms: (t.perms as Record<string, boolean>) ?? {}, acting: (t.acting as Acting[]) ?? [], dept: (t.dept as string) ?? null }
}

export async function readRules(): Promise<Rules> {
  const s = (await db().doc('settings/booking').get()).data() ?? {}
  const n = (k: keyof Rules) => (Number.isFinite(s[k]) ? Number(s[k]) : DEFAULT_RULES[k])
  return { bufferMin: n('bufferMin'), horizonDays: n('horizonDays'), maxHours: n('maxHours'), urgentHours: n('urgentHours'), approvalReminderHours: n('approvalReminderHours') }
}

/** The rank a booking is made for: the person booked for, with any acting rank in force now. */
async function rankOf(uid: string, now: number): Promise<{ rank: string; name: string; dept: string | null }> {
  const [u, actings] = await Promise.all([db().doc(`users/${uid}`).get(), db().collection('actings').where('uid', '==', uid).get()])
  if (!u.exists || u.get('active') === false) throw new HttpsError('invalid-argument', 'person-unknown')
  const c = computeClaims(u.data()!, actings.docs.map((d) => d.data() as ActingDoc), now)
  return { rank: effectiveRank(c.rank, c.acting, now), name: String(u.get('name') ?? uid), dept: c.dept }
}

interface Live { id: string; roomName?: string | null; forName?: string; ref: DocumentReference; slots: Slot[]; roomId: string | null; forRank: string; bookedBy: string; onBehalfOf: string | null; title: string | null; secret: boolean; headcount: number; portable?: Record<string, number>; status: string }
const liveOf = (d: FirebaseFirestore.QueryDocumentSnapshot): Live => ({ id: d.id, ref: d.ref, ...(d.data() as Omit<Live, 'id' | 'ref'>) })

/** Live bookings that could touch `slots` (a booking spans at most 15 days, so look back that far). */
async function nearby(tx: Transaction, slots: Slot[], roomId?: string | null): Promise<Live[]> {
  let q: FirebaseFirestore.Query = db().collection('bookings')
  if (roomId) q = q.where('roomId', '==', roomId)
  q = q.where('start', '>', Timestamp.fromMillis(slots[0].start - 15 * DAY)).where('start', '<', Timestamp.fromMillis(slots[slots.length - 1].end + DAY))
  return (await tx.get(q)).docs.map(liveOf).filter((b) => LIVE.includes(b.status))
}

async function blockedDays(slots: Slot[], roomId: string | null): Promise<{ holiday: string | null; blocked: boolean }> {
  const days = [...new Set(slots.map((s) => dayOf(s.start)))]
  const hol = await Promise.all(days.map((d) => db().doc(`holidays/${d}`).get()))
  const holiday = hol.find((h) => h.exists)?.id ?? null
  if (!roomId) return { holiday, blocked: false }
  const blocks = await db().collection('roomBlocks').where('roomId', '==', roomId).get()
  const blocked = blocks.docs.some((b) => slots.some((s) => dayOf(s.start) >= b.get('from') && dayOf(s.start) <= b.get('to')))
  return { holiday, blocked }
}

/** Rooms free during `slots` that fit `headcount`, for a booker who loses their room. */
async function freeRooms(tx: Transaction, slots: Slot[], headcount: number, rules: Rules, skip: string[], takenRoom: string | null, forRank: string): Promise<{ id: string; name: string }[]> {
  const [rooms, all, blocks] = await Promise.all([db().collection('rooms').where('active', '==', true).get(), nearby(tx, slots), db().collection('roomBlocks').get()])
  const days = new Set(slots.map((s) => dayOf(s.start)))
  return rooms.docs
    .filter((r) => r.id !== takenRoom && Number(r.get('seats')) >= headcount && roomAllows(String(r.get('bookRule') ?? 'all'), forRank))
    .filter((r) => !all.some((b) => b.roomId === r.id && !skip.includes(b.id) && clash(b.slots, slots, rules.bufferMin * 60000)))
    .filter((r) => !blocks.docs.some((b) => b.get('roomId') === r.id && [...days].some((d) => d >= b.get('from') && d <= b.get('to'))))
    .map((r) => ({ id: r.id, name: String(r.get('name')) }))
    .slice(0, 5)
}

/** What a message is about. A confidential meeting's title is never put in a message. */
const about = (b: { secret?: boolean; title?: string | null; roomName?: string | null; slots: Slot[] }) =>
  ({ title: b.secret ? null : b.title ?? null, room: b.roomName ?? null, start: b.slots[0]?.start ?? null, end: b.slots[0]?.end ?? null })
function notify(tx: Transaction, uid: string, kind: string, bookingId: string, b: Parameters<typeof about>[0], data: Record<string, unknown> = {}) {
  tx.set(db().collection('notifications').doc(), { uid, kind, bookingId, data: { ...about(b), ...data }, read: false, at: FieldValue.serverTimestamp() })
}
const audit = (tx: Transaction, action: string, uid: string, data: Record<string, unknown>) =>
  tx.set(db().collection('auditLog').doc(), { action, uid, at: new Date(), ...data })
const people = (b: { bookedBy: string; onBehalfOf: string | null }) => [...new Set([b.bookedBy, b.onBehalfOf].filter((x): x is string => !!x))]

/**
 * Create or change a booking. One transaction reads every live booking that could clash, so of two
 * people booking the same slot at once only one succeeds (Firestore retries the other, which then sees the clash).
 */
export const saveBooking = onCall(async (req) => {
  const me = caller(req)
  const now = Date.now()
  const data = (req.data ?? {}) as { id?: unknown; takeOver?: unknown }
  const editId = typeof data.id === 'string' && data.id ? data.id : null
  const b: BookingInput = cleanInput(req.data)
  const rules = await readRules()
  const errors = inputErrors(b, rules, now)
  if (errors.length) throw new HttpsError('invalid-argument', errors[0], { errors })

  const behalf = b.onBehalfOf && b.onBehalfOf !== me.uid ? b.onBehalfOf : null
  if (behalf && !me.perms.can_book_on_behalf && !me.admin) throw new HttpsError('permission-denied', 'no-behalf')
  if (!behalf && !mayBook(effectiveRank(me.rank, me.acting, now), me.perms, me.admin)) throw new HttpsError('permission-denied', 'no-book')
  const self = await rankOf(me.uid, now)
  const forP = behalf ? await rankOf(behalf, now) : self

  const slots = slotsOf(b)
  let room: FirebaseFirestore.DocumentSnapshot | null = null
  if (b.roomId) {
    room = await db().doc(`rooms/${b.roomId}`).get()
    if (!room.exists || room.get('active') === false) throw new HttpsError('invalid-argument', 'room-unknown')
    if (!roomAllows(String(room.get('bookRule') ?? 'all'), forP.rank)) throw new HttpsError('permission-denied', 'room-rule')
    if (b.headcount > Number(room.get('seats'))) throw new HttpsError('invalid-argument', 'room-small')
  }
  // Holidays are open for booking: some events are held on them. The page warns; the server does not refuse.
  const { blocked } = await blockedDays(slots, b.roomId)
  if (blocked) throw new HttpsError('invalid-argument', 'room-blocked')
  const stock = Object.fromEntries((await db().collection('equipment').get()).docs.map((d) => [d.id, { total: Number(d.get('total') ?? 0), repair: Number(d.get('repair') ?? 0) }]))

  const ref = editId ? db().doc(`bookings/${editId}`) : db().collection('bookings').doc()
  const result = await db().runTransaction(async (tx) => {
    const old = editId ? await tx.get(ref) : null
    if (editId) {
      if (!old?.exists) throw new HttpsError('not-found', 'booking-missing')
      if (!people(old.data() as Live).includes(me.uid) && !me.admin) throw new HttpsError('permission-denied', 'not-yours')
      if (!LIVE.includes(old.get('status'))) throw new HttpsError('failed-precondition', 'booking-closed')
    }
    const buffer = rules.bufferMin * 60000
    const others = (await nearby(tx, slots)).filter((o) => o.id !== editId)
    const clashes = b.roomId ? others.filter((o) => o.roomId === b.roomId && clash(o.slots, slots, buffer)) : []
    const short = portableShort(b.portable, stock, others, slots)
    if (short.length) throw new HttpsError('failed-precondition', 'portable-short', { items: short })

    let status = needsApproval(b.format, forP.rank) ? 'pending' : 'approved'
    let takeFrom: string[] = []
    if (clashes.length) {
      const modes = clashes.map((c) => takeMode(forP.rank, c.forRank))
      const mode = modes.includes('no') ? 'no' : modes.includes('admin') ? 'admin' : 'now'
      if (data.takeOver !== true || mode === 'no') {
        throw new HttpsError('already-exists', 'slot-taken', {
          take: mode,
          clashes: clashes.map((c) => ({ id: c.id, title: c.secret ? null : c.title, forRank: c.forRank, slots: c.slots })),
        })
      }
      takeFrom = clashes.map((c) => c.id)
      if (mode === 'admin') status = 'take-pending'
      else {
        // Chair or Director General: the room is taken now, and the earlier bookers learn it in this same write.
        const free = await freeRooms(tx, slots, Math.max(...clashes.map((c) => c.headcount)), rules, [...takeFrom, ref.id], b.roomId, clashes[0].forRank)
        for (const c of clashes) {
          tx.update(c.ref, { status: 'taken', takenBy: ref.id, closedAt: FieldValue.serverTimestamp() })
          for (const uid of people(c)) notify(tx, uid, 'room-taken', c.id, c, { by: forP.name, rank: forP.rank, freeRooms: free })
        }
      }
    }
    if (old?.exists && old.get('status') === 'approved' && status === 'pending' && !needsReapproval({ roomId: old.get('roomId'), slots: old.get('slots') }, { roomId: b.roomId, slots })) {
      status = 'approved' // only the title, notes or services changed
    }

    const doc = {
      title: b.secret ? null : b.title,
      secret: b.secret,
      type: b.type,
      format: b.format,
      roomId: b.roomId,
      roomName: room ? String(room.get('name')) : null,
      slots,
      start: Timestamp.fromMillis(slots[0].start),
      end: Timestamp.fromMillis(slots[slots.length - 1].end),
      days: slots.length,
      headcount: b.headcount,
      bookedBy: me.uid,
      bookedByName: self.name,
      onBehalfOf: behalf,
      forName: forP.name,
      forRank: forP.rank,
      dept: b.dept ?? forP.dept,
      layout: b.layout,
      services: b.services,
      portable: b.portable,
      securityNotice: b.securityNotice,
      prepDone: false,
      status,
      takeFrom,
      updatedAt: FieldValue.serverTimestamp(),
      // Invitees stay on an edit; saveMeeting is what changes them.
      people: [...new Set([...people({ bookedBy: old?.exists ? old.get('bookedBy') : me.uid, onBehalfOf: behalf }), ...((old?.get('invitees') as string[] | undefined) ?? [])])],
      ...(old?.exists ? { bookedBy: old.get('bookedBy'), bookedByName: old.get('bookedByName') } : { createdAt: FieldValue.serverTimestamp(), createdMs: now }),
      ...(status === 'approved' && !old?.exists ? { decidedAt: FieldValue.serverTimestamp(), decidedBy: 'auto' } : {}),
    }
    tx.set(ref, doc, { merge: true })
    // The title and details live apart, so a confidential title never reaches an approver's device.
    tx.set(db().doc(`bookingDetails/${ref.id}`), {
      title: b.title, purpose: b.purpose, secret: b.secret, platform: b.platform, link: b.link, address: b.address, prepNotes: b.prepNotes,
      people: doc.people,
    }, { merge: true })
    audit(tx, editId ? 'booking-edit' : 'booking-create', me.uid, { bookingId: ref.id, status })
    return { id: ref.id, status }
  })
  logger.info('booking saved', { uid: me.uid, ...result })
  return result
})

/** Approve or reject a pending booking (never one's own). */
export const decideBooking = onCall(async (req) => decide(caller(req), req.data))

/** An approver's decision, from the app or from a Telegram button: the same checks either way. */
export async function decide(me: { uid: string; perms: Record<string, boolean> }, data: unknown) {
  const { id, approve, reason } = (data ?? {}) as { id?: unknown; approve?: unknown; reason?: unknown }
  if (typeof id !== 'string' || !id) throw new HttpsError('invalid-argument', 'booking-missing')
  const why = typeof reason === 'string' ? reason.trim().slice(0, 300) : ''
  if (approve !== true && !why) throw new HttpsError('invalid-argument', 'reason-missing')
  const rules = await readRules()
  return db().runTransaction(async (tx) => {
    const ref = db().doc(`bookings/${id}`)
    const s = await tx.get(ref)
    if (!s.exists) throw new HttpsError('not-found', 'booking-missing')
    if (s.get('status') !== 'pending') throw new HttpsError('failed-precondition', 'not-pending')
    const ok = mayApprove(me.uid, me.perms, { bookedBy: s.get('bookedBy'), onBehalfOf: s.get('onBehalfOf'), createdAt: s.get('createdMs') ?? 0, start: s.get('start').toMillis() }, rules, Date.now())
    if (ok !== 'ok') throw new HttpsError('permission-denied', ok)
    const status = approve === true ? 'approved' : 'rejected'
    tx.update(ref, { status, decidedBy: me.uid, decidedAt: FieldValue.serverTimestamp(), reason: why || null, ...(status === 'rejected' ? { closedAt: FieldValue.serverTimestamp() } : {}) })
    for (const uid of people(s.data() as Live)) notify(tx, uid, status, id, s.data() as Live, { reason: why })
    audit(tx, 'booking-' + status, me.uid, { bookingId: id })
    return { status }
  })
}

/** Admin confirms or refuses a request to take a room from a lower-ranked booking. */
export const decideTake = onCall(async (req) => {
  const me = caller(req)
  if (!me.admin) throw new HttpsError('permission-denied', 'not-admin')
  const { id, approve, reason } = (req.data ?? {}) as { id?: unknown; approve?: unknown; reason?: unknown }
  if (typeof id !== 'string' || !id) throw new HttpsError('invalid-argument', 'booking-missing')
  const rules = await readRules()
  return db().runTransaction(async (tx) => {
    const ref = db().doc(`bookings/${id}`)
    const s = await tx.get(ref)
    if (!s.exists || s.get('status') !== 'take-pending') throw new HttpsError('failed-precondition', 'not-pending')
    const b = liveOf(s as FirebaseFirestore.QueryDocumentSnapshot)
    if (people(b).includes(me.uid)) throw new HttpsError('permission-denied', 'own')
    if (approve !== true) {
      tx.update(ref, { status: 'rejected', decidedBy: me.uid, decidedAt: FieldValue.serverTimestamp(), reason: typeof reason === 'string' ? reason.slice(0, 300) : null, closedAt: FieldValue.serverTimestamp() })
      for (const uid of people(b)) notify(tx, uid, 'take-refused', id, b)
      return { status: 'rejected' }
    }
    const clashes = (await nearby(tx, b.slots, b.roomId)).filter((o) => o.id !== id && clash(o.slots, b.slots, rules.bufferMin * 60000))
    if (clashes.some((c) => takeMode(b.forRank, c.forRank) === 'no')) throw new HttpsError('failed-precondition', 'cannot-take')
    const free = await freeRooms(tx, b.slots, Math.max(...clashes.map((c) => c.headcount)), rules, [...clashes.map((c) => c.id), id], b.roomId, clashes[0]?.forRank ?? '')
    for (const c of clashes) {
      tx.update(c.ref, { status: 'taken', takenBy: id, closedAt: FieldValue.serverTimestamp() })
      for (const uid of people(c)) notify(tx, uid, 'room-taken', c.id, c, { by: b.forName, rank: b.forRank, freeRooms: free })
    }
    tx.update(ref, { status: 'approved', decidedBy: me.uid, decidedAt: FieldValue.serverTimestamp() })
    for (const uid of people(b)) notify(tx, uid, 'approved', id, b)
    audit(tx, 'room-take', me.uid, { bookingId: id, from: clashes.map((c) => c.id) })
    return { status: 'approved' }
  })
})

/** Cancel: frees the room, the borrowed equipment and the preparation tasks, and tells everyone involved. */
export const cancelBooking = onCall(async (req) => {
  const me = caller(req)
  const { id } = (req.data ?? {}) as { id?: unknown }
  if (typeof id !== 'string' || !id) throw new HttpsError('invalid-argument', 'booking-missing')
  return db().runTransaction(async (tx) => {
    const ref = db().doc(`bookings/${id}`)
    const s = await tx.get(ref)
    if (!s.exists) throw new HttpsError('not-found', 'booking-missing')
    const b = s.data() as Live
    if (!people(b).includes(me.uid) && !me.admin) throw new HttpsError('permission-denied', 'not-yours')
    if (!LIVE.includes(b.status)) throw new HttpsError('failed-precondition', 'booking-closed')
    tx.update(ref, { status: 'cancelled', cancelledBy: me.uid, closedAt: FieldValue.serverTimestamp() })
    for (const uid of people(b).filter((u) => u !== me.uid)) notify(tx, uid, 'cancelled', id, b)
    audit(tx, 'booking-cancel', me.uid, { bookingId: id })
    return { status: 'cancelled' }
  })
})

/** Administration & Finance marks the room set-up and services ready (Admin for now). */
export const markPrep = onCall(async (req) => {
  const me = caller(req)
  if (!me.admin) throw new HttpsError('permission-denied', 'not-admin')
  const { id, done } = (req.data ?? {}) as { id?: unknown; done?: unknown }
  if (typeof id !== 'string' || !id) throw new HttpsError('invalid-argument', 'booking-missing')
  await db().doc(`bookings/${id}`).update({ prepDone: done === true, prepBy: me.uid })
  return { done: done === true }
})

/** When the Admin blocks a room, everyone with a live booking in those days is told. */
export const roomBlockNotice = onDocumentWritten('roomBlocks/{id}', async (event) => {
  const b = event.data?.after.data()
  if (!b) return
  const from = Date.parse(`${b.from}T00:00:00+07:00`)
  const to = Date.parse(`${b.to}T23:59:59+07:00`)
  const hits = await db().collection('bookings').where('roomId', '==', b.roomId).where('start', '>', Timestamp.fromMillis(from - 15 * DAY)).where('start', '<', Timestamp.fromMillis(to)).get()
  const batch = db().batch()
  let n = 0
  for (const d of hits.docs) {
    const x = d.data() as Live
    if (!LIVE.includes(x.status) || !x.slots.some((s) => s.start <= to && s.end >= from)) continue
    batch.update(d.ref, { blocked: true })
    for (const uid of people(x)) {
      batch.set(db().collection('notifications').doc(), { uid, kind: 'room-blocked', bookingId: d.id, data: { ...about(x), reason: b.reason ?? '', from: b.from, to: b.to }, read: false, at: FieldValue.serverTimestamp() })
      n++
    }
  }
  if (n) await batch.commit()
})
