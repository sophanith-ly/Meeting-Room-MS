<script setup lang="ts">
// Public guest card behind /g/:token (issue #1). External guests have no account, so no sign-in: the token is the key.
// It shows the meeting facts a guest needs and their attendance QR, never documents or the agenda.
// The organiser opens it from the meeting page and saves it as an image, copies the link or shares it.
import { doc, getDoc } from 'firebase/firestore'
import QRCode from 'qrcode'
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import { qrText } from '../lib/attendance'
import { db } from '../lib/firebase'
import { setLang } from '../lib/i18n'
import { km, whenLine } from '../lib/letter'

interface Card {
  state: 'ok' | 'wait' | 'void'
  bookingId: string
  name?: string
  org?: string
  code?: string
  title?: string | null
  secret?: boolean
  slots?: { start: number; end: number }[]
  format?: string
  roomName?: string | null
  roomFloor?: string | null
  mapUrl?: string | null
  platform?: string
  link?: string
  address?: string
  dress?: string
  organiserName?: string | null
}

const { t, locale } = useI18n()
const route = useRoute()
const card = ref<Card | null | undefined>(undefined)
const qr = ref('')
const mapQr = ref('')
const linkQr = ref('')
const copied = ref(false)

onMounted(async () => {
  const token = String(route.params.token)
  if (!/^[\w-]{16,64}$/.test(token)) return (card.value = null)
  try {
    const s = await getDoc(doc(db, 'guestCards', token))
    card.value = s.exists() ? (s.data() as Card) : null
  } catch {
    card.value = null
  }
  const c = card.value
  if (!c || c.state === 'void') return
  const opt = { width: 480, margin: 1, errorCorrectionLevel: 'M' as const }
  if (c.state === 'ok' && c.code) qr.value = await QRCode.toDataURL(qrText(c.bookingId, c.code), opt)
  if (c.mapUrl) mapQr.value = await QRCode.toDataURL(c.mapUrl, opt)
  if (c.link) linkQr.value = await QRCode.toDataURL(c.link, opt)
})

const title = computed(() => card.value?.title || t('mt.gc.secretTitle'))
const when = computed(() => {
  const s = card.value?.slots ?? []
  if (!s.length) return ''
  if (locale.value === 'km') return whenLine(s)
  const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Phnom_Penh', ...o })
  const time = (ms: number) => f({ hour: '2-digit', minute: '2-digit', hour12: false }).format(ms)
  return s.map((x) => `${f({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(x.start)}, ${time(x.start)}–${time(x.end)}`).join('\n')
})
const num = (v: string) => (locale.value === 'km' ? km(v) : v)
const where = computed(() => {
  const c = card.value
  if (!c) return ''
  const room = c.roomName ? [c.roomName, c.roomFloor ? t('mt.gc.floor', { n: num(String(c.roomFloor)) }) : ''].filter(Boolean).join(', ') : ''
  const place = [room, c.address].filter(Boolean).join(' · ')
  const online = c.format === 'online' || c.format === 'hybrid' ? [t('mt.gc.online'), c.platform].filter(Boolean).join(' · ') : ''
  return [place, online].filter(Boolean).join('\n')
})

