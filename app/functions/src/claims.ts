// Token claims: role, permissions and acting periods. Pure, so it is unit-tested.
// Acting periods carry their own start/end (seconds), so rights end on the last day with
// no Admin action and no scheduled job: rules and the app compare them with the current time.
export const LEADER_RANKS = ['chair', 'dg', 'ddg', 'head', 'dhead', 'ohead', 'odhead']
export const MAX_ACTING = 3 // rules check acting[0..2]

export interface ActingDoc {
  uid: string
  as: string
  from: string // YYYY-MM-DD, Phnom Penh time
  to: string
  active?: boolean
}
export interface Acting {
  as: string
  from: number
  to: number
}
export interface Claims {
  admin: boolean
  rank: string
  dept: string | null
  perms: Record<string, boolean>
  acting: Acting[]
}

/** Start of `from` to the end of `to`, Phnom Penh (UTC+7), in seconds. */
export function actingWindow(from: string, to: string): { from: number; to: number } {
  return { from: Date.parse(`${from}T00:00:00+07:00`) / 1000, to: Date.parse(`${to}T23:59:59+07:00`) / 1000 }
}

export function computeClaims(user: Record<string, unknown>, actings: ActingDoc[], nowMs: number): Claims {
  const perms: Record<string, boolean> = {}
  for (const [k, v] of Object.entries((user.perms as Record<string, unknown>) ?? {})) if (v === true) perms[k] = true
  const acting = actings
    .filter((a) => a.active !== false && LEADER_RANKS.includes(a.as))
    .map((a) => ({ as: a.as, ...actingWindow(a.from, a.to) }))
    .filter((a) => a.to * 1000 > nowMs && a.to > a.from)
    .sort((a, b) => a.from - b.from)
    .slice(0, MAX_ACTING)
  return { admin: user.admin === true, rank: String(user.rank ?? ''), dept: typeof user.dept === 'string' ? user.dept : null, perms, acting }
}

export function isActingNow(acting: Acting[] | undefined, rank: string, nowMs: number): boolean {
  const s = nowMs / 1000
  return (acting ?? []).some((a) => a.as === rank && a.from <= s && s <= a.to)
}

/** Only these fields change claims; a Telegram link or a name change does not. */
export function claimsFieldsChanged(before: Record<string, unknown> | undefined, after: Record<string, unknown> | undefined): boolean {
  const pick = (u?: Record<string, unknown>) => JSON.stringify([u?.admin === true, u?.rank ?? '', u?.dept ?? null, u?.active !== false, Object.entries((u?.perms as object) ?? {}).sort()])
  return pick(before) !== pick(after)
}
