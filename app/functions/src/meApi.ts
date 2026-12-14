// Settings page (UX review, 14 Dec 2026): what a signed-in person may change about their own account.
// users/{uid} is Admin-only in firestore.rules, so these two small calls do it for them.
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { HttpsError as BaseError, onCall, type FunctionsErrorCode } from 'firebase-functions/v2/https'

class HttpsError extends BaseError {
  constructor(code: FunctionsErrorCode, reason: string) {
    super(code, reason, { reason })
  }
}
const db = () => getFirestore()

/** Telegram messages on or off. Notices still appear in the app (and by push) either way. */
export const setMyPrefs = onCall(async (req) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'signed-out')
  const mute = (req.data as { telegramMute?: unknown })?.telegramMute
  if (typeof mute !== 'boolean') throw new HttpsError('invalid-argument', 'bad-input')
  await db().doc(`users/${req.auth.uid}`).update({ telegramMute: mute })
  return { telegramMute: mute }
})

/**
 * «Sign out of all devices»: every other phone or computer loses its session at its next token refresh
 * (within the hour), and stops getting push notices now. The device that asked signs out by itself.
 */
export const signOutEverywhere = onCall(async (req) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'signed-out')
  const uid = req.auth.uid
  await getAuth().revokeRefreshTokens(uid)
  const tokens = await db().collection('pushTokens').where('uid', '==', uid).get()
  await Promise.all(tokens.docs.map((d) => d.ref.delete()))
  return { devices: tokens.size }
})
