import { describe, expect, it } from 'vitest'
import { closing, dateLong, defaultBody, infoRows, orSample, SAMPLE_PAGE, whenLine } from '../web/src/lib/letter'

const at = (d: string, hm: string) => Date.parse(`${d}T${hm}:00+07:00`)

describe('letter wording', () => {
  it('writes dates and times in Khmer, in Phnom Penh time', () => {
    expect(dateLong(at('2026-12-03', '10:30'))).toBe('ថ្ងៃព្រហស្បតិ៍ ទី០៣ ខែធ្នូ ឆ្នាំ២០២៦')
    expect(dateLong(at('2027-01-01', '00:30'), false)).toBe('ថ្ងៃទី០១ ខែមករា ឆ្នាំ២០២៧')
    expect(whenLine([{ start: at('2026-12-03', '10:30'), end: at('2026-12-03', '12:00') }])).toBe('ម៉ោង ១០:៣០ ដល់ ១២:០០ ថ្ងៃព្រហស្បតិ៍ ទី០៣ ខែធ្នូ ឆ្នាំ២០២៦')
    expect(whenLine([{ start: at('2026-12-03', '08:00'), end: at('2026-12-03', '17:00') }, { start: at('2026-12-04', '08:00'), end: at('2026-12-04', '17:00') }]))
      .toBe('ម៉ោង ០៨:០០ ដល់ ១៧:០០ ចាប់ពីថ្ងៃព្រហស្បតិ៍ ទី០៣ ខែធ្នូ ឆ្នាំ២០២៦ ដល់ថ្ងៃសុក្រ ទី០៤ ខែធ្នូ ឆ្នាំ២០២៦')
  })
  it('leaves out what the meeting does not have', () => {
    const rows = infoRows({ slots: [{ start: at('2026-12-03', '10:30'), end: at('2026-12-03', '12:00') }], roomName: 'មេគង្គ', roomFloor: '1', address: '', platform: '', link: '', dress: 'ឯកសណ្ឋានផ្លូវការ' })
    expect(rows.map((r) => r.k)).toEqual(['ពេលវេលា៖', 'ទីកន្លែង៖', 'សម្លៀកបំពាក់៖'])
    expect(rows[1].v).toBe('បន្ទប់ប្រជុំមេគង្គ ជាន់ទី១ វិទ្យាស្ថានជាតិស្ថិតិ')
  })
  it('builds the opening and closing', () => {
    expect(defaultBody('កិច្ចប្រជុំប្រចាំសប្តាហ៍', 'ឯកឧត្តម វិចិត្រ', 'ពិនិត្យតួលេខ។')).toBe('វិទ្យាស្ថានជាតិស្ថិតិ នឹងរៀបចំកិច្ចប្រជុំប្រចាំសប្តាហ៍ ក្រោមអធិបតីភាព ឯកឧត្តម វិចិត្រ ដើម្បីពិនិត្យតួលេខ។')
    expect(closing('ឯកឧត្តម')).toBe('សូមឯកឧត្តម ទទួលនូវការគោរពដ៏ខ្ពង់ខ្ពស់អំពីខ្ញុំ។')
  })
  it('always has a page to show: with nobody invited yet, the sample letter', () => {
    expect(orSample([])).toEqual([SAMPLE_PAGE])
    expect(SAMPLE_PAGE).toMatchObject({ key: 'sample', to: '……………………………………', code: null })
    const one = { key: 'u1', short: 'ក', to: 'លោក ក', honour: 'លោក', code: 'C1', guest: false }
    expect(orSample([one])).toEqual([one])
  })
})
