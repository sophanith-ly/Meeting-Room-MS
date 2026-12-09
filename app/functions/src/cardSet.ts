// Attendee card lists (issue #35). cardSets/{id}: a list of people to print attendee cards for, made from a meeting
// (id = the meeting's booking id, so its QR codes are the meeting's attendance codes) or on its own before any
// meeting exists (id "cs_…"). Written only through saveCardSet; read by its editors and Admins. Pure, so unit-tested.

export const CATEGORIES = ['chair', 'vip', 'speaker', 'organizer', 'team', 'participant', 'press'] as const
export type Category = (typeof CATEGORIES)[number]
export const MAX_PEOPLE = 500
const CODE = /^[A-Za-z0-9_-]{8,40}$/
const KEY = /^[ugm]:[A-Za-z0-9_-]{1,64}$/

export interface SetPerson { key: string; name: string; position: string; category: Category; code: string }
export interface CardSetIn { title: string; place: string; date: string; time: string; people: SetPerson[] }

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '')

/** Trims and limits what the app sent; unknown categories become "participant". */
export function cleanCardSet(d: unknown): CardSetIn {
  const o = (d ?? {}) as Record<string, unknown>
  const people = (Array.isArray(o.people) ? o.people : []).slice(0, MAX_PEOPLE + 1).map((x) => {
    const p = (x ?? {}) as Record<string, unknown>
    const category = (CATEGORIES as readonly string[]).includes(p.category as string) ? (p.category as Category) : 'participant'
    return { key: str(p.key, 70), name: str(p.name, 120), position: str(p.position, 120), category, code: str(p.code, 40) }
  })
  return { title: str(o.title, 200), place: str(o.place, 120), date: str(o.date, 10), time: str(o.time, 40), people }
}

export function cardSetErrors(s: CardSetIn): string[] {
  const e: string[] = []
  if (!s.title) e.push('title-required')
  if (s.date && !/^\d{4}-\d{2}-\d{2}$/.test(s.date)) e.push('date-bad')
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
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s.date)) return null
  const hm = [...s.time.matchAll(/(\d{1,2})[:.h](\d{2})/g)].map((m) => `${m[1].padStart(2, '0')}:${m[2]}`).filter((x) => x <= '23:59')
  const at = (t: string) => Date.parse(`${s.date}T${t}:00+07:00`)
  const start = hm[0] ? at(hm[0]) : at('00:00')
  const end = hm[1] && hm[1] > hm[0] ? at(hm[1]) : at('23:59')
  return {
    bookingId: id, kind: 'cardSet', status: 'approved', secret: false, noLate: !hm[0],
    slots: [{ start, end }], title: s.title, roomName: s.place || null, scanners: editors, people: [],
    guests: s.people.map((p) => ({ id: setGuestId(p.key), name: p.name, org: p.position, code: p.code, category: p.category })),
  }
}
