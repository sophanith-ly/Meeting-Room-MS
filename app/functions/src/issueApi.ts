// Room problem reports (issue #11). Written only here; firestore.rules let the reporter and Admins read them.
//   roomIssues/{id}  room, kind, note, photo (Storage path), reporter, state: new → sent / blocked → fixed
// Admins are told of each new report; the reporter is told when it is fixed.
import { FieldValue, getFirestore, type Transaction } from 'firebase-admin/firestore'
import { logger } from 'firebase-functions/v2'
import { HttpsError as BaseError, onCall, type CallableRequest, type FunctionsErrorCode } from 'firebase-functions/v2/https'
import { ACTIONS, canMove, cleanIssue, issueErrors, maintText, type Action, type IssueKind, type IssueState } from './issue'
import { BOT_TOKEN, sendMessage } from './telegram'

class HttpsError extends BaseError {
  constructor(code: FunctionsErrorCode, reason: string, extra: Record<string, unknown> = {}) {
    super(code, reason, { reason, ...extra })
  }
}
const db = () => getFirestore()

function caller(req: CallableRequest) {
  const t = req.auth?.token
  if (!req.auth || !t) throw new HttpsError('unauthenticated', 'signed-out')
  return { uid: req.auth.uid, admin: t.admin === true }
}

const audit = (tx: Transaction, action: string, uid: string, data: Record<string, unknown>) =>
  tx.set(db().collection('auditLog').doc(), { action, uid, at: new Date(), ...data })

const notify = (tx: Transaction, uid: string, kind: string, issueId: string, data: Record<string, unknown>) =>
  tx.set(db().collection('notifications').doc(), { uid, kind, issueId, data, read: false, at: FieldValue.serverTimestamp() })

/** Any active staff member reports a problem in a room. */
export const reportIssue = onCall(async (req) => {
  const me = caller(req)
  const i = cleanIssue(req.data, me.uid)
  const errors = issueErrors(i)
  if (errors.length) throw new HttpsError('invalid-argument', errors[0], { errors })

  const [self, room, admins] = await Promise.all([
    db().doc(`users/${me.uid}`).get(),
    db().doc(`rooms/${i.roomId}`).get(),
    db().collection('users').where('admin', '==', true).get(),
  ])
  if (!self.exists || self.get('active') === false) throw new HttpsError('permission-denied', 'not-staff')
  if (!room.exists) throw new HttpsError('not-found', 'room-missing')

  const ref = db().collection('roomIssues').doc()
  const byName = String(self.get('name') ?? me.uid)
  const roomName = String(room.get('name') ?? i.roomId)
  await db().runTransaction(async (tx) => {
    tx.set(ref, { ...i, roomName, by: me.uid, byName, state: 'new', at: Date.now(), updatedAt: Date.now(), updatedBy: me.uid })
    for (const a of admins.docs) if (a.id !== me.uid && a.get('active') !== false) notify(tx, a.id, 'issue-new', ref.id, { room: roomName, kind: i.kind, by: byName })
    audit(tx, 'issue-report', me.uid, { issueId: ref.id, roomId: i.roomId })
  })
  return { id: ref.id }
})

/** Admin: send to the maintenance team (Telegram), mark the room blocked, or mark it fixed. */
export const updateIssue = onCall({ secrets: [BOT_TOKEN] }, async (req) => {
  const me = caller(req)
  if (!me.admin) throw new HttpsError('permission-denied', 'not-admin')
  const r = (req.data ?? {}) as { id?: unknown; action?: unknown }
  const id = typeof r.id === 'string' && /^[A-Za-z0-9_-]{1,60}$/.test(r.id) ? r.id : ''
  const action = ACTIONS.includes(r.action as Action) ? (r.action as Action) : null
  if (!id || !action) throw new HttpsError('invalid-argument', 'bad-request')
  const ref = db().doc(`roomIssues/${id}`)

  // The maintenance chat is set by the Admin on the Room problems tab (settings/maintenance).
  let chatId: string | null = null
  if (action === 'sent') {
    chatId = String((await db().doc('settings/maintenance').get()).get('telegramChatId') ?? '').trim() || null
    if (!chatId) throw new HttpsError('failed-precondition', 'no-maint-chat')
  }

  const issue = await db().runTransaction(async (tx) => {
    const s = await tx.get(ref)
    if (!s.exists) throw new HttpsError('not-found', 'issue-missing')
    const from = s.get('state') as IssueState
    if (!canMove(from, action)) throw new HttpsError('failed-precondition', 'issue-closed')
    tx.update(ref, { state: action, updatedAt: Date.now(), updatedBy: me.uid, ...(action === 'fixed' ? { fixedAt: Date.now() } : {}) })
    if (action === 'fixed') notify(tx, String(s.get('by')), 'issue-fixed', id, { room: s.get('roomName'), kind: s.get('kind') })
    audit(tx, 'issue-' + action, me.uid, { issueId: id, roomId: s.get('roomId') })
    return s.data() as { roomName: string; kind: IssueKind; note: string; byName: string; at: number }
  })

  if (chatId) {
    try {
      await sendMessage(chatId, maintText(issue))
    } catch (e) {
      logger.error('maintenance message failed', e)
      await ref.update({ state: 'new' }) // let the Admin try again
      throw new HttpsError('unavailable', 'telegram-failed')
    }
  }
  return { ok: true }
})
