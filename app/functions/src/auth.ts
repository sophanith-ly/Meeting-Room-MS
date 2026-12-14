import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { logger } from 'firebase-functions/v2'
import { HttpsError as BaseError, onCall, type FunctionsErrorCode } from 'firebase-functions/v2/https'

// The reason key is sent in details so the app can show its own Khmer or English message.
class HttpsError extends BaseError {
  constructor(code: FunctionsErrorCode, reason: string) {
    super(code, reason, { reason })
  }
}
import { canResend, checkCode, makeRecord, newCode, type CodeRecord } from './otp'
import { normalizePhone } from './phone'
import { BOT_TOKEN, inEmulator, sendMessage } from './telegram'
import { syncClaimsFor } from './claimsSync'
import { findByPhone, type StaffUser } from './users'

const codes = () => getFirestore().collection('loginCodes')

function phoneFrom(data: unknown): string {
  const phone = normalizePhone(String((data as { phone?: unknown })?.phone ?? ''))
  if (!phone) throw new HttpsError('invalid-argument', 'bad-phone')
  return phone
}

// For trying the app by hand on the emulators: DEV_LOGIN_CODE=123456 in functions/.env.local
// makes every sign-in code that value. Ignored outside the emulator, so the real site never uses it.
function devLoginCode(): string | undefined {
  const fixed = process.env.DEV_LOGIN_CODE ?? ''
  return inEmulator && /^\d{6}$/.test(fixed) ? fixed : undefined
}

// Step 1: send a 6-digit code to the staff member's linked Telegram.
export const requestCode = onCall({ secrets: [BOT_TOKEN] }, async (req) => {
  const phone = phoneFrom(req.data)
  const doc = await findByPhone(phone)
  const user = doc?.data() as StaffUser | undefined
  if (!doc || !user || user.active === false) throw new HttpsError('not-found', 'not-staff')
  if (!user.telegramChatId) throw new HttpsError('failed-precondition', 'telegram-not-linked')

  const ref = codes().doc(phone)
  const now = Date.now()
  const code = devLoginCode() ?? newCode()
  await getFirestore().runTransaction(async (tx) => {
    const prev = (await tx.get(ref)).data() as CodeRecord | undefined
    if (!canResend(prev, now)) throw new HttpsError('resource-exhausted', 'wait-before-resend')
    const rec = { ...makeRecord(code, now), uid: doc.id, ...(inEmulator ? { devCode: code } : {}) }
    tx.set(ref, rec)
  })
  await sendMessage(user.telegramChatId, `លេខកូដចូលប្រព័ន្ធ NIS៖ ${code}\nប្រើបានក្នុង ៥ នាទី។ កុំប្រាប់អ្នកណា។`)
  return { sent: true }
})

// Step 2: check the code and return a custom token carrying the staff member's role.
export const verifyCode = onCall(async (req) => {
  const phone = phoneFrom(req.data)
  const code = String((req.data as { code?: unknown })?.code ?? '')
  if (!/^\d{6}$/.test(code)) throw new HttpsError('invalid-argument', 'bad-code')

  const ref = codes().doc(phone)
  const uid = await getFirestore().runTransaction(async (tx) => {
    const snap = await tx.get(ref)
    const rec = snap.data() as (CodeRecord & { uid: string }) | undefined
    const result = checkCode(rec, code, Date.now())
    if (result === 'wrong') tx.update(ref, { attempts: (rec?.attempts ?? 0) + 1 })
    if (result !== 'ok') return { error: result }
    tx.update(ref, { used: true })
    return { uid: rec!.uid }
  })
  if ('error' in uid) throw new HttpsError(uid.error === 'wrong' ? 'permission-denied' : 'deadline-exceeded', `code-${uid.error}`)

  const userSnap = await getFirestore().collection('users').doc(uid.uid).get()
  const user = userSnap.data() as StaffUser | undefined
  if (!user || user.active === false) throw new HttpsError('not-found', 'not-staff')
  // Claims live on the Auth user (kept in sync by claimsSync), not in the custom token,
  // so a permission change reaches an open session without signing in again.
  await syncClaimsFor(uid.uid, true)
  const token = await getAuth().createCustomToken(uid.uid)
  logger.info('sign-in', { uid: uid.uid })
  await getFirestore().collection('auditLog').add({ action: 'sign-in', uid: uid.uid, at: new Date() })
  return { token }
})
