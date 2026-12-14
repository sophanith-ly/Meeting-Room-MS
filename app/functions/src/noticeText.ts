// Notice texts for Telegram (issue #12). The bot speaks Khmer, so these are the Khmer texts of web/src/lib/i18n-booking.ts
// (bk.n.*), copied here because functions cannot import the web app. tests/telegram.unit.test.ts fails if they drift apart.
import { kmDigits } from './letter'

export const NOTICE_KM: Record<string, string> = {
    approved: '«{title}» ត្រូវបានអនុម័ត', rejected: '«{title}» ត្រូវបានបដិសេធ៖ {reason}', cancelled: '«{title}» ត្រូវបានលុប',
    'entry-logged': '{by} បានកត់ត្រា «{title}» ក្នុងកាលវិភាគរបស់អ្នក ({when})', 'entry-changed': '{by} បានកែ «{title}» ({when})',
    'entry-deleted': '{by} បានលុប «{title}» ({when})។ ស្តារវិញបានក្នុង ៣០ ថ្ងៃ', 'entry-restored': '{by} បានស្តារ «{title}» ({when})',
    'issue-new': '{by} រាយការណ៍បញ្ហា {what} នៅ {room}', 'issue-fixed': 'បញ្ហា {what} នៅ {room} ដែលអ្នករាយការណ៍ ជួសជុលរួចហើយ។ អរគុណ',
    'task-new': '{by} ចាត់ការងារឲ្យអ្នក៖ «{title}» ផុតកំណត់ {due}', 'task-changed': '{by} បានកែការងារ «{title}» ផុតកំណត់ {due}', 'task-done': '{by} បានធ្វើរួច «{title}»', 'task-removed': '{by} បានលុបការងារ «{title}»', 'task-overdue': 'ការងារ «{title}» ហួសកំណត់ ({due})',
    'file-version': '{by} បានផ្ទុកកំណែថ្មី (v{n}) នៃ «{what}» ក្នុង «{title}»',
    'room-taken': '{room} ត្រូវបានយកដោយ {rank} ({when})។ បន្ទប់ទំនេរ៖ {free}', 'room-blocked': 'Admin បិទ {room} ({when})៖ {reason}។ សូមប្តូរបន្ទប់',
    'take-refused': 'Admin មិនយល់ព្រមឲ្យយកបន្ទប់ «{title}»',
    'booking-moved': '«{title}» ({room} {when}) ត្រូវបានផ្ទេរមកអ្នក ពី {from}',
    invited: 'អ្នកត្រូវបានអញ្ជើញ៖ «{title}» {when} {room}',
    uninvited: 'អ្នកលែងស្ថិតក្នុងបញ្ជីអ្នកចូលរួម «{title}» {when}',
    'invite-changed': 'កិច្ចប្រជុំ «{title}» បានផ្លាស់ប្តូរ៖ ឥឡូវ {when} {room}',
    'invite-cancelled': 'កិច្ចប្រជុំ «{title}» {when} ត្រូវបានបោះបង់',
    'invite-remind': 'សូមឆ្លើយការអញ្ជើញ «{title}» {when}',
    'invite-reply': '{who} ឆ្លើយ «{reply}» ចំពោះ «{title}»',
    agenda: 'របៀបវារៈ «{title}» {when} បានមកដល់',
    'letter-sign': 'សូមចុះហត្ថលេខាលិខិតអញ្ជើញ «{title}» {when}',
    'letter-signed': 'លិខិតអញ្ជើញ «{title}» បានចុះហត្ថលេខា ({ref})។ អាចផ្ញើបានហើយ',
    letter: 'លិខិតអញ្ជើញផ្លូវការ «{title}» {when} ({ref}) បានមកដល់',
    'minutes-review': '{who} បានផ្ញើកំណត់ហេតុ «{title}» {when} (កំណែទី {n}) ជូនអ្នកអនុម័ត',
    'minutes-changes': '{who} ស្នើកែកំណត់ហេតុ «{title}» {when}៖ {reason}',
    'minutes-pick': '{who} បានអនុម័តកំណត់ហេតុ «{title}» {when}។ សូមជ្រើសអ្នកទទួល',
    'minutes-shared': '{who} បានអនុម័ត និងចែកជូនកំណត់ហេតុ «{title}» {when} (កំណែទី {n})',
    'invitee-left': '{who} បានចាកចេញពី NIS ហើយត្រូវបានដកចេញពី «{title}» {when}',
    'delegate-left': 'តំណាងរបស់អ្នក {who} បានចាកចេញពី NIS។ សូមឆ្លើយការអញ្ជើញ «{title}» {when} ម្តងទៀត',
    'security-list': 'បញ្ជីភ្ញៀវ ({n} នាក់) — «{title}» {when} បន្ទប់ {room}៖ {what}',
    'security-again': 'បញ្ជីភ្ញៀវកែប្រែ ({n} នាក់) — «{title}» {when} បន្ទប់ {room}៖ {what}',
    'security-cancelled': 'កិច្ចប្រជុំ «{title}» {when} ត្រូវបានលុបចោល — ភ្ញៀវនឹងមិនមកទេ',
    'letter-outdated': 'កិច្ចប្រជុំ «{title}» បានផ្លាស់ប្តូរ។ លិខិត {ref} ត្រូវចុះហត្ថលេខាម្តងទៀត',
    'feedback-problem': '{by} រាយការណ៍បញ្ហា (ទំព័រ {what})៖ {reason}',
    'feedback-idea': '{by} ផ្តល់យោបល់ (ទំព័រ {what})៖ {reason}',
}
export const RANK_KM: Record<string, string> = {
  chair: 'ប្រធានក្រុមប្រឹក្សាភិបាល', dg: 'នាយកវិទ្យាស្ថាន', ddg: 'នាយករងវិទ្យាស្ថាន', head: 'ប្រធាននាយកដ្ឋាន', dhead: 'អនុប្រធាននាយកដ្ឋាន',
  ohead: 'ប្រធានការិយាល័យ', odhead: 'អនុប្រធានការិយាល័យ', staff: 'មន្ត្រី', assistant: 'ជំនួយការ',
}
const ISSUE_KM: Record<string, string> = { ac: 'ម៉ាស៊ីនត្រជាក់', light: 'ភ្លើង', screen: 'អេក្រង់ / ម៉ាស៊ីនបញ្ចាំង', sound: 'សំឡេង / មីក្រូ', other: 'ផ្សេងៗ' }
const REPLY_KM: Record<string, string> = { yes: 'ចូលរួម', no: 'បដិសេធ', del: 'ចាត់តំណាង', wait: 'មិនទាន់ឆ្លើយ' }
export const SECRET_KM = 'ប្រជុំសម្ងាត់'

