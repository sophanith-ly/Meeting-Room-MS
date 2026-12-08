<script setup lang="ts">
import { useI18n } from 'vue-i18n'
defineProps<{ title: string; milestone: string }>()
const { t } = useI18n()
</script>

<template>
  <section class="card"><h1>{{ t(title) }}</h1><p class="hint">{{ t('soon', { m: milestone }) }}</p></section>
</template>
