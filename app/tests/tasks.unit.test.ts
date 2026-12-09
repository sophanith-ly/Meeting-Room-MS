import { describe, expect, it } from 'vitest'
import { carriedFor, sortTasks, stateOf, taskFormErrors } from '../web/src/lib/tasks'

describe('tasks', () => {
  it('state: done, overdue, due today or open', () => {
    expect(['2026-12-08', '2026-12-09', '2026-12-10'].map((due) => stateOf({ done: false, due }, '2026-12-09'))).toEqual(['late', 'today', 'open'])
    expect(stateOf({ done: true, due: '2026-12-01' }, '2026-12-09')).toBe('done')
  })
  it('unfinished first by due date, done ones last, newest first', () => {
    const T = (title: string, due: string, done = false, doneAt: number | null = null) => ({ title, due, done, doneAt })
    expect(sortTasks([T('d', '2026-12-01', true, 5), T('b', '2026-12-10'), T('a', '2026-12-03'), T('e', '2026-12-02', true, 9)]).map((t) => t.title)).toEqual(['a', 'b', 'e', 'd'])
  })
  it('the form needs a task and a due date', () => {
    expect(taskFormErrors({ title: ' ', due: '' })).toEqual(['title-missing', 'due-bad'])
    expect(taskFormErrors({ title: 'x', due: '2026-12-20' })).toEqual([])
  })
  it('chooses what goes on the next agenda as the server does', () => {
    const T = (id: string, extra: object) => ({ id, done: false, secret: false, bookingId: 'm1', srcStart: 100, organisers: ['org'], ...extra })
    expect(carriedFor([T('a', {}), T('b', { secret: true }), T('c', { srcStart: 500 })], { id: 'm2', organisers: ['org'], start: 200 }).map((t) => t.id)).toEqual(['a'])
  })
})
