<script setup lang="ts">
import { signOut } from 'firebase/auth'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { auth } from './lib/firebase'
import { setLang } from './lib/i18n'
import { initials } from './lib/initials'
import { NAV } from './lib/nav'
import { profile, user } from './lib/session'

const { t, te, locale } = useI18n()
const route = useRoute()
const router = useRouter()

// A session can end while a page is open (signed out elsewhere, account switched off, token refused).
// Go to the login page instead of showing a shell with no user.
watch(user, (u) => {
  if (!u && !route.meta.public) router.replace('/login')
})
const big = ref(localStorage.getItem('big') === '1')

const items = computed(() => NAV.filter((n) => !n.adminOnly || profile.value?.admin))
const myInitials = computed(() => initials(profile.value?.name ?? ''))
const rankLabel = computed(() => {
  const r = profile.value?.rank ?? ''
  const label = te('rank.' + r) ? t('rank.' + r) : r
  return profile.value?.admin ? `Admin · ${label}` : label
})

function toggleBig() {
  big.value = !big.value
  localStorage.setItem('big', big.value ? '1' : '0')
}

async function logout() {
  await signOut(auth)
  await router.replace('/login')
}
</script>

<template>
  <RouterView v-if="route.meta.public" />
  <div v-else class="shell">
    <nav class="side" :aria-label="t('menu')">
      <div class="brand">
        <img src="/nis-logo.jpg" :alt="'Logo ' + t('org')" />
        <div>
          <p class="brand-name">{{ t('org') }}</p>
          <p class="brand-sub">{{ t('system') }}</p>
        </div>
      </div>
      <RouterLink v-for="n in items" :key="n.to" :to="n.to" class="nav-item">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="n.d" /></svg>
        <span class="nav-label">{{ t('nav.' + n.key) }}</span>
        <span v-if="n.later" class="badge">{{ t('later') }}</span>
      </RouterLink>
      <div class="side-foot">
        <div class="foot-row">
          <div role="group" :aria-label="t('language')" class="seg">
            <button type="button" :class="{ on: locale === 'km' }" :aria-pressed="locale === 'km'" @click="setLang('km')">ខ្មែរ</button>
            <button type="button" :class="{ on: locale === 'en' }" :aria-pressed="locale === 'en'" @click="setLang('en')">EN</button>
          </div>
          <button type="button" class="big" :class="{ on: big }" :aria-pressed="big" :aria-label="t('bigText')" @click="toggleBig">A+</button>
        </div>
        <div v-if="profile" class="me">
          <div class="avatar">{{ myInitials }}</div>
          <div class="me-text">
            <p class="me-name">{{ profile.name }}</p>
            <p class="me-rank">{{ rankLabel }}</p>
          </div>
          <button type="button" class="logout" :aria-label="t('signOut')" :title="t('signOut')" @click="logout">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" /></svg>
          </button>
        </div>
      </div>
    </nav>
    <main class="main" :style="{ zoom: big ? 1.15 : 1 }"><RouterView /></main>
  </div>
</template>

<style scoped>
.shell { min-height: 100vh; display: flex; flex-wrap: wrap; background: var(--bg); }
.side { flex: 1 1 240px; max-width: 100%; box-sizing: border-box; background: #FFFFFF; border-right: 1px solid var(--line); padding: 24px 16px; display: flex; flex-direction: column; gap: 4px; }
.brand { display: flex; align-items: center; gap: 10px; padding: 0 8px 18px; }
.brand img { width: 48px; height: 48px; object-fit: contain; border-radius: 8px; flex: none; }
.brand p { margin: 0; }
.brand-name { font-size: 14px; font-weight: 700; color: var(--accent); line-height: 1.6; }
.brand-sub { font-size: 12px; color: var(--muted); }
.nav-item { display: flex; align-items: center; gap: 12px; min-height: 44px; padding: 0 12px; border-radius: 10px; text-decoration: none; font-size: 15px; font-weight: 500; color: #3B434D; }
.nav-item:hover { background: #F5F7F8; color: #3B434D; }
.nav-item.router-link-exact-active { background: var(--accent-soft); color: #14147A; font-weight: 600; }
.nav-label { flex: 1; }
.badge { padding: 1px 7px; border-radius: 6px; background: #EEF1F3; color: #4B5563; font-size: 11.5px; font-weight: 600; }
.side-foot { margin-top: auto; padding-top: 14px; border-top: 1px solid #EEF1F3; display: flex; flex-direction: column; gap: 10px; }
.foot-row { display: flex; gap: 8px; align-items: center; }
.seg { display: flex; gap: 2px; padding: 3px; background: #F5F7F8; border-radius: 10px; }
.seg button { min-height: 34px; padding: 0 10px; border: 0; border-radius: 8px; background: transparent; font-size: 13px; font-weight: 600; color: var(--ink); }
.seg button.on { background: #FFFFFF; }
.big { min-height: 40px; padding: 0 12px; border: 1px solid var(--line); border-radius: 10px; background: #FFFFFF; font-size: 14px; font-weight: 700; }
.big.on { background: var(--accent-soft); }
.me { display: flex; align-items: center; gap: 10px; }
.avatar { width: 36px; height: 36px; border-radius: 50%; background: #E3F2FA; color: #005A8C; font-size: 14px; font-weight: 700; display: flex; align-items: center; justify-content: center; flex: none; }
.me-text { min-width: 0; }
.me-text p { margin: 0; }
.me-name { font-size: 14px; font-weight: 600; }
.me-rank { font-size: 12px; color: var(--muted); }
.logout { margin-left: auto; width: 44px; min-height: 44px; padding: 0; border: 0; border-radius: 8px; background: transparent; color: var(--muted); display: flex; align-items: center; justify-content: center; flex: none; }
.logout:hover { background: #F5F7F8; }
.main { flex: 999 1 560px; min-width: 0; box-sizing: border-box; padding: 28px 36px 40px; display: flex; flex-direction: column; gap: 22px; }
</style>
