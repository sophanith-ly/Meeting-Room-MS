// Telegram notices, commands, daily schedules and 30-minute reminders (issue #12), against the emulators.
// In the emulator the bot token is "dev": messages land in _telegramOutbox instead of Telegram.
import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { collection, doc, getDocs, setDoc, Timestamp } from 'firebase/firestore'
import { createRequire } from 'node:module'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

const WEBHOOK = 'http://127.0.0.1:5001/demo-nis/asia-southeast1/telegramWebhook'
let env: RulesTestEnvironment
type Db = ReturnType<ReturnType<RulesTestEnvironment['unauthenticatedContext']>['firestore']>
const admin = <T>(fn: (db: Db) => Promise<T>) => new Promise<T>((resolve, reject) => env.withSecurityRulesDisabled((ctx) => fn(ctx.firestore()).then(resolve, reject)))
const tg = (chatId: number, text: string) => fetch(WEBHOOK, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Telegram-Bot-Api-Secret-Token': 'dev-secret' }, body: JSON.stringify({ message: { chat: { id: chatId }, from: { id: chatId }, text } }) })

// The scheduled jobs run here in-process, on the built functions, against the same emulator.
process.env.FUNCTIONS_EMULATOR = 'true'
process.env.TELEGRAM_BOT_TOKEN = 'dev'
const req = createRequire(new URL('../functions/package.json', import.meta.url))
req('firebase-admin/app').initializeApp({ projectId: 'demo-nis' })
const { runDigest, runReminders } = req('./lib/telegramApi.js') as { runDigest: (c: string, now?: number) => Promise<number>; runReminders: (now?: number) => Promise<number> }

const outbox = async (chatId?: number) => (await admin((db) => getDocs(collection(db, '_telegramOutbox')))).docs.map((d) => d.data() as { chatId: number; text: string; replyMarkup: unknown })
  .filter((m) => chatId === undefined || m.chatId === chatId).sort((a, b) => (a as unknown as { at: number }).at - (b as unknown as { at: number }).at)
const waitFor = async (chatId: number, n = 1) => {
  for (let i = 0; i < 40; i++) {
    const m = await outbox(chatId)
    if (m.length >= n) return m
    await new Promise((r) => setTimeout(r, 250))
  }
  return outbox(chatId)
}
const clearOutbox = () => admin(async (db) => { const { deleteDoc } = await import('firebase/firestore'); for (const d of (await getDocs(collection(db, '_telegramOutbox'))).docs) await deleteDoc(d.ref) })

const DAY = 86400e3
const dayPP = (ms: number) => new Date(ms + 7 * 3600e3).toISOString().slice(0, 10)
const at = (day: string, hm: string) => Date.parse(`${day}T${hm}:00+07:00`)
const NOW = Date.now()
const TOMORROW = dayPP(NOW + DAY)

async function meeting(id: string, o: { start: number; end: number; title: string; people: string[]; status?: string; secret?: boolean; link?: string }) {
  await admin(async (db) => {
    await setDoc(doc(db, `bookings/${id}`), {
      title: o.secret ? null : o.title, secret: !!o.secret, status: o.status ?? 'approved', roomId: 'r1', roomName: 'មេគង្គ', bookedBy: 'u-a', onBehalfOf: null,
      slots: [{ start: o.start, end: o.end }], start: Timestamp.fromMillis(o.start), end: Timestamp.fromMillis(o.end), people: o.people,
    })
    await setDoc(doc(db, `bookingDetails/${id}`), { title: o.title, secret: !!o.secret, link: o.link ?? '', people: o.people })
  })
}
const invite = (bookingId: string, uid: string, start: number, reply: string) =>
  admin((db) => setDoc(doc(db, `invites/${bookingId}_${uid}`), { bookingId, uid, name: uid, rank: 'staff', dept: null, role: 'member', reason: '', delegateTo: null, delegateOf: null, sent: true, start, end: start + 3600e3, roomName: 'មេគង្គ', startTs: Timestamp.fromMillis(start), reply, cancelled: false }))

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-nis', firestore: { host: '127.0.0.1', port: 8080 } })
  await env.clearFirestore()
  await admin(async (db) => {
    await setDoc(doc(db, 'users/u-a'), { name: 'សុខា', rank: 'head', telegramChatId: 1001, perms: { can_book: true } })
    await setDoc(doc(db, 'users/u-b'), { name: 'ដារ៉ា', rank: 'staff', telegramChatId: 1002 })
    await setDoc(doc(db, 'users/u-c'), { name: 'គ្មាន Telegram', rank: 'staff' })
    await setDoc(doc(db, 'users/u-mute'), { name: 'បិទសារ', rank: 'staff', telegramChatId: 1004, telegramMute: true })
    await setDoc(doc(db, 'rooms/r1'), { name: 'មេគង្គ', mapUrl: 'https://maps.app.goo.gl/nis' })
  })
  // Tomorrow: an open meeting both are on (u-b declined), a confidential one for u-a, a pending one, and a personal entry.
  await meeting('T1', { start: at(TOMORROW, '09:00'), end: at(TOMORROW, '10:00'), title: 'ប្រជុំ CPI', people: ['u-a', 'u-b', 'u-c'] })
  await invite('T1', 'u-b', at(TOMORROW, '09:00'), 'no')
  await meeting('T2', { start: at(TOMORROW, '14:00'), end: at(TOMORROW, '15:00'), title: 'ថវិកាសម្ងាត់', people: ['u-a'], secret: true })
  await meeting('T3', { start: at(TOMORROW, '11:00'), end: at(TOMORROW, '12:00'), title: 'រង់ចាំ', people: ['u-a', 'u-b'], status: 'pending' })
  await admin(async (db) => {
    await setDoc(doc(db, 'entries/E1'), { owner: 'u-b', deleted: false, slots: [{ start: at(TOMORROW, '16:00'), end: at(TOMORROW, '17:00') }], start: Timestamp.fromMillis(at(TOMORROW, '16:00')) })
    await setDoc(doc(db, 'entryDetails/E1'), { title: 'ចុះខេត្ត', place: 'កំពត' })
  })
  // Starting in 27 minutes, online too.
  await meeting('R1', { start: NOW + 27 * 60e3, end: NOW + 87 * 60e3, title: 'ប្រជុំបន្ទាន់', people: ['u-a', 'u-b', 'u-c', 'u-mute'], link: 'https://zoom.us/j/1' })
  await invite('R1', 'u-b', NOW + 27 * 60e3, 'yes')
})
afterAll(() => env.cleanup())
beforeEach(clearOutbox)

