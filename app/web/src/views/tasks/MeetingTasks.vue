<script setup lang="ts">
// Meeting page, "Follow-up" tab (issue #8, design/canvas/build/meeting.py "acts"). Organisers assign tasks;
// everyone else sees only the tasks that are theirs (firestore.rules).
import { collection, onSnapshot, query, where } from 'firebase/firestore'
import { computed, onUnmounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { call, dayLabel, plusDays, today, type CallError } from '../../lib/booking'
import { db } from '../../lib/firebase'
import { profile } from '../../lib/session'
import { sortTasks, stateOf, taskFormErrors, type Task } from '../../lib/tasks'

const props = defineProps<{ bookingId: string; isOrg: boolean }>()
const { t, te, locale } = useI18n()
const me = computed(() => profile.value?.uid ?? '')

const tasks = ref<Task[]>([])
const users = ref<{ id: string; name: string }[]>([])
const stops = [
  onSnapshot(query(collection(db, 'tasks'), where('bookingId', '==', props.bookingId), where('readers', 'array-contains', me.value)), (s) => {
    tasks.value = s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Task, 'id'>) }))
  }, () => (tasks.value = [])),
]
if (props.isOrg) {
  stops.push(onSnapshot(collection(db, 'users'), (s) => {
    users.value = s.docs.filter((d) => d.get('active') !== false).map((d) => ({ id: d.id, name: String(d.get('name') ?? d.id) })).sort((a, b) => a.name.localeCompare(b.name))
  }))
}
onUnmounted(() => stops.forEach((f) => f()))

const list = computed(() => sortTasks(tasks.value))
const CHIP = { open: 'chip-plain', today: 'chip-warn', late: 'chip-bad', done: 'chip-ok' } as const
const errText = (r: string) => t(te('tk.err.' + r) ? 'tk.err.' + r : 'tk.err.generic')

// ---- form ----
const form = reactive({ id: '', title: '', owner: '', due: plusDays(today(), 7) })
const open = ref(false)
const tried = ref(false)
const busy = ref('')
const msg = ref<{ ok: boolean; text: string } | null>(null)
const errors = computed(() => [...taskFormErrors(form), ...(form.owner ? [] : ['owner-missing'])])
const has = (k: string) => tried.value && errors.value.includes(k)
function startAdd() {
  Object.assign(form, { id: '', title: '', owner: '', due: plusDays(today(), 7) })
  tried.value = false
  open.value = true
}
function startEdit(x: Task) {
  Object.assign(form, { id: x.id, title: x.title, owner: x.owner, due: x.due })
  tried.value = false
  open.value = true
}
async function save() {
  tried.value = true
  msg.value = null
  if (errors.value.length) return
  busy.value = 'save'
  try {
    await call('saveTask', { id: form.id || undefined, title: form.title, owner: form.owner, due: form.due, bookingId: props.bookingId })
    msg.value = { ok: true, text: t('tk.saved', { title: form.title.trim() }) }
    open.value = false
  } catch (e) {
    msg.value = { ok: false, text: errText((e as CallError).reason) }
  } finally {
    busy.value = ''
  }
}
async function tick(x: Task) {
  busy.value = x.id
  try {
    await call('setTaskDone', { id: x.id, done: !x.done })
  } catch (e) {
    msg.value = { ok: false, text: errText((e as CallError).reason) }
  } finally {
    busy.value = ''
  }
}
const armed = ref('')
async function remove(x: Task) {
  if (armed.value !== x.id) { armed.value = x.id; return }
  armed.value = ''
  try {
    await call('deleteTask', { id: x.id })
    msg.value = { ok: true, text: t('tk.deleted', { title: x.title }) }
  } catch (e) {
    msg.value = { ok: false, text: errText((e as CallError).reason) }
  }
}
const mayEdit = (x: Task) => props.isOrg || x.createdBy === me.value || !!profile.value?.admin
</script>

