<script setup lang="ts">
// The NIS letterhead drawn on a letter, laid out like the institute's printed letterhead paper (A4): the kingdom
// heading centred at the top, the logo and the institute's name on the left with the letter number under them, and
// the address, a QR to the website and the website along the foot. Sizes are in "paper centimetres" (1/21 of the
// sheet's width), so it keeps its look when the preview is narrower than A4. Untick "បង្ហាញក្បាលលិខិត" to print on
// the printed paper instead: this is then left off and its space kept.
import QRCode from 'qrcode'
import { ref } from 'vue'
// The ornament under the motto: a vector the user supplied (fourth divider on the left of their artwork), coloured
// with the letterhead's blue through currentColor.
import ornament from '../../assets/motto-ornament.svg?raw'

defineProps<{ refLine: string }>()
const SITE = 'https://www.nis.gov.kh/'
const siteQr = ref('')
void QRCode.toDataURL(SITE, { width: 200, margin: 0, errorCorrectionLevel: 'M', color: { dark: '#1F2A6B' } }).then((u) => (siteQr.value = u))
</script>

<template>
  <div class="lhd">
    <div class="kg"><span class="moul l1">ព្រះរាជាណាចក្រកម្ពុជា</span><span class="moul l2">ជាតិ សាសនា ព្រះមហាក្សត្រ</span><span class="orn" aria-hidden="true" v-html="ornament" /></div>
    <img src="/nis-logo.jpg" alt="Logo វិទ្យាស្ថានជាតិស្ថិតិ" class="logo" />
    <span class="moul name">វិទ្យាស្ថានជាតិស្ថិតិ</span>
    <span class="ref">{{ refLine }}</span>
    <div class="foot">
      <div class="rule" />
      <div class="addr"><span>ផ្លូវលេខ៣៦០ សង្កាត់បឹងកេងកង១ ខណ្ឌបឹងកេងកង រាជធានីភ្នំពេញ</span><span class="en">St.360, Sangkat Boeung Keng Kang 1, Khan Boeung Keng Kang, Phnom Penh.</span></div>
      <img v-if="siteQr" :src="siteQr" alt="" class="qr" />
      <span class="url en">{{ SITE }}</span>
    </div>
  </div>
</template>

<style scoped>
/* Covers the whole sheet; --u is one centimetre of an A4 sheet at the sheet's present width. */
.lhd { position: absolute; inset: 0; container-type: inline-size; pointer-events: none; color: #1F2A6B; }
.lhd > * { --u: calc(100cqw / 21); }
.moul { font-family: 'Moul', 'Kantumruy Pro', serif; font-weight: 400; line-height: 1.3; white-space: nowrap; }
.kg { position: absolute; top: calc(0.54 * var(--u)); left: calc(6.5 * var(--u)); width: calc(8.2 * var(--u)); display: flex; flex-direction: column; align-items: center; }
.l1 { font-size: calc(0.553 * var(--u)); }
.l2 { font-size: calc(0.537 * var(--u)); margin-top: calc(0.19 * var(--u)); }
.orn { display: block; width: calc(4.4 * var(--u)); margin-top: calc(0.3 * var(--u)); line-height: 0; }
.orn :deep(svg) { display: block; width: 100%; height: auto; transform: rotate(180deg); }
.logo { position: absolute; top: calc(0.95 * var(--u)); left: calc(2.1 * var(--u)); width: calc(3.36 * var(--u)); height: calc(3.31 * var(--u)); object-fit: contain; }
.name { position: absolute; top: calc(4.55 * var(--u)); left: calc(1.35 * var(--u)); width: calc(4.6 * var(--u)); text-align: center; font-size: calc(0.467 * var(--u)); }
.ref { position: absolute; top: calc(5.3 * var(--u)); left: calc(1.07 * var(--u)); font-size: calc(0.473 * var(--u)); line-height: 1.6; white-space: nowrap; color: #2B3157; }
/* At the foot of the first sheet (from the top, so a letter running on to more sheets keeps it there). */
.foot { position: absolute; left: calc(0.66 * var(--u)); right: calc(0.7 * var(--u)); top: calc(28.1 * var(--u)); height: calc(1.5 * var(--u)); }
/* A thick line over a thin one. */
.rule { position: absolute; top: calc(-0.22 * var(--u)); left: 0; right: 0; height: calc(0.06 * var(--u)); background: currentColor; box-shadow: 0 calc(0.1 * var(--u)) 0 calc(-0.02 * var(--u)) currentColor; }
.addr { position: absolute; top: calc(0.3 * var(--u)); left: 0; display: flex; flex-direction: column; font-size: calc(0.36 * var(--u)); line-height: 1.45; white-space: nowrap; }
.addr .en { font-size: calc(0.323 * var(--u)); }
.en { font-family: 'Times New Roman', Times, serif; }
.qr { position: absolute; top: calc(0.15 * var(--u)); right: calc(4.3 * var(--u)); width: calc(1.35 * var(--u)); height: calc(1.35 * var(--u)); }
.url { position: absolute; top: calc(0.29 * var(--u)); right: calc(1 * var(--u)); font-size: calc(0.33 * var(--u)); }
</style>
