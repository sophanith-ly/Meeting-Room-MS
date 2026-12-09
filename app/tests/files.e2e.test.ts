import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, signInWithCustomToken } from 'firebase/auth'
import { collection, connectFirestoreEmulator, doc, getDoc, getDocs, getFirestore, query, setDoc, where, type Firestore } from 'firebase/firestore'
import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'firebase/functions'
import { connectStorageEmulator, getBytes, getStorage, ref, uploadBytes } from 'firebase/storage'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

// Meeting attachments end to end (issue #7): upload, record, versions with a notice, confidential files only
// through viewFile (with a watermark text, logged), delete by the uploader, and the lock after approved minutes.
const apps: FirebaseApp[] = []
async function as(uid: string, claims: Record<string, unknown>) {
  const app = initializeApp({ projectId: 'demo-nis', apiKey: 'demo-key', storageBucket: 'demo-nis.appspot.com' }, 'fl-' + uid)
  apps.push(app)
  const auth = getAuth(app)
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url')
  const now = Math.floor(Date.now() / 1000)
  const token = `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ iss: 'x', sub: 'x', aud: 'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit', iat: now, exp: now + 3600, uid, claims: { perms: {}, acting: [], ...claims } })}.`
  await signInWithCustomToken(auth, token)
  const fns = getFunctions(app, 'asia-southeast1')
  connectFunctionsEmulator(fns, '127.0.0.1', 5001)
  const db = getFirestore(app)
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
  const st = getStorage(app)
  connectStorageEmulator(st, '127.0.0.1', 9199)
  const call = (name: string) => (data: unknown) => httpsCallable(fns, name)(data).then((r) => r.data as Record<string, unknown>)
  const put = (path: string, bytes: Uint8Array, contentType: string) => uploadBytes(ref(st, path), bytes, { contentType })
  return { uid, db, st, put, attach: call('attachFile'), del: call('deleteFile'), view: call('viewFile') }
}
type Who = Awaited<ReturnType<typeof as>>
const why = (p: Promise<unknown>) => p.then(() => 'no error', (e) => String((e as { details?: { reason?: string } }).details?.reason ?? (e as Error).message))
const notes = (w: Who) => getDocs(query(collection(w.db, 'notifications'), where('uid', '==', w.uid))).then((s) => s.docs.map((d) => [d.get('kind'), d.get('data.what'), d.get('data.n')]))

let env: RulesTestEnvironment
let org: Who, inv: Who, other: Who
const pdf = new TextEncoder().encode('%PDF-1.4 test')
const PDF = 'application/pdf'

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-nis', firestore: { host: '127.0.0.1', port: 8080 } })
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db: Firestore = ctx.firestore() as unknown as Firestore
    await setDoc(doc(db, 'users/org'), { name: 'រតនា', rank: 'head', active: true })
    await setDoc(doc(db, 'users/inv'), { name: 'សុខា', rank: 'staff', active: true })
    await setDoc(doc(db, 'users/other'), { name: 'ដារ៉ា', rank: 'staff', active: true })
    const bk = (title: string, secret: boolean) => ({ bookedBy: 'org', onBehalfOf: null, status: 'approved', secret, title, roomName: 'បាយ័ន', format: 'room', slots: [{ start: Date.now() + 3600e3, end: Date.now() + 7200e3 }], people: ['org', 'inv'] })
    await setDoc(doc(db, 'bookings/fb1'), bk('ប្រជុំជំរឿន', false))
    await setDoc(doc(db, 'bookingDetails/fb1'), { secret: false, people: ['org', 'inv'], title: 'ប្រជុំជំរឿន' })
    await setDoc(doc(db, 'bookings/fb2'), bk('ប្រជុំសម្ងាត់', true))
    await setDoc(doc(db, 'bookingDetails/fb2'), { secret: true, people: ['org', 'inv'], title: 'ប្រជុំសម្ងាត់' })
  })
  org = await as('org', { rank: 'head' })
  inv = await as('inv', { rank: 'staff' })
  other = await as('other', { rank: 'staff' })
}, 60000)
afterAll(async () => {
  await Promise.all(apps.map((a) => deleteApp(a)))
  await env.cleanup()
})

