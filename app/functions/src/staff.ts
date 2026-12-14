// Staff import from NIS-data-template.xlsx (spec M1 feature 2). Pure logic: no Firestore here,
// so the same plan is used for the preview (dryRun) and for the real import, and it is unit-tested.
import { LEADER_RANKS, MAX_ASSISTS } from './assist'
import { genderOf, guessGender, parseGender } from './gender'
import { normalizePhone } from './phone'
import { deptDdgs, MAX_DDGS } from './structure'

const assistsList = (u: Record<string, unknown>) => (Array.isArray(u.assists) ? u.assists.filter((x): x is string => typeof x === 'string') : [])

// Template "តួនាទី" values (sheet បញ្ជី) and English/key forms, mapped to the rank keys used everywhere.
export const RANKS: Record<string, string> = {
  'ប្រធានក្រុមប្រឹក្សាភិបាល': 'chair', 'អគ្គនាយក': 'dg', 'នាយកវិទ្យាស្ថាន': 'dg', 'អគ្គនាយករង': 'ddg', 'នាយករងវិទ្យាស្ថាន': 'ddg', 'នាយករង': 'ddg',
  'ប្រធាននាយកដ្ឋាន': 'head', 'អនុប្រធាននាយកដ្ឋាន': 'dhead', 'ប្រធានការិយាល័យ': 'ohead', 'អនុប្រធានការិយាល័យ': 'odhead',
  'មន្ត្រី': 'staff', 'ជំនួយការ': 'assistant',
}
for (const k of ['chair', 'dg', 'ddg', 'head', 'dhead', 'ohead', 'odhead', 'staff', 'assistant']) RANKS[k] = k

// Template "សិទ្ធិក្នុងប្រព័ន្ធ": one role per person. Finer permissions are granted on the Users page.
export const ROLES: Record<string, string> = {
  'អ្នកប្រើ': 'user', 'អ្នកអនុម័ត': 'approver', 'អ្នកអនុម័តបម្រុង': 'backup', 'Admin': 'admin', 'អ្នកចុះវត្តមាន': 'attendance', 'ជំនួយការកត់ត្រា': 'notetaker',
}
for (const k of ['user', 'approver', 'backup', 'admin', 'attendance', 'notetaker']) ROLES[k] = k
const ROLE_PERM: Record<string, string> = { approver: 'can_approve', backup: 'backup_approver', attendance: 'attendance', notetaker: 'note_taker' }

export interface StaffRow {
  row: number
  staffId: string
  title: string
  /** «ភេទ»: ប្រុស / ស្រី, or blank (then the title tells, see gender.ts). */
  gender: string
  name: string
  nameLatin: string
  rank: string
  dept: string
  office: string
  phone: string
  telegram: string
  email: string
  role: string
  note: string
}
export interface DeptRow {
  row: number
  code: string
  nameKm: string
  nameEn: string
  ddg: string
  head: string
}

export interface ExistingUser {
  id: string
  data: Record<string, unknown>
}

export interface RowIssue {
  code: string
  value?: string
}
export interface PlannedRow {
  row: number
  staffId: string
  name: string
  status: 'new' | 'changed' | 'same' | 'error' | 'example'
  issues: RowIssue[]
  /** Imported anyway, but worth fixing: an office that is not on the department's list. */
  warnings?: RowIssue[]
  changes: string[]
  data?: Record<string, unknown>
}
export interface Plan {
  rows: PlannedRow[]
  depts: { row: number; code: string; status: 'new' | 'changed' | 'same' | 'error'; issues: RowIssue[]; data?: Record<string, unknown> }[]
  missing: { id: string; name: string; rank: string; self: boolean }[]
  stats: { ready: number; new: number; changed: number; same: number; errors: number }
}

const FIELDS = ['title', 'gender', 'name', 'nameLatin', 'rank', 'dept', 'office', 'phone', 'telegramUsername', 'email', 'role', 'active'] as const
const ID_RE = /^[A-Za-z0-9_-]{1,30}$/
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const clean = (v: unknown, max = 200) => String(v ?? '').trim().slice(0, max)

