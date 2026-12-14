import { describe, expect, it } from 'vitest'
import { checkEdit, cleanEdit, officeMap, planImport } from '../src/staff'
import { checkDept, cleanDept, deptDdgs, deptInUse, NIS_2025, planFill, sameName } from '../src/structure'

describe('NIS structure from the 2025 prakas', () => {
  it('has 8 departments and 33 offices, no duplicates', () => {
    expect(NIS_2025).toHaveLength(8)
    expect(NIS_2025.reduce((n, d) => n + d.offices.length, 0)).toBe(33)
    expect(new Set(NIS_2025.map((d) => d.code)).size).toBe(8)
  })
  it('fills an empty app', () => {
    const r = planFill([])
    expect(r).toMatchObject({ depts: 8, offices: 33 })
    expect(r.writes[0].data).toMatchObject({ code: 'ADM', order: 1 })
  })
  it('keeps departments already imported (same name however spaced, or same code) and adds only missing offices', () => {
    const r = planFill([
      { id: 'ADM', nameKm: 'នាយកដ្ឋាន រដ្ឋបាល និង ហិរញ្ញវត្ថុ', offices: [{ nameKm: 'ការិយាល័យ រដ្ឋបាល', nameEn: '' }] },
      { id: 'POP', nameKm: 'នាយកដ្ឋានស្ថិតិប្រជាសាស្ត្រ' },
    ])
    const adm = r.writes.find((w) => w.code === 'ADM')!
    expect(adm.isNew).toBe(false)
    expect((adm.data.offices as unknown[]).length).toBe(4)
    expect(adm.added).toBe(3)
    expect(r.writes.find((w) => w.code === 'POP')).toMatchObject({ isNew: false, added: 5 })
    expect(r.writes.filter((w) => w.code.startsWith('POP'))).toHaveLength(1)
    expect(r.depts).toBe(6)
  })
  it('does nothing the second time', () => {
    const first = planFill([])
    const after = first.writes.map((w) => ({ id: w.code, ...(w.data as { nameKm: string; offices: { nameKm: string; nameEn: string }[]; order: number }) }))
    expect(planFill(after).writes).toEqual([])
  })
  it('matches names without spaces or the leading word', () => {
    expect(sameName('ការិយាល័យ គណនេយ្យ និងហិរញ្ញវត្ថុ')).toBe(sameName('គណនេយ្យនិងហិរញ្ញវត្ថុ'))
  })
})

describe('checkDept (Admin saves a department)', () => {
  const prev = { nameKm: 'នាយកដ្ឋានក', offices: [{ nameKm: 'ការិយាល័យ១', nameEn: '' }, { nameKm: 'ការិយាល័យ២', nameEn: '' }] }
  const people = [
    { id: 'a', dept: 'K', office: 'ការិយាល័យ១' },
    { id: 'b', dept: 'K', office: 'ការិយាល័យ២' },
    { id: 'c', dept: 'K', office: 'ការិយាល័យ២', active: false },
  ]
  it('renames an office and moves its people with it', () => {
    const d = cleanDept({ code: 'k', nameKm: 'នាយកដ្ឋានក', offices: [{ nameKm: 'ការិយាល័យថ្មី', was: 'ការិយាល័យ១' }, { nameKm: 'ការិយាល័យ២', was: 'ការិយាល័យ២' }] })
    const r = checkDept(d, false, prev, [{ id: 'K', ...prev }], people)
    expect(r.issues).toEqual([])
    expect(r.moved).toEqual([{ id: 'a', office: 'ការិយាល័យថ្មី' }])
  })
  it('refuses to remove an office people still work in', () => {
    const d = cleanDept({ code: 'K', nameKm: 'នាយកដ្ឋានក', offices: [{ nameKm: 'ការិយាល័យ១', was: 'ការិយាល័យ១' }] })
    expect(checkDept(d, false, prev, [], people).issues).toEqual([{ code: 'office-in-use', value: 'ការិយាល័យ២|1' }])
  })
  it('refuses a used code, a name already used, and two offices with the same name', () => {
    const d = cleanDept({ code: 'K', nameKm: 'នាយកដ្ឋាន ខ', offices: [{ nameKm: 'ក' }, { nameKm: 'ក ' }] })
    expect(checkDept(d, true, prev, [{ id: 'X', nameKm: 'នាយកដ្ឋានខ' }], []).issues.map((i) => i.code)).toEqual(['code-taken', 'name-taken', 'office-dup'])
  })
  it('counts everyone in a department, active or not, before removing it', () => {
    expect(deptInUse('K', people)).toBe(3)
  })
})

