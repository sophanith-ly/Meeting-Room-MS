<script setup lang="ts">
// Attendance scanner (design: design/canvas/build/m_scan.py; spec M3 §3).
// Works with no internet: the roster (names and codes) is kept on the phone by Firestore's offline cache, and each
// check-in is saved there and sent when the connection returns. The record id is meeting_day_person, so a second
// scan, or the same person scanned on two phones while offline, can never count twice.
// Staff photos (issue #3) show with the result, so the person scanning can check the face; they are kept on the phone too.
import { collection, doc, onSnapshot, query, setDoc, where } from 'firebase/firestore'
import jsQR from 'jsqr'
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import { dayLabel, dayOf, hmOf } from '../../lib/booking'
import { attendanceId, isLate, judge, slotOn, type Attendance, type Roster, type RosterPerson } from '../../lib/attendance'
import { db } from '../../lib/firebase'
import { num } from '../../lib/holidays'
import { initials } from '../../lib/initials'
import { profile } from '../../lib/session'
import { photosForScan } from '../../lib/staffPhoto'
import { bandOf, DEFAULT_CATS, type Band } from '../../lib/cards'

const { t, te, locale } = useI18n()
const route = useRoute()
const id = computed(() => String(route.params.id))
const me = computed(() => profile.value?.uid ?? '')
const n = (v: number) => num(v, locale.value)
const rankName = (r?: string) => (r && te('rank.' + r) ? t('rank.' + r) : r ?? '')
const roleName = (r: string) => (te('mt.roles.' + r) ? t('mt.roles.' + r) : r)

// ---- Data, all from the offline cache when there is no internet.
const roster = ref<Roster | null | undefined>(undefined) // undefined = loading, null = not allowed / missing
const records = ref<Attendance[]>([])
const pending = ref(0)
const day = ref(dayOf(Date.now()))
const dayTimer = setInterval(() => (day.value = dayOf(Date.now())), 60000)
let stops: (() => void)[] = []
watch([id, me, day], ([bid, uid, d]) => {
  stops.forEach((f) => f())
  stops = []
  if (!uid) return
  stops.push(
    onSnapshot(doc(db, 'rosters', bid), (s) => (roster.value = s.exists() ? (s.data() as Roster) : null), () => (roster.value = null)),
    onSnapshot(query(collection(db, 'attendance'), where('bookingId', '==', bid), where('day', '==', d)), { includeMetadataChanges: true }, (s) => {
      records.value = s.docs.map((x) => ({ id: x.id, ...(x.data() as Omit<Attendance, 'id'>) }))
      pending.value = s.docs.filter((x) => x.metadata.hasPendingWrites).length
    }, () => (records.value = [])),
  )
}, { immediate: true })

// ---- Photos of the staff on the list: users/{uid}.photoUrl, shown from a copy on the phone when there is one.
const photoUrls = ref(new Map<string, string>())
const photoOf = ref(new Map<string, string>())
let stopUsers: (() => void) | null = null
watch(() => (roster.value?.people.length ?? 0) > 0, (has) => {
  if (!has || stopUsers) return
  stopUsers = onSnapshot(collection(db, 'users'), (s) => {
    const m = new Map<string, string>()
    for (const d of s.docs) {
      const u = d.get('photoUrl')
      if (typeof u === 'string' && u) m.set(d.id, u)
    }
    photoUrls.value = m
  }, () => {})
}, { immediate: true })
let photoKey = ''
let made: string[] = []
watch([roster, photoUrls], async () => {
  const list = (roster.value?.people ?? []).filter((p) => photoUrls.value.has(p.uid)).map((p) => ({ uid: p.uid, url: photoUrls.value.get(p.uid)! }))
  const key = list.map((x) => x.uid + ' ' + x.url).join('|')
  if (key === photoKey) return
  photoKey = key
  const mine: string[] = []
  const got = await photosForScan(list, mine)
  if (key !== photoKey) return mine.forEach((u) => URL.revokeObjectURL(u))
  photoOf.value = got
  made.forEach((u) => URL.revokeObjectURL(u))
  made = mine
})

