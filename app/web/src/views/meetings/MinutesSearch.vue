<script setup lang="ts">
// Search in minutes and decisions (issue #28, spec M4 §1): only shared versions this person may read
// (firestore.rules: uid in readers). Loaded the first time they type, then filtered on the device.
import { collectionGroup, getDocs, limit, query, where } from 'firebase/firestore'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { dayLabel, dayOf } from '../../lib/booking'
import { db } from '../../lib/firebase'
import { num } from '../../lib/holidays'
import { searchMinutes, type MinutesVersion } from '../../lib/minutes'
import { profile } from '../../lib/session'

const { t, locale } = useI18n()
const q = ref('')
const all = ref<MinutesVersion[] | null>(null)
const failed = ref(false)
let loading: Promise<void> | null = null
function load() {
  const uid = profile.value?.uid
  if (!uid || loading) return
  loading = getDocs(query(collectionGroup(db, 'versions'), where('readers', 'array-contains', uid), limit(500)))
    .then((s) => { all.value = s.docs.map((d) => d.data() as MinutesVersion) })
    .catch(() => { failed.value = true; all.value = [] })
}
const hits = computed(() => (all.value && q.value.trim() ? searchMinutes(all.value, q.value) : []))
</script>

<template>
  <section class="card col">
    <h2 class="h2">{{ t('mt.mn.searchH') }}</h2>
    <label class="field"><span class="sr">{{ t('mt.mn.searchH') }}</span>
      <input v-model="q" type="search" class="input" :placeholder="t('mt.mn.searchPh')" @focus="load" @input="load" />
    </label>
    <p v-if="failed" class="err-text">{{ t('mt.mn.err.generic') }}</p>
    <p v-else-if="q.trim() && all && !hits.length" class="note">{{ t('mt.mn.searchNone') }}</p>
    <p v-else-if="hits.length" class="note" role="status">{{ t('mt.mn.searchN', { n: num(hits.length, locale) }) }}</p>
    <RouterLink v-for="h in hits" :key="h.bookingId" :to="`/meetings/${h.bookingId}?tab=min`" class="row">
      <span class="grow">
        <strong>{{ h.title }}</strong>
        <span class="sub">{{ dayLabel(dayOf(h.start), locale, false) }}<template v-if="h.topic"> · {{ h.topic }}</template></span>
        <span class="snip" :class="{ dec: h.isDecision }"><b v-if="h.isDecision">{{ t('mt.mn.decisionL') }}</b> {{ h.snippet }}</span>
      </span>
    </RouterLink>
  </section>
</template>

<style scoped>
.col { display: flex; flex-direction: column; gap: 8px; }
.row { display: flex; gap: 12px; padding: 12px 0; border-top: 1px solid var(--line-soft); color: var(--ink); text-decoration: none; }
.row:hover strong { color: var(--accent); }
.grow { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.sub { font-size: 12.5px; color: var(--muted); }
.snip { font-size: 13.5px; line-height: 1.7; color: var(--ink-2); }
.snip.dec { color: #2F5E1D; }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
</style>
