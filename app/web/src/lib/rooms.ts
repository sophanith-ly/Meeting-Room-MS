// Rooms and booking-rule settings (spec M1 feature 4). Labels live in i18n under rm.*.

export const EQUIPMENT = ['screen', 'projector', 'mic', 'video', 'whiteboard', 'sound', 'tv', 'stage'] as const
export const BOOK_RULES = ['all', 'leaders', 'dg'] as const

export interface Room {
  name: string
  floor: string
  seats: number
  equipment: string[]
  mapUrl: string
  bookRule: (typeof BOOK_RULES)[number]
  active: boolean
}

export const emptyRoom = (): Room => ({ name: '', floor: '', seats: 10, equipment: [], mapUrl: '', bookRule: 'all', active: true })

/** Field keys with a problem (rm.err.<key>). Firestore rules check the same limits. */
export function roomErrors(r: Room, otherNames: string[]): string[] {
  const e: string[] = []
  const name = r.name.trim()
  if (!name || name.length > 60) e.push('name')
  else if (otherNames.some((n) => n.trim().toLowerCase() === name.toLowerCase())) e.push('nameTaken')
  if (!Number.isInteger(r.seats) || r.seats < 1 || r.seats > 1000) e.push('seats')
  if (r.floor.length > 20) e.push('floor')
  if (r.mapUrl && !/^https:\/\/\S+$/.test(r.mapUrl.trim())) e.push('mapUrl')
  return e
}

export interface SettingDef {
  key: string
  def: number | string
  unit: string // rm.unit.<unit>, '' for none
  min?: number
  max?: number
  time?: boolean
}

// Same rows and defaults as the design's "Booking rules" card.
export const SETTINGS: SettingDef[] = [
  { key: 'bufferMin', def: 15, unit: 'min', min: 0, max: 120 },
  { key: 'horizonDays', def: 90, unit: 'days', min: 1, max: 730 },
  { key: 'maxHours', def: 9, unit: 'hours', min: 1, max: 24 },
  { key: 'approvalReminderHours', def: 4, unit: 'hours', min: 1, max: 72 },
  { key: 'urgentHours', def: 24, unit: 'hours', min: 1, max: 168 },
  { key: 'lateMin', def: 10, unit: 'min', min: 1, max: 120 },
  { key: 'noShowMin', def: 15, unit: 'min', min: 1, max: 120 },
  { key: 'noShowLimit', def: 3, unit: 'times', min: 1, max: 50 },
  { key: 'noShowPenaltyDays', def: 30, unit: 'days', min: 0, max: 365 },
  { key: 'dailySummary', def: '06:00', unit: '', time: true },
  { key: 'backupDays', def: 30, unit: 'days', min: 7, max: 365 },
]

export type Settings = Record<string, number | string>
export const defaultSettings = (): Settings => Object.fromEntries(SETTINGS.map((s) => [s.key, s.def]))

export function settingError(s: SettingDef, v: number | string): boolean {
  if (s.time) return !/^([01]\d|2[0-3]):[0-5]\d$/.test(String(v))
  return !Number.isInteger(v) || (v as number) < (s.min ?? 0) || (v as number) > (s.max ?? Infinity)
}
