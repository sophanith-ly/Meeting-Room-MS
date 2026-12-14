<script setup lang="ts">
import { collection, doc, getDocs, onSnapshot, query, where, writeBatch } from 'firebase/firestore'
import { computed, onUnmounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { db } from '../../lib/firebase'
import { copyToYear, daysBetween, groupHolidays, num, parseHolidayLines, rangeLabel, type Holiday, type HolidayGroup } from '../../lib/holidays'

const { t, locale } = useI18n()
const thisYear = new Date().getFullYear()
const YEARS = [thisYear, thisYear + 1]
const year = ref(thisYear)
const list = ref<Holiday[]>([])
const loaded = ref(false)
const status = ref<'' | 'saved' | 'error'>('')
const busy = ref(false)

let stop = () => {}
watch(
  year,
  (y) => {
    stop()
    loaded.value = false
    stop = onSnapshot(query(collection(db, 'holidays'), where('year', '==', y)), (snap) => {
      list.value = snap.docs.map((d) => ({ date: d.id, name: String(d.get('name') ?? '') }))
      loaded.value = true
    })
  },
  { immediate: true },
)
onUnmounted(() => stop())

const groups = computed(() => groupHolidays(list.value))
const known = computed(() => new Set(list.value.map((h) => h.date)))

// Review list: pasted lines, copied days or the add form all go here before saving.
interface Row { key: number; label: string; name: string; dates: string[]; error?: 'format' | 'date' }
const rows = ref<Row[]>([])
const copiedFrom = ref<number | null>(null)
let seq = 0
const okRows = computed(() => rows.value.filter((r) => !r.error))
const dayCount = computed(() => new Set(okRows.value.flatMap((r) => r.dates)).size)

const paste = ref('')
function checkPaste() {
  copiedFrom.value = null
  rows.value = parseHolidayLines(paste.value, year.value).map((p) => ({ key: seq++, label: p.dates.length ? rangeLabel(p.dates[0], p.dates[p.dates.length - 1], locale.value, true) : p.line, name: p.name, dates: p.dates, error: p.error }))
  status.value = ''
}

async function copyLastYear() {
  status.value = ''
  const snap = await getDocs(query(collection(db, 'holidays'), where('year', '==', year.value - 1)))
  const moved = copyToYear(snap.docs.map((d) => ({ date: d.id, name: String(d.get('name') ?? '') })), year.value)
  copiedFrom.value = year.value - 1
  rows.value = groupHolidays(moved).map((g) => ({ key: seq++, label: rangeLabel(g.start, g.end, locale.value, true), name: g.name, dates: g.dates }))
}

const adding = ref(false)
const add = ref({ from: '', to: '', name: '' })
const addOk = computed(() => !!add.value.from && add.value.name.trim().length > 0 && (!add.value.to || add.value.to >= add.value.from))
function addOne() {
  if (!addOk.value) return
  const dates = daysBetween(add.value.from, add.value.to || add.value.from)
  rows.value.push({ key: seq++, label: rangeLabel(dates[0], dates[dates.length - 1], locale.value, true), name: add.value.name.trim(), dates })
  add.value = { from: '', to: '', name: '' }
}

async function saveRows() {
  busy.value = true
  try {
    const batch = writeBatch(db)
    for (const r of okRows.value) for (const d of r.dates) batch.set(doc(db, 'holidays', d), { date: d, year: +d.slice(0, 4), name: r.name.slice(0, 120) })
    await batch.commit()
    rows.value = []
    paste.value = ''
    copiedFrom.value = null
    status.value = 'saved'
  } catch {
    status.value = 'error'
  } finally {
    busy.value = false
  }
}

// Two clicks to delete: the first one arms the button.
const armed = ref('')
async function remove(g: HolidayGroup) {
  if (armed.value !== g.start) {
    armed.value = g.start
    return
  }
  armed.value = ''
  try {
    const batch = writeBatch(db)
    for (const d of g.dates) batch.delete(doc(db, 'holidays', d))
    await batch.commit()
  } catch {
    status.value = 'error'
  }
}
</script>

<template>
  <section class="card hol">
    <div class="head">
      <h2 class="h2 grow">{{ t('rm.holidaysH', { year: num(year, locale) }) }}</h2>
      <div role="group" :aria-label="t('rm.year')" class="seg">
        <button v-for="y in YEARS" :key="y" type="button" :aria-pressed="y === year" @click="year = y; rows = []">{{ num(y, locale) }}</button>
      </div>
      <button type="button" class="btn btn-ghost small" @click="copyLastYear">{{ t('rm.copyH') }}</button>
      <button type="button" class="btn btn-primary small" :aria-expanded="adding" @click="adding = !adding">{{ t('rm.addH') }}</button>
    </div>
    <p class="note">{{ t('rm.hNote') }}</p>

    <form v-if="adding" class="add" @submit.prevent="addOne">
      <label class="field">{{ t('rm.from') }}<input v-model="add.from" class="input" type="date" /></label>
      <label class="field">{{ t('rm.to') }}<input v-model="add.to" class="input" type="date" :min="add.from" /></label>
      <label class="field name">{{ t('rm.hName') }}<input v-model="add.name" class="input" type="text" maxlength="120" /></label>
      <button type="submit" class="btn btn-ghost" :disabled="!addOk">{{ t('rm.addOne') }}</button>
    </form>

    <label class="field">{{ t('rm.pasteH') }}
      <textarea v-model="paste" class="input" rows="3" :placeholder="t('rm.pasteEx')"></textarea>
    </label>
    <button type="button" class="btn btn-ghost small start" :disabled="!paste.trim()" @click="checkPaste">{{ t('rm.check') }}</button>

    <div v-if="rows.length || copiedFrom !== null" class="review">
      <h3 class="h3">{{ t('rm.review') }}</h3>
      <p v-if="copiedFrom !== null" class="banner banner-warn">{{ rows.length ? t('rm.reviewCopy', { year: num(copiedFrom, locale) }) : t('rm.noLastYear') }}</p>
      <div v-for="r in rows" :key="r.key" class="rrow" :class="{ bad: r.error }">
        <span class="d">{{ r.label }}</span>
        <span class="n">{{ r.name }}</span>
        <span v-if="r.error" class="chip chip-warn">{{ t('rm.lineErr.' + r.error) }}</span>
        <template v-else>
          <span v-if="r.dates.length > 1" class="chip chip-plain">{{ t('rm.days', { n: num(r.dates.length, locale) }) }}</span>
          <span v-if="r.dates.some((d) => +d.slice(0, 4) !== year)" class="chip chip-warn">{{ t('rm.otherYear') }}</span>
          <span v-else-if="r.dates.some((d) => known.has(d))" class="chip chip-off">{{ t('rm.exists') }}</span>
        </template>
        <button type="button" class="btn btn-ghost tiny" @click="rows = rows.filter((x) => x.key !== r.key)">{{ t('rm.remove') }}</button>
      </div>
      <div v-if="rows.length" class="row">
        <button type="button" class="btn btn-primary" :disabled="busy || !dayCount" @click="saveRows">{{ t('rm.saveN', { n: num(dayCount, locale) }) }}</button>
        <button type="button" class="btn btn-ghost" @click="rows = []; copiedFrom = null">{{ t('rm.cancel') }}</button>
      </div>
    </div>

    <p v-if="status === 'error'" class="banner banner-err" role="alert">{{ t('rm.err.save') }}</p>
    <p v-else-if="status === 'saved'" class="banner banner-ok" role="status">{{ t('rm.saved') }}</p>

    <p v-if="!loaded" class="note">{{ t('rm.loading') }}</p>
    <p v-else-if="!groups.length" class="note">{{ t('rm.noneH') }}</p>
    <div v-else class="list">
      <div v-for="g in groups" :key="g.start" class="item">
        <span class="d">{{ rangeLabel(g.start, g.end, locale) }}</span>
        <span class="n">{{ g.name }}</span>
        <button type="button" class="x" :class="{ armed: armed === g.start }" :aria-label="t('rm.delH', { name: g.name })" :title="t('rm.delH', { name: g.name })" @click="remove(g)" @blur="armed = ''">
          <span v-if="armed === g.start">{{ t('rm.delYes') }}</span>
          <svg v-else width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.hol { display: flex; flex-direction: column; gap: 10px; }
.head { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.grow { flex: 1 1 200px; }
.small { min-height: 44px; }
.tiny { min-height: 44px; min-width: 44px; padding: 0 10px; font-size: 13px; }
.start { align-self: flex-start; }
.seg { display: flex; gap: 2px; padding: 3px; background: var(--hover); border-radius: 10px; }
.seg button { min-height: 44px; padding: 0 12px; border: 0; border-radius: 8px; background: transparent; font-size: 13.5px; font-weight: 600; }
.seg button[aria-pressed='true'] { background: var(--surface); box-shadow: 0 1px 2px rgba(20, 24, 31, 0.08); }
.add { display: flex; flex-wrap: wrap; gap: 10px; align-items: flex-end; padding: 12px; border: 1px solid var(--line); border-radius: 12px; background: var(--surface-2); }
.add .field { flex: 1 1 150px; }
.add .name { flex: 3 1 240px; }
.review { display: flex; flex-direction: column; gap: 6px; padding: 12px; border: 1px solid var(--line); border-radius: 12px; }
.h3 { margin: 0; font-size: 15px; font-weight: 700; }
.rrow { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; padding: 8px 0; border-top: 1px solid var(--line-soft); }
.rrow .d { width: 150px; flex: none; font-size: 13.5px; font-weight: 700; color: #8F4510; }
.rrow.bad .d { color: #A61B1B; font-weight: 500; width: auto; flex: 1 1 200px; }
.rrow .n { flex: 1 1 160px; font-size: 14px; }
.row { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 6px; }
.list { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 8px; margin-top: 4px; }
.item { display: flex; gap: 12px; align-items: center; padding: 8px 8px 8px 12px; border: 1px solid var(--line); border-radius: 12px; }
.item .d { width: 92px; flex: none; font-size: 13.5px; font-weight: 700; color: #8F4510; }
.item .n { flex: 1; font-size: 14px; line-height: 1.6; }
.x { flex: none; min-width: 44px; min-height: 44px; border: 0; border-radius: 8px; background: transparent; color: var(--muted); font-size: 13px; font-weight: 600; display: flex; align-items: center; justify-content: center; }
.x:hover { background: var(--hover); }
.x.armed { background: #A61B1B; color: #FFFFFF; padding: 0 10px; }
</style>
