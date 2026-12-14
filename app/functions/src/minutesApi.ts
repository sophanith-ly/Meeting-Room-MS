// Meeting minutes (issue #6). Written only here; firestore.rules let the writers and approvers read the working copy,
// and each shared version's recipients read that version. See minutes.ts for the flow.
import { FieldValue, getFirestore, type Transaction } from 'firebase-admin/firestore'
import { HttpsError as BaseError, onCall, type CallableRequest, type FunctionsErrorCode } from 'firebase-functions/v2/https'
import type { Slot } from './booking'
import { genderOf } from './gender'
import { cleanMinutes, minutesErrors, nextOnSave, presentFrom, readersOf, rolesOf, seedItems, sharersOf, type InviteLite, type MinutesItem, type MinutesState } from './minutes'

class HttpsError extends BaseError {
  constructor(code: FunctionsErrorCode, reason: string, extra: Record<string, unknown> = {}) {
    super(code, reason, { reason, ...extra })
  }
}
const db = () => getFirestore()
const ID = /^[A-Za-z0-9_-]{1,128}$/

function caller(req: CallableRequest) {
  if (!req.auth) throw new HttpsError('unauthenticated', 'signed-out')
  return { uid: req.auth.uid }
}
interface MinutesDoc { state: MinutesState; version: number; items: MinutesItem[]; present: string[]; closedAt: string; note?: string }

/** The meeting, its people and who may write or approve. Minutes are only for approved meetings that have begun. */
async function load(id: string) {
  if (!ID.test(id)) throw new HttpsError('invalid-argument', 'booking-missing')
  const [b, det, inv] = await Promise.all([
    db().doc(`bookings/${id}`).get(),
    db().doc(`bookingDetails/${id}`).get(),
    db().collection('invites').where('bookingId', '==', id).get(),
  ])
  if (!b.exists) throw new HttpsError('not-found', 'booking-missing')
  if (b.get('status') !== 'approved') throw new HttpsError('failed-precondition', 'not-approved')
  const slots = b.get('slots') as Slot[]
  if (slots[0].start > Date.now()) throw new HttpsError('failed-precondition', 'too-early')
  const organisers = [b.get('bookedBy'), b.get('onBehalfOf')].filter((x): x is string => !!x)
  const invites: InviteLite[] = inv.docs.map((d) => ({
    uid: String(d.get('uid')), name: String(d.get('name') ?? ''), role: String(d.get('role') ?? 'member'),
    reply: String(d.get('reply') ?? 'wait'), cancelled: d.get('cancelled') === true, sent: d.get('sent') === true,
  }))
  const secret = b.get('secret') === true
  const about = { title: secret ? null : ((det.get('title') as string) ?? b.get('title') ?? null), room: b.get('roomName') ?? null, start: slots[0].start }
  const people = invites.filter((i) => !i.cancelled && i.reply !== 'del').map((i) => ({ uid: i.uid, name: i.name, role: i.role }))
  return { b, det, invites, people, roles: rolesOf(invites, organisers), secret, about, fullTitle: (det.get('title') as string) ?? b.get('title') ?? '' }
}
type Loaded = Awaited<ReturnType<typeof load>>

const notify = (tx: Transaction, uid: string, kind: string, id: string, m: Loaded, data: Record<string, unknown>) =>
  tx.set(db().collection('notifications').doc(), { uid, kind, bookingId: id, data: { ...m.about, ...data }, read: false, at: FieldValue.serverTimestamp() })
const audit = (tx: Transaction, action: string, uid: string, data: Record<string, unknown>) =>
  tx.set(db().collection('auditLog').doc(), { action, uid, at: new Date(), ...data })
async function nameOf(uid: string) {
  const s = await db().doc(`users/${uid}`).get()
  return String(s.get('name') ?? uid)
}

/**
 * The minute-taker saves. The first save (with no items) starts the minutes from the agenda and the attendance taken.
 * Saving minutes already shared starts the next version; the shared one stays as it was.
 */
export const saveMinutes = onCall(async (req) => {
  const me = caller(req)
  const d = (req.data ?? {}) as { id?: unknown; items?: unknown }
  const id = typeof d.id === 'string' ? d.id : ''
  const m = await load(id)
  if (!m.roles.writers.includes(me.uid)) throw new HttpsError('permission-denied', 'not-writer')
  const input = cleanMinutes(req.data)
  const errors = minutesErrors(input)
  if (errors.length) throw new HttpsError('invalid-argument', errors[0], { errors })
  const attended = d.items === undefined ? (await db().collection('attendance').where('bookingId', '==', id).get()).docs.map((a) => String(a.get('uid'))) : []
  const ref = db().doc(`minutes/${id}`)

  return db().runTransaction(async (tx) => {
    const old = await tx.get(ref)
    const prev = old.exists ? (old.data() as MinutesDoc) : null
    const next = nextOnSave(prev?.state ?? null, prev?.version ?? 0)
    if (!next) throw new HttpsError('failed-precondition', 'with-chair')
    // Starting (no items sent): from the agenda and attendance the first time, from the last version after sharing.
    const body = d.items !== undefined ? input
      : prev ? { items: prev.items, present: prev.present, closedAt: prev.closedAt }
      : { items: seedItems((m.det.get('agenda') ?? []) as { topic: string }[]), present: presentFrom(attended, m.invites), closedAt: '' }
    tx.set(ref, {
      bookingId: id, secret: m.secret, title: m.fullTitle, start: m.about.start, roomName: m.about.room,
      ...m.roles, people: m.people, ...body, state: next.state, version: next.version, note: prev?.state === 'shared' ? '' : (prev?.note ?? ''),
      updatedBy: me.uid, updatedAt: FieldValue.serverTimestamp(), ...(prev ? {} : { createdAt: FieldValue.serverTimestamp() }),
    }, { merge: true })
    return { state: next.state, version: next.version }
  })
})