export function cleanRows(input: unknown): StaffRow[] {
  if (!Array.isArray(input)) return []
  return input.slice(0, 2000).map((r, i) => {
    const o = (r ?? {}) as Record<string, unknown>
    return {
      row: Number(o.row) || i + 2, staffId: clean(o.staffId, 40), title: clean(o.title, 40), gender: clean(o.gender, 20), name: clean(o.name, 120), nameLatin: clean(o.nameLatin, 120),
      rank: clean(o.rank, 60), dept: clean(o.dept, 30), office: clean(o.office, 120), phone: clean(o.phone, 30), telegram: clean(o.telegram, 60),
      email: clean(o.email, 120), role: clean(o.role, 40), note: clean(o.note, 200),
    }
  })
}
export function cleanDepts(input: unknown): DeptRow[] {
  if (!Array.isArray(input)) return []
  return input.slice(0, 200).map((r, i) => {
    const o = (r ?? {}) as Record<string, unknown>
    return { row: Number(o.row) || i + 2, code: clean(o.code, 30), nameKm: clean(o.nameKm, 120), nameEn: clean(o.nameEn, 120), ddg: clean(o.ddg, 40), head: clean(o.head, 40) }
  })
}

const isExample = (note: string) => /ឧទាហរណ៍|example/i.test(note)

