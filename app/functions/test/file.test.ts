import { describe, expect, it } from 'vitest'
import { cleanFile, extOf, fileErrors, locked, mayDelete, mayReplace, MAX_BYTES, TYPES, watermark } from '../src/file'

const ok = { bookingId: 'b1', fileId: 'f1', object: 'abc.pdf', name: 'របាយការណ៍.pdf', secret: false, item: null }

describe('cleanFile', () => {
  it('keeps safe ids, a clean name and an optional agenda item', () => {
    expect(cleanFile({ ...ok, item: '  CPI  ' })).toEqual({ ...ok, item: 'CPI' })
    const bad = cleanFile({ bookingId: '../x', fileId: 'a/b', object: '../../x.pdf', name: 'a/b\u0000.pdf', secret: 'yes' })
    expect([bad.bookingId, bad.fileId, bad.object, bad.name, bad.secret]).toEqual(['', '', '', 'a_b_.pdf', false])
    expect(extOf('Slides.PPTX')).toBe('pptx')
  })
})

describe('fileErrors', () => {
  const obj = (size: number, ext = 'pdf') => ({ size, contentType: TYPES[ext] })
  it('accepts PDF, Word, Excel, PowerPoint, JPG and PNG up to 20 MB', () => {
    expect(fileErrors(ok, obj(1000), false)).toEqual([])
    expect(fileErrors({ ...ok, name: 'a.xlsx', object: 'z.xlsx' }, obj(MAX_BYTES, 'xlsx'), false)).toEqual([])
    expect(fileErrors(ok, obj(MAX_BYTES + 1), false)).toEqual(['too-big'])
    expect(fileErrors({ ...ok, name: 'a.exe', object: 'z.exe' }, { size: 1, contentType: 'application/x-msdownload' }, false)).toEqual(['type-bad'])
  })
  it('the stored type and name must match what was declared, and the upload must exist', () => {
    expect(fileErrors(ok, { size: 1, contentType: 'text/html' }, false)).toEqual(['type-bad'])
    expect(fileErrors({ ...ok, object: 'z.png' }, obj(1), false)).toEqual(['type-bad'])
    expect(fileErrors(ok, null, false)).toEqual(['upload-missing'])
  })
  it('confidential files (or any file of a confidential meeting) must be viewable in the app', () => {
    const docx = { ...ok, name: 'a.docx', object: 'z.docx' }
    expect(fileErrors({ ...docx, secret: true }, obj(1, 'docx'), false)).toEqual(['secret-not-viewable'])
    expect(fileErrors(docx, obj(1, 'docx'), true)).toEqual(['secret-not-viewable'])
    expect(fileErrors({ ...ok, secret: true }, obj(1), true)).toEqual([])
  })
})

describe('who and when', () => {
  it('the uploader or an organiser adds versions; only the uploader deletes', () => {
    expect([mayReplace('u', { by: 'u' }, []), mayReplace('o', { by: 'u' }, ['o']), mayReplace('x', { by: 'u' }, ['o'])]).toEqual([true, true, false])
    expect([mayDelete('u', { by: 'u' }), mayDelete('o', { by: 'u' })]).toEqual([true, false])
  })
  it('locks once the minutes are approved', () => {
    expect([locked(undefined), locked({}), locked({ minutesApprovedAt: 5 })]).toEqual([false, false, true])
  })
  it('watermark: name and Phnom Penh time', () => {
    expect(watermark('សុខា', Date.UTC(2026, 11, 9, 3, 5))).toBe('សុខា · 2026-12-09 10:05')
  })
})
