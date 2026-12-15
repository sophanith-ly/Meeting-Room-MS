// «Add to Home Screen» (UX review point 7). Opened from the home screen the app runs full screen, like an app,
// and on iPhone only then can it receive notifications. Android Chrome offers an install prompt we keep for a button;
// iPhone has none, so the hint shows the Share → Add to Home Screen steps instead.
import { ref } from 'vue'

interface InstallPrompt extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }

const KEY = 'installHintOff'
const QUIET_DAYS = 30

export const standalone = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
export const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

/** Android / Chrome: the browser's own install prompt, kept from the moment the page loads. */
export const installPrompt = ref<InstallPrompt | null>(null)
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  installPrompt.value = e as InstallPrompt
})
window.addEventListener('appinstalled', () => (installPrompt.value = null))

/** Hidden for a month after «Not now» / «Got it». */
export function hintDismissed(now = Date.now()): boolean {
  const at = Number(localStorage.getItem(KEY) ?? 0)
  return at > 0 && now - at < QUIET_DAYS * 86400e3
}
export function dismissHint(now = Date.now()) {
  localStorage.setItem(KEY, String(now))
}

export async function installNow(): Promise<boolean> {
  const p = installPrompt.value
  if (!p) return false
  await p.prompt()
  const { outcome } = await p.userChoice
  installPrompt.value = null
  return outcome === 'accepted'
}
