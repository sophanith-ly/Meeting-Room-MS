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
export interface SetPerson { key: string; name: string; position: string; category: string; code: string }

/** A meeting's people with an attendance code, as card-list people; those who declined are left out. */
export function fromRoster(r: Pick<Roster, 'people' | 'guests'>, rankKm: (rank: string) => string): SetPerson[] {
  const staff = r.people
    .filter((p) => !!p.code && p.reply !== 'no')
    .map((p) => ({ key: 'u:' + p.uid, name: p.name, position: rankKm(p.rank), category: FROM_ROLE[p.role] ?? 'participant', code: p.code! }))
  const guests = (r.guests ?? [])
    .filter((g) => !!g.code)
    .map((g) => ({ key: 'g:' + g.id, name: g.name, position: g.org, category: 'vip', code: g.code! }))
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
  line(`Logo · ចំណងជើង · ថ្ងៃ ម៉ោង · ${km(z.w)} × ${km(z.h - z.reserve)} មម`, size === 'small' ? 6.5 : 8.5, 500, top / 2 + mm(3))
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
  line(`ទុកទំនេរ ${km(z.reserve)} មម — QR ប្រភេទ ឈ្មោះ និងមុខតំណែង`, size === 'small' ? 6 : 7.5, 600, top + mm(4.5))
  g.fillStyle = '#555555'
  line('ឈ្មោះអ្នកចូលរួម', L.pt.name, 700, yName)
  line('មុខតំណែង', L.pt.pos, 500, yPos)
  line('ស្កេន QR នេះពេលមកដល់', L.pt.hint, 500, yHint)
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('canvas'))), 'image/png'))
}

/**
 * One person's QR as a PNG with their name (and position, and category band) printed under it, so a folder of QR files
 * can be told apart and used as is. Browser only (canvas).
 */
export async function qrPng(qrImage: string, p: { name: string; position: string }, band: Band | null): Promise<Blob> {
  const W = 600, pad = 40, q = W - pad * 2
  const c = document.createElement('canvas')
  const g = c.getContext('2d')!
  await document.fonts?.ready
  const font = (px: number, w: number) => `${w} ${px}px 'Kantumruy Pro', sans-serif`
  // Wrap a text to at most two lines of the width.
  const lines = (text: string, px: number, w: number) => {
    g.font = font(px, w)
    const words = text.split(/\s+/).filter(Boolean)
    const out: string[] = []
    let cur = ''
    for (const word of words) {
      const next = cur ? cur + ' ' + word : word
      if (g.measureText(next).width > W - pad && cur) { out.push(cur); cur = word } else cur = next
    }
    if (cur) out.push(cur)
    return out.slice(0, 2)
  }
  const nameL = lines(p.name, 38, 700)
  const posL = p.position ? lines(p.position, 26, 500) : []
  const bandH = band ? 52 : 0
  c.width = W
  c.height = pad + q + 16 + bandH + (band ? 14 : 0) + nameL.length * 54 + posL.length * 38 + pad
  g.fillStyle = '#FFFFFF'
  g.fillRect(0, 0, c.width, c.height)
  const img = new Image()
  img.src = qrImage
  await img.decode()
  g.drawImage(img, pad, pad, q, q)
  let y = pad + q + 16
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  if (band) {
    g.fillStyle = band.bg
    g.fillRect(pad, y, q, bandH)
    g.fillStyle = band.fg
    g.font = font(26, 700)
    g.fillText(band.km, W / 2, y + bandH / 2 + 2)
    y += bandH + 14
  }
  g.fillStyle = '#000000'
  g.font = font(38, 700)
  for (const l of nameL) { g.fillText(l, W / 2, y + 27); y += 54 }
  g.fillStyle = '#333333'
  g.font = font(26, 500)
  for (const l of posL) { g.fillText(l, W / 2, y + 19); y += 38 }
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('canvas'))), 'image/png'))
}

export const MAX_DAYS = 14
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
  const days = daysOf(date, endDate)
  if (!days.length) return ''
  const at = (d: string) => Date.parse(`${d}T12:00:00+07:00`)
  const a = dateLong(at(days[0]), false)
  if (days.length === 1) return a
  const z = days[days.length - 1]
  if (z.slice(0, 7) === days[0].slice(0, 7)) return a.replace(/^ថ្ងៃទី(\S+)/, (_, d) => `ថ្ងៃទី${d}–${km(z.slice(8))}`)
  return `${a} – ${dateLong(at(z), false)}`
}

