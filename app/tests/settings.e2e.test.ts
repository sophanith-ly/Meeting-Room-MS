// Settings page (UX review, 14 Dec 2026), against the emulators: Telegram on/off and «sign out of all devices».
import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, signInWithCustomToken, signOut } from 'firebase/auth'
import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'firebase/functions'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

let env: RulesTestEnvironment
const app = initializeApp({ projectId: 'demo-nis', apiKey: 'demo-key' }, 'settings-e2e')
const functions = getFunctions(app, 'asia-southeast1')
connectFunctionsEmulator(functions, '127.0.0.1', 5001)
const auth = getAuth(app)
connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
const prefs = httpsCallable(functions, 'setMyPrefs')
const outAll = httpsCallable(functions, 'signOutEverywhere')
type Db = ReturnType<ReturnType<RulesTestEnvironment['unauthenticatedContext']>['firestore']>
const admin = <T>(fn: (db: Db) => Promise<T>) => new Promise<T>((resolve, reject) => env.withSecurityRulesDisabled((ctx) => fn(ctx.firestore()).then(resolve, reject)))
function token(uid: string) {
  const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url')
  const now = Math.floor(Date.now() / 1000)
  return `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ iss: 'x', sub: 'x', aud: 'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit', iat: now, exp: now + 3600, uid })}.`
}
const as = async (uid: string) => { await signOut(auth); await signInWithCustomToken(auth, token(uid)) }
const user = (uid: string) => admin(async (db) => (await getDoc(doc(db, 'users', uid))).data())
const reason = (e: unknown) => (e as { details?: { reason?: string } }).details?.reason

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-nis', firestore: { host: '127.0.0.1', port: 8080 } })
  await env.clearFirestore()
  await admin(async (db) => {
    await setDoc(doc(db, 'users/s-a'), { name: 'សុខា', rank: 'staff', telegramChatId: 11 })
    await setDoc(doc(db, 'users/s-b'), { name: 'ដារ៉ា', rank: 'staff', telegramChatId: 12 })
    await setDoc(doc(db, 'pushTokens/fcm_a1:APA91b' + 'x'.repeat(40)), { uid: 's-a', at: 1 })
    await setDoc(doc(db, 'pushTokens/fcm_b1:APA91b' + 'x'.repeat(40)), { uid: 's-b', at: 1 })
  })
})
afterAll(() => env.cleanup())

describe('Settings (UX review)', () => {
  it('turns my own Telegram messages off and on, and nobody else\'s', async () => {
    await as('s-a')
    await prefs({ telegramMute: true })
    expect((await user('s-a'))?.telegramMute).toBe(true)
    expect((await user('s-b'))?.telegramMute).toBeUndefined()
    await prefs({ telegramMute: false })
    expect((await user('s-a'))?.telegramMute).toBe(false)
  })
  it('refuses a bad value and a signed-out caller', async () => {
    await as('s-a')
    await expect(prefs({ telegramMute: 'yes' })).rejects.toSatisfy((e) => reason(e) === 'bad-input')
    await signOut(auth)
    await expect(prefs({ telegramMute: true })).rejects.toSatisfy((e) => reason(e) === 'signed-out')
    await expect(outAll({})).rejects.toSatisfy((e) => reason(e) === 'signed-out')
  })
  it('signs out of all devices: my push devices go, other people\'s stay', async () => {
    await as('s-a')
    expect((await outAll({})).data).toEqual({ devices: 1 })
    const left = await admin(async (db) => [
      (await getDoc(doc(db, 'pushTokens/fcm_a1:APA91b' + 'x'.repeat(40)))).exists(),
      (await getDoc(doc(db, 'pushTokens/fcm_b1:APA91b' + 'x'.repeat(40)))).exists(),
    ])
    expect(left).toEqual([false, true])
    // Sessions from before now can no longer be refreshed (the emulator records it but does not enforce it).
    const r = await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/demo-nis/accounts:lookup', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner' }, body: JSON.stringify({ localId: ['s-a'] }),
    })
    const validSince = Number((await r.json()).users[0].validSince) * 1000
    expect(Date.now() - validSince).toBeLessThan(60_000)
  })
})
