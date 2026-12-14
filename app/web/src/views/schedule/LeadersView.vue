<script setup lang="ts">
// «ប្រតិទិនថ្នាក់ដឹកនាំ» (issue #10, design/canvas/build/leaders.py): the leaders' week, a common free time,
// and the weekly programme printed (or saved as PDF) by the browser, always in Khmer.
// Nothing here is written: bookings and busy times are readable by all staff, and firestore.rules decide
// which titles the reader gets (confidential ones arrive without a title and show as "Busy").
import { collection, doc, getDoc, onSnapshot, orderBy, query, Timestamp, where } from 'firebase/firestore'
import { computed, onUnmounted, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { dayLabel, today, type Booking } from '../../lib/booking'
import { db } from '../../lib/firebase'
import { buildRows, commonFree, LEADER_RANKS, mondayOf, timeOf, weekDays, hmOf, type Acting, type Leader } from '../../lib/leaders'
import { dateLong, hm as hmKm, km, rankKm, weekday as weekdayKm } from '../../lib/letter'
import type { EntryBusy, EntryDetails, Kind } from '../../lib/schedule'
import { profile } from '../../lib/session'
import { usePrintCss } from '../../lib/printCss'

usePrintCss('@page { size: A4 landscape; margin: 12mm; } #app { display: none !important; }')

const { t, locale } = useI18n()
const route = useRoute()
const router = useRouter()
const at = (date: string, hm: string) => Date.parse(`${date}T${hm}:00+07:00`)

const monday = ref(mondayOf(/^\d{4}-\d{2}-\d{2}$/.test(String(route.query.week)) ? String(route.query.week) : today()))
watch(monday, (m) => router.replace({ query: { ...route.query, week: m === mondayOf(today()) ? undefined : m } }))
const days = computed(() => weekDays(monday.value))
const shift = (n: number) => (monday.value = new Date(at(monday.value, '12:00') + n * 7 * 86400e3 + 7 * 3600e3).toISOString().slice(0, 10))

// ---- live data -------------------------------------------------------------------------------
const leaders = ref<Leader[]>([])
const actings = ref<Acting[]>([])
const bookings = ref<Booking[]>([])
const titles = reactive<Record<string, string>>({})
const entries = ref<EntryBusy[]>([])
const details = reactive<Record<string, EntryDetails | null>>({})
const holidays = ref<Record<string, string>>({})
const stops: (() => void)[] = []
let stopWeek: (() => void)[] = []

stops.push(
  onSnapshot(query(collection(db, 'users'), where('rank', 'in', LEADER_RANKS)), (s) => {
    leaders.value = s.docs.filter((d) => d.get('active') !== false)
      .map((d) => ({ id: d.id, name: String(d.get('name') ?? d.id), title: String(d.get('title') ?? ''), rank: String(d.get('rank')) }))
  }),
  onSnapshot(collection(db, 'actings'), (s) => (actings.value = s.docs.map((d) => d.data() as Acting)), () => (actings.value = [])),
)

watch(monday, (m) => {
  stopWeek.forEach((f) => f())
  const from = Timestamp.fromMillis(at(m, '00:00') - 15 * 86400e3) // a booking or entry spans at most 15 days
  const to = Timestamp.fromMillis(at(m, '00:00') + 5 * 86400e3)
  stopWeek = [
    onSnapshot(query(collection(db, 'bookings'), where('start', '>=', from), where('start', '<', to), orderBy('start')), (s) => {
      bookings.value = s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Booking, 'id'>) }))
      // A confidential meeting's title is only readable by the people on it; for everyone else it stays "Busy".
      for (const b of bookings.value) {
        if (!b.secret || b.id in titles || !b.people?.includes(profile.value?.uid ?? '')) continue
        titles[b.id] = ''
        getDoc(doc(db, 'bookingDetails', b.id)).then((x) => (titles[b.id] = String(x.get('title') ?? ''))).catch(() => undefined)
      }
    }),
    onSnapshot(query(collection(db, 'entries'), where('deleted', '==', false), where('start', '>=', from), where('start', '<', to), orderBy('start')), (s) => {
      entries.value = s.docs.map((d) => ({ id: d.id, owner: String(d.get('owner')), createdBy: String(d.get('createdBy')), slots: d.get('slots') ?? [], deleted: false, deletedAt: null, deletedBy: null }))
      for (const e of entries.value) {
        if (e.id in details) continue
        details[e.id] = null
        // Details the reader may not see are refused by the rules: the entry then shows as "Busy".
        getDoc(doc(db, 'entryDetails', e.id)).then((x) => (details[e.id] = x.exists() ? (x.data() as EntryDetails) : null)).catch(() => undefined)
      }
    }),
    onSnapshot(query(collection(db, 'holidays'), where('date', '>=', m), where('date', '<=', weekDays(m)[4])), (s) => {
      holidays.value = Object.fromEntries(s.docs.map((d) => [d.id, String(d.get('name'))]))
    }, () => (holidays.value = {})),
  ]
}, { immediate: true })
onUnmounted(() => [...stops, ...stopWeek].forEach((f) => f()))

