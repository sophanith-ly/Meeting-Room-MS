<script setup lang="ts">
// «កាលវិភាគរបស់ខ្ញុំ» (issue #9, design/canvas/build/myschedule.py): my bookings, invitations and entries in one list,
// a form to log an entry for myself or, as an assistant, for a leader, and a bin to restore deleted entries.
import { collection, doc, getDoc, onSnapshot, orderBy, query, Timestamp, where } from 'firebase/firestore'
import { computed, nextTick, onUnmounted, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { call, dayLabel, dayOf, hmOf, today, type Booking, type CallError } from '../../lib/booking'
import { db } from '../../lib/firebase'
import { num } from '../../lib/holidays'
import type { Invite } from '../../lib/meeting'
import {
  daysLeft, emptyEntry, entryFormErrors, formFromEntry, fromBooking, fromEntry, fromInvite, groupByDay, KINDS, mergeItems, PRIVACY, RANGES,
  type EntryBusy, type EntryDetails, type EntryForm, type Item, type Kind, type Range,
} from '../../lib/schedule'
import { behalfScope } from '../../lib/roles'
import { profile } from '../../lib/session'

const { t, te, locale } = useI18n()
const me = computed(() => profile.value?.uid ?? '')
const LEADERS = ['chair', 'dg', 'ddg', 'head', 'dhead', 'ohead', 'odhead']

// ---- live data -------------------------------------------------------------------------------
const bookings = ref<Booking[]>([])
const secretTitles = reactive<Record<string, string>>({})
const invites = ref<Invite[]>([])
const entries = ref<EntryBusy[]>([])
const logged = ref<EntryBusy[]>([]) // entries I logged for someone else (only their bin matters here)
const details = reactive<Record<string, EntryDetails | null>>({})
const depts = ref<{ id: string; name: string }[]>([])
const leaders = ref<{ id: string; name: string; rank: string }[]>([])
let stops: (() => void)[] = []

const busyOf = (d: { id: string; data: () => Record<string, unknown> }): EntryBusy => {
  const x = d.data()
  return { id: d.id, owner: String(x.owner), createdBy: String(x.createdBy), slots: (x.slots as EntryBusy['slots']) ?? [], deleted: x.deleted === true, deletedAt: (x.deletedAt as number) ?? null, deletedBy: (x.deletedBy as string) ?? null }
}
/** Details are read one by one: a doc I may not read simply stays null and shows as "Busy". */
function loadDetails(list: EntryBusy[]) {
  for (const e of list) {
    if (e.id in details) continue
    details[e.id] = null
    getDoc(doc(db, 'entryDetails', e.id)).then((s) => (details[e.id] = s.exists() ? (s.data() as EntryDetails) : null)).catch(() => undefined)
  }
}
const refreshDetails = (id: string) => getDoc(doc(db, 'entryDetails', id)).then((s) => (details[id] = s.exists() ? (s.data() as EntryDetails) : null)).catch(() => undefined)

watch(me, (uid) => {
  stops.forEach((f) => f())
  stops = []
  if (!uid) return
  const from = Timestamp.fromMillis(Date.now() - 15 * 86400e3)
  stops.push(
    onSnapshot(query(collection(db, 'bookings'), where('people', 'array-contains', uid), where('start', '>=', from), orderBy('start')), (s) => {
      bookings.value = s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Booking, 'id'>) }))
      for (const b of bookings.value) {
        if (b.secret && !(b.id in secretTitles)) {
          secretTitles[b.id] = ''
          getDoc(doc(db, 'bookingDetails', b.id)).then((x) => (secretTitles[b.id] = String(x.get('title') ?? ''))).catch(() => undefined)
        }
      }
    }),
    onSnapshot(query(collection(db, 'invites'), where('uid', '==', uid), where('sent', '==', true), where('startTs', '>=', from), orderBy('startTs')), (s) => {
      invites.value = s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Invite, 'id'>) }))
    }),
    onSnapshot(query(collection(db, 'entries'), where('owner', '==', uid), orderBy('start')), (s) => {
      entries.value = s.docs.map(busyOf)
      loadDetails(entries.value)
    }),
    onSnapshot(query(collection(db, 'entries'), where('createdBy', '==', uid), where('deleted', '==', true)), (s) => {
      logged.value = s.docs.map(busyOf).filter((e) => e.owner !== uid)
      loadDetails(logged.value)
    }, () => (logged.value = [])),
    onSnapshot(collection(db, 'departments'), (s) => {
      const en = locale.value === 'en'
      depts.value = s.docs.map((d) => ({ id: d.id, name: String((en ? d.get('nameEn') : d.get('nameKm')) || d.get('nameKm') || d.id) })).sort((a, b) => a.name.localeCompare(b.name))
    }, () => (depts.value = [])),
  )
}, { immediate: true })

