import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto'

export const CODE_TTL_MS = 5 * 60 * 1000
export const RESEND_AFTER_MS = 60 * 1000
export const MAX_ATTEMPTS = 5

export interface CodeRecord {
  hash: string
  salt: string
  expiresAt: number
  sentAt: number
  attempts: number
  used: boolean
}

export type CheckResult = 'ok' | 'missing' | 'expired' | 'locked' | 'wrong'

export function newCode(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, '0')
}

export function hashCode(code: string, salt: string): string {
  return createHash('sha256').update(salt + ':' + code).digest('hex')
}

export function makeRecord(code: string, now: number): CodeRecord {
  const salt = randomBytes(16).toString('hex')
  return { hash: hashCode(code, salt), salt, expiresAt: now + CODE_TTL_MS, sentAt: now, attempts: 0, used: false }
}

export function canResend(rec: CodeRecord | undefined, now: number): boolean {
  return !rec || rec.used || now - rec.sentAt >= RESEND_AFTER_MS
}

export function checkCode(rec: CodeRecord | undefined, code: string, now: number): CheckResult {
  if (!rec || rec.used) return 'missing'
  if (now > rec.expiresAt) return 'expired'
  if (rec.attempts >= MAX_ATTEMPTS) return 'locked'
  const a = Buffer.from(hashCode(code, rec.salt), 'hex')
  const b = Buffer.from(rec.hash, 'hex')
  return a.length === b.length && timingSafeEqual(a, b) ? 'ok' : 'wrong'
}
