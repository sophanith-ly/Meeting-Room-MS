<script setup lang="ts">
// One attendee card list (issue #35): who gets a card (name, position, category), then printing.
// /cards/new: a list on its own, before any meeting exists. /cards/{bookingId}?meeting=1: the meeting's list, made from
// its attendance roster the first time, so the QR codes are the meeting's attendance codes (same as on phones).
// Cards are portrait (54 × 86 mm, 9 per A4; 75 × 110 mm, 4 per A4) and always in Khmer. Template: the list's own,
// else the NIS default (Admins), else the built-in design. Labels: 24 QR stickers per page.
import QRCode from 'qrcode'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'
import { qrText } from '../../lib/attendance'
import { nameKey, allShown, bandOf, INKS, cardPng, fileBase, QUALITY, type Quality, cleanShow, loadTemplateImage, SHOW_KEYS, type Show, DEFAULT_CATS, MAX_CATS, mergeRoster, newCatKey, newCode, PER_PAGE, pagesFor, parsePasted, pxOf, qrFileName, qrPng, rowsToPeople, SIZES, sortPeople, type Cat, type CardSize, type SetPerson, type SheetKind } from '../../lib/cards'
import { datesLine, daysOf, deleteList, listFromRoster, loadList, loadRoster, MAX_DAYS, meetingPeople, newListId, newPersonKey, saveList, setGuestId } from '../../lib/cardSets'
import { readCsv, readXlsx, writeXlsx, zipFiles } from '../../lib/sheetFiles'
import { collection, onSnapshot, query, where } from 'firebase/firestore'
import { db } from '../../lib/firebase'
import { hmOf } from '../../lib/booking'
import { followTitle } from '../../lib/gender'
import { defaultTemplatePath, downloadGuide, dropTemplate, meetingTemplatePath, saveTemplate, templateUrl } from '../../lib/cardTemplates'
import { num } from '../../lib/holidays'
import { km } from '../../lib/letter'
import { downloadAttendanceReport } from '../../lib/attendanceReport'
import BadgeCard from '../meetings/BadgeCard.vue'
import { usePrintCss } from '../../lib/printCss'

// 200 × 281 mm inside the margins: 3 × 3 small cards (162 × 258 mm) or 2 × 2 large ones (150 × 220 mm).
usePrintCss('@page { size: A4 portrait; margin: 8mm 5mm; } html, body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } .no-print, nav.side, nav.tabbar, .topbar, .offline { display: none !important; } .shell, .main { display: block !important; padding: 0 !important; margin: 0 !important; zoom: 1 !important; } html, body, .shell, .main, .wrap { background: #FFFFFF !important; }')

const { t, locale } = useI18n()
const n = (v: number) => num(v, locale.value)
const route = useRoute()
const router = useRouter()

// ---- The list ----
const state = ref<'loading' | 'ok' | 'none'>('loading')
const id = ref('')
const meeting = ref<string | null>(null) // the booking id, for a meeting's list
const saved = ref(false) // exists in Firestore
const title = ref('')
const place = ref('')
const date = ref('')
const endDate = ref('') // the last day, for an event over several days
const time = ref('')
const categories = ref<Cat[]>(DEFAULT_CATS.map((c) => ({ ...c })))
// The title may break over up to 4 lines (Enter), as the organiser wants it on the card.
const lineLimit = (e: KeyboardEvent) => { if (title.value.split('\n').length >= 4) e.preventDefault() }
// ---- Tabs (?tab=…), like Rooms & settings. A new list opens on its details; a saved one on its attendees.
const tabs = computed(() => (meeting.value ? ['info', 'people', 'cats', 'design'] : ['info', 'people', 'cats', 'att', 'design']) as string[])
const tab = computed(() => (tabs.value.includes(String(route.query.tab)) ? String(route.query.tab) : saved.value ? 'people' : 'info'))
const pick = (k: string) => { askDelete.value = false; if (msg.value?.kind === 'ok') msg.value = null; return router.replace({ query: { ...route.query, tab: k } }) }
const show = ref<Show>(allShown()) // what prints on the cards besides the name and the QR
const ink = ref('') // the cards' text colour, "" for the standard black and greys
const TITLE_MAX = 150
const people = ref<SetPerson[]>([])
// Unsaved changes: what is on screen differs from what was last loaded or saved.
const snap = ref('')
const current = computed(() => JSON.stringify([title.value, place.value, date.value, endDate.value, time.value, categories.value, show.value, ink.value, people.value]))
const dirty = computed(() => state.value === 'ok' && current.value !== snap.value)
const busy = ref<string | null>(null)
const msg = ref<{ kind: 'ok' | 'bad'; text: string } | null>(null)
const picked = ref(new Set<string>()) // who gets printed; everyone, until unticked

async function load() {
  state.value = 'loading'
  msg.value = null
  const param = String(route.params.id)
  if (param === 'new') {
    meta(newListId(), null, false)
    set({ title: '', place: '', date: '', time: '', people: [] })
    state.value = 'ok'
    return
  }
  const list = await loadList(param)
  if (list) {
    meta(param, list.bookingId, true)
    set(list)
    state.value = 'ok'
    return
  }
  if (route.query.meeting) {
    const r = await loadRoster(param)
    if (r) {
      meta(param, param, false)
      set(listFromRoster(r))
      snap.value = '' // not saved yet
      state.value = 'ok'
      return
    }
  }
  state.value = 'none'
}
function meta(listId: string, bookingId: string | null, exists: boolean) {
  id.value = listId
  meeting.value = bookingId
  saved.value = exists
}
function set(s: { title: string; place: string; date: string; endDate?: string; time: string; categories?: Cat[]; show?: Show; ink?: string; people: SetPerson[] }) {
  show.value = cleanShow(s.show)
  ink.value = s.ink ?? ''
  title.value = s.title
  place.value = s.place
  date.value = s.date
  endDate.value = s.endDate ?? ''
  time.value = s.time
  categories.value = (s.categories?.length ? s.categories : DEFAULT_CATS).map((c) => ({ ...c }))
  people.value = s.people.map((p) => ({ ...p }))
  picked.value = new Set(people.value.map((p) => p.key))
  snap.value = current.value
}
watch(() => route.params.id, (v, old) => { if (v !== old && !(old === 'new' && v === id.value)) void load() }, { immediate: true })

