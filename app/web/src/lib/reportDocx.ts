// The meeting results report as a Word file, the same layout as ReportPrint.vue. Built in the browser.
import { AlignmentType, BorderStyle, Document, Footer, ImageRun, Packer, Paragraph, Tab, Table, TableCell, TableRow, TabStopType, TextRun, WidthType } from 'docx'
import { handDate } from './letter'
import { endLines, letterOf, lines, sigSlots, type ReportForm } from './report'

const BODY = 'Khmer OS Siemreap'
const MOUL = 'Khmer OS Muol Light'
const run = (text: string, o: { bold?: boolean; moul?: boolean; size?: number; color?: string } = {}) =>
  new TextRun({ text, bold: o.bold, color: o.color, font: { name: o.moul ? MOUL : BODY, eastAsia: o.moul ? MOUL : BODY, cs: o.moul ? MOUL : BODY }, size: o.size ?? 22, sizeComplexScript: o.size ?? 22 })
const para = (children: TextRun[] | string, o: { align?: 'c' | 'j' | 'l'; after?: number; indent?: number; first?: number } = {}) =>
  new Paragraph({
    children: typeof children === 'string' ? [run(children)] : children,
    alignment: o.align === 'c' ? AlignmentType.CENTER : o.align === 'l' ? AlignmentType.LEFT : AlignmentType.JUSTIFIED,
    spacing: { after: o.after ?? 60, line: 360 },
    indent: { left: o.indent ?? 0, firstLine: o.first ?? 0 },
  })
const FULL = 9354
const none = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }
const noBorders = { top: none, bottom: none, left: none, right: none, insideHorizontal: none, insideVertical: none }
const BLUE = '1F2A6B'
const heading = (n: string, text: string) => para([run(`${n}) `, { bold: true }), run(text, { moul: true })], { after: 40 })

export async function reportDocx(f: ReportForm, printedAt = Date.now()): Promise<Blob> {
  const logo = await fetch('/nis-logo.jpg').then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null)
  const d = handDate(printedAt)
  const sigBlock = (head: string, title: string, name: string) => [
    ...lines(head).map((l) => para(l, { align: 'c', after: 0 })),
    para(d.lunar, { align: 'c', after: 0 }),
    para(d.solar, { align: 'c', after: 0 }),
    para([run(title, { moul: true, size: 20 })], { align: 'c', after: 900 }),
    para([run(name, { moul: true, size: 20 })], { align: 'c', after: 240 }),
  ]
  const slots = sigSlots(f.reviewers.length)
  const rows = Math.max(...slots.map((s) => s.row))
  const sigRows = Array.from({ length: rows }, (_, r) => new TableRow({
    children: ([1, 2] as const).map((col) => {
      const s = slots.find((x) => x.row === r + 1 && x.col === col)
      const kids = !s ? [para('')] : s.who === 'author' ? sigBlock('', f.authorTitle, f.author) : sigBlock(f.reviewers[s.who].head, f.reviewers[s.who].title, f.reviewers[s.who].name)
      return new TableCell({ width: { size: FULL / 2, type: WidthType.DXA }, children: kids })
    }),
  }))
  const list = (s: string, mark: (i: number) => string) => lines(s).map((l, i) => para(`${mark(i)} ${l}`, { indent: 560, after: 20 }))

  const kids: (Paragraph | Table)[] = [
    // The letterhead of the invitation letter (LetterHead.vue): the kingdom centred, the logo and the institute's name
    // on the left with the reference number under them, in the letterhead's blue; the address is the first page's foot.
    para([run('ព្រះរាជាណាចក្រកម្ពុជា', { moul: true, size: 24, color: BLUE })], { align: 'c', after: 0 }),
    para([run('ជាតិ សាសនា ព្រះមហាក្សត្រ', { moul: true, size: 23, color: BLUE })], { align: 'c', after: 0 }),
    para([run('❧❧❧', { color: BLUE })], { align: 'c', after: 0 }),
    ...(logo ? [new Paragraph({ indent: { left: 340 }, children: [new ImageRun({ type: 'jpg', data: logo, transformation: { width: 120, height: 118 } })] })] : []),
    para([run('វិទ្យាស្ថានជាតិស្ថិតិ', { moul: true, size: 19, color: BLUE })], { align: 'l', after: 0 }),
    para(`លេខ៖ ${f.no.trim() || '.'.repeat(25)} រ.ជ.ស`, { align: 'l', after: 200 }),
    para([run('សូមគោរពជូន', { moul: true })], { align: 'c', after: 0 }),
    para([run(f.to, { moul: true })], { align: 'c', after: 160 }),
    para([run('កម្មវត្ថុ៖ ', { moul: true }), run(f.subject)], { after: 120 }),
    ...lines(f.intro).map((l) => para(l, { first: 720 })),
    heading('១', 'របៀបវារៈ'), ...list(f.agenda, letterOf),
    heading('២', 'គោលបំណង'), ...list(f.purpose, letterOf),
    heading('៣', 'ការធ្វើបទបង្ហាញ'), ...lines(f.talks).map((l, i) => para(`${'១២៣៤៥៦៧៨៩'[i] ?? i + 1}) ${l}`, { first: 720, after: 40 })),
    heading('៤', 'លទ្ធផលនៃកិច្ចប្រជុំ'),
    para('បន្ទាប់ពីការធ្វើបទបង្ហាញនីមួយៗ និងការពិភាក្សា កិច្ចប្រជុំទទួលបានលទ្ធផលដូចខាងក្រោម៖', { first: 720 }),
    ...list(f.results, () => '•'),
    ...lines(f.closing).map((l) => para(l, { first: 720 })),
    ...endLines(f.to).map((l) => para(l, { first: 720 })),
    para(''),
    new Table({ width: { size: FULL, type: WidthType.DXA }, columnWidths: [FULL / 2, FULL / 2], borders: noBorders, rows: sigRows }),
  ]
  const doc = new Document({
    creator: 'NIS', title: f.subject,
    sections: [{
      properties: { titlePage: true, page: { size: { width: 11906, height: 16838 }, margin: { top: 567, bottom: 1134, left: 1418, right: 1134, footer: 340 } } },
      footers: {
        first: new Footer({ children: [new Paragraph({
          border: { top: { style: BorderStyle.THICK_THIN_SMALL_GAP, size: 12, color: BLUE, space: 4 } },
          tabStops: [{ type: TabStopType.RIGHT, position: FULL }],
          children: [run('ផ្លូវលេខ៣៦០ សង្កាត់បឹងកេងកង១ ខណ្ឌបឹងកេងកង រាជធានីភ្នំពេញ', { size: 16, color: BLUE }), new TextRun({ children: [new Tab(), 'https://www.nis.gov.kh/'], font: 'Times New Roman', size: 16, color: BLUE })],
        }), new Paragraph({ children: [new TextRun({ text: 'St.360, Sangkat Boeung Keng Kang 1, Khan Boeung Keng Kang, Phnom Penh.', font: 'Times New Roman', size: 15, color: BLUE })] })] }),
        default: new Footer({ children: [] }),
      },
      children: kids,
    }],
  })
  return Packer.toBlob(doc)
}
