<script setup lang="ts">
import { httpsCallable, type FunctionsError } from 'firebase/functions'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { functions } from '../../lib/firebase'
import { num } from '../../lib/holidays'
import { parseStaffBook, type ParsedBook, type SheetIn } from '../../lib/staffSheet'

const emit = defineEmits<{ done: [] }>()
const { t, te, tm, rt, locale } = useI18n()
const steps = computed(() => (tm('us.impSteps') as unknown[]).map((s) => rt(s as never)))

// Same shape as functions/src/staff.ts Plan.
interface Issue { code: string; value?: string }
interface Plan {
  rows: { row: number; staffId: string; name: string; status: 'new' | 'changed' | 'same' | 'error' | 'example'; issues: Issue[]; warnings?: Issue[]; changes: string[] }[]
  depts: { row: number; code: string; status: string; issues: Issue[] }[]
  missing: { id: string; name: string; rank: string; self: boolean }[]
  stats: { ready: number; new: number; changed: number; same: number; errors: number }
}
type Payload = { staff: ParsedBook['staff']; depts: ParsedBook['depts']; dryRun: boolean; deactivate?: string[] }
const importStaff = httpsCallable<Payload, Plan | { done: true; result: { new: number; changed: number; skipped: number; deactivated: number } }>(functions, 'importStaff', { timeout: 120_000 })

const fileName = ref('')
const book = ref<ParsedBook | null>(null)
const plan = ref<Plan | null>(null)
const busy = ref<'' | 'reading' | 'applying'>('')
const error = ref('')
const done = ref('')
const off = ref<string[]>([])
const dragging = ref(false)
const input = ref<HTMLInputElement>()

const reason = (e: unknown) => String(((e as FunctionsError)?.details as { reason?: string } | undefined)?.reason ?? '')
const errText = (k: string) => t('us.err.' + (te('us.err.' + k) ? k : 'generic'))
// For "-dup" issues the value is a row number, shown in Khmer digits like the rest.
const issueText = (i: Issue) => (te('us.iss.' + i.code) ? t('us.iss.' + i.code, { v: i.code.endsWith('-dup') && /^\d+$/.test(i.value ?? '') ? num(i.value!, locale.value) : (i.value ?? '') }) : i.code)

async function load(file: File | undefined) {
  if (!file) return
  error.value = ''
  done.value = ''
  plan.value = null
  book.value = null
  off.value = []
  fileName.value = file.name
  if (!/\.xlsx$/i.test(file.name)) return (error.value = errText('not-xlsx'))
  busy.value = 'reading'
  try {
    const { default: readXlsxFile } = await import('read-excel-file/browser')
    const parsed = parseStaffBook((await readXlsxFile(file)) as unknown as SheetIn[])
    if (!parsed) throw Object.assign(new Error(), { details: { reason: 'no-sheet' } })
    if (!parsed.staff.length) throw Object.assign(new Error(), { details: { reason: 'no-rows' } })
    book.value = parsed
    plan.value = (await importStaff({ staff: parsed.staff, depts: parsed.depts, dryRun: true })).data as Plan
  } catch (e) {
    error.value = errText(reason(e))
  } finally {
    busy.value = ''
    if (input.value) input.value.value = ''
  }
}

function onDrop(e: DragEvent) {
  dragging.value = false
  load(e.dataTransfer?.files?.[0])
}

const errorRows = computed(() => plan.value?.rows.filter((r) => r.status === 'error') ?? [])
const deptErrors = computed(() => plan.value?.depts.filter((d) => d.status === 'error') ?? [])
const warnRows = computed(() => plan.value?.rows.filter((r) => r.status !== 'error' && r.warnings?.length) ?? [])
const changedRows = computed(() => plan.value?.rows.filter((r) => r.status === 'new' || r.status === 'changed') ?? [])
const hasExample = computed(() => plan.value?.rows.some((r) => r.status === 'example'))
const toWrite = computed(() => (plan.value ? plan.value.stats.new + plan.value.stats.changed : 0))
const deptWrites = computed(() => plan.value?.depts.filter((d) => d.status === 'new' || d.status === 'changed').length ?? 0)
const canApply = computed(() => !!plan.value && (toWrite.value > 0 || off.value.length > 0 || deptWrites.value > 0))
const stats = computed(() => {
  const s = plan.value?.stats
  if (!s) return []
  return [
    { k: 'ready', n: s.ready, bg: '#EAF3E5', fg: '#2F5E1D' },
    { k: 'new', n: s.new, bg: '#E3F2FA', fg: '#005A8C' },
    { k: 'changed', n: s.changed, bg: '#EBEBFA', fg: '#14147A' },
    { k: 'errors', n: s.errors, bg: '#FDE8E8', fg: '#A3121A' },
  ]
})

