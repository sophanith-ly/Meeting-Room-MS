// Follow-up tasks (issue #8). Written only here; firestore.rules let the readers (owner, assigner, organisers) read them.
//   tasks/{id}  title, owner, due (YYYY-MM-DD), done, source meeting (bookingId, organisers, secret, srcStart), readers
// The owner is told when a task is assigned and, once, when it is overdue; whoever assigned it is told when it is done.
import { FieldValue, getFirestore, type Transaction } from 'firebase-admin/firestore'
import { HttpsError as BaseError, onCall, type CallableRequest, type FunctionsErrorCode } from 'firebase-functions/v2/https'
import { onSchedule } from 'firebase-functions/v2/scheduler'
import { cleanTask, isOverdue, mayAssign, mayEdit, mayTick, readersOf, taskErrors, type TaskDoc } from './task'

class HttpsError extends BaseError {
  constructor(code: FunctionsErrorCode, reason: string, extra: Record<string, unknown> = {}) {
    super(code, reason, { reason, ...extra })
  }
}
const db = () => getFirestore()
const todayPP = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10)

function caller(req: CallableRequest) {
  const t = req.auth?.token
  if (!req.auth || !t) throw new HttpsError('unauthenticated', 'signed-out')
  return { uid: req.auth.uid, admin: t.admin === true }
}
const audit = (tx: Transaction, action: string, uid: string, data: Record<string, unknown>) =>
  tx.set(db().collection('auditLog').doc(), { action, uid, at: new Date(), ...data })
const notify = (tx: Transaction | FirebaseFirestore.WriteBatch, uid: string, kind: string, taskId: string, t: { title: string; secret: boolean; due: string; bookingId: string | null }, by = '') =>
  (tx as FirebaseFirestore.WriteBatch).set(db().collection('notifications').doc(), {
    uid, kind, taskId, bookingId: t.bookingId, read: false, at: FieldValue.serverTimestamp(),
    data: { title: t.secret ? null : t.title, due: t.due, by },
  })

async function person(uid: string) {
  const s = await db().doc(`users/${uid}`).get()
  return s.exists && s.get('active') !== false ? String(s.get('name') ?? uid) : null
}

/** Create or change a task. From a meeting: the organisers assign it to anyone. Personal: for myself only. */
export const saveTask = onCall(async (req) => {
  const me = caller(req)
  const raw = (req.data ?? {}) as { id?: unknown }
  const editId = typeof raw.id === 'string' && /^[A-Za-z0-9_-]{1,60}$/.test(raw.id) ? raw.id : null
  const t = cleanTask(req.data)
  const errors = taskErrors(t)
  if (errors.length) throw new HttpsError('invalid-argument', errors[0], { errors })
  const myName = await person(me.uid)
  if (!myName) throw new HttpsError('permission-denied', 'not-staff')
  const ref = editId ? db().doc(`tasks/${editId}`) : db().collection('tasks').doc()

  return db().runTransaction(async (tx) => {
    const old = editId ? await tx.get(ref) : null
    if (editId && !old?.exists) throw new HttpsError('not-found', 'task-missing')
    const prev = old?.data() as (TaskDoc & { ownerName: string }) | undefined
    if (prev && !mayEdit(me, prev)) throw new HttpsError('permission-denied', 'not-yours')

    // The source meeting cannot change on edit.
    const bookingId = prev ? prev.bookingId : t.bookingId
    let organisers: string[] = [], secret = false, srcStart: number | null = null, srcTitle: string | null = null
    if (bookingId) {
      const b = await tx.get(db().doc(`bookings/${bookingId}`))
      if (!b.exists) throw new HttpsError('not-found', 'booking-missing')
      organisers = [...new Set([b.get('bookedBy'), b.get('onBehalfOf')].filter((x): x is string => !!x))]
      secret = b.get('secret') === true
      srcStart = (b.get('slots') ?? [])[0]?.start ?? null
      srcTitle = secret ? null : (b.get('title') ?? null)
    }
    const owner = t.owner ?? prev?.owner ?? me.uid
    if (!prev && !mayAssign(me, owner, bookingId ? organisers : null)) throw new HttpsError('permission-denied', bookingId ? 'not-organiser' : 'not-yours')
    if (prev && owner !== prev.owner && !bookingId && owner !== me.uid) throw new HttpsError('permission-denied', 'not-yours')
    const ownerName = owner === prev?.owner ? prev.ownerName : owner === me.uid ? myName : await person(owner)
    if (!ownerName) throw new HttpsError('not-found', 'person-unknown')

    const createdBy = prev?.createdBy ?? me.uid
    tx.set(ref, {
      title: t.title, owner, ownerName, due: t.due, bookingId, organisers, secret, srcStart, srcTitle,
      readers: readersOf(owner, createdBy, organisers), updatedAt: Date.now(), updatedBy: me.uid,
      ...(prev ? (owner !== prev.owner || t.due !== prev.due ? { overdueTold: false } : {}) : { createdBy, createdByName: myName, at: Date.now(), done: false, doneAt: null, doneBy: null, overdueTold: false }),
    }, { merge: true })
    if (owner !== me.uid && (!prev || owner !== prev.owner || t.title !== prev.title || t.due !== prev.due)) {
      notify(tx, owner, prev && owner === prev.owner ? 'task-changed' : 'task-new', ref.id, { title: t.title, secret, due: t.due, bookingId }, myName)
    }
    audit(tx, prev ? 'task-edit' : 'task-create', me.uid, { taskId: ref.id, owner, bookingId })
    return { id: ref.id }
  })
})

