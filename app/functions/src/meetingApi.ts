// Invitations, replies, reminders and the agenda (spec M3 §1 and §4).
// Invitation docs: invites/{bookingId}_{uid}. They are written only here, and become visible to the invitee
// (sent: true) once the booking is approved, never before.
import { randomBytes } from 'node:crypto'
import { FieldValue, getFirestore, Timestamp, type Transaction } from 'firebase-admin/firestore'
import { logger } from 'firebase-functions/v2'
import { onDocumentWritten } from 'firebase-functions/v2/firestore'
import { HttpsError as BaseError, onCall, type CallableRequest, type FunctionsErrorCode } from 'firebase-functions/v2/https'
import { LIVE, type Slot } from './booking'
import { rebuildRoster } from './attendanceApi'
import { securityFollowUp } from './securityApi'
import { BOT_TOKEN } from './telegram'
import { withIds } from './guest'
import { markLetterOutdated } from './letterApi'
import { changesOf, cleanMeeting, isOrganiser, meetingErrors, REPLIES, type Role } from './meeting'
import { carried, withCarryItem, type AgendaItem } from './task'

class HttpsError extends BaseError {
  constructor(code: FunctionsErrorCode, reason: string, extra: Record<string, unknown> = {}) {
    super(code, reason, { reason, ...extra })
  }
}
const db = () => getFirestore()
const HOUR = 3600000

function caller(req: CallableRequest) {
  const t = req.auth?.token
  if (!req.auth || !t) throw new HttpsError('unauthenticated', 'signed-out')
  return { uid: req.auth.uid, admin: t.admin === true }
}

interface BookingDoc {
  bookedBy: string
  onBehalfOf: string | null
  status: string
  secret: boolean
  title: string | null
  roomName: string | null
  format: string
  slots: Slot[]
  invitees?: string[]
  remindedAt?: number
}
const organisers = (b: BookingDoc) => [...new Set([b.bookedBy, b.onBehalfOf].filter((x): x is string => !!x))]
const snap = (b: BookingDoc) => ({ start: b.slots[0].start, end: b.slots[b.slots.length - 1].end, roomName: b.roomName ?? null })
const inviteId = (bookingId: string, uid: string) => `${bookingId}_${uid}`
const newCode = () => randomBytes(18).toString('base64url')
const notice = (b: BookingDoc) => ({ title: b.secret ? null : b.title, room: b.roomName ?? null, start: b.slots[0]?.start ?? null, end: b.slots[0]?.end ?? null })
function notify(tx: Transaction | FirebaseFirestore.WriteBatch, uid: string, kind: string, bookingId: string, b: BookingDoc, data: Record<string, unknown> = {}) {
  ;(tx as FirebaseFirestore.WriteBatch).set(db().collection('notifications').doc(), { uid, kind, bookingId, data: { ...notice(b), ...data }, read: false, at: FieldValue.serverTimestamp() })
}
const audit = (tx: Transaction, action: string, uid: string, data: Record<string, unknown>) =>
  tx.set(db().collection('auditLog').doc(), { action, uid, at: new Date(), ...data })

interface Person { name: string; rank: string; dept: string | null; active: boolean }
async function peopleOf(uids: string[]): Promise<Map<string, Person>> {
  const out = new Map<string, Person>()
  if (!uids.length) return out
  const docs = await db().getAll(...uids.map((u) => db().doc(`users/${u}`)))
  for (const d of docs) if (d.exists) out.set(d.id, { name: String(d.get('name') ?? ''), rank: String(d.get('rank') ?? ''), dept: d.get('dept') ?? null, active: d.get('active') !== false })
  return out
}

function inviteDoc(bookingId: string, b: BookingDoc, uid: string, p: Person, role: Role, sent: boolean, extra: Record<string, unknown> = {}) {
  return {
    bookingId, uid, name: p.name, rank: p.rank, dept: p.dept, role, reply: 'wait', reason: '', delegateTo: null, delegateOf: null,
    code: newCode(), sent, cancelled: false, organisers: organisers(b), secret: b.secret, title: b.secret ? null : b.title, format: b.format,
    ...snap(b), startTs: Timestamp.fromMillis(b.slots[0].start), createdAt: FieldValue.serverTimestamp(), ...extra,
  }
}

