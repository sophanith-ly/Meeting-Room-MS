<script setup lang="ts">
// "/docs" (issue #7): the files of the meetings I am on, newest meetings first. Opening one goes to its Files tab.
import { collection, doc, getDoc, getDocs, limit, orderBy, query, where } from 'firebase/firestore'
import { ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { dayLabel, dayOf } from '../../lib/booking'
import { badgeOf, sizeLabel, sortFiles, type MeetingFile } from '../../lib/files'
import { db } from '../../lib/firebase'
import { profile } from '../../lib/session'

const { t, locale } = useI18n()
interface Group { id: string; title: string; start: number; files: MeetingFile[] }
const groups = ref<Group[]>([])
const loading = ref(true)
const day = (ms: number) => dayLabel(dayOf(ms), locale.value)

watch(() => profile.value?.uid, async (uid) => {
  if (!uid) return
  loading.value = true
  const bs = await getDocs(query(collection(db, 'bookings'), where('people', 'array-contains', uid), orderBy('start', 'desc'), limit(40))).catch(() => null)
  const out: Group[] = []
  await Promise.all((bs?.docs ?? []).map(async (b) => {
    const fs = await getDocs(collection(db, 'bookingDetails', b.id, 'files')).catch(() => null)
    if (!fs?.size) return
    const det = await getDoc(doc(db, 'bookingDetails', b.id)).catch(() => null)
    out.push({ id: b.id, title: String(det?.get('title') ?? b.get('title') ?? ''), start: b.get('slots')?.[0]?.start ?? 0, files: sortFiles(fs.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MeetingFile, 'id'>) }))) })
  }))
  groups.value = out.sort((a, b) => b.start - a.start)
  loading.value = false
}, { immediate: true })
</script>

<template>
  <div class="page col">
    <header>
      <h1 class="h1">{{ t('fl.docsH') }}</h1>
      <p class="note">{{ t('fl.docsSub') }}</p>
    </header>
    <p v-if="loading" class="note">{{ t('fl.loading') }}</p>
    <p v-else-if="!groups.length" class="card note">{{ t('fl.docsNone') }}</p>
    <section v-for="g in groups" :key="g.id" class="card col">
      <RouterLink :to="`/meetings/${g.id}?tab=files`" class="mt"><strong>{{ g.title }}</strong><span class="sub">{{ day(g.start) }}</span></RouterLink>
      <RouterLink v-for="f in g.files" :key="f.id" :to="`/meetings/${g.id}?tab=files`" class="row">
        <span class="badge" :style="{ background: badgeOf(f.ext).bg, color: badgeOf(f.ext).fg }" aria-hidden="true">{{ badgeOf(f.ext).label }}</span>
        <span class="grow"><span class="name">{{ f.name }}</span><span class="sub">{{ sizeLabel(f.size) }} · {{ f.byName }} · v{{ f.v }}</span></span>
        <span v-if="f.secret" class="chip">{{ t('fl.viewOnly') }}</span>
      </RouterLink>
    </section>
  </div>
</template>

<style scoped>
.col { display: flex; flex-direction: column; gap: 10px; }
.page { gap: 16px; }
.mt { display: flex; flex-wrap: wrap; align-items: baseline; gap: 10px; color: inherit; text-decoration: none; font-size: 16px; }
.row { display: flex; align-items: center; gap: 10px; min-height: 44px; padding: 6px 0; border-top: 1px solid var(--line-soft); color: inherit; text-decoration: none; }
.row:hover .name { color: var(--accent); }
.badge { width: 36px; height: 36px; border-radius: 9px; font-size: 10.5px; font-weight: 700; display: flex; align-items: center; justify-content: center; flex: none; }
.grow { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.name { font-size: 14px; font-weight: 600; overflow-wrap: anywhere; }
.sub { font-size: 12.5px; color: var(--muted); }
.chip { background: var(--line-soft); color: var(--ink-2); }
</style>
