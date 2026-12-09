import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { collection, collectionGroup, deleteDoc, doc, getDoc, getDocs, query, setDoc, updateDoc, where } from 'firebase/firestore'
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'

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
  it('guest cards: anyone with the link opens one; only organisers list them; nobody writes', async () => {
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), 'guestCards/tok123456789012345'), { bookingId: 'b1', guestId: 'gaaaaaaaa', organisers: ['sec'], state: 'ok', code: 'c0de-guest-1' }))
    const anon = env.unauthenticatedContext().firestore()
    await assertSucceeds(getDoc(doc(anon, 'guestCards/tok123456789012345')))
    await assertFails(getDocs(collection(anon, 'guestCards')))
    await assertFails(getDocs(query(collection(env.authenticatedContext('u1').firestore(), 'guestCards'), where('bookingId', '==', 'b1'))))
    await assertSucceeds(getDocs(query(collection(env.authenticatedContext('sec').firestore(), 'guestCards'), where('organisers', 'array-contains', 'sec'), where('bookingId', '==', 'b1'))))
    await assertFails(setDoc(doc(env.authenticatedContext('sec').firestore(), 'guestCards/tok123456789012345'), { bookingId: 'b1', organisers: ['sec'], state: 'ok' }))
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

// My schedule (issue #9): the busy time is for everyone, the details only as the privacy level allows.
describe('schedule entries', () => {
  const slots = [{ start: 1, end: 2 }]
  const busy = (owner: string, createdBy = owner, deleted = false) => ({ owner, createdBy, slots, deleted, deletedAt: deleted ? 1 : null, deletedBy: deleted ? owner : null })
  const detail = (owner: string, privacy: string, extra: Record<string, unknown> = {}) =>
    ({ owner, createdBy: owner, readers: [owner], kind: 'EX', privacy, depts: [], deleted: false, title: 'ប្រជុំ ' + privacy, ...extra })
  const as = (uid: string, claims: Record<string, unknown> = {}) => env.authenticatedContext(uid, { rank: 'staff', dept: 'adm', perms: {}, ...claims }).firestore()

  beforeAll(async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore()
      await setDoc(doc(db, 'entries/pub'), busy('dg1'))
      await setDoc(doc(db, 'entryDetails/pub'), detail('dg1', 'pub'))
      await setDoc(doc(db, 'entries/dept'), busy('dg1', 'asst'))
      await setDoc(doc(db, 'entryDetails/dept'), detail('dg1', 'dept', { createdBy: 'asst', depts: ['eco', 'pop'], readers: ['dg1', 'asst', 'ddg1'] }))
      await setDoc(doc(db, 'entries/sec'), busy('dg1'))
      await setDoc(doc(db, 'entryDetails/sec'), detail('dg1', 'sec'))
      await setDoc(doc(db, 'entries/bin'), busy('dg1', 'asst', true))
      await setDoc(doc(db, 'entryDetails/bin'), detail('dg1', 'pub', { createdBy: 'asst', readers: ['dg1', 'asst'], deleted: true }))
    })
  })

  it('everyone signed in sees the busy time, nobody signed out does', async () => {
    for (const id of ['pub', 'dept', 'sec']) await assertSucceeds(getDoc(doc(as('staff1'), 'entries', id)))
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'entries/pub')))
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'entryDetails/pub')))
  })
  it('PUBLIC_INTERNAL: any staff reads the details', async () => {
    await assertSucceeds(getDoc(doc(as('staff1'), 'entryDetails/pub')))
  })
  it('DEPARTMENT_ONLY: the chosen departments, the DG, the Deputy DG over them and the assistant who logged it; others only Busy', async () => {
    await assertSucceeds(getDoc(doc(as('eco1', { dept: 'eco' }), 'entryDetails/dept')))
    await assertSucceeds(getDoc(doc(as('dg2', { rank: 'dg' }), 'entryDetails/dept')))
    await assertSucceeds(getDoc(doc(as('ddg1', { rank: 'ddg', dept: null }), 'entryDetails/dept')))
    await assertSucceeds(getDoc(doc(as('asst', { rank: 'assistant' }), 'entryDetails/dept')))
    await assertFails(getDoc(doc(as('adm1', { dept: 'adm' }), 'entryDetails/dept')))
    await assertFails(getDoc(doc(as('ddg2', { rank: 'ddg', dept: 'soc' }), 'entryDetails/dept')))
    await assertFails(getDoc(doc(as('nodept', { dept: null }), 'entryDetails/dept')))
  })
  it('CONFIDENTIAL: the owner and can_view_private only; not even the DG or an Admin otherwise', async () => {
    await assertSucceeds(getDoc(doc(as('dg1', { rank: 'dg' }), 'entryDetails/sec')))
    await assertSucceeds(getDoc(doc(as('pa', { perms: { can_view_private: true } }), 'entryDetails/sec')))
    await assertFails(getDoc(doc(as('dg2', { rank: 'dg' }), 'entryDetails/sec')))
    await assertFails(getDoc(doc(as('admin1', { admin: true }), 'entryDetails/sec')))
    await assertFails(getDoc(doc(as('staff1'), 'entryDetails/sec')))
  })
  it('a deleted entry is only for its owner and whoever logged it, busy time included', async () => {
    await assertSucceeds(getDoc(doc(as('dg1', { rank: 'dg' }), 'entries/bin')))
    await assertSucceeds(getDoc(doc(as('asst'), 'entryDetails/bin')))
    await assertFails(getDoc(doc(as('staff1'), 'entries/bin')))
    await assertFails(getDoc(doc(as('staff1'), 'entryDetails/bin')))
    await assertFails(getDoc(doc(as('pa', { perms: { can_view_private: true } }), 'entryDetails/bin')))
  })
  it('list queries: my own entries (bin included), others only what is not deleted', async () => {
    await assertSucceeds(getDocs(query(collection(as('dg1', { rank: 'dg' }), 'entries'), where('owner', '==', 'dg1'))))
    await assertSucceeds(getDocs(query(collection(as('asst'), 'entries'), where('createdBy', '==', 'asst'), where('deleted', '==', true))))
    await assertSucceeds(getDocs(query(collection(as('staff1'), 'entries'), where('owner', '==', 'dg1'), where('deleted', '==', false))))
    await assertFails(getDocs(query(collection(as('staff1'), 'entries'), where('owner', '==', 'dg1'))))
  })
  it('nobody writes entries from the app, not even the owner or an Admin', async () => {
    await assertFails(setDoc(doc(as('dg1', { rank: 'dg' }), 'entries/new'), busy('dg1')))
    await assertFails(setDoc(doc(as('dg1', { rank: 'dg' }), 'entryDetails/new'), detail('dg1', 'pub')))
    await assertFails(updateDoc(doc(as('admin1', { admin: true }), 'entries/pub'), { deleted: true }))
    await assertFails(deleteDoc(doc(as('dg1', { rank: 'dg' }), 'entries/pub')))
  })
})