/** Organiser saves attendees, guests, the agenda and the invitation details. New invitees are told at once if the booking is approved. */
export const saveMeeting = onCall({ secrets: [BOT_TOKEN] }, async (req) => {
  const me = caller(req)
  const data = (req.data ?? {}) as { id?: unknown }
  const id = typeof data.id === 'string' ? data.id : ''
  if (!id) throw new HttpsError('invalid-argument', 'booking-missing')
  const m = cleanMeeting(req.data)
  const users = await peopleOf(m.invitees.map((i) => i.uid))
  const missing = m.invitees.filter((i) => !users.get(i.uid)?.active).map((i) => i.uid)
  if (missing.length) throw new HttpsError('invalid-argument', 'invitee-unknown', { uids: missing })

  const result = await db().runTransaction(async (tx) => {
    const ref = db().doc(`bookings/${id}`)
    const s = await tx.get(ref)
    if (!s.exists) throw new HttpsError('not-found', 'booking-missing')
    const b = s.data() as BookingDoc
    if (!isOrganiser(b, me.uid, false)) throw new HttpsError('permission-denied', 'not-organiser')
    if (!LIVE.includes(b.status)) throw new HttpsError('failed-precondition', 'booking-closed')
    const errors = meetingErrors(m, b.slots[0].start)
    if (errors.length) throw new HttpsError('invalid-argument', errors[0], { errors })

    const old = new Map((await tx.get(db().collection('invites').where('bookingId', '==', id))).docs.map((d) => [d.get('uid') as string, d]))
    const sent = b.status === 'approved'
    const want = new Map(m.invitees.map((i) => [i.uid, i.role]))
    let added = 0
    let removed = 0
    for (const [uid, role] of want) {
      const o = old.get(uid)
      if (!o) {
        tx.set(db().doc(`invites/${inviteId(id, uid)}`), inviteDoc(id, b, uid, users.get(uid)!, role, sent))
        if (sent) notify(tx, uid, 'invited', id, b, { role })
        added++
      } else if (o.get('role') !== role) tx.update(o.ref, { role })
    }
    // Delegates stay while the person who sent them stays invited.
    for (const [uid, o] of old) {
      const keep = want.has(uid) || (o.get('delegateOf') && want.has(o.get('delegateOf')))
      if (keep) continue
      tx.delete(o.ref)
      if (o.get('sent') && !o.get('cancelled')) notify(tx, uid, 'uninvited', id, b)
      removed++
    }
    const invitees = [...old.keys(), ...want.keys()].filter((u) => want.has(u) || (old.get(u)?.get('delegateOf') && want.has(old.get(u)!.get('delegateOf'))))
    const uniq = [...new Set(invitees)]
    const chair = m.invitees.find((i) => i.role === 'chair')
    const people = [...new Set([...organisers(b), ...uniq])]
    tx.update(ref, {
      invitees: uniq, people, guestCount: m.guests.length,
      chairId: chair?.uid ?? null, chairName: chair ? users.get(chair.uid)!.name : null,
    })
    // Each guest keeps a stable id, so their card link and QR survive later saves (issue #1).
    const guests = withIds(m.guests, () => 'g' + randomBytes(9).toString('base64url')).guests
    tx.set(db().doc(`bookingDetails/${id}`), {
      people, guests, agenda: m.agenda, dress: m.dress, prepare: m.prepare, replyBy: m.replyBy,
    }, { merge: true })
    audit(tx, 'meeting-save', me.uid, { bookingId: id, added, removed, invitees: uniq.length, guests: m.guests.length })
    return { invitees: uniq.length, added, removed, sent }
  })
  await rebuildRoster(id)
  await securityFollowUp(id, me.uid)
  logger.info('meeting saved', { uid: me.uid, id, ...result })
  return result
})

/** An invitee answers: attending, not attending (with a reason) or sends a delegate. A delegate gets their own invitation and QR; the sender's QR stops working. */
export const replyInvite = onCall(async (req) => answerInvite(caller(req).uid, req.data))

