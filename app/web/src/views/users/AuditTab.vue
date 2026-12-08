<script setup lang="ts">
import { collection, limit, onSnapshot, orderBy, query, Timestamp } from 'firebase/firestore'
import { computed, onUnmounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { db } from '../../lib/firebase'
import { num, rangeLabel } from '../../lib/holidays'
import type { Staff } from './types'

const props = defineProps<{ staff: Staff[] }>()
const { t, te, locale } = useI18n()
const items = ref<{ id: string; action: string; uid: string; at: Date | null; data: Record<string, unknown> }[]>([])
const loaded = ref(false)

// auditLog is written only by Cloud Functions; Admin can read it (firestore.rules).
const stop = onSnapshot(query(collection(db, 'auditLog'), orderBy('at', 'desc'), limit(100)), (s) => {
  items.value = s.docs.map((d) => {
    const at = d.get('at')
    return { id: d.id, action: String(d.get('action') ?? ''), uid: String(d.get('uid') ?? ''), at: at instanceof Timestamp ? at.toDate() : null, data: d.data() }
  })
  loaded.value = true
})
onUnmounted(stop)

const names = computed(() => new Map(props.staff.map((s) => [s.id, s.name ?? s.id])))
function when(d: Date | null) {
  if (!d) return ''
  const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  return `${rangeLabel(day, day, locale.value)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}
function what(i: (typeof items.value)[number]) {
  if (!te('us.act.' + i.action)) return i.action
  const n = (k: string) => num(Number(i.data[k] ?? 0), locale.value)
  return t('us.act.' + i.action, { new: n('new'), changed: n('changed'), skipped: n('skipped'), deactivated: n('deactivated') })
}
</script>

<template>
  <section class="card audit">
    <h2 class="h2">{{ t('us.audit') }}</h2>
    <p class="note">{{ t('us.auditNote') }}</p>
    <p v-if="!loaded" class="note">{{ t('us.loading') }}</p>
    <p v-else-if="!items.length" class="note">{{ t('us.auditEmpty') }}</p>
    <div v-for="i in items" :key="i.id" class="row">
      <span class="when">{{ when(i.at) }}</span>
      <span class="who">{{ names.get(i.uid) ?? i.uid }}</span>
      <span class="what">{{ what(i) }}</span>
    </div>
  </section>
</template>

<style scoped>
.audit { display: flex; flex-direction: column; gap: 4px; }
.audit > .note { margin-bottom: 6px; }
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; padding: 12px 0; border-top: 1px solid #EEF1F3; font-size: 13.5px; }
.when { width: 120px; flex: none; color: var(--muted); font-variant-numeric: tabular-nums; }
.who { width: 150px; flex: none; font-weight: 600; }
.what { flex: 1 1 240px; line-height: 1.6; }
</style>
