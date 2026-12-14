// Attendee card lists (issue #35). cardSets/{id}: a list of people to print attendee cards for, made from a meeting
// (id = the meeting's booking id, so its QR codes are the meeting's attendance codes) or on its own before any
// meeting exists (id "cs_…"). Written only through saveCardSet; read by its editors and Admins. Pure, so unit-tested.
import { genderOf, guessGender } from './gender'

export const CATEGORIES = ['chair', 'vip', 'speaker', 'organizer', 'team', 'participant', 'press'] as const
/** The built-in categories, with their Khmer names and band colours (the same as web/src/lib/cards.ts). */
export const DEFAULT_CATS: Cat[] = [
  { key: 'chair', km: 'អធិបតី', bg: '#8E1B1B' }, { key: 'vip', km: 'ភ្ញៀវកិត្តិយស', bg: '#D4A017' },
  { key: 'speaker', km: 'អ្នកធ្វើបទបង្ហាញ', bg: '#6A1B9A' }, { key: 'organizer', km: 'គណៈកម្មការរៀបចំ', bg: '#1B2A8C' },
  { key: 'team', km: 'ក្រុមការងារ', bg: '#0B6E4F' }, { key: 'participant', km: 'អ្នកចូលរួម', bg: '#4A5568' },
  { key: 'press', km: 'អ្នកសារព័ត៌មាន', bg: '#C2570C' },
]
/** A category of a list: the built-in ones (names and colours can be changed) and any the list adds. */
export interface Cat { key: string; km: string; bg: string }
export const MAX_CATS = 20
export const MAX_DAYS = 31
const CAT_KEY = /^[a-z0-9_-]{1,24}$/
const HEX = /^#[0-9A-Fa-f]{6}$/
export const MAX_PEOPLE = 500
/** What prints on the card besides the name and the QR; each can be ticked off (e.g. when a template already has it). */
export const SHOW_KEYS = ['logo', 'title', 'date', 'time', 'place', 'band', 'category', 'position', 'hint'] as const
export type Show = Record<(typeof SHOW_KEYS)[number], boolean>
export function cleanShow(v: unknown): Show {
  const o = (v ?? {}) as Record<string, unknown>
  return Object.fromEntries(SHOW_KEYS.map((k) => [k, o[k] !== false])) as Show
}
const CODE = /^[A-Za-z0-9_-]{8,40}$/
const KEY = /^[ugm]:[A-Za-z0-9_-]{1,64}$/

export interface SetPerson { key: string; name: string; position: string; category: string; code: string; gender?: 'm' | 'f' }
export interface CardSetIn { title: string; place: string; date: string; endDate: string; time: string; categories: Cat[]; show: Show; ink: string; people: SetPerson[] }
/** The card's text colour ("#RRGGBB"), or "" for the standard black and greys. */
export const cleanInk = (v: unknown) => (typeof v === 'string' && HEX.test(v) ? v.toUpperCase() : '')

/** The title keeps its line breaks (at most 4 lines; blank lines dropped), so it breaks on the card where the organiser chose. */
export const titleText = (v: unknown, max: number) => (typeof v === 'string' ? v.split(/\r?\n/).map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 4).join('\n').slice(0, max) : '')
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '')

/** The list's categories: well-formed, unique, at most MAX_CATS; the built-in ones when none were sent. */
export function cleanCats(v: unknown): Cat[] {
  if (!Array.isArray(v) || !v.length) return DEFAULT_CATS.map((c) => ({ ...c }))
  const seen = new Set<string>()
  const out: Cat[] = []
  for (const x of v.slice(0, MAX_CATS)) {
    const c = (x ?? {}) as Record<string, unknown>
    const key = typeof c.key === 'string' ? c.key : ''
    const km = str(c.km, 40)
    if (!CAT_KEY.test(key) || seen.has(key) || !km) continue
    seen.add(key)
    out.push({ key, km, bg: typeof c.bg === 'string' && HEX.test(c.bg) ? c.bg.toUpperCase() : '#4A5568' })
  }
  return out.length ? out : DEFAULT_CATS.map((c) => ({ ...c }))
}

/** Trims and limits what the app sent; a category the list does not have becomes its "participant" (or its first). */
export function cleanCardSet(d: unknown): CardSetIn {
  const o = (d ?? {}) as Record<string, unknown>
  const categories = cleanCats(o.categories)
  const keys = new Set(categories.map((c) => c.key))
  const fallback = keys.has('participant') ? 'participant' : categories[0].key
  const people = (Array.isArray(o.people) ? o.people : []).slice(0, MAX_PEOPLE + 1).map((x) => {
    const p = (x ?? {}) as Record<string, unknown>
    const category = typeof p.category === 'string' && keys.has(p.category) ? p.category : fallback
    const name = str(p.name, 120)
    const gender = genderOf(p.gender) || guessGender(name)
    return { key: str(p.key, 70), name, position: str(p.position, 120), category, code: str(p.code, 40), ...(gender ? { gender } : {}) }
  })
  const date = str(o.date, 10)
  const endDate = str(o.endDate, 10)
  return { title: titleText(o.title, 200), place: str(o.place, 120), date, endDate: endDate === date ? '' : endDate, time: str(o.time, 40), categories, show: cleanShow(o.show), ink: cleanInk(o.ink), people }
}

