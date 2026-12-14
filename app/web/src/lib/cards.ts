// Attendee cards and QR labels (issue #35). Pure, so it is unit-tested (tests/cards.unit.test.ts).
// The QR is the same as on each person's phone (qrText), so the scanner accepts a printed card too.
import type { Roster } from './attendance'
import { dateLong, km } from './letter'

export const ROLE_KM: Record<string, string> = { chair: 'អធិបតី', presenter: 'អ្នកធ្វើបទបង្ហាញ', note: 'អ្នកកត់ត្រា', att: 'អ្នកចុះវត្តមាន', member: 'អ្នកចូលរួម', walkin: 'អ្នកចូលរួម' }

/**
 * Attendee categories (issue #35). Each prints as a coloured band above the name, so the hosts see at a glance who is the
 * chair or a guest of honour and take them to their seat. A list starts with these (the same as functions/src/cardSet.ts);
 * its makers may rename them, change their colours and add their own.
 */
export interface Cat { key: string; km: string; bg: string }
export interface Band { km: string; bg: string; fg: string }
export const DEFAULT_CATS: Cat[] = [
  { key: 'chair', km: 'អធិបតី', bg: '#8E1B1B' }, { key: 'vip', km: 'ភ្ញៀវកិត្តិយស', bg: '#D4A017' },
  { key: 'speaker', km: 'អ្នកធ្វើបទបង្ហាញ', bg: '#6A1B9A' }, { key: 'organizer', km: 'គណៈកម្មការរៀបចំ', bg: '#1B2A8C' },
  { key: 'team', km: 'ក្រុមការងារ', bg: '#0B6E4F' }, { key: 'participant', km: 'អ្នកចូលរួម', bg: '#4A5568' },
  { key: 'press', km: 'អ្នកសារព័ត៌មាន', bg: '#C2570C' },
]
export const MAX_CATS = 20
/** White or near-black text, whichever reads better on the band colour (same as functions/src/cardSet.ts). */
export function fgOf(bg: string) {
  const n = parseInt(bg.slice(1), 16)
  const lin = (v: number) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }
  const L = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255)
  return (L + 0.05) / 0.05 > 1.05 / (L + 0.05) ? '#1A1A1A' : '#FFFFFF'
}
/** The band of a category of the list; an unknown one shows as the list's participants (or its first category). */
export function bandOf(cats: Cat[], key: string): Band {
  const c = cats.find((x) => x.key === key) ?? cats.find((x) => x.key === 'participant') ?? cats[0] ?? DEFAULT_CATS[5]
  return { km: c.km, bg: c.bg, fg: fgOf(c.bg) }
}
export const newCatKey = () => 'c' + newCode().toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8)
/** The category a meeting's people start with: from their role, and guests are guests of honour. */
const FROM_ROLE: Record<string, string> = { chair: 'chair', presenter: 'speaker', note: 'team', att: 'team', member: 'participant', walkin: 'participant' }

/** One person on a card list (cardSets/{id}.people). key: "u:uid" staff, "g:id" meeting guest, "m:…" added by hand. */
export interface SetPerson { key: string; name: string; position: string; category: string; code: string; gender?: string }

/** A meeting's people with an attendance code, as card-list people; those who declined are left out. */
export function fromRoster(r: Pick<Roster, 'people' | 'guests'>, rankKm: (rank: string) => string): SetPerson[] {
  const staff = r.people
    .filter((p) => !!p.code && p.reply !== 'no')
    .map((p) => ({ key: 'u:' + p.uid, name: p.name, position: rankKm(p.rank), category: FROM_ROLE[p.role] ?? 'participant', code: p.code!, ...(p.gender ? { gender: p.gender } : {}) }))
  const guests = (r.guests ?? [])
    .filter((g) => !!g.code)
    .map((g) => ({ key: 'g:' + g.id, name: g.name, position: g.org, category: 'vip', code: g.code!, ...(g.gender ? { gender: g.gender } : {}) }))
  return sortPeople([...staff, ...guests])
}

/** In the order of the list's categories (chair first, then guests of honour…); by name within each. */
export function sortPeople(ps: SetPerson[], cats: Cat[] = DEFAULT_CATS) {
  const at = (k: string) => { const i = cats.findIndex((c) => c.key === k); return i < 0 ? cats.length : i }
  return [...ps].sort((a, b) => at(a.category) - at(b.category) || a.name.localeCompare(b.name, 'km'))
}

