// Official letter text in Khmer (spec M3 §2). The letter is always in Khmer, whatever language the app shows.
// No Firebase imports here, so the wording is unit-tested.
import { ANIMALS, lunarDate, lunarKm, SAKS } from './lunar'
export interface Slot { start: number; end: number }
export type QrKind = 'att' | 'map' | 'online' | 'docs' | 'verify'
export const QR_KINDS: QrKind[] = ['att', 'map', 'online', 'docs', 'verify']
/** The two ticks left (the same list as functions/src/letter.ts): the letterhead, and the signing date (off = by hand). */
export type ShowKind = 'logo' | 'signDate'
export const SHOW_KINDS: ShowKind[] = ['logo', 'signDate']
export const ALL_SHOWN: Record<ShowKind, boolean> = { logo: true, signDate: true }
export interface LetterDoc {
  bookingId: string
  mode: 'per' | 'one'
  qr: Record<QrKind, boolean>
  signerUid: string
  signerName: string
  subject: string
  to: string
  body: string
  phone?: string
  cite?: string
  note?: string
  closing?: string
  chair?: string
  copyTo?: string
  place?: string
  dress?: string
  online?: string
  agenda?: string
  /** logo, signDate; older letters may also have row ticks (cite, place, …), read by infoText. */
  show?: Partial<Record<string, boolean>>
  status: 'draft' | 'waiting' | 'signed'
  number: number | null
  ref: string | null
  verifyId: string | null
  signedAt: number | null
  signerTitle?: string[]
  facts: Facts | null
  outdated: boolean
  sentAt: number | null
  sentTo?: number
  revokedRefs?: string[]
}
export interface Facts {
  title: string
  slots: Slot[]
  roomName: string | null
  roomFloor: string | null
  mapUrl: string | null
  platform: string
  link: string
  address: string
  dress: string
  chairName: string | null
  chairTitle: string | null
  agenda?: string[]
}

const KM = '០១២៣៤៥៦៧៨៩'
export const km = (v: string | number) => String(v).replace(/[0-9]/g, (d) => KM[Number(d)])
const MONTHS = ['មករា', 'កុម្ភៈ', 'មីនា', 'មេសា', 'ឧសភា', 'មិថុនា', 'កក្កដា', 'សីហា', 'កញ្ញា', 'តុលា', 'វិច្ឆិកា', 'ធ្នូ']
const DAYS = ['អាទិត្យ', 'ច័ន្ទ', 'អង្គារ', 'ពុធ', 'ព្រហស្បតិ៍', 'សុក្រ', 'សៅរ៍']
const pp = (ms: number) => new Date(ms + 7 * 3600e3) // Phnom Penh wall time, read with getUTC*
const two = (n: number) => String(n).padStart(2, '0')
export const hm = (ms: number) => km(`${two(pp(ms).getUTCHours())}:${two(pp(ms).getUTCMinutes())}`)
export const weekday = (ms: number) => DAYS[pp(ms).getUTCDay()]
/** "ថ្ងៃព្រហស្បតិ៍ ទី០៣ ខែធ្នូ ឆ្នាំ២០២៦" */
export function dateLong(ms: number, withDay = true) {
  const d = pp(ms)
  return `${withDay ? `ថ្ងៃ${weekday(ms)} ` : 'ថ្ងៃ'}ទី${km(two(d.getUTCDate()))} ខែ${MONTHS[d.getUTCMonth()]} ឆ្នាំ${km(d.getUTCFullYear())}`
}
const DOTS = '..........'
/**
 * The signing date left for the signer to write by hand: the day and lunar month always blank, the solar day too.
 * The year parts and the solar month are printed from the day of printing, unless they change within the next
 * `days` days (New Year changes the animal, ថ្ងៃឡើងស័ក the ស័ក, ១រោច ពិសាខ the ព.ស., the month end the solar month),
 * since the letter may be signed after that day. `dayDots` and `monthDots` are shorter where the column is narrow (the report's
 * signatures), so the ព.ស. stays on the lunar line.
 */
