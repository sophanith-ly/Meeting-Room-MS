<script setup lang="ts">
import FeedbackButton from '../components/FeedbackButton.vue'
// Phone only: what the desktop sidebar holds — who is signed in, language, larger text, every page, sign out.
import { computed } from 'vue'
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

  <section class="card col">
    <h2 class="h2">{{ t('acct.pages') }}</h2>
    <RouterLink v-for="n in items" :key="n.to" :to="n.to" class="link">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="n.d" /></svg>
      <span class="grow">{{ t('nav.' + n.key) }}</span>
      <span v-if="n.later" class="chip chip-off">{{ t('later') }}</span>
    </RouterLink>
  </section>

  <FeedbackButton />
  <button type="button" class="btn btn-danger out" @click="logout">{{ t('signOut') }}</button>
</template>

<style scoped>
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
