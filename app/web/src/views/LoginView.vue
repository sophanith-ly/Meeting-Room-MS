<script setup lang="ts">
import { signInWithCustomToken } from 'firebase/auth'
import { httpsCallable, type FunctionsError } from 'firebase/functions'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { auth, functions } from '../lib/firebase'

const { t } = useI18n()
const router = useRouter()
const phone = ref('')
const code = ref('')
const sent = ref(false)
const busy = ref(false)
const error = ref('')

const requestCode = httpsCallable<{ phone: string }, { sent: boolean }>(functions, 'requestCode')
const verifyCode = httpsCallable<{ phone: string; code: string }, { token: string }>(functions, 'verifyCode')

// Server error messages are short keys (see functions/src/auth.ts); unknown ones fall back to a generic line.
function show(e: unknown) {
  const key = String(((e as FunctionsError)?.details as { reason?: string } | undefined)?.reason ?? '')
  const known = ['bad-phone', 'not-staff', 'telegram-not-linked', 'wait-before-resend', 'bad-code', 'code-wrong', 'code-expired', 'code-locked', 'code-missing']
  error.value = t('login.err.' + (known.includes(key) ? key : 'generic'))
}

async function send() {
  busy.value = true
  error.value = ''
  try {
    await requestCode({ phone: phone.value })
    sent.value = true
  } catch (e) {
    show(e)
  } finally {
    busy.value = false
  }
}

async function verify() {
  busy.value = true
  error.value = ''
  try {
    const { data } = await verifyCode({ phone: phone.value, code: code.value })
    await signInWithCustomToken(auth, data.token)
    await router.replace('/')
  } catch (e) {
    show(e)
  } finally {
    busy.value = false
  }
}

function changePhone() {
  sent.value = false
  code.value = ''
  error.value = ''
}
</script>

<template>
  <section class="card narrow">
    <h1>{{ t('login.title') }}</h1>
    <p class="hint">{{ t('login.hint') }}</p>
    <form v-if="!sent" class="stack" @submit.prevent="send">
      <label>{{ t('login.phone') }}<input v-model="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="012 345 678" /></label>
      <button type="submit" class="primary" :disabled="!phone || busy">{{ t('login.sendCode') }}</button>
    </form>
    <form v-else class="stack" @submit.prevent="verify">
      <p class="hint">{{ t('login.sentTo', { phone }) }}</p>
      <label>{{ t('login.code') }}<input v-model="code" inputmode="numeric" maxlength="6" autocomplete="one-time-code" /></label>
      <button type="submit" class="primary" :disabled="code.length !== 6 || busy">{{ t('login.verify') }}</button>
      <div class="row">
        <button type="button" :disabled="busy" @click="changePhone">{{ t('login.changePhone') }}</button>
        <button type="button" :disabled="busy" @click="send">{{ t('login.resend') }}</button>
      </div>
    </form>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
  </section>
</template>
