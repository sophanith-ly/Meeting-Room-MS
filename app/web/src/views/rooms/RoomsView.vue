<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import HolidaysTab from './HolidaysTab.vue'
import RoomsTab from './RoomsTab.vue'
import RulesTab from './RulesTab.vue'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
// Room blocks, problems, portable equipment and approvers come with booking (M2+).
const TABS = ['rooms', 'rules', 'holidays'] as const
const tab = computed(() => (TABS as readonly string[]).includes(String(route.query.tab)) ? String(route.query.tab) : 'rooms')
const pick = (id: string) => router.replace({ query: id === 'rooms' ? {} : { tab: id } })
</script>

<template>
  <header>
    <h1 class="page-title">{{ t('nav.rooms') }}</h1>
    <p class="muted">{{ t('rm.sub') }}</p>
  </header>
  <div role="tablist" class="tabs">
    <button v-for="id in TABS" :key="id" type="button" role="tab" :aria-selected="tab === id" @click="pick(id)">{{ t('rm.tabs.' + id) }}</button>
  </div>
  <RoomsTab v-if="tab === 'rooms'" />
  <RulesTab v-else-if="tab === 'rules'" />
  <HolidaysTab v-else />
</template>
