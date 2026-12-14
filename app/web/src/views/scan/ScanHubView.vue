<script setup lang="ts">
// "Scan attendance" in the main menu (issue #35): everything the signed-in person takes attendance for — meetings and
// card lists made on their own — today first, then the coming week. Each opens the same scanner (works offline).
import { collection, getDocs, query, where } from 'firebase/firestore'
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { slotOn, type Roster } from '../../lib/attendance'
import { dayOf, hmOf } from '../../lib/booking'
import { datesLine } from '../../lib/cardSets'
import { db } from '../../lib/firebase'
import { num } from '../../lib/holidays'
import { user } from '../../lib/session'

const { t, locale } = useI18n()
const n = (v: number) => num(v, locale.value)
const rosters = ref<(Roster & { id: string })[] | null>(null)
const failed = ref(false)
const today = dayOf(Date.now())
const WEEK = 7 * 86400e3

onMounted(async () => {
  const me = user.value?.uid
  if (!me) return
  try {
    const s = await getDocs(query(collection(db, 'rosters'), where('scanners', 'array-contains', me)))
    rosters.value = s.docs.map((d) => ({ id: d.id, ...(d.data() as Roster) })).filter((r) => r.status === 'approved' && r.slots?.length)
  } catch {
    failed.value = true
    rosters.value = []
  }
})

const link = (r: Roster & { id: string }) => (r.kind === 'cardSet' ? `/cards/${r.id}/scan` : `/meetings/${r.id}/scan`)
const back = (r: Roster & { id: string }) => (r.kind === 'cardSet' ? `/cards/${r.id}` : `/meetings/${r.id}?tab=att`)
const range = (r: Roster) => datesLine(dayOf(r.slots[0].start), dayOf(r.slots[r.slots.length - 1].start))
const total = (r: Roster) => r.people.length + r.guests.length
const nowList = computed(() => (rosters.value ?? []).filter((r) => slotOn(r.slots, today)).sort((a, b) => slotOn(a.slots, today)!.start - slotOn(b.slots, today)!.start))
const soon = computed(() => (rosters.value ?? [])
  .filter((r) => !slotOn(r.slots, today) && r.slots.some((s) => s.start > Date.now() && s.start < Date.now() + WEEK))
  .sort((a, b) => a.slots.find((s) => s.start > Date.now())!.start - b.slots.find((s) => s.start > Date.now())!.start))
</script>

<template>
  <header class="head">
    <h1 class="page-title">{{ t('nav.scan') }}</h1>
    <p class="muted">{{ t('mt.scanHub.sub') }}</p>
  </header>
  <p v-if="failed" class="banner banner-err">{{ t('mt.cards.list.err.unknown') }}</p>

  <section class="card col">
    <h2 class="h2">{{ t('mt.scanHub.today') }}</h2>
    <p v-if="rosters === null" class="note">{{ t('mt.cards.loading') }}</p>
    <p v-else-if="!nowList.length" class="note">{{ t('mt.scanHub.none') }}</p>
    <div v-for="r in nowList" :key="r.id" class="item">
      <span class="col grow">
        <span class="nm">{{ r.title || t('bk.secretMeeting') }}</span>
        <span class="sub">{{ [r.noLate ? '' : hmOf(slotOn(r.slots, today)!.start), r.roomName, t('mt.scanHub.people', { n: n(total(r)) })].filter(Boolean).join(' · ') }}</span>
        <span class="chip" :class="r.kind === 'cardSet' ? 'chip-off' : 'chip-ok'">{{ r.kind === 'cardSet' ? t('mt.scanHub.list') : t('mt.scanHub.meeting') }}</span>
      </span>
      <RouterLink :to="back(r)" class="btn btn-ghost">{{ t('mt.scanHub.open') }}</RouterLink>
      <RouterLink :to="link(r)" class="btn btn-primary">{{ t('mt.scanHub.scan') }}</RouterLink>
    </div>
  </section>

  <section v-if="soon.length" class="card col">
    <h2 class="h2">{{ t('mt.scanHub.soon') }}</h2>
    <p class="note">{{ t('mt.scanHub.soonNote') }}</p>
    <RouterLink v-for="r in soon" :key="r.id" :to="back(r)" class="item">
      <span class="col grow">
        <span class="nm">{{ r.title || t('bk.secretMeeting') }}</span>
        <span class="sub">{{ [range(r), r.roomName].filter(Boolean).join(' · ') }}</span>
      </span>
      <span class="chip" :class="r.kind === 'cardSet' ? 'chip-off' : 'chip-ok'">{{ r.kind === 'cardSet' ? t('mt.scanHub.list') : t('mt.scanHub.meeting') }}</span>
    </RouterLink>
  </section>
</template>

<style scoped>
.head { margin-bottom: 4px; }
.h2 { margin: 0; }
.note { margin: 0; font-size: 14px; color: var(--muted); line-height: 1.7; }
.item { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; min-height: 64px; padding: 10px 4px; border-top: 1px solid var(--line, #E3E6EC); color: inherit; text-decoration: none; }
a.item:hover { background: var(--surface-2); }
.grow { flex: 1; min-width: 200px; }
.col { display: flex; flex-direction: column; gap: 2px; }
.nm { font-weight: 600; }
.sub { font-size: 14px; color: var(--muted); }
.col .chip { align-self: flex-start; }
</style>
