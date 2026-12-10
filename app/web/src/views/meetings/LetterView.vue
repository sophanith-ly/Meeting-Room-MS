<script setup lang="ts">
// Official invitation letter (design: design/canvas/build/docs.py; spec M3 §2).
// The organiser prepares it and sends it for signature; the signer signs (the server gives the number); only then can
// it be sent. "Print / PDF" uses the browser's print, so Khmer text is shaped by the browser exactly as on screen;
// one A4 page per person, or a single shared page. The letter itself is always in Khmer.
import { collection, doc, onSnapshot, query, where } from 'firebase/firestore'
import QRCode from 'qrcode'
import { computed, nextTick, onUnmounted, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import { qrText } from '../../lib/attendance'
import { lunarKm } from '../../lib/lunar'
import { call, dayLabel, dayOf, hmOf, type Booking, type CallError } from '../../lib/booking'
import { db } from '../../lib/firebase'
import { num } from '../../lib/holidays'
import LetterHead from './LetterHead.vue'
import { endFits, paginate, type Block } from '../../lib/letterFit'
import { dateLong, handDate, DEFAULT_TO, defaultBody, defaultSubject, hm, infoDefaults, infoRows, infoText, INFO_KINDS, localPhone, positionKm, QR_KINDS, COPY_TO, ALL_SHOWN, orSample, SAMPLE_PAGE, signerTitleOf, type Facts, type LetterDoc, type LetterPage as Page, type QrKind } from '../../lib/letter'
import type { Details, Invite } from '../../lib/meeting'
import { profile } from '../../lib/session'
import { usePrintCss } from '../../lib/printCss'

usePrintCss('@page { size: A4; margin: 0; } #app { display: none !important; } .print-all { position: static; visibility: visible; } html, body { background: #FFFFFF !important; }')

const { t, te, locale } = useI18n()
const route = useRoute()
const id = computed(() => String(route.params.id))
const me = computed(() => profile.value?.uid ?? '')
const n = (v: number) => num(v, locale.value)
const errText = (e: unknown) => {
  const k = (e as CallError).reason
  return te('mt.lt.err.' + k) ? t('mt.lt.err.' + k) : te('mt.err.' + k) ? t('mt.err.' + k) : t('mt.err.unknown')
}

interface Staff { id: string; name: string; title?: string; rank: string; dept?: string | null; phone?: string; active?: boolean; perms?: Record<string, boolean> }
const booking = ref<(Booking & { chairId?: string | null; chairName?: string | null; roomId?: string | null }) | null>(null)
const details = ref<Details | null>(null)
const letter = ref<LetterDoc | null | undefined>(undefined)
const room = ref<{ floor?: string; mapUrl?: string } | null>(null)
const invites = ref<Invite[]>([])
const mine = ref<Invite | null>(null)
const staff = ref<Staff[]>([])
const depts = ref(new Map<string, string>())
let stops: (() => void)[] = []
let stopRoom: (() => void) | null = null
let stopInv: (() => void) | null = null
const quiet = () => undefined
watch([id, me], ([bid, uid]) => {
  stops.forEach((f) => f())
  stops = []
  if (!uid) return
  stops.push(
    onSnapshot(doc(db, 'bookings', bid), (s) => (booking.value = s.exists() ? ({ id: s.id, ...s.data() } as typeof booking.value) : null), quiet),
    onSnapshot(doc(db, 'bookingDetails', bid), (s) => (details.value = (s.data() as Details) ?? null), quiet),
    onSnapshot(doc(db, 'letters', bid), (s) => (letter.value = s.exists() ? (s.data() as LetterDoc) : null), () => (letter.value = null)),
    onSnapshot(doc(db, 'invites', `${bid}_${uid}`), (s) => (mine.value = s.exists() ? ({ id: s.id, ...s.data() } as Invite) : null), () => (mine.value = null)),
    onSnapshot(collection(db, 'users'), (s) => (staff.value = s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Staff, 'id'>) })))),
    onSnapshot(collection(db, 'departments'), (s) => (depts.value = new Map(s.docs.map((d) => [d.id, String(d.get('name') ?? '')]))), quiet),
  )
}, { immediate: true })
watch(() => booking.value?.roomId, (rid) => {
  stopRoom?.()
  room.value = null
  stopRoom = rid ? onSnapshot(doc(db, 'rooms', rid), (s) => (room.value = (s.data() as { floor?: string; mapUrl?: string } | undefined) ?? null), quiet) : null
}, { immediate: true })
const isOrg = computed(() => !!booking.value && (booking.value.bookedBy === me.value || booking.value.onBehalfOf === me.value))
watch([isOrg, id], ([org, bid]) => {
  stopInv?.()
  invites.value = []
  stopInv = org ? onSnapshot(query(collection(db, 'invites'), where('organisers', 'array-contains', me.value), where('bookingId', '==', bid)), (s) => (invites.value = s.docs.map((d) => ({ id: d.id, ...d.data() }) as Invite)), quiet) : null
}, { immediate: true })
onUnmounted(() => {
  stops.forEach((f) => f())
  stopRoom?.()
  stopInv?.()
})
const isSigner = computed(() => !!letter.value && letter.value.signerUid === me.value)
const staffById = computed(() => new Map(staff.value.map((s) => [s.id, s])))
const signers = computed(() => staff.value.filter((s) => s.active !== false && (s.rank === 'dg' || s.rank === 'ddg' || s.perms?.can_sign)))
const deptName = (s?: Staff) => depts.value.get(s?.dept ?? '') ?? ''
const position = (s?: Staff) => (s ? positionKm(s.rank, deptName(s)) : '')

