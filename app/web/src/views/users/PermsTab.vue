<script setup lang="ts">
import { addDoc, collection, deleteField, doc, onSnapshot, serverTimestamp, updateDoc } from 'firebase/firestore'
import { computed, onUnmounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { db } from '../../lib/firebase'
import { num, rangeLabel } from '../../lib/holidays'
import { profile } from '../../lib/session'
import { deptDdgs, MAX_DDGS, type Dept, type Staff } from './types'

const props = defineProps<{ staff: Staff[]; depts: Record<string, Dept> }>()
const { t, te, locale } = useI18n()

const PERMS = ['admin', 'can_book', 'can_book_on_behalf', 'can_approve', 'backup_approver', 'can_view_private', 'attendance', 'note_taker', 'can_sign', 'security_post', 'minutes_share', 'it_support']
const LEADERS = ['chair', 'dg', 'ddg', 'head', 'dhead', 'ohead', 'odhead']
const me = computed(() => profile.value?.uid ?? '')
const byId = computed(() => new Map(props.staff.map((s) => [s.id, s])))
const rankName = (r?: string) => (r && te('rank.' + r) ? t('rank.' + r) : r || '')
const people = computed(() =>
  props.staff.filter((s) => s.active !== false).sort((a, b) => LEADERS.concat('staff', 'assistant').indexOf(a.rank ?? '') - LEADERS.concat('staff', 'assistant').indexOf(b.rank ?? '') || (a.name ?? '').localeCompare(b.name ?? '')),
)
const label = (s?: Staff) => (s ? `${s.name ?? s.id} · ${rankName(s.rank)}` : '')
const status = ref<'' | 'saved' | 'error'>('')
// The three parts of this tab, one at a time: permissions, acting leaders, deputies over departments.
const SECTIONS = ['grants', 'acting', 'ddg'] as const
const sec = ref<(typeof SECTIONS)[number]>('grants')
function pickSec(s: (typeof SECTIONS)[number]) {
  sec.value = s
  status.value = ''
  editing.value = ''
  ddgEdit.value = ''
}

// ---- Permissions, one row per person (users/{id}.perms and .admin; permsMeta says who gave each one).
// Edit opens tick boxes for that person; Save writes all their changes at once.
type StaffMeta = Staff & { permsMeta?: Record<string, { by?: string }> }
const has = (s: Staff, p: string) => (p === 'admin' ? !!s.admin : !!s.perms?.[p])
const permsOf = (s: Staff) => PERMS.filter((p) => has(s, p))
const q = ref('')
const onlyWith = ref(true)
const rows = computed(() => {
  const term = q.value.trim().toLowerCase()
  return people.value.filter((s) => (!onlyWith.value || term || permsOf(s).length) && (!term || [s.name, s.nameLatin, s.staffId].some((v) => v?.toLowerCase().includes(term))))
})
const withCount = computed(() => people.value.filter((s) => permsOf(s).length).length)
const editing = ref('')
const ticks = ref<Record<string, boolean>>({})
const saving = ref(false)
function edit(s: Staff) {
  editing.value = s.id
  ticks.value = Object.fromEntries(PERMS.map((p) => [p, has(s, p)]))
  status.value = ''
}
async function savePerms(s: Staff) {
  const upd: Record<string, unknown> = {}
  for (const p of PERMS) {
    if (ticks.value[p] === has(s, p)) continue
    if (p === 'admin') upd.admin = ticks.value[p]
    else upd[`perms.${p}`] = ticks.value[p] ? true : deleteField()
    upd[`permsMeta.${p}`] = ticks.value[p] ? { by: me.value, at: serverTimestamp() } : deleteField()
  }
  if (!Object.keys(upd).length) return void (editing.value = '')
  saving.value = true
  status.value = ''
  try {
    await updateDoc(doc(db, 'users', s.id), upd)
    editing.value = ''
    status.value = 'saved'
  } catch {
    status.value = 'error'
  } finally {
    saving.value = false
  }
}
const givenBy = (s: Staff) => {
  const by = [...new Set(permsOf(s).map((p) => (s as StaffMeta).permsMeta?.[p]?.by).filter(Boolean))] as string[]
  return by.length ? t('us.pm.by', { name: by.map((id) => byId.value.get(id)?.name ?? id).join(', ') }) : permsOf(s).length ? t('us.pm.byExcel') : ''
}
const armed = ref('')

// ---- Acting periods (actings/{id}). Dates are Phnom Penh days; rights end by themselves.
interface ActingRow { id: string; uid: string; as: string; from: string; to: string; reason?: string; active?: boolean }
const actings = ref<ActingRow[]>([])
const stop = onSnapshot(collection(db, 'actings'), (s) => (actings.value = s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ActingRow, 'id'>) }))))
onUnmounted(stop)
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Phnom_Penh' }).format(new Date())
const stateOf = (a: ActingRow): 'now' | 'planned' | 'ended' => (a.active === false || a.to < today() ? 'ended' : a.from > today() ? 'planned' : 'now')
const ORDER = { now: 0, planned: 1, ended: 2 }
const actingList = computed(() => {
  const rows = actings.value.map((a) => ({ ...a, state: stateOf(a) })).sort((a, b) => ORDER[a.state] - ORDER[b.state] || a.from.localeCompare(b.from))
  return [...rows.filter((r) => r.state !== 'ended'), ...rows.filter((r) => r.state === 'ended').reverse().slice(0, 5)]
})
const act = ref({ uid: '', as: 'dg', from: today(), to: today(), reason: '' })
const actTried = ref(false)
const actErr = computed(() => {
  const a = act.value
  if (!a.uid) return 'person'
  if (!a.as) return 'as'
  if (!a.from || !a.to || a.to < a.from || a.to < today()) return 'dates'
  if (byId.value.get(a.uid)?.rank === a.as) return 'same'
  return ''
})
async function saveActing() {
  actTried.value = true
  if (actErr.value) return
  status.value = ''
  try {
    await addDoc(collection(db, 'actings'), { ...act.value, reason: act.value.reason.trim(), active: true, createdBy: me.value, createdAt: serverTimestamp() })
    act.value = { uid: '', as: 'dg', from: today(), to: today(), reason: '' }
    actTried.value = false
    status.value = 'saved'
  } catch {
    status.value = 'error'
  }
}
async function endActing(a: ActingRow) {
  if (armed.value !== a.id) return void (armed.value = a.id)
  armed.value = ''
  try {
    await updateDoc(doc(db, 'actings', a.id), { active: false, endedBy: me.value, endedAt: serverTimestamp() })
  } catch {
    status.value = 'error'
  }
}

