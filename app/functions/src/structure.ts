// NIS departments and the offices inside them (Users page → Structure). Pure logic, unit-tested;
// structureApi.ts does the reads and writes. A person's office is stored by its Khmer name (users.office).

export interface Office { nameKm: string; nameEn: string }

/** A department may have up to three Deputy Directors over it (departments/{code}.ddgStaffIds). */
export const MAX_DDGS = 3
/** The deputies over a department: the ddgStaffIds list, or the single ddgStaffId kept by older data. */
export function deptDdgs(d: { ddgStaffIds?: unknown; ddgStaffId?: unknown } | undefined | null): string[] {
  if (!d) return []
  if (Array.isArray(d.ddgStaffIds)) return [...new Set(d.ddgStaffIds.filter((x): x is string => typeof x === 'string' && !!x))]
  return typeof d.ddgStaffId === 'string' && d.ddgStaffId ? [d.ddgStaffId] : []
}
export interface DeptInput { code: string; nameKm: string; nameEn: string; offices: (Office & { was: string })[] }
export interface Issue { code: string; value?: string }

/** Inter-ministerial prakas on the offices of the departments of NIS (2025), article 2. */
export const NIS_2025: { code: string; nameKm: string; nameEn: string; offices: [string, string][] }[] = [
  { code: 'ADM', nameKm: 'នាយកដ្ឋានរដ្ឋបាលនិងហិរញ្ញវត្ថុ', nameEn: 'Department of Administration and Finance', offices: [
    ['ការិយាល័យរដ្ឋបាល', 'Administration Office'],
    ['ការិយាល័យបុគ្គលិក', 'Personnel Office'],
    ['ការិយាល័យគណនេយ្យនិងហិរញ្ញវត្ថុ', 'Accounting and Finance Office'],
    ['ការិយាល័យទំនាក់ទំនងសាធារណៈ', 'Public Relations Office'],
  ] },
  { code: 'POL', nameKm: 'នាយកដ្ឋានគោលនយោបាយ ស្តង់ដា និងសហប្រតិបត្តិការស្ថិតិ', nameEn: 'Department of Statistical Policy, Standards and Cooperation', offices: [
    ['ការិយាល័យគោលនយោបាយ និងសហប្រតិបត្តិការអន្តរជាតិ', 'Policy and International Cooperation Office'],
    ['ការិយាល័យសម្របសម្រួលស្ថិតិ', 'Statistical Coordination Office'],
    ['ការិយាល័យស្តង់ដា និងវិធីសាស្ត្រស្ថិតិ', 'Statistical Standards and Methods Office'],
    ['ការិយាល័យត្រួតពិនិត្យគុណភាព និងអភិបាលកិច្ចទិន្នន័យស្ថិតិ', 'Quality Assurance and Statistical Data Governance Office'],
  ] },
  { code: 'ECO', nameKm: 'នាយកដ្ឋានស្ថិតិសេដ្ឋកិច្ច', nameEn: 'Department of Economic Statistics', offices: [
    ['ការិយាល័យស្ថិតិកសិកម្ម', 'Agricultural Statistics Office'],
    ['ការិយាល័យស្ថិតិឧស្សាហកម្មពាណិជ្ជកម្ម', 'Industry and Trade Statistics Office'],
    ['ការិយាល័យស្ថិតិសំណង់ ទេសចរណ៍ បរិស្ថាន និងគមនាគមន៍', 'Construction, Tourism, Environment and Transport Statistics Office'],
    ['ការិយាល័យស្ថិតិវិទ្យាសាស្ត្រ បច្ចេកវិទ្យា និងនវានុវត្តន៍', 'Science, Technology and Innovation Statistics Office'],
    ['ការិយាល័យវិភាគស្ថិតិសេដ្ឋកិច្ច', 'Economic Statistics Analysis Office'],
  ] },
  { code: 'SOC', nameKm: 'នាយកដ្ឋានស្ថិតិសង្គមកិច្ច', nameEn: 'Department of Social Statistics', offices: [
    ['ការិយាល័យស្ថិតិអប់រំ សុខាភិបាល វប្បធម៌ ព័ត៌មាន និងសាសនា', 'Education, Health, Culture, Information and Religion Statistics Office'],
    ['ការិយាល័យស្ថិតិគាំពារសង្គម និងការងារ', 'Social Protection and Labour Statistics Office'],
    ['ការិយាល័យវិភាគស្ថិតិសង្គមកិច្ច', 'Social Statistics Analysis Office'],
  ] },
  { code: 'POP', nameKm: 'នាយកដ្ឋានស្ថិតិប្រជាសាស្ត្រ និងជំរឿនប្រជាជន', nameEn: 'Department of Demographic Statistics and Population Census', offices: [
    ['ការិយាល័យស្ថិតិប្រជាសាស្ត្រ', 'Demographic Statistics Office'],
    ['ការិយាល័យជំរឿន', 'Census Office'],
    ['ការិយាល័យអង្កេត', 'Survey Office'],
    ['ការិយាល័យវិភាគស្ថិតិអង្កេត និងជំរឿនប្រជាជន', 'Survey and Census Analysis Office'],
    ['ការិយាល័យស្ថិតិអត្រានុកូលដ្ឋាន', 'Civil Registration and Vital Statistics Office'],
  ] },
  { code: 'ICT', nameKm: 'នាយកដ្ឋានគ្រប់គ្រងទិន្នន័យ និងបច្ចេកវិទ្យាព័ត៌មាន', nameEn: 'Department of Data Management and Information Technology', offices: [
    ['ការិយាល័យហេដ្ឋារចនាសម្ព័ន្ធបច្ចេកវិទ្យាព័ត៌មាន', 'IT Infrastructure Office'],
    ['ការិយាល័យអភិវឌ្ឍកម្មវិធី និងនវានុវត្តន៍', 'Software Development and Innovation Office'],
    ['ការិយាល័យគ្រប់គ្រងទិន្នន័យ', 'Data Management Office'],
    ['ការិយាល័យសេវាព័ត៌មានស្ថិតិ', 'Statistical Information Services Office'],
  ] },
  { code: 'NAC', nameKm: 'នាយកដ្ឋានស្ថិតិគណនេយ្យជាតិ', nameEn: 'Department of National Accounts Statistics', offices: [
    ['ការិយាល័យគណនីផលិតកម្ម', 'Production Accounts Office'],
    ['ការិយាល័យគណនីសមភាគចំណាយ និងចំណូល', 'Expenditure and Income Components Accounts Office'],
    ['ការិយាល័យតារាងផ្គត់ផ្គង់ និងការប្រើប្រាស់', 'Supply and Use Tables Office'],
    ['ការិយាល័យសន្ទស្សន៍ថ្លៃប្រើប្រាស់ និងផលិតកម្ម', 'Consumer and Producer Price Indices Office'],
    ['ការិយាល័យវិភាគស្ថិតិគណនេយ្យជាតិ', 'National Accounts Analysis Office'],
  ] },
  { code: 'SUB', nameKm: 'នាយកដ្ឋានស្ថិតិថ្នាក់ក្រោមជាតិ', nameEn: 'Department of Sub-national Statistics', offices: [
    ['ការិយាល័យគ្រប់គ្រងទិន្នន័យមូលដ្ឋានឃុំ សង្កាត់', 'Commune and Sangkat Database Office'],
    ['ការិយាល័យសម្របសម្រួលស្ថិតិរដ្ឋបាលមន្ទីរ អង្គភាព និងស្ថិតិភូមិសាស្ត្រ', 'Administrative and Geospatial Statistics Coordination Office'],
    ['ការិយាល័យវិភាគស្ថិតិថ្នាក់ក្រោមជាតិ', 'Sub-national Statistics Analysis Office'],
  ] },
]

