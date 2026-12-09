// Meeting attachments (issue #7).
//   Storage  meetingFiles/{bookingId}/{fileId}/{object}   uploaded by the app (storage.rules check who and what)
//   Firestore bookingDetails/{bookingId}/files/{fileId}   written only here: name, type, secret, versions
// A confidential file is never handed out as a link: viewFile returns its bytes to someone on the meeting,
// and the app draws it with their name and the time over every page.
import { FieldValue, getFirestore } from 'firebase-admin/firestore'
import { getStorage } from 'firebase-admin/storage'
import { HttpsError as BaseError, onCall, type CallableRequest, type FunctionsErrorCode } from 'firebase-functions/v2/https'
import { cleanFile, extOf, fileErrors, locked, mayDelete, mayReplace, MAX_BYTES, TYPES, watermark } from './file'

class HttpsError extends BaseError {
  constructor(code: FunctionsErrorCode, reason: string, extra: Record<string, unknown> = {}) {
    super(code, reason, { reason, ...extra })
  }
}
const db = () => getFirestore()
const bucket = () => getStorage().bucket()
const ID_RE = /^[A-Za-z0-9_-]{1,60}$/

function caller(req: CallableRequest) {
  if (!req.auth?.token) throw new HttpsError('unauthenticated', 'signed-out')
  return { uid: req.auth.uid, admin: req.auth.token.admin === true }
}

interface Version { v: number; object: string; size: number; at: number; by: string; byName: string }
interface FileDoc { name: string; ext: string; secret: boolean; item: string | null; by: string; byName: string; at: number; versions: Version[]; size: number; v: number }

/** The meeting and its people, or an error if the caller is not on it. */
async function meetingFor(bookingId: string, uid: string) {
  const [b, det] = await Promise.all([db().doc(`bookings/${bookingId}`).get(), db().doc(`bookingDetails/${bookingId}`).get()])
  if (!b.exists || !det.exists) throw new HttpsError('not-found', 'booking-missing')
  const people = (det.get('people') ?? []) as string[]
  if (!people.includes(uid)) throw new HttpsError('permission-denied', 'not-invited')
  const organisers = [b.get('bookedBy'), b.get('onBehalfOf')].filter((x): x is string => !!x)
  return { b, det, people, organisers, secret: b.get('secret') === true }
}
async function nameOf(uid: string) {
  const s = await db().doc(`users/${uid}`).get()
  return String(s.get('name') ?? uid)
}

/** Adds a file, or a new version of one, after the app has uploaded it to Storage. */
export const attachFile = onCall(async (req) => {
  const me = caller(req)
  const f = cleanFile(req.data)
  if (!f.bookingId || !f.fileId || !f.object) throw new HttpsError('invalid-argument', 'bad-request')
  const m = await meetingFor(f.bookingId, me.uid)
  if (locked(m.det.data())) throw new HttpsError('failed-precondition', 'files-locked')
  const obj = bucket().file(`meetingFiles/${f.bookingId}/${f.fileId}/${f.object}`)
  const [exists] = await obj.exists()
  const meta = exists ? (await obj.getMetadata())[0] : null
  const errors = fileErrors(f, meta ? { size: Number(meta.size ?? 0), contentType: String(meta.contentType ?? '') } : null, m.secret)
  if (errors.length) {
    if (exists && !errors.includes('upload-missing')) await obj.delete().catch(() => undefined)
    throw new HttpsError('invalid-argument', errors[0], { errors })
  }
  const myName = await nameOf(me.uid)
  const ref = db().doc(`bookingDetails/${f.bookingId}/files/${f.fileId}`)
  const size = Number(meta!.size ?? 0)

  return db().runTransaction(async (tx) => {
    const old = await tx.get(ref)
    const prev = old.data() as FileDoc | undefined
    const v = (prev?.v ?? 0) + 1
    const version: Version = { v, object: f.object, size, at: Date.now(), by: me.uid, byName: myName }
    if (prev) {
      if (!mayReplace(me.uid, prev, m.organisers)) throw new HttpsError('permission-denied', 'not-yours')
      if (prev.ext !== extOf(f.name)) throw new HttpsError('invalid-argument', 'type-changed')
      if (prev.versions.some((x) => x.object === f.object)) throw new HttpsError('already-exists', 'same-upload')
      tx.update(ref, { versions: [...prev.versions, version], v, size, updatedAt: Date.now() })
      // Everyone else on the meeting hears about the new version; a confidential file is not named.
      const hide = prev.secret || m.secret
      for (const uid of m.people) {
        if (uid === me.uid) continue
        tx.set(db().collection('notifications').doc(), {
          uid, kind: 'file-version', bookingId: f.bookingId, read: false, at: FieldValue.serverTimestamp(),
          data: { what: hide ? null : prev.name, title: m.secret ? null : (m.b.get('title') ?? null), by: myName, n: v },
        })
      }
    } else {
      tx.set(ref, {
        name: f.name, ext: extOf(f.name), secret: f.secret || m.secret, item: f.item, by: me.uid, byName: myName,
        at: Date.now(), versions: [version], v, size, bookingId: f.bookingId,
      })
    }
    tx.set(db().collection('auditLog').doc(), { action: prev ? 'file-version' : 'file-add', uid: me.uid, at: new Date(), bookingId: f.bookingId, fileId: f.fileId, v })
    return { id: f.fileId, v }
  })
})

