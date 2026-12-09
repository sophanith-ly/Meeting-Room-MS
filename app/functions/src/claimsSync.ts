import { getAuth } from 'firebase-admin/auth'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'
import { logger } from 'firebase-functions/v2'
import { onDocumentWrittenWithAuthContext } from 'firebase-functions/v2/firestore'
import { claimsFieldsChanged, computeClaims, type ActingDoc } from './claims'

/**
 * Recompute and store one person's claims. Writes claimsSync/{uid} so their open app refreshes
 * its token at once. Staff who never signed in have no Auth user yet: sign-in sets claims then.
 */
export async function syncClaimsFor(uid: string, createIfMissing = false): Promise<void> {
  const db = getFirestore()
  const auth = getAuth()
  const user = (await db.collection('users').doc(uid).get()).data()
  const exists = await auth.getUser(uid).then(() => true, () => false)
  if (!exists) {
    if (!createIfMissing || !user || user.active === false) return
    await auth.createUser({ uid })
  }
  if (!user || user.active === false) {
    await auth.setCustomUserClaims(uid, null)
    await auth.revokeRefreshTokens(uid)
  } else {
    const actings = (await db.collection('actings').where('uid', '==', uid).get()).docs.map((d) => d.data() as ActingDoc)
    await auth.setCustomUserClaims(uid, { ...computeClaims(user, actings, Date.now()) })
  }
  await db.collection('claimsSync').doc(uid).set({ at: FieldValue.serverTimestamp() })
}

// Writes by Cloud Functions (the Excel import logs itself) come as service_account or system.
const fromApp = (t: string) => t !== 'service_account' && t !== 'system'

const granted = (u?: Record<string, unknown>) => [
  ...(u?.admin === true ? ['admin'] : []),
  ...Object.entries((u?.perms as Record<string, unknown>) ?? {}).filter(([, v]) => v === true).map(([k]) => k),
]

export const syncUserClaims = onDocumentWrittenWithAuthContext('users/{uid}', async (event) => {
  const before = event.data?.before.data()
  const after = event.data?.after.data()
  if (!claimsFieldsChanged(before, after)) return
  await syncClaimsFor(event.params.uid)
  logger.info('claims synced', { uid: event.params.uid })
  // Activity log for permission changes made in the app (the Excel import logs itself).
  const was = granted(before), now = granted(after)
  const added = now.filter((p) => !was.includes(p)), removed = was.filter((p) => !now.includes(p))
  if (before && after && fromApp(event.authType) && (added.length || removed.length)) {
    await getFirestore().collection('auditLog').add({ action: 'perm-change', uid: event.authId ?? '', target: event.params.uid, added, removed, at: new Date() })
  }
})

export const syncActingClaims = onDocumentWrittenWithAuthContext('actings/{id}', async (event) => {
  const before = event.data?.before.data()
  const after = event.data?.after.data()
  const uids = new Set([before?.uid, after?.uid].filter((u): u is string => typeof u === 'string'))
  for (const uid of uids) await syncClaimsFor(uid)
  const a = after ?? before
  if (a && fromApp(event.authType)) {
    const action = !after || after.active === false ? 'acting-end' : 'acting-set'
    await getFirestore().collection('auditLog').add({ action, uid: event.authId ?? '', target: a.uid, as: a.as, from: a.from, to: a.to, at: new Date() })
  }
})
