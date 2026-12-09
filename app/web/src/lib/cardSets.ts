// Attendee card lists in the app (issue #35). Stored in cardSets/{id} and saved only by the saveCardSet function.
import { doc, getDoc } from 'firebase/firestore'
import type { Roster } from './attendance'
import { allShown, DEFAULT_CATS, fromRoster, newCode, type Cat, type SetPerson, type Show } from './cards'
import { db } from './firebase'
import { RANK_KM } from './i18n'
import { call, dayOf } from './booking'

export interface CardSet { title: string; place: string; date: string; endDate?: string; time: string; categories?: Cat[]; show?: Show; ink?: string; people: SetPerson[]; bookingId: string | null; editors: string[]; updatedAt?: number }
export type ListFields = Pick<CardSet, 'title' | 'place' | 'date' | 'time' | 'people'> & { endDate: string; categories: Cat[]; show: Show; ink: string }
export { datesLine, daysOf, MAX_DAYS } from './cards'

export const newListId = () => 'cs_' + newCode()
export const newPersonKey = () => 'm:' + newCode()
const rankKm = (r: string) => RANK_KM[r] ?? ''

/** The list, or null when it does not exist or the caller may not read it. */
export async function loadList(id: string): Promise<CardSet | null> {
  try {
    const s = await getDoc(doc(db, 'cardSets', id))
    return s.exists() ? (s.data() as CardSet) : null
  } catch {
    return null
  }
}

/** The meeting's roster (only its organisers and attendance-takers can read it), or null. */
export async function loadRoster(bookingId: string): Promise<Roster | null> {
  try {
    const s = await getDoc(doc(db, 'rosters', bookingId))
    return s.exists() ? (s.data() as Roster) : null
  } catch {
    return null
  }
}

const hhmm = (ms: number) => new Date(ms + 7 * 3600e3).toISOString().slice(11, 16)

/** A new list for a meeting, filled from its roster. */
export function listFromRoster(r: Roster): CardSet {
  const s = r.slots?.[0]
  const z = r.slots?.[r.slots.length - 1]
  return {
    title: r.title ?? '', place: r.roomName ?? '', date: s ? dayOf(s.start) : '', endDate: z && z !== s ? dayOf(z.start) : '', time: s ? `${hhmm(s.start)}–${hhmm(s.end)}` : '',
    categories: DEFAULT_CATS.map((c) => ({ ...c })), show: allShown(),
    people: fromRoster(r, rankKm), bookingId: r.bookingId, editors: r.scanners,
  }
}
export const meetingPeople = (r: Roster) => fromRoster(r, rankKm)

export function saveList(id: string, meeting: string | null, s: ListFields) {
  return call<{ id: string; people: SetPerson[] }>('saveCardSet', { ...(meeting ? { meeting } : { id }), title: s.title, place: s.place, date: s.date, endDate: s.endDate, time: s.time, categories: s.categories, show: s.show, ink: s.ink, people: s.people })
}

export const deleteList = (id: string) => call<{ removed: boolean }>('deleteCardSet', { id })

/** The id a standalone list's person is checked in under. Same as setGuestId in functions/src/cardSet.ts. */
export const setGuestId = (key: string) => 'guest-' + key.replace(':', '-')
