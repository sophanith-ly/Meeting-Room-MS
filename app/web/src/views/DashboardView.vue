<script setup lang="ts">
// Home page (UX review with NIS, 14 Dec 2026). Everyone: my meetings, invitations still to answer, my follow-up
// tasks and new notifications. Leaders and Admin also see the bookings waiting for approval at the top.
// Service requests moved to the menu (/services). No month calendar here (NIS decision, 14 Dec 2026).
// Review point 5: the next meeting and quick buttons come first; approvals and notifications are left out when empty.
import { collection, doc, getDoc, onSnapshot, orderBy, query, Timestamp, where } from 'firebase/firestore'
import { computed, onUnmounted, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import ApprovalsCard from '../components/ApprovalsCard.vue'
import { at, dayLabel, dayOf, hmOf, today, type Booking } from '../lib/booking'
import { db } from '../lib/firebase'
import { num } from '../lib/holidays'
import type { Invite } from '../lib/meeting'
import { markRead as seen, noticeLink, unread as notices, useNoticeText } from '../lib/notices'
import { canBook, canScan, isLeader } from '../lib/roles'
import { fromBooking, fromInvite, mergeItems, type Item } from '../lib/schedule'
import { profile } from '../lib/session'
import InstallHint from '../components/InstallHint.vue'
import MyTasks from './tasks/MyTasks.vue'

const { t, te, locale } = useI18n()
const me = computed(() => profile.value?.uid ?? '')
const leader = computed(() => isLeader(profile.value))
const now = ref(Date.now())
const tick = setInterval(() => (now.value = Date.now()), 60000)

const bookings = ref<Booking[]>([])
const invites = ref<Invite[]>([])
const secretTitles = reactive<Record<string, string>>({})
let stops: (() => void)[] = []
watch(me, (uid) => {
  stops.forEach((f) => f())
  stops = []
  if (!uid) return
  const from = Timestamp.fromMillis(at(today(), '00:00') - 15 * 86400e3) // multi-day meetings that began earlier
  stops.push(
    onSnapshot(query(collection(db, 'bookings'), where('people', 'array-contains', uid), where('start', '>=', from), orderBy('start')), (s) => {
      bookings.value = s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Booking, 'id'>) }))
      // A confidential meeting I organise: its title is only in bookingDetails, which I may read.
      for (const b of bookings.value) {
        if (b.secret && !(b.id in secretTitles)) {
          secretTitles[b.id] = ''
          getDoc(doc(db, 'bookingDetails', b.id)).then((x) => (secretTitles[b.id] = String(x.get('title') ?? ''))).catch(() => undefined)
        }
      }
    }, () => (bookings.value = [])),
    onSnapshot(query(collection(db, 'invites'), where('uid', '==', uid), where('sent', '==', true), where('startTs', '>=', from), orderBy('startTs')), (s) => {
      invites.value = s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Invite, 'id'>) }))
    }, () => (invites.value = [])),
  )
}, { immediate: true })
onUnmounted(() => {
  stops.forEach((f) => f())
  clearInterval(tick)
})

// Meetings only (bookings I organise and invitations I accepted or still have to answer), no schedule entries.
const items = computed<Item[]>(() => {
  const organised = bookings.value.filter((b) => b.bookedBy === me.value || b.onBehalfOf === me.value)
  return mergeItems(
    organised.map((b) => fromBooking(b, b.secret ? secretTitles[b.id] || null : null)),
    invites.value.map((i) => ({ ...fromInvite(i), cancelled: i.cancelled })),
    [],
  )
})
const upcoming = computed(() => items.value.filter((it) => it.slots[it.slots.length - 1].end > now.value).slice(0, 5))
const titleOf = (it: Item) => it.title || t('sc.secret')
const stateChip = (it: Item) => (te('sc.state.' + it.status) && it.status !== 'approved' ? t('sc.state.' + it.status) : '')
const whenOf = (it: Item) => {
  const s = it.slots.find((x) => x.end > now.value) || it.slots[0]
  const d = dayOf(s.start)
  const date = d === today() ? t('home.today') : dayLabel(d, locale.value, false)
  return `${date} · ${hmOf(s.start)}–${hmOf(s.end)}${it.place ? ' · ' + it.place : ''}`
}


