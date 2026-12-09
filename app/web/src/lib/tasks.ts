// Follow-up tasks (issue #8). Pure helpers (no Firebase), unit-tested in tests/tasks.unit.test.ts.
// The rules are enforced by Cloud Functions (functions/src/task.ts) and firestore.rules.

export interface Task {
  id: string; title: string; owner: string; ownerName: string; due: string; done: boolean; doneAt: number | null
  bookingId: string | null; organisers: string[]; secret: boolean; srcStart: number | null; srcTitle: string | null
  createdBy: string; createdByName: string; at: number
}
export type TaskState = 'done' | 'late' | 'today' | 'open'

export const stateOf = (t: Pick<Task, 'done' | 'due'>, today: string): TaskState => (t.done ? 'done' : t.due < today ? 'late' : t.due === today ? 'today' : 'open')

/** Unfinished first, the most urgent (earliest due) on top; done ones last, newest first. */
export function sortTasks<T extends Pick<Task, 'done' | 'due' | 'doneAt' | 'title'>>(list: T[]): T[] {
  return [...list].sort((a, b) => Number(a.done) - Number(b.done) || (a.done ? (b.doneAt ?? 0) - (a.doneAt ?? 0) : a.due.localeCompare(b.due)) || a.title.localeCompare(b.title))
}

export function taskFormErrors(f: { title: string; due: string }): string[] {
  const out: string[] = []
  if (!f.title.trim()) out.push('title-missing')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.due)) out.push('due-bad')
  return out
}

/** The same choice as the server (functions/src/task.ts carried): what goes on this meeting's agenda. */
export function carriedFor<T extends Pick<Task, 'done' | 'secret' | 'bookingId' | 'srcStart' | 'organisers'>>(tasks: T[], meeting: { id: string; organisers: string[]; start: number }): T[] {
  return tasks.filter((t) => !t.done && !t.secret && t.bookingId && t.bookingId !== meeting.id && t.srcStart !== null && t.srcStart < meeting.start && t.organisers.some((o) => meeting.organisers.includes(o)))
}
