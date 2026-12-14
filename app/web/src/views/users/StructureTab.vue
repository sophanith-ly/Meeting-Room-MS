<script setup lang="ts">
// Users page → Structure: departments and the offices inside them (saveDept, removeDept, fillStructure).
// People's office is stored by its Khmer name; renaming an office moves its people with it.
import { computed, nextTick, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { call, type CallError } from '../../lib/booking'
import { num } from '../../lib/holidays'
import type { Dept, Staff } from './types'

const props = defineProps<{ staff: Staff[]; depts: Record<string, Dept> }>()
const { t, te, locale } = useI18n()

const list = computed(() =>
  Object.entries(props.depts)
    .map(([code, d]) => ({ ...d, code }))
    .sort((a, b) => (a.order ?? 999) - (b.order ?? 999) || a.code.localeCompare(b.code)),
)
const officeCount = computed(() => list.value.reduce((n, d) => n + (d.offices?.length ?? 0), 0))
const active = computed(() => props.staff.filter((s) => s.active !== false))
const inDept = (code: string) => active.value.filter((s) => s.dept === code).length
const inOffice = (code: string, office: string) => active.value.filter((s) => s.dept === code && s.office === office).length
const noOffice = (d: Dept & { code: string }) => active.value.filter((s) => s.dept === d.code && !(d.offices ?? []).some((o) => o.nameKm === s.office)).length
const nm = (o: { nameKm?: string; nameEn?: string }) => (locale.value === 'en' && o.nameEn ? o.nameEn : o.nameKm || '')
const n = (v: number) => num(v, locale.value)

const status = ref<{ ok: boolean; text: string } | null>(null)
const issueText = (i: { code: string; value?: string }) => {
  const [v, c] = String(i.value ?? '').split('|')
  return te('us.st.iss.' + i.code) ? t('us.st.iss.' + i.code, { v, n: n(Number(c ?? 0)) }) : i.code
}

// ---- Fill from the 2025 prakas
const filling = ref(false)
async function fill() {
  filling.value = true
  status.value = null
  try {
    const r = await call<{ depts: number; offices: number }>('fillStructure', {})
    status.value = { ok: true, text: r.depts || r.offices ? t('us.st.filled', { d: n(r.depts), o: n(r.offices) }) : t('us.st.fillNone') }
  } catch {
    status.value = { ok: false, text: t('us.st.failed') }
  } finally {
    filling.value = false
  }
}

// ---- Edit one department (or a new one: editing = '+')
interface Row { nameKm: string; nameEn: string; was: string }
const editing = ref('')
const form = ref({ code: '', nameKm: '', nameEn: '', offices: [] as Row[] })
const issues = ref<string[]>([])
const saving = ref(false)
const armed = ref(false)
function open(d?: Dept & { code: string }) {
  editing.value = d ? d.code : '+'
  form.value = d
    ? { code: d.code, nameKm: d.nameKm ?? '', nameEn: d.nameEn ?? '', offices: (d.offices ?? []).map((o) => ({ nameKm: o.nameKm, nameEn: o.nameEn ?? '', was: o.nameKm })) }
    : { code: '', nameKm: '', nameEn: '', offices: [{ nameKm: '', nameEn: '', was: '' }] }
  issues.value = []
  armed.value = false
  status.value = null
  nextTick(() => (document.querySelector('.edit-form input:not([disabled])') as HTMLInputElement | null)?.focus())
}
function addOffice() {
  form.value.offices.push({ nameKm: '', nameEn: '', was: '' })
  nextTick(() => {
    const boxes = document.querySelectorAll<HTMLInputElement>('.edit-form .off-km')
    boxes[boxes.length - 1]?.focus()
  })
}
const dropOffice = (i: number) => form.value.offices.splice(i, 1)
const used = (r: Row) => (r.was && editing.value !== '+' ? inOffice(editing.value, r.was) : 0)

async function save() {
  saving.value = true
  issues.value = []
  try {
    const isNew = editing.value === '+'
    const r = await call<{ code: string; moved: number }>('saveDept', { ...form.value, isNew })
    editing.value = ''
    status.value = { ok: true, text: r.moved ? t('us.st.savedMoved', { n: n(r.moved) }) : t('us.st.saved') }
  } catch (e) {
    const list = ((e as CallError).details?.issues as { code: string; value?: string }[] | undefined) ?? []
    issues.value = list.length ? list.map(issueText) : [t('us.st.failed')]
  } finally {
    saving.value = false
  }
}
async function remove() {
  if (!armed.value) return void (armed.value = true)
  saving.value = true
  try {
    await call('removeDept', { code: editing.value })
    editing.value = ''
    status.value = { ok: true, text: t('us.st.removed') }
  } catch (e) {
    const d = (e as CallError).details ?? {}
    issues.value = [d.reason === 'dept-in-use' ? t('us.st.iss.dept-in-use', { n: n(Number(d.n ?? 0)) }) : t('us.st.failed')]
  } finally {
    saving.value = false
    armed.value = false
  }
}
</script>

<template>
  <p v-if="status" class="banner" :class="status.ok ? 'banner-ok' : 'banner-err'" :role="status.ok ? 'status' : 'alert'">{{ status.text }}</p>
  <section class="card top">
    <div class="head">
      <div class="grow">
        <h2 class="h2">{{ t('us.st.h') }}</h2>
        <p class="note">{{ t('us.st.count', { d: n(list.length), o: n(officeCount) }) }} · {{ t('us.st.note') }}</p>
      </div>
      <button type="button" class="btn btn-primary" :disabled="editing !== ''" @click="open()">{{ t('us.st.newDept') }}</button>
    </div>
    <div v-if="!officeCount" class="fill">
      <p>{{ t('us.st.fillNote') }}</p>
      <button type="button" class="btn btn-ghost" :disabled="filling" @click="fill">{{ filling ? t('us.st.filling') : t('us.st.fill') }}</button>
    </div>
  </section>

  <form v-if="editing === '+'" class="card edit-form" @submit.prevent="save">
    <h3 class="h3">{{ t('us.st.newDept') }}</h3>
    <div class="dept-fields">
      <label class="fld code"><span class="label">{{ t('us.st.code') }}</span><input v-model="form.code" class="input" maxlength="30" required autocapitalize="characters" :placeholder="t('us.st.codePh')" /></label>
      <label class="fld"><span class="label">{{ t('us.st.nameKm') }}</span><input v-model="form.nameKm" class="input" maxlength="160" required /></label>
      <label class="fld"><span class="label">{{ t('us.st.nameEn') }}</span><input v-model="form.nameEn" class="input" maxlength="160" /></label>
    </div>
    <h4 class="sub-h">{{ t('us.st.offices') }}</h4>
    <div v-for="(r, i) in form.offices" :key="i" class="off-row">
      <input v-model="r.nameKm" class="input off-km" maxlength="160" :aria-label="t('us.st.officeKm') + ' ' + (i + 1)" :placeholder="t('us.st.officeKm')" />
      <input v-model="r.nameEn" class="input" maxlength="160" :aria-label="t('us.st.officeEn') + ' ' + (i + 1)" :placeholder="t('us.st.officeEn')" />
      <button type="button" class="btn btn-ghost x" :aria-label="t('us.st.dropOffice') + ' ' + (r.nameKm || i + 1)" @click="dropOffice(i)">×</button>
    </div>
    <button type="button" class="btn btn-ghost add" @click="addOffice">{{ t('us.st.addOffice') }}</button>
    <ul v-if="issues.length" class="bad" role="alert"><li v-for="x in issues" :key="x">{{ x }}</li></ul>
    <div class="acts">
      <button type="button" class="btn btn-ghost" @click="editing = ''">{{ t('us.ed.cancel') }}</button>
      <button type="submit" class="btn btn-primary" :disabled="saving">{{ saving ? t('us.ed.saving') : t('us.ed.save') }}</button>
    </div>
  </form>

  <section v-for="(d, k) in list" :key="d.code" class="card dept">
    <template v-if="editing !== d.code">
      <div class="head">
        <span class="no" aria-hidden="true">{{ n(k + 1) }}</span>
        <div class="grow">
          <h3 class="h3">{{ nm(d) }}</h3>
          <p class="meta"><span class="chip chip-plain">{{ d.code }}</span> {{ t('us.st.people', { n: n(inDept(d.code)) }) }}</p>
        </div>
        <button type="button" class="btn btn-ghost tiny" :disabled="editing !== ''" :aria-label="t('us.ed.btn') + ' ' + nm(d)" @click="open(d)">{{ t('us.ed.btn') }}</button>
      </div>
      <ul v-if="d.offices?.length" class="offices">
        <li v-for="o in d.offices" :key="o.nameKm"><span class="o-name">{{ nm(o) }}</span><span class="o-n">{{ t('us.st.people', { n: n(inOffice(d.code, o.nameKm)) }) }}</span></li>
        <li v-if="noOffice(d)" class="none"><span class="o-name">{{ t('us.st.noOffice') }}</span><span class="o-n">{{ t('us.st.people', { n: n(noOffice(d)) }) }}</span></li>
      </ul>
      <p v-else class="note">{{ t('us.st.noOffices') }}</p>
    </template>

    <form v-else class="edit-form" @submit.prevent="save">
      <div class="dept-fields">
        <label class="fld code"><span class="label">{{ t('us.st.code') }}</span><input :value="form.code" class="input" disabled /></label>
        <label class="fld"><span class="label">{{ t('us.st.nameKm') }}</span><input v-model="form.nameKm" class="input" maxlength="160" required /></label>
        <label class="fld"><span class="label">{{ t('us.st.nameEn') }}</span><input v-model="form.nameEn" class="input" maxlength="160" /></label>
      </div>
      <h4 class="sub-h">{{ t('us.st.offices') }}</h4>
      <p class="note">{{ t('us.st.renameNote') }}</p>
      <div v-for="(r, i) in form.offices" :key="i" class="off-row">
        <input v-model="r.nameKm" class="input off-km" maxlength="160" :aria-label="t('us.st.officeKm') + ' ' + (i + 1)" :placeholder="t('us.st.officeKm')" />
        <input v-model="r.nameEn" class="input" maxlength="160" :aria-label="t('us.st.officeEn') + ' ' + (i + 1)" :placeholder="t('us.st.officeEn')" />
        <button type="button" class="btn btn-ghost x" :disabled="used(r) > 0" :title="used(r) ? t('us.st.iss.office-in-use', { v: r.was, n: n(used(r)) }) : ''" :aria-label="t('us.st.dropOffice') + ' ' + (r.nameKm || i + 1)" @click="dropOffice(i)">×</button>
      </div>
      <button type="button" class="btn btn-ghost add" @click="addOffice">{{ t('us.st.addOffice') }}</button>
      <ul v-if="issues.length" class="bad" role="alert"><li v-for="x in issues" :key="x">{{ x }}</li></ul>
      <div class="acts">
        <button type="button" class="btn tiny del" :class="armed ? 'btn-danger solid' : 'btn-danger'" :disabled="saving || inDept(d.code) > 0" :title="inDept(d.code) ? t('us.st.iss.dept-in-use', { n: n(inDept(d.code)) }) : ''" @click="remove" @blur="armed = false">{{ armed ? t('us.st.removeYes') : t('us.st.remove') }}</button>
        <span class="grow" />
        <button type="button" class="btn btn-ghost" @click="editing = ''">{{ t('us.ed.cancel') }}</button>
        <button type="submit" class="btn btn-primary" :disabled="saving">{{ saving ? t('us.ed.saving') : t('us.ed.save') }}</button>
      </div>
    </form>
  </section>
</template>

<style scoped>
.card + .card { margin-top: 14px; }
.top { display: flex; flex-direction: column; gap: 12px; }
.head { display: flex; align-items: flex-start; gap: 12px; flex-wrap: wrap; }
.grow { flex: 1 1 220px; min-width: 0; }
.dept .head { flex-wrap: nowrap; }
.dept .head .grow { flex: 1 1 0; }
.h3 { font-size: 16px; font-weight: 700; margin: 0; }
.no { flex: none; width: 32px; height: 32px; border-radius: 10px; display: grid; place-items: center; background: var(--hover); font-weight: 700; color: var(--ink-2); }
.meta { margin: 4px 0 0; font-size: 13px; color: var(--muted); display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.fill { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; padding: 12px 14px; border-radius: 12px; background: var(--surface-2); border: 1px dashed var(--line); }
.fill p { margin: 0; flex: 1 1 260px; font-size: 14px; }
.btn { min-height: 44px; }
.tiny { padding: 0 14px; font-size: 13px; }
.offices { list-style: none; margin: 12px 0 0; padding: 0 0 0 44px; display: flex; flex-direction: column; }
.offices li { display: flex; gap: 12px; align-items: baseline; padding: 9px 0; border-top: 1px solid var(--line-soft); font-size: 14px; }
.offices li.none { color: var(--muted); font-style: italic; }
.o-name { flex: 1 1 auto; min-width: 0; }
.o-n { flex: none; font-size: 12.5px; color: var(--muted); }
.dept > .note { margin: 10px 0 0 44px; }
.edit-form { display: flex; flex-direction: column; gap: 10px; }
.dept-fields { display: grid; grid-template-columns: 140px 1fr 1fr; gap: 10px; }
.fld { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.sub-h { margin: 6px 0 0; font-size: 14px; font-weight: 700; }
.off-row { display: grid; grid-template-columns: 1fr 1fr 44px; gap: 8px; }
.x { padding: 0; font-size: 20px; }
.add { align-self: flex-start; }
.acts { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.bad { margin: 0; padding-left: 18px; color: var(--danger, #B42318); font-size: 13.5px; }
@media (max-width: 640px) {
  .dept-fields { grid-template-columns: 1fr; }
  .off-row { grid-template-columns: 1fr 44px; }
  .off-row .input:nth-child(2) { grid-column: 1; grid-row: 2; }
  .off-row .x { grid-row: 1 / span 2; grid-column: 2; align-self: center; }
  .offices { padding-left: 0; }
  .dept > .note { margin-left: 0; }
}
</style>
