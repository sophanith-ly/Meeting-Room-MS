// Telegram reminders and commands (issue #12). Pure, so it is unit-tested (test/schedule.test.ts).
// Times are Phnom Penh wall time. A person's schedule is their meetings (as organiser or invitee, unless they
// declined or sent someone) and their own schedule entries.
import { kmDigits } from './letter'
import { dayKm, dayOfMs, hmKm } from './noticeText'

export const COMMANDS = ['today', 'tomorrow', 'week', 'nextweek', 'month'] as const
export type Command = (typeof COMMANDS)[number]
export interface SchedItem { start: number; end: number; title: string; place: string; kind: 'meeting' | 'entry'; pending?: boolean; bookingId?: string }

const DAY = 86400e3
const startOf = (day: string) => Date.parse(`${day}T00:00:00+07:00`)
const addDays = (day: string, n: number) => dayOfMs(startOf(day) + n * DAY + 12 * 3600e3)

/** "/today", "/today@NisBot" or "today" → the command; anything else → null. */
export function commandOf(text: string | undefined): Command | null {
  const m = /^\/?([a-z]+)(@\w+)?\s*$/i.exec((text ?? '').trim())
  const c = m?.[1].toLowerCase()
  return (COMMANDS as readonly string[]).includes(c ?? '') ? (c as Command) : null
}

/** The time span and heading of each command. Weeks run Monday to Sunday; "week" and "month" start today. */
export function rangeOf(cmd: Command, now: number): { from: number; to: number; head: string } {
  const today = dayOfMs(now)
  const wd = (new Date(today + 'T00:00:00Z').getUTCDay() + 6) % 7 // Monday = 0
  switch (cmd) {
    case 'today': return { from: startOf(today), to: startOf(addDays(today, 1)), head: `កាលវិភាគថ្ងៃនេះ — ${dayKm(today)}` }
    case 'tomorrow': { const t = addDays(today, 1); return { from: startOf(t), to: startOf(addDays(t, 1)), head: `កាលវិភាគថ្ងៃស្អែក — ${dayKm(t)}` } }
    case 'week': { const end = addDays(today, 7 - wd); return { from: startOf(today), to: startOf(end), head: `កាលវិភាគសប្តាហ៍នេះ (${dayKm(today)} – ${dayKm(addDays(end, -1))})` } }
    case 'nextweek': { const mon = addDays(today, 7 - wd); const next = addDays(mon, 7); return { from: startOf(mon), to: startOf(next), head: `កាលវិភាគសប្តាហ៍ក្រោយ (${dayKm(mon)} – ${dayKm(addDays(next, -1))})` } }
    case 'month': {
      const [y, m] = today.split('-').map(Number)
      const first = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`
      return { from: startOf(today), to: startOf(first), head: `កាលវិភាគខែនេះ (${dayKm(today)} – ${dayKm(addDays(first, -1))})` }
    }
  }
}

/** One person's items in [from, to): every slot of a multi-day meeting counts on its own day. */
export function inRange(items: SchedItem[], from: number, to: number) {
  return items.filter((i) => i.start < to && i.end > from).sort((a, b) => a.start - b.start || a.title.localeCompare(b.title))
}

export const MAX_LINES = 40
/** The message: a heading, then the items grouped by day. Empty → the empty line, so commands always answer. */
export function digestText(head: string, items: SchedItem[], empty = 'គ្មានកិច្ចប្រជុំ ឬការងារក្នុងកាលវិភាគទេ។') {
  if (!items.length) return `📅 ${head}\n${empty}`
  const lines = [`📅 ${head}`]
  const days = new Set(items.map((i) => dayOfMs(i.start)))
  let day = ''
  for (const i of items.slice(0, MAX_LINES)) {
    const d = dayOfMs(i.start)
    if (days.size > 1 && d !== day) lines.push('', `— ${dayKm(d)} —`)
    day = d
    lines.push(`• ${hmKm(i.start)}–${hmKm(i.end)} ${i.title}${i.place ? ' · ' + i.place : ''}${i.pending ? ' (រង់ចាំអនុម័ត)' : ''}`)
  }
  if (items.length > MAX_LINES) lines.push(`… និង ${kmDigits(items.length - MAX_LINES)} ទៀត`)
  return lines.join('\n')
}

/** The slots that start between `from` (inclusive) and `to` (exclusive): the 30-minute reminder window. */
export const startingIn = (slots: { start: number; end: number }[], from: number, to: number) => slots.filter((s) => s.start >= from && s.start < to)

export function reminderText(i: Pick<SchedItem, 'start' | 'end' | 'title' | 'place'>, online: boolean) {
  return `⏰ ៣០ នាទីទៀត៖ «${i.title}»\nម៉ោង ${hmKm(i.start)}–${hmKm(i.end)}${i.place ? `\nបន្ទប់៖ ${i.place}` : ''}${online ? '\nតាមអនឡាញ៖ ចុចប៊ូតុង Link ខាងក្រោម' : ''}`
}

/** Buttons under a message. Telegram accepts only https links, so anything else is left out. */
export function buttonsOf(links: { text: string; url: string | null | undefined }[]) {
  const ok = links.filter((l): l is { text: string; url: string } => !!l.url && /^https:\/\/\S+$/.test(l.url))
  return ok.length ? { inline_keyboard: [ok.map((l) => ({ text: l.text, url: l.url }))] } : undefined
}

/** Someone who declined, sent a delegate or was removed is not reminded; organisers always are. */
export const remindable = (inv: { reply?: string; cancelled?: boolean } | undefined, organiser: boolean) =>
  organiser || !inv || (!inv.cancelled && inv.reply !== 'no' && inv.reply !== 'del')
