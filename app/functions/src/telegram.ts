import { logger } from 'firebase-functions/v2'
import { defineSecret } from 'firebase-functions/params'
import { getFirestore } from 'firebase-admin/firestore'

export const BOT_TOKEN = defineSecret('TELEGRAM_BOT_TOKEN')
export const WEBHOOK_SECRET = defineSecret('TELEGRAM_WEBHOOK_SECRET')

export const inEmulator = process.env.FUNCTIONS_EMULATOR === 'true'

function token(): string {
  try {
    // trim: a secret saved from a pipe or a paste can end with a newline.
    return BOT_TOKEN.value().trim()
  } catch {
    return ''
  }
}

// In the emulator the token "dev" (functions/.secret.local) logs messages instead of sending them,
// and keeps them in _telegramOutbox so tests can read what would have been sent.
async function call(method: string, body: Record<string, unknown>): Promise<void> {
  const t = token()
  if (!t || t === 'dev') {
    if (!inEmulator) throw new Error('TELEGRAM_BOT_TOKEN is not set')
    logger.info(`[telegram dev] ${method} to ${body.chat_id ?? body.callback_query_id}: ${body.text ?? ''}`)
    const markup = body.reply_markup
    await getFirestore().collection('_telegramOutbox').add({
      method, chatId: body.chat_id ?? null, messageId: body.message_id ?? null, text: body.text ?? null,
      replyMarkup: markup ? JSON.stringify(markup) : null, at: Date.now(),
    })
    return
  }
  const res = await fetch(`https://api.telegram.org/bot${t}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(`Telegram ${method} failed: ${res.status} ${await res.text()}`)
}

export const sendMessage = (chatId: number | string, text: string, replyMarkup?: unknown) =>
  call('sendMessage', { chat_id: chatId, text, reply_markup: replyMarkup, protect_content: true })

/** The small notice Telegram shows after a button is pressed. */
export const answerCallback = (id: string, text: string) => call('answerCallbackQuery', { callback_query_id: id, text })

/** Rewrites a message the bot sent, e.g. to take its buttons away once used. */
export const editMessage = (chatId: number, messageId: number, text: string) =>
  call('editMessageText', { chat_id: chatId, message_id: messageId, text })
