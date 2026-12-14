<script setup lang="ts">
// Phone booking: (1) pick a day from a strip, (2) a start time and how long, (3) the rooms as cards, free ones
// first, each with a «Book» button. The wide timeline stays for computers (DayTimeline).
import { computed, nextTick, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { at, clash, dayLabel, hmOf, plusDays, timeRange, today, wdName, weekday, type Booking, type Slot } from '../../lib/booking'
import { num } from '../../lib/holidays'
import type { Block, RoomRow } from './useBookingData'

const props = defineProps<{
  day: string
  start: string
  len: number
  rooms: RoomRow[]
  bookings: Booking[]
  holidays: Record<string, string>
  blockOn: (roomId: string, date: string) => Block | null
  bufferMin: number
  editId: string | null
  picked: string | null
}>()
const emit = defineEmits<{ 'update:day': [d: string]; 'update:start': [hm: string]; 'update:len': [n: number]; book: [roomId: string, hm: string, len: number] }>()
const { t, locale } = useI18n()
const n = (v: number) => num(v, locale.value)

// ---- (1) Days: two weeks from today, or from the day shown when it is outside them.
const strip = computed(() => {
  const t0 = today()
  const from = props.day < t0 || props.day > plusDays(t0, 13) ? props.day : t0
  return Array.from({ length: 14 }, (_, i) => plusDays(from, i))
})
const monthOf = (d: string) => dayLabel(d, locale.value, false).split(' ').slice(2).join(' ')
const stripEl = ref<HTMLElement | null>(null)
function centre() {
  const el = stripEl.value?.querySelector<HTMLElement>('[aria-pressed="true"]')
  const box = stripEl.value
  if (el && box) box.scrollTo({ left: el.offsetLeft - (box.clientWidth - el.clientWidth) / 2, behavior: 'smooth' })
}
watch(() => props.day, () => nextTick(centre))
nextTick(centre)

// ---- (2) Start time and length.
const hm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
const mins = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5))
const STARTS = Array.from({ length: 22 }, (_, i) => hm(7 * 60 + i * 30)) // 07:00 – 17:30
const LENS = [30, 60, 90, 120, 180]
const lenLabel = (m: number) => (m < 60 ? t('bk.ph.min', { n: n(m) }) : m % 60 ? t('bk.ph.hrHalf', { n: n(Math.floor(m / 60)) }) : t('bk.ph.hr', { n: n(m / 60) }))
const starts = computed(() => (STARTS.includes(props.start) ? STARTS : [...STARTS, props.start].sort()))

// ---- (3) Rooms at that time.
const LAST = 20 * 60 // latest end offered when looking for the next free time
const slotAt = (s: string): Slot => ({ start: at(props.day, s), end: at(props.day, s) + props.len * 60000 })
const past = computed(() => slotAt(props.start).start < Date.now())
const cards = computed(() => {
  const buf = props.bufferMin * 60000
  const rows = props.rooms.map((r) => {
    const mine = props.bookings.filter((b) => b.roomId === r.id && b.id !== props.editId)
    const block = props.blockOn(r.id, props.day)
    const taken = mine
      .flatMap((b) => b.slots.filter((s) => hmDay(s.start) === props.day).map((s) => ({ id: b.id + s.start, time: timeRange(s), pend: b.status !== 'approved' })))
      .sort((a, b) => a.time.localeCompare(b.time))
    const freeAt = (s: string) => !mine.some((b) => clash(b.slots, [slotAt(s)], buf))
    let next: string | null = null
    if (!block && !freeAt(props.start)) {
      for (let m = mins(props.start) + 30; m + props.len <= LAST; m += 30) {
        if (freeAt(hm(m))) { next = hm(m); break }
      }
    }
    const state = block ? 'blocked' : freeAt(props.start) ? 'free' : 'busy'
    return { r, block, taken, state, next }
  })
  const order = ['free', 'busy', 'blocked']
  return rows.sort((a, b) => order.indexOf(a.state) - order.indexOf(b.state) || a.r.seats - b.r.seats)
})
const hmDay = (ms: number) => new Date(ms + 7 * 3600e3).toISOString().slice(0, 10)
const freeCount = computed(() => cards.value.filter((c) => c.state === 'free').length)
const endOf = computed(() => hmOf(slotAt(props.start).end))
</script>

