// Reads the staff and department sheets of NIS-data-template.xlsx into plain rows for the
// importStaff function. Columns are found by their header text, so moved columns still work.

export type Cell = string | number | boolean | Date | null | undefined
export interface SheetIn {
  sheet: string
  data: Cell[][]
}

const STAFF_COLS: [string, (h: string) => boolean][] = [
  ['staffId', (h) => h.startsWith('លេខបុគ្គលិក') || /staff\s*(id|no)/i.test(h)],
  ['name', (h) => h.includes('ឈ្មោះ (ខ្មែរ)') || /^name \(khmer\)/i.test(h)],
  ['nameLatin', (h) => h.includes('ឡាតាំង') || /latin/i.test(h)],
  ['title', (h) => h.startsWith('ងារ') || /^title/i.test(h)],
  ['gender', (h) => h.startsWith('ភេទ') || /^(gender|sex)\b/i.test(h)],
  ['rank', (h) => h.startsWith('តួនាទី') || /^rank/i.test(h)],
  ['dept', (h) => h.includes('នាយកដ្ឋាន') || /^dep/i.test(h)],
  ['office', (h) => h.startsWith('ការិយាល័យ') || /^office/i.test(h)],
  ['phone', (h) => h.startsWith('ទូរស័ព្ទ') || /^phone/i.test(h)],
  ['telegram', (h) => /telegram/i.test(h)],
  ['email', (h) => h.includes('អ៊ីមែល') || /e-?mail/i.test(h)],
  ['role', (h) => h.startsWith('សិទ្ធិ') || /^(role|permission)/i.test(h)],
  ['note', (h) => h.startsWith('កំណត់សម្គាល់') || /^note/i.test(h)],
]
const DEPT_COLS: [string, (h: string) => boolean][] = [
  ['code', (h) => h.startsWith('កូដនាយកដ្ឋាន') || /^(dept|department) code/i.test(h)],
  ['nameKm', (h) => h.includes('ឈ្មោះ (ខ្មែរ)')],
  ['nameEn', (h) => h.includes('English')],
  ['ddg', (h) => h.includes('លេខបុគ្គលិក') && (h.includes('អគ្គនាយករង') || h.includes('នាយករង'))],
  ['head', (h) => h.includes('លេខបុគ្គលិក') && h.includes('ប្រធាន')],
]

const text = (c: Cell) => (c instanceof Date ? c.toISOString().slice(0, 10) : c == null ? '' : String(c).trim())

function mapColumns(header: Cell[], cols: [string, (h: string) => boolean][]): Map<string, number> {
  const out = new Map<string, number>()
  header.forEach((h, i) => {
    const s = text(h).replace(/\s*\*$/, '')
    const hit = cols.find(([k, test]) => !out.has(k) && test(s))
    if (hit) out.set(hit[0], i)
  })
  return out
}

function readRows(sheet: SheetIn, cols: [string, (h: string) => boolean][], keys: string[]) {
  const map = mapColumns(sheet.data[0] ?? [], cols)
  return sheet.data.slice(1).flatMap((r, i) => {
    const o: Record<string, string | number> = { row: i + 2 }
    for (const k of keys) o[k] = map.has(k) ? text(r[map.get(k)!]) : ''
    // Rows where only formula columns have something are empty.
    return keys.some((k) => k !== 'note' && o[k]) ? [o] : []
  })
}

export interface ParsedBook {
  staff: Record<string, string | number>[]
  depts: Record<string, string | number>[]
  staffSheet: string
}

/** null when no sheet has a staff-number column. */
export function parseStaffBook(sheets: SheetIn[]): ParsedBook | null {
  const staffSheet = sheets.find((s) => s.sheet === 'បុគ្គលិក') ?? sheets.find((s) => mapColumns(s.data[0] ?? [], STAFF_COLS).has('staffId') && mapColumns(s.data[0] ?? [], STAFF_COLS).has('phone'))
  if (!staffSheet) return null
  const deptSheet = sheets.find((s) => s.sheet === 'នាយកដ្ឋាន')
  return {
    staffSheet: staffSheet.sheet,
    staff: readRows(staffSheet, STAFF_COLS, STAFF_COLS.map(([k]) => k)),
    depts: deptSheet ? readRows(deptSheet, DEPT_COLS, DEPT_COLS.map(([k]) => k)) : [],
  }
}