// ---- The Deputy Directors over each department (departments/{code}.ddgStaffIds, up to three).
// Edit opens tick boxes; saving replaces the single ddgStaffId older data may still have.
const ddgs = computed(() => people.value.filter((s) => s.rank === 'ddg'))
const deptList = computed(() => Object.entries(props.depts).sort(([a, x], [b, y]) => (x.order ?? 99) - (y.order ?? 99) || a.localeCompare(b)))
const ddgNames = (d: Dept) => deptDdgs(d).map((id) => byId.value.get(id)?.name ?? id)
const ddgEdit = ref('')
const ddgTicks = ref<string[]>([])
function editDdg(code: string, d: Dept) {
  ddgEdit.value = code
  ddgTicks.value = deptDdgs(d).filter((id) => byId.value.get(id)?.active !== false)
  status.value = ''
}
async function saveDdg(code: string) {
  saving.value = true
  status.value = ''
  try {
    await updateDoc(doc(db, 'departments', code), { ddgStaffIds: ddgTicks.value.slice(0, MAX_DDGS), ddgStaffId: deleteField() })
    ddgEdit.value = ''
    status.value = 'saved'
  } catch {
    status.value = 'error'
  } finally {
    saving.value = false
  }
}
const deptName = (d: Dept) => (locale.value === 'en' && d.nameEn ? d.nameEn : d.nameKm || d.code)
</script>

