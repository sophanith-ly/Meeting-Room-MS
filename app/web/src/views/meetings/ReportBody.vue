<script setup lang="ts">
// The text of the meeting results report under the letterhead (ReportPrint.vue), shared by the preview and the print.
import { computed, defineComponent, h, type PropType } from 'vue'
import { km } from '../../lib/letter'
import { endLines, letterOf, lines, reportHandDate, sigSlots, type ReportForm } from '../../lib/report'

const props = defineProps<{ f: ReportForm }>()
const COLS = [1, 2] as const
const date = reportHandDate(Date.now())
const slots = computed(() => sigSlots(props.f.reviewers.length))
const rows = computed(() => Math.max(1, ...slots.value.map((s) => s.row)))
const at = (row: number, col: 1 | 2) => slots.value.find((s) => s.row === row && s.col === col)
// One signature: the reviewer's lines above, the date to write by hand, the title, room to sign, the name.
const SigBlock = defineComponent({
  props: { slotAt: { type: Object as PropType<{ who: 'author' | number } | undefined>, default: undefined }, f: { type: Object as PropType<ReportForm>, required: true }, date: { type: Object as PropType<{ lunar: string; solar: string }>, required: true } },
  setup(p) {
    return () => {
      if (!p.slotAt) return null
      const r = p.slotAt.who === 'author' ? { head: '', title: p.f.authorTitle, name: p.f.author } : p.f.reviewers[p.slotAt.who]
      return [
        ...lines(r.head).map((l) => h('span', l)),
        h('span', p.date.lunar), h('span', p.date.solar),
        h('span', { class: 'moul sm' }, r.title), h('span', { class: 'line' }), h('span', { class: 'moul sm' }, r.name),
      ]
    }
  },
})
</script>

<template>
  <div class="rb">
      <p class="moul to">សូមគោរពជូន<br />{{ f.to }}</p>
      <p class="para"><span class="moul sm">កម្មវត្ថុ៖</span> {{ f.subject }}</p>
      <p v-for="(l, i) in lines(f.intro)" :key="'i' + i" class="para ind">{{ l }}</p>

      <h3 class="sec"><span>១)</span> <span class="moul sm">របៀបវារៈ</span></h3>
      <p v-for="(l, i) in lines(f.agenda)" :key="'a' + i" class="para li">{{ letterOf(i) }} {{ l }}</p>
      <h3 class="sec"><span>២)</span> <span class="moul sm">គោលបំណង</span></h3>
      <p v-for="(l, i) in lines(f.purpose)" :key="'p' + i" class="para li">{{ letterOf(i) }} {{ l }}</p>
      <h3 class="sec"><span>៣)</span> <span class="moul sm">ការធ្វើបទបង្ហាញ</span></h3>
      <p v-for="(l, i) in lines(f.talks)" :key="'t' + i" class="para ind">{{ km(i + 1) }}) {{ l }}</p>
      <h3 class="sec"><span>៤)</span> <span class="moul sm">លទ្ធផលនៃកិច្ចប្រជុំ</span></h3>
      <p class="para ind">បន្ទាប់ពីការធ្វើបទបង្ហាញនីមួយៗ និងការពិភាក្សា កិច្ចប្រជុំទទួលបានលទ្ធផលដូចខាងក្រោម៖</p>
      <ul class="bul"><li v-for="(l, i) in lines(f.results)" :key="'r' + i">{{ l }}</li></ul>
      <p v-for="(l, i) in lines(f.closing)" :key="'c' + i" class="para ind">{{ l }}</p>
      <!-- The closing lines and every signature stay together on one sheet, as on the NIS sample and the invitation
           letter: a sheet never starts with signatures alone. (Taller than a sheet, they run on as they must.) -->
      <div class="endblk">
        <p v-for="(l, i) in endLines(f.to)" :key="'e' + i" class="para ind">{{ l }}</p>
        <div class="sigs">
          <template v-for="row in rows" :key="row">
            <div v-for="col in COLS" :key="col" class="sig" :style="{ gridRow: row, gridColumn: col }"><SigBlock :slot-at="at(row, col)" :f="f" :date="date" /></div>
          </template>
        </div>
      </div>
  </div>
</template>

<style scoped>
.rb { display: flex; flex-direction: column; gap: 6px; }
.moul { font-family: 'Moul', 'Kantumruy Pro', serif; font-weight: 400; font-size: 15px; line-height: 2.1; }
.moul.sm { font-size: 13px; }
.to { margin: 0 0 6px; text-align: center; }
.para { margin: 0; text-align: justify; white-space: pre-wrap; }
.ind { text-indent: 40px; }
.li { padding-left: 40px; text-indent: -20px; }
.sec { margin: 8px 0 0; font-size: inherit; font-weight: 700; break-after: avoid; }
.bul { margin: 0; padding-left: 40px; text-align: justify; }
.endblk { display: flex; flex-direction: column; gap: 6px; break-inside: avoid; }
.sigs { display: grid; grid-template-columns: 1fr 1fr; column-gap: 24px; row-gap: 12px; margin-top: 18px; }
.sig { display: flex; flex-direction: column; align-items: center; text-align: center; font-size: 0.92em; line-height: 1.8; break-inside: avoid; }
.line { display: block; height: 60px; }
@media screen and (max-width: 760px) {
  .sigs { grid-template-columns: 1fr; }
  .sig { grid-column: 1 !important; grid-row: auto !important; }
  .para { text-align: left; }
}
</style>
