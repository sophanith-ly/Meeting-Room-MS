// Settings shared by the desktop sidebar and the Settings page.
import { signOut } from 'firebase/auth'
import { ref } from 'vue'
import { auth } from './firebase'
import { router } from '../router'

export const big = ref(localStorage.getItem('big') === '1')
export function toggleBig() {
  big.value = !big.value
  localStorage.setItem('big', big.value ? '1' : '0')
}

/** Dark mode, kept on this device. It changes the screen only: printing stays light (style.css). */
export const dark = ref(localStorage.getItem('theme') === 'dark')
const applyTheme = () => {
  if (dark.value) document.documentElement.dataset.theme = 'dark'
  else delete document.documentElement.dataset.theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark.value ? '#181D24' : '#1A1A96')
}
applyTheme()
export function setDark(on: boolean) {
  dark.value = on
  localStorage.setItem('theme', on ? 'dark' : 'light')
  applyTheme()
}

export async function logout() {
  // Stop push on this device before the account leaves it (issue #15).
  await import('./push').then((p) => p.disablePush()).catch(() => null)
  await signOut(auth)
  await router.replace('/login')
}
