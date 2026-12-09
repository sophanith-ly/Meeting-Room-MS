// Settings shared by the desktop sidebar and the phone Account page.
import { signOut } from 'firebase/auth'
import { ref } from 'vue'
import { auth } from './firebase'
import { router } from '../router'

export const big = ref(localStorage.getItem('big') === '1')
export function toggleBig() {
  big.value = !big.value
  localStorage.setItem('big', big.value ? '1' : '0')
}
export async function logout() {
  // Stop push on this device before the account leaves it (issue #15).
  await import('./push').then((p) => p.disablePush()).catch(() => null)
  await signOut(auth)
  await router.replace('/login')
}
