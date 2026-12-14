// An assistant linked to their leaders on the Users page books and logs for them, and only for them.
import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, signInWithCustomToken } from 'firebase/auth'
import { doc, setDoc } from 'firebase/firestore'
import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'firebase/functions'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const apps: FirebaseApp[] = []
async function as(uid: string, claims: Record<string, unknown>) {
  const app = initializeApp({ projectId: 'demo-nis', apiKey: 'demo-key' }, 'a-' + uid)
  apps.push(app)
  const auth = getAuth(app)
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url')
  const now = Math.floor(Date.now() / 1000)
  await signInWithCustomToken(auth, `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ iss: 'x', sub: 'x', aud: 'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit', iat: now, exp: now + 3600, uid, claims: { perms: {}, acting: [], ...claims } })}.`)
  const fns = getFunctions(app, 'asia-southeast1')
  connectFunctionsEmulator(fns, '127.0.0.1', 5001)
  const call = (name: string) => (data: unknown) => httpsCallable(fns, name)(data).then((r) => r.data as Record<string, unknown>)
  return { book: call('saveBooking'), log: call('saveEntry') }
}
const why = (p: Promise<unknown>) => p.then(() => 'ok', (e) => String((e as { details?: { reason?: string } }).details?.reason ?? (e as Error).message))
const D = new Date(Date.now() + 7 * 3600e3 + 9 * 86400e3).toISOString().slice(0, 10)
const entry = { kind: 'EX', privacy: 'pub', date: D, start: '14:00', end: '15:00', title: 'ជួបពិភាក្សា', place: 'ក្រសួងផែនការ' }
const meet = (o: object) => ({ title: 'ប្រជុំបច្ចេកទេស', date: D, start: '09:00', end: '10:00', headcount: 6, format: 'room', roomId: 'angkor', ...o })

let env: RulesTestEnvironment
let asst: Awaited<ReturnType<typeof as>>, former: Awaited<ReturnType<typeof as>>

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-nis', firestore: { host: '127.0.0.1', port: 8080 } })
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore()
    await setDoc(doc(db, 'users/dg1'), { name: 'DG', rank: 'dg', active: true })
    await setDoc(doc(db, 'users/chair1'), { name: 'CHAIR', rank: 'chair', active: true })
    await setDoc(doc(db, 'users/asst'), { name: 'ASST', rank: 'assistant', active: true, assists: ['dg1'] })
    // Linked before, but no longer an assistant: the link does not count.
    await setDoc(doc(db, 'users/was'), { name: 'WAS', rank: 'staff', active: true, assists: ['dg1'] })
    await setDoc(doc(db, 'rooms/angkor'), { name: 'អង្គរ', floor: '3', seats: 20, equipment: [], mapUrl: '', bookRule: 'all', active: true })
  })
  asst = await as('asst', { rank: 'assistant' })
  former = await as('was', { rank: 'staff' })
}, 60000)
afterAll(async () => {
  await Promise.all(apps.map((a) => deleteApp(a)))
  await env.cleanup()
})

describe('assistant to a leader', () => {
  it('books for their own leader without the "book on behalf" permission, not for another leader', async () => {
    expect(await why(asst.book(meet({ onBehalfOf: 'dg1' })))).toBe('ok')
    expect(await why(asst.book(meet({ onBehalfOf: 'chair1', start: '11:00', end: '12:00' })))).toBe('no-behalf')
    expect(await why(former.book(meet({ onBehalfOf: 'dg1', start: '13:00', end: '14:00' })))).toBe('no-behalf')
  })
  it('logs schedule entries for their own leader only', async () => {
    expect(await why(asst.log({ ...entry, owner: 'dg1' }))).toBe('ok')
    expect(await why(asst.log({ ...entry, owner: 'chair1' }))).toBe('not-yours')
    expect(await why(former.log({ ...entry, owner: 'dg1' }))).toBe('not-yours')
  })
})
