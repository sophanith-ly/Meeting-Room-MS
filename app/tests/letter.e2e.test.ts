import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, signInWithCustomToken } from 'firebase/auth'
import { collection, connectFirestoreEmulator, doc, getDoc, getDocs, getFirestore, query, setDoc, where, type Firestore } from 'firebase/firestore'
import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'firebase/functions'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

// Official letters end to end (spec M3 §2): prepare → sign (numbered) → verify → send → edit revokes → a moved meeting needs a new signature.
const apps: FirebaseApp[] = []
async function as(uid: string, claims: Record<string, unknown>) {
  const app = initializeApp({ projectId: 'demo-nis', apiKey: 'demo-key' }, 'l-' + uid)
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
    meeting: call('saveMeeting'), letter: call('saveLetter'), signL: call('signLetter'), sendL: call('sendLetter'), reply: call('replyInvite'), remind: call('remindInvitees'), agenda: call('sendAgenda'),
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

const at = (d: string, hm: string) => Date.parse(`${d}T${hm}:00+07:00`)
const D = new Date(Date.now() + 7 * 3600e3 + 9 * 86400e3).toISOString().slice(0, 10)
const slot = { start: at(D, '09:00'), end: at(D, '11:00') }
let env: RulesTestEnvironment
let sec: Who, staff: Who, dg: Who, ddg: Who, head2: Who
const why = (p: Promise<unknown>) => p.then(() => 'no error', (e) => String((e as { details?: { reason?: string } }).details?.reason ?? (e as Error).message))
const letterOf = (w: Who, id: string) => getDoc(doc(w.db, 'letters', id))
const draft = { mode: 'per', qr: { att: true, verify: true }, signerUid: 'dg1', subject: 'សូមអញ្ជើញចូលរួមប្រជុំ', body: 'វិទ្យាស្ថានជាតិស្ថិតិ នឹងរៀបចំ…' }

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-nis', firestore: { host: '127.0.0.1', port: 8080 } })
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db: Firestore = ctx.firestore() as unknown as Firestore
    const users: [string, string, string][] = [['sec', 'head', 'សុខា'], ['staff', 'staff', 'ដារ៉ា'], ['dg1', 'dg', 'អគ្គនាយក'], ['ddg', 'ddg', 'វិចិត្រ'], ['head2', 'head', 'ពិសិដ្ឋ']]
    for (const [uid, rank, name] of users) await setDoc(doc(db, 'users', uid), { name, rank, active: true, title: 'លោក' })
    for (const id of ['L1', 'L2']) {
      await setDoc(doc(db, 'bookings', id), { title: 'ប្រជុំ ' + id, secret: false, format: 'room', roomId: 'bayon', roomName: 'បាយ័ន', slots: [slot], status: 'approved', bookedBy: 'sec', bookedByName: 'សុខា', onBehalfOf: null, people: ['sec'], invitees: [] })
      await setDoc(doc(db, 'bookingDetails', id), { title: 'ប្រជុំ ' + id, secret: false, people: ['sec'] })
    }
  })
  ;[sec, staff, dg, ddg, head2] = await Promise.all([as('sec', { rank: 'head' }), as('staff', { rank: 'staff' }), as('dg1', { rank: 'dg' }), as('ddg', { rank: 'ddg' }), as('head2', { rank: 'head' })])
  await sec.meeting({ id: 'L1', invitees: [{ uid: 'staff', role: 'member' }], guests: [], agenda: [] })
})
afterAll(async () => {
  await Promise.all(apps.map((a) => deleteApp(a)))
  await env.cleanup()
})

describe('official letters', () => {
  it('only the DG, a deputy DG or someone with can_sign can be the signer', async () => {
    expect(await why(sec.letter({ id: 'L1', ...draft, signerUid: 'head2' }))).toBe('signer-not-allowed')
    expect(await why(staff.letter({ id: 'L1', ...draft }))).toBe('not-organiser')
  })
  it('an unsigned letter cannot be sent', async () => {
    await sec.letter({ id: 'L1', ...draft })
    expect((await letterOf(sec, 'L1')).get('status')).toBe('draft')
    expect(await why(sec.sendL({ id: 'L1' }))).toBe('not-signed')
  })
  it('sent for signature: the signer is told and can read it; attendees cannot yet', async () => {
    await sec.letter({ id: 'L1', ...draft, ask: true })
    expect(await kinds(dg)).toContain('letter-sign')
    expect((await letterOf(dg, 'L1')).get('status')).toBe('waiting')
    expect(await letterOf(staff, 'L1').then(() => 'allowed', (e) => (e as { code?: string }).code)).toBe('permission-denied')
    expect(await why(ddg.signL({ id: 'L1' }))).toBe('not-signer')
  })
  it('signing gives the next number of the year and a public verify record', async () => {
    const r = await dg.signL({ id: 'L1' })
    expect(r.ref).toBe('លេខ៖ ០០១ វ.ជ.ស')
    const l = await letterOf(sec, 'L1')
    expect(l.get('status')).toBe('signed')
    expect(l.get('signerTitle')).toEqual(['នាយកវិទ្យាស្ថានជាតិស្ថិតិ'])
    expect(l.get('facts').roomName).toBe('បាយ័ន')
    const anon = await getDoc(doc(head2.db, 'verify', l.get('verifyId')))
    expect(Object.keys(anon.data()!).sort()).toEqual(['number', 'ref', 'revoked', 'signedAt', 'signerName', 'signerTitle', 'year'])
    await sec.letter({ id: 'L2', ...draft, signerUid: 'ddg', ask: true })
    expect((await ddg.signL({ id: 'L2' })).ref).toBe('លេខ៖ ០០២ វ.ជ.ស')
    expect((await letterOf(sec, 'L2')).get('signerTitle')).toEqual(['ជ.នាយកវិទ្យាស្ថានជាតិស្ថិតិ', 'នាយករង'])
    expect(await kinds(sec)).toContain('letter-signed')
  })
  it('once signed it is sent to everyone invited, who can then read it', async () => {
    expect((await sec.sendL({ id: 'L1' })).sent).toBe(1)
    expect(await kinds(staff)).toContain('letter')
    expect((await letterOf(staff, 'L1')).get('ref')).toBe('លេខ៖ ០០១ វ.ជ.ស')
  })
  it('editing a signed letter revokes its number; it must be signed again', async () => {
    const vid = (await letterOf(sec, 'L1')).get('verifyId')
    const r = await sec.letter({ id: 'L1', ...draft, body: 'ខ្លឹមសារថ្មី' })
    expect(r.revoked).toBe('លេខ៖ ០០១ វ.ជ.ស')
    expect((await getDoc(doc(staff.db, 'verify', vid))).get('revoked')).toBe(true)
    expect(await why(sec.sendL({ id: 'L1' }))).toBe('not-signed')
    await sec.letter({ id: 'L1', ...draft, body: 'ខ្លឹមសារថ្មី', ask: true })
    expect((await dg.signL({ id: 'L1' })).ref).toBe('លេខ៖ ០០៣ វ.ជ.ស')
  })
  it('if the approved meeting moves after signing, the letter is out of date and cannot be sent', async () => {
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), 'bookings', 'L1'), { slots: [{ start: at(D, '14:00'), end: at(D, '16:00') }] }, { merge: true }))
    await until(() => letterOf(sec, 'L1'), (s) => s.get('outdated') === true)
    expect((await letterOf(sec, 'L1')).get('outdated')).toBe(true)
    expect(await why(sec.sendL({ id: 'L1' }))).toBe('letter-outdated')
    expect(await kinds(sec)).toContain('letter-outdated')
  })
})