export function planImport(staff: StaffRow[], deptRows: DeptRow[], users: ExistingUser[], existingDepts: ExistingUser[], callerUid: string): Plan {
  const byId = new Map(users.map((u) => [u.id, u.data]))
  const deptsById = new Map(existingDepts.map((d) => [d.id, d.data]))

  // Departments sheet first, so staff rows can refer to new codes.
  const deptCodes = new Set(existingDepts.map((d) => d.id))
  const offices = officeMap(existingDepts)
  const seenDept = new Set<string>()
  const depts: Plan['depts'] = deptRows.filter((d) => !(d.row === 2 && d.code === 'POP' && d.ddg === 'NIS-0002' && d.head === 'NIS-0001')).map((d) => {
    const issues: RowIssue[] = []
    if (!ID_RE.test(d.code)) issues.push({ code: 'dept-code', value: d.code })
    else if (seenDept.has(d.code)) issues.push({ code: 'dept-dup', value: d.code })
    if (!d.nameKm) issues.push({ code: 'dept-name' })
    seenDept.add(d.code)
    if (issues.length) return { row: d.row, code: d.code, status: 'error' as const, issues }
    deptCodes.add(d.code)
    // The deputy column may hold up to three staff IDs, separated by commas or spaces.
    const data = { code: d.code, nameKm: d.nameKm, nameEn: d.nameEn, ddgStaffIds: [...new Set(d.ddg.split(/[\s,;،]+/).filter(Boolean))].slice(0, MAX_DDGS), headStaffId: d.head }
    const prev = deptsById.get(d.code)
    const same = prev && (['code', 'nameKm', 'nameEn', 'headStaffId'] as const).every((k) => (prev[k] ?? '') === data[k]) && deptDdgs(prev).join() === data.ddgStaffIds.join()
    const status = !prev ? 'new' : same ? 'same' : 'changed'
    return { row: d.row, code: d.code, status, issues, data }
  })

  // Phones already used by people who are not in this file.
  const fileIds = new Set(staff.map((s) => s.staffId))
  const phoneOwner = new Map<string, { id: string; name: string }>()
  for (const u of users) if (typeof u.data.phone === 'string' && !fileIds.has(u.id)) phoneOwner.set(u.data.phone, { id: u.id, name: String(u.data.name ?? u.id) })

  const idRows = new Map<string, number>()
  const phoneRows = new Map<string, number>()
  const rows: PlannedRow[] = staff.map((s) => {
    if (isExample(s.note)) return { row: s.row, staffId: s.staffId, name: s.name, status: 'example', issues: [], changes: [] }
    const issues: RowIssue[] = []
    if (!ID_RE.test(s.staffId)) issues.push({ code: 'id-bad', value: s.staffId })
    else if (idRows.has(s.staffId)) issues.push({ code: 'id-dup', value: String(idRows.get(s.staffId)) })
    else idRows.set(s.staffId, s.row)
    if (!s.name) issues.push({ code: 'name-missing' })
    const rank = RANKS[s.rank]
    if (!rank) issues.push({ code: s.rank ? 'rank-bad' : 'rank-missing', value: s.rank })
    if (!s.dept) issues.push({ code: 'dept-missing' })
    else if (!deptCodes.has(s.dept)) issues.push({ code: 'dept-bad', value: s.dept })
    const phone = normalizePhone(s.phone)
    if (!phone) issues.push({ code: s.phone ? 'phone-bad' : 'phone-missing', value: s.phone })
    else if (phoneRows.has(phone)) issues.push({ code: 'phone-dup', value: String(phoneRows.get(phone)) })
    else if (phoneOwner.has(phone) && phoneOwner.get(phone)!.id !== s.staffId) issues.push({ code: 'phone-taken', value: phoneOwner.get(phone)!.name })
    if (phone && !phoneRows.has(phone)) phoneRows.set(phone, s.row)
    if (s.email && !EMAIL_RE.test(s.email)) issues.push({ code: 'email-bad', value: s.email })
    const role = s.role ? ROLES[s.role] : 'user'
    if (!role) issues.push({ code: 'role-bad', value: s.role })

    const prev = byId.get(s.staffId)
    const prevRole = typeof prev?.role === 'string' ? prev.role : undefined
    let admin = prev?.admin === true
    const perms = { ...((prev?.perms as Record<string, boolean>) ?? {}) }
    if (role && role !== prevRole) {
      // Only the Excel role moves; permissions granted on the Users page stay.
      if (prevRole === 'admin') admin = false
      if (prevRole && ROLE_PERM[prevRole]) delete perms[ROLE_PERM[prevRole]]
      if (role === 'admin') admin = true
      if (ROLE_PERM[role]) perms[ROLE_PERM[role]] = true
    }
    if (s.staffId === callerUid && !admin) issues.push({ code: 'self-admin' })

    if (issues.length) return { row: s.row, staffId: s.staffId, name: s.name, status: 'error', issues, changes: [] }
    const warnings: RowIssue[] = officeOk(offices, s.dept, s.office) ? [] : [{ code: 'office-unknown', value: s.office }]
    // Gender: the «ភេទ» column; blank, the title tells (លោក, លោកស្រី …); else what the app already has.
    const said = parseGender(s.gender)
    if (said === null) warnings.push({ code: 'gender-unknown', value: s.gender })
    const gender = said || guessGender(s.title) || genderOf(prev?.gender)
    const data: Record<string, unknown> = {
      staffId: s.staffId, title: s.title, gender, name: s.name, nameLatin: s.nameLatin, rank, dept: s.dept, office: s.office, phone,
      telegramUsername: s.telegram.replace(/^@/, ''), email: s.email, role, admin, perms, photo: `${s.staffId}.jpg`, active: true,
    }
    if (!prev) return { row: s.row, staffId: s.staffId, name: s.name, status: 'new', issues, warnings, changes: [], data }
    const changes: string[] = FIELDS.filter((k) => (prev[k] ?? (k === 'active' ? true : '')) !== data[k])
    return { row: s.row, staffId: s.staffId, name: s.name, status: changes.length ? 'changed' : 'same', issues, warnings, changes, data }
  })

  const missing = users
    .filter((u) => !fileIds.has(u.id) && u.data.active !== false)
    .map((u) => ({ id: u.id, name: String(u.data.name ?? u.id), rank: String(u.data.rank ?? ''), self: u.id === callerUid }))

  const count = (st: PlannedRow['status']) => rows.filter((r) => r.status === st).length
  return {
    rows, depts, missing,
    stats: { ready: count('new') + count('changed') + count('same'), new: count('new'), changed: count('changed'), same: count('same'), errors: count('error') },
  }
}

// ---- Editing one person on the Users page (Admin). Same checks as the import, for one record.
export const EDIT_FIELDS = ['title', 'gender', 'name', 'nameLatin', 'rank', 'dept', 'office', 'phone', 'email', 'assists'] as const
type TextField = Exclude<(typeof EDIT_FIELDS)[number], 'assists'>
/** `assists`: for an assistant, the leaders they work for (see assist.ts). */
export type StaffEdit = Record<TextField, string> & { assists: string[] }

