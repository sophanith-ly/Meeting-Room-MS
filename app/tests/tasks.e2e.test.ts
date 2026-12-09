import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, signInWithCustomToken } from 'firebase/auth'
import { collection, connectFirestoreEmulator, doc, getDoc, getDocs, getFirestore, query, setDoc, where, type Firestore } from 'firebase/firestore'
import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'firebase/functions'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

// Follow-up tasks end to end (issue #8): organisers assign, the owner is told and ticks it done, the assigner is told,
// and unfinished tasks go on the same organiser's next agenda (never from a confidential meeting).
const apps: FirebaseApp[] = []
async function as(uid: string, claims: Record<string, unknown>) {
  const app = initializeApp({ projectId: 'demo-nis', apiKey: 'demo-key' }, 'tk-' + uid)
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
  const call = (name: string) => (data: unknown) => httpsCallable(fns, name)(data).then((r) => r.data as Record<string, unknown>)
  return { uid, db, save: call('saveTask'), done: call('setTaskDone'), del: call('deleteTask'), agenda: call('sendAgenda') }
}
type Who = Awaited<ReturnType<typeof as>>
const why = (p: Promise<unknown>) => p.then(() => 'no error', (e) => String((e as { details?: { reason?: string } }).details?.reason ?? (e as Error).message))
const notes = (w: Who) => getDocs(query(collection(w.db, 'notifications'), where('uid', '==', w.uid))).then((s) => s.docs.map((d) => [d.get('kind'), d.get('data.title')]))

let env: RulesTestEnvironment
let org: Who, staff: Who, other: Who
const H = 3600e3
const past = Date.now() - 7 * 24 * H

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-nis', firestore: { host: '127.0.0.1', port: 8080 } })
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db: Firestore = ctx.firestore() as unknown as Firestore
    await setDoc(doc(db, 'users/org'), { name: 'រតនា', rank: 'head', active: true })
    await setDoc(doc(db, 'users/staff'), { name: 'សុខា', rank: 'staff', active: true })
    await setDoc(doc(db, 'users/other'), { name: 'ដារ៉ា', rank: 'staff', active: true })
    const bk = (title: string, start: number, secret = false) => ({ bookedBy: 'org', onBehalfOf: null, status: 'approved', secret, title, roomName: 'បាយ័ន', format: 'room', slots: [{ start, end: start + H }], people: ['org'] })
    await setDoc(doc(db, 'bookings/m1'), bk('ប្រជុំប្រចាំសប្តាហ៍', past))
    await setDoc(doc(db, 'bookings/ms'), bk('ប្រជុំសម្ងាត់', past, true))
    await setDoc(doc(db, 'bookings/m2'), bk('ប្រជុំលើកក្រោយ', Date.now() + 2 * 24 * H))
    await setDoc(doc(db, 'bookingDetails/m2'), { secret: false, people: ['org'], agenda: [{ topic: 'ស្វាគមន៍', min: 5, presenter: '' }] })
  })
  org = await as('org', { rank: 'head' })
  staff = await as('staff', { rank: 'staff' })
  other = await as('other', { rank: 'staff' })
}, 60000)
afterAll(async () => {
  await Promise.all(apps.map((a) => deleteApp(a)))
  await env.cleanup()
})

describe('follow-up tasks', () => {
  let id = ''
  it('only organisers assign meeting tasks; personal tasks are for myself', async () => {
    expect(await why(org.save({ title: '', owner: 'staff', due: '2026-12-20', bookingId: 'm1' }))).toBe('title-missing')
    expect(await why(other.save({ title: 'x', owner: 'staff', due: '2026-12-20', bookingId: 'm1' }))).toBe('not-organiser')
    expect(await why(other.save({ title: 'x', owner: 'staff', due: '2026-12-20' }))).toBe('not-yours')
    expect(await why(org.save({ title: 'x', owner: 'ghost', due: '2026-12-20', bookingId: 'm1' }))).toBe('person-unknown')
    const mine = String((await other.save({ title: 'ផ្ទាល់ខ្លួន', due: '2026-12-20' })).id)
    expect((await getDoc(doc(other.db, 'tasks', mine))).get('owner')).toBe('other')
  })

  it('the owner is told and sees it; others do not', async () => {
    id = String((await org.save({ title: 'ចុះពិនិត្យនៅខេត្តពីរ', owner: 'staff', due: '2020-01-01', bookingId: 'm1' })).id)
    const s = await getDoc(doc(staff.db, 'tasks', id))
    expect([s.get('ownerName'), s.get('srcTitle'), s.get('done')]).toEqual(['សុខា', 'ប្រជុំប្រចាំសប្តាហ៍', false])
    expect(await notes(staff)).toContainEqual(['task-new', 'ចុះពិនិត្យនៅខេត្តពីរ'])
    expect(await getDoc(doc(other.db, 'tasks', id)).then(() => 'read', () => 'denied')).toBe('denied')
    expect(await why(other.done({ id, done: true }))).toBe('not-yours')
    expect(await why(staff.del({ id }))).toBe('not-yours')
  })

  it('a confidential meeting’s task is assigned without its title in the notice', async () => {
    await org.save({ title: 'ការងារសម្ងាត់', owner: 'staff', due: '2026-12-30', bookingId: 'ms' })
    expect(await notes(staff)).toContainEqual(['task-new', null])
  })

  it('unfinished tasks go on the next agenda as one review item; confidential ones never', async () => {
    await org.agenda({ id: 'm2' })
    const det = await getDoc(doc(org.db, 'bookingDetails', 'm2'))
    expect(det.get('carriedTasks')).toEqual([id])
    expect(det.get('agenda').map((a: { topic: string }) => a.topic)).toEqual(['ពិនិត្យការងារតាមដានពីប្រជុំមុន (១)', 'ស្វាគមន៍'])
  })

  it('the owner ticks it done and whoever assigned it is told; done tasks leave the agenda', async () => {
    await staff.done({ id, done: true })
    expect((await getDoc(doc(staff.db, 'tasks', id))).get('done')).toBe(true)
    expect(await notes(org)).toContainEqual(['task-done', 'ចុះពិនិត្យនៅខេត្តពីរ'])
    await org.agenda({ id: 'm2' })
    const det = await getDoc(doc(org.db, 'bookingDetails', 'm2'))
    expect([det.get('carriedTasks'), det.get('agenda').length]).toEqual([[], 1])
  })

  it('the organiser removes a task and the owner is told', async () => {
    const t2 = String((await org.save({ title: 'ប្រៀបធៀបទម្ងន់ CPI', owner: 'staff', due: '2026-12-15', bookingId: 'm1' })).id)
    await org.del({ id: t2 })
    expect(await notes(staff)).toContainEqual(['task-removed', 'ប្រៀបធៀបទម្ងន់ CPI'])
    expect(await getDoc(doc(org.db, 'tasks', t2)).then((s) => s.exists(), () => false)).toBe(false)
  })
})
