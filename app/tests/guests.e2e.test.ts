import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, signInWithCustomToken } from 'firebase/auth'
import { collection, connectFirestoreEmulator, doc, getDoc, getDocs, getFirestore, query, setDoc, where, type Firestore } from 'firebase/firestore'
import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'firebase/functions'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

// Guest cards end to end (issue #1): save → card waits → approved → QR on the card checks the guest in → removed guest's card voided → cancelled → all voided.
const apps: FirebaseApp[] = []
async function as(uid: string, claims: Record<string, unknown>) {
  const app = initializeApp({ projectId: 'demo-nis', apiKey: 'demo-key' }, 'g-' + uid)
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

const dayOf = (ms: number) => new Date(ms + 7 * 3600e3).toISOString().slice(0, 10)
const now = Date.now()
const slot = { start: now - 5 * 60000, end: now + 2 * 3600e3 }
let env: RulesTestEnvironment
let sec: Who
async function admin<T>(f: (db: Firestore) => Promise<T>): Promise<T> {
  let out: T
  await env.withSecurityRulesDisabled(async (ctx) => { out = await f(ctx.firestore() as unknown as Firestore) })
  return out!
}
const cardsOf = (bid: string) => admin((db) => getDocs(query(collection(db, 'guestCards'), where('bookingId', '==', bid)))).then((s) => s.docs.map((d) => ({ token: d.id, ...d.data() }) as Record<string, unknown> & { token: string }))
const guestsOf = (bid: string) => admin((db) => getDoc(doc(db, 'bookingDetails', bid))).then((s) => (s.get('guests') ?? []) as { id: string; name: string; org: string }[])
const setStatus = (bid: string, status: string) => admin((db) => setDoc(doc(db, 'bookings', bid), { status }, { merge: true }))

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-nis', firestore: { host: '127.0.0.1', port: 8080 } })
  await env.clearFirestore()
  await admin(async (db) => {
    await setDoc(doc(db, 'users', 'sec'), { name: 'សុខា', rank: 'head', active: true })
    await setDoc(doc(db, 'rooms', 'bayon'), { name: 'បាយ័ន', floor: '2', mapUrl: 'https://maps.google.com/?q=11.55,104.92' })
    for (const [id, secret] of [['G1', false], ['G2', true]] as const) {
      await setDoc(doc(db, 'bookings', id), { title: secret ? null : 'ប្រជុំ CPI', secret, format: 'room', roomId: 'bayon', roomName: 'បាយ័ន', slots: [slot], status: 'pending', bookedBy: 'sec', bookedByName: 'សុខា', onBehalfOf: null, people: ['sec'], invitees: [] })
      await setDoc(doc(db, 'bookingDetails', id), { title: 'ប្រជុំ CPI', secret, people: ['sec'] })
    }
  })
  sec = await as('sec', { rank: 'head' })
})
afterAll(async () => {
  await Promise.all(apps.map((a) => deleteApp(a)))
  await env.cleanup()
})

describe('guest cards', () => {
  it('saving guests gives each a stable id and a card that waits for approval', async () => {
    await sec.meeting({ id: 'G1', invitees: [], guests: [{ name: 'Anna Lee', org: 'UNFPA' }, { name: 'Bo', org: 'ADB' }], agenda: [{ topic: 'CPI', min: 30, presenter: '' }], dress: 'ឈុតការិយាល័យ' })
    const guests = await guestsOf('G1')
    expect(guests.every((g) => /^g[\w-]{6,24}$/.test(g.id))).toBe(true)
    const cards = await cardsOf('G1')
    expect(cards.map((c) => [c.name, c.state]).sort()).toEqual([['Anna Lee', 'wait'], ['Bo', 'wait']])
    // Anyone with the link opens it, without signing in; the agenda is never on it.
    const anon = getFirestore(initializeApp({ projectId: 'demo-nis', apiKey: 'demo-key' }, 'g-anon'))
    connectFirestoreEmulator(anon, '127.0.0.1', 8080)
    const s = await getDoc(doc(anon, 'guestCards', cards[0].token))
    expect(s.get('title')).toBe('ប្រជុំ CPI')
    expect(s.get('roomFloor')).toBe('2')
    expect(s.get('dress')).toBe('ឈុតការិយាល័យ')
    expect(s.get('agenda')).toBeUndefined()
  })
  it('once approved the card works, and its QR checks the guest in', async () => {
    await setStatus('G1', 'approved')
    const cards = await until(() => cardsOf('G1'), (c) => c.length === 2 && c.every((x) => x.state === 'ok'))
    const anna = cards.find((c) => c.name === 'Anna Lee')!
    const roster = await until(() => admin((db) => getDoc(doc(db, 'rosters', 'G1'))), (r) => r.get('status') === 'approved')
    const g = (roster.get('guests') as { id: string; code: string }[]).find((x) => x.code === anna.code)!
    expect(g.id).toBe('guest-' + anna.guestId)
    // The scanner writes the check-in (as it does offline); the server keeps it.
    const day = dayOf(Date.now())
    await setDoc(doc(sec.db, 'attendance', `G1_${day}_${g.id}`), { bookingId: 'G1', day, uid: g.id, name: 'Anna Lee', rank: '', dept: null, role: 'member', at: Date.now(), late: false, method: 'qr', by: 'sec', invited: true })
    const a = await until(() => admin((db) => getDoc(doc(db, 'attendance', `G1_${day}_${g.id}`))), (x) => !!x.get('syncedAt'))
    expect(a.exists()).toBe(true)
    expect(a.get('invited')).toBe(true)
  })
  it('saving again keeps the link and the code; a removed guest\'s card is voided', async () => {
    const before = await cardsOf('G1')
    const anna = before.find((c) => c.name === 'Anna Lee')!
    const bo = before.find((c) => c.name === 'Bo')!
    const guests = (await guestsOf('G1')).filter((g) => g.name === 'Anna Lee')
    await sec.meeting({ id: 'G1', invitees: [], guests, agenda: [{ topic: 'CPI', min: 30, presenter: '' }] })
    const after = await cardsOf('G1')
    const a2 = after.find((c) => c.token === anna.token)!
    expect(a2.state).toBe('ok')
    expect(a2.code).toBe(anna.code)
    const b2 = after.find((c) => c.token === bo.token)!
    expect(b2.state).toBe('void')
    expect(b2.name).toBeUndefined()
    expect(b2.code).toBeUndefined()
  })
  it('a cancelled meeting voids every card', async () => {
    await setStatus('G1', 'cancelled')
    const cards = await until(() => cardsOf('G1'), (c) => c.every((x) => x.state === 'void'))
    expect(cards.every((x) => x.state === 'void' && x.code === undefined)).toBe(true)
  })
  it('a confidential meeting\'s card leaves out the title', async () => {
    await sec.meeting({ id: 'G2', invitees: [], guests: [{ name: 'Chan', org: 'MoP' }], agenda: [] })
    const [c] = await cardsOf('G2')
    expect(c.secret).toBe(true)
    expect(c.title).toBeNull()
    expect(c.roomName).toBe('បាយ័ន')
  })
})