export function cleanEdit(input: unknown): StaffEdit {
  const o = (input ?? {}) as Record<string, unknown>
  return {
    title: clean(o.title, 40), gender: genderOf(o.gender), name: clean(o.name, 120), nameLatin: clean(o.nameLatin, 120), rank: clean(o.rank, 60), dept: clean(o.dept, 30),
    office: clean(o.office, 120), phone: clean(o.phone, 30), email: clean(o.email, 120),
    assists: [...new Set((Array.isArray(o.assists) ? o.assists : []).map((x) => clean(x, 128)).filter(Boolean))].slice(0, MAX_ASSISTS + 1),
  }
}

/** Issues, or the fields to write and which of them changed. Phone must not belong to anyone else. */
/** Office names per department, from departments/{code}.offices. A department with none takes any office text. */
export type OfficeMap = Map<string, string[]>
export const officeMap = (depts: ExistingUser[]): OfficeMap =>
  new Map(depts.map((d) => [d.id, Array.isArray(d.data.offices) ? (d.data.offices as { nameKm?: string }[]).map((o) => String(o?.nameKm ?? '')).filter(Boolean) : []]))
const officeOk = (offices: OfficeMap, dept: string, office: string) => !office || !(offices.get(dept)?.length) || offices.get(dept)!.includes(office)

export function checkEdit(id: string, e: StaffEdit, prev: Record<string, unknown>, others: ExistingUser[], deptCodes: Set<string>, offices: OfficeMap = new Map()):
  { issues: RowIssue[]; data?: Record<string, unknown>; changes: string[] } {
  const issues: RowIssue[] = []
  if (!e.name) issues.push({ code: 'name-missing' })
  const rank = RANKS[e.rank]
  if (!rank) issues.push({ code: e.rank ? 'rank-bad' : 'rank-missing', value: e.rank })
  if (!e.dept) issues.push({ code: 'dept-missing' })
  else if (!deptCodes.has(e.dept)) issues.push({ code: 'dept-bad', value: e.dept })
  // An office kept from before the structure was set up may stay; a new choice must be on the department's list.
  else if ((e.office !== (prev.office ?? '') || e.dept !== (prev.dept ?? '')) && !officeOk(offices, e.dept, e.office)) issues.push({ code: 'office-bad', value: e.office })
  const phone = normalizePhone(e.phone)
  if (!phone) issues.push({ code: e.phone ? 'phone-bad' : 'phone-missing', value: e.phone })
  else {
    const owner = others.find((u) => u.id !== id && u.data.phone === phone)
    if (owner) issues.push({ code: 'phone-taken', value: String(owner.data.name ?? owner.id) })
  }
  if (e.email && !EMAIL_RE.test(e.email)) issues.push({ code: 'email-bad', value: e.email })
  // Only an assistant is linked to leaders; each must be an active leader, not themself.
  const assists = rank === 'assistant' ? e.assists : []
  if (assists.length > MAX_ASSISTS) issues.push({ code: 'assist-many', value: String(MAX_ASSISTS) })
  for (const a of assists) {
    const u = others.find((x) => x.id === a)
    if (a === id || !u || u.data.active === false || !LEADER_RANKS.includes(String(u.data.rank ?? ''))) issues.push({ code: 'assist-bad', value: String(u?.data.name ?? a) })
  }
  if (issues.length) return { issues, changes: [] }
  const data: Record<string, unknown> = { ...e, rank: rank!, phone: phone!, assists }
  const same = (k: string) => (k === 'assists' ? JSON.stringify([...assistsList(prev)].sort()) === JSON.stringify([...assists].sort()) : String(prev[k] ?? '') === data[k])
  const changes = EDIT_FIELDS.filter((k) => !same(k))
  return { issues, data, changes }
}

/** A new person typed in on the Users page: the staff ID must be valid and not used yet. */
export function checkNew(staffId: string, e: StaffEdit, users: ExistingUser[], deptCodes: Set<string>, offices: OfficeMap = new Map()):
  { issues: RowIssue[]; data?: Record<string, unknown> } {
  const issues: RowIssue[] = []
  if (!ID_RE.test(staffId)) issues.push({ code: 'id-bad', value: staffId })
  else if (users.some((u) => u.id === staffId)) issues.push({ code: 'id-taken', value: staffId })
  const r = checkEdit(staffId, e, {}, users, deptCodes, offices)
  issues.push(...r.issues)
  if (issues.length) return { issues }
  return { issues, data: { staffId, ...r.data, telegramUsername: '', role: 'user', admin: false, perms: {}, photo: `${staffId}.jpg`, active: true } }
}
