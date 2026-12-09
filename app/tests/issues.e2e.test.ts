import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, signInWithCustomToken } from 'firebase/auth'
import { collection, connectFirestoreEmulator, doc, getDoc, getDocs, getFirestore, query, setDoc, where, type Firestore } from 'firebase/firestore'
import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'firebase/functions'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

// Room problems end to end (issue #11): staff report, Admins are told, the Admin sends it to maintenance
// (needs the Telegram chat set), blocks or fixes it, and the reporter is told when it is fixed.
const apps: FirebaseApp[] = []
async function as(uid: string, claims: Record<string, unknown>) {
  const app = initializeApp({ projectId: 'demo-nis', apiKey: 'demo-key' }, 'ri-' + uid)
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
  return { uid, db, report: call('reportIssue'), update: call('updateIssue') }
}
type Who = Awaited<ReturnType<typeof as>>
const why = (p: Promise<unknown>) => p.then(() => 'no error', (e) => String((e as { details?: { reason?: string } }).details?.reason ?? (e as Error).message))
const notes = (w: Who) => getDocs(query(collection(w.db, 'notifications'), where('uid', '==', w.uid))).then((s) => s.docs.map((d) => [d.get('kind'), d.get('data.room')]))

let env: RulesTestEnvironment
let staff: Who, admin: Who, other: Who

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-nis', firestore: { host: '127.0.0.1', port: 8080 } })
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db: Firestore = ctx.firestore() as unknown as Firestore
    await setDoc(doc(db, 'users/staff'), { name: 'សុខា', rank: 'staff', active: true })
    await setDoc(doc(db, 'users/other'), { name: 'ដារ៉ា', rank: 'staff', active: true })
    await setDoc(doc(db, 'users/admin1'), { name: 'Admin', rank: 'staff', active: true, admin: true })
    await setDoc(doc(db, 'rooms/bayon'), { name: 'បាយ័ន', floor: '2', seats: 20, active: true })
  })
  staff = await as('staff', { rank: 'staff' })
  other = await as('other', { rank: 'staff' })
  admin = await as('admin1', { rank: 'staff', admin: true })
}, 60000)
afterAll(async () => {
  await Promise.all(apps.map((a) => deleteApp(a)))
  await env.cleanup()
})

describe('room problems', () => {
  let id = ''
  it('refuses a report without a room or, for "other", without a note', async () => {
    expect(await why(staff.report({ kind: 'ac' }))).toBe('room-missing')
    expect(await why(staff.report({ roomId: 'bayon', kind: 'other' }))).toBe('note-missing')
    expect(await why(staff.report({ roomId: 'nope', kind: 'ac' }))).toBe('room-missing')
  })

  it('staff report; the Admin is told and sees it, other staff do not', async () => {
    id = String((await staff.report({ roomId: 'bayon', kind: 'ac', note: 'មិនត្រជាក់', photo: 'roomIssues/other/x.jpg' })).id)
    const s = await getDoc(doc(staff.db, 'roomIssues', id))
    expect([s.get('state'), s.get('roomName'), s.get('byName'), s.get('photo')]).toEqual(['new', 'បាយ័ន', 'សុខា', null]) // someone else's photo is dropped
    expect(await notes(admin)).toContainEqual(['issue-new', 'បាយ័ន'])
    expect(await getDoc(doc(other.db, 'roomIssues', id)).then(() => 'read', () => 'denied')).toBe('denied')
  })

  it('only an Admin acts, and sending needs the maintenance Telegram chat', async () => {
    expect(await why(staff.update({ id, action: 'fixed' }))).toBe('not-admin')
    expect(await why(admin.update({ id, action: 'sent' }))).toBe('no-maint-chat')
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), 'settings/maintenance'), { telegramChatId: '-1001234567890' }))
    await admin.update({ id, action: 'sent' })
    expect((await getDoc(doc(admin.db, 'roomIssues', id))).get('state')).toBe('sent')
    expect(await why(admin.update({ id, action: 'sent' }))).toBe('issue-closed')
  })

  it('fixed: the reporter is told, and the report is closed', async () => {
    await admin.update({ id, action: 'blocked' })
    await admin.update({ id, action: 'fixed' })
    expect((await getDoc(doc(staff.db, 'roomIssues', id))).get('state')).toBe('fixed')
    expect(await notes(staff)).toContainEqual(['issue-fixed', 'បាយ័ន'])
    expect(await why(admin.update({ id, action: 'blocked' }))).toBe('issue-closed')
    let log: string[] = []
    await env.withSecurityRulesDisabled(async (ctx) => {
      log = (await getDocs(query(collection(ctx.firestore(), 'auditLog'), where('issueId', '==', id)))).docs.map((x) => x.get('action'))
    })
    expect(log).toEqual(expect.arrayContaining(['issue-report', 'issue-sent', 'issue-blocked', 'issue-fixed']))
  })
})
