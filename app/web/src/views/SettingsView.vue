<script setup lang="ts">
// «Settings» (UX review, 14 Dec 2026): profile, language, text size, Telegram and push notices, dark mode,
// and signing out of every device. There is no password to change: sign-in is a code sent by Telegram.
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { call } from '../lib/booking'
import { setLang } from '../lib/i18n'
import { initials } from '../lib/initials'
import { big, dark, logout, setDark, toggleBig } from '../lib/prefs'
import { checkPush, disablePush, enablePush, pushState } from '../lib/push'
import { account, profile } from '../lib/session'

const { t, te, locale } = useI18n()
const rank = computed(() => {
  const r = profile.value?.rank ?? ''
  const label = te('rank.' + r) ? t('rank.' + r) : r
  return profile.value?.admin ? `Admin · ${label}` : label
})
// +85512345678 → 012 345 678
const phone = computed(() => {
  const p = account.value?.phone ?? ''
  const local = p.startsWith('+855') ? '0' + p.slice(4) : p
  return local.replace(/^(\d{3})(\d{3})(\d+)$/, '$1 $2 $3')
})

const pushBusy = ref(false)
const pushErr = ref(false)
onMounted(() => void checkPush())
async function setPush(on: boolean) {
  if (on === (pushState.value === 'on')) return
  pushBusy.value = true
  pushErr.value = false
  try { await (on ? enablePush() : disablePush()) } catch { pushErr.value = true } finally { pushBusy.value = false }
}

const tgBusy = ref(false)
const tgErr = ref(false)
async function setTelegram(on: boolean) {
  if (!account.value || on === !account.value.telegramMute) return
  tgBusy.value = true
  tgErr.value = false
  try { await call('setMyPrefs', { telegramMute: !on }) } catch { tgErr.value = true } finally { tgBusy.value = false }
}

const allArmed = ref(false)
const allBusy = ref(false)
const allErr = ref(false)
async function outEverywhere() {
  if (!allArmed.value) return void (allArmed.value = true)
  allBusy.value = true
  allErr.value = false
  try {
    await call('signOutEverywhere', {})
    await logout()
  } catch {
    allErr.value = true
  } finally {
    allBusy.value = false
    allArmed.value = false
  }
}
</script>

<template>
  <h1 class="page-title">{{ t('settings.h') }}</h1>

  <section v-if="profile" class="card me">
    <span class="avatar" aria-hidden="true">{{ initials(profile.name) }}</span>
    <span class="grow">
      <span class="nm">{{ profile.name }}</span>
      <span class="sub">{{ rank }}</span>
      <span v-if="phone" class="sub" dir="ltr">{{ phone }}</span>
    </span>
  </section>

  <section class="card col">
    <h2 class="h2">{{ t('settings.show') }}</h2>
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
    <div class="line">
      <span class="grow">{{ t('settings.dark') }}</span>
      <div role="group" :aria-label="t('settings.dark')" class="tabs">
        <button type="button" :aria-pressed="!dark" @click="setDark(false)">{{ t('settings.light') }}</button>
        <button type="button" :aria-pressed="dark" @click="setDark(true)">{{ t('settings.darkOn') }}</button>
      </div>
    </div>
  </section>

  <section class="card col">
    <h2 class="h2">{{ t('settings.notices') }}</h2>
    <div class="line">
      <span class="grow"><span class="lbl">Telegram</span><span class="sub">{{ account?.telegram ? t('settings.tgNote') : t('settings.tgNone') }}</span></span>
      <div v-if="account?.telegram" role="group" aria-label="Telegram" class="tabs">
        <button type="button" :aria-pressed="!account.telegramMute" :disabled="tgBusy" @click="setTelegram(true)">{{ t('acct.push.on') }}</button>
        <button type="button" :aria-pressed="account.telegramMute" :disabled="tgBusy" @click="setTelegram(false)">{{ t('acct.push.off') }}</button>
      </div>
    </div>
    <p v-if="tgErr" class="bad" role="status">{{ t('settings.failed') }}</p>
    <div v-if="pushState !== 'unconfigured'" class="line">
      <span class="grow"><span class="lbl">{{ t('acct.push.h') }}</span>
        <span class="sub">{{ pushState === 'on' || pushState === 'off' ? t('acct.push.' + pushState + 'Note') : t('acct.push.' + pushState) }}</span></span>
      <div v-if="pushState === 'on' || pushState === 'off'" role="group" :aria-label="t('acct.push.h')" class="tabs">
        <button type="button" :aria-pressed="pushState === 'on'" :disabled="pushBusy" @click="setPush(true)">{{ t('acct.push.on') }}</button>
        <button type="button" :aria-pressed="pushState === 'off'" :disabled="pushBusy" @click="setPush(false)">{{ t('acct.push.off') }}</button>
      </div>
    </div>
    <p v-if="pushErr" class="bad" role="status">{{ t('acct.push.failed') }}</p>
  </section>

  <section class="card col">
    <h2 class="h2">{{ t('settings.session') }}</h2>
    <button type="button" class="btn btn-ghost" @click="logout">{{ t('signOut') }}</button>
    <p class="note">{{ t('settings.allNote') }}</p>
    <button type="button" class="btn" :class="allArmed ? 'btn-danger solid' : 'btn-danger'" :disabled="allBusy" @click="outEverywhere" @blur="allArmed = false">
      {{ allArmed ? t('settings.allSure') : t('settings.all') }}
    </button>
    <p v-if="allErr" class="bad" role="status">{{ t('settings.failed') }}</p>
  </section>
</template>

<style scoped>
.note { margin: 0; font-size: 13.5px; line-height: 1.7; color: var(--muted); }
.bad { margin: 0; color: #C93A3A; font-weight: 600; }
.me { display: flex; align-items: center; gap: 14px; }
.avatar { width: 52px; height: 52px; border-radius: 50%; background: #E3F2FA; color: #005A8C; font-size: 17px; font-weight: 700; display: grid; place-items: center; flex: none; }
.nm { display: block; font-size: 16px; font-weight: 700; }
.lbl { display: block; }
.sub { display: block; font-size: 13px; color: var(--muted); }
.col { display: flex; flex-direction: column; gap: 8px; }
.line { display: flex; align-items: center; gap: 12px; min-height: 56px; padding: 6px 0; border-top: 1px solid var(--line-soft); font-size: 15px; }
.grow { flex: 1; min-width: 0; }
.tabs { align-self: center; flex: none; }
.btn { min-height: 48px; }
</style>