const ID_RE = /^[A-Za-z0-9_-]{1,30}$/
const clean = (v: unknown, max: number) => String(v ?? '').trim().replace(/\s+/g, ' ').slice(0, max)
/** For matching names typed in different ways: no spaces, no invisible joiners, no leading "នាយកដ្ឋាន"/"ការិយាល័យ". */
export const sameName = (a: string) => a.replace(/[\s​‌‍]/g, '').replace(/^(នាយកដ្ឋាន|ការិយាល័យ)/, '').toLowerCase()

export function cleanDept(input: unknown): DeptInput {
  const o = (input ?? {}) as Record<string, unknown>
  const list = Array.isArray(o.offices) ? o.offices.slice(0, 30) : []
  return {
    code: clean(o.code, 30).toUpperCase(), nameKm: clean(o.nameKm, 160), nameEn: clean(o.nameEn, 160),
    offices: list.map((x) => {
      const f = (x ?? {}) as Record<string, unknown>
      return { nameKm: clean(f.nameKm, 160), nameEn: clean(f.nameEn, 160), was: clean(f.was, 160) }
    }).filter((f) => f.nameKm || f.nameEn || f.was),
  }
}

export interface Person { id: string; dept?: string; office?: string; active?: boolean; name?: string }

/**
 * Checks a department as the Admin saved it. `prev` is the stored department (none for a new one).
 * An office that people still belong to can be renamed (they follow it) but not removed.
 */
