// A shared version of the minutes as a Word file (issue #28): the same official template as MinutesPrint.vue.
// Built in the browser, so nothing leaves the device. Khmer fonts are named as NIS uses them; Word substitutes
// a Khmer font if they are missing.
import { AlignmentType, BorderStyle, Document, ImageRun, Packer, Paragraph, Table, TableCell, TableRow, TextRun, WidthType } from 'docx'
import { countKm } from './gender'
import { dateLong, hm, km } from './letter'
import type { MinutesVersion } from './minutes'

const BODY = 'Khmer OS Siemreap'
const MOUL = 'Khmer OS Muol Light'
const ROLE: Record<string, string> = { chair: 'អធិបតី', presenter: 'អ្នកធ្វើបទបង្ហាញ', note: 'អ្នកកត់ត្រា', att: 'អ្នកចុះវត្តមាន', member: 'អ្នកចូលរួម', walkin: 'អ្នកមកដោយមិនបានអញ្ជើញ' }

const run = (text: string, o: { bold?: boolean; moul?: boolean; size?: number } = {}) =>
  new TextRun({ text, bold: o.bold, font: { name: o.moul ? MOUL : BODY, eastAsia: o.moul ? MOUL : BODY, cs: o.moul ? MOUL : BODY }, size: o.size ?? 22, sizeComplexScript: o.size ?? 22 })
const para = (children: TextRun[] | string, o: { center?: boolean; after?: number; indent?: number } = {}) =>
  new Paragraph({ children: typeof children === 'string' ? [run(children)] : children, alignment: o.center ? AlignmentType.CENTER : AlignmentType.LEFT, spacing: { after: o.after ?? 80, line: 360 }, indent: o.indent ? { left: o.indent } : undefined })
// Fixed widths (twips): Word and other readers do not all honour percentages. A4 less the margins is 9354.
const FULL = 9354
const w = (pct: number) => Math.round((FULL * pct) / 100)
const cell = (text: string, bold = false, pct = 25) => new TableCell({ width: { size: w(pct), type: WidthType.DXA }, children: [para([run(text, { bold, size: 20 })], { after: 0 })] })
const noBorder = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }

