import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { collection, deleteDoc, doc, getDoc, getDocs, query, setDoc, updateDoc, where } from 'firebase/firestore'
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
  it('bookings: everyone signed in reads, nobody writes from the app (Cloud Functions do)', async () => {
    await assertSucceeds(getDoc(doc(env.authenticatedContext('staff1').firestore(), 'bookings/b1')))
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'bookings/b1')))
    await assertFails(setDoc(doc(env.authenticatedContext('admin1', { admin: true }).firestore(), 'bookings/b1'), { status: 'approved' }))
  })
  it('confidential details are only for the people on the booking, not Admin', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'bookingDetails/s1'), { title: 'x', secret: true, people: ['u1', 'u2'] })
      await setDoc(doc(ctx.firestore(), 'bookingDetails/p1'), { title: 'y', secret: false, people: ['u1'] })
    })
    await assertSucceeds(getDoc(doc(env.authenticatedContext('u2').firestore(), 'bookingDetails/s1')))
    await assertFails(getDoc(doc(env.authenticatedContext('admin1', { admin: true }).firestore(), 'bookingDetails/s1')))
    await assertSucceeds(getDoc(doc(env.authenticatedContext('u3').firestore(), 'bookingDetails/p1')))
    await assertFails(setDoc(doc(env.authenticatedContext('u1').firestore(), 'bookingDetails/p1'), { title: 'z', secret: false, people: ['u1'] }))
  })
  it('invitations: the invitee once sent, the organisers always, nobody writes', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'invites/b1_u1'), { bookingId: 'b1', uid: 'u1', sent: true, organisers: ['sec'] })
      await setDoc(doc(ctx.firestore(), 'invites/b2_u1'), { bookingId: 'b2', uid: 'u1', sent: false, organisers: ['sec'] })
    })
    const u1 = env.authenticatedContext('u1').firestore()
    await assertSucceeds(getDoc(doc(u1, 'invites/b1_u1')))
    await assertFails(getDoc(doc(u1, 'invites/b2_u1')))
    await assertSucceeds(getDoc(doc(env.authenticatedContext('sec').firestore(), 'invites/b2_u1')))
    await assertFails(getDoc(doc(env.authenticatedContext('u3').firestore(), 'invites/b1_u1')))
    await assertFails(getDoc(doc(env.authenticatedContext('admin1', { admin: true }).firestore(), 'invites/b1_u1')))
    await assertFails(setDoc(doc(u1, 'invites/b1_u1'), { bookingId: 'b1', uid: 'u1', sent: true, organisers: ['sec'], reply: 'yes' }))
  })
  it('attendance: scanners of an approved meeting create once, query by meeting; the person reads their own', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'rosters/b1'), { bookingId: 'b1', status: 'approved', scanners: ['sec', 'att1'], people: [] })
      await setDoc(doc(ctx.firestore(), 'rosters/b2'), { bookingId: 'b2', status: 'pending', scanners: ['sec'], people: [] })
    })
    const att = env.authenticatedContext('att1').firestore()
    const rec = (by: string, uid = 'u1', bid = 'b1') => ({ bookingId: bid, day: '2027-03-04', uid, name: 'A', rank: 'staff', dept: null, role: 'member', at: Date.now() - 60000, late: false, method: 'qr', by, invited: true })
    await assertSucceeds(getDoc(doc(att, 'rosters/b1')))
    await assertFails(getDoc(doc(env.authenticatedContext('u1').firestore(), 'rosters/b1')))
    await assertSucceeds(setDoc(doc(att, 'attendance/b1_2027-03-04_u1'), rec('att1')))
    await assertFails(setDoc(doc(att, 'attendance/b1_2027-03-04_u1'), { ...rec('att1'), at: Date.now() }))
    await assertFails(setDoc(doc(att, 'attendance/b1_2027-03-04_u2'), rec('att1')))
    await assertFails(setDoc(doc(att, 'attendance/b1_2027-03-04_u3'), rec('sec', 'u3')))
    await assertFails(setDoc(doc(att, 'attendance/b1_2027-03-04_u4'), { ...rec('att1', 'u4'), at: Date.now() + 3600000 }))
    await assertFails(setDoc(doc(env.authenticatedContext('sec').firestore(), 'attendance/b2_2027-03-04_u1'), rec('sec', 'u1', 'b2')))
    await assertFails(setDoc(doc(env.authenticatedContext('u5').firestore(), 'attendance/b1_2027-03-04_u5'), rec('u5', 'u5')))
    await assertSucceeds(getDocs(query(collection(att, 'attendance'), where('bookingId', '==', 'b1'), where('day', '==', '2027-03-04'))))
    const u1 = env.authenticatedContext('u1').firestore()
    await assertSucceeds(getDocs(query(collection(u1, 'attendance'), where('uid', '==', 'u1'), where('bookingId', '==', 'b1'))))
    await assertFails(getDocs(query(collection(u1, 'attendance'), where('bookingId', '==', 'b1'))))
    await assertFails(deleteDoc(doc(att, 'attendance/b1_2027-03-04_u1')))
    await assertSucceeds(setDoc(doc(att, 'attendance/b1_2027-03-04_u6'), { ...rec('att1', 'u6'), method: 'hand' }))
    await assertSucceeds(deleteDoc(doc(att, 'attendance/b1_2027-03-04_u6')))
  })
  it('letters: readers only, written by functions; verify records are public, one at a time', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'letters/b1'), { bookingId: 'b1', readers: ['sec', 'dg1'], status: 'waiting' })
      await setDoc(doc(ctx.firestore(), 'verify/v1'), { ref: 'លេខ៖ ០០១ វ.ជ.ស', signerName: 'A', revoked: false })
    })
    await assertSucceeds(getDoc(doc(env.authenticatedContext('dg1').firestore(), 'letters/b1')))
    await assertFails(getDoc(doc(env.authenticatedContext('u1').firestore(), 'letters/b1')))
    await assertFails(setDoc(doc(env.authenticatedContext('sec').firestore(), 'letters/b1'), { bookingId: 'b1', readers: ['sec'], status: 'signed' }))
    const anon = env.unauthenticatedContext().firestore()
    await assertSucceeds(getDoc(doc(anon, 'verify/v1')))
    await assertFails(getDocs(collection(anon, 'verify')))
    await assertFails(setDoc(doc(env.authenticatedContext('admin1', { admin: true }).firestore(), 'verify/v2'), { ref: 'x' }))
    await assertFails(getDoc(doc(env.authenticatedContext('admin1', { admin: true }).firestore(), 'counters/letters-2027')))
  })
  it('notifications: own only, and only the read flag changes', async () => {
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), 'notifications/n1'), { uid: 'u1', kind: 'approved', read: false }))
    const u1 = env.authenticatedContext('u1').firestore()
    await assertSucceeds(getDoc(doc(u1, 'notifications/n1')))
    await assertFails(getDoc(doc(env.authenticatedContext('u2').firestore(), 'notifications/n1')))
    await assertSucceeds(updateDoc(doc(u1, 'notifications/n1'), { read: true }))
    await assertFails(updateDoc(doc(u1, 'notifications/n1'), { kind: 'x' }))
    await assertFails(setDoc(doc(u1, 'notifications/n2'), { uid: 'u1', kind: 'x', read: false }))
  })
  it('room blocks and portable equipment: Admin only, checked values', async () => {
    const a = env.authenticatedContext('admin1', { admin: true }).firestore()
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), 'rooms/r1'), { name: 'A' }))
    await assertSucceeds(setDoc(doc(a, 'roomBlocks/k1'), { roomId: 'r1', from: '2027-02-01', to: '2027-02-03', reason: 'ជួសជុល' }))
    await assertFails(setDoc(doc(a, 'roomBlocks/k2'), { roomId: 'r1', from: '2027-02-03', to: '2027-02-01', reason: '' }))
    await assertFails(setDoc(doc(a, 'roomBlocks/k3'), { roomId: 'nope', from: '2027-02-01', to: '2027-02-01', reason: '' }))
    await assertFails(setDoc(doc(env.authenticatedContext('u1').firestore(), 'roomBlocks/k4'), { roomId: 'r1', from: '2027-02-01', to: '2027-02-01', reason: '' }))
    await assertSucceeds(setDoc(doc(a, 'equipment/proj'), { name: 'ម៉ាស៊ីនបញ្ចាំង', total: 3, repair: 1 }))
    await assertFails(setDoc(doc(a, 'equipment/proj'), { name: 'ម៉ាស៊ីនបញ្ចាំង', total: 1, repair: 2 }))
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
