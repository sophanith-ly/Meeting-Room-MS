// Who sees what on the phone (bottom bar, menu drawer, home page), as agreed with NIS on 14 Dec 2026.
// UX only: Cloud Functions and Firestore rules are what actually allow or refuse an action.
import type { Profile } from './session'

/** Leaders and Admin: they approve bookings or sign letters, so they get «Book» and «Approve» in the bottom bar. */
export const isLeader = (p: Profile | null) => !!(p?.admin || p?.perms.can_approve || p?.perms.backup_approver || p?.perms.can_sign)

/** Officers an Admin allowed to book for their department. Everyone else only sees their own meetings. */
export const canBook = (p: Profile | null) => !!(p?.admin || p?.perms.can_book || p?.perms.can_book_on_behalf || isLeader(p))

/** Taking attendance: attendance officers and the people who organise meetings. */
export const canScan = (p: Profile | null) => !!(p?.perms.attendance || canBook(p))
