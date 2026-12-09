<script setup lang="ts">
// One attendee card (issue #35), printed on the cards sheet and shown large as the sample in the template panel.
// Always in Khmer. With a template (bg), the design fills the card and the name, role and QR sit on a white panel
// in the bottom SIZES[size].reserve mm, which is the same area the design guide marks.
import { SIZES, type CardPerson, type CardSize } from '../../lib/cards'

const props = defineProps<{ p: Pick<CardPerson, 'name' | 'sub'>; qr?: string; size: CardSize; bg: string | null; title: string | null; when: string; room: string | null }>()
const reserve = () => SIZES[props.size].reserve + 'mm'
</script>

<template>
  <article class="badge" :class="[size, { themed: !!bg }]" :style="bg ? { '--reserve': reserve() } : {}">
    <img v-if="bg" :src="bg" alt="" class="bgimg" />
    <template v-else>
      <div class="bh"><img src="/nis-logo.jpg" alt="" class="logo" /><span class="org">វិទ្យាស្ថានជាតិស្ថិតិ</span></div>
      <p class="mt">{{ title }}</p>
      <p class="when">{{ when }}<template v-if="room"> · {{ room }}</template></p>
    </template>
    <div class="who-box"><div class="who-inner">
      <img v-if="qr" :src="qr" :alt="'QR ' + p.name" class="bq" />
      <p class="bn">{{ p.name }}</p>
      <p class="bs">{{ p.sub }}</p>
    </div></div>
    <p v-if="!bg" class="hint">ស្កេន QR នេះពេលមកដល់</p>
  </article>
</template>

<style scoped>
.small { width: 54mm; height: 86mm; }
.large { width: 75mm; height: 110mm; }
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
.themed .who-box { position: absolute; left: 0; right: 0; bottom: 0; height: var(--reserve); box-sizing: border-box; justify-content: center; margin: 0; }
.themed .who-inner { background: #FFFFFF; border-radius: 2mm; display: flex; flex-direction: column; align-items: center; }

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
.small.themed .who-inner { padding: 2mm 2.5mm 1.5mm; }

/* Large: 75 × 110 mm. */
.large { padding: 6mm 5mm 4mm; gap: 1mm; }
.large .bh { gap: 2.5mm; }
.large .logo { width: 12mm; height: 12mm; object-fit: contain; }
.large .org { font-size: 10.5pt; }
.large .mt { font-size: 10.5pt; line-height: 1.5; max-height: 3em; margin-top: 2mm; }
.large .when { font-size: 7.5pt; }
.large .who-box { margin-top: 3mm; }
.large .bq { width: 36mm; height: 36mm; }
.large .bn { font-size: 14pt; line-height: 1.4; margin-top: 1.5mm; }
.large .bs { font-size: 9.5pt; }
.large .hint { font-size: 7pt; }
.large.themed .who-inner { padding: 3mm 4mm 2mm; }
.who-inner { display: flex; flex-direction: column; align-items: center; }
</style>
