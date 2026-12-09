// Attendee card lists (issue #35), against the emulators.
import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, signInWithCustomToken, signOut } from 'firebase/auth'
import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'firebase/functions'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

let env: RulesTestEnvironment
const app = initializeApp({ projectId: 'demo-nis', apiKey: 'demo-key' }, 'cardsets-e2e')
const functions = getFunctions(app, 'asia-southeast1')
connectFunctionsEmulator(functions, '127.0.0.1', 5001)
const auth = getAuth(app)
connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
const save = httpsCallable<Record<string, unknown>, { id: string; people: { key: string; code: string }[] }>(functions, 'saveCardSet')
const drop = httpsCallable(functions, 'deleteCardSet')
type Db = ReturnType<ReturnType<RulesTestEnvironment['unauthenticatedContext']>['firestore']>
const admin = <T>(fn: (db: Db) => Promise<T>) => new Promise<T>((resolve, reject) => env.withSecurityRulesDisabled((ctx) => fn(ctx.firestore()).then(resolve, reject)))
function token(uid: string, claims: Record<string, unknown> = {}) {
  const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url')
  const now = Math.floor(Date.now() / 1000)
  return `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ iss: 'x', sub: 'x', aud: 'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit', iat: now, exp: now + 3600, uid, claims })}.`
}
const as = async (uid: string) => { await signOut(auth); await signInWithCustomToken(auth, token(uid)) }
const list = (id: string) => admin(async (db) => (await getDoc(doc(db, 'cardSets', id))).data())
const person = (key: string, name: string, category = 'participant', code = '') => ({ key, name, position: 'មន្ត្រី', category, code })

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-nis', firestore: { host: '127.0.0.1', port: 8080 } })
  await env.clearFirestore()
  await admin(async (db) => {
    for (const u of ['c-org', 'c-taker', 'c-other']) await setDoc(doc(db, 'users', u), { name: u, rank: 'staff' })
    await setDoc(doc(db, 'rosters/CB1'), { bookingId: 'CB1', scanners: ['c-org', 'c-taker'], people: [{ uid: 'c-other', name: 'Other', role: 'member', reply: 'yes', code: 'MEETCODE01' }], guests: [{ id: 'g1', name: 'Mr Smith', org: 'UNFPA', code: 'GUESTCODE1' }] })
  })
})
afterAll(() => env.cleanup())

describe('Attendee card lists (issue #35)', () => {
  it('anyone on the staff makes a list before any meeting exists; codes are given to everyone', async () => {
    await as('c-other')
    const r = await save({ title: 'សិក្ខាសាលាជំរឿន', place: 'សណ្ឋាគារ', date: '2027-01-15', time: '08:00–12:00', people: [person('m:a', 'ឯកឧត្តម ក', 'chair'), person('m:b', 'Ms B', 'vip')] })
    expect(r.data.id).toMatch(/^cs_/)
    expect(r.data.people.every((p) => /^[A-Za-z0-9_-]{8,40}$/.test(p.code))).toBe(true)
    const saved = await list(r.data.id)
    expect(saved).toMatchObject({ title: 'សិក្ខាសាលាជំរឿន', bookingId: null, editors: ['c-other'], createdBy: 'c-other' })
    // Editing keeps the codes already printed.
    const again = await save({ id: r.data.id, title: 'សិក្ខាសាលាជំរឿន ២០២៧', people: r.data.people.map((p) => ({ ...p, name: p.key === 'm:a' ? 'ឯកឧត្តម ក' : 'Ms B', category: 'vip', position: '' })) })
    expect(again.data.people.map((p) => p.code)).toEqual(r.data.people.map((p) => p.code))
    // Someone else cannot change or delete it.
    await as('c-org')
    await expect(save({ id: r.data.id, title: 'x', people: [] })).rejects.toMatchObject({ details: { reason: 'not-editor' } })
    await expect(drop({ id: r.data.id })).rejects.toMatchObject({ details: { reason: 'not-editor' } })
    await as('c-other')
    expect((await drop({ id: r.data.id })).data).toEqual({ removed: true })
    expect(await list(r.data.id)).toBeUndefined()
  })
  it("a meeting's list uses the meeting's attendance codes, and its organisers and attendance-takers edit it", async () => {
    await as('c-org')
    const r = await save({ meeting: 'CB1', title: 'ប្រជុំ', people: [person('u:c-other', 'Other', 'participant', 'FORGED0001'), person('g:g1', 'Mr Smith', 'vip'), person('u:not-invited', 'X'), person('m:extra', 'Extra', 'team')] })
    expect(r.data.id).toBe('CB1')
    const codes = Object.fromEntries(r.data.people.map((p) => [p.key, p.code]))
    expect(codes['u:c-other']).toBe('MEETCODE01')
    expect(codes['g:g1']).toBe('GUESTCODE1')
    expect(codes).not.toHaveProperty('u:not-invited')
    expect(codes['m:extra']).toMatch(/^[A-Za-z0-9_-]{8,40}$/)
    expect((await list('CB1'))?.editors.sort()).toEqual(['c-org', 'c-taker'])
    await as('c-taker')
    await expect(save({ id: 'CB1', title: 'ប្រជុំ (កែ)', people: r.data.people })).resolves.toBeTruthy()
    await as('c-other') // invited, but neither organiser nor attendance-taker
    await expect(save({ meeting: 'CB1', title: 'x', people: [] })).rejects.toMatchObject({ details: { reason: 'not-editor' } })
  })
  it('refuses bad input and unknown lists', async () => {
    await as('c-other')
    await expect(save({ title: '', people: [] })).rejects.toMatchObject({ details: { reason: 'title-required' } })
    await expect(save({ id: 'cs_nope', title: 'x', people: [] })).rejects.toMatchObject({ details: { reason: 'no-list' } })
    await expect(save({ meeting: 'NOPE', title: 'x', people: [] })).rejects.toMatchObject({ details: { reason: 'no-meeting' } })
    // The app names a new list itself; someone else cannot then take that name over.
    expect((await save({ id: 'cs_myOwnName1', title: 'x', people: [] })).data.id).toBe('cs_myOwnName1')
    await as('c-org')
    await expect(save({ id: 'cs_myOwnName1', title: 'y', people: [] })).rejects.toMatchObject({ details: { reason: 'not-editor' } })
  })
})
