<script setup lang="ts">
// Meeting page, "Files" tab (issue #7, design/canvas/build/meeting.py "files"). People on the meeting upload;
// ordinary files are downloaded, confidential ones are only viewed in the app with a watermark (FileViewer).
import { collection, doc, onSnapshot } from 'firebase/firestore'
import { getDownloadURL, ref as sref, uploadBytes } from 'firebase/storage'
import { computed, onUnmounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { call, dayLabel, dayOf, type CallError } from '../../lib/booking'
import { ACCEPT, badgeOf, extOf, objectName, pickErrors, sizeLabel, sortFiles, TYPES, type MeetingFile } from '../../lib/files'
import { db, storage } from '../../lib/firebase'
import { profile } from '../../lib/session'
import FileViewer from './FileViewer.vue'

const props = defineProps<{ bookingId: string; secretMeeting: boolean; locked: boolean; organisers: string[]; topics: string[] }>()
const { t, te, locale } = useI18n()
const me = computed(() => profile.value?.uid ?? '')

const files = ref<MeetingFile[]>([])
const stop = onSnapshot(collection(db, 'bookingDetails', props.bookingId, 'files'), (s) => {
  files.value = s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MeetingFile, 'id'>) }))
}, () => (files.value = []))
onUnmounted(stop)
const list = computed(() => sortFiles(files.value))

const when = (ms: number) => dayLabel(dayOf(ms), locale.value, false)
const errText = (r: string) => t(te('fl.err.' + r) ? 'fl.err.' + r : 'fl.err.generic')
const msg = ref<{ ok: boolean; text: string } | null>(null)
const busy = ref('')

// ---- upload (new file or new version) ----
const secret = ref(false)
const item = ref('')
const input = ref<HTMLInputElement | null>(null)
const target = ref<MeetingFile | null>(null)
function pick(f: MeetingFile | null) {
  target.value = f
  msg.value = null
  input.value!.value = ''
  input.value!.click()
}
async function picked(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  const tgt = target.value
  const isSecret = tgt ? tgt.secret : secret.value || props.secretMeeting
  const errs = pickErrors(file, isSecret)
  if (tgt && extOf(file.name) !== tgt.ext) errs.push('type-changed')
  if (errs.length) { msg.value = { ok: false, text: errText(errs[0]) }; return }
  const ext = extOf(file.name)
  const fileId = tgt?.id ?? doc(collection(db, 'bookingDetails', props.bookingId, 'files')).id
  const object = objectName(ext, crypto.randomUUID())
  busy.value = tgt ? tgt.id : 'new'
  try {
    try {
      await uploadBytes(sref(storage, `meetingFiles/${props.bookingId}/${fileId}/${object}`), file, { contentType: TYPES[ext] })
    } catch {
      throw { reason: 'upload-failed' }
    }
    await call('attachFile', { bookingId: props.bookingId, fileId, object, name: tgt?.name ?? file.name, secret: isSecret, item: tgt ? tgt.item : item.value || null })
    msg.value = { ok: true, text: t('fl.added', { name: tgt?.name ?? file.name }) }
    secret.value = false
  } catch (err) {
    msg.value = { ok: false, text: errText((err as CallError).reason) }
  } finally {
    busy.value = ''
  }
}

// ---- open ----
const viewing = ref<{ id: string; name: string; v?: number } | null>(null)
async function open(f: MeetingFile, v = f.v) {
  if (f.secret || props.secretMeeting) { viewing.value = { id: f.id, name: f.name, v }; return }
  const ver = f.versions.find((x) => x.v === v)
  if (!ver) return
  try {
    const url = await getDownloadURL(sref(storage, `meetingFiles/${props.bookingId}/${f.id}/${ver.object}`))
    window.open(url, '_blank', 'noopener')
  } catch {
    msg.value = { ok: false, text: errText('generic') }
  }
}

// ---- delete ----
const armed = ref('')
async function remove(f: MeetingFile) {
  if (armed.value !== f.id) { armed.value = f.id; return }
  armed.value = ''
  busy.value = f.id
  try {
    await call('deleteFile', { bookingId: props.bookingId, fileId: f.id })
    msg.value = { ok: true, text: t('fl.deleted', { name: f.name }) }
  } catch (err) {
    msg.value = { ok: false, text: errText((err as CallError).reason) }
  } finally {
    busy.value = ''
  }
}
const mayReplace = (f: MeetingFile) => !props.locked && (f.by === me.value || props.organisers.includes(me.value))
const expanded = ref('')
</script>