const rows = computed(() => buildRows(leaders.value, days.value, bookings.value, titles, entries.value, details, actings.value))
const canPrivate = computed(() => profile.value?.perms.can_view_private === true)

// ---- common free time ------------------------------------------------------------------------
const picked = ref<string[]>([])
watch(rows, (r) => { if (!picked.value.length) picked.value = r.filter((x) => ['dg', 'ddg'].includes(x.leader.rank)).map((x) => x.leader.id) }, { immediate: true })
const toggle = (id: string) => (picked.value = picked.value.includes(id) ? picked.value.filter((x) => x !== id) : [...picked.value, id])
const now = ref(Date.now())
const tick = setInterval(() => (now.value = Date.now()), 60000)
onUnmounted(() => clearInterval(tick))
const free = computed(() => commonFree(rows.value, picked.value, days.value, now.value, holidays.value))

// ---- labels ----------------------------------------------------------------------------------
const K_CLS: Record<Kind, string> = { IN: 'k-in', EX: 'k-ex', ON: 'k-on', PB: 'k-pb' }
const short = (d: string) => dayLabel(d, locale.value, false)
const weekTitle = computed(() => t('ld.week', { from: short(days.value[0]), to: dayLabel(days.value[4], locale.value) }))
const initials = (name: string) => [...name.replace(/^(ឯកឧត្តម|លោកជំទាវ|លោកស្រី|លោក|អ្នកស្រី)\s*/, '')].slice(0, 2).join('')
const itemText = (c: { title: string | null }) => c.title || t('ld.busy')
const itemTime = (c: { start: number; end: number; allDay: boolean }) => (c.allDay ? t('ld.allDay') : hmOf(c.start))
const actingText = (a: Acting) => t('ld.acting', { rank: t('rank.' + a.as), from: short(a.from), to: short(a.to) })

// Printed programme: always Khmer, Khmer digits.
const printDay = (d: string) => `ថ្ងៃ${weekdayKm(at(d, '12:00'))} ${km(Number(d.slice(8)))}`
const printRange = computed(() => t('ld.print.range', { from: dateLong(at(days.value[0], '12:00'), false).replace(/^ថ្ងៃទី/, ''), to: dateLong(at(days.value[4], '12:00'), false).replace(/^ថ្ងៃទី/, '') }))
const printTime = (c: { start: number; end: number; allDay: boolean }) => (c.allDay ? 'ពេញថ្ងៃ' : `${hmKm(c.start)}–${hmKm(c.end)}`)
const printed = computed(() => dateLong(now.value))
const print = () => window.print()
</script>

