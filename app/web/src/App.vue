<script setup lang="ts">
import FeedbackButton from './components/FeedbackButton.vue'
import { computed, nextTick, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { toDecide } from './lib/approvals'
import { initials } from './lib/initials'
import { navFor } from './lib/nav'
import { unread } from './lib/notices'
import { big, logout } from './lib/prefs'
import { isLeader } from './lib/roles'
import { profile, user } from './lib/session'
import { online, warmMyMeetings } from './lib/offline'

const { t, te, locale } = useI18n()
const route = useRoute()
const router = useRouter()

// A session can end while a page is open (signed out elsewhere, account switched off, token refused).
// Go to the login page instead of showing a shell with no user.
watch(user, (u) => {
  if (!u && !route.meta.public) router.replace('/login')
})

// While online, keep the next two weeks of one's meetings in the offline cache (issue #15).
watch([user, online], ([u, on]) => { if (u && on) void warmMyMeetings(u.uid) }, { immediate: true })

const items = computed(() => navFor(profile.value))
const myInitials = computed(() => initials(profile.value?.name ?? ''))
const rankLabel = computed(() => {
  const r = profile.value?.rank ?? ''
  const label = te('rank.' + r) ? t('rank.' + r) : r
  return profile.value?.admin ? `Admin · ${label}` : label
})
const kmNum = (v: number) => (v > 9 ? '9+' : String(v)).replace(/\d/g, (d) => (locale.value === 'km' ? '០១២៣៤៥៦៧៨៩'[Number(d)] : d))

const GEAR = 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z'

// Phone bottom bar (agreed with NIS, 14 Dec 2026). Officers: Home · Schedule · Meetings.
// Leaders and Admin also get «＋ Book» in the middle and «Approve» with the number waiting.
const ICON = {
  home: 'M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z',
  schedule: 'M3 5h18v16H3zM3 10h18M8 3v4M16 3v4',
  book: 'M12 5v14M5 12h14',
  meetings: 'M14 3H6v18h12V7zM14 3v4h4M8 12h8M8 16h6',
  approve: 'M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11',
}
type TabKey = keyof typeof ICON
const tabs = computed<{ key: TabKey; to: string }[]>(() => {
  const base: { key: TabKey; to: string }[] = [{ key: 'home', to: '/' }, { key: 'schedule', to: '/my-schedule' }]
  if (!isLeader(profile.value)) return [...base, { key: 'meetings', to: '/meetings' }]
  return [...base, { key: 'book', to: '/booking?new=1' }, { key: 'meetings', to: '/meetings' }, { key: 'approve', to: '/approvals' }]
})
const curTab = computed<TabKey | ''>(() => {
  const p = route.path
  if (p === '/') return 'home'
  if (p === '/my-schedule') return 'schedule'
  if (p === '/booking') return 'book'
  if (p.startsWith('/meetings')) return 'meetings'
  if (p === '/approvals') return 'approve'
  return ''
})

// menu drawer: every page this person may open, then guide, feedback, settings and sign out.
const menuOpen = ref(false)
const menuBtn = ref<HTMLButtonElement | null>(null)
const drawer = ref<HTMLElement | null>(null)
async function openMenu() {
  menuOpen.value = true
  await nextTick()
  drawer.value?.querySelector<HTMLElement>('a, button')?.focus()
}
function closeMenu() {
  menuOpen.value = false
  menuBtn.value?.focus()
}
watch(() => route.fullPath, () => (menuOpen.value = false))
</script>

<template>
  <div v-if="route.meta.public" :style="{ zoom: big ? 1.15 : 1 }"><RouterView /></div>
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
        <RouterLink to="/guide" class="guide-link"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2zM22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z" /></svg>{{ t('guide.open') }}</RouterLink>
        <FeedbackButton />
        <RouterLink to="/settings" class="guide-link"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="GEAR" /></svg>{{ t('settings.h') }}</RouterLink>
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

    <!-- Phone header: logo and name on the left; notifications and the menu drawer on the right. -->
    <header class="topbar">
      <RouterLink to="/" class="top-brand" :aria-label="t('tab.home')">
        <img src="/nis-logo.jpg" alt="" />
        <span class="top-text"><span class="top-name">{{ t('org') }}</span><span class="top-en">{{ t('orgEn') }}</span></span>
      </RouterLink>
      <RouterLink to="/notifications" class="icon-btn" :aria-label="unread.length ? t('acct.unread', { n: kmNum(unread.length) }) : t('tab.notices')">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>
        <span v-if="unread.length" class="dot">{{ kmNum(unread.length) }}</span>
      </RouterLink>
      <button ref="menuBtn" type="button" class="icon-btn" :aria-label="t('menuOpen')" :aria-expanded="menuOpen" aria-controls="phone-menu" @click="openMenu">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
      </button>
    </header>

    <Teleport to="body">
      <div v-if="menuOpen" class="drawer-back" @click.self="closeMenu" @keydown.esc="closeMenu">
        <nav id="phone-menu" ref="drawer" class="drawer" :aria-label="t('menu')">
          <div class="drawer-head">
            <div v-if="profile" class="me">
              <div class="avatar">{{ myInitials }}</div>
              <div class="me-text">
                <p class="me-name">{{ profile.name }}</p>
                <p class="me-rank">{{ rankLabel }}</p>
              </div>
            </div>
            <button type="button" class="icon-btn" :aria-label="t('menuClose')" @click="closeMenu">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
            </button>
          </div>
          <RouterLink v-for="n in items" :key="n.to" :to="n.to" class="d-item">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="n.d" /></svg>
            <span class="nav-label">{{ t('nav.' + n.key) }}</span>
            <span v-if="n.later" class="badge">{{ t('later') }}</span>
          </RouterLink>
          <RouterLink to="/guide" class="d-item">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2zM22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z" /></svg>
            <span class="nav-label">{{ t('guide.open') }}</span>
          </RouterLink>
          <div class="d-fb"><FeedbackButton /></div>
          <RouterLink to="/settings" class="d-item">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="GEAR" /></svg>
            <span class="nav-label">{{ t('settings.h') }}</span>
          </RouterLink>
          <button type="button" class="d-item out" @click="logout">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" /></svg>
            <span class="nav-label">{{ t('signOut') }}</span>
          </button>
        </nav>
      </div>
    </Teleport>

    <p v-if="!online" class="offline" role="status">{{ t('offline') }}</p>
    <main class="main" :style="{ zoom: big ? 1.15 : 1 }"><RouterView /></main>
    <nav class="tabbar" :aria-label="t('menu')">
      <RouterLink v-for="x in tabs" :key="x.key" :to="x.to" class="tb" :class="{ on: curTab === x.key, plus: x.key === 'book' }" :aria-current="curTab === x.key ? 'page' : undefined">
        <span class="tb-icon"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" :stroke-width="x.key === 'book' ? 2.4 : 1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="ICON[x.key]" /></svg></span>
        {{ t('tab.' + x.key) }}
        <span v-if="x.key === 'approve' && toDecide" class="tb-dot">{{ kmNum(toDecide) }}</span>
      </RouterLink>
    </nav>
  </div>
</template>

<style scoped>
.offline { flex-basis: 100%; margin: 0; padding: 10px 16px; background: #FFF4D6; color: #6B4A00; font-size: 14px; font-weight: 600; line-height: 1.6; text-align: center; }
.topbar { display: none; }
.shell { min-height: 100vh; display: flex; flex-wrap: wrap; background: var(--bg); }
.side { flex: 1 1 240px; max-width: 100%; box-sizing: border-box; background: var(--surface); border-right: 1px solid var(--line); padding: 24px 16px; display: flex; flex-direction: column; gap: 4px; }
.brand { display: flex; align-items: center; gap: 10px; padding: 0 8px 18px; }
/* The NIS logo has square corners and a thin frame: never round or crop it. */
.brand img { width: 48px; height: 48px; object-fit: contain; flex: none; }
.brand p { margin: 0; }
.brand-name { font-size: 14px; font-weight: 700; color: var(--accent); line-height: 1.6; }
.brand-sub { font-size: 12px; color: var(--muted); }
.nav-item { display: flex; align-items: center; gap: 12px; min-height: 44px; padding: 0 12px; border-radius: 10px; text-decoration: none; font-size: 15px; font-weight: 500; color: var(--ink-2); }
.nav-item:hover { background: var(--hover); color: var(--ink-2); }
.nav-item.router-link-exact-active { background: var(--accent-soft); color: var(--accent-dark); font-weight: 600; }
.nav-label { flex: 1; }
.badge { padding: 1px 7px; border-radius: 6px; background: var(--line-soft); color: var(--ink-3); font-size: 11.5px; font-weight: 600; }
.side-foot { margin-top: auto; padding-top: 14px; border-top: 1px solid var(--line-soft); display: flex; flex-direction: column; gap: 10px; }
.guide-link { display: flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 12px; border: 1px solid var(--line); border-radius: 10px; background: var(--surface); color: var(--ink); font-size: 13.5px; font-weight: 600; text-decoration: none; }
.guide-link:hover { background: var(--hover); color: var(--ink); }
.guide-link.router-link-exact-active { background: var(--accent-soft); color: var(--accent-dark); }
.me { display: flex; align-items: center; gap: 10px; min-width: 0; }
.avatar { width: 36px; height: 36px; border-radius: 50%; background: #E3F2FA; color: #005A8C; font-size: 14px; font-weight: 700; display: flex; align-items: center; justify-content: center; flex: none; }
.me-text { min-width: 0; }
.me-text p { margin: 0; }
.me-name { font-size: 14px; font-weight: 600; }
.me-rank { font-size: 12px; color: var(--muted); }
.logout { margin-left: auto; width: 44px; min-height: 44px; padding: 0; border: 0; border-radius: 8px; background: transparent; color: var(--muted); display: flex; align-items: center; justify-content: center; flex: none; }
.logout:hover { background: var(--hover); }
.main { flex: 999 1 560px; min-width: 0; box-sizing: border-box; padding: 28px 36px 40px; display: flex; flex-direction: column; gap: 22px; }
.tabbar { display: none; }

/* menu drawer: slides in from the right. */
.drawer-back { position: fixed; inset: 0; z-index: 40; background: rgba(10, 12, 16, 0.45); display: flex; justify-content: flex-end; }
.drawer { width: min(320px, 86vw); height: 100%; overflow-y: auto; background: var(--surface); color: var(--ink); padding: calc(10px + env(safe-area-inset-top)) 12px calc(20px + env(safe-area-inset-bottom)); display: flex; flex-direction: column; gap: 2px; box-shadow: -8px 0 24px rgba(0, 0, 0, 0.18); animation: slide-in 0.18s ease-out; }
@keyframes slide-in { from { transform: translateX(100%); } to { transform: none; } }
@media (prefers-reduced-motion: reduce) { .drawer { animation: none; } }
.drawer-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 4px 4px 12px; margin-bottom: 6px; border-bottom: 1px solid var(--line-soft); }
.d-item { display: flex; align-items: center; gap: 12px; min-height: 48px; padding: 0 12px; border: 0; border-radius: 10px; background: transparent; color: var(--ink-2); text-decoration: none; font-size: 15px; font-weight: 500; text-align: left; width: 100%; }
.d-item:hover { background: var(--hover); color: var(--ink-2); }
.d-item.router-link-exact-active { background: var(--accent-soft); color: var(--accent-dark); font-weight: 600; }
.d-item.out { color: #C93A3A; }
.d-fb { margin: 6px 0; }
.icon-btn { position: relative; width: 44px; height: 44px; flex: none; display: grid; place-items: center; border: 0; border-radius: 10px; background: transparent; color: var(--ink-2); text-decoration: none; }
.icon-btn:hover { background: var(--hover); color: var(--ink-2); }
.dot { position: absolute; top: 4px; right: 2px; min-width: 18px; height: 18px; padding: 0 5px; border-radius: 999px; background: #C93A3A; color: #FFFFFF; font-size: 11px; font-weight: 700; display: grid; place-items: center; }

/* Phone: no sidebar; header with the bell and menu buttons, and a bottom bar with three or five places. */
@media (max-width: 760px) {
  .side { display: none; }
  /* Header row keeps its own height: without this a short page (e.g. no approvals) stretches it to fill the screen. */
  .shell { align-content: flex-start; }
  .topbar { display: flex; position: sticky; top: 0; z-index: 20; flex-basis: 100%; align-items: center; gap: 4px; padding: calc(6px + env(safe-area-inset-top)) 8px 6px 14px; background: var(--surface); border-bottom: 1px solid var(--line); }
  .top-brand { flex: 1; min-width: 0; display: flex; align-items: center; gap: 10px; text-decoration: none; }
  .top-brand img { width: 38px; height: 38px; object-fit: contain; flex: none; background: #FFFFFF; }
  .top-text { min-width: 0; display: flex; flex-direction: column; line-height: 1.35; }
  .top-name { font-size: 13.5px; font-weight: 700; color: var(--accent-dark); }
  .top-en { font-size: 11px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .main { flex-basis: 100%; padding: 18px 16px calc(96px + env(safe-area-inset-bottom)); gap: 16px; }
  .tabbar { display: flex; position: fixed; left: 0; right: 0; bottom: 0; z-index: 20; padding: 6px 4px calc(8px + env(safe-area-inset-bottom)); background: var(--surface); border-top: 1px solid var(--line); }
  .tb { position: relative; flex: 1; min-height: 58px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; border-radius: 12px; color: var(--muted); text-decoration: none; font-size: 12px; font-weight: 500; }
  .tb.on { color: var(--accent); font-weight: 700; }
  .tb-icon { display: grid; place-items: center; }
  .tb.plus .tb-icon { width: 44px; height: 44px; margin-top: -18px; border-radius: 50%; background: var(--accent); color: #FFFFFF; box-shadow: 0 4px 12px rgba(26, 26, 150, 0.35); }
  .tb-dot { position: absolute; top: 4px; left: calc(50% + 6px); min-width: 18px; height: 18px; padding: 0 5px; border-radius: 999px; background: #C93A3A; color: #FFFFFF; font-size: 11px; font-weight: 700; display: grid; place-items: center; }
}
</style>
