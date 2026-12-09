import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, signInWithCustomToken } from 'firebase/auth'
import { collection, connectFirestoreEmulator, doc, getDoc, getDocs, getFirestore, query, setDoc, Timestamp, where, type Firestore } from 'firebase/firestore'
import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'firebase/functions'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

// A leaver's invitations end to end (issue #5): cancelled with their QR, organisers told, delegations sorted out, past meetings untouched.
const apps: FirebaseApp[] = []
async function as(uid: string, claims: Record<string, unknown>) {
  const app = initializeApp({ projectId: 'demo-nis', apiKey: 'demo-key' }, 'v-' + uid)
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
    meeting: call('saveMeeting'), letter: call('saveLetter'), signL: call('signLetter'), sendL: call('sendLetter'), reply: call('replyInvite'), remind: call('remindInvitees'), agenda: call('sendAgenda'), offboard: call('offboardStaff'),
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
const kinds = (w: Who) => getDocs(query(collection(w.db, 'notifications'), where('uid', '==', w.uid))).then((s) => s.docs.map((d) => d.get('kind') as string))

const day = (n: number) => new Date(Date.now() + 7 * 3600e3 + n * 86400e3).toISOString().slice(0, 10)
const slotOn = (d: string) => ({ start: Date.parse(`${d}T09:00:00+07:00`), end: Date.parse(`${d}T11:00:00+07:00`) })
let env: RulesTestEnvironment
let sec: Who, adm: Who, orig: Who, lv: Who
async function admin<T>(f: (db: Firestore) => Promise<T>): Promise<T> {
  let out: T
  await env.withSecurityRulesDisabled(async (ctx) => { out = await f(ctx.firestore() as unknown as Firestore) })
  return out!
}
const invite = (bid: string, uid: string) => admin((db) => getDoc(doc(db, 'invites', `${bid}_${uid}`)))
const roster = (bid: string) => admin((db) => getDoc(doc(db, 'rosters', bid))).then((s) => ((s.get('people') ?? []) as { uid: string; code: string | null }[]))

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-nis', firestore: { host: '127.0.0.1', port: 8080 } })
  await env.clearFirestore()
  await admin(async (db) => {
    for (const [uid, name] of [['sec', 'សុខា'], ['adm', 'Admin'], ['lv', 'ចាកចេញ'], ['orig', 'ដើម'], ['sub', 'ជំនួស'], ['boss', 'ប្រធាន']]) await setDoc(doc(db, 'users', uid), { name, rank: 'staff', active: true })
    for (const [id, d] of [['L1', day(5)], ['L2', day(6)], ['L3', day(7)]]) {
      await setDoc(doc(db, 'bookings', id), { title: 'ប្រជុំ ' + id, secret: false, format: 'room', roomId: 'bayon', roomName: 'បាយ័ន', slots: [slotOn(d)], start: Timestamp.fromMillis(slotOn(d).start), status: 'approved', bookedBy: 'sec', bookedByName: 'សុខា', onBehalfOf: null, people: ['sec'], invitees: [] })
      await setDoc(doc(db, 'bookingDetails', id), { title: 'ប្រជុំ ' + id, secret: false, people: ['sec'] })
    }
  })
  ;[sec, adm, orig, lv] = await Promise.all([as('sec', { rank: 'head' }), as('adm', { admin: true }), as('orig', { rank: 'staff' }), as('lv', { rank: 'staff' })])
  // L1: the leaver is invited. L2: orig sends the leaver in their place. L3: the leaver sends sub.
  await sec.meeting({ id: 'L1', invitees: [{ uid: 'lv', role: 'member' }, { uid: 'boss', role: 'chair' }], guests: [], agenda: [] })
  await sec.meeting({ id: 'L2', invitees: [{ uid: 'orig', role: 'presenter' }], guests: [], agenda: [] })
  await orig.reply({ id: 'L2', reply: 'del', delegateTo: 'lv' })
  await sec.meeting({ id: 'L3', invitees: [{ uid: 'lv', role: 'member' }], guests: [], agenda: [] })
  await lv.reply({ id: 'L3', reply: 'del', delegateTo: 'sub' })
  // A meeting already held keeps the leaver.
  await admin((db) => setDoc(doc(db, 'invites', 'L0_lv'), { bookingId: 'L0', uid: 'lv', name: 'ចាកចេញ', reply: 'yes', sent: true, cancelled: false, code: 'old-code-123' }))
  await admin((db) => setDoc(doc(db, 'bookings', 'L0'), { title: 'ប្រជុំចាស់', status: 'approved', slots: [slotOn(day(-3))], bookedBy: 'sec', onBehalfOf: null, people: ['sec', 'lv'], invitees: ['lv'] }))
  expect(await adm.offboard({ uid: 'lv' })).toMatchObject({ invites: 3 })
})
afterAll(async () => {
  await Promise.all(apps.map((a) => deleteApp(a)))
  await env.cleanup()
})

describe('a leaver\'s invitations', () => {
  it('are cancelled and their QR no longer works', async () => {
    const i = await invite('L1', 'lv')
    expect(i.get('cancelled')).toBe(true)
    expect(i.get('cancelReason')).toBe('staff-left')
    expect(i.get('code')).toBeUndefined()
    expect((await roster('L1')).map((p) => p.uid)).toEqual(['boss'])
    const b = await admin((db) => getDoc(doc(db, 'bookings', 'L1')))
    expect(b.get('people')).not.toContain('lv')
  })
  it('the organiser is told, and can still save the meeting', async () => {
    expect(await kinds(sec)).toContain('invitee-left')
    await sec.meeting({ id: 'L1', invitees: [{ uid: 'boss', role: 'chair' }], guests: [], agenda: [] })
  })
  it('when the leaver was someone\'s delegate, that person must answer again and has a QR again', async () => {
    const i = await invite('L2', 'orig')
    expect(i.get('reply')).toBe('wait')
    expect(i.get('delegateTo')).toBeNull()
    expect(i.get('code')).toMatch(/^[\w-]{8,64}$/)
    expect((await roster('L2')).find((p) => p.uid === 'orig')?.code).toBe(i.get('code'))
    expect(await kinds(orig)).toContain('delegate-left')
  })
  it('whoever the leaver sent stays, and the meeting can be saved with them', async () => {
    const i = await invite('L3', 'sub')
    expect(i.get('cancelled')).toBe(false)
    expect(i.get('delegateOf')).toBeNull()
    await sec.meeting({ id: 'L3', invitees: [{ uid: 'sub', role: 'member' }], guests: [], agenda: [] })
    expect((await invite('L3', 'sub')).exists()).toBe(true)
  })
  it('a meeting already held keeps the leaver', async () => {
    const i = await invite('L0', 'lv')
    expect(i.get('cancelled')).toBe(false)
    expect(i.get('code')).toBe('old-code-123')
  })
})
