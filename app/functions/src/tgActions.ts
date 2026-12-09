// Buttons inside Telegram messages (issue #13): answer an invitation, approve or reject a booking.
// Pure, so it is unit-tested (test/tgActions.test.ts). The work itself is done by answerInvite / decide,
// the same functions the app calls, so the checks are the same.
import { kmDigits } from './letter'
import { dayKm, dayOfMs, hmKm } from './noticeText'

export type Act = { kind: 'inv'; yes: boolean; id: string } | { kind: 'bk'; yes: boolean; id: string }
const ID = /^[A-Za-z0-9_-]{1,40}$/

/** Telegram allows 64 bytes of callback data: "inv:y:<id>" fits any Firestore id. */
export const dataOf = (a: Act) => `${a.kind}:${a.yes ? 'y' : 'n'}:${a.id}`
export function actOf(data: unknown): Act | null {
  const m = typeof data === 'string' ? /^(inv|bk):([yn]):(.+)$/.exec(data) : null
  if (!m || !ID.test(m[3])) return null
  return { kind: m[1] as 'inv' | 'bk', yes: m[2] === 'y', id: m[3] }
}

type Button = { text: string; url?: string; callback_data?: string }
export type Markup = { inline_keyboard: Button[][] } | undefined
/** Puts a row of action buttons above any link buttons. */
export const withRow = (markup: Markup, row: Button[]): Markup => ({ inline_keyboard: [row, ...(markup?.inline_keyboard ?? [])] })
export const inviteRow = (id: string): Button[] => [
  { text: 'ចូលរួម', callback_data: dataOf({ kind: 'inv', yes: true, id }) },
  { text: 'មិនចូលរួម', callback_data: dataOf({ kind: 'inv', yes: false, id }) },
]
export const decideRow = (id: string): Button[] => [
  { text: 'អនុម័ត', callback_data: dataOf({ kind: 'bk', yes: true, id }) },
  { text: 'បដិសេធ', callback_data: dataOf({ kind: 'bk', yes: false, id }) },
]
/** Notices that get the invitation buttons. */
export const INVITE_KINDS = ['invited', 'invite-remind']

/** "No" needs a reason, as in the app: the bot asks for it and waits this long for the reply. */
export const REASON_WAIT_MS = 15 * 60e3
export const needsReason = (a: Act) => !a.yes
export const askReason = (a: Act) => (a.kind === 'inv' ? 'សូមសរសេរមូលហេតុដែលមិនចូលរួម (ឬ /cancel)។' : 'សូមសរសេរមូលហេតុបដិសេធ (ឬ /cancel)។')

export const doneText = (a: Act, reason = '') => {
  const what = a.kind === 'inv' ? (a.yes ? '✅ បានឆ្លើយ៖ ចូលរួម' : '❌ បានឆ្លើយ៖ មិនចូលរួម') : a.yes ? '✅ បានអនុម័ត' : '❌ បានបដិសេធ'
  return reason ? `${what} — ${reason}` : what
}

const ERR_KM: Record<string, string> = {
  'meeting-closed': 'កិច្ចប្រជុំនេះត្រូវបានលុប ឬបិទហើយ។',
  'meeting-over': 'កិច្ចប្រជុំនេះបានបញ្ចប់ហើយ។',
  'already-delegated': 'អ្នកបានចាត់តំណាងរួចហើយ។ កែក្នុងប្រព័ន្ធ។',
  'invite-missing': 'រកមិនឃើញការអញ្ជើញនេះទេ។',
  'not-pending': 'សំណើនេះត្រូវបានសម្រេចរួចហើយ។',
  'booking-missing': 'រកមិនឃើញសំណើនេះទេ។',
  own: 'អ្នកមិនអាចអនុម័តការកក់របស់ខ្លួនឯងបានទេ។',
  'not-approver': 'អ្នកមិនមានសិទ្ធិអនុម័តទេ។',
  'not-linked': 'សូមភ្ជាប់គណនី NIS របស់អ្នកជាមុនសិន។',
  expired: 'ផុតពេលហើយ។ សូមចុចប៊ូតុងម្តងទៀត។',
}
export const errText = (reason: string) => ERR_KM[reason] ?? 'មិនអាចធ្វើបានទេ។ សូមសាកក្នុងប្រព័ន្ធ។'

/** The message approvers get for a new request. Confidential titles never go to approvers. */
export function requestText(b: { title: string | null; secret: boolean; slots: { start: number; end: number }[]; roomName: string | null; forName?: string; days?: number }) {
  const s = b.slots[0]
  const when = `${dayKm(dayOfMs(s.start))} ${hmKm(s.start)}–${hmKm(s.end)}${b.slots.length > 1 ? ` (${kmDigits(b.slots.length)} ថ្ងៃ)` : ''}`
  return `📝 សំណើកក់បន្ទប់៖ «${b.secret ? 'ប្រជុំសម្ងាត់' : b.title ?? ''}»\n${when}${b.roomName ? ` · ${b.roomName}` : ''}${b.forName ? `\nសម្រាប់៖ ${b.forName}` : ''}`
}