const DAY = 86400000
/** Every day from date to endDate (or just date), Phnom Penh days as "YYYY-MM-DD". */
export function daysOf(date: string, endDate: string): string[] {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return []
  const a = Date.parse(date + 'T00:00:00Z')
  const z = /^\d{4}-\d{2}-\d{2}$/.test(endDate) ? Date.parse(endDate + 'T00:00:00Z') : a
  const out: string[] = []
  for (let t = a; t <= z && out.length <= MAX_DAYS; t += DAY) out.push(new Date(t).toISOString().slice(0, 10))
  return out
}

export function cardSetErrors(s: CardSetIn): string[] {
  const e: string[] = []
  if (!s.title) e.push('title-required')
  if (s.date && !/^\d{4}-\d{2}-\d{2}$/.test(s.date)) e.push('date-bad')
  if (s.endDate && (!s.date || !/^\d{4}-\d{2}-\d{2}$/.test(s.endDate) || s.endDate < s.date)) e.push('end-bad')
  else if (s.endDate && daysOf(s.date, s.endDate).length > MAX_DAYS) e.push('too-long')
  if (s.people.length > MAX_PEOPLE) e.push('too-many')
  if (s.people.some((p) => !p.name)) e.push('name-required')
  if (s.people.some((p) => !KEY.test(p.key))) e.push('key-bad')
  if (new Set(s.people.map((p) => p.key)).size !== s.people.length) e.push('key-duplicate')
  return e
}

/**
 * The QR code each person gets. For a meeting's list, staff ("u:uid") and guests ("g:id") always get the meeting's own
 * attendance code, so the card matches their phone and the scanner knows them; someone no longer on the meeting is
 * dropped. Anyone else keeps a well-formed code they already have, or gets a new one; codes never repeat in a list.
 */
export function withCodes(people: SetPerson[], meetingCodes: Map<string, string> | null, fresh: () => string): SetPerson[] {
  const used = new Set<string>()
  const out: SetPerson[] = []
  for (const p of people) {
    let code: string | undefined
    if (meetingCodes && (p.key.startsWith('u:') || p.key.startsWith('g:'))) {
      code = meetingCodes.get(p.key)
      if (!code) continue
    } else {
      code = CODE.test(p.code) && !used.has(p.code) && ![...(meetingCodes?.values() ?? [])].includes(p.code) ? p.code : undefined
      while (!code || used.has(code)) code = fresh()
    }
    used.add(code)
    out.push({ ...p, code })
  }
  return out
}

/** The guest id a standalone list's person is checked in under ("guest-…", like a meeting's external guests). */
export const setGuestId = (key: string) => 'guest-' + key.replace(':', '-')

/**
 * The scanning roster of a list made on its own (rosters/{id}, kind "cardSet"), so the scanner accepts its cards on
 * its day. Everyone on the list is a guest of it, with their category. A time "08:00–12:00" (or "8:00-12:00") sets the
 * hours and who is late; with no time it is open all day and nobody is late. No date → no roster (nothing to scan).
 */
export function cardSetRoster(s: CardSetIn & { people: SetPerson[] }, editors: string[], id: string) {
  const days = daysOf(s.date, s.endDate)
  if (!days.length) return null
  const hm = [...s.time.matchAll(/(\d{1,2})[:.h](\d{2})/g)].map((m) => `${m[1].padStart(2, '0')}:${m[2]}`).filter((x) => x <= '23:59')
  const at = (day: string, t: string) => Date.parse(`${day}T${t}:00+07:00`)
  const slots = days.map((d) => ({ start: at(d, hm[0] ?? '00:00'), end: at(d, hm[1] && hm[1] > hm[0] ? hm[1] : '23:59') }))
  const cat = new Map(s.categories.map((c) => [c.key, c]))
  return {
    bookingId: id, kind: 'cardSet', status: 'approved', secret: false, noLate: !hm[0],
    slots, title: s.title, roomName: s.place || null, scanners: editors, people: [],
    guests: s.people.map((p) => {
      const gender = genderOf(p.gender) || guessGender(p.name)
      return { id: setGuestId(p.key), name: p.name, org: p.position, ...(gender ? { gender } : {}), code: p.code, category: p.category, band: bandOf(cat.get(p.category)) }
    }),
  }
}

/** White or near-black text, whichever reads better on the band colour. */
export function fgOf(bg: string) {
  const n = parseInt(bg.slice(1), 16)
  const lin = (v: number) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }
  const L = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255)
  return (L + 0.05) / 0.05 > 1.05 / (L + 0.05) ? '#1A1A1A' : '#FFFFFF'
}
const bandOf = (c?: Cat) => (c ? { km: c.km, bg: c.bg, fg: fgOf(c.bg) } : null)