/** The invitee's answer, from the app or from a Telegram button: the same checks either way. */
export async function answerInvite(uid: string, data: unknown) {
  const me = { uid }
  const d = (data ?? {}) as { id?: unknown; reply?: unknown; reason?: unknown; delegateTo?: unknown }
  const id = typeof d.id === 'string' ? d.id : ''
  const reply = (REPLIES as readonly unknown[]).includes(d.reply) ? (d.reply as (typeof REPLIES)[number]) : null
  const reason = typeof d.reason === 'string' ? d.reason.trim().slice(0, 300) : ''
  const to = typeof d.delegateTo === 'string' ? d.delegateTo : ''
  if (!id || !reply) throw new HttpsError('invalid-argument', 'reply-bad')
  if (reply === 'no' && !reason) throw new HttpsError('invalid-argument', 'reason-missing')
  if (reply === 'del' && (!to || to === me.uid)) throw new HttpsError('invalid-argument', 'delegate-missing')
  const delegate = reply === 'del' ? (await peopleOf([to])).get(to) : undefined
  if (reply === 'del' && !delegate?.active) throw new HttpsError('invalid-argument', 'delegate-unknown')

  const out = await db().runTransaction(async (tx) => {
    const ref = db().doc(`invites/${inviteId(id, me.uid)}`)
    const bref = db().doc(`bookings/${id}`)
    const [inv, bs] = await Promise.all([tx.get(ref), tx.get(bref)])
    if (!inv.exists || !inv.get('sent') || !bs.exists) throw new HttpsError('not-found', 'invite-missing')
    const b = bs.data() as BookingDoc
    if (inv.get('cancelled') || !LIVE.includes(b.status)) throw new HttpsError('failed-precondition', 'meeting-closed')
    if (b.slots[b.slots.length - 1].end < Date.now()) throw new HttpsError('failed-precondition', 'meeting-over')
    if (inv.get('reply') === 'del') throw new HttpsError('failed-precondition', 'already-delegated')
    if (reply === 'del') {
      const dref = db().doc(`invites/${inviteId(id, to)}`)
      if ((await tx.get(dref)).exists) throw new HttpsError('already-exists', 'delegate-invited')
      tx.set(dref, inviteDoc(id, b, to, delegate!, inv.get('role'), true, { delegateOf: me.uid, delegateOfName: inv.get('name') }))
      notify(tx, to, 'invited', id, b, { role: inv.get('role'), from: inv.get('name') })
      const invitees = [...new Set([...(b.invitees ?? []), to])]
      const people = [...new Set([...organisers(b), ...invitees])]
      tx.update(bref, { invitees, people })
      tx.set(db().doc(`bookingDetails/${id}`), { people }, { merge: true })
    }
    tx.update(ref, {
      reply, reason: reply === 'no' ? reason : '', delegateTo: reply === 'del' ? to : null, delegateToName: reply === 'del' ? delegate!.name : null,
      repliedAt: FieldValue.serverTimestamp(), ...(reply === 'del' ? { code: FieldValue.delete() } : {}),
    })
    for (const o of organisers(b)) if (o !== me.uid) notify(tx, o, 'invite-reply', id, b, { who: inv.get('name'), reply, reason, to: delegate?.name ?? null })
    return { reply }
  })
  await rebuildRoster(id)
  return out
}

/** Organiser reminds everyone who has not answered. At most once an hour. */
export const remindInvitees = onCall(async (req) => {
  const me = caller(req)
  const id = typeof (req.data as { id?: unknown })?.id === 'string' ? (req.data as { id: string }).id : ''
  return db().runTransaction(async (tx) => {
    const bref = db().doc(`bookings/${id}`)
    const bs = await tx.get(bref)
    if (!bs.exists) throw new HttpsError('not-found', 'booking-missing')
    const b = bs.data() as BookingDoc
    if (!isOrganiser(b, me.uid, false)) throw new HttpsError('permission-denied', 'not-organiser')
    if (b.status !== 'approved') throw new HttpsError('failed-precondition', 'not-approved')
    if (b.remindedAt && Date.now() - b.remindedAt < HOUR) throw new HttpsError('resource-exhausted', 'too-soon', { at: b.remindedAt })
    const waiting = (await tx.get(db().collection('invites').where('bookingId', '==', id))).docs.filter((d) => d.get('sent') && !d.get('cancelled') && d.get('reply') === 'wait')
    for (const d of waiting) notify(tx, d.get('uid'), 'invite-remind', id, b)
    tx.update(bref, { remindedAt: Date.now() })
    return { reminded: waiting.length }
  })
})

/**
 * Organiser sends the agenda to everyone invited. Unfinished tasks from the same organisers' earlier meetings
 * (issue #8) go on top as one review item, and their ids are kept so the agenda tab can list them.
 */
