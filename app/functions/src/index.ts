import { initializeApp } from 'firebase-admin/app'
import { setGlobalOptions } from 'firebase-functions/v2'
import { onRequest } from 'firebase-functions/v2/https'

initializeApp()
setGlobalOptions({ region: 'asia-southeast1' })

// Health check so the emulator and deploy have one working function.
// Next in M1: requestCode / verifyCode (Telegram OTP -> custom token with role claims),
// and the Telegram bot webhook. See the Phase 1 feature spec.
export const health = onRequest((_req, res) => {
  res.json({ ok: true, service: 'nis-meetings' })
})