<template>
  <section class="card col">
    <div class="bar">
      <h2 class="h2 grow">{{ t('tk.h') }}</h2>
      <button v-if="isOrg && !open" type="button" class="btn btn-primary" @click="startAdd">{{ t('tk.add') }}</button>
    </div>
    <p class="note">{{ isOrg ? t('tk.note') : t('tk.mineOnly') }}</p>
    <p v-if="msg" class="banner" :class="msg.ok ? 'banner-ok' : 'banner-err'" role="status">{{ msg.text }}</p>

    <form v-if="open" class="form" novalidate @submit.prevent="save">
      <label class="field wide">{{ t('tk.form.title') }}
        <input v-model="form.title" type="text" class="input" maxlength="300" :aria-invalid="has('title-missing')" />
        <span v-if="has('title-missing')" class="err-text">{{ t('tk.err.title-missing') }}</span>
      </label>
      <label class="field">{{ t('tk.form.owner') }}
        <select v-model="form.owner" class="input" :aria-invalid="has('owner-missing')">
          <option value="" disabled>{{ t('tk.form.pick') }}</option>
          <option v-for="u in users" :key="u.id" :value="u.id">{{ u.name }}</option>
        </select>
        <span v-if="has('owner-missing')" class="err-text">{{ t('tk.err.owner-missing') }}</span>
      </label>
      <label class="field">{{ t('tk.form.due') }}
        <input v-model="form.due" type="date" class="input" :aria-invalid="has('due-bad')" />
        <span v-if="has('due-bad')" class="err-text">{{ t('tk.err.due-bad') }}</span>
      </label>
      <div class="acts wide">
        <button type="button" class="btn btn-ghost" @click="open = false">{{ t('tk.form.cancel') }}</button>
        <button type="submit" class="btn btn-primary" :disabled="busy === 'save'">{{ busy === 'save' ? t('tk.form.saving') : t('tk.form.save') }}</button>
      </div>
    </form>

    <p v-if="!list.length" class="note pad">{{ t('tk.none') }}</p>
    <div v-else class="grid head" aria-hidden="true"><span>{{ t('tk.cTask') }}</span><span>{{ t('tk.cOwner') }}</span><span>{{ t('tk.cDue') }}</span><span>{{ t('tk.cState') }}</span></div>
    <div v-for="x in list" :key="x.id" class="grid row">
      <label class="task">
        <input type="checkbox" :checked="x.done" :disabled="busy === x.id || !(x.owner === me || mayEdit(x))" :aria-label="x.done ? t('tk.reopen') : t('tk.markDone')" @change="tick(x)" />
        <span :class="{ struck: x.done }">{{ x.title }}</span>
      </label>
      <span class="sub">{{ x.ownerName }}</span>
      <span>{{ dayLabel(x.due, locale, false) }}</span>
      <span class="st">
        <span class="chip" :class="CHIP[stateOf(x, today())]">{{ t('tk.state.' + stateOf(x, today())) }}</span>
        <template v-if="mayEdit(x)">
          <button type="button" class="link" @click="startEdit(x)">{{ t('tk.edit') }}</button>
          <button type="button" class="link danger" @click="remove(x)" @blur="armed = ''">{{ armed === x.id ? t('tk.delYes') : t('tk.del') }}</button>
        </template>
      </span>
    </div>
  </section>
</template>

<style scoped>
.col { display: flex; flex-direction: column; gap: 10px; }
.bar { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.grow { flex: 1; }
.form { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; padding: 12px; border: 1px solid var(--line); border-radius: 12px; }
.wide { grid-column: 1 / -1; }
.acts { display: flex; justify-content: flex-end; gap: 10px; }
.grid { display: grid; grid-template-columns: minmax(0, 1fr) 180px 120px 220px; gap: 12px; align-items: center; }
.head { font-size: 12px; font-weight: 600; color: var(--muted); }
.row { padding: 8px 0; border-top: 1px solid var(--line-soft); font-size: 14px; }
.task { display: flex; gap: 10px; align-items: flex-start; min-height: 44px; font-weight: 600; line-height: 1.6; }
.task input { width: 18px; height: 18px; margin-top: 4px; flex: none; accent-color: var(--accent); }
.struck { text-decoration: line-through; color: var(--muted); }
.sub { color: var(--ink-2); }
.st { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; }
.chip-bad { background: #FDE8E8; color: #A3121A; }
.link { min-height: 44px; padding: 0 6px; border: 0; background: transparent; font-size: 13px; font-weight: 600; color: var(--accent); }
.link.danger { color: #A61B1B; }
@media (max-width: 760px) {
  .grid { grid-template-columns: 1fr; gap: 4px; }
  .head { display: none; }
}
</style>
