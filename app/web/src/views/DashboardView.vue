<script setup lang="ts">
import { collection, doc, limit, onSnapshot, orderBy, query, Timestamp, where } from 'firebase/firestore'
import { computed, onUnmounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { at, call, dayLabel, dayOf, hmOf, LIVE, timeRange, today, type Booking, type CallError } from '../lib/booking'
import { db } from '../lib/firebase'
import { num } from '../lib/holidays'
import { defaultSettings, type Room, type Settings } from '../lib/rooms'
import type { Invite } from '../lib/meeting'
import { markRead as seen, noticeLink, unread as notices, useNoticeText } from '../lib/notices'
import { profile } from '../lib/session'
import MyTasks from './tasks/MyTasks.vue'

const { t, te, locale } = useI18n()
const me = computed(() => profile.value?.uid ?? '')
const isApprover = computed(() => !!(profile.value?.perms.can_approve || profile.value?.perms.backup_approver || profile.value?.admin))
const rankName = (r: string) => (te('rank.' + r) ? t('rank.' + r) : r)
const n = (v: number) => num(v, locale.value)
const now = ref(Date.now())
const tick = setInterval(() => (now.value = Date.now()), 60000)

const settings = ref<Settings>(defaultSettings())
const rooms = ref<(Room & { id: string })[]>([])
const todays = ref<Booking[]>([])
const mine = ref<Booking[]>([])
const waiting = ref<Booking[]>([])
const prep = ref<Booking[]>([])
const invites = ref<Invite[]>([])
const blocks = ref<{ roomId: string; from: string; to: string }[]>([])
const equipNames = ref<Record<string, string>>({})
const asBookings = (s: { docs: { id: string; data: () => unknown }[] }) => s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Booking, 'id'>) }))

let stops: (() => void)[] = []
watch([me, isApprover, () => profile.value?.admin], ([uid, appr, admin]) => {
  stops.forEach((f) => f())
  stops = []
  if (!uid) return
  const dayStart = Timestamp.fromMillis(at(today(), '00:00') - 15 * 86400e3)
  stops.push(
    onSnapshot(doc(db, 'settings/booking'), (s) => (settings.value = { ...defaultSettings(), ...(s.data() ?? {}) })),
    onSnapshot(collection(db, 'rooms'), (s) => (rooms.value = s.docs.map((d) => ({ id: d.id, ...(d.data() as Room) })).filter((r) => r.active).sort((a, b) => a.name.localeCompare(b.name)))),
    onSnapshot(collection(db, 'roomBlocks'), (s) => (blocks.value = s.docs.map((d) => d.data() as { roomId: string; from: string; to: string }))),
    onSnapshot(query(collection(db, 'bookings'), where('start', '>=', dayStart), where('start', '<=', Timestamp.fromMillis(at(today(), '23:59'))), orderBy('start')), (s) => (todays.value = asBookings(s))),
    onSnapshot(query(collection(db, 'bookings'), where('people', 'array-contains', uid), where('start', '>=', dayStart), orderBy('start')), (s) => (mine.value = asBookings(s))),
    onSnapshot(query(collection(db, 'invites'), where('uid', '==', uid), where('sent', '==', true), where('startTs', '>=', dayStart), orderBy('startTs')), (s) => {
      invites.value = s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Invite, 'id'>) }))
    }),
  )
  if (appr) stops.push(onSnapshot(query(collection(db, 'bookings'), where('status', 'in', ['pending', 'take-pending']), orderBy('start')), (s) => (waiting.value = asBookings(s))))
  if (admin) stops.push(onSnapshot(collection(db, 'equipment'), (s) => (equipNames.value = Object.fromEntries(s.docs.map((d) => [d.id, String(d.get('name'))])))))
  if (admin) stops.push(onSnapshot(query(collection(db, 'bookings'), where('status', '==', 'approved'), where('start', '>=', Timestamp.fromMillis(at(today(), '00:00'))), orderBy('start'), limit(50)), (s) => (prep.value = asBookings(s))))
}, { immediate: true })
onUnmounted(() => {
  stops.forEach((f) => f())
  clearInterval(tick)
})