<template>
  <p v-if="status === 'error'" class="banner banner-err" role="alert">{{ t('us.pm.err') }}</p>
  <p v-else-if="status === 'saved'" class="banner banner-ok" role="status">{{ t('us.pm.saved') }}</p>
  <div class="tabs secs" role="group" :aria-label="t('us.tabs.perm')">
    <button v-for="s in SECTIONS" :key="s" type="button" :aria-pressed="sec === s" @click="pickSec(s)">{{ t('us.pm.sec.' + s) }}</button>
  </div>
  <section v-if="sec === 'grants'" class="card grants">
      <h2 class="h2">{{ t('us.pm.grants') }}</h2>
      <p class="note">{{ t('us.pm.grantNote') }}</p>
      <div class="filters">
        <input v-model="q" class="input grow" type="search" :placeholder="t('us.pm.search')" :aria-label="t('us.pm.search')" />
        <div class="tabs" role="group" :aria-label="t('us.pm.grants')">
          <button type="button" :aria-pressed="onlyWith" @click="onlyWith = true">{{ t('us.pm.withPerms', { n: num(withCount, locale) }) }}</button>
          <button type="button" :aria-pressed="!onlyWith" @click="onlyWith = false">{{ t('us.pm.everyone') }}</button>
        </div>
      </div>
      <p v-if="!rows.length" class="note">{{ onlyWith && !q ? t('us.pm.noGrants') : t('us.pm.noMatch') }}</p>
      <div v-for="s in rows" :key="s.id" class="row" :class="{ open: editing === s.id }">
        <div class="line">
          <span class="who"><span class="nm">{{ label(s) }}</span><span v-if="editing !== s.id" class="sub">{{ givenBy(s) }}</span></span>
          <button v-if="editing !== s.id" type="button" class="btn btn-ghost tiny" :aria-label="t('us.ed.btn') + ' ' + (s.name ?? '')" @click="edit(s)">{{ t('us.ed.btn') }}</button>
        </div>
        <div v-if="editing !== s.id" class="chips">
          <span v-for="p in permsOf(s)" :key="p" class="chip chip-plain">{{ t('us.perm.' + p) }}</span>
          <span v-if="!permsOf(s).length" class="sub">{{ t('us.pm.none') }}</span>
        </div>
        <form v-else class="ticks" @submit.prevent="savePerms(s)">
          <label v-for="p in PERMS" :key="p" class="tick">
            <input v-model="ticks[p]" type="checkbox" :disabled="p === 'admin' && s.id === me" />
            <span>{{ t('us.perm.' + p) }}</span>
          </label>
          <p v-if="s.id === me" class="sub full">{{ t('us.pm.selfAdmin') }}</p>
          <div class="acts full">
            <button type="button" class="btn btn-ghost" @click="editing = ''">{{ t('us.ed.cancel') }}</button>
            <button type="submit" class="btn btn-primary" :disabled="saving">{{ saving ? t('us.ed.saving') : t('us.ed.save') }}</button>
          </div>
        </form>
      </div>
  </section>

  <section v-else-if="sec === 'acting'" class="card acting">
      <h2 class="h2">{{ t('us.pm.acting') }}</h2>
      <p class="note">{{ t('us.pm.actingNote') }}</p>
      <p v-if="!actingList.length" class="note">{{ t('us.pm.noActing') }}</p>
      <div v-for="a in actingList" :key="a.id" class="act" :class="a.state">
        <span class="act-text">
          <strong>{{ t('us.pm.actingTitle', { name: byId.get(a.uid)?.name ?? a.uid, rank: rankName(a.as) }) }}</strong>
          <span>{{ rangeLabel(a.from, a.to, locale, true) }}<template v-if="a.reason"> · {{ a.reason }}</template></span>
        </span>
        <span class="chip" :class="a.state === 'now' ? 'chip-warn' : a.state === 'planned' ? 'chip-new' : 'chip-off'">{{ t('us.pm.' + a.state) }}</span>
        <button v-if="a.state !== 'ended'" type="button" class="btn tiny" :class="armed === a.id ? 'btn-danger solid' : 'btn-ghost'" @click="endActing(a)" @blur="armed = ''">{{ armed === a.id ? t('us.pm.stopYes') : t('us.pm.stop') }}</button>
      </div>
      <form class="act-form" novalidate @submit.prevent="saveActing">
        <label class="field">{{ t('us.pm.person') }}
          <select v-model="act.uid" class="input" :aria-invalid="actTried && actErr === 'person'">
            <option value="" disabled>{{ t('us.pm.choose') }}</option>
            <option v-for="s in people" :key="s.id" :value="s.id">{{ label(s) }}</option>
          </select>
        </label>
        <label class="field">{{ t('us.pm.actAs') }}
          <select v-model="act.as" class="input">
            <option v-for="r in LEADERS" :key="r" :value="r">{{ rankName(r) }}</option>
          </select>
        </label>
        <div class="two">
          <label class="field">{{ t('us.pm.from') }}<input v-model="act.from" class="input" type="date" :min="today()" /></label>
          <label class="field">{{ t('us.pm.to') }}<input v-model="act.to" class="input" type="date" :min="act.from" :aria-invalid="actTried && actErr === 'dates'" /></label>
        </div>
        <label class="field">{{ t('us.pm.reason') }}<input v-model="act.reason" class="input" type="text" maxlength="200" :placeholder="t('us.pm.reasonPh')" /></label>
        <p v-if="actTried && actErr" class="err-text">{{ t('us.pm.actErr.' + actErr) }}</p>
        <button type="submit" class="btn btn-primary">{{ t('us.pm.saveAct') }}</button>
      </form>
  </section>

  <section v-else class="card ddg">
    <h2 class="h2">{{ t('us.pm.ddgH') }}</h2>
    <p class="note">{{ t('us.pm.ddgNote') }}</p>
    <p v-if="!deptList.length" class="note">{{ t('us.pm.noDepts') }}</p>
    <p v-if="deptList.length && !ddgs.length" class="note">{{ t('us.pm.noDdgStaff') }}</p>
    <div v-for="[code, d] in deptList" :key="code" class="row" :class="{ open: ddgEdit === code }">
      <div class="line">
        <span class="who"><span class="nm">{{ deptName(d) }}</span><span class="sub">{{ code }}</span></span>
        <button v-if="ddgEdit !== code" type="button" class="btn btn-ghost tiny" :aria-label="t('us.ed.btn') + ' ' + deptName(d)" @click="editDdg(code, d)">{{ t('us.ed.btn') }}</button>
      </div>
      <div v-if="ddgEdit !== code" class="chips">
        <span v-for="n in ddgNames(d)" :key="n" class="chip chip-plain">{{ n }}</span>
        <span v-if="!ddgNames(d).length" class="sub">{{ t('us.pm.noDdg') }}</span>
      </div>
      <form v-else class="ticks" @submit.prevent="saveDdg(code)">
        <label v-for="s in ddgs" :key="s.id" class="tick">
          <input v-model="ddgTicks" type="checkbox" :value="s.id" :disabled="!ddgTicks.includes(s.id) && ddgTicks.length >= MAX_DDGS" />
          <span>{{ s.name }}</span>
        </label>
        <p class="sub full">{{ t('us.pm.ddgMax', { n: num(MAX_DDGS, locale) }) }}</p>
        <div class="acts full">
          <button type="button" class="btn btn-ghost" @click="ddgEdit = ''">{{ t('us.ed.cancel') }}</button>
          <button type="submit" class="btn btn-primary" :disabled="saving">{{ saving ? t('us.ed.saving') : t('us.ed.save') }}</button>
        </div>
      </form>
    </div>
  </section>
