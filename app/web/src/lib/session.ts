import { onAuthStateChanged, type User } from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { ref } from 'vue'
import { auth, db } from './firebase'

export interface Profile {
  uid: string
  name: string
  rank: string
  admin: boolean
}

export const user = ref<User | null>(null)
export const profile = ref<Profile | null>(null)

onAuthStateChanged(auth, async (u) => {
  user.value = u
  profile.value = null
  if (!u) return
  const claims = (await u.getIdTokenResult()).claims
  const snap = await getDoc(doc(db, 'users', u.uid)).catch(() => null)
  profile.value = {
    uid: u.uid,
    name: String(snap?.get('name') ?? ''),
    rank: String(claims.rank ?? ''),
    admin: claims.admin === true,
  }
})