// ---- Approvals. Backup approvers only see what is overdue or urgent; take-over requests are for Admin.
const H = 3600e3
const approvals = computed(() => {
  const p = profile.value
  const remind = Number(settings.value.approvalReminderHours) * H
  const urgent = Number(settings.value.urgentHours) * H
  return waiting.value
    .filter((b) => b.slots[b.slots.length - 1].end > now.value)
    .map((b) => {
      const start = b.slots[0].start
      const age = now.value - (b.createdMs ?? now.value)
      const own = b.people?.includes(me.value)
      const chips: { cls: string; text: string }[] = []
      if (b.status === 'take-pending') chips.push({ cls: 'take', text: t('bk.chip.take') })
      if (start - now.value <= urgent) chips.push({ cls: 'urgent', text: t('bk.chip.urgent', { h: n(Math.max(0, Math.round((start - now.value) / H))) }) })
      else if (age >= remind) chips.push({ cls: 'late', text: t('bk.chip.late', { h: n(Math.floor(age / H)) }) })
      if (b.secret) chips.push({ cls: 'secret', text: t('bk.chip.secret') })
      if (own) chips.push({ cls: 'own', text: t('bk.chip.own') })
      if (!chips.length) chips.push({ cls: 'new', text: t('bk.chip.new') })
      const canDecide = !own && (b.status === 'take-pending' ? !!p?.admin : !!p?.perms.can_approve || (!!p?.perms.backup_approver && (age >= remind || start - now.value <= urgent)))
      const visible = b.status === 'take-pending' ? !!p?.admin : !!p?.perms.can_approve || !!p?.admin || canDecide
      return { b, chips, own, canDecide, visible, held: b.status === 'take-pending' ? holders(b) : '' }
    })
    .filter((x) => x.visible)
})
function holders(b: Booking) {
  return todays.value.concat(mine.value).filter((o) => b.takeFrom?.includes(o.id)).map((o) => `${o.forName} (${rankName(o.forRank)})`).join(', ') || '—'
}
const meta = (b: Booking) => {
  const s = b.slots[0]
  const when = dayOf(s.start) === today() ? hmOf(s.start) + '–' + hmOf(s.end) : `${dayLabel(dayOf(s.start), locale.value, false)} ${timeRange(s)}`
  const extra = b.days > 1 ? ` (${n(b.days)} ${locale.value === 'en' ? 'days' : 'ថ្ងៃ'})` : ''
  const sv = b.services?.length ? ' · ' + b.services.map((x) => t('bk.services.' + x)).join(', ') : ''
  return `${b.roomName ?? t('bk.formats.' + b.format)} · ${when}${extra} · ${t('bk.nPeople', { n: n(b.headcount) })}${sv}`
}
const who = (b: Booking) => (b.onBehalfOf ? t('bk.bookedFor', { name: b.bookedByName, who: `${b.forName} (${rankName(b.forRank)})` }) : t('bk.bookedBy', { name: `${b.bookedByName} (${rankName(b.forRank)})` }))
const titleOf = (b: Booking) => (b.secret ? t('bk.secretMeeting') : b.title ?? '')

const busy = ref('')
const err = ref('')
const rejecting = ref('')
const why = ref('')
async function decide(b: Booking, approve: boolean) {
  if (!approve && rejecting.value !== b.id) {
    rejecting.value = b.id
    why.value = ''
    return
  }
  busy.value = b.id
  err.value = ''
  try {
    await call(b.status === 'take-pending' ? 'decideTake' : 'decideBooking', { id: b.id, approve, reason: why.value })
    rejecting.value = ''
  } catch (e) {
    err.value = t('bk.err.' + (te('bk.err.' + (e as CallError).reason) ? (e as CallError).reason : 'unknown'))
  } finally {
    busy.value = ''
  }
}

// ---- My bookings: upcoming, with outcome (rejected or taken) kept visible until the day passes.
// My own bookings (invitations are listed apart).
const myList = computed(() => mine.value.filter((b) => (b.bookedBy === me.value || b.onBehalfOf === me.value) && b.slots[b.slots.length - 1].end > now.value).slice(0, 8))
const armed = ref('')
async function cancel(b: Booking) {
  if (armed.value !== b.id) return void (armed.value = b.id)
  armed.value = ''
  busy.value = b.id
  try {
    await call('cancelBooking', { id: b.id })
  } catch (e) {
    err.value = t('bk.err.' + (te('bk.err.' + (e as CallError).reason) ? (e as CallError).reason : 'unknown'))
  } finally {
    busy.value = ''
  }
}
const statusChip = (s: string) => (s === 'approved' ? 'chip-ok' : s === 'pending' || s === 'take-pending' ? 'chip-warn' : 'chip-off')

