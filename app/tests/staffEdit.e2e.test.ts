// Users page → edit one person (updateStaff), against the emulators.
import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, signInWithCustomToken, signOut } from 'firebase/auth'
import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'firebase/functions'
import { collection, doc, getDoc, getDocs, setDoc } from 'firebase/firestore'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

let env: RulesTestEnvironment
const app = initializeApp({ projectId: 'demo-nis', apiKey: 'demo-key' }, 'staff-edit-e2e')
const functions = getFunctions(app, 'asia-southeast1')
connectFunctionsEmulator(functions, '127.0.0.1', 5001)
const auth = getAuth(app)
connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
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
const reason = (e: unknown) => (e as { details?: { reason?: string } }).details
const base = { title: '', name: 'សុខា', nameLatin: '', rank: 'staff', dept: 'POP', office: '', phone: '012 111 111', email: '' }

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-nis', firestore: { host: '127.0.0.1', port: 8080 } })
  await env.clearFirestore()
  await admin(async (db) => {
    await setDoc(doc(db, 'departments/POP'), { code: 'POP', nameKm: 'ប្រជាសាស្ត្រ' })
    await setDoc(doc(db, 'departments/ICT'), { code: 'ICT', nameKm: 'ព័ត៌មានវិទ្យា' })
    await setDoc(doc(db, 'users/e-admin'), { name: 'Admin', rank: 'dg', dept: 'POP', phone: '+85512000000', admin: true })
    await setDoc(doc(db, 'users/e-a'), { name: 'សុខា', rank: 'staff', dept: 'POP', phone: '+85512111111', telegramChatId: 5 })
    await setDoc(doc(db, 'users/e-b'), { name: 'ដារ៉ា', rank: 'staff', dept: 'POP', phone: '+85512222222' })
  })
})
afterAll(() => env.cleanup())

describe('Edit one staff member (Users page)', () => {
  it('Admin changes rank, department and phone; the rest of the record stays; it is logged', async () => {
    await as('e-admin', { admin: true })
    const r = await update({ id: 'e-a', ...base, rank: 'ohead', dept: 'ICT', phone: '012 333 333' })
    expect(r.data).toEqual({ changes: ['rank', 'dept', 'phone'] })
    expect(await user('e-a')).toMatchObject({ rank: 'ohead', dept: 'ICT', phone: '+85512333333', telegramChatId: 5, name: 'សុខា' })
    const log = await admin(async (db) => (await getDocs(collection(db, 'auditLog'))).docs.map((d) => d.data()))
    expect(log).toEqual([expect.objectContaining({ action: 'staff-edit', uid: 'e-admin', target: 'e-a', changes: ['rank', 'dept', 'phone'] })])
  })
  it('refuses another person\'s phone and says whose it is', async () => {
    await as('e-admin', { admin: true })
    await expect(update({ id: 'e-a', ...base, phone: '012 222 222' })).rejects.toSatisfy((e) => {
      const d = reason(e) as { reason: string; issues: { code: string; value: string }[] }
      return d.reason === 'issues' && d.issues[0].code === 'phone-taken' && d.issues[0].value === 'ដារ៉ា'
    })
  })
  it('only Admin may edit', async () => {
    await as('e-b')
    await expect(update({ id: 'e-a', ...base })).rejects.toSatisfy((e) => (reason(e) as { reason: string }).reason === 'not-admin')
    expect((await user('e-a'))?.rank).toBe('ohead')
  })
})

describe('Add one staff member (Users page)', () => {
  const create = httpsCallable(functions, 'createStaff')
  const fresh = { ...base, staffId: 'NIS-9001', name: 'បុគ្គលិកថ្មី', phone: '012 444 444' }
  it('Admin adds a person who can then sign in; it is logged', async () => {
    await as('e-admin', { admin: true })
    expect((await create(fresh)).data).toEqual({ id: 'NIS-9001' })
    expect(await user('NIS-9001')).toMatchObject({ staffId: 'NIS-9001', name: 'បុគ្គលិកថ្មី', phone: '+85512444444', active: true, admin: false, perms: {} })
    const log = await admin(async (db) => (await getDocs(collection(db, 'auditLog'))).docs.map((d) => d.data()))
    expect(log).toContainEqual(expect.objectContaining({ action: 'staff-new', uid: 'e-admin', target: 'NIS-9001' }))
  })
  it('refuses a staff ID already used', async () => {
    await as('e-admin', { admin: true })
    await expect(create({ ...fresh, phone: '012 555 555' })).rejects.toSatisfy((e) => (reason(e) as { issues: { code: string }[] }).issues[0].code === 'id-taken')
  })
  it('only Admin may add', async () => {
    await as('e-b')
    await expect(create({ ...fresh, staffId: 'NIS-9002', phone: '012 666 666' })).rejects.toSatisfy((e) => (reason(e) as { reason: string }).reason === 'not-admin')
  })
})
