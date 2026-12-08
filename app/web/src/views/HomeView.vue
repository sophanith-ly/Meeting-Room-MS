<script setup lang="ts">
import { useI18n } from 'vue-i18n'
const { t } = useI18n()
</script>

<template>
  <section class="card"><h1>{{ t('nav.home') }}</h1><p class="hint">{{ t('soon', { m: 'M1' }) }}</p></section>
</template>
