import { describe, expect, it } from 'vitest'
import { cleanMinutes, minutesErrors, nextOnSave, presentFrom, readersOf, rolesOf, seedItems, type InviteLite } from '../src/minutes'

const inv = (uid: string, role: string, o: Partial<InviteLite> = {}): InviteLite => ({ uid, name: uid, role, reply: 'yes', cancelled: false, sent: true, ...o })

describe('minutes (issue #6)', () => {
  it('tidies input: caps text, drops bad ids and times', () => {
    const m = cleanMinutes({ items: [{ topic: '  ក ', body: 'x'.repeat(6000), decision: 1 }], present: ['a', 'a', 'bad id', 7], closedAt: '25:00', extra: true })
    expect(m.items[0]).toEqual({ topic: 'ក', body: 'x'.repeat(5000), decision: '' })
    expect(m.present).toEqual(['a'])
    expect(m.closedAt).toBe('')
    expect(cleanMinutes({ closedAt: '12:05' }).closedAt).toBe('12:05')
  })
  it('a draft only needs topics; sending to the chair needs content and the closing time', () => {
    expect(minutesErrors({ items: [{ topic: '', body: '', decision: '' }], present: [], closedAt: '' })).toEqual(['topic-missing'])
    const empty = { items: [{ topic: 'ក', body: '', decision: '' }], present: [], closedAt: '' }
    expect(minutesErrors(empty)).toEqual([])
    expect(minutesErrors(empty, true)).toEqual(['minutes-empty', 'closed-missing'])
    expect(minutesErrors({ ...empty, items: [{ topic: 'ក', body: '', decision: 'ឯកភាព' }], closedAt: '12:00' }, true)).toEqual([])
  })
  it('organisers and minute-takers write; the chair approves, or the organisers when there is no chair', () => {
    const r = rolesOf([inv('c', 'chair'), inv('n', 'note'), inv('m', 'member'), inv('old', 'note', { reply: 'del' }), inv('gone', 'chair', { cancelled: true })], ['o'])
    expect(r.writers).toEqual(['o', 'n'])
    expect(r.approvers).toEqual(['c'])
    expect(r.editors.sort()).toEqual(['c', 'n', 'o'])
    expect(rolesOf([inv('n', 'note')], ['o']).approvers).toEqual(['o'])
  })
  it('starts from the agenda and the attendance of people still on the meeting', () => {
    expect(seedItems([{ topic: 'ក' }, { topic: 'ខ' }])).toEqual([{ topic: 'ក', body: '', decision: '' }, { topic: 'ខ', body: '', decision: '' }])
    expect(presentFrom(['a', 'a', 'left', 'walkin'], [inv('a', 'member'), inv('left', 'member', { cancelled: true })])).toEqual(['a'])
  })
  it('recipients read with the writers and approvers', () => {
    expect(readersOf(['x', 'c'], { editors: ['c', 'n'] }).sort()).toEqual(['c', 'n', 'x'])
  })
  it('saving waits while with the chair; after sharing it opens the next version', () => {
    expect(nextOnSave(null, 0)).toEqual({ state: 'draft', version: 1 })
    expect(nextOnSave('draft', 2)).toEqual({ state: 'draft', version: 2 })
    expect(nextOnSave('review', 1)).toBeNull()
    expect(nextOnSave('shared', 1)).toEqual({ state: 'draft', version: 2 })
  })
})

describe('who chooses recipients (issue #28)', () => {
  it('the chair, and Administration & Finance only when the meeting is not confidential', async () => {
    const { sharersOf } = await import('../src/minutes')
    expect(sharersOf(['chair'], ['af'], false)).toEqual(['chair', 'af'])
    expect(sharersOf(['chair'], ['af'], true)).toEqual(['chair'])
    expect(sharersOf(['chair'], ['chair'], false)).toEqual(['chair'])
  })
})