<template>
  <div class="no-print">
    <header class="top">
      <div class="grow">
        <h1 class="page-title">{{ t('nav.leaders') }}</h1>
        <p class="muted">{{ t('ld.sub') }}</p>
      </div>
      <button type="button" class="btn btn-ghost" @click="print">{{ t('ld.pdf') }}</button>
    </header>

    <section class="card grid-card" aria-labelledby="ld-week">
      <div class="head">
        <h2 id="ld-week" class="h2 grow">{{ weekTitle }}</h2>
        <div class="nav">
          <button type="button" class="btn btn-ghost" :aria-label="t('ld.prev')" @click="shift(-1)">‹</button>
          <button type="button" class="btn btn-ghost" @click="monday = mondayOf(today())">{{ t('ld.thisWeek') }}</button>
          <button type="button" class="btn btn-ghost" :aria-label="t('ld.next')" @click="shift(1)">›</button>
        </div>
      </div>
      <div class="legend">
        <span v-for="k in (['IN', 'EX', 'ON', 'PB'] as const)" :key="k"><i :class="K_CLS[k]" />{{ t('ld.legend.' + k) }}</span>
        <span><i class="k-free" />{{ t('ld.legend.free') }}</span>
      </div>

      <p v-if="!rows.length" class="note">{{ t('ld.none') }}</p>
      <div v-else class="scroll">
        <table class="cal">
          <thead>
            <tr>
              <th scope="col" class="who-h"><span class="sr-only">{{ t('ld.print.leader') }}</span></th>
              <th v-for="d in days" :key="d" scope="col" :class="{ today: d === today() }">
                {{ short(d) }}<span v-if="holidays[d]" class="hol">{{ holidays[d] }}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in rows" :key="r.leader.id">
              <th scope="row" class="who">
                <span class="ini" aria-hidden="true">{{ initials(r.leader.name) }}</span>
                <span class="min0">
                  <span class="name">{{ r.leader.name }}</span>
                  <span class="rank">{{ t('rank.' + r.leader.rank) }}</span>
                  <span v-if="r.acting" class="chip act">{{ actingText(r.acting) }}</span>
                </span>
              </th>
              <td v-for="(cell, i) in r.cells" :key="days[i]" :class="{ empty: !cell.length, off: !!holidays[days[i]] }">
                <span v-for="c in cell" :key="c.key" class="item" :class="K_CLS[c.kind]" :title="timeOf(c) + ' ' + itemText(c)">
                  <strong>{{ itemTime(c) }}</strong> {{ itemText(c) }}
                </span>
                <span v-if="!cell.length" class="free">{{ holidays[days[i]] ? t('ld.holiday') : t('ld.free') }}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="note">{{ canPrivate ? t('ld.privPriv') : t('ld.privStaff') }}</p>
    </section>

    <section v-if="rows.length" class="card common" aria-labelledby="ld-common">
      <div class="col">
        <h2 id="ld-common" class="h2">{{ t('ld.common') }}</h2>
        <p class="note">{{ t('ld.commonSub') }}</p>
        <div class="pills">
          <button v-for="r in rows" :key="r.leader.id" type="button" class="pill" :aria-pressed="picked.includes(r.leader.id)" @click="toggle(r.leader.id)">{{ r.leader.name }}</button>
        </div>
      </div>
      <div class="col">
        <p v-if="!picked.length" class="note">{{ t('ld.pickSome') }}</p>
        <p v-else-if="!free.length" class="note">{{ t('ld.noFree') }}</p>
        <div v-for="f in free" :key="f.start" class="slot">
          <span class="grow">{{ short(f.day) }} · {{ timeOf(f) }}</span>
          <RouterLink :to="{ path: '/booking', query: { date: f.day, new: '1' } }" class="btn btn-primary">{{ t('ld.bookIt') }}</RouterLink>
        </div>
      </div>
    </section>
  </div>

  <!-- Weekly programme, printed on A4 landscape. -->
  <Teleport to="body">
  <article class="print-only print-ld programme" lang="km">
    <header class="p-head">
      <div class="p-left">
        <div>{{ t('ld.print.ministry') }}</div>
        <div class="p-bold">{{ t('ld.print.nis') }}</div>
      </div>
      <div class="p-right">
        <div class="p-bold">{{ t('ld.print.kingdom') }}</div>
        <div class="p-bold">{{ t('ld.print.motto') }}</div>
        <div class="p-orn">៚ ៙ ៛</div>
      </div>
    </header>
    <h1 class="p-title">{{ t('ld.print.title') }}</h1>
    <p class="p-sub">{{ printRange }}</p>
    <p class="p-sub">ថ្ងៃ.......... ខែ.......... ឆ្នាំ.......... ព.ស. ..........</p>
    <table class="p-table">
      <thead>
        <tr>
          <th class="p-who">{{ t('ld.print.leader') }}</th>
          <th v-for="d in days" :key="d">{{ printDay(d) }}<div v-if="holidays[d]" class="p-hol">{{ holidays[d] }}</div></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="r in rows" :key="r.leader.id">
          <th class="p-who">
            <div class="p-bold">{{ r.leader.title }} {{ r.leader.name }}</div>
            <div>{{ rankKm(r.leader.rank) }}</div>
            <div v-if="r.acting" class="p-act">ស្តីទី{{ rankKm(r.acting.as) }}</div>
          </th>
          <td v-for="(cell, i) in r.cells" :key="days[i]">
            <div v-for="c in cell" :key="c.key" class="p-item"><span class="p-time">{{ printTime(c) }}</span> {{ c.title || 'រវល់' }}</div>
          </td>
        </tr>
      </tbody>
    </table>
    <p class="p-foot">{{ t('ld.print.printed', { when: printed }) }}</p>
  </article>
  </Teleport>
</template>