/**
 * Brings a meeting's list up to date with the meeting: adds people newly invited, drops those no longer invited (or
 * who declined), and keeps everything edited by hand (names, positions, categories, people added by hand).
 */
export function mergeRoster(list: SetPerson[], fresh: SetPerson[]): { people: SetPerson[]; added: number; removed: number } {
  const now = new Map(fresh.map((p) => [p.key, p]))
  const kept = list.filter((p) => p.key.startsWith('m:') || now.has(p.key))
  const have = new Set(kept.map((p) => p.key))
  const added = fresh.filter((p) => !have.has(p.key))
  return { people: [...kept.map((p) => (now.has(p.key) ? { ...p, code: now.get(p.key)!.code } : p)), ...added], added: added.length, removed: list.length - kept.length }
}

/** Reads "name | position | category" lines (tab or | separated, as pasted from Excel); the category may be its name. */
export function parsePasted(text: string, newKey: () => string, cats: Cat[] = DEFAULT_CATS): SetPerson[] {
  return rowsToPeople(text.split(/\r?\n/).map((l) => l.split(/\t|\|/)), newKey, cats)
}
const HEADER = /^(ឈ្មោះ|name|ល\.?រ|no\.?|#)$/i
/**
 * Rows of cells (from pasted text, a CSV or an Excel file) as people: name, position, category. A first row of headings
 * ("ឈ្មោះ", "Name"…) and a leading number column ("ល.រ", 1, 2, 3…) are skipped. The category may be its name or its key.
 */
export function rowsToPeople(rows: string[][], newKey: () => string, cats: Cat[] = DEFAULT_CATS): SetPerson[] {
  const byName = new Map<string, string>()
  for (const c of cats) { byName.set(c.km.toLowerCase(), c.key); byName.set(c.key, c.key) }
  const fallback = cats.some((c) => c.key === 'participant') ? 'participant' : cats[0]?.key ?? 'participant'
  let rs = rows.map((r) => r.map((x) => String(x ?? '').trim())).filter((r) => r.some(Boolean))
  if (rs[0] && rs[0].some((x) => HEADER.test(x))) {
    const numbered = HEADER.test(rs[0][0]) && !/^(ឈ្មោះ|name)$/i.test(rs[0][0])
    rs = rs.slice(1)
    if (numbered) rs = rs.map((r) => r.slice(1))
  } else if (rs.length && rs.every((r) => /^\d{1,4}\.?$/.test(r[0]) && r.length > 1)) rs = rs.map((r) => r.slice(1))
  return rs.filter((r) => r[0]).map(([name, position = '', cat = '']) => ({
    key: newKey(), name: name.slice(0, 120), position: position.slice(0, 120), category: byName.get(cat.toLowerCase()) ?? fallback, code: '',
  }))
}

/**
 * How two names are matched on import: letter case, spaces and invisible characters (zero-width space, often left in
 * Khmer text) are ignored, so "ឯកឧត្តម ហង្ស  ច័ន្ទរតនា" and "ឯកឧត្តមហង្ស ច័ន្ទរតនា" are the same person.
 */
export const nameKey = (name: string) => name.normalize('NFC').toLowerCase().replace(/[\s\u200B-\u200D\uFEFF]+/g, '')

/** A random code for someone added by hand (the server keeps it), so their QR shows before saving. */
export function newCode() {
  const b = new Uint8Array(9)
  crypto.getRandomValues(b)
  return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** "003-សុខា.png": numbered in the list's order, so the files sort as the list does; safe on Windows, Mac and phones. */
export function qrFileName(name: string, n: number, of = 999) {
  const clean = (s: string) => s.replace(/[\\/:*?"<>|\u200b-\u200d\ufeff]/g, '').replace(/\s+/g, ' ').trim()
  return `${String(n).padStart(Math.max(2, String(of).length), '0')}-${clean(name).slice(0, 60) || 'QR'}.png`
}

/** Portrait card sizes (issue #35). Small: the ID-card size (CR80), 9 per A4 page. Large: 75 × 110 mm, 4 per page.
 * The bottom `reserve` mm holds the QR, the category band, the name, the position and the hint, laid out from the
 * bottom up; with a template, the design goes above it.
 * The design guide (designGuide) and the card's CSS both use these numbers. */
export const SIZES = {
  small: { w: 54, h: 86, cols: 3, rows: 3, reserve: 50, qr: 26 },
  large: { w: 75, h: 110, cols: 2, rows: 2, reserve: 64, qr: 34 },
} as const
/** Pixels for a design at 300 dpi. */
export const pxOf = (mm: number) => Math.round((mm / 25.4) * 300)
export type CardSize = keyof typeof SIZES
export type SheetKind = CardSize | 'labels'
/** Items per A4 page, for the page count shown before printing and to split the sheet into pages. */
export const PER_PAGE: Record<SheetKind, number> = { small: 9, large: 4, labels: 24 }
export const pagesFor = (n: number, kind: SheetKind) => Math.ceil(n / PER_PAGE[kind])

/** A template must be a PNG or JPG under 5 MB (the same limits as storage.rules). */
export const TEMPLATE_TYPES = ['image/png', 'image/jpeg']
export const TEMPLATE_MAX = 5 * 1024 * 1024
export const templateProblem = (f: { type: string; size: number }) =>
  !TEMPLATE_TYPES.includes(f.type) ? 'type' : f.size >= TEMPLATE_MAX ? 'size' : null

/**
 * A design guide for a card template, as a 300-dpi PNG of the card's exact size: the top area for the design, and the
 * bottom `reserve` mm marked "leave plain", with a sample QR and name where they will print. Browser only (canvas).
 */
export async function designGuide(size: CardSize, qrImage: string | null): Promise<Blob> {
  const z = SIZES[size]
  const W = pxOf(z.w), H = pxOf(z.h), top = pxOf(z.h - z.reserve), mm = (v: number) => pxOf(v)
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')!
  await document.fonts?.ready
  g.fillStyle = '#E8EEFB'
  g.fillRect(0, 0, W, top)
  g.fillStyle = '#FFFFFF'
  g.fillRect(0, top, W, H - top)
  g.strokeStyle = '#C0392B'
  g.lineWidth = mm(0.4)
  g.setLineDash([mm(2), mm(1.2)])
  g.strokeRect(mm(1), top + mm(1), W - mm(2), H - top - mm(2))
  g.setLineDash([])
  g.strokeStyle = '#9AA0AA'
  g.lineWidth = mm(0.3)
  g.strokeRect(0, 0, W, H)
  g.textAlign = 'center'
  const font = (pt: number, w = 600) => `${w} ${Math.round((pt / 72) * 300)}px 'Kantumruy Pro', sans-serif`
  // Shrink a line until it fits the card's width.
  const line = (text: string, pt: number, w: number, y: number) => {
    for (let p = pt; p > 3; p -= 0.25) { g.font = font(p, w); if (g.measureText(text).width <= W - mm(5)) break }
    g.fillText(text, W / 2, y)
  }
  g.fillStyle = '#1B2A8C'
  line('ផ្ទៃសម្រាប់រចនា', size === 'small' ? 9 : 12, 700, top / 2 - mm(2))
  line(`គំរូបង្ហាញពេញកាត ${km(z.w)} × ${km(z.h)} មម · Logo ចំណងជើង ថ្ងៃ ម៉ោង`, size === 'small' ? 6.5 : 8.5, 500, top / 2 + mm(3))
  // The bottom stack, from the bottom up, as BadgeCard.vue lays it out.
  const L = size === 'small'
    ? { hint: 2.6, pos: 2.8, name: 3.6, bandGap: 4.2, band: 5, qrGap: 1.2, pt: { hint: 5, pos: 6.5, name: 9.5, band: 7 } }
    : { hint: 3.8, pos: 3.8, name: 5, bandGap: 5.6, band: 7, qrGap: 1.8, pt: { hint: 6.5, pos: 9, name: 13.5, band: 10 } }
  const yHint = H - mm(L.hint), yPos = yHint - mm(L.pos), yName = yPos - mm(L.name)
  const bandBottom = yName - mm(L.bandGap) + mm(L.band), bandTop = bandBottom - mm(L.band)
  const q = mm(z.qr), qy = bandTop - mm(L.qrGap) - q
  if (qrImage) {
    const img = new Image()
    img.src = qrImage
    await img.decode()
    g.globalAlpha = 0.35
    g.drawImage(img, (W - q) / 2, qy, q, q)
    g.globalAlpha = 1
  }
  const vip = bandOf(DEFAULT_CATS, 'vip')
  g.fillStyle = vip.bg
  g.fillRect(0, bandTop, W, mm(L.band))
  g.fillStyle = vip.fg
  line('ភ្ញៀវកិត្តិយស (ពណ៌តាមប្រភេទ)', L.pt.band, 700, bandTop + mm(L.band) / 2 + mm(L.pt.band * 0.13))
  g.fillStyle = '#C0392B'
  line(`${km(z.reserve)} មម ខាងក្រោម៖ QR ប្រភេទ ឈ្មោះ បោះពុម្ពពីលើ — រចនាឲ្យស្រាល`, size === 'small' ? 6 : 7.5, 600, top + mm(4.5))
  g.fillStyle = '#555555'
  line('ឈ្មោះអ្នកចូលរួម', L.pt.name, 700, yName)
  line('មុខតំណែង', L.pt.pos, 500, yPos)
  line(HINT, L.pt.hint, 500, yHint)
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('canvas'))), 'image/png'))
}

