// pushTokens/{token}: uid, at — one per browser or installed app that turned push on. Written only here.
// Every in-app notice is also pushed to the person's devices (notifyPush), as it is sent to Telegram.
import { getFirestore } from 'firebase-admin/firestore'
import { getMessaging } from 'firebase-admin/messaging'
import { logger } from 'firebase-functions/v2'
import { onDocumentCreated } from 'firebase-functions/v2/firestore'
import { HttpsError as BaseError, onCall, type FunctionsErrorCode } from 'firebase-functions/v2/https'
import { noticePath, noticeText } from './noticeText'
import { DEAD, MAX_DEVICES, okToken, pushOf } from './push'
import { inEmulator } from './telegram'
import { APP_URL } from './telegramApi'

class HttpsError extends BaseError {
  constructor(code: FunctionsErrorCode, reason: string) {
    super(code, reason, { reason })
  }
}
const db = () => getFirestore()

export const savePushToken = onCall(async (req) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'signed-out')
  const token = (req.data as { token?: unknown })?.token
  if (!okToken(token)) throw new HttpsError('invalid-argument', 'token-bad')
  const uid = req.auth.uid
  const mine = await db().collection('pushTokens').where('uid', '==', uid).get()
  // Keep the newest few devices; an old phone that is never used again drops off.
  const old = mine.docs.filter((d) => d.id !== token).sort((a, b) => Number(b.get('at')) - Number(a.get('at'))).slice(MAX_DEVICES - 1)
  await Promise.all(old.map((d) => d.ref.delete()))
  await db().doc(`pushTokens/${token}`).set({ uid, at: Date.now() })
  return { devices: Math.min(mine.size + (mine.docs.some((d) => d.id === token) ? 0 : 1), MAX_DEVICES) }
})

/** Turning push off, or signing out on this device. Only one's own token can be removed. */
export const dropPushToken = onCall(async (req) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'signed-out')
  const token = (req.data as { token?: unknown })?.token
  if (!okToken(token)) return { removed: false }
  const ref = db().doc(`pushTokens/${token}`)
  const s = await ref.get()
  if (!s.exists || s.get('uid') !== req.auth.uid) return { removed: false }
  await ref.delete()
  return { removed: true }
})

export const notifyPush = onDocumentCreated('notifications/{id}', async (event) => {
  const n = event.data?.data()
  if (!n?.uid) return
  const tokens = (await db().collection('pushTokens').where('uid', '==', n.uid).get()).docs.map((d) => d.id)
  if (!tokens.length) return
  const u = await db().doc(`users/${n.uid}`).get()
  if (u.get('active') === false) return
  const text = noticeText(String(n.kind), (n.data ?? {}) as Record<string, unknown>)
  if (!text) return
  let base = ''
  try { base = APP_URL.value().replace(/\/$/, '') } catch { base = '' }
  const path = noticePath(String(n.kind), (n.bookingId as string) ?? null)
  const msg = pushOf(text, base && path ? base + path : null)
  if (inEmulator) {
    // FCM has no emulator: keep what would have been sent, for the tests.
    await db().collection('_pushOutbox').add({ uid: n.uid, tokens, body: msg.notification.body, link: msg.data.link, at: Date.now() })
    return
  }
  const res = await getMessaging().sendEachForMulticast({ tokens, ...msg })
  const dead = res.responses.flatMap((r, i) => (r.error && DEAD.includes(r.error.code) ? [tokens[i]] : []))
  await Promise.all(dead.map((t) => db().doc(`pushTokens/${t}`).delete()))
  if (res.failureCount) logger.warn('push failed', { uid: n.uid, failed: res.failureCount, dead: dead.length })
})