<style scoped>
.top { display: flex; flex-wrap: wrap; align-items: center; gap: 14px; margin-bottom: 16px; }
.grow { flex: 1 1 260px; min-width: 0; }
.min0 { min-width: 0; }
.grid-card { display: flex; flex-direction: column; gap: 10px; }
.head { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.nav { display: flex; gap: 6px; }
.nav .btn { min-width: 44px; }
.legend { display: flex; flex-wrap: wrap; gap: 14px; font-size: 12.5px; color: var(--ink-2); }
.legend span { display: inline-flex; align-items: center; gap: 6px; }
.legend i { width: 10px; height: 10px; border-radius: 3px; }
i.k-in { background: #1A1A96; } i.k-ex { background: #A65015; } i.k-on { background: #0077B6; } i.k-pb { background: #5B6470; } i.k-free { background: #B9D6AC; }
.scroll { overflow-x: auto; }
.cal { width: 100%; min-width: 980px; border-collapse: separate; border-spacing: 6px; table-layout: fixed; }
.cal thead th { padding: 8px 10px; border-radius: 10px; background: var(--hover); color: var(--ink-2); font-size: 13.5px; font-weight: 700; text-align: center; }
.cal thead th.today { background: #EBEBFA; color: #14147A; }
.cal .who-h { background: transparent; width: 220px; }
.hol { display: block; font-size: 11.5px; font-weight: 600; color: #A61B1B; }
.who { display: flex; align-items: center; gap: 10px; padding: 6px 0; text-align: left; font-weight: 400; }
.ini { width: 38px; height: 38px; border-radius: 50%; background: #EBEBFA; color: #14147A; font-size: 13px; font-weight: 700; display: flex; align-items: center; justify-content: center; flex: none; }
.name { display: block; font-size: 14px; font-weight: 700; line-height: 1.5; }
.rank { display: block; font-size: 12px; color: var(--muted); line-height: 1.5; }
.act { background: #FBEEE3; color: #8F4510; font-size: 11.5px; padding: 1px 8px; }
.cal td { min-height: 64px; height: 64px; vertical-align: top; border-radius: 10px; background: var(--surface); border: 1px solid var(--line); padding: 5px; }
.cal td.empty { background: #F7FBF5; border-color: #D8E9CF; vertical-align: middle; text-align: center; }
.cal td.off { background: var(--hover); border-color: #E3E7EA; }
.item { display: block; margin-bottom: 4px; padding: 3px 7px; border-radius: 7px; border-left: 3px solid #5B6470; background: #F1F3F5; font-size: 12px; line-height: 1.5; color: var(--ink); overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.item.k-in { border-left-color: #1A1A96; background: #F3F3FC; } .item.k-ex { border-left-color: #A65015; background: #FDF5EF; } .item.k-on { border-left-color: #0077B6; background: #EEF7FC; }
.free { font-size: 12px; font-weight: 600; color: #2F5E1D; }
.cal td.off .free { color: var(--muted); }
.common { display: flex; flex-wrap: wrap; gap: 18px; align-items: flex-start; margin-top: 20px; }
.col { flex: 1 1 360px; min-width: 0; display: flex; flex-direction: column; gap: 8px; }
.pills { display: flex; flex-wrap: wrap; gap: 6px; }
.pill { min-height: 44px; padding: 0 12px; border-radius: 999px; border: 1px solid var(--line); background: var(--surface); color: var(--ink-2); font-size: 13px; font-weight: 500; }
.pill[aria-pressed='true'] { background: #EBEBFA; color: #14147A; border-color: #BFC0EC; }
.slot { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; padding: 10px 14px; border-radius: 12px; background: #EAF3E5; font-size: 14px; font-weight: 600; color: #2F5E1D; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }

.print-only { display: none; }
.programme { font-family: 'Khmer OS Siemreap', 'Noto Sans Khmer', sans-serif; color: #000; font-size: 10.5pt; line-height: 1.6; }
.p-head { display: flex; justify-content: space-between; align-items: flex-start; }
.p-left { text-align: center; }
.p-right { text-align: center; }
.p-bold { font-weight: 700; }
.p-orn { font-size: 12pt; letter-spacing: 4px; }
.p-title { margin: 8px 0 0; text-align: center; font-size: 14pt; font-weight: 700; }
.p-sub { margin: 0; text-align: center; }
.p-table { width: 100%; margin-top: 10px; border-collapse: collapse; table-layout: fixed; }
.p-table th, .p-table td { border: 1px solid #000; padding: 4px 6px; vertical-align: top; }
.p-table thead th { background: #EEE; text-align: center; }
.p-who { width: 17%; text-align: left; font-weight: 400; }
.p-hol { font-weight: 400; font-size: 9pt; }
.p-act { font-size: 9pt; font-style: italic; }
.p-item { margin-bottom: 3px; }
.p-time { font-weight: 700; }
.p-foot { margin-top: 8px; font-size: 9pt; text-align: right; }
</style>

<style>
@media print {
  .print-ld { display: block !important; }
}
</style>