// Leaders I may log for: everyone with can_book_on_behalf or Admin (my own leaders first); an assistant, only their own.
const scope = computed(() => behalfScope(profile.value))
const canBehalf = computed(() => scope.value !== 'none')
const mine = computed(() => profile.value?.assists ?? [])
let stopLeaders: (() => void) | null = null
watch([canBehalf, scope, mine], ([ok]) => {
  stopLeaders?.()
  stopLeaders = null
  if (!ok) return
  stopLeaders = onSnapshot(collection(db, 'users'), (s) => {
    leaders.value = s.docs
      .filter((d) => d.id !== me.value && d.get('active') !== false && LEADERS.includes(String(d.get('rank'))) && (scope.value === 'all' || mine.value.includes(d.id)))
      .map((d) => ({ id: d.id, name: String(d.get('name') ?? d.id), rank: String(d.get('rank')) }))
      .sort((a, b) => Number(mine.value.includes(b.id)) - Number(mine.value.includes(a.id)) || LEADERS.indexOf(a.rank) - LEADERS.indexOf(b.rank) || a.name.localeCompare(b.name))
  }, () => (leaders.value = []))
}, { immediate: true })
onUnmounted(() => {
  stops.forEach((f) => f())
  stopLeaders?.()
})

// ---- list ------------------------------------------------------------------------------------
const view = ref<'up' | 'trash'>('up')
const kind = ref<Kind | 'all'>('all')
const range = ref<Range>('all')
const QUICK: Range[] = ['today', 'week', 'all']
const filtOpen = ref(false)
// Filters set beyond the quick row: a range not in it, or a type.
const extra = computed(() => Number(!QUICK.includes(range.value)) + Number(kind.value !== 'all'))
function clearFilters() {
  range.value = 'all'
  kind.value = 'all'
}
const now = ref(Date.now())
const tick = setInterval(() => (now.value = Date.now()), 60000)
onUnmounted(() => clearInterval(tick))

const items = computed<Item[]>(() => {
  const organised = bookings.value.filter((b) => b.bookedBy === me.value || b.onBehalfOf === me.value)
  return mergeItems(
    organised.map((b) => fromBooking(b, b.secret ? secretTitles[b.id] || null : null)),
    invites.value.map((i) => ({ ...fromInvite(i), cancelled: i.cancelled })),
    entries.value.filter((e) => !e.deleted).map((e) => fromEntry(e, details[e.id] ?? null, me.value)),
  )
})
const groups = computed(() => groupByDay(items.value, range.value, now.value, kind.value))
const trash = computed(() => [...entries.value, ...logged.value].filter((e) => e.deleted).sort((a, b) => (b.deletedAt ?? 0) - (a.deletedAt ?? 0)))