describe('offices on staff', () => {
  const depts = [{ id: 'K', data: { offices: [{ nameKm: 'ការិយាល័យ១' }] } }, { id: 'L', data: {} }]
  const offices = officeMap(depts)
  const e = (o: Record<string, string>) => cleanEdit({ name: 'ក', rank: 'staff', dept: 'K', phone: '012 999 999', ...o })
  it('a new choice must be on the department list; blank is fine; departments without a list take any text', () => {
    expect(checkEdit('x', e({ office: 'ផ្សេង' }), {}, [], new Set(['K', 'L']), offices).issues).toEqual([{ code: 'office-bad', value: 'ផ្សេង' }])
    expect(checkEdit('x', e({ office: '' }), {}, [], new Set(['K', 'L']), offices).issues).toEqual([])
    expect(checkEdit('x', e({ office: 'ការិយាល័យ១' }), {}, [], new Set(['K', 'L']), offices).issues).toEqual([])
    expect(checkEdit('x', e({ dept: 'L', office: 'អ្វីក៏បាន' }), {}, [], new Set(['K', 'L']), offices).issues).toEqual([])
  })
  it('an old office text may stay when other fields change', () => {
    const prev = { name: 'ក', rank: 'staff', dept: 'K', office: 'ចាស់', phone: '+85512999999' }
    expect(checkEdit('x', e({ office: 'ចាស់', name: 'ខ' }), prev, [], new Set(['K']), offices).issues).toEqual([])
  })
  it('the Excel import warns about an unknown office but still imports the row', () => {
    const row = { row: 3, staffId: 'S1', title: '', name: 'ក', nameLatin: '', rank: 'មន្ត្រី', dept: 'K', office: 'ផ្សេង', phone: '012 888 888', telegram: '', email: '', role: '', note: '' }
    const plan = planImport([row], [], [], depts, 'admin')
    expect(plan.rows[0]).toMatchObject({ status: 'new', warnings: [{ code: 'office-unknown', value: 'ផ្សេង' }] })
  })
})

describe('several Deputy Directors over a department', () => {
  it('deptDdgs reads the list, or the single field older data has', () => {
    expect(deptDdgs({ ddgStaffIds: ['a', 'b', 'a', ''] })).toEqual(['a', 'b'])
    expect(deptDdgs({ ddgStaffId: 'old' })).toEqual(['old'])
    expect(deptDdgs({ ddgStaffIds: [], ddgStaffId: 'old' })).toEqual([])
    expect(deptDdgs({ ddgStaffId: '' })).toEqual([])
    expect(deptDdgs(undefined)).toEqual([])
  })
  it('the Excel deputy column takes up to three staff IDs', () => {
    const d = (ddg: string) => ({ row: 2, code: 'ECO', nameKm: 'ស្ថិតិសេដ្ឋកិច្ច', nameEn: '', ddg, head: '' })
    const p = planImport([], [d('NIS-0002, NIS-0003 NIS-0004;NIS-0005')], [], [], 'admin')
    expect(p.depts[0].data?.ddgStaffIds).toEqual(['NIS-0002', 'NIS-0003', 'NIS-0004'])
    expect(planImport([], [d('')], [], [], 'admin').depts[0].data?.ddgStaffIds).toEqual([])
    // An old single deputy that matches the file is not a change.
    const prev = [{ id: 'ECO', data: { code: 'ECO', nameKm: 'ស្ថិតិសេដ្ឋកិច្ច', nameEn: '', ddgStaffId: 'NIS-0002', headStaffId: '' } }]
    expect(planImport([], [d('NIS-0002')], [], prev, 'admin').depts[0].status).toBe('same')
    expect(planImport([], [d('NIS-0002,NIS-0003')], [], prev, 'admin').depts[0].status).toBe('changed')
  })
})
