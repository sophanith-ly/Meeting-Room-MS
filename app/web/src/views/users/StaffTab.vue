<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { num } from '../../lib/holidays'
import { initials } from '../../lib/initials'
import PhotoBulk from './PhotoBulk.vue'
import StaffEdit from './StaffEdit.vue'
import type { Dept, Staff } from './types'

const props = defineProps<{ staff: Staff[]; depts: Record<string, Dept>; loaded: boolean }>()
const emit = defineEmits<{ import: [] }>()
const { t, te, locale } = useI18n()

const RANK_ORDER = ['chair', 'dg', 'ddg', 'head', 'dhead', 'ohead', 'odhead', 'staff', 'assistant']
const q = ref('')
const dept = ref('')
const rank = ref('')
const state = ref('')

const deptName = (code?: string) => {
  const d = code ? props.depts[code] : undefined
  return d ? (locale.value === 'en' && d.nameEn ? d.nameEn : d.nameKm || code) : code || ''
}
const rankName = (r?: string) => (r && te('rank.' + r) ? t('rank.' + r) : r || '')
// "+85512345678" -> "012 345 678", the way staff write it.
const phoneLocal = (p?: string) => (p?.startsWith('+855') ? ('0' + p.slice(4)).replace(/^(\d{3})(\d{3})(\d{3,4})$/, '$1 $2 $3') : p || '')
const permList = (s: Staff) => [...(s.admin ? ['admin'] : []), ...Object.keys(s.perms ?? {}).filter((k) => s.perms![k])].filter((k) => te('us.perm.' + k))

const sorted = computed(() =>
  [...props.staff].sort((a, b) => {
    const ra = RANK_ORDER.indexOf(a.rank ?? ''), rb = RANK_ORDER.indexOf(b.rank ?? '')
    return (a.active === false ? 1 : 0) - (b.active === false ? 1 : 0) || (ra < 0 ? 99 : ra) - (rb < 0 ? 99 : rb) || (a.name ?? '').localeCompare(b.name ?? '')
  }),
)
const shown = computed(() => {
  const term = q.value.trim().toLowerCase()
  const digits = term.replace(/\D/g, '').replace(/^0/, '')
  return sorted.value.filter((s) => {
    if (dept.value && s.dept !== dept.value) return false
    if (rank.value && s.rank !== rank.value) return false
    if (state.value === 'on' && s.active === false) return false
    if (state.value === 'off' && s.active !== false) return false
    if (!term) return true
    return [s.name, s.nameLatin, s.email, s.staffId].some((v) => v?.toLowerCase().includes(term)) || (digits.length >= 3 && !!s.phone?.includes(digits))
  })
})
const activeCount = computed(() => props.staff.filter((s) => s.active !== false).length)
const tgCount = computed(() => props.staff.filter((s) => s.active !== false && s.telegramChatId).length)
const womenCount = computed(() => props.staff.filter((s) => s.active !== false && s.gender === 'f').length)
const photoCount = computed(() => props.staff.filter((s) => s.active !== false && s.photoUrl).length)
const editing = ref<Staff | null>(null)
const adding = ref(false)
const photos = ref(false)
const assistNames = (s: Staff) => (s.assists ?? []).map((id) => { const l = props.staff.find((x) => x.id === id); return l ? `${rankName(l.rank)} ${l.name ?? ''}`.trim() : id }).join(', ')
const deptOptions = computed(() => Object.keys(props.depts).sort().map((c) => ({ c, n: deptName(c) })))
</script>