/** One person's QR alone, as a square PNG (600 pixels by default) on white (the file name, numbered, says whose it is). Browser only. */
export async function qrPng(qrImage: string, W = 600): Promise<Blob> {
  const pad = Math.round(W / 20)
  const c = document.createElement('canvas')
  c.width = W
  c.height = W
  const g = c.getContext('2d')!
  g.fillStyle = '#FFFFFF'
  g.fillRect(0, 0, W, W)
  const img = new Image()
  img.src = qrImage
  await img.decode()
  g.imageSmoothingEnabled = false
  g.drawImage(img, pad, pad, W - pad * 2, W - pad * 2)
  return new Promise((res, rej) => c.toBlob((x) => (x ? res(x) : rej(new Error('canvas'))), 'image/png'))
}

export const MAX_DAYS = 31
/** Every day of the event, "YYYY-MM-DD" (Phnom Penh). Same as daysOf in functions/src/cardSet.ts. */
export function daysOf(date: string, endDate = ''): string[] {
  const ok = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d)
  if (!ok(date)) return []
  const a = Date.parse(date + 'T00:00:00Z')
  const z = ok(endDate) ? Date.parse(endDate + 'T00:00:00Z') : a
  const out: string[] = []
  for (let t = a; t <= z && out.length <= MAX_DAYS; t += 86400000) out.push(new Date(t).toISOString().slice(0, 10))
  return out
}

