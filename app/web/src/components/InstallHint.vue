<script setup lang="ts">
// Phone only, until installed: how to put the app on the home screen (UX review point 7).
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { dismissHint, hintDismissed, installNow, installPrompt, isIos, standalone } from '../lib/install'

const { t } = useI18n()
const off = ref(standalone() || hintDismissed())
const PHONE = matchMedia('(max-width: 760px)')
const phone = ref(PHONE.matches)
const onWidth = (e: MediaQueryListEvent) => (phone.value = e.matches)
onMounted(() => PHONE.addEventListener('change', onWidth))
onUnmounted(() => PHONE.removeEventListener('change', onWidth))
const ios = isIos()
const show = computed(() => !off.value && phone.value && (ios || !!installPrompt.value))

function later() {
  dismissHint()
  off.value = true
}
async function install() {
  if (await installNow()) off.value = true
}
</script>

<template>
  <section v-if="show" class="card hint" aria-labelledby="ih-h">
    <div class="top">
      <img src="/apple-touch-icon.png" alt="" class="ic" width="44" height="44" />
      <div class="grow">
        <h2 id="ih-h" class="h">{{ t('install.h') }}</h2>
        <p class="why">{{ t('install.why') }}</p>
      </div>
    </div>
    <ol v-if="ios" class="steps">
      <li>
        {{ t('install.s1') }}
        <svg class="share" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" :aria-label="t('install.share')"><path d="M12 3v12M8 7l4-4 4 4M6 11H5v10h14V11h-1" /></svg>
      </li>
      <li>{{ t('install.s2') }}</li>
      <li>{{ t('install.s3') }}</li>
    </ol>
    <div class="acts">
      <button type="button" class="btn btn-ghost" @click="later">{{ ios ? t('install.ok') : t('install.later') }}</button>
      <button v-if="!ios" type="button" class="btn btn-primary" @click="install">{{ t('install.btn') }}</button>
    </div>
  </section>
</template>

<style scoped>
.hint { display: flex; flex-direction: column; gap: 10px; border: 1px solid #BFC0EC; background: var(--accent-soft); }
.top { display: flex; align-items: center; gap: 12px; }
.ic { flex: none; border-radius: 10px; background: #FFFFFF; border: 1px solid var(--line); }
.grow { flex: 1; min-width: 0; }
.h { margin: 0; font-size: 15px; font-weight: 700; color: var(--accent-dark); }
.why { margin: 2px 0 0; font-size: 13px; line-height: 1.6; color: var(--ink-2); }
.steps { margin: 0; padding-left: 22px; display: flex; flex-direction: column; gap: 4px; font-size: 14px; line-height: 1.7; color: var(--ink); }
.share { vertical-align: -4px; margin-left: 4px; color: #0A84FF; }
.acts { display: flex; justify-content: flex-end; gap: 8px; }
</style>