// ---- Rooms today.
const roomState = computed(() => {
  const d = today()
  return rooms.value.map((r) => {
    if (blocks.value.some((b) => b.roomId === r.id && b.from <= d && d <= b.to)) return { r, cls: 'chip-off', text: t('bk.blockedToday') }
    const slots = todays.value.filter((b) => b.roomId === r.id && LIVE.includes(b.status)).flatMap((b) => b.slots).filter((s) => dayOf(s.start) === d && s.end > now.value).sort((a, b) => a.start - b.start)
    const curr = slots.find((s) => s.start <= now.value)
    if (curr) return { r, cls: 'chip-warn', text: t('bk.inUse', { t: hmOf(curr.end) }) }
    if (slots[0]) return { r, cls: 'chip-ok', text: t('bk.nextAt', { t: hmOf(slots[0].start) }) }
    return { r, cls: 'chip-ok', text: t('bk.freeAll') }
  })
})
const todayLive = computed(() => todays.value.filter((b) => LIVE.includes(b.status) && b.slots.some((s) => dayOf(s.start) === today())))
const stats = computed(() => {
  const remind = Number(settings.value.approvalReminderHours) * H
  const urgent = Number(settings.value.urgentHours) * H
  const list = approvals.value.map((a) => a.b)
  return [
    ...(isApprover.value ? [{ label: t('bk.st.waiting'), value: n(list.length), note: t('bk.stNote.waiting', { u: n(list.filter((b) => b.slots[0].start - now.value <= urgent).length), l: n(list.filter((b) => now.value - (b.createdMs ?? now.value) >= remind).length), h: n(Number(settings.value.approvalReminderHours)) }), color: '#A65015' }] : []),
    { label: t('bk.st.today'), value: n(todayLive.value.length), note: t('bk.stNote.today', { n: n(todayLive.value.filter((b) => b.slots.some((s) => s.end > now.value && dayOf(s.start) === today())).length) }), color: '#0077B6' },
    { label: t('bk.st.free'), value: `${n(roomState.value.filter((x) => x.cls === 'chip-ok').length)}/${n(rooms.value.length)}`, note: roomState.value.filter((x) => x.cls === 'chip-ok').map((x) => x.r.name).slice(0, 3).join(' '), color: '#3E7B27' },
    { label: t('bk.st.mine'), value: n(myList.value.filter((b) => LIVE.includes(b.status)).length), note: t('bk.stNote.mine'), color: '#1A1A96' },
  ]
})

// ---- Invitations still waiting for my answer.
const toAnswer = computed(() => invites.value.filter((i) => i.reply === 'wait' && !i.cancelled && i.end > now.value))

// ---- Notifications.
const noticeText = useNoticeText()

// ---- Service requests for Administration & Finance (Admin for now).
const prepList = computed(() => prep.value.filter((b) => b.services?.length || Object.keys(b.portable ?? {}).length || b.layout).slice(0, 10))
async function setPrep(b: Booking, done: boolean) {
  busy.value = b.id
  try {
    await call('markPrep', { id: b.id, done })
  } finally {
    busy.value = ''
  }
}
const greeting = computed(() => t('bk.hello', { name: profile.value?.name ?? '' }))
</script>

