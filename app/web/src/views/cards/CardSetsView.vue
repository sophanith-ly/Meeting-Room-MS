<script setup lang="ts">
// Attendee cards (issue #35), in the main menu: the card lists one can edit, a new list on its own (before any
// meeting exists), and the meetings one organises or takes attendance for, to make their list.
import { collection, getDocs, query, where } from 'firebase/firestore'
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import type { Roster } from '../../lib/attendance'
import type { CardSet } from '../../lib/cardSets'
import { db } from '../../lib/firebase'
import { num } from '../../lib/holidays'
import { dateLong } from '../../lib/letter'
import { user } from '../../lib/session'

const { t, locale } = useI18n()
const n = (v: number) => num(v, locale.value)
const lists = ref<(CardSet & { id: string })[] | null>(null)
const meetings = ref<(Roster & { id: string })[] | null>(null)
const failed = ref(false)

onMounted(async () => {
  const me = user.value?.uid
  if (!me) return
  try {
    const [ls, rs] = await Promise.all([
      getDocs(query(collection(db, 'cardSets'), where('editors', 'array-contains', me))),
      getDocs(query(collection(db, 'rosters'), where('scanners', 'array-contains', me))),
    ])
    lists.value = ls.docs.map((d) => ({ id: d.id, ...(d.data() as CardSet) })).sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0))
    const since = Date.now() - 2 * 86400e3
    meetings.value = rs.docs
      .map((d) => ({ id: d.id, ...(d.data() as Roster) }))
      .filter((r) => r.status === 'approved' && (r.slots?.[r.slots.length - 1]?.end ?? 0) >= since)
      .sort((a, b) => a.slots[0].start - b.slots[0].start)
  } catch {
    failed.value = true
  }
})
const listIds = computed(() => new Set((lists.value ?? []).map((l) => l.id)))
const dateOf = (d: string) => (d ? dateLong(Date.parse(`${d}T12:00:00+07:00`), false) : '')
</script>

<template>
  <header class="head">
    <div class="grow">
      <h1 class="page-title">{{ t('nav.cards') }}</h1>
      <p class="muted">{{ t('mt.cards.list.sub') }}</p>
    </div>
    <RouterLink to="/cards/new" class="btn btn-primary">{{ t('mt.cards.list.new') }}</RouterLink>
  </header>
  <p v-if="failed" class="banner banner-err">{{ t('mt.cards.list.err.unknown') }}</p>

  <section class="card col">
    <h2 class="h2">{{ t('mt.cards.list.mine') }}</h2>
    <p v-if="lists === null" class="note">{{ t('mt.cards.loading') }}</p>
    <p v-else-if="!lists.length" class="note">{{ t('mt.cards.list.none') }}</p>
    <RouterLink v-for="l in lists ?? []" :key="l.id" :to="`/cards/${l.id}`" class="item">
      <span class="col grow">
        <span class="nm">{{ l.title }}</span>
        <span class="sub">{{ [dateOf(l.date), l.place].filter(Boolean).join(' · ') }}</span>
      </span>
      <span v-if="l.bookingId" class="chip chip-ok">{{ t('mt.cards.list.meetingChip') }}</span>
      <span class="chip chip-off">{{ t('mt.cards.list.count', { n: n(l.people.length) }) }}</span>
    </RouterLink>
  </section>

  <section class="card col">
    <h2 class="h2">{{ t('mt.cards.list.meetings') }}</h2>
    <p class="note">{{ t('mt.cards.list.meetingsNote') }}</p>
    <p v-if="meetings === null" class="note">{{ t('mt.cards.loading') }}</p>
    <p v-else-if="!meetings.length" class="note">{{ t('mt.cards.list.noMeetings') }}</p>
    <RouterLink v-for="m in meetings ?? []" :key="m.id" :to="`/cards/${m.id}?meeting=1`" class="item">
      <span class="col grow">
        <span class="nm">{{ m.title }}</span>
        <span class="sub">{{ dateLong(m.slots[0].start, false) }}<template v-if="m.roomName"> · {{ m.roomName }}</template></span>
      </span>
      <span class="chip" :class="listIds.has(m.id) ? 'chip-ok' : 'chip-warn'">{{ listIds.has(m.id) ? t('mt.cards.list.hasList') : t('mt.cards.list.makeList') }}</span>
    </RouterLink>
  </section>
</template>

<style scoped>
.head { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 12px; margin-bottom: 4px; }
.grow { flex: 1; min-width: 0; }
.h2 { margin: 0; }
.note { margin: 0; font-size: 14px; color: var(--muted); line-height: 1.7; }
.item { display: flex; align-items: center; gap: 10px; min-height: 56px; padding: 8px 4px; border-top: 1px solid var(--line, #E3E6EC); color: inherit; text-decoration: none; }
.item:hover { background: #F7F8FA; }
.nm { font-weight: 600; }
.sub { font-size: 14px; color: var(--muted); }
.col { display: flex; flex-direction: column; }
</style>
