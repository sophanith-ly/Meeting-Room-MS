<script setup lang="ts">
// A staff member leaves or moves: hand their open items to someone else, then switch the account off.
// The offboardStaff function does the moves and the switch-off together; past records keep their name.
import { collection, onSnapshot, query, Timestamp, where } from 'firebase/firestore'
import { computed, onUnmounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { call, dayLabel, dayOf, LIVE, timeRange, today, type Booking, type CallError } from '../../lib/booking'
import { db } from '../../lib/firebase'
import { num } from '../../lib/holidays'
import { initials } from '../../lib/initials'
import { profile } from '../../lib/session'
import type { Dept, Staff } from './types'

const props = defineProps<{ staff: Staff[]; depts: Record<string, Dept> }>()
const { t, te, locale } = useI18n()
const n = (v: number) => num(v, locale.value)
const rankName = (r?: string) => (r && te('rank.' + r) ? t('rank.' + r) : r ?? '')
const deptName = (code?: string) => (code ? (locale.value === 'en' ? props.depts[code]?.nameEn : props.depts[code]?.nameKm) || code : '')
const me = computed(() => profile.value?.uid ?? '')
const active = computed(() => props.staff.filter((s) => s.active !== false).sort((a, b) => (a.name ?? '').localeCompare(b.name ?? '')))
const left = computed(() =>
  (props.staff as (Staff & { leftAt?: Timestamp })[]).filter((s) => s.active === false).sort((a, b) => (b.leftAt?.toMillis() ?? 0) - (a.leftAt?.toMillis() ?? 0)).slice(0, 10),
)

const uid = ref('')
const person = computed(() => props.staff.find((s) => s.id === uid.value) ?? null)
const bookings = ref<Booking[]>([])
const actings = ref<{ id: string; to: string; active?: boolean }[]>([])
let stops: (() => void)[] = []
watch(uid, (id) => {
  stops.forEach((f) => f())
  stops = []
  bookings.value = []
  actings.value = []
  bookingsTo.value = ''
  ddgTo.value = ''
  armed.value = false
  if (!id) return
  stops = [
    onSnapshot(query(collection(db, 'bookings'), where('people', 'array-contains', id), where('start', '>=', Timestamp.fromMillis(Date.now() - 15 * 86400e3))), (s) => {
      const now = Date.now()
      bookings.value = s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Booking, 'id'>) })).filter((b) => (b.bookedBy === id || b.onBehalfOf === id) && LIVE.includes(b.status) && b.slots[b.slots.length - 1].end > now)
    }),
    onSnapshot(query(collection(db, 'actings'), where('uid', '==', id)), (s) => (actings.value = s.docs.map((d) => ({ id: d.id, ...(d.data() as { to: string; active?: boolean }) })))),
  ]
})
onUnmounted(() => stops.forEach((f) => f()))

const ddgDepts = computed(() => Object.values(props.depts).filter((d) => (d as Dept & { ddgStaffId?: string }).ddgStaffId === uid.value))
const liveActing = computed(() => actings.value.filter((a) => a.active !== false && a.to >= today()))
const permList = computed(() => [...(person.value?.admin ? ['admin'] : []), ...Object.entries(person.value?.perms ?? {}).filter(([, v]) => v).map(([k]) => k)].map((p) => (te('us.perm.' + p) ? t('us.perm.' + p) : p)))
const others = computed(() => active.value.filter((s) => s.id !== uid.value))
const ddgs = computed(() => others.value.filter((s) => s.rank === 'ddg'))
const bookingsTo = ref('')
const ddgTo = ref('')
const label = (s: Staff) => `${s.name ?? s.id} · ${rankName(s.rank)}${s.dept ? ' · ' + deptName(s.dept) : ''}`
const bLine = (b: Booking) => `${b.secret ? t('bk.secretMeeting') : b.title ?? ''} · ${b.roomName ?? t('bk.formats.' + b.format)} · ${dayLabel(dayOf(b.slots[0].start), locale.value, false)} ${timeRange(b.slots[0])}`

const armed = ref(false)
const busy = ref(false)
const msg = ref<{ ok: boolean; text: string } | null>(null)
async function deactivate() {
  if (!person.value) return
  if (!armed.value) return void (armed.value = true)
  busy.value = true
  msg.value = null
  try {
    const r = await call<{ moved: number; cancelled: number }>('offboardStaff', { uid: uid.value, bookingsTo: bookingsTo.value || null, ddgTo: ddgTo.value || null })
    msg.value = { ok: true, text: t('us.lv.done', { name: person.value.name ?? uid.value, moved: n(r.moved), cancelled: n(r.cancelled) }) }
    uid.value = ''
  } catch (e) {
    const k = (e as CallError).reason
    msg.value = { ok: false, text: t('us.lv.err.' + (te('us.lv.err.' + k) ? k : 'unknown')) }
  } finally {
    busy.value = false
    armed.value = false
  }
}
</script>

