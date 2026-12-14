<script setup lang="ts">
// A shared version of the minutes on the official template (issue #6, spec M4 §1): the national heading, the NIS logo,
// attendance, each agenda item with its decision, follow-up tasks, the closing time, and the minute-taker's and
// chair's signatures. "Print / PDF" uses the browser's print, as the invitation letter does. Always in Khmer.
import { doc, onSnapshot } from 'firebase/firestore'
import { computed, onUnmounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import { db } from '../../lib/firebase'
import { countKm } from '../../lib/gender'
import { dateLong, hm, km } from '../../lib/letter'
import type { MinutesVersion } from '../../lib/minutes'
import { usePrintCss } from '../../lib/printCss'

usePrintCss('@page { size: A4; margin: 14mm 0; } .no-print, nav.side, nav.tabbar { display: none !important; } .shell, .main { display: block !important; padding: 0 !important; margin: 0 !important; zoom: 1 !important; } .paper { box-shadow: none !important; max-width: none !important; width: 210mm !important; padding: 0 18mm !important; }')

const { t } = useI18n()
const route = useRoute()
const id = computed(() => String(route.params.id))
const v = computed(() => String(route.params.v))
const doc_ = ref<MinutesVersion | null | undefined>(undefined)
let stop: (() => void) | null = null
watch([id, v], ([bid, ver]) => {
  stop?.()
  stop = onSnapshot(doc(db, 'minutes', bid, 'versions', ver), (s) => (doc_.value = s.exists() ? (s.data() as MinutesVersion) : null), () => (doc_.value = null))
}, { immediate: true })
onUnmounted(() => stop?.())

const ROLE: Record<string, string> = { chair: 'អធិបតី', presenter: 'អ្នកធ្វើបទបង្ហាញ', note: 'អ្នកកត់ត្រា', att: 'អ្នកចុះវត្តមាន', member: 'អ្នកចូលរួម', walkin: 'អ្នកមកដោយមិនបានអញ្ជើញ' }
const present = computed(() => doc_.value?.attendees.filter((a) => a.present) ?? [])
const absent = computed(() => doc_.value?.attendees.filter((a) => !a.present) ?? [])
const chairName = computed(() => doc_.value?.attendees.find((a) => a.role === 'chair')?.name ?? doc_.value?.approvedByName ?? '')
const dueKm = (d: string) => (d ? dateLong(Date.parse(`${d}T12:00:00+07:00`), false) : '—')
const print = () => window.print()
// Word download (issue #28): the docx library is loaded only when asked for.
async function downloadWord(v: MinutesVersion) {
  const { minutesDocx, docxName } = await import('../../lib/minutesDocx')
  const url = URL.createObjectURL(await minutesDocx(v))
  const a = document.createElement('a')
  a.href = url
  a.download = docxName(v)
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}
const word = () => doc_.value && downloadWord(doc_.value)
</script>

<template>
  <div class="wrap">
    <header class="top no-print">
      <RouterLink :to="`/meetings/${id}?tab=min`" class="btn btn-ghost">‹ {{ t('mt.mn.back') }}</RouterLink>
      <h1 class="grow">{{ t('mt.mn.printH') }}</h1>
      <button v-if="doc_" type="button" class="btn btn-ghost" @click="word">Word</button>
      <button v-if="doc_" type="button" class="btn btn-primary" @click="print">{{ t('mt.mn.printBtn') }}</button>
    </header>
    <p v-if="doc_ === null" class="banner banner-err">{{ t('mt.mn.noAccess') }}</p>

    <article v-if="doc_" class="paper">
      <div class="kingdom"><span class="moul">ព្រះរាជាណាចក្រកម្ពុជា</span><span class="moul sm">ជាតិ សាសនា ព្រះមហាក្សត្រ</span><span class="orn" aria-hidden="true">❧❧❧</span></div>
      <div class="org"><img src="/nis-logo.jpg" alt="Logo វិទ្យាស្ថានជាតិស្ថិតិ" class="logo" /><span class="moul sm">ក្រសួងផែនការ</span><span class="moul sm">វិទ្យាស្ថានជាតិស្ថិតិ</span></div>
      <h2 class="moul ttl">កំណត់ហេតុកិច្ចប្រជុំ</h2>
      <p class="subj">{{ doc_.title }}</p>
      <div class="info">
        <div class="ir"><span class="ik">កាលបរិច្ឆេទ</span><span>{{ dateLong(doc_.start) }}</span></div>
        <div class="ir"><span class="ik">ម៉ោង</span><span>{{ hm(doc_.start) }} ដល់ {{ doc_.closedAt ? km(doc_.closedAt) : '—' }}</span></div>
        <div v-if="doc_.roomName" class="ir"><span class="ik">ទីកន្លែង</span><span>បន្ទប់{{ doc_.roomName }}</span></div>
        <div class="ir"><span class="ik">អធិបតី</span><span>{{ chairName }}</span></div>
        <div class="ir"><span class="ik">អ្នកកត់ត្រា</span><span>{{ doc_.writtenBy || '—' }}</span></div>
      </div>

      <h3 class="sec">ក. វត្តមាន ({{ countKm(present, km) }})</h3>
      <ol class="list"><li v-for="a in present" :key="a.uid">{{ a.name }} — {{ ROLE[a.role] ?? a.role }}</li></ol>
      <p v-if="doc_.guests.length" class="para">ភ្ញៀវ ({{ countKm(doc_.guests, km, true) }})៖ {{ doc_.guests.map((g) => `${g.name} (${g.org})`).join(', ') }}</p>
      <p v-if="absent.length" class="para">អវត្តមាន៖ {{ absent.map((a) => a.name).join(', ') }}</p>

      <h3 class="sec">ខ. ខ្លឹមសារ និងសេចក្តីសម្រេច</h3>
      <section v-for="(it, i) in doc_.items" :key="i" class="it">
        <h4>{{ km(i + 1) }}. {{ it.topic }}</h4>
        <p v-if="it.body" class="para">{{ it.body }}</p>
        <p v-if="it.decision" class="para"><strong>សេចក្តីសម្រេច៖</strong> {{ it.decision }}</p>
      </section>

      <template v-if="doc_.tasks.length">
        <h3 class="sec">គ. ការងារត្រូវតាមដាន</h3>
        <table class="tbl">
          <thead><tr><th>ល.រ</th><th>ការងារ</th><th>អ្នកទទួលខុសត្រូវ</th><th>កាលកំណត់</th></tr></thead>
          <tbody><tr v-for="(x, i) in doc_.tasks" :key="i"><td>{{ km(i + 1) }}</td><td>{{ x.title }}</td><td>{{ x.owner }}</td><td>{{ dueKm(x.due) }}</td></tr></tbody>
        </table>
      </template>

      <p class="para">កិច្ចប្រជុំបានបញ្ចប់នៅម៉ោង {{ doc_.closedAt ? km(doc_.closedAt) : '—' }} នាថ្ងៃដដែល។</p>
      <div class="sigs">
        <div class="sig"><span>&nbsp;</span><span class="moul sm">អ្នកកត់ត្រា</span><span class="line" /><strong>{{ doc_.writtenBy }}</strong></div>
        <div class="sig"><span>បានឃើញ និងឯកភាព</span><span class="moul sm">អធិបតី</span><span class="line" /><strong>{{ doc_.approvedByName }}</strong></div>
      </div>
      <p class="ver">កំណែទី {{ km(doc_.v) }} · អនុម័តដោយ {{ doc_.approvedByName }}{{ doc_.approvedAt ? ' · ' + dateLong(doc_.approvedAt.toMillis(), false) : '' }}</p>
    </article>
  </div>
</template>

<style scoped>
.wrap { display: flex; flex-direction: column; gap: 16px; align-items: center; }
.top { align-self: stretch; display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.top h1 { margin: 0; font-size: 20px; }
.grow { flex: 1 1 200px; }
.paper { box-sizing: border-box; width: 100%; max-width: 794px; background: #FFFFFF; box-shadow: 0 2px 10px rgba(20, 24, 31, 0.12); padding: 56px 64px 64px; display: flex; flex-direction: column; gap: 8px; font-size: 14.5px; line-height: 1.9; color: #000000; }
.moul { font-family: 'Moul', 'Kantumruy Pro', serif; font-weight: 400; font-size: 15px; line-height: 2.1; }
.moul.sm { font-size: 13px; }
.kingdom { display: flex; flex-direction: column; align-items: center; }
.orn { font-size: 13px; letter-spacing: 4px; }
.org { display: flex; flex-direction: column; align-items: center; align-self: flex-start; text-align: center; }
.logo { width: 64px; height: 64px; object-fit: contain; }
.ttl { align-self: center; margin: 8px 0 0; font-size: 17px; }
.subj { margin: 0; align-self: center; text-align: center; font-weight: 700; }
.info { display: flex; flex-direction: column; padding-left: 28px; }
.ir { display: flex; gap: 8px; }
.ik { flex: none; width: 110px; font-weight: 600; }
.sec { margin: 10px 0 0; font-size: 15px; }
.it h4 { margin: 4px 0 0; font-size: 14.5px; }
.para { margin: 0; text-align: justify; white-space: pre-wrap; }
.list { margin: 0; padding-left: 28px; list-style-type: khmer; }
.tbl { width: 100%; border-collapse: collapse; font-size: 13.5px; }
.tbl th, .tbl td { border: 1px solid #000000; padding: 4px 8px; text-align: left; vertical-align: top; }
.sigs { display: flex; justify-content: space-between; gap: 24px; margin-top: 16px; }
.sig { flex: 1; display: flex; flex-direction: column; align-items: center; text-align: center; }
.line { display: block; height: 64px; }
.ver { margin: 16px 0 0; font-size: 11.5px; color: #5B6470; text-align: right; }
@media (max-width: 760px) {
  .paper { padding: 28px 18px 32px; font-size: 13px; }
  .info { padding-left: 0; }
  .ik { width: 92px; }
  .para { text-align: left; }
}
</style>

