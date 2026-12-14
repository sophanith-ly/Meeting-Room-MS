<script setup lang="ts">
// Dashboard card "My follow-up tasks" (issue #8, design/canvas/build/dashboard.py): my unfinished tasks,
// most urgent first, ticked done in place, plus personal tasks I add for myself.
import { collection, onSnapshot, orderBy, query, where } from 'firebase/firestore'
import { computed, onUnmounted, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { call, dayLabel, plusDays, today, type CallError } from '../../lib/booking'
import { db } from '../../lib/firebase'
import { profile } from '../../lib/session'
import { sortTasks, stateOf, taskFormErrors, type Task } from '../../lib/tasks'

const { t, te, locale } = useI18n()
const tasks = ref<Task[]>([])
let stop: (() => void) | null = null
watch(() => profile.value?.uid, (uid) => {
  stop?.()
  if (!uid) return
  stop = onSnapshot(query(collection(db, 'tasks'), where('owner', '==', uid), where('done', '==', false), orderBy('due')), (s) => {
    tasks.value = s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Task, 'id'>) }))
  }, () => (tasks.value = []))
}, { immediate: true })
onUnmounted(() => stop?.())

const list = computed(() => sortTasks(tasks.value))
const CHIP = { open: 'chip-plain', today: 'chip-warn', late: 'chip-bad', done: 'chip-ok' } as const
const errText = (r: string) => t(te('tk.err.' + r) ? 'tk.err.' + r : 'tk.err.generic')
const from = (x: Task) => (x.bookingId ? (x.srcTitle ? t('tk.from', { title: x.srcTitle }) : t('tk.fromSecret')) : t('tk.personal'))
const chipText = (x: Task) => (stateOf(x, today()) === 'open' ? dayLabel(x.due, locale.value, false) : t('tk.state.' + stateOf(x, today())))

const busy = ref('')
const msg = ref<{ ok: boolean; text: string } | null>(null)
async function tick(x: Task) {
  busy.value = x.id
  try {
    await call('setTaskDone', { id: x.id, done: true })
  } catch (e) {
    msg.value = { ok: false, text: errText((e as CallError).reason) }
  } finally {
    busy.value = ''
  }
}

const open = ref(false)
const tried = ref(false)
const form = reactive({ title: '', due: plusDays(today(), 3) })
const errors = computed(() => taskFormErrors(form))
async function add() {
  tried.value = true
  msg.value = null
  if (errors.value.length) return
  busy.value = 'add'
  try {
    await call('saveTask', { title: form.title, due: form.due })
    Object.assign(form, { title: '', due: plusDays(today(), 3) })
    tried.value = false
    open.value = false
  } catch (e) {
    msg.value = { ok: false, text: errText((e as CallError).reason) }
  } finally {
    busy.value = ''
  }
}
</script>

<template>
  <section class="card col" aria-labelledby="tk-mine">
    <div class="bar">
      <h2 id="tk-mine" class="h2 grow">{{ t('tk.mineH') }}</h2>
      <button v-if="!open" type="button" class="btn btn-ghost tiny" @click="open = true">{{ t('tk.addMine') }}</button>
    </div>
    <form v-if="open" class="form" novalidate @submit.prevent="add">
      <label class="field">{{ t('tk.form.title') }}
        <input v-model="form.title" type="text" class="input" maxlength="300" :aria-invalid="tried && errors.includes('title-missing')" />
      </label>
      <label class="field">{{ t('tk.form.due') }}<input v-model="form.due" type="date" class="input" :aria-invalid="tried && errors.includes('due-bad')" /></label>
      <span v-for="k in (tried ? errors : [])" :key="k" class="err-text">{{ t('tk.err.' + k) }}</span>
      <div class="acts">
        <button type="button" class="btn btn-ghost tiny" @click="open = false">{{ t('tk.form.cancel') }}</button>
        <button type="submit" class="btn btn-primary tiny" :disabled="busy === 'add'">{{ t('tk.form.save') }}</button>
      </div>
    </form>
    <p v-if="msg" class="banner" :class="msg.ok ? 'banner-ok' : 'banner-err'" role="status">{{ msg.text }}</p>
    <p v-if="!list.length" class="note pad">{{ t('tk.mineNone') }}</p>
    <div v-for="x in list" :key="x.id" class="item">
      <input type="checkbox" :disabled="busy === x.id" :aria-label="t('tk.markDone') + ': ' + x.title" @change="tick(x)" />
      <span class="body">
        <span class="title">{{ x.title }}</span>
        <RouterLink v-if="x.bookingId" :to="`/meetings/${x.bookingId}?tab=act`" class="sub">{{ from(x) }}</RouterLink>
        <span v-else class="sub">{{ from(x) }}</span>
      </span>
      <span class="chip" :class="CHIP[stateOf(x, today())]">{{ chipText(x) }}</span>
    </div>
  </section>
</template>

<style scoped>
.col { display: flex; flex-direction: column; gap: 6px; }
.bar { display: flex; align-items: center; gap: 10px; }
.grow { flex: 1; }
.form { display: flex; flex-direction: column; gap: 8px; padding: 10px; border: 1px solid var(--line); border-radius: 12px; }
.acts { display: flex; justify-content: flex-end; gap: 8px; }
.item { display: flex; gap: 10px; align-items: flex-start; padding: 8px 0; border-top: 1px solid var(--line-soft); min-height: 44px; }
.item input { width: 18px; height: 18px; margin-top: 4px; flex: none; accent-color: var(--accent); }
.body { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.title { font-size: 14px; font-weight: 500; line-height: 1.6; overflow-wrap: anywhere; }
.sub { font-size: 12.5px; color: var(--muted); text-decoration: none; }
a.sub:hover { color: var(--accent); }
.chip { flex: none; }
.chip-bad { background: #FDE8E8; color: #A3121A; }
</style>