export function checkDept(d: DeptInput, isNew: boolean, prev: { nameKm?: string; offices?: Office[] } | undefined, others: { id: string; nameKm?: string }[], people: Person[]) {
  const issues: Issue[] = []
  if (!ID_RE.test(d.code)) issues.push({ code: 'code-bad', value: d.code })
  else if (isNew && prev) issues.push({ code: 'code-taken', value: d.code })
  else if (!isNew && !prev) issues.push({ code: 'no-dept', value: d.code })
  if (!d.nameKm) issues.push({ code: 'name-missing' })
  else if (others.some((o) => o.id !== d.code && o.nameKm && sameName(o.nameKm) === sameName(d.nameKm))) issues.push({ code: 'name-taken', value: d.nameKm })
  const seen = new Set<string>()
  for (const f of d.offices) {
    if (!f.nameKm) issues.push({ code: 'office-name' })
    else if (seen.has(sameName(f.nameKm))) issues.push({ code: 'office-dup', value: f.nameKm })
    seen.add(sameName(f.nameKm))
  }
  const before = (prev?.offices ?? []).map((o) => o.nameKm)
  const kept = new Set(d.offices.map((f) => f.was).filter(Boolean))
  const members = people.filter((p) => p.dept === d.code && p.active !== false)
  for (const name of before) {
    if (kept.has(name)) continue
    const n = members.filter((p) => p.office === name).length
    if (n) issues.push({ code: 'office-in-use', value: `${name}|${n}` })
  }
  const renames = d.offices.filter((f) => f.was && f.nameKm && f.was !== f.nameKm && before.includes(f.was)).map((f) => ({ from: f.was, to: f.nameKm }))
  const moved = members.filter((p) => renames.some((r) => r.from === p.office)).map((p) => ({ id: p.id, office: renames.find((r) => r.from === p.office)!.to }))
  return {
    issues,
    data: issues.length ? undefined : { code: d.code, nameKm: d.nameKm, nameEn: d.nameEn, offices: d.offices.map(({ nameKm, nameEn }) => ({ nameKm, nameEn })) },
    moved,
  }
}

/** A department may be removed only when nobody (active or not) is in it any more. */
export const deptInUse = (code: string, people: Person[]) => people.filter((p) => p.dept === code).length

/**
 * Adds what the 2025 prakas lists and the app does not have yet. Departments already there (same name
 * however spaced, or same code) keep their code and name and get only the missing offices; nothing is renamed or removed.
 */
export function planFill(existing: { id: string; nameKm?: string; offices?: Office[]; order?: number }[]) {
  const writes: { code: string; data: Record<string, unknown>; isNew: boolean; added: number }[] = []
  const taken = new Set(existing.map((e) => e.id))
  const used = new Set<string>()
  const free = existing.filter((e) => !used.has(e.id))
  NIS_2025.forEach((p, i) => {
    // Same name first; then the same code (the Excel template uses these codes); then a shorter form of the name.
    const n = sameName(p.nameKm)
    const pool = free.filter((e) => !used.has(e.id))
    const match = pool.find((e) => e.nameKm && sameName(e.nameKm) === n) ?? pool.find((e) => e.id === p.code)
      ?? pool.find((e) => e.nameKm && sameName(e.nameKm).length > 3 && (n.startsWith(sameName(e.nameKm)) || sameName(e.nameKm).startsWith(n)))
    const want = p.offices.map(([nameKm, nameEn]) => ({ nameKm, nameEn }))
    if (match) {
      used.add(match.id)
      const have = match.offices ?? []
      const add = want.filter((w) => !have.some((h) => sameName(h.nameKm) === sameName(w.nameKm)))
      const data: Record<string, unknown> = {}
      if (add.length) data.offices = [...have, ...add]
      if (match.order == null) data.order = i + 1
      if (Object.keys(data).length) writes.push({ code: match.id, data, isNew: false, added: add.length })
      return
    }
    let code = p.code
    for (let n = 2; taken.has(code); n++) code = `${p.code}${n}`
    taken.add(code)
    writes.push({ code, data: { code, nameKm: p.nameKm, nameEn: p.nameEn, offices: want, order: i + 1 }, isNew: true, added: want.length })
  })
  return { writes, depts: writes.filter((w) => w.isNew).length, offices: writes.reduce((s, w) => s + w.added, 0) }
}