/** The minute-taker sends the minutes to the chair. The meeting's follow-up tasks go with them as they stand now. */
export const submitMinutes = onCall(async (req) => {
  const me = caller(req)
  const id = typeof (req.data as { id?: unknown })?.id === 'string' ? (req.data as { id: string }).id : ''
  const m = await load(id)
  if (!m.roles.writers.includes(me.uid)) throw new HttpsError('permission-denied', 'not-writer')
  const tasks = (await db().collection('tasks').where('bookingId', '==', id).get()).docs
    .map((t) => ({ title: String(t.get('title') ?? ''), owner: String(t.get('ownerName') ?? ''), due: String(t.get('due') ?? ''), done: t.get('done') === true }))
  const myName = await nameOf(me.uid)
  const ref = db().doc(`minutes/${id}`)
  return db().runTransaction(async (tx) => {
    const s = await tx.get(ref)
    if (!s.exists) throw new HttpsError('not-found', 'minutes-missing')
    const cur = s.data() as MinutesDoc
    if (cur.state !== 'draft') throw new HttpsError('failed-precondition', 'wrong-state')
    const errors = minutesErrors(cleanMinutes(cur), true)
    if (errors.length) throw new HttpsError('invalid-argument', errors[0], { errors })
    tx.update(ref, { ...m.roles, state: 'review', tasks, submittedBy: me.uid, submittedByName: myName, submittedAt: FieldValue.serverTimestamp(), note: '' })
    for (const a of m.roles.approvers) if (a !== me.uid) notify(tx, a, 'minutes-review', id, m, { n: cur.version, who: myName })
    audit(tx, 'minutes-submit', me.uid, { bookingId: id, version: cur.version })
    return { state: 'review' }
  })
})

const cleanIds = (v: unknown) => [...new Set((Array.isArray(v) ? v : []).filter((u): u is string => typeof u === 'string' && ID.test(u)))].slice(0, 500)
async function checkStaff(uids: string[]) {
  if (!uids.length) return
  const users = await db().getAll(...uids.map((u) => db().doc(`users/${u}`)))
  if (users.some((u) => !u.exists || u.get('active') === false)) throw new HttpsError('invalid-argument', 'recipient-unknown')
}
/** Administration & Finance: active staff with the minutes_share permission. */
const financeStaff = async () => (await db().collection('users').where('perms.minutes_share', '==', true).get()).docs.filter((u) => u.get('active') !== false).map((u) => u.id)

/**
 * The chair approves, or asks for changes with a note. Approving locks that version (minutes/{id}/versions/{v}) and
 * the meeting's files. The chair may share with recipients at once; otherwise the version waits for recipients,
 * which the chair, or Administration & Finance for a meeting that is not confidential, choose with shareMinutes.
 */
