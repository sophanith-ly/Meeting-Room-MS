<script setup lang="ts">
// The meeting results report (របាយការណ៍លទ្ធផលកិច្ចប្រជុំ) on the NIS template, a second format beside the minutes
// (MinutesPrint.vue). It starts from an approved minutes version and every part can be edited on this page before
// printing or downloading Word. Edits stay on this device (localStorage), per meeting and version. Always in Khmer.
import { doc, getDoc, onSnapshot } from 'firebase/firestore'
import { computed, onUnmounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import { db } from '../../lib/firebase'
import { handDate, km } from '../../lib/letter'
import type { MinutesVersion } from '../../lib/minutes'
import { endLines, letterOf, lines, reportDefaults, reportName, sigSlots, type ReportForm } from '../../lib/report'

const { t } = useI18n()
const route = useRoute()
const id = computed(() => String(route.params.id))
const v = computed(() => String(route.params.v))
const mv = ref<MinutesVersion | null | undefined>(undefined)
const form = ref<ReportForm | null>(null)
const key = computed(() => `nis-report:${id.value}:${v.value}`)
let purpose = ''

let stop: (() => void) | null = null
watch([id, v], ([bid, ver]) => {
  stop?.()
  form.value = null
  purpose = ''
  getDoc(doc(db, 'bookingDetails', bid)).then((s) => { purpose = String(s.data()?.purpose ?? '') }).catch(() => {}).finally(() => {
    stop = onSnapshot(doc(db, 'minutes', bid, 'versions', ver), (s) => {
      mv.value = s.exists() ? (s.data() as MinutesVersion) : null
      if (mv.value && !form.value) form.value = load() ?? reportDefaults(mv.value, purpose)
    }, () => (mv.value = null))
  })
}, { immediate: true })
onUnmounted(() => stop?.())

function load(): ReportForm | null {
  try { const s = localStorage.getItem(key.value); return s ? (JSON.parse(s) as ReportForm) : null } catch { return null }
}
watch(form, (f) => { if (f) try { localStorage.setItem(key.value, JSON.stringify(f)) } catch { /* storage full or off */ } }, { deep: true })

// Changing the recipient also changes it where it was written into the default sentences.
watch(() => form.value?.to, (now, was) => {
  const f = form.value
  if (!f || !now || !was || now === was) return
  f.intro = f.intro.split(was).join(now)
  for (const r of f.reviewers) r.head = r.head.split(was).join(now)
})
function reset() {
  if (!mv.value || !confirm(t('mt.rp.resetAsk'))) return
  localStorage.removeItem(key.value)
  form.value = reportDefaults(mv.value, purpose)
}
const addReviewer = () => form.value?.reviewers.push({ head: `បានពិនិត្យ និងបញ្ជូនមក${form.value.to}`, title: '', name: '' })
const removeReviewer = (i: number) => form.value?.reviewers.splice(i, 1)

const COLS = [1, 2] as const
const date = handDate(Date.now())
const slots = computed(() => sigSlots(form.value?.reviewers.length ?? 0))
const rows = computed(() => Math.max(1, ...slots.value.map((s) => s.row)))
const at = (row: number, col: 1 | 2) => slots.value.find((s) => s.row === row && s.col === col)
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
      <p class="note">{{ t('mt.rp.hint') }}</p>
      <div class="grid2">
        <label class="field">{{ t('mt.rp.to') }}<input v-model="form.to" class="input" /></label>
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

    <article v-if="form" class="paper">
      <div class="head">
        <div class="org"><img src="/nis-logo.jpg" alt="Logo វិទ្យាស្ថានជាតិស្ថិតិ" class="logo" /><span class="moul sm">វិទ្យាស្ថានជាតិស្ថិតិ</span></div>
        <div class="kingdom"><span class="moul">ព្រះរាជាណាចក្រកម្ពុជា</span><span class="moul sm">ជាតិ សាសនា ព្រះមហាក្សត្រ</span><span class="orn" aria-hidden="true">❧❧❧</span></div>
      </div>
      <p class="no">លេខ៖ {{ form.no.trim() || '..........................' }} រ.ជ.ស</p>
      <p class="moul to">សូមគោរពជូន<br />{{ form.to }}</p>
      <p class="para"><span class="moul sm">កម្មវត្ថុ៖</span> {{ form.subject }}</p>
      <p v-for="(l, i) in lines(form.intro)" :key="'i' + i" class="para ind">{{ l }}</p>

      <h3 class="sec"><span>១)</span> <span class="moul sm">របៀបវារៈ</span></h3>
      <p v-for="(l, i) in lines(form.agenda)" :key="'a' + i" class="para li">{{ letterOf(i) }} {{ l }}</p>
      <h3 class="sec"><span>២)</span> <span class="moul sm">គោលបំណង</span></h3>
      <p v-for="(l, i) in lines(form.purpose)" :key="'p' + i" class="para li">{{ letterOf(i) }} {{ l }}</p>
      <h3 class="sec"><span>៣)</span> <span class="moul sm">ការធ្វើបទបង្ហាញ</span></h3>
      <p v-for="(l, i) in lines(form.talks)" :key="'t' + i" class="para ind">{{ km(i + 1) }}) {{ l }}</p>
      <h3 class="sec"><span>៤)</span> <span class="moul sm">លទ្ធផលនៃកិច្ចប្រជុំ</span></h3>
      <p class="para ind">បន្ទាប់ពីការធ្វើបទបង្ហាញនីមួយៗ និងការពិភាក្សា កិច្ចប្រជុំទទួលបានលទ្ធផលដូចខាងក្រោម៖</p>
      <ul class="bul"><li v-for="(l, i) in lines(form.results)" :key="'r' + i">{{ l }}</li></ul>
      <p v-for="(l, i) in lines(form.closing)" :key="'c' + i" class="para ind">{{ l }}</p>
      <p v-for="(l, i) in endLines(form.to)" :key="'e' + i" class="para ind">{{ l }}</p>

      <div class="sigs" :style="{ gridTemplateRows: `repeat(${rows}, auto)` }">
        <template v-for="row in rows" :key="row">
          <div v-for="col in COLS" :key="col" class="sig" :style="{ gridRow: row, gridColumn: col }">
            <template v-if="at(row, col)">
              <template v-if="at(row, col)!.who === 'author'">
                <span>{{ date.lunar }}</span><span>{{ date.solar }}</span>
                <span class="moul sm">{{ form.authorTitle }}</span><span class="line" /><span class="moul sm">{{ form.author }}</span>
              </template>
              <template v-else>
                <span v-for="(l, k) in lines(form.reviewers[at(row, col)!.who as number].head)" :key="k">{{ l }}</span>
                <span>{{ date.lunar }}</span><span>{{ date.solar }}</span>
                <span class="moul sm">{{ form.reviewers[at(row, col)!.who as number].title }}</span><span class="line" />
                <span class="moul sm">{{ form.reviewers[at(row, col)!.who as number].name }}</span>
              </template>
            </template>
          </div>
        </template>
      </div>
    </article>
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
.paper { box-sizing: border-box; width: 100%; max-width: 794px; background: #FFFFFF; box-shadow: 0 2px 10px rgba(20, 24, 31, 0.12); padding: 48px 64px 64px; display: flex; flex-direction: column; gap: 6px; font-size: 14.5px; line-height: 1.9; color: #000000; }
.moul { font-family: 'Moul', 'Kantumruy Pro', serif; font-weight: 400; font-size: 15px; line-height: 2.1; }
.moul.sm { font-size: 13px; }
.head { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
.org { display: flex; flex-direction: column; align-items: center; text-align: center; padding-top: 24px; }
.logo { width: 84px; height: 84px; object-fit: contain; }
.kingdom { display: flex; flex-direction: column; align-items: center; flex: 1; padding-left: 40px; }
.orn { font-size: 13px; letter-spacing: 4px; }
.no { margin: 0; }
.to { margin: 8px 0; text-align: center; }
.para { margin: 0; text-align: justify; white-space: pre-wrap; }
.ind { text-indent: 40px; }
.li { padding-left: 40px; text-indent: -20px; }
.sec { margin: 8px 0 0; font-size: 14.5px; font-weight: 700; }
.bul { margin: 0; padding-left: 40px; text-align: justify; }
.sigs { display: grid; grid-template-columns: 1fr 1fr; column-gap: 24px; row-gap: 12px; margin-top: 18px; }
.sig { display: flex; flex-direction: column; align-items: center; text-align: center; font-size: 13.5px; line-height: 1.8; break-inside: avoid; }
.line { display: block; height: 60px; }
@media (max-width: 760px) {
  .paper { padding: 28px 18px 32px; font-size: 13px; }
  .grid2, .sigs { grid-template-columns: 1fr; }
  .sig { grid-column: 1 !important; grid-row: auto !important; }
  .kingdom { padding-left: 0; }
  .para { text-align: left; }
}
</style>

<style>
@media print {
  @page { size: A4; margin: 14mm 0; }
  .no-print, nav.side, nav.tabbar { display: none !important; }
  .shell, .main { display: block !important; padding: 0 !important; margin: 0 !important; zoom: 1 !important; }
  .paper { box-shadow: none !important; max-width: none !important; width: 210mm !important; padding: 0 18mm !important; }
}
</style>
