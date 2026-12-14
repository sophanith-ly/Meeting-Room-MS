<script setup lang="ts">
// «Service requests» for Administration & Finance (Admin for now): moved off the home page into the menu
// (UX review, 14 Dec 2026). Approved meetings from today that asked for services, equipment or a layout.
import { collection, limit, onSnapshot, orderBy, query, Timestamp, where } from 'firebase/firestore'
import { computed, onUnmounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { at, call, dayLabel, dayOf, hmOf, timeRange, today, type Booking } from '../../lib/booking'
import { db } from '../../lib/firebase'
import { num } from '../../lib/holidays'

const { t, locale } = useI18n()
const n = (v: number) => num(v, locale.value)
const prep = ref<Booking[]>([])
const equipNames = ref<Record<string, string>>({})
const stops = [
  onSnapshot(collection(db, 'equipment'), (s) => (equipNames.value = Object.fromEntries(s.docs.map((d) => [d.id, String(d.get('name'))])))),
  onSnapshot(query(collection(db, 'bookings'), where('status', '==', 'approved'), where('start', '>=', Timestamp.fromMillis(at(today(), '00:00'))), orderBy('start'), limit(50)), (s) => {
    prep.value = s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Booking, 'id'>) }))
  }),
]
onUnmounted(() => stops.forEach((f) => f()))

const list = computed(() => prep.value.filter((b) => b.services?.length || Object.keys(b.portable ?? {}).length || b.layout))
const titleOf = (b: Booking) => (b.secret ? t('bk.secretMeeting') : b.title ?? '')
const meta = (b: Booking) => {
  const s = b.slots[0]
  const when = dayOf(s.start) === today() ? hmOf(s.start) + '–' + hmOf(s.end) : `${dayLabel(dayOf(s.start), locale.value, false)} ${timeRange(s)}`
  const sv = b.services?.length ? ' · ' + b.services.map((x) => t('bk.services.' + x)).join(', ') : ''
  return `${b.roomName ?? t('bk.formats.' + b.format)} · ${when} · ${t('bk.nPeople', { n: n(b.headcount) })}${sv}`
}
const extras = (b: Booking) => [b.layout ? t('bk.layouts.' + b.layout) : '', ...Object.entries(b.portable ?? {}).map(([k, v]) => (equipNames.value[k] ?? k) + ' ' + n(v))].filter(Boolean).join(' · ')

const busy = ref('')
async function setPrep(b: Booking, done: boolean) {
  busy.value = b.id
  try {
    await call('markPrep', { id: b.id, done })
  } finally {
    busy.value = ''
  }
}
</script>

<template>
  <h1 class="page-title">{{ t('bk.services2') }}</h1>
  <section class="card col">
    <p class="note">{{ t('bk.svHint') }}</p>
    <p v-if="!list.length" class="note pad">{{ t('bk.svNone') }}</p>
    <div v-for="b in list" :key="b.id" class="row">
      <strong>{{ titleOf(b) }}</strong>
      <span class="sub">{{ meta(b) }}</span>
      <span v-if="extras(b)" class="sub">{{ extras(b) }}</span>
      <button type="button" class="btn tiny" :class="b.prepDone ? 'btn-ghost' : 'btn-primary'" :disabled="busy === b.id" @click="setPrep(b, !b.prepDone)">{{ b.prepDone ? t('bk.ready') + ' · ' + t('bk.undo') : t('bk.markReady') }}</button>
    </div>
  </section>
</template>

<style scoped>
.col { display: flex; flex-direction: column; gap: 4px; }
.pad { padding: 10px 0; }
.row { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; padding: 12px 0; border-top: 1px solid var(--line-soft); font-size: 14px; }
.sub { display: block; font-size: 13px; color: var(--muted); }
.tiny { min-height: 44px; padding: 0 12px; font-size: 13px; margin-top: 4px; }
</style>
