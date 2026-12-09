import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, signInWithCustomToken } from 'firebase/auth'
import { collection, connectFirestoreEmulator, doc, getDoc, getDocs, getFirestore, query, setDoc, where, type Firestore } from 'firebase/firestore'
import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'firebase/functions'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

// Invitations end to end (spec M3 §1, §4): book → invite → approve → reply → delegate → remind → move → cancel.
const apps: FirebaseApp[] = []
async function as(uid: string, claims: Record<string, unknown>) {
  const app = initializeApp({ projectId: 'demo-nis', apiKey: 'demo-key' }, 'm-' + uid)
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
async function reason(p: Promise<unknown>): Promise<string> {
  try {
    await p
    return 'no error'
  } catch (e) {
    return String((e as { details?: { reason?: string } }).details?.reason ?? (e as Error).message)
  }
}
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

const D = new Date(Date.now() + 7 * 3600e3 + 12 * 86400e3).toISOString().slice(0, 10)
let env: RulesTestEnvironment
let sec: Who, staff: Who, head2: Who, ddg: Who, rata: Who, approver: Who, other: Who
let id = ''

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-nis', firestore: { host: '127.0.0.1', port: 8080 } })
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db: Firestore = ctx.firestore() as unknown as Firestore
    const users: [string, string, string][] = [['sec', 'head', 'សុខា'], ['staff', 'staff', 'ដារ៉ា'], ['head2', 'head', 'ពិសិដ្ឋ'], ['ddg', 'ddg', 'វិចិត្រ'], ['rata', 'staff', 'រតនា'], ['approver', 'staff', 'បុប្ផា'], ['other', 'head', 'ចាន់ធី']]
    for (const [uid, rank, name] of users) await setDoc(doc(db, 'users', uid), { name, rank, active: true })
    await setDoc(doc(db, 'users/gone'), { name: 'ចាស់', rank: 'staff', active: false })
    await setDoc(doc(db, 'rooms/angkor'), { name: 'អង្គរ', floor: '3', seats: 20, equipment: [], mapUrl: '', bookRule: 'all', active: true })
    await setDoc(doc(db, 'rooms/bayon'), { name: 'បាយ័ន', floor: '2', seats: 24, equipment: [], mapUrl: '', bookRule: 'all', active: true })
  })
  ;[sec, staff, head2, ddg, rata, approver, other] = await Promise.all([
    as('sec', { rank: 'head' }), as('staff', { rank: 'staff' }), as('head2', { rank: 'head' }), as('ddg', { rank: 'ddg' }),
    as('rata', { rank: 'staff' }), as('approver', { rank: 'staff', perms: { can_approve: true } }), as('other', { rank: 'head' }),
  ])
  const r = await sec.save({ title: 'ផែនការ ២០២៧', date: D, start: '09:00', end: '10:30', headcount: 10, format: 'room', roomId: 'angkor' })
  id = String(r.id)
})
afterAll(async () => {
  await Promise.all(apps.map((a) => deleteApp(a)))
  await env.cleanup()
})

const plan = {
  invitees: [{ uid: 'ddg', role: 'chair' }, { uid: 'staff', role: 'member' }, { uid: 'head2', role: 'presenter' }],
  guests: [{ name: 'Anna Lee', org: 'UNFPA' }],
  agenda: [{ topic: 'បើកកិច្ចប្រជុំ', min: 10 }, { topic: 'ផែនការ', min: 60, presenter: 'ពិសិដ្ឋ' }],
  dress: 'ឯកសណ្ឋានផ្លូវការ',
}

