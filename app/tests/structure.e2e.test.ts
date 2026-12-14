// Users page → Structure (saveDept, removeDept, fillStructure), against the emulators.
import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, signInWithCustomToken, signOut } from 'firebase/auth'
import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'firebase/functions'
import { collection, doc, getDoc, getDocs, setDoc } from 'firebase/firestore'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

let env: RulesTestEnvironment
const app = initializeApp({ projectId: 'demo-nis', apiKey: 'demo-key' }, 'structure-e2e')
const functions = getFunctions(app, 'asia-southeast1')
connectFunctionsEmulator(functions, '127.0.0.1', 5001)
const auth = getAuth(app)
connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
const fill = httpsCallable(functions, 'fillStructure')
const save = httpsCallable(functions, 'saveDept')
const remove = httpsCallable(functions, 'removeDept')
const update = httpsCallable(functions, 'updateStaff')
type Db = ReturnType<ReturnType<RulesTestEnvironment['unauthenticatedContext']>['firestore']>
const admin = <T>(fn: (db: Db) => Promise<T>) => new Promise<T>((resolve, reject) => env.withSecurityRulesDisabled((ctx) => fn(ctx.firestore()).then(resolve, reject)))
async function as(uid: string, claims: Record<string, unknown> = {}) {
  await signOut(auth)
  const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url')
  const now = Math.floor(Date.now() / 1000)
  await signInWithCustomToken(auth, `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ iss: 'x', sub: 'x', aud: 'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit', iat: now, exp: now + 3600, uid, claims: { perms: {}, acting: [], ...claims } })}.`)
}
const get = (path: string) => admin(async (db) => (await getDoc(doc(db, path))).data())
const details = (e: unknown) => (e as { details?: Record<string, unknown> }).details ?? {}

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-nis', firestore: { host: '127.0.0.1', port: 8080 } })
  await env.clearFirestore()
  await admin(async (db) => {
    await setDoc(doc(db, 'departments/ICT'), { code: 'ICT', nameKm: 'នាយកដ្ឋានព័ត៌មានវិទ្យា' })
    await setDoc(doc(db, 'users/s-admin'), { name: 'Admin', rank: 'dg', dept: 'ICT', phone: '+85512000010', admin: true })
    await setDoc(doc(db, 'users/s-a'), { name: 'សុខា', rank: 'staff', dept: 'ICT', office: 'ការិយាល័យចាស់', phone: '+85512000011' })
  })
})
afterAll(() => env.cleanup())

describe('Structure (Users page)', () => {
  it('fills the 2025 prakas once, keeping the department already there', async () => {
    await as('s-admin', { admin: true })
    expect((await fill({})).data).toEqual({ depts: 7, offices: 33 })
    expect((await fill({})).data).toEqual({ depts: 0, offices: 0 })
    const all = await admin(async (db) => (await getDocs(collection(db, 'departments'))).docs.map((d) => d.id).sort())
    expect(all).toEqual(['ADM', 'ECO', 'ICT', 'NAC', 'POL', 'POP', 'SOC', 'SUB'])
    expect(await get('departments/ICT')).toMatchObject({ nameKm: 'នាយកដ្ឋានព័ត៌មានវិទ្យា', order: 6 })
  })
  it('a person picks an office from the list; an office not in the list is refused', async () => {
    await as('s-admin', { admin: true })
    const base = { name: 'សុខា', rank: 'staff', dept: 'ICT', phone: '012 000 011' }
    await expect(update({ id: 's-a', ...base, office: 'អ្វីផ្សេង' })).rejects.toSatisfy((e) => (details(e).issues as { code: string }[])[0].code === 'office-bad')
    await update({ id: 's-a', ...base, office: 'ការិយាល័យគ្រប់គ្រងទិន្នន័យ' })
    expect((await get('users/s-a'))?.office).toBe('ការិយាល័យគ្រប់គ្រងទិន្នន័យ')
  })
  it('renaming an office moves its people; removing it while they are there is refused', async () => {
    await as('s-admin', { admin: true })
    const d = (await get('departments/ICT')) as { nameKm: string; offices: { nameKm: string; nameEn: string }[] }
    const offices = d.offices.map((o) => ({ ...o, was: o.nameKm }))
    const renamed = offices.map((o) => (o.nameKm === 'ការិយាល័យគ្រប់គ្រងទិន្នន័យ' ? { ...o, nameKm: 'ការិយាល័យទិន្នន័យ' } : o))
    expect((await save({ code: 'ICT', nameKm: d.nameKm, nameEn: '', offices: renamed })).data).toEqual({ code: 'ICT', moved: 1 })
    expect((await get('users/s-a'))?.office).toBe('ការិយាល័យទិន្នន័យ')
    await expect(save({ code: 'ICT', nameKm: d.nameKm, nameEn: '', offices: renamed.filter((o) => o.nameKm !== 'ការិយាល័យទិន្នន័យ') }))
      .rejects.toSatisfy((e) => (details(e).issues as { code: string }[])[0].code === 'office-in-use')
  })
  it('a new department can be added and removed while empty; one with people cannot be removed', async () => {
    await as('s-admin', { admin: true })
    await save({ isNew: true, code: 'tst', nameKm: 'នាយកដ្ឋានសាកល្បង', nameEn: '', offices: [{ nameKm: 'ការិយាល័យក' }] })
    expect(await get('departments/TST')).toMatchObject({ code: 'TST', order: 9, offices: [{ nameKm: 'ការិយាល័យក', nameEn: '' }] })
    await remove({ code: 'TST' })
    expect(await get('departments/TST')).toBeUndefined()
    await expect(remove({ code: 'ICT' })).rejects.toSatisfy((e) => details(e).reason === 'dept-in-use' && details(e).n === 2)
  })
  it('only Admin may change the structure', async () => {
    await as('s-a')
    await expect(fill({})).rejects.toSatisfy((e) => details(e).reason === 'not-admin')
    await expect(save({ isNew: true, code: 'X', nameKm: 'x', offices: [] })).rejects.toSatisfy((e) => details(e).reason === 'not-admin')
  })
})
