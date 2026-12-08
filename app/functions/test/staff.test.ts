import { describe, expect, it } from 'vitest'
import { cleanRows, planImport, type StaffRow } from '../src/staff'

const row = (n: number, o: Partial<StaffRow> = {}): StaffRow => ({
  row: n + 1, staffId: `NIS-${String(n).padStart(4, '0')}`, title: 'លោក', name: `បុគ្គលិក ${n}`, nameLatin: '', rank: 'មន្ត្រី', dept: 'POP',
  office: '', phone: `0${12000000 + n}`, telegram: '', email: '', role: 'អ្នកប្រើ', note: '', ...o,
})
const pop = [{ id: 'POP', data: { code: 'POP', nameKm: 'ស្ថិតិប្រជាសាស្ត្រ' } }]

describe('planImport', () => {
  it('takes 300 rows at once with none lost', () => {
    const staff = Array.from({ length: 300 }, (_, i) => row(i + 1))
    const p = planImport(staff, [], [], pop, 'admin')
    expect(p.stats).toMatchObject({ ready: 300, new: 300, errors: 0 })
    expect(p.rows.every((r) => r.data?.phone && String(r.data.phone).startsWith('+855'))).toBe(true)
  })

  it('gives a reason per bad row and keeps the good ones', () => {
    const p = planImport([
      row(1), row(2, { phone: '012000001' }), row(3, { rank: 'boss' }), row(4, { dept: 'XYZ' }), row(5, { staffId: 'NIS-0001' }),
      row(6, { name: '', email: 'nope' }), row(7, { role: 'king' }),
    ], [], [], pop, 'admin')
    const issues = Object.fromEntries(p.rows.map((r) => [r.row, r.issues.map((i) => i.code)]))
    expect(issues[2]).toEqual([])
    expect(issues[3]).toEqual(['phone-dup'])
    expect(issues[4]).toEqual(['rank-bad'])
    expect(issues[5]).toEqual(['dept-bad'])
    expect(issues[6]).toEqual(['id-dup'])
    expect(issues[7]).toEqual(['name-missing', 'email-bad'])
    expect(issues[8]).toEqual(['role-bad'])
    expect(p.stats).toMatchObject({ ready: 1, errors: 6 })
  })

  it('skips the template example row and accepts departments from the file', () => {
    const p = planImport([row(1, { note: 'ឧទាហរណ៍ — លុបជួរនេះ' }), row(2, { dept: 'ECO' })], [{ row: 3, code: 'ECO', nameKm: 'ស្ថិតិសេដ្ឋកិច្ច', nameEn: '', ddg: '', head: '' }], [], [], 'admin')
    expect(p.rows.map((r) => r.status)).toEqual(['example', 'new'])
    expect(p.depts[0].status).toBe('new')
  })

  it('updates changed staff, keeps granted permissions and Telegram link, and lists people not in the file', () => {
    const users = [
      { id: 'NIS-0001', data: { name: 'បុគ្គលិក 1', rank: 'staff', dept: 'POP', phone: '+85512000001', role: 'approver', perms: { can_approve: true, can_book: true }, telegramChatId: 5 } },
      { id: 'NIS-0009', data: { name: 'ស៊ីណាត', rank: 'staff', phone: '+85599999999' } },
      { id: 'admin', data: { name: 'Admin', rank: 'head', admin: true } },
    ]
    const p = planImport([row(1, { rank: 'ប្រធានការិយាល័យ' })], [], users, pop, 'admin')
    const r = p.rows[0]
    expect(r.status).toBe('changed')
    expect(r.changes).toEqual(['title', 'rank', 'role'])
    expect(r.data?.perms).toEqual({ can_book: true })
    expect(r.data).not.toHaveProperty('telegramChatId')
    expect(p.missing.map((m) => [m.id, m.self])).toEqual([['NIS-0009', false], ['admin', true]])
  })

  it('refuses a phone owned by someone outside the file, and an Admin removing their own Admin role', () => {
    const users = [{ id: 'other', data: { name: 'ដារ៉ា', phone: '+85512000001' } }, { id: 'NIS-0002', data: { name: 'me', role: 'admin', admin: true } }]
    const p = planImport([row(1), row(2)], [], users, pop, 'NIS-0002')
    expect(p.rows[0].issues).toEqual([{ code: 'phone-taken', value: 'ដារ៉ា' }])
    expect(p.rows[1].issues.map((i) => i.code)).toEqual(['self-admin'])
  })

  it('cleans untrusted input', () => {
    expect(cleanRows('x')).toEqual([])
    expect(cleanRows([{ staffId: '  NIS-1 ', phone: 12345678 }])[0]).toMatchObject({ staffId: 'NIS-1', phone: '12345678', row: 2 })
  })
})
