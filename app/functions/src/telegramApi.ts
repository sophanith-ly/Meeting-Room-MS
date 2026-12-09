// Telegram for everyone who linked their account (issue #12):
//   - every in-app notice is also sent by Telegram (notifyTelegram)
//   - 06:00 today's schedule, 18:00 tomorrow's (scheduleDigest), 30 minutes before a meeting (meetingReminders)
//   - /today /tomorrow /week /nextweek /month answered by the bot (bot.ts → scheduleReply)
// Staff without Telegram still get the same notices in the app. Messages are sent with protect_content.
// A confidential meeting's title goes only to people on it; notices already carry no title for it.
import { getFirestore, Timestamp } from 'firebase-admin/firestore'
import { logger } from 'firebase-functions/v2'
import { defineString } from 'firebase-functions/params'
import { onDocumentCreated } from 'firebase-functions/v2/firestore'
import { onSchedule } from 'firebase-functions/v2/scheduler'
import { LIVE, type Slot } from './booking'
import { noticePath, noticeText } from './noticeText'
import { buttonsOf, digestText, inRange, rangeOf, reminderText, remindable, startingIn, type Command, type SchedItem } from './schedule'
import { BOT_TOKEN, sendMessage } from './telegram'

/** The app's address for buttons, e.g. https://nis-meetings.web.app (functions/.env). Empty: no buttons. */
export const APP_URL = defineString('APP_URL', { default: '' })
const appUrl = (path: string | null) => {
  let base = ''
  try { base = APP_URL.value().replace(/\/$/, '') } catch { base = '' }
  return base && path ? base + path : null
}
const db = () => getFirestore()
const DAY = 86400e3
const TZ = 'Asia/Phnom_Penh'

/** A notice just written for someone: send it to their Telegram too. */
export const notifyTelegram = onDocumentCreated({ document: 'notifications/{id}', secrets: [BOT_TOKEN] }, async (event) => {
  const n = event.data?.data()
  if (!n?.uid) return
  const u = await db().doc(`users/${n.uid}`).get()
  const chat = u.get('telegramChatId')
  if (!chat || u.get('active') === false || u.get('telegramMute') === true) return
  const text = noticeText(String(n.kind), (n.data ?? {}) as Record<string, unknown>)
  if (!text) return
  try {
    await sendMessage(chat, '🔔 ' + text, buttonsOf([{ text: 'បើកក្នុងប្រព័ន្ធ', url: appUrl(noticePath(String(n.kind), (n.bookingId as string) ?? null)) }]))
  } catch (e) {
    logger.warn('telegram notice failed', { uid: n.uid, kind: n.kind, e: String(e) })
  }
})

/** One person's meetings and schedule entries in [from, to). */
export async function scheduleFor(uid: string, from: number, to: number): Promise<SchedItem[]> {
  const since = Timestamp.fromMillis(from - 14 * DAY) // multi-day meetings that began earlier
  const until = Timestamp.fromMillis(to)
  const [bk, inv, en] = await Promise.all([
    db().collection('bookings').where('people', 'array-contains', uid).where('start', '>=', since).where('start', '<', until).get(),
    db().collection('invites').where('uid', '==', uid).where('sent', '==', true).where('startTs', '>=', since).get(),
    db().collection('entries').where('owner', '==', uid).where('start', '>=', since).where('start', '<', until).get(),
  ])
  const invites = new Map(inv.docs.map((d) => [String(d.get('bookingId')), { reply: d.get('reply') as string, cancelled: d.get('cancelled') === true }]))
  const items: SchedItem[] = []
  const secretIds: string[] = []
  for (const b of bk.docs) {
    const status = String(b.get('status'))
    const organiser = b.get('bookedBy') === uid || b.get('onBehalfOf') === uid
    if (!LIVE.includes(status) || (status !== 'approved' && !organiser)) continue
    if (!remindable(invites.get(b.id), organiser)) continue
    if (b.get('secret') === true) secretIds.push(b.id)
    for (const s of b.get('slots') as Slot[]) items.push({ start: s.start, end: s.end, title: String(b.get('title') ?? ''), place: String(b.get('roomName') ?? ''), kind: 'meeting', pending: status !== 'approved', bookingId: b.id })
  }
  // Confidential titles live only in bookingDetails; this person is on the meeting, so they may see it.
  if (secretIds.length) {
    const det = await db().getAll(...secretIds.map((id) => db().doc(`bookingDetails/${id}`)))
    const title = new Map(det.map((d) => [d.id, String(d.get('title') ?? '')]))
    for (const i of items) if (i.bookingId && title.has(i.bookingId)) i.title = title.get(i.bookingId) || 'ប្រជុំសម្ងាត់'
  }
  const live = en.docs.filter((e) => e.get('deleted') !== true)
  const det = live.length ? await db().getAll(...live.map((e) => db().doc(`entryDetails/${e.id}`))) : []
  live.forEach((e, k) => {
    for (const s of e.get('slots') as Slot[]) items.push({ start: s.start, end: s.end, title: String(det[k]?.get('title') ?? 'រវល់'), place: String(det[k]?.get('place') ?? ''), kind: 'entry' })
  })
  return inRange(items, from, to)
}