async function apply() {
  if (!book.value || !plan.value) return
  busy.value = 'applying'
  error.value = ''
  try {
    const res = (await importStaff({ staff: book.value.staff, depts: book.value.depts, dryRun: false, deactivate: off.value })).data as { result: { new: number; changed: number; skipped: number; deactivated: number } }
    const r = res.result
    done.value = t('us.done', { new: num(r.new, locale.value), changed: num(r.changed, locale.value), skipped: num(r.skipped, locale.value), off: num(r.deactivated, locale.value) })
    plan.value = null
    book.value = null
    fileName.value = ''
  } catch (e) {
    error.value = errText(reason(e))
  } finally {
    busy.value = ''
  }
}

function reset() {
  plan.value = null
  book.value = null
  fileName.value = ''
  error.value = ''
  off.value = []
}
</script>

<template>
  <button type="button" class="btn btn-ghost back" @click="emit('done')">{{ t('us.backList') }}</button>
  <div class="wrap">
    <section class="card left">
      <h2 class="h2">{{ t('us.impH') }}</h2>
      <ol class="steps">
        <li v-for="(s, i) in steps" :key="i">{{ s }}</li>
      </ol>
      <div class="drop" :class="{ over: dragging }" @dragover.prevent="dragging = true" @dragleave="dragging = false" @drop.prevent="onDrop">
        <span class="xlsx">XLSX</span>
        <template v-if="fileName">
          <span class="fname">{{ fileName }}</span>
          <span v-if="busy === 'reading'" class="meta">{{ t('us.reading') }}</span>
          <span v-else-if="book" class="meta">{{ t('us.fileMeta', { rows: num(book.staff.length, locale), depts: num(book.depts.length, locale) }) }}</span>
        </template>
        <span v-else class="fname">{{ t('us.drop') }}</span>
        <div class="row">
          <a class="btn btn-ghost small" href="/NIS-data-template.xlsx" download>{{ t('us.template') }}</a>
          <button type="button" class="btn btn-ghost small" :disabled="!!busy" @click="input?.click()">{{ fileName ? t('us.other') : t('us.choose') }}</button>
        </div>
        <input ref="input" type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden @change="load(($event.target as HTMLInputElement).files?.[0])" />
      </div>
    </section>

    <section class="card right">
      <h2 class="h2">{{ t('us.check') }}</h2>
      <p v-if="error" class="banner banner-err" role="alert">{{ error }}</p>
      <p v-if="done" class="banner banner-ok" role="status">{{ done }}</p>
      <p v-if="!plan && !error && !done" class="note">{{ busy === 'reading' ? t('us.reading') : t('us.checkEmpty') }}</p>

      <template v-if="plan">
        <div class="stats">
          <div v-for="s in stats" :key="s.k" class="stat" :style="{ background: s.bg }">
            <span class="n" :style="{ color: s.fg }">{{ num(s.n, locale) }}</span>
            <span class="l">{{ t('us.stat.' + s.k) }}</span>
          </div>
        </div>
        <p v-if="errorRows.length || deptErrors.length" class="note">{{ t('us.fixNote') }}</p>

        <div v-for="d in deptErrors" :key="'d' + d.row" class="issue">
          <span class="chip chip-err">{{ t('us.error') }}</span>
          <span class="txt">{{ t('us.deptRow', { n: num(d.row, locale) }) }}៖ {{ d.issues.map(issueText).join(' · ') }}</span>
        </div>
        <div v-for="r in errorRows" :key="r.row" class="issue">
          <span class="chip chip-err">{{ t('us.error') }}</span>
          <span class="txt">{{ t('us.rowN', { n: num(r.row, locale) }) }}<template v-if="r.name"> ({{ r.name }})</template>៖ {{ r.issues.map(issueText).join(' · ') }}</span>
        </div>
        <div v-for="r in warnRows" :key="'w' + r.row" class="issue">
          <span class="chip chip-warn">{{ t('us.checkKind') }}</span>
          <span class="txt">{{ t('us.rowN', { n: num(r.row, locale) }) }}<template v-if="r.name"> ({{ r.name }})</template>៖ {{ r.warnings!.map(issueText).join(' · ') }}</span>
        </div>
        <div v-for="m in plan.missing" :key="m.id" class="issue">
          <span class="chip chip-warn">{{ t('us.checkKind') }}</span>
          <span class="txt">{{ m.self ? t('us.missingSelf', { name: m.name }) : t('us.missing', { name: m.name }) }}</span>
          <label v-if="!m.self" class="off-check"><input v-model="off" type="checkbox" :value="m.id" /> {{ t('us.turnOff') }}</label>
        </div>
        <p v-if="plan.missing.length" class="note">{{ t('us.offNote') }}</p>
        <p v-if="hasExample" class="note">{{ t('us.example') }}</p>

        <details v-if="changedRows.length" class="details">
          <summary>{{ t('us.details', { n: num(changedRows.length, locale) }) }}</summary>
          <div v-for="r in changedRows" :key="r.row" class="issue">
            <span class="chip" :class="r.status === 'new' ? 'chip-new' : 'chip-chg'">{{ r.status === 'new' ? t('us.newKind') : t('us.changedKind') }}</span>
            <span class="txt">{{ r.staffId }} · {{ r.name }}<template v-if="r.changes.length"> — {{ r.changes.map((c) => t('us.field.' + c)).join(', ') }}</template></span>
          </div>
        </details>

        <p v-if="!canApply" class="banner banner-ok">{{ t('us.nothing') }}</p>
        <div class="foot">
          <button type="button" class="btn btn-ghost" :disabled="busy === 'applying'" @click="reset">{{ t('us.cancel') }}</button>
          <button type="button" class="btn btn-primary" :disabled="!canApply || !!busy" @click="apply">{{ busy === 'applying' ? t('us.applying') : t('us.apply', { n: num(toWrite, locale) }) }}</button>
        </div>
      </template>
      <button v-if="done" type="button" class="btn btn-ghost start" @click="emit('done')">{{ t('us.backList') }}</button>
    </section>
  </div>
