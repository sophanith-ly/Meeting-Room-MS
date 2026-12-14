// An assistant (rank "assistant") is linked to the leaders they work for (users/{id}.assists, set on the
// Users page). They may book and log schedule entries for those leaders without can_book_on_behalf.
import { getFirestore } from 'firebase-admin/firestore'

export const LEADER_RANKS = ['chair', 'dg', 'ddg', 'head', 'dhead', 'ohead', 'odhead']
export const MAX_ASSISTS = 6

/** The leaders this person assists: only while their rank is "assistant". */
export function assistsFrom(user: Record<string, unknown> | undefined): string[] {
  if (!user || user.rank !== 'assistant' || !Array.isArray(user.assists)) return []
  return user.assists.filter((x): x is string => typeof x === 'string').slice(0, MAX_ASSISTS)
}

export async function assistsOf(uid: string): Promise<string[]> {
  return assistsFrom((await getFirestore().doc(`users/${uid}`).get()).data())
}

/** May `me` book or log for `target`? Admin, can_book_on_behalf, or their own leader. */
export async function mayActFor(me: { uid: string; admin: boolean; perms: Record<string, boolean> }, target: string): Promise<boolean> {
  if (me.uid === target || me.admin || me.perms.can_book_on_behalf === true) return true
  return (await assistsOf(me.uid)).includes(target)
}
