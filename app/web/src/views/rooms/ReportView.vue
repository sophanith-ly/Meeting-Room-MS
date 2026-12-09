<script setup lang="ts">
// /report?room=ID (issue #11): where the QR at a room's door leads. Report a problem and follow my own reports.
import { collection, onSnapshot, orderBy, query, where } from 'firebase/firestore'
import { computed, onUnmounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import { dayLabel, dayOf, hmOf } from '../../lib/booking'
import { db } from '../../lib/firebase'
import type { Issue } from '../../lib/issues'
import { profile } from '../../lib/session'
import ReportIssue from './ReportIssue.vue'

const { t, locale } = useI18n()
const route = useRoute()
const rooms = ref<{ id: string; name: string }[]>([])
const mine = ref<Issue[]>([])
const stops: (() => void)[] = []
stops.push(onSnapshot(collection(db, 'rooms'), (s) => {
  rooms.value = s.docs.filter((d) => d.get('active') !== false).map((d) => ({ id: d.id, name: String(d.get('name') ?? d.id) })).sort((a, b) => a.name.localeCompare(b.name))
}))
let stopMine: (() => void) | null = null
watch(() => profile.value?.uid, (uid) => {
  stopMine?.()
  if (!uid) return
  stopMine = onSnapshot(query(collection(db, 'roomIssues'), where('by', '==', uid), orderBy('at', 'desc')), (s) => {
    mine.value = s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Issue, 'id'>) }))
  }, () => (mine.value = []))
}, { immediate: true })
onUnmounted(() => [...stops, stopMine ?? (() => undefined)].forEach((f) => f()))

const roomId = computed(() => (rooms.value.some((r) => r.id === route.query.room) ? String(route.query.room) : ''))
const roomName = computed(() => rooms.value.find((r) => r.id === roomId.value)?.name ?? '')
const when = (ms: number) => `${dayLabel(dayOf(ms), locale.value, false)} ${hmOf(ms)}`
const CHIP: Record<string, string> = { new: 'chip-warn', sent: 'chip-plain', blocked: 'chip-off', fixed: 'chip-ok' }
</script>

<template>
  <header class="top">
    <h1 class="page-title">{{ t('ri.h') }}</h1>
    <p class="muted">{{ t('ri.pageSub') }}</p>
  </header>
  <div class="wrap">
    <ReportIssue class="grow" :room-id="roomId" :room-name="roomName" :rooms="rooms" :open="true" />
    <section class="card col grow" aria-labelledby="ri-mine">
      <h2 id="ri-mine" class="h2">{{ t('ri.mine') }}</h2>
      <p v-if="!mine.length" class="note">{{ t('ri.mineNone') }}</p>
      <div v-for="i in mine" :key="i.id" class="item">
        <span class="body">
          <strong>{{ i.roomName }} · {{ t('ri.kind.' + i.kind) }}</strong>
          <span v-if="i.note" class="sub">{{ i.note }}</span>
          <span class="sub">{{ when(i.at) }}</span>
        </span>
        <span class="chip" :class="CHIP[i.state]">{{ t('ri.state.' + i.state) }}</span>
      </div>
    </section>
  </div>
</template>

<style scoped>
.top { margin-bottom: 16px; }
.wrap { display: flex; flex-wrap: wrap; gap: 20px; align-items: flex-start; }
.grow { flex: 1 1 360px; min-width: 0; }
.col { display: flex; flex-direction: column; gap: 10px; }
.item { display: flex; gap: 12px; align-items: center; padding: 10px 12px; border: 1px solid var(--line); border-radius: 12px; }
.body { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.sub { font-size: 12.5px; color: var(--muted); overflow-wrap: anywhere; }
</style>