/** Only whoever uploaded it deletes a file (every version), and not once the minutes are approved. */
export const deleteFile = onCall(async (req) => {
  const me = caller(req)
  const r = (req.data ?? {}) as { bookingId?: unknown; fileId?: unknown }
  const bookingId = typeof r.bookingId === 'string' && ID_RE.test(r.bookingId) ? r.bookingId : ''
  const fileId = typeof r.fileId === 'string' && ID_RE.test(r.fileId) ? r.fileId : ''
  if (!bookingId || !fileId) throw new HttpsError('invalid-argument', 'bad-request')
  const det = await db().doc(`bookingDetails/${bookingId}`).get()
  const ref = db().doc(`bookingDetails/${bookingId}/files/${fileId}`)
  const s = await ref.get()
  if (!s.exists) throw new HttpsError('not-found', 'file-missing')
  const f = s.data() as FileDoc
  if (!mayDelete(me.uid, f)) throw new HttpsError('permission-denied', 'not-uploader')
  if (locked(det.data())) throw new HttpsError('failed-precondition', 'files-locked')
  await ref.delete()
  await bucket().deleteFiles({ prefix: `meetingFiles/${bookingId}/${fileId}/` }).catch(() => undefined)
  await db().collection('auditLog').add({ action: 'file-delete', uid: me.uid, at: new Date(), bookingId, fileId, name: f.name })
  return { ok: true }
})

/**
 * Hands a confidential file (or any file) to someone on the meeting so the app can draw it with a watermark.
 * Every view is written to the audit log.
 */
export const viewFile = onCall(async (req) => {
  const me = caller(req)
  const r = (req.data ?? {}) as { bookingId?: unknown; fileId?: unknown; v?: unknown }
  const bookingId = typeof r.bookingId === 'string' && ID_RE.test(r.bookingId) ? r.bookingId : ''
  const fileId = typeof r.fileId === 'string' && ID_RE.test(r.fileId) ? r.fileId : ''
  if (!bookingId || !fileId) throw new HttpsError('invalid-argument', 'bad-request')
  await meetingFor(bookingId, me.uid)
  const s = await db().doc(`bookingDetails/${bookingId}/files/${fileId}`).get()
  if (!s.exists) throw new HttpsError('not-found', 'file-missing')
  const f = s.data() as FileDoc
  const ver = f.versions.find((x) => x.v === (typeof r.v === 'number' ? r.v : f.v))
  if (!ver) throw new HttpsError('not-found', 'file-missing')
  if (ver.size > MAX_BYTES) throw new HttpsError('failed-precondition', 'too-big')
  const [bytes] = await bucket().file(`meetingFiles/${bookingId}/${fileId}/${ver.object}`).download()
  const myName = await nameOf(me.uid)
  await db().collection('auditLog').add({ action: 'file-view', uid: me.uid, at: new Date(), bookingId, fileId, v: ver.v })
  return { data: bytes.toString('base64'), type: TYPES[f.ext], name: f.name, mark: watermark(myName, Date.now()) }
})