/** Tick a task done (or not done). Whoever assigned it is told when someone else finishes it. */
export const setTaskDone = onCall(async (req) => {
  const me = caller(req)
  const r = (req.data ?? {}) as { id?: unknown; done?: unknown }
  const id = typeof r.id === 'string' && /^[A-Za-z0-9_-]{1,60}$/.test(r.id) ? r.id : ''
  if (!id || typeof r.done !== 'boolean') throw new HttpsError('invalid-argument', 'bad-request')
  const done = r.done
  const myName = (await person(me.uid)) ?? me.uid
  return db().runTransaction(async (tx) => {
    const s = await tx.get(db().doc(`tasks/${id}`))
    if (!s.exists) throw new HttpsError('not-found', 'task-missing')
    const t = s.data() as TaskDoc & { title: string }
    if (!mayTick(me, t)) throw new HttpsError('permission-denied', 'not-yours')
    if (t.done === done) return { ok: true }
    tx.update(s.ref, { done, doneAt: done ? Date.now() : null, doneBy: done ? me.uid : null, updatedAt: Date.now(), updatedBy: me.uid })
    if (done && t.createdBy !== me.uid) notify(tx, t.createdBy, 'task-done', id, t, myName)
    audit(tx, done ? 'task-done' : 'task-reopen', me.uid, { taskId: id })
    return { ok: true }
  })
})

/** Remove a task (whoever assigned it, the organisers, an Admin). The owner is told if it was not theirs to remove. */
export const deleteTask = onCall(async (req) => {
  const me = caller(req)
  const id = typeof (req.data as { id?: unknown })?.id === 'string' ? String((req.data as { id: string }).id) : ''
  if (!/^[A-Za-z0-9_-]{1,60}$/.test(id)) throw new HttpsError('invalid-argument', 'bad-request')
  const myName = (await person(me.uid)) ?? me.uid
  return db().runTransaction(async (tx) => {
    const s = await tx.get(db().doc(`tasks/${id}`))
    if (!s.exists) throw new HttpsError('not-found', 'task-missing')
    const t = s.data() as TaskDoc & { title: string }
    if (!mayEdit(me, t)) throw new HttpsError('permission-denied', 'not-yours')
    tx.delete(s.ref)
    if (t.owner !== me.uid && !t.done) notify(tx, t.owner, 'task-removed', id, t, myName)
    audit(tx, 'task-delete', me.uid, { taskId: id, title: t.title })
    return { ok: true }
  })
})

/** Every morning: tell each owner, once, about a task that has become overdue. */
export const taskReminders = onSchedule({ schedule: 'every day 07:30', timeZone: 'Asia/Phnom_Penh' }, async () => {
  const today = todayPP()
  const due = await db().collection('tasks').where('done', '==', false).where('due', '<', today).where('overdueTold', '==', false).limit(400).get()
  const batch = db().batch()
  for (const d of due.docs) {
    const t = d.data() as TaskDoc & { title: string }
    if (!isOverdue(t, today)) continue
    notify(batch, t.owner, 'task-overdue', d.id, t)
    batch.update(d.ref, { overdueTold: true })
  }
  if (!due.empty) await batch.commit()
})