export function handDate(ms: number, days = 7, monthDots = 20, dayDots = 30): { lunar: string; solar: string } {
  const at = (t: number) => { const d = pp(t); return { d, l: lunarDate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes()) } }
  const a = at(ms)
  const z = at(ms + days * 86400e3)
  const same = (x: unknown, y: unknown, v: string) => (x === y ? v : DOTS)
  const animal = same(a.l.animal, z.l.animal, ANIMALS[a.l.animal])
  const sak = a.l.sak === z.l.sak ? SAKS[a.l.sak] : DOTS + 'ស័ក'
  const be = a.l.be === z.l.be ? km(a.l.be) : ' ' + DOTS
  const month = same(a.d.getUTCMonth(), z.d.getUTCMonth(), MONTHS[a.d.getUTCMonth()])
  const year = same(a.d.getUTCFullYear(), z.d.getUTCFullYear(), km(a.d.getUTCFullYear()))
  return {
    // Room to write: the lunar day (e.g. ព្រហស្បតិ៍ ១៥កើត) is the longest, then the lunar month, then the solar day.
    lunar: `ថ្ងៃ${'.'.repeat(dayDots)} ខែ${'.'.repeat(monthDots)} ឆ្នាំ${animal} ${sak} ព.ស.${be}`,
    solar: `រាជធានីភ្នំពេញ ថ្ងៃទី${'.'.repeat(8)}ខែ${month} ឆ្នាំ${year}`,
  }
}
/** "ម៉ោង ១០:៣០ ដល់ ១២:០០ ថ្ងៃព្រហស្បតិ៍ ទី០៣ ខែធ្នូ ឆ្នាំ២០២៦", or a range of days for a workshop. */
export function whenLine(slots: Slot[]) {
  if (!slots.length) return ''
  const a = slots[0]
  const z = slots[slots.length - 1]
  const time = `ម៉ោង ${hm(a.start)} ដល់ ${hm(a.end)}`
  return slots.length === 1 ? `${time} ${dateLong(a.start)}` : `${time} ចាប់ពី${dateLong(a.start)} ដល់${dateLong(z.start)}`
}
/** "ម៉ោង ៩:០០ ព្រឹក", "ម៉ោង ២:៣០ រសៀល", "ម៉ោង ៥:០០ ល្ងាច" (Phnom Penh time). */
export function startTime(ms: number) {
  const d = pp(ms)
  const h = d.getUTCHours()
  const part = h < 12 ? 'ព្រឹក' : h < 17 ? 'រសៀល' : 'ល្ងាច'
  return `ម៉ោង ${km(`${h % 12 || 12}:${two(d.getUTCMinutes())}`)} ${part}`
}
/**
 * The date row of a letter: the lunar date, the solar date it falls on, then the start time only.
 * "ថ្ងៃព្រហស្បតិ៍ ៨កើត ខែមិគសិរ ឆ្នាំមមី អដ្ឋស័ក ព.ស.២៥៧០ ត្រូវនឹងថ្ងៃទី១៧ ខែធ្នូ ឆ្នាំ២០២៦ វេលាម៉ោង ៩:០០ ព្រឹក"
 * A workshop over several days runs from the first day to the last.
 */
export function dateLine(slots: Slot[]) {
  if (!slots.length) return ''
  const a = slots[0]
  const z = slots[slots.length - 1]
  const first = `${lunarKm(a.start)} ត្រូវនឹង${dateLong(a.start, false)}`
  const days = dayKey(a.start) === dayKey(z.start) ? first : `ចាប់ពី${first} ដល់${dateLong(z.start)}`
  return `${days} វេលា${startTime(a.start)}`
}
const dayKey = (ms: number) => Math.floor((ms + 7 * 3600e3) / 86400e3)
/** What to wear when the organiser left it empty. */
export const DEFAULT_DRESS = 'ឈុតផ្លូវការ'
/** A line left blank to be written by hand. */
export const BLANK = '……………………………'
/** "012 345 678" from "+85512345678" (or as typed, if it is not a Cambodian number). */
export function localPhone(p: string | null | undefined): string {
  const d = String(p ?? '').replace(/[^\d+]/g, '')
  const m = /^(?:\+?855|0)(\d{8,9})$/.exec(d)
  if (!m) return String(p ?? '').trim()
  const n = '0' + m[1]
  return `${n.slice(0, 3)} ${n.slice(3, 6)} ${n.slice(6)}`
}
/** The rows under the opening, each a box on the form; an empty box leaves its row off (the date always stays). */
export type InfoKind = 'agenda' | 'place' | 'dress' | 'phone' | 'online'
export const INFO_KINDS: InfoKind[] = ['agenda', 'place', 'dress', 'phone', 'online']
export type InfoText = Record<InfoKind, string>
type InfoFacts = Pick<Facts, 'roomName' | 'roomFloor' | 'address' | 'platform' | 'link' | 'dress' | 'agenda'>
/** What the boxes start with, from the meeting: the topics numbered, the venue, dress (formal unless given), online. */
export function infoDefaults(f: InfoFacts, phone = ''): InfoText {
  const topics = (f.agenda ?? []).filter(Boolean)
  return {
    agenda: topics.map((x, i) => `${km(i + 1)}. ${x}`).join('\n'),
    place: f.roomName ? `បន្ទប់ប្រជុំ${f.roomName}${f.roomFloor ? ` ជាន់ទី${km(f.roomFloor)}` : ''} វិទ្យាស្ថានជាតិស្ថិតិ` : f.address,
    dress: f.dress || DEFAULT_DRESS,
    phone,
    online: [f.platform, f.link].filter(Boolean).join(' · '),
  }
}
/**
 * The text of each row of a letter. Letters saved before the boxes existed have no text for the agenda, venue, dress
 * and online: those come from the meeting, unless their old tick was off.
 */
