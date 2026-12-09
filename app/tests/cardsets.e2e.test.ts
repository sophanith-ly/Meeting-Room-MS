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
  it('a list on its own gets a scanning roster: its editors check people in on its day, and it goes when the list does', async () => {
    const today = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10)
    await as('c-taker')
    const r = await save({ title: 'សិក្ខាសាលា', place: 'សណ្ឋាគារ', date: today, time: '', people: [person('m:a', 'ឯកឧត្តម ក', 'chair')] })
    const id = r.data.id
    const roster = await admin(async (db) => (await getDoc(doc(db, 'rosters', id))).data())
    expect(roster).toMatchObject({ kind: 'cardSet', status: 'approved', noLate: true, scanners: ['c-taker'], guests: [{ id: 'guest-m-a', code: r.data.people[0].code, category: 'chair' }] })
    // The editor's scanner writes the check-in itself (offline-first); the rules and the server accept it.
    const db = env.authenticatedContext('c-taker').firestore()
    const aid = `${id}_${today}_guest-m-a`
    const rec = (uid: string, by: string) => ({ bookingId: id, day: today, uid, name: 'ក', rank: '', dept: null, role: 'member', at: Date.now(), late: true, method: 'qr', by, invited: true })
    await setDoc(doc(db, 'attendance', aid), rec('guest-m-a', 'c-taker'))
    let kept: Record<string, unknown> | undefined
    for (let i = 0; i < 40 && !kept?.syncedAt; i++) {
      await new Promise((x) => setTimeout(x, 250))
      kept = await admin(async (d) => (await getDoc(doc(d, 'attendance', aid))).data())
    }
    expect(kept).toMatchObject({ late: false, invited: true }) // no start time: nobody is late
    // Someone who is not an editor cannot scan for it.
    const other = env.authenticatedContext('c-other').firestore()
    await expect(setDoc(doc(other, 'attendance', `${id}_${today}_guest-x`), rec('guest-x', 'c-other'))).rejects.toThrow()
    // Without a date there is nothing to scan; deleting the list removes its roster.
    const again = r.data.people.map((p) => ({ ...p, name: 'ក', position: '', category: 'chair' }))
    await save({ id, title: 'សិក្ខាសាលា', date: '', people: again })
    expect(await admin(async (d) => (await getDoc(doc(d, 'rosters', id))).exists())).toBe(false)
    await save({ id, title: 'សិក្ខាសាលា', date: today, people: again })
    await drop({ id })
    expect(await admin(async (d) => (await getDoc(doc(d, 'rosters', id))).exists())).toBe(false)
  })
  it("saves a list's own categories and an event over several days; its roster has a day each and the guests' bands", async () => {
    await as('c-other')
    const categories = [{ key: 'chair', km: 'អធិបតី', bg: '#8E1B1B' }, { key: 'cdonor', km: 'ម្ចាស់ជំនួយ', bg: '#FFC0CB' }]
    const r = await save({ title: 'វគ្គបណ្តុះបណ្តាល', date: '2027-03-01', endDate: '2027-03-03', time: '08:00–16:00', categories, show: { title: false, hint: false }, people: [{ ...person('m:a', 'A'), category: 'cdonor' }] })
    const saved = await list(r.data.id)
    expect(saved).toMatchObject({ endDate: '2027-03-03', categories, show: { title: false, hint: false, logo: true, date: true } })
    const roster = await admin(async (db) => (await getDoc(doc(db, 'rosters', r.data.id))).data())
    expect(roster?.slots).toHaveLength(3)
    expect(roster?.guests[0]).toMatchObject({ category: 'cdonor', band: { km: 'ម្ចាស់ជំនួយ', bg: '#FFC0CB', fg: '#1A1A1A' } })
    await expect(save({ id: r.data.id, title: 'x', date: '2027-03-03', endDate: '2027-03-01', people: [] })).rejects.toMatchObject({ details: { reason: 'end-bad' } })
  })
})
