<script setup lang="ts">
import { addDoc, collection, deleteField, doc, onSnapshot, serverTimestamp, updateDoc } from 'firebase/firestore'
import { computed, onUnmounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { db } from '../../lib/firebase'
import { rangeLabel } from '../../lib/holidays'
import { profile } from '../../lib/session'
import type { Dept, Staff } from './types'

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

// ---- Granted permissions (users/{id}.perms and .admin; permsMeta says who gave it).
type StaffMeta = Staff & { permsMeta?: Record<string, { by?: string }> }
const grants = computed(() =>
  (props.staff as StaffMeta[])
    .filter((s) => s.active !== false)
    .flatMap((s) => [...(s.admin ? ['admin'] : []), ...PERMS.filter((p) => p !== 'admin' && s.perms?.[p])].map((p) => ({ s, p, by: s.permsMeta?.[p]?.by })))
    .sort((a, b) => PERMS.indexOf(a.p) - PERMS.indexOf(b.p) || (a.s.name ?? '').localeCompare(b.s.name ?? '')),
)
const adding = ref(false)
const gPerson = ref('')
const gPerm = ref('can_book')
async function grant() {
  if (!gPerson.value) return
  status.value = ''
  const meta = { [`permsMeta.${gPerm.value}`]: { by: me.value, at: serverTimestamp() } }
  try {
    await updateDoc(doc(db, 'users', gPerson.value), gPerm.value === 'admin' ? { admin: true, ...meta } : { [`perms.${gPerm.value}`]: true, ...meta })
    gPerson.value = ''
    status.value = 'saved'
  } catch {
    status.value = 'error'
  }
}
const armed = ref('')
async function revoke(s: Staff, p: string) {
  const key = s.id + p
  if (armed.value !== key) return void (armed.value = key)
  armed.value = ''
  status.value = ''
  try {
    await updateDoc(doc(db, 'users', s.id), p === 'admin' ? { admin: false, 'permsMeta.admin': deleteField() } : { [`perms.${p}`]: deleteField(), [`permsMeta.${p}`]: deleteField() })
  } catch {
    status.value = 'error'
  }
}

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

// ---- Which departments each Deputy DG oversees (departments/{code}.ddgStaffId).
const ddgs = computed(() => people.value.filter((s) => s.rank === 'ddg'))
const deptList = computed(() => Object.entries(props.depts).sort(([a], [b]) => a.localeCompare(b)))
async function setDdg(code: string, v: string) {
  status.value = ''
  try {
    await updateDoc(doc(db, 'departments', code), { ddgStaffId: v })
    status.value = 'saved'
  } catch {
    status.value = 'error'
  }
}
const deptName = (d: Dept) => (locale.value === 'en' && d.nameEn ? d.nameEn : d.nameKm || d.code)
</script>

<template>
  <p v-if="status === 'error'" class="banner banner-err" role="alert">{{ t('us.pm.err') }}</p>
  <p v-else-if="status === 'saved'" class="banner banner-ok" role="status">{{ t('us.pm.saved') }}</p>
  <div class="wrap">
    <section class="card grants">
      <div class="head">
        <h2 class="h2 grow">{{ t('us.pm.grants') }}</h2>
        <button type="button" class="btn btn-primary small" :aria-expanded="adding" @click="adding = !adding">{{ t('us.pm.addGrant') }}</button>
      </div>
      <p class="note">{{ t('us.pm.grantNote') }}</p>
      <form v-if="adding" class="add" @submit.prevent="grant">
        <label class="field grow">{{ t('us.pm.person') }}
          <select v-model="gPerson" class="input">
            <option value="" disabled>{{ t('us.pm.choose') }}</option>
            <option v-for="s in people" :key="s.id" :value="s.id">{{ label(s) }}</option>
          </select>
        </label>
        <label class="field">{{ t('us.pm.permission') }}
          <select v-model="gPerm" class="input">
            <option v-for="p in PERMS" :key="p" :value="p">{{ t('us.perm.' + p) }}</option>
          </select>
        </label>
        <button type="submit" class="btn btn-ghost" :disabled="!gPerson">{{ t('us.pm.give') }}</button>
      </form>
      <p v-if="!grants.length" class="note">{{ t('us.pm.noGrants') }}</p>
      <div v-for="g in grants" :key="g.s.id + g.p" class="row">
        <span class="who"><span class="nm">{{ label(g.s) }}</span><span class="sub">{{ g.by ? t('us.pm.by', { name: byId.get(g.by)?.name ?? g.by }) : t('us.pm.byExcel') }}</span></span>
        <span class="chip chip-plain">{{ t('us.perm.' + g.p) }}</span>
        <button v-if="g.p === 'admin' && g.s.id === me" type="button" class="btn btn-ghost tiny" disabled :title="t('us.pm.selfAdmin')">{{ t('us.pm.remove') }}</button>
        <button v-else type="button" class="btn tiny" :class="armed === g.s.id + g.p ? 'btn-danger solid' : 'btn-danger'" @click="revoke(g.s, g.p)" @blur="armed = ''">{{ armed === g.s.id + g.p ? t('us.pm.removeYes') : t('us.pm.remove') }}</button>
      </div>
    </section>

    <section class="card acting">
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
  </div>

  <section class="card ddg">
    <h2 class="h2">{{ t('us.pm.ddgH') }}</h2>
    <p class="note">{{ t('us.pm.ddgNote') }}</p>
    <p v-if="!deptList.length" class="note">{{ t('us.pm.noDepts') }}</p>
    <div v-for="[code, d] in deptList" :key="code" class="row">
      <span class="who"><span class="nm">{{ deptName(d) }}</span><span class="sub">{{ code }}</span></span>
      <select class="input ddg-sel" :value="(d as Dept & { ddgStaffId?: string }).ddgStaffId ?? ''" :aria-label="t('rank.ddg') + ' · ' + deptName(d)" @change="setDdg(code, ($event.target as HTMLSelectElement).value)">
        <option value="">{{ t('us.pm.noDdg') }}</option>
        <option v-for="s in ddgs" :key="s.id" :value="s.id">{{ s.name }}</option>
      </select>
    </div>
  </section>
</template>

<style scoped>
.wrap { display: flex; flex-wrap: wrap; gap: 20px; align-items: flex-start; }
.grants { flex: 999 1 520px; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.acting { flex: 1 1 360px; min-width: 0; display: flex; flex-direction: column; gap: 10px; }
.head { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.grow { flex: 1 1 200px; }
.small { min-height: 44px; }
.tiny { min-height: 44px; padding: 0 12px; font-size: 13px; }
.note { margin-bottom: 6px; }
.add { display: flex; flex-wrap: wrap; gap: 10px; align-items: flex-end; padding: 12px; margin-bottom: 6px; border: 1px solid var(--line); border-radius: 12px; background: var(--surface-2); }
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
.ddg { display: flex; flex-direction: column; gap: 4px; max-width: 860px; }
.ddg-sel { width: 280px; }
</style>
