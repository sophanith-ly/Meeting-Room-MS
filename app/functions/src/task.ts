// Follow-up tasks (issue #8). Pure, so it is unit-tested (test/task.test.ts).
// A task comes from a meeting (the organisers assign it) or is personal. The owner is told, ticks it done,
// and an unfinished task from a meeting goes on the agenda of the same organiser's next meeting.

export const MAX_TITLE = 300
export const CARRY_TOPIC = 'ពិនិត្យការងារតាមដានពីប្រជុំមុន'

export interface TaskInput { title: string; owner: string | null; due: string; bookingId: string | null }
export interface TaskDoc {
  title: string; owner: string; createdBy: string; due: string; done: boolean
  bookingId: string | null; organisers: string[]; secret: boolean; srcStart: number | null; overdueTold?: boolean
}

const ID_RE = /^[A-Za-z0-9_-]{1,60}$/
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

export function cleanTask(raw: unknown): TaskInput {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  return {
    title: typeof r.title === 'string' ? r.title.trim().replace(/\s+/g, ' ').slice(0, MAX_TITLE) : '',
    owner: typeof r.owner === 'string' && ID_RE.test(r.owner) ? r.owner : null,
    due: typeof r.due === 'string' && DATE_RE.test(r.due) && !Number.isNaN(Date.parse(r.due)) ? r.due : '',
    bookingId: typeof r.bookingId === 'string' && ID_RE.test(r.bookingId) ? r.bookingId : null,
  }
}

export function taskErrors(t: TaskInput): string[] {
  const out: string[] = []
  if (!t.title) out.push('title-missing')
  if (!t.due) out.push('due-bad')
  return out
}

/** Who may assign: anyone for themselves; for others only from a meeting they organise (or an Admin). */
export function mayAssign(me: { uid: string; admin: boolean }, owner: string, organisers: string[] | null): boolean {
  if (organisers) return me.admin || organisers.includes(me.uid)
  return owner === me.uid
}

/** Who may change, tick or delete: the owner (tick only), whoever assigned it, the meeting's organisers, an Admin. */
export const mayEdit = (me: { uid: string; admin: boolean }, t: Pick<TaskDoc, 'createdBy' | 'organisers'>) => me.admin || me.uid === t.createdBy || t.organisers.includes(me.uid)
export const mayTick = (me: { uid: string; admin: boolean }, t: Pick<TaskDoc, 'owner' | 'createdBy' | 'organisers'>) => mayEdit(me, t) || me.uid === t.owner

/** Who reads it: the owner, whoever assigned it, and the source meeting's organisers. */
export const readersOf = (owner: string, createdBy: string, organisers: string[]) => [...new Set([owner, createdBy, ...organisers])]

/** Overdue: not done and the due day (Phnom Penh) is before today. */
export const isOverdue = (t: Pick<TaskDoc, 'done' | 'due'>, today: string) => !t.done && t.due < today

/**
 * Tasks that go on a meeting's agenda: unfinished, from an earlier meeting of the same organisers,
 * never from a confidential meeting (its tasks would show their topic to other invitees).
 */
export function carried<T extends Pick<TaskDoc, 'done' | 'bookingId' | 'organisers' | 'secret' | 'srcStart'>>(tasks: T[], meeting: { id: string; organisers: string[]; start: number }): T[] {
  return tasks.filter((t) => !t.done && !t.secret && t.bookingId && t.bookingId !== meeting.id && t.srcStart !== null && t.srcStart < meeting.start && t.organisers.some((o) => meeting.organisers.includes(o)))
}

export interface AgendaItem { topic: string; min: number; presenter: string }

/** Puts (or refreshes) the follow-up review at the top of the agenda; removes it when nothing is left to review. */
export function withCarryItem(agenda: AgendaItem[], n: number): AgendaItem[] {
  const rest = agenda.filter((a) => !a.topic.startsWith(CARRY_TOPIC))
  if (!n) return rest
  const km = String(n).replace(/\d/g, (d) => '០១២៣៤៥៦៧៨៩'[+d])
  return [{ topic: `${CARRY_TOPIC} (${km})`, min: Math.min(30, Math.max(5, n * 2)), presenter: '' }, ...rest]
}
