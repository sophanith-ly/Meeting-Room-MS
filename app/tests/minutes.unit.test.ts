import { describe, expect, it } from 'vitest'
import { searchMinutes } from '../web/src/lib/minutes'

const v = (bookingId: string, n: number, start: number, items: { topic: string; body?: string; decision?: string }[], title = 'ប្រជុំ ' + bookingId) =>
  ({ bookingId, v: n, title, start, items: items.map((i) => ({ body: '', decision: '', ...i })) })

describe('searching minutes (issue #28)', () => {
  const list = [
    v('A', 1, 100, [{ topic: 'ជំរឿន', body: 'អត្រាគ្របដណ្តប់ ៩៦%', decision: 'ចុះពិនិត្យខេត្តពីរ' }]),
    v('A', 2, 100, [{ topic: 'ជំរឿន', body: 'អត្រាគ្របដណ្តប់ ៩៧%', decision: 'ចុះពិនិត្យខេត្តបី' }]),
    v('B', 1, 200, [{ topic: 'CPI weights', body: 'Compare with the old basket' }, { topic: 'ថវិកា', decision: 'អនុម័តទិញអេក្រង់' }]),
  ]
  it('finds Khmer text inside words, in the latest version only', () => {
    const h = searchMinutes(list, 'ខេត្ត')
    expect(h).toHaveLength(1)
    expect(h[0]).toMatchObject({ bookingId: 'A', v: 2, isDecision: true, snippet: 'ចុះពិនិត្យខេត្តបី' })
    expect(searchMinutes(list, 'ខេត្តពីរ')).toEqual([])
  })
  it('every word must match; decisions are shown first; newest meeting first', () => {
    expect(searchMinutes(list, 'cpi BASKET')).toMatchObject([{ bookingId: 'B', topic: 'CPI weights', isDecision: false }])
    expect(searchMinutes(list, 'អនុម័ត')[0]).toMatchObject({ bookingId: 'B', topic: 'ថវិកា', isDecision: true })
    expect(searchMinutes(list, 'ប្រជុំ').map((x) => x.bookingId)).toEqual(['B', 'A'])
    expect(searchMinutes(list, '   ')).toEqual([])
  })
})

describe('the Word file (issue #28)', () => {
  it('holds the official heading, attendance, decisions, tasks and signatures', async () => {
    const { readFileSync } = await import('node:fs')
    const { vi } = await import('vitest')
    vi.stubGlobal('fetch', async () => new Response(readFileSync(new URL('../web/public/nis-logo.jpg', import.meta.url))))
    const { minutesDocx, docxName } = await import('../web/src/lib/minutesDocx')
    const { unzipSync, strFromU8 } = await import('../web/node_modules/fflate/esm/index.mjs')
    const v = {
      v: 2, bookingId: 'B', secret: false, title: 'ប្រជុំប្រចាំសប្តាហ៍', start: Date.parse('2026-12-09T10:30:00+07:00'), roomName: 'មេគង្គ', closedAt: '12:05',
      items: [{ topic: 'ជំរឿន', body: 'គ្របដណ្តប់ ៩៦%', decision: 'ចុះពិនិត្យខេត្តពីរ' }],
      attendees: [{ uid: 'c', name: 'វិចិត្រ', role: 'chair', present: true }, { uid: 'd', name: 'ដារ៉ា', role: 'member', present: false }],
      guests: [{ name: 'Ms. Anna Lee', org: 'UNFPA' }], tasks: [{ title: 'ចុះពិនិត្យ', owner: 'សុខា', due: '2026-12-20', done: false }],
      writtenBy: 'ចាន់ធី', approvedByName: 'វិចិត្រ', approvedAt: null, recipients: [],
    }
    const files = unzipSync(new Uint8Array(await (await minutesDocx(v)).arrayBuffer()))
    const xml = strFromU8(files['word/document.xml'])
    for (const s of ['ព្រះរាជាណាចក្រកម្ពុជា', 'កំណត់ហេតុកិច្ចប្រជុំ', 'ប្រជុំប្រចាំសប្តាហ៍', 'ថ្ងៃពុធ ទី០៩ ខែធ្នូ ឆ្នាំ២០២៦', '១០:៣០ ដល់ ១២:០៥', '១. វិចិត្រ — អធិបតី', 'អវត្តមាន៖ ដារ៉ា', 'Ms. Anna Lee (UNFPA)', 'ចុះពិនិត្យខេត្តពីរ', 'ថ្ងៃទី២០ ខែធ្នូ ឆ្នាំ២០២៦', 'ចាន់ធី', 'កំណែទី ២']) expect(xml).toContain(s)
    expect(Object.keys(files).some((f) => f.startsWith('word/media/'))).toBe(true)
    expect(docxName({ title: 'ក/ខ: គ', v: 2 })).toBe('កំណត់ហេតុ-ក ខ គ-v2.docx')
  })
})
