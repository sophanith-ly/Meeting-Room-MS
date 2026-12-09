// Attendee cards and QR labels (issue #35). Pure, so it is unit-tested (tests/cards.unit.test.ts).
// The QR is the same as on each person's phone (qrText), so the scanner accepts a printed card too.
import type { Roster } from './attendance'
import { km } from './letter'

export const ROLE_KM: Record<string, string> = { chair: 'អធិបតី', presenter: 'អ្នកធ្វើបទបង្ហាញ', note: 'អ្នកកត់ត្រា', att: 'អ្នកចុះវត្តមាន', member: 'អ្នកចូលរួម', walkin: 'អ្នកចូលរួម' }

/**
 * Attendee categories (issue #35), the same list as functions/src/cardSet.ts. Each prints as a coloured band above the
 * name, so the hosts see at a glance who is the chair or a guest of honour and take them to their seat.
 * Colours: dark enough for white text, and different from each other in print and for colour-blind readers.
 */
export const CATEGORIES = {
  chair: { km: 'អធិបតី', bg: '#8E1B1B', fg: '#FFFFFF' },
  vip: { km: 'ភ្ញៀវកិត្តិយស', bg: '#D4A017', fg: '#1A1A1A' },
  speaker: { km: 'អ្នកធ្វើបទបង្ហាញ', bg: '#6A1B9A', fg: '#FFFFFF' },
  organizer: { km: 'គណៈកម្មការរៀបចំ', bg: '#1B2A8C', fg: '#FFFFFF' },
  team: { km: 'ក្រុមការងារ', bg: '#0B6E4F', fg: '#FFFFFF' },
  participant: { km: 'អ្នកចូលរួម', bg: '#4A5568', fg: '#FFFFFF' },
  press: { km: 'អ្នកសារព័ត៌មាន', bg: '#C2570C', fg: '#FFFFFF' },
} as const
export type Category = keyof typeof CATEGORIES
export const CATEGORY_LIST = Object.keys(CATEGORIES) as Category[]
const ORDER: Category[] = ['chair', 'vip', 'speaker', 'organizer', 'team', 'participant', 'press']
/** The category a meeting's people start with: from their role, and guests are guests of honour. */
const FROM_ROLE: Record<string, Category> = { chair: 'chair', presenter: 'speaker', note: 'team', att: 'team', member: 'participant', walkin: 'participant' }

/** One person on a card list (cardSets/{id}.people). key: "u:uid" staff, "g:id" meeting guest, "m:…" added by hand. */
export interface SetPerson { key: string; name: string; position: string; category: Category; code: string }

/** A meeting's people with an attendance code, as card-list people; those who declined are left out. */
export function fromRoster(r: Pick<Roster, 'people' | 'guests'>, rankKm: (rank: string) => string): SetPerson[] {
  const staff = r.people
    .filter((p) => !!p.code && p.reply !== 'no')
    .map((p) => ({ key: 'u:' + p.uid, name: p.name, position: rankKm(p.rank), category: FROM_ROLE[p.role] ?? 'participant', code: p.code! }))
  const guests = (r.guests ?? [])
    .filter((g) => !!g.code)
    .map((g) => ({ key: 'g:' + g.id, name: g.name, position: g.org, category: 'vip' as Category, code: g.code! }))
  return sortPeople([...staff, ...guests])
}

/** Chair first, then guests of honour, speakers, organisers, the team, participants and the press; by name within each. */
export const sortPeople = (ps: SetPerson[]) =>
  [...ps].sort((a, b) => ORDER.indexOf(a.category) - ORDER.indexOf(b.category) || a.name.localeCompare(b.name, 'km'))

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

/** Reads "name | position | category" lines (tab or | separated, as pasted from Excel); the category may be its Khmer name. */
export function parsePasted(text: string, newKey: () => string): SetPerson[] {
  const byKm = new Map<string, Category>(CATEGORY_LIST.map((c) => [CATEGORIES[c].km, c]))
  return text.split(/\r?\n/).map((l) => l.split(/\t|\|/).map((x) => x.trim())).filter((c) => c[0]).map(([name, position = '', cat = '']) => ({
    key: newKey(), name: name.slice(0, 120), position: position.slice(0, 120),
    category: (CATEGORY_LIST as string[]).includes(cat) ? (cat as Category) : byKm.get(cat) ?? 'participant', code: '',
  }))
}

/** A random code for someone added by hand (the server keeps it), so their QR shows before saving. */
export function newCode() {
  const b = new Uint8Array(9)
  crypto.getRandomValues(b)
  return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** "QR-សុខា-ប្រជុំ CPI.png": safe on Windows, Mac and phones. */
export function qrFileName(name: string, title: string) {
  const clean = (s: string) => s.replace(/[\\/:*?"<>|​-‍﻿]/g, '').replace(/\s+/g, ' ').trim()
  return `QR-${clean(name).slice(0, 40)}${title ? '-' + clean(title).slice(0, 40) : ''}.png`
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
  g.fillStyle = CATEGORIES.vip.bg
  g.fillRect(0, bandTop, W, mm(L.band))
  g.fillStyle = CATEGORIES.vip.fg
  line('ភ្ញៀវកិត្តិយស (ពណ៌តាមប្រភេទ)', L.pt.band, 700, bandTop + mm(L.band) / 2 + mm(L.pt.band * 0.13))
  g.fillStyle = '#C0392B'
  line(`ទុកទំនេរ ${km(z.reserve)} មម — QR ប្រភេទ ឈ្មោះ និងមុខតំណែង`, size === 'small' ? 6 : 7.5, 600, top + mm(4.5))
  g.fillStyle = '#555555'
  line('ឈ្មោះអ្នកចូលរួម', L.pt.name, 700, yName)
  line('មុខតំណែង', L.pt.pos, 500, yPos)
  line('ស្កេន QR នេះពេលមកដល់', L.pt.hint, 500, yHint)
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('canvas'))), 'image/png'))
}
