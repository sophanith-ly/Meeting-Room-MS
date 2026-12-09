<script setup lang="ts">
// Rooms down the side, 07:00–18:00 across. Click a free space to pick the room and the half hour.
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { at, timeRange, type Booking, type Slot } from '../../lib/booking'
import { num } from '../../lib/holidays'
import type { Block, RoomRow } from './useBookingData'

const props = defineProps<{
  day: string
  rooms: RoomRow[]
  bookings: Booking[]
  holiday: string | null
  blockOn: (roomId: string, date: string) => Block | null
  bufferMin: number
  selection: { roomId: string | null; slot: Slot | null }
  me: string
  editId: string | null
}>()
const emit = defineEmits<{ pick: [roomId: string, hm: string] }>()
const { t, locale } = useI18n()

const FIRST = 7
const LAST = 18
const span = (LAST - FIRST) * 3600e3
const dayStart = computed(() => at(props.day, String(FIRST).padStart(2, '0') + ':00'))
const pos = (s: number, e: number) => {
  const l = Math.max(0, (s - dayStart.value) / span)
  const r = Math.min(1, (e - dayStart.value) / span)
  return { left: (l * 100).toFixed(2) + '%', width: (Math.max(0, r - l) * 100).toFixed(2) + '%' }
}
const hours = Array.from({ length: LAST - FIRST }, (_, i) => String(FIRST + i).padStart(2, '0') + ':00')

const rows = computed(() =>
  props.rooms.map((r) => {
    const block = props.blockOn(r.id, props.day)
    const items = props.bookings
      .filter((b) => b.roomId === r.id && b.id !== props.editId)
      .flatMap((b) => b.slots.filter((s) => s.end > dayStart.value && s.start < dayStart.value + span).map((s) => ({ b, s })))
      .map(({ b, s }) => ({
        id: b.id + s.start,
        ...pos(s.start, s.end),
        buf: pos(s.end, s.end + props.bufferMin * 60000),
        label: b.secret ? t('bk.secretMeeting') : b.title ?? '',
        time: timeRange(s),
        kind: b.secret ? 'secret' : b.status === 'approved' ? 'ok' : 'pend',
        mine: b.people?.includes(props.me),
      }))
    const sel = props.selection.roomId === r.id && props.selection.slot ? pos(props.selection.slot.start, props.selection.slot.end) : null
    return { r, block, items, sel }
  }),
)

function pick(e: MouseEvent, roomId: string) {
  const el = e.currentTarget as HTMLElement
  const x = (e.clientX - el.getBoundingClientRect().left) / el.clientWidth
  const half = Math.floor(x * (LAST - FIRST) * 2)
  const h = FIRST + Math.floor(half / 2)
  emit('pick', roomId, `${String(h).padStart(2, '0')}:${half % 2 ? '30' : '00'}`)
}
function key(e: KeyboardEvent, roomId: string) {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    emit('pick', roomId, '09:00')
  }
}
</script>

<template>
  <div class="tl">
    <p v-if="holiday" class="banner banner-warn">{{ t('bk.holiday', { name: holiday }) }}</p>
    <div class="grid">
      <div class="head-cell" />
      <div class="hours" aria-hidden="true">
        <span v-for="h in hours" :key="h">{{ h }}</span>
      </div>
      <template v-for="row in rows" :key="row.r.id">
        <div class="room">
          <span class="nm">{{ row.r.name }}</span>
          <span class="info">{{ t('bk.seats', { floor: row.r.floor || '–', n: num(row.r.seats, locale) }) }}</span>
        </div>
        <div
          class="lane"
          :class="{ blocked: row.block || holiday }"
          :role="row.block || holiday ? undefined : 'button'"
          :tabindex="row.block || holiday ? -1 : 0"
          :aria-label="row.r.name + ' · ' + t('bk.pickHint')"
          @click="!row.block && !holiday && pick($event, row.r.id)"
          @keydown="!row.block && !holiday && key($event, row.r.id)"
        >
          <span v-if="row.block" class="block-note">{{ t('bk.blockedRoom', { reason: row.block.reason || '—' }) }}</span>
          <template v-for="it in row.items" :key="it.id">
            <span class="buf" :style="{ left: it.buf.left, width: it.buf.width }" aria-hidden="true" />
            <span class="bk" :class="[it.kind, { mine: it.mine }]" :style="{ left: it.left, width: it.width }" :title="it.label + ' ' + it.time" @click.stop>
              <span class="bk-t">{{ it.label }}</span><span class="bk-h">{{ it.time }}</span>
            </span>
          </template>
          <span v-if="row.sel" class="bk sel" :style="{ left: row.sel.left, width: row.sel.width }" aria-hidden="true"><span class="bk-t">{{ t('bk.legend.mine') }}</span></span>
        </div>
      </template>
    </div>
    <p v-if="!rooms.length" class="note">{{ t('bk.noRooms') }}</p>
    <ul class="legend">
      <li><i class="sw free" />{{ t('bk.legend.free') }}</li>
      <li><i class="sw ok" />{{ t('bk.legend.approved') }}</li>
      <li><i class="sw pend" />{{ t('bk.legend.pending') }}</li>
      <li><i class="sw hatch" />{{ t('bk.legend.blocked', { n: num(bufferMin, locale) }) }}</li>
      <li><i class="sw sel" />{{ t('bk.legend.mine') }}</li>
    </ul>
  </div>
