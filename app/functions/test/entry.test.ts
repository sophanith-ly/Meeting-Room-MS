import { describe, expect, it } from 'vitest'
import { cleanEntry, detailReaders, entryErrors, mayChange, mayWriteFor, restorable, slotsOf } from '../src/entry'

const ok = { kind: 'EX', privacy: 'pub', date: '2027-03-04', start: '14:00', end: '16:00', title: 'សិក្ខាសាលា ក្រសួងផែនការ', place: 'ក្រសួងផែនការ' }

describe('cleanEntry', () => {
  it('keeps known values and drops unknown ones', () => {
    const e = cleanEntry({ ...ok, kind: 'party', privacy: 'world', owner: '../x', depts: ['eco'] })
    expect(e.kind).toBe('IN')
    expect(e.privacy).toBe('pub')
    expect(e.owner).toBeNull()
    expect(e.depts).toEqual([]) // only kept for department-only entries
    expect(e.endDate).toBe('2027-03-04')
  })
  it('a personal busy entry is always confidential', () => {
    expect(cleanEntry({ ...ok, kind: 'PB', privacy: 'pub' }).privacy).toBe('sec')
  })
  it('keeps the link only for online entries, and the place only for the others', () => {
    expect(cleanEntry({ ...ok, kind: 'ON', link: 'https://meet.example/abc' })).toMatchObject({ link: 'https://meet.example/abc', place: '' })
    expect(cleanEntry({ ...ok, link: 'https://meet.example/abc' })).toMatchObject({ link: '', place: 'ក្រសួងផែនការ' })
  })
  it('keeps each chosen department once', () => {
    expect(cleanEntry({ ...ok, privacy: 'dept', depts: ['eco', 'pop', 'eco', 7, 'a b'] }).depts).toEqual(['eco', 'pop'])
  })
})

describe('entryErrors', () => {
  it('accepts a complete entry', () => {
    expect(entryErrors(cleanEntry(ok))).toEqual([])
  })
  it('needs a topic, a valid date and time, and the end after the start', () => {
    expect(entryErrors(cleanEntry({ ...ok, title: ' ' }))).toEqual(['title-missing'])
    expect(entryErrors(cleanEntry({ ...ok, date: '4/3/2027' }))).toContain('date-bad')
    expect(entryErrors(cleanEntry({ ...ok, end: '13:00' }))).toEqual(['end-before-start'])
    expect(entryErrors(cleanEntry({ ...ok, start: '25:00' }))).toEqual(['time-bad'])
  })
  it('limits multi-day entries to 14 days and needs departments for department-only', () => {
    expect(entryErrors(cleanEntry({ ...ok, endDate: '2027-03-03' }))).toEqual(['end-date-before'])
    expect(entryErrors(cleanEntry({ ...ok, endDate: '2027-03-18' }))).toEqual(['too-many-days'])
    expect(entryErrors(cleanEntry({ ...ok, endDate: '2027-03-17' }))).toEqual([])
    expect(entryErrors(cleanEntry({ ...ok, privacy: 'dept' }))).toEqual(['depts-missing'])
  })
  it('an online link must be https', () => {
    expect(entryErrors(cleanEntry({ ...ok, kind: 'ON', link: 'http://x.example' }))).toEqual(['link-bad'])
  })
})

describe('slotsOf', () => {
  it('gives one slot per day with the same hours, in Phnom Penh time', () => {
    const s = slotsOf(cleanEntry({ ...ok, endDate: '2027-03-06' }))
    expect(s).toHaveLength(3)
    expect(s[0]).toEqual({ start: Date.parse('2027-03-04T07:00:00Z'), end: Date.parse('2027-03-04T09:00:00Z') })
    expect(s[2].start).toBe(Date.parse('2027-03-06T07:00:00Z'))
  })
})

describe('who may write and read', () => {
  const staff = { uid: 'a', admin: false, perms: {} }
  it('anyone logs for themselves; logging for someone else needs can_book_on_behalf or Admin', () => {
    expect(mayWriteFor(staff, 'a')).toBe(true)
    expect(mayWriteFor(staff, 'dg')).toBe(false)
    expect(mayWriteFor({ ...staff, perms: { can_book_on_behalf: true } }, 'dg')).toBe(true)
    expect(mayWriteFor({ ...staff, admin: true }, 'dg')).toBe(true)
  })
  it('the owner, whoever logged it and an Admin may change an entry', () => {
    const e = { owner: 'dg', createdBy: 'asst' }
    expect(mayChange({ uid: 'dg', admin: false }, e)).toBe(true)
    expect(mayChange({ uid: 'asst', admin: false }, e)).toBe(true)
    expect(mayChange({ uid: 'other', admin: false }, e)).toBe(false)
    expect(mayChange({ uid: 'other', admin: true }, e)).toBe(true)
  })
  it('readers: owner and logger, plus every Deputy Director over the chosen departments for department-only', () => {
    const ddg = { eco: ['ddg1'], pop: ['ddg1', 'ddg3'], soc: ['ddg2'], ict: [] }
    expect(detailReaders('dg', 'asst', 'dept', ['eco', 'pop', 'ict'], ddg)).toEqual(['dg', 'asst', 'ddg1', 'ddg3'])
    expect(detailReaders('dg', 'dg', 'sec', ['eco'], ddg)).toEqual(['dg'])
    expect(detailReaders('dg', 'dg', 'pub', [], ddg)).toEqual(['dg'])
  })
  it('a deleted entry can be restored for 30 days', () => {
    const t0 = Date.parse('2027-03-01T00:00:00Z')
    expect(restorable(t0, t0 + 29 * 86400e3)).toBe(true)
    expect(restorable(t0, t0 + 30 * 86400e3)).toBe(false)
  })
})
