<script setup lang="ts">
// «រាយការណ៍បញ្ហាបន្ទប់» (issue #11, design/canvas/build/m_invite.py): a folding form on the meeting page and on /report.
// The photo is uploaded first into the reporter's own Storage folder, then reportIssue records the report.
import { ref as sref, uploadBytes } from 'firebase/storage'
import { computed, onUnmounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { call, type CallError } from '../../lib/booking'
import { storage } from '../../lib/firebase'
import { ISSUE_KINDS, issueFormErrors, photoError, photoPath, type IssueKind } from '../../lib/issues'
import { profile } from '../../lib/session'

const props = withDefaults(defineProps<{
  roomId?: string; roomName?: string; bookingId?: string | null; rooms?: { id: string; name: string }[]; open?: boolean
}>(), { roomId: '', roomName: '', bookingId: null, rooms: () => [], open: false })
const emit = defineEmits<{ sent: [id: string] }>()
const { t, te } = useI18n()

const show = ref(props.open)
const roomId = ref(props.roomId)
watch(() => props.roomId, (v) => (roomId.value = v))
const kind = ref<IssueKind>('ac')
const note = ref('')
const file = ref<File | null>(null)
const preview = ref('')
const tried = ref(false)
const busy = ref(false)
const msg = ref<{ ok: boolean; text: string } | null>(null)
const errors = computed(() => issueFormErrors({ roomId: roomId.value, kind: kind.value, note: note.value }))
const has = (k: string) => tried.value && errors.value.includes(k)
const errText = (r: string) => t(te('ri.err.' + r) ? 'ri.err.' + r : 'ri.err.generic')
const roomLabel = computed(() => props.roomName || props.rooms.find((r) => r.id === roomId.value)?.name || '')

const input = ref<HTMLInputElement | null>(null)
function pick(e: Event) {
  const f = (e.target as HTMLInputElement).files?.[0]
  ;(e.target as HTMLInputElement).value = ''
  if (!f) return
  const bad = photoError(f)
  if (bad) { msg.value = { ok: false, text: errText(bad) }; return }
  msg.value = null
  dropPhoto()
  file.value = f
  preview.value = URL.createObjectURL(f)
}
function dropPhoto() {
  if (preview.value) URL.revokeObjectURL(preview.value)
  preview.value = ''
  file.value = null
}
onUnmounted(dropPhoto)

async function send() {
  tried.value = true
  msg.value = null
  if (errors.value.length || !profile.value) return
  busy.value = true
  try {
    let photo: string | null = null
    if (file.value) {
      photo = photoPath(profile.value.uid, file.value.type, crypto.randomUUID())
      try {
        await uploadBytes(sref(storage, photo), file.value, { contentType: file.value.type })
      } catch {
        msg.value = { ok: false, text: errText('photo-failed') }
        return
      }
    }
    const r = await call<{ id: string }>('reportIssue', { roomId: roomId.value, kind: kind.value, note: note.value, photo, bookingId: props.bookingId })
    msg.value = { ok: true, text: t('ri.sent', { room: roomLabel.value, what: t('ri.kind.' + kind.value) }) }
    note.value = ''
    tried.value = false
    dropPhoto()
    emit('sent', r.id)
  } catch (e) {
    msg.value = { ok: false, text: errText((e as CallError).reason) }
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <section class="card col">
    <button type="button" class="fold" :aria-expanded="show" @click="show = !show">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#8F4510" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h16.9a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01" /></svg>
      <span class="fold-h">{{ t('ri.h') }}</span>
      <span class="fold-hint">{{ t('ri.hint') }}</span>
    </button>
    <template v-if="show">
      <label v-if="!props.roomId" class="field">{{ t('ri.room') }}
        <select v-model="roomId" class="input" :aria-invalid="has('room-missing')">
          <option value="" disabled>{{ t('ri.pickRoom') }}</option>
          <option v-for="r in rooms" :key="r.id" :value="r.id">{{ r.name }}</option>
        </select>
        <span v-if="has('room-missing')" class="err-text">{{ t('ri.err.room-missing') }}</span>
      </label>
      <div role="radiogroup" :aria-label="t('ri.kindLabel')" class="kinds">
        <button v-for="k in ISSUE_KINDS" :key="k" type="button" role="radio" :aria-checked="kind === k" class="kind" @click="kind = k">{{ t('ri.kind.' + k) }}</button>
      </div>
      <label class="field">{{ t('ri.note') }}
        <textarea v-model="note" rows="2" class="input" maxlength="500" :placeholder="t('ri.notePh')" :aria-invalid="has('note-missing')" />
        <span v-if="has('note-missing')" class="err-text">{{ t('ri.err.note-missing') }}</span>
      </label>
      <div v-if="preview" class="photo">
        <img :src="preview" :alt="t('ri.photoAlt')" />
        <button type="button" class="btn btn-ghost" @click="dropPhoto">{{ t('ri.photoRemove') }}</button>
      </div>
      <input ref="input" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" class="sr-only" tabindex="-1" @change="pick" />
      <div class="row">
        <button type="button" class="btn btn-ghost grow" @click="input?.click()">{{ preview ? t('ri.photoChange') : t('ri.photo') }}</button>
        <button type="button" class="btn btn-primary grow" :disabled="busy" @click="send">{{ busy ? t('ri.sending') : t('ri.send') }}</button>
      </div>
      <p class="note">{{ t('ri.after') }}</p>
    </template>
    <p v-if="msg" class="banner" :class="msg.ok ? 'banner-ok' : 'banner-err'" role="status">{{ msg.text }}</p>
  </section>
</template>

<style scoped>
.col { display: flex; flex-direction: column; gap: 10px; }
.fold { display: flex; align-items: center; gap: 10px; min-height: 44px; padding: 0; border: 0; background: transparent; font: inherit; text-align: left; color: var(--ink); }
.fold-h { flex: 1; font-size: 15px; font-weight: 700; }
.fold-hint { font-size: 12.5px; color: var(--muted); }
.kinds { display: flex; flex-wrap: wrap; gap: 8px; }
.kind { min-height: 44px; padding: 0 12px; border: 1px solid var(--line); border-radius: 999px; background: var(--surface); color: var(--ink-2); font-size: 13px; font-weight: 600; }
.kind[aria-checked='true'] { background: #FBEEE3; color: #8F4510; border-color: #E9C3A3; }
.photo { display: flex; align-items: center; gap: 10px; }
.photo img { width: 96px; height: 96px; object-fit: cover; border-radius: 10px; border: 1px solid var(--line); }
.row { display: flex; gap: 8px; }
.grow { flex: 1; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
</style>
