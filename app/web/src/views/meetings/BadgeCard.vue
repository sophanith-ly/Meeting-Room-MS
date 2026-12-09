<script setup lang="ts">
// One attendee card (issue #35), printed on the cards sheet and shown large as the sample. Always in Khmer.
// Top: the NIS logo on the left and the institute's name centred across the card, then the event, date and place.
// Bottom, laid out from the bottom up: the scan hint, the position, the name, a band in the category's colour
// ("ភ្ញៀវកិត្តិយស", …) and the QR. With a template (bg) the design fills the card above the bottom
// SIZES[size].reserve mm, which stays white: the same area the design guide marks.
import { computed } from 'vue'
import { bandOf, DEFAULT_CATS, SIZES, type Band, type CardSize } from '../../lib/cards'

const props = defineProps<{ p: { name: string; position: string; category: string }; band?: Band; qr?: string; size: CardSize; bg: string | null; title: string | null; when: string; room: string | null }>()
const cat = computed(() => props.band ?? bandOf(DEFAULT_CATS, props.p.category))
// Long titles print smaller (up to three lines), so they are never cut.
const titleSize = computed(() => { const n = (props.title ?? '').length; return n > 90 ? 'tiny' : n > 50 ? 'smaller' : '' })
const reserve = computed(() => SIZES[props.size].reserve + 'mm')
// Long names (two lines) print a little smaller, so the stack stays inside the bottom area.
const long = computed(() => props.p.name.length > (props.size === 'small' ? 24 : 30))
</script>

<template>
  <article class="badge" :class="[size, { themed: !!bg }]" :style="{ '--reserve': reserve }">
    <img v-if="bg" :src="bg" alt="" class="bgimg" />
    <template v-else>
      <div class="bh">
        <img src="/nis-logo.jpg" alt="" class="logo" />
        <span class="org">វិទ្យាស្ថានជាតិស្ថិតិ</span>
      </div>
      <p class="mt" :class="titleSize">{{ title }}</p>
      <p class="when">{{ when }}<template v-if="room"><template v-if="when"> · </template>{{ room }}</template></p>
    </template>
    <div class="who-box">
      <!-- Without a template the QR sits in the middle of the free space; with one, just above the band. -->
      <div class="qr-area"><img v-if="qr" :src="qr" :alt="'QR ' + p.name" class="bq" /></div>
      <p class="band" :style="{ background: cat.bg, color: cat.fg }">{{ cat.km }}</p>
      <p class="bn" :class="{ long }">{{ p.name }}</p>
      <p v-if="p.position" class="bs">{{ p.position }}</p>
      <p class="hint">ស្កេន QR នេះពេលមកដល់</p>
    </div>
  </article>
</template>

<style scoped>
.badge { position: relative; box-sizing: border-box; border: 1px dashed #9AA0AA; display: flex; flex-direction: column; align-items: center; text-align: center; overflow: hidden; break-inside: avoid; background: #FFFFFF; color: #000000; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.small { width: 54mm; height: 86mm; padding: 3mm 2.5mm 0; }
.large { width: 75mm; height: 110mm; padding: 5mm 4mm 0; }
.bgimg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: 0; }
.bh, .mt, .when { position: relative; z-index: 1; }

/* Header: logo on the left, the name centred over the whole card (the same space is kept free on the right). */
.bh { width: 100%; display: flex; align-items: center; justify-content: center; }
.logo { position: absolute; left: 0; top: 50%; transform: translateY(-50%); object-fit: contain; }
.org { font-family: 'Moul', serif; line-height: 1.6; white-space: nowrap; }
.mt { margin: 0; font-weight: 700; overflow: hidden; }
.when { margin: 0; color: #333333; }

/* Bottom stack: with a template, always the bottom `reserve` mm of the card. Without one it fills the space under the
   heading, and the QR is centred in what is left above the band, nearer the middle of the card. */
.who-box { width: 100%; flex: 1; min-height: 0; box-sizing: border-box; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; z-index: 1; }
.themed .who-box { position: absolute; left: 0; right: 0; bottom: 0; height: var(--reserve); flex: none; background: #FFFFFF; }
/* The band runs edge to edge: undo the card's side padding. */
.small .who-box { width: calc(100% + 5mm); margin: 0 -2.5mm; }
.large .who-box { width: calc(100% + 8mm); margin: 0 -4mm; }
.themed .who-box { width: auto; margin: 0; }
.qr-area { flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center; }
.themed .qr-area { flex: none; }
.band { margin: 0; width: 100%; box-sizing: border-box; font-weight: 700; display: flex; align-items: center; justify-content: center; }
.bn { margin: 0; font-weight: 700; line-height: 1.35; padding: 0 2mm; overflow: hidden; }
.bs { margin: 0; color: #333333; line-height: 1.4; padding: 0 2mm; }
.hint { margin: 0; color: #666666; }

.small .bh { min-height: 11mm; }
.small .logo { width: 11mm; height: 11mm; }
.small .bh .org { font-size: 8pt; padding: 0 11.5mm; }
.small .mt { font-size: 7.5pt; line-height: 1.45; max-height: 2.9em; margin-top: 1.5mm; }
.small .mt.smaller { font-size: 6.5pt; max-height: 4.35em; }
.small .mt.tiny { font-size: 5.6pt; max-height: 4.35em; }
.small .when { font-size: 5.8pt; line-height: 1.5; }
.small .bq { width: 26mm; height: 26mm; margin-bottom: 1.2mm; }
.small .band { height: 5mm; font-size: 7pt; }
.small .bn { font-size: 9.5pt; max-height: 2.7em; margin-top: 0.8mm; }
.small .bn.long { font-size: 7.5pt; }
.small .bs { font-size: 6.5pt; }
.small .hint { font-size: 5pt; margin: 0.6mm 0 2mm; }

.large .bh { min-height: 15mm; }
.large .logo { width: 15mm; height: 15mm; }
.large .bh .org { font-size: 11pt; padding: 0 15.5mm; }
.large .mt { font-size: 10pt; line-height: 1.5; max-height: 3em; margin-top: 2.5mm; }
.large .mt.smaller { font-size: 8.5pt; max-height: 4.5em; }
.large .mt.tiny { font-size: 7.5pt; max-height: 4.5em; }
.large .when { font-size: 7.5pt; line-height: 1.5; }
.large .bq { width: 34mm; height: 34mm; margin-bottom: 1.8mm; }
.large .band { height: 7mm; font-size: 10pt; }
.large .bn { font-size: 13.5pt; max-height: 2.7em; margin-top: 1.2mm; }
.large .bn.long { font-size: 11pt; }
.large .bs { font-size: 9pt; }
.large .hint { font-size: 6.5pt; margin: 1mm 0 3mm; }
</style>