</template>

<style scoped>
.tl { display: flex; flex-direction: column; gap: 12px; }
.grid { display: grid; grid-template-columns: 150px 1fr; row-gap: 8px; column-gap: 12px; overflow-x: auto; }
.hours { display: flex; font-size: 12px; color: var(--muted); min-width: 560px; }
.hours span { flex: 1; border-left: 1px solid var(--line); padding-left: 4px; }
.room { display: flex; flex-direction: column; justify-content: center; min-width: 0; }
.nm { font-size: 14px; font-weight: 600; }
.info { font-size: 12px; color: var(--muted); }
.lane { position: relative; min-height: 52px; min-width: 560px; border-radius: 10px; background: #F7FBF5; border: 1px solid #DCE9D5; cursor: pointer; }
.lane:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.lane.blocked { cursor: not-allowed; background: repeating-linear-gradient(135deg, #E3E7EA 0 4px, #F5F7F8 4px 10px); border-color: var(--line); }
.block-note { position: absolute; inset: 0; display: flex; align-items: center; padding: 0 12px; font-size: 12.5px; font-weight: 600; color: #3B434D; }
.buf { position: absolute; top: 6px; bottom: 6px; background: repeating-linear-gradient(135deg, #CDD3D8 0 3px, transparent 3px 7px); border-radius: 4px; }
.bk { position: absolute; top: 4px; bottom: 4px; display: flex; flex-direction: column; justify-content: center; padding: 0 8px; border-radius: 8px; overflow: hidden; font-size: 12px; cursor: default; }
.bk-t { font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.bk-h { white-space: nowrap; opacity: 0.85; }
.bk.ok { background: #FBEEE3; color: #5C2D0B; border: 1px solid #EBC9AE; }
.bk.pend { background: #FFFFFF; color: #8F4510; border: 1px dashed #A65015; }
.bk.secret { background: #EEF1F3; color: #3B434D; border: 1px solid #CDD3D8; }
.bk.mine { box-shadow: inset 3px 0 0 var(--accent); }
.bk.sel { background: var(--accent-soft); color: var(--accent-dark); border: 1.5px dashed var(--accent); pointer-events: none; }
.legend { display: flex; flex-wrap: wrap; gap: 14px; margin: 0; padding: 0; list-style: none; font-size: 12.5px; color: var(--muted); }
.legend li { display: flex; align-items: center; gap: 6px; }
.sw { width: 16px; height: 12px; border-radius: 3px; display: inline-block; }
.sw.free { background: #EAF3E5; border: 1px solid #B9D6AC; }
.sw.ok { background: #FBEEE3; border: 1px solid #EBC9AE; }
.sw.pend { background: #FFFFFF; border: 1px dashed #A65015; }
.sw.hatch { background: repeating-linear-gradient(135deg, #CDD3D8 0 3px, transparent 3px 7px); border: 1px solid #CDD3D8; }
.sw.sel { background: var(--accent-soft); border: 1.5px dashed var(--accent); }

/* Phone: room name above a full-width lane, so the whole day fits without sideways scrolling. */
@media (max-width: 760px) {
  .grid { grid-template-columns: 1fr; row-gap: 4px; overflow: visible; }
  .head-cell { display: none; }
  .hours, .lane { min-width: 0; }
  .hours { padding: 4px 0; overflow: hidden; font-size: 11px; }
  .hours span { padding-left: 2px; }
  .hours span:nth-child(even) { color: transparent; }
  .room { flex-direction: row; justify-content: flex-start; align-items: baseline; gap: 8px; margin-top: 8px; }
  .lane { min-height: 48px; }
  .bk { padding: 0 4px; font-size: 11px; }
  .bk-h { display: none; }
}
</style>
