import { describe, expect, it } from 'vitest'
import { fromJdn, khmerNewYear, pisakhBochea } from '../web/src/lib/lunar'
import { closing, dateLine, handDate, dateLong, DEFAULT_DRESS, defaultBody, infoDefaults, infoRows, infoText, localPhone, orSample, SAMPLE_PAGE, startTime, whenLine } from '../web/src/lib/letter'

const NL = String.fromCharCode(10)

const at = (d: string, hm: string) => Date.parse(`${d}T${hm}:00+07:00`)

describe('letter wording', () => {
  it('writes dates and times in Khmer, in Phnom Penh time', () => {
    expect(dateLong(at('2026-12-03', '10:30'))).toBe('ថ្ងៃព្រហស្បតិ៍ ទី០៣ ខែធ្នូ ឆ្នាំ២០២៦')
    expect(dateLong(at('2027-01-01', '00:30'), false)).toBe('ថ្ងៃទី០១ ខែមករា ឆ្នាំ២០២៧')
    expect(whenLine([{ start: at('2026-12-03', '10:30'), end: at('2026-12-03', '12:00') }])).toBe('ម៉ោង ១០:៣០ ដល់ ១២:០០ ថ្ងៃព្រហស្បតិ៍ ទី០៣ ខែធ្នូ ឆ្នាំ២០២៦')
    expect(whenLine([{ start: at('2026-12-03', '08:00'), end: at('2026-12-03', '17:00') }, { start: at('2026-12-04', '08:00'), end: at('2026-12-04', '17:00') }]))
      .toBe('ម៉ោង ០៨:០០ ដល់ ១៧:០០ ចាប់ពីថ្ងៃព្រហស្បតិ៍ ទី០៣ ខែធ្នូ ឆ្នាំ២០២៦ ដល់ថ្ងៃសុក្រ ទី០៤ ខែធ្នូ ឆ្នាំ២០២៦')
  })
  it('fills the boxes from the meeting: venue, formal dress unless given, online, numbered agenda', () => {
    const f = { roomName: 'មេគង្គ', roomFloor: '1', address: '', platform: 'Zoom', link: 'https://x', dress: '', agenda: ['ពិនិត្យតួលេខ', 'ផែនការឆ្នាំក្រោយ'] }
    expect(infoDefaults(f, '012 345 678')).toEqual({ agenda: '១. ពិនិត្យតួលេខ' + NL + '២. ផែនការឆ្នាំក្រោយ', place: 'បន្ទប់ប្រជុំមេគង្គ ជាន់ទី១ វិទ្យាស្ថានជាតិស្ថិតិ', dress: DEFAULT_DRESS, phone: '012 345 678', online: 'Zoom · https://x' })
    expect(infoDefaults({ ...f, roomName: '', address: 'សណ្ឋាគារ', dress: 'ឯកសណ្ឋាន', agenda: [] })).toMatchObject({ agenda: '', place: 'សណ្ឋាគារ', dress: 'ឯកសណ្ឋាន', phone: '' })
  })
  it('dates a letter in lunar first, then the solar day, then the start time only', () => {
    const one = [{ start: at('2026-12-03', '08:30'), end: at('2026-12-03', '11:00') }]
    expect(dateLine(one)).toBe('ថ្ងៃព្រហស្បតិ៍ ៩រោច ខែកត្ដិក ឆ្នាំមមី អដ្ឋស័ក ព.ស.២៥៧០ ត្រូវនឹងថ្ងៃទី០៣ ខែធ្នូ ឆ្នាំ២០២៦ វេលាម៉ោង ៨:៣០ ព្រឹក')
    const three = [one[0], { start: at('2026-12-05', '08:30'), end: at('2026-12-05', '11:00') }]
    expect(dateLine(three)).toMatch(/^ចាប់ពីថ្ងៃព្រហស្បតិ៍ ៩រោច ខែកត្ដិក .+ ត្រូវនឹងថ្ងៃទី០៣ ខែធ្នូ ឆ្នាំ២០២៦ ដល់ថ្ងៃសៅរ៍ ទី០៥ ខែធ្នូ ឆ្នាំ២០២៦ វេលាម៉ោង ៨:៣០ ព្រឹក$/)
    expect(startTime(at('2026-12-03', '14:00'))).toBe('ម៉ោង ២:០០ រសៀល')
    expect(startTime(at('2026-12-03', '12:15'))).toBe('ម៉ោង ១២:១៥ រសៀល')
    expect(startTime(at('2026-12-03', '18:00'))).toBe('ម៉ោង ៦:០០ ល្ងាច')
  })
  it('shows the agenda first, then the date, and leaves out empty boxes (never the date)', () => {
    const slots = [{ start: at('2026-12-03', '08:30'), end: at('2026-12-03', '11:00') }]
    const all = infoRows(slots, { agenda: '១. ក', place: 'បន្ទប់', dress: 'ឈុត', phone: '012 345 678', online: 'Zoom' })
    expect(all.map((r) => r.k)).toEqual(['របៀបវារៈ៖', 'កាលបរិច្ឆេទ៖', 'ទីតាំងប្រារព្ធពិធី៖', 'សម្លៀកបំពាក់៖', 'ទូរស័ព្ទទំនាក់ទំនង៖', 'តាមអនឡាញ៖'])
    expect(all[4].v).toBe('០១២ ៣៤៥ ៦៧៨')
    expect(infoRows(slots, { place: 'បន្ទប់', dress: ' ', agenda: '' }).map((r) => r.k)).toEqual(['កាលបរិច្ឆេទ៖', 'ទីតាំងប្រារព្ធពិធី៖'])
  })
  it('reads letters saved before the boxes from the meeting and their old ticks', () => {
    const f = { roomName: 'មេគង្គ', roomFloor: '', address: '', platform: '', link: '', dress: '', agenda: ['ក'] }
    expect(infoText({ phone: '012', show: { dress: false } }, f)).toEqual({ agenda: '១. ក', place: 'បន្ទប់ប្រជុំមេគង្គ វិទ្យាស្ថានជាតិស្ថិតិ', dress: '', phone: '012', online: '' })
    expect(infoText({ place: '', dress: 'ឈុត' }, f)).toMatchObject({ place: '', dress: 'ឈុត' })
  })
  it('leaves the signing date to write by hand, and the year parts too when they change within 7 days', () => {
    const D = '..........'
    const L = `ថ្ងៃ${'.'.repeat(30)} ខែ${'.'.repeat(20)}`
    const S = `រាជធានីភ្នំពេញ ថ្ងៃទី${'.'.repeat(8)}ខែ`
    expect(handDate(at('2026-12-10', '09:00'))).toEqual({ lunar: `${L} ឆ្នាំមមី អដ្ឋស័ក ព.ស.២៥៧០`, solar: `${S}ធ្នូ ឆ្នាំ២០២៦` })
    expect(handDate(at('2026-12-26', '09:00')).solar).toBe(`${S}${D} ឆ្នាំ${D}`)
    expect(handDate(at('2027-02-25', '09:00')).solar).toBe(`${S}${D} ឆ្នាំ២០២៧`)
    const ny = khmerNewYear(2027).date
    const nyDay = at(`2027-04-${String(ny.d).padStart(2, '0')}`, '00:00')
    expect(handDate(nyDay - 10 * 86400e3).lunar).toBe(`${L} ឆ្នាំមមី អដ្ឋស័ក ព.ស.២៥៧០`)
    expect(handDate(nyDay - 3 * 86400e3).lunar).toBe(`${L} ឆ្នាំ${D} ${D}ស័ក ព.ស.២៥៧០`)
    const b = fromJdn(pisakhBochea(2027))
    const bochea = at(`${b.y}-${String(b.m).padStart(2, '0')}-${String(b.d).padStart(2, '0')}`, '09:00')
    expect(handDate(bochea - 3 * 86400e3).lunar).toMatch(/ព.ស. .{10}$/)
    expect(handDate(bochea - 10 * 86400e3).lunar).toMatch(/ព.ស.២៥៧០$/)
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
  it('always has a page to show: with nobody invited yet, the sample letter', () => {
    expect(orSample([])).toEqual([SAMPLE_PAGE])
    expect(SAMPLE_PAGE).toMatchObject({ key: 'sample', to: '……………………………………', code: null })
    const one = { key: 'u1', short: 'ក', to: 'លោក ក', honour: 'លោក', code: 'C1', guest: false }
    expect(orSample([one])).toEqual([one])
  })
})
