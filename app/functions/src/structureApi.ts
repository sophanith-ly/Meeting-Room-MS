// Users page → Structure: Admin keeps the departments and their offices (structure.ts has the checks).
import { FieldValue, getFirestore } from 'firebase-admin/firestore'
import { HttpsError as BaseError, onCall, type FunctionsErrorCode } from 'firebase-functions/v2/https'
import { checkDept, cleanDept, deptInUse, planFill, type Office, type Person } from './structure'

class HttpsError extends BaseError {
  constructor(code: FunctionsErrorCode, reason: string, extra: Record<string, unknown> = {}) {
    super(code, reason, { reason, ...extra })
  }
}
const admin = (req: { auth?: { token: Record<string, unknown> } }) => {
  if (req.auth?.token.admin !== true) throw new HttpsError('permission-denied', 'not-admin')
}
async function load() {
  const db = getFirestore()
  const [depts, users] = await Promise.all([db.collection('departments').get(), db.collection('users').get()])
  return {
    db,
    depts: depts.docs.map((d) => ({ id: d.id, ...(d.data() as { nameKm?: string; offices?: Office[]; order?: number }) })),
    people: users.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Person, 'id'>) })),
  }
}

/** Create or change one department and its offices. People in a renamed office follow it. */
export const saveDept = onCall(async (req) => {
  admin(req)
  const d = cleanDept(req.data)
  const isNew = (req.data as { isNew?: unknown })?.isNew === true
  const { db, depts, people } = await load()
  const prev = depts.find((x) => x.id === d.code)
  const r = checkDept(d, isNew, prev, depts, people)
  if (!r.data) throw new HttpsError('invalid-argument', 'issues', { issues: r.issues })
  const order = prev?.order ?? Math.max(0, ...depts.map((x) => x.order ?? 0)) + 1
  const batch = db.batch()
  batch.set(db.doc(`departments/${d.code}`), { ...r.data, order, updatedAt: FieldValue.serverTimestamp() }, { merge: true })
  for (const m of r.moved.slice(0, 450)) batch.update(db.doc(`users/${m.id}`), { office: m.office, updatedAt: FieldValue.serverTimestamp() })
  batch.set(db.collection('auditLog').doc(), { action: isNew ? 'dept-new' : 'dept-edit', uid: req.auth!.uid, at: new Date(), target: d.code, name: d.nameKm, moved: r.moved.length })
  await batch.commit()
  return { code: d.code, moved: r.moved.length }
})

export const removeDept = onCall(async (req) => {
  admin(req)
  const code = String((req.data as { code?: unknown })?.code ?? '')
  const { db, depts, people } = await load()
  const prev = depts.find((x) => x.id === code)
  if (!prev) throw new HttpsError('not-found', 'no-dept')
  const n = deptInUse(code, people)
  if (n) throw new HttpsError('failed-precondition', 'dept-in-use', { n })
  await db.doc(`departments/${code}`).delete()
  await db.collection('auditLog').add({ action: 'dept-remove', uid: req.auth!.uid, at: new Date(), target: code, name: prev.nameKm ?? '' })
  return { code }
})

/** One tap: add the departments and offices of the 2025 prakas that are not in the app yet. */
export const fillStructure = onCall(async (req) => {
  admin(req)
  const { db, depts } = await load()
  const plan = planFill(depts)
  if (!plan.writes.length) return { depts: 0, offices: 0 }
  const batch = db.batch()
  for (const w of plan.writes) batch.set(db.doc(`departments/${w.code}`), { ...w.data, updatedAt: FieldValue.serverTimestamp() }, { merge: true })
  batch.set(db.collection('auditLog').doc(), { action: 'dept-fill', uid: req.auth!.uid, at: new Date(), depts: plan.depts, offices: plan.offices })
  await batch.commit()
  return { depts: plan.depts, offices: plan.offices }
})
