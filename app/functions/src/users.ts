import { getFirestore, type DocumentSnapshot } from 'firebase-admin/firestore'

export interface StaffUser {
  name: string
  rank: string
  dept?: string
  phone: string
  active?: boolean
  admin?: boolean
  perms?: Record<string, boolean>
  telegramChatId?: number
}

export async function findByPhone(phone: string): Promise<DocumentSnapshot | null> {
  const snap = await getFirestore().collection('users').where('phone', '==', phone).limit(2).get()
  // Two staff with one phone is a data error: refuse rather than guess.
  return snap.size === 1 ? snap.docs[0] : null
}

export function claimsFor(u: StaffUser) {
  return { admin: u.admin === true, rank: u.rank, dept: u.dept ?? null, perms: u.perms ?? {} }
}
