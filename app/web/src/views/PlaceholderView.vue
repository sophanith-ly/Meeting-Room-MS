<script setup lang="ts">
import { useI18n } from 'vue-i18n'
defineProps<{ navKey: string; milestone: string }>()
const { t } = useI18n()
</script>

<template>
  <h1 class="page-title">{{ t('nav.' + navKey) }}</h1>
  <section class="card"><p class="muted">{{ t('soon', { m: milestone }) }}</p></section>
</template>
