// Users page → Staff: Admin adds one person, or edits one person's details (name, rank, department, phone …),
// without a new Excel import. Same checks as the import. Also records staff photos (syncStaffPhotos).
import { randomUUID } from 'node:crypto'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'
import { getStorage } from 'firebase-admin/storage'
import { HttpsError as BaseError, onCall, type FunctionsErrorCode } from 'firebase-functions/v2/https'
import { checkEdit, checkNew, cleanEdit, officeMap } from './staff'

class HttpsError extends BaseError {
  constructor(code: FunctionsErrorCode, reason: string, extra: Record<string, unknown> = {}) {
    super(code, reason, { reason, ...extra })
  }
}

export const updateStaff = onCall(async (req) => {
  if (req.auth?.token.admin !== true) throw new HttpsError('permission-denied', 'not-admin')
  const id = String((req.data as { id?: unknown })?.id ?? '')
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(id)) throw new HttpsError('invalid-argument', 'bad-input')
  const db = getFirestore()
  const ref = db.doc(`users/${id}`)
  const [me, users, depts] = await Promise.all([ref.get(), db.collection('users').get(), db.collection('departments').get()])
  if (!me.exists) throw new HttpsError('not-found', 'no-user')
  const r = checkEdit(id, cleanEdit(req.data), me.data() ?? {}, users.docs.map((d) => ({ id: d.id, data: d.data() })), new Set(depts.docs.map((d) => d.id)), officeMap(depts.docs.map((d) => ({ id: d.id, data: d.data() }))))
  if (!r.data) throw new HttpsError('invalid-argument', 'issues', { issues: r.issues })
  if (!r.changes.length) return { changes: [] }
  await ref.update({ ...Object.fromEntries(r.changes.map((k) => [k, r.data![k]])), updatedAt: FieldValue.serverTimestamp() })
  await db.collection('auditLog').add({ action: 'staff-edit', uid: req.auth.uid, at: new Date(), target: id, changes: r.changes })
  return { changes: r.changes }
})

export const createStaff = onCall(async (req) => {
  if (req.auth?.token.admin !== true) throw new HttpsError('permission-denied', 'not-admin')
  const staffId = String((req.data as { staffId?: unknown })?.staffId ?? '').trim()
  const db = getFirestore()
  const [users, depts] = await Promise.all([db.collection('users').get(), db.collection('departments').get()])
  const r = checkNew(staffId, cleanEdit(req.data), users.docs.map((d) => ({ id: d.id, data: d.data() })), new Set(depts.docs.map((d) => d.id)), officeMap(depts.docs.map((d) => ({ id: d.id, data: d.data() }))))
  if (!r.data) throw new HttpsError('invalid-argument', 'issues', { issues: r.issues })
  try {
    await db.doc(`users/${staffId}`).create({ ...r.data, createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() })
  } catch {
    throw new HttpsError('already-exists', 'issues', { issues: [{ code: 'id-taken', value: staffId }] })
  }
  await db.collection('auditLog').add({ action: 'staff-new', uid: req.auth.uid, at: new Date(), target: staffId })
  return { id: staffId }
})

/** Where a person's photo lives in Storage. */
export const photoPath = (id: string) => `staffPhotos/${id}.jpg`
const ID_OK = /^[A-Za-z0-9_-]{1,128}$/
// The download link of a file, as getDownloadURL makes it; built here from the file's metadata (read the Cloud
// Storage way), because the emulator refuses the Firebase way to the Admin SDK.
const storageHost = () => {
  const e = process.env.STORAGE_EMULATOR_HOST
  return e ? (/^https?:\/\//.test(e) ? e : `http://${e}`) : 'https://firebasestorage.googleapis.com'
}

/**
 * Staff photos (issue #3). The Admin's browser puts staffPhotos/{id}.jpg into Storage, or deletes it (storage.rules
 * lets only Admins), then calls this with the people it touched. Each person's photoUrl is made here from the file
 * itself, so nothing else can be stored as a photo: the download link plus a version, so a phone that kept the old
 * picture fetches the new one. No file: the photo is taken off.
 */
export const syncStaffPhotos = onCall({ timeoutSeconds: 300 }, async (req) => {
  if (req.auth?.token.admin !== true) throw new HttpsError('permission-denied', 'not-admin')
  const raw = (req.data as { ids?: unknown })?.ids
  const ids = [...new Set(Array.isArray(raw) ? raw.map((x) => String(x)) : [])]
  if (!ids.length || ids.length > 500 || !ids.every((x) => ID_OK.test(x))) throw new HttpsError('invalid-argument', 'bad-input')
  const db = getFirestore()
  const bucket = getStorage().bucket()
  const out = { set: [] as string[], removed: [] as string[], missing: [] as string[] }
  const one = async (id: string) => {
    const ref = db.doc(`users/${id}`)
    const u = await ref.get()
    if (!u.exists) return void out.missing.push(id)
    const file = bucket.file(photoPath(id))
    let meta: { metadata?: Record<string, unknown> } | null = null
    try {
      ;[meta] = await file.getMetadata()
    } catch (e) {
      if ((e as { code?: number }).code !== 404) throw e
    }
    if (!meta) {
      if (u.get('photoUrl')) {
        await ref.update({ photoUrl: FieldValue.delete(), updatedAt: FieldValue.serverTimestamp() })
        out.removed.push(id)
      }
      return
    }
    let token = String(meta.metadata?.firebaseStorageDownloadTokens ?? '').split(',')[0]
    if (!token) {
      // A file put there some other way has no download token yet.
      token = randomUUID()
      await file.setMetadata({ metadata: { firebaseStorageDownloadTokens: token } })
    }
    const url = `${storageHost()}/v0/b/${bucket.name}/o/${encodeURIComponent(file.name)}?alt=media&token=${token}&v=${Date.now()}`
    await ref.update({ photoUrl: url, updatedAt: FieldValue.serverTimestamp() })
    out.set.push(id)
  }
  for (let i = 0; i < ids.length; i += 20) await Promise.all(ids.slice(i, i + 20).map(one))
  if (out.set.length || out.removed.length) {
    await db.collection('auditLog').add({
      action: 'staff-photo', uid: req.auth.uid, at: new Date(), target: ids.length === 1 ? ids[0] : null,
      set: out.set.length, removed: out.removed.length,
    })
  }
  return { set: out.set.length, removed: out.removed.length, missing: out.missing }
})
