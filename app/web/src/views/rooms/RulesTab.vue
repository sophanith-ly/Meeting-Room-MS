<script setup lang="ts">
import { doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore'
import { computed, onUnmounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { db } from '../../lib/firebase'
import { num } from '../../lib/holidays'
import { defaultSettings, SETTINGS, settingError, type Settings } from '../../lib/rooms'
import SecurityChat from './SecurityChat.vue'

const { t, locale } = useI18n()
const form = ref<Settings>(defaultSettings())
const loaded = ref(false)
const busy = ref(false)
const status = ref<'' | 'saved' | 'error'>('')
let dirty = false

// Live: a change saved on another device shows here too, unless this form has unsaved edits.
const stop = onSnapshot(doc(db, 'settings', 'booking'), (snap) => {
  if (!dirty) form.value = { ...defaultSettings(), ...(snap.data() ?? {}) }
  loaded.value = true
})
onUnmounted(stop)

const bad = computed(() => SETTINGS.filter((s) => settingError(s, form.value[s.key])).map((s) => s.key))

function touch() {
  dirty = true
  status.value = ''
}

async function save() {
  if (bad.value.length) return
  busy.value = true
  try {
    const data = Object.fromEntries(SETTINGS.map((s) => [s.key, form.value[s.key]]))
    await setDoc(doc(db, 'settings', 'booking'), { ...data, updatedAt: serverTimestamp() })
    dirty = false
    status.value = 'saved'
  } catch {
    status.value = 'error'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <form class="card rules" novalidate @submit.prevent="save">
    <h2 class="h2">{{ t('rm.rulesH') }}</h2>
    <p class="note">{{ t('rm.rulesNote') }}</p>
    <p v-if="!loaded" class="note">{{ t('rm.loading') }}</p>
    <div v-for="s in SETTINGS" v-else :key="s.key" class="row">
      <label :for="'set-' + s.key" class="label">
        <span class="k">{{ t(`rm.set.${s.key}[0]`) }}</span>
        <span class="hint">{{ t(`rm.set.${s.key}[1]`) }}</span>
        <span v-if="bad.includes(s.key)" class="err-text">{{ s.time ? t('rm.badTime') : t('rm.badValue', { min: num(s.min ?? 0, locale), max: num(s.max ?? 0, locale) }) }}</span>
      </label>
      <input v-if="s.time" :id="'set-' + s.key" v-model="form[s.key]" class="input val" type="text" inputmode="numeric" maxlength="5" :aria-invalid="bad.includes(s.key)" @input="touch" />
      <input v-else :id="'set-' + s.key" v-model.number="form[s.key]" class="input val" type="number" :min="s.min" :max="s.max" step="1" :aria-invalid="bad.includes(s.key)" @input="touch" />
      <span class="unit">{{ s.unit ? t('rm.unit.' + s.unit) : '' }}</span>
    </div>
    <p v-if="status === 'error'" class="banner banner-err" role="alert">{{ t('rm.err.save') }}</p>
    <p v-else-if="status === 'saved'" class="banner banner-ok" role="status">{{ t('rm.saved') }}</p>
    <button type="submit" class="btn btn-primary save" :disabled="busy || bad.length > 0">{{ busy ? t('rm.saving') : t('rm.saveRules') }}</button>
  </form>
  <SecurityChat />
</template>

<style scoped>
.rules { max-width: 760px; display: flex; flex-direction: column; gap: 4px; }
.rules > .note { margin-bottom: 6px; }
.row { display: flex; align-items: center; gap: 12px; padding: 12px 0; border-top: 1px solid var(--line-soft); }
.label { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.k { font-size: 14.5px; font-weight: 600; }
.hint { font-size: 12.5px; color: var(--muted); line-height: 1.6; }
.val { width: 110px; flex: none; text-align: right; }
.unit { width: 56px; flex: none; font-size: 13px; color: var(--muted); }
.save { margin-top: 12px; align-self: flex-start; }
</style>