// ---- Invitations still waiting for my answer.
const toAnswer = computed(() => invites.value.filter((i) => i.reply === 'wait' && !i.cancelled && i.end > now.value))

// ---- Notifications: the newest few unread.
const noticeText = useNoticeText()
const someNotices = computed(() => notices.value.slice(0, 5))
const greeting = computed(() => t('bk.hello', { name: profile.value?.name ?? '' }))

// ---- The next meeting, with how soon it starts, and the quick buttons.
const next = computed(() => upcoming.value[0] ?? null)
const later = computed(() => upcoming.value.slice(1))
const soon = computed(() => {
  const it = next.value
  if (!it) return ''
  const s = it.slots.find((x) => x.end > now.value) || it.slots[0]
  if (s.start <= now.value) return t('home.nowOn')
  const min = Math.round((s.start - now.value) / 60000)
  if (min < 60) return t('home.inMin', { n: num(Math.max(1, min), locale.value) })
  if (dayOf(s.start) === today() && min < 6 * 60) return t('home.inHr', { n: num(Math.floor(min / 60), locale.value) })
  return ''
})
const ICONS = {
  book: 'M3 5h18v16H3zM3 10h18M8 3v4M16 3v4M12 13v5M9.5 15.5h5',
  log: 'M3 5h18v16H3zM3 10h18M8 3v4M16 3v4M9 15l2 2 4-4',
  scan: 'M3 7V3h4M17 3h4v4M21 17v4h-4M7 21H3v-4M7 12h10',
}
const quick = computed(() => [
  ...(canBook(profile.value) ? [{ key: 'book', to: '/booking', d: ICONS.book }] : []),
  { key: 'log', to: '/my-schedule?new=1', d: ICONS.log },
  ...(canScan(profile.value) ? [{ key: 'scan', to: '/scan', d: ICONS.scan }] : []),
])
</script>

<template>
  <header>
    <h1 class="page-title">{{ greeting }}</h1>
    <p class="muted">{{ dayLabel(today(), locale) }}</p>
  </header>

  <InstallHint />

  <!-- The next meeting first: what, when, where, and how soon. -->
  <RouterLink v-if="next" :to="'/meetings/' + next.id" class="card next" :aria-label="t('home.next') + ': ' + titleOf(next)">
    <span class="next-h"><span class="next-lbl">{{ t('home.next') }}</span><span v-if="soon" class="chip chip-soon">{{ soon }}</span><span v-if="stateChip(next)" class="chip chip-warn">{{ stateChip(next) }}</span></span>
    <strong class="next-t">{{ titleOf(next) }}</strong>
    <span class="next-w">{{ whenOf(next) }}</span>
    <span class="next-open">{{ t('home.open') }} →</span>
  </RouterLink>
  <section v-else class="card next none">
    <span class="next-lbl">{{ t('home.next') }}</span>
    <span class="note">{{ t('home.meetingsNone') }}</span>
  </section>

  <nav class="quick" :aria-label="t('home.quick')">
    <RouterLink v-for="q in quick" :key="q.key" :to="q.to" class="qbtn">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="q.d" /></svg>
      <span>{{ t('home.q.' + q.key) }}</span>
    </RouterLink>
  </nav>

  <ApprovalsCard v-if="leader" hide-empty />

  <div class="cols">
    <section v-if="later.length" class="card wide" aria-labelledby="h-mine">
      <h2 id="h-mine" class="h2">{{ t('home.later') }}</h2>
      <RouterLink v-for="it in later" :key="it.key" :to="'/meetings/' + it.id" class="row link">
        <span class="grow"><strong>{{ titleOf(it) }}</strong><span class="sub">{{ whenOf(it) }}</span></span>
        <span v-if="stateChip(it)" class="chip chip-warn">{{ stateChip(it) }}</span>
        <svg class="chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
      </RouterLink>
      <RouterLink to="/my-schedule" class="more">{{ t('home.all') }}</RouterLink>
    </section>


    <section v-if="toAnswer.length" class="card wide">
      <h2 class="h2">{{ t('mt.invites') }}</h2>
      <RouterLink v-for="i in toAnswer" :key="i.id" :to="'/meetings/' + i.bookingId" class="row link">
        <span class="grow"><strong>{{ i.title ?? t('bk.secretMeeting') }}</strong><span class="sub">{{ dayLabel(dayOf(i.start), locale, false) }} · {{ hmOf(i.start) }}–{{ hmOf(i.end) }}<template v-if="i.roomName"> · {{ i.roomName }}</template> · {{ t('mt.roles.' + i.role) }}</span></span>
        <span class="chip chip-warn">{{ t('mt.rs.wait') }}</span>
      </RouterLink>
    </section>

    <MyTasks class="narrow" />

    <section v-if="someNotices.length" class="card wide">
      <h2 class="h2">{{ t('bk.notices') }}</h2>
      <div v-for="x in someNotices" :key="x.id" class="row">
        <RouterLink v-if="noticeLink(x)" :to="noticeLink(x)!" class="grow nlink" @click="seen(x.id)">{{ noticeText(x) }}</RouterLink>
        <span v-else class="grow">{{ noticeText(x) }}</span>
        <button type="button" class="btn btn-ghost tiny" @click="seen(x.id)">{{ t('bk.markRead') }}</button>
      </div>
      <RouterLink to="/notifications" class="more">{{ t('home.noticesAll') }}</RouterLink>
    </section>
  </div>
