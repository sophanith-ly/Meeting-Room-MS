import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, signInWithCustomToken } from 'firebase/auth'
import { collection, connectFirestoreEmulator, doc, getDoc, getDocs, getFirestore, orderBy, query, setDoc, Timestamp, where, type Firestore } from 'firebase/firestore'
import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'firebase/functions'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Booking } from '../web/src/lib/booking'
import { buildRows, LEADER_RANKS, mondayOf, weekDays, type Leader } from '../web/src/lib/leaders'
import type { EntryBusy, EntryDetails } from '../web/src/lib/schedule'

// Leaders' calendar end to end (issue #10): the same queries the page runs, as different readers,
// so a confidential entry shows its topic only to those allowed and "Busy" to everyone else.
const apps: FirebaseApp[] = []
async function as(uid: string, claims: Record<string, unknown>) {
  const app = initializeApp({ projectId: 'demo-nis', apiKey: 'demo-key' }, 'ld-' + uid)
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
  return { uid, db, save: (data: unknown) => httpsCallable(fns, 'saveEntry')(data).then((r) => r.data as { id: string }) }
}
type Who = Awaited<ReturnType<typeof as>>
const at = (d: string, hm: string) => Date.parse(`${d}T${hm}:00+07:00`)

/** What the page loads for a week, read as `w`. */
async function weekAs(w: Who, monday: string) {
  const from = Timestamp.fromMillis(at(monday, '00:00') - 15 * 86400e3), to = Timestamp.fromMillis(at(monday, '00:00') + 5 * 86400e3)
  const users = await getDocs(query(collection(w.db, 'users'), where('rank', 'in', LEADER_RANKS)))
  const leaders: Leader[] = users.docs.map((d) => ({ id: d.id, name: d.get('name'), title: '', rank: d.get('rank') }))
  const bookings = (await getDocs(query(collection(w.db, 'bookings'), where('start', '>=', from), where('start', '<', to), orderBy('start')))).docs.map((d) => ({ id: d.id, ...d.data() }) as Booking)
  const entries = (await getDocs(query(collection(w.db, 'entries'), where('deleted', '==', false), where('start', '>=', from), where('start', '<', to), orderBy('start')))).docs
    .map((d) => ({ id: d.id, ...d.data() }) as EntryBusy)
  const details: Record<string, EntryDetails | null> = {}
  for (const e of entries) details[e.id] = await getDoc(doc(w.db, 'entryDetails', e.id)).then((x) => x.data() as EntryDetails, () => null)
  const titles: Record<string, string> = {}
  for (const b of bookings.filter((b) => b.secret && b.people.includes(w.uid))) titles[b.id] = (await getDoc(doc(w.db, 'bookingDetails', b.id))).get('title')
  const days = weekDays(monday)
  return buildRows(leaders, days, bookings, titles, entries, details, [])
}

const MON = mondayOf(new Date(Date.now() + 7 * 3600e3 + 7 * 86400e3).toISOString().slice(0, 10)) // next week
const TUE = weekDays(MON)[1]
let env: RulesTestEnvironment
let asst: Who, staff: Who, pa: Who

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-nis', firestore: { host: '127.0.0.1', port: 8080 } })
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db: Firestore = ctx.firestore() as unknown as Firestore
    const users: [string, string][] = [['dg1', 'dg'], ['ddg1', 'ddg'], ['asst', 'assistant'], ['staff', 'staff'], ['pa', 'assistant']]
    for (const [uid, rank] of users) await setDoc(doc(db, 'users', uid), { name: uid.toUpperCase(), rank, dept: 'adm', active: true })
    const slot = { start: at(TUE, '09:00'), end: at(TUE, '10:00') }
    await setDoc(doc(db, 'bookings', 'sec1'), { title: null, secret: true, format: 'room', status: 'approved', people: ['dg1', 'asst'], slots: [slot], start: Timestamp.fromMillis(slot.start) })
    await setDoc(doc(db, 'bookingDetails', 'sec1'), { title: 'ប្រជុំសម្ងាត់', secret: true, people: ['dg1', 'asst'] })
  })
  asst = await as('asst', { rank: 'assistant', dept: 'adm', perms: { can_book_on_behalf: true } })
  staff = await as('staff', { rank: 'staff', dept: 'adm' })
  pa = await as('pa', { rank: 'assistant', dept: 'adm', perms: { can_view_private: true } })
  const base = { date: TUE, start: '14:00', end: '15:00', place: '' }
  await asst.save({ ...base, owner: 'dg1', kind: 'EX', privacy: 'pub', title: 'ក្រសួងផែនការ' })
  await asst.save({ ...base, owner: 'ddg1', kind: 'PB', privacy: 'sec', title: 'ណាត់ពេទ្យ' })
}, 60000)
afterAll(async () => {
  await Promise.all(apps.map((a) => deleteApp(a)))
  await env.cleanup()
})

const tuesday = (rows: Awaited<ReturnType<typeof weekAs>>, id: string) => rows.find((r) => r.leader.id === id)!.cells[1].map((c) => c.title)

describe("leaders' calendar", () => {
  it('staff see every busy time, but confidential ones only as Busy', async () => {
    const rows = await weekAs(staff, MON)
    expect(rows.map((r) => r.leader.id)).toEqual(['dg1', 'ddg1'])
    expect(tuesday(rows, 'dg1')).toEqual([null, 'ក្រសួងផែនការ'])
    expect(tuesday(rows, 'ddg1')).toEqual([null])
  })
  it('can_view_private reads confidential entries; people on a confidential meeting read its title', async () => {
    expect(tuesday(await weekAs(pa, MON), 'ddg1')).toEqual(['ណាត់ពេទ្យ'])
    expect(tuesday(await weekAs(asst, MON), 'dg1')).toEqual(['ប្រជុំសម្ងាត់', 'ក្រសួងផែនការ'])
  })
})
