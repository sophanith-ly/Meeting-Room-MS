<script setup lang="ts">
import { useI18n } from 'vue-i18n'

const { t, locale } = useI18n()
function toggleLang() {
  locale.value = locale.value === 'km' ? 'en' : 'km'
  localStorage.setItem('lang', locale.value)
  document.documentElement.lang = locale.value
}
</script>

<template>
  <header class="bar">
    <strong>NIS · {{ t('app') }}</strong>
    <nav>
      <RouterLink to="/">{{ t('nav.home') }}</RouterLink>
      <RouterLink to="/rooms">{{ t('nav.rooms') }}</RouterLink>
      <RouterLink to="/booking">{{ t('nav.booking') }}</RouterLink>
      <RouterLink to="/schedule">{{ t('nav.schedule') }}</RouterLink>
    </nav>
    <button type="button" class="lang" @click="toggleLang">{{ t('lang') }}</button>
  </header>
  <main><RouterView /></main>
</template>