</template>

<style scoped>
.grow { flex: 1 1 auto; min-width: 0; }
.next { display: flex; flex-direction: column; gap: 4px; text-decoration: none; color: var(--ink); border-left: 4px solid var(--accent); }
.next:hover .next-t { color: var(--accent); }
.next.none { border-left-color: var(--line); }
.next-h { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.next-lbl { font-size: 13px; font-weight: 700; color: var(--accent); }
.next-t { font-size: 18px; line-height: 1.5; overflow-wrap: anywhere; }
.next-w { font-size: 14px; color: var(--ink-2); }
.next-open { margin-top: 4px; font-size: 14px; font-weight: 600; color: var(--accent); }
.chip-soon { background: #E6F4EA; color: #2F5E1D; }
.quick { display: grid; grid-template-columns: repeat(auto-fit, minmax(96px, 200px)); gap: 8px; }
@media (max-width: 760px) { .quick { grid-template-columns: repeat(auto-fit, minmax(96px, 1fr)); } }
.qbtn { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; min-height: 76px; padding: 10px 8px; border: 1px solid var(--line); border-radius: 14px; background: var(--surface); color: var(--accent-dark); font-size: 13.5px; font-weight: 600; text-align: center; text-decoration: none; }
.qbtn:hover { border-color: #BFC0EC; background: var(--accent-soft); }
.cols { display: flex; flex-wrap: wrap; gap: 20px; align-items: flex-start; }
.wide { flex: 2 1 460px; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.narrow { flex: 1 1 300px; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.pad { padding: 10px 0; }
.sub { display: block; font-size: 13px; color: var(--muted); }
.row { display: flex; align-items: center; gap: 10px; padding: 10px 0; border-top: 1px solid var(--line-soft); font-size: 14px; }
.row.link { color: var(--ink); text-decoration: none; min-height: 56px; }
.row.link strong { display: block; }
.row.link:hover strong { color: var(--accent); }
.chev { flex: none; color: var(--muted); }
.nlink { display: flex; align-items: center; min-height: 44px; }
.tiny { min-height: 44px; padding: 0 12px; font-size: 13px; }
.more { display: inline-flex; align-items: center; min-height: 44px; margin-top: 4px; font-size: 14px; font-weight: 600; color: var(--accent); }

@media (max-width: 760px) {
  .cols { gap: 16px; }
}
</style>
