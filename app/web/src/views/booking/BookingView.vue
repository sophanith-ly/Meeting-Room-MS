<script setup lang="ts">
import { collection, doc, getDoc, onSnapshot } from 'firebase/firestore'
import { computed, nextTick, onUnmounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import {
  at, call, clash, dayLabel, dayOf, emptyForm, hmOf, LAYOUTS, needsRoom, plusDays, RANK_ORDER, SERVICES, slotsOf, timeRange, today, TOP, TYPES, weekday,
  type Booking, type CallError, type Form, type TakeInfo,
} from '../../lib/booking'
import { db } from '../../lib/firebase'
import { followTitle } from '../../lib/gender'
import { initials } from '../../lib/initials'
import { ROLES, type Guest, type Role } from '../../lib/meeting'
import { num } from '../../lib/holidays'
import { EQUIPMENT } from '../../lib/rooms'
import { behalfScope } from '../../lib/roles'
import { actingNow, profile } from '../../lib/session'
import DayTimeline from './DayTimeline.vue'
import PhoneDay from './PhoneDay.vue'
import { useBookingData } from './useBookingData'
import WeekMonth from './WeekMonth.vue'

const { t, te, locale } = useI18n()
const route = useRoute()
const router = useRouter()

// ---- Calendar: day / week / month around `cur`.
type View = 'day' | 'week' | 'month'
const view = ref<View>((['day', 'week', 'month'] as const).find((v) => v === route.query.view) ?? 'day')
const cur = ref(/^\d{4}-\d{2}-\d{2}$/.test(String(route.query.date)) ? String(route.query.date) : today())
const monday = (d: string) => plusDays(d, -((weekday(d) + 6) % 7))
const days = computed(() => {
  if (view.value === 'day') return [cur.value]
  if (view.value === 'week') return Array.from({ length: 7 }, (_, i) => plusDays(monday(cur.value), i))
  const first = monday(cur.value.slice(0, 8) + '01')
  return Array.from({ length: 42 }, (_, i) => plusDays(first, i))
})
const range = computed(() => ({ from: days.value[0], to: days.value[days.value.length - 1] }))
const { activeRooms, bookings, holidays, equipment, settings, blockOn } = useBookingData(range)
function move(dir: number) {
  if (view.value === 'day') cur.value = plusDays(cur.value, dir)
  else if (view.value === 'week') cur.value = plusDays(cur.value, 7 * dir)
  else {
    const [y, m] = cur.value.split('-').map(Number)
    const d = new Date(Date.UTC(y, m - 1 + dir, 1))
    cur.value = d.toISOString().slice(0, 10)
  }
}
const heading = computed(() => {
  if (view.value === 'day') return dayLabel(cur.value, locale.value)
  if (view.value === 'week') return `${dayLabel(days.value[0], locale.value, false)} – ${dayLabel(days.value[6], locale.value)}`
  return dayLabel(cur.value.slice(0, 8) + '01', locale.value).split(' ').slice(2).join(' ')
})
// The phone bar's Schedule and Book tabs both open this page; follow the view they ask for.
watch(() => route.query.view, (v) => (view.value = (['week', 'month'] as const).find((x) => x === v) ?? 'day'))
watch([view, cur], () => router.replace({ query: { ...route.query, view: view.value === 'day' ? undefined : view.value, date: cur.value === today() ? undefined : cur.value } }))
function openDay(d: string) {
  cur.value = d
  view.value = 'day'
}

// ---- Form.
const form = ref<Form>(emptyForm(cur.value))
const tab = ref<'basic' | 'place' | 'people' | 'prep'>('basic')
const want = ref<string[]>([])
const editId = ref<string | null>(null)
watch(() => form.value.date, (d) => {
  if (view.value === 'day' && d) cur.value = d
  if (!form.value.multi || form.value.endDate < d) form.value.endDate = d
})
watch(cur, (d) => { if (!editId.value && view.value === 'day') form.value.date = d })
const slots = computed(() => slotsOf(form.value))
const me = computed(() => profile.value?.uid ?? '')
const bufferMs = computed(() => Number(settings.value.bufferMin) * 60000)

// The form stays closed until someone asks for it: «+ បង្កើតកិច្ចប្រជុំ», a free slot on the timeline, «Book» on a
// room card (phone), ?new=1 («book this time» on the leaders' page) or ?edit=id.
const formOpen = ref(false)
function openForm() {
  formOpen.value = true
  view.value = 'day'
  nextTick(() => formEl.value?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
}
function closeForm() {
  formOpen.value = false
  invitees.value = []
  guests.value = []
  q.value = ''
  form.value = emptyForm(cur.value)
  tab.value = 'basic'
  tried.value = false
  take.value = null
  fail.value = null
}
// Rooms arrive after the page opens and push the form down: bring it back into view once they do.
watch(() => activeRooms.value.length, (n, o) => { if (formOpen.value && n && !o) nextTick(() => formEl.value?.scrollIntoView({ block: 'start' })) })
watch(() => route.query.new, (v) => {
  if (v !== '1') return
  openForm()
  router.replace({ query: { ...route.query, new: undefined } })
}, { immediate: true })

function onPick(roomId: string, hm: string, want?: number) {
  const len = want ?? Math.max(30, (at(form.value.date, form.value.end) - at(form.value.date, form.value.start)) / 60000 || 60)
  const end = hmOf(at(cur.value, hm) + len * 60000)
  form.value = { ...form.value, roomId, date: cur.value, start: hm, end: end > hm ? end : '18:00', format: needsRoom(form.value.format) ? form.value.format : 'room' }
  take.value = null
  // The form sits below the timeline: open it and bring it up after a tap (on a wide screen only when it was closed).
  const was = formOpen.value
  formOpen.value = true
  if (phone() || !was) nextTick(() => formEl.value?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
}
const formEl = ref<HTMLElement | null>(null)
const doneEl = ref<HTMLElement | null>(null)
const doneId = ref('')
const peopleFail = ref(false)
const PHONE = window.matchMedia('(max-width: 760px)')
const phone = () => PHONE.matches
// On a phone the day view is PhoneDay (day strip, time and length, room cards) instead of the wide timeline.
const isPhone = ref(PHONE.matches)
const onWidth = (e: MediaQueryListEvent) => (isPhone.value = e.matches)
PHONE.addEventListener('change', onWidth)
onUnmounted(() => PHONE.removeEventListener('change', onWidth))
const phStart = ref(form.value.start)
const phLen = ref(60)
function onBook(roomId: string, hm: string, len: number) {
  phStart.value = hm
  phLen.value = len
  onPick(roomId, hm, len)
}

// Who the booking is for: myself (with any acting rank now) or the leader I book for.
const staff = ref<{ id: string; name: string; rank: string; active?: boolean }[]>([])
// Admin and can_book_on_behalf: anyone (my own leaders first). An assistant: only the leaders they assist.
const scope = computed(() => behalfScope(profile.value))
const canBehalf = computed(() => scope.value !== 'none')
const mine = computed(() => profile.value?.assists ?? [])
let stopStaff: (() => void) | null = null
watch([canBehalf, scope, mine], ([ok]) => {
  stopStaff?.()
  stopStaff = ok ? onSnapshot(collection(db, 'users'), (s) => (staff.value = s.docs.map((d) => ({ id: d.id, ...(d.data() as { name: string; rank: string; active?: boolean }) })).filter((u) => u.active !== false && u.id !== me.value && (scope.value === 'all' || mine.value.includes(u.id))).sort((a, b) => Number(mine.value.includes(b.id)) - Number(mine.value.includes(a.id)) || RANK_ORDER.indexOf(a.rank) - RANK_ORDER.indexOf(b.rank)))) : null
}, { immediate: true })
onUnmounted(() => stopStaff?.())

// ---- Step 3: NIS staff and outside guests, saved to the meeting (saveMeeting) right after the booking.
const everyone = ref<{ id: string; name: string; rank: string }[]>([])
const stopEveryone = onSnapshot(collection(db, 'users'), (s) => (everyone.value = s.docs
  .map((d) => ({ id: d.id, ...(d.data() as { name: string; rank: string; active?: boolean }) }))
  .filter((u) => u.active !== false)
  .sort((a, b) => a.name.localeCompare(b.name))))
onUnmounted(() => stopEveryone())
const byId = computed(() => new Map(everyone.value.map((u) => [u.id, u])))
const invitees = ref<{ uid: string; role: Role }[]>([])
const guests = ref<Guest[]>([])
const q = ref('')
const matches = computed(() => {
  const s = q.value.trim().toLowerCase()
  if (!s) return []
  const taken = new Set(invitees.value.map((i) => i.uid))
  return everyone.value.filter((u) => !taken.has(u.id) && u.name.toLowerCase().includes(s)).slice(0, 8)
})
function addPerson(uid: string) {
  invitees.value.push({ uid, role: 'member' })
  q.value = ''
}
function setRole(i: number, role: Role) {
  if (role === 'chair') invitees.value.forEach((x) => { if (x.role === 'chair') x.role = 'member' })
  invitees.value[i].role = role
}
// A guest's gender follows the title typed in front of the name (លោក, លោកស្រី …) until one is picked.
function guestName(g: Guest, v: string) {
  g.gender = followTitle(g.name, v, g.gender)
  g.name = v
}
const namedGuests = computed(() => guests.value.filter((g) => g.name.trim()))
const peopleCount = computed(() => invitees.value.length + namedGuests.value.length)
const myRank = computed(() => {
  const p = profile.value
  if (!p) return ''
  return [p.rank, ...RANK_ORDER.filter((r) => actingNow(p, r))].sort((a, b) => RANK_ORDER.indexOf(a) - RANK_ORDER.indexOf(b))[0]
})
const forRank = computed(() => (form.value.onBehalfOf ? staff.value.find((s) => s.id === form.value.onBehalfOf)?.rank ?? '' : myRank.value))
const rankName = (r: string) => (te('rank.' + r) ? t('rank.' + r) : r)

// ---- Room suggestions: fits the headcount and equipment, free at that time, allowed by the room rule.
const others = computed(() => bookings.value.filter((b) => b.id !== editId.value))
const suggestions = computed(() => {
  const n = form.value.headcount
  const rows = activeRooms.value.map((r) => {
    const busy = others.value.some((b) => b.roomId === r.id && clash(b.slots, slots.value, bufferMs.value))
    const blocked = slots.value.some((s) => blockOn(r.id, hmDay(s.start)))
    const rule = (r.bookRule === 'dg' && !TOP.includes(forRank.value)) || (r.bookRule === 'leaders' && !['chair', 'dg', 'ddg', 'head'].includes(forRank.value))
    const missing = want.value.filter((e) => !r.equipment.includes(e as never))
    const fit = blocked ? 'blocked' : busy ? 'busy' : rule ? 'rule' : r.seats < n ? 'small' : r.seats > Math.max(n * 2.5, n + 15) ? 'big' : 'free'
    return { r, fit, missing, ok: ['free', 'big'].includes(fit) && !missing.length }
  })
  const best = rows.filter((x) => x.fit === 'free' && !x.missing.length).sort((a, b) => a.r.seats - b.r.seats)[0]
  if (best) best.fit = 'best'
  const order = ['best', 'free', 'big', 'busy', 'small', 'rule', 'blocked']
  return rows.sort((a, b) => order.indexOf(a.fit) - order.indexOf(b.fit) || Number(!!a.missing.length) - Number(!!b.missing.length) || a.r.seats - b.r.seats)
})
const hmDay = (ms: number) => new Date(ms + 7 * 3600e3).toISOString().slice(0, 10)
const room = computed(() => activeRooms.value.find((r) => r.id === form.value.roomId) ?? null)

// ---- Portable equipment free during the chosen time.
const portable = computed(() =>
  equipment.value.map((e) => {
    const used = others.value.filter((b) => clash(b.slots, slots.value, 0)).reduce((s, b) => s + (b.portable?.[e.id] ?? 0), 0)
    return { ...e, free: Math.max(0, e.total - e.repair - used), n: form.value.portable[e.id] ?? 0 }
  }),
)
function setPortable(id: string, n: number, max: number) {
  const p = { ...form.value.portable }
  const v = Math.max(0, Math.min(max, n))
  if (v) p[id] = v
  else delete p[id]
  form.value.portable = p
}
const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])

// ---- Checks the app can make before asking the server.
const tried = ref(false)
const errors = computed(() => {
  const f = form.value
  const e: string[] = []
  if (!f.title.trim()) e.push('title-missing')
  if (f.end <= f.start || (f.multi && f.endDate < f.date)) e.push('time-bad')
  else if (slots.value[0] && slots.value[0].start < Date.now()) e.push('in-past')
  if (needsRoom(f.format) && !f.roomId) e.push('room-missing')
  if (!(f.headcount >= 1)) e.push('headcount-bad')
  if ((f.format === 'online' || f.format === 'hybrid') && f.link && !/^https:\/\/\S+$/.test(f.link)) e.push('link-bad')
  if (f.format === 'outside' && !f.address.trim()) e.push('address-missing')
  return e
})
const errText = (k: string, d: Record<string, unknown> = {}) =>
  t('bk.err.' + (te('bk.err.' + k) ? k : 'unknown'), {
    n: num(k === 'too-far' ? Number(settings.value.horizonDays) : Number(settings.value.maxHours), locale.value),
    date: d.date ? dayLabel(String(d.date), locale.value) : '',
    rule: room.value ? t('rm.rule.' + room.value.bookRule) : '',
  })
const has = (k: string) => tried.value && errors.value.includes(k)

// ---- Steps: «Next» walks through them; Submit opens once what has no default is filled (steps 3 and 4 have defaults).
const STEPS = ['basic', 'place', 'people', 'prep'] as const
const STEP_ERRS: Record<string, string[]> = { basic: ['title-missing', 'time-bad', 'in-past'], place: ['room-missing', 'headcount-bad', 'link-bad', 'address-missing'] }
const stepIx = computed(() => STEPS.indexOf(tab.value as (typeof STEPS)[number]))
function goStep(d: 1 | -1) {
  if (d > 0 && (STEP_ERRS[tab.value] ?? []).some((e) => errors.value.includes(e))) { tried.value = true; return }
  tab.value = STEPS[stepIx.value + d]
  nextTick(() => formEl.value?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
}
const NEEDS: Record<string, string> = { 'title-missing': 'title', 'room-missing': 'room', 'address-missing': 'address' }
const missing = computed(() => errors.value.filter((e) => NEEDS[e]).map((e) => t('bk.needs.' + NEEDS[e])))
const holidayDays = computed(() => [...new Set(slots.value.map((s) => dayOf(s.start)))].filter((d) => holidays.value[d]))

// ---- Submit, and the take-over offer when the slot is held.
const busy = ref(false)
const fail = ref<CallError | null>(null)
const take = ref<TakeInfo | null>(null)
const done = ref('')
const flow = computed(() => {
  if (!needsRoom(form.value.format)) return { cls: 'banner-ok', text: t('bk.flowFree') }
  if (TOP.includes(forRank.value)) return { cls: 'banner-ok', text: t('bk.flowAuto', { rank: rankName(forRank.value) }) }
  return { cls: 'banner-warn', text: t('bk.flowWait') }
})
async function submit(takeOver = false) {
  tried.value = true
  done.value = ''
  fail.value = null
  if (errors.value.length) {
    tab.value = errors.value.some((e) => ['room-missing', 'headcount-bad', 'link-bad', 'address-missing'].includes(e)) && !errors.value.some((e) => ['title-missing', 'time-bad', 'in-past'].includes(e)) ? 'place' : 'basic'
    return
  }
  busy.value = true
  try {
    const f = form.value
    const r = await call<{ id: string; status: string }>('saveBooking', { ...f, endDate: f.multi ? f.endDate : f.date, id: editId.value, takeOver })
    done.value = t('bk.done.' + r.status)
    doneId.value = r.id
    peopleFail.value = false
    if (!editId.value && peopleCount.value) {
      try {
        await call('saveMeeting', { id: r.id, invitees: invitees.value, guests: namedGuests.value, agenda: [], dress: '', prepare: '', replyBy: '' })
      } catch {
        peopleFail.value = true
      }
    }
    if (phone()) nextTick(() => doneEl.value?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
    take.value = null
    if (editId.value) {
      router.push('/')
      return
    }
    form.value = { ...emptyForm(f.date), headcount: f.headcount }
    if (!peopleFail.value) { invitees.value = []; guests.value = [] }
    tried.value = false
    tab.value = 'basic'
    formOpen.value = false
  } catch (e) {
    const err = e as CallError
    if (err.reason === 'slot-taken' && err.details.take) take.value = err.details as unknown as TakeInfo
    else fail.value = err
    if (phone() && fail.value) nextTick(() => sideEl.value?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
  } finally {
    busy.value = false
  }
}
const takeText = computed(() => {
  const c = take.value?.clashes[0]
  if (!c) return null
  return {
    title: t('bk.takeTitle', { room: room.value?.name ?? '', time: `${timeRange(c.slots[0])} · ${dayLabel(hmDay(c.slots[0].start), locale.value, false)}` }),
    by: t('bk.takeBy', { rank: rankName(c.forRank), title: c.title ? ` · «${c.title}»` : '' }),
    body: t('bk.take.' + take.value!.take),
  }
})
function otherRoom() {
  take.value = null
  form.value.roomId = null
  tab.value = 'place'
}

// ---- Editing an existing booking (?edit=id from the dashboard).
async function loadEdit(id: string) {
  const [b, d] = await Promise.all([getDoc(doc(db, 'bookings', id)), getDoc(doc(db, 'bookingDetails', id)).catch(() => null)])
  if (!b.exists()) return
  const x = { id, ...(b.data() as Omit<Booking, 'id'>) }
  const first = x.slots[0]
  const last = x.slots[x.slots.length - 1]
  editId.value = id
  form.value = {
    ...emptyForm(),
    title: String(d?.get('title') ?? x.title ?? ''), purpose: String(d?.get('purpose') ?? ''), type: x.type, secret: x.secret, format: x.format, roomId: x.roomId,
    date: hmDay(first.start), endDate: hmDay(last.start), multi: x.slots.length > 1, start: hmOf(first.start), end: hmOf(first.end), headcount: x.headcount,
    onBehalfOf: x.onBehalfOf, platform: String(d?.get('platform') ?? 'Zoom'), link: String(d?.get('link') ?? ''), address: String(d?.get('address') ?? ''),
    layout: x.layout ?? 'u', services: x.services ?? [], portable: x.portable ?? {}, securityNotice: true, prepNotes: String(d?.get('prepNotes') ?? ''),
  }
  cur.value = form.value.date
  view.value = 'day'
}
watch(() => route.query.edit, (id) => (typeof id === 'string' && id ? loadEdit(id) : (editId.value = null)), { immediate: true })
function stopEdit() {
  editId.value = null
  form.value = emptyForm(cur.value)
  router.replace({ query: {} })
}

// ---- Summary.
const summary = computed(() => {
  const f = form.value
  const when = `${dayLabel(f.date, locale.value, false)}${f.multi && f.endDate > f.date ? ' – ' + dayLabel(f.endDate, locale.value, false) : ''} · ${f.start}–${f.end}`
  const who = f.onBehalfOf ? t('bk.behalfOf', { name: profile.value?.name ?? '', who: staff.value.find((s) => s.id === f.onBehalfOf)?.name ?? '' }) : t('bk.self')
  const rows = [
    { k: t('bk.sRoom'), v: needsRoom(f.format) ? (room.value ? `${room.value.name}${room.value.floor ? ' · ' + room.value.floor : ''}` : t('bk.pickRoom')) : t('bk.formats.' + f.format) },
    { k: t('bk.sWhen'), v: when },
    { k: t('bk.sFor'), v: who },
    { k: t('bk.sPeople'), v: t('bk.nPeople', { n: num(f.headcount || 0, locale.value) }) },
  ]
  if (!editId.value && peopleCount.value) rows.push({ k: t('bk.sInvited'), v: t('bk.nInvited', { n: num(invitees.value.length, locale.value), g: num(namedGuests.value.length, locale.value) }) })
  if (needsRoom(f.format)) {
    rows.push(
      { k: t('bk.sLayout'), v: t('bk.layouts.' + f.layout) },
      { k: t('bk.sServices'), v: f.services.map((s) => t('bk.services.' + s)).join(', ') || t('bk.none') },
      { k: t('bk.sBorrow'), v: portable.value.filter((p) => p.n).map((p) => `${p.name} ${num(p.n, locale.value)}`).join(', ') || t('bk.none') },
    )
  }
  return rows
})
// Phone: the summary folds to one line (room · time) and the one submit button is in the step bar.
const sideEl = ref<HTMLElement | null>(null)
const sumOpen = ref(false)
const sumShort = computed(() => {
  const f = form.value
  const where = needsRoom(f.format) ? room.value?.name ?? t('bk.pickRoom') : t('bk.formats.' + f.format)
  return `${where} · ${f.start}–${f.end}`
})
const stepName = (id: string) => t('bk.tabs.' + id).replace(/^\S+\s+/, '')
const cta = computed(() => (busy.value ? t('bk.saving') : editId.value ? t('bk.saveEdit') : needsRoom(form.value.format) ? t('bk.submit') : t('bk.saveFree')))
</script>

<template>
  <header class="top">
    <div class="grow">
      <h1 class="page-title">{{ t('nav.booking') }}</h1>
      <p class="muted">{{ t('bk.sub') }}</p>
    </div>
    <button v-if="!formOpen && !editId" type="button" class="btn btn-primary" @click="openForm">{{ t('bk.newBtn') }}</button>
    <!-- Phone, day view: the day strip below picks the day, so only the view switch stays here. -->
    <div class="nav" :class="{ 'strip-day': isPhone && view === 'day' }">
      <button type="button" class="btn btn-ghost sq" :aria-label="t('bk.prev')" @click="move(-1)">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
      </button>
      <span class="date">{{ heading }}</span>
      <button type="button" class="btn btn-ghost sq" :aria-label="t('bk.next')" @click="move(1)">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
      </button>
      <button type="button" class="btn btn-ghost" @click="cur = today()">{{ t('bk.todayBtn') }}</button>
      <div class="tabs" role="group">
        <button v-for="v in (['day', 'week', 'month'] as const)" :key="v" type="button" :aria-pressed="view === v" @click="view = v">{{ t('bk.views.' + v) }}</button>
      </div>
    </div>
  </header>

  <section class="card">
    <h2 class="h2 cap">{{ view === 'day' && isPhone ? t('bk.ph.title') : t('bk.timeline') }}</h2>
    <PhoneDay
      v-if="view === 'day' && isPhone"
      v-model:day="cur" v-model:start="phStart" v-model:len="phLen" :rooms="activeRooms" :bookings="bookings" :holidays="holidays" :block-on="blockOn"
      :buffer-min="Number(settings.bufferMin)" :edit-id="editId" :picked="formOpen || editId ? form.roomId : null" @book="onBook"
    />
    <DayTimeline
      v-else-if="view === 'day'"
      :day="cur" :rooms="activeRooms" :bookings="bookings" :holiday="holidays[cur] ?? null" :block-on="blockOn" :buffer-min="Number(settings.bufferMin)"
      :selection="{ roomId: form.date === cur ? form.roomId : null, slot: slots[0] ?? null }" :me="me" :edit-id="editId" @pick="onPick"
    />
    <WeekMonth v-else :view="view" :days="days" :month="cur.slice(0, 7)" :bookings="bookings" :holidays="holidays" @open="openDay" />
    <div v-if="takeText" class="take" role="alert">
      <p><strong>{{ takeText.title }}</strong> {{ takeText.by }} {{ takeText.body }}</p>
      <div class="row">
        <button type="button" class="btn btn-ghost" @click="otherRoom">{{ t('bk.otherRoom') }}</button>
        <button v-if="take?.take !== 'no'" type="button" class="btn btn-primary" :disabled="busy" @click="submit(true)">{{ take?.take === 'now' ? t('bk.takeNow') : t('bk.askTake') }}</button>
      </div>
    </div>
  </section>

  <p v-if="done" ref="doneEl" class="banner banner-ok" role="status">{{ done }} <RouterLink v-if="doneId" :to="'/meetings/' + doneId" class="done-link">{{ t('bk.openMeeting') }} →</RouterLink></p>
  <p v-if="done && peopleFail" class="banner banner-err" role="alert">{{ t('bk.peopleFail') }}</p>
  <div v-if="formOpen || editId" class="wrap" :class="{ 'hide-phone': view !== 'day' }">
    <section ref="formEl" class="card form">
      <div class="fh">
        <h2 class="h2 grow">{{ editId ? t('bk.editForm') : t('bk.form') }}</h2>
        <button v-if="editId" type="button" class="btn btn-ghost" @click="stopEdit">{{ t('bk.cancelEdit') }}</button>
        <button v-else type="button" class="btn btn-ghost" @click="closeForm">{{ t('bk.closeForm') }}</button>
      </div>
      <p v-if="editId" class="note">{{ t('bk.editNote') }}</p>
      <div v-if="!isPhone" class="tabs" role="tablist">
        <button v-for="id in STEPS" :key="id" type="button" role="tab" :aria-selected="tab === id" @click="tab = id">{{ t('bk.tabs.' + id) }}</button>
      </div>
      <!-- Phone: one step per screen; «2/4 · Place» with a bar of four, each part opens its step. -->
      <div v-else class="stepper">
        <p class="st-label"><span class="st-n">{{ t('bk.stepOf', { n: num(stepIx + 1, locale), total: num(STEPS.length, locale) }) }}</span> {{ stepName(tab) }}</p>
        <div class="st-bar" role="tablist">
          <button
            v-for="(id, i) in STEPS" :key="id" type="button" role="tab" class="st-seg" :class="{ done: i < stepIx }"
            :aria-selected="tab === id" :aria-label="t('bk.tabs.' + id)" @click="tab = id"
          />
        </div>
      </div>

      <div v-show="tab === 'basic'" class="pane">
        <label class="field">{{ t('bk.fTitle') }} *
          <input v-model="form.title" class="input" type="text" maxlength="150" :aria-invalid="has('title-missing')" />
          <span v-if="has('title-missing')" class="err-text">{{ errText('title-missing') }}</span>
        </label>
        <div class="g2">
          <label class="field">{{ t('bk.fType') }}
            <select v-model="form.type" class="input"><option v-for="ty in TYPES" :key="ty" :value="ty">{{ t('bk.types.' + ty) }}</option></select>
          </label>
          <div class="field">{{ t('bk.fLevel') }}
            <div class="tabs" role="group">
              <button type="button" :aria-pressed="!form.secret" @click="form.secret = false">{{ t('bk.levels.normal') }}</button>
              <button type="button" :aria-pressed="form.secret" @click="form.secret = true">{{ t('bk.levels.secret') }}</button>
            </div>
          </div>
        </div>
        <p v-if="form.secret" class="banner banner-warn">{{ t('bk.secretNote') }}</p>
        <div class="g4">
          <label class="field">{{ t('bk.fDate') }}<input v-model="form.date" class="input" type="date" :min="today()" /></label>
          <label class="field">{{ t('bk.fStart') }}<input v-model="form.start" class="input" type="time" step="900" :aria-invalid="has('time-bad') || has('in-past')" /></label>
          <label class="field">{{ t('bk.fEnd') }}<input v-model="form.end" class="input" type="time" step="900" :aria-invalid="has('time-bad')" /></label>
          <label class="check"><input v-model="form.multi" type="checkbox" />{{ t('bk.multi') }}</label>
        </div>
        <span v-if="has('time-bad')" class="err-text">{{ errText('time-bad') }}</span>
        <span v-else-if="has('in-past')" class="err-text">{{ errText('in-past') }}</span>
        <template v-if="form.multi">
          <label class="field half">{{ t('bk.fEndDate') }}<input v-model="form.endDate" class="input" type="date" :min="form.date" /></label>
          <p class="note">{{ t('bk.multiNote') }}</p>
        </template>
        <label class="field">{{ t('bk.fPurpose') }}<textarea v-model="form.purpose" class="input area" rows="3" maxlength="1000" /></label>
      </div>

      <div v-show="tab === 'place'" class="pane">
        <div class="field">{{ t('bk.fFormat') }}
          <div class="tabs fmt" role="group">
            <button v-for="fm in (['room', 'online', 'hybrid', 'outside'] as const)" :key="fm" type="button" :aria-pressed="form.format === fm" @click="form.format = fm">{{ t('bk.formats.' + fm) }}</button>
          </div>
          <span class="note">{{ t('bk.formatNote') }}</span>
        </div>
        <template v-if="needsRoom(form.format)">
          <div class="g2">
            <label class="field">{{ t('bk.fCount') }}<input v-model.number="form.headcount" class="input" type="number" min="1" max="2000" :aria-invalid="has('headcount-bad')" /></label>
            <div class="field">{{ t('bk.fEquip') }}
              <div class="chips">
                <button v-for="e in EQUIPMENT" :key="e" type="button" class="pick" :aria-pressed="want.includes(e)" @click="want = toggle(want, e)">{{ t('rm.equip.' + e) }}</button>
              </div>
            </div>
          </div>
          <div class="field">{{ t('bk.suggest') }}
            <div class="sug" role="radiogroup" :aria-label="t('bk.suggest')">
              <label v-for="s in suggestions" :key="s.r.id" class="sug-row" :class="[s.fit, { on: form.roomId === s.r.id, off: !s.ok }]">
                <input v-model="form.roomId" type="radio" name="room" :value="s.r.id" :disabled="['busy', 'blocked', 'rule', 'small'].includes(s.fit)" />
                <span class="grow">
                  <strong>{{ s.r.name }}</strong>
                  <span class="sub">{{ t('bk.seats', { floor: s.r.floor || '–', n: num(s.r.seats, locale) }) }}<template v-if="s.r.equipment.length"> · {{ s.r.equipment.map((e) => t('rm.equip.' + e)).join(', ') }}</template></span>
                </span>
                <span class="chip" :class="['best', 'free'].includes(s.fit) && !s.missing.length ? 'chip-ok' : s.fit === 'big' ? 'chip-plain' : 'chip-off'">{{ t('bk.fit.' + s.fit) }}</span>
              </label>
            </div>
            <span v-if="has('room-missing')" class="err-text">{{ errText('room-missing') }}</span>
          </div>
        </template>
        <div v-if="form.format === 'online' || form.format === 'hybrid'" class="g2">
          <label class="field">{{ t('bk.fPlatform') }}
            <select v-model="form.platform" class="input"><option>Zoom</option><option>Google Meet</option><option>Microsoft Teams</option></select>
          </label>
          <label class="field">{{ t('bk.fLink') }}<input v-model="form.link" class="input" type="url" placeholder="https://" :aria-invalid="has('link-bad')" /></label>
          <p class="note">{{ t('bk.linkNote') }}</p>
        </div>
        <label v-if="form.format === 'outside'" class="field">{{ t('bk.fAddress') }}
          <input v-model="form.address" class="input" type="text" maxlength="300" :aria-invalid="has('address-missing')" />
        </label>
        <label v-if="!needsRoom(form.format)" class="field half">{{ t('bk.fCount') }}<input v-model.number="form.headcount" class="input" type="number" min="1" max="2000" /></label>
      </div>

      <div v-show="tab === 'people'" class="pane">
        <label v-if="canBehalf" class="field">{{ t('bk.fBehalf') }}
          <select v-model="form.onBehalfOf" class="input">
            <option :value="null">{{ t('bk.self') }}</option>
            <option v-for="s in staff" :key="s.id" :value="s.id">{{ t('bk.behalfShort', { who: s.rank ? `${s.name} (${rankName(s.rank)})` : s.name }) }}</option>
          </select>
        </label>
        <template v-if="editId">
          <p class="banner banner-warn">{{ t('bk.peopleEdit') }} <RouterLink :to="'/meetings/' + editId" class="done-link">{{ t('mt.addPeople') }} →</RouterLink></p>
        </template>
        <template v-else>
          <label class="field">{{ t('mt.addStaff') }}
            <input v-model="q" class="input" type="search" :placeholder="t('mt.search')" autocomplete="off" />
          </label>
          <div v-if="matches.length" class="matches" role="listbox">
            <button v-for="s in matches" :key="s.id" type="button" class="match" @click="addPerson(s.id)">
              <span class="nm">{{ s.name }}</span><span class="sub">{{ rankName(s.rank) }}</span>
            </button>
          </div>
          <p v-else-if="q.trim()" class="note">{{ t('bk.noMatch') }}</p>
          <div v-for="(x, xi) in invitees" :key="x.uid" class="person">
            <span class="av" aria-hidden="true">{{ initials(byId.get(x.uid)?.name ?? '') }}</span>
            <span class="who"><span class="nm">{{ byId.get(x.uid)?.name ?? x.uid }}</span><span class="sub">{{ rankName(byId.get(x.uid)?.rank ?? '') }}</span></span>
            <select class="input role" :value="x.role" :aria-label="t('mt.role')" @change="setRole(xi, ($event.target as HTMLSelectElement).value as Role)">
              <option v-for="r in ROLES" :key="r" :value="r">{{ t('mt.roles.' + r) }}</option>
            </select>
            <button type="button" class="btn btn-ghost sq" :aria-label="t('mt.remove', { name: byId.get(x.uid)?.name ?? '' })" @click="invitees.splice(xi, 1)">×</button>
          </div>

          <h3 class="h3">{{ t('mt.guests') }}</h3>
          <div v-for="(g, gi) in guests" :key="gi" class="guest-row">
            <input :value="g.name" class="input" type="text" maxlength="120" :placeholder="t('mt.guestName')" :aria-label="t('mt.guestName')" @input="guestName(g, ($event.target as HTMLInputElement).value)" />
            <input v-model="g.org" class="input" type="text" maxlength="120" :placeholder="t('mt.guestOrg')" :aria-label="t('mt.guestOrg')" />
            <select v-model="g.gender" class="input" :aria-label="t('gender.label')"><option value="">{{ t('gender.label') }}</option><option value="m">{{ t('gender.m') }}</option><option value="f">{{ t('gender.f') }}</option></select>
            <button type="button" class="btn btn-ghost sq" :aria-label="t('mt.remove', { name: g.name })" @click="guests.splice(gi, 1)">×</button>
          </div>
          <button type="button" class="btn btn-ghost self" @click="guests.push({ name: '', org: '', gender: '' })">{{ t('mt.addGuest') }}</button>
          <label v-if="namedGuests.length" class="check box"><input v-model="form.securityNotice" type="checkbox" /><span><strong>{{ t('bk.secH') }}</strong><br /><span class="note">{{ t('bk.secNote') }}</span></span></label>

          <p class="note">{{ t('mt.total', { n: num(invitees.length, locale), g: num(namedGuests.length, locale) }) }}</p>
          <p v-if="peopleCount > form.headcount" class="note over">{{ t('bk.overHead', { n: num(peopleCount, locale), h: num(form.headcount, locale) }) }}</p>
          <p class="note">{{ t('bk.peopleNote') }}</p>
        </template>
      </div>

      <div v-show="tab === 'prep'" class="pane">
        <template v-if="needsRoom(form.format)">
          <div class="field">{{ t('bk.fLayout') }}
            <div class="layouts" role="radiogroup" :aria-label="t('bk.fLayout')">
              <label v-for="l in LAYOUTS" :key="l" class="lay" :class="{ on: form.layout === l }">
                <input v-model="form.layout" type="radio" name="layout" :value="l" />
                <svg viewBox="0 0 56 40" width="56" height="40" aria-hidden="true"><use :href="'#lay-' + l" /></svg>
                <span>{{ t('bk.layouts.' + l) }}</span>
              </label>
            </div>
            <span class="note">{{ t('bk.layoutNote') }}</span>
          </div>
          <div class="field">{{ t('bk.fPortable') }}
            <p v-if="!portable.length" class="note">{{ t('bk.noPortable') }}</p>
            <div v-for="p in portable" :key="p.id" class="port">
              <span class="grow"><strong>{{ p.name }}</strong><span class="sub" :class="{ warn: p.n >= p.free }">{{ p.free ? t('bk.portFree', { n: num(p.free, locale) }) : t('bk.portNone') }}</span></span>
              <button type="button" class="btn btn-ghost sq" :aria-label="t('bk.less') + ' ' + p.name" :disabled="!p.n" @click="setPortable(p.id, p.n - 1, p.free)">−</button>
              <span class="qty">{{ num(p.n, locale) }}</span>
              <button type="button" class="btn btn-ghost sq" :aria-label="t('bk.more2') + ' ' + p.name" :disabled="p.n >= p.free" @click="setPortable(p.id, p.n + 1, p.free)">+</button>
            </div>
            <span class="note">{{ t('bk.portNote') }}</span>
          </div>
          <div class="field">{{ t('bk.fServices') }}
            <div class="chips">
              <button v-for="s in SERVICES" :key="s" type="button" class="pick" :aria-pressed="form.services.includes(s)" @click="form.services = toggle(form.services, s)">{{ t('bk.services.' + s) }}</button>
            </div>
            <span class="note">{{ t('bk.svNote') }}</span>
          </div>
        </template>
        <label class="field">{{ t('bk.fPrep') }}<textarea v-model="form.prepNotes" class="input area" rows="2" maxlength="1000" /></label>
      </div>
      <div class="step-nav">
        <button v-if="stepIx > 0" type="button" class="btn btn-ghost" @click="goStep(-1)">← {{ t('bk.stepPrev') }}</button>
        <span class="grow" />
        <button v-if="stepIx < STEPS.length - 1" type="button" class="btn btn-primary" @click="goStep(1)">{{ t('bk.stepNext', { step: t('bk.tabs.' + STEPS[stepIx + 1]) }) }} →</button>
        <button v-else type="button" class="btn btn-primary" :disabled="busy || missing.length > 0" @click="submit(false)">{{ cta }}</button>
        <p v-if="stepIx === STEPS.length - 1 && missing.length" class="note need">{{ t('bk.need', { list: missing.join(' · ') }) }}</p>
      </div>
    </section>

    <aside ref="sideEl" class="card side">
      <button v-if="isPhone" type="button" class="sum-toggle" :aria-expanded="sumOpen" @click="sumOpen = !sumOpen">
        <span class="h2">{{ t('bk.summary') }}</span>
        <span class="sum-short">{{ sumShort }}</span>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" :class="{ flip: sumOpen }"><path d="M6 9l6 6 6-6" /></svg>
      </button>
      <h2 v-else class="h2">{{ t('bk.summary') }}</h2>
      <dl v-if="!isPhone || sumOpen">
        <template v-for="r in summary" :key="r.k"><dt>{{ r.k }}</dt><dd>{{ r.v }}</dd></template>
      </dl>
      <p class="banner" :class="flow.cls">{{ flow.text }}</p>
      <p v-if="fail" class="banner banner-err" role="alert">{{ errText(fail.reason, fail.details) }}</p>
      <p v-for="d in holidayDays" :key="d" class="banner banner-warn">{{ t('bk.holWarn', { date: dayLabel(d, locale), name: holidays[d] }) }}</p>
      <p v-if="missing.length" class="note">{{ t('bk.need', { list: missing.join(' · ') }) }}</p>
      <p v-else-if="tried && errors.length" class="banner banner-err" role="alert">{{ errText(errors[0]) }}</p>
      <button v-if="!isPhone" type="button" class="btn btn-primary" :disabled="busy || missing.length > 0" @click="submit(false)">{{ cta }}</button>
    </aside>
  </div>

  <!-- Small seating plans for the layout picker. -->
  <svg width="0" height="0" style="position: absolute" aria-hidden="true">
    <defs>
      <g id="lay-u"><rect x="6" y="4" width="44" height="6" rx="2" fill="#8A939E" /><rect x="6" y="10" width="6" height="26" rx="2" fill="#8A939E" /><rect x="44" y="10" width="6" height="26" rx="2" fill="#8A939E" /><rect x="24" y="32" width="8" height="5" rx="2" fill="#14147A" /></g>
      <g id="lay-round"><rect x="16" y="10" width="24" height="20" rx="10" fill="#8A939E" /><rect x="24" y="3" width="8" height="5" rx="2" fill="#14147A" /><rect x="24" y="32" width="8" height="5" rx="2" fill="#14147A" /><rect x="8" y="17" width="5" height="6" rx="2" fill="#14147A" /><rect x="43" y="17" width="5" height="6" rx="2" fill="#14147A" /></g>
      <g id="lay-class"><rect x="6" y="4" width="44" height="5" rx="2" fill="#14147A" /><rect x="8" y="14" width="16" height="5" rx="2" fill="#8A939E" /><rect x="32" y="14" width="16" height="5" rx="2" fill="#8A939E" /><rect x="8" y="23" width="16" height="5" rx="2" fill="#8A939E" /><rect x="32" y="23" width="16" height="5" rx="2" fill="#8A939E" /><rect x="8" y="32" width="16" height="5" rx="2" fill="#8A939E" /><rect x="32" y="32" width="16" height="5" rx="2" fill="#8A939E" /></g>
      <g id="lay-board"><rect x="10" y="12" width="36" height="16" rx="3" fill="#8A939E" /><rect x="4" y="17" width="4" height="6" rx="2" fill="#14147A" /><rect x="48" y="17" width="4" height="6" rx="2" fill="#14147A" /><rect x="14" y="5" width="6" height="4" rx="2" fill="#14147A" /><rect x="25" y="5" width="6" height="4" rx="2" fill="#14147A" /><rect x="36" y="5" width="6" height="4" rx="2" fill="#14147A" /><rect x="14" y="31" width="6" height="4" rx="2" fill="#14147A" /><rect x="36" y="31" width="6" height="4" rx="2" fill="#14147A" /></g>
      <g id="lay-theatre"><rect x="6" y="4" width="44" height="5" rx="2" fill="#14147A" /><rect x="8" y="14" width="40" height="4" rx="2" fill="#8A939E" /><rect x="8" y="22" width="40" height="4" rx="2" fill="#8A939E" /><rect x="8" y="30" width="40" height="4" rx="2" fill="#8A939E" /></g>
    </defs>
  </svg>
</template>

<style scoped>
.step-nav { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--line); }
.stepper { display: flex; flex-direction: column; gap: 8px; }
.st-label { margin: 0; font-size: 15px; font-weight: 700; color: var(--ink); }
.st-n { display: inline-block; margin-right: 6px; padding: 1px 8px; border-radius: 999px; background: var(--accent-soft); color: var(--accent-dark); font-size: 13px; }
.st-bar { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
.st-seg { height: 22px; padding: 0; border: 0; background: transparent; position: relative; }
.st-seg::before { content: ''; position: absolute; left: 0; right: 0; top: 8px; height: 6px; border-radius: 3px; background: var(--line); }
.st-seg.done::before { background: #9FA3E0; }
.st-seg[aria-selected='true']::before { background: var(--accent); }
.sum-toggle { display: flex; align-items: center; gap: 10px; width: 100%; min-height: 44px; padding: 0; border: 0; background: transparent; color: var(--ink); font: inherit; text-align: left; }
.sum-toggle .h2 { margin: 0; flex: none; }
.sum-short { flex: 1; min-width: 0; font-size: 13px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sum-toggle svg { flex: none; transition: transform 0.15s; }
.sum-toggle svg.flip { transform: rotate(180deg); }
.step-nav .grow { flex: 1; }
.step-nav .need { flex-basis: 100%; margin: 0; text-align: right; }
.top { display: flex; flex-wrap: wrap; align-items: center; gap: 14px; }
.grow { flex: 1 1 auto; min-width: 0; }
.top > .grow { flex-basis: 300px; }
.nav { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.sq { width: 44px; padding: 0; }
.date { min-width: 200px; text-align: center; font-size: 15px; font-weight: 700; }
.cap { margin-bottom: 12px; }
.take { margin-top: 14px; padding: 14px; border-radius: 12px; background: #FBEEE3; color: #5C2D0B; display: flex; flex-direction: column; gap: 10px; }
.take p { margin: 0; font-size: 14px; line-height: 1.7; }
.row { display: flex; flex-wrap: wrap; gap: 8px; }
.wrap { display: flex; flex-wrap: wrap; gap: 20px; align-items: flex-start; }
.form { flex: 999 1 560px; min-width: 0; display: flex; flex-direction: column; gap: 14px; scroll-margin-top: 76px; }
.side { flex: 1 1 300px; display: flex; flex-direction: column; gap: 12px; position: sticky; top: 16px; }
.fh { display: flex; align-items: center; gap: 10px; }
.pane { display: flex; flex-direction: column; gap: 14px; }
.g2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; }
.g4 { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 14px; align-items: end; }
.half { max-width: 260px; }
.area { padding: 10px 12px; min-height: 80px; resize: vertical; }
.check { display: flex; align-items: center; gap: 10px; min-height: 44px; font-size: 14px; font-weight: 600; }
.check input { width: 20px; height: 20px; accent-color: var(--accent); }
.check.box { align-items: flex-start; padding: 12px; border: 1px solid var(--line); border-radius: 12px; }
.chips { display: flex; flex-wrap: wrap; gap: 6px; }
.pick { min-height: 44px; padding: 0 12px; border: 1px solid var(--line); border-radius: 999px; background: var(--surface); font: inherit; font-size: 13.5px; color: var(--ink-2); }
.pick[aria-pressed='true'] { background: var(--accent-soft); color: var(--accent-dark); border-color: #BFC0EC; font-weight: 600; }
.sug { display: flex; flex-direction: column; gap: 8px; }
.sug-row { display: flex; align-items: center; gap: 12px; padding: 12px 14px; border: 1px solid var(--line); border-radius: 12px; cursor: pointer; font-weight: 400; }
.sug-row.on { border: 2px solid var(--accent); background: #F7F7FD; }
.sug-row.off { opacity: 0.6; }
.sug-row input { width: 18px; height: 18px; accent-color: var(--accent); }
.sug-row strong { display: block; font-size: 14px; }
.sub { display: block; font-size: 12.5px; color: var(--muted); }
.sub.warn { color: #8F4510; }
.layouts { display: flex; flex-wrap: wrap; gap: 8px; }
.lay { display: flex; flex-direction: column; align-items: center; gap: 4px; width: 104px; padding: 10px 6px; border: 1px solid var(--line); border-radius: 12px; font-size: 12.5px; font-weight: 500; cursor: pointer; }
.lay input { position: absolute; opacity: 0; pointer-events: none; }
.lay.on { border: 2px solid var(--accent); background: #F7F7FD; color: var(--accent-dark); font-weight: 600; }
.lay:focus-within { outline: 2px solid var(--accent); outline-offset: 2px; }
.port { display: flex; align-items: center; gap: 8px; padding: 8px 0; border-top: 1px solid var(--line-soft); }
.qty { min-width: 28px; text-align: center; font-weight: 700; }
dl { display: grid; grid-template-columns: auto 1fr; gap: 8px 14px; margin: 0; font-size: 14px; }
dt { color: var(--muted); }
dd { margin: 0; font-weight: 600; }
.done-link { font-weight: 700; color: #2F5E1D; white-space: nowrap; }
.over { color: #8F4510; font-weight: 600; }
.h3 { margin: 6px 0 0; font-size: 14px; font-weight: 700; }
.self { align-self: flex-start; }
.matches { display: flex; flex-direction: column; border: 1px solid var(--line); border-radius: 12px; overflow: hidden; }
.match { display: flex; flex-direction: column; align-items: flex-start; min-height: 48px; padding: 8px 12px; border: 0; border-bottom: 1px solid var(--line-soft); background: var(--surface); font: inherit; text-align: left; }
.match:last-child { border-bottom: 0; }
.match:hover { background: var(--accent-soft); }
.nm { font-size: 14px; font-weight: 600; color: var(--ink); }
.person { display: flex; align-items: center; gap: 10px; padding: 8px 0; border-top: 1px solid var(--line-soft); }
.av { flex: none; width: 36px; height: 36px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; background: var(--accent-soft); color: var(--accent-dark); font-size: 13px; font-weight: 700; }
.who { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.role { width: auto; max-width: 150px; }
.sq { flex: none; width: 44px; padding: 0; }
.guest-row { display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 2fr) 104px auto; gap: 8px; align-items: center; }
@media (max-width: 760px) {
  .nav { width: 100%; }
  .date { flex: 1; min-width: 0; text-align: center; }
  /* The view switch on its own row, so the date keeps one line. */
  .nav .tabs { width: 100%; display: grid; grid-template-columns: repeat(3, 1fr); }
  .nav.strip-day > :not(.tabs) { display: none; }
  .wrap { gap: 16px; }
  .side { position: static; flex-basis: 100%; }
  .lay { width: calc(33.3% - 6px); }
  /* Back / Next (and Submit on the last step) stay above the bottom bar while the step scrolls. */
  .step-nav { position: sticky; bottom: calc(80px + env(safe-area-inset-bottom)); /* above the bottom bar and its raised Book button */ z-index: 5; margin: 16px -16px -16px; padding: 10px 16px; background: var(--surface); border-radius: 0 0 16px 16px; box-shadow: 0 -6px 12px -8px rgba(20, 24, 31, 0.25); }
  .step-nav .btn { flex: 1 1 auto; }
  .tabs.fmt { display: grid; grid-template-columns: 1fr 1fr; align-self: stretch; overflow: visible; }
  .tabs.fmt button { padding: 0 8px; }
  .step-nav .grow { display: none; }
  .guest-row { grid-template-columns: minmax(0, 1fr) 104px auto; }
  .guest-row > .input:first-child { grid-column: 1 / -1; }
  .role { max-width: 120px; }
  .hide-phone { display: none; } /* Schedule tab: just the calendar; tap a day to book */
}
</style>
