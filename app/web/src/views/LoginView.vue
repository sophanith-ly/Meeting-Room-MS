<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'

// M1: the Telegram OTP flow (Cloud Functions requestCode / verifyCode -> custom token) is not built yet.
const { t } = useI18n()
const phone = ref('')
const code = ref('')
const sent = ref(false)
</script>

<template>
  <section class="card narrow">
    <h1>{{ t('login.title') }}</h1>
    <p class="hint">{{ t('login.hint') }}</p>
    <label>{{ t('login.phone') }}<input v-model="phone" type="tel" inputmode="tel" autocomplete="tel" /></label>
    <button v-if="!sent" type="button" class="primary" :disabled="!phone" @click="sent = true">{{ t('login.sendCode') }}</button>
    <template v-else>
      <label>{{ t('login.code') }}<input v-model="code" inputmode="numeric" maxlength="6" autocomplete="one-time-code" /></label>
      <button type="button" class="primary" :disabled="code.length !== 6">{{ t('login.verify') }}</button>
    </template>
  </section>
</template>
