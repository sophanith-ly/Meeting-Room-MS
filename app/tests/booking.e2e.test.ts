import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, signInWithCustomToken } from 'firebase/auth'
import { connectFirestoreEmulator, doc, getDoc, getFirestore, setDoc, collection, getDocs, query, where } from 'firebase/firestore'
import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'firebase/functions'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

// Each person gets their own app, signed in with an unsigned custom token (accepted by the Auth emulator).
const apps: FirebaseApp[] = []
async function as(uid: string, claims: Record<string, unknown>) {
  const app = initializeApp({ projectId: 'demo-nis', apiKey: 'demo-key' }, 'b-' + uid)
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
  return { db, save: call('saveBooking'), decide: call('decideBooking'), cancel: call('cancelBooking'), take: call('decideTake'), offboard: call('offboardStaff') }
}
async function reason(p: Promise<unknown>): Promise<string> {
  try {
    await p
    return 'no error'
  } catch (e) {
    return String((e as { details?: { reason?: string } }).details?.reason ?? (e as Error).message)
  }
}
const details = async (p: Promise<unknown>) => p.then(() => ({}), (e) => (e as { details: Record<string, unknown> }).details)

// A working day well inside the booking horizon.
const day = (plus: number) => new Date(Date.now() + 7 * 3600e3 + plus * 86400e3).toISOString().slice(0, 10)
const D = day(10)
const HOL = day(11)
const meet = (o: object = {}) => ({ title: 'ពិនិត្យផែនការ', date: D, start: '09:00', end: '10:00', headcount: 10, format: 'room', roomId: 'angkor', ...o })

let env: RulesTestEnvironment
let head: Awaited<ReturnType<typeof as>>, head2: Awaited<ReturnType<typeof as>>, staff: Awaited<ReturnType<typeof as>>
let approver: Awaited<ReturnType<typeof as>>, dg: Awaited<ReturnType<typeof as>>, ddg: Awaited<ReturnType<typeof as>>, admin: Awaited<ReturnType<typeof as>>

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-nis', firestore: { host: '127.0.0.1', port: 8080 } })
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore()
    const users: [string, string, string][] = [['head', 'head', 'សុខា'], ['head2', 'head', 'ចាន់ធី'], ['staff', 'staff', 'ដារ៉ា'], ['approver', 'staff', 'រតនា'], ['dg', 'dg', 'អគ្គនាយក'], ['ddg', 'ddg', 'វិចិត្រ'], ['admin', 'head', 'Admin']]
    for (const [id, rank, name] of users) await setDoc(doc(db, 'users', id), { name, rank, active: true })
    await setDoc(doc(db, 'rooms/angkor'), { name: 'អង្គរ', floor: '3', seats: 20, equipment: [], mapUrl: '', bookRule: 'all', active: true })
    await setDoc(doc(db, 'rooms/bayon'), { name: 'បាយ័ន', floor: '2', seats: 24, equipment: [], mapUrl: '', bookRule: 'all', active: true })
    await setDoc(doc(db, 'rooms/vip'), { name: 'VIP', floor: '4', seats: 12, equipment: [], mapUrl: '', bookRule: 'dg', active: true })
    await setDoc(doc(db, 'equipment/proj'), { name: 'ម៉ាស៊ីនបញ្ចាំង', total: 1, repair: 0 })
    await setDoc(doc(db, 'holidays', HOL), { date: HOL, year: Number(HOL.slice(0, 4)), name: 'ថ្ងៃបុណ្យ' })
  })
  ;[head, head2, staff, approver, dg, ddg, admin] = await Promise.all([
    as('head', { rank: 'head' }), as('head2', { rank: 'head' }), as('staff', { rank: 'staff' }),
    as('approver', { rank: 'staff', perms: { can_approve: true } }), as('dg', { rank: 'dg' }), as('ddg', { rank: 'ddg' }),
    as('admin', { rank: 'head', admin: true, perms: { can_approve: true } }),
  ])
})
afterAll(async () => {
  await Promise.all(apps.map((a) => deleteApp(a)))
  await env.cleanup()
})