const WD = ['អាទិត្យ', 'ច័ន្ទ', 'អង្គារ', 'ពុធ', 'ព្រហស្បតិ៍', 'សុក្រ', 'សៅរ៍']
const MON = ['មករា', 'កុម្ភៈ', 'មីនា', 'មេសា', 'ឧសភា', 'មិថុនា', 'កក្កដា', 'សីហា', 'កញ្ញា', 'តុលា', 'វិច្ឆិកា', 'ធ្នូ']
const pp = (ms: number) => new Date(ms + 7 * 3600e3) // Phnom Penh wall time, read with getUTC*
/** "ពុធ ៩ ធ្នូ" for a YYYY-MM-DD day. */
export function dayKm(date: string) {
  const d = new Date(date + 'T00:00:00Z')
  return `${WD[d.getUTCDay()]} ${kmDigits(d.getUTCDate())} ${MON[d.getUTCMonth()]}`
}
export const dayOfMs = (ms: number) => pp(ms).toISOString().slice(0, 10)
export const hmKm = (ms: number) => kmDigits(pp(ms).toISOString().slice(11, 16))
export const whenKm = (ms: number) => `${dayKm(dayOfMs(ms))} ${hmKm(ms)}`

/** The notice as the app shows it, in Khmer. Unknown kinds give null (nothing is sent). */
export function noticeText(kind: string, d: Record<string, unknown>): string | null {
  const tpl = NOTICE_KM[kind]
  if (!tpl) return null
  const s = (v: unknown) => (v === null || v === undefined ? '' : String(v))
  const free = Array.isArray(d.freeRooms) ? (d.freeRooms as { name: string }[]).map((r) => r.name).join(', ') : ''
  const p: Record<string, string> = {
    title: s(d.title ?? SECRET_KM), reason: s(d.reason) || '—', room: s(d.room), when: typeof d.start === 'number' ? whenKm(d.start) : '',
    rank: RANK_KM[s(d.rank)] ?? s(d.rank), free: free || 'គ្មាន', from: s(d.from), who: s(d.who),
    what: ISSUE_KM[s(d.kind)] ?? (typeof d.what === 'string' ? d.what : kind === 'file-version' ? 'ឯកសារសម្ងាត់' : ''),
    n: kmDigits(s(d.n)), due: typeof d.due === 'string' && d.due ? dayKm(d.due) : '', by: s(d.by), ref: s(d.ref), reply: REPLY_KM[s(d.reply)] ?? '',
  }
  return tpl.replace(/\{(\w+)\}/g, (_, k: string) => p[k] ?? '')
}

/** Where the notice leads in the app (same as noticeLink in web/src/lib/notices.ts), or null. */
export function noticePath(kind: string, bookingId: string | null): string | null {
  if (kind.startsWith('entry-')) return '/my-schedule'
  if (kind.startsWith('minutes-') && bookingId) return `/meetings/${bookingId}?tab=min`
  if (kind === 'file-version' && bookingId) return `/meetings/${bookingId}?tab=files`
  if (kind.startsWith('task-')) return bookingId ? `/meetings/${bookingId}?tab=act` : '/'
  if (kind === 'issue-new') return '/rooms?tab=issues'
  if (kind === 'issue-fixed') return '/report'
  if (bookingId && kind.startsWith('letter')) return `/meetings/${bookingId}/letter`
  if (bookingId && (kind.startsWith('invite') || ['invited', 'agenda', 'booking-moved', 'approved', 'delegate-left'].includes(kind))) return `/meetings/${bookingId}`
  return null
}
