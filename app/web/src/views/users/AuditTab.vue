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
  const target = names.value.get(String(i.data.target ?? '')) ?? String(i.data.target ?? '')
  const perm = (p: string) => (te('us.perm.' + p) ? t('us.perm.' + p) : p)
  if (i.action === 'staff-leave') {
    const to = names.value.get(String(i.data.to ?? '')) ?? '—'
    return t('us.act.staff-leave', { target, moved: n('moved'), cancelled: n('cancelled'), to })
  }
  if (i.action === 'perm-change') {
    const list = [...((i.data.added as string[]) ?? []).map((p) => '+ ' + perm(p)), ...((i.data.removed as string[]) ?? []).map((p) => '− ' + perm(p))]
    return t('us.act.perm-change', { target, changes: list.join(', ') })
  }
  if (i.action === 'staff-new') return t('us.act.staff-new', { target })
  if (i.action === 'staff-photo') return i.data.target ? t('us.act.staff-photo-one', { target }) : t('us.act.staff-photo', { set: n('set'), removed: n('removed') })
  if (i.action === 'dept-fill') return t('us.act.dept-fill', { d: n('depts'), o: n('offices') })
  if (i.action.startsWith('dept-')) return t('us.act.' + i.action, { name: String(i.data.name || i.data.target || '') })
  if (i.action === 'staff-edit') {
    const list = ((i.data.changes as string[]) ?? []).map((k) => (te('us.field.' + k) ? t('us.field.' + k) : k))
    return t('us.act.staff-edit', { target, changes: list.join(', ') })
  }
  if (i.action === 'acting-set' || i.action === 'acting-end') {
    const rank = te('rank.' + i.data.as) ? t('rank.' + i.data.as) : String(i.data.as ?? '')
    return t('us.act.' + i.action, { target, rank, dates: rangeLabel(String(i.data.from), String(i.data.to), locale.value, true) })
  }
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
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; padding: 12px 0; border-top: 1px solid var(--line-soft); font-size: 13.5px; }
.when { width: 120px; flex: none; color: var(--muted); font-variant-numeric: tabular-nums; }
.who { width: 150px; flex: none; font-weight: 600; }
.what { flex: 1 1 240px; line-height: 1.6; }
</style>
