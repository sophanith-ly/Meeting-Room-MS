<script setup lang="ts">
// «Report a problem / Give feedback» (issue #16): goes to the IT team with the sender's name and the page.
import { nextTick, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import { call, type CallError } from '../lib/booking'

const { t, te } = useI18n()
const route = useRoute()
const open = ref(false)
const kind = ref<'problem' | 'idea'>('problem')
const text = ref('')
const busy = ref(false)
const msg = ref<{ ok: boolean; text: string } | null>(null)
const box = ref<HTMLTextAreaElement | null>(null)
const opener = ref<HTMLButtonElement | null>(null)

async function show() {
  open.value = true
  msg.value = null
  await nextTick()
  box.value?.focus()
}
function close() {
  open.value = false
  opener.value?.focus()
}
async function send() {
  if (text.value.trim().length < 5) { msg.value = { ok: false, text: t('fb.err.text-short') }; return }
  busy.value = true
  try {
    await call('sendFeedback', { kind: kind.value, text: text.value, page: route.path })
    msg.value = { ok: true, text: t('fb.sent') }
    text.value = ''
  } catch (e) {
    const r = (e as CallError).reason
    msg.value = { ok: false, text: t(te('fb.err.' + r) ? 'fb.err.' + r : 'fb.err.generic') }
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <button ref="opener" type="button" class="fb-open" @click="show">
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2zM12 7v4M12 14h.01" /></svg>
    {{ t('fb.btn') }}
  </button>
  <Teleport to="body">
    <div v-if="open" class="fb-back" @click.self="close" @keydown.esc="close">
      <form class="fb card" role="dialog" aria-modal="true" aria-labelledby="fb-h" @submit.prevent="send">
        <h2 id="fb-h">{{ t('fb.h') }}</h2>
        <p class="note">{{ t('fb.note') }}</p>
        <div class="tabs" role="group" :aria-label="t('fb.h')">
          <button v-for="k in (['problem', 'idea'] as const)" :key="k" type="button" :aria-pressed="kind === k" @click="kind = k">{{ t('fb.kinds.' + k) }}</button>
        </div>
        <label for="fb-text" class="label">{{ t('fb.label') }}</label>
        <textarea id="fb-text" ref="box" v-model="text" class="input area" rows="5" maxlength="1000" :placeholder="t('fb.ph')" />
        <p v-if="msg" :class="msg.ok ? 'ok' : 'bad'" role="status">{{ msg.text }}</p>
        <div class="row">
          <button type="button" class="btn btn-ghost" @click="close">{{ t('fb.cancel') }}</button>
          <button type="submit" class="btn btn-primary" :disabled="busy">{{ t('fb.send') }}</button>
        </div>
      </form>
    </div>
  </Teleport>
</template>

<style scoped>
.fb-open { display: flex; align-items: center; gap: 8px; min-height: 44px; width: 100%; padding: 0 12px; border: 1px dashed var(--field); border-radius: 10px; background: var(--surface); color: var(--ink); font-size: 13.5px; font-weight: 600; text-align: left; }
.fb-back { position: fixed; inset: 0; z-index: 50; background: rgba(20, 24, 31, 0.45); display: grid; place-items: center; padding: 16px; }
.fb { width: min(520px, 100%); display: flex; flex-direction: column; gap: 12px; }
.fb h2 { margin: 0; font-size: 18px; }
.note { margin: 0; font-size: 13.5px; color: var(--muted); line-height: 1.7; }
.label { font-size: 14px; font-weight: 600; }
.area { min-height: 120px; padding: 10px 12px; line-height: 1.7; resize: vertical; }
.ok { margin: 0; color: #2F5E1D; font-weight: 600; }
.bad { margin: 0; color: #A61B1B; font-weight: 600; }
.row { display: flex; gap: 8px; justify-content: flex-end; flex-wrap: wrap; }
</style>
