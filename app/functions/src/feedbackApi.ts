// feedback/{id}: kind, text, page, by, byName, at. Written only here; nobody reads it from the app.
// The IT team (perms.it_support) is told by an in-app notice, which also goes to Telegram.
import { FieldValue, getFirestore } from 'firebase-admin/firestore'
import { HttpsError as BaseError, onCall, type FunctionsErrorCode } from 'firebase-functions/v2/https'
import { cleanFeedback, feedbackErrors, feedbackTo, rate } from './feedback'

class HttpsError extends BaseError {
  constructor(code: FunctionsErrorCode, reason: string) {
    super(code, reason, { reason })
  }
}
const db = () => getFirestore()

export const sendFeedback = onCall(async (req) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'signed-out')
  const uid = req.auth.uid
  const f = cleanFeedback(req.data)
  const errors = feedbackErrors(f)
  if (errors.length) throw new HttpsError('invalid-argument', errors[0])
  const [self, it, admins] = await Promise.all([
    db().doc(`users/${uid}`).get(),
    db().collection('users').where('perms.it_support', '==', true).get(),
    db().collection('users').where('admin', '==', true).get(),
  ])
  if (!self.exists || self.get('active') === false) throw new HttpsError('permission-denied', 'not-staff')
  const active = (q: FirebaseFirestore.QuerySnapshot) => q.docs.filter((d) => d.get('active') !== false).map((d) => d.id)
  const to = feedbackTo(active(it), active(admins), uid)
  const byName = String(self.get('name') ?? uid)
  const ref = db().collection('feedback').doc()
  await db().runTransaction(async (tx) => {
    const rref = db().doc(`feedbackRate/${uid}`)
    const next = rate((await tx.get(rref)).data() as { since: number; n: number } | undefined, Date.now())
    if (!next) throw new HttpsError('resource-exhausted', 'too-many')
    tx.set(rref, next)
    tx.set(ref, { ...f, by: uid, byName, at: Date.now() })
    for (const u of to) {
      tx.set(db().collection('notifications').doc(), {
        uid: u, kind: 'feedback-' + f.kind, feedbackId: ref.id, data: { by: byName, reason: f.text, what: f.page || '/' }, read: false, at: FieldValue.serverTimestamp(),
      })
    }
  })
  return { id: ref.id, sent: to.length }
})