export async function minutesDocx(v: MinutesVersion): Promise<Blob> {
  const logo = await fetch('/nis-logo.jpg').then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null)
  const present = v.attendees.filter((a) => a.present)
  const absent = v.attendees.filter((a) => !a.present)
  const chair = v.attendees.find((a) => a.role === 'chair')?.name ?? v.approvedByName
  const due = (d: string) => (d ? dateLong(Date.parse(`${d}T12:00:00+07:00`), false) : '—')
  const closed = v.closedAt ? km(v.closedAt) : '—'

  const kids: (Paragraph | Table)[] = [
    para([run('ព្រះរាជាណាចក្រកម្ពុជា', { moul: true, size: 24 })], { center: true, after: 0 }),
    para([run('ជាតិ សាសនា ព្រះមហាក្សត្រ', { moul: true })], { center: true, after: 0 }),
    para('❧❧❧', { center: true, after: 120 }),
    ...(logo ? [new Paragraph({ children: [new ImageRun({ type: 'jpg', data: logo, transformation: { width: 64, height: 64 } })], indent: { left: 600 } })] : []),
    para([run('ក្រសួងផែនការ', { moul: true, size: 20 })], { after: 0 }),
    para([run('វិទ្យាស្ថានជាតិស្ថិតិ', { moul: true, size: 20 })], { after: 200 }),
    para([run('កំណត់ហេតុកិច្ចប្រជុំ', { moul: true, size: 26 })], { center: true, after: 40 }),
    para([run(v.title, { bold: true })], { center: true, after: 160 }),
    para([run('កាលបរិច្ឆេទ៖ ', { bold: true }), run(dateLong(v.start))], { indent: 400, after: 0 }),
    para([run('ម៉ោង៖ ', { bold: true }), run(`${hm(v.start)} ដល់ ${closed}`)], { indent: 400, after: 0 }),
    ...(v.roomName ? [para([run('ទីកន្លែង៖ ', { bold: true }), run(`បន្ទប់${v.roomName}`)], { indent: 400, after: 0 })] : []),
    para([run('អធិបតី៖ ', { bold: true }), run(chair)], { indent: 400, after: 0 }),
    para([run('អ្នកកត់ត្រា៖ ', { bold: true }), run(v.writtenBy || '—')], { indent: 400, after: 160 }),

    para([run(`ក. វត្តមាន (${countKm(present, km)})`, { bold: true })]),
    ...present.map((a, i) => para(`${km(i + 1)}. ${a.name} — ${ROLE[a.role] ?? a.role}`, { indent: 400, after: 0 })),
    ...(v.guests.length ? [para(`ភ្ញៀវ (${countKm(v.guests, km, true)})៖ ${v.guests.map((g) => `${g.name} (${g.org})`).join(', ')}`)] : []),
    ...(absent.length ? [para(`អវត្តមាន៖ ${absent.map((a) => a.name).join(', ')}`)] : []),

    para([run('ខ. ខ្លឹមសារ និងសេចក្តីសម្រេច', { bold: true })]),
    ...v.items.flatMap((it, i) => [
      para([run(`${km(i + 1)}. ${it.topic}`, { bold: true })], { after: 40 }),
      ...(it.body ? it.body.split('\n').map((l) => para(l, { after: 40 })) : []),
      ...(it.decision ? [para([run('សេចក្តីសម្រេច៖ ', { bold: true }), run(it.decision)])] : []),
    ]),
  ]
  if (v.tasks.length) {
    kids.push(
      para([run('គ. ការងារត្រូវតាមដាន', { bold: true })]),
      new Table({
        width: { size: FULL, type: WidthType.DXA }, columnWidths: [w(8), w(47), w(22), w(23)],
        rows: [
          new TableRow({ children: [cell('ល.រ', true, 8), cell('ការងារ', true, 47), cell('អ្នកទទួលខុសត្រូវ', true, 22), cell('កាលកំណត់', true, 23)] }),
          ...v.tasks.map((x, i) => new TableRow({ children: [cell(km(i + 1), false, 8), cell(x.title, false, 47), cell(x.owner, false, 22), cell(due(x.due), false, 23)] })),
        ],
      }),
    )
  }
  kids.push(
    para(`កិច្ចប្រជុំបានបញ្ចប់នៅម៉ោង ${closed} នាថ្ងៃដដែល។`, { after: 360 }),
    new Table({
      width: { size: FULL, type: WidthType.DXA }, columnWidths: [w(50), w(50)],
      borders: { top: noBorder, bottom: noBorder, left: noBorder, right: noBorder, insideHorizontal: noBorder, insideVertical: noBorder },
      rows: [new TableRow({ children: [
        new TableCell({ width: { size: w(50), type: WidthType.DXA }, children: [para(' ', { center: true, after: 0 }), para([run('អ្នកកត់ត្រា', { moul: true, size: 20 })], { center: true, after: 900 }), para([run(v.writtenBy, { bold: true })], { center: true })] }),
        new TableCell({ width: { size: w(50), type: WidthType.DXA }, children: [para('បានឃើញ និងឯកភាព', { center: true, after: 0 }), para([run('អធិបតី', { moul: true, size: 20 })], { center: true, after: 900 }), para([run(v.approvedByName, { bold: true })], { center: true })] }),
      ] })],
    }),
    para([run(`កំណែទី ${km(v.v)} · អនុម័តដោយ ${v.approvedByName}${v.approvedAt ? ' · ' + dateLong(v.approvedAt.toMillis(), false) : ''}`, { size: 16 })], { after: 0 }),
  )
  const doc = new Document({
    creator: 'NIS', title: `កំណត់ហេតុ — ${v.title}`,
    sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1418, right: 1134 } } }, children: kids }],
  })
  return Packer.toBlob(doc)
}

/** "កំណត់ហេតុ-<title>-v1.docx", without characters file systems reject. */
export const docxName = (v: Pick<MinutesVersion, 'title' | 'v'>) => `កំណត់ហេតុ-${v.title.replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60)}-v${v.v}.docx`
