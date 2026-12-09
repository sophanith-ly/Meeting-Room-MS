import { describe, expect, it } from 'vitest'
import { dueDaily, followUp, guestLine, hashOf, listOf, messageOf, tomorrowOf, type SecMeeting } from '../src/security'

const at = (d: string, hm: string) => Date.parse(`${d}T${hm}:00+07:00`)
const meeting = (o: Partial<SecMeeting> = {}): SecMeeting => ({
  status: 'approved', secret: false, title: 'ប្រជុំ CPI', roomName: 'មេគង្គ', bookedByName: 'សុខា',
  slots: [{ start: at('2026-12-10', '10:30'), end: at('2026-12-10', '12:00') }], ...o,
})
const guests = [{ name: 'Ms. Anna Lee', org: 'UNFPA' }, { name: 'Bo', org: '' }]
const evening = at('2026-12-09', '16:00')

describe('security post guest list', () => {
  it('is sent the day before an approved meeting with guests, once', () => {
    expect(tomorrowOf(at('2026-12-09', '23:30'))).toBe('2026-12-10')
    expect(dueDaily(meeting(), guests, null, evening)).toBe(true)
    expect(dueDaily(meeting(), guests, { at: 1, hash: 'x' }, evening)).toBe(false)
    expect(dueDaily(meeting(), [], null, evening)).toBe(false)
    expect(dueDaily(meeting({ status: 'pending' }), guests, null, evening)).toBe(false)
    expect(dueDaily(meeting({ securityNotice: false }), guests, null, evening)).toBe(false)
    expect(dueDaily(meeting(), guests, null, at('2026-12-08', '16:00'))).toBe(false)
  })
  it('is sent again only when what they need changed, and told when cancelled', () => {
    const sent = { at: evening, hash: hashOf(listOf(meeting(), guests)) }
    expect(followUp(meeting(), guests, sent, evening)).toBeNull()
    expect(followUp(meeting(), guests.slice(0, 1), sent, evening)).toBe('again')
    expect(followUp(meeting({ roomName: 'បាយ័ន' }), guests, sent, evening)).toBe('again')
    expect(followUp(meeting({ status: 'cancelled' }), guests, sent, evening)).toBe('cancelled')
    expect(followUp(meeting(), [], sent, evening)).toBe('cancelled')
    expect(followUp(meeting({ status: 'cancelled' }), guests, { ...sent, cancelled: true }, evening)).toBeNull()
    expect(followUp(meeting(), guests.slice(0, 1), null, evening)).toBeNull()
    expect(followUp(meeting(), guests.slice(0, 1), sent, at('2026-12-10', '13:00'))).toBeNull()
  })
  it('never shows a confidential meeting title', () => {
    const l = listOf(meeting({ secret: true, title: 'ប្រជុំសម្ងាត់' }), guests)
    expect(l.title).toBeNull()
    expect(messageOf(l, 'list')).not.toContain('ប្រជុំសម្ងាត់')
  })
  it('the message lists the guests with time and room in Khmer', () => {
    const m = messageOf(listOf(meeting(), guests), 'list')
    expect(m).toContain('ថ្ងៃ ១០ ធ្នូ ២០២៦ · ម៉ោង ១០:៣០–១២:០០')
    expect(m).toContain('បន្ទប់៖ មេគង្គ')
    expect(m).toContain('១. Ms. Anna Lee (UNFPA)\n២. Bo')
    expect(messageOf(listOf(meeting(), guests), 'cancelled')).not.toContain('Anna')
    expect(guestLine(listOf(meeting(), guests))).toBe('Ms. Anna Lee (UNFPA), Bo')
  })
})