const K_CLS: Record<Kind, string> = { IN: 'k-in', EX: 'k-ex', ON: 'k-on', PB: 'k-pb' }
const dayHead = (d: string) => (d === today() ? t('sc.todayLabel', { day: dayLabel(d, locale.value, false) }) : dayLabel(d, locale.value, false))
const n = (v: number) => num(v, locale.value)
const titleOf = (it: Item) => it.title || (it.source === 'entry' ? t('sc.busy') : t('sc.secret'))
const srcLine = (it: Item) => (it.by ? t('sc.src.by', { name: it.by }) : t('sc.src.' + it.source))
const stateChip = (it: Item) => (te('sc.state.' + it.status) && it.status !== 'approved' ? t('sc.state.' + it.status) : '')
const when = (ms: number) => `${dayLabel(dayOf(ms), locale.value, false)} ${hmOf(ms)}`

// ---- form ------------------------------------------------------------------------------------
const form = reactive<EntryForm>(emptyEntry())
const editId = ref<string | null>(null)
const tried = ref(false)
const busy = ref(false)
const msg = ref<{ cls: string; text: string } | null>(null)
const errors = computed(() => entryFormErrors(form))
const shown = computed(() => (tried.value ? errors.value : []))
const has = (k: string) => shown.value.includes(k)
const errText = (r: string) => t(te('sc.err.' + r) ? 'sc.err.' + r : 'sc.err.generic')

