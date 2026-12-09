<script setup lang="ts">
// Admin: room problems (issue #11, design/canvas/build/rooms.py "issues" tab). Send to the maintenance team by Telegram,
// block the room (dates are set on the Room blocks tab), or mark fixed so the reporter is told.
import { collection, doc, limit, onSnapshot, orderBy, query, setDoc } from 'firebase/firestore'
import { getDownloadURL, ref as sref } from 'firebase/storage'
import { computed, onUnmounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { call, dayLabel, dayOf, hmOf, type CallError } from '../../lib/booking'
import { db, storage } from '../../lib/firebase'
import { num } from '../../lib/holidays'
import { actionsFor, maintChatOk, sortIssues, type Issue } from '../../lib/issues'

const { t, te, locale } = useI18n()
const router = useRouter()
const issues = ref<Issue[]>([])
const chat = ref('')
const chatSaved = ref('')
const stops = [
  onSnapshot(query(collection(db, 'roomIssues'), orderBy('at', 'desc'), limit(200)), (s) => (issues.value = s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Issue, 'id'>) })))),
  onSnapshot(doc(db, 'settings/maintenance'), (s) => (chat.value = chatSaved.value = String(s.get('telegramChatId') ?? ''))),
]
onUnmounted(() => stops.forEach((f) => f()))

const showFixed = ref(false)
const list = computed(() => sortIssues(issues.value).filter((i) => showFixed.value || i.state !== 'fixed'))
const open = computed(() => issues.value.filter((i) => i.state !== 'fixed').length)
const busy = ref('')
const msg = ref<{ ok: boolean; text: string } | null>(null)
const errText = (r: string) => t(te('ri.err.' + r) ? 'ri.err.' + r : 'ri.err.generic')
const when = (ms: number) => `${dayLabel(dayOf(ms), locale.value, false)} ${hmOf(ms)}`
const CHIP: Record<string, string> = { new: 'chip-warn', sent: 'chip-plain', blocked: 'chip-off', fixed: 'chip-ok' }

async function act(i: Issue, action: 'sent' | 'blocked' | 'fixed') {
  busy.value = i.id + action
  msg.value = null
  try {
    await call('updateIssue', { id: i.id, action })
    msg.value = { ok: true, text: t('ri.done.' + action) }
    if (action === 'blocked') router.push({ path: '/rooms', query: { tab: 'blocks', room: i.roomId, reason: t('ri.kind.' + i.kind) + (i.note ? ' · ' + i.note : '') } })
  } catch (e) {
    msg.value = { ok: false, text: errText((e as CallError).reason) }
  } finally {
    busy.value = ''
  }
}

const photos = ref<Record<string, string>>({})
async function viewPhoto(i: Issue) {
  if (!i.photo) return
  try {
    photos.value = { ...photos.value, [i.id]: photos.value[i.id] ?? (await getDownloadURL(sref(storage, i.photo))) }
    window.open(photos.value[i.id], '_blank', 'noopener')
  } catch {
    msg.value = { ok: false, text: errText('generic') }
  }
}

const chatBad = computed(() => !!chat.value.trim() && !maintChatOk(chat.value))
const chatMsg = ref('')
async function saveChat() {
  chatMsg.value = ''
  if (chatBad.value) return
  try {
    await setDoc(doc(db, 'settings/maintenance'), { telegramChatId: chat.value.trim() })
    chatMsg.value = t('ri.maintSaved')
  } catch {
    chatMsg.value = errText('generic')
  }
}
</script>

<template>
  <section class="card col" aria-labelledby="ri-admin">
    <div class="head">
      <h2 id="ri-admin" class="h2 grow">{{ t('ri.adminH') }}</h2>
      <span v-if="open" class="chip chip-warn">{{ t('ri.open', { n: num(open, locale) }) }}</span>
      <label class="check"><input v-model="showFixed" type="checkbox" /> {{ t('ri.showFixed') }}</label>
    </div>
    <p class="note">{{ t('ri.adminNote') }}</p>
    <p v-if="msg" class="banner" :class="msg.ok ? 'banner-ok' : 'banner-err'" role="status">{{ msg.text }}</p>
    <p v-if="!list.length" class="note">{{ t('ri.none') }}</p>
    <div v-for="i in list" :key="i.id" class="row">
      <span class="body">
        <strong>{{ i.roomName }} · {{ t('ri.kind.' + i.kind) }}</strong>
        <span v-if="i.note" class="sub">{{ i.note }}</span>
        <span class="sub">{{ t('ri.by', { name: i.byName, when: when(i.at) }) }}</span>
      </span>
      <span class="chip" :class="CHIP[i.state]">{{ t('ri.state.' + i.state) }}</span>
      <button v-if="i.photo" type="button" class="btn btn-ghost" @click="viewPhoto(i)">{{ t('ri.viewPhoto') }}</button>
      <button v-if="actionsFor(i.state).send" type="button" class="btn btn-primary" :disabled="!!busy" @click="act(i, 'sent')">{{ t('ri.sendMaint') }}</button>
      <button v-if="actionsFor(i.state).fix" type="button" class="btn btn-ghost" :disabled="!!busy" @click="act(i, 'fixed')">{{ t('ri.markFixed') }}</button>
      <button v-if="actionsFor(i.state).block" type="button" class="btn btn-ghost" :disabled="!!busy" @click="act(i, 'blocked')">{{ t('ri.blockRoom') }}</button>
    </div>
  </section>

  <section class="card col maint" aria-labelledby="ri-maint">
    <h2 id="ri-maint" class="h2">{{ t('ri.maintH') }}</h2>
    <p class="note">{{ t('ri.maintNote', { at: '@' }) }}</p>
    <form class="chat" novalidate @submit.prevent="saveChat">
      <input v-model="chat" type="text" class="input" maxlength="40" inputmode="text" placeholder="-1001234567890" :aria-invalid="chatBad" :aria-label="t('ri.maintH')" />
      <button type="submit" class="btn btn-primary" :disabled="chatBad || chat.trim() === chatSaved">{{ t('ri.maintSave') }}</button>
    </form>
    <span v-if="chatBad" class="err-text">{{ t('ri.maintBad', { at: '@' }) }}</span>
    <span v-else-if="chatMsg" class="note" role="status">{{ chatMsg }}</span>
  </section>
</template>

<style scoped>
.col { display: flex; flex-direction: column; gap: 8px; }
.maint { margin-top: 20px; }
.head { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.grow { flex: 1; }
.check { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; font-size: 13px; }
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; padding: 12px 0; border-top: 1px solid var(--line); }
.body { flex: 1 1 300px; min-width: 0; display: flex; flex-direction: column; }
.body strong { font-size: 14.5px; }
.sub { font-size: 12.5px; color: var(--muted); line-height: 1.6; overflow-wrap: anywhere; }
.chat { display: flex; flex-wrap: wrap; gap: 8px; }
.chat .input { flex: 1 1 220px; }
</style>