<template>
  <div class="ph">
    <h3 class="step">{{ t('bk.ph.day') }}</h3>
    <div ref="stripEl" class="strip" role="group" :aria-label="t('bk.ph.day')">
      <button
        v-for="d in strip" :key="d" type="button" class="d"
        :class="{ we: [0, 6].includes(weekday(d)), hol: holidays[d] }" :aria-pressed="d === day" :aria-label="dayLabel(d, locale)"
        @click="emit('update:day', d)"
      >
        <span class="wd">{{ d === today() ? t('bk.ph.today') : wdName(d, locale) }}</span>
        <span class="dn">{{ n(Number(d.slice(8))) }}</span>
        <span class="mo">{{ monthOf(d) }}</span>
      </button>
    </div>
    <p v-if="holidays[day]" class="banner banner-warn">{{ t('bk.holiday', { name: holidays[day] }) }}</p>

    <h3 class="step">{{ t('bk.ph.time') }}</h3>
    <div class="time">
      <label class="field st">{{ t('bk.ph.start') }}
        <select class="input" :value="start" @change="emit('update:start', ($event.target as HTMLSelectElement).value)">
          <option v-for="s in starts" :key="s" :value="s">{{ s }}</option>
        </select>
      </label>
      <div class="lens" role="group" :aria-label="t('bk.ph.len')">
        <button v-for="m in LENS" :key="m" type="button" class="pill" :aria-pressed="len === m" @click="emit('update:len', m)">{{ lenLabel(m) }}</button>
      </div>
    </div>

    <h3 class="step">{{ t('bk.ph.rooms') }} <span class="cnt">{{ t('bk.ph.nFree', { n: n(freeCount), total: n(cards.length), time: start + '–' + endOf }) }}</span></h3>
    <p v-if="past" class="banner banner-warn">{{ t('bk.ph.past') }}</p>
    <ul class="cards">
      <li v-for="c in cards" :key="c.r.id" class="rc" :class="[c.state, { on: picked === c.r.id }]">
        <div class="rh">
          <div class="grow">
            <strong>{{ c.r.name }}</strong>
            <span class="sub">{{ t('bk.seats', { floor: c.r.floor || '–', n: n(c.r.seats) }) }}</span>
          </div>
          <button v-if="c.state === 'free'" type="button" class="btn btn-primary" :disabled="past" @click="emit('book', c.r.id, start, len)">{{ t('bk.ph.book') }}</button>
          <button v-else-if="c.next" type="button" class="btn btn-ghost" @click="emit('book', c.r.id, c.next, len)">{{ t('bk.ph.bookAt', { hm: c.next }) }}</button>
        </div>
        <p class="st-line" :class="c.state">
          <template v-if="c.state === 'free'">{{ t('bk.ph.free', { time: start + '–' + endOf }) }}</template>
          <template v-else-if="c.state === 'blocked'">{{ t('bk.blockedRoom', { reason: c.block?.reason || '—' }) }}</template>
          <template v-else>{{ t('bk.ph.busy') }} {{ c.next ? t('bk.ph.freeFrom', { hm: c.next }) : t('bk.ph.noneLeft') }}</template>
        </p>
        <div v-if="c.taken.length && c.state !== 'blocked'" class="taken">
          <span class="lbl">{{ t('bk.ph.taken') }}</span>
          <span v-for="x in c.taken" :key="x.id" class="tk" :class="{ pend: x.pend }">{{ x.time }}</span>
        </div>
      </li>
    </ul>
    <p v-if="!rooms.length" class="note">{{ t('bk.noRooms') }}</p>
  </div>
</template>

<style scoped>
.ph { display: flex; flex-direction: column; gap: 10px; }
.step { margin: 6px 0 0; font-size: 14px; font-weight: 700; color: var(--ink); display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px; }
.cnt { font-size: 12.5px; font-weight: 600; color: var(--muted); }
.strip { display: flex; gap: 8px; overflow-x: auto; padding: 2px 2px 6px; margin: 0 -2px; scroll-snap-type: x proximity; -webkit-overflow-scrolling: touch; }
.d { flex: none; width: 60px; min-height: 72px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; border: 1px solid var(--line); border-radius: 14px; background: var(--surface); color: var(--ink-2); font: inherit; scroll-snap-align: center; }
.d .wd { font-size: 11.5px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 56px; }
.d .dn { font-size: 19px; font-weight: 700; line-height: 1.3; color: var(--ink); }
.d .mo { font-size: 11px; color: var(--muted); white-space: nowrap; }
.d.we .wd, .d.we .dn { color: #A61B1B; }
.d.hol { border-color: #EBC9AE; background: #FBEEE3; }
.d[aria-pressed='true'] { background: var(--accent); border-color: var(--accent); }
.d[aria-pressed='true'] span { color: #FFFFFF; }
.time { display: flex; flex-direction: column; gap: 10px; }
.st { max-width: 200px; }
.lens { display: flex; flex-wrap: wrap; gap: 6px; }
.pill { min-height: 44px; padding: 0 12px; border-radius: 999px; border: 1px solid var(--line); background: var(--surface); color: var(--ink-2); font: inherit; font-size: 13.5px; font-weight: 600; }
.pill[aria-pressed='true'] { background: var(--accent-soft); color: var(--accent-dark); border-color: #BFC0EC; }
.cards { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
.rc { padding: 12px 14px; border: 1px solid var(--line); border-left: 4px solid #4F8A3A; border-radius: 14px; background: var(--surface); display: flex; flex-direction: column; gap: 6px; }
.rc.busy { border-left-color: #A65015; }
.rc.blocked { border-left-color: var(--muted); opacity: 0.75; }
.rc.on { border-color: var(--accent); border-left-color: var(--accent); box-shadow: 0 0 0 1px var(--accent); }
.rh { display: flex; align-items: center; gap: 10px; }
.grow { flex: 1; min-width: 0; }
.rh strong { display: block; font-size: 14.5px; overflow-wrap: anywhere; }
.sub { display: block; font-size: 12.5px; color: var(--muted); }
.rh .btn { flex: none; }
.st-line { margin: 0; font-size: 13px; font-weight: 600; }
.st-line.free { color: #2F5E1D; }
.st-line.busy { color: #8F4510; }
.st-line.blocked { color: var(--ink-2); }
.taken { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; font-size: 12px; }
.lbl { color: var(--muted); }
.tk { padding: 2px 8px; border-radius: 999px; background: #FBEEE3; color: #5C2D0B; font-weight: 600; }
.tk.pend { background: var(--surface); border: 1px dashed #A65015; color: #8F4510; }
</style>
