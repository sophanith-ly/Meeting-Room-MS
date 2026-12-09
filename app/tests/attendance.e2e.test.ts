import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, signInWithCustomToken } from 'firebase/auth'
import { collection, connectFirestoreEmulator, doc, getDoc, getDocs, getFirestore, query, setDoc, where, type Firestore } from 'firebase/firestore'
import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'firebase/functions'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

// QR attendance end to end (spec M3 §3): roster → scan (late) → second scan refused → wrong day removed → delegate → cancel.
const apps: FirebaseApp[] = []
async function as(uid: string, claims: Record<string, unknown>) {
  const app = initializeApp({ projectId: 'demo-nis', apiKey: 'demo-key' }, 'a-' + uid)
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
  return {
    uid, db, save: call('saveBooking'), decide: call('decideBooking'), cancel: call('cancelBooking'),
    meeting: call('saveMeeting'), reply: call('replyInvite'), remind: call('remindInvitees'), agenda: call('sendAgenda'),
  }
}
type Who = Awaited<ReturnType<typeof as>>
/** Triggers run a moment after the write; wait for what they produce. */
async function until<T>(f: () => Promise<T>, ok: (v: T) => boolean, ms = 15000): Promise<T> {
  const end = Date.now() + ms
  for (;;) {
    const v = await f()
    if (ok(v) || Date.now() > end) return v
    await new Promise((r) => setTimeout(r, 300))
  }
}
const myInvites = (w: Who) => getDocs(query(collection(w.db, 'invites'), where('uid', '==', w.uid), where('sent', '==', true))).then((s) => s.docs.map((d) => d.data()))
const kinds = (w: Who) => getDocs(query(collection(w.db, 'notifications'), where('uid', '==', w.uid))).then((s) => s.docs.map((d) => d.get('kind') as string))

const dayOf = (ms: number) => new Date(ms + 7 * 3600e3).toISOString().slice(0, 10)
const now = Date.now()
const slot = { start: now - 15 * 60000, end: now + 60 * 60000 } // started 15 minutes ago, so a scan now is late
const DAY = dayOf(slot.start)
let env: RulesTestEnvironment
let sec: Who, staff: Who, head2: Who, rata: Who, other: Who
const id = 'att1'

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-nis', firestore: { host: '127.0.0.1', port: 8080 } })
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db: Firestore = ctx.firestore() as unknown as Firestore
    const users: [string, string, string][] = [['sec', 'head', 'សុខា'], ['staff', 'staff', 'ដារ៉ា'], ['head2', 'head', 'ពិសិដ្ឋ'], ['rata', 'staff', 'រតនា'], ['other', 'head', 'ចាន់ធី']]
    for (const [uid, rank, name] of users) await setDoc(doc(db, 'users', uid), { name, rank, active: true })
    // An approved meeting happening now (bookings are written only by Cloud Functions, so it is set up directly).
    await setDoc(doc(db, 'bookings', id), {
      title: 'ពិនិត្យលទ្ធផលជំរឿន', secret: false, format: 'room', roomId: 'bayon', roomName: 'បាយ័ន', slots: [slot], status: 'approved',
      bookedBy: 'sec', bookedByName: 'សុខា', onBehalfOf: null, people: ['sec'], invitees: [],
    })
  })
  ;[sec, staff, head2, rata, other] = await Promise.all([as('sec', { rank: 'head' }), as('staff', { rank: 'staff' }), as('head2', { rank: 'head' }), as('rata', { rank: 'staff' }), as('other', { rank: 'head' })])
  await sec.meeting({ id, invitees: [{ uid: 'staff', role: 'member' }, { uid: 'head2', role: 'presenter' }, { uid: 'rata', role: 'att' }], guests: [{ name: 'Anna Lee', org: 'UNFPA' }], agenda: [] })
})
afterAll(async () => {
  await Promise.all(apps.map((a) => deleteApp(a)))
  await env.cleanup()
})

