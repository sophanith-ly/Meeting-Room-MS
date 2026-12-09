// Guest list for the security post (issue #2): the day before, again on changes, and on the organiser's request.
// See security.ts for the rules. Telegram goes to settings/security (set by Admin); the in-app notice goes to staff
// with the security_post permission. bookingDetails/{id}.securitySent records what was last sent.
import { FieldValue, getFirestore, Timestamp } from 'firebase-admin/firestore'
import { logger } from 'firebase-functions/v2'
import { HttpsError as BaseError, onCall, type CallableRequest, type FunctionsErrorCode } from 'firebase-functions/v2/https'
import { onSchedule } from 'firebase-functions/v2/scheduler'
import { isOrganiser } from './meeting'
import { dueDaily, followUp, guestLine, hashOf, listOf, messageOf, tomorrowOf, type SecGuest, type SecMeeting, type SecSent } from './security'
import { BOT_TOKEN, sendMessage } from './telegram'

class HttpsError extends BaseError {
  constructor(code: FunctionsErrorCode, reason: string) {
    super(code, reason, { reason })
  }
}
const db = () => getFirestore()
type Kind = 'list' | 'again' | 'cancelled'

async function load(id: string) {
  const [bs, det] = await Promise.all([db().doc(`bookings/${id}`).get(), db().doc(`bookingDetails/${id}`).get()])
  if (!bs.exists) return null
  const b = bs.data() as SecMeeting & { bookedBy: string; onBehalfOf: string | null }
  const guests = ((det.get('guests') ?? []) as SecGuest[]).filter((g) => g?.name)
  const sent = (det.get('securitySent') ?? null) as SecSent | null
  return { b, guests, sent, det }
}

/** Send the list (or the cancellation) to the security post. Returns how many places it reached; 0 when none is set up. */
export async function sendSecurity(id: string, kind: Kind, by: string): Promise<{ telegram: boolean; staff: number; chat: boolean }> {
  const m = await load(id)
  if (!m) return { telegram: false, staff: 0, chat: false }
  const l = listOf(m.b, m.guests)
  const chat = String((await db().doc('settings/security').get()).get('telegramChatId') ?? '').trim()
  const staff = (await db().collection('users').where('perms.security_post', '==', true).where('active', '==', true).get()).docs.map((d) => d.id)
  if (!chat && !staff.length) {
    logger.warn('no security post set up', { id })
    return { telegram: false, staff: 0, chat: false }
  }
  let telegram = false
  if (chat) {
    try {
      await sendMessage(chat, messageOf(l, kind))
      telegram = true
    } catch (e) {
      logger.error('security message failed', e)
    }
  }
  const batch = db().batch()
  const start = l.slots[0]?.start ?? null
  for (const uid of staff) {
    batch.set(db().collection('notifications').doc(), {
      uid, kind: `security-${kind}`, bookingId: id, read: false, at: FieldValue.serverTimestamp(),
      data: { title: l.title, room: l.roomName, start, what: guestLine(l), n: String(l.guests.length) },
    })
  }
  const now = Date.now()
  batch.set(m.det.ref, { securitySent: { at: now, hash: hashOf(l), n: l.guests.length, kind, cancelled: kind === 'cancelled', telegram, staff: staff.length, chat: !!chat } }, { merge: true })
  batch.set(db().collection('auditLog').doc(), { action: 'security-' + kind, uid: by, at: new Date(), bookingId: id, guests: l.guests.length, telegram, staff: staff.length })
  await batch.commit()
  return { telegram, staff: staff.length, chat: !!chat }
}

/** After a meeting changed (saved, moved, cancelled): send again only if the list was already sent and changed. */
export async function securityFollowUp(id: string, by: string) {
  try {
    const m = await load(id)
    if (!m) return
    const what = followUp(m.b, m.guests, m.sent, Date.now())
    if (what) await sendSecurity(id, what, by)
  } catch (e) {
    logger.error('security follow-up failed', { id, e })
  }
}

/** Every afternoon: tomorrow's approved meetings with guests whose list has not been sent yet. */
export const securityDaily = onSchedule({ schedule: 'every day 16:00', timeZone: 'Asia/Phnom_Penh', secrets: [BOT_TOKEN] }, async () => {
  await runDaily(Date.now())
})
export async function runDaily(now: number) {
  const day = tomorrowOf(now)
  const from = Date.parse(`${day}T00:00:00+07:00`)
  const s = await db().collection('bookings').where('status', '==', 'approved')
    .where('start', '>=', Timestamp.fromMillis(from)).where('start', '<', Timestamp.fromMillis(from + 86400e3)).get()
  let n = 0
  for (const d of s.docs) {
    const m = await load(d.id)
    if (m && dueDaily(m.b, m.guests, m.sent, now)) {
      await sendSecurity(d.id, 'list', 'system')
      n++
    }
  }
  logger.info('security lists sent', { day, n })
  return n
}

/** The organiser sends the list now ("Send again" on the meeting page). */
export const resendSecurity = onCall({ secrets: [BOT_TOKEN] }, async (req: CallableRequest) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'signed-out')
  const id = typeof (req.data as { id?: unknown })?.id === 'string' ? (req.data as { id: string }).id : ''
  const m = id ? await load(id) : null
  if (!m) throw new HttpsError('not-found', 'booking-missing')
  if (!isOrganiser(m.b, req.auth.uid, false)) throw new HttpsError('permission-denied', 'not-organiser')
  if (m.b.status !== 'approved') throw new HttpsError('failed-precondition', 'not-approved')
  if (!m.guests.length) throw new HttpsError('failed-precondition', 'no-guests')
  // "Changed" only when it differs from what the security post already has; otherwise it is the same list again.
  const changed = !!m.sent && !m.sent.cancelled && m.sent.hash !== hashOf(listOf(m.b, m.guests))
  const r = await sendSecurity(id, changed ? 'again' : 'list', req.auth.uid)
  if (!r.telegram && !r.staff) throw new HttpsError('failed-precondition', r.chat ? 'telegram-failed' : 'no-security-post')
  return r
})
