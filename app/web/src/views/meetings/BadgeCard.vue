<script setup lang="ts">
// One attendee card (issue #35), printed on the cards sheet and shown large as the sample. Always in Khmer.
// Top: the NIS logo on the left and the institute's name centred, then the event title, and the date, time and place
// each on its own line. Bottom, from the bottom up: the scan hint, the position, the name, a band in the category's
// colour, and the QR (on white, so it scans on any template) centred in the space left, so it moves up as items above
// are unticked. Text is black with greys, or the list's own colour (ink) on every line. A template (bg) covers the whole card; what prints on it is chosen with `show` (e.g. untick the title
// when the template already has it). The title keeps the line breaks typed into it (up to 4 lines).
// cardPng in lib/cards.ts draws the same layout for the PNG download, from the same CARD_TYPE numbers.
import { computed } from 'vue'
import { allShown, bandOf, CARD_TYPE, DEFAULT_CATS, HINT, inkOf, longName, SIZES, titleStep, type Band, type CardSize, type Show } from '../../lib/cards'

const props = defineProps<{
  p: { name: string; position: string; category: string }; band?: Band; qr?: string; size: CardSize; bg: string | null
  title: string | null; date?: string; time?: string; room: string | null; show?: Show; ink?: string
}>()
const s = computed(() => props.show ?? allShown())
// Across months the date breaks only at the dash: "ថ្ងៃទី៣០ ខែធ្នូ ឆ្នាំ២០២៦ –" / "ថ្ងៃទី០២ ខែមករា ឆ្នាំ២០២៧".
const dateParts = computed(() => (props.date ?? '').split(' – '))
const cat = computed(() => props.band ?? bandOf(DEFAULT_CATS, props.p.category))
const T = computed(() => CARD_TYPE[props.size])
const vars = computed(() => {
  const t = T.value
  const ink = inkOf(props.ink)
  return {
    '--ink': ink.main, '--ink-sub': ink.sub, '--ink-hint': ink.hint,
    '--pad': t.pad + 'mm', '--side': t.side + 'mm', '--logo': t.logo + 'mm', '--logo-gap': t.logoGap + 'mm', '--org': t.org + 'pt',
    '--title': t.title[titleStep(props.title ?? '')] + 'pt', '--title-gap': t.titleGap + 'mm', '--line': t.line + 'pt',
    '--band': t.band + 'mm', '--band-pt': t.bandPt + 'pt', '--name': t.name[longName(props.p.name, props.size) ? 1 : 0] + 'pt',
    '--pos': t.pos + 'pt', '--hint': t.hint + 'pt', '--bottom': t.bottom + 'mm', '--qr': SIZES[props.size].qr + 'mm', '--qr-pad': t.qrPad + 'mm', '--reserve': SIZES[props.size].reserve + 'mm',
  }
})
</script>

<template>
  <article class="badge" :class="[size, { themed: !!bg }]" :style="vars">
    <img v-if="bg" :src="bg" alt="" class="bgimg" />
    <div v-if="s.logo" class="bh">
      <img src="/nis-logo.jpg" alt="" class="logo" />
      <span class="org">វិទ្យាស្ថានជាតិស្ថិតិ</span>
    </div>
    <p v-if="s.title && title" class="mt">{{ title }}</p>
    <p v-if="s.date && date" class="ln"><template v-for="(d, i) in dateParts" :key="i"><span class="nw">{{ d }}</span>{{ i < dateParts.length - 1 ? ' – ' : '' }}</template></p>
    <p v-if="s.time && time" class="ln">ម៉ោង {{ time }}</p>
    <p v-if="s.place && room" class="ln">{{ room }}</p>
    <div class="who-box">
      <div class="qr-area"><img v-if="qr" :src="qr" :alt="'QR ' + p.name" class="bq" /></div>
      <p v-if="s.band" class="band" :style="{ background: cat.bg, color: cat.fg }">{{ s.category ? cat.km : '' }}</p>
      <p v-else-if="s.category" class="cat-text">{{ cat.km }}</p>
      <p class="bn">{{ p.name }}</p>
      <p v-if="s.position && p.position" class="bs">{{ p.position }}</p>
      <p v-if="s.hint" class="hint">{{ HINT }}</p>
    </div>
  </article>
</template>

<style scoped>
.badge { position: relative; box-sizing: border-box; border: 1px dashed #9AA0AA; display: flex; flex-direction: column; align-items: center; text-align: center; overflow: hidden; break-inside: avoid; background: #FFFFFF; color: var(--ink); padding: var(--pad) var(--side) 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.small { width: 54mm; height: 86mm; }
.large { width: 75mm; height: 110mm; }
.bgimg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: 0; }
.badge > :not(.bgimg) { position: relative; z-index: 1; }
p { margin: 0; }

/* Header: the logo and the institute's name side by side, centred, with a small space between. */
.bh { width: 100%; min-height: var(--logo); display: flex; align-items: center; justify-content: center; gap: var(--logo-gap); flex: none; }
.logo { width: var(--logo); height: var(--logo); object-fit: contain; flex: none; }
.org { font-family: 'Moul', serif; font-size: var(--org); line-height: 1.6; white-space: nowrap; }
.nw { white-space: nowrap; }
.mt { white-space: pre-line; font-size: var(--title); font-weight: 700; line-height: 1.4; max-height: 5.6em; overflow: hidden; margin-top: var(--title-gap); flex: none; }
.ln { font-size: var(--line); line-height: 1.5; color: var(--ink-sub); flex: none; }

/* The bottom stack fills the rest of the card; the QR takes the middle of what is left and shrinks if space is short. */
.who-box { flex: 1; min-height: 0; width: calc(100% + 2 * var(--side)); margin: 1mm calc(-1 * var(--side)) 0; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; }
.qr-area { flex: 1; min-height: 0; width: 100%; display: flex; align-items: center; justify-content: center; padding-bottom: 1.2mm; box-sizing: border-box; }
.bq { height: calc(var(--qr) + 2 * var(--qr-pad)); max-height: 100%; aspect-ratio: 1; width: auto; box-sizing: border-box; padding: var(--qr-pad); background: #FFFFFF; border-radius: 1.5mm; }
.band { width: 100%; height: var(--band); font-size: var(--band-pt); font-weight: 700; display: flex; align-items: center; justify-content: center; flex: none; }
.bn { font-size: var(--name); font-weight: 700; line-height: 1.4; max-height: 2.8em; overflow: hidden; padding: 0 2mm; margin-top: 0.6mm; flex: none; }
.bs { font-size: var(--pos); line-height: 1.4; color: var(--ink-sub); padding: 0 2mm; flex: none; }
.hint { font-size: var(--hint); line-height: 1.4; color: var(--ink-hint); flex: none; }
.who-box > :last-child { margin-bottom: var(--bottom); }
.cat-text { font-size: var(--band-pt); font-weight: 700; line-height: 1.4; color: var(--ink-sub); flex: none; }
</style>