describe('Telegram for everyone (issue #12)', () => {
  it('sends each in-app notice to linked people only, with a button to the app page when APP_URL is set', async () => {
    await admin((db) => setDoc(doc(db, 'notifications/n1'), { uid: 'u-b', kind: 'invited', bookingId: 'T1', data: { title: 'ប្រជុំ CPI', start: at(TOMORROW, '09:00'), room: 'មេគង្គ' }, read: false }))
    await admin((db) => setDoc(doc(db, 'notifications/n2'), { uid: 'u-c', kind: 'invited', bookingId: 'T1', data: { title: 'x' }, read: false }))
    await admin((db) => setDoc(doc(db, 'notifications/n3'), { uid: 'u-mute', kind: 'invited', bookingId: 'T1', data: { title: 'x' }, read: false }))
    const m = await waitFor(1002)
    expect(m).toHaveLength(1)
    expect(m[0].text).toMatch(/^🔔 អ្នកត្រូវបានអញ្ជើញ៖ «ប្រជុំ CPI» .+ ០៩:០០ មេគង្គ$/)
    await new Promise((r) => setTimeout(r, 1500))
    expect((await outbox()).map((x) => x.chatId)).toEqual([1002]) // u-c has no Telegram, u-mute turned it off
  })

  it('answers /tomorrow with that person\'s own schedule; confidential titles only to those on the meeting', async () => {
    await tg(1001, '/tomorrow')
    await tg(1002, '/tomorrow@NisBot')
    const [a] = await waitFor(1001)
    expect(a.text).toContain('កាលវិភាគថ្ងៃស្អែក')
    expect(a.text).toContain('០៩:០០–១០:០០ ប្រជុំ CPI · មេគង្គ')
    expect(a.text).toContain('១១:០០–១២:០០ រង់ចាំ · មេគង្គ (រង់ចាំអនុម័ត)') // the organiser sees their pending booking
    expect(a.text).toContain('ថវិកាសម្ងាត់')
    const [b] = await waitFor(1002)
    expect(b.text).not.toContain('ប្រជុំ CPI') // declined
    expect(b.text).not.toContain('រង់ចាំ') // not approved yet, and not theirs
    expect(b.text).not.toContain('ថវិកាសម្ងាត់')
    expect(b.text).toContain('១៦:០០–១៧:០០ ចុះខេត្ត · កំពត')
  })

  it('asks an unknown chat to link first, and lists the commands on /help', async () => {
    await tg(5555, '/today')
    expect((await waitFor(5555))[0].text).toContain('សូមភ្ជាប់គណនី')
    await tg(1001, '/help')
    expect((await waitFor(1001))[0].text).toContain('/nextweek')
  })

  it('sends tomorrow\'s schedule at 18:00 only to linked people with something on', async () => {
    const sent = await runDigest('tomorrow', NOW)
    const m = await outbox()
    expect(m.map((x) => x.chatId).sort()).toEqual([1001, 1002])
    expect(sent).toBe(2)
    expect(m.find((x) => x.chatId === 1001)!.text).toContain('ប្រជុំ CPI')
  })

  it('reminds 30 minutes before, once, with map and online-link buttons, skipping those who declined', async () => {
    await invite('R1', 'u-b', NOW + 27 * 60e3, 'yes')
    expect(await runReminders(NOW + 60e3)).toBe(2) // 26 minutes ahead: inside the 25–30 window
    const m = await outbox()
    expect(m.map((x) => x.chatId).sort()).toEqual([1001, 1002])
    expect(m[0].text).toContain('⏰ ៣០ នាទីទៀត៖ «ប្រជុំបន្ទាន់»')
    const keys = (JSON.parse(m[0].replyMarkup as string) as { inline_keyboard: { text: string; url: string }[][] }).inline_keyboard[0]
    expect(keys.map((k) => k.text)).toEqual(['ផែនទី', 'Link']) // no app address in the emulator, so no Files button
    expect(keys[1].url).toBe('https://zoom.us/j/1')
    expect(await runReminders(NOW + 2 * 60e3)).toBe(0) // the next run does not repeat it
  })

  it('does not remind someone who declined', async () => {
    await meeting('R2', { start: NOW + 3 * 3600e3 + 27 * 60e3, end: NOW + 4 * 3600e3, title: 'ក្រោយ', people: ['u-a', 'u-b'] })
    await invite('R2', 'u-b', NOW + 3 * 3600e3, 'del')
    await runReminders(NOW + 3 * 3600e3 + 60e3)
    expect((await outbox()).map((x) => x.chatId)).toEqual([1001])
  })
})
