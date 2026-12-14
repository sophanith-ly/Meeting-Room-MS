<script setup lang="ts">
// The user guide inside the app (issue #55): the same file as docs/guide/README.md, so it is written in one place
// and always matches this version of the app. The guide is in Khmer only.
import { useI18n } from 'vue-i18n'
import md from '../../../../docs/guide/README.md?raw'
import { renderGuide } from '../lib/guideMd'

const { t, locale } = useI18n()

// The guide's pictures and the training slides, served with the app (pictures are not kept for offline use).
const files = import.meta.glob(['../../../../docs/guide/img/*.jpg', '../../../../docs/guide/*.pptx'], { eager: true, query: '?url', import: 'default' }) as Record<string, string>
const asset = (path: string) => files['../../../../docs/guide/' + path.replace(/^\.\//, '')] ?? null
const html = renderGuide(md, { asset })

// "#…" links inside the guide (its table of contents) scroll to the section instead of changing the page.
function onClick(e: MouseEvent) {
  const a = (e.target as HTMLElement).closest('a')
  const href = a?.getAttribute('href') ?? ''
  if (!href.startsWith('#')) return
  e.preventDefault()
  document.getElementById(decodeURIComponent(href.slice(1)))?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
</script>

<template>
  <div class="wrap">
    <p v-if="locale !== 'km'" class="note" role="note">{{ t('guide.kmOnly') }}</p>
    <!-- The project's own guide file, escaped by renderGuide. -->
    <article class="card guide" lang="km" @click="onClick" v-html="html" />
  </div>
</template>

<style scoped>
.wrap { max-width: 920px; margin: 0 auto; padding: 24px 16px 48px; display: flex; flex-direction: column; gap: 12px; }
.note { margin: 0; padding: 10px 14px; border-radius: 10px; background: #EEF1F8; color: #1F2A6B; font-size: 14px; }
.guide { padding: 28px 32px; line-height: 1.9; font-size: 15.5px; color: var(--ink); }
.guide :deep(h1) { margin: 0 0 12px; font-size: 24px; line-height: 1.6; color: var(--accent); }
.guide :deep(h2) { margin: 28px 0 8px; font-size: 20px; line-height: 1.6; color: var(--accent); scroll-margin-top: 16px; }
.guide :deep(h3) { margin: 20px 0 6px; font-size: 17px; line-height: 1.6; scroll-margin-top: 16px; }
.guide :deep(p) { margin: 8px 0; }
.guide :deep(ul), .guide :deep(ol) { margin: 6px 0; padding-left: 26px; }
.guide :deep(li) { margin: 3px 0; }
.guide :deep(img) { display: block; max-width: 100%; height: auto; margin: 12px 0; border: 1px solid var(--line); border-radius: 10px; }
.guide :deep(blockquote) { margin: 12px 0; padding: 4px 14px; border-left: 3px solid var(--line); color: var(--muted); }
.guide :deep(hr) { margin: 24px 0; border: 0; border-top: 1px solid var(--line); }
.guide :deep(.tbl) { overflow-x: auto; margin: 10px 0; }
.guide :deep(table) { border-collapse: collapse; width: 100%; font-size: 14.5px; }
.guide :deep(th), .guide :deep(td) { padding: 8px 10px; border: 1px solid var(--line); text-align: left; vertical-align: top; }
.guide :deep(th) { background: var(--hover); }
.guide :deep(code) { padding: 1px 5px; border-radius: 5px; background: #F2F4F6; font-size: 0.92em; }
@media (max-width: 700px) {
  .wrap { padding: 12px 10px 32px; }
  .guide { padding: 18px 16px; font-size: 15px; }
}
</style>
