import { describe, expect, it } from 'vitest'
import { copyToYear, groupHolidays, parseHolidayLines, rangeLabel } from '../web/src/lib/holidays'
import { roomErrors, emptyRoom, settingError, SETTINGS } from '../web/src/lib/rooms'

describe('parseHolidayLines', () => {
  it('reads Khmer digits and month names, dash lists and ranges', () => {
    const [a] = parseHolidayLines('១៤-១៥-១៦ មេសា ២០២៧ ពិធីបុណ្យចូលឆ្នាំថ្មី', 2027)
    expect(a.dates).toEqual(['2027-04-14', '2027-04-15', '2027-04-16'])
    expect(a.name).toBe('ពិធីបុណ្យចូលឆ្នាំថ្មី')
    const [b] = parseHolidayLines('14–16 April Khmer New Year', 2027)
    expect(b.dates).toEqual(['2027-04-14', '2027-04-15', '2027-04-16'])
  })
  it('uses the given year, accepts ISO lines and comma lists', () => {
    const r = parseHolidayLines('9 Nov Independence Day\n2027-01-07 Victory Day\n1, 3 May Test', 2028)
    expect(r[0].dates).toEqual(['2028-11-09'])
    expect(r[1].dates).toEqual(['2027-01-07'])
    expect(r[2].dates).toEqual(['2028-05-01', '2028-05-03'])
  })
  it('flags bad lines instead of guessing', () => {
    const r = parseHolidayLines('hello\n31 កុម្ភៈ ២០២៧ x\n\n', 2027)
    expect(r.map((x) => x.error)).toEqual(['format', 'date'])
  })
})

describe('groups and labels', () => {
  it('joins consecutive days with the same name', () => {
    const g = groupHolidays([
      { date: '2027-04-15', name: 'NY' }, { date: '2027-04-14', name: 'NY' }, { date: '2027-04-16', name: 'NY' }, { date: '2027-05-01', name: 'Labour' },
    ])
    expect(g.map((x) => [x.start, x.end])).toEqual([['2027-04-14', '2027-04-16'], ['2027-05-01', '2027-05-01']])
    expect(rangeLabel('2027-04-14', '2027-04-16', 'km')).toBe('១៤–១៦ មេសា')
    expect(rangeLabel('2027-04-30', '2027-05-02', 'en')).toBe('30 Apr – 2 May')
  })
  it('copies last year to the same dates, dropping 29 Feb', () => {
    expect(copyToYear([{ date: '2028-02-29', name: 'x' }, { date: '2028-11-09', name: 'y' }], 2029)).toEqual([{ date: '2029-11-09', name: 'y' }])
  })
})

describe('room and settings checks', () => {
  it('needs a unique name and sane seats and map link', () => {
    expect(roomErrors({ ...emptyRoom(), name: 'Angkor' }, [])).toEqual([])
    expect(roomErrors({ ...emptyRoom(), name: 'angkor ' }, ['Angkor'])).toEqual(['nameTaken'])
    expect(roomErrors({ ...emptyRoom(), name: 'A', seats: 0, mapUrl: 'http://x' }, [])).toEqual(['seats', 'mapUrl'])
  })
  it('checks setting ranges and the time', () => {
    const buffer = SETTINGS.find((s) => s.key === 'bufferMin')!
    const time = SETTINGS.find((s) => s.time)!
    expect(settingError(buffer, 15)).toBe(false)
    expect(settingError(buffer, 500)).toBe(true)
    expect(settingError(time, '6:00')).toBe(true)
    expect(settingError(time, '06:00')).toBe(false)
  })
})
