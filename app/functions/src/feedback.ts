// "Report a problem / Give feedback" (issue #16). Pure, so it is unit-tested (test/feedback.test.ts).
export const FEEDBACK_KINDS = ['problem', 'idea'] as const
export type FeedbackKind = (typeof FEEDBACK_KINDS)[number]
export const MAX_TEXT = 1000
export const PER_HOUR = 10

export interface Feedback { kind: FeedbackKind; text: string; page: string }

export function cleanFeedback(raw: unknown): Feedback {
  const r = (raw ?? {}) as Record<string, unknown>
  const kind = (FEEDBACK_KINDS as readonly unknown[]).includes(r.kind) ? (r.kind as FeedbackKind) : 'problem'
  const text = typeof r.text === 'string' ? r.text.replace(/\s+\n/g, '\n').trim().slice(0, MAX_TEXT) : ''
  // Only the app's own path, never a full address or query (it may hold someone's token).
  const page = typeof r.page === 'string' && /^\/[\w\-/]*$/.test(r.page) ? r.page.slice(0, 120) : ''
  return { kind, text, page }
}
export const feedbackErrors = (f: Feedback) => (f.text.length < 5 ? ['text-short'] : [])

/** Who gets it: the IT team; if nobody has that permission yet, the Admins. Never the sender. */
export function feedbackTo(it: string[], admins: string[], me: string) {
  const to = (it.length ? it : admins).filter((u) => u !== me)
  return [...new Set(to)]
}

/** At most PER_HOUR reports an hour per person. Returns the new window, or null when over. */
export function rate(prev: { since: number; n: number } | undefined, now: number) {
  if (!prev || now - prev.since >= 3600e3) return { since: now, n: 1 }
  return prev.n >= PER_HOUR ? null : { since: prev.since, n: prev.n + 1 }
}