// Room problems (issue #11): the reporter and Admins read a report; nobody writes one from the app.
describe('room problems', () => {
  beforeAll(async () => {
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), 'roomIssues/i1'), { roomId: 'r1', kind: 'ac', note: '', by: 'u1', state: 'new', at: 1 }))
  })
  it('the reporter and Admins read it; other staff do not', async () => {
    await assertSucceeds(getDoc(doc(env.authenticatedContext('u1').firestore(), 'roomIssues/i1')))
    await assertSucceeds(getDoc(doc(env.authenticatedContext('admin1', { admin: true }).firestore(), 'roomIssues/i1')))
    await assertFails(getDoc(doc(env.authenticatedContext('u2').firestore(), 'roomIssues/i1')))
    await assertSucceeds(getDocs(query(collection(env.authenticatedContext('u1').firestore(), 'roomIssues'), where('by', '==', 'u1'))))
    await assertFails(getDocs(collection(env.authenticatedContext('u1').firestore(), 'roomIssues')))
  })
  it('nobody writes reports from the app', async () => {
    await assertFails(setDoc(doc(env.authenticatedContext('u1').firestore(), 'roomIssues/i2'), { roomId: 'r1', kind: 'ac', by: 'u1', state: 'new' }))
    await assertFails(updateDoc(doc(env.authenticatedContext('admin1', { admin: true }).firestore(), 'roomIssues/i1'), { state: 'fixed' }))
  })
  it('the maintenance Telegram chat: Admin only, a chat ID or channel name', async () => {
    const a = env.authenticatedContext('admin1', { admin: true }).firestore()
    await assertSucceeds(setDoc(doc(a, 'settings/maintenance'), { telegramChatId: '-1001234567890' }))
    await assertSucceeds(setDoc(doc(a, 'settings/maintenance'), { telegramChatId: '@nis_maint' }))
    await assertFails(setDoc(doc(a, 'settings/maintenance'), { telegramChatId: 'https://evil.example' }))
    await assertFails(setDoc(doc(a, 'settings/maintenance'), { telegramChatId: '-100', extra: true }))
    await assertSucceeds(getDoc(doc(a, 'settings/maintenance')))
    await assertFails(getDoc(doc(env.authenticatedContext('u1').firestore(), 'settings/maintenance')))
    await assertFails(setDoc(doc(env.authenticatedContext('u1').firestore(), 'settings/maintenance'), { telegramChatId: '-100' }))
  })
  it('the security post Telegram chat: Admin only, same format', async () => {
    const a = env.authenticatedContext('admin1', { admin: true }).firestore()
    await assertSucceeds(setDoc(doc(a, 'settings/security'), { telegramChatId: '-1009876543210' }))
    await assertFails(setDoc(doc(a, 'settings/security'), { telegramChatId: 'not a chat' }))
    await assertFails(getDoc(doc(env.authenticatedContext('u1').firestore(), 'settings/security')))
    await assertFails(setDoc(doc(env.authenticatedContext('u1').firestore(), 'settings/security'), { telegramChatId: '-100' }))
  })
})