</template>

<style scoped>
.secs { align-self: flex-start; max-width: 100%; overflow-x: auto; }
.secs button { min-height: 44px; white-space: nowrap; }
.grants { min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.acting { min-width: 0; max-width: 720px; display: flex; flex-direction: column; gap: 10px; }
.head { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.grow { flex: 1 1 200px; }
.tiny { min-height: 44px; padding: 0 12px; font-size: 13px; }
.note { margin-bottom: 6px; }
.filters { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; margin-bottom: 4px; }
.row.open { background: var(--surface-2); margin: 0 -12px; padding: 12px; border-radius: 12px; }
.line { display: flex; align-items: center; gap: 12px; flex: 1 1 100%; }
.chips { display: flex; flex-wrap: wrap; gap: 6px; flex: 1 1 100%; }
.ticks { flex: 1 1 100%; display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 4px 12px; }
.tick { display: flex; align-items: center; gap: 10px; min-height: 44px; font-size: 14px; cursor: pointer; }
.tick input { width: 20px; height: 20px; accent-color: var(--accent); flex: none; }
.full { grid-column: 1 / -1; }
.acts { display: flex; justify-content: flex-end; gap: 8px; flex-wrap: wrap; }
.acts .btn { min-height: 44px; }
.row { display: flex; align-items: center; gap: 12px; padding: 12px 0; border-top: 1px solid var(--line-soft); flex-wrap: wrap; }
.who { flex: 1 1 220px; min-width: 0; display: flex; flex-direction: column; }
.nm { font-size: 14px; font-weight: 600; }
.sub { font-size: 12.5px; color: var(--muted); }
.act { display: flex; align-items: center; gap: 10px; padding: 12px 14px; border-radius: 12px; background: var(--hover); flex-wrap: wrap; }
.act.now { background: #FBEEE3; }
.act.ended { opacity: 0.7; }
.act-text { flex: 1 1 200px; display: flex; flex-direction: column; gap: 2px; font-size: 13px; color: #5C2D0B; }
.act-text strong { font-size: 14px; color: var(--ink); }
.chip-new { background: #E3F2FA; color: #005A8C; }
.act-form { display: flex; flex-direction: column; gap: 12px; padding-top: 6px; }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.ddg { min-width: 0; display: flex; flex-direction: column; gap: 4px; }
</style>
