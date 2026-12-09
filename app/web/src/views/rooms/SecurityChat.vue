<script setup lang="ts">
// Admin: the security post's Telegram group (issue #2). Guest lists go there the day before each meeting with guests.
// Same format and rules as the maintenance team chat (settings/maintenance).
import { doc, onSnapshot, setDoc } from 'firebase/firestore'
import { computed, onUnmounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { db } from '../../lib/firebase'
import { maintChatOk } from '../../lib/issues'

const { t } = useI18n()
const chat = ref('')
const saved = ref('')
const msg = ref('')
const stop = onSnapshot(doc(db, 'settings/security'), (s) => (chat.value = saved.value = String(s.get('telegramChatId') ?? '')), () => undefined)
onUnmounted(stop)
const bad = computed(() => !!chat.value.trim() && !maintChatOk(chat.value))
async function save() {
  msg.value = ''
  if (bad.value) return
  try {
    await setDoc(doc(db, 'settings/security'), { telegramChatId: chat.value.trim() })
    msg.value = t('bk.sp.saved')
  } catch {
    msg.value = t('rm.err.save')
  }
}
</script>

<template>
  <section class="card col sp" aria-labelledby="sp-h">
    <h2 id="sp-h" class="h2">{{ t('bk.sp.h') }}</h2>
    <p class="note">{{ t('bk.sp.note', { at: '@' }) }}</p>
    <form class="chat" novalidate @submit.prevent="save">
      <input v-model="chat" type="text" class="input" maxlength="40" placeholder="-1001234567890" :aria-invalid="bad" :aria-label="t('bk.sp.h')" />
      <button type="submit" class="btn btn-primary" :disabled="bad || chat.trim() === saved">{{ t('bk.sp.save') }}</button>
    </form>
    <span v-if="bad" class="err-text">{{ t('bk.sp.bad', { at: '@' }) }}</span>
    <span v-else-if="msg" class="note" role="status">{{ msg }}</span>
  </section>
</template>

<style scoped>
.sp { margin-top: 20px; }
.col { display: flex; flex-direction: column; gap: 8px; }
.chat { display: flex; gap: 8px; flex-wrap: wrap; }
.chat .input { flex: 1 1 220px; }
</style>
