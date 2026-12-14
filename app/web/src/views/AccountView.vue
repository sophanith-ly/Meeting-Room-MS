<script setup lang="ts">
import { checkPush, disablePush, enablePush, pushState } from '../lib/push'
import FeedbackButton from '../components/FeedbackButton.vue'
// Phone only: what the desktop sidebar holds — who is signed in, language, larger text, every page, sign out.
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { setLang } from '../lib/i18n'
import { initials } from '../lib/initials'
import { NAV } from '../lib/nav'
import { big, logout, toggleBig } from '../lib/prefs'
import { profile } from '../lib/session'

const { t, te, locale } = useI18n()
const items = computed(() => NAV.filter((n) => !n.adminOnly || profile.value?.admin))
const rank = computed(() => {
  const r = profile.value?.rank ?? ''
  const label = te('rank.' + r) ? t('rank.' + r) : r
  return profile.value?.admin ? `Admin · ${label}` : label
})

const pushBusy = ref(false)
const pushErr = ref(false)
onMounted(() => void checkPush())
async function turnOn() {
  pushBusy.value = true
  pushErr.value = false
  try { await enablePush() } catch { pushErr.value = true } finally { pushBusy.value = false }
}
async function turnOff() {
  pushBusy.value = true
  try { await disablePush() } finally { pushBusy.value = false }
}
</script>

<template>
  <h1 class="page-title">{{ t('acct.h') }}</h1>
  <section v-if="profile" class="card me">
    <span class="avatar" aria-hidden="true">{{ initials(profile.name) }}</span>
    <span><span class="nm">{{ profile.name }}</span><span class="sub">{{ rank }}</span></span>
  </section>

  <section class="card col">
    <h2 class="h2">{{ t('acct.settings') }}</h2>
    <div class="line">
      <span class="grow">{{ t('language') }}</span>
      <div role="group" :aria-label="t('language')" class="tabs">
        <button type="button" :aria-pressed="locale === 'km'" @click="setLang('km')">ខ្មែរ</button>
        <button type="button" :aria-pressed="locale === 'en'" @click="setLang('en')">EN</button>
      </div>
    </div>
    <div class="line">
      <span class="grow">{{ t('bigText') }}</span>
      <div role="group" :aria-label="t('bigText')" class="tabs">
        <button type="button" :aria-pressed="!big" @click="big && toggleBig()">A</button>
        <button type="button" :aria-pressed="big" @click="big || toggleBig()">A+</button>
      </div>
    </div>
  </section>

  <section v-if="pushState !== 'unconfigured'" class="card col">
    <h2 class="h2">{{ t('acct.push.h') }}</h2>
    <template v-if="pushState === 'on' || pushState === 'off'">
      <p class="note">{{ t(pushState === 'on' ? 'acct.push.onNote' : 'acct.push.offNote') }}</p>
      <button v-if="pushState === 'off'" type="button" class="btn btn-primary" :disabled="pushBusy" @click="turnOn">{{ t('acct.push.turnOn') }}</button>
      <button v-else type="button" class="btn btn-ghost" :disabled="pushBusy" @click="turnOff">{{ t('acct.push.turnOff') }}</button>
    </template>
    <p v-else class="note">{{ t('acct.push.' + pushState) }}</p>
    <p v-if="pushErr" class="bad" role="status">{{ t('acct.push.failed') }}</p>
  </section>

  <section class="card col">
    <h2 class="h2">{{ t('acct.pages') }}</h2>
    <RouterLink v-for="n in items" :key="n.to" :to="n.to" class="link">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="n.d" /></svg>
      <span class="grow">{{ t('nav.' + n.key) }}</span>
      <span v-if="n.later" class="chip chip-off">{{ t('later') }}</span>
    </RouterLink>
  </section>

  <RouterLink to="/guide" class="btn btn-ghost guide"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2zM22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z" /></svg>{{ t('guide.open') }}</RouterLink>
  <FeedbackButton />
  <button type="button" class="btn btn-danger out" @click="logout">{{ t('signOut') }}</button>
</template>

<style scoped>
.guide { display: flex; align-items: center; justify-content: center; gap: 8px; text-decoration: none; }
.note { margin: 0; font-size: 14px; line-height: 1.7; color: var(--muted); }
.bad { margin: 0; color: #A61B1B; font-weight: 600; }
.me { display: flex; align-items: center; gap: 14px; }
.avatar { width: 48px; height: 48px; border-radius: 50%; background: #E3F2FA; color: #005A8C; font-size: 16px; font-weight: 700; display: grid; place-items: center; flex: none; }
.nm { display: block; font-size: 16px; font-weight: 700; }
.sub { display: block; font-size: 13px; color: var(--muted); }
.col { display: flex; flex-direction: column; gap: 6px; }
.line { display: flex; align-items: center; gap: 12px; min-height: 52px; border-top: 1px solid #EEF1F3; font-size: 15px; }
.grow { flex: 1; min-width: 0; }
.tabs { align-self: center; }
.link { display: flex; align-items: center; gap: 12px; min-height: 50px; border-top: 1px solid #EEF1F3; color: var(--ink); text-decoration: none; font-size: 15px; }
.out { min-height: 50px; border-radius: 14px; }
</style>