describe('invitations', () => {
  it('only the organiser sets attendees, and only active staff', async () => {
    expect(await reason(other.meeting({ id, ...plan }))).toBe('not-organiser')
    expect(await reason(sec.meeting({ id, ...plan, invitees: [{ uid: 'gone', role: 'member' }] }))).toBe('invitee-unknown')
    expect(await sec.meeting({ id, ...plan })).toMatchObject({ invitees: 3, added: 3, sent: false })
    const b = (await getDoc(doc(sec.db, 'bookings', id))).data()!
    expect(b).toMatchObject({ chairId: 'ddg', chairName: 'វិចិត្រ', guestCount: 1 })
    expect(b.people.sort()).toEqual(['ddg', 'head2', 'sec', 'staff'])
  })

  it('stay hidden until the booking is approved, then go out', async () => {
    expect(await myInvites(staff)).toEqual([])
    await approver.decide({ id, approve: true })
    const inv = await until(() => myInvites(staff), (l) => l.length === 1)
    expect(inv[0]).toMatchObject({ bookingId: id, role: 'member', reply: 'wait', roomName: 'អង្គរ' })
    expect(typeof inv[0].code).toBe('string')
    expect(await until(() => kinds(ddg), (k) => k.includes('invited'))).toContain('invited')
    // An invitee reads the details (agenda, dress) because they are now on the booking.
    expect((await getDoc(doc(staff.db, 'bookingDetails', id))).get('dress')).toBe('ឯកសណ្ឋានផ្លូវការ')
  })

  it('an invitee declines with a reason; the organiser is told', async () => {
    expect(await reason(staff.reply({ id, reply: 'no' }))).toBe('reason-missing')
    await staff.reply({ id, reply: 'no', reason: 'បេសកកម្ម' })
    expect((await myInvites(staff))[0]).toMatchObject({ reply: 'no', reason: 'បេសកកម្ម' })
    expect(await kinds(sec)).toContain('invite-reply')
  })

  it('a delegate gets their own invitation and QR; the sender’s QR stops working', async () => {
    expect(await reason(head2.reply({ id, reply: 'del', delegateTo: 'gone' }))).toBe('delegate-unknown')
    await head2.reply({ id, reply: 'del', delegateTo: 'rata' })
    const mine = (await myInvites(head2))[0]
    expect(mine).toMatchObject({ reply: 'del', delegateTo: 'rata' })
    expect(mine.code).toBeUndefined()
    const theirs = (await myInvites(rata))[0]
    expect(theirs).toMatchObject({ role: 'presenter', delegateOf: 'head2', reply: 'wait' })
    expect(typeof theirs.code).toBe('string')
    expect(await reason(head2.reply({ id, reply: 'yes' }))).toBe('already-delegated')
  })

  it('reminds only people who have not answered, at most once an hour', async () => {
    expect(await sec.remind({ id })).toEqual({ reminded: 2 }) // the chair and the delegate
    expect(await kinds(rata)).toContain('invite-remind')
    expect(await reason(sec.remind({ id }))).toBe('too-soon')
  })

  it('sends the agenda to everyone still coming', async () => {
    expect(await sec.agenda({ id })).toEqual({ sent: 2 }) // not the person who declined, not the one who delegated
  })

  it('an edit keeps the invitees; a time change is told to everyone once re-approved', async () => {
    await sec.save({ id, title: 'ផែនការ ២០២៧', date: D, start: '10:00', end: '11:30', headcount: 10, format: 'room', roomId: 'angkor' })
    expect((await getDoc(doc(sec.db, 'bookings', id))).get('people')).toEqual(expect.arrayContaining(['staff', 'rata', 'ddg']))
    await approver.decide({ id, approve: true })
    expect(await until(() => kinds(ddg), (k) => k.includes('invite-changed'))).toContain('invite-changed')
    expect((await myInvites(rata))[0].start).toBe(Date.parse(`${D}T10:00:00+07:00`))
    expect((await getDoc(doc(sec.db, 'bookingDetails', id))).get('changes')).toHaveLength(1)
  })

  it('cancelling tells everyone and closes the invitations', async () => {
    await sec.cancel({ id })
    expect(await until(() => kinds(rata), (k) => k.includes('invite-cancelled'))).toContain('invite-cancelled')
    expect((await myInvites(staff))[0].cancelled).toBe(true)
    expect(await reason(rata.reply({ id, reply: 'yes' }))).toBe('meeting-closed')
  })
})