/** The answer to a command, for whoever owns this Telegram chat. */
export async function scheduleReply(uid: string, cmd: Command, now = Date.now()) {
  const r = rangeOf(cmd, now)
  return digestText(r.head, await scheduleFor(uid, r.from, r.to))
}

const linkedUsers = async () => (await db().collection('users').where('telegramChatId', '!=', null).get()).docs
  .filter((u) => u.get('active') !== false && u.get('telegramMute') !== true)

/** 06:00 today's schedule, 18:00 tomorrow's. Nothing is sent to someone with nothing on. */
export async function runDigest(cmd: 'today' | 'tomorrow', now = Date.now()) {
  const r = rangeOf(cmd, now)
  let sent = 0
  for (const u of await linkedUsers()) {
    try {
      const items = await scheduleFor(u.id, r.from, r.to)
      if (!items.length) continue
      await sendMessage(u.get('telegramChatId'), digestText(r.head, items), buttonsOf([{ text: 'បើកកាលវិភាគ', url: appUrl('/my-schedule') }]))
      sent++
    } catch (e) {
      logger.warn('telegram digest failed', { uid: u.id, e: String(e) })
    }
  }
  logger.info('telegram digest', { cmd, sent })
  return sent
}
export const morningDigest = onSchedule({ schedule: '0 6 * * *', timeZone: TZ, secrets: [BOT_TOKEN] }, async () => { await runDigest('today') })
export const eveningDigest = onSchedule({ schedule: '0 18 * * *', timeZone: TZ, secrets: [BOT_TOKEN] }, async () => { await runDigest('tomorrow') })

/**
 * 30 minutes before each approved meeting (each day of a multi-day one), with buttons for the map, the files and
 * the online link. Runs every 5 minutes over the slots starting 25–30 minutes from now; reminders/{id}_{start}
 * makes sure nobody is told twice, even if a run is repeated.
 */
export async function runReminders(now = Date.now()) {
  const from = now + 25 * 60e3
  const to = now + 30 * 60e3
  const bk = await db().collection('bookings').where('status', '==', 'approved')
    .where('start', '>=', Timestamp.fromMillis(now - 14 * DAY)).where('start', '<', Timestamp.fromMillis(to)).get()
  let sent = 0
  for (const b of bk.docs) {
    for (const s of startingIn(b.get('slots') as Slot[], from, to)) {
      try {
        await db().doc(`reminders/${b.id}_${s.start}`).create({ bookingId: b.id, start: s.start, at: Date.now() })
      } catch {
        continue // already reminded
      }
      const [det, inv, room] = await Promise.all([
        db().doc(`bookingDetails/${b.id}`).get(),
        db().collection('invites').where('bookingId', '==', b.id).get(),
        b.get('roomId') ? db().doc(`rooms/${b.get('roomId')}`).get() : Promise.resolve(null),
      ])
      const invites = new Map(inv.docs.map((d) => [String(d.get('uid')), { reply: d.get('reply') as string, cancelled: d.get('cancelled') === true }]))
      const organisers = [b.get('bookedBy'), b.get('onBehalfOf')].filter(Boolean)
      const people = ((b.get('people') ?? []) as string[]).filter((u) => remindable(invites.get(u), organisers.includes(u)))
      if (!people.length) continue
      const link = det.get('link') as string | undefined
      const item = { start: s.start, end: s.end, title: String(det.get('title') ?? b.get('title') ?? 'ប្រជុំសម្ងាត់'), place: String(b.get('roomName') ?? '') }
      const text = reminderText(item, !!link)
      const buttons = buttonsOf([
        { text: 'ផែនទី', url: room?.get('mapUrl') as string | undefined },
        { text: 'ឯកសារ', url: appUrl(`/meetings/${b.id}?tab=files`) },
        { text: 'Link', url: link },
      ])
      const users = await db().getAll(...people.map((u) => db().doc(`users/${u}`)))
      for (const u of users) {
        const chat = u.get('telegramChatId')
        if (!chat || u.get('active') === false || u.get('telegramMute') === true) continue
        try {
          await sendMessage(chat, text, buttons)
          sent++
        } catch (e) {
          logger.warn('telegram reminder failed', { uid: u.id, e: String(e) })
        }
      }
    }
  }
  return sent
}
export const meetingReminders = onSchedule({ schedule: 'every 5 minutes', timeZone: TZ, secrets: [BOT_TOKEN] }, async () => { await runReminders() })
