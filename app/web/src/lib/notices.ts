// The signed-in person's latest notifications, shared by the dashboard, the phone bottom bar and the Notifications page.
import { collection, doc, limit, onSnapshot, orderBy, query, updateDoc, where, type Timestamp } from 'firebase/firestore'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { dayLabel, dayOf, hmOf } from './booking'
import { db } from './firebase'
import { profile } from './session'

export interface Notice { id: string; kind: string; read: boolean; at: number; bookingId: string | null; data: Record<string, unknown> }
export const notices = ref<Notice[]>([])
export const unread = computed(() => notices.value.filter((x) => !x.read))

let stop: (() => void) | null = null
watch(() => profile.value?.uid, (uid) => {
  stop?.()
  stop = null
  notices.value = []
  if (!uid) return
  stop = onSnapshot(query(collection(db, 'notifications'), where('uid', '==', uid), orderBy('at', 'desc'), limit(40)), (s) => {
    notices.value = s.docs.map((d) => ({ id: d.id, kind: String(d.get('kind')), read: !!d.get('read'), bookingId: (d.get('bookingId') as string) || null, at: (d.get('at') as Timestamp | null)?.toMillis() ?? 0, data: (d.get('data') ?? {}) as Record<string, unknown> }))
  }, () => (notices.value = []))
}, { immediate: true })

export const markRead = (id: string) => updateDoc(doc(db, 'notifications', id), { read: true }).catch(() => undefined)

export function useNoticeText() {
  const { t, te, locale } = useI18n()
  const rankName = (r: string) => (te('rank.' + r) ? t('rank.' + r) : r)
  return (x: Pick<Notice, 'kind' | 'data'>) => {
    const d = x.data
    const when = typeof d.start === 'number' ? `${dayLabel(dayOf(d.start), locale.value, false)} ${hmOf(d.start)}` : ''
    const free = Array.isArray(d.freeRooms) ? (d.freeRooms as { name: string }[]).map((r) => r.name).join(', ') : ''
    return t('bk.n.' + x.kind, {
      title: d.title ?? t('bk.secretMeeting'), reason: d.reason || '—', room: d.room ?? '', when, rank: rankName(String(d.rank ?? '')), free: free || t('bk.noneFree'), from: String(d.from ?? ''),
      who: String(d.who ?? ''), what: te('ri.kind.' + d.kind) ? t('ri.kind.' + d.kind) : typeof d.what === 'string' ? d.what : x.kind === 'file-version' ? t('fl.secretFile') : '', n: String(d.n ?? ''), due: typeof d.due === 'string' ? dayLabel(d.due, locale.value, false) : '', by: String(d.by ?? ''), ref: String(d.ref ?? ''), reply: te('mt.rs.' + d.reply) ? t('mt.rs.' + d.reply) : '',
    })
  }
}

/** Where a notice leads: the meeting page for invitations, the dashboard for everything else. */
export const noticeLink = (x: Pick<Notice, 'kind' | 'bookingId'>) =>
  x.kind.startsWith('entry-') ? '/my-schedule' : x.kind.startsWith('minutes-') && x.bookingId ? `/meetings/${x.bookingId}?tab=min` : x.kind === 'file-version' && x.bookingId ? `/meetings/${x.bookingId}?tab=files` : x.kind.startsWith('task-') ? (x.bookingId ? `/meetings/${x.bookingId}?tab=act` : '/') : x.kind === 'issue-new' ? '/rooms?tab=issues' : x.kind === 'issue-fixed' ? '/report' : x.bookingId && x.kind.startsWith('letter') ? `/meetings/${x.bookingId}/letter` : x.bookingId && (x.kind.startsWith('invite') || ['invited', 'agenda', 'booking-moved', 'approved', 'delegate-left'].includes(x.kind)) ? `/meetings/${x.bookingId}` : null
