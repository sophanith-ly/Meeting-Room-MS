// Official invitation letters (spec M3 §2): the organiser prepares, the signer signs, then it can be sent.
// letters/{bookingId}: written only here. Signing gives the next number of the year (counters/letters-{year}, in a
// transaction, so numbers never repeat) and creates verify/{verifyId}, the public record behind the verify QR
// (number, date and signer only). A signed letter that is edited goes back to draft and its number is revoked.
import { randomBytes } from 'node:crypto'
import { FieldValue, getFirestore, type Transaction } from 'firebase-admin/firestore'
import { logger } from 'firebase-functions/v2'
import { HttpsError as BaseError, onCall, type CallableRequest, type FunctionsErrorCode } from 'firebase-functions/v2/https'
import { LIVE, type Slot } from './booking'
import { cleanLetter, letterErrors, maySign, refText, signerTitle } from './letter'

class HttpsError extends BaseError {
  constructor(code: FunctionsErrorCode, reason: string, extra: Record<string, unknown> = {}) {
    super(code, reason, { reason, ...extra })
  }
}
const db = () => getFirestore()
function caller(req: CallableRequest) {
  if (!req.auth) throw new HttpsError('unauthenticated', 'signed-out')
  return { uid: req.auth.uid }
}
const idOf = (req: CallableRequest) => {
  const id = (req.data as { id?: unknown })?.id
  if (typeof id !== 'string' || !/^[\w-]{1,128}$/.test(id)) throw new HttpsError('invalid-argument', 'booking-missing')
  return id
}
interface BookingDoc { bookedBy: string; onBehalfOf: string | null; status: string; secret: boolean; title: string | null; roomId: string | null; roomName: string | null; slots: Slot[]; chairId?: string | null; chairName?: string | null }
const organisers = (b: Pick<BookingDoc, 'bookedBy' | 'onBehalfOf'>) => [...new Set([b.bookedBy, b.onBehalfOf].filter((x): x is string => !!x))]
function notify(tx: Transaction, uid: string, kind: string, bookingId: string, b: Pick<BookingDoc, 'secret' | 'title' | 'roomName' | 'slots'>, data: Record<string, unknown> = {}) {
  tx.set(db().collection('notifications').doc(), {
    uid, kind, bookingId, read: false, at: FieldValue.serverTimestamp(),
    data: { title: b.secret ? null : b.title, room: b.roomName ?? null, start: b.slots[0]?.start ?? null, end: b.slots[0]?.end ?? null, ...data },
  })
}
const audit = (tx: Transaction, action: string, uid: string, data: Record<string, unknown>) =>
  tx.set(db().collection('auditLog').doc(), { action, uid, at: new Date(), ...data })
const yearOf = (ms: number) => Number(new Date(ms + 7 * 3600e3).toISOString().slice(0, 4))

async function loadBooking(tx: Transaction, id: string) {
  const s = await tx.get(db().doc(`bookings/${id}`))
  if (!s.exists) throw new HttpsError('not-found', 'booking-missing')
  return s.data() as BookingDoc
}

/** Organiser saves the letter; with ask, it goes to the signer. Editing a signed letter revokes its number. */
export const saveLetter = onCall(async (req) => {
  const me = caller(req)
  const id = idOf(req)
  const l = cleanLetter(req.data)
  const errors = letterErrors(l)
  if (errors.length) throw new HttpsError('invalid-argument', errors[0], { errors })
  const signer = await db().doc(`users/${l.signerUid}`).get()
  if (!signer.exists || !maySign(signer.data()!)) throw new HttpsError('invalid-argument', 'signer-not-allowed')

  return db().runTransaction(async (tx) => {
    const b = await loadBooking(tx, id)
    if (!organisers(b).includes(me.uid)) throw new HttpsError('permission-denied', 'not-organiser')
    if (!LIVE.includes(b.status)) throw new HttpsError('failed-precondition', 'booking-closed')
    const ref = db().doc(`letters/${id}`)
    const old = await tx.get(ref)
    const wasSigned = old.exists && old.get('status') === 'signed'
    if (wasSigned) tx.update(db().doc(`verify/${old.get('verifyId')}`), { revoked: true, revokedAt: Date.now() })
    const status = l.ask ? 'waiting' : 'draft'
    tx.set(ref, {
      bookingId: id, mode: l.mode, qr: l.qr, signerUid: l.signerUid, signerName: String(signer.get('name') ?? ''),
      subject: l.subject, to: l.to, body: l.body, phone: l.phone, cite: l.cite, note: l.note, closing: l.closing, copyTo: l.copyTo, chair: l.chair, place: l.place, dress: l.dress, online: l.online, agenda: l.agenda, show: l.show, status, readers: [...new Set([...organisers(b), l.signerUid])],
      number: null, ref: null, verifyId: null, signedAt: null, facts: null, outdated: false, sentAt: null,
      ...(wasSigned ? { revokedRefs: FieldValue.arrayUnion(old.get('ref')) } : {}),
      updatedAt: FieldValue.serverTimestamp(), updatedBy: me.uid,
    }, { merge: true })
    if (l.ask) notify(tx, l.signerUid, 'letter-sign', id, b)
    audit(tx, wasSigned ? 'letter-revoke' : 'letter-save', me.uid, { bookingId: id, status, ...(wasSigned ? { ref: old.get('ref') } : {}) })
    return { status, revoked: wasSigned ? old.get('ref') : null }
  })
})

