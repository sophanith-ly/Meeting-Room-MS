import { createRouter, createWebHistory } from 'vue-router'
import { auth } from './lib/firebase'
import { NAV } from './lib/nav'
import { claimsOf } from './lib/session'

const Placeholder = () => import('./views/PlaceholderView.vue')
// Pages that exist so far; the rest show the placeholder.
const PAGES: Record<string, () => Promise<unknown>> = {
  dashboard: () => import('./views/DashboardView.vue'),
  myschedule: () => import('./views/schedule/MyScheduleView.vue'),
  leaders: () => import('./views/schedule/LeadersView.vue'),
  booking: () => import('./views/booking/BookingView.vue'),
  rooms: () => import('./views/rooms/RoomsView.vue'),
  users: () => import('./views/users/UsersView.vue'),
  meeting: () => import('./views/meetings/MeetingsView.vue'),
  docs: () => import('./views/files/DocsView.vue'),
  cards: () => import('./views/cards/CardSetsView.vue'),
  scan: () => import('./views/scan/ScanHubView.vue'),
  services: () => import('./views/booking/ServicesView.vue'),
}

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/login', component: () => import('./views/LoginView.vue'), meta: { public: true } },
    ...NAV.map((n) => ({
      path: n.to,
      component: PAGES[n.key] ?? Placeholder,
      props: PAGES[n.key] ? {} : { navKey: n.key, milestone: n.milestone },
      meta: { adminOnly: !!n.adminOnly },
    })),
    { path: '/meetings/:id/letter', component: () => import('./views/meetings/LetterView.vue') },
    { path: '/meetings/:id/minutes/:v', component: () => import('./views/meetings/MinutesPrint.vue') },
    { path: '/meetings/:id/minutes/:v/report', component: () => import('./views/meetings/ReportPrint.vue') },
    { path: '/g/:token', component: () => import('./views/GuestCardView.vue'), meta: { public: true } },
    { path: '/v/:id', component: () => import('./views/VerifyView.vue'), meta: { public: true } },
    { path: '/cards/:id', component: () => import('./views/cards/CardSetView.vue') },
    { path: '/cards/:id/scan', component: () => import('./views/meetings/ScanView.vue') },
    { path: '/meetings/:id/cards', redirect: (to) => `/cards/${String(to.params.id)}?meeting=1` },
    { path: '/meetings/:id/scan', component: () => import('./views/meetings/ScanView.vue') },
    { path: '/meetings/:id', component: () => import('./views/meetings/MeetingView.vue') },
    { path: '/report', component: () => import('./views/rooms/ReportView.vue') },
    { path: '/notifications', component: () => import('./views/NotificationsView.vue') },
    { path: '/settings', component: () => import('./views/SettingsView.vue') },
    { path: '/account', redirect: '/settings' },
    { path: '/approvals', component: () => import('./views/booking/ApprovalsView.vue') },
    { path: '/guide', component: () => import('./views/GuideView.vue') },
    { path: '/:rest(.*)*', redirect: '/' },
  ],
})

router.beforeEach(async (to) => {
  await auth.authStateReady()
  const claims = auth.currentUser ? await claimsOf(auth.currentUser) : null
  if (!to.meta.public && !claims) return '/login'
  if (to.path === '/login' && claims) return '/'
  // UX only: Firestore rules are what actually block non-Admin writes.
  if (to.meta.adminOnly && claims?.admin !== true) return '/'
})

// After a new version is deployed, the service worker swaps in the new files; a page still running the old
// version then asks for a file that no longer exists. Load the new version once, at the page that was asked for.
router.onError((err, to) => {
  const missing = /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(String((err as Error)?.message ?? err))
  if (!missing) return
  const key = 'reloadedFor'
  if (sessionStorage.getItem(key) === to.fullPath) return // already tried: do not loop
  sessionStorage.setItem(key, to.fullPath)
  window.location.assign(to.fullPath)
})
router.afterEach(() => sessionStorage.removeItem('reloadedFor'))
