<script setup lang="ts">
// Week: one column per day with its bookings. Month: one cell per day with holidays and a count.
// Clicking a day opens it in the day timeline.
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { dayLabel, dayOf, hmOf, today, wdName, weekday, type Booking } from '../../lib/booking'
import { num } from '../../lib/holidays'

const props = defineProps<{ view: 'week' | 'month'; days: string[]; month: string; bookings: Booking[]; holidays: Record<string, string> }>()
const emit = defineEmits<{ open: [day: string] }>()
const { t, locale } = useI18n()

const byDay = computed(() => {
  const m: Record<string, { id: string; time: string; label: string; room: string; pend: boolean }[]> = {}
  for (const b of props.bookings) {
    for (const s of b.slots) {
      const d = dayOf(s.start)
      ;(m[d] ??= []).push({ id: b.id + s.start, time: hmOf(s.start), label: b.secret ? t('bk.secretMeeting') : b.title ?? '', room: b.roomName ?? t(`bk.formats.${b.format}`), pend: b.status !== 'approved' })
    }
  }
  for (const k in m) m[k].sort((a, b) => a.time.localeCompare(b.time))
  return m
})
const heads = computed(() => props.days.slice(0, 7).map((d) => wdName(d, locale.value)))
const isToday = (d: string) => d === today()
const offMonth = (d: string) => d.slice(0, 7) !== props.month
const weekend = (d: string) => [0, 6].includes(weekday(d))
</script>

<template>
  <div v-if="view === 'week'" class="week">
    <button v-for="d in days" :key="d" type="button" class="col" :class="{ today: isToday(d), weekend: weekend(d) }" @click="emit('open', d)">
      <span class="dh">{{ dayLabel(d, locale, false) }}</span>
      <span v-if="holidays[d]" class="hol">{{ holidays[d] }}</span>
      <span v-for="it in (byDay[d] ?? []).slice(0, 6)" :key="it.id" class="it" :class="{ pend: it.pend }">
        <b>{{ it.time }}</b> {{ it.label }}<small>{{ it.room }}</small>
      </span>
      <span v-if="(byDay[d]?.length ?? 0) > 6" class="more">{{ t('bk.more', { n: num(byDay[d].length - 6, locale) }) }}</span>
      <span v-if="!byDay[d]?.length && !holidays[d]" class="none">{{ t('bk.weekNone') }}</span>
    </button>
  </div>
  <div v-else class="month">
    <span v-for="h in heads" :key="h" class="mh">{{ h }}</span>
    <button v-for="d in days" :key="d" type="button" class="cell" :class="{ today: isToday(d), off: offMonth(d), weekend: weekend(d) }" @click="emit('open', d)">
      <span class="dn">{{ num(Number(d.slice(8)), locale) }}</span>
      <span v-if="holidays[d]" class="hol">{{ holidays[d] }}</span>
      <span v-else-if="byDay[d]?.length" class="cnt">{{ t('bk.monthCount', { n: num(byDay[d].length, locale) }) }}</span>
      <span v-if="byDay[d]?.length" class="cnt-n" aria-hidden="true">{{ num(byDay[d].length, locale) }}</span>
    </button>
  </div>
</template>

<style scoped>
.week { display: grid; grid-template-columns: repeat(7, minmax(130px, 1fr)); gap: 8px; overflow-x: auto; }
.col { display: flex; flex-direction: column; gap: 6px; min-height: 220px; padding: 10px; border: 1px solid var(--line); border-radius: 12px; background: var(--surface); text-align: left; font: inherit; color: var(--ink); cursor: pointer; }
.col:hover { border-color: var(--accent); }
.col.weekend, .cell.weekend { background: var(--surface-2); }
.col.today, .cell.today { border: 2px solid var(--accent); }
.dh { font-size: 13px; font-weight: 700; }
.hol { font-size: 12px; font-weight: 600; color: #8F4510; background: #FBEEE3; border-radius: 6px; padding: 2px 6px; }
.it { display: flex; flex-direction: column; font-size: 12px; padding: 6px 8px; border-radius: 8px; background: #FBEEE3; color: #5C2D0B; }
.it.pend { background: var(--surface); border: 1px dashed #A65015; color: #8F4510; }
.it small { color: var(--muted); }
.more, .none { font-size: 12px; color: var(--muted); }
.month { display: grid; grid-template-columns: repeat(7, minmax(90px, 1fr)); gap: 6px; overflow-x: auto; }
.mh { font-size: 12.5px; font-weight: 600; color: var(--muted); padding: 0 4px; }
.cell { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; min-height: 84px; padding: 8px; border: 1px solid var(--line); border-radius: 10px; background: var(--surface); font: inherit; color: var(--ink); cursor: pointer; text-align: left; }
.cell:hover { border-color: var(--accent); }
.cnt-n { display: none; }
.cell.off { opacity: 0.45; }
.dn { font-size: 14px; font-weight: 700; }
.cnt { font-size: 12px; font-weight: 600; color: var(--accent-dark); background: var(--accent-soft); border-radius: 6px; padding: 2px 6px; }

/* Phone: the week becomes a list of days; the month grid fits the screen width. */
@media (max-width: 760px) {
  .week { grid-template-columns: 1fr; overflow: visible; }
  .col { min-height: 0; }
  .month { grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 3px; overflow: visible; }
  .mh { font-size: 11px; padding: 0; text-align: center; }
  .cell { min-height: 52px; padding: 4px; align-items: center; border-radius: 8px; }
  .dn { font-size: 13px; }
  .cell .hol { display: none; }
  .cnt { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .cnt-n { display: grid; place-items: center; min-width: 20px; height: 20px; border-radius: 999px; background: var(--accent-soft); color: var(--accent-dark); font-size: 11px; font-weight: 700; }
}
</style>
