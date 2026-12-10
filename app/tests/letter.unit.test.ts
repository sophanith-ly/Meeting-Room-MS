import { describe, expect, it } from 'vitest'
import { BLANK, closing, dateLong, defaultBody, infoRows, localPhone, whenLine } from '../web/src/lib/letter'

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
    expect(rows.map((r) => r.k)).toEqual(['កាលបរិច្ឆេទ៖', 'ទីកន្លែង៖', 'សម្លៀកបំពាក់៖', 'ទូរស័ព្ទទំនាក់ទំនង៖'])
    expect(rows[1].v).toBe('បន្ទប់ប្រជុំមេគង្គ ជាន់ទី១ វិទ្យាស្ថានជាតិស្ថិតិ')
    expect(rows[3].v).toBe(BLANK)
  })
  it('puts dress and the contact phone under the place, blank lines when not given, online last', () => {
    const rows = infoRows({ slots: [{ start: at('2026-12-03', '10:30'), end: at('2026-12-03', '12:00') }], roomName: 'មេគង្គ', roomFloor: '', address: '', platform: 'Zoom', link: 'https://x', dress: '' }, '012 345 678')
    expect(rows.map((r) => [r.k, r.v]).slice(2)).toEqual([['សម្លៀកបំពាក់៖', BLANK], ['ទូរស័ព្ទទំនាក់ទំនង៖', '០១២ ៣៤៥ ៦៧៨'], ['តាមអនឡាញ៖', 'Zoom · https://x']])
  })
  it('writes staff phones the local way', () => {
    expect(localPhone('+85512345678')).toBe('012 345 678')
    expect(localPhone('+855 96 123 4567')).toBe('096 123 4567')
    expect(localPhone('012345678')).toBe('012 345 678')
    expect(localPhone(undefined)).toBe('')
    expect(localPhone('ext. 12')).toBe('ext. 12')
  })
  it('builds the opening and closing', () => {
    expect(defaultBody('កិច្ចប្រជុំប្រចាំសប្តាហ៍', 'ឯកឧត្តម វិចិត្រ', 'ពិនិត្យតួលេខ។')).toBe('វិទ្យាស្ថានជាតិស្ថិតិ នឹងរៀបចំកិច្ចប្រជុំប្រចាំសប្តាហ៍ ក្រោមអធិបតីភាព ឯកឧត្តម វិចិត្រ ដើម្បីពិនិត្យតួលេខ។')
    expect(closing('ឯកឧត្តម')).toBe('សូមឯកឧត្តម ទទួលនូវការគោរពដ៏ខ្ពង់ខ្ពស់អំពីខ្ញុំ។')
  })
})
