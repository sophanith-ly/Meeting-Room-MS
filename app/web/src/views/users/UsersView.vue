<script setup lang="ts">
import { collection, onSnapshot } from 'firebase/firestore'
import { computed, onUnmounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { db } from '../../lib/firebase'
import AuditTab from './AuditTab.vue'
import ImportTab from './ImportTab.vue'
import LeaversTab from './LeaversTab.vue'
import PermsTab from './PermsTab.vue'
import StaffTab from './StaffTab.vue'
import type { Dept, Staff } from './types'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const TABS = ['staff', 'import', 'perm', 'leave', 'audit'] as const
const tab = computed(() => ((TABS as readonly string[]).includes(String(route.query.tab)) ? String(route.query.tab) : 'staff'))
const pick = (id: string) => router.replace({ query: id === 'staff' ? {} : { tab: id } })

// Shared by the tabs: the staff list and departments, live.
const staff = ref<Staff[]>([])
const depts = ref<Record<string, Dept>>({})
const loaded = ref(false)
const stops = [
  onSnapshot(collection(db, 'users'), (s) => {
    staff.value = s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Staff, 'id'>) }))
    loaded.value = true
  }),
  onSnapshot(collection(db, 'departments'), (s) => {
    depts.value = Object.fromEntries(s.docs.map((d) => [d.id, d.data() as Dept]))
  }),
]
onUnmounted(() => stops.forEach((f) => f()))
</script>

<template>
  <header>
    <h1 class="page-title">{{ t('nav.users') }}</h1>
    <p class="muted">{{ t('us.sub') }}</p>
  </header>
  <div role="tablist" class="tabs">
    <button v-for="id in TABS" :key="id" type="button" role="tab" :aria-selected="tab === id" @click="pick(id)">{{ t('us.tabs.' + id) }}</button>
  </div>
  <StaffTab v-if="tab === 'staff'" :staff="staff" :depts="depts" :loaded="loaded" />
  <ImportTab v-else-if="tab === 'import'" @done="pick('staff')" />
  <PermsTab v-else-if="tab === 'perm'" :staff="staff" :depts="depts" />
  <LeaversTab v-else-if="tab === 'leave'" :staff="staff" :depts="depts" />
  <AuditTab v-else :staff="staff" />
</template>
