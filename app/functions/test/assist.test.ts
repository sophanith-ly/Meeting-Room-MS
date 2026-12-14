import { describe, expect, it } from 'vitest'
import { assistsFrom } from '../src/assist'
import { mayWriteFor } from '../src/entry'
import { checkEdit, cleanEdit } from '../src/staff'

const users = [
  { id: 'dg', data: { name: 'អគ្គនាយក', rank: 'dg' } },
  { id: 'chair', data: { name: 'ប្រធាន', rank: 'chair' } },
  { id: 'old', data: { name: 'ចាស់', rank: 'ddg', active: false } },
  { id: 'st', data: { name: 'មន្ត្រី', rank: 'staff' } },
]
const e = (o: Record<string, unknown>) => cleanEdit({ name: 'ជំនួយការ', rank: 'assistant', dept: 'K', phone: '012 777 777', ...o })

describe('assistants and their leaders', () => {
  it('an assistant may be linked to several active leaders', () => {
    const r = checkEdit('as', e({ assists: ['dg', 'chair', 'dg'] }), {}, users, new Set(['K']))
    expect(r.issues).toEqual([])
    expect(r.data?.assists).toEqual(['dg', 'chair'])
    expect(r.changes).toContain('assists')
  })
  it('not to staff, people who left, or themself', () => {
    expect(checkEdit('as', e({ assists: ['st', 'old', 'as'] }), {}, users, new Set(['K'])).issues.map((i) => i.value)).toEqual(['មន្ត្រី', 'ចាស់', 'as'])
  })
  it('the link is dropped when the rank is not assistant', () => {
    const r = checkEdit('as', e({ rank: 'staff', assists: ['dg'] }), { assists: ['dg'] }, users, new Set(['K']))
    expect(r.data?.assists).toEqual([])
    expect(r.changes).toContain('assists')
    expect(assistsFrom({ rank: 'staff', assists: ['dg'] })).toEqual([])
    expect(assistsFrom({ rank: 'assistant', assists: ['dg'] })).toEqual(['dg'])
  })
  it('the same leaders in another order is no change', () => {
    expect(checkEdit('as', e({ assists: ['chair', 'dg'] }), { name: 'ជំនួយការ', rank: 'assistant', dept: 'K', phone: '+85512777777', assists: ['dg', 'chair'], title: '', nameLatin: '', office: '', email: '' }, users, new Set(['K'])).changes).toEqual([])
  })
  it('an assistant logs schedule entries for their own leaders only', () => {
    const me = { uid: 'as', admin: false, perms: {} }
    expect(mayWriteFor(me, 'dg', ['dg'])).toBe(true)
    expect(mayWriteFor(me, 'chair', ['dg'])).toBe(false)
    expect(mayWriteFor({ ...me, perms: { can_book_on_behalf: true } }, 'chair', [])).toBe(true)
  })
})
