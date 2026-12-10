<script setup lang="ts">
// The meeting results report (របាយការណ៍លទ្ធផលកិច្ចប្រជុំ) on the NIS template, a second format beside the minutes
// (MinutesPrint.vue). It starts from an approved minutes version and every part can be edited on this page before
// printing or downloading Word. Edits stay on this device (localStorage), per meeting and version, except for a
// confidential meeting: its text is never written to the device, so its edits last only while the page is open.
// Always in Khmer.
import { doc, getDoc, onSnapshot } from 'firebase/firestore'
import { computed, onUnmounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { onBeforeRouteLeave, useRoute } from 'vue-router'
import { db } from '../../lib/firebase'
import { km } from '../../lib/letter'
import type { MinutesVersion } from '../../lib/minutes'
import { reportDefaults, reportName, type ReportForm } from '../../lib/report'
import LetterHead from './LetterHead.vue'
import ReportBody from './ReportBody.vue'
import { usePrintCss } from '../../lib/printCss'

usePrintCss('@page { size: A4; margin: 0; } #app { display: none !important; } html, body { background: #FFFFFF !important; }')

const { t } = useI18n()
const route = useRoute()
const id = computed(() => String(route.params.id))
const v = computed(() => String(route.params.v))
const mv = ref<MinutesVersion | null | undefined>(undefined)
const form = ref<ReportForm | null>(null)
const key = computed(() => `nis-report:${id.value}:${v.value}`)
let purpose = ''

let stop: (() => void) | null = null
let opened = 0 // the latest meeting and version opened; a slower earlier one, or one left already, starts nothing
watch([id, v], ([bid, ver]) => {
  stop?.()
  stop = null
  const me = ++opened
  form.value = null
  purpose = ''
  getDoc(doc(db, 'bookingDetails', bid)).then((s) => { purpose = String(s.data()?.purpose ?? '') }).catch(() => {}).finally(() => {
    if (me !== opened) return
    stop = onSnapshot(doc(db, 'minutes', bid, 'versions', ver), (s) => {
      mv.value = s.exists() ? (s.data() as MinutesVersion) : null
      // A copy kept before this rule (or before the meeting was made confidential) is removed from the device.
      if (mv.value?.secret) forget()
      if (mv.value && !form.value) { form.value = load() ?? reportDefaults(mv.value, purpose); edited = false }
    }, () => (mv.value = null))
  })
}, { immediate: true })
onUnmounted(() => { opened++; stop?.() })

const secret = computed(() => !!mv.value?.secret)
let edited = false // a confidential report changed since it was opened (lost on leaving)
function forget() {
  try { localStorage.removeItem(key.value) } catch { /* storage off */ }
}
function load(): ReportForm | null {
  if (secret.value) return null
  try { const s = localStorage.getItem(key.value); return s ? (JSON.parse(s) as ReportForm) : null } catch { return null }
}
watch(form, (f, old) => {
  if (!f) return
  if (secret.value) { if (f === old) edited = true; return }
  try { localStorage.setItem(key.value, JSON.stringify(f)) } catch { /* storage full or off */ }
}, { deep: true })
// A confidential report's edits are not kept: ask before leaving the page or closing the tab with them.
onBeforeRouteLeave(() => !(secret.value && edited) || confirm(t('mt.rp.leaveAsk')))
const onUnload = (e: BeforeUnloadEvent) => { if (secret.value && edited) e.preventDefault() }
window.addEventListener('beforeunload', onUnload)
onUnmounted(() => window.removeEventListener('beforeunload', onUnload))

// Changing the recipient also changes it where it was written into the opening and the reviewers' lines: once the
// field is left (not on each key, when a part of a name typed so far could match other words), whole name for whole name.
let lastTo = ''
watch(form, (f, old) => { if (f && f !== old) lastTo = f.to }, { immediate: true })
function renameTo() {
  const f = form.value
  const now = f?.to.trim() ?? ''
  if (!f || !now || !lastTo || now === lastTo) return
  f.intro = f.intro.split(lastTo).join(now)
  for (const r of f.reviewers) r.head = r.head.split(lastTo).join(now)
  lastTo = now
}
function reset() {
  if (!mv.value || !confirm(t('mt.rp.resetAsk'))) return
  forget()
  form.value = reportDefaults(mv.value, purpose)
  edited = false
}
const addReviewer = () => form.value?.reviewers.push({ head: `បានពិនិត្យ និងបញ្ជូនមក${form.value.to}`, title: '', name: '' })
const removeReviewer = (i: number) => form.value?.reviewers.splice(i, 1)

const refLine = computed(() => `លេខ៖ ${form.value?.no.trim() || '.'.repeat(25)} រ.ជ.ស`)
const print = () => window.print()
async function word() {
  if (!form.value) return
  const { reportDocx } = await import('../../lib/reportDocx')
  const url = URL.createObjectURL(await reportDocx(form.value))
  const a = document.createElement('a')
  a.href = url
  a.download = reportName(mv.value?.title ?? '')
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}
</script>

<template>
  <div class="wrap">
    <header class="top no-print">
      <RouterLink :to="`/meetings/${id}?tab=min`" class="btn btn-ghost">‹ {{ t('mt.mn.back') }}</RouterLink>
      <h1 class="grow">{{ t('mt.rp.h') }}</h1>
      <button v-if="form" type="button" class="btn btn-ghost" @click="reset">{{ t('mt.rp.reset') }}</button>
      <button v-if="form" type="button" class="btn btn-ghost" @click="word">Word</button>
      <button v-if="form" type="button" class="btn btn-primary" @click="print">{{ t('mt.mn.printBtn') }}</button>
    </header>
    <p v-if="mv === null" class="banner banner-err">{{ t('mt.mn.noAccess') }}</p>

    <section v-if="form" class="card edit no-print">
      <p class="note">{{ t(secret ? 'mt.rp.hintSecret' : 'mt.rp.hint') }}</p>
      <div class="grid2">
        <label class="field">{{ t('mt.rp.to') }}<input v-model="form.to" class="input" @change="renameTo" /></label>
        <label class="field">{{ t('mt.rp.no') }}<input v-model="form.no" class="input" placeholder="......" /></label>
      </div>
      <label class="field">{{ t('mt.rp.subject') }}<input v-model="form.subject" class="input" /></label>
      <label class="field">{{ t('mt.rp.intro') }}<textarea v-model="form.intro" class="input" rows="4" /></label>
      <label class="field">១) {{ t('mt.rp.agenda') }}<textarea v-model="form.agenda" class="input" rows="3" /></label>
      <label class="field">២) {{ t('mt.rp.purpose') }}<textarea v-model="form.purpose" class="input" rows="3" /></label>
      <label class="field">៣) {{ t('mt.rp.talks') }}<textarea v-model="form.talks" class="input" rows="4" /></label>
      <label class="field">៤) {{ t('mt.rp.results') }}<textarea v-model="form.results" class="input" rows="4" /></label>
      <label class="field">{{ t('mt.rp.closing') }}<input v-model="form.closing" class="input" /></label>
      <h2 class="h3">{{ t('mt.rp.sigs') }}</h2>
      <div class="grid2">
        <label class="field">{{ t('mt.rp.authorTitle') }}<input v-model="form.authorTitle" class="input" /></label>
        <label class="field">{{ t('mt.rp.author') }}<input v-model="form.author" class="input" /></label>
      </div>
      <fieldset v-for="(r, i) in form.reviewers" :key="i" class="rev">
        <legend>{{ t('mt.rp.reviewer', { n: km(i + 1) }) }}</legend>
        <label class="field">{{ t('mt.rp.head') }}<textarea v-model="r.head" class="input" rows="2" /></label>
        <div class="grid2">
          <label class="field">{{ t('mt.rp.title') }}<input v-model="r.title" class="input" /></label>
          <label class="field">{{ t('mt.rp.name') }}<input v-model="r.name" class="input" /></label>
        </div>
        <button type="button" class="btn btn-ghost sm" @click="removeReviewer(i)">{{ t('mt.rp.remove') }}</button>
      </fieldset>
      <button type="button" class="btn btn-ghost self" @click="addReviewer">+ {{ t('mt.rp.add') }}</button>
    </section>

    <!-- The preview: the letterhead and foot of the invitation letter (LetterHead). -->
    <article v-if="form" class="paper">
      <LetterHead :ref-line="refLine" />
      <ReportBody :f="form" />
    </article>

    <!-- Print: A4 sheets, the letterhead on the first; head and foot rows keep the margins on every sheet. -->
    <Teleport to="body">
      <div v-if="form" class="rp-print">
        <article class="sheet">
          <LetterHead :ref-line="refLine" />
          <table class="flow"><thead><tr><td class="sp-t" /></tr></thead><tfoot><tr><td class="sp-b" /></tr></tfoot><tbody><tr><td>
            <div class="first" />
            <ReportBody :f="form" />
          </td></tr></tbody></table>
        </article>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.wrap { display: flex; flex-direction: column; gap: 16px; align-items: center; }
