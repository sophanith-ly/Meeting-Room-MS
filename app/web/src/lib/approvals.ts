// Bookings waiting for a decision, shared by the home page, the «Approve» page and the badge on the phone bottom bar.
// Backup approvers only see what is overdue or urgent; take-over requests are for Admin.
import { collection, doc, onSnapshot, orderBy, query, where } from 'firebase/firestore'
import { computed, ref, watch } from 'vue'
import type { Booking } from './booking'
import { db } from './firebase'
import { isLeader } from './roles'
import { defaultSettings, type Settings } from './rooms'
import { profile } from './session'

export const H = 3600e3
export const settings = ref<Settings>(defaultSettings())
export const waiting = ref<Booking[]>([])
export const now = ref(Date.now())
setInterval(() => (now.value = Date.now()), 60000)

let stops: (() => void)[] = []
watch(() => [profile.value?.uid, isLeader(profile.value)] as const, ([uid, leader]) => {
  stops.forEach((f) => f())
  stops = []
  waiting.value = []
  if (!uid) return
  stops.push(onSnapshot(doc(db, 'settings/booking'), (s) => (settings.value = { ...defaultSettings(), ...(s.data() ?? {}) }), () => undefined))
  if (leader) {
    stops.push(onSnapshot(query(collection(db, 'bookings'), where('status', 'in', ['pending', 'take-pending']), orderBy('start')), (s) => {
      waiting.value = s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Booking, 'id'>) }))
    }, () => (waiting.value = [])))
  }
}, { immediate: true })

export interface ApprovalRow { b: Booking; own: boolean; canDecide: boolean; urgent: boolean; late: boolean; age: number }

/** What this person sees on the list, oldest start first. */
export const approvals = computed<ApprovalRow[]>(() => {
  const p = profile.value
  const me = p?.uid ?? ''
  const remind = Number(settings.value.approvalReminderHours) * H
  const urgentH = Number(settings.value.urgentHours) * H
  return waiting.value
    .filter((b) => b.slots[b.slots.length - 1].end > now.value)
    .map((b) => {
      const start = b.slots[0].start
      const age = now.value - (b.createdMs ?? now.value)
      const own = !!b.people?.includes(me)
      const urgent = start - now.value <= urgentH
      const late = age >= remind
      const canDecide = !own && (b.status === 'take-pending' ? !!p?.admin : !!p?.perms.can_approve || (!!p?.perms.backup_approver && (late || urgent)))
      const visible = b.status === 'take-pending' ? !!p?.admin : !!p?.perms.can_approve || !!p?.admin || canDecide
      return { b, own, canDecide, urgent, late, age, visible }
    })
    .filter((x) => x.visible)
})

/** The red number on «Approve»: what I can decide now. */
export const toDecide = computed(() => approvals.value.filter((a) => a.canDecide).length)