const rec = (by: string, uid: string, day = DAY) => ({ bookingId: id, day, uid, name: '?', rank: '?', dept: null, role: 'member', at: Date.now(), late: false, method: 'qr', by, invited: true })
const denied = (p: Promise<unknown>) => p.then(() => 'allowed', (e) => String((e as { code?: string }).code))
const adminGet = (path: string) => env.withSecurityRulesDisabled(async (ctx) => { await getDoc(doc(ctx.firestore(), path)).then((s) => (last = s.exists())) }).then(() => last)
let last = false
const att = (w: Who, uid: string, day = DAY) => doc(w.db, 'attendance', `${id}_${day}_${uid}`)

describe('QR attendance', () => {
  it('the roster lists everyone with their code; only organisers and attendance-takers can read it', async () => {
    const r = await getDoc(doc(rata.db, 'rosters', id))
    expect(r.get('status')).toBe('approved')
    expect([...r.get('scanners')].sort()).toEqual(['rata', 'sec'])
    expect(r.get('people').map((p: { uid: string }) => p.uid).sort()).toEqual(['head2', 'rata', 'staff'])
    expect(r.get('people').every((p: { code: string }) => typeof p.code === 'string' && p.code.length > 10)).toBe(true)
    expect(r.get('guests')).toEqual([{ id: expect.stringMatching(/^guest-g[\w-]{6,24}$/), name: 'Anna Lee', org: 'UNFPA', code: expect.stringMatching(/^[\w-]{8,64}$/) }])
    expect(await denied(getDoc(doc(staff.db, 'rosters', id)))).toBe('permission-denied')
  })
  it('a scan is saved once; the server marks it late and fills in the name', async () => {
    await setDoc(att(rata, 'staff'), rec('rata', 'staff'))
    const d = await until(() => getDoc(att(sec, 'staff')), (s) => !!s.get('syncedAt'))
    expect(d.get('late')).toBe(true)
    expect(d.get('name')).toBe('ដារ៉ា')
    expect(d.get('invited')).toBe(true)
    expect(await denied(setDoc(att(rata, 'staff'), { ...rec('rata', 'staff'), at: Date.now() }))).toBe('permission-denied')
    // The person sees their own check-in, not everyone's.
    expect((await getDocs(query(collection(staff.db, 'attendance'), where('uid', '==', 'staff'), where('bookingId', '==', id)))).size).toBe(1)
    expect(await denied(getDocs(query(collection(staff.db, 'attendance'), where('bookingId', '==', id), where('day', '==', DAY))))).toBe('permission-denied')
  })
  it('a record for another day is removed by the server', async () => {
    const other = dayOf(now + 86400e3)
    await setDoc(att(rata, 'head2', other), rec('rata', 'head2', other))
    expect(await until(() => adminGet(`attendance/${id}_${other}_head2`), (x) => !x)).toBe(false)
  })
  it('someone who is not a scanner cannot check people in', async () => {
    expect(await denied(setDoc(att(staff, 'head2'), rec('staff', 'head2')))).toBe('permission-denied')
  })
  it('a delegation replaces the code in the roster', async () => {
    const before = (await getDoc(doc(sec.db, 'rosters', id))).get('people') as { uid: string; code: string }[]
    await head2.reply({ id, reply: 'del', delegateTo: 'other' })
    const after = (await getDoc(doc(sec.db, 'rosters', id))).get('people') as { uid: string; code: string }[]
    expect(after.map((p) => p.uid).sort()).toEqual(['other', 'rata', 'staff'])
    const old = before.find((p) => p.uid === 'head2')!.code
    expect(after.some((p) => p.code === old)).toBe(false)
  })
  it('once cancelled, nobody can check in', async () => {
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), 'bookings', id), { status: 'cancelled' }, { merge: true }))
    await until(() => getDoc(doc(sec.db, 'rosters', id)), (s) => s.get('status') === 'cancelled')
    expect(await denied(setDoc(att(rata, 'other'), rec('rata', 'other')))).toBe('permission-denied')
  })
})
