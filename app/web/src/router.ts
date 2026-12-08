import { createRouter, createWebHistory } from 'vue-router'
import { auth } from './lib/firebase'
import { NAV } from './lib/nav'

const Placeholder = () => import('./views/PlaceholderView.vue')
// Pages that exist so far; the rest show the placeholder.
const PAGES: Record<string, () => Promise<unknown>> = {
  rooms: () => import('./views/rooms/RoomsView.vue'),
  users: () => import('./views/users/UsersView.vue'),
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
    { path: '/:rest(.*)*', redirect: '/' },
  ],
})

router.beforeEach(async (to) => {
  await auth.authStateReady()
  if (!to.meta.public && !auth.currentUser) return '/login'
  if (to.path === '/login' && auth.currentUser) return '/'
  // UX only: Firestore rules are what actually block non-Admin writes.
  if (to.meta.adminOnly && (await auth.currentUser?.getIdTokenResult())?.claims.admin !== true) return '/'
})