// ---- Attendance of a list made on its own: its cards are scanned on its day (the roster comes from saveCardSet).
const arrivedAll = ref(new Map<string, { at: number; late: boolean }>()) // "day|guest id" → first check-in, every day
let stopAtt: (() => void) | null = null
const scannable = computed(() => saved.value && !meeting.value && !!date.value)
const days = computed(() => daysOf(date.value, endDate.value))
const today = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10)
const attDay = ref('')
watch(days, (d) => { if (!d.includes(attDay.value)) attDay.value = d.includes(today()) ? today() : d[0] ?? '' }, { immediate: true })
const dayName = (d: string) => datesLine(d)
watch([id, scannable], ([listId, ok]) => {
  stopAtt?.()
  stopAtt = null
  arrivedAll.value = new Map()
  if (!ok) return
  stopAtt = onSnapshot(query(collection(db, 'attendance'), where('bookingId', '==', listId)), (s) => {
    const m = new Map<string, { at: number; late: boolean }>()
    for (const d of s.docs) {
      const a = d.data() as { uid: string; day: string; at: number; late: boolean }
      const k = a.day + '|' + a.uid
      if (!m.has(k) || a.at < m.get(k)!.at) m.set(k, { at: a.at, late: !!a.late })
    }
    arrivedAll.value = m
  }, () => (arrivedAll.value = new Map()))
}, { immediate: true })
onBeforeUnmount(() => stopAtt?.())
const seen = (p: SetPerson, day: string) => arrivedAll.value.get(day + '|' + setGuestId(p.key))
const arrivedAt = (p: SetPerson) => seen(p, attDay.value)?.at
// The attendance grid: one row per person, one column per day (arrival time, late, or not yet).
const dayCount = (d: string) => people.value.filter((p) => seen(p, d)).length
const daysCame = (p: SetPerson) => days.value.filter((d) => seen(p, d)).length
const dayShort = (d: string) => `${km(d.slice(8, 10))}/${km(d.slice(5, 7))}`

// ---- Categories of this list (their own tab): rename, recolour, add (up to MAX_CATS), remove one nobody is in.
const band = (key: string) => bandOf(categories.value, key)
const fallbackCat = computed(() => (categories.value.some((c) => c.key === 'participant') ? 'participant' : categories.value[0]?.key ?? 'participant'))
const inUse = (key: string) => people.value.some((p) => p.category === key)
function addCat() {
  if (categories.value.length >= MAX_CATS) return
  categories.value.push({ key: newCatKey(), km: '', bg: '#0077B6' })
}
function removeCat(key: string) {
  if (inUse(key) || categories.value.length <= 1) return
  categories.value = categories.value.filter((c) => c.key !== key)
}
const resetCats = () => {
  const keep = categories.value.filter((c) => !DEFAULT_CATS.some((d) => d.key === c.key) && inUse(c.key))
  categories.value = [...DEFAULT_CATS.map((c) => ({ ...c })), ...keep]
}
const catsOk = computed(() => categories.value.every((c) => c.km.trim()))

// Rows show the person; "Edit" opens one row's fields (a new person opens in edit). Changes count once saved.
const editing = ref<string | null>(null)
function addPerson() {
  const p: SetPerson = { key: newPersonKey(), name: '', position: '', category: fallbackCat.value, code: newCode() }
  people.value.push(p)
  picked.value = new Set([...picked.value, p.key])
  editing.value = p.key
}
// Delete asks in the row itself ("Delete?" with Yes / No), not in a browser dialog.
const asking = ref<string | null>(null)
function removePerson(k: string) {
  people.value = people.value.filter((p) => p.key !== k)
  if (editing.value === k) editing.value = null
  asking.value = null
}
const allPicked = computed(() => people.value.length > 0 && people.value.every((p) => picked.value.has(p.key)))
const pasteOpen = ref(false)
const pasteText = ref('')
function addPasted() {
  addPeople(parsePasted(pasteText.value, newPersonKey, categories.value))
  pasteText.value = ''
  pasteOpen.value = false
}
function addPeople(list: SetPerson[]) {
  const ps = list.map((p) => ({ ...p, code: newCode() }))
  people.value.push(...ps)
  picked.value = new Set([...picked.value, ...ps.map((p) => p.key)])
  return ps.length
}
const sortNow = () => (people.value = sortPeople(people.value, categories.value))

// The gender follows the title typed in front of the name (លោក, លោកស្រី …) until someone picks one.
function setName(p: SetPerson, v: string) {
  const g = followTitle(p.name, v, p.gender)
  if (g || p.gender) p.gender = g
  p.name = v
}

// ---- From a file: Excel (.xlsx) or CSV, columns name, position, category (a number column and headings are skipped).
const importInput = ref<HTMLInputElement | null>(null)
async function onImport(e: Event) {
  const input = e.target as HTMLInputElement
  const f = input.files?.[0]
  input.value = ''
  if (!f) return
  msg.value = null
  try {
    const rows = /\.xlsx$/i.test(f.name) ? await readXlsx(await f.arrayBuffer()) : readCsv(await f.text())
    // Someone already on the list (same name) is updated, not added twice, so an exported list can be edited in
    // Excel and imported again.
    // Only the name is compared (see nameKey): the position and category come from the file.
    const byName = new Map(people.value.map((p) => [nameKey(p.name), p]))
    const fresh: SetPerson[] = []
    let updated = 0
    for (const p of rowsToPeople(rows, newPersonKey, categories.value)) {
      const old = byName.get(nameKey(p.name))
      if (old) { old.position = p.position; old.category = p.category; updated++ } else { fresh.push(p); byName.set(nameKey(p.name), p) }
    }
    const n = addPeople(fresh)
    msg.value = n || updated ? { kind: 'ok', text: t('mt.cards.list.imported2', { n: num(n, locale.value), u: num(updated, locale.value) }) } : { kind: 'bad', text: t('mt.cards.list.importEmpty') }
  } catch {
    msg.value = { kind: 'bad', text: t('mt.cards.list.importBad') }
  }
}
function saveBlob(b: Blob, name: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(b)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 4000)
}
// One Excel download, in the import's columns: the list as it is (or example rows when it is empty), with this
// list's category names in a column on the side, to copy from. Edit it and import it again.
function downloadExcel() {
  const cat = (i: number) => categories.value[Math.min(i, categories.value.length - 1)]?.km ?? ''
  const body = people.value.length
    ? people.value.map((p, i) => [String(i + 1), p.name, p.position, band(p.category).km])
    : [['1', 'ឯកឧត្តម ហង្ស ច័ន្ទរតនា', 'អគ្គនាយក', cat(0)], ['2', 'Ms Sarah Johnson', 'UNFPA Representative', cat(1)], ['3', 'លោក សុខ វិសាល', 'មន្ត្រី', cat(categories.value.length - 1)]]
  const rows = [['ល.រ', 'ឈ្មោះ', 'មុខតំណែង', 'ប្រភេទ', '', 'ប្រភេទដែលមាន'], ...body]
  categories.value.forEach((c, i) => { (rows[i + 1] ??= ['', '', '', '']); rows[i + 1][4] = ''; rows[i + 1][5] = c.km })
  const name = people.value.length ? fileBase('បញ្ជីអ្នកចូលរួម', title.value, date.value) : 'គំរូ-បញ្ជីអ្នកចូលរួម'
  saveBlob(writeXlsx(rows, 'អ្នកចូលរួម', [8, 36, 30, 22, 4, 24]), name + '.xlsx')
}
// The attendance report (Excel), every day; read fresh, so it is complete after the event too.
const reporting = ref(false)
async function report() {
  reporting.value = true
  try { if (!(await downloadAttendanceReport(id.value, () => ''))) msg.value = { kind: 'bad', text: t('mt.cards.list.err.unknown') } } finally { reporting.value = false }
}

