<script setup lang="ts">
// «កិច្ចប្រជុំ»: upcoming meetings I organise, and invitations I received.
import { collection, onSnapshot, orderBy, query, Timestamp, where } from 'firebase/firestore'
import { computed, onUnmounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { dayLabel, dayOf, LIVE, timeRange, type Booking } from '../../lib/booking'
import { db } from '../../lib/firebase'
import type { Invite } from '../../lib/meeting'
import { profile } from '../../lib/session'
import MinutesSearch from './MinutesSearch.vue'

const { t, locale } = useI18n()
const me = computed(() => profile.value?.uid ?? '')
const mineB = ref<Booking[]>([])
const invites = ref<Invite[]>([])
let stops: (() => void)[] = []
watch(me, (uid) => {
  stops.forEach((f) => f())
  stops = []
  if (!uid) return
  const from = Timestamp.fromMillis(Date.now() - 15 * 86400e3)
  stops.push(
    onSnapshot(query(collection(db, 'bookings'), where('people', 'array-contains', uid), where('start', '>=', from), orderBy('start')), (s) => {
      mineB.value = s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Booking, 'id'>) }))
    }),
    onSnapshot(query(collection(db, 'invites'), where('uid', '==', uid), where('sent', '==', true), where('startTs', '>=', from), orderBy('startTs')), (s) => {
      invites.value = s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Invite, 'id'>) }))
    }),
  )
}, { immediate: true })
onUnmounted(() => stops.forEach((f) => f()))

const now = Date.now()
const ends = (b: Booking) => b.slots[b.slots.length - 1].end
const organised = computed(() => mineB.value.filter((b) => (b.bookedBy === me.value || b.onBehalfOf === me.value) && LIVE.includes(b.status) && ends(b) > now))
const invited = computed(() => invites.value.filter((i) => !i.cancelled && i.end > now))
const when = (start: number, end: number) => `${dayLabel(dayOf(start), locale.value, false)} · ${timeRange({ start, end })}`
const RS_CLS: Record<string, string> = { yes: 'chip-ok', no: 'chip-bad', del: 'chip-info', wait: 'chip-warn' }
</script>

<template>
  <header>
    <h1 class="page-title">{{ t('nav.meeting') }}</h1>
    <p class="muted">{{ t('mt.sub') }}</p>
  </header>
  <div class="wrap">
    <section class="card col">
      <h2 class="h2">{{ t('mt.invited') }}</h2>
      <p v-if="!invited.length" class="note">{{ t('mt.noneInv') }}</p>
      <RouterLink v-for="i in invited" :key="i.id" :to="'/meetings/' + i.bookingId" class="row">
        <span class="grow"><strong>{{ i.title ?? t('bk.secretMeeting') }}</strong><span class="sub">{{ when(i.start, i.end) }}<template v-if="i.roomName"> · {{ i.roomName }}</template> · {{ t('mt.roles.' + i.role) }}</span></span>
        <span class="chip" :class="RS_CLS[i.reply]">{{ t('mt.rs.' + i.reply) }}</span>
      </RouterLink>
    </section>
    <section class="card col">
      <h2 class="h2">{{ t('mt.organised') }}</h2>
      <p v-if="!organised.length" class="note">{{ t('mt.noneOrg') }}</p>
      <RouterLink v-for="b in organised" :key="b.id" :to="'/meetings/' + b.id" class="row">
        <span class="grow"><strong>{{ b.title ?? t('bk.secretMeeting') }}</strong><span class="sub">{{ when(b.slots[0].start, b.slots[0].end) }}<template v-if="b.roomName"> · {{ b.roomName }}</template> · {{ t('mt.total', { n: (b as Booking & { invitees?: string[] }).invitees?.length ?? 0, g: (b as Booking & { guestCount?: number }).guestCount ?? 0 }) }}</span></span>
        <span class="chip" :class="b.status === 'approved' ? 'chip-ok' : 'chip-warn'">{{ t('mt.status.' + b.status) }}</span>
      </RouterLink>
    </section>
  </div>
  <MinutesSearch class="search" />
</template>

<style scoped>
.search { margin-top: 20px; }
.wrap { display: flex; flex-wrap: wrap; gap: 20px; align-items: flex-start; }
.col { flex: 1 1 420px; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.row { display: flex; align-items: center; gap: 12px; padding: 12px 0; border-top: 1px solid var(--line-soft); color: var(--ink); text-decoration: none; }
.row:hover strong { color: var(--accent); }
.grow { flex: 1; min-width: 0; }
.grow strong { display: block; font-size: 15px; }
.sub { display: block; font-size: 13px; color: var(--muted); }
.chip-info { background: #E3F2FA; color: #005A8C; }
.chip-bad { background: #FDE8E8; color: #A3121A; }
</style>