describe('booking a room', () => {
  let first = ''
  it('of two people booking the same slot at once, only one succeeds', async () => {
    const r = await Promise.allSettled([head.save(meet()), head2.save(meet({ title: 'ផ្សេង' }))])
    expect(r.filter((x) => x.status === 'fulfilled')).toHaveLength(1)
    const lost = r.find((x) => x.status === 'rejected') as PromiseRejectedResult
    expect(lost.reason.details.reason).toBe('slot-taken')
    first = ((r.find((x) => x.status === 'fulfilled') as PromiseFulfilledResult<Record<string, unknown>>).value.id) as string
    const b = await getDoc(doc(head.db, 'bookings', first))
    expect(b.get('status')).toBe('pending')
  })
  it('keeps the 15 minute gap, and allows the next slot after it', async () => {
    expect(await reason(head.save(meet({ start: '10:10', end: '11:00' })))).toBe('slot-taken')
    expect(await head.save(meet({ start: '10:15', end: '11:00', roomId: 'angkor', title: 'បន្ទាប់' }))).toMatchObject({ status: 'pending' })
  })
  it('books on holidays, but refuses staff without the right, and rooms kept for the Director General', async () => {
    expect((await head.save(meet({ date: HOL, start: '08:00', end: '09:00' }))).id).toBeTruthy()
    expect(await reason(staff.save(meet({ start: '14:00', end: '15:00' })))).toBe('no-book')
    expect(await reason(head.save(meet({ roomId: 'vip', start: '14:00', end: '15:00' })))).toBe('room-rule')
  })
  it('lets online meetings through with no approval and no room', async () => {
    const r = await head.save(meet({ format: 'online', link: 'https://zoom.us/j/1' }))
    expect(r.status).toBe('approved')
  })
  it('cannot borrow more portable equipment than is free', async () => {
    await head.save(meet({ roomId: 'bayon', start: '13:00', end: '14:00', portable: { proj: 1 } }))
    expect(await reason(head2.save(meet({ roomId: 'angkor', start: '13:30', end: '14:30', portable: { proj: 1 } })))).toBe('portable-short')
  })

  it('approvers cannot approve their own booking, others can', async () => {
    const mine = await approver.save(meet({ roomId: 'bayon', start: '15:00', end: '16:00', onBehalfOf: null })).catch(() => null)
    expect(mine).toBeNull() // staff rank without can_book cannot book at all
    const r = await admin.save(meet({ roomId: 'bayon', start: '16:00', end: '17:00' }))
    expect(await reason(admin.decide({ id: r.id, approve: true }))).toBe('own')
    expect(await reason(staff.decide({ id: first, approve: true }))).toBe('not-approver')
    expect(await reason(approver.decide({ id: first, approve: false }))).toBe('reason-missing')
    expect(await approver.decide({ id: first, approve: true })).toEqual({ status: 'approved' })
    const owner = (await getDoc(doc(head.db, 'bookings', first))).get('bookedBy') as string
    const who = owner === 'head' ? head : head2
    const n = await getDocs(query(collection(who.db, 'notifications'), where('uid', '==', owner)))
    expect(n.docs.map((d) => d.get('kind'))).toContain('approved')
  })

  it('a confidential title never reaches the approver', async () => {
    const r = await head.save(meet({ title: 'រឿងសម្ងាត់', secret: true, roomId: 'bayon', start: '08:00', end: '08:45' }))
    const b = await getDoc(doc(approver.db, 'bookings', r.id as string))
    expect(b.get('title')).toBeNull()
    expect(b.get('secret')).toBe(true)
    await expect(getDoc(doc(approver.db, 'bookingDetails', r.id as string))).rejects.toThrow()
    await expect(getDoc(doc(admin.db, 'bookingDetails', r.id as string))).rejects.toThrow()
    expect((await getDoc(doc(head.db, 'bookingDetails', r.id as string))).get('title')).toBe('រឿងសម្ងាត់')
  })
})