/** The chosen signer signs: the letter gets the next number of the year and a public verify record. */
export const signLetter = onCall(async (req) => {
  const me = caller(req)
  const id = idOf(req)
  const [user, det] = await Promise.all([db().doc(`users/${me.uid}`).get(), db().doc(`bookingDetails/${id}`).get()])
  if (!user.exists || !maySign(user.data()!)) throw new HttpsError('permission-denied', 'signer-not-allowed')
  const dept = user.get('dept') ? await db().doc(`departments/${user.get('dept')}`).get() : null
  const title = signerTitle(user.data()!, dept?.exists ? String(dept.get('name') ?? '') : null)

  const out = await db().runTransaction(async (tx) => {
    const b = await loadBooking(tx, id)
    const lref = db().doc(`letters/${id}`)
    const l = await tx.get(lref)
    if (!l.exists) throw new HttpsError('not-found', 'letter-missing')
    if (l.get('signerUid') !== me.uid) throw new HttpsError('permission-denied', 'not-signer')
    if (l.get('status') !== 'waiting') throw new HttpsError('failed-precondition', 'not-waiting')
    if (b.status !== 'approved') throw new HttpsError('failed-precondition', 'not-approved')
    const room = b.roomId ? await tx.get(db().doc(`rooms/${b.roomId}`)) : null
    const chair = b.chairId ? await tx.get(db().doc(`users/${b.chairId}`)) : null
    const now = Date.now()
    const year = yearOf(now)
    const cref = db().doc(`counters/letters-${year}`)
    const c = await tx.get(cref)
    const number = (c.exists ? Number(c.get('last') ?? 0) : 0) + 1
    tx.set(cref, { last: number, year })
    const verifyId = randomBytes(12).toString('base64url')
    const ref = refText(number)
    // What the signer saw is what stays on the letter, even if the meeting changes later.
    const facts = {
      title: det.get('title') ?? b.title ?? '', slots: b.slots, roomName: b.roomName ?? null, roomFloor: room?.get('floor') ?? null,
      mapUrl: room?.get('mapUrl') || null, platform: det.get('platform') ?? '', link: det.get('link') ?? '', address: det.get('address') ?? '',
      dress: det.get('dress') ?? '', chairName: b.chairName ?? null, chairTitle: chair?.get('title') ?? null,
      agenda: ((det.get('agenda') ?? []) as { topic?: unknown }[]).map((a) => String(a?.topic ?? '').trim()).filter(Boolean),
    }
    tx.set(db().doc(`verify/${verifyId}`), { ref, number, year, signedAt: now, signerName: String(user.get('name') ?? ''), signerTitle: title, revoked: false })
    tx.update(lref, { status: 'signed', number, year, ref, verifyId, signedAt: now, signerName: String(user.get('name') ?? ''), signerTitle: title, facts, outdated: false })
    for (const o of organisers(b)) if (o !== me.uid) notify(tx, o, 'letter-signed', id, b, { ref })
    audit(tx, 'letter-sign', me.uid, { bookingId: id, ref, number, year })
    return { ref, number }
  })
  logger.info('letter signed', { id, ...out })
  return out
})

/** Organiser sends a signed letter to everyone invited. Unsigned or outdated letters are refused. */
export const sendLetter = onCall(async (req) => {
  const me = caller(req)
  const id = idOf(req)
  return db().runTransaction(async (tx) => {
    const b = await loadBooking(tx, id)
    if (!organisers(b).includes(me.uid)) throw new HttpsError('permission-denied', 'not-organiser')
    const lref = db().doc(`letters/${id}`)
    const l = await tx.get(lref)
    if (!l.exists || l.get('status') !== 'signed') throw new HttpsError('failed-precondition', 'not-signed')
    if (l.get('outdated')) throw new HttpsError('failed-precondition', 'letter-outdated')
    if (b.status !== 'approved') throw new HttpsError('failed-precondition', 'not-approved')
    const to = (await tx.get(db().collection('invites').where('bookingId', '==', id))).docs
      .filter((d) => d.get('sent') && !d.get('cancelled') && d.get('reply') !== 'del').map((d) => d.get('uid') as string)
    if (!to.length) throw new HttpsError('failed-precondition', 'no-recipients')
    for (const u of to) notify(tx, u, 'letter', id, b, { ref: l.get('ref') })
    tx.update(lref, { sentAt: Date.now(), sentTo: to.length, readers: FieldValue.arrayUnion(...to) })
    audit(tx, 'letter-send', me.uid, { bookingId: id, ref: l.get('ref'), to: to.length })
    return { sent: to.length }
  })
})

/** Called when an approved meeting moves: a signed letter no longer matches and must be signed again. */
export async function markLetterOutdated(id: string, b: Pick<BookingDoc, 'bookedBy' | 'onBehalfOf' | 'secret' | 'title' | 'roomName' | 'slots'>) {
  const ref = db().doc(`letters/${id}`)
  await db().runTransaction(async (tx) => {
    const l = await tx.get(ref)
    if (!l.exists || l.get('status') !== 'signed' || l.get('outdated')) return
    tx.update(ref, { outdated: true })
    for (const o of organisers(b)) notify(tx, o, 'letter-outdated', id, b, { ref: l.get('ref') })
  })
}