// The form stays closed until «+ កត់ត្រាកិច្ចប្រជុំ», «កែ» on an entry, or ?new=1.
const formOpen = ref(false)
const formEl = ref<HTMLElement | null>(null)
function showForm() {
  formOpen.value = true
  nextTick(() => formEl.value?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
}
function openNew() {
  reset()
  msg.value = null
  showForm()
}
const route = useRoute()
const router = useRouter()
watch(() => route.query.new, (v) => {
  if (v !== '1') return
  openNew()
  router.replace({ query: { ...route.query, new: undefined } })
}, { immediate: true })

function reset() {
  Object.assign(form, emptyEntry())
  editId.value = null
  tried.value = false
  formOpen.value = false
}
function edit(id: string) {
  const e = entries.value.find((x) => x.id === id) ?? logged.value.find((x) => x.id === id)
  const d = details[id]
  if (!e || !d) return
  Object.assign(form, formFromEntry(e, d))
  if (form.owner === me.value) form.owner = ''
  editId.value = id
  tried.value = false
  msg.value = null
  showForm()
}
function toggleDept(id: string) {
  form.depts = form.depts.includes(id) ? form.depts.filter((d) => d !== id) : [...form.depts, id]
}
watch(() => form.kind, (k) => { if (k === 'PB') form.privacy = 'sec' })

async function save() {
  tried.value = true
  msg.value = null
  if (errors.value.length) return
  busy.value = true
  const title = form.title.trim()
  const forName = leaders.value.find((l) => l.id === form.owner)?.name
  try {
    const r = await call<{ id: string }>('saveEntry', { ...form, owner: form.owner || null, id: editId.value ?? undefined })
    await refreshDetails(r.id)
    msg.value = { cls: 'banner-ok', text: form.owner && forName ? t('sc.form.savedFor', { name: forName }) : t('sc.form.saved', { title }) }
    reset()
  } catch (e) {
    msg.value = { cls: 'banner-err', text: errText((e as CallError).reason) }
  } finally {
    busy.value = false
  }
}

async function remove(it: Item) {
  if (!confirm(t('sc.confirmDel', { title: titleOf(it) }))) return
  try {
    await call('deleteEntry', { id: it.id })
    await refreshDetails(it.id)
    msg.value = { cls: 'banner-ok', text: t('sc.deleted', { title: titleOf(it) }) }
    if (editId.value === it.id) reset()
  } catch (e) {
    msg.value = { cls: 'banner-err', text: errText((e as CallError).reason) }
  }
}
async function restore(id: string) {
  try {
    await call('restoreEntry', { id })
    await refreshDetails(id)
    msg.value = { cls: 'banner-ok', text: t('sc.restored', { title: details[id]?.title ?? '' }) }
  } catch (e) {
    msg.value = { cls: 'banner-err', text: errText((e as CallError).reason) }
  }
}
const privNote = computed(() => (form.kind === 'PB' ? t('sc.privNote.pb') : t('sc.privNote.' + form.privacy)))
</script>

<template>
  <header class="top">
    <div class="grow">
      <h1 class="page-title">{{ t('nav.myschedule') }}</h1>
      <p class="muted">{{ t('sc.sub') }}</p>
    </div>
    <button v-if="!formOpen" type="button" class="btn btn-primary" @click="openNew">{{ t('sc.form.newBtn') }}</button>
  </header>

  <p v-if="msg" class="banner" :class="msg.cls" role="status">{{ msg.text }}</p>

  <div class="wrap">
    <section class="card list" aria-labelledby="sc-list">
      <template v-if="view === 'up'">
        <!-- One row: today / this week / all, and «Filter» for the rest (review point 6). -->
        <div class="list-head">
          <h2 id="sc-list" class="sr-only">{{ t('nav.myschedule') }}</h2>
          <div class="tabs quick" role="group" :aria-label="t('sc.rangeLbl')">
            <button v-for="r in QUICK" :key="r" type="button" :aria-pressed="range === r" @click="range = r">{{ t('sc.ranges.' + r) }}</button>
          </div>
          <button type="button" class="btn btn-ghost filt" :aria-expanded="filtOpen" @click="filtOpen = !filtOpen">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4" /></svg>
            {{ t('sc.filterBtn') }}<span v-if="extra" class="badge">{{ n(extra) }}</span>
          </button>
        </div>
        <div v-if="filtOpen" class="filters">
          <span class="lbl">{{ t('sc.rangeLbl') }}</span>
          <div class="pills">
            <button v-for="r in RANGES" :key="r" type="button" class="pill dark" :aria-pressed="range === r" @click="range = r">{{ t('sc.ranges.' + r) }}</button>
          </div>
          <span class="lbl">{{ t('sc.filter') }}</span>
          <div role="group" :aria-label="t('sc.filter')" class="pills">
            <button type="button" class="pill" :aria-pressed="kind === 'all'" @click="kind = 'all'"><span class="dot k-all" />{{ t('sc.all') }}</button>
            <button v-for="k in KINDS" :key="k" type="button" class="pill" :aria-pressed="kind === k" @click="kind = k"><span class="dot" :class="K_CLS[k]" />{{ t('sc.kind.' + k) }}</button>
          </div>
          <div class="f-foot">
            <button type="button" class="link" @click="view = 'trash'; filtOpen = false">{{ t('sc.views.trash') }}<template v-if="trash.length"> ({{ n(trash.length) }})</template></button>
            <button v-if="extra" type="button" class="link" @click="clearFilters">{{ t('sc.clearFilters') }}</button>
          </div>
        </div>
        <p v-if="!groups.length" class="note">{{ t('sc.none') }}</p>
        <div v-for="g in groups" :key="g.day" class="day">
          <h3 class="day-h" :class="{ today: g.day === today() }">{{ dayHead(g.day) }}</h3>
          <article v-for="r in g.rows" :key="r.item.key + r.n" class="entry" :class="K_CLS[r.item.kind]">
            <span class="time">{{ hmOf(r.slot.start) }}–{{ hmOf(r.slot.end) }}</span>
            <span class="body">
              <component :is="r.item.source === 'entry' ? 'span' : 'RouterLink'" :to="r.item.source === 'entry' ? undefined : '/meetings/' + r.item.id" class="title">{{ titleOf(r.item) }}</component>
              <span v-if="r.item.place" class="sub">{{ r.item.place }}</span>
              <span v-if="r.item.chair" class="sub">{{ t('sc.chairBy', { name: r.item.chair }) }}</span>
              <span class="chips">
                <span class="chip" :class="'c-' + K_CLS[r.item.kind]">{{ t('sc.kind.' + r.item.kind) }}</span>
                <span class="chip chip-plain">{{ t('sc.privacy.' + r.item.privacy) }}</span>
                <span v-if="stateChip(r.item)" class="chip chip-warn">{{ stateChip(r.item) }}</span>
                <span v-if="r.of > 1" class="chip chip-plain">{{ t('sc.dayN', { n: n(r.n), of: n(r.of) }) }}</span>
                <span v-if="r.clash" class="chip chip-bad">{{ t('sc.clash') }}</span>
              </span>
              <span class="foot">
                <span class="by">{{ srcLine(r.item) }}</span>
                <template v-if="r.item.mine && details[r.item.id]">
                  <button type="button" class="link" @click="edit(r.item.id)">{{ t('sc.edit') }}</button>
                  <button type="button" class="link danger" @click="remove(r.item)">{{ t('sc.del') }}</button>
                </template>
              </span>
            </span>
          </article>
        </div>
      </template>

      <template v-else>
        <div class="list-head">
          <button type="button" class="btn btn-ghost" @click="view = 'up'">‹ {{ t('sc.backList') }}</button>
          <h2 class="h2 grow">{{ t('sc.views.trash') }}</h2>
        </div>
        <p class="note">{{ t('sc.trashNote') }}</p>
        <p v-if="!trash.length" class="note">{{ t('sc.trashNone') }}</p>
        <div v-for="e in trash" :key="e.id" class="bin">
          <span class="grow">
            <strong>{{ details[e.id]?.title ?? t('sc.busy') }}</strong>
            <span class="sub">{{ when(e.slots[0]?.start ?? 0) }}<template v-if="e.owner !== me && details[e.id]"> · {{ details[e.id]?.ownerName }}</template></span>
            <span class="sub">{{ t('sc.deletedBy', { name: details[e.id]?.deletedByName ?? '', when: when(e.deletedAt ?? 0) }) }} ·
              {{ daysLeft(e.deletedAt ?? 0, now) ? t('sc.left', { n: n(daysLeft(e.deletedAt ?? 0, now)) }) : t('sc.lastDay') }}</span>
          </span>
          <button type="button" class="btn btn-ghost" @click="restore(e.id)">{{ t('sc.restore') }}</button>
        </div>
      </template>
    </section>

    <section v-if="formOpen" ref="formEl" class="card form" aria-labelledby="sc-form">
      <h2 id="sc-form" class="h2">{{ editId ? t('sc.form.editTitle') : t('sc.form.newTitle') }}</h2>

      <span class="lbl">{{ t('sc.form.type') }}</span>
      <div class="tabs seg" role="group" :aria-label="t('sc.form.type')">
        <button v-for="k in KINDS" :key="k" type="button" :aria-pressed="form.kind === k" @click="form.kind = k">{{ t('sc.kind.' + k) }}</button>
      </div>

      <template v-if="canBehalf && !editId">
        <label class="field">{{ t('sc.form.for') }}
          <select v-model="form.owner" class="input">
            <option value="">{{ t('sc.form.self') }}</option>
            <option v-for="l in leaders" :key="l.id" :value="l.id">{{ l.name }} · {{ t('rank.' + l.rank) }}</option>
          </select>
        </label>
        <p v-if="form.owner" class="note">{{ t('sc.form.forNote') }}</p>
      </template>

      <label class="field">{{ t('sc.form.topic') }} *
        <input v-model="form.title" type="text" class="input" maxlength="200" :aria-invalid="has('title-missing')">
        <span v-if="has('title-missing')" class="err-text">{{ t('sc.err.title-missing') }}</span>
      </label>
      <div class="grid2">
        <label class="field">{{ t('sc.form.date') }}<input v-model="form.date" type="date" class="input" :aria-invalid="has('date-bad')"></label>
        <label class="field">{{ t('sc.form.endDate') }}<input v-model="form.endDate" type="date" class="input" :min="form.date" :aria-invalid="has('end-date-before') || has('too-many-days')"></label>
        <label class="field">{{ t('sc.form.start') }}<input v-model="form.start" type="time" class="input" :aria-invalid="has('time-bad')"></label>
        <label class="field">{{ t('sc.form.end') }}<input v-model="form.end" type="time" class="input" :aria-invalid="has('end-before-start')"></label>
      </div>
      <p v-for="k in shown.filter((x) => ['date-bad', 'end-date-before', 'too-many-days', 'time-bad', 'end-before-start'].includes(x))" :key="k" class="err-text">{{ t('sc.err.' + k) }}</p>

      <template v-if="form.kind !== 'PB'">
        <span class="lbl">{{ t('sc.form.privacy') }}</span>
        <div class="tabs seg" role="group" :aria-label="t('sc.form.privacy')">
          <button v-for="p in PRIVACY" :key="p" type="button" :aria-pressed="form.privacy === p" @click="form.privacy = p">{{ t('sc.privacyLong.' + p) }}</button>
        </div>
        <div v-if="form.privacy === 'dept'" class="col">
          <span class="lbl">{{ t('sc.form.depts') }}</span>
          <p v-if="!depts.length" class="note">{{ t('sc.form.noDepts') }}</p>
          <div class="pills">
            <button v-for="d in depts" :key="d.id" type="button" class="pill" :aria-pressed="form.depts.includes(d.id)" @click="toggleDept(d.id)">{{ d.name }}</button>
          </div>
          <span v-if="has('depts-missing')" class="err-text">{{ t('sc.err.depts-missing') }}</span>
        </div>
      </template>
      <p class="note">{{ privNote }}</p>

      <label v-if="form.kind === 'ON'" class="field">{{ t('sc.form.link') }}
        <input v-model="form.link" type="url" class="input" placeholder="https://" :aria-invalid="has('link-bad')">
        <span v-if="has('link-bad')" class="err-text">{{ t('sc.err.link-bad') }}</span>
      </label>
      <label v-else class="field">{{ t('sc.form.place') }}<input v-model="form.place" type="text" class="input" maxlength="200"></label>
      <template v-if="form.kind !== 'PB'">
        <label class="field">{{ t('sc.form.chair') }}<input v-model="form.chair" type="text" class="input" maxlength="120"></label>
        <label class="field">{{ t('sc.form.contact') }}<input v-model="form.contact" type="text" class="input" maxlength="120"></label>
      </template>
      <label class="field">{{ t('sc.form.notes') }}<textarea v-model="form.notes" rows="3" class="input" maxlength="2000" /></label>

      <div class="actions">
        <button type="button" class="btn btn-ghost" @click="reset">{{ t('sc.form.cancel') }}</button>
        <button type="button" class="btn btn-primary" :disabled="busy" @click="save">{{ busy ? t('sc.form.saving') : t('sc.form.save') }}</button>
      </div>
    </section>
  </div>
</template>

<style scoped>
.top { display: flex; flex-wrap: wrap; align-items: center; gap: 14px; }
.grow { flex: 1 1 280px; min-width: 0; }
.wrap { display: flex; flex-wrap: wrap; gap: 20px; align-items: flex-start; margin-top: 16px; }
.list { flex: 999 1 520px; min-width: 0; display: flex; flex-direction: column; gap: 12px; }
.form { flex: 1 1 360px; min-width: 0; display: flex; flex-direction: column; gap: 12px; scroll-margin-top: 76px; }
.list-head { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.tabs.quick { flex: 0 1 auto; min-width: 0; flex-wrap: nowrap; }
.tabs.quick button { flex: 1 1 auto; padding: 0 10px; }
.tabs.quick button[aria-pressed='true'] { background: var(--surface); color: var(--ink); font-weight: 600; box-shadow: 0 1px 2px rgba(20, 24, 31, 0.1); }
.filt { flex: none; gap: 6px; padding: 0 12px; margin-left: auto; }
.badge { display: inline-flex; align-items: center; justify-content: center; min-width: 20px; height: 20px; padding: 0 6px; border-radius: 999px; background: var(--accent); color: #FFFFFF; font-size: 12px; font-weight: 700; }
.filters { display: flex; flex-direction: column; gap: 8px; padding: 12px; border: 1px solid var(--line); border-radius: 12px; background: var(--bg, transparent); }
.f-foot { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px; border-top: 1px solid var(--line-soft); padding-top: 4px; }
.pills { display: flex; flex-wrap: wrap; gap: 6px; }
.pill { min-height: 44px; padding: 0 12px; border-radius: 999px; border: 1px solid var(--line); background: var(--surface); color: var(--ink-2); font-size: 13px; font-weight: 600; display: inline-flex; align-items: center; gap: 6px; }
.pill[aria-pressed='true'] { background: var(--accent-soft); color: var(--accent-dark); border-color: #BFC0EC; }
.pill.dark[aria-pressed='true'] { background: var(--ink); color: #FFFFFF; border-color: var(--ink); }
.dot { width: 8px; height: 8px; border-radius: 50%; }
.k-all { background: #8A939E; }
.dot.k-in { background: #1A1A96; } .dot.k-ex { background: #A65015; } .dot.k-on { background: #0077B6; } .dot.k-pb { background: #5B6470; }
.day { display: flex; flex-direction: column; gap: 8px; padding-top: 6px; }
.day-h { margin: 0; font-size: 13.5px; font-weight: 700; color: var(--muted); }
.day-h.today { color: var(--accent); }
.entry { display: flex; gap: 12px; padding: 12px 14px; border-radius: 14px; border: 1px solid var(--line); border-left: 4px solid #5B6470; background: var(--surface); }
.entry.k-in { border-left-color: #1A1A96; } .entry.k-ex { border-left-color: #A65015; } .entry.k-on { border-left-color: #0077B6; } .entry.k-pb { border-left-color: var(--muted); }
.time { width: 92px; flex: none; font-size: 13.5px; font-weight: 700; line-height: 1.6; }
.body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 5px; }
.title { font-size: 14.5px; font-weight: 700; line-height: 1.6; color: var(--ink); text-decoration: none; overflow-wrap: anywhere; }
a.title { display: flex; align-items: center; min-height: 44px; }
a.title:hover { color: var(--accent); }
.sub { display: block; font-size: 12.5px; color: var(--muted); line-height: 1.6; overflow-wrap: anywhere; }
.chips { display: flex; flex-wrap: wrap; gap: 6px; }
.c-k-in { background: #EBEBFA; color: #14147A; } .c-k-ex { background: #FBEEE3; color: #8F4510; } .c-k-on { background: #E3F2FA; color: #005A8C; } .c-k-pb { background: var(--line-soft); color: var(--ink-2); }
.chip-bad { background: #FDE8E8; color: #A3121A; }
.foot { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; border-top: 1px solid var(--line-soft); padding-top: 4px; }
.by { flex: 1; font-size: 12px; color: #8A939E; }
.link { min-height: 44px; padding: 0 8px; border: 0; background: transparent; font-size: 13px; font-weight: 600; color: var(--accent); }
.link.danger { color: #A61B1B; }
.bin { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; padding: 12px 14px; border-radius: 12px; border: 1px solid var(--line); }
.bin strong { display: block; font-size: 14.5px; }
.lbl { font-size: 13px; font-weight: 600; }
.seg { align-self: stretch; }
.seg button { flex: 1 1 auto; }
.col { display: flex; flex-direction: column; gap: 8px; }
.grid2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; }
.actions { display: flex; gap: 10px; justify-content: flex-end; padding-top: 10px; border-top: 1px solid var(--line); }
@media (max-width: 760px) {
  .list-head { flex-wrap: nowrap; gap: 8px; }
  .tabs.quick { flex: 1 1 auto; }
  .tabs.quick button { padding: 0 6px; font-size: 13.5px; }
  .time { width: 72px; }
}
</style>