<template>
  <header class="top">
    <div class="grow">
      <h1 class="page-title">{{ greeting }}</h1>
      <p class="muted">{{ dayLabel(today(), locale) }}</p>
    </div>
    <RouterLink to="/booking" class="btn btn-primary">{{ t('bk.book') }}</RouterLink>
  </header>

  <section :aria-label="t('bk.stats')" class="stats">
    <div v-for="s in stats" :key="s.label" class="card stat" :style="{ borderTopColor: s.color }">
      <span class="sl">{{ s.label }}</span>
      <span class="sv">{{ s.value }}</span>
      <span class="sn">{{ s.note }}</span>
    </div>
  </section>

  <p v-if="err" class="banner banner-err" role="alert">{{ err }}</p>

  <section v-if="notices.length" class="card">
    <h2 class="h2">{{ t('bk.notices') }}</h2>
    <div v-for="x in notices" :key="x.id" class="row">
      <RouterLink v-if="noticeLink(x)" :to="noticeLink(x)!" class="grow" @click="seen(x.id)">{{ noticeText(x) }}</RouterLink>
      <span v-else class="grow">{{ noticeText(x) }}</span>
      <button type="button" class="btn btn-ghost tiny" @click="seen(x.id)">{{ t('bk.markRead') }}</button>
    </div>
  </section>

  <section v-if="toAnswer.length" class="card">
    <h2 class="h2">{{ t('mt.invites') }}</h2>
    <RouterLink v-for="i in toAnswer" :key="i.id" :to="'/meetings/' + i.bookingId" class="row inv">
      <span class="grow"><strong>{{ i.title ?? t('bk.secretMeeting') }}</strong><span class="sub">{{ dayLabel(dayOf(i.start), locale, false) }} · {{ timeRange({ start: i.start, end: i.end }) }}<template v-if="i.roomName"> · {{ i.roomName }}</template> · {{ t('mt.roles.' + i.role) }}</span></span>
      <span class="chip chip-warn">{{ t('mt.rs.wait') }}</span>
    </RouterLink>
  </section>

  <div class="cols">
    <section v-if="isApprover" class="card wide">
      <h2 class="h2">{{ t('bk.approvals') }}</h2>
      <p class="note">{{ t('bk.apHint', { h: n(Number(settings.approvalReminderHours)) }) }}</p>
      <p v-if="!approvals.length" class="note pad">{{ t('bk.apNone') }}</p>
      <article v-for="a in approvals" :key="a.b.id" class="ap">
        <div class="chips"><span v-for="c in a.chips" :key="c.cls" class="chip" :class="'c-' + c.cls">{{ c.text }}</span></div>
        <strong class="ap-t">{{ titleOf(a.b) }}</strong>
        <span class="sub">{{ meta(a.b) }}</span>
        <span class="sub">{{ who(a.b) }}</span>
        <span v-if="a.held" class="sub">{{ t('bk.takeNote', { who: a.held }) }}</span>
        <p v-if="a.own" class="note">{{ t('bk.ownNote') }}</p>
        <div v-else-if="a.canDecide" class="acts">
          <template v-if="rejecting === a.b.id">
            <input v-model="why" class="input grow" type="text" maxlength="300" :placeholder="t('bk.rejectWhy')" :aria-label="t('bk.rejectWhy')" />
            <button type="button" class="btn btn-danger solid" :disabled="!why.trim() || busy === a.b.id" @click="decide(a.b, false)">{{ t('bk.rejectSend') }}</button>
            <button type="button" class="btn btn-ghost" @click="rejecting = ''">{{ t('bk.cancelEdit') }}</button>
          </template>
          <template v-else>
            <button type="button" class="btn btn-primary" :disabled="busy === a.b.id" @click="decide(a.b, true)">{{ a.b.status === 'take-pending' ? t('bk.confirmTake') : t('bk.approve') }}</button>
            <button type="button" class="btn btn-ghost" @click="decide(a.b, false)">{{ a.b.status === 'take-pending' ? t('bk.refuseTake') : t('bk.reject') }}</button>
          </template>
        </div>
      </article>
    </section>

    <section class="card wide">
      <h2 class="h2">{{ t('bk.mine') }}</h2>
      <p v-if="!myList.length" class="note pad">{{ t('bk.mineNone') }}</p>
      <article v-for="b in myList" :key="b.id" class="ap">
        <div class="chips"><span class="chip" :class="statusChip(b.status)">{{ t('bk.status.' + b.status) }}</span></div>
        <strong class="ap-t">{{ titleOf(b) }}</strong>
        <span class="sub">{{ meta(b) }}</span>
        <span v-if="b.reason && b.status === 'rejected'" class="sub">{{ b.reason }}</span>
        <div v-if="LIVE.includes(b.status)" class="acts">
          <RouterLink :to="'/meetings/' + b.id" class="btn btn-ghost tiny">{{ t('mt.addPeople') }}</RouterLink>
          <RouterLink :to="{ path: '/booking', query: { edit: b.id } }" class="btn btn-ghost tiny">{{ t('bk.edit') }}</RouterLink>
          <button type="button" class="btn tiny" :class="armed === b.id ? 'btn-danger solid' : 'btn-danger'" :disabled="busy === b.id" @click="cancel(b)" @blur="armed = ''">{{ armed === b.id ? t('bk.cancelYes') : t('bk.cancel') }}</button>
        </div>
      </article>
    </section>

    <MyTasks class="narrow" />

    <section class="card narrow">
      <h2 class="h2">{{ t('bk.roomsToday') }}</h2>
      <div v-for="x in roomState" :key="x.r.id" class="row">
        <span class="grow"><strong>{{ x.r.name }}</strong><span class="sub">{{ t('bk.seats', { floor: x.r.floor || '–', n: n(x.r.seats) }) }}</span></span>
        <span class="chip" :class="x.cls">{{ x.text }}</span>
      </div>
      <RouterLink to="/booking" class="more">{{ t('bk.all') }}</RouterLink>
    </section>

    <section v-if="profile?.admin" class="card narrow">
      <h2 class="h2">{{ t('bk.services2') }}</h2>
      <p class="note">{{ t('bk.svHint') }}</p>
      <p v-if="!prepList.length" class="note pad">{{ t('bk.svNone') }}</p>
      <div v-for="b in prepList" :key="b.id" class="row col">
        <strong>{{ titleOf(b) }}</strong>
        <span class="sub">{{ meta(b) }}</span>
        <span class="sub">{{ [b.layout ? t('bk.layouts.' + b.layout) : '', ...Object.entries(b.portable ?? {}).map(([k, v]) => (equipNames[k] ?? k) + ' ' + n(v))].filter(Boolean).join(' · ') }}</span>
        <button type="button" class="btn tiny" :class="b.prepDone ? 'btn-ghost' : 'btn-primary'" :disabled="busy === b.id" @click="setPrep(b, !b.prepDone)">{{ b.prepDone ? t('bk.ready') + ' · ' + t('bk.undo') : t('bk.markReady') }}</button>
      </div>
    </section>
  </div>
