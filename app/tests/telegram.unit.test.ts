import { describe, expect, it, vi } from 'vitest'

// notices.ts opens Firebase on import; the link logic needs none of it.
vi.mock('../web/src/lib/firebase', () => ({ db: {}, auth: {}, functions: {}, storage: {} }))
vi.mock('../web/src/lib/session', () => ({ profile: { value: null } }))
import { NOTICE_KM, RANK_KM } from '../functions/src/noticeText'
import { bkKm } from '../web/src/lib/i18n-booking'
import { noticeLink } from '../web/src/lib/notices'
import { noticePath } from '../functions/src/noticeText'

// The bot sends the same Khmer notice texts as the app shows (issue #12). Change one, change both.
describe('Telegram notice texts match the app', () => {
  it('every notice kind has the same Khmer text', () => {
    expect(NOTICE_KM).toEqual(bkKm.n)
  })
  it('rank names match', async () => {
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined })
    const { i18n } = await import('../web/src/lib/i18n')
    expect(RANK_KM).toEqual((i18n.global.messages.value as Record<string, { rank: Record<string, string> }>).km.rank)
  })
  it('links lead to the same pages', () => {
    for (const kind of Object.keys(NOTICE_KM)) for (const b of ['B1', null]) expect(noticePath(kind, b)).toBe(noticeLink({ kind, bookingId: b }))
  })
})
