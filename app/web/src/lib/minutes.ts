// Meeting minutes (issue #6). Shapes of what functions/src/minutesApi.ts writes.
import type { Guest } from './meeting'

export interface MinutesItem { topic: string; body: string; decision: string }
export interface MinutesWork {
  bookingId: string; state: 'draft' | 'review' | 'shared'; version: number; items: MinutesItem[]; present: string[]; closedAt: string
  people: { uid: string; name: string; role: string }[]; writers: string[]; approvers: string[]
  note?: string; noteBy?: string; submittedByName?: string; sharedVersion?: number
}
export interface MinutesVersion {
  v: number; bookingId: string; secret: boolean; title: string; start: number; roomName: string | null; items: MinutesItem[]; closedAt: string
  attendees: { uid: string; name: string; role: string; present: boolean; gender?: string }[]; guests: Guest[]
  tasks: { title: string; owner: string; due: string; done: boolean }[]
  writtenBy: string; approvedByName: string; approvedAt: { toMillis(): number } | null; recipients: string[]
  /** Who may choose recipients: the approvers, plus Administration & Finance unless confidential (issue #28). */
  sharers?: string[]; shared?: boolean
}

// ---- Search in minutes and decisions (issue #28). Pure, so it is unit-tested (tests/minutes.unit.test.ts).
// Khmer has no spaces between words, so each typed word is matched as a piece of text, not a whole word.
const norm = (s: string) => s.normalize('NFC').replace(/[​‌‍]/g, '').toLowerCase()
export interface MinutesHit { bookingId: string; v: number; title: string; start: number; topic: string; snippet: string; isDecision: boolean }

/** The latest version of each meeting that matches every word, with the item that matched (decisions first). */
export function searchMinutes(list: Pick<MinutesVersion, 'bookingId' | 'v' | 'title' | 'start' | 'items'>[], q: string, max = 30): MinutesHit[] {
  const words = norm(q).split(/\s+/).filter((w) => w.length > 0)
  if (!words.length) return []
  const latest = new Map<string, (typeof list)[number]>()
  for (const v of list) if ((latest.get(v.bookingId)?.v ?? 0) < v.v) latest.set(v.bookingId, v)
  const hits: MinutesHit[] = []
  for (const v of latest.values()) {
    const all = norm([v.title, ...v.items.flatMap((i) => [i.topic, i.body, i.decision])].join('\n'))
    if (!words.every((w) => all.includes(w))) continue
    const has = (s: string) => words.some((w) => norm(s).includes(w))
    const item = v.items.find((i) => has(i.decision)) ?? v.items.find((i) => has(i.topic) || has(i.body))
    const isDecision = !!item && has(item.decision)
    const text = item ? (isDecision ? item.decision : has(item.body) ? item.body : item.topic) : v.title
    const at = Math.max(0, Math.min(...words.map((w) => norm(text).indexOf(w)).filter((i) => i >= 0)) - 40)
    hits.push({ bookingId: v.bookingId, v: v.v, title: v.title, start: v.start, topic: item?.topic ?? '', snippet: (at > 0 ? '…' : '') + text.slice(at, at + 160) + (text.length > at + 160 ? '…' : ''), isDecision })
  }
  return hits.sort((a, b) => b.start - a.start).slice(0, max)
}
