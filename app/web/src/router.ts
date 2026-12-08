import { createRouter, createWebHistory } from 'vue-router'
import { auth } from './lib/firebase'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/login', component: () => import('./views/LoginView.vue'), meta: { public: true } },
    { path: '/', component: () => import('./views/HomeView.vue') },
    { path: '/rooms', component: () => import('./views/PlaceholderView.vue'), props: { title: 'nav.rooms', milestone: 'M1' } },
    { path: '/booking', component: () => import('./views/PlaceholderView.vue'), props: { title: 'nav.booking', milestone: 'M2' } },
    { path: '/schedule', component: () => import('./views/PlaceholderView.vue'), props: { title: 'nav.schedule', milestone: 'M4' } },
  ],
})

router.beforeEach(async (to) => {
  await auth.authStateReady()
  if (!to.meta.public && !auth.currentUser) return '/login'
})