/** The date line on a card: "ថ្ងៃទី១៥ ខែមករា ឆ្នាំ២០២៧", or "ថ្ងៃទី១៥–១៧ ខែមករា ឆ្នាំ២០២៧" over several days. */
export function datesLine(date: string, endDate = '') {
  // From the two dates themselves (not the day list, which stops at MAX_DAYS), so a long event still reads right.
  const ok = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d)
  if (!ok(date)) return ''
  const at = (d: string) => Date.parse(`${d}T12:00:00+07:00`)
  const a = dateLong(at(date), false)
  if (!ok(endDate) || endDate <= date) return a
  const z = endDate
  if (z.slice(0, 7) === date.slice(0, 7)) return a.replace(/^ថ្ងៃទី(\S+)/, (_, d) => `ថ្ងៃទី${d}–${km(z.slice(8))}`)
  // Across months the first date drops its year when both are in the same year.
  const first = z.slice(0, 4) === date.slice(0, 4) ? a.replace(/ ឆ្នាំ\S+$/, '') : a
  return `${first} – ${dateLong(at(z), false)}`
}

/** "កាត-សិក្ខាសាលា…-2027-01-30": a file name from its kind, the title's first line (40 characters) and the date. */
export function fileBase(kind: string, title: string, date = '') {
  const t = (title.split('\n')[0] ?? '').replace(/[\\/:*?"<>|]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40).trim()
  return [kind, t, /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : ''].filter(Boolean).join('-')
}
/** Image quality for downloads: standard (600 dpi, QR 1200 px) or high (1200 dpi, QR 2400 px). */
export const QUALITY = { std: { dpi: 600, qr: 1200 }, high: { dpi: 1200, qr: 2400 } } as const
export type Quality = keyof typeof QUALITY


/** What prints on a card besides the name and the QR (same as functions/src/cardSet.ts). All on by default. */
/** The line at the very bottom of a card: the holder shows the card, the attendance taker scans it. */
export const HINT = 'សូមបង្ហាញកាតនេះនៅពេលមកដល់'

/** The card's text colours: one colour for every line when the list picks one, else black with greys. */
export const inkOf = (ink?: string) => (ink && /^#[0-9A-Fa-f]{6}$/.test(ink) ? { main: ink, sub: ink, hint: ink } : { main: '#000000', sub: '#333333', hint: '#555555' })
/** Quick picks for the text colour (the colour box takes any other). */
export const INKS = ['#000000', '#FFFFFF', '#1B2A8C', '#8E1B1B', '#0B6E4F'] as const

export const SHOW_KEYS = ['logo', 'title', 'date', 'time', 'place', 'band', 'category', 'position', 'hint'] as const
export type ShowKey = (typeof SHOW_KEYS)[number]
export type Show = Record<ShowKey, boolean>
export const allShown = (): Show => Object.fromEntries(SHOW_KEYS.map((k) => [k, true])) as Show
export const cleanShow = (v: Partial<Show> | undefined): Show => Object.fromEntries(SHOW_KEYS.map((k) => [k, v?.[k] !== false])) as Show

/**
 * The card's type sizes (pt) and spaces (mm), shared by BadgeCard.vue (print) and cardPng (the PNG download), so a
 * downloaded card looks like the printed one. Long titles step down: > 50 characters "smaller", > 90 "tiny".
 */
export const CARD_TYPE = {
  small: { pad: 3, side: 2.5, logo: 11, logoGap: 2, org: 8, title: [9, 8, 7], titleGap: 1.5, line: 6.5, band: 5, bandPt: 7, name: [9.5, 7.5], pos: 6.5, hint: 5, bottom: 2, qrPad: 1 },
  large: { pad: 5, side: 4, logo: 15, logoGap: 3, org: 11.5, title: [12, 10.5, 9], titleGap: 2.5, line: 8.5, band: 7, bandPt: 10, name: [13.5, 11], pos: 9, hint: 6.5, bottom: 3, qrPad: 1.4 },
} as const
export const titleStep = (title: string) => (title.length > 90 ? 2 : title.length > 50 ? 1 : 0)
export const longName = (name: string, size: CardSize) => name.length > (size === 'small' ? 24 : 30)

async function imageOf(src: string) {
  const img = new Image()
  img.src = src
  await img.decode()
  return img
}
/** A template from Storage as an image a canvas may export (fetched, so it needs the bucket's CORS, see storage.cors.json). */
export async function loadTemplateImage(url: string) {
  const b = await (await fetch(url)).blob()
  return imageOf(URL.createObjectURL(b))
}

/**
 * One card as a 300-dpi PNG, laid out like BadgeCard.vue: header (logo, institute), title, date, time, place; from the
 * bottom up: hint, position, name, category band; the QR (on white) in the middle of the space left. Browser only.
 */
export async function cardPng(o: {
  size: CardSize; bg: HTMLImageElement | null; qr: string; p: { name: string; position: string }; band: Band
  title: string; date: string; time: string; room: string; show: Show; dpi?: number; ink?: string
}): Promise<Blob> {
  // Text colour: the list's own for every line, else black with grey for the smaller lines.
  const ink = inkOf(o.ink)
  const z = SIZES[o.size], T = CARD_TYPE[o.size], dpi = o.dpi ?? 300
  const mm = (v: number) => (v / 25.4) * dpi, pt = (v: number) => (v / 72) * dpi
  const W = Math.round(mm(z.w)), H = Math.round(mm(z.h))
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')!
  await Promise.all([document.fonts.load(`700 40px 'Kantumruy Pro'`, 'ក'), document.fonts.load(`500 40px 'Kantumruy Pro'`, 'ក'), document.fonts.load(`40px Moul`, 'ក')]).catch(() => null)
  g.fillStyle = '#FFFFFF'
  g.fillRect(0, 0, W, H)
  if (o.bg) {
    const s = Math.max(W / o.bg.naturalWidth, H / o.bg.naturalHeight)
    g.drawImage(o.bg, (W - o.bg.naturalWidth * s) / 2, (H - o.bg.naturalHeight * s) / 2, o.bg.naturalWidth * s, o.bg.naturalHeight * s)
  }
  const font = (size: number, w: number, fam = "'Kantumruy Pro', sans-serif") => `${w} ${pt(size)}px ${fam}`
  const seg = typeof Intl !== 'undefined' && 'Segmenter' in Intl ? new Intl.Segmenter('km', { granularity: 'word' }) : null
  const wrap = (text: string, width: number, max: number) => {
    const parts = seg ? [...seg.segment(text)].map((x) => x.segment) : text.split(/(\s+)/)
    const out: string[] = []
    let cur = ''
    for (const w of parts) {
      if (g.measureText(cur + w).width > width && cur.trim()) { out.push(cur.trim()); cur = w.trimStart() } else cur += w
    }
    if (cur.trim()) out.push(cur.trim())
    if (out.length > max) { out.length = max; out[max - 1] += '…' }
    return out
  }
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  const inner = W - mm(T.side) * 2
  let y = mm(T.pad)
  if (o.show.logo) {
    const logo = await imageOf('/nis-logo.jpg')
    // The logo and the institute's name side by side, centred, with a small space between.
    g.font = font(T.org, 400, 'Moul, serif')
    const tw = g.measureText('វិទ្យាស្ថានជាតិស្ថិតិ').width
    const x0 = (W - (mm(T.logo) + mm(T.logoGap) + tw)) / 2
    g.drawImage(logo, x0, y, mm(T.logo), mm(T.logo))
    g.fillStyle = ink.main
    g.textAlign = 'left'
    g.fillText('វិទ្យាស្ថានជាតិស្ថិតិ', x0 + mm(T.logo) + mm(T.logoGap), y + mm(T.logo) / 2)
    g.textAlign = 'center'
    y += mm(T.logo)
  }
  const lines = (text: string, size: number, w: number, lh: number, max: number, color: string) => {
    g.font = font(size, w)
    g.fillStyle = color
    for (const l of wrap(text, inner, max)) { g.fillText(l, W / 2, y + (pt(size) * lh) / 2); y += pt(size) * lh }
  }
  if (o.show.title && o.title) {
    y += mm(T.titleGap)
    let left = 4 // at most 4 lines in all
    for (const part of o.title.split('\n')) {
      if (left <= 0) break
      const before = y
      lines(part, T.title[titleStep(o.title)], 700, 1.4, left, ink.main)
      left -= Math.round((y - before) / (pt(T.title[titleStep(o.title)]) * 1.4))
    }
  }
  if (o.show.date && o.date) {
    g.font = font(T.line, 500)
    const parts = g.measureText(o.date).width > inner && o.date.includes(' – ') ? o.date.split(' – ').map((x, i) => (i ? x : x + ' –')) : [o.date]
    for (const part of parts) lines(part, T.line, 500, 1.5, 2, ink.sub)
  }
  if (o.show.time && o.time) lines('ម៉ោង ' + o.time, T.line, 500, 1.5, 1, ink.sub)
  if (o.show.place && o.room) lines(o.room, T.line, 500, 1.5, 2, ink.sub)
  const top = y + mm(1)
  // From the bottom up.
  let b = H - mm(T.bottom)
  const up = (text: string, size: number, w: number, color: string, max = 1) => {
    g.font = font(size, w)
    const ls = wrap(text, inner, max)
    g.fillStyle = color
    for (const l of [...ls].reverse()) { g.fillText(l, W / 2, b - (pt(size) * 1.4) / 2); b -= pt(size) * 1.4 }
  }
  if (o.show.hint) up(HINT, T.hint, 500, ink.hint)
  if (o.show.position && o.p.position) up(o.p.position, T.pos, 500, ink.sub)
  up(o.p.name, T.name[longName(o.p.name, o.size) ? 1 : 0], 700, ink.main, 2)
  b -= mm(0.6)
  if (o.show.band) {
    b -= mm(T.band)
    g.fillStyle = o.band.bg
    g.fillRect(0, b, W, mm(T.band))
    g.fillStyle = o.band.fg
    g.font = font(T.bandPt, 700)
    if (o.show.category) g.fillText(o.band.km, W / 2, b + mm(T.band) / 2)
  } else if (o.show.category) up(o.band.km, T.bandPt, 700, ink.sub)
  const room = b - mm(1.2) - top
  const q = Math.max(mm(12), Math.min(mm(z.qr), room - mm(T.qrPad) * 2))
  const qx = (W - q) / 2, qy = top + (room - q) / 2
  g.fillStyle = '#FFFFFF'
  g.beginPath()
  g.roundRect(qx - mm(T.qrPad), qy - mm(T.qrPad), q + mm(T.qrPad) * 2, q + mm(T.qrPad) * 2, mm(1.5))
  g.fill()
  g.drawImage(await imageOf(o.qr), qx, qy, q, q)
  return new Promise((res, rej) => c.toBlob((x) => (x ? res(x) : rej(new Error('canvas'))), 'image/png'))
}