.top { align-self: stretch; display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.top h1 { margin: 0; font-size: 20px; }
.grow { flex: 1 1 200px; }
.edit { align-self: stretch; display: flex; flex-direction: column; gap: 10px; max-width: 794px; width: 100%; margin: 0 auto; box-sizing: border-box; }
.grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.field { display: flex; flex-direction: column; gap: 4px; font-weight: 600; font-size: 13.5px; }
.field .input { font-weight: 400; }
.rev { border: 1px solid var(--line, #D0D5DD); border-radius: 10px; padding: 10px 12px; display: flex; flex-direction: column; gap: 8px; }
.rev legend { font-weight: 600; padding: 0 4px; }
.sm.btn { align-self: flex-start; }
.self { align-self: flex-start; }
.note { margin: 0; color: var(--muted, #5B6470); font-size: 13px; }
.h3 { margin: 6px 0 0; font-size: 15px; }
  .grid2, .sigs { grid-template-columns: 1fr; }
/* The letter's paper: A4 at 96 dpi, the letter's font, the letterhead's top 6.3 cm and foot 2 cm. */
.paper { box-sizing: border-box; position: relative; width: 100%; max-width: 794px; min-height: calc(min(100%, 794px) * 297 / 210); background: #FFFFFF; box-shadow: 0 2px 10px rgba(20, 24, 31, 0.12); padding: 6.3cm 64px 3.2cm; font-family: 'Battambang', 'Khmer OS Battambang', 'Kantumruy Pro', serif; font-size: 12pt; line-height: 1.9; color: #000000; }
/* On screen the text runs on as one sheet: the letter's foot (address, QR, website) sits at its bottom. In print it is
   at the foot of the first sheet, as on the letter. */
.paper :deep(.lhd .foot) { top: auto; bottom: calc(0.6 * var(--u)); }
@media (max-width: 760px) {
  .paper { padding-left: 18px; padding-right: 18px; font-size: 13px; }
  .grid2 { grid-template-columns: 1fr; }
}
</style>

<style>
/* Printing (and "Save as PDF"): the report only, on A4 sheets with no page margin, as the invitation letter prints.
   The first sheet starts under the letterhead (6.3 cm); every sheet keeps 2 cm at the top and the bottom. */
.rp-print { display: none; }
@media print {
  .rp-print { display: block; }
  .rp-print .sheet { position: relative; box-sizing: border-box; width: 210mm; min-height: 297mm; padding: 0 2cm 0 2.5cm; font-family: 'Battambang', 'Khmer OS Battambang', 'Kantumruy Pro', serif; font-size: 12pt; line-height: 1.9; color: #000000; }
  .rp-print .flow { width: 100%; border-collapse: collapse; }
  .rp-print .flow td { padding: 0; vertical-align: top; }
  .rp-print .sp-t, .rp-print .sp-b { height: 2cm; }
  .rp-print .first { height: 4.3cm; }
}
</style>
