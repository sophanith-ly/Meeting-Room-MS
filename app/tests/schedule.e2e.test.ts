import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, signInWithCustomToken } from 'firebase/auth'
import { collection, connectFirestoreEmulator, doc, getDoc, getDocs, getFirestore, query, setDoc, updateDoc, where, type Firestore } from 'firebase/firestore'
import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'firebase/functions'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

// My schedule end to end (issue #9): log an entry, an assistant logs for a leader, privacy decides who reads it,
// and a deleted entry can be restored for 30 days.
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
  return { uid, db, save: call('saveEntry'), del: call('deleteEntry'), restore: call('restoreEntry') }
}
type Who = Awaited<ReturnType<typeof as>>
const why = (p: Promise<unknown>) => p.then(() => 'no error', (e) => String((e as { details?: { reason?: string } }).details?.reason ?? (e as Error).message))
const canRead = (w: Who, path: string) => getDoc(doc(w.db, path)).then(() => true, () => false)

const D = new Date(Date.now() + 7 * 3600e3 + 5 * 86400e3).toISOString().slice(0, 10)
const entry = { kind: 'EX', privacy: 'pub', date: D, start: '14:00', end: '16:00', title: 'សិក្ខាសាលា ក្រសួងផែនការ', place: 'ក្រសួងផែនការ សាល B' }
let env: RulesTestEnvironment
let staff: Who, asst: Who, dg: Who, ddg: Who, eco: Who, other: Who

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-nis', firestore: { host: '127.0.0.1', port: 8080 } })
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db: Firestore = ctx.firestore() as unknown as Firestore
    const users: [string, string, string | null][] = [['staff', 'staff', 'adm'], ['asst', 'assistant', 'adm'], ['dg1', 'dg', null], ['ddg1', 'ddg', null], ['eco1', 'staff', 'eco'], ['soc1', 'staff', 'soc']]
    for (const [uid, rank, dept] of users) await setDoc(doc(db, 'users', uid), { name: uid.toUpperCase(), rank, dept, active: true })
    await setDoc(doc(db, 'departments', 'eco'), { code: 'eco', nameKm: 'ស្ថិតិសេដ្ឋកិច្ច', ddgStaffIds: ['ddg1'] })
    await setDoc(doc(db, 'departments', 'soc'), { code: 'soc', nameKm: 'ស្ថិតិសង្គម', ddgStaffId: 'ddg2' })
  })
  staff = await as('staff', { rank: 'staff', dept: 'adm' })
  asst = await as('asst', { rank: 'assistant', dept: 'adm', perms: { can_book_on_behalf: true } })
  dg = await as('dg1', { rank: 'dg', dept: null })
  ddg = await as('ddg1', { rank: 'ddg', dept: null })
  eco = await as('eco1', { rank: 'staff', dept: 'eco' })
  other = await as('soc1', { rank: 'staff', dept: 'soc' })
}, 60000)
afterAll(async () => {
  await Promise.all(apps.map((a) => deleteApp(a)))
  await env.cleanup()
})