// Meeting minutes (issue #6): the working copy is for its writers and approvers; a shared version for its readers.
describe('minutes', () => {
  beforeEach(async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore()
      await setDoc(doc(db, 'minutes/M1'), { editors: ['writer', 'chair'], state: 'review', items: [] })
      await setDoc(doc(db, 'minutes/M1/versions/1'), { readers: ['writer', 'chair', 'rec'], v: 1, items: [] })
    })
  })
  it('only writers and the chair read the working copy; nobody writes', async () => {
    await assertSucceeds(getDoc(doc(env.authenticatedContext('writer').firestore(), 'minutes/M1')))
    await assertSucceeds(getDoc(doc(env.authenticatedContext('chair').firestore(), 'minutes/M1')))
    await assertFails(getDoc(doc(env.authenticatedContext('rec').firestore(), 'minutes/M1')))
    await assertFails(setDoc(doc(env.authenticatedContext('writer').firestore(), 'minutes/M1'), { editors: ['writer'], state: 'shared' }))
  })
  it('a shared version is read by its recipients only, and locked', async () => {
    await assertSucceeds(getDoc(doc(env.authenticatedContext('rec').firestore(), 'minutes/M1/versions/1')))
    await assertFails(getDoc(doc(env.authenticatedContext('other', { admin: true }).firestore(), 'minutes/M1/versions/1')))
    await assertFails(setDoc(doc(env.authenticatedContext('chair').firestore(), 'minutes/M1/versions/1'), { readers: ['chair'] }))
  })
  it('search across meetings (collection group) returns only versions the person reads', async () => {
    await assertSucceeds(getDocs(query(collectionGroup(env.authenticatedContext('rec').firestore(), 'versions'), where('readers', 'array-contains', 'rec'))))
    await assertFails(getDocs(query(collectionGroup(env.authenticatedContext('other').firestore(), 'versions'), where('readers', 'array-contains', 'rec'))))
    await assertFails(getDocs(collectionGroup(env.authenticatedContext('rec').firestore(), 'versions')))
  })
})

