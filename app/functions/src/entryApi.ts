// Personal schedule entries (issue #9). Written only here; firestore.rules lets clients read them.
//   entries/{id}       busy time only (owner, slots, deleted): every signed-in device may read it
//   entryDetails/{id}  topic, place and the rest: readable as the privacy level allows (see firestore.rules)
// Deleting is soft: the entry moves to the bin for 30 days, can be restored, and is then purged.
import { assistsOf } from './assist'
import { FieldValue, getFirestore, Timestamp, type Transaction } from 'firebase-admin/firestore'
import { logger } from 'firebase-functions/v2'
import { HttpsError as BaseError, onCall, type CallableRequest, type FunctionsErrorCode } from 'firebase-functions/v2/https'
import { onSchedule } from 'firebase-functions/v2/scheduler'
import { cleanEntry, detailReaders, entryErrors, mayChange, mayWriteFor, restorable, RESTORE_DAYS, slotsOf } from './entry'
import { deptDdgs } from './structure'

class HttpsError extends BaseError {
  constructor(code: FunctionsErrorCode, reason: string, extra: Record<string, unknown> = {}) {
    super(code, reason, { reason, ...extra })
  }
}
const db = () => getFirestore()
const DAY = 86400000

function caller(req: CallableRequest) {
  const t = req.auth?.token
  if (!req.auth || !t) throw new HttpsError('unauthenticated', 'signed-out')
  return { uid: req.auth.uid, admin: t.admin === true, perms: (t.perms as Record<string, boolean>) ?? {} }
}

async function nameOf(uid: string): Promise<{ name: string; active: boolean } | null> {
  const s = await db().doc(`users/${uid}`).get()
  return s.exists ? { name: String(s.get('name') ?? uid), active: s.get('active') !== false } : null
}

const audit = (tx: Transaction, action: string, uid: string, data: Record<string, unknown>) =>
  tx.set(db().collection('auditLog').doc(), { action, uid, at: new Date(), ...data })

/** A message to the owner when someone else logs, changes, deletes or restores their entry. Confidential titles stay out. */
function tellOwner(tx: Transaction, owner: string, me: string, kind: string, entryId: string, d: { privacy: string; title: string; slots: { start: number; end: number }[] }, byName: string) {
  if (owner === me) return
  tx.set(db().collection('notifications').doc(), {
    uid: owner, kind, entryId, read: false, at: FieldValue.serverTimestamp(),
    data: { title: d.privacy === 'sec' ? null : d.title, start: d.slots[0]?.start ?? null, end: d.slots[0]?.end ?? null, by: byName },
  })
}

/** Create or change an entry. An assistant may log for their own leaders, or anyone with can_book_on_behalf. */
export const saveEntry = onCall(async (req) => {
  const me = caller(req)
  const raw = (req.data ?? {}) as { id?: unknown }
  const editId = typeof raw.id === 'string' && raw.id ? raw.id : null
  const e = cleanEntry(req.data)
  const errors = entryErrors(e)
  if (errors.length) throw new HttpsError('invalid-argument', errors[0], { errors })

  const self = await nameOf(me.uid)
  if (!self?.active) throw new HttpsError('permission-denied', 'not-staff')
  const ref = editId ? db().doc(`entries/${editId}`) : db().collection('entries').doc()
  const slots = slotsOf(e)

  // The Deputy Directors over the chosen departments always read a department-only entry.
  const ddgOf: Record<string, string[]> = {}
  if (e.privacy === 'dept') {
    const ds = await db().getAll(...e.depts.map((d) => db().doc(`departments/${d}`)))
    for (const d of ds) ddgOf[d.id] = d.exists ? deptDdgs(d.data()) : []
  }

  const myAssists = await assistsOf(me.uid)
  const result = await db().runTransaction(async (tx) => {
    const old = editId ? await tx.get(ref) : null
    if (editId && !old?.exists) throw new HttpsError('not-found', 'entry-missing')
    if (old?.exists && old.get('deleted') === true) throw new HttpsError('failed-precondition', 'entry-deleted')
    const owner: string = old?.exists ? old.get('owner') : e.owner ?? me.uid
    const createdBy: string = old?.exists ? old.get('createdBy') : me.uid
    if (old?.exists ? !mayChange(me, { owner, createdBy }) : !mayWriteFor(me, owner, myAssists)) throw new HttpsError('permission-denied', 'not-yours')
    const ownerP = owner === me.uid ? self : await nameOf(owner)
    if (!ownerP?.active) throw new HttpsError('invalid-argument', 'person-unknown')

    tx.set(ref, {
      owner, createdBy, slots,
      start: Timestamp.fromMillis(slots[0].start), end: Timestamp.fromMillis(slots[slots.length - 1].end),
      deleted: false, deletedAt: null, deletedBy: null,
      updatedAt: FieldValue.serverTimestamp(), updatedBy: me.uid,
      ...(old?.exists ? {} : { createdAt: FieldValue.serverTimestamp() }),
    }, { merge: true })
    tx.set(db().doc(`entryDetails/${ref.id}`), {
      owner, ownerName: ownerP.name, createdBy,
      kind: e.kind, privacy: e.privacy, depts: e.depts, readers: detailReaders(owner, createdBy, e.privacy, e.depts, ddgOf), deleted: false,
      title: e.title, place: e.place, link: e.link, chair: e.chair, contact: e.contact, notes: e.notes, slots,
      updatedByName: self.name,
      ...(old?.exists ? {} : { createdByName: self.name }),
    }, { merge: true })
    tellOwner(tx, owner, me.uid, editId ? 'entry-changed' : 'entry-logged', ref.id, { ...e, slots }, self.name)
    audit(tx, editId ? 'entry-edit' : 'entry-create', me.uid, { entryId: ref.id, owner })
    return { id: ref.id }
  })
  logger.info('entry saved', { uid: me.uid, ...result })
  return result
})