const online = ref(navigator.onLine)
const setOnline = () => (online.value = navigator.onLine)
onMounted(() => {
  window.addEventListener('online', setOnline)
  window.addEventListener('offline', setOnline)
})

const allowed = computed(() => !!roster.value && roster.value.scanners.includes(me.value))
const slot = computed(() => (roster.value ? slotOn(roster.value.slots, day.value) : null))
const ready = computed(() => allowed.value && roster.value!.status === 'approved' && !!slot.value)
const present = computed(() => new Map(records.value.map((a) => [a.uid, a])))
// Everyone expected, plus anyone added at the door.
const total = computed(() => {
  const r = roster.value
  if (!r) return 0
  const known = new Set([...r.people.map((p) => p.uid), ...r.guests.map((g) => g.id)])
  return known.size + records.value.filter((a) => !known.has(a.uid)).length
})
// A card list made on its own goes back to its list page, not to a meeting.
const home = computed(() => (roster.value?.kind === 'cardSet' ? `/cards/${id.value}` : `/meetings/${id.value}?tab=att`))
const lateOf = (at: number) => !roster.value?.noLate && isLate(at, slot.value!)
const lateCount = computed(() => records.value.filter((a) => a.late).length)
const heading = computed(() => {
  const r = roster.value
  if (!r || !slot.value) return r?.title ?? t('bk.secretMeeting')
  return [r.title ?? t('bk.secretMeeting'), r.noLate ? '' : hmOf(slot.value.start), r.roomName].filter(Boolean).join(' · ')
})
const meetingDays = computed(() => (roster.value?.slots ?? []).map((x) => dayLabel(dayOf(x.start), locale.value, false)).join(', '))
const lateBy = (at: number) => (slot.value ? Math.max(0, Math.round((at - slot.value.start) / 60000)) : 0)

// ---- Saving a check-in. Not awaited: offline, the promise only settles once the phone is back online.
const failed = ref<string[]>([])
function mark(p: { uid: string; name: string; rank: string; dept: string | null; role: string }, method: Attendance['method'], invited: boolean) {
  const now = Date.now()
  const rec = { bookingId: id.value, day: day.value, uid: p.uid, name: p.name, rank: p.rank, dept: p.dept ?? null, role: p.role, at: now, late: lateOf(now), method, by: me.value, invited }
  setDoc(doc(db, 'attendance', attendanceId(id.value, day.value, p.uid)), rec).catch(() => failed.value.push(p.name))
  return rec
}

