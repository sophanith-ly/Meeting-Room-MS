<script setup lang="ts">
// Home page (UX review with NIS, 14 Dec 2026). Everyone: my meetings, invitations still to answer, my follow-up
// tasks and new notifications. Leaders and Admin also see the bookings waiting for approval at the top.
// Service requests moved to the menu (/services). No month calendar here (NIS decision, 14 Dec 2026).
import { collection, doc, getDoc, onSnapshot, orderBy, query, Timestamp, where } from 'firebase/firestore'
import { computed, onUnmounted, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import ApprovalsCard from '../components/ApprovalsCard.vue'
import { at, dayLabel, dayOf, hmOf, today, type Booking } from '../lib/booking'
import { db } from '../lib/firebase'
import type { Invite } from '../lib/meeting'
import { markRead as seen, noticeLink, unread as notices, useNoticeText } from '../lib/notices'
import { isLeader } from '../lib/roles'
import { fromBooking, fromInvite, mergeItems, type Item } from '../lib/schedule'
import { profile } from '../lib/session'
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
</script>

<template>
  <header>
    <h1 class="page-title">{{ greeting }}</h1>
    <p class="muted">{{ dayLabel(today(), locale) }}</p>
  </header>

  <ApprovalsCard v-if="leader" />

  <div class="cols">
    <section class="card wide" aria-labelledby="h-mine">
      <h2 id="h-mine" class="h2">{{ t('home.meetings') }}</h2>
      <p v-if="!upcoming.length" class="note pad">{{ t('home.meetingsNone') }}</p>
      <RouterLink v-for="it in upcoming" :key="it.key" :to="'/meetings/' + it.id" class="row link">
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

    <section class="card wide">
      <h2 class="h2">{{ t('bk.notices') }}</h2>
      <p v-if="!someNotices.length" class="note pad">{{ t('bk.noticesNone') }}</p>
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