export const sendAgenda = onCall(async (req) => {
  const me = caller(req)
  const id = typeof (req.data as { id?: unknown })?.id === 'string' ? (req.data as { id: string }).id : ''
  return db().runTransaction(async (tx) => {
    const [bs, det] = await Promise.all([tx.get(db().doc(`bookings/${id}`)), tx.get(db().doc(`bookingDetails/${id}`))])
    if (!bs.exists) throw new HttpsError('not-found', 'booking-missing')
    const b = bs.data() as BookingDoc
    if (!isOrganiser(b, me.uid, false)) throw new HttpsError('permission-denied', 'not-organiser')
    if (b.status !== 'approved') throw new HttpsError('failed-precondition', 'not-approved')
    if (!(det.get('agenda') ?? []).length) throw new HttpsError('failed-precondition', 'agenda-empty')
    const orgs = organisers(b)
    const open = (await tx.get(db().collection('tasks').where('organisers', 'array-contains-any', orgs).where('done', '==', false).where('secret', '==', false))).docs
    const carry = carried(open.map((d) => ({ id: d.id, ...(d.data() as Parameters<typeof carried>[0][number]) })), { id, organisers: orgs, start: b.slots[0].start })
    const agenda = withCarryItem((det.get('agenda') ?? []) as AgendaItem[], carry.length)
    const to = (await tx.get(db().collection('invites').where('bookingId', '==', id))).docs.filter((d) => d.get('sent') && !d.get('cancelled') && d.get('reply') !== 'del' && d.get('reply') !== 'no')
    for (const d of to) notify(tx, d.get('uid'), 'agenda', id, b, { items: agenda.length })
    tx.set(db().doc(`bookingDetails/${id}`), { agendaSentAt: Date.now(), agenda, carriedTasks: carry.map((t) => t.id) }, { merge: true })
    return { sent: to.length }
  })
})

/**
 * Keeps invitations in step with their booking: sends them when the booking is approved, tells everyone
 * when an approved meeting moves (time or room), and when it is cancelled, refused or loses its room.
 */
export const syncInvites = onDocumentWritten({ document: 'bookings/{id}', secrets: [BOT_TOKEN] }, async (event) => {
  const id = event.params.id
  const before = event.data?.before.exists ? (event.data.before.data() as BookingDoc) : null
  const after = event.data?.after.exists ? (event.data.after.data() as BookingDoc) : null
  if (!after) return
  const moved = !before || before.status !== after.status || JSON.stringify(before.slots) !== JSON.stringify(after.slots) || before.roomName !== after.roomName
  if (before && before.status === 'approved' && after.status === 'approved' && changesOf(snap(before), snap(after)).length) await markLetterOutdated(id, after)
  const invites = await db().collection('invites').where('bookingId', '==', id).get()
  if (invites.empty) {
    // Still rebuild on any status change: guest cards and the roster must follow approval and cancellation alike.
    if (moved) await rebuildRoster(id)
    if (moved) await securityFollowUp(id, 'system')
    return
  }
  const batch = db().batch()
  let n = 0
  if (after.status === 'approved') {
    const now = snap(after)
    const log: { what: string[]; from: unknown; to: unknown; at: number }[] = []
    for (const d of invites.docs) {
      if (d.get('cancelled')) continue
      if (!d.get('sent')) {
        batch.update(d.ref, { sent: true, ...now, startTs: Timestamp.fromMillis(now.start), title: after.secret ? null : after.title, secret: after.secret, organisers: organisers(after) })
        notify(batch, d.get('uid'), 'invited', id, after, { role: d.get('role') })
        n++
        continue
      }
      // An invite without times (older or hand-made data) must not crash the trigger: Firestore refuses undefined (issue #56).
      const old = { start: d.get('start') ?? null, end: d.get('end') ?? null, roomName: d.get('roomName') ?? null }
      const what = changesOf(old, now)
      if (!what.length) continue
      batch.update(d.ref, { ...now, startTs: Timestamp.fromMillis(now.start) })
      if (d.get('reply') !== 'del') notify(batch, d.get('uid'), 'invite-changed', id, after, { what, oldStart: old.start ?? null, oldRoom: old.roomName })
      if (!log.length) log.push({ what, from: old, to: now, at: Date.now() })
      n++
    }
    if (log.length) batch.set(db().doc(`bookingDetails/${id}`), { changes: FieldValue.arrayUnion(...log) }, { merge: true })
  } else if (!LIVE.includes(after.status) && before && LIVE.includes(before.status)) {
    for (const d of invites.docs) {
      if (d.get('cancelled')) continue
      batch.update(d.ref, { cancelled: true })
      if (d.get('sent') && d.get('reply') !== 'del') notify(batch, d.get('uid'), 'invite-cancelled', id, after)
      n++
    }
  }
  if (n) await batch.commit()
  if (n || moved) await rebuildRoster(id)
  if (moved) await securityFollowUp(id, 'system')
})
