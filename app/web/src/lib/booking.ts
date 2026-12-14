// Booking types and helpers for the app. Rules themselves are enforced by Cloud Functions
// (functions/src/booking.ts); the app only mirrors them to guide people before they submit.
import { httpsCallable } from 'firebase/functions'
import { functions } from './firebase'
import { num, MONTHS_EN, MONTHS_KM } from './holidays'

export const FORMATS = ['room', 'online', 'hybrid', 'outside'] as const
export const TYPES = ['regular', 'technical', 'workshop', 'training', 'guests'] as const
export const LAYOUTS = ['u', 'round', 'class', 'board', 'theatre'] as const
export const SERVICES = ['water', 'coffee', 'mic', 'plates', 'banner', 'print'] as const
export const LIVE = ['pending', 'approved', 'take-pending']
export const TOP = ['chair', 'dg']
export const BOOK_BY_RANK = ['chair', 'dg', 'ddg', 'head']
export const RANK_ORDER = ['chair', 'dg', 'ddg', 'head', 'dhead', 'ohead', 'odhead', 'staff', 'assistant']

export interface Slot { start: number; end: number }
export interface Booking {
  id: string
  title: string | null
  secret: boolean
  type: string
  format: string
  roomId: string | null
  roomName: string | null
  slots: Slot[]
  days: number
  headcount: number
  bookedBy: string
  bookedByName: string
  onBehalfOf: string | null
  forName: string
  forRank: string
  dept: string | null
  layout: string | null
  services: string[]
  portable: Record<string, number>
  prepDone: boolean
  status: string
  takeFrom: string[]
  people: string[]
  createdMs?: number
  reason?: string | null
  blocked?: boolean
}
export interface Form {
  title: string
  purpose: string
  type: string
  secret: boolean
  format: string
  roomId: string | null
  date: string
  endDate: string
  multi: boolean
  start: string
  end: string
  headcount: number
  onBehalfOf: string | null
  platform: string
  link: string
  address: string
  layout: string
  services: string[]
  portable: Record<string, number>
  securityNotice: boolean
  prepNotes: string
}

/** Phnom Penh is UTC+7 all year. */
export const at = (date: string, hm: string) => Date.parse(`${date}T${hm}:00+07:00`)
export const dayOf = (ms: number) => new Date(ms + 7 * 3600e3).toISOString().slice(0, 10)
export const hmOf = (ms: number) => new Date(ms + 7 * 3600e3).toISOString().slice(11, 16)
export const today = () => dayOf(Date.now())
export const weekday = (date: string) => new Date(date + 'T00:00:00Z').getUTCDay()
export const plusDays = (date: string, n: number) => dayOf(at(date, '12:00') + n * 86400e3)

const WD_KM = ['អាទិត្យ', 'ច័ន្ទ', 'អង្គារ', 'ពុធ', 'ព្រហស្បតិ៍', 'សុក្រ', 'សៅរ៍']
const WD_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export const wdName = (date: string, lang: string) => (lang === 'en' ? WD_EN : WD_KM)[weekday(date)]
export function dayLabel(date: string, lang: string, withYear = true): string {
  const [y, m, d] = date.split('-').map(Number)
  const mon = (lang === 'en' ? MONTHS_EN : MONTHS_KM)[m - 1]
  return `${wdName(date, lang)} ${num(d, lang)} ${mon}${withYear ? ' ' + num(y, lang) : ''}`
}
export const timeRange = (s: Slot) => `${hmOf(s.start)}–${hmOf(s.end)}`

/** The form's first hour: 09:00, or for today once 09:00 has passed, the next half hour (until 17:00). Phnom Penh time. */
export function firstHour(date: string, now = Date.now()): { start: string; end: string } {
  const [h, m] = hmOf(now).split(':').map(Number)
  const next = Math.ceil((h * 60 + m + 1) / 30) * 30
  if (date !== dayOf(now) || next <= 9 * 60 || next > 17 * 60) return { start: '09:00', end: '10:00' }
  const hm = (x: number) => `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`
  return { start: hm(next), end: hm(next + 60) }
}

export function emptyForm(date = today(), now = Date.now()): Form {
  return {
    title: '', purpose: '', type: 'regular', secret: false, format: 'room', roomId: null, date, endDate: date, multi: false,
    ...firstHour(date, now), headcount: 10, onBehalfOf: null, platform: 'Zoom', link: '', address: '',
    layout: 'u', services: [], portable: {}, securityNotice: true, prepNotes: '',
  }
}
export function slotsOf(f: Pick<Form, 'date' | 'endDate' | 'start' | 'end' | 'multi'>): Slot[] {
  const out: Slot[] = []
  const last = f.multi ? f.endDate : f.date
  for (let d = f.date; d <= last && out.length < 15; d = plusDays(d, 1)) out.push({ start: at(d, f.start), end: at(d, f.end) })
  return out
}
export const clash = (a: Slot[], b: Slot[], bufferMs: number) => a.some((x) => b.some((y) => x.start < y.end + bufferMs && y.start < x.end + bufferMs))
export const needsRoom = (format: string) => format === 'room' || format === 'hybrid'

export interface TakeInfo { take: 'now' | 'admin' | 'no'; clashes: { id: string; title: string | null; forRank: string; slots: Slot[] }[] }
export interface CallError { reason: string; details: Record<string, unknown> }
export async function call<T = Record<string, unknown>>(name: string, data: unknown): Promise<T> {
  try {
    return (await httpsCallable(functions, name)(data)).data as T
  } catch (e) {
    const d = ((e as { details?: Record<string, unknown> }).details ?? {}) as Record<string, unknown>
    throw { reason: String(d.reason ?? 'unknown'), details: d } satisfies CallError
  }
}