// ---- Result card.
type Tone = 'ok' | 'late' | 'bad'
const result = ref<{ tone: Tone; ini: string; photo?: string; name: string; sub: string; role: string; status: string; band?: { km: string; bg: string; fg: string } } | null>(null)
// The person's category from their card (chair, guest of honour…), so the host can lead them to their seat.
// A card list's guest carries their band (the list's own names and colours); otherwise a built-in category.
function bandFor(guestId: string): Band | undefined {
  const g = roster.value?.guests.find((x) => x.id === guestId)
  if (g?.band) return g.band
  return g?.category && DEFAULT_CATS.some((c) => c.key === g.category) ? bandOf(DEFAULT_CATS, g.category) : undefined
}
const buzz = (ms: number | number[]) => navigator.vibrate?.(ms)
function showPerson(p: RosterPerson | { name: string; rank: string; role: string }, tone: Tone, status: string, guest = false) {
  const set = roster.value?.kind === 'cardSet'
  const photo = !guest && 'uid' in p ? photoOf.value.get(p.uid) : undefined
  result.value = { tone, ini: initials(p.name), photo, name: p.name, sub: set ? p.rank : guest ? t('mt.scan.guest') : rankName(p.rank), role: set ? '' : t('mt.scan.role', { r: roleName(p.role) }), status }
}
function onText(text: string) {
  if (!ready.value || !roster.value) return
  const v = judge(text, id.value, roster.value, present.value, Date.now())
  if (v.kind === 'ok' || v.kind === 'late') {
    const rec = mark(v.person, 'qr', true)
    showPerson(v.person, v.kind, v.kind === 'ok' ? t('mt.scan.ok', { hm: hmOf(rec.at) }) : t('mt.scan.late2', { hm: hmOf(rec.at), min: n(lateBy(rec.at)) }), v.guest)
    if (result.value && v.guest) result.value.band = bandFor(v.person.uid)
    buzz(80)
  } else if (v.kind === 'dup') {
    result.value = { tone: 'bad', ini: initials(v.person.name), photo: v.guest ? undefined : photoOf.value.get(v.person.uid), name: v.person.name, sub: v.guest ? t('mt.scan.guest') : rankName(v.person.rank), role: t('mt.scan.dup', { hm: hmOf(v.prev.at) }), status: t('mt.scan.dupS') }
    buzz([60, 60, 60])
  } else {
    const k = v.kind === 'not-today' ? 'notToday' : v.kind
    result.value = { tone: 'bad', ini: '!', name: t('mt.scan.' + k), sub: '', role: '', status: t('mt.scan.refused') }
    buzz([60, 60, 60])
  }
}
if (import.meta.env.DEV) (window as unknown as { __scan?: (s: string) => void }).__scan = onText

