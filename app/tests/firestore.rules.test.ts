import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, describe, it } from 'vitest'

let env: RulesTestEnvironment

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-nis',
    firestore: { rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8'), host: '127.0.0.1', port: 8080 },
  })
})
afterAll(() => env.cleanup())

describe('M1 rules', () => {
  it('signed-out users cannot read rooms', async () => {
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'rooms/mekong')))
  })
  it('staff can read rooms but not edit them', async () => {
    const db = env.authenticatedContext('staff1').firestore()
    await assertSucceeds(getDoc(doc(db, 'rooms/mekong')))
    await assertFails(setDoc(doc(db, 'rooms/mekong'), { name: 'x' }))
  })
  it('Admin can edit rooms', async () => {
    const db = env.authenticatedContext('admin1', { admin: true }).firestore()
    await assertSucceeds(setDoc(doc(db, 'rooms/mekong'), { name: 'មេគង្គ', floor: 1, seats: 20 }))
  })
  it('nobody can write the audit log from the app', async () => {
    const db = env.authenticatedContext('admin1', { admin: true }).firestore()
    await assertFails(setDoc(doc(db, 'auditLog/a1'), { action: 'x' }))
  })
  it('unlisted collections are denied', async () => {
    const db = env.authenticatedContext('admin1', { admin: true }).firestore()
    await assertFails(getDoc(doc(db, 'bookings/b1')))
  })
})
