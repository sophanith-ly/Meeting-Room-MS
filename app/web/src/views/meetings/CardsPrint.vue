<script setup lang="ts">
// Attendee cards and QR labels (issue #35): the organisers and attendance-takers print, for everyone invited, the
// same attendance QR that is on each person's phone, so people without a phone can still check in by QR.
// Cards are portrait, in two sizes (ID-card 54 × 86 mm, 9 per A4; large 100 × 140 mm, 4 per A4), and always in Khmer.
// A template (a background image per meeting and size, kept in Storage) replaces the built-in design: the name,
// role and QR are then printed over its lower part. Labels: 24 QR stickers per page.
import { doc, onSnapshot } from 'firebase/firestore'
import { deleteObject, getDownloadURL, ref as sref, uploadBytes } from 'firebase/storage'
import QRCode from 'qrcode'
import { computed, onUnmounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import { qrText, type Roster } from '../../lib/attendance'
import { cardPeople, PER_PAGE, pagesFor, qrFileName, SIZES, templateProblem, type CardPerson, type CardSize, type SheetKind } from '../../lib/cards'
import { db, storage } from '../../lib/firebase'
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
const size = ref<CardSize>(route.query.size === 'large' ? 'large' : 'small')
const kind = computed<SheetKind>(() => (mode.value === 'labels' ? 'labels' : size.value))
const pages = computed(() => pagesFor(chosen.value.length, kind.value))
// One block per A4 page, so the browser never cuts a card across two pages.
const sheets = computed(() => {
  const per = PER_PAGE[kind.value]
  return Array.from({ length: pages.value }, (_, i) => chosen.value.slice(i * per, (i + 1) * per))
})
const dims = computed(() => SIZES[size.value])
const sheetStyle = computed(() => mode.value === 'labels' ? {} : {
  gridTemplateColumns: `repeat(${dims.value.cols}, ${dims.value.w}mm)`,
  gridAutoRows: `${dims.value.h}mm`,
})

const qr = ref<Record<string, string>>({})
watch([people, id], async ([ps, bid]) => {
  const next: Record<string, string> = {}
  for (const p of ps) next[p.code] = qr.value[p.code] ?? (await QRCode.toDataURL(qrText(bid, p.code), { errorCorrectionLevel: 'M', margin: 1, width: 480 }))
  qr.value = next
}, { immediate: true })

// Templates: one image per meeting and card size.
const tpl = ref<Record<CardSize, string | null>>({ small: null, large: null })
const tplBusy = ref(false)
const tplErr = ref<string | null>(null)
const tplPath = (s: CardSize) => `cardTemplates/${id.value}/${s}`
async function loadTemplate(s: CardSize) {
  try {
    tpl.value[s] = (await getDownloadURL(sref(storage, tplPath(s)))) + '&v=' + Date.now()
  } catch {
    tpl.value[s] = null
  }
}
watch([id, () => roster.value?.bookingId], ([, ok]) => {
  if (ok) for (const s of ['small', 'large'] as const) void loadTemplate(s)
}, { immediate: true })
const fileInput = ref<HTMLInputElement | null>(null)
async function onFile(e: Event) {
  const input = e.target as HTMLInputElement
  const f = input.files?.[0]
  input.value = ''
  if (!f) return
  const bad = templateProblem(f)
  if (bad) { tplErr.value = bad; return }
  tplBusy.value = true
  tplErr.value = null
  try {
    await uploadBytes(sref(storage, tplPath(size.value)), f, { contentType: f.type })
    await loadTemplate(size.value)
  } catch {
    tplErr.value = 'failed'
  } finally {
    tplBusy.value = false
  }
}
async function removeTemplate() {
  tplBusy.value = true
  tplErr.value = null
  try {
    await deleteObject(sref(storage, tplPath(size.value)))
    tpl.value[size.value] = null
  } catch {
    tplErr.value = 'failed'
  } finally {
    tplBusy.value = false
  }
}
const bg = computed(() => tpl.value[size.value])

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
        <div class="pick-mode" role="group" :aria-label="t('mt.cards.h')">
          <button v-for="m in (['cards', 'labels'] as const)" :key="m" type="button" :class="{ on: mode === m }" :aria-pressed="mode === m" @click="mode = m">{{ t('mt.cards.modes.' + m) }}</button>
        </div>
        <template v-if="mode === 'cards'">
          <div class="pick-mode" role="group" :aria-label="t('mt.cards.size')">
            <button v-for="s in (['small', 'large'] as const)" :key="s" type="button" :class="{ on: size === s }" :aria-pressed="size === s" @click="size = s">{{ t('mt.cards.sizes.' + s) }}</button>
          </div>
          <p class="note">{{ t('mt.cards.sizeNote.' + size, { n: n(PER_PAGE[size]) }) }}</p>

          <div class="tpl">
            <img v-if="bg" :src="bg" alt="" class="tpl-thumb" :style="{ aspectRatio: `${dims.w} / ${dims.h}` }" />
            <div v-else class="tpl-thumb empty" :style="{ aspectRatio: `${dims.w} / ${dims.h}` }" aria-hidden="true">NIS</div>
            <div class="col tpl-text">
              <h2 class="h2">{{ t('mt.cards.tpl.h') }}</h2>
              <p class="note">{{ bg ? t('mt.cards.tpl.using') : t('mt.cards.tpl.none') }}</p>
              <p class="note">{{ t('mt.cards.tpl.guide', { mm: `${n(dims.w)} × ${n(dims.h)}`, px: dims.px }) }}</p>
              <div class="bar">
                <input ref="fileInput" type="file" accept="image/png,image/jpeg" class="sr-only" @change="onFile" />
                <button type="button" class="btn btn-ghost" :disabled="tplBusy" @click="fileInput?.click()">{{ bg ? t('mt.cards.tpl.replace') : t('mt.cards.tpl.upload') }}</button>
                <button v-if="bg" type="button" class="btn btn-ghost" :disabled="tplBusy" @click="removeTemplate">{{ t('mt.cards.tpl.remove') }}</button>
              </div>
              <p v-if="tplErr" class="bad" role="status">{{ t('mt.cards.tpl.err.' + tplErr) }}</p>
            </div>
          </div>
        </template>
        <p v-else class="note">{{ t('mt.cards.modeNote.labels') }}</p>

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
        <div v-for="(page, i) in sheets" :key="kind + i" class="sheet" :class="mode" :style="sheetStyle">
          <template v-if="mode === 'cards'">
            <article v-for="p in page" :key="p.key" class="badge" :class="[size, { themed: !!bg }]">
              <img v-if="bg" :src="bg" alt="" class="bgimg" />
              <template v-else>
                <div class="bh"><img src="/nis-logo.jpg" alt="" class="logo" /><span class="org">វិទ្យាស្ថានជាតិស្ថិតិ</span></div>
                <p class="mt">{{ roster!.title }}</p>
                <p class="when">{{ when }}<template v-if="roster!.roomName"> · {{ roster!.roomName }}</template></p>
              </template>
              <div class="who-box">
                <img v-if="qr[p.code]" :src="qr[p.code]" :alt="'QR ' + p.name" class="bq" />
                <p class="bn">{{ p.name }}</p>
                <p class="bs">{{ p.sub }}</p>
              </div>
              <p v-if="!bg" class="hint">ស្កេន QR នេះពេលមកដល់</p>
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
.bad { margin: 0; color: #A61B1B; font-weight: 600; }
.pick-mode { display: inline-flex; gap: 4px; padding: 4px; border-radius: 12px; background: var(--surface-2, #EEF0F4); align-self: flex-start; }
.pick-mode button { min-height: 44px; padding: 0 16px; border: 0; border-radius: 9px; background: transparent; font: inherit; font-weight: 600; cursor: pointer; }
.pick-mode button.on { background: #FFFFFF; box-shadow: 0 1px 3px rgba(20, 24, 31, 0.15); }
.tpl { display: flex; gap: 14px; align-items: flex-start; padding: 12px; border: 1px solid var(--line, #E3E6EC); border-radius: 12px; }
.tpl-thumb { width: 84px; flex: none; object-fit: cover; border-radius: 6px; border: 1px solid var(--line, #E3E6EC); }
.tpl-thumb.empty { display: grid; place-items: center; background: #F4F5F8; color: var(--muted); font-weight: 700; }
.tpl-text { gap: 6px; min-width: 0; }
.tpl-text .h2 { margin: 0; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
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
.badge { position: relative; box-sizing: border-box; border: 1px dashed #9AA0AA; display: flex; flex-direction: column; align-items: center; text-align: center; overflow: hidden; break-inside: avoid; }
.bgimg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: 0; }
.badge > :not(.bgimg) { position: relative; z-index: 1; }
.bh { display: flex; align-items: center; justify-content: center; }
.org { font-family: 'Moul', serif; }
.mt { margin: 0; font-weight: 700; overflow: hidden; }
.when { margin: 0; color: #333333; }
.who-box { display: flex; flex-direction: column; align-items: center; }
.bn { margin: 0; font-weight: 700; }
.bs { margin: 0; color: #333333; }
.hint { margin: auto 0 0; color: #555555; }
/* With a template, the name and QR sit on a white panel over the lower part; the top is left to the design. */
.themed { justify-content: flex-end; }
.themed .who-box { background: #FFFFFF; border-radius: 2mm; }

/* Small: ID-card size, 54 × 86 mm. */
.small { padding: 4mm 3mm 3mm; gap: 0.8mm; }
.small .bh { gap: 1.5mm; }
.small .logo { width: 8mm; height: 8mm; object-fit: contain; }
.small .org { font-size: 7.5pt; }
.small .mt { font-size: 8pt; line-height: 1.45; max-height: 2.9em; margin-top: 1mm; }
.small .when { font-size: 6pt; }
.small .who-box { margin-top: 2mm; }
.small .bq { width: 30mm; height: 30mm; }
.small .bn { font-size: 10pt; line-height: 1.4; margin-top: 1mm; }
.small .bs { font-size: 7pt; }
.small .hint { font-size: 5.5pt; }
.small.themed { padding-bottom: 4mm; }
.small.themed .who-box { padding: 2mm 2.5mm 1.5mm; }

/* Large: 100 × 140 mm. */
.large { padding: 8mm 7mm 6mm; gap: 1.5mm; }
.large .bh { gap: 3mm; }
.large .logo { width: 15mm; height: 15mm; object-fit: contain; }
.large .org { font-size: 13pt; }
.large .mt { font-size: 13pt; line-height: 1.5; max-height: 3em; margin-top: 3mm; }
.large .when { font-size: 9.5pt; }
.large .who-box { margin-top: 5mm; }
.large .bq { width: 56mm; height: 56mm; }
.large .bn { font-size: 18pt; line-height: 1.4; margin-top: 2mm; }
.large .bs { font-size: 12pt; }
.large .hint { font-size: 8.5pt; }
.large.themed { padding-bottom: 8mm; }
.large.themed .who-box { padding: 4mm 5mm 3mm; }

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
  /* 200 × 281 mm inside the margins: room for 2 × 2 large cards (200 × 280 mm). */
  @page { size: A4 portrait; margin: 8mm 5mm; }
  html, body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .no-print, nav.side, nav.tabbar, .topbar, .offline { display: none !important; }
  .shell, .main { display: block !important; padding: 0 !important; margin: 0 !important; zoom: 1 !important; }
}
</style>
