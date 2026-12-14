// Main menu, same items, icons and order as the design shell (design/canvas/build/shell.py).
// The desktop sidebar and the phone menu drawer both show it, each filtered by navFor().
import { canBook, canScan } from './roles'
import type { Profile } from './session'

export interface NavItem {
  to: string
  key: string
  d: string
  milestone: string
  later?: boolean
  adminOnly?: boolean
  /** Shown only to people who may book, or take attendance. */
  need?: 'book' | 'scan'
}

export const NAV: NavItem[] = [
  { to: '/', key: 'dashboard', milestone: 'M2', d: 'M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z' },
  { to: '/my-schedule', key: 'myschedule', milestone: 'M4', d: 'M3 5h18v16H3zM3 10h18M8 3v4M16 3v4M9 15l2 2 4-4' },
  { to: '/booking', key: 'booking', milestone: 'M2', need: 'book', d: 'M3 5h18v16H3zM3 10h18M8 3v4M16 3v4M12 13v5M9.5 15.5h5' },
  { to: '/meetings', key: 'meeting', milestone: 'M3', d: 'M14 3H6v18h12V7zM14 3v4h4M8 12h8M8 16h6' },
  { to: '/cards', key: 'cards', milestone: 'M5', d: 'M3 5h18v14H3zM7 9h4v4H7zM14 10h4M14 14h4M7 16h4' },
  { to: '/scan', key: 'scan', milestone: 'M5', need: 'scan', d: 'M3 7V3h4M17 3h4v4M21 17v4h-4M7 21H3v-4M7 12h10' },
  { to: '/leaders', key: 'leaders', milestone: 'M4', d: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1' },
  { to: '/docs', key: 'docs', milestone: 'M3', d: 'M6 2h9l5 5v15H6zM14 2v6h6M9 13h7M9 17h7' },
  { to: '/rooms', key: 'rooms', milestone: 'M1', adminOnly: true, d: 'M4 21h16M6 21V4h12v17M14 12h.01' },
  { to: '/users', key: 'users', milestone: 'M1', adminOnly: true, d: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75' },
  { to: '/services', key: 'services', milestone: 'M2', adminOnly: true, d: 'M17 8h1a4 4 0 0 1 0 8h-1M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4zM6 2v3M10 2v3M14 2v3' },
  { to: '/reports', key: 'reports', milestone: '២', later: true, d: 'M4 20V10M10 20V4M16 20v-7M22 20H2' },
]

/** The menu items this person sees. */
export const navFor = (p: Profile | null) =>
  NAV.filter((n) => (!n.adminOnly || p?.admin) && (n.need !== 'book' || canBook(p)) && (n.need !== 'scan' || canScan(p)))
