import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, signInWithCustomToken } from 'firebase/auth'
import { collection, connectFirestoreEmulator, doc, getDoc, getDocs, getFirestore, query, setDoc, Timestamp, where, type Firestore } from 'firebase/firestore'
import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'firebase/functions'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

// Meeting minutes end to end (issue #6): start from agenda and attendance → send to chair → changes asked → approved and shared → recipients read, others cannot → new version keeps the old.
const apps: FirebaseApp[] = []
async function as(uid: string, claims: Record<string, unknown>) {
  const app = initializeApp({ projectId: 'demo-nis', apiKey: 'demo-key' }, 'mn-' + uid)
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
    meeting: call('saveMeeting'), letter: call('saveLetter'), signL: call('signLetter'), sendL: call('sendLetter'), reply: call('replyInvite'), remind: call('remindInvitees'), agenda: call('sendAgenda'), mSave: call('saveMinutes'), mSubmit: call('submitMinutes'), mReview: call('reviewMinutes'), mShare: call('shareMinutes'),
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

const now = Date.now()
let env: RulesTestEnvironment
let org: Who, chair: Who, taker: Who, member: Who, out: Who, fin: Who
async function admin<T>(f: (db: Firestore) => Promise<T>): Promise<T> {
  let res: T
  await env.withSecurityRulesDisabled(async (ctx) => { res = await f(ctx.firestore() as unknown as Firestore) })
  return res!
}
const why = (p: Promise<unknown>) => p.then(() => 'no error', (e) => String((e as { details?: { reason?: string } }).details?.reason ?? (e as Error).message))
const work = (w: Who) => getDoc(doc(w.db, 'minutes', 'MN1')).then((s) => s.data() as Record<string, any>)
const version = (w: Who, v: number) => getDoc(doc(w.db, 'minutes', 'MN1', 'versions', String(v)))

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-nis', firestore: { host: '127.0.0.1', port: 8080 } })
  await env.clearFirestore()
  await admin(async (db) => {
    for (const [uid, name] of [['org', 'អ្នករៀបចំ'], ['chair', 'អធិបតី'], ['taker', 'អ្នកកត់'], ['member', 'សមាជិក'], ['out', 'ក្រៅ'], ['head', 'ប្រធាន']]) await setDoc(doc(db, 'users', uid), { name, rank: 'staff', active: true })
    const slot = { start: now - 2 * 3600e3, end: now - 600e3 }
    await setDoc(doc(db, 'bookings', 'MN1'), { title: 'ប្រជុំប្រចាំសប្តាហ៍', secret: false, format: 'room', roomId: 'mekong', roomName: 'មេគង្គ', slots: [slot], start: Timestamp.fromMillis(slot.start), status: 'approved', bookedBy: 'org', bookedByName: 'អ្នករៀបចំ', onBehalfOf: null, people: ['org'], invitees: [] })
    await setDoc(doc(db, 'bookingDetails', 'MN1'), { title: 'ប្រជុំប្រចាំសប្តាហ៍', secret: false, people: ['org'] })
    await setDoc(doc(db, 'users', 'fin'), { name: 'រដ្ឋបាល', rank: 'staff', active: true, perms: { minutes_share: true } })
    // A meeting not started yet.
    await setDoc(doc(db, 'bookings', 'MN2'), { title: 'ក្រោយ', secret: false, format: 'room', roomId: 'mekong', roomName: 'មេគង្គ', slots: [{ start: now + 86400e3, end: now + 90000e3 }], status: 'approved', bookedBy: 'org', onBehalfOf: null, people: ['org'], invitees: [] })
  })
  ;[org, chair, taker, member, out, fin] = await Promise.all([as('org', { rank: 'head' }), as('chair', { rank: 'staff' }), as('taker', { rank: 'staff' }), as('member', { rank: 'staff' }), as('out', { rank: 'staff' }), as('fin', { rank: 'staff' })])
  await admin(async (db) => {
    const b = (await getDoc(doc(db, 'bookings', 'MN1'))).data()!
    await setDoc(doc(db, 'bookings', 'MN1'), { ...b, slots: [{ start: now + 3600e3, end: now + 7200e3 }] })
  })
  await org.meeting({ id: 'MN1', invitees: [{ uid: 'chair', role: 'chair' }, { uid: 'taker', role: 'note' }, { uid: 'member', role: 'member' }], guests: [{ name: 'Ms. Anna Lee', org: 'UNFPA' }], agenda: [{ topic: 'លទ្ធផលជំរឿន', min: 30, presenter: '' }, { topic: 'ថវិកា', min: 15, presenter: '' }] })
  // The meeting happened: move it into the past and record attendance (QR for the chair, by hand for the taker).
  await admin(async (db) => {
    await setDoc(doc(db, 'bookings', 'MN1'), { slots: [{ start: now - 2 * 3600e3, end: now - 600e3 }], start: Timestamp.fromMillis(now - 2 * 3600e3) }, { merge: true })
    // Scanned right at the start, and the day taken from that same moment in Phnom Penh time. A scan a few minutes
    // later falls on the next day when the meeting starts just before midnight, and checkAttendance removes it as
    // "wrong-day" (issue #56).
    const at = now - 2 * 3600e3
    const day = new Date(at + 7 * 3600e3).toISOString().slice(0, 10)
    for (const [uid, method] of [['chair', 'qr'], ['taker', 'hand']]) await setDoc(doc(db, 'attendance', `MN1_${day}_${uid}`), { bookingId: 'MN1', day, uid, name: uid, method, invited: true, at, late: false, by: 'taker' })
    await setDoc(doc(db, 'attendance', `MN1_${day}_head`), { bookingId: 'MN1', day, uid: 'head', name: 'ប្រធាន', method: 'walkin', invited: false, at, late: false, by: 'taker' })
  })
})
afterAll(async () => {
  await Promise.all(apps.map((a) => deleteApp(a)))
  await env.cleanup()
})

