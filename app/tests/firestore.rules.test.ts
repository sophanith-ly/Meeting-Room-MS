import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { deleteDoc, doc, getDoc, setDoc } from 'firebase/firestore'
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, describe, it } from 'vitest'

let env: RulesTestEnvironment
const room = { name: 'មេគង្គ', floor: '1', seats: 40, equipment: ['stage'], mapUrl: 'https://maps.app.goo.gl/abc', bookRule: 'all', active: true }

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
    await assertSucceeds(setDoc(doc(db, 'rooms/mekong'), room))
    await assertSucceeds(deleteDoc(doc(db, 'rooms/mekong')))
  })
  it('rooms with bad fields are refused', async () => {
    const db = env.authenticatedContext('admin1', { admin: true }).firestore()
    await assertFails(setDoc(doc(db, 'rooms/r1'), { ...room, name: '' }))
    await assertFails(setDoc(doc(db, 'rooms/r1'), { ...room, seats: 0 }))
    await assertFails(setDoc(doc(db, 'rooms/r1'), { ...room, seats: 12.5 }))
    await assertFails(setDoc(doc(db, 'rooms/r1'), { ...room, mapUrl: 'javascript:alert(1)' }))
    await assertFails(setDoc(doc(db, 'rooms/r1'), { ...room, bookRule: 'anyone' }))
  })
  it('holidays: Admin writes one doc per day, staff cannot', async () => {
    const admin = env.authenticatedContext('admin1', { admin: true }).firestore()
    const staff = env.authenticatedContext('staff1').firestore()
    const h = { date: '2027-04-14', year: 2027, name: 'ពិធីបុណ្យចូលឆ្នាំខ្មែរ' }
    await assertSucceeds(setDoc(doc(admin, 'holidays/2027-04-14'), h))
    await assertFails(setDoc(doc(admin, 'holidays/2027-04-15'), h))
    await assertFails(setDoc(doc(admin, 'holidays/2027-04-14'), { ...h, year: 2026 }))
    await assertFails(setDoc(doc(staff, 'holidays/2027-04-14'), h))
    await assertSucceeds(getDoc(doc(staff, 'holidays/2027-04-14')))
  })
  it('booking settings must be whole numbers and a valid time', async () => {
    const db = env.authenticatedContext('admin1', { admin: true }).firestore()
    const ok = { bufferMin: 15, horizonDays: 90, maxHours: 9, approvalReminderHours: 4, urgentHours: 24, lateMin: 10, noShowMin: 15, noShowLimit: 3, noShowPenaltyDays: 30, backupDays: 30, dailySummary: '06:00' }
    await assertSucceeds(setDoc(doc(db, 'settings/booking'), ok))
    await assertFails(setDoc(doc(db, 'settings/booking'), { ...ok, bufferMin: '15' }))
    await assertFails(setDoc(doc(db, 'settings/booking'), { ...ok, dailySummary: '25:00' }))
    await assertFails(setDoc(doc(env.authenticatedContext('staff1').firestore(), 'settings/booking'), ok))
  })
  it('an Admin cannot demote or switch off themselves, but can change others', async () => {
    const db = env.authenticatedContext('admin1', { admin: true }).firestore()
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users/admin1'), { name: 'A', admin: true })
      await setDoc(doc(ctx.firestore(), 'users/u2'), { name: 'B', admin: true })
    })
    await assertFails(setDoc(doc(db, 'users/admin1'), { name: 'A', admin: false }))
    await assertFails(setDoc(doc(db, 'users/admin1'), { name: 'A', admin: true, active: false }))
    await assertSucceeds(setDoc(doc(db, 'users/admin1'), { name: 'A2', admin: true }))
    await assertSucceeds(setDoc(doc(db, 'users/u2'), { name: 'B', admin: false }))
    await assertFails(setDoc(doc(env.authenticatedContext('u2').firestore(), 'users/u2'), { name: 'B', admin: true }))
  })
  it('actings: Admin only, known person, leader rank, dates in order', async () => {
    const db = env.authenticatedContext('admin1', { admin: true }).firestore()
    const a = { uid: 'u2', as: 'dg', from: '2026-12-14', to: '2026-12-18', reason: 'បេសកកម្ម' }
    await assertSucceeds(setDoc(doc(db, 'actings/a1'), a))
    await assertFails(setDoc(doc(db, 'actings/a2'), { ...a, uid: 'nobody' }))
    await assertFails(setDoc(doc(db, 'actings/a2'), { ...a, as: 'staff' }))
    await assertFails(setDoc(doc(db, 'actings/a2'), { ...a, to: '2026-12-13' }))
    await assertFails(setDoc(doc(env.authenticatedContext('u2').firestore(), 'actings/a3'), a))
    await assertSucceeds(getDoc(doc(env.authenticatedContext('u2').firestore(), 'actings/a1')))
  })
  it('claimsSync is readable only by its owner', async () => {
    await assertSucceeds(getDoc(doc(env.authenticatedContext('u2').firestore(), 'claimsSync/u2')))
    await assertFails(getDoc(doc(env.authenticatedContext('u3').firestore(), 'claimsSync/u2')))
  })
  it('bookings are read-only for Admin until M2', async () => {
    await assertSucceeds(getDoc(doc(env.authenticatedContext('admin1', { admin: true }).firestore(), 'bookings/b1')))
    await assertFails(getDoc(doc(env.authenticatedContext('staff1').firestore(), 'bookings/b1')))
  })
  it('nobody can write the audit log from the app', async () => {
    const db = env.authenticatedContext('admin1', { admin: true }).firestore()
    await assertFails(setDoc(doc(db, 'auditLog/a1'), { action: 'x' }))
  })
  it('unlisted collections are denied', async () => {
    const db = env.authenticatedContext('admin1', { admin: true }).firestore()
    await assertFails(getDoc(doc(db, 'secrets/x')))
  })
})