export const reviewMinutes = onCall(async (req) => {
  const me = caller(req)
  const d = (req.data ?? {}) as { id?: unknown; approve?: unknown; note?: unknown; recipients?: unknown }
  const id = typeof d.id === 'string' ? d.id : ''
  const m = await load(id)
  if (!m.roles.approvers.includes(me.uid)) throw new HttpsError('permission-denied', 'not-chair')
  const note = typeof d.note === 'string' ? d.note.trim().slice(0, 2000) : ''
  const approve = d.approve === true
  if (!approve && !note) throw new HttpsError('invalid-argument', 'note-missing')
  const recipients = approve ? cleanIds(d.recipients) : []
  await checkStaff(recipients)
  const sharers = approve ? sharersOf(m.roles.approvers, m.secret ? [] : await financeStaff(), m.secret) : []
  const myName = await nameOf(me.uid)
  const ref = db().doc(`minutes/${id}`)
  // People who came without an invitation were present too.
  const walkins = approve ? (await db().collection('attendance').where('bookingId', '==', id).where('invited', '==', false).get()).docs : []
  // Each person's gender as it is now, so the minutes can say how many women came («ស្រី X នាក់»).
  const uids = approve ? [...new Set([...m.invites.map((i) => i.uid), ...walkins.map((w) => String(w.get('uid')))])].filter(Boolean) : []
  const genders = new Map((uids.length ? await db().getAll(...uids.map((u) => db().doc(`users/${u}`))) : []).map((d) => [d.id, genderOf(d.get('gender'))]))

  return db().runTransaction(async (tx) => {
    const s = await tx.get(ref)
    if (!s.exists) throw new HttpsError('not-found', 'minutes-missing')
    const cur = s.data() as MinutesDoc & { tasks?: unknown[]; submittedByName?: string; submittedBy?: string }
    if (cur.state !== 'review') throw new HttpsError('failed-precondition', 'wrong-state')
    if (!approve) {
      tx.update(ref, { state: 'draft', note, noteBy: myName, ...m.roles })
      for (const w of m.roles.writers) if (w !== me.uid) notify(tx, w, 'minutes-changes', id, m, { n: cur.version, who: myName, reason: note })
      audit(tx, 'minutes-changes', me.uid, { bookingId: id, version: cur.version })
      return { state: 'draft' }
    }
    const present = new Set(cur.present)
    const attendees = m.invites.filter((i) => !i.cancelled && i.reply !== 'del').map((i) => ({ uid: i.uid, name: i.name, role: i.role, present: present.has(i.uid), gender: genders.get(i.uid) ?? '' }))
    for (const w of walkins) if (!attendees.some((x) => x.uid === w.get('uid'))) attendees.push({ uid: String(w.get('uid')), name: String(w.get('name') ?? ''), role: 'walkin', present: true, gender: genders.get(String(w.get('uid'))) ?? '' })
    tx.set(ref.collection('versions').doc(String(cur.version)), {
      bookingId: id, v: cur.version, secret: m.secret, title: m.fullTitle, start: m.about.start, roomName: m.about.room,
      items: cur.items, closedAt: cur.closedAt, attendees, guests: m.det.get('guests') ?? [], tasks: cur.tasks ?? [],
      writtenBy: cur.submittedByName ?? '', approvedBy: me.uid, approvedByName: myName, approvedAt: FieldValue.serverTimestamp(),
      recipients, approvers: m.roles.approvers, sharers, shared: recipients.length > 0, readers: readersOf([...recipients, ...sharers], m.roles),
    })
    tx.update(ref, { state: 'shared', sharedVersion: cur.version, note: '', ...m.roles })
    // Files attached to the meeting lock once minutes are approved (issue #7).
    if (!m.det.get('minutesApprovedAt')) tx.set(db().doc(`bookingDetails/${id}`), { minutesApprovedAt: Date.now() }, { merge: true })
    for (const r of new Set([...recipients, ...m.roles.writers])) if (r !== me.uid) notify(tx, r, 'minutes-shared', id, m, { n: cur.version, who: myName })
    // Nobody chosen yet: Administration & Finance are asked to choose (never for a confidential meeting).
    if (!recipients.length) for (const f of sharers) if (!m.roles.approvers.includes(f)) notify(tx, f, 'minutes-pick', id, m, { n: cur.version, who: myName })
    audit(tx, 'minutes-approve', me.uid, { bookingId: id, version: cur.version, recipients: recipients.length })
    return { state: 'shared', version: cur.version, shared: recipients.length > 0 }
  })
})

/** The chair, or Administration & Finance for a meeting that is not confidential, share an approved version with more people. */
export const shareMinutes = onCall(async (req) => {
  const me = caller(req)
  const d = (req.data ?? {}) as { id?: unknown; v?: unknown; recipients?: unknown }
  const id = typeof d.id === 'string' && ID.test(d.id) ? d.id : ''
  const v = typeof d.v === 'number' && Number.isInteger(d.v) && d.v > 0 ? d.v : 0
  if (!id || !v) throw new HttpsError('invalid-argument', 'minutes-missing')
  const recipients = cleanIds(d.recipients)
  if (!recipients.length) throw new HttpsError('invalid-argument', 'no-recipients')
  await checkStaff(recipients)
  const [myName, finance] = await Promise.all([nameOf(me.uid), financeStaff()])
  const ref = db().doc(`minutes/${id}/versions/${v}`)
  return db().runTransaction(async (tx) => {
    const s = await tx.get(ref)
    if (!s.exists) throw new HttpsError('not-found', 'minutes-missing')
    const secret = s.get('secret') === true
    const approvers = (s.get('approvers') as string[] | undefined) ?? [String(s.get('approvedBy'))]
    // Checked again now: a confidential meeting stays with the chair, and a permission taken away no longer counts.
    if (!sharersOf(approvers, finance, secret).includes(me.uid)) throw new HttpsError('permission-denied', 'not-sharer')
    const before = new Set((s.get('recipients') ?? []) as string[])
    const added = recipients.filter((u) => !before.has(u))
    tx.update(ref, { recipients: FieldValue.arrayUnion(...recipients), readers: FieldValue.arrayUnion(...recipients), shared: true })
    const about = { title: secret ? null : s.get('title'), room: s.get('roomName') ?? null, start: s.get('start') }
    for (const r of added) if (r !== me.uid) tx.set(db().collection('notifications').doc(), { uid: r, kind: 'minutes-shared', bookingId: id, data: { ...about, n: v, who: myName }, read: false, at: FieldValue.serverTimestamp() })
    tx.set(db().collection('auditLog').doc(), { action: 'minutes-share', uid: me.uid, bookingId: id, version: v, added: added.length, at: new Date() })
    return { added: added.length }
  })
})
