import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, signInWithCustomToken } from 'firebase/auth'
import { collection, connectFirestoreEmulator, doc, getDoc, getDocs, getFirestore, query, setDoc, where, type Firestore } from 'firebase/firestore'
import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'firebase/functions'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

// Security post end to end (issue #2): organiser sends the guest list → the security post is told → nothing new is not resent → a changed list is → cancelled is.
const apps: FirebaseApp[] = []
async function as(uid: string, claims: Record<string, unknown>) {
  const app = initializeApp({ projectId: 'demo-nis', apiKey: 'demo-key' }, 's-' + uid)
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
    meeting: call('saveMeeting'), letter: call('saveLetter'), signL: call('signLetter'), sendL: call('sendLetter'), reply: call('replyInvite'), remind: call('remindInvitees'), agenda: call('sendAgenda'), resend: call('resendSecurity'),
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

const D = new Date(Date.now() + 7 * 3600e3 + 3 * 86400e3).toISOString().slice(0, 10)
const at = (hm: string) => Date.parse(`${D}T${hm}:00+07:00`)
let env: RulesTestEnvironment
let sec: Who, staff: Who, guard: Who
async function admin<T>(f: (db: Firestore) => Promise<T>): Promise<T> {
  let out: T
  await env.withSecurityRulesDisabled(async (ctx) => { out = await f(ctx.firestore() as unknown as Firestore) })
  return out!
}
const sentOf = (bid: string) => admin((db) => getDoc(doc(db, 'bookingDetails', bid))).then((s) => s.get('securitySent') as { kind: string; n: number; telegram: boolean; staff: number; at: number } | undefined)
const why = (p: Promise<unknown>) => p.then(() => 'no error', (e) => String((e as { details?: { reason?: string } }).details?.reason ?? (e as Error).message))
const guestsOf = (bid: string) => admin((db) => getDoc(doc(db, 'bookingDetails', bid))).then((s) => (s.get('guests') ?? []) as { id: string; name: string; org: string }[])

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-nis', firestore: { host: '127.0.0.1', port: 8080 } })
  await env.clearFirestore()
  await admin(async (db) => {
    await setDoc(doc(db, 'users', 'sec'), { name: 'សុខា', rank: 'head', active: true })
    await setDoc(doc(db, 'users', 'staff'), { name: 'ដារ៉ា', rank: 'staff', active: true })
    await setDoc(doc(db, 'users', 'guard'), { name: 'ប៉ុស្តិ៍', rank: 'staff', active: true, perms: { security_post: true } })
    await setDoc(doc(db, 'settings', 'security'), { telegramChatId: '-1009876543210' })
    for (const [id, secret] of [['S1', false], ['S2', true]] as const) {
      await setDoc(doc(db, 'bookings', id), { title: secret ? null : 'ប្រជុំ CPI', secret, format: 'room', roomId: 'mekong', roomName: 'មេគង្គ', slots: [{ start: at('10:30'), end: at('12:00') }], status: 'approved', securityNotice: true, bookedBy: 'sec', bookedByName: 'សុខា', onBehalfOf: null, people: ['sec'], invitees: [] })
      await setDoc(doc(db, 'bookingDetails', id), { title: 'ប្រជុំ CPI', secret, people: ['sec'] })
    }
  })
  ;[sec, staff, guard] = await Promise.all([as('sec', { rank: 'head' }), as('staff', { rank: 'staff' }), as('guard', { rank: 'staff' })])
  await sec.meeting({ id: 'S1', invitees: [], guests: [{ name: 'Ms. Anna Lee', org: 'UNFPA' }, { name: 'Bo', org: 'ADB' }], agenda: [] })
})
afterAll(async () => {
  await Promise.all(apps.map((a) => deleteApp(a)))
  await env.cleanup()
})

describe('security post guest list', () => {
  it('nothing is sent before the day-before run, even when the meeting is saved', async () => {
    expect(await sentOf('S1')).toBeUndefined()
    expect(await kinds(guard)).toEqual([])
  })
  it('only the organiser can send it now', async () => {
    expect(await why(staff.resend({ id: 'S1' }))).toBe('not-organiser')
  })
  it('sent: the security post gets the guests by Telegram and in the app', async () => {
    const r = await sec.resend({ id: 'S1' })
    expect(r).toMatchObject({ telegram: true, staff: 1 })
    expect(await sentOf('S1')).toMatchObject({ kind: 'list', n: 2, telegram: true, staff: 1 })
    const n = (await getDocs(query(collection(guard.db, 'notifications'), where('uid', '==', 'guard')))).docs.map((d) => d.data())
    expect(n.map((x) => x.kind)).toEqual(['security-list'])
    expect(n[0].data.what).toBe('Ms. Anna Lee (UNFPA), Bo (ADB)')
    expect(n[0].data.title).toBe('ប្រជុំ CPI')
    // Sending the same list again is not called a change.
    await sec.resend({ id: 'S1' })
    expect(await sentOf('S1')).toMatchObject({ kind: 'list', n: 2 })
  })
  it('saving with the same guests sends nothing; a changed list is sent again', async () => {
    const guests = await guestsOf('S1')
    const first = (await sentOf('S1'))!.at
    await sec.meeting({ id: 'S1', invitees: [], guests, agenda: [] })
    expect((await sentOf('S1'))!.at).toBe(first)
    await sec.meeting({ id: 'S1', invitees: [], guests: [...guests, { name: 'Chan', org: 'MoP' }], agenda: [] })
    expect(await sentOf('S1')).toMatchObject({ kind: 'again', n: 3 })
    expect(await kinds(guard)).toContain('security-again')
  })
  it('a cancelled meeting is reported to the security post once', async () => {
    await admin((db) => setDoc(doc(db, 'bookings', 'S1'), { status: 'cancelled' }, { merge: true }))
    const s = await until(() => sentOf('S1'), (x) => x?.kind === 'cancelled')
    expect(s?.kind).toBe('cancelled')
    expect((await kinds(guard)).filter((k) => k === 'security-cancelled')).toHaveLength(1)
  })
  it('a confidential meeting is sent without its title', async () => {
    await sec.meeting({ id: 'S2', invitees: [], guests: [{ name: 'Dara', org: 'WB' }], agenda: [] })
    await sec.resend({ id: 'S2' })
    const n = (await getDocs(query(collection(guard.db, 'notifications'), where('uid', '==', 'guard'), where('bookingId', '==', 'S2')))).docs.map((d) => d.data())
    expect(n[0].data.title).toBeNull()
  })
})
