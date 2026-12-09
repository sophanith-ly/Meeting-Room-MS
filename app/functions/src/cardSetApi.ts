// Attendee card lists (issue #35): save and delete. See cardSet.ts.
import { randomBytes } from 'node:crypto'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'
import { getStorage } from 'firebase-admin/storage'
import { HttpsError as BaseError, onCall, type FunctionsErrorCode } from 'firebase-functions/v2/https'
import { cardSetErrors, cardSetRoster, cleanCardSet, withCodes } from './cardSet'

class HttpsError extends BaseError {
  constructor(code: FunctionsErrorCode, reason: string) {
    super(code, reason, { reason })
  }
}
const db = () => getFirestore()
const rand = (n: number) => randomBytes(n).toString('base64url')
const ID = /^[A-Za-z0-9_-]{1,64}$/
// The app may name a new list itself (so its QR codes show before the first save).
const NEW_ID = /^cs_[A-Za-z0-9_-]{8,24}$/

interface Roster { scanners: string[]; people: { uid: string; code: string | null }[]; guests?: { id: string; code?: string | null }[] }

async function caller(req: { auth?: { uid: string; token: Record<string, unknown> } }) {
  if (!req.auth) throw new HttpsError('unauthenticated', 'signed-out')
  const me = await db().doc(`users/${req.auth.uid}`).get()
  if (!me.exists || me.get('active') === false) throw new HttpsError('permission-denied', 'not-staff')
  return { uid: req.auth.uid, admin: req.auth.token.admin === true }
}

/**
 * saveCardSet({ id?, meeting?, title, place, date, time, people }) → { id, people }
 * - id: an existing list, which the caller edits (an editor or an Admin).
 * - meeting: a booking id; the list is cardSets/{bookingId}, which the meeting's organisers and attendance-takers edit.
 * - neither, or an id "cs_…" not used yet: a new list on its own; the caller is its editor.
 */
export const saveCardSet = onCall(async (req) => {
  const me = await caller(req)
  const d = (req.data ?? {}) as { id?: unknown; meeting?: unknown }
  const s = cleanCardSet(req.data)
  const errors = cardSetErrors(s)
  if (errors.length) throw new HttpsError('invalid-argument', errors[0])

  const meeting = typeof d.meeting === 'string' && ID.test(d.meeting) ? d.meeting : null
  const askedId = typeof d.id === 'string' && ID.test(d.id) ? d.id : null
  const id = meeting ?? askedId ?? 'cs_' + rand(9)
  const ref = db().doc(`cardSets/${id}`)
  const old = await ref.get()

  let editors: string[] = old.exists ? (old.get('editors') as string[]) : [me.uid]
  let codes: Map<string, string> | null = null
  const bookingId = meeting ?? (old.exists ? (old.get('bookingId') as string | null) : null)
  if (bookingId) {
    const r = await db().doc(`rosters/${bookingId}`).get()
    if (!r.exists) throw new HttpsError('failed-precondition', 'no-meeting')
    const roster = r.data() as Roster
    editors = [...new Set([...editors.filter((u) => old.exists), ...roster.scanners])]
    codes = new Map<string, string>()
    for (const p of roster.people) if (p.code) codes.set('u:' + p.uid, p.code)
    for (const g of roster.guests ?? []) if (g.code) codes.set('g:' + g.id, g.code)
  } else if (askedId && !old.exists && !NEW_ID.test(askedId)) {
    throw new HttpsError('not-found', 'no-list')
  }
  if (!me.admin && !editors.includes(me.uid)) throw new HttpsError('permission-denied', 'not-editor')

  const people = withCodes(s.people, codes, () => rand(9))
  await ref.set({
    title: s.title, place: s.place, date: s.date, endDate: s.endDate, time: s.time, categories: s.categories, show: s.show, ink: s.ink, people, bookingId: bookingId ?? null, editors,
    createdBy: old.exists ? old.get('createdBy') : me.uid, updatedBy: me.uid, updatedAt: Date.now(),
  })
  // A list on its own gets a scanning roster of its own, so its cards record attendance on its day.
  if (!bookingId) {
    const roster = cardSetRoster({ ...s, people }, editors, id)
    const rref = db().doc(`rosters/${id}`)
    if (roster) await rref.set({ ...roster, updatedAt: FieldValue.serverTimestamp() })
    else await rref.delete()
  }
  return { id, people }
})

/** deleteCardSet({ id }): an editor or an Admin removes the list and its templates. */
export const deleteCardSet = onCall(async (req) => {
  const me = await caller(req)
  const id = (req.data as { id?: unknown })?.id
  if (typeof id !== 'string' || !ID.test(id)) throw new HttpsError('invalid-argument', 'id-bad')
  const ref = db().doc(`cardSets/${id}`)
  const old = await ref.get()
  if (!old.exists) return { removed: false }
  if (!me.admin && !(old.get('editors') as string[]).includes(me.uid)) throw new HttpsError('permission-denied', 'not-editor')
  await ref.delete()
  if (!old.get('bookingId')) await db().doc(`rosters/${id}`).delete() // its scanning roster; attendance already taken stays
  try {
    await getStorage().bucket().deleteFiles({ prefix: `cardTemplates/${id}/` })
  } catch {
    // Templates are only a background picture; a leftover one does no harm.
  }
  return { removed: true }
})