// ---- Camera. jsQR reads frames from the back camera; the same code is ignored for 3 seconds.
const video = ref<HTMLVideoElement | null>(null)
const camOn = ref(false)
const camErr = ref(false)
let stream: MediaStream | null = null
let raf = 0
let lastFrame = 0
let lastText = ''
let lastAt = 0
const canvas = document.createElement('canvas')
const ctx = canvas.getContext('2d', { willReadFrequently: true })
async function startCam() {
  camErr.value = false
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
    if (!video.value) return stopCam()
    video.value.srcObject = stream
    await video.value.play()
    camOn.value = true
    raf = requestAnimationFrame(tick)
  } catch {
    camErr.value = true
    stopCam()
  }
}
function stopCam() {
  cancelAnimationFrame(raf)
  stream?.getTracks().forEach((x) => x.stop())
  stream = null
  camOn.value = false
}
function tick(now: number) {
  raf = requestAnimationFrame(tick)
  const v = video.value
  if (!v || !ctx || v.readyState < 2 || now - lastFrame < 150) return
  lastFrame = now
  const w = Math.min(640, v.videoWidth)
  const h = Math.round((v.videoHeight * w) / v.videoWidth)
  canvas.width = w
  canvas.height = h
  ctx.drawImage(v, 0, 0, w, h)
  const code = jsQR(ctx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' })
  if (!code?.data) return
  const at = Date.now()
  if (code.data === lastText && at - lastAt < 3000) return
  lastText = code.data
  lastAt = at
  onText(code.data)
}
watch(ready, (ok) => {
  if (ok && !camOn.value && !camErr.value) void startCam()
  if (!ok) stopCam()
})
onUnmounted(() => {
  stopCam()
  stops.forEach((f) => f())
  stopUsers?.()
  photoKey = 'gone'
  made.forEach((u) => URL.revokeObjectURL(u))
  clearInterval(dayTimer)
  window.removeEventListener('online', setOnline)
  window.removeEventListener('offline', setOnline)
})

// ---- By hand: someone on the list forgot their phone or card. Someone not on the list is added to it first by the
// organisers (the meeting's invitations, or the card list), then checked in here like everyone else.
const panel = ref<'' | 'hand'>('')
const q = ref('')
const findEl = ref<HTMLInputElement | null>(null)
const open = (p: 'hand') => {
  panel.value = panel.value === p ? '' : p
  q.value = ''
  if (panel.value) void nextTick(() => findEl.value?.focus())
}
const hits = computed(() => {
  const s = q.value.trim().toLowerCase()
  const r = roster.value
  if (!r) return []
  const has = (name: string) => !s || name.toLowerCase().includes(s)
  {
    const people = r.people.filter((p) => !present.value.has(p.uid) && has(p.name)).map((p) => ({ key: p.uid, name: p.name, sub: `${rankName(p.rank)} · ${roleName(p.role)}`, guest: false, p }))
    const guests = r.guests.filter((g) => !present.value.has(g.id) && has(g.name)).map((g) => ({ key: g.id, name: g.name, sub: [g.org, r.kind === 'cardSet' ? bandFor(g.id)?.km : t('mt.scan.guest')].filter(Boolean).join(' · '), guest: true, cat: g.category, p: { uid: g.id, name: g.name, rank: g.org, dept: null, role: 'member' } }))
    return [...people, ...guests].slice(0, 30)
  }
})
function pickHit(h: (typeof hits.value)[number]) {
  const rec = mark(h.p, 'hand', true)
  const status = rec.late ? t('mt.scan.late2', { hm: hmOf(rec.at), min: n(lateBy(rec.at)) }) : t('mt.scan.ok', { hm: hmOf(rec.at) })
  if (h.guest) {
    showPerson({ name: h.name, rank: roster.value?.kind === 'cardSet' ? h.p.rank : '', role: 'member' }, rec.late ? 'late' : 'ok', status, true)
    if (result.value) result.value.band = bandFor(h.key)
  }
  else showPerson(h.p, rec.late ? 'late' : 'ok', status)
  panel.value = ''
  q.value = ''
}
</script>

<template>
  <div class="scan">
    <header class="top">
      <RouterLink :to="home" class="back" :aria-label="t('mt.back')">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
      </RouterLink>
      <div class="grow">
        <p class="kicker">{{ t('mt.scan.h') }} · {{ t('mt.scan.taker', { name: profile?.name ?? '' }) }}</p>
        <h1 class="title">{{ heading }}</h1>
      </div>
    </header>

    <p v-if="roster === undefined" class="msg">{{ t('mt.scan.loading') }}</p>
    <p v-else-if="!allowed" class="msg">{{ t('mt.scan.notScanner') }}</p>
    <p v-else-if="roster!.status !== 'approved'" class="msg">{{ t('mt.att.notApproved') }}</p>
    <p v-else-if="!slot" class="msg">{{ t('mt.scan.closed', { day: meetingDays }) }}</p>

    <template v-else>
      <div class="chips" role="status">
        <span class="sc">{{ t('mt.scan.present', { n: n(records.length), total: n(total) }) }}</span>
        <span class="sc sc-late">{{ t('mt.scan.late', { n: n(lateCount) }) }}</span>
        <span v-if="!online" class="sc sc-off">{{ t('mt.scan.offline', { n: n(pending) }) }}</span>
        <span v-else-if="pending" class="sc sc-off">{{ t('mt.scan.syncing', { n: n(pending) }) }}</span>
        <span v-else class="sc">{{ t('mt.scan.synced') }}</span>
      </div>

      <div class="frame">
        <video ref="video" class="cam" :class="{ on: camOn }" playsinline muted aria-hidden="true" />
        <span class="cn tl" /><span class="cn tr" /><span class="cn bl" /><span class="cn br" />
        <span v-if="camOn" class="laser" />
        <button v-if="!camOn" type="button" class="start" @click="startCam">{{ t('mt.scan.start') }}</button>
      </div>
      <p class="hint">{{ camErr ? t('mt.scan.camErr') : t('mt.scan.aim') }}</p>

      <section v-if="result" class="res" :class="'res-' + result.tone" role="status" aria-live="assertive">
        <span class="ph" :class="{ pic: result.photo }"><img v-if="result.photo" :src="result.photo" alt="" /><template v-else>{{ result.ini }}</template></span>
        <span class="rt">
          <span v-if="result.band" class="band" :style="{ background: result.band.bg, color: result.band.fg }">{{ result.band.km }}</span>
          <span class="rn">{{ result.name }}</span>
          <span v-if="result.sub" class="rs">{{ result.sub }}</span>
          <span v-if="result.role" class="rs">{{ result.role }}</span>
          <span class="rc">{{ result.status }}</span>
        </span>
      </section>
      <p v-for="(f, fi) in failed" :key="fi" class="banner banner-err" role="alert">{{ t('mt.scan.fail', { name: f }) }}</p>

      <div class="two">
        <button type="button" class="dk" :aria-expanded="panel === 'hand'" @click="open('hand')">{{ t('mt.scan.hand') }}</button>
      </div>
      <section v-if="panel" class="find">
        <input ref="findEl" v-model="q" class="input" type="search" :placeholder="t('mt.scan.search')" :aria-label="t('mt.scan.search')" autocomplete="off" />
        <p v-if="panel === 'hand' && !hits.length && !q" class="note">{{ t('mt.scan.everyone') }}</p>
        <p v-else-if="!hits.length && q" class="note">{{ t('mt.scan.noMatch') }}</p>
        <button v-for="h in hits" :key="h.key" type="button" class="hit" @click="pickHit(h)">
          <span class="av" :class="{ guest: h.guest }" aria-hidden="true"><img v-if="!h.guest && photoOf.get(h.key)" :src="photoOf.get(h.key)" alt="" /><template v-else>{{ initials(h.name) }}</template></span>
          <span class="hw"><span class="hn">{{ h.name }}</span><span class="hs">{{ h.sub }}</span></span>
        </button>
      </section>

      <RouterLink :to="home" class="full">{{ t(roster?.kind === 'cardSet' ? 'mt.cards.list.scanFull' : 'mt.scan.full') }}</RouterLink>
    </template>
  </div>
</template>

<style scoped>
.scan { margin: -8px; min-height: calc(100dvh - 48px); box-sizing: border-box; background: #0E1116; color: #FFFFFF; padding: 20px; border-radius: 20px; display: flex; flex-direction: column; gap: 14px; max-width: 560px; width: 100%; align-self: center; }
.top { display: flex; align-items: center; gap: 12px; }
.back { width: 44px; height: 44px; flex: none; border-radius: 12px; background: rgba(255, 255, 255, 0.1); display: flex; align-items: center; justify-content: center; }
.grow { flex: 1; min-width: 0; }
.kicker { margin: 0; font-size: 12.5px; color: #AEB5BE; }
.title { margin: 0; font-size: 16px; font-weight: 700; line-height: 1.55; }
.msg { margin: 40px 0; text-align: center; color: #DDE1E6; font-size: 15px; line-height: 1.7; }
.chips { display: flex; gap: 8px; flex-wrap: wrap; }
.sc { display: inline-flex; align-items: center; min-height: 28px; padding: 0 12px; border-radius: 999px; font-size: 12.5px; font-weight: 600; background: rgba(255, 255, 255, 0.12); }
.sc-late { background: rgba(166, 80, 21, 0.35); color: #FFD9BF; }
.sc-off { background: rgba(0, 119, 182, 0.35); color: #CDEBFA; }
.frame { position: relative; align-self: center; width: min(280px, 78vw); aspect-ratio: 1; border-radius: 24px; overflow: hidden; background: radial-gradient(circle at 50% 45%, #2A303A, #161A20); }
.cam { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0; }
.cam.on { opacity: 1; }
.cn { position: absolute; width: 34px; height: 34px; border-color: #FFFFFF; border-style: solid; }
.tl { top: 18px; left: 18px; border-width: 4px 0 0 4px; border-radius: 10px 0 0 0; }
.tr { top: 18px; right: 18px; border-width: 4px 4px 0 0; border-radius: 0 10px 0 0; }
.bl { bottom: 18px; left: 18px; border-width: 0 0 4px 4px; border-radius: 0 0 0 10px; }
.br { bottom: 18px; right: 18px; border-width: 0 4px 4px 0; border-radius: 0 0 10px 0; }
.laser { position: absolute; left: 40px; right: 40px; top: 50%; height: 2px; background: #6E6EF0; box-shadow: 0 0 12px #6E6EF0; animation: sweep 2.2s ease-in-out infinite alternate; }
@keyframes sweep { from { top: 22%; } to { top: 78%; } }
@media (prefers-reduced-motion: reduce) { .laser { animation: none; } }
.start { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); min-height: 48px; padding: 0 18px; border: 0; border-radius: 14px; background: var(--surface); color: var(--ink); font: inherit; font-size: 14.5px; font-weight: 600; }
.hint { margin: 0; text-align: center; font-size: 13px; color: #AEB5BE; }
.res { border-radius: 18px; color: var(--ink); padding: 14px; display: flex; gap: 12px; align-items: center; }
.res-ok { background: #EAF3E5; --fg: #2F5E1D; --line: #B9D6AC; }
.res-late { background: #FBEEE3; --fg: #8F4510; --line: #EBC7A6; }
.res-bad { background: #FDE8E8; --fg: #A3121A; --line: #F2C4C6; }
.ph { width: 64px; height: 78px; flex: none; border-radius: 10px; overflow: hidden; background: var(--surface); border: 1px solid var(--line); color: var(--fg); font-size: 20px; font-weight: 700; display: flex; align-items: center; justify-content: center; }
/* A photo is shown larger, so the face can be checked. */
.ph.pic { width: 104px; height: 130px; border-width: 2px; }
.ph img { width: 100%; height: 100%; object-fit: cover; object-position: center 30%; }
.rt { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
.rn { font-size: 16px; font-weight: 700; }
.band { align-self: flex-start; padding: 2px 10px; border-radius: 6px; font-size: 13px; font-weight: 700; margin-bottom: 2px; }
.rs { font-size: 12.5px; color: var(--ink-2); }
.rc { align-self: flex-start; margin-top: 4px; display: inline-flex; align-items: center; min-height: 26px; padding: 0 10px; border-radius: 999px; background: var(--surface); color: var(--fg); font-size: 12.5px; font-weight: 600; }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.dk { min-height: 50px; border: 0; border-radius: 14px; background: rgba(255, 255, 255, 0.12); color: #FFFFFF; font: inherit; font-size: 13.5px; font-weight: 600; }
.dk[aria-expanded='true'] { background: rgba(255, 255, 255, 0.24); }
.find { display: flex; flex-direction: column; gap: 6px; background: var(--surface); color: var(--ink); border-radius: 16px; padding: 12px; max-height: 50dvh; overflow: auto; }
.find .note { margin: 4px 2px; }
.hit { display: flex; align-items: center; gap: 10px; min-height: 52px; padding: 6px 4px; border: 0; border-top: 1px solid var(--line-soft); background: none; text-align: left; font: inherit; color: inherit; }
.av { width: 36px; height: 36px; border-radius: 50%; overflow: hidden; background: var(--accent-soft); color: var(--accent-dark); font-size: 13px; font-weight: 700; display: grid; place-items: center; flex: none; }
.av.guest { background: #FBEEE3; color: #8F4510; }
.av img { width: 100%; height: 100%; object-fit: cover; object-position: center 25%; }
.hw { display: flex; flex-direction: column; min-width: 0; }
.hn { font-size: 14.5px; font-weight: 600; }
.hs { font-size: 12.5px; color: var(--muted); }
.full { min-height: 48px; border-radius: 14px; background: var(--surface); color: var(--ink); text-decoration: none; font-size: 14.5px; font-weight: 600; display: flex; align-items: center; justify-content: center; }
</style>
