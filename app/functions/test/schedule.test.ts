import { describe, expect, it } from 'vitest'
import { noticePath, noticeText, whenKm } from '../src/noticeText'
import { buttonsOf, commandOf, digestText, inRange, MAX_LINES, rangeOf, reminderText, remindable, startingIn, type SchedItem } from '../src/schedule'

const at = (d: string, hm: string) => Date.parse(`${d}T${hm}:00+07:00`)
const NOW = at('2026-12-09', '10:00') // a Wednesday

describe('Telegram commands and reminders (issue #12)', () => {
  it('reads commands, with or without the bot name', () => {
    expect(commandOf('/today')).toBe('today')
    expect(commandOf('/NextWeek@NisBot ')).toBe('nextweek')
    expect(commandOf('/start')).toBeNull()
    expect(commandOf('hello')).toBeNull()
    expect(commandOf(undefined)).toBeNull()
  })
  it('turns a command into Phnom Penh days; weeks run Monday to Sunday', () => {
    expect(rangeOf('today', NOW)).toMatchObject({ from: at('2026-12-09', '00:00'), to: at('2026-12-10', '00:00'), head: 'កាលវិភាគថ្ងៃនេះ — ពុធ ៩ ធ្នូ' })
    expect(rangeOf('tomorrow', NOW)).toMatchObject({ from: at('2026-12-10', '00:00'), to: at('2026-12-11', '00:00') })
    expect(rangeOf('week', NOW)).toMatchObject({ from: at('2026-12-09', '00:00'), to: at('2026-12-14', '00:00') })
    expect(rangeOf('nextweek', NOW)).toMatchObject({ from: at('2026-12-14', '00:00'), to: at('2026-12-21', '00:00'), head: 'កាលវិភាគសប្តាហ៍ក្រោយ (ច័ន្ទ ១៤ ធ្នូ – អាទិត្យ ២០ ធ្នូ)' })
    expect(rangeOf('month', NOW)).toMatchObject({ to: at('2027-01-01', '00:00') })
    // Late evening UTC is already the next day in Phnom Penh.
    expect(rangeOf('today', Date.parse('2026-12-09T20:00:00Z')).from).toBe(at('2026-12-10', '00:00'))
  })
  const item = (d: string, s: string, e: string, title: string, place = ''): SchedItem => ({ start: at(d, s), end: at(d, e), title, place, kind: 'meeting' })
  it('lists items by day in Khmer, and answers even when empty', () => {
    const list = inRange([item('2026-12-10', '14:00', '15:00', 'ខ'), item('2026-12-09', '09:00', '10:30', 'ក', 'មេគង្គ'), item('2026-12-20', '09:00', '10:00', 'ក្រៅ')], at('2026-12-09', '00:00'), at('2026-12-14', '00:00'))
    expect(list.map((i) => i.title)).toEqual(['ក', 'ខ'])
    expect(digestText('សប្តាហ៍នេះ', list)).toBe('📅 សប្តាហ៍នេះ\n\n— ពុធ ៩ ធ្នូ —\n• ០៩:០០–១០:៣០ ក · មេគង្គ\n\n— ព្រហស្បតិ៍ ១០ ធ្នូ —\n• ១៤:០០–១៥:០០ ខ')
    expect(digestText('ថ្ងៃនេះ', [list[0]])).toBe('📅 ថ្ងៃនេះ\n• ០៩:០០–១០:៣០ ក · មេគង្គ')
    expect(digestText('ថ្ងៃនេះ', [])).toContain('គ្មាន')
    const many = Array.from({ length: MAX_LINES + 3 }, () => item('2026-12-09', '09:00', '10:00', 'x'))
    expect(digestText('h', many)).toMatch(/… និង ៣ ទៀត$/)
  })
  it('reminds 25–30 minutes ahead, only those still coming, with https buttons only', () => {
    const slots = [{ start: NOW + 24 * 60e3, end: NOW + 3600e3 }, { start: NOW + 25 * 60e3, end: NOW + 3600e3 }, { start: NOW + 30 * 60e3, end: NOW + 3600e3 }]
    expect(startingIn(slots, NOW + 25 * 60e3, NOW + 30 * 60e3)).toEqual([slots[1]])
    expect(remindable({ reply: 'no' }, false)).toBe(false)
    expect(remindable({ reply: 'del' }, false)).toBe(false)
    expect(remindable({ reply: 'yes', cancelled: true }, false)).toBe(false)
    expect(remindable({ reply: 'no' }, true)).toBe(true)
    expect(remindable({ reply: 'wait' }, false)).toBe(true)
    expect(buttonsOf([{ text: 'ផែនទី', url: 'https://maps.app/x' }, { text: 'ឯកសារ', url: 'http://localhost:5174/x' }, { text: 'Link', url: null }])).toEqual({ inline_keyboard: [[{ text: 'ផែនទី', url: 'https://maps.app/x' }]] })
    expect(buttonsOf([{ text: 'x', url: '' }])).toBeUndefined()
    expect(reminderText({ start: at('2026-12-09', '10:30'), end: at('2026-12-09', '12:00'), title: 'ប្រជុំ', place: 'មេគង្គ' }, false)).toBe('⏰ ៣០ នាទីទៀត៖ «ប្រជុំ»\nម៉ោង ១០:៣០–១២:០០\nបន្ទប់៖ មេគង្គ')
  })
  it('notices read as in the app, with no title for a confidential meeting', () => {
    expect(noticeText('invited', { title: 'ប្រជុំ CPI', start: at('2026-12-10', '09:00'), room: 'មេគង្គ' })).toBe('អ្នកត្រូវបានអញ្ជើញ៖ «ប្រជុំ CPI» ព្រហស្បតិ៍ ១០ ធ្នូ ០៩:០០ មេគង្គ')
    expect(noticeText('cancelled', { title: null })).toBe('«ប្រជុំសម្ងាត់» ត្រូវបានលុប')
    expect(noticeText('invite-reply', { who: 'សុខា', reply: 'no', title: 'x' })).toBe('សុខា ឆ្លើយ «បដិសេធ» ចំពោះ «x»')
    expect(noticeText('task-new', { by: 'ក', title: 't', due: '2026-12-20' })).toBe('ក ចាត់ការងារឲ្យអ្នក៖ «t» ផុតកំណត់ អាទិត្យ ២០ ធ្នូ')
    expect(noticeText('no-such-kind', {})).toBeNull()
    expect(whenKm(at('2026-12-09', '17:05'))).toBe('ពុធ ៩ ធ្នូ ១៧:០៥')
    expect(noticePath('minutes-shared', 'B')).toBe('/meetings/B?tab=min')
    expect(noticePath('entry-logged', null)).toBe('/my-schedule')
    expect(noticePath('security-list', 'B')).toBeNull()
  })
})
