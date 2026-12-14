export interface Staff {
  id: string
  staffId?: string
  title?: string
  /** 'm' ប្រុស, 'f' ស្រី; missing or '' when not known. */
  gender?: string
  name?: string
  nameLatin?: string
  rank?: string
  dept?: string
  office?: string
  phone?: string
  email?: string
  role?: string
  admin?: boolean
  perms?: Record<string, boolean>
  active?: boolean
  telegramChatId?: number
  /** For an assistant: the leaders they work for. */
  assists?: string[]
  /** The photo (issue #3): a link to staffPhotos/{id}.jpg, recorded by syncStaffPhotos. */
  photoUrl?: string
}
export interface Dept {
  code: string
  nameKm?: string
  nameEn?: string
  order?: number
  offices?: { nameKm: string; nameEn?: string }[]
  /** Up to three Deputy Directors over the department. Older data has the single ddgStaffId. */
  ddgStaffIds?: string[]
  ddgStaffId?: string
}

/** A department may have up to three Deputy Directors over it (same as functions/src/structure.ts). */
export const MAX_DDGS = 3
/** The deputies over a department: the ddgStaffIds list, or the single field older data has. */
export const deptDdgs = (d?: Dept | null): string[] =>
  !d ? [] : Array.isArray(d.ddgStaffIds) ? [...new Set(d.ddgStaffIds.filter(Boolean))] : d.ddgStaffId ? [d.ddgStaffId] : []