// ---- Image: drawn on a canvas so it can be sent as a picture (Telegram, email).
const font = () => getComputedStyle(document.body).fontFamily || 'sans-serif'
function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, lh: number) {
  for (const para of text.split('\n')) {
    let line = ''
    for (const w of para.split(' ')) {
      const next = line ? `${line} ${w}` : w
      if (ctx.measureText(next).width > max && line) {
        ctx.fillText(line, x, y)
        y += lh
        line = w
      } else line = next
    }
    ctx.fillText(line, x, y)
    y += lh
  }
  return y
}
const img = (src: string) => new Promise<HTMLImageElement>((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = bad; i.src = src })
async function toBlob(): Promise<Blob | null> {
  const c = card.value
  if (!c) return null
  await document.fonts.ready
  const W = 1080, P = 72
  const cv = document.createElement('canvas')
  cv.width = W
  cv.height = 1500
  const ctx = cv.getContext('2d')!
  ctx.fillStyle = '#FFFFFF'
  ctx.fillRect(0, 0, W, cv.height)
  ctx.fillStyle = '#1B2A6B'
  ctx.fillRect(0, 0, W, 14)
  const ff = font()
  try { ctx.drawImage(await img('/nis-logo.jpg'), P, 56, 96, 96) } catch { /* the logo is optional */ }
  ctx.fillStyle = '#5B6470'
  ctx.font = `26px ${ff}`
  ctx.fillText(t('mt.gc.org'), P + 120, 92)
  ctx.fillStyle = '#14181F'
  ctx.font = `bold 44px ${ff}`
  ctx.fillText(t('mt.gc.h'), P + 120, 142)
  let y = 240
  ctx.font = `28px ${ff}`
  ctx.fillStyle = '#5B6470'
  ctx.fillText(t('mt.gc.dear'), P, y)
  y += 52
  ctx.font = `bold 40px ${ff}`
  ctx.fillStyle = '#14181F'
  y = wrap(ctx, [c.name, c.org].filter(Boolean).join(' · '), P, y, W - 2 * P, 54) + 16
  ctx.font = `28px ${ff}`
  ctx.fillStyle = '#5B6470'
  ctx.fillText(t('mt.gc.invited'), P, y)
  y += 50
  ctx.font = `bold 36px ${ff}`
  ctx.fillStyle = '#1B2A6B'
  y = wrap(ctx, title.value, P, y, W - 2 * P, 50) + 24
  for (const [k, v] of [[t('mt.gc.when'), when.value], [t('mt.gc.where'), where.value], [t('mt.gc.dress'), c.dress ?? ''], [t('mt.gc.host'), c.organiserName ?? '']] as const) {
    if (!v) continue
    ctx.font = `26px ${ff}`
    ctx.fillStyle = '#5B6470'
    ctx.fillText(k, P, y)
    ctx.font = `30px ${ff}`
    ctx.fillStyle = '#14181F'
    y = wrap(ctx, v, P + 230, y, W - 2 * P - 230, 44) + 14
  }
  if (qr.value) {
    const q = 420
    ctx.drawImage(await img(qr.value), (W - q) / 2, y + 10, q, q)
    y += q + 60
    ctx.font = `28px ${ff}`
    ctx.fillStyle = '#14181F'
    ctx.textAlign = 'center'
    y = wrap(ctx, t('mt.gc.qrNote'), W / 2, y, W - 2 * P, 40)
    ctx.textAlign = 'left'
  }
  // Trim the canvas to what was drawn.
  const out = document.createElement('canvas')
  out.width = W
  out.height = Math.min(cv.height, y + P)
  out.getContext('2d')!.drawImage(cv, 0, 0)
  return new Promise((ok) => out.toBlob((b) => ok(b), 'image/png'))
}
const fileName = () => `NIS-${(card.value?.name ?? 'guest').replace(/[^\p{L}\p{N}]+/gu, '-')}.png`
async function saveImage() {
  const b = await toBlob()
  if (!b) return
  const a = document.createElement('a')
  a.href = URL.createObjectURL(b)
  a.download = fileName()
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
async function copyLink() {
  await navigator.clipboard.writeText(location.href)
  copied.value = true
  setTimeout(() => (copied.value = false), 2500)
}
const canShare = typeof navigator.share === 'function'
async function share() {
  const b = await toBlob()
  const files = b ? [new File([b], fileName(), { type: 'image/png' })] : []
  const data: ShareData = { title: t('mt.gc.shareTitle', { title: title.value }), url: location.href }
  try {
    await navigator.share(files.length && navigator.canShare?.({ files }) ? { ...data, files } : data)
  } catch { /* the person closed the share sheet */ }
}
</script>

<template>
  <main class="gc">
    <header class="hd">
      <img src="/nis-logo.jpg" alt="" class="logo" />
      <div class="hd-t"><p class="org">{{ t('mt.gc.org') }}</p><h1 class="h">{{ t('mt.gc.h') }}</h1></div>
      <div class="lang" role="group" aria-label="Language">
        <button type="button" class="lb" :class="{ on: locale === 'km' }" @click="setLang('km')">ខ្មែរ</button>
        <button type="button" class="lb" :class="{ on: locale === 'en' }" @click="setLang('en')">EN</button>
      </div>
    </header>

    <p v-if="card === undefined" class="note">{{ t('mt.gc.loading') }}</p>
    <section v-else-if="card === null" class="res bad" role="status"><strong>{{ t('mt.gc.missing') }}</strong></section>
    <section v-else-if="card.state === 'void'" class="res bad" role="status"><strong>{{ t('mt.gc.void') }}</strong><span>{{ t('mt.gc.voidNote') }}</span></section>
    <template v-else>
      <article class="cardx">
        <p class="lbl">{{ t('mt.gc.dear') }}</p>
        <p class="guest">{{ card.name }}<span v-if="card.org" class="sub"> · {{ card.org }}</span></p>
        <p class="lbl">{{ t('mt.gc.invited') }}</p>
        <h2 class="title">{{ title }}</h2>
        <dl class="kv">
          <dt>{{ t('mt.gc.when') }}</dt><dd class="pre">{{ when }}</dd>
          <template v-if="where"><dt>{{ t('mt.gc.where') }}</dt><dd class="pre">{{ where }}</dd></template>
          <template v-if="card.dress"><dt>{{ t('mt.gc.dress') }}</dt><dd>{{ card.dress }}</dd></template>
          <template v-if="card.organiserName"><dt>{{ t('mt.gc.host') }}</dt><dd>{{ card.organiserName }}</dd></template>
        </dl>
        <section v-if="card.state === 'wait'" class="res wait" role="status">{{ t('mt.gc.wait') }}</section>
        <figure v-else-if="qr" class="qr">
          <img :src="qr" :alt="t('mt.gc.qrAlt', { name: card.name ?? '' })" />
          <figcaption>{{ t('mt.gc.qrNote') }}</figcaption>
        </figure>
        <div v-if="mapQr || linkQr" class="minis">
          <a v-if="mapQr && card.mapUrl" :href="card.mapUrl" target="_blank" rel="noopener" class="mini"><img :src="mapQr" alt="" /><span>{{ t('mt.gc.map') }}</span></a>
          <a v-if="linkQr && card.link" :href="card.link" target="_blank" rel="noopener" class="mini"><img :src="linkQr" alt="" /><span>{{ t('mt.gc.join') }}</span></a>
        </div>
      </article>
      <div class="acts">
        <button type="button" class="btn btn-primary" @click="saveImage">{{ t('mt.gc.save') }}</button>
        <button type="button" class="btn btn-ghost" @click="copyLink">{{ copied ? t('mt.gc.copied') : t('mt.gc.copy') }}</button>
        <button v-if="canShare" type="button" class="btn btn-ghost" @click="share">{{ t('mt.gc.share') }}</button>
      </div>
    </template>
  </main>
</template>

<style scoped>
.gc { max-width: 560px; margin: 0 auto; padding: 24px 16px 40px; display: flex; flex-direction: column; gap: 16px; }
.hd { display: flex; align-items: center; gap: 12px; }
.hd-t { flex: 1; min-width: 0; }
.logo { width: 52px; height: 52px; object-fit: contain; }
.org { margin: 0; font-size: 12.5px; color: var(--muted); }
.h { margin: 0; font-size: 20px; }
.lang { display: flex; gap: 4px; }
.lb { min-width: 44px; min-height: 44px; border: 1px solid var(--line); background: #FFFFFF; border-radius: 10px; font: inherit; font-size: 13px; cursor: pointer; }
.lb.on { background: #E8ECF8; border-color: #1B2A6B; color: #1B2A6B; font-weight: 600; }
.res { display: flex; flex-direction: column; gap: 4px; padding: 14px 16px; border-radius: 14px; font-size: 15px; }
.res.bad { background: #FDE8E8; color: #A3121A; }
.res.wait { background: #FFF6E0; color: #7A5300; font-size: 14px; }
.cardx { background: #FFFFFF; border: 1px solid var(--line); border-top: 6px solid #1B2A6B; border-radius: 16px; padding: 20px; display: flex; flex-direction: column; gap: 6px; }
.lbl { margin: 0; font-size: 13px; color: var(--muted); }
.guest { margin: 0 0 8px; font-size: 20px; font-weight: 700; }
.sub { font-weight: 400; color: var(--muted); font-size: 15px; }
.title { margin: 0 0 8px; font-size: 18px; color: #1B2A6B; }
.kv { margin: 4px 0 8px; display: grid; grid-template-columns: max-content 1fr; gap: 8px 16px; }
dt { font-size: 13px; color: var(--muted); }
dd { margin: 0; font-weight: 600; }
.pre { white-space: pre-line; }
.qr { margin: 8px 0 0; display: flex; flex-direction: column; align-items: center; gap: 8px; text-align: center; }
.qr img { width: min(260px, 70vw); height: auto; image-rendering: pixelated; }
.qr figcaption { font-size: 14px; }
.minis { display: flex; gap: 16px; justify-content: center; margin-top: 8px; }
.mini { display: flex; flex-direction: column; align-items: center; gap: 4px; font-size: 13px; color: inherit; text-decoration: none; min-height: 44px; }
.mini img { width: 96px; height: 96px; }
.acts { display: flex; flex-wrap: wrap; gap: 8px; }
.acts .btn { flex: 1 1 140px; min-height: 44px; }
.note { color: var(--muted); }
</style>