describe('meeting minutes', () => {
  it('only the organisers and the minute-taker write, and only once the meeting has begun', async () => {
    expect(await why(member.mSave({ id: 'MN1' }))).toBe('not-writer')
    expect(await why(org.mSave({ id: 'MN2' }))).toBe('too-early')
  })
  it('starts from the agenda and the attendance taken', async () => {
    expect(await taker.mSave({ id: 'MN1' })).toEqual({ state: 'draft', version: 1 })
    const w = await work(taker)
    expect(w.items.map((i: { topic: string }) => i.topic)).toEqual(['លទ្ធផលជំរឿន', 'ថវិកា'])
    expect(w.present.sort()).toEqual(['chair', 'taker'])
    expect(w.approvers).toEqual(['chair'])
    await expect(getDoc(doc(member.db, 'minutes', 'MN1'))).rejects.toThrow()
  })
  it('cannot go to the chair without content and the closing time', async () => {
    expect(await why(taker.mSubmit({ id: 'MN1' }))).toBe('minutes-empty')
  })
  it('the chair asks for changes; the minute-taker is told', async () => {
    await taker.mSave({ id: 'MN1', items: [{ topic: 'លទ្ធផលជំរឿន', body: 'គ្របដណ្តប់ ៩៦%', decision: 'ចុះពិនិត្យ' }, { topic: 'ថវិកា', body: '', decision: '' }], present: ['chair', 'taker', 'member'], closedAt: '12:05' })
    expect(await taker.mSubmit({ id: 'MN1' })).toEqual({ state: 'review' })
    expect(await kinds(chair)).toContain('minutes-review')
    expect(await why(taker.mSave({ id: 'MN1', items: [], present: [], closedAt: '' }))).toBe('with-chair')
    expect(await why(taker.mReview({ id: 'MN1', approve: true, recipients: ['member'] }))).toBe('not-chair')
    expect(await why(chair.mReview({ id: 'MN1', approve: false }))).toBe('note-missing')
    expect(await chair.mReview({ id: 'MN1', approve: false, note: 'បន្ថែមសេចក្តីសម្រេចថវិកា' })).toEqual({ state: 'draft' })
    expect((await work(taker)).note).toBe('បន្ថែមសេចក្តីសម្រេចថវិកា')
    expect(await kinds(taker)).toContain('minutes-changes')
  })
  it('approved and shared: recipients read it, others cannot; files lock', async () => {
    await taker.mSave({ id: 'MN1', items: [{ topic: 'លទ្ធផលជំរឿន', body: 'គ្របដណ្តប់ ៩៦%', decision: 'ចុះពិនិត្យ' }, { topic: 'ថវិកា', body: '', decision: 'អនុម័ត' }], present: ['chair', 'taker', 'member'], closedAt: '12:05' })
    await taker.mSubmit({ id: 'MN1' })
    // The chair approves without choosing; Administration & Finance are asked to choose (issue #28).
    expect(await chair.mReview({ id: 'MN1', approve: true, recipients: [] })).toEqual({ state: 'shared', version: 1, shared: false })
    expect(await kinds(fin)).toContain('minutes-pick')
    await expect(getDoc(doc(member.db, 'minutes', 'MN1', 'versions', '1'))).rejects.toThrow()
    expect((await version(fin, 1)).get('shared')).toBe(false)
    expect(await why(member.mShare({ id: 'MN1', v: 1, recipients: ['member'] }))).toBe('not-sharer')
    expect(await why(fin.mShare({ id: 'MN1', v: 1, recipients: [] }))).toBe('no-recipients')
    expect(await fin.mShare({ id: 'MN1', v: 1, recipients: ['member', 'org'] })).toEqual({ added: 2 })
    expect(await fin.mShare({ id: 'MN1', v: 1, recipients: ['member'] })).toEqual({ added: 0 })
    const v = (await version(member, 1)).data()!
    expect(v.shared).toBe(true)
    expect(v.items[1].decision).toBe('អនុម័ត')
    expect(v.attendees.filter((a: { present: boolean }) => a.present).map((a: { uid: string }) => a.uid).sort()).toEqual(['chair', 'head', 'member', 'taker'])
    expect(v.guests).toEqual([expect.objectContaining({ name: 'Ms. Anna Lee' })])
    expect(await kinds(member)).toContain('minutes-shared')
    await expect(getDoc(doc(out.db, 'minutes', 'MN1', 'versions', '1'))).rejects.toThrow()
    const det = await admin((db) => getDoc(doc(db, 'bookingDetails', 'MN1')))
    expect(det.get('minutesApprovedAt')).toBeTypeOf('number')
  })
  it('changing shared minutes opens version 2; version 1 stays as shared', async () => {
    expect(await taker.mSave({ id: 'MN1' })).toEqual({ state: 'draft', version: 2 })
    await taker.mSave({ id: 'MN1', items: [{ topic: 'លទ្ធផលជំរឿន', body: 'កែ', decision: 'ចុះពិនិត្យ' }], present: ['chair'], closedAt: '12:10' })
    expect((await version(member, 1)).data()!.items[0].body).toBe('គ្របដណ្តប់ ៩៦%')
    expect((await admin((db) => getDoc(doc(db, 'minutes', 'MN1', 'versions', '2')))).exists()).toBe(false)
  })
  it('a confidential meeting: only the chair chooses, never Administration & Finance', async () => {
    await admin((db) => setDoc(doc(db, 'minutes', 'MN9', 'versions', '1'), { bookingId: 'MN9', v: 1, secret: true, title: 'សម្ងាត់', start: now, roomName: null, approvers: ['chair'], sharers: ['chair', 'fin'], approvedBy: 'chair', recipients: [], readers: ['chair', 'fin'], shared: false, items: [] }))
    expect(await why(fin.mShare({ id: 'MN9', v: 1, recipients: ['member'] }))).toBe('not-sharer')
    expect(await chair.mShare({ id: 'MN9', v: 1, recipients: ['member'] })).toEqual({ added: 1 })
  })
})
