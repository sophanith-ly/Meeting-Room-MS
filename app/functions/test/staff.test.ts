import { describe, expect, it } from 'vitest'
import { checkEdit, checkNew, cleanEdit, cleanRows, planImport, type StaffRow } from '../src/staff'

const row = (n: number, o: Partial<StaffRow> = {}): StaffRow => ({
  row: n + 1, staffId: `NIS-${String(n).padStart(4, '0')}`, title: 'លោក', gender: '', name: `បុគ្គលិក ${n}`, nameLatin: '', rank: 'មន្ត្រី', dept: 'POP',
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
    // The title លោក tells the gender when the «ភេទ» column is blank.
    expect(r.changes).toEqual(['title', 'gender', 'rank', 'role'])
    expect(r.data?.gender).toBe('m')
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

describe('checkEdit (Users page, one person)', () => {
  const prev = { name: 'សុខា', rank: 'staff', dept: 'POP', phone: '+85512345678', email: '', title: '', nameLatin: '', office: '' }
  const others = [{ id: 'u1', data: prev }, { id: 'u2', data: { name: 'ដារ៉ា', phone: '+85598765432' } }]
  const depts = new Set(['POP', 'ICT'])
  const edit = (o: Record<string, string>) => cleanEdit({ ...prev, phone: '012 345 678', ...o })

  it('saves only what changed, with the phone in +855 form and the rank as its key', () => {
    const r = checkEdit('u1', edit({ rank: 'ប្រធានការិយាល័យ', dept: 'ICT' }), prev, others, depts)
    expect(r.issues).toEqual([])
    expect(r.changes).toEqual(['rank', 'dept'])
    expect(r.data).toMatchObject({ rank: 'ohead', dept: 'ICT', phone: '+85512345678' })
  })
  it('nothing changed', () => {
    expect(checkEdit('u1', edit({}), prev, others, depts).changes).toEqual([])
  })
  it('refuses a phone someone else has, an unknown department, a missing name and a bad email', () => {
    const r = checkEdit('u1', edit({ phone: '098 765 432', dept: 'XYZ', name: ' ', email: 'x' }), prev, others, depts)
    expect(r.data).toBeUndefined()
    expect(r.issues.map((i) => i.code).sort()).toEqual(['dept-bad', 'email-bad', 'name-missing', 'phone-taken'])
    expect(r.issues.find((i) => i.code === 'phone-taken')?.value).toBe('ដារ៉ា')
  })
  it('refuses a bad phone and an unknown rank', () => {
    const r = checkEdit('u1', edit({ phone: '12', rank: 'boss' }), prev, others, depts)
    expect(r.issues.map((i) => i.code).sort()).toEqual(['phone-bad', 'rank-bad'])
  })
})

describe('checkNew (Users page, new person)', () => {
  const users = [{ id: 'NIS-0001', data: { name: 'សុខា', phone: '+85512345678' } }]
  const depts = new Set(['POP'])
  const e = cleanEdit({ name: 'ថ្មី', rank: 'មន្ត្រី', dept: 'POP', phone: '097 777 7777' })
  it('makes an active officer with no extra permissions', () => {
    const r = checkNew('NIS-0002', e, users, depts)
    expect(r.issues).toEqual([])
    expect(r.data).toMatchObject({ staffId: 'NIS-0002', name: 'ថ្មី', rank: 'staff', phone: '+855977777777', role: 'user', admin: false, perms: {}, active: true })
  })
  it('refuses a staff ID already used or badly written, and a phone already used', () => {
    expect(checkNew('NIS-0001', e, users, depts).issues.map((i) => i.code)).toEqual(['id-taken'])
    expect(checkNew('NIS 1', e, users, depts).issues.map((i) => i.code)).toEqual(['id-bad'])
    expect(checkNew('NIS-0003', { ...e, phone: '012 345 678' }, users, depts).issues.map((i) => i.code)).toEqual(['phone-taken'])
  })
})

describe('gender in the staff list', () => {
  it('Excel «ភេទ» wins; blank, the title tells; else what the app already has', () => {
    const users = [{ id: 'NIS-0003', data: { name: 'បុគ្គលិក 3', rank: 'staff', dept: 'POP', phone: '+85512000003', gender: 'f' } }]
    const p = planImport([
      row(1, { gender: 'ស្រី', title: 'បណ្ឌិត' }), row(2, { title: 'លោកស្រី' }), row(3, { title: 'បណ្ឌិត' }), row(4, { title: '', gender: 'ផ្សេង' }),
    ], [], users, pop, 'admin')
    expect(p.rows.map((r) => r.data?.gender)).toEqual(['f', 'f', 'f', ''])
    expect(p.rows[3].warnings).toEqual([{ code: 'gender-unknown', value: 'ផ្សេង' }])
    expect(p.rows[3].status).toBe('new')
  })
  it('the edit form keeps ប្រុស / ស្រី or blank, and says when it changed', () => {
    expect([cleanEdit({ gender: 'f' }).gender, cleanEdit({ gender: 'x' }).gender, cleanEdit({}).gender]).toEqual(['f', '', ''])
    const e = cleanEdit({ name: 'សុខា', rank: 'staff', dept: 'POP', phone: '012000001', gender: 'f' })
    const r = checkEdit('NIS-0001', e, { name: 'សុខា', rank: 'staff', dept: 'POP', phone: '+85512000001', gender: 'm' }, [], new Set(['POP']))
    expect(r.changes).toEqual(['gender'])
    expect(r.data?.gender).toBe('f')
  })
})
