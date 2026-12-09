import { describe, expect, it } from 'vitest'
import { badgeOf, MAX_BYTES, objectName, pickErrors, sizeLabel, sortFiles } from '../web/src/lib/files'

describe('files', () => {
  it('checks a picked file before uploading', () => {
    expect(pickErrors({ name: 'a.pdf', size: 10 }, false)).toEqual([])
    expect(pickErrors({ name: 'a.zip', size: 10 }, false)).toEqual(['type-bad'])
    expect(pickErrors({ name: 'a.pdf', size: MAX_BYTES + 1 }, false)).toEqual(['too-big'])
    expect(pickErrors({ name: 'a.pptx', size: 10 }, true)).toEqual(['secret-not-viewable'])
    expect(pickErrors({ name: 'a.PNG', size: 10 }, true)).toEqual([])
  })
  it('badges, sizes and stored names', () => {
    expect(['pdf', 'docx', 'xlsx', 'pptx', 'jpeg', 'png'].map((e) => badgeOf(e).label)).toEqual(['PDF', 'DOC', 'XLS', 'PPT', 'JPG', 'PNG'])
    expect([sizeLabel(4.2 * 1024 * 1024), sizeLabel(400 * 1024), sizeLabel(50 * 1024), sizeLabel(10)]).toEqual(['4.2 MB', '0.4 MB', '50 KB', '1 KB'])
    expect(objectName('pdf', '1b9d6bcd-bbfd-4b2d')).toBe('1b9d6bcd-bbfd-4b2d.pdf')
    expect(objectName('png', '../')).toBe('f.png')
  })
  it('newest first', () => {
    expect(sortFiles([{ at: 1, name: 'a' }, { at: 3, name: 'b' }, { at: 3, name: 'a' }]).map((f) => f.at + f.name)).toEqual(['3a', '3b', '1a'])
  })
})