export function infoText(l: Partial<Record<InfoKind, string>> & { show?: Partial<Record<string, boolean>> }, f: InfoFacts): InfoText {
  const d = infoDefaults(f, l.phone ?? '')
  return Object.fromEntries(INFO_KINDS.map((k) => [k, typeof l[k] === 'string' ? l[k] : l.show?.[k] === false ? '' : d[k]])) as InfoText
}
/** The rows: the agenda, the date, venue, dress, the contact phone in Khmer digits, then online. */
export function infoRows(slots: Slot[], x: Partial<InfoText>) {
  const rows: { k: string; v: string }[] = []
  const v = (k: InfoKind) => (x[k] ?? '').trim()
  if (v('agenda')) rows.push({ k: 'របៀបវារៈ៖', v: v('agenda') })
  rows.push({ k: 'កាលបរិច្ឆេទ៖', v: dateLine(slots) })
  if (v('place')) rows.push({ k: 'ទីតាំងប្រារព្ធពិធី៖', v: v('place') })
  if (v('dress')) rows.push({ k: 'សម្លៀកបំពាក់៖', v: v('dress') })
  if (v('phone')) rows.push({ k: 'ទូរស័ព្ទទំនាក់ទំនង៖', v: km(v('phone')) })
  if (v('online')) rows.push({ k: 'តាមអនឡាញ៖', v: v('online') })
  return rows
}
// Ranks as written on letters; the same list as functions/src/letter.ts, so the preview matches what is signed.
const RANK_KM: Record<string, string> = {
  chair: 'ប្រធានវិទ្យាស្ថាន', dg: 'នាយកវិទ្យាស្ថាន', ddg: 'នាយករង', head: 'ប្រធាននាយកដ្ឋាន', dhead: 'អនុប្រធាននាយកដ្ឋាន',
  ohead: 'ប្រធានការិយាល័យ', odhead: 'អនុប្រធានការិយាល័យ', staff: 'មន្ត្រី', assistant: 'ជំនួយការ',
}
export const rankKm = (rank: string) => RANK_KM[rank] ?? ''
/** "ប្រធាននាយកដ្ឋាន នាយកដ្ឋានរដ្ឋបាល…" for staff; leaders belong to the institute, not a department. */
export const positionKm = (rank: string, deptName: string) =>
  [rankKm(rank), ['chair', 'dg', 'ddg'].includes(rank) ? 'វិទ្យាស្ថានជាតិស្ថិតិ' : deptName].filter(Boolean).join(' ')
/** The title under the signature, as the server writes it when signing. */
export const signerTitleOf = (rank: string, deptName: string) =>
  rank === 'dg' ? ['នាយកវិទ្យាស្ថានជាតិស្ថិតិ'] : ['ជ.នាយកវិទ្យាស្ថានជាតិស្ថិតិ', [rankKm(rank), rank === 'ddg' ? '' : deptName].filter(Boolean).join(' ')].filter(Boolean)
export const DEFAULT_TO = 'ឯកឧត្តម លោកជំទាវ លោក លោកស្រី ប្រធាន និងអនុប្រធាននាយកដ្ឋាន'
/** What the letter invites to (after "ដើម្បីចូលរួម៖"): the meeting title. */
export const defaultSubject = (title: string) => title
export function defaultBody(title: string, chair: string, purpose: string) {
  return `វិទ្យាស្ថានជាតិស្ថិតិ នឹងរៀបចំ${title}${chair ? ` ក្រោមអធិបតីភាព ${chair}` : ''}${purpose ? ` ដើម្បី${purpose.replace(/[។.]+$/, '')}` : ''}។`
}
/** How the letter closes: "សូមលោក ទទួលនូវការគោរពដ៏ខ្ពង់ខ្ពស់អំពីខ្ញុំ។" */
export const closing = (honour: string) => `សូម${honour || 'លោក លោកស្រី'} ទទួលនូវការគោរពដ៏ខ្ពង់ខ្ពស់អំពីខ្ញុំ។`
/** The note at the bottom left of a new letter: who gets a copy. The organiser edits it, or empties it to leave it off. */
export const COPY_TO = 'ចម្លងជូន៖\n- ដូចខាងលើ\n- ឯកសារ-កាលប្បវត្តិ'

/** One page of the letter: a recipient, the shared letter, or a blank sample. */
export interface LetterPage { key: string; short: string; to: string; honour: string; code: string | null; guest: boolean }
export const SAMPLE_PAGE: LetterPage = { key: 'sample', short: '…', to: '……………………………………', honour: '', code: null, guest: false }
/** With nobody to write to yet (no invitees, no guests) the preview shows the sample, so there is always a page. */
export const orSample = (pages: LetterPage[]): LetterPage[] => (pages.length ? pages : [SAMPLE_PAGE])
