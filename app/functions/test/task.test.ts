import { describe, expect, it } from 'vitest'
import { CARRY_TOPIC, carried, cleanTask, isOverdue, mayAssign, mayEdit, mayTick, readersOf, taskErrors, withCarryItem } from '../src/task'

describe('cleanTask', () => {
  it('trims the title, keeps a valid owner, date and meeting', () => {
    expect(cleanTask({ title: '  ចុះពិនិត្យ   នៅខេត្ត ', owner: 'u1', due: '2026-12-20', bookingId: 'b1' })).toEqual({ title: 'ចុះពិនិត្យ នៅខេត្ត', owner: 'u1', due: '2026-12-20', bookingId: 'b1' })
    expect(cleanTask({ title: 'x', owner: '../a', due: '20/12/2026', bookingId: 7 })).toEqual({ title: 'x', owner: null, due: '', bookingId: null })
    expect(cleanTask({ title: 'x'.repeat(400) }).title).toHaveLength(300)
  })
  it('needs a title and a due date', () => {
    expect(taskErrors(cleanTask({ title: 'x', due: '2026-12-20' }))).toEqual([])
    expect(taskErrors(cleanTask({}))).toEqual(['title-missing', 'due-bad'])
  })
})

describe('who', () => {
  const me = { uid: 'org', admin: false }
  it('organisers assign meeting tasks to anyone; personal tasks are for myself only', () => {
    expect(mayAssign(me, 'x', ['org'])).toBe(true)
    expect(mayAssign({ uid: 'other', admin: false }, 'other', ['org'])).toBe(false)
    expect(mayAssign({ uid: 'other', admin: true }, 'x', ['org'])).toBe(true)
    expect(mayAssign(me, 'org', null)).toBe(true)
    expect(mayAssign(me, 'x', null)).toBe(false)
  })
  it('the owner ticks; whoever assigned it, organisers and Admins also change it', () => {
    const t = { owner: 'own', createdBy: 'asg', organisers: ['org'] }
    expect([mayEdit({ uid: 'own', admin: false }, t), mayTick({ uid: 'own', admin: false }, t)]).toEqual([false, true])
    expect([mayEdit({ uid: 'asg', admin: false }, t), mayEdit({ uid: 'org', admin: false }, t), mayEdit({ uid: 'z', admin: true }, t)]).toEqual([true, true, true])
    expect(mayTick({ uid: 'z', admin: false }, t)).toBe(false)
    expect(readersOf('own', 'org', ['org', 'dg'])).toEqual(['own', 'org', 'dg'])
  })
  it('overdue once the due day has passed and it is not done', () => {
    expect(isOverdue({ done: false, due: '2026-12-08' }, '2026-12-09')).toBe(true)
    expect(isOverdue({ done: false, due: '2026-12-09' }, '2026-12-09')).toBe(false)
    expect(isOverdue({ done: true, due: '2026-12-01' }, '2026-12-09')).toBe(false)
  })
})

describe('carry to the next meeting', () => {
  const T = (id: string, extra: object) => ({ id, done: false, secret: false, bookingId: 'm1', srcStart: 100, organisers: ['org'], ...extra })
  const meeting = { id: 'm2', organisers: ['org', 'dg'], start: 200 }
  it('takes unfinished tasks from the same organisers’ earlier meetings, never confidential ones', () => {
    const tasks = [T('a', {}), T('b', { done: true }), T('c', { secret: true }), T('d', { organisers: ['x'] }), T('e', { srcStart: 300 }), T('f', { bookingId: 'm2' }), T('g', { bookingId: null, srcStart: null }), T('h', { organisers: ['dg'] })]
    expect(carried(tasks, meeting).map((t) => t.id)).toEqual(['a', 'h'])
  })
  it('puts one review item on top, refreshes it, and removes it when nothing is left', () => {
    const ag = [{ topic: 'ស្វាគមន៍', min: 5, presenter: '' }]
    const one = withCarryItem(ag, 12)
    expect(one[0]).toEqual({ topic: `${CARRY_TOPIC} (១២)`, min: 24, presenter: '' })
    expect(withCarryItem(one, 2).map((a) => a.topic)).toEqual([`${CARRY_TOPIC} (២)`, 'ស្វាគមន៍'])
    expect(withCarryItem(one, 0)).toEqual(ag)
    expect(withCarryItem(ag, 40)[0].min).toBe(30)
  })
})
