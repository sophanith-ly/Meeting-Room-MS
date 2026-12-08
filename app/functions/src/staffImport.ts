import { getAuth } from 'firebase-admin/auth'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'
import { logger } from 'firebase-functions/v2'
import { HttpsError as BaseError, onCall, type FunctionsErrorCode } from 'firebase-functions/v2/https'
import { cleanDepts, cleanRows, planImport } from './staff'

class HttpsError extends BaseError {
  constructor(code: FunctionsErrorCode, reason: string) {
    super(code, reason, { reason })
  }
}

// Admin uploads the parsed Excel rows. dryRun returns the check; otherwise valid rows are written,
// error rows are skipped, and only the people the Admin ticked in `deactivate` are switched off.
export const importStaff = onCall({ timeoutSeconds: 120, memory: '512MiB' }, async (req) => {
  if (req.auth?.token.admin !== true) throw new HttpsError('permission-denied', 'not-admin')
  const body = (req.data ?? {}) as { staff?: unknown; depts?: unknown; dryRun?: unknown; deactivate?: unknown }
  const staff = cleanRows(body.staff)
  if (!staff.length) throw new HttpsError('invalid-argument', 'no-rows')
  const db = getFirestore()
  const [usersSnap, deptSnap] = await Promise.all([db.collection('users').get(), db.collection('departments').get()])
  const plan = planImport(
    staff,
    cleanDepts(body.depts),
    usersSnap.docs.map((d) => ({ id: d.id, data: d.data() })),
    deptSnap.docs.map((d) => ({ id: d.id, data: d.data() })),
    req.auth.uid,
  )
  if (body.dryRun !== false) return plan

  const offIds = new Set(Array.isArray(body.deactivate) ? body.deactivate.map(String) : [])
  const toOff = plan.missing.filter((m) => offIds.has(m.id) && !m.self)
  const writes: [string, string, Record<string, unknown>][] = [
    ...plan.depts.filter((d) => d.data && d.status !== 'same').map((d) => ['departments', d.code, { ...d.data!, updatedAt: FieldValue.serverTimestamp() }] as [string, string, Record<string, unknown>]),
    ...plan.rows.filter((r) => r.data && r.status !== 'same').map((r) => ['users', r.staffId, { ...r.data!, updatedAt: FieldValue.serverTimestamp() }] as [string, string, Record<string, unknown>]),
    ...toOff.map((m) => ['users', m.id, { active: false, deactivatedAt: FieldValue.serverTimestamp() }] as [string, string, Record<string, unknown>]),
  ]
  // 400 writes per batch keeps well under Firestore's 500 limit.
  for (let i = 0; i < writes.length; i += 400) {
    const batch = db.batch()
    for (const [col, id, data] of writes.slice(i, i + 400)) batch.set(db.collection(col).doc(id), data, { merge: true })
    await batch.commit()
  }
  // Switched-off staff are signed out everywhere within the hour.
  for (const m of toOff) await getAuth().revokeRefreshTokens(m.id).catch(() => undefined)

  const result = { new: plan.stats.new, changed: plan.stats.changed, skipped: plan.stats.errors, deactivated: toOff.length, departments: plan.depts.filter((d) => d.data && d.status !== 'same').length }
  await db.collection('auditLog').add({ action: 'staff-import', uid: req.auth.uid, at: new Date(), ...result })
  logger.info('staff-import', { uid: req.auth.uid, ...result })
  return { done: true, result, plan }
})
