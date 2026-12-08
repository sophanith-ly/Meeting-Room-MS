import { createRouter, createWebHistory } from 'vue-router'
import { auth } from './lib/firebase'
import { NAV } from './lib/nav'

const Placeholder = () => import('./views/PlaceholderView.vue')

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/login', component: () => import('./views/LoginView.vue'), meta: { public: true } },
    ...NAV.map((n) => ({ path: n.to, component: Placeholder, props: { navKey: n.key, milestone: n.milestone } })),
    { path: '/:rest(.*)*', redirect: '/' },
  ],
})

router.beforeEach(async (to) => {
  await auth.authStateReady()
  if (!to.meta.public && !auth.currentUser) return '/login'
  if (to.path === '/login' && auth.currentUser) return '/'
})