<template>
  <p v-if="msg" class="banner" :class="msg.ok ? 'banner-ok' : 'banner-err'" role="status">{{ msg.text }}</p>
  <div class="wrap">
    <section class="card main">
      <h2 class="h2">{{ t('us.lv.h') }}</h2>
      <label class="field">{{ t('us.lv.pick') }}
        <select v-model="uid" class="input">
          <option value="">{{ t('us.lv.choose') }}</option>
          <option v-for="s in active" :key="s.id" :value="s.id" :disabled="s.id === me">{{ label(s) }}</option>
        </select>
      </label>

      <template v-if="person">
        <div class="who">
          <span class="ini" aria-hidden="true">{{ initials(person.name ?? '') }}</span>
          <span><span class="nm">{{ person.name }}</span><span class="sub">{{ rankName(person.rank) }}<template v-if="person.dept"> · {{ deptName(person.dept) }}</template></span></span>
        </div>

        <span class="lead">{{ t('us.lv.toMove') }}</span>
        <div class="item">
          <span class="what">
            <strong>{{ bookings.length ? t('us.lv.bookings', { n: n(bookings.length) }) : t('us.lv.noBookings') }}</strong>
            <span v-for="b in bookings.slice(0, 5)" :key="b.id" class="sub">{{ bLine(b) }}</span>
          </span>
          <select v-if="bookings.length" v-model="bookingsTo" class="input sel" :aria-label="t('us.lv.moveTo')">
            <option value="">{{ t('us.lv.cancelThem') }}</option>
            <option v-for="s in others" :key="s.id" :value="s.id">{{ label(s) }}</option>
          </select>
        </div>
        <div v-if="ddgDepts.length" class="item">
          <span class="what"><strong>{{ t('us.lv.ddg', { n: n(ddgDepts.length) }) }}</strong><span class="sub">{{ ddgDepts.map((d) => deptName(d.code)).join(', ') }}</span></span>
          <select v-model="ddgTo" class="input sel" :aria-label="t('us.lv.moveTo')">
            <option value="">{{ t('us.lv.noDdg') }}</option>
            <option v-for="s in ddgs" :key="s.id" :value="s.id">{{ s.name }}</option>
          </select>
        </div>
        <div v-if="liveActing.length" class="item"><span class="what"><strong>{{ t('us.lv.acting', { n: n(liveActing.length) }) }}</strong></span></div>
        <div v-if="permList.length" class="item"><span class="what"><span class="sub">{{ t('us.lv.perms', { list: permList.join(', ') }) }}</span></span></div>
        <p class="note">{{ t('us.lv.later') }}</p>
        <p class="gray">{{ t('us.lv.leaveNote') }}</p>
        <div class="acts">
          <button type="button" class="btn btn-ghost" @click="uid = ''">{{ t('us.lv.cancel') }}</button>
          <button type="button" class="btn btn-danger" :class="{ solid: armed }" :disabled="busy" @click="deactivate" @blur="armed = false">
            {{ busy ? t('us.lv.working') : armed ? t('us.lv.deactivateYes', { name: person.name }) : t('us.lv.deactivate') }}
          </button>
        </div>
      </template>
    </section>

    <section class="card side">
      <h2 class="h2">{{ t('us.lv.recent') }}</h2>
      <p v-if="!left.length" class="note">{{ t('us.lv.none') }}</p>
      <div v-for="s in left" :key="s.id" class="row">
        <span class="nm">{{ s.name }}</span>
        <span class="sub">{{ rankName(s.rank) }}<template v-if="(s as Staff & { leftAt?: Timestamp }).leftAt"> · {{ t('us.lv.when', { d: dayLabel(dayOf((s as Staff & { leftAt: Timestamp }).leftAt.toMillis()), locale, false) }) }}</template></span>
      </div>
    </section>
  </div>
</template>

<style scoped>
.wrap { display: flex; flex-wrap: wrap; gap: 20px; align-items: flex-start; }
.main { flex: 999 1 560px; min-width: 0; display: flex; flex-direction: column; gap: 14px; max-width: 860px; }
.side { flex: 1 1 260px; display: flex; flex-direction: column; gap: 4px; }
.who { display: flex; align-items: center; gap: 12px; padding: 14px; border-radius: 12px; background: var(--hover); }
.ini { width: 44px; height: 44px; border-radius: 50%; background: var(--accent-soft); color: var(--accent-dark); display: grid; place-items: center; font-weight: 700; }
.nm { display: block; font-size: 15px; font-weight: 700; }
.sub { display: block; font-size: 13px; color: var(--muted); }
.lead { font-size: 13px; font-weight: 600; }
.item { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; padding: 12px 0; border-top: 1px solid var(--line-soft); }
.what { flex: 1 1 260px; min-width: 0; display: flex; flex-direction: column; gap: 2px; font-size: 14px; }
.sel { flex: 0 1 300px; }
.gray { margin: 0; padding: 10px 12px; border-radius: 10px; background: var(--hover); font-size: 13px; line-height: 1.7; color: var(--ink-2); }
.acts { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; }
.row { padding: 10px 0; border-top: 1px solid var(--line-soft); }
</style>
