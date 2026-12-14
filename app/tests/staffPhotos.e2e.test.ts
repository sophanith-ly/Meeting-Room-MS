// Staff photos and gender (issue #3), against the emulators: an Admin puts staffPhotos/{id}.jpg in Storage and
// syncStaffPhotos records its link on the person; taking the file out takes the photo off. Gender is saved by updateStaff.
import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, signInWithCustomToken, signOut } from 'firebase/auth'
import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'firebase/functions'
import { collection, doc, getDoc, getDocs, setDoc } from 'firebase/firestore'
import { deleteObject, ref, uploadBytes } from 'firebase/storage'
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

let env: RulesTestEnvironment
const app = initializeApp({ projectId: 'demo-nis', apiKey: 'demo-key' }, 'staff-photos-e2e')
const functions = getFunctions(app, 'asia-southeast1')
connectFunctionsEmulator(functions, '127.0.0.1', 5001)
const auth = getAuth(app)
connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
const sync = httpsCallable(functions, 'syncStaffPhotos')
const update = httpsCallable(functions, 'updateStaff')
type Db = ReturnType<ReturnType<RulesTestEnvironment['unauthenticatedContext']>['firestore']>
const admin = <T>(fn: (db: Db) => Promise<T>) => new Promise<T>((resolve, reject) => env.withSecurityRulesDisabled((ctx) => fn(ctx.firestore()).then(resolve, reject)))
async function as(uid: string, claims: Record<string, unknown> = {}) {
  await signOut(auth)
  const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url')
  const now = Math.floor(Date.now() / 1000)
  await signInWithCustomToken(auth, `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ iss: 'x', sub: 'x', aud: 'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit', iat: now, exp: now + 3600, uid, claims: { perms: {}, acting: [], ...claims } })}.`)
}
const user = (uid: string) => admin(async (db) => (await getDoc(doc(db, 'users', uid))).data())
const reason = (e: unknown) => (e as { details?: { reason?: string } }).details?.reason
const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4])
// The functions use the project's default bucket, as the app does (rules-unit-testing would use gs://demo-nis).
const BUCKET = 'gs://demo-nis.appspot.com'
const put = (path: string) => env.withSecurityRulesDisabled((ctx) => uploadBytes(ref(ctx.storage(BUCKET), path), jpg, { contentType: 'image/jpeg' }).then(() => undefined))
const drop = (path: string) => env.withSecurityRulesDisabled((ctx) => deleteObject(ref(ctx.storage(BUCKET), path)))

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-nis',
    firestore: { host: '127.0.0.1', port: 8080 },
    storage: { rules: readFileSync(new URL('../storage.rules', import.meta.url), 'utf8'), host: '127.0.0.1', port: 9199 },
  })
  await env.clearFirestore()
  await admin(async (db) => {
    await setDoc(doc(db, 'departments/POP'), { code: 'POP', nameKm: 'ប្រជាសាស្ត្រ' })
    await setDoc(doc(db, 'users/p-admin'), { name: 'Admin', rank: 'dg', dept: 'POP', phone: '+85512000000', admin: true })
    await setDoc(doc(db, 'users/p-a'), { name: 'សុខា', rank: 'staff', dept: 'POP', phone: '+85512111111' })
    await setDoc(doc(db, 'users/p-b'), { name: 'ចាន់ធី', title: 'លោកស្រី', rank: 'staff', dept: 'POP', phone: '+85512222222' })
  })
})
afterAll(async () => {
  await drop('staffPhotos/p-a.jpg').catch(() => undefined)
  await env.cleanup()
})

describe('Staff photos (issue #3)', () => {
  it('Admin puts a photo in: the person gets a link to it that anyone may load; people with no record are named', async () => {
    await put('staffPhotos/p-a.jpg')
    await as('p-admin', { admin: true })
    const r = await sync({ ids: ['p-a', 'nobody'] })
    expect(r.data).toEqual({ set: 1, removed: 0, missing: ['nobody'] })
    const url = String((await user('p-a'))?.photoUrl)
    expect(url).toMatch(/^http:\/\/127\.0\.0\.1:9199\/v0\/b\/[^/]+\/o\/staffPhotos%2Fp-a\.jpg\?alt=media&token=[-0-9a-f]+&v=\d+$/)
    const got = await fetch(url)
    expect(got.status).toBe(200)
    expect(new Uint8Array(await got.arrayBuffer())).toEqual(jpg)
    const log = await admin(async (db) => (await getDocs(collection(db, 'auditLog'))).docs.map((d) => d.data()))
    expect(log).toContainEqual(expect.objectContaining({ action: 'staff-photo', uid: 'p-admin', set: 1, removed: 0 }))
  })
  it('a new photo gets a new link, so phones that kept the old one load it again', async () => {
    const before = String((await user('p-a'))?.photoUrl)
    await new Promise((r) => setTimeout(r, 5))
    await put('staffPhotos/p-a.jpg')
    await as('p-admin', { admin: true })
    await sync({ ids: ['p-a'] })
    expect(String((await user('p-a'))?.photoUrl)).not.toBe(before)
  })
  it('taking the file out takes the photo off', async () => {
    await drop('staffPhotos/p-a.jpg')
    await as('p-admin', { admin: true })
    expect((await sync({ ids: ['p-a'] })).data).toEqual({ set: 0, removed: 1, missing: [] })
    expect(await user('p-a')).not.toHaveProperty('photoUrl')
  })
  it('only Admin; ids must look like staff IDs', async () => {
    await as('p-b')
    await expect(sync({ ids: ['p-b'] })).rejects.toSatisfy((e) => reason(e) === 'not-admin')
    await as('p-admin', { admin: true })
    for (const ids of [[], ['a/b'], ['../x'], Array.from({ length: 501 }, (_, i) => 'x' + i)]) {
      await expect(sync({ ids })).rejects.toSatisfy((e) => reason(e) === 'bad-input')
    }
  })
})

describe('Gender (ប្រុស / ស្រី)', () => {
  it('the edit form saves it, and blank stays blank', async () => {
    await as('p-admin', { admin: true })
    const base = { title: 'លោកស្រី', name: 'ចាន់ធី', nameLatin: '', rank: 'staff', dept: 'POP', office: '', phone: '012 222 222', email: '' }
    expect((await update({ id: 'p-b', ...base, gender: 'f' })).data).toEqual({ changes: ['gender'] })
    expect((await user('p-b'))?.gender).toBe('f')
    expect((await update({ id: 'p-b', ...base, gender: 'nope' })).data).toEqual({ changes: ['gender'] })
    expect((await user('p-b'))?.gender).toBe('')
  })
})
