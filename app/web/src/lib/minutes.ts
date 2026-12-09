// Meeting minutes (issue #6). Shapes of what functions/src/minutesApi.ts writes.
import type { Guest } from './meeting'

export interface MinutesItem { topic: string; body: string; decision: string }
export interface MinutesWork {
  bookingId: string; state: 'draft' | 'review' | 'shared'; version: number; items: MinutesItem[]; present: string[]; closedAt: string
  people: { uid: string; name: string; role: string }[]; writers: string[]; approvers: string[]
  note?: string; noteBy?: string; submittedByName?: string; sharedVersion?: number
}
export interface MinutesVersion {
  v: number; bookingId: string; secret: boolean; title: string; start: number; roomName: string | null; items: MinutesItem[]; closedAt: string
  attendees: { uid: string; name: string; role: string; present: boolean }[]; guests: Guest[]
  tasks: { title: string; owner: string; due: string; done: boolean }[]
  writtenBy: string; approvedByName: string; approvedAt: { toMillis(): number } | null; recipients: string[]
}