</template>

<style scoped>
.back { align-self: flex-start; justify-self: start; display: inline-flex; width: auto; min-height: 44px; margin-bottom: 12px; }
.wrap { display: flex; flex-wrap: wrap; gap: 20px; align-items: flex-start; }
.left { flex: 1 1 360px; min-width: 0; display: flex; flex-direction: column; gap: 12px; }
.right { flex: 999 1 520px; min-width: 0; display: flex; flex-direction: column; gap: 10px; }
.steps { margin: 0; padding-left: 20px; font-size: 13.5px; line-height: 1.8; color: var(--ink-2); }
.drop { border: 1.5px dashed var(--field); border-radius: 14px; padding: 18px; display: flex; flex-direction: column; align-items: center; gap: 10px; text-align: center; }
.drop.over { border-color: var(--accent); background: var(--accent-soft); }
.xlsx { width: 44px; height: 44px; border-radius: 10px; background: #EAF3E5; color: #2F5E1D; font-size: 12px; font-weight: 700; display: flex; align-items: center; justify-content: center; }
.fname { font-size: 14px; font-weight: 600; overflow-wrap: anywhere; }
.meta { font-size: 12.5px; color: var(--muted); }
.row { display: flex; gap: 8px; flex-wrap: wrap; justify-content: center; }
.small { min-height: 44px; }
.stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 10px; }
.stat { padding: 10px 12px; border-radius: 12px; display: flex; flex-direction: column; }
.stat .n { font-size: 24px; font-weight: 700; line-height: 1.4; }
.stat .l { font-size: 12.5px; color: var(--ink-2); }
.issue { display: flex; align-items: center; gap: 12px; padding: 10px 0; border-top: 1px solid var(--line-soft); flex-wrap: wrap; }
.issue .chip { flex: none; }
.txt { flex: 1 1 260px; font-size: 13.5px; line-height: 1.6; }
.chip-err { background: #FDE8E8; color: #A3121A; }
.chip-new { background: #E3F2FA; color: #005A8C; }
.chip-chg { background: #EBEBFA; color: #14147A; }
.off-check { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 12px; border: 1px solid var(--field); border-radius: 10px; font-size: 13.5px; font-weight: 600; cursor: pointer; }
.off-check input { width: 18px; height: 18px; accent-color: #A61B1B; }
.details summary { cursor: pointer; min-height: 44px; display: flex; align-items: center; font-size: 13.5px; font-weight: 600; color: var(--accent); }
.foot { display: flex; justify-content: flex-end; gap: 10px; padding-top: 10px; border-top: 1px solid var(--line); }
.start { align-self: flex-start; }
</style>