async function refreshFromMeeting() {
  if (!meeting.value) return
  busy.value = 'refresh'
  const r = await loadRoster(meeting.value)
  busy.value = null
  if (!r) { msg.value = { kind: 'bad', text: t('mt.cards.list.err.unknown') }; return }
  const m = mergeRoster(people.value, meetingPeople(r))
  for (const p of m.people) if (!people.value.some((x) => x.key === p.key)) picked.value.add(p.key)
  people.value = m.people
  msg.value = { kind: 'ok', text: t('mt.cards.list.refreshed', { a: n(m.added), r: n(m.removed) }) }
}

async function save() {
  // A problem opens the tab where it can be fixed.
  const bad = (k: string, where: string) => { msg.value = { kind: 'bad', text: t('mt.cards.list.err.' + k) }; void pick(where); return false }
  if (!title.value.trim()) return bad('title-required', 'info')
  if (people.value.some((p) => !p.name.trim())) return bad('name-required', 'people')
  if (!catsOk.value) return bad('cat-name', 'cats')
  if (endDate.value && (!date.value || endDate.value < date.value)) return bad('end-bad', 'info')
  if (endDate.value && daysOf(date.value, endDate.value).length > MAX_DAYS) return bad('too-long', 'info')
  busy.value = 'save'
  msg.value = null
  try {
    if (endDate.value === date.value) endDate.value = ''
    const r = await saveList(id.value, meeting.value, { title: title.value, place: place.value, date: date.value, endDate: endDate.value, time: time.value, categories: categories.value, show: show.value, ink: ink.value, people: people.value })
    const codes = new Map(r.people.map((p) => [p.key, p.code]))
    people.value = people.value.filter((p) => codes.has(p.key)).map((p) => ({ ...p, code: codes.get(p.key)! }))
    saved.value = true
    snap.value = current.value
    msg.value = { kind: 'ok', text: t('mt.cards.list.saved') }
    if (route.params.id !== r.id) await router.replace(`/cards/${r.id}`)
    void loadTemplates()
    return true
  } catch (e) {
    const reason = (e as { reason?: string }).reason ?? 'unknown'
    msg.value = { kind: 'bad', text: t('mt.cards.list.err.' + reason, t('mt.cards.list.err.unknown')) }
    return false
  } finally {
    busy.value = null
  }
}
const askDelete = ref(false) // the list's delete asks on the page: "Delete this list?" with Yes / Cancel
async function remove() {
  askDelete.value = false
  busy.value = 'delete'
  try {
    if (saved.value) await deleteList(id.value)
    snap.value = current.value
    await router.push('/cards')
  } catch {
    msg.value = { kind: 'bad', text: t('mt.cards.list.err.unknown') }
  } finally {
    busy.value = null
  }
}
onBeforeRouteLeave(() => (dirty.value && people.value.length ? window.confirm(t('mt.cards.list.leave')) : true))
const beforeUnload = (e: BeforeUnloadEvent) => { if (dirty.value) e.preventDefault() }
window.addEventListener('beforeunload', beforeUnload)
onBeforeUnmount(() => window.removeEventListener('beforeunload', beforeUnload))

// ---- Printing ----
const toggle = (k: string) => { const s = new Set(picked.value); if (s.has(k)) s.delete(k); else s.add(k); picked.value = s }
const setAll = (on: boolean) => (picked.value = new Set(on ? people.value.map((p) => p.key) : []))
const chosen = computed(() => people.value.filter((p) => picked.value.has(p.key) && p.name.trim()))

const mode = ref<'cards' | 'labels'>('cards')
const size = ref<CardSize>('small')
const kind = computed<SheetKind>(() => (mode.value === 'labels' ? 'labels' : size.value))
const pages = computed(() => pagesFor(chosen.value.length, kind.value))
const sheets = computed(() => {
  const per = PER_PAGE[kind.value]
  return Array.from({ length: pages.value }, (_, i) => chosen.value.slice(i * per, (i + 1) * per))
})
const dims = computed(() => SIZES[size.value])
const sheetStyle = computed(() => (mode.value === 'labels' ? {} : { gridTemplateColumns: `repeat(${dims.value.cols}, ${dims.value.w}mm)`, gridAutoRows: `${dims.value.h}mm` }))

const qr = ref<Record<string, string>>({})
watch([() => people.value.map((p) => p.code).join(','), id], async () => {
  const next: Record<string, string> = {}
  for (const p of people.value) {
    if (!p.code) continue
    const k = id.value + ':' + p.code
    next[k] = qr.value[k] ?? (await QRCode.toDataURL(qrText(id.value, p.code), { errorCorrectionLevel: 'M', margin: 1, width: 480 }))
  }
  qr.value = next
}, { immediate: true })
const qrOf = (p: SetPerson) => qr.value[id.value + ':' + p.code]

const dateText = computed(() => datesLine(date.value, endDate.value))
const timeText = computed(() => km(time.value.trim()))

// Templates: the list's own, else the NIS default, else the built-in design. A new list on its own must be saved first.
const tpl = ref<Record<CardSize, string | null>>({ small: null, large: null })
const def = ref<Record<CardSize, string | null>>({ small: null, large: null })
const tplBusy = ref(false)
const tplErr = ref<string | null>(null)
const canTemplate = computed(() => saved.value || !!meeting.value)
async function loadTemplates() {
  for (const s of ['small', 'large'] as const) {
    tpl.value[s] = canTemplate.value ? await templateUrl(meetingTemplatePath(id.value, s)) : null
    def.value[s] = await templateUrl(defaultTemplatePath(s))
  }
}
watch([id, state], ([, st]) => { if (st === 'ok') void loadTemplates() })
const fileInput = ref<HTMLInputElement | null>(null)
async function tplRun(fn: () => Promise<unknown>) {
  tplBusy.value = true
  tplErr.value = null
  try { await fn() } catch (e) { tplErr.value = (e as Error).message || 'failed' } finally { tplBusy.value = false }
}
function onFile(e: Event) {
  const input = e.target as HTMLInputElement
  const f = input.files?.[0]
  input.value = ''
  if (f) void tplRun(async () => { await saveTemplate(meetingTemplatePath(id.value, size.value), f); tpl.value[size.value] = await templateUrl(meetingTemplatePath(id.value, size.value)) })
}
const removeTemplate = () => tplRun(async () => { await dropTemplate(meetingTemplatePath(id.value, size.value)); tpl.value[size.value] = null })
const own = computed(() => tpl.value[size.value])
const bg = computed(() => own.value ?? def.value[size.value])
// A light text colour needs a dark template: on the plain white card it would print as a blank card.
const inkLight = computed(() => {
  const m = /^#([0-9A-F]{2})([0-9A-F]{2})([0-9A-F]{2})$/i.exec(ink.value)
  if (!m) return false
  const [r, g, b] = m.slice(1).map((h) => parseInt(h, 16) / 255)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.7
})
const inkWarn = computed(() => inkLight.value && !bg.value)
const tplState = computed(() => (own.value ? 'using' : def.value[size.value] ? 'usingDefault' : 'none'))
const sample = computed(() => chosen.value[0] ?? people.value.find((p) => p.name) ?? { key: '', name: 'ឈ្មោះអ្នកចូលរួម', position: 'មុខតំណែង', category: 'vip', code: '' })
const sampleQr = computed(() => (sample.value.code ? qrOf(sample.value as SetPerson) : undefined))
const guide = () => downloadGuide(size.value, sampleQr.value ?? null)