describe('taking a room', () => {
  it('a lower or equal rank cannot take; the clash says how it could be taken', async () => {
    expect(await details(head2.save(meet({ takeOver: true })))).toMatchObject({ reason: 'slot-taken', take: 'no' })
    expect(await details(ddg.save(meet()))).toMatchObject({ reason: 'slot-taken', take: 'admin' })
  })
  it('the Director General takes it at once; the earlier booker is told, with free rooms', async () => {
    const day2 = meet({ date: day(12), start: '09:00', end: '10:00' })
    const early = await head.save(day2)
    const r = await dg.save({ ...day2, title: 'ប្រជុំថ្នាក់ដឹកនាំ', takeOver: true })
    expect(r.status).toBe('approved')
    expect((await getDoc(doc(head.db, 'bookings', early.id as string))).get('status')).toBe('taken')
    const n = await getDocs(query(collection(head.db, 'notifications'), where('uid', '==', 'head')))
    const taken = n.docs.find((d) => d.get('kind') === 'room-taken' && d.get('bookingId') === early.id)!
    expect(taken.get('data.freeRooms').map((x: { id: string }) => x.id)).toEqual(['bayon'])
  })
  it('a Deputy DG asks, and the Admin confirms', async () => {
    const day3 = meet({ date: day(13), start: '09:00', end: '10:00' })
    const early = await head.save(day3)
    const r = await ddg.save({ ...day3, takeOver: true })
    expect(r.status).toBe('take-pending')
    expect((await getDoc(doc(head.db, 'bookings', early.id as string))).get('status')).toBe('pending')
    expect(await reason(approver.take({ id: r.id, approve: true }))).toBe('not-admin')
    expect(await admin.take({ id: r.id, approve: true })).toEqual({ status: 'approved' })
    expect((await getDoc(doc(head.db, 'bookings', early.id as string))).get('status')).toBe('taken')
  })
})

describe('cancelling', () => {
  it('frees the slot; only people on the booking or Admin can cancel', async () => {
    const slot = meet({ date: day(14), roomId: 'bayon' })
    const r = await head.save(slot)
    expect(await reason(head2.cancel({ id: r.id }))).toBe('not-yours')
    expect(await head.cancel({ id: r.id })).toEqual({ status: 'cancelled' })
    expect(await head2.save(slot)).toMatchObject({ status: 'pending' })
  })
})

describe('staff who leave', () => {
  it('Admin moves their upcoming bookings, then the account is switched off, not deleted', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users/leaver'), { name: 'ស៊ីណាត', rank: 'head', active: true })
      // ECO still has the single field of older data; SOC has the list of up to three deputies.
      await setDoc(doc(ctx.firestore(), 'departments/ECO'), { code: 'ECO', nameKm: 'ស្ថិតិសេដ្ឋកិច្ច', ddgStaffId: 'leaver' })
      await setDoc(doc(ctx.firestore(), 'departments/SOC'), { code: 'SOC', nameKm: 'ស្ថិតិសង្គម', ddgStaffIds: ['other', 'leaver'] })
      await setDoc(doc(ctx.firestore(), 'actings/l1'), { uid: 'leaver', as: 'dg', from: day(1), to: day(30) })
    })
    const leaver = await as('leaver', { rank: 'head' })
    const r = await leaver.save(meet({ date: day(15), roomId: 'bayon', title: 'ផែនការឆ្នាំ' }))
    expect(await reason(head.offboard({ uid: 'leaver', bookingsTo: 'head2' }))).toBe('not-admin')
    expect(await reason(admin.offboard({ uid: 'admin' }))).toBe('self')
    expect(await reason(admin.offboard({ uid: 'leaver', bookingsTo: 'leaver' }))).toBe('same-person')
    expect(await admin.offboard({ uid: 'leaver', bookingsTo: 'head2', ddgTo: 'ddg' })).toEqual({ moved: 1, cancelled: 0, acting: 1, departments: 2, invites: 0 })

    const b = await getDoc(doc(head2.db, 'bookings', r.id as string))
    expect(b.data()).toMatchObject({ bookedBy: 'head2', bookedByName: 'ចាន់ធី', people: ['head2'], status: 'pending', movedFrom: 'leaver' })
    expect((await getDoc(doc(head2.db, 'bookingDetails', r.id as string))).get('title')).toBe('ផែនការឆ្នាំ')
    const u = await getDoc(doc(head2.db, 'users/leaver'))
    expect(u.get('active')).toBe(false)
    expect(u.get('name')).toBe('ស៊ីណាត')
    const eco = await getDoc(doc(head2.db, 'departments/ECO'))
    expect(eco.get('ddgStaffIds')).toEqual(['ddg'])
    expect(eco.get('ddgStaffId')).toBeUndefined()
    expect((await getDoc(doc(head2.db, 'departments/SOC'))).get('ddgStaffIds')).toEqual(['other', 'ddg'])
    expect((await getDoc(doc(head2.db, 'actings/l1'))).get('active')).toBe(false)
    const n = await getDocs(query(collection(head2.db, 'notifications'), where('uid', '==', 'head2')))
    expect(n.docs.map((d) => d.get('kind'))).toContain('booking-moved')
  })
})
