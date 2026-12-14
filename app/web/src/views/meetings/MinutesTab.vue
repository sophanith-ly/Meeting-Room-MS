<script setup lang="ts">
// Meeting page, "Minutes" tab (issue #6, design/canvas/build/meeting.py "tMin" and m_notes.py).
// The minute-taker writes from the agenda → sends to the chair → the chair approves and shares with the people they
// tick, or asks for changes. Shared versions are locked; changing them starts the next version.
import { collection, doc, onSnapshot, query, where } from 'firebase/firestore'
import { computed, onUnmounted, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { call, dayLabel, dayOf, hmOf, type CallError } from '../../lib/booking'
import { db } from '../../lib/firebase'
import { num } from '../../lib/holidays'
import type { MinutesItem, MinutesVersion, MinutesWork } from '../../lib/minutes'
import { profile } from '../../lib/session'

const props = defineProps<{ bookingId: string; canWrite: boolean; started: boolean }>()
const { t, te, locale } = useI18n()
const me = computed(() => profile.value?.uid ?? '')
const n = (v: number) => num(v, locale.value)
const errText = (e: unknown) => {
  const r = (e as CallError).reason
  return te('mt.mn.err.' + r) ? t('mt.mn.err.' + r) : t('mt.mn.err.generic')
}

const work = ref<MinutesWork | null>(null)
const versions = ref<MinutesVersion[]>([])
const staff = ref<{ id: string; name: string }[]>([])
// Before the minutes exist (or for someone not writing them) the rules refuse the read, which ends the listener;
// listen again once they are started.
let stopWork: (() => void) | null = null
function listenWork() {
  stopWork?.()
  stopWork = onSnapshot(doc(db, 'minutes', props.bookingId), (s) => (work.value = s.exists() ? (s.data() as MinutesWork) : null), () => (work.value = null))
}
listenWork()
const stops = [
  () => stopWork?.(),
  onSnapshot(query(collection(db, 'minutes', props.bookingId, 'versions'), where('readers', 'array-contains', me.value)), (s) => {
    versions.value = s.docs.map((d) => d.data() as MinutesVersion).sort((a, b) => b.v - a.v)
  }, () => (versions.value = [])),
]
onUnmounted(() => stops.forEach((f) => f()))

const isWriter = computed(() => !!work.value?.writers.includes(me.value))
const isApprover = computed(() => !!work.value?.approvers.includes(me.value))
const state = computed(() => work.value?.state ?? null)
// The shared version on show: the latest, or the one picked.
const pickV = ref<number | null>(null)
const shown = computed(() => versions.value.find((v) => v.v === pickV.value) ?? versions.value[0] ?? null)
const STEP = { draft: 0, review: 1, shared: 2 } as const
const steps = computed(() => {
  const at = state.value ? STEP[state.value] : -1
  return (['draft', 'review', 'shared'] as const).map((k, i) => ({ k, cls: i < at || (at === 2 && i === 2) ? 'done' : i === at ? 'now' : '' }))
})

// ---- The minute-taker's draft.
const draft = reactive<{ items: MinutesItem[]; present: string[]; closedAt: string }>({ items: [], present: [], closedAt: '' })
const dirty = ref(false)
watch(work, (w) => {
  if (!w || dirty.value) return
  draft.items = w.items.map((i) => ({ ...i }))
  draft.present = [...w.present]
  draft.closedAt = w.closedAt
}, { immediate: true })
const touch = () => (dirty.value = true)
const editing = computed(() => isWriter.value && state.value === 'draft')
function addItem() { draft.items.push({ topic: '', body: '', decision: '' }); touch() }
function dropItem(i: number) { draft.items.splice(i, 1); touch() }
function togglePresent(uid: string) {
  draft.present = draft.present.includes(uid) ? draft.present.filter((u) => u !== uid) : [...draft.present, uid]
  touch()
}

const busy = ref('')
const msg = ref<{ ok: boolean; text: string } | null>(null)
async function run(kind: string, f: () => Promise<unknown>, done: string) {
  busy.value = kind
  msg.value = null
  try {
    await f()
    msg.value = { ok: true, text: done }
    return true
  } catch (e) {
    msg.value = { ok: false, text: errText(e) }
    return false
  } finally {
    busy.value = ''
  }
}
async function start() {
  if (await run('start', () => call('saveMinutes', { id: props.bookingId }), t('mt.mn.started'))) listenWork()
}
async function save() {
  if (await run('save', () => call('saveMinutes', { id: props.bookingId, ...draft }), t('mt.mn.saved'))) dirty.value = false
}
async function submit() {
  if (dirty.value && !(await run('save', () => call('saveMinutes', { id: props.bookingId, ...draft }), ''))) return
  dirty.value = false
  await run('submit', () => call('submitMinutes', { id: props.bookingId }), t('mt.mn.submitted'))
}
const newVersion = () => run('start', () => call('saveMinutes', { id: props.bookingId }), t('mt.mn.newStarted', { n: n((work.value?.version ?? 0) + 1) }))

// ---- The chair: recipients (people present are ticked already) and the answer.
const recipients = ref<string[]>([])
const extra = ref('')
const note = ref('')
watch(() => [state.value, work.value?.version], () => {
  const w = work.value
  if (w?.state === 'review') recipients.value = [...new Set(w.present)]
}, { immediate: true })
const isSharer = computed(() => !!shown.value?.sharers?.includes(me.value))
watch([isApprover, isSharer], ([a, b]) => {
  if (!(a || b) || staff.value.length) return
  stops.push(onSnapshot(collection(db, 'users'), (s) => {
    staff.value = s.docs.filter((d) => d.get('active') !== false).map((d) => ({ id: d.id, name: String(d.get('name') ?? d.id) })).sort((a, b) => a.name.localeCompare(b.name))
  }))
}, { immediate: true })
const others = computed(() => {
  const on = new Set((work.value?.people ?? []).map((p) => p.uid))
  return recipients.value.filter((u) => !on.has(u)).map((u) => ({ uid: u, name: staff.value.find((s) => s.id === u)?.name ?? u }))
})
const toggleRec = (uid: string) => (recipients.value = recipients.value.includes(uid) ? recipients.value.filter((u) => u !== uid) : [...recipients.value, uid])
function addExtra() {
  if (extra.value && !recipients.value.includes(extra.value)) recipients.value = [...recipients.value, extra.value]
  extra.value = ''
}
const approve = () => run('approve', () => call('reviewMinutes', { id: props.bookingId, approve: true, recipients: recipients.value }),
  recipients.value.length ? t('mt.mn.shared', { n: n(recipients.value.length) }) : t('mt.mn.approvedOnly'))

// ---- Sharing a locked version with more people: the chair, or Administration & Finance unless confidential.
const more = ref<string[]>([])
const moreExtra = ref('')
watch(() => shown.value && `${shown.value.v}:${shown.value.shared}`, () => {
  const v = shown.value
  more.value = v && !v.shared ? v.attendees.filter((a) => a.present && !v.recipients.includes(a.uid)).map((a) => a.uid) : []
}, { immediate: true })
const toggleMore = (uid: string) => (more.value = more.value.includes(uid) ? more.value.filter((u) => u !== uid) : [...more.value, uid])
function addMore() {
  if (moreExtra.value && !more.value.includes(moreExtra.value)) more.value = [...more.value, moreExtra.value]
  moreExtra.value = ''
}
const moreOthers = computed(() => {
  const on = new Set(shown.value?.attendees.map((a) => a.uid) ?? [])
  return more.value.filter((u) => !on.has(u)).map((u) => ({ uid: u, name: staff.value.find((s) => s.id === u)?.name ?? u }))
})
async function shareMore() {
  const v = shown.value
  if (!v) return
  const k = more.value.length
  if (await run('share', () => call('shareMinutes', { id: props.bookingId, v: v.v, recipients: more.value }), t('mt.mn.sharedMore', { n: n(k) }))) more.value = []
}
async function askChanges() {
  if (!note.value.trim()) { msg.value = { ok: false, text: t('mt.mn.err.note-missing') }; return }
  if (await run('changes', () => call('reviewMinutes', { id: props.bookingId, approve: false, note: note.value }), t('mt.mn.changesSent'))) note.value = ''
}

// ---- Shared versions.
const when = (ms: number | { toMillis(): number } | null | undefined) => {
  const v = typeof ms === 'number' ? ms : ms?.toMillis?.() ?? 0
  return v ? `${dayLabel(dayOf(v), locale.value, false)} ${hmOf(v)}` : ''
}
const roleName = (r: string) => (r === 'walkin' ? t('mt.mn.walkin') : te('mt.roles.' + r) ? t('mt.roles.' + r) : r)
// Word download (issue #28): the docx library is loaded only when asked for.
async function downloadWord(v: MinutesVersion) {
  const { minutesDocx, docxName } = await import('../../lib/minutesDocx')
  const url = URL.createObjectURL(await minutesDocx(v))
  const a = document.createElement('a')
  a.href = url
  a.download = docxName(v)
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}
const wordBusy = ref(false)
async function word(v: MinutesVersion) {
  wordBusy.value = true
  try { await downloadWord(v) } catch { msg.value = { ok: false, text: t('mt.mn.err.generic') } } finally { wordBusy.value = false }
}
const presentOf = (v: MinutesVersion) => v.attendees.filter((a) => a.present)
const absentOf = (v: MinutesVersion) => v.attendees.filter((a) => !a.present)
const workPresent = computed(() => (work.value?.people ?? []).filter((p) => work.value!.present.includes(p.uid)))
</script>

<template>
  <div class="col">
    <p v-if="msg" class="banner" :class="msg.ok ? 'banner-ok' : 'banner-err'" role="status">{{ msg.text }}</p>

    <!-- Nothing yet. -->
    <section v-if="!work && !versions.length" class="card col">
      <h2 class="h2">{{ t('mt.mn.h') }}</h2>
      <template v-if="canWrite">
        <p class="note">{{ started ? t('mt.mn.startNote') : t('mt.mn.notYet') }}</p>
        <div><button type="button" class="btn btn-primary" :disabled="!started || busy === 'start'" @click="start">{{ t('mt.mn.start') }}</button></div>
      </template>
      <p v-else class="note">{{ t('mt.mn.none') }}</p>
    </section>

    <!-- The working copy: writers and approvers. -->
    <template v-if="work && state !== 'shared'">
      <ol class="steps" :aria-label="t('mt.mn.flow')">
        <li v-for="(s, i) in steps" :key="s.k" :class="s.cls"><strong>{{ n(i + 1) }}. {{ t('mt.mn.st.' + s.k) }}</strong><span>{{ t('mt.mn.who.' + s.k) }}</span></li>
      </ol>

      <section class="card col">
        <div class="bar">
          <h2 class="h2 grow">{{ t('mt.mn.h') }} · {{ t('mt.mn.v', { n: n(work.version) }) }}</h2>
          <span class="chip" :class="state === 'review' ? 'chip-warn' : 'chip-plain'">{{ t('mt.mn.st.' + state) }}</span>
        </div>
        <p v-if="work.note && state === 'draft'" class="banner banner-warn"><strong>{{ t('mt.mn.noteFrom', { who: work.noteBy ?? '' }) }}</strong> {{ work.note }}</p>

        <!-- Writing. -->
        <template v-if="editing">
          <p class="note">{{ t('mt.mn.writeNote') }}</p>
          <article v-for="(it, i) in draft.items" :key="i" class="item">
            <div class="bar">
              <span class="num" aria-hidden="true">{{ n(i + 1) }}</span>
              <label class="field grow"><span class="sr">{{ t('mt.mn.topic') }}</span>
                <input v-model="it.topic" type="text" class="input" maxlength="200" :placeholder="t('mt.mn.topic')" :aria-invalid="!it.topic" @input="touch" />
              </label>
              <button type="button" class="btn btn-ghost sm" :aria-label="t('mt.mn.drop', { n: n(i + 1) })" @click="dropItem(i)"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg></button>
            </div>
            <label class="field">{{ t('mt.mn.body') }}<textarea v-model="it.body" class="input area" rows="4" maxlength="5000" @input="touch" /></label>
            <label class="field">{{ t('mt.mn.decision') }}<textarea v-model="it.decision" class="input area dec" rows="2" maxlength="2000" @input="touch" /></label>
          </article>
          <div><button type="button" class="btn btn-ghost" @click="addItem">{{ t('mt.mn.add') }}</button></div>

          <fieldset class="box">
            <legend class="lbl">{{ t('mt.mn.present', { n: n(draft.present.length) }) }}</legend>
            <p class="note">{{ t('mt.mn.presentNote') }}</p>
            <label v-for="p in work.people" :key="p.uid" class="check">
              <input type="checkbox" :checked="draft.present.includes(p.uid)" @change="togglePresent(p.uid)" />
              <span>{{ p.name }} <span class="sub">· {{ roleName(p.role) }}</span></span>
            </label>
          </fieldset>

          <label class="field narrow">{{ t('mt.mn.closedAt') }}<input v-model="draft.closedAt" type="time" class="input" @input="touch" /></label>

          <div class="acts">
            <button type="button" class="btn btn-ghost" :disabled="!!busy" @click="save">{{ busy === 'save' ? t('mt.mn.saving') : t('mt.mn.save') }}</button>
            <button type="button" class="btn btn-primary" :disabled="!!busy" @click="submit">{{ busy === 'submit' ? t('mt.mn.sending') : t('mt.mn.submit') }}</button>
          </div>
        </template>

        <!-- Read-only while with the chair (or a draft someone else is writing). -->
        <template v-else>
          <p class="note">{{ state === 'review' ? t('mt.mn.withChair', { who: work.submittedByName ?? '' }) : t('mt.mn.beingWritten') }}</p>
          <article v-for="(it, i) in work.items" :key="i" class="item ro">
            <h3 class="h3">{{ n(i + 1) }}. {{ it.topic }}</h3>
            <p v-if="it.body" class="body">{{ it.body }}</p>
            <p v-if="it.decision" class="dec-ro"><strong>{{ t('mt.mn.decisionL') }}</strong> {{ it.decision }}</p>
          </article>
          <p class="note">{{ t('mt.mn.presentList') }} {{ workPresent.map((p) => p.name).join(', ') || '—' }} · {{ t('mt.mn.closedAt') }} {{ work.closedAt || '—' }}</p>
        </template>
      </section>

      <!-- The chair answers. -->
      <section v-if="isApprover && state === 'review'" class="card col">
        <h2 class="h2">{{ t('mt.mn.recH') }}</h2>
        <p class="note">{{ t('mt.mn.recNote') }}</p>
        <label v-for="p in work.people" :key="p.uid" class="check">
          <input type="checkbox" :checked="recipients.includes(p.uid)" @change="toggleRec(p.uid)" />
          <span>{{ p.name }} <span class="sub">· {{ roleName(p.role) }}{{ work.present.includes(p.uid) ? ' · ' + t('mt.mn.wasPresent') : '' }}</span></span>
        </label>
        <label v-for="p in others" :key="p.uid" class="check">
          <input type="checkbox" checked @change="toggleRec(p.uid)" /><span>{{ p.name }}</span>
        </label>
        <div class="bar">
          <label class="field grow">{{ t('mt.mn.addRec') }}
            <select v-model="extra" class="input" @change="addExtra">
              <option value="">{{ t('mt.mn.pick') }}</option>
              <option v-for="s in staff.filter((x) => !recipients.includes(x.id))" :key="s.id" :value="s.id">{{ s.name }}</option>
            </select>
          </label>
        </div>
        <label class="field">{{ t('mt.mn.changesL') }}<textarea v-model="note" class="input area" rows="2" maxlength="2000" /></label>
        <div class="acts">
          <button type="button" class="btn btn-ghost" :disabled="!!busy" @click="askChanges">{{ busy === 'changes' ? t('mt.mn.sending') : t('mt.mn.askChanges') }}</button>
          <button type="button" class="btn btn-primary" :disabled="!!busy" @click="approve">{{ busy === 'approve' ? t('mt.mn.sending') : recipients.length ? t('mt.mn.approve', { n: n(recipients.length) }) : t('mt.mn.approveOnly') }}</button>
        </div>
      </section>
    </template>

    <!-- Shared, locked versions: their recipients, writers and approvers. -->
    <section v-if="shown" class="card col">
      <div class="bar">
        <h2 class="h2 grow">{{ t('mt.mn.h') }}</h2>
        <select v-if="versions.length > 1" v-model="pickV" class="input auto" :aria-label="t('mt.mn.versions')">
          <option :value="null">{{ t('mt.mn.latest') }}</option>
          <option v-for="v in versions" :key="v.v" :value="v.v">{{ t('mt.mn.v', { n: n(v.v) }) }} · {{ when(v.approvedAt) }}</option>
        </select>
        <RouterLink :to="`/meetings/${bookingId}/minutes/${shown.v}`" class="btn btn-ghost">{{ t('mt.mn.print') }}</RouterLink>
        <RouterLink :to="`/meetings/${bookingId}/minutes/${shown.v}/report`" class="btn btn-ghost">{{ t('mt.rp.open') }}</RouterLink>
        <button type="button" class="btn btn-ghost" :disabled="wordBusy" @click="word(shown)">{{ t('mt.mn.word') }}</button>
        <button v-if="isWriter && state === 'shared'" type="button" class="btn btn-ghost" :disabled="!!busy" @click="newVersion">{{ t('mt.mn.edit') }}</button>
      </div>
      <p class="chip chip-ok self"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>{{ t('mt.mn.locked', { n: n(shown.v), who: shown.approvedByName, when: when(shown.approvedAt) }) }}</p>
      <p v-if="shown.shared === false" class="banner banner-warn">{{ t('mt.mn.waitPick') }}</p>
      <p v-else-if="isSharer" class="note">{{ t('mt.mn.sharedWith', { n: n(shown.recipients.length) }) }}</p>
      <div v-if="isSharer" class="box">
        <span class="lbl">{{ shown.shared === false ? t('mt.mn.pickH') : t('mt.mn.moreH') }}</span>
        <p class="note">{{ shown.secret ? t('mt.mn.pickSecret') : t('mt.mn.pickNote') }}</p>
        <label v-for="a in shown.attendees.filter((x) => !shown!.recipients.includes(x.uid))" :key="a.uid" class="check">
          <input type="checkbox" :checked="more.includes(a.uid)" @change="toggleMore(a.uid)" />
          <span>{{ a.name }} <span class="sub">· {{ roleName(a.role) }}{{ a.present ? ' · ' + t('mt.mn.wasPresent') : '' }}</span></span>
        </label>
        <label v-for="p in moreOthers" :key="p.uid" class="check"><input type="checkbox" checked @change="toggleMore(p.uid)" /><span>{{ p.name }}</span></label>
        <label class="field">{{ t('mt.mn.addRec') }}
          <select v-model="moreExtra" class="input" @change="addMore">
            <option value="">{{ t('mt.mn.pick') }}</option>
            <option v-for="s in staff.filter((x) => !more.includes(x.id) && !shown!.recipients.includes(x.id))" :key="s.id" :value="s.id">{{ s.name }}</option>
          </select>
        </label>
        <div class="acts"><button type="button" class="btn btn-primary" :disabled="!!busy || !more.length" @click="shareMore">{{ busy === 'share' ? t('mt.mn.sending') : t('mt.mn.shareBtn', { n: n(more.length) }) }}</button></div>
      </div>
      <p class="note">{{ t('mt.mn.meta', { who: shown.writtenBy || '—', closed: shown.closedAt || '—', p: n(presentOf(shown).length), a: n(absentOf(shown).length) }) }}</p>
      <article v-for="(it, i) in shown.items" :key="i" class="item ro">
        <h3 class="h3">{{ n(i + 1) }}. {{ it.topic }}</h3>
        <p v-if="it.body" class="body">{{ it.body }}</p>
        <p v-if="it.decision" class="dec-ro"><strong>{{ t('mt.mn.decisionL') }}</strong> {{ it.decision }}</p>
      </article>
      <div class="item ro">
        <h3 class="h3">{{ t('mt.mn.attH') }}</h3>
        <p class="body">{{ t('mt.mn.presentList') }} {{ presentOf(shown).map((a) => a.name).join(', ') || '—' }}</p>
        <p v-if="absentOf(shown).length" class="body">{{ t('mt.mn.absentList') }} {{ absentOf(shown).map((a) => a.name).join(', ') }}</p>
        <p v-if="shown.guests.length" class="body">{{ t('mt.mn.guestList') }} {{ shown.guests.map((g) => `${g.name} (${g.org})`).join(', ') }}</p>
      </div>
      <div v-if="shown.tasks.length" class="item ro">
        <h3 class="h3">{{ t('mt.mn.tasksH') }}</h3>
        <ul class="tasks"><li v-for="(x, i) in shown.tasks" :key="i">{{ x.title }} <span class="sub">· {{ x.owner }} · {{ dayLabel(x.due, locale, false) }}</span></li></ul>
      </div>
    </section>
  </div>
</template>

<style scoped>
.col { display: flex; flex-direction: column; gap: 14px; }
.bar { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.grow { flex: 1 1 200px; min-width: 0; }
.steps { margin: 0; padding: 0; list-style: none; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.steps li { padding: 10px 12px; border-radius: 12px; background: var(--surface); border: 1px solid var(--line); color: var(--muted); font-size: 13px; line-height: 1.6; display: flex; flex-direction: column; }
.steps li strong { font-size: 14px; }
.steps li.now { background: var(--accent-soft); border-color: #BFC0EC; color: var(--accent-dark); }
.steps li.done { background: #EAF3E5; border-color: #CFE3C4; color: #2F5E1D; }
.item { display: flex; flex-direction: column; gap: 8px; padding-top: 12px; border-top: 1px solid var(--line-soft); }
.num { width: 28px; height: 28px; flex: none; border-radius: 50%; background: var(--accent-soft); color: var(--accent-dark); font-weight: 700; display: flex; align-items: center; justify-content: center; font-size: 13px; }
.area { min-height: 0; padding: 10px 12px; line-height: 1.7; resize: vertical; }
.dec { background: #F4F9F1; }
.h3 { margin: 0; font-size: 15px; font-weight: 700; }
.body { margin: 0; font-size: 14px; line-height: 1.75; color: var(--ink-2); white-space: pre-wrap; }
.dec-ro { margin: 0; padding: 8px 12px; border-radius: 10px; background: #EAF3E5; color: #2F5E1D; font-size: 13.5px; line-height: 1.7; white-space: pre-wrap; }
.box { margin: 0; border: 1px solid var(--line); border-radius: 12px; padding: 10px 14px; display: flex; flex-direction: column; gap: 2px; }
.lbl { font-size: 13.5px; font-weight: 700; padding: 0 4px; }
.check { display: flex; gap: 10px; align-items: center; min-height: 44px; font-size: 14px; border-top: 1px solid var(--line-soft); }
.check input { width: 20px; height: 20px; accent-color: var(--accent); flex: none; }
.sub { color: var(--muted); font-size: 12.5px; }
.narrow { max-width: 200px; }
.auto { width: auto; }
.self { align-self: flex-start; margin: 0; white-space: normal; }
.acts { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 10px; padding-top: 12px; border-top: 1px solid var(--line); }
.sm { min-height: 44px; min-width: 44px; padding: 0 12px; }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
.tasks { margin: 0; padding-left: 20px; font-size: 14px; line-height: 1.8; }
@media (max-width: 760px) {
  .steps { grid-template-columns: 1fr; }
}
</style>