// The print dialog must open inside the click (a browser blocks it after an await), so print first, then save.
function print() {
  window.print()
  if (dirty.value) void save()
}
// QR files: the QR alone, drawn fresh at the chosen quality; named "QR-03-name.png" by the person's number in the list.
const quality = ref<Quality>('std')
const numberOf = (p: SetPerson) => people.value.findIndex((x) => x.key === p.key) + 1
const nameOf = (kind: string, p: SetPerson) => kind + '-' + qrFileName(p.name, numberOf(p), people.value.length)
const qrAt = (p: SetPerson, px: number) => QRCode.toDataURL(qrText(id.value, p.code), { errorCorrectionLevel: 'M', margin: 1, width: px })
const pngOf = async (p: SetPerson) => qrPng(await qrAt(p, QUALITY[quality.value].qr), QUALITY[quality.value].qr)
async function download(p: SetPerson) {
  saveBlob(await pngOf(p), nameOf('QR', p))
}
// Every ticked card as a 300-dpi PNG (as printed, template included), numbered, in one ZIP.
const cardsZipping = ref(false)
async function downloadCards() {
  cardsZipping.value = true
  msg.value = null
  try {
    let bgImg: HTMLImageElement | null = null
    if (bg.value) {
      try { bgImg = await loadTemplateImage(bg.value) } catch { msg.value = { kind: 'bad', text: t('mt.cards.list.zipNoTpl') } }
    }
    const files = []
    for (const p of chosen.value) {
      if (!qrOf(p)) continue
      const q = QUALITY[quality.value]
      const b = await cardPng({ size: size.value, bg: bgImg, qr: await qrAt(p, Math.round((SIZES[size.value].qr / 25.4) * q.dpi)), p, band: band(p.category), title: title.value, date: dateText.value, time: timeText.value, room: place.value, show: show.value, dpi: q.dpi, ink: ink.value })
      files.push({ name: nameOf('កាត', p), data: new Uint8Array(await b.arrayBuffer()) })
    }
    const z = SIZES[size.value]
    saveBlob(zipFiles(files), `${fileBase('កាត', title.value, date.value)}-${z.w}x${z.h}mm-${QUALITY[quality.value].dpi}dpi.zip`)
  } finally {
    cardsZipping.value = false
  }
}
const zipping = ref(false)
async function downloadAll() {
  zipping.value = true
  try {
    const files = []
    for (const p of chosen.value) if (qrOf(p)) files.push({ name: nameOf('QR', p), data: new Uint8Array(await (await pngOf(p)).arrayBuffer()) })
    saveBlob(zipFiles(files), `${fileBase('QR', title.value, date.value)}-${QUALITY[quality.value].qr}px.zip`)
  } finally {
    zipping.value = false
  }
}
</script>

