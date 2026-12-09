import { describe, expect, it } from 'vitest'
import { agendaPlan, changesOf, cleanMeeting, isOrganiser, meetingErrors } from '../src/meeting'

const at = (hm: string) => Date.parse(`2027-03-04T${hm}:00+07:00`)

describe('cleanMeeting', () => {
  it('keeps the first of duplicate invitees and only one chair', () => {
    const m = cleanMeeting({ invitees: [{ uid: 'a', role: 'chair' }, { uid: 'a', role: 'note' }, { uid: 'b', role: 'chair' }, { uid: 'c', role: 'boss' }, { uid: '../x', role: 'member' }] })
    expect(m.invitees).toEqual([{ uid: 'a', role: 'chair' }, { uid: 'b', role: 'member' }, { uid: 'c', role: 'member' }])
  })
  it('drops empty guests and agenda items, and reads the reply-by time as Phnom Penh time', () => {
    const m = cleanMeeting({ guests: [{ name: ' Anna Lee ', org: 'UNFPA' }, { name: '' }], agenda: [{ topic: 'Open', min: 10 }, { topic: '' }, { topic: 'Bad', min: -3 }], replyBy: '2027-03-03T17:00' })
    expect(m.guests).toEqual([{ name: 'Anna Lee', org: 'UNFPA' }])
    expect(m.agenda.map((a) => a.min)).toEqual([10, 0])
    expect(m.replyBy).toBe(Date.parse('2027-03-03T10:00:00Z'))
    expect(cleanMeeting({ replyBy: 'tomorrow' }).replyBy).toBeNull()
  })
})

describe('meetingErrors', () => {
  it('needs minutes on every item and a reply-by before the start', () => {
    const m = cleanMeeting({ agenda: [{ topic: 'x', min: 0 }], replyBy: '2027-03-04T11:00' })
    expect(meetingErrors(m, at('10:30'))).toEqual(['item-minutes', 'reply-after-start'])
    expect(meetingErrors(cleanMeeting({ agenda: [{ topic: 'x', min: 5 }] }), at('10:30'))).toEqual([])
  })
})

describe('agendaPlan', () => {
  it('works out start times and warns when the agenda runs past the booking', () => {
    const p = agendaPlan([{ min: 10 }, { min: 30 }, { min: 55 }], at('10:30'), at('12:00'))
    expect(p.starts).toEqual([at('10:30'), at('10:40'), at('11:10')])
    expect(p).toMatchObject({ total: 95, booked: 90, over: true })
    expect(agendaPlan([{ min: 90 }], at('10:30'), at('12:00')).over).toBe(false)
  })
})

describe('changesOf', () => {
  it('reports time and room moves only', () => {
    const a = { start: 1, end: 2, roomName: 'Angkor' }
    expect(changesOf(a, { ...a })).toEqual([])
    expect(changesOf(a, { start: 1, end: 3, roomName: 'Bayon' })).toEqual(['time', 'room'])
  })
})

describe('isOrganiser', () => {
  it('is the booker, the leader it is for, or Admin', () => {
    const b = { bookedBy: 'sec', onBehalfOf: 'dg' }
    expect(['sec', 'dg', 'x'].map((u) => isOrganiser(b, u, false))).toEqual([true, true, false])
    expect(isOrganiser(b, 'x', true)).toBe(true)
  })
})
