import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, signInWithCustomToken } from 'firebase/auth'
import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'firebase/functions'
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const WEBHOOK = 'http://127.0.0.1:5001/demo-nis/asia-southeast1/telegramWebhook'
let env: RulesTestEnvironment
const app = initializeApp({ projectId: 'demo-nis', apiKey: 'demo-key' }, 'e2e')
const functions = getFunctions(app, 'asia-southeast1')
connectFunctionsEmulator(functions, '127.0.0.1', 5001)
const auth = getAuth(app)
connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
const requestCode = httpsCallable(functions, 'requestCode')
const verifyCode = httpsCallable<unknown, { token: string }>(functions, 'verifyCode')

const admin = <T>(fn: (db: ReturnType<ReturnType<RulesTestEnvironment['unauthenticatedContext']>['firestore']>) => Promise<T>) =>
  new Promise<T>((resolve, reject) => env.withSecurityRulesDisabled((ctx) => fn(ctx.firestore()).then(resolve, reject)))

async function errorOf(p: Promise<unknown>): Promise<string> {
  try {
    await p
    return 'no error'
  } catch (e) {
    return String((e as { details?: { reason?: string } }).details?.reason ?? (e as Error).message)
  }
}

const tg = (message: unknown) => fetch(WEBHOOK, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Telegram-Bot-Api-Secret-Token': 'dev-secret' }, body: JSON.stringify({ message }) })

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-nis', firestore: { host: '127.0.0.1', port: 8080 } })
  await env.clearFirestore()
  await admin((db) => setDoc(doc(db, 'users/u-sokha'), { name: 'សុខា', rank: 'head', dept: 'demography', phone: '+85512345678', perms: { can_book: true } }))
  await admin((db) => setDoc(doc(db, 'users/u-left'), { name: 'ចាកចេញ', rank: 'staff', phone: '+85511111111', active: false, telegramChatId: 99 }))
})
afterAll(() => env.cleanup())

describe('Telegram sign-in', () => {
  it('rejects webhook calls without the secret', async () => {
    const res = await fetch(WEBHOOK, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })
    expect(res.status).toBe(401)
  })
  it('refuses a number that is not in the staff list', async () => {
    expect(await errorOf(requestCode({ phone: '099 999 999' }))).toBe('not-staff')
  })
  it('refuses staff who have left', async () => {
    expect(await errorOf(requestCode({ phone: '011 111 111' }))).toBe('not-staff')
  })
  it('asks to link Telegram first', async () => {
    expect(await errorOf(requestCode({ phone: '012 345 678' }))).toBe('telegram-not-linked')
  })
  it('ignores a forwarded contact that is not the sender', async () => {
    await tg({ chat: { id: 555 }, from: { id: 555 }, contact: { phone_number: '85512345678', user_id: 777 } })
    const u = await admin((db) => getDoc(doc(db, 'users/u-sokha')))
    expect(u.get('telegramChatId')).toBeUndefined()
  })
  it('links Telegram when the staff member shares their own number', async () => {
    await tg({ chat: { id: 555 }, from: { id: 555 }, contact: { phone_number: '85512345678', user_id: 555 } })
    const u = await admin((db) => getDoc(doc(db, 'users/u-sokha')))
    expect(u.get('telegramChatId')).toBe(555)
  })
  it('signs in with the code and carries the role in the token', async () => {
    expect(await requestCode({ phone: '012 345 678' })).toMatchObject({ data: { sent: true } })
    expect(await errorOf(requestCode({ phone: '012 345 678' }))).toBe('wait-before-resend')
    const rec = await admin((db) => getDoc(doc(db, 'loginCodes/+85512345678')))
    const code = rec.get('devCode') as string
    expect(rec.get('hash')).toBeTruthy()

    const wrong = code === '000000' ? '111111' : '000000'
    expect(await errorOf(verifyCode({ phone: '012 345 678', code: wrong }))).toBe('code-wrong')

    const { data } = await verifyCode({ phone: '+855 12 345 678', code })
    const cred = await signInWithCustomToken(auth, data.token)
    const claims = (await cred.user.getIdTokenResult()).claims
    expect(cred.user.uid).toBe('u-sokha')
    expect(claims).toMatchObject({ admin: false, rank: 'head', dept: 'demography', perms: { can_book: true } })

    expect(await errorOf(verifyCode({ phone: '012 345 678', code }))).toBe('code-missing')
  })
  it('locks the code after 5 wrong tries', async () => {
    await admin((db) => updateDoc(doc(db, 'loginCodes/+85512345678'), { used: false, attempts: 5 }))
    const rec = await admin((db) => getDoc(doc(db, 'loginCodes/+85512345678')))
    expect(await errorOf(verifyCode({ phone: '012 345 678', code: rec.get('devCode') }))).toBe('code-locked')
  })
})

describe('permissions and acting reach an open session', () => {
  // Waits for the claimsSync trigger, then refreshes the token like the app does.
  async function claimsAfter(change: () => Promise<unknown>) {
    const before = (await admin((db) => getDoc(doc(db, 'claimsSync/u-sokha')))).get('at')?.toMillis?.() ?? 0
    await change()
    for (let i = 0; i < 40; i++) {
      const at = (await admin((db) => getDoc(doc(db, 'claimsSync/u-sokha')))).get('at')?.toMillis?.() ?? 0
      if (at > before) break
      await new Promise((r) => setTimeout(r, 250))
    }
    return (await auth.currentUser!.getIdTokenResult(true)).claims
  }

  it('a granted permission shows up without signing in again', async () => {
    expect(auth.currentUser?.uid).toBe('u-sokha')
    const claims = await claimsAfter(() => admin((db) => updateDoc(doc(db, 'users/u-sokha'), { 'perms.can_approve': true })))
    expect(claims.perms).toEqual({ can_book: true, can_approve: true })
  })
  it('an acting period is carried with its dates', async () => {
    const claims = await claimsAfter(() => admin((db) => setDoc(doc(db, 'actings/a1'), { uid: 'u-sokha', as: 'dg', from: '2099-01-01', to: '2099-01-02' })))
    expect(claims.acting).toEqual([{ as: 'dg', from: Date.parse('2099-01-01T00:00:00+07:00') / 1000, to: Date.parse('2099-01-02T23:59:59+07:00') / 1000 }])
  })
})
