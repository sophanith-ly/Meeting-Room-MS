import { describe, expect, it } from 'vitest'
import { followTitle, countKm } from '../web/src/lib/gender'
import { initials } from '../web/src/lib/initials'
import { idOfFile, matchPhotoFiles } from '../web/src/lib/photoFiles'

// Staff photos and gender (issue #3): many photos at once are matched to people by the staff ID in the file name.
describe('staff photos', () => {
  const staff = [{ id: 'NIS-0001', staffId: 'NIS-0001', name: 'សុខា' }, { id: 'me', staffId: 'NIS-0002', name: 'ដារ៉ា', photoUrl: 'x' }]
  it('a file name is the staff ID, in any letter case, with any picture extension', () => {
    expect(['NIS-0001.jpg', ' nis-0001 .JPG', 'NIS-0001.photo.png', 'NIS-0001'].map(idOfFile)).toEqual(['NIS-0001', 'NIS-0001', 'NIS-0001.PHOTO', 'NIS-0001'])
    const f = (name: string) => ({ name })
    const m = matchPhotoFiles([f('nis-0001.jpeg'), f('NIS-0002.png'), f('NIS-0002.jpg'), f('NIS-0009.jpg'), f('notes.txt'), f('NIS-0001.heic')], staff)
    // One photo per person (the last one wins); a person is found by the staff ID even when their record id differs.
    expect(m.matched.map((x) => [x.person.id, x.file.name])).toEqual([['NIS-0001', 'nis-0001.jpeg'], ['me', 'NIS-0002.jpg']])
    expect(m.unknown.map((x) => x.name)).toEqual(['NIS-0009.jpg'])
    expect(m.notImage.map((x) => x.name)).toEqual(['notes.txt', 'NIS-0001.heic'])
  })
})

describe('gender in forms and minutes', () => {
  it('follows the title being typed until someone picks another gender', () => {
    expect(followTitle('', 'លោក', '')).toBe('m')
    expect(followTitle('លោក', 'លោកស្រី', 'm')).toBe('f') // was only the guess
    expect(followTitle('លោក', 'លោកស្រី', 'f')).toBe('f')
    expect(followTitle('បណ្ឌិត', 'លោក', 'f')).toBe('f') // picked by hand: kept
    expect(followTitle('លោក', 'Sok', 'm')).toBe('m')
  })
  it('counts women only when some gender is known', () => {
    const km = (n: number) => String(n).replace(/\d/g, (d) => '០១២៣៤៥៦៧៨៩'[+d])
    expect(countKm([{ gender: 'f' }, { gender: 'm' }, { gender: 'f' }], km)).toBe('៣ នាក់ ស្រី ២ នាក់')
    expect(countKm([{ name: 'a' }, { name: 'b' }], km)).toBe('២ នាក់')
    expect(countKm([{ name: 'លោកស្រី ក' }, { name: 'លោក ខ' }], km, true)).toBe('២ នាក់ ស្រី ១ នាក់')
  })
})

describe('initials (guests have no photo)', () => {
  it('skip a title in front of the name', () => {
    expect(['លោកស្រី ចាន់ធី', 'ឯកឧត្តម បណ្ឌិត ហុង សុខ', 'Mr. Dara Sok', 'Dr Kim', 'សុខា', 'លោក', 'Sarah Lee', ''].map(initials))
      .toEqual(['ចា', 'ហុ', 'DS', 'K', 'សុ', 'លោ', 'SL', ''])
  })
})
