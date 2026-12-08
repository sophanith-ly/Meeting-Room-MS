export interface Staff {
  id: string
  staffId?: string
  title?: string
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
}
export interface Dept {
  code: string
  nameKm?: string
  nameEn?: string
}
