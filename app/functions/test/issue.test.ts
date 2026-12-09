import { describe, expect, it } from 'vitest'
import { canMove, cleanIssue, issueErrors, maintText, photoOk } from '../src/issue'

describe('cleanIssue', () => {
  it('keeps known values and drops unknown ones', () => {
    const i = cleanIssue({ roomId: 'bayon', kind: 'fire', note: '  ម៉ាស៊ីនត្រជាក់  ', bookingId: '../x', extra: 1 }, 'u1')
    expect(i).toEqual({ roomId: 'bayon', kind: 'other', note: 'ម៉ាស៊ីនត្រជាក់', photo: null, bookingId: null })
    expect(cleanIssue({ roomId: 'a/b' }, 'u1').roomId).toBe('')
    expect(cleanIssue({ note: 'x'.repeat(900) }, 'u1').note).toHaveLength(500)
  })
  it('accepts only a photo from the reporter’s own folder', () => {
    expect(photoOk('roomIssues/u1/abc-123.jpg', 'u1')).toBe(true)
    expect(photoOk('roomIssues/u2/abc.jpg', 'u1')).toBe(false)
    expect(photoOk('roomIssues/u1/../u2/abc.jpg', 'u1')).toBe(false)
    expect(photoOk('roomIssues/u1/abc.pdf', 'u1')).toBe(false)
    expect(cleanIssue({ roomId: 'r', photo: 'letters/x.jpg' }, 'u1').photo).toBeNull()
  })
})

describe('issueErrors', () => {
  it('needs a room, and a few words for "other"', () => {
    expect(issueErrors(cleanIssue({ roomId: 'r', kind: 'ac' }, 'u'))).toEqual([])
    expect(issueErrors(cleanIssue({ kind: 'other' }, 'u'))).toEqual(['room-missing', 'note-missing'])
  })
})

describe('canMove', () => {
  it('new → sent / blocked / fixed; sent → blocked / fixed; blocked → fixed; fixed is closed', () => {
    expect(['sent', 'blocked', 'fixed'].map((a) => canMove('new', a as never))).toEqual([true, true, true])
    expect(['sent', 'blocked', 'fixed'].map((a) => canMove('sent', a as never))).toEqual([false, true, true])
    expect(['sent', 'blocked', 'fixed'].map((a) => canMove('blocked', a as never))).toEqual([false, false, true])
    expect(['sent', 'blocked', 'fixed'].map((a) => canMove('fixed', a as never))).toEqual([false, false, false])
  })
})

describe('maintText', () => {
  it('says the room, the kind, the note and who reported it, in Phnom Penh time', () => {
    const s = maintText({ roomName: 'បាយ័ន', kind: 'ac', note: 'មិនត្រជាក់', byName: 'សុខា', at: Date.parse('2026-12-09T02:20:00Z') })
    expect(s).toBe('បញ្ហាបន្ទប់៖ បាយ័ន\nប្រភេទ៖ ម៉ាស៊ីនត្រជាក់\nពិពណ៌នា៖ មិនត្រជាក់\nរាយការណ៍ដោយ សុខា · 2026-12-09 09:20')
  })
})
