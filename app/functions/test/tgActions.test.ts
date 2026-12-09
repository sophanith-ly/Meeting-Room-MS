import { describe, expect, it } from 'vitest'
import { actOf, dataOf, decideRow, doneText, errText, inviteRow, requestText, withRow } from '../src/tgActions'

const at = (d: string, hm: string) => Date.parse(`${d}T${hm}:00+07:00`)

describe('Telegram buttons (issue #13)', () => {
  it('packs an action into callback data under 64 bytes and reads it back', () => {
    const id = 'aB3dE6gH9jK2mN5pQ8sT'
    for (const a of [{ kind: 'inv', yes: true, id }, { kind: 'bk', yes: false, id }] as const) {
      expect(dataOf(a).length).toBeLessThanOrEqual(64)
      expect(actOf(dataOf(a))).toEqual(a)
    }
    expect(actOf('inv:y:../users/x')).toBeNull()
    expect(actOf('bk:maybe:x')).toBeNull()
    expect(actOf(42)).toBeNull()
  })
  it('puts the action buttons above the link buttons', () => {
    const m = withRow({ inline_keyboard: [[{ text: 'បើកក្នុងប្រព័ន្ធ', url: 'https://x' }]] }, inviteRow('B1'))
    expect(m!.inline_keyboard.map((r) => r.map((b) => b.text))).toEqual([['ចូលរួម', 'មិនចូលរួម'], ['បើកក្នុងប្រព័ន្ធ']])
    expect(withRow(undefined, decideRow('B1'))!.inline_keyboard[0][1]).toEqual({ text: 'បដិសេធ', callback_data: 'bk:n:B1' })
  })
  it('says what was done, and why something could not be', () => {
    expect(doneText({ kind: 'inv', yes: false, id: 'x' }, 'ទៅខេត្ត')).toBe('❌ បានឆ្លើយ៖ មិនចូលរួម — ទៅខេត្ត')
    expect(doneText({ kind: 'bk', yes: true, id: 'x' })).toBe('✅ បានអនុម័ត')
    expect(errText('not-pending')).toContain('សម្រេចរួចហើយ')
    expect(errText('weird')).toContain('សាកក្នុងប្រព័ន្ធ')
  })
  it('never shows a confidential title to approvers', () => {
    const slots = [{ start: at('2026-12-10', '09:00'), end: at('2026-12-10', '10:30') }]
    expect(requestText({ title: 'ប្រជុំ CPI', secret: false, slots, roomName: 'មេគង្គ', forName: 'សុខា' })).toBe('📝 សំណើកក់បន្ទប់៖ «ប្រជុំ CPI»\nព្រហស្បតិ៍ ១០ ធ្នូ ០៩:០០–១០:៣០ · មេគង្គ\nសម្រាប់៖ សុខា')
    expect(requestText({ title: null, secret: true, slots: [...slots, slots[0]], roomName: null })).toBe('📝 សំណើកក់បន្ទប់៖ «ប្រជុំសម្ងាត់»\nព្រហស្បតិ៍ ១០ ធ្នូ ០៩:០០–១០:៣០ (២ ថ្ងៃ)')
  })
})