<template>
  <div class="wrap">
    <header class="top no-print">
      <RouterLink to="/cards" class="btn btn-ghost">‹ {{ t('mt.cards.list.back') }}</RouterLink>
      <h1 class="grow">{{ title || t('mt.cards.list.untitled') }}</h1>
      <RouterLink v-if="meeting" :to="`/meetings/${meeting}?tab=att`" class="btn btn-ghost">{{ t('mt.cards.list.openMeeting') }}</RouterLink>
    </header>
    <p v-if="state === 'loading'" class="no-print">{{ t('mt.cards.loading') }}</p>
    <p v-else-if="state === 'none'" class="banner banner-err no-print">{{ t('mt.cards.list.noAccess') }}</p>

    <template v-else>
      <!-- Tabs, like Rooms & settings: details, attendees, attendance (a list on its own), design and print. -->
      <div role="tablist" class="tabs no-print">
        <button v-for="k in tabs" :key="k" type="button" role="tab" :aria-selected="tab === k" @click="pick(k)">{{ k === 'people' ? t('mt.cards.list.tabs.people', { n: n(people.length) }) : t('mt.cards.list.tabs.' + k) }}</button>
      </div>

      <section v-show="tab === 'info'" class="card col panel no-print">
        <h2 class="h2">{{ t('mt.cards.list.tabs.info') }}</h2>
        <p v-if="meeting" class="note">{{ t('mt.cards.list.fromMeeting') }}</p>
        <div class="info">
          <div class="col info-main">
            <div class="fields">
              <label class="field wide"><span class="lab">{{ t('mt.cards.list.title') }}<small class="count" :class="{ near: title.length > TITLE_MAX - 20 }">{{ n(title.length) }} / {{ n(TITLE_MAX) }}</small></span><textarea v-model="title" class="input title-in" rows="4" :maxlength="TITLE_MAX" @keydown.enter="lineLimit"></textarea><small class="note">{{ t('mt.cards.list.titleNote') }}</small></label>
              <label class="field"><span>{{ t('mt.cards.list.date') }}</span><input v-model="date" type="date" class="input" /></label>
              <label class="field"><span>{{ t('mt.cards.list.endDate') }}</span><input v-model="endDate" type="date" class="input" :min="date" :disabled="!date" /></label>
              <label class="field"><span>{{ t('mt.cards.list.time') }}</span><input v-model="time" class="input" maxlength="40" placeholder="08:00–11:00" /></label>
              <label class="field wide"><span>{{ t('mt.cards.list.place') }}</span><input v-model="place" class="input" maxlength="120" /></label>
            </div>
            <p v-if="days.length > 1" class="note">{{ t('mt.cards.list.manyDays', { n: n(days.length) }) }}</p>
          </div>
          <!-- The card as it will print, changing as the details are typed. -->
          <figure class="sample">
            <BadgeCard :p="sample" :band="band(sample.category)" :qr="sampleQr" :size="size" :bg="bg" :title="title" :date="dateText" :time="timeText" :room="place" :show="show" :ink="ink" />
            <figcaption>{{ t('mt.cards.list.preview') }}</figcaption>
          </figure>
        </div>
      </section>

      <section v-show="tab === 'people'" class="card col panel no-print">
        <div class="bar">
          <h2 class="h2 grow">{{ t('mt.cards.list.people', { n: n(people.length) }) }}</h2>
          <button v-if="meeting" type="button" class="btn btn-ghost" :disabled="!!busy" @click="refreshFromMeeting">{{ t('mt.cards.list.refresh') }}</button>
          <button type="button" class="btn btn-ghost" @click="sortNow">{{ t('mt.cards.list.sort') }}</button>
          <button type="button" class="btn btn-ghost" @click="pasteOpen = !pasteOpen">{{ t('mt.cards.list.paste') }}</button>
          <input ref="importInput" type="file" accept=".xlsx,.csv,.txt,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv" class="sr-only" :aria-label="t('mt.cards.list.import')" @change="onImport" />
          <button type="button" class="btn btn-ghost" @click="importInput?.click()">{{ t('mt.cards.list.import') }}</button>
          <button type="button" class="btn btn-ghost" @click="downloadExcel">{{ people.length ? t('mt.cards.list.export') : t('mt.cards.list.excelTpl') }}</button>
          <button type="button" class="btn btn-ghost" @click="addPerson">{{ t('mt.cards.list.add') }}</button>
        </div>
        <div v-if="pasteOpen" class="col paste">
          <p class="note">{{ t('mt.cards.list.pasteNote', { bar: '|' }) }}</p>
          <textarea v-model="pasteText" class="input" rows="5" :placeholder="t('mt.cards.list.pasteEx', { bar: '|' })"></textarea>
          <div class="bar">
            <button type="button" class="btn btn-primary" :disabled="!pasteText.trim()" @click="addPasted">{{ t('mt.cards.list.pasteAdd') }}</button>
            <button type="button" class="btn btn-ghost" @click="downloadExcel">{{ t('mt.cards.list.excelTpl') }}</button>
          </div>
        </div>
        <p v-if="!people.length" class="note">{{ t('mt.cards.list.empty') }}</p>
        <div v-if="people.length" class="row head">
          <span class="no">{{ t('mt.cards.list.no') }}</span>
          <input type="checkbox" :checked="allPicked" :aria-label="t('mt.cards.list.pickAll')" @change="setAll(!allPicked)" />
          <span class="grow">{{ t('mt.cards.list.pickHead') }}</span>
        </div>
        <ul class="rows">
          <li v-for="(p, i) in people" :key="p.key" class="row" :class="{ editing: editing === p.key }">
            <span class="no">{{ n(i + 1) }}</span>
            <input type="checkbox" :checked="picked.has(p.key)" :title="t('mt.cards.list.pickHead')" :aria-label="t('mt.cards.list.printThis', { name: p.name || i + 1 })" @change="toggle(p.key)" />
            <template v-if="editing === p.key">
              <input :value="p.name" class="input nm" :placeholder="t('mt.cards.list.name')" :aria-label="t('mt.cards.list.name')" maxlength="120" @input="setName(p, ($event.target as HTMLInputElement).value)" />
              <input v-model="p.position" class="input pos" :placeholder="t('mt.cards.list.position')" :aria-label="t('mt.cards.list.position')" maxlength="120" />
              <select v-model="p.category" class="input cat" :aria-label="t('mt.cards.list.category')">
                <option v-for="c in categories" :key="c.key" :value="c.key">{{ c.km || '…' }}</option>
              </select>
              <select :value="p.gender ?? ''" class="input gsel" :aria-label="t('gender.label')" @change="p.gender = ($event.target as HTMLSelectElement).value"><option value="">{{ t('gender.label') }}</option><option value="m">{{ t('gender.m') }}</option><option value="f">{{ t('gender.f') }}</option></select>
              <button type="button" class="btn btn-primary sm" :disabled="!p.name.trim()" @click="editing = null">{{ t('mt.cards.list.done') }}</button>
            </template>
            <template v-else>
              <span class="who">
                <span class="wn">{{ p.name || '…' }}</span>
                <span v-if="p.position" class="wp">{{ p.position }}</span>
              </span>
              <span class="chip" :style="{ background: band(p.category).bg, color: band(p.category).fg }">{{ band(p.category).km }}</span>
              <span v-if="arrivedAt(p)" class="here" :title="t('mt.cards.list.arrived', { hm: hmOf(arrivedAt(p)!) })"><svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path d="M5 12l5 5 9-10" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" /></svg> {{ hmOf(arrivedAt(p)!) }}</span>
              <span class="acts">
                <button type="button" class="btn btn-ghost sm" @click="editing = p.key">{{ t('mt.cards.list.edit') }}</button>
                <button type="button" class="btn btn-ghost sm" :disabled="!qrOf(p)" @click="download(p)">{{ t('mt.cards.png') }}</button>
                <template v-if="asking === p.key">
                  <span class="ask">{{ t('mt.cards.list.delAsk') }}</span>
                  <button type="button" class="btn btn-danger sm" @click="removePerson(p.key)">{{ t('mt.cards.list.yesDel') }}</button>
                  <button type="button" class="btn btn-ghost sm" @click="asking = null">{{ t('mt.cards.list.no2') }}</button>
                </template>
                <button v-else type="button" class="btn btn-ghost sm del" @click="asking = p.key">{{ t('mt.cards.list.del') }}</button>
              </span>
            </template>
          </li>
        </ul>
      </section>

      <!-- Categories and their colours: their own tab. -->
      <section v-show="tab === 'cats'" class="card col panel no-print">
        <h2 class="h2">{{ t('mt.cards.list.tabs.cats') }}</h2>
        <p class="note">{{ t('mt.cards.list.catsNote') }}</p>
        <div v-for="c in categories" :key="c.key" class="cat-row">
          <input v-model="c.bg" type="color" class="swatch" :aria-label="t('mt.cards.list.catColour', { c: c.km })" />
          <input v-model="c.km" class="input" maxlength="40" :placeholder="t('mt.cards.list.catName')" :aria-label="t('mt.cards.list.catName')" />
          <span class="prev" :style="{ background: c.bg, color: band(c.key).fg }">{{ c.km || '…' }}</span>
          <button type="button" class="btn btn-ghost sm x" :disabled="inUse(c.key) || categories.length <= 1" :title="inUse(c.key) ? t('mt.cards.list.catInUse') : ''" :aria-label="t('mt.cards.list.remove', { name: c.km })" @click="removeCat(c.key)">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg>
          </button>
        </div>
        <div class="bar">
          <button type="button" class="btn btn-ghost" :disabled="categories.length >= MAX_CATS" @click="addCat">{{ t('mt.cards.list.catAdd') }}</button>
          <button type="button" class="btn btn-ghost" @click="resetCats">{{ t('mt.cards.list.catReset') }}</button>
        </div>
      </section>

      <!-- Attendance: a list on its own is scanned with its own roster; a meeting's list uses the meeting's scanner. -->
      <section v-if="!meeting" v-show="tab === 'att'" class="card col panel no-print">
        <h2 class="h2">{{ t('mt.cards.list.h3') }}</h2>
        <template v-if="scannable">
          <p class="note">{{ t('mt.cards.list.scanNote') }}</p>
          <div class="bar">
            <span class="grow note">{{ days.length > 1 ? t('mt.cards.list.gridNote', { n: n(days.length) }) : '' }}</span>
            <button type="button" class="btn btn-ghost" :disabled="reporting" @click="report">{{ reporting ? t('mt.cards.loading') : t('mt.scan.report') }}</button>
            <RouterLink :to="`/cards/${id}/scan`" class="btn btn-primary" :class="{ off: dirty }" @click="dirty && $event.preventDefault()">{{ t('mt.cards.list.scan') }}</RouterLink>
          </div>
          <div class="grid-wrap">
            <table class="att-grid">
              <thead>
                <tr>
                  <th class="c-no">{{ t('mt.cards.list.no') }}</th>
                  <th class="c-name">{{ t('mt.cards.list.name') }}</th>
                  <th v-for="d in days" :key="d" :class="{ today: d === today() }" :title="dayName(d)">{{ days.length > 1 ? dayShort(d) : t('mt.cards.list.arrivedH') }}</th>
                  <th v-if="days.length > 1">{{ t('mt.cards.list.daysCame') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(p, i) in people" :key="p.key">
                  <td class="c-no">{{ n(i + 1) }}</td>
                  <td class="c-name"><span class="dot" :style="{ background: band(p.category).bg }" aria-hidden="true"></span>{{ p.name }}<small v-if="p.position"> · {{ p.position }}</small></td>
                  <td v-for="d in days" :key="d" :class="{ today: d === today(), late: seen(p, d)?.late, came: seen(p, d) && !seen(p, d)?.late }">{{ seen(p, d) ? hmOf(seen(p, d)!.at) + (seen(p, d)!.late ? ' ' + t('mt.cards.list.lateMark') : '') : '—' }}</td>
                  <td v-if="days.length > 1" class="c-tot">{{ n(daysCame(p)) }} / {{ n(days.length) }}</td>
                </tr>
              </tbody>
              <tfoot>
                <tr>
                  <td></td>
                  <td class="c-name">{{ t('mt.cards.list.dayTotal') }}</td>
                  <td v-for="d in days" :key="d" :class="{ today: d === today() }">{{ n(dayCount(d)) }} / {{ n(people.length) }}</td>
                  <td v-if="days.length > 1"></td>
                </tr>
              </tfoot>
            </table>
          </div>
          <p v-if="dirty" class="note">{{ t('mt.cards.list.scanSave') }}</p>
        </template>
        <p v-else class="note">{{ saved ? t('mt.cards.list.scanNeedsDate') : t('mt.cards.list.scanNeedsSave') }}</p>
      </section>

      <!-- Design and print -->
      <section v-show="tab === 'design'" class="card col panel no-print">
        <h2 class="h2">{{ t('mt.cards.list.tabs.design') }}</h2>
        <div role="tablist" class="tabs sub" :aria-label="t('mt.cards.h')">
          <button v-for="m in (['cards', 'labels'] as const)" :key="m" type="button" role="tab" :aria-selected="mode === m" @click="mode = m">{{ t('mt.cards.list.designTab.' + m) }}</button>
        </div>
        <template v-if="mode === 'cards'">
          <div class="pick-mode" role="group" :aria-label="t('mt.cards.size')">
            <button v-for="s in (['small', 'large'] as const)" :key="s" type="button" :class="{ on: size === s }" :aria-pressed="size === s" @click="size = s">{{ t('mt.cards.sizes.' + s) }}</button>
          </div>
          <p class="note">{{ t('mt.cards.sizeNote.' + size, { n: n(PER_PAGE[size]) }) }}</p>
          <fieldset class="show">
            <legend>{{ t('mt.cards.list.showH') }}</legend>
            <label v-for="k in SHOW_KEYS" :key="k" class="tick"><input v-model="show[k]" type="checkbox" /> {{ t('mt.cards.list.show.' + k) }}</label>
          </fieldset>
          <!-- Text colour: one colour for every line on the card (the category band keeps its own). -->
          <fieldset class="show ink">
            <legend>{{ t('mt.cards.list.inkH') }}</legend>
            <button type="button" class="ink-pick std" :aria-pressed="!ink" @click="ink = ''">{{ t('mt.cards.list.inkStd') }}</button>
            <button v-for="c in INKS" :key="c" type="button" class="ink-pick dot" :style="{ background: c }" :disabled="c === '#FFFFFF' && !bg" :aria-pressed="ink === c" :aria-label="t('mt.cards.list.inkName.' + c.slice(1))" :title="t('mt.cards.list.inkName.' + c.slice(1))" @click="ink = c"></button>
            <label class="tick"><input :value="ink || '#000000'" type="color" class="swatch" :aria-label="t('mt.cards.list.inkOther')" @input="ink = ($event.target as HTMLInputElement).value.toUpperCase()" /> {{ t('mt.cards.list.inkOther') }}</label>
            <p class="note wide">{{ t('mt.cards.list.inkNote') }}</p>
            <p v-if="inkWarn" class="bad wide" role="status">{{ t('mt.cards.list.inkWarn') }} <button type="button" class="btn btn-ghost sm" @click="ink = ''">{{ t('mt.cards.list.inkStd') }}</button></p>
          </fieldset>
          <div class="tpl">
            <figure class="sample">
              <BadgeCard :p="sample" :band="band(sample.category)" :qr="sampleQr" :size="size" :bg="bg" :title="title" :date="dateText" :time="timeText" :room="place" :show="show" :ink="ink" />
              <figcaption>{{ t('mt.cards.tpl.sample') }}</figcaption>
            </figure>
            <div class="col tpl-text">
              <h3 class="h3">{{ t('mt.cards.tpl.h') }}</h3>
              <p class="note">{{ t('mt.cards.tpl.' + tplState) }}</p>
              <p class="note">{{ t('mt.cards.tpl.guide', { mm: `${n(dims.w)} × ${n(dims.h)}`, px: `${pxOf(dims.w)} × ${pxOf(dims.h)}`, top: n(dims.h - dims.reserve) }) }}</p>
              <p v-if="!canTemplate" class="note">{{ t('mt.cards.list.saveFirst') }}</p>
              <div class="bar">
                <input ref="fileInput" type="file" accept="image/png,image/jpeg" class="sr-only" :aria-label="t('mt.cards.tpl.upload')" @change="onFile" />
                <button type="button" class="btn btn-ghost" :disabled="tplBusy || !canTemplate" @click="fileInput?.click()">{{ own ? t('mt.cards.tpl.replace') : t('mt.cards.tpl.upload') }}</button>
                <button v-if="own" type="button" class="btn btn-ghost" :disabled="tplBusy" @click="removeTemplate">{{ t('mt.cards.tpl.remove') }}</button>
                <button type="button" class="btn btn-ghost" @click="guide">{{ t('mt.cards.tpl.guideBtn') }}</button>
              </div>
              <p v-if="tplErr" class="bad" role="status">{{ t('mt.cards.tpl.err.' + tplErr) }}</p>
            </div>
          </div>
        </template>
        <p v-else class="note">{{ t('mt.cards.modeNote.labels') }}</p>
        <label class="qual"><span>{{ t('mt.cards.list.quality') }}</span>
          <select v-model="quality" class="input">
            <option value="std">{{ mode === 'cards' ? t('mt.cards.list.q.std') : t('mt.cards.list.qrq.std') }}</option>
            <option value="high">{{ mode === 'cards' ? t('mt.cards.list.q.high') : t('mt.cards.list.qrq.high') }}</option>
          </select>
        </label>
        <div class="bar">
          <button type="button" class="btn btn-ghost" @click="setAll(true)">{{ t('mt.cards.all') }}</button>
          <button type="button" class="btn btn-ghost" @click="setAll(false)">{{ t('mt.cards.none') }}</button>
          <button v-if="mode === 'cards'" type="button" class="btn btn-ghost" :disabled="!chosen.length || cardsZipping" @click="downloadCards">{{ cardsZipping ? t('mt.cards.loading') : t('mt.cards.list.zipCards', { n: n(chosen.length) }) }}</button>
          <button v-else type="button" class="btn btn-ghost" :disabled="!chosen.length || zipping" @click="downloadAll">{{ zipping ? t('mt.cards.loading') : t('mt.cards.list.zip', { n: n(chosen.length) }) }}</button>
          <span class="grow cnt">{{ t('mt.cards.count', { n: n(chosen.length), p: n(pages) }) }}</span>
          <button type="button" class="btn btn-primary" :disabled="!chosen.length || !!busy" @click="print">{{ t('mt.cards.print') }}</button>
        </div>
      </section>

      <div v-show="tab === 'design'" class="sheets">
        <div v-for="(page, i) in sheets" :key="kind + i" class="sheet" :class="mode" :style="sheetStyle">
          <template v-if="mode === 'cards'">
            <BadgeCard v-for="p in page" :key="p.key" :p="p" :band="band(p.category)" :qr="qrOf(p)" :size="size" :bg="bg" :title="title" :date="dateText" :time="timeText" :room="place" :show="show" :ink="ink" />
          </template>
          <template v-else>
            <article v-for="p in page" :key="p.key" class="label">
              <img v-if="qrOf(p)" :src="qrOf(p)" :alt="'QR ' + p.name" class="lq" />
              <p class="ln">{{ p.name }}</p>
            </article>
          </template>
        </div>
      </div>

      <!-- Save and delete: always on the Attendees tab; on the others only while there is something to save (or a
           message), since a title, date or design change must be saved too. Deleting the list is on Attendees only. -->
      <div v-if="tab === 'people' || dirty || msg || askDelete" class="card col savebar no-print">
        <div class="bar">
          <span class="grow note">{{ dirty ? t('mt.cards.list.unsaved') : saved ? t('mt.cards.list.saved') : '' }}</span>
          <button v-if="saved && !askDelete && tab === 'people'" type="button" class="btn btn-ghost" :disabled="!!busy" @click="askDelete = true">{{ t('mt.cards.list.delete') }}</button>
          <button type="button" class="btn btn-primary" :disabled="!!busy || !dirty" @click="save">{{ t('mt.cards.list.save') }}</button>
        </div>
        <div v-if="askDelete" class="confirm" role="alertdialog" aria-labelledby="del-q">
          <p id="del-q" class="confirm-q">{{ t('mt.cards.list.confirmDelete', { t: title.split('\n')[0] }) }}</p>
          <div class="bar">
            <button type="button" class="btn btn-danger" :disabled="!!busy" @click="remove">{{ t('mt.cards.list.yesDelList') }}</button>
            <button type="button" class="btn btn-ghost" @click="askDelete = false">{{ t('mt.cards.list.cancel') }}</button>
          </div>
        </div>
        <p v-if="msg" :class="msg.kind === 'bad' ? 'bad' : 'good'" role="status">{{ msg.text }}</p>
      </div>
    </template>
  </div>
</template>

<style scoped>
.wrap { display: flex; flex-direction: column; gap: 16px; }
.top { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.top h1 { margin: 0; font-size: 20px; }
.grow { flex: 1; }
.panel { gap: 12px; }
.h2, .h3 { margin: 0; }
.h3 { font-size: 16px; }
.bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.note { margin: 0; font-size: 14px; color: var(--muted); line-height: 1.7; }
.bad { margin: 0; color: #A61B1B; font-weight: 600; }
.good { margin: 0; color: #0B6E4F; font-weight: 600; }
.info { display: flex; flex-wrap: wrap; gap: 16px; align-items: flex-start; }
.info-main { flex: 1 1 320px; min-width: 0; gap: 10px; }
.ink { align-items: center; gap: 8px 10px; }
.ink-pick { min-height: 44px; min-width: 44px; border: 1px solid var(--line, #CBD2DC); border-radius: 10px; background: var(--surface); font: inherit; font-size: 14px; font-weight: 600; cursor: pointer; padding: 0 12px; }
.ink-pick.dot { padding: 0; border-radius: 50%; width: 36px; min-width: 36px; height: 36px; min-height: 36px; box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.15); }
.ink-pick[aria-pressed='true'] { outline: 3px solid #1B2A8C; outline-offset: 2px; }
.note.wide, .bad.wide { flex-basis: 100%; }
.ink-pick:disabled { opacity: 0.35; cursor: not-allowed; }
.fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 10px; }
.field { display: flex; flex-direction: column; gap: 4px; font-size: 14px; font-weight: 600; }
.field.wide { grid-column: 1 / -1; }
.paste textarea, .title-in { font: inherit; }
.title-in { resize: vertical; line-height: 1.6; }
.rows { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding: 6px 0; border-top: 1px solid var(--line, #E3E6EC); }
.row input[type='checkbox'] { width: 20px; height: 20px; }
.row.head { border-top: 0; padding: 0; margin-top: 6px; font-size: 13px; font-weight: 600; color: var(--muted); }
.who { flex: 1 1 200px; min-width: 0; display: flex; flex-direction: column; line-height: 1.5; }
.wn { font-weight: 600; overflow-wrap: anywhere; }
.wp { font-size: 13px; color: var(--muted); overflow-wrap: anywhere; }
.row .chip { flex: none; }
.acts { display: flex; gap: 6px; flex-wrap: wrap; margin-left: auto; }
.del { color: #A61B1B; }
.ask { font-size: 13.5px; font-weight: 700; color: #A61B1B; align-self: center; }
.btn-danger { background: #A61B1B; color: #FFFFFF; border-color: #A61B1B; }
.confirm { border: 1px solid #E8B4B4; background: #FDF3F3; border-radius: 12px; padding: 12px; display: flex; flex-direction: column; gap: 10px; }
.confirm-q { margin: 0; font-weight: 600; line-height: 1.7; }
.row.editing { background: var(--surface-2, #F4F5F8); border-radius: 10px; padding: 8px; }
.qual { display: flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 600; }
.qual .input { width: auto; min-height: 44px; }
.row .nm { flex: 2 1 180px; min-height: 44px; }
.row .pos { flex: 2 1 160px; min-height: 44px; }
.row .cat { flex: 1 1 150px; min-height: 44px; }
.row .gsel { flex: 0 0 104px; min-height: 44px; }
.btn.sm { min-height: 44px; }
.x { min-width: 44px; padding: 0; display: inline-grid; place-items: center; }
.cnt { font-weight: 600; text-align: right; }
.pick-mode { display: inline-flex; gap: 4px; padding: 4px; border-radius: 12px; background: var(--surface-2, #EEF0F4); align-self: flex-start; }
.pick-mode button { min-height: 44px; padding: 0 16px; border: 0; border-radius: 9px; background: transparent; font: inherit; font-weight: 600; cursor: pointer; }
.pick-mode button.on { background: var(--surface); box-shadow: 0 1px 3px rgba(20, 24, 31, 0.15); }
.tabs { display: flex; flex-wrap: wrap; gap: 4px; padding: 4px; background: var(--tabs-bg); border-radius: 12px; align-self: flex-start; max-width: 100%; }
.tabs button { min-height: 44px; min-width: 44px; padding: 0 16px; border: 0; border-radius: 9px; background: transparent; color: var(--ink-3); font: inherit; font-size: 14px; font-weight: 500; cursor: pointer; }
.tabs button[aria-selected='true'] { background: var(--surface); color: var(--ink); font-weight: 600; box-shadow: 0 1px 2px rgba(20, 24, 31, 0.1); }
@media (max-width: 640px) { .tabs { overflow-x: auto; flex-wrap: nowrap; } .tabs button { flex: none; } }
.savebar { gap: 10px; position: sticky; bottom: 8px; z-index: 5; box-shadow: 0 4px 16px rgba(20, 24, 31, 0.12); }
.tpl { display: flex; flex-wrap: wrap; gap: 14px; align-items: flex-start; padding: 12px; border: 1px solid var(--line, #E3E6EC); border-radius: 12px; }
.sample { margin: 0; flex: none; display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 10px; background: #F4F5F8; border-radius: 10px; }
.sample > :first-child { box-shadow: 0 2px 8px rgba(20, 24, 31, 0.15); }
.sample figcaption { font-size: 13px; color: var(--muted); }
.tpl-text { flex: 1 1 240px; gap: 6px; min-width: 0; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }

.sheets { display: flex; flex-direction: column; gap: 16px; overflow-x: auto; max-width: 100%; }
.sheet { display: grid; gap: 0; background: var(--surface); margin: 0 auto; color: #000000; align-content: start; }
.labels { grid-template-columns: repeat(4, 45mm); grid-auto-rows: 45mm; }
.label { box-sizing: border-box; border: 1px dashed #9AA0AA; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 2mm; break-inside: avoid; }
.lq { width: 33mm; height: 33mm; }
.ln { margin: 1mm 0 0; font-size: 8pt; font-weight: 600; text-align: center; line-height: 1.3; max-height: 2.6em; overflow: hidden; }
@media print {
  .sheets { display: block !important; overflow: visible; }
  .sheet { break-after: page; }
  .sheet:last-child { break-after: auto; }
}
.show { border: 1px solid var(--line, #E3E6EC); border-radius: 12px; padding: 8px 12px 10px; margin: 0; display: flex; flex-wrap: wrap; gap: 4px 16px; }
.show legend { font-size: 14px; font-weight: 600; padding: 0 4px; }
.tick { display: inline-flex; align-items: center; gap: 6px; min-height: 36px; font-size: 14px; cursor: pointer; }
.tick input { width: 18px; height: 18px; }
.tick input.swatch { width: 48px; height: 40px; }
.lab { display: flex; justify-content: space-between; gap: 8px; }
.count { font-weight: 500; color: var(--muted); }
.count.near { color: #A65015; font-weight: 700; }
.no { min-width: 22px; text-align: right; font-size: 13px; color: var(--muted); font-variant-numeric: tabular-nums; }
.chip { padding: 2px 8px; border-radius: 6px; font-size: 12.5px; font-weight: 700; }
.cat-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.cat-row .input { flex: 1 1 180px; min-height: 44px; }
.swatch { width: 48px; height: 44px; padding: 2px; border: 1px solid var(--line, #E3E6EC); border-radius: 10px; background: var(--surface); cursor: pointer; }
.prev { min-width: 120px; padding: 6px 10px; border-radius: 6px; font-weight: 700; font-size: 13px; text-align: center; }
.tabs.sub { background: #EEF0F4; margin-bottom: 14px; } /* space between the Cards / QR Code row and the size row */
.grid-wrap { overflow-x: auto; border: 1px solid var(--line, #E3E6EC); border-radius: 12px; }
.att-grid { border-collapse: collapse; width: 100%; font-size: 14px; }
.att-grid th, .att-grid td { padding: 8px 10px; border-bottom: 1px solid var(--line, #E3E6EC); text-align: center; white-space: nowrap; font-variant-numeric: tabular-nums; }
.att-grid th { font-size: 13px; color: var(--muted); font-weight: 600; background: var(--surface-2); }
.att-grid .c-no { width: 40px; color: var(--muted); }
.att-grid .c-name { text-align: left; position: sticky; left: 0; background: var(--surface); min-width: 180px; white-space: normal; }
.att-grid th.c-name { background: var(--surface-2); }
.att-grid .c-name small { color: var(--muted); }
.att-grid .c-name .dot { display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-right: 8px; vertical-align: middle; }
.att-grid td.came { color: #0B6E4F; font-weight: 600; }
.att-grid td.late { color: #A65015; font-weight: 600; }
.att-grid .today { background: #F2F6FF; }
.att-grid tfoot td { font-weight: 700; border-bottom: 0; }
.att-grid .c-tot { font-weight: 600; }
.here { flex: none; padding: 2px 8px; border-radius: 999px; background: #EAF3E5; color: #2F5E1D; font-size: 12.5px; font-weight: 700; white-space: nowrap; }
.off { opacity: 0.5; pointer-events: none; }
</style>