</template>

<style scoped>
.top { display: flex; flex-wrap: wrap; align-items: center; gap: 14px; }
.grow { flex: 1 1 auto; min-width: 0; }
a.grow { display: flex; align-items: center; min-height: 44px; }
.stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 14px; }
.stat { display: flex; flex-direction: column; gap: 2px; border-top: 4px solid; }
.sl { font-size: 13px; color: var(--muted); font-weight: 600; }
.sv { font-size: 28px; font-weight: 700; }
.sn { font-size: 12.5px; color: var(--muted); }
.cols { display: flex; flex-wrap: wrap; gap: 20px; align-items: flex-start; }
.wide { flex: 2 1 460px; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
.narrow { flex: 1 1 300px; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.pad { padding: 10px 0; }
.ap { display: flex; flex-direction: column; gap: 4px; padding: 14px 0; border-top: 1px solid #EEF1F3; }
.ap-t { font-size: 15px; }
.chips { display: flex; flex-wrap: wrap; gap: 6px; }
.c-urgent { background: #FDE8E8; color: #A3121A; }
.c-late { background: #FBEEE3; color: #8F4510; }
.c-take { background: var(--accent-soft); color: var(--accent-dark); }
.c-secret { background: #EEF1F3; color: #3B434D; }
.c-own { background: #E3F2FA; color: #005A8C; }
.c-new { background: #F5F7F8; color: #4B5563; }
.sub { display: block; font-size: 13px; color: var(--muted); }
.acts { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 6px; }
.row { display: flex; align-items: center; gap: 10px; padding: 10px 0; border-top: 1px solid #EEF1F3; font-size: 14px; }
.row.col { flex-direction: column; align-items: flex-start; gap: 4px; }
.row.inv { color: var(--ink); text-decoration: none; }
.row.inv strong { display: block; }
.tiny { min-height: 44px; padding: 0 12px; font-size: 13px; }
.more { display: inline-flex; align-items: center; min-height: 44px; margin-top: 4px; font-size: 14px; font-weight: 600; color: var(--accent); }
@media (max-width: 760px) {
  .stats { grid-template-columns: 1fr 1fr; gap: 10px; }
  .stat { padding: 12px 14px; }
  .sv { font-size: 24px; }
  .cols { gap: 16px; }
  .acts .btn { flex: 1 1 auto; }
}
</style>
