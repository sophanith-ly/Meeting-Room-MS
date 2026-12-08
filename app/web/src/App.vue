<script setup lang="ts">
import { onAuthStateChanged, signOut, type User } from 'firebase/auth'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { auth } from './lib/firebase'

const { t, locale } = useI18n()
const router = useRouter()
const user = ref<User | null>(null)
onAuthStateChanged(auth, (u) => (user.value = u))

function toggleLang() {
  locale.value = locale.value === 'km' ? 'en' : 'km'
  localStorage.setItem('lang', locale.value)
  document.documentElement.lang = locale.value
}

async function logout() {
  await signOut(auth)
  await router.replace('/login')
}
</script>

<template>
  <header class="bar">
    <strong>NIS · {{ t('app') }}</strong>
    <nav v-if="user">
      <RouterLink to="/">{{ t('nav.home') }}</RouterLink>
      <RouterLink to="/rooms">{{ t('nav.rooms') }}</RouterLink>
      <RouterLink to="/booking">{{ t('nav.booking') }}</RouterLink>
      <RouterLink to="/schedule">{{ t('nav.schedule') }}</RouterLink>
    </nav>
    <span v-else class="spacer" />
    <button type="button" class="lang" @click="toggleLang">{{ t('lang') }}</button>
    <button v-if="user" type="button" @click="logout">{{ t('login.signOut') }}</button>
  </header>
  <main><RouterView /></main>
</template>
