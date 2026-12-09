// «Report a problem / Give feedback» (issue #16), against the emulators.
import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, signInWithCustomToken, signOut } from 'firebase/auth'
import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'firebase/functions'
import { collection, doc, getDocs, setDoc } from 'firebase/firestore'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

let env: RulesTestEnvironment
const app = initializeApp({ projectId: 'demo-nis', apiKey: 'demo-key' }, 'fb-e2e')
const functions = getFunctions(app, 'asia-southeast1')
connectFunctionsEmulator(functions, '127.0.0.1', 5001)
const auth = getAuth(app)
connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
const send = httpsCallable(functions, 'sendFeedback')
type Db = ReturnType<ReturnType<RulesTestEnvironment['unauthenticatedContext']>['firestore']>
const admin = <T>(fn: (db: Db) => Promise<T>) => new Promise<T>((resolve, reject) => env.withSecurityRulesDisabled((ctx) => fn(ctx.firestore()).then(resolve, reject)))

// A custom token from the Auth emulator (it accepts unsigned tokens).
function token(uid: string) {
  const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url')
  const now = Math.floor(Date.now() / 1000)
  return `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ iss: 'x', sub: 'x', aud: 'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit', iat: now, exp: now + 3600, uid })}.`
}
const as = async (uid: string) => { await signOut(auth); await signInWithCustomToken(auth, token(uid)) }
const reason = async (p: Promise<unknown>) => { try { await p; return 'ok' } catch (e) { return String((e as { details?: { reason?: string } }).details?.reason) } }
const notices = async (kind: string) => (await admin((db) => getDocs(collection(db, 'notifications')))).docs.map((d) => d.data()).filter((n) => n.kind === kind)

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-nis', firestore: { host: '127.0.0.1', port: 8080 } })
  await env.clearFirestore()
  await admin(async (db) => {
    await setDoc(doc(db, 'users/fb-staff'), { name: 'បុគ្គលិក', rank: 'staff' })
    await setDoc(doc(db, 'users/fb-admin'), { name: 'Admin', rank: 'staff', admin: true })
    await setDoc(doc(db, 'users/fb-it'), { name: 'IT', rank: 'staff', perms: { it_support: true } })
  })
})
afterAll(() => env.cleanup())

describe('Report a problem / feedback (issue #16)', () => {
  it('goes to the IT team as a notice with the name and page; the report is kept', async () => {
    await as('fb-staff')
    expect(await reason(send({ kind: 'problem', text: 'abc' }))).toBe('text-short')
    const r = (await send({ kind: 'problem', text: 'ប៊ូតុងរក្សាទុកមិនដំណើរការ', page: '/booking' })).data as { sent: number }
    expect(r.sent).toBe(1)
    const n = await notices('feedback-problem')
    expect(n.map((x) => x.uid)).toEqual(['fb-it']) // not the Admin: there is an IT team
    expect(n[0].data).toEqual({ by: 'បុគ្គលិក', reason: 'ប៊ូតុងរក្សាទុកមិនដំណើរការ', what: '/booking' })
    const kept = (await admin((db) => getDocs(collection(db, 'feedback')))).docs.map((d) => d.data())
    expect(kept[0]).toMatchObject({ kind: 'problem', by: 'fb-staff', page: '/booking' })
  })
  it('stops after ten in an hour', async () => {
    await as('fb-staff')
    for (let i = 0; i < 9; i++) await send({ kind: 'idea', text: 'យោបល់ទី ' + i })
    expect(await reason(send({ kind: 'idea', text: 'មួយទៀត' }))).toBe('too-many')
  })
  it('nobody reads feedback from the app, not even the sender', async () => {
    const ctx = env.authenticatedContext('fb-staff')
    await expect(getDocs(collection(ctx.firestore(), 'feedback'))).rejects.toThrow()
  })
})
