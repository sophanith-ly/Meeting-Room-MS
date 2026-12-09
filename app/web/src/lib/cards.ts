// Attendee cards and QR labels (issue #35). Pure, so it is unit-tested (tests/cards.unit.test.ts).
// The QR is the same as on each person's phone (qrText), so the scanner accepts a printed card too.
import type { Roster } from './attendance'
import { km } from './letter'

export const ROLE_KM: Record<string, string> = { chair: 'អធិបតី', presenter: 'អ្នកធ្វើបទបង្ហាញ', note: 'អ្នកកត់ត្រា', att: 'អ្នកចុះវត្តមាន', member: 'អ្នកចូលរួម', walkin: 'អ្នកចូលរួម' }
const ORDER = ['chair', 'presenter', 'note', 'att', 'member', 'walkin']

export interface CardPerson { key: string; name: string; sub: string; code: string; guest: boolean; declined: boolean }

/** Everyone with an attendance code: staff by role (chair first), then guests. Those who declined start unticked. */
export function cardPeople(r: Pick<Roster, 'people' | 'guests'>): CardPerson[] {
  const staff = r.people
    .filter((p) => !!p.code)
    .sort((a, b) => ORDER.indexOf(a.role) - ORDER.indexOf(b.role) || a.name.localeCompare(b.name, 'km'))
    .map((p) => ({ key: 'u:' + p.uid, name: p.name, sub: ROLE_KM[p.role] ?? ROLE_KM.member, code: p.code!, guest: false, declined: p.reply === 'no' }))
  const guests = (r.guests ?? [])
    .filter((g) => !!g.code)
    .map((g) => ({ key: 'g:' + g.id, name: g.name, sub: g.org || 'ភ្ញៀវកិត្តិយស', code: g.code!, guest: true, declined: false }))
  return [...staff, ...guests]
}

/** "QR-សុខា-ប្រជុំ CPI.png": safe on Windows, Mac and phones. */
export function qrFileName(name: string, title: string) {
  const clean = (s: string) => s.replace(/[\\/:*?"<>|​-‍﻿]/g, '').replace(/\s+/g, ' ').trim()
  return `QR-${clean(name).slice(0, 40)}${title ? '-' + clean(title).slice(0, 40) : ''}.png`
}

/** Portrait card sizes (issue #35). Small: the ID-card size (CR80), 9 per A4 page. Large: 75 × 110 mm, 4 per page.
 * With a template, the bottom `reserve` mm is where the name, role and QR print; the design goes above it.
 * The design guide (designGuide) and the card's CSS both use these numbers. */
export const SIZES = {
  small: { w: 54, h: 86, cols: 3, rows: 3, reserve: 46, qr: 30 },
  large: { w: 75, h: 110, cols: 2, rows: 2, reserve: 58, qr: 36 },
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
  const q = mm(z.qr), qy = top + (H - top - q) / 2 - mm(size === 'small' ? 4 : 5)
  if (qrImage) {
    const img = new Image()
    img.src = qrImage
    await img.decode()
    g.globalAlpha = 0.35
    g.drawImage(img, (W - q) / 2, qy, q, q)
    g.globalAlpha = 1
  }
  g.fillStyle = '#C0392B'
  line(`ទុកទំនេរ ${km(z.reserve)} មម — ឈ្មោះ តួនាទី និង QR`, size === 'small' ? 6 : 7.5, 600, top + mm(4.5))
  g.fillStyle = '#555555'
  g.font = font(size === 'small' ? 10 : 14, 700)
  g.fillText('ឈ្មោះអ្នកចូលរួម', W / 2, qy + q + mm(size === 'small' ? 5 : 7))
  g.font = font(size === 'small' ? 7 : 9.5, 500)
  g.fillText('តួនាទី', W / 2, qy + q + mm(size === 'small' ? 8.5 : 11.5))
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('canvas'))), 'image/png'))
}
