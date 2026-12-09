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

/** Cards per A4 page and QR labels per page, for the page count shown before printing. */
export const PER_PAGE = { cards: 8, labels: 24 } as const
export const pagesFor = (n: number, mode: keyof typeof PER_PAGE) => Math.ceil(n / PER_PAGE[mode])
