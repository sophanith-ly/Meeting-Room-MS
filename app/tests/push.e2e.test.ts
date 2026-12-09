// Push notifications (issue #15), against the emulators. FCM has no emulator: pushes land in _pushOutbox.
import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, signInWithCustomToken, signOut } from 'firebase/auth'
import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'firebase/functions'
import { collection, doc, getDoc, getDocs, setDoc } from 'firebase/firestore'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

let env: RulesTestEnvironment
const app = initializeApp({ projectId: 'demo-nis', apiKey: 'demo-key' }, 'push-e2e')
const functions = getFunctions(app, 'asia-southeast1')
connectFunctionsEmulator(functions, '127.0.0.1', 5001)
const auth = getAuth(app)
connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
const save = httpsCallable(functions, 'savePushToken')
const drop = httpsCallable(functions, 'dropPushToken')
type Db = ReturnType<ReturnType<RulesTestEnvironment['unauthenticatedContext']>['firestore']>
const admin = <T>(fn: (db: Db) => Promise<T>) => new Promise<T>((resolve, reject) => env.withSecurityRulesDisabled((ctx) => fn(ctx.firestore()).then(resolve, reject)))
function token(uid: string) {
  const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url')
  const now = Math.floor(Date.now() / 1000)
  return `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ iss: 'x', sub: 'x', aud: 'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit', iat: now, exp: now + 3600, uid })}.`
}
const as = async (uid: string) => { await signOut(auth); await signInWithCustomToken(auth, token(uid)) }
const tok = (s: string) => `fcm_${s}:APA91b` + 'x'.repeat(40)
const exists = (t: string) => admin(async (db) => (await getDoc(doc(db, 'pushTokens', t))).exists())
const pushes = async () => (await admin((db) => getDocs(collection(db, '_pushOutbox')))).docs.map((d) => d.data())
const waitPush = async (n: number) => { for (let i = 0; i < 40 && (await pushes()).length < n; i++) await new Promise((r) => setTimeout(r, 250)); return pushes() }

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-nis', firestore: { host: '127.0.0.1', port: 8080 } })
  await env.clearFirestore()
  await admin(async (db) => {
    await setDoc(doc(db, 'users/p-a'), { name: 'សុខា', rank: 'staff' })
    await setDoc(doc(db, 'users/p-b'), { name: 'ដារ៉ា', rank: 'staff' })
  })
})
afterAll(() => env.cleanup())

describe('Push notifications (issue #15)', () => {
  it('a device turns push on, and each new notice is pushed to it', async () => {
    await as('p-a')
    expect((await save({ token: tok('phone') })).data).toEqual({ devices: 1 })
    expect(await exists(tok('phone'))).toBe(true)
    await admin((db) => setDoc(doc(db, 'notifications/n1'), { uid: 'p-a', kind: 'cancelled', bookingId: 'B1', data: { title: 'ប្រជុំ CPI' }, read: false }))
    await admin((db) => setDoc(doc(db, 'notifications/n2'), { uid: 'p-b', kind: 'cancelled', bookingId: 'B1', data: { title: 'x' }, read: false })) // p-b has no device
    const p = await waitPush(1)
    await new Promise((r) => setTimeout(r, 1000))
    expect(await pushes()).toHaveLength(1)
    expect(p[0]).toMatchObject({ uid: 'p-a', tokens: [tok('phone')], body: '«ប្រជុំ CPI» ត្រូវបានលុប' })
  })
  it('refuses bad tokens, and nobody can drop or read another person\'s device', async () => {
    await as('p-b')
    await expect(save({ token: 'bad' })).rejects.toMatchObject({ details: { reason: 'token-bad' } })
    expect((await drop({ token: tok('phone') })).data).toEqual({ removed: false })
    expect(await exists(tok('phone'))).toBe(true)
    await expect(getDocs(collection(env.authenticatedContext('p-a').firestore(), 'pushTokens'))).rejects.toThrow()
  })
  it('keeps the newest ten devices, and signing out drops this one', async () => {
    await as('p-a')
    for (let i = 0; i < 11; i++) await save({ token: tok('d' + i) })
    const mine = (await admin((db) => getDocs(collection(db, 'pushTokens')))).docs.filter((d) => d.get('uid') === 'p-a').map((d) => d.id)
    expect(mine).toHaveLength(10)
    expect(mine).toContain(tok('d10'))
    expect(mine).not.toContain(tok('phone')) // the oldest
    expect((await drop({ token: tok('d10') })).data).toEqual({ removed: true })
    expect(await exists(tok('d10'))).toBe(false)
  })
})