// ---- What the letter says. Once signed it shows what the signer signed, not today's meeting data.
const liveFacts = computed<Facts | null>(() => {
  const b = booking.value
  if (!b) return null
  const d = details.value
  const chair = b.chairId ? staffById.value.get(b.chairId) : undefined
  return {
    title: d?.title ?? b.title ?? '', slots: b.slots, roomName: b.roomName ?? null, roomFloor: room.value?.floor ?? null, mapUrl: room.value?.mapUrl || null,
    platform: d?.platform ?? '', link: d?.link ?? '', address: d?.address ?? '', dress: d?.dress ?? '', chairName: b.chairName ?? null, chairTitle: chair?.title ?? null,
    agenda: (d?.agenda ?? []).map((a) => a.topic.trim()).filter(Boolean),
  }
})
const signed = computed(() => letter.value?.status === 'signed')
const facts = computed(() => (signed.value && letter.value?.facts ? letter.value.facts : liveFacts.value))

// ---- The organiser's form.
const form = reactive({ mode: 'per' as 'per' | 'one', qr: { att: true, map: false, online: false, docs: true, verify: true } as Record<QrKind, boolean>, signerUid: '', subject: '', to: DEFAULT_TO, body: '', phone: '', cite: '', note: '', closing: '', copyTo: COPY_TO, chair: '', place: '', dress: '', online: '', agenda: '', show: { ...ALL_SHOWN } })
let filled = false
watch([letter, liveFacts, details], () => {
  if (filled || letter.value === undefined || !liveFacts.value) return
  const l = letter.value
  const f = liveFacts.value
  const chair = [f.chairTitle, f.chairName].filter(Boolean).join(' ')
  Object.assign(form, l
    ? { mode: l.mode, qr: { ...l.qr, docs: l.qr.docs ?? false }, signerUid: l.signerUid, subject: l.subject, to: l.to || DEFAULT_TO, body: l.body, note: l.note ?? '', closing: l.closing ?? '', chair: l.chair ?? '', copyTo: l.copyTo ?? '', ...infoText(l, f), cite: l.show?.cite === false ? '' : l.cite ?? '', show: { logo: l.show?.logo !== false, signDate: l.show?.signDate !== false } }
    : { subject: defaultSubject(f.title), body: defaultBody(f.title, '', details.value?.purpose ?? ''), chair, ...infoDefaults(f, localPhone(staffById.value.get(me.value)?.phone)), qr: { att: true, map: !!f.mapUrl, online: /^https?:\/\//.test(f.link), docs: true, verify: true } })
  filled = true
}, { immediate: true })
// A new letter's contact phone is the organiser's own; the staff list may arrive after the form is filled.
let phoneFilled = false
watch([staffById, letter], () => {
  if (phoneFilled || letter.value !== null || form.phone) return
  const p = localPhone(staffById.value.get(me.value)?.phone)
  if (p) { form.phone = p; phoneFilled = true }
}, { immediate: true })
const shown = computed(() => (isOrg.value ? form : letter.value ?? form))
const canQr = (k: QrKind) => (k === 'att' ? shown.value.mode === 'per' : k === 'map' ? !!facts.value?.mapUrl : k === 'online' ? /^https?:\/\//.test(facts.value?.link ?? '') : true)
const qrOffHint = (k: QrKind) => t('mt.lt.qrHint.' + (k === 'att' ? 'attOff' : k === 'map' ? 'mapOff' : 'onlineOff'))

// ---- Recipients: everyone invited (and guests) for the organiser; yourself for an invitee; a sample for the signer.
const pages = computed<Page[]>(() => {
  if (shown.value.mode === 'one') return [{ key: 'one', short: t('mt.lt.modes.one'), to: shown.value.to, honour: 'ឯកឧត្តម លោកជំទាវ លោក លោកស្រី', code: null, guest: false }]
  const staffPage = (i: Invite): Page => {
    const s = staffById.value.get(i.uid)
    return { key: i.uid, short: i.name, to: [s?.title, i.name, position(s)].filter(Boolean).join(' '), honour: s?.title ?? '', code: i.code ?? null, guest: false }
  }
  if (isOrg.value) {
    const people = invites.value.filter((i) => !i.cancelled && i.reply !== 'del').map(staffPage)
    const guests = (details.value?.guests ?? []).map((g, gi) => ({ key: 'g' + gi, short: `${g.name} (${t('mt.lt.guest')})`, to: [g.name, g.org].filter(Boolean).join(', '), honour: '', code: null, guest: true }))
    return orSample([...people, ...guests])
  }
  if (mine.value && mine.value.reply !== 'del' && !mine.value.cancelled) return [staffPage(mine.value)]
  return [SAMPLE_PAGE]
})
const sel = ref('')
const page = computed(() => pages.value.find((p) => p.key === sel.value) ?? pages.value[0])

// ---- QR images, made on the device.
const qrCache = reactive(new Map<string, string>())
const qrImg = (text: string) => {
  if (!qrCache.has(text)) {
    qrCache.set(text, '')
    void QRCode.toDataURL(text, { width: 240, margin: 1, errorCorrectionLevel: 'M' }).then((u) => qrCache.set(text, u))
  }
  return qrCache.get(text) ?? ''
}
const docsUrl = computed(() => `${location.origin}/meetings/${id.value}?tab=files`)
const verifyUrl = computed(() => (letter.value?.verifyId ? `${location.origin}/v/${letter.value.verifyId}` : ''))
function qrsFor(p: Page) {
  const q = shown.value.qr
  const f = facts.value
  const out: { label: string; cap: string; src: string }[] = []
  if (q.att && shown.value.mode === 'per' && p.code) out.push({ label: 'QR វត្តមាន', cap: p.short, src: qrImg(qrText(id.value, p.code)) })
  if (q.map && f?.mapUrl) out.push({ label: 'ទីតាំងប្រារព្ធពិធី', cap: '', src: qrImg(f.mapUrl) })
  if (q.online && f && /^https?:\/\//.test(f.link)) out.push({ label: 'QR អនឡាញ', cap: f.platform, src: qrImg(f.link) })
  // Meeting documents open in the app after signing in, so guests (who have no account) do not get this QR.
  if (q.docs && !p.guest) out.push({ label: 'ឯកសារកិច្ចប្រជុំ', cap: '', src: qrImg(docsUrl.value) })
  if (q.verify && verifyUrl.value) out.push({ label: 'QR ផ្ទៀងផ្ទាត់', cap: letter.value?.ref ?? '', src: qrImg(verifyUrl.value) })
  return out
}
const refLine = computed(() => letter.value?.ref ?? `លេខ៖${'.'.repeat(25)}វ.ជ.ស`)
const signerTitle = computed(() => {
  if (signed.value && letter.value?.signerTitle) return letter.value.signerTitle
  const s = staffById.value.get(shown.value.signerUid)
  if (!s) return ['……………………']
  return signerTitleOf(s.rank, deptName(s))
})
const signerName = computed(() => (signed.value ? letter.value!.signerName : staffById.value.get(shown.value.signerUid)?.name ?? ''))
const sigText = computed(() => (signed.value ? `ចុះហត្ថលេខាតាមប្រព័ន្ធ · ${dateLong(letter.value!.signedAt!, false).replace('ថ្ងៃទី', '')} ${hm(letter.value!.signedAt!)}` : 'រង់ចាំហត្ថលេខា'))
const signDateOn = computed(() => shown.value.show?.signDate !== false)
// Written by hand: only the parts that cannot change before it is signed are printed (from the day it is signed or printed).
const byHand = computed(() => handDate(letter.value?.signedAt ?? Date.now()))
const placeDate = computed(() => (signDateOn.value ? `រាជធានីភ្នំពេញ ${dateLong(letter.value?.signedAt ?? Date.now(), false)}` : byHand.value.solar))
// The Khmer lunar date of the day it is signed (today until then), issue #4.
const lunarLine = computed(() => (signDateOn.value ? lunarKm(letter.value?.signedAt ?? Date.now()) : byHand.value.lunar))
/** Each line typed is its own paragraph, so every one starts a tab in. */
const paras = (s: string | undefined) => (s ?? '').split('\n').map((x) => x.trim()).filter(Boolean)
// Paper with the NIS letterhead already printed: the logo and names are left blank, keeping their space.
const logoOn = computed(() => shown.value.show?.logo !== false)
const citeOn = computed(() => !!shown.value.cite && (shown.value.show as Partial<Record<string, boolean>> | undefined)?.cite !== false)
/** Put the meeting's agenda, venue, dress and online back into their boxes (after the meeting changed). */
function refill() {
  if (liveFacts.value) Object.assign(form, { ...infoDefaults(liveFacts.value, form.phone) })
}
const rows = computed(() => (facts.value ? infoRows(facts.value.slots, isOrg.value ? form : infoText(shown.value, facts.value)) : []))

watch([pages, rows, () => JSON.stringify(shown.value), signerTitle, logoOn], () => void fitPages(), { flush: 'post' })

// ---- Actions.
const busy = ref('')
const msg = ref<{ ok: boolean; text: string } | null>(null)
async function run(name: string, fn: () => Promise<string>) {
  busy.value = name
  msg.value = null
  try {
    msg.value = { ok: true, text: await fn() }
  } catch (e) {
    msg.value = { ok: false, text: errText(e) }
  } finally {
    busy.value = ''
  }
}
const save = (ask: boolean) => run(ask ? 'ask' : 'save', async () => {
  const r = await call<{ revoked: string | null }>('saveLetter', { id: id.value, ...form, qr: { ...form.qr }, show: { ...form.show }, ask })
  const who = staffById.value.get(form.signerUid)?.name ?? ''
  return [r.revoked ? t('mt.lt.revoked', { ref: r.revoked }) : '', ask ? t('mt.lt.asked', { name: who }) : t('mt.lt.saved')].filter(Boolean).join(' ')
})
const sign = () => run('sign', async () => t('mt.lt.signedMsg', { ref: (await call<{ ref: string }>('signLetter', { id: id.value })).ref }))
const send = () => run('send', async () => t('mt.lt.sentMsg', { n: n((await call<{ sent: number }>('sendLetter', { id: id.value })).sent) }))
const canSend = computed(() => signed.value && !letter.value?.outdated && booking.value?.status === 'approved')
const stamp = (ms: number) => `${dayLabel(dayOf(ms), locale.value, false)} ${hmOf(ms)}`
const status = computed(() => {
  const l = letter.value
  const st = l?.status ?? 'draft'
  return [
    { ok: true, k: t('mt.lt.st.made'), v: t('mt.lt.st.madeV') },
    st === 'signed' ? { ok: true, k: t('mt.lt.st.signed'), v: t('mt.lt.st.signedV', { name: l!.signerName, when: stamp(l!.signedAt!) }) }
      : st === 'waiting' ? { ok: false, warn: true, k: t('mt.lt.st.waiting'), v: t('mt.lt.st.waitingV', { name: l!.signerName }) }
        : { ok: false, k: t('mt.lt.st.draft'), v: t('mt.lt.st.draftV') },
    { ok: st === 'signed', k: t('mt.lt.st.num'), v: l?.ref ?? t('mt.lt.st.numWait') },
    { ok: !!l?.sentAt, k: t('mt.lt.st.sent'), v: l?.sentAt ? t('mt.lt.st.sentV', { n: n(l.sentTo ?? 0), when: stamp(l.sentAt) }) : t('mt.lt.st.notSent') },
  ]
})
/**
 * A long letter whose signature would sit alone on its last sheet gets its line spacing changed (from the first sheet
 * on): first a little less space, so the signature fits on the sheet with the end of the text (one sheet fewer);
 * otherwise a little more, so the last lines of the text go over with the signature. When neither is enough (a tall
 * end: signature, QRs and copy-to), the last paragraphs or rows start the next sheet themselves (a page break before
 * them), so the signature never stands alone.
 * The printed letters are laid out off screen at A4 width as one strip; paginate() replays where the printed sheets
 * break it (each holds 29.7 - 5.5 - 2 cm of text: the head and foot rows repeat).
 */
const TEXT_CM = 29.7 - 5.5 - 2
const MIN_SPACING = 0.82 // line spacing 1.9 × 0.82 ≈ 1.56, still clear for Khmer marks above and below
const MAX_SPACING = 1.4
const STEP = 0.02
let fitRun = 0
async function fitPages() {
  const run = ++fitRun
  await nextTick()
  await document.fonts?.ready
  if (run !== fitRun) return // a newer edit started its own fit
  // Letters per person are mostly laid out alike (only the name differs): one with the same blocks and end takes the
  // answer found for the first, instead of trying every spacing again (each try lays out every letter).
  const solved = new Map<string, { f: number; carry: number }>()
  for (const art of Array.from(document.querySelectorAll<HTMLElement>('.print-all .paper'))) {
    const text = art.querySelector<HTMLElement>('.flowc')
    const end = art.querySelector<HTMLElement>('.endblk')
    if (!text || !end) continue
    for (const el of Array.from(text.querySelectorAll('.carry'))) el.classList.remove('carry')
    const H = (art.getBoundingClientRect().width / 21) * TEXT_CM
    const set = (f: number) => art.style.setProperty('--f', String(f))
    // The text's paragraphs and rows (the date, venue and dress block row by row), in order, before the signature.
    const parts = () => (Array.from(text.children).flatMap((el) => (el.classList.contains('info') ? Array.from(el.children) : [el])) as HTMLElement[]).filter((el) => el !== end)
    const measure = () => {
      const top0 = text.getBoundingClientRect().top
      let prev = 0
      const blocks: Block[] = parts().map((el) => {
        const r = el.getBoundingClientRect()
        const b = { gap: r.top - top0 - prev, h: r.height, split: el.tagName === 'P' }
        prev = r.bottom - top0
        return b
      })
      // The signature is checked half a line short of the sheet: printing rounds lines a little differently from the
      // screen, and a signature pushed over by a few pixels would stand alone.
      const lh = parseFloat(getComputedStyle(text).lineHeight)
      const p = paginate(blocks, lh, H)
      const gap = end.getBoundingClientRect().top - top0 - prev
      return { ...p, fits: endFits(p, gap, end.offsetHeight, H - lh / 2), key: blocks.map((b) => `${Math.round(b.gap)}/${Math.round(b.h)}`).join(',') + `|${Math.round(gap)}/${end.offsetHeight}` }
    }
    set(1)
    const s0 = measure()
    if (s0.fits) continue
    const known = solved.get(s0.key)
    if (known) {
      set(known.f)
      if (known.carry >= 0) parts()[known.carry]?.classList.add('carry')
      continue
    }
    let found = 1
    const line = parseFloat(getComputedStyle(text).lineHeight)
    let done = false
    // Less space: the signature on the sheet where the text ends now (or earlier).
    for (let f = 1 - STEP; f >= MIN_SPACING - 1e-9 && !done; f -= STEP) {
      set(f)
      const s = measure()
      done = s.sheet <= s0.sheet && s.fits
      found = f
    }
    // More space: about two lines of the text go over to the next sheet with the signature.
    for (let f = 1 + STEP; f <= MAX_SPACING + 1e-9 && !done; f += STEP) {
      set(f)
      const s = measure()
      done = s.sheet === s0.sheet + 1 && s.at >= 2 * line - 4 && s.fits
      found = f
    }
    if (done) { solved.set(s0.key, { f: found, carry: -1 }); continue }
    set(1)
    solved.set(s0.key, { f: 1, carry: -1 })
    // Neither within the limits: the paragraphs or rows just before the signature (at least two lines' worth) start a
    // new sheet with it, if they fit there together and something of the letter stays on the sheet before.
    const top = end.getBoundingClientRect().top
    const before = parts()
    for (let i = before.length - 1; i > 0; i--) {
      const from = top - before[i].getBoundingClientRect().top
      if (from + end.offsetHeight > H) break
      if (from >= 2 * line - 4) { before[i].classList.add('carry'); solved.set(s0.key, { f: 1, carry: i }); break }
    }
  }
}
const print = async () => {
  await fitPages()
  window.print()
}
</script>

<template>
  <RouterLink :to="`/meetings/${id}`" class="back no-print">
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>{{ t('mt.back') }}
  </RouterLink>

  <p v-if="letter === undefined || !booking" class="note no-print">{{ t('mt.scan.loading') }}</p>
  <section v-else-if="!isOrg && !letter" class="card no-print"><p class="muted">{{ mine ? t('mt.lt.none') : t('mt.lt.noAccess') }}</p></section>

  <template v-else>
    <header class="bar no-print">
      <h1 class="page-title grow">{{ t('mt.lt.h') }}</h1>
      <button type="button" class="btn btn-primary" @click="print">{{ pages.length > 1 ? t('mt.lt.printN', { n: n(pages.length) }) : t('mt.lt.print') }}</button>
    </header>
    <p v-if="msg" class="banner no-print" :class="msg.ok ? 'banner-ok' : 'banner-err'" role="status">{{ msg.text }}</p>
    <p v-if="letter?.outdated" class="banner banner-warn no-print" role="alert">{{ t('mt.lt.outdated') }}</p>

    <div class="wrap no-print">
      <div class="paper-col">
        <div v-if="pages.length > 1" class="who">
          <span class="note">{{ t('mt.lt.preview') }}</span>
          <div class="pills">
            <button v-for="p in pages" :key="p.key" type="button" class="pill" :aria-pressed="page.key === p.key" @click="sel = p.key">{{ p.short }}</button>
          </div>
        </div>
        <p v-if="page.key === 'sample'" class="note">{{ t(isOrg ? 'mt.lt.noOne' : 'mt.lt.sample') }}</p>
        <!-- Screen preview: the page chosen above. -->
        <article class="paper" :aria-label="t('mt.lt.h')">
          <LetterHead v-if="logoOn" :ref-line="refLine" />
          <!-- The signing date sits on the right, level with the letter number. -->
          <div class="head">
            <div class="dates"><span>{{ lunarLine }}</span><span>{{ placeDate }}</span></div>
          </div>
          <div class="ttl moul">លិខិតអញ្ជើញ</div>
          <p class="to subj"><strong>សូមអញ្ជើញ៖</strong><span class="nm">{{ page.to }}</span></p>
          <div class="subj"><strong>ដើម្បីចូលរួម៖</strong><span>{{ shown.subject }}</span></div>
          <div v-if="citeOn" class="subj"><strong>យោង៖</strong><span class="iv">{{ shown.cite }}</span></div>
          <p v-for="(x, xi) in paras(shown.body)" :key="'b' + xi" class="body">{{ x }}</p>
          <div v-if="shown.chair" class="subj"><strong>ក្រោមអធិបតីភាព៖</strong><span class="nm">{{ shown.chair }}</span></div>
          <div class="info"><div v-for="r in rows" :key="r.k" class="ir"><span class="ik">{{ r.k }}</span><span class="iv">{{ r.v }}</span></div></div>
          <p v-for="(x, xi) in paras(shown.note)" :key="'n' + xi" class="body">{{ x }}</p>
          <p v-if="shown.closing" class="body iv">{{ shown.closing }}</p>
          <div class="foot">
            <div class="sig">
              <span v-for="(x, xi) in signerTitle" :key="xi" class="moul sm">{{ x }}</span>
              <span class="sigbox" :class="{ ok: signed }">{{ sigText }}</span>
              <strong>{{ signerName }}</strong>
            </div>
          </div>
          <!-- Every QR under the signature, on the left; then the copy-to note at the very bottom left. -->
          <div v-if="qrsFor(page).length" class="qrs"><figure v-for="q in qrsFor(page)" :key="q.label" class="qf"><img v-if="q.src" :src="q.src" :alt="q.label" width="96" height="96" /><figcaption>{{ q.label }}<br /><span>{{ q.cap }}</span></figcaption></figure></div>
          <div v-if="shown.copyTo" class="cc iv">{{ shown.copyTo }}</div>
        </article>
      </div>

      <aside class="side">
        <section v-if="isOrg" class="card col">
          <h2 class="h2">{{ t('mt.lt.make') }}</h2>
          <span class="lbl">{{ t('mt.lt.mode') }}</span>
          <div class="seg" role="group" :aria-label="t('mt.lt.mode')">
            <button v-for="m in (['per', 'one'] as const)" :key="m" type="button" :aria-pressed="form.mode === m" @click="form.mode = m">{{ t('mt.lt.modes.' + m) }}</button>
          </div>
          <p class="note">{{ t('mt.lt.modeNote.' + form.mode, { n: n(page.key === 'sample' ? 0 : pages.length) }) }}</p>
          <label v-if="form.mode === 'one'" class="field">{{ t('mt.lt.to') }}<textarea v-model="form.to" class="input" rows="4" maxlength="3000" :placeholder="t('mt.lt.toPh')" /></label>
          <div class="ticks">
            <label class="check"><input v-model="form.show.logo" type="checkbox" /><span><span class="cl">{{ t('mt.lt.noHead') }}</span><span class="note">{{ t('mt.lt.noHeadHint') }}</span></span></label>
            <label class="check"><input type="checkbox" :checked="!form.show.signDate" @change="form.show.signDate = !($event.target as HTMLInputElement).checked" /><span class="cl">{{ t('mt.lt.handDate') }}</span></label>
          </div>
          <span class="lbl">{{ t('mt.lt.qrOn') }}</span>
          <label v-for="k in QR_KINDS" :key="k" class="check" :class="{ off: !canQr(k) }">
            <input v-model="form.qr[k]" type="checkbox" :disabled="!canQr(k)" />
            <span><span class="cl">{{ t('mt.lt.qr.' + k) }}</span><span class="note">{{ canQr(k) ? t('mt.lt.qrHint.' + k) : qrOffHint(k) }}</span></span>
          </label>
          <label class="field">{{ t('mt.lt.signer') }}
            <select v-model="form.signerUid" class="input">
              <option value="">{{ t('mt.lt.choose') }}</option>
              <option v-for="s in signers" :key="s.id" :value="s.id">{{ s.name }} · {{ signerTitleOf(s.rank, deptName(s)).join(' ') }}</option>
            </select>
          </label>
          <label class="field">{{ t('mt.lt.subject') }}<input v-model="form.subject" class="input" type="text" maxlength="300" /></label>
          <label class="field">{{ t('mt.lt.chair') }}<input v-model="form.chair" class="input" type="text" maxlength="300" :placeholder="t('mt.lt.chairPh')" /></label>
          <label class="field">{{ t('mt.lt.cite') }}<textarea v-model="form.cite" class="input" rows="2" maxlength="1000" :placeholder="t('mt.lt.citePh')" /></label>
          <label class="field">{{ t('mt.lt.body') }}<textarea v-model="form.body" class="input" rows="5" maxlength="3000" /></label>
          <span class="lbl">{{ t('mt.lt.showOn') }}</span>
          <p class="note">{{ t('mt.lt.rowsNote') }}</p>
          <label v-for="k in INFO_KINDS" :key="k" class="field">{{ t('mt.lt.show.' + k) }}<textarea v-if="k === 'agenda'" v-model="form.agenda" class="input" rows="3" maxlength="1500" /><input v-else v-model="form[k]" class="input" :type="k === 'phone' ? 'tel' : 'text'" :maxlength="k === 'phone' ? 40 : k === 'online' ? 500 : 300" :placeholder="k === 'phone' ? '012 345 678' : ''" /></label>
          <button type="button" class="btn btn-ghost self" @click="refill">{{ t('mt.lt.refill') }}</button>
          <label class="field">{{ t('mt.lt.note') }}<textarea v-model="form.note" class="input" rows="3" maxlength="600" :placeholder="t('mt.lt.notePh')" /></label>
          <label class="field">{{ t('mt.lt.closing') }}<textarea v-model="form.closing" class="input" rows="2" maxlength="300" :placeholder="t('mt.lt.closingPh')" /></label>
          <label class="field">{{ t('mt.lt.copyTo') }}<textarea v-model="form.copyTo" class="input" rows="3" maxlength="600" /></label>
          <p v-if="signed" class="note">{{ t('mt.lt.editSigned') }}</p>
          <div class="acts">
            <button type="button" class="btn btn-ghost" :disabled="!!busy" @click="save(false)">{{ t('mt.lt.save') }}</button>
            <button type="button" class="btn btn-primary" :disabled="!!busy" @click="save(true)">{{ t('mt.lt.ask') }}</button>
          </div>
        </section>

        <section v-if="isOrg || isSigner" class="card col">
          <h2 class="h2">{{ t('mt.lt.status') }}</h2>
          <div v-for="s in status" :key="s.k" class="st"><span class="dot" :class="s.ok ? 'd-ok' : s.warn ? 'd-warn' : ''" aria-hidden="true" /><span><strong>{{ s.k }}</strong><br /><span class="note">{{ s.v }}</span></span></div>
          <template v-if="isSigner && letter?.status === 'waiting'">
            <p class="note">{{ booking.status === 'approved' ? t('mt.lt.signNote') : t('mt.lt.notApproved') }}</p>
            <button type="button" class="btn btn-primary" :disabled="!!busy || booking.status !== 'approved'" @click="sign">{{ t('mt.lt.sign') }}</button>
          </template>
          <template v-if="isOrg">
            <button type="button" class="btn btn-primary" :disabled="!canSend || !!busy" @click="send">{{ t('mt.lt.send') }}</button>
            <p v-if="!signed" class="note">{{ t('mt.lt.sendOff') }}</p>
          </template>
        </section>

        <section v-if="isOrg" class="card col">
          <h2 class="h2">{{ t('mt.lt.check') }}</h2>
          <p class="note">{{ t('mt.lt.checkNote') }}</p>
        </section>
      </aside>
    </div>

    <!-- Print: every page, one per A4 sheet. Moved under <body> so the app's scrolling layout cannot cut it off. -->
    <Teleport to="body">
    <div class="print-all">
      <article v-for="p in pages" :key="p.key" class="paper">
        <LetterHead v-if="logoOn" :ref-line="refLine" />
        <!-- The repeated head and foot rows keep the letterhead paper's top and bottom space on every sheet of a long letter. -->
        <table class="flow"><thead><tr><td class="sp-t" /></tr></thead><tfoot><tr><td class="sp-b" /></tr></tfoot><tbody><tr><td class="flowc">
              <!-- The signing date sits on the right, level with the letter number. -->
              <div class="head">
                <div class="dates"><span>{{ lunarLine }}</span><span>{{ placeDate }}</span></div>
              </div>
              <div class="ttl moul">លិខិតអញ្ជើញ</div>
              <p class="to subj"><strong>សូមអញ្ជើញ៖</strong><span class="nm">{{ p.to }}</span></p>
              <div class="subj"><strong>ដើម្បីចូលរួម៖</strong><span>{{ shown.subject }}</span></div>
                <div v-if="citeOn" class="subj"><strong>យោង៖</strong><span class="iv">{{ shown.cite }}</span></div>
              <p v-for="(x, xi) in paras(shown.body)" :key="'b' + xi" class="body">{{ x }}</p>
              <div v-if="shown.chair" class="subj"><strong>ក្រោមអធិបតីភាព៖</strong><span class="nm">{{ shown.chair }}</span></div>
              <div class="info"><div v-for="r in rows" :key="r.k" class="ir"><span class="ik">{{ r.k }}</span><span class="iv">{{ r.v }}</span></div></div>
              <p v-for="(x, xi) in paras(shown.note)" :key="'n' + xi" class="body">{{ x }}</p>
              <p v-if="shown.closing" class="body iv">{{ shown.closing }}</p>
              <!-- Signature, QRs and copy-to stay together on one sheet. -->
              <div class="endblk">
              <div class="foot">
                <div class="sig">
                  <span v-for="(x, xi) in signerTitle" :key="xi" class="moul sm">{{ x }}</span>
                  <span class="sigbox" :class="{ ok: signed }">{{ sigText }}</span>
                  <strong>{{ signerName }}</strong>
                </div>
              </div>
              <!-- Every QR under the signature, on the left; then the copy-to note at the very bottom left. -->
              <div v-if="qrsFor(p).length" class="qrs"><figure v-for="q in qrsFor(p)" :key="q.label" class="qf"><img v-if="q.src" :src="q.src" alt="" width="96" height="96" /><figcaption>{{ q.label }}<br /><span>{{ q.cap }}</span></figcaption></figure></div>
              <div v-if="shown.copyTo" class="cc iv">{{ shown.copyTo }}</div>
              </div>
        </td></tr></tbody></table>
      </article>
    </div>
    </Teleport>
  </template>
</template>

<style scoped>
.back { display: inline-flex; align-items: center; gap: 4px; min-height: 44px; align-self: flex-start; font-size: 14px; font-weight: 600; text-decoration: none; }
.bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.grow { flex: 1 1 auto; min-width: 0; }
.wrap { display: flex; flex-wrap: wrap; gap: 20px; align-items: flex-start; }
.paper-col { flex: 999 1 560px; min-width: 0; display: flex; flex-direction: column; gap: 10px; }
.side { flex: 1 1 300px; min-width: 0; display: flex; flex-direction: column; gap: 16px; }
.col { display: flex; flex-direction: column; gap: 10px; }
.who { display: flex; flex-direction: column; gap: 6px; }
.pills { display: flex; flex-wrap: wrap; gap: 6px; }
.pill { min-height: 44px; padding: 0 12px; border: 1px solid var(--line); border-radius: 999px; background: #FFFFFF; font: inherit; font-size: 13px; color: #3B434D; }
.pill[aria-pressed='true'] { background: var(--accent-soft); border-color: #BFC0EC; color: var(--accent-dark); font-weight: 600; }
.lbl { font-size: 13px; font-weight: 600; color: #3B434D; }
.seg { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; padding: 4px; border-radius: 12px; background: #EEF1F3; }
.seg button { min-height: 44px; border: 0; border-radius: 9px; background: transparent; font: inherit; font-size: 13.5px; color: #4B5563; }
.seg button[aria-pressed='true'] { background: #FFFFFF; color: #14181F; font-weight: 600; box-shadow: 0 1px 2px rgba(20, 24, 31, 0.12); }
.check { display: flex; gap: 10px; align-items: flex-start; padding: 6px 0; }
.check input { width: 20px; height: 20px; margin-top: 3px; accent-color: var(--accent); flex: none; }
.check.off { opacity: 0.55; }
.cl { display: block; font-size: 14px; font-weight: 600; }
.check .note { display: block; margin: 0; }
.acts { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; }
.st { display: flex; gap: 10px; align-items: flex-start; font-size: 14px; }
.dot { width: 10px; height: 10px; border-radius: 50%; background: #CDD3D8; margin-top: 7px; flex: none; }
.d-ok { background: #3E7B27; }
.d-warn { background: #A65015; }

/* The letter: A4 at 96 dpi. */
.paper { box-sizing: border-box; width: 100%; max-width: 794px; background: #FFFFFF; box-shadow: 0 2px 10px rgba(20, 24, 31, 0.12); padding: 56px 64px 64px; display: flex; flex-direction: column; gap: 12px; font-family: 'Battambang', 'Khmer OS Battambang', 'Kantumruy Pro', serif; font-size: 12pt; line-height: 1.9; color: #000000; }
.moul { font-family: 'Moul', 'Kantumruy Pro', serif; font-weight: 400; font-size: 15px; line-height: 2.1; }
.moul.sm { font-size: 13px; }
/* The people named (the invitee, the chair) stand out in Moul. */
.nm { font-family: 'Moul', 'Kantumruy Pro', serif; font-weight: 400; font-size: 13.5px; }
/* Laid out like the NIS letterhead paper, whether the letterhead is drawn (LetterHead) or already printed: its heading
   takes the top 6.3 cm and its foot the last 2 cm; only the signing date sits higher, from 5.5 cm (level with the
   letter number). */
.paper { position: relative; aspect-ratio: 210 / 297; padding-top: 5.5cm; padding-bottom: 2cm; }
.head { display: flex; justify-content: flex-end; min-height: 0.8cm; }
.dates { display: flex; flex-direction: column; align-items: center; text-align: center; }
.dates { line-height: 1.6; }
.self { align-self: flex-start; }
.ttl { align-self: center; font-size: 17px; }
.to, .body { margin: 0; text-align: justify; }
/* The text of the letter starts each paragraph one tab in. */
/* The text starts where the subject and reference text start (after their labels). */
.paper { --lead: 8.6em; }
.body { text-indent: var(--lead); }
.subj { display: flex; gap: 0; }
.subj strong { flex: none; width: var(--lead); }
.subj span { flex: 1; }
.info { display: flex; flex-direction: column; }
.ir { display: flex; gap: 0; }
/* Labels line up with "សូមអញ្ជើញ៖" and "ដើម្បីចូលរួម៖", their text with the subject text. */
.ik { flex: none; width: var(--lead); font-weight: 700; }
.ir .iv { flex: 1; }
/* A joint letter may name many people, one per line. */
.to .nm { white-space: pre-line; }
.iv { white-space: pre-line; }
.ticks { display: flex; flex-wrap: wrap; gap: 4px 16px; }
.foot { display: flex; justify-content: flex-end; margin-top: 8px; }
.cc { margin-top: auto; padding-top: 16px; font-size: 12.5px; line-height: 1.7; }
.qrs { display: flex; flex-wrap: wrap; gap: 10px; align-content: flex-start; }
.qf { margin: 0; display: flex; flex-direction: column; align-items: center; width: 104px; font-size: 11px; line-height: 1.5; text-align: center; }
.qf img { width: 96px; height: 96px; image-rendering: pixelated; }
.qf span { color: #3B434D; }
.sig { flex: 0 0 340px; display: flex; flex-direction: column; align-items: center; text-align: center; }
.sigbox { margin: 10px 0; padding: 6px 12px; border: 1.5px dashed #8A939E; border-radius: 8px; font-size: 12.5px; color: #5B6470; }
.sigbox.ok { border-color: #3E7B27; color: #2F5E1D; }
@media screen and (max-width: 760px) {
  .paper { padding-left: 18px; padding-right: 18px; font-size: 13px; }
  .info { padding-left: 0; }
  .to, .body { text-align: left; }
  .foot { flex-direction: column-reverse; align-items: stretch; }
  .sig { flex: none; }
}
</style>

<style>
/* Printing (and "Save as PDF"): only the letters, A4 each. They are also laid out, unseen, off screen at A4 width,
   so the page fit (fitPages) can be measured; the same rules apply to both. */
.print-all { position: fixed; left: -10000px; top: 0; width: 210mm; visibility: hidden; pointer-events: none; }
.print-all .paper { width: 210mm; max-width: none; min-height: 297mm; box-shadow: none; break-after: page; }
/* No break after the last letter: it would add an empty sheet when the last one is full. */
.print-all .paper:last-child { break-after: auto; }
/* A long letter carries on to more sheets: the repeated head and foot rows keep the letterhead paper's top and
   bottom space on each; the signature, QRs and copy-to are not split. --f stretches the line spacing (fitPages). */
.print-all .paper { display: block; padding-top: 0; padding-bottom: 0; }
.print-all .flow { width: 100%; border-collapse: collapse; }
.print-all .flow td { padding: 0; vertical-align: top; }
.print-all .sp-t { height: 5.5cm; }
.print-all .sp-b { height: 2cm; }
.print-all .flowc { line-height: calc(1.9 * var(--f, 1)); }
.print-all .flowc > * + * { margin-top: calc(12px * var(--f, 1)); }
.print-all .ttl { text-align: center; }
.print-all .endblk { break-inside: avoid; line-height: 1.9; }
/* Set by fitPages when the last lines of the text must go over with the signature. */
.print-all .carry { break-before: page; }
.print-all .endblk > * + * { margin-top: 12px; }
</style>