<template>
  <section class="card list">
    <div class="filters">
      <label class="search">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#5B6470" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16M21 21l-4.3-4.3" /></svg>
        <input v-model="q" type="search" :placeholder="t('us.search')" :aria-label="t('us.search')" />
      </label>
      <select v-model="dept" class="input sel-dept" :aria-label="t('us.cDept')">
        <option value="">{{ t('us.allDept') }}</option>
        <option v-for="d in deptOptions" :key="d.c" :value="d.c">{{ d.n }}</option>
      </select>
      <select v-model="rank" class="input sel-rank" :aria-label="t('us.cName')">
        <option value="">{{ t('us.allRank') }}</option>
        <option v-for="r in RANK_ORDER" :key="r" :value="r">{{ t('rank.' + r) }}</option>
      </select>
      <select v-model="state" class="input sel-state" :aria-label="t('us.cState')">
        <option value="">{{ t('us.allState') }}</option>
        <option value="on">{{ t('us.active') }}</option>
        <option value="off">{{ t('us.off') }}</option>
      </select>
      <button type="button" class="btn btn-primary new" @click="adding = true">{{ t('us.ed.newBtn') }}</button>
      <button type="button" class="btn btn-ghost new" @click="emit('import')">{{ t('us.impBtn') }}</button>
      <button type="button" class="btn btn-ghost new" @click="photos = true">{{ t('us.ph.bulkBtn') }}</button>
      <span class="count">{{ t('us.count', { n: num(activeCount, locale), f: num(womenCount, locale), tg: num(tgCount, locale), ph: num(photoCount, locale) }) }}<template v-if="shown.length !== staff.length"> · {{ t('us.shown', { n: num(shown.length, locale) }) }}</template></span>
    </div>

    <p v-if="!loaded" class="note">{{ t('us.loading') }}</p>
    <p v-else-if="!staff.length" class="note">{{ t('us.empty') }}</p>
    <div v-else class="scroll">
      <table>
        <thead>
          <tr><th>{{ t('us.cName') }}</th><th>{{ t('us.cDept') }}</th><th>{{ t('us.cPhone') }}</th><th>Telegram</th><th>{{ t('us.cPerm') }}</th><th>{{ t('us.cState') }}</th><th><span class="sr">{{ t('us.ed.btn') }}</span></th></tr>
        </thead>
        <tbody>
          <tr v-for="s in shown" :key="s.id" :class="{ off: s.active === false }">
            <td>
              <button type="button" class="who" :title="t('us.ed.btn')" @click="editing = s">
                <span class="ini" aria-hidden="true"><img v-if="s.photoUrl" :src="s.photoUrl" alt="" loading="lazy" /><template v-else>{{ initials(s.name ?? '') }}</template></span>
                <span class="who-text"><span class="nm">{{ s.name }}</span><span class="rk">{{ s.rank === 'assistant' && s.assists?.length ? t('us.assistOf', { names: assistNames(s) }) : rankName(s.rank) }}</span></span>
              </button>
            </td>
            <td class="dept">{{ deptName(s.dept) }}<template v-if="s.office"> · {{ s.office }}</template></td>
            <td class="ph">{{ phoneLocal(s.phone) }}</td>
            <td><span class="chip" :class="s.telegramChatId ? 'chip-ok' : 'chip-warn'">{{ s.telegramChatId ? t('us.linked') : t('us.notLinked') }}</span></td>
            <td><span class="perms"><span v-for="p in permList(s)" :key="p" class="chip chip-plain small">{{ t('us.perm.' + p) }}</span></span></td>
            <td><span class="chip" :class="s.active === false ? 'chip-off' : 'chip-ok'">{{ s.active === false ? t('us.off') : t('us.active') }}</span></td>
            <td class="edit"><button type="button" class="btn btn-ghost tiny" :aria-label="t('us.ed.btn') + ' ' + (s.name ?? '')" @click="editing = s">{{ t('us.ed.btn') }}</button></td>
          </tr>
          <tr v-if="!shown.length"><td colspan="7" class="note">{{ t('us.none') }}</td></tr>
        </tbody>
      </table>
    </div>
  </section>
  <StaffEdit v-if="editing" :person="editing" :depts="depts" :staff="staff" @close="editing = null" />
  <StaffEdit v-if="adding" :person="null" :depts="depts" :staff="staff" @close="adding = false" />
  <PhotoBulk v-if="photos" :staff="staff" @close="photos = false" />
</template>

<style scoped>
.list { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
.filters { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
.search { flex: 1 1 260px; display: flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 12px; border: 1px solid var(--field); border-radius: 10px; }
.search:focus-within { border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft); }
.search input { flex: 1; min-width: 0; border: 0; outline: 0; font: inherit; font-size: 14px; }
.sel-dept { width: 230px; }
.sel-rank { width: 190px; }
.sel-state { width: 150px; }
.count { font-size: 13px; color: var(--muted); }
.new { min-height: 44px; }
.scroll { position: relative; overflow-x: auto; }
table { width: 100%; min-width: 1040px; border-collapse: collapse; }
th { text-align: left; font-size: 12px; font-weight: 600; color: var(--muted); padding: 4px 12px 4px 0; }
td { padding: 10px 12px 10px 0; border-top: 1px solid var(--line-soft); vertical-align: middle; }
tr.off td { opacity: 0.6; }
.who { display: flex; align-items: center; gap: 10px; min-width: 220px; min-height: 44px; padding: 0; border: 0; background: transparent; color: inherit; text-align: left; }
.who:hover .nm { color: var(--accent); text-decoration: underline; }
.ini { width: 38px; height: 46px; border-radius: 8px; overflow: hidden; background: var(--accent-soft); color: var(--accent-dark); font-size: 13px; font-weight: 700; display: flex; align-items: center; justify-content: center; flex: none; }
.ini img { width: 100%; height: 100%; object-fit: cover; object-position: center 30%; }
.who-text { min-width: 0; display: flex; flex-direction: column; }
.nm { font-size: 14px; font-weight: 600; }
.rk { font-size: 12px; color: var(--muted); }
.dept { font-size: 13px; color: var(--ink-2); line-height: 1.6; }
.ph { font-size: 13px; white-space: nowrap; font-variant-numeric: tabular-nums; }
.perms { display: flex; flex-wrap: wrap; gap: 4px; }
.small { font-size: 11.5px; }
.edit { text-align: right; }
.tiny { min-height: 44px; padding: 0 14px; font-size: 13px; }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
</style>
