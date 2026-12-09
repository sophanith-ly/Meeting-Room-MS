// Guest list for the security post (issue #2, spec M3 §1). Pure: no Firestore here, so the rules are unit-tested.
// The security post gets the list of external guests the day before an approved meeting, and again whenever
// that list, the time or the room changes after it was sent, or the meeting is cancelled.
// It goes to the security post's Telegram group (settings/security) and, in the app, to staff with security_post.
import { createHash } from 'node:crypto'
import { dayOf, type Slot } from './booking'

export interface SecMeeting {
  status: string
  secret: boolean
  title: string | null
  roomName: string | null
  slots: Slot[]
  securityNotice?: boolean
  bookedByName?: string | null
}
export interface SecGuest { name: string; org: string }
export interface SecSent { at: number; hash: string; cancelled?: boolean }

/** What the security post is told: only what they need at the gate. A confidential meeting's title is left out. */
export function listOf(b: SecMeeting, guests: SecGuest[]) {
  return {
    title: b.secret ? null : b.title,
    roomName: b.roomName,
    slots: b.slots.map((s) => ({ start: s.start, end: s.end })),
    guests: guests.map((g) => ({ name: g.name, org: g.org })),
    organiser: b.bookedByName ?? null,
  }
}
export type SecList = ReturnType<typeof listOf>

/** Fingerprint of a list: the same list is never sent twice. */
export const hashOf = (l: SecList) => createHash('sha256').update(JSON.stringify(l)).digest('base64url').slice(0, 22)

/** The day after the given time, in Phnom Penh ("2026-12-10"). */
export const tomorrowOf = (now: number) => dayOf(now + 86400e3)

/** Whether the daily run sends this meeting's list now: approved, wanted, with guests, starting tomorrow, not yet sent. */
export function dueDaily(b: SecMeeting, guests: SecGuest[], sent: SecSent | null, now: number): boolean {
  return b.status === 'approved' && b.securityNotice !== false && guests.length > 0 && !!b.slots.length
    && dayOf(b.slots[0].start) === tomorrowOf(now) && !sent
}

/**
 * What to do after the meeting changed, once the list was already sent: send it again if it changed,
 * tell them it is cancelled, or nothing. Nothing is sent once the meeting is over.
 */
export function followUp(b: SecMeeting, guests: SecGuest[], sent: SecSent | null, now: number): 'again' | 'cancelled' | null {
  if (!sent || sent.cancelled) return null
  const last = b.slots[b.slots.length - 1]
  if (last && last.end < now) return null
  if (b.status !== 'approved' || !guests.length) return 'cancelled'
  return hashOf(listOf(b, guests)) === sent.hash ? null : 'again'
}

const KM = '០១២៣៤៥៦៧៨៩'
const km = (v: string) => v.replace(/[0-9]/g, (d) => KM[Number(d)])
const pp = (ms: number) => new Date(ms + 7 * 3600e3)
const two = (n: number) => String(n).padStart(2, '0')
const hm = (ms: number) => km(`${two(pp(ms).getUTCHours())}:${two(pp(ms).getUTCMinutes())}`)
const MONTHS = ['មករា', 'កុម្ភៈ', 'មីនា', 'មេសា', 'ឧសភា', 'មិថុនា', 'កក្កដា', 'សីហា', 'កញ្ញា', 'តុលា', 'វិច្ឆិកា', 'ធ្នូ']
const date = (ms: number) => km(`${pp(ms).getUTCDate()} ${MONTHS[pp(ms).getUTCMonth()]} ${pp(ms).getUTCFullYear()}`)

/** The Telegram message (Khmer, plain text). */
export function messageOf(l: SecList, kind: 'list' | 'again' | 'cancelled'): string {
  const head = kind === 'cancelled' ? 'ប៉ុស្តិ៍សន្តិសុខ៖ កិច្ចប្រជុំខាងក្រោមត្រូវបានលុបចោល — ភ្ញៀវនឹងមិនមកទេ'
    : kind === 'again' ? 'ប៉ុស្តិ៍សន្តិសុខ៖ បញ្ជីភ្ញៀវបានកែប្រែ (ជំនួសបញ្ជីមុន)' : 'ប៉ុស្តិ៍សន្តិសុខ៖ បញ្ជីភ្ញៀវខាងក្រៅ'
  const s = l.slots[0]
  const lines = [
    head,
    `កិច្ចប្រជុំ៖ ${l.title ?? 'កិច្ចប្រជុំ (សម្ងាត់)'}`,
    s ? `ថ្ងៃ ${date(s.start)} · ម៉ោង ${hm(s.start)}–${hm(s.end)}${l.slots.length > 1 ? ` (${km(String(l.slots.length))} ថ្ងៃ)` : ''}` : '',
    l.roomName ? `បន្ទប់៖ ${l.roomName}` : '',
    l.organiser ? `អ្នករៀបចំ៖ ${l.organiser}` : '',
  ].filter(Boolean)
  if (kind !== 'cancelled') {
    lines.push(`ភ្ញៀវ (${km(String(l.guests.length))} នាក់)៖`)
    l.guests.forEach((g, i) => lines.push(`${km(String(i + 1))}. ${g.name}${g.org ? ` (${g.org})` : ''}`))
  }
  return lines.join('\n')
}

/** The guest list as one line, for the in-app notice. */
export const guestLine = (l: SecList) => l.guests.map((g) => (g.org ? `${g.name} (${g.org})` : g.name)).join(', ')