describe('meeting attachments', () => {
  it('someone on the meeting uploads; the file is recorded as version 1', async () => {
    await inv.put('meetingFiles/fb1/f1/o1.pdf', pdf, PDF)
    expect(await why(other.attach({ bookingId: 'fb1', fileId: 'f1', object: 'o1.pdf', name: 'របាយការណ៍.pdf' }))).toBe('not-invited')
    expect(await why(inv.attach({ bookingId: 'fb1', fileId: 'f1', object: 'nope.pdf', name: 'របាយការណ៍.pdf' }))).toBe('upload-missing')
    await inv.attach({ bookingId: 'fb1', fileId: 'f1', object: 'o1.pdf', name: 'របាយការណ៍.pdf', item: 'CPI' })
    const f = await getDoc(doc(org.db, 'bookingDetails/fb1/files/f1'))
    expect([f.get('name'), f.get('v'), f.get('secret'), f.get('byName'), f.get('item')]).toEqual(['របាយការណ៍.pdf', 1, false, 'សុខា', 'CPI'])
    expect(new TextDecoder().decode(await getBytes(ref(org.st, 'meetingFiles/fb1/f1/o1.pdf')))).toContain('%PDF')
  })

  it('a stored file whose type does not match is refused and removed', async () => {
    await inv.put('meetingFiles/fb1/f9/o9.png', pdf, 'image/png')
    expect(await why(inv.attach({ bookingId: 'fb1', fileId: 'f9', object: 'o9.png', name: 'x.pdf' }))).toBe('type-bad')
  })

  it('a new version keeps the old one and tells the others', async () => {
    await org.put('meetingFiles/fb1/f1/o2.pdf', pdf, PDF)
    await org.attach({ bookingId: 'fb1', fileId: 'f1', object: 'o2.pdf', name: 'ignored.pdf' })
    const f = await getDoc(doc(org.db, 'bookingDetails/fb1/files/f1'))
    expect([f.get('v'), f.get('versions').map((x: { object: string }) => x.object)]).toEqual([2, ['o1.pdf', 'o2.pdf']])
    expect(await notes(inv)).toContainEqual(['file-version', 'របាយការណ៍.pdf', 2])
  })

  it('confidential files: no direct download; viewFile hands them over with a watermark and logs it', async () => {
    await org.put('meetingFiles/fb2/s1/o1.pdf', pdf, PDF)
    expect(await why(org.attach({ bookingId: 'fb2', fileId: 's1', object: 'o1.pdf', name: 'ថវិកា.docx' }))).toBe('type-bad')
    // A refused upload is removed, so try again with a new one.
    expect(await getBytes(ref(org.st, 'meetingFiles/fb2/s1/o1.pdf')).then(() => 'kept', (e) => String((e as { code?: string }).code))).not.toBe('kept')
    await org.put('meetingFiles/fb2/s1/o2.pdf', pdf, PDF)
    await org.attach({ bookingId: 'fb2', fileId: 's1', object: 'o2.pdf', name: 'ថវិកា.pdf' })
    expect((await getDoc(doc(org.db, 'bookingDetails/fb2/files/s1'))).get('secret')).toBe(true) // the meeting is confidential
    expect(await getBytes(ref(inv.st, 'meetingFiles/fb2/s1/o2.pdf')).then(() => 'read', () => 'denied')).toBe('denied')
    const r = await inv.view({ bookingId: 'fb2', fileId: 's1' })
    expect([Buffer.from(String(r.data), 'base64').toString().startsWith('%PDF'), r.type, String(r.mark).startsWith('សុខា · ')]).toEqual([true, PDF, true])
    expect(await why(other.view({ bookingId: 'fb2', fileId: 's1' }))).toBe('not-invited')
    let logged = 0
    await env.withSecurityRulesDisabled(async (ctx) => { logged = (await getDocs(query(collection(ctx.firestore(), 'auditLog'), where('action', '==', 'file-view')))).size })
    expect(logged).toBe(1)
  })

  it('only the uploader deletes, and nothing changes once the minutes are approved', async () => {
    expect(await why(org.del({ bookingId: 'fb1', fileId: 'f1' }))).toBe('not-uploader')
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), 'bookingDetails/fb2'), { minutesApprovedAt: Date.now() }, { merge: true }))
    expect(await why(org.del({ bookingId: 'fb2', fileId: 's1' }))).toBe('files-locked')
    await org.put('meetingFiles/fb2/s1/o3.pdf', pdf, PDF)
    expect(await why(org.attach({ bookingId: 'fb2', fileId: 's1', object: 'o3.pdf', name: 'ថវិកា.pdf' }))).toBe('files-locked')
    await inv.del({ bookingId: 'fb1', fileId: 'f1' })
    expect((await getDoc(doc(org.db, 'bookingDetails/fb1/files/f1'))).exists()).toBe(false)
    expect(await getBytes(ref(org.st, 'meetingFiles/fb1/f1/o1.pdf')).then(() => 'still there', () => 'gone')).toBe('gone')
  })
})
