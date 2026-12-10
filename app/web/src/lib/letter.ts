// Official letter text in Khmer (spec M3 §2). The letter is always in Khmer, whatever language the app shows.
// No Firebase imports here, so the wording is unit-tested.
export interface Slot { start: number; end: number }
export type QrKind = 'att' | 'map' | 'online' | 'verify'
export interface LetterDoc {
  bookingId: string
  mode: 'per' | 'one'
  qr: Record<QrKind, boolean>
  signerUid: string
  signerName: string
  subject: string
  to: string
  body: string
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
/** "ម៉ោង ១០:៣០ ដល់ ១២:០០ ថ្ងៃព្រហស្បតិ៍ ទី០៣ ខែធ្នូ ឆ្នាំ២០២៦", or a range of days for a workshop. */
export function whenLine(slots: Slot[]) {
  if (!slots.length) return ''
  const a = slots[0]
  const z = slots[slots.length - 1]
  const time = `ម៉ោង ${hm(a.start)} ដល់ ${hm(a.end)}`
  return slots.length === 1 ? `${time} ${dateLong(a.start)}` : `${time} ចាប់ពី${dateLong(a.start)} ដល់${dateLong(z.start)}`
}
/** The place line, the online line and the dress line, leaving out what the meeting does not have. */
export function infoRows(f: Pick<Facts, 'slots' | 'roomName' | 'roomFloor' | 'address' | 'platform' | 'link' | 'dress'>) {
  const rows: { k: string; v: string }[] = [{ k: 'ពេលវេលា៖', v: whenLine(f.slots) }]
  const place = f.roomName ? `បន្ទប់ប្រជុំ${f.roomName}${f.roomFloor ? ` ជាន់ទី${km(f.roomFloor)}` : ''} វិទ្យាស្ថានជាតិស្ថិតិ` : f.address
  if (place) rows.push({ k: 'ទីកន្លែង៖', v: place })
  const online = [f.platform, f.link].filter(Boolean).join(' · ')
  if (online) rows.push({ k: 'តាមអនឡាញ៖', v: online })
  if (f.dress) rows.push({ k: 'សម្លៀកបំពាក់៖', v: f.dress })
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
export const defaultSubject = (title: string) => `សូមអញ្ជើញចូលរួម${title}`
export function defaultBody(title: string, chair: string, purpose: string) {
  return `វិទ្យាស្ថានជាតិស្ថិតិ នឹងរៀបចំ${title}${chair ? ` ក្រោមអធិបតីភាព ${chair}` : ''}${purpose ? ` ដើម្បី${purpose.replace(/[។.]+$/, '')}` : ''}។`
}
/** How the letter closes: "សូមលោក ទទួលនូវការគោរពដ៏ខ្ពង់ខ្ពស់អំពីខ្ញុំ។" */
export const closing = (honour: string) => `សូម${honour || 'លោក លោកស្រី'} ទទួលនូវការគោរពដ៏ខ្ពង់ខ្ពស់អំពីខ្ញុំ។`

/** One page of the letter: a recipient, the shared letter, or a blank sample. */
export interface LetterPage { key: string; short: string; to: string; honour: string; code: string | null; guest: boolean }
export const SAMPLE_PAGE: LetterPage = { key: 'sample', short: '…', to: '……………………………………', honour: '', code: null, guest: false }
/** With nobody to write to yet (no invitees, no guests) the preview shows the sample, so there is always a page. */
export const orSample = (pages: LetterPage[]): LetterPage[] => (pages.length ? pages : [SAMPLE_PAGE])
