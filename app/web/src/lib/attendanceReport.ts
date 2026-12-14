// The attendance report download (Excel), from a list's or a meeting's page (issue #35): everyone on the roster and
// when they arrived, each day. Read fresh from Firestore, so it is complete after the event too.
import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore'
import { attendanceSheet, type Attendance, type Roster } from './attendance'
import { fileBase } from './cards'
import { db } from './firebase'
import { writeXlsx } from './sheetFiles'

const dayOf = (ms: number) => new Date(ms + 7 * 3600e3).toISOString().slice(0, 10)

/** Returns false when there is no roster to report on (not saved, not approved, or not allowed). */
export async function downloadAttendanceReport(bookingId: string, who: (rank: string, role: string, kind?: string) => string): Promise<boolean> {
  const rs = await getDoc(doc(db, 'rosters', bookingId)).catch(() => null)
  if (!rs?.exists()) return false
  const r = rs.data() as Roster
  const s = await getDocs(query(collection(db, 'attendance'), where('bookingId', '==', bookingId)))
  const recs = s.docs.map((x) => ({ id: x.id, ...(x.data() as Omit<Attendance, 'id'>) }))
  // Staff gender as it is now (the list keeps what it was when the meeting was last saved).
  const users = r.kind === 'cardSet' ? null : await getDocs(collection(db, 'users')).catch(() => null)
  const genders = new Map((users?.docs ?? []).map((d) => [d.id, String(d.get('gender') ?? '')]))
  const rows = attendanceSheet(r, recs, (rank, role) => who(rank, role, r.kind), genders)
  const blob = writeXlsx(rows, 'វត្តមាន', [7, 32, 8, 30, 20, ...r.slots.map(() => 16), 14])
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = fileBase('របាយការណ៍វត្តមាន', r.title ?? bookingId, r.slots[0] ? dayOf(r.slots[0].start) : '') + '.xlsx'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10000)
  return true
}