<template>
  <section class="card col">
    <div class="bar">
      <h2 class="h2 grow">{{ t('fl.h') }}</h2>
      <button v-if="!locked" type="button" class="btn btn-primary" :disabled="busy === 'new'" @click="pick(null)">{{ busy === 'new' ? t('fl.uploading') : t('fl.upload') }}</button>
    </div>
    <p class="note">{{ t('fl.note') }}</p>
    <p v-if="locked" class="banner banner-warn">{{ t('fl.locked') }}</p>
    <div v-else class="opts">
      <p v-if="secretMeeting" class="note">{{ t('fl.secretMeeting') }}</p>
      <label v-else class="check"><input v-model="secret" type="checkbox" /> {{ t('fl.secret') }}</label>
      <label v-if="topics.length" class="field">{{ t('fl.item') }}
        <select v-model="item" class="input">
          <option value="">{{ t('fl.itemNone') }}</option>
          <option v-for="x in topics" :key="x" :value="x">{{ x }}</option>
        </select>
      </label>
      <p v-if="secret || secretMeeting" class="note">{{ t('fl.secretHint') }}</p>
    </div>
    <input ref="input" type="file" class="hidden" :accept="ACCEPT" :aria-label="t('fl.pick')" @change="picked" />
    <p v-if="msg" class="banner" :class="msg.ok ? 'banner-ok' : 'banner-err'" role="status">{{ msg.text }}</p>

    <p v-if="!list.length" class="note pad">{{ t('fl.none') }}</p>
    <article v-for="f in list" :key="f.id" class="file">
      <div class="row">
        <span class="badge" :style="{ background: badgeOf(f.ext).bg, color: badgeOf(f.ext).fg }" aria-hidden="true">{{ badgeOf(f.ext).label }}</span>
        <span class="grow body">
          <strong class="name">{{ f.name }}</strong>
          <span class="sub">{{ t('fl.meta', { size: sizeLabel(f.size), name: f.byName, when: when(f.at) }) }}<template v-if="f.item"> · {{ f.item }}</template></span>
        </span>
        <span v-if="f.secret" class="chip">{{ t('fl.viewOnly') }}</span>
        <button type="button" class="link ver" :aria-expanded="expanded === f.id" @click="expanded = expanded === f.id ? '' : f.id">{{ t('fl.ver', { n: f.v }) }}</button>
        <button type="button" class="btn btn-ghost" @click="open(f)">{{ f.secret ? t('fl.view') : t('fl.download') }}</button>
      </div>
      <div v-if="expanded === f.id" class="vers">
        <strong class="vh">{{ t('fl.versions') }}</strong>
        <div v-for="x in [...f.versions].reverse()" :key="x.v" class="vrow">
          <span class="grow sub">{{ t('fl.ver', { n: x.v }) }} · {{ t('fl.meta', { size: sizeLabel(x.size), name: x.byName, when: when(x.at) }) }}</span>
          <button type="button" class="link" @click="open(f, x.v)">{{ f.secret ? t('fl.view') : t('fl.download') }}</button>
        </div>
        <div class="acts">
          <button v-if="mayReplace(f)" type="button" class="btn btn-ghost tiny" :disabled="busy === f.id" @click="pick(f)">{{ busy === f.id ? t('fl.uploading') : t('fl.newVer') }}</button>
          <button v-if="f.by === me && !locked" type="button" class="btn btn-danger tiny" :disabled="busy === f.id" @click="remove(f)" @blur="armed = ''">{{ armed === f.id ? t('fl.delYes') : t('fl.del') }}</button>
        </div>
      </div>
    </article>
    <FileViewer v-if="viewing" :booking-id="bookingId" :file-id="viewing.id" :v="viewing.v" :name="viewing.name" @close="viewing = null" />
  </section>
</template>

<style scoped>
.col { display: flex; flex-direction: column; gap: 10px; }
.bar { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.grow { flex: 1; min-width: 0; }
.opts { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 12px; }
.check { display: flex; align-items: center; gap: 8px; min-height: 44px; font-size: 14px; }
.check input { width: 18px; height: 18px; accent-color: var(--accent); }
.hidden { display: none; }
.file { border-top: 1px solid var(--line-soft); padding: 8px 0; }
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.badge { width: 40px; height: 40px; border-radius: 10px; font-size: 11px; font-weight: 700; display: flex; align-items: center; justify-content: center; flex: none; }
.body { display: flex; flex-direction: column; }
.name { font-size: 14px; overflow-wrap: anywhere; }
.sub { font-size: 12.5px; color: var(--muted); }
.chip { background: var(--line-soft); color: var(--ink-2); }
.link { min-height: 44px; padding: 0 6px; border: 0; background: transparent; font-size: 13px; font-weight: 600; color: var(--accent); }
.ver { color: var(--muted); }
.vers { margin: 6px 0 0 50px; display: flex; flex-direction: column; gap: 2px; }
.vh { font-size: 13px; }
.vrow { display: flex; align-items: center; gap: 8px; }
.acts { display: flex; gap: 8px; margin-top: 4px; }
@media (max-width: 600px) { .vers { margin-left: 0; } }
</style>
