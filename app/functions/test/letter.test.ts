import { describe, expect, it } from 'vitest'
import { cleanLetter, kmDigits, letterErrors, maySign, refText, signerTitle } from '../src/letter'

describe('letter numbers', () => {
  it('Khmer digits, three places', () => {
    expect(refText(43)).toBe('លេខ៖ ០៤៣ វ.ជ.ស')
    expect(refText(1234)).toBe('លេខ៖ ១២៣៤ វ.ជ.ស')
    expect(kmDigits('2026-12')).toBe('២០២៦-១២')
  })
})

describe('signers', () => {
  it('the DG, a deputy DG, or someone given can_sign; not someone who left', () => {
    expect(maySign({ rank: 'dg' })).toBe(true)
    expect(maySign({ rank: 'ddg' })).toBe(true)
    expect(maySign({ rank: 'head', perms: { can_sign: true } })).toBe(true)
    expect(maySign({ rank: 'head' })).toBe(false)
    expect(maySign({ rank: 'dg', active: false })).toBe(false)
  })
  it('anyone but the DG signs on behalf (ជ.)', () => {
    expect(signerTitle({ rank: 'dg' }, 'x')).toEqual(['នាយកវិទ្យាស្ថានជាតិស្ថិតិ'])
    expect(signerTitle({ rank: 'ddg' }, 'រដ្ឋបាល')).toEqual(['ជ.នាយកវិទ្យាស្ថានជាតិស្ថិតិ', 'នាយករង'])
    expect(signerTitle({ rank: 'head' }, 'នាយកដ្ឋានរដ្ឋបាល និងហិរញ្ញវត្ថុ')).toEqual(['ជ.នាយកវិទ្យាស្ថានជាតិស្ថិតិ', 'ប្រធាននាយកដ្ឋាន នាយកដ្ឋានរដ្ឋបាល និងហិរញ្ញវត្ថុ'])
  })
})

describe('cleanLetter', () => {
  it('a shared letter never carries a personal QR, and needs an addressee', () => {
    const l = cleanLetter({ mode: 'one', qr: { att: true, verify: true }, signerUid: 'dg1', subject: 'S', body: 'B' })
    expect(l.qr).toEqual({ att: false, map: false, online: false, docs: false, verify: true })
    expect(letterErrors(l)).toEqual(['to-missing'])
    expect(letterErrors(cleanLetter({ mode: 'per', signerUid: '../x', subject: '', body: 'B' }))).toEqual(['signer-missing', 'subject-missing'])
    expect(cleanLetter({ phone: '  012 345 678  ' }).phone).toBe('012 345 678')
    expect(cleanLetter({ phone: 5 }).phone).toBe('')
    expect(cleanLetter({ cite: ' លិខិតលេខ ០១២ ' }).cite).toBe('លិខិតលេខ ០១២')
    expect(cleanLetter({ cite: 'ក\nខ', note: ' ចំណាំ ' })).toMatchObject({ cite: 'ក\nខ', note: 'ចំណាំ' })
    expect(cleanLetter({ closing: ' សូម…\nខ្ញុំ។ ', copyTo: 'ចម្លងជូន៖\n- ឯកសារ' })).toMatchObject({ closing: 'សូម…\nខ្ញុំ។', copyTo: 'ចម្លងជូន៖\n- ឯកសារ' })
    expect(cleanLetter({ chair: ' ឯកឧត្តម វិចិត្រ ' }).chair).toBe('ឯកឧត្តម វិចិត្រ')
    expect(cleanLetter({}).chair).toBe('')
    expect(cleanLetter({}).show).toEqual({ logo: true, signDate: true })
    expect(cleanLetter({ show: { logo: false, signDate: 0, dress: false } }).show).toEqual({ logo: false, signDate: true })
    expect(cleanLetter({ place: ' បន្ទប់ ', dress: '', online: 'Zoom', agenda: '១. ក\n២. ខ' })).toMatchObject({ place: 'បន្ទប់', dress: '', online: 'Zoom', agenda: '១. ក\n២. ខ' })
  })
})
