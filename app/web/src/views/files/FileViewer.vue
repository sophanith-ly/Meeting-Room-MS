<script setup lang="ts">
// Shows a confidential file in the app only (issue #7): the server hands the bytes to someone on the meeting
// (viewFile, logged), and every page is drawn on a canvas with their name and the time across it.
// No link to the file is ever made, and right-click is off on the pages.
import { nextTick, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { call, type CallError } from '../../lib/booking'

const props = defineProps<{ bookingId: string; fileId: string; v?: number; name: string }>()
const emit = defineEmits<{ close: [] }>()
const { t, te } = useI18n()
const box = ref<HTMLDivElement | null>(null)
const busy = ref(true)
const err = ref('')
const pages = ref(0)

function stamp(c: HTMLCanvasElement, text: string) {
  const ctx = c.getContext('2d')!
  const size = Math.max(14, Math.round(c.width / 28))
  ctx.save()
  ctx.font = `600 ${size}px "Kantumruy Pro", sans-serif`
  ctx.fillStyle = 'rgba(163, 18, 26, 0.22)'
  ctx.translate(c.width / 2, c.height / 2)
  ctx.rotate(-Math.PI / 6)
  const w = ctx.measureText(text).width + size * 3
  const span = Math.hypot(c.width, c.height)
  for (let y = -span / 2; y < span / 2; y += size * 5) {
    for (let x = -span / 2 - ((y / (size * 5)) % 2 ? w / 2 : 0); x < span / 2; x += w) ctx.fillText(text, x, y)
  }
  ctx.restore()
}
function add(c: HTMLCanvasElement) {
  c.className = 'page'
  c.addEventListener('contextmenu', (e) => e.preventDefault())
  box.value!.appendChild(c)
}

onMounted(async () => {
  try {
    const r = (await call('viewFile', { bookingId: props.bookingId, fileId: props.fileId, v: props.v })) as { data: string; type: string; mark: string }
    const bytes = Uint8Array.from(atob(r.data), (ch) => ch.charCodeAt(0))
    await nextTick()
    if (r.type === 'application/pdf') {
      const pdfjs = await import('pdfjs-dist')
      pdfjs.GlobalWorkerOptions.workerSrc = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default
      const task = pdfjs.getDocument({ data: bytes })
      const doc = await task.promise
      pages.value = doc.numPages
      for (let i = 1; i <= doc.numPages; i++) {
        const page = await doc.getPage(i)
        const viewport = page.getViewport({ scale: 1.5 })
        const c = document.createElement('canvas')
        c.width = viewport.width
        c.height = viewport.height
        c.setAttribute('aria-label', t('fl.pageOf', { n: i, total: doc.numPages }))
        await page.render({ canvas: c, canvasContext: c.getContext('2d')!, viewport }).promise
        stamp(c, r.mark)
        add(c)
        busy.value = false
      }
      await task.destroy()
    } else {
      const url = URL.createObjectURL(new Blob([bytes], { type: r.type }))
      const img = new Image()
      await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = url })
      URL.revokeObjectURL(url)
      const c = document.createElement('canvas')
      c.width = img.naturalWidth
      c.height = img.naturalHeight
      c.getContext('2d')!.drawImage(img, 0, 0)
      c.setAttribute('aria-label', props.name)
      stamp(c, r.mark)
      add(c)
    }
  } catch (e) {
    const reason = (e as CallError).reason
    err.value = t(te('fl.err.' + reason) ? 'fl.err.' + reason : 'fl.err.generic')
  } finally {
    busy.value = false
  }
})
</script>

<template>
  <div class="shade" role="dialog" aria-modal="true" :aria-label="name" @keydown.esc="emit('close')">
    <div class="top">
      <strong class="grow">{{ name }}</strong>
      <span class="chip">{{ t('fl.viewOnly') }}</span>
      <button type="button" class="btn btn-ghost" autofocus @click="emit('close')">{{ t('fl.close') }}</button>
    </div>
    <p v-if="busy" class="note">{{ t('fl.loading') }}</p>
    <p v-if="err" class="banner banner-err" role="alert">{{ err }}</p>
    <div ref="box" class="pages" />
  </div>
</template>

<style scoped>
.shade { position: fixed; inset: 0; z-index: 50; background: #2B3038; overflow: auto; display: flex; flex-direction: column; align-items: center; gap: 12px; padding: 12px 12px 40px; user-select: none; }
.top { position: sticky; top: 0; z-index: 1; width: min(100%, 960px); display: flex; flex-wrap: wrap; align-items: center; gap: 10px; padding: 10px 14px; background: var(--surface); border-radius: 12px; }
.grow { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.chip { background: var(--line-soft); color: var(--ink-2); }
.note { color: #FFFFFF; }
.pages { width: min(100%, 960px); display: flex; flex-direction: column; gap: 12px; }
.pages :deep(.page) { width: 100%; height: auto; background: var(--surface); box-shadow: 0 2px 10px rgba(0, 0, 0, 0.3); }
@media print { .shade { display: none !important; } }
</style>