/** Move an entry to the bin. Its busy time disappears for others at once; it can be restored for 30 days. */
export const deleteEntry = onCall(async (req) => {
  const me = caller(req)
  const id = String((req.data as { id?: unknown })?.id ?? '')
  if (!id) throw new HttpsError('invalid-argument', 'entry-missing')
  const self = await nameOf(me.uid)
  return db().runTransaction(async (tx) => {
    const ref = db().doc(`entries/${id}`)
    const s = await tx.get(ref)
    if (!s.exists) throw new HttpsError('not-found', 'entry-missing')
    if (!mayChange(me, { owner: s.get('owner'), createdBy: s.get('createdBy') })) throw new HttpsError('permission-denied', 'not-yours')
    if (s.get('deleted') === true) return { deleted: true }
    const d = await tx.get(db().doc(`entryDetails/${id}`))
    const now = Date.now()
    const by = { deleted: true, deletedAt: now, deletedBy: me.uid }
    tx.update(ref, { ...by, updatedAt: FieldValue.serverTimestamp(), updatedBy: me.uid })
    tx.update(d.ref, { ...by, deletedByName: self?.name ?? me.uid })
    tellOwner(tx, s.get('owner'), me.uid, 'entry-deleted', id, { privacy: d.get('privacy'), title: d.get('title'), slots: s.get('slots') }, self?.name ?? '')
    audit(tx, 'entry-delete', me.uid, { entryId: id, owner: s.get('owner') })
    return { deleted: true }
  })
})

/** Bring an entry back from the bin, within 30 days of deleting it. */
export const restoreEntry = onCall(async (req) => {
  const me = caller(req)
  const id = String((req.data as { id?: unknown })?.id ?? '')
  if (!id) throw new HttpsError('invalid-argument', 'entry-missing')
  const self = await nameOf(me.uid)
  return db().runTransaction(async (tx) => {
    const ref = db().doc(`entries/${id}`)
    const s = await tx.get(ref)
    if (!s.exists) throw new HttpsError('not-found', 'entry-missing')
    if (!mayChange(me, { owner: s.get('owner'), createdBy: s.get('createdBy') })) throw new HttpsError('permission-denied', 'not-yours')
    if (s.get('deleted') !== true) return { restored: true }
    if (!restorable(Number(s.get('deletedAt') ?? 0), Date.now())) throw new HttpsError('failed-precondition', 'too-late')
    const d = await tx.get(db().doc(`entryDetails/${id}`))
    const back = { deleted: false, deletedAt: null, deletedBy: null }
    tx.update(ref, { ...back, updatedAt: FieldValue.serverTimestamp(), updatedBy: me.uid })
    tx.update(d.ref, { ...back, deletedByName: FieldValue.delete() })
    tellOwner(tx, s.get('owner'), me.uid, 'entry-restored', id, { privacy: d.get('privacy'), title: d.get('title'), slots: s.get('slots') }, self?.name ?? '')
    audit(tx, 'entry-restore', me.uid, { entryId: id, owner: s.get('owner') })
    return { restored: true }
  })
})

/** Every night, entries deleted more than 30 days ago are removed for good. */
export const purgeEntries = onSchedule({ schedule: 'every day 03:00', timeZone: 'Asia/Phnom_Penh' }, async () => {
  const cutoff = Date.now() - RESTORE_DAYS * DAY
  const old = await db().collection('entries').where('deleted', '==', true).where('deletedAt', '<', cutoff).limit(400).get()
  if (old.empty) return
  const batch = db().batch()
  for (const d of old.docs) {
    batch.delete(d.ref)
    batch.delete(db().doc(`entryDetails/${d.id}`))
  }
  batch.set(db().collection('auditLog').doc(), { action: 'entry-purge', uid: 'system', at: new Date(), entryIds: old.docs.map((d) => d.id) })
  await batch.commit()
  logger.info('entries purged', { n: old.size })
})
