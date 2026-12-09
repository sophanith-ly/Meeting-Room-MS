import { logger } from 'firebase-functions/v2'
import { defineSecret } from 'firebase-functions/params'
import { getFirestore } from 'firebase-admin/firestore'

export const BOT_TOKEN = defineSecret('TELEGRAM_BOT_TOKEN')
export const WEBHOOK_SECRET = defineSecret('TELEGRAM_WEBHOOK_SECRET')

export const inEmulator = process.env.FUNCTIONS_EMULATOR === 'true'

function token(): string {
  try {
    return BOT_TOKEN.value()
  } catch {
    return ''
  }
}

// In the emulator the token "dev" (functions/.secret.local) logs messages instead of sending them.
export async function sendMessage(chatId: number | string, text: string, replyMarkup?: unknown): Promise<void> {
  const t = token()
  if (!t || t === 'dev') {
    if (!inEmulator) throw new Error('TELEGRAM_BOT_TOKEN is not set')
    logger.info(`[telegram dev] to ${chatId}: ${text}`)
    // Kept in the emulator only, so tests can read what would have been sent.
    await getFirestore().collection('_telegramOutbox').add({ chatId, text, replyMarkup: replyMarkup ? JSON.stringify(replyMarkup) : null, at: Date.now() })
    return
  }
  const res = await fetch(`https://api.telegram.org/bot${t}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text, reply_markup: replyMarkup, protect_content: true }),
  })
  if (!res.ok) throw new Error(`Telegram sendMessage failed: ${res.status} ${await res.text()}`)
}
