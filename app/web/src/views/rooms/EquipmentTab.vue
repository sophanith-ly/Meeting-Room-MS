<script setup lang="ts">
// Portable equipment lent by ICT. Free now = total − in repair − on loan in meetings happening now.
import { addDoc, collection, deleteDoc, doc, onSnapshot, query, setDoc, Timestamp, where } from 'firebase/firestore'
import { computed, onUnmounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { LIVE, type Booking } from '../../lib/booking'
import { db } from '../../lib/firebase'
import { num } from '../../lib/holidays'

const { t, locale } = useI18n()
interface Equip { id: string; name: string; total: number; repair: number }
const items = ref<Equip[]>([])
const live = ref<Booking[]>([])
const now = Date.now()
const stops = [
  onSnapshot(collection(db, 'equipment'), (s) => (items.value = s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Equip, 'id'>) })).sort((a, b) => a.name.localeCompare(b.name)))),
  onSnapshot(query(collection(db, 'bookings'), where('start', '>=', Timestamp.fromMillis(now - 15 * 86400e3)), where('start', '<=', Timestamp.fromMillis(now))), (s) => {
    live.value = s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Booking, 'id'>) })).filter((b) => LIVE.includes(b.status) && b.slots.some((x) => x.start <= now && now < x.end))
  }),
]
onUnmounted(() => stops.forEach((f) => f()))
const onLoan = (id: string) => live.value.reduce((s, b) => s + (b.portable?.[id] ?? 0), 0)

const draft = ref<Record<string, { name: string; total: number; repair: number }>>({})
const row = (e: Equip) => (draft.value[e.id] ??= { name: e.name, total: e.total, repair: e.repair })
const isBad = (x: { name: string; total: number; repair: number }) =>
  !x.name.trim() || !Number.isInteger(x.total) || !Number.isInteger(x.repair) || x.total < 0 || x.repair < 0 || x.repair > x.total || x.total > 500
const changed = (e: Equip) => { const d = draft.value[e.id]; return !!d && (d.name !== e.name || d.total !== e.total || d.repair !== e.repair) }
const status = ref<'' | 'saved' | 'error' | 'bad'>('')
async function save(e: Equip) {
  const d = row(e)
  if (isBad(d)) return void (status.value = 'bad')
  try {
    await setDoc(doc(db, 'equipment', e.id), { name: d.name.trim(), total: d.total, repair: d.repair })
    delete draft.value[e.id]
    status.value = 'saved'
  } catch {
    status.value = 'error'
  }
}
const add = ref({ name: '', total: 1, repair: 0 })
async function create() {
  if (isBad(add.value)) return void (status.value = 'bad')
  try {
    await addDoc(collection(db, 'equipment'), { ...add.value, name: add.value.name.trim() })
    add.value = { name: '', total: 1, repair: 0 }
    status.value = 'saved'
  } catch {
    status.value = 'error'
  }
}
const armed = ref('')
async function remove(e: Equip) {
  if (armed.value !== e.id) return void (armed.value = e.id)
  armed.value = ''
  await deleteDoc(doc(db, 'equipment', e.id)).catch(() => (status.value = 'error'))
}
const n = (v: number) => num(v, locale.value)
const sorted = computed(() => items.value)
</script>

<template>
  <section class="card box">
    <h2 class="h2">{{ t('bk.eq.h') }}</h2>
    <p class="note">{{ t('bk.eq.note') }}</p>
    <p v-if="status === 'error'" class="banner banner-err" role="alert">{{ t('bk.errSave') }}</p>
    <p v-else-if="status === 'bad'" class="banner banner-err" role="alert">{{ t('bk.eq.bad') }}</p>
    <p v-else-if="status === 'saved'" class="banner banner-ok" role="status">{{ t('bk.saved') }}</p>
    <table class="tbl">
      <thead><tr><th>{{ t('bk.eq.name') }}</th><th>{{ t('bk.eq.total') }}</th><th>{{ t('bk.eq.repair') }}</th><th>{{ t('bk.eq.free') }}</th><th /></tr></thead>
      <tbody>
        <tr v-for="e in sorted" :key="e.id">
          <td><input v-model="row(e).name" class="input" type="text" maxlength="60" :aria-label="t('bk.eq.name')" /></td>
          <td><input v-model.number="row(e).total" class="input num" type="number" min="0" max="500" :aria-label="t('bk.eq.total')" /></td>
          <td><input v-model.number="row(e).repair" class="input num" type="number" min="0" :max="row(e).total" :aria-label="t('bk.eq.repair')" /></td>
          <td class="free">{{ n(Math.max(0, e.total - e.repair - onLoan(e.id))) }}</td>
          <td class="acts">
            <button v-if="changed(e)" type="button" class="btn btn-primary tiny" @click="save(e)">{{ t('bk.eq.save') }}</button>
            <button type="button" class="btn tiny" :class="armed === e.id ? 'btn-danger solid' : 'btn-ghost'" @click="remove(e)" @blur="armed = ''">{{ armed === e.id ? t('bk.eq.removeYes') : t('bk.eq.remove') }}</button>
          </td>
        </tr>
        <tr class="new">
          <td><input v-model="add.name" class="input" type="text" maxlength="60" :placeholder="t('bk.eq.namePh')" :aria-label="t('bk.eq.name')" /></td>
          <td><input v-model.number="add.total" class="input num" type="number" min="0" max="500" :aria-label="t('bk.eq.total')" /></td>
          <td><input v-model.number="add.repair" class="input num" type="number" min="0" :aria-label="t('bk.eq.repair')" /></td>
          <td />
          <td class="acts"><button type="button" class="btn btn-primary tiny" :disabled="!add.name.trim()" @click="create">{{ t('bk.eq.add') }}</button></td>
        </tr>
      </tbody>
    </table>
    <p v-if="!items.length" class="note">{{ t('bk.eq.none') }}</p>
  </section>
</template>

<style scoped>
.box { display: flex; flex-direction: column; gap: 10px; max-width: 860px; overflow-x: auto; }
.tbl { width: 100%; border-collapse: collapse; font-size: 14px; }
th { text-align: left; font-size: 12.5px; color: var(--muted); font-weight: 600; padding: 8px 6px; border-bottom: 1px solid var(--line); }
td { padding: 8px 6px; border-bottom: 1px solid var(--line-soft); }
.num { width: 90px; }
.free { font-weight: 700; }
.acts { display: flex; gap: 6px; justify-content: flex-end; }
.new td { background: var(--surface-2); }
.tiny { min-height: 44px; padding: 0 12px; font-size: 13px; }
</style>
