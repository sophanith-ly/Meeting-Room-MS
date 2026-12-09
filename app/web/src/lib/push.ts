// Push notifications on this device (issue #15). Each notice in the app is also pushed (functions/pushApi.ts).
// iPhone: only once the app is installed from Safari ("Add to Home Screen"), iOS 16.4 or later.
import { ref } from 'vue'
import { app } from './firebase'
import { call } from './booking'

const VAPID = import.meta.env.VITE_FCM_VAPID_KEY as string | undefined
export type PushState = 'unconfigured' | 'unsupported' | 'ios-install' | 'denied' | 'off' | 'on'
export const pushState = ref<PushState>('off')

const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const installed = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true

export async function checkPush(): Promise<PushState> {
  if (!VAPID) return (pushState.value = 'unconfigured')
  if (isIos() && !installed()) return (pushState.value = 'ios-install')
  const { isSupported } = await import('firebase/messaging')
  if (!('serviceWorker' in navigator) || !(await isSupported().catch(() => false))) return (pushState.value = 'unsupported')
  if (Notification.permission === 'denied') return (pushState.value = 'denied')
  return (pushState.value = Notification.permission === 'granted' && localStorage.getItem('pushToken') ? 'on' : 'off')
}

export async function enablePush() {
  const perm = await Notification.requestPermission()
  if (perm !== 'granted') { pushState.value = perm === 'denied' ? 'denied' : 'off'; return }
  const { getMessaging, getToken } = await import('firebase/messaging')
  const token = await getToken(getMessaging(app), { vapidKey: VAPID, serviceWorkerRegistration: await navigator.serviceWorker.ready })
  await call('savePushToken', { token })
  localStorage.setItem('pushToken', token)
  pushState.value = 'on'
}

/** Turn off on this device; also used when signing out, so the next person on this phone gets nothing. */
export async function disablePush() {
  const token = localStorage.getItem('pushToken')
  localStorage.removeItem('pushToken')
  if (pushState.value === 'on') pushState.value = 'off'
  if (!token) return
  await call('dropPushToken', { token }).catch(() => null)
  const { deleteToken, getMessaging } = await import('firebase/messaging')
  await deleteToken(getMessaging(app)).catch(() => null)
}