// Follow-up tasks (issue #8): the owner, whoever assigned it and the meeting's organisers read it; nobody writes from the app.
describe('follow-up tasks', () => {
  beforeAll(async () => {
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), 'tasks/t1'), { title: 'x', owner: 'own', createdBy: 'org', organisers: ['org'], readers: ['own', 'org'], done: false, due: '2026-12-20' }))
  })
  it('readers only, and the queries the app runs', async () => {
    await assertSucceeds(getDoc(doc(env.authenticatedContext('own').firestore(), 'tasks/t1')))
    await assertSucceeds(getDoc(doc(env.authenticatedContext('org').firestore(), 'tasks/t1')))
    await assertFails(getDoc(doc(env.authenticatedContext('other').firestore(), 'tasks/t1')))
    await assertFails(getDoc(doc(env.authenticatedContext('admin1', { admin: true }).firestore(), 'tasks/t1')))
    await assertSucceeds(getDocs(query(collection(env.authenticatedContext('own').firestore(), 'tasks'), where('owner', '==', 'own'), where('done', '==', false))))
    await assertSucceeds(getDocs(query(collection(env.authenticatedContext('org').firestore(), 'tasks'), where('readers', 'array-contains', 'org'), where('done', '==', false))))
    await assertFails(getDocs(query(collection(env.authenticatedContext('other').firestore(), 'tasks'), where('done', '==', false))))
  })
  it('nobody writes tasks from the app', async () => {
    await assertFails(updateDoc(doc(env.authenticatedContext('own').firestore(), 'tasks/t1'), { done: true }))
    await assertFails(setDoc(doc(env.authenticatedContext('own').firestore(), 'tasks/t2'), { title: 'y', owner: 'own', readers: ['own'] }))
  })
})

// Meeting attachments (issue #7): the file list is for the people on the meeting only; written by Cloud Functions.
describe('meeting attachments', () => {
  beforeAll(async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'bookingDetails/fm1'), { secret: false, people: ['org', 'inv'] })
      await setDoc(doc(ctx.firestore(), 'bookingDetails/fm1/files/f1'), { name: 'a.pdf', secret: false })
    })
  })
  it('people on the meeting list and read files; others, even on an ordinary meeting, do not', async () => {
    await assertSucceeds(getDocs(collection(env.authenticatedContext('inv').firestore(), 'bookingDetails/fm1/files')))
    await assertSucceeds(getDoc(doc(env.authenticatedContext('org').firestore(), 'bookingDetails/fm1/files/f1')))
    await assertFails(getDocs(collection(env.authenticatedContext('other').firestore(), 'bookingDetails/fm1/files')))
    await assertFails(getDoc(doc(env.authenticatedContext('admin1', { admin: true }).firestore(), 'bookingDetails/fm1/files/f1')))
  })
  it('nobody writes file records from the app', async () => {
    await assertFails(setDoc(doc(env.authenticatedContext('inv').firestore(), 'bookingDetails/fm1/files/f2'), { name: 'b.pdf', secret: false }))
    await assertFails(updateDoc(doc(env.authenticatedContext('inv').firestore(), 'bookingDetails/fm1/files/f1'), { secret: true }))
  })
})

describe('attendee card lists (issue #35)', () => {
  beforeEach(async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'cardSets/cs_1'), { title: 'x', editors: ['ed'], people: [] })
    })
  })
  it('editors and Admins read a list; nobody else, and nobody writes it from the app', async () => {
    await assertSucceeds(getDoc(doc(env.authenticatedContext('ed').firestore(), 'cardSets/cs_1')))
    await assertSucceeds(getDoc(doc(env.authenticatedContext('adm', { admin: true }).firestore(), 'cardSets/cs_1')))
    await assertFails(getDoc(doc(env.authenticatedContext('other').firestore(), 'cardSets/cs_1')))
    await assertSucceeds(getDocs(query(collection(env.authenticatedContext('ed').firestore(), 'cardSets'), where('editors', 'array-contains', 'ed'))))
    await assertFails(getDocs(collection(env.authenticatedContext('other').firestore(), 'cardSets')))
    await assertFails(setDoc(doc(env.authenticatedContext('ed').firestore(), 'cardSets/cs_1'), { title: 'y', editors: ['ed'], people: [] }))
    await assertFails(setDoc(doc(env.authenticatedContext('adm', { admin: true }).firestore(), 'cardSets/cs_2'), { title: 'y', editors: ['adm'], people: [] }))
  })
})
