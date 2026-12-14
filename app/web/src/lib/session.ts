import { onAuthStateChanged, signOut, type User } from 'firebase/auth'
import { doc, onSnapshot } from 'firebase/firestore'
import { ref } from 'vue'
import { auth, db } from './firebase'

export interface Acting {
  as: string
  from: number // seconds
  to: number
}
export interface Profile {
  uid: string
  name: string
  rank: string
  admin: boolean
  perms: Record<string, boolean>
  acting: Acting[]
}

export const user = ref<User | null>(null)
export const profile = ref<Profile | null>(null)
/** From my users doc, for the Settings page: phone, whether Telegram is linked, and whether I muted it. */
export const account = ref<{ phone: string; telegram: boolean; telegramMute: boolean } | null>(null)

/** Acting as `rank` right now? Periods end by themselves (functions/src/claims.ts). */
export const actingNow = (p: Profile | null, rank: string) => !!p?.acting.some((a) => a.as === rank && a.from * 1000 <= Date.now() && Date.now() <= a.to * 1000)

let stops: (() => void)[] = []
let name = ''

/** Token claims, or sign out when the session can no longer be refreshed (revoked or refused token). */
export async function claimsOf(u: User, force = false) {
  try {
    return (await u.getIdTokenResult(force)).claims
  } catch {
    await signOut(auth).catch(() => undefined)
    return null
  }
}

async function readClaims(u: User, force: boolean) {
  const c = await claimsOf(u, force)
  if (!c) return
  profile.value = {
    uid: u.uid,
    name,
    rank: String(c.rank ?? ''),
    admin: c.admin === true,
    perms: (c.perms as Record<string, boolean>) ?? {},
    acting: (c.acting as Acting[]) ?? [],
  }
}

onAuthStateChanged(auth, async (u) => {
  stops.forEach((f) => f())
  stops = []
  user.value = u
  profile.value = null
  account.value = null
  name = ''
  if (!u) return
  await readClaims(u, false)
  stops = [
    onSnapshot(doc(db, 'users', u.uid), (s) => {
      name = String(s.get('name') ?? '')
      account.value = { phone: String(s.get('phone') ?? ''), telegram: !!s.get('telegramChatId'), telegramMute: s.get('telegramMute') === true }
      if (profile.value) profile.value = { ...profile.value, name }
    }, () => undefined),
    // The claimsSync function touches this doc when an Admin changes my role, permissions or acting.
    onSnapshot(doc(db, 'claimsSync', u.uid), (s) => {
      if (s.exists() && !s.metadata.fromCache) readClaims(u, true).catch(() => undefined)
    }, () => undefined),
  ]
})
