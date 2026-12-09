<script setup lang="ts">
// Attendee cards and QR labels (issue #35): the organisers and attendance-takers print, for everyone invited, the
// same attendance QR that is on each person's phone, so people without a phone can still check in by QR.
// The printed card is always in Khmer, like the letter and minutes. Cards: 8 per A4 page (logo, meeting, name, role or organisation, QR). Labels: 24 QR stickers per page.
import { doc, onSnapshot } from 'firebase/firestore'
import QRCode from 'qrcode'
import { computed, onUnmounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import { qrText, type Roster } from '../../lib/attendance'
import { cardPeople, PER_PAGE, pagesFor, qrFileName, type CardPerson } from '../../lib/cards'
import { db } from '../../lib/firebase'
import { num } from '../../lib/holidays'
import { dateLong, hm } from '../../lib/letter'

const { t, locale } = useI18n()
const n = (v: number) => num(v, locale.value)
const route = useRoute()
const id = computed(() => String(route.params.id))
const roster = ref<Roster | null | undefined>(undefined)
let stop: (() => void) | null = null
watch(id, (bid) => {
  stop?.()
  stop = onSnapshot(doc(db, 'rosters', bid), (s) => (roster.value = s.exists() ? (s.data() as Roster) : null), () => (roster.value = null))
}, { immediate: true })
onUnmounted(() => stop?.())

const people = computed<CardPerson[]>(() => (roster.value ? cardPeople(roster.value) : []))
const picked = ref(new Set<string>())
const seen = new Set<string>()
// New people start ticked, except those who declined; a later roster update keeps the user's own choices.
watch(people, (ps) => {
  for (const p of ps) if (!seen.has(p.key)) { seen.add(p.key); if (!p.declined) picked.value.add(p.key) }
  picked.value = new Set(picked.value)
}, { immediate: true })
const toggle = (k: string) => { const s = new Set(picked.value); if (s.has(k)) s.delete(k); else s.add(k); picked.value = s }
const setAll = (on: boolean) => (picked.value = new Set(on ? people.value.map((p) => p.key) : []))
const chosen = computed(() => people.value.filter((p) => picked.value.has(p.key)))

const mode = ref<'cards' | 'labels'>(route.query.mode === 'labels' ? 'labels' : 'cards')
const pages = computed(() => pagesFor(chosen.value.length, mode.value))
// One block per A4 page, so the browser never cuts a card across two pages.
const sheets = computed(() => {
  const per = PER_PAGE[mode.value]
  return Array.from({ length: pages.value }, (_, i) => chosen.value.slice(i * per, (i + 1) * per))
})

const qr = ref<Record<string, string>>({})
watch([people, id], async ([ps, bid]) => {
  const next: Record<string, string> = {}
  for (const p of ps) next[p.code] = qr.value[p.code] ?? (await QRCode.toDataURL(qrText(bid, p.code), { errorCorrectionLevel: 'M', margin: 1, width: 360 }))
  qr.value = next
}, { immediate: true })

const first = computed(() => roster.value?.slots?.[0] ?? null)
const when = computed(() => {
  const s = first.value
  if (!s) return ''
  const days = roster.value!.slots.length
  return `${dateLong(s.start, false)}${days > 1 ? ' …' : ''} · ${hm(s.start)}–${hm(s.end)}`
})
const print = () => window.print()
function download(p: CardPerson) {
  const a = document.createElement('a')
  a.href = qr.value[p.code]
  a.download = qrFileName(p.name, roster.value?.title ?? '')
  a.click()
}
</script>

<template>
  <div class="wrap">
    <header class="top no-print">
      <RouterLink :to="`/meetings/${id}?tab=att`" class="btn btn-ghost">‹ {{ t('mt.cards.back') }}</RouterLink>
      <h1 class="grow">{{ t('mt.cards.h') }}</h1>
    </header>
    <p v-if="roster === undefined" class="no-print">{{ t('mt.cards.loading') }}</p>
    <p v-else-if="roster === null" class="banner banner-err no-print">{{ t('mt.cards.noAccess') }}</p>
    <p v-else-if="!people.length" class="banner banner-warn no-print">{{ t('mt.cards.empty') }}</p>

    <template v-else>
      <section class="card col panel no-print">
        <div class="seg" role="group" :aria-label="t('mt.cards.h')">
          <button v-for="m in (['cards', 'labels'] as const)" :key="m" type="button" :class="{ on: mode === m }" :aria-pressed="mode === m" @click="mode = m">{{ t('mt.cards.modes.' + m) }}</button>
        </div>
        <p class="note">{{ t('mt.cards.modeNote.' + mode) }}</p>
        <div class="bar">
          <h2 class="h2 grow">{{ t('mt.cards.who') }}</h2>
          <button type="button" class="btn btn-ghost" @click="setAll(true)">{{ t('mt.cards.all') }}</button>
          <button type="button" class="btn btn-ghost" @click="setAll(false)">{{ t('mt.cards.none') }}</button>
        </div>
        <ul class="who">
          <li v-for="p in people" :key="p.key">
            <label class="pick">
              <input type="checkbox" :checked="picked.has(p.key)" @change="toggle(p.key)" />
              <span class="nm">{{ p.name }}</span>
              <span class="sub">{{ p.sub }}<template v-if="p.guest"> · {{ t('mt.cards.guests') }}</template><template v-if="p.declined"> · {{ t('mt.cards.declined') }}</template></span>
            </label>
            <button type="button" class="btn btn-ghost sm" :disabled="!qr[p.code]" @click="download(p)">{{ t('mt.cards.png') }}</button>
          </li>
        </ul>
        <div class="bar">
          <span class="grow cnt">{{ t('mt.cards.count', { n: n(chosen.length), p: n(pages) }) }}</span>
          <button type="button" class="btn btn-primary" :disabled="!chosen.length" @click="print">{{ t('mt.cards.print') }}</button>
        </div>
      </section>

      <div class="sheets">
      <div v-for="(page, i) in sheets" :key="mode + i" class="sheet" :class="mode">
        <template v-if="mode === 'cards'">
        <article v-for="p in page" :key="p.key" class="badge">
          <div class="bh"><img src="/nis-logo.jpg" alt="" class="logo" /><span class="org">វិទ្យាស្ថានជាតិស្ថិតិ</span></div>
          <p class="mt">{{ roster!.title }}</p>
          <p class="when">{{ when }}<template v-if="roster!.roomName"> · {{ roster!.roomName }}</template></p>
          <img v-if="qr[p.code]" :src="qr[p.code]" :alt="'QR ' + p.name" class="bq" />
          <p class="bn">{{ p.name }}</p>
          <p class="bs">{{ p.sub }}</p>
          <p class="hint">ស្កេន QR នេះពេលមកដល់</p>
        </article>
        </template>
        <template v-else>
        <article v-for="p in page" :key="p.key" class="label">
          <img v-if="qr[p.code]" :src="qr[p.code]" :alt="'QR ' + p.name" class="lq" />
          <p class="ln">{{ p.name }}</p>
        </article>
        </template>
      </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.wrap { display: flex; flex-direction: column; gap: 16px; }
.top { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.top h1 { margin: 0; font-size: 20px; }
.grow { flex: 1; }
.panel { gap: 12px; }
.bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.note { margin: 0; font-size: 14px; color: var(--muted); line-height: 1.7; }
.seg { display: inline-flex; gap: 4px; padding: 4px; border-radius: 12px; background: var(--surface-2, #EEF0F4); align-self: flex-start; }
.seg button { min-height: 44px; padding: 0 16px; border: 0; border-radius: 9px; background: transparent; font: inherit; font-weight: 600; cursor: pointer; }
.seg button.on { background: #FFFFFF; box-shadow: 0 1px 3px rgba(20, 24, 31, 0.15); }
.who { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; }
.who li { display: flex; align-items: center; gap: 8px; border-top: 1px solid var(--line, #E3E6EC); padding: 4px 0; }
.pick { flex: 1; display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; min-height: 44px; cursor: pointer; }
.pick input { width: 20px; height: 20px; }
.nm { font-weight: 600; }
.sub { color: var(--muted); font-size: 14px; }
.btn.sm { min-height: 44px; }
.cnt { font-weight: 600; }

.sheets { display: flex; flex-direction: column; gap: 16px; overflow-x: auto; max-width: 100%; }
.sheet { display: grid; gap: 0; background: #FFFFFF; margin: 0 auto; color: #000000; align-content: start; }
.cards { grid-template-columns: repeat(2, 90mm); grid-auto-rows: 66mm; }
.badge { box-sizing: border-box; border: 1px dashed #9AA0AA; padding: 4mm 5mm; display: flex; flex-direction: column; align-items: center; text-align: center; overflow: hidden; break-inside: avoid; }
.bh { display: flex; align-items: center; gap: 2mm; }
.logo { width: 8mm; height: 8mm; object-fit: contain; }
.org { font-family: 'Moul', serif; font-size: 8.5pt; }
.mt { margin: 1mm 0 0; font-weight: 700; font-size: 9.5pt; line-height: 1.5; max-height: 3em; overflow: hidden; }
.when { margin: 0; font-size: 7.5pt; color: #333333; }
.bq { width: 27mm; height: 27mm; margin-top: 1mm; }
.bn { margin: 1mm 0 0; font-weight: 700; font-size: 11pt; line-height: 1.4; }
.bs { margin: 0; font-size: 8pt; color: #333333; }
.hint { margin: auto 0 0; font-size: 6.5pt; color: #555555; }
.labels { grid-template-columns: repeat(4, 45mm); grid-auto-rows: 45mm; }
.label { box-sizing: border-box; border: 1px dashed #9AA0AA; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 2mm; break-inside: avoid; }
.lq { width: 33mm; height: 33mm; }
.ln { margin: 1mm 0 0; font-size: 8pt; font-weight: 600; text-align: center; line-height: 1.3; max-height: 2.6em; overflow: hidden; }
@media print {
  .sheets { display: block; overflow: visible; }
  .sheet { break-after: page; }
  .sheet:last-child { break-after: auto; }
}
</style>

<style>
@media print {
  @page { size: A4; margin: 10mm 15mm; }
  .no-print, nav.side, nav.tabbar, .topbar, .offline { display: none !important; }
  .shell, .main { display: block !important; padding: 0 !important; margin: 0 !important; zoom: 1 !important; }
}
</style>
