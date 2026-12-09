// Attendee cards and QR labels (issue #35). Pure, so it is unit-tested (tests/cards.unit.test.ts).
// The QR is the same as on each person's phone (qrText), so the scanner accepts a printed card too.
import type { Roster } from './attendance'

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

/** Portrait card sizes (issue #35). Small: the ID-card size (CR80), 9 per A4 page. Large: 100 × 140 mm, 4 per page. */
export const SIZES = {
  small: { w: 54, h: 86, cols: 3, rows: 3, px: '638 × 1016' },
  large: { w: 100, h: 140, cols: 2, rows: 2, px: '1181 × 1654' },
} as const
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
