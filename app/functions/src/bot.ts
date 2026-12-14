import { FieldValue, getFirestore } from 'firebase-admin/firestore'
import { logger } from 'firebase-functions/v2'
import { onRequest } from 'firebase-functions/v2/https'
import { normalizePhone } from './phone'
import { BOT_TOKEN, WEBHOOK_SECRET, sendMessage } from './telegram'
import { findByPhone } from './users'
import { commandOf } from './schedule'
import { handleCallback, handleReason, scheduleReply, type TgCallback } from './telegramApi'

const SHARE = 'ចែករំលែកលេខទូរស័ព្ទ'
const HELP = 'ពាក្យបញ្ជា៖\n/today — ថ្ងៃនេះ\n/tomorrow — ថ្ងៃស្អែក\n/week — សប្តាហ៍នេះ\n/nextweek — សប្តាហ៍ក្រោយ\n/month — ខែនេះ\n\nBot ក៏ផ្ញើការជូនដំណឹង កាលវិភាគម៉ោង ០៦:០០ និង ១៨:០០ និងរំលឹក ៣០ នាទីមុនប្រជុំ។'
const shareKeyboard = { keyboard: [[{ text: SHARE, request_contact: true }]], resize_keyboard: true, one_time_keyboard: true }

interface TgMessage {
  chat: { id: number }
  from?: { id: number }
  text?: string
  contact?: { phone_number: string; user_id?: number }
}

function secret(): string {
  try {
    // trim: a secret saved from a pipe (openssl rand | secrets:set) ends with a newline.
    return WEBHOOK_SECRET.value().trim()
  } catch {
    return ''
  }
}

// Telegram calls this for every message to the NIS bot.
// First-time link: /start -> "Share phone number" -> the phone is matched against the staff list.
export const telegramWebhook = onRequest({ secrets: [BOT_TOKEN, WEBHOOK_SECRET] }, async (req, res) => {
  const expected = secret()
  if (!expected || req.get('X-Telegram-Bot-Api-Secret-Token') !== expected) {
    res.status(401).send('bad secret')
    return
  }
  const msg = (req.body?.message ?? null) as TgMessage | null
  const cb = (req.body?.callback_query ?? null) as TgCallback | null
  // Finish the work before replying: Cloud Functions may stop the instance once the response is sent.
  try {
    if (cb) await handleCallback(cb)
    else if (msg) await handle(msg)
  } catch (e) {
    logger.error('bot error', e)
  }
  res.status(200).send('ok') // always 200 so Telegram does not retry
})

export async function handle(msg: TgMessage): Promise<void> {
  const chatId = msg.chat.id
  if (msg.contact) {
    // Only accept the sender's own number, not a forwarded contact card.
    if (!msg.from || msg.contact.user_id !== msg.from.id) {
      await sendMessage(chatId, 'សូមចុចប៊ូតុង «' + SHARE + '» ដើម្បីចែករំលែកលេខរបស់អ្នកផ្ទាល់។', shareKeyboard)
      return
    }
    const phone = normalizePhone(msg.contact.phone_number)
    const doc = phone ? await findByPhone(phone) : null
    if (!doc || doc.get('active') === false) {
      await sendMessage(chatId, 'រកមិនឃើញលេខនេះក្នុងបញ្ជីបុគ្គលិក NIS ទេ។ សូមទាក់ទង Admin។', { remove_keyboard: true })
      return
    }
    await doc.ref.update({ telegramChatId: chatId, telegramUserId: msg.from.id, telegramLinkedAt: FieldValue.serverTimestamp() })
    await sendMessage(chatId, `សួស្តី ${doc.get('name')}។ គណនី NIS របស់អ្នកបានភ្ជាប់ជាមួយ Telegram ហើយ។ ឥឡូវអ្នកអាចចូលប្រព័ន្ធដោយលេខទូរស័ព្ទ។\n\n${HELP}`, { remove_keyboard: true })
    return
  }
  // The reason for a "no" the bot asked for (issue #13).
  if (msg.from && msg.text && !commandOf(msg.text) && (await handleReason(msg.from.id, chatId, msg.text))) return
  // Schedule commands (issue #12): only for a chat that is linked to an active staff account.
  const cmd = commandOf(msg.text)
  if (cmd || /^\/help\b/.test(msg.text ?? '')) {
    const u = (await getFirestore().collection('users').where('telegramChatId', '==', chatId).limit(1).get()).docs[0]
    if (!u || u.get('active') === false) {
      await sendMessage(chatId, 'សូមភ្ជាប់គណនី NIS របស់អ្នកជាមុនសិន។', shareKeyboard)
      return
    }
    await sendMessage(chatId, cmd ? await scheduleReply(u.id, cmd) : HELP)
    return
  }
  await sendMessage(chatId, 'សូមស្វាគមន៍មកកាន់ NIS Bot។ ចុចប៊ូតុងខាងក្រោមដើម្បីភ្ជាប់គណនីរបស់អ្នក។', shareKeyboard)
}