describe('my schedule', () => {
  it('refuses a bad entry with the reason the form shows', async () => {
    expect(await why(staff.save({ ...entry, title: '' }))).toBe('title-missing')
    expect(await why(staff.save({ ...entry, end: '13:00' }))).toBe('end-before-start')
    expect(await why(staff.save({ ...entry, privacy: 'dept' }))).toBe('depts-missing')
  })

  it('anyone logs for themselves: busy time for all, public details for all', async () => {
    const { id } = await staff.save(entry)
    const busy = await getDoc(doc(other.db, 'entries', id as string))
    expect(busy.get('owner')).toBe('staff')
    expect(busy.get('title')).toBeUndefined() // the busy doc never carries the topic
    expect((await getDoc(doc(other.db, 'entryDetails', id as string))).get('title')).toBe(entry.title)
  })

  it('only someone allowed to act for others logs for a leader, and the leader is told', async () => {
    expect(await why(staff.save({ ...entry, owner: 'dg1' }))).toBe('not-yours')
    const { id } = await asst.save({ ...entry, owner: 'dg1', privacy: 'dept', depts: ['eco'], title: 'ជួបពិភាក្សាជាមួយ UNFPA' })
    const d = await getDoc(doc(dg.db, 'entryDetails', id as string))
    expect(d.get('createdByName')).toBe('ASST')
    expect(d.get('readers')).toEqual(['dg1', 'asst', 'ddg1'])
    const notes = await getDocs(query(collection(dg.db, 'notifications'), where('uid', '==', 'dg1')))
    expect(notes.docs.map((n) => [n.get('kind'), n.get('data.title'), n.get('data.by')])).toContainEqual(['entry-logged', 'ជួបពិភាក្សាជាមួយ UNFPA', 'ASST'])
    // Department-only: the chosen department and the Deputy DG over it read it; another department sees only Busy.
    expect(await canRead(eco, `entryDetails/${id}`)).toBe(true)
    expect(await canRead(ddg, `entryDetails/${id}`)).toBe(true)
    expect(await canRead(other, `entryDetails/${id}`)).toBe(false)
    expect(await canRead(other, `entries/${id}`)).toBe(true)
  })

  it('a confidential entry logged for a leader never puts its topic in the message', async () => {
    const { id } = await asst.save({ ...entry, owner: 'dg1', privacy: 'sec', title: 'ណាត់ជួបពេទ្យ' })
    const notes = await getDocs(query(collection(dg.db, 'notifications'), where('uid', '==', 'dg1'), where('entryId', '==', id)))
    expect(notes.docs[0].get('data.title')).toBeNull()
    expect(await canRead(ddg, `entryDetails/${id}`)).toBe(false)
  })

  it('only the owner, whoever logged it or an Admin may change it', async () => {
    const { id } = await asst.save({ ...entry, owner: 'dg1' })
    expect(await why(staff.save({ ...entry, id, title: 'x' }))).toBe('not-yours')
    expect(await why(staff.del({ id }))).toBe('not-yours')
    await dg.save({ ...entry, id, title: 'កែដោយអគ្គនាយក' })
    expect((await getDoc(doc(asst.db, 'entryDetails', id as string))).get('title')).toBe('កែដោយអគ្គនាយក')
  })

  it('delete is soft: it leaves everyone else at once and can be restored for 30 days', async () => {
    const { id } = await asst.save({ ...entry, owner: 'dg1', title: 'ប្រជុំត្រៀម' })
    await asst.del({ id })
    expect(await canRead(other, `entries/${id}`)).toBe(false)
    expect(await canRead(dg, `entries/${id}`)).toBe(true)
    const d = await getDoc(doc(dg.db, 'entryDetails', id as string))
    expect([d.get('deleted'), d.get('deletedBy'), d.get('deletedByName')]).toEqual([true, 'asst', 'ASST'])
    expect(await why(asst.save({ ...entry, id }))).toBe('entry-deleted')
    await dg.restore({ id })
    expect(await canRead(other, `entries/${id}`)).toBe(true)
    // After 30 days it can no longer be restored.
    await asst.del({ id })
    await env.withSecurityRulesDisabled((ctx) => updateDoc(doc(ctx.firestore(), 'entries', id as string), { deletedAt: Date.now() - 31 * 86400e3 }))
    expect(await why(dg.restore({ id }))).toBe('too-late')
    let log: string[] = []
    await env.withSecurityRulesDisabled(async (ctx) => {
      log = (await getDocs(query(collection(ctx.firestore(), 'auditLog'), where('entryId', '==', id)))).docs.map((x) => x.get('action'))
    })
    expect(log).toEqual(expect.arrayContaining(['entry-create', 'entry-delete', 'entry-restore']))
  })
})
