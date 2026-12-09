<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import BlocksTab from './BlocksTab.vue'
import CardTemplatesTab from './CardTemplatesTab.vue'
import EquipmentTab from './EquipmentTab.vue'
import HolidaysTab from './HolidaysTab.vue'
import IssuesTab from './IssuesTab.vue'
import RoomsTab from './RoomsTab.vue'
import RulesTab from './RulesTab.vue'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
// Room problems come with M4.
const TABS = ['rooms', 'blocks', 'issues', 'equipment', 'rules', 'holidays', 'cards'] as const
const tab = computed(() => (TABS as readonly string[]).includes(String(route.query.tab)) ? String(route.query.tab) : 'rooms')
const pick = (id: string) => router.replace({ query: id === 'rooms' ? {} : { tab: id } })
</script>

<template>
  <header>
    <h1 class="page-title">{{ t('nav.rooms') }}</h1>
    <p class="muted">{{ t('rm.sub') }}</p>
  </header>
  <div role="tablist" class="tabs">
    <button v-for="id in TABS" :key="id" type="button" role="tab" :aria-selected="tab === id" @click="pick(id)">{{ id === 'blocks' ? t('bk.blk.tab') : id === 'issues' ? t('ri.tab') : id === 'equipment' ? t('bk.eq.tab') : id === 'cards' ? t('mt.cards.def.tab') : t('rm.tabs.' + id) }}</button>
  </div>
  <RoomsTab v-if="tab === 'rooms'" />
  <BlocksTab v-else-if="tab === 'blocks'" />
  <IssuesTab v-else-if="tab === 'issues'" />
  <EquipmentTab v-else-if="tab === 'equipment'" />
  <RulesTab v-else-if="tab === 'rules'" />
  <CardTemplatesTab v-else-if="tab === 'cards'" />
  <HolidaysTab v-else />
</template>
