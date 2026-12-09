// Offline (issue #15). The app shell is cached by the service worker and Firestore keeps what was read
// (persistentLocalCache). This loads the next two weeks of one's own meetings while online, so their pages
// and personal QR codes open later without internet, even if they were never opened before.
import { collection, doc, getDoc, getDocs, query, Timestamp, where } from 'firebase/firestore'
import { ref } from 'vue'
import { db } from './firebase'

export const online = ref(typeof navigator === 'undefined' ? true : navigator.onLine)
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => (online.value = true))
  window.addEventListener('offline', () => (online.value = false))
}

const DAYS = 14
let lastWarm = 0

export async function warmMyMeetings(uid: string, now = Date.now()) {
  if (!online.value || now - lastWarm < 10 * 60e3) return 0
  lastWarm = now
  try {
    const inv = await getDocs(query(collection(db, 'invites'), where('uid', '==', uid), where('sent', '==', true), where('startTs', '>=', Timestamp.fromMillis(now - 86400e3)), where('startTs', '<', Timestamp.fromMillis(now + DAYS * 86400e3))))
    const ids = [...new Set(inv.docs.map((d) => String(d.get('bookingId'))))]
    // Each read lands in the local cache; failures (no access, gone) are fine to ignore.
    await Promise.all(ids.flatMap((id) => [getDoc(doc(db, 'bookings', id)), getDoc(doc(db, 'bookingDetails', id))].map((p) => p.catch(() => null))))
    return ids.length
  } catch {
    return 0
  }
}
