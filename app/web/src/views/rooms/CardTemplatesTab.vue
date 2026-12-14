<script setup lang="ts">
// Admin: the NIS default attendee-card templates (issue #35), one per card size. Every meeting without its own
// template prints its cards on these; without them, the built-in NIS design is used.
import QRCode from 'qrcode'
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { SIZES, pxOf, type CardSize } from '../../lib/cards'
import { defaultTemplatePath, downloadGuide, dropTemplate, saveTemplate, templateUrl } from '../../lib/cardTemplates'
import { num } from '../../lib/holidays'
import BadgeCard from '../meetings/BadgeCard.vue'

const { t, locale } = useI18n()
const n = (v: number) => num(v, locale.value)
const SIZE_LIST = ['small', 'large'] as const
const url = ref<Record<CardSize, string | null>>({ small: null, large: null })
const busy = ref<CardSize | null>(null)
const err = ref<Record<CardSize, string | null>>({ small: null, large: null })
const sampleQr = ref<string>('')
const sample = { name: 'ឈ្មោះអ្នកចូលរួម', position: 'មុខតំណែង', category: 'vip' as const }

onMounted(async () => {
  sampleQr.value = await QRCode.toDataURL('NIS-A1:SAMPLE:SAMPLE', { errorCorrectionLevel: 'M', margin: 1, width: 480 })
  for (const s of SIZE_LIST) url.value[s] = await templateUrl(defaultTemplatePath(s))
})
async function run(s: CardSize, fn: () => Promise<unknown>) {
  busy.value = s
  err.value[s] = null
  try { await fn() } catch (e) { err.value[s] = (e as Error).message || 'failed' } finally { busy.value = null }
}
function onFile(s: CardSize, e: Event) {
  const input = e.target as HTMLInputElement
  const f = input.files?.[0]
  input.value = ''
  if (f) void run(s, async () => { await saveTemplate(defaultTemplatePath(s), f); url.value[s] = await templateUrl(defaultTemplatePath(s)) })
}
const remove = (s: CardSize) => run(s, async () => { await dropTemplate(defaultTemplatePath(s)); url.value[s] = null })
const inputs = ref<Record<string, HTMLInputElement | null>>({})
</script>

<template>
  <section class="card col">
    <h2 class="h2">{{ t('mt.cards.def.h') }}</h2>
    <p class="note">{{ t('mt.cards.def.sub') }}</p>
    <div class="grid">
      <article v-for="s in SIZE_LIST" :key="s" class="size">
        <h3 class="h3">{{ t('mt.cards.sizes.' + s) }}</h3>
        <figure class="sample">
          <BadgeCard :p="sample" :qr="sampleQr" :size="s" :bg="url[s]" title="ចំណងជើងកិច្ចប្រជុំ" date="ថ្ងៃទី០១ ខែមករា ឆ្នាំ២០២៧" time="០៨:០០–១១:០០" room="បន្ទប់ប្រជុំ" />
          <figcaption>{{ t('mt.cards.tpl.sample') }}</figcaption>
        </figure>
        <p class="note">{{ url[s] ? t('mt.cards.def.set') : t('mt.cards.def.none') }}</p>
        <p class="note">{{ t('mt.cards.tpl.guide', { mm: `${n(SIZES[s].w)} × ${n(SIZES[s].h)}`, px: `${pxOf(SIZES[s].w)} × ${pxOf(SIZES[s].h)}`, top: n(SIZES[s].h - SIZES[s].reserve) }) }}</p>
        <div class="bar">
          <input :ref="(el) => (inputs[s] = el as HTMLInputElement | null)" type="file" accept="image/png,image/jpeg" class="sr-only" :aria-label="t('mt.cards.tpl.upload')" @change="onFile(s, $event)" />
          <button type="button" class="btn btn-primary" :disabled="busy === s" @click="inputs[s]?.click()">{{ url[s] ? t('mt.cards.tpl.replace') : t('mt.cards.tpl.upload') }}</button>
          <button v-if="url[s]" type="button" class="btn btn-ghost" :disabled="busy === s" @click="remove(s)">{{ t('mt.cards.def.remove') }}</button>
          <button type="button" class="btn btn-ghost" @click="downloadGuide(s, sampleQr || null)">{{ t('mt.cards.tpl.guideBtn') }}</button>
        </div>
        <p v-if="err[s]" class="bad" role="status">{{ t('mt.cards.tpl.err.' + err[s]) }}</p>
      </article>
    </div>
  </section>
</template>

<style scoped>
.note { margin: 0; font-size: 14px; color: var(--muted); line-height: 1.7; }
.bad { margin: 0; color: #A61B1B; font-weight: 600; }
.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 16px; }
.size { display: flex; flex-direction: column; gap: 10px; padding: 14px; border: 1px solid var(--line, #E3E6EC); border-radius: 12px; }
.h3 { margin: 0; font-size: 16px; }
.sample { margin: 0; align-self: flex-start; display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 10px; background: #F4F5F8; border-radius: 10px; }
.sample > :first-child { background: var(--surface); box-shadow: 0 2px 8px rgba(20, 24, 31, 0.15); }
.sample figcaption { font-size: 13px; color: var(--muted); }
.bar { display: flex; flex-wrap: wrap; gap: 8px; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
</style>
