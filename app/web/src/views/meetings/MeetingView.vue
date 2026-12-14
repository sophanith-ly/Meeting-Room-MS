<script setup lang="ts">
// One meeting (design: design/canvas/build/meeting.py, mobile m_invite.py).
// The organiser manages attendees, guests, details and the agenda; an invitee reads the invitation and replies.
// Invitees get their attendance QR here; organisers and attendance-takers see who came (spec M3 §3).
// Minutes, files and tasks come in M4.
import { downloadAttendanceReport } from '../../lib/attendanceReport'
import { collection, deleteDoc, doc, getDoc, getDocs, limit, onSnapshot, orderBy, query, Timestamp, where } from 'firebase/firestore'
import QRCode from 'qrcode'
import { computed, onUnmounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { call, dayLabel, dayOf, hmOf, timeRange, type Booking, type CallError } from '../../lib/booking'
import { db } from '../../lib/firebase'
import { num } from '../../lib/holidays'
import { followTitle } from '../../lib/gender'
import { initials } from '../../lib/initials'
import { qrText, slotOn, type Attendance, type Roster } from '../../lib/attendance'
import { agendaPlan, localInput, ROLES, type AgendaItem, type Details, type Guest, type Invite, type Role } from '../../lib/meeting'
import { profile } from '../../lib/session'
import ReportIssue from '../rooms/ReportIssue.vue'
import CarriedTasks from '../tasks/CarriedTasks.vue'
import MeetingTasks from '../tasks/MeetingTasks.vue'
import FilesTab from '../files/FilesTab.vue'
import MinutesTab from './MinutesTab.vue'

const { t, te, locale } = useI18n()
const route = useRoute()
const router = useRouter()
const id = computed(() => String(route.params.id))
const me = computed(() => profile.value?.uid ?? '')
const n = (v: number) => num(v, locale.value)
const rankName = (r?: string) => (r && te('rank.' + r) ? t('rank.' + r) : r ?? '')
const errText = (e: unknown) => {
  const k = (e as CallError).reason
  return t('mt.err.' + (te('mt.err.' + k) ? k : 'unknown'))
}

const booking = ref<Booking & { invitees?: string[]; chairName?: string | null } | null>(null)
const missing = ref(false)
const details = ref<Details | null>(null)
const mine = ref<Invite | null>(null)
const invites = ref<Invite[]>([])
const staff = ref<{ id: string; name: string; rank: string; dept?: string; active?: boolean; gender?: string }[]>([])
let stops: (() => void)[] = []
let stopInv: (() => void) | null = null
const quiet = () => undefined
watch([id, me], ([bid, uid]) => {
  stops.forEach((f) => f())
  stops = []
  booking.value = null
  details.value = null
  mine.value = null
  missing.value = false
  if (!uid) return
  stops.push(
    onSnapshot(doc(db, 'bookings', bid), (s) => {
      booking.value = s.exists() ? ({ id: s.id, ...(s.data() as Omit<Booking, 'id'>) }) : null
      missing.value = !s.exists()
    }, () => (missing.value = true)),
    onSnapshot(doc(db, 'bookingDetails', bid), (s) => (details.value = (s.data() as Details) ?? null), quiet),
    onSnapshot(doc(db, 'invites', `${bid}_${uid}`), (s) => (mine.value = s.exists() ? ({ id: s.id, ...(s.data() as Omit<Invite, 'id'>) }) : null), () => (mine.value = null)),
    onSnapshot(collection(db, 'users'), (s) => (staff.value = s.docs.map((d) => ({ id: d.id, ...(d.data() as { name: string; rank: string; dept?: string; active?: boolean }) })).filter((u) => u.active !== false).sort((a, b) => a.name.localeCompare(b.name)))),
  )
}, { immediate: true })

// A guest's gender follows the title typed in front of the name (លោក, លោកស្រី …) until the organiser picks one.
function guestName(g: Guest, v: string) {
  g.gender = followTitle(g.name, v, g.gender)
  g.name = v
}

const isOrg = computed(() => {
  const b = booking.value
  if (!b) return false
  // Only the person who booked and the leader it is for; Admin manages rooms, not other people's guest lists.
  return b.bookedBy === me.value || b.onBehalfOf === me.value
})
watch([isOrg, id], ([org, bid]) => {
  stopInv?.()
  stopInv = null
  invites.value = []
  if (!org) return
  stopInv = onSnapshot(query(collection(db, 'invites'), where('organisers', 'array-contains', me.value), where('bookingId', '==', bid)), (s) => {
    invites.value = s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Invite, 'id'>) }))
  }, () => (invites.value = []))
}, { immediate: true })
onUnmounted(() => {
  stops.forEach((f) => f())
  stopInv?.()
})

// ---- Header.
const b0 = computed(() => booking.value?.slots[0])
const title = computed(() => details.value?.title ?? booking.value?.title ?? t('bk.secretMeeting'))
const live = computed(() => !!booking.value && ['pending', 'approved', 'take-pending'].includes(booking.value.status))
const badges = computed(() => {
  const b = booking.value
  if (!b) return []
  const st = b.status === 'approved' ? 'chip-ok' : live.value ? 'chip-warn' : 'chip-off'
  return [
    { cls: st, text: t('mt.status.' + b.status) },
    { cls: 'chip-info', text: t('bk.formats.' + b.format) },
    { cls: 'chip-plain', text: t('mt.level.' + (b.secret ? 'secret' : 'normal')) },
  ]
})
const when = computed(() => {
  const b = booking.value
  if (!b || !b0.value) return ''
  const first = `${dayLabel(dayOf(b0.value.start), locale.value)} · ${timeRange(b0.value)}`
  return b.slots.length > 1 ? `${first} · ${t('mt.days', { n: n(b.slots.length) })}` : first
})
const facts = computed(() => {
  const b = booking.value
  if (!b) return []
  const where = b.roomName ? `${b.roomName}` : b.format === 'online' ? details.value?.platform || t('bk.formats.online') : details.value?.address || t('bk.formats.' + b.format)
  return [
    { d: 'M3 5h18v16H3zM3 10h18M8 3v4M16 3v4', v: when.value },
    { d: 'M4 21h16M6 21V4h12v17M14 12h.01', v: where },
    ...(b.chairName ? [{ d: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1', v: t('mt.facts.chair', { name: b.chairName }) }] : []),
    { d: 'M14 3H6v18h12V7zM14 3v4h4', v: b.onBehalfOf ? t('mt.facts.byFor', { name: b.bookedByName, who: b.forName }) : t('mt.facts.by', { name: b.bookedByName }) },
  ]
})
const isTaker = computed(() => !!mine.value && mine.value.role === 'att' && !mine.value.cancelled && !['del', 'no'].includes(mine.value.reply))
const canAtt = computed(() => isOrg.value || isTaker.value)
const onMeeting = computed(() => !!details.value?.people?.includes(me.value))
// Minutes (issue #6): the organisers and minute-takers write; whoever the chair shares them with reads.
const canWriteMin = computed(() => isOrg.value || (!!mine.value && mine.value.role === 'note' && !mine.value.cancelled && mine.value.reply !== 'del'))
const started = computed(() => !!booking.value && booking.value.status === 'approved' && booking.value.slots[0].start <= Date.now())
const tabs = computed(() => ['inv', 'ag', ...(canAtt.value ? ['att'] : []), 'min', ...(onMeeting.value ? ['files'] : []), 'act'])
const tab = computed(() => (route.query.tab === 'ag' ? 'ag' : route.query.tab === 'act' ? 'act' : route.query.tab === 'min' ? 'min' : route.query.tab === 'files' && onMeeting.value ? 'files' : route.query.tab === 'att' && canAtt.value ? 'att' : 'inv'))
const organisers = computed(() => [booking.value?.bookedBy, booking.value?.onBehalfOf].filter((x): x is string => !!x))
const pick = (x: string) => router.replace({ query: { ...route.query, tab: x === 'inv' ? undefined : x } })

// ---- Replies (organiser).
const counts = computed(() => {
  const c = { yes: 0, no: 0, del: 0, wait: 0 }
  for (const i of invites.value) if (!i.cancelled) c[i.reply]++
  return c
})
const sortedInvites = computed(() => [...invites.value].sort((a, b) => ROLES.indexOf(a.role) - ROLES.indexOf(b.role) || a.name.localeCompare(b.name)))
const RS_CLS: Record<string, string> = { yes: 'chip-ok', no: 'chip-bad', del: 'chip-info', wait: 'chip-off' }
const inviteNote = (i: Invite) => (i.cancelReason === 'staff-left' ? t('mt.left') : i.reply === 'no' ? i.reason : i.reply === 'del' ? t('mt.delegated', { name: i.delegateToName ?? '' }) : i.delegateOf ? t('mt.delegateOf', { name: i.delegateOfName ?? '' }) : '')
const anySent = computed(() => invites.value.some((i) => i.sent))

// ---- Organiser's draft: attendees, guests, details and agenda are saved together.
interface Draft { invitees: { uid: string; role: Role }[]; guests: Guest[]; agenda: AgendaItem[]; dress: string; prepare: string; replyBy: string }
const draft = ref<Draft>({ invitees: [], guests: [], agenda: [], dress: '', prepare: '', replyBy: '' })
const editing = ref(false)
const agendaDirty = ref(false)
function fromServer(): Draft {
  // Delegates are added by their sender, not by the organiser, so they are not part of the list the organiser edits.
  return {
    // Cancelled invitations (someone who left NIS) are not offered again.
    invitees: invites.value.filter((i) => !i.delegateOf && !i.cancelled).map((i) => ({ uid: i.uid, role: i.role })),
    guests: (details.value?.guests ?? []).map((g) => ({ ...g, gender: g.gender ?? '' })),
    agenda: (details.value?.agenda ?? []).map((a) => ({ ...a, presenter: a.presenter ?? '' })),
    dress: details.value?.dress ?? '',
    prepare: details.value?.prepare ?? '',
    replyBy: localInput(details.value?.replyBy),
  }
}
watch([invites, details], () => {
  if (!editing.value && !agendaDirty.value) draft.value = fromServer()
}, { deep: true })
function startEdit() {
  draft.value = { ...fromServer(), agenda: draft.value.agenda }
  editing.value = true
}
const staffById = computed(() => new Map(staff.value.map((s) => [s.id, s])))
const q = ref('')
const matches = computed(() => {
  const s = q.value.trim().toLowerCase()
  if (!s) return []
  const taken = new Set(draft.value.invitees.map((i) => i.uid))
  return staff.value.filter((u) => !taken.has(u.id) && u.name.toLowerCase().includes(s)).slice(0, 8)
})
function addPerson(uid: string) {
  draft.value.invitees.push({ uid, role: 'member' })
  q.value = ''
}
function setRole(i: number, role: Role) {
  if (role === 'chair') draft.value.invitees.forEach((x) => { if (x.role === 'chair') x.role = 'member' })
  draft.value.invitees[i].role = role
}

const busy = ref('')
const msg = ref<{ ok: boolean; text: string } | null>(null)
async function save() {
  busy.value = 'save'
  msg.value = null
  try {
    const d = draft.value
    const r = await call<{ added: number; sent: boolean }>('saveMeeting', { id: id.value, invitees: d.invitees, guests: d.guests, agenda: d.agenda, dress: d.dress, prepare: d.prepare, replyBy: d.replyBy })
    msg.value = { ok: true, text: r.sent ? t('mt.saved', { n: n(r.added) }) : t('mt.savedWait') }
    editing.value = false
    agendaDirty.value = false
  } catch (e) {
    msg.value = { ok: false, text: errText(e) }
  } finally {
    busy.value = ''
  }
}
function cancelEdit() {
  editing.value = false
  agendaDirty.value = false
  draft.value = fromServer()
}
async function remind() {
  busy.value = 'remind'
  msg.value = null
  try {
    const r = await call<{ reminded: number }>('remindInvitees', { id: id.value })
    msg.value = { ok: true, text: t('mt.reminded', { n: n(r.reminded) }) }
  } catch (e) {
    msg.value = { ok: false, text: (e as CallError).reason === 'too-soon' ? t('mt.tooSoon') : errText(e) }
  } finally {
    busy.value = ''
  }
}

// ---- Agenda.
const agendaList = computed(() => (isOrg.value ? draft.value.agenda : details.value?.agenda ?? []))
const plan = computed(() => (b0.value ? agendaPlan(agendaList.value, b0.value.start, b0.value.end) : null))
const touch = () => (agendaDirty.value = true)
function addItem() {
  draft.value.agenda.push({ topic: '', min: 15, presenter: '' })
  touch()
}
function moveItem(i: number, dir: -1 | 1) {
  const a = draft.value.agenda
  const j = i + dir
  if (j < 0 || j >= a.length) return
  ;[a[i], a[j]] = [a[j], a[i]]
  touch()
}
function delItem(i: number) {
  draft.value.agenda.splice(i, 1)
  touch()
}
async function copyPrev() {
  msg.value = null
  const start = b0.value?.start ?? Date.now()
  const s = await getDocs(query(collection(db, 'bookings'), where('people', 'array-contains', me.value), where('start', '<', Timestamp.fromMillis(start)), orderBy('start', 'desc'), limit(10)))
  for (const d of s.docs) {
    if (d.id === id.value) continue
    const det = await getDoc(doc(db, 'bookingDetails', d.id)).catch(() => null)
    const ag = (det?.get('agenda') ?? []) as AgendaItem[]
    if (ag.length) {
      draft.value.agenda = ag.map((a) => ({ topic: a.topic, min: a.min, presenter: a.presenter ?? '' }))
      touch()
      msg.value = { ok: true, text: t('mt.copied', { title: String(det?.get('title') ?? '') }) }
      return
    }
  }
  msg.value = { ok: false, text: t('mt.noPrev') }
}
async function sendAgenda() {
  busy.value = 'agenda'
  msg.value = null
  try {
    const r = await call<{ sent: number }>('sendAgenda', { id: id.value })
    msg.value = { ok: true, text: t('mt.agendaSent', { n: n(r.sent) }) }
  } catch (e) {
    msg.value = { ok: false, text: errText(e) }
  } finally {
    busy.value = ''
  }
}

// ---- Details shown to everyone.
const detailRows = computed(() => {
  const d = details.value
  if (!d) return []
  const rows: { k: string; v: string; href?: string }[] = []
  if (d.purpose) rows.push({ k: t('mt.purpose'), v: d.purpose })
  if (d.dress) rows.push({ k: t('mt.dress'), v: d.dress })
  if (d.prepare) rows.push({ k: t('mt.prepare'), v: d.prepare })
  if (d.link) rows.push({ k: t('mt.online'), v: [d.platform, d.link].filter(Boolean).join(' · '), href: /^https?:\/\//.test(d.link) ? d.link : undefined })
  if (d.address) rows.push({ k: t('mt.place'), v: d.address })
  if (d.replyBy) rows.push({ k: t('mt.replyBy'), v: `${dayLabel(dayOf(d.replyBy), locale.value, false)} ${hmOf(d.replyBy)}` })
  return rows
})
const changeText = (c: NonNullable<Details['changes']>[number]) =>
  c.what.map((w) => (w === 'time' ? t('mt.chg.time', { from: `${dayLabel(dayOf(c.from.start), locale.value, false)} ${hmOf(c.from.start)}`, to: `${dayLabel(dayOf(c.to.start), locale.value, false)} ${hmOf(c.to.start)}` }) : t('mt.chg.room', { from: c.from.roomName ?? '—', to: c.to.roomName ?? '—' }))).join(' · ')

// ---- Attendance (organisers and attendance-takers).
const roster = ref<Roster | null>(null)
const records = ref<Attendance[]>([])
const pendingIds = ref(new Set<string>())
const days = computed(() => (booking.value?.slots ?? []).map((x) => dayOf(x.start)))
const attDay = ref('')
watch(days, (d) => {
  if (!d.includes(attDay.value)) attDay.value = d.includes(dayOf(Date.now())) ? dayOf(Date.now()) : d[0] ?? ''
}, { immediate: true })
let stopAtt: (() => void)[] = []
watch([canAtt, id, attDay], ([ok, bid, day]) => {
  stopAtt.forEach((f) => f())
  stopAtt = []
  roster.value = null
  records.value = []
  if (!ok || !day) return
  stopAtt.push(
    onSnapshot(doc(db, 'rosters', bid), (s) => (roster.value = s.exists() ? (s.data() as Roster) : null), () => (roster.value = null)),
    onSnapshot(query(collection(db, 'attendance'), where('bookingId', '==', bid), where('day', '==', day)), { includeMetadataChanges: true }, (s) => {
      records.value = s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Attendance, 'id'>) }))
      pendingIds.value = new Set(s.docs.filter((d) => d.metadata.hasPendingWrites).map((d) => d.id))
    }, () => (records.value = [])),
  )
}, { immediate: true })
onUnmounted(() => stopAtt.forEach((f) => f()))
const attSlot = computed(() => (booking.value ? slotOn(booking.value.slots, attDay.value) : null))
const lateMin = (a: Attendance) => (attSlot.value ? Math.max(0, Math.round((a.at - attSlot.value.start) / 60000)) : 0)
const attRows = computed(() => {
  const byUid = new Map(records.value.map((a) => [a.uid, a]))
  const r = roster.value
  // Gender: the user record as it is now, else what the list kept (guests: chosen, or from the title in the name).
  const genderOf = (uid: string, kept?: string) => staff.value.find((s) => s.id === uid)?.gender || kept || ''
  const rows: { key: string; name: string; sub: string; rec: Attendance | null; guest: boolean; gender: string }[] = []
  for (const p of r?.people ?? []) rows.push({ key: p.uid, name: p.name, sub: `${rankName(p.rank)} · ${t('mt.roles.' + p.role)}`, rec: byUid.get(p.uid) ?? null, guest: false, gender: genderOf(p.uid, p.gender) })
  for (const g of r?.guests ?? []) rows.push({ key: g.id, name: g.name, sub: [g.org, t('mt.guest')].filter(Boolean).join(' · '), rec: byUid.get(g.id) ?? null, guest: true, gender: g.gender ?? '' })
  const known = new Set(rows.map((x) => x.key))
  for (const a of records.value) if (!known.has(a.uid)) rows.push({ key: a.uid, name: a.name, sub: `${rankName(a.rank)} · ${t('mt.att.walkin')}`, rec: a, guest: false, gender: genderOf(a.uid) })
  // People who came first, in arrival order; then everyone not yet in.
  return rows.sort((a, b) => (a.rec ? a.rec.at : Infinity) - (b.rec ? b.rec.at : Infinity) || a.name.localeCompare(b.name))
})
const attCounts = computed(() => {
  const inn = attRows.value.filter((x) => x.rec)
  return { present: inn.length, late: inn.filter((x) => x.rec!.late).length, absent: attRows.value.length - inn.length, women: inn.filter((x) => x.gender === 'f').length }
})
async function undoMark(a: Attendance) {
  msg.value = null
  try {
    await deleteDoc(doc(db, 'attendance', a.id))
  } catch {
    msg.value = { ok: false, text: t('mt.err.unknown') }
  }
}

// ---- My QR (invitee). Made on the phone from the invitation already saved there, so it opens offline.
const showQr = computed(() => {
  const m = mine.value
  return !!m && !!m.code && m.sent && !m.cancelled && m.reply !== 'del' && m.reply !== 'no' && booking.value?.status === 'approved'
})
const qrUrl = ref('')
watch([showQr, () => mine.value?.code, id], async ([ok, code, bid]) => {
  qrUrl.value = ok && code ? await QRCode.toDataURL(qrText(bid, code), { width: 520, margin: 1, errorCorrectionLevel: 'M' }) : ''
}, { immediate: true })
const myAtt = ref<Attendance[]>([])
let stopMyAtt: (() => void) | null = null
watch([showQr, id, me], ([ok, bid, uid]) => {
  stopMyAtt?.()
  stopMyAtt = null
  myAtt.value = []
  if (!ok || !uid) return
  stopMyAtt = onSnapshot(query(collection(db, 'attendance'), where('uid', '==', uid), where('bookingId', '==', bid)), (s) => {
    myAtt.value = s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Attendance, 'id'>) }))
  }, () => (myAtt.value = []))
}, { immediate: true })
onUnmounted(() => stopMyAtt?.())

// ---- Official letter: organisers always; others once they can read it (the signer, or after it is sent).
const hasLetter = ref(false)
let stopLetter: (() => void) | null = null
watch([id, me], ([bid, uid]) => {
  stopLetter?.()
  hasLetter.value = false
  stopLetter = uid ? onSnapshot(doc(db, 'letters', bid), (s) => (hasLetter.value = s.exists()), () => (hasLetter.value = false)) : null
}, { immediate: true })
onUnmounted(() => stopLetter?.())

// ---- Guest cards (issue #1): organisers see each guest's card link (made by the server when the meeting is saved).
const cards = ref(new Map<string, { token: string; state: string }>())
let stopCards: (() => void) | null = null
watch([isOrg, id, me], ([org, bid, uid]) => {
  stopCards?.()
  cards.value = new Map()
  stopCards = org && uid
    ? onSnapshot(query(collection(db, 'guestCards'), where('organisers', 'array-contains', uid), where('bookingId', '==', bid)),
      (s) => (cards.value = new Map(s.docs.map((d) => [String(d.get('guestId')), { token: d.id, state: String(d.get('state')) }]))), () => (cards.value = new Map()))
    : null
}, { immediate: true })
onUnmounted(() => stopCards?.())
const cardOf = (g: { id?: string }) => {
  const c = g.id ? cards.value.get(g.id) : undefined
  return c && c.state !== 'void' ? c : null
}
// ---- Security post (issue #2): what was last sent, and "Send again" for the organiser.
const secOff = computed(() => (booking.value as { securityNotice?: boolean } | null)?.securityNotice === false)
const secSent = computed(() => details.value?.securitySent ?? null)
const secText = computed(() => {
  const s = secSent.value
  if (secOff.value) return t('bk.sp.off')
  if (!s) return t('bk.sp.auto')
  const when = `${dayLabel(dayOf(s.at), locale.value, false)} ${hmOf(s.at)}`
  return t('bk.sp.' + (s.kind === 'cancelled' ? 'cancelled' : s.kind === 'again' ? 'again' : 'sent'), { n: n(s.n), when })
})
const secBusy = ref(false)
const secMsg = ref<{ ok: boolean; text: string } | null>(null)
async function resendSec() {
  secBusy.value = true
  secMsg.value = null
  try {
    await call('resendSecurity', { id: id.value })
    secMsg.value = { ok: true, text: t('bk.sp.done') }
  } catch (e) {
    const r = (e as CallError).reason
    secMsg.value = { ok: false, text: te('bk.sp.err.' + r) ? t('bk.sp.err.' + r) : t('bk.sp.err.generic') }
  } finally {
    secBusy.value = false
  }
}
const copiedCard = ref('')
async function copyCard(token: string) {
  await navigator.clipboard.writeText(`${location.origin}/g/${token}`)
  copiedCard.value = token
  setTimeout(() => (copiedCard.value = ''), 2500)
}
const myToday = computed(() => myAtt.value.find((a) => a.day === dayOf(Date.now())) ?? null)
const myLateMin = computed(() => {
  const a = myToday.value
  const sl = a && booking.value ? slotOn(booking.value.slots, a.day) : null
  return a && sl ? Math.max(0, Math.round((a.at - sl.start) / 60000)) : 0
})

// ---- My reply (invitee).
const myReply = ref<'yes' | 'no' | 'del' | ''>('')
const myReason = ref('')
const myDelegate = ref('')
watch(mine, (m) => {
  if (m && !myReply.value && m.reply !== 'wait') myReply.value = m.reply
}, { immediate: true })
const delegates = computed(() => staff.value.filter((s) => s.id !== me.value))
const myMsg = ref<{ ok: boolean; text: string } | null>(null)
async function sendReply() {
  if (!myReply.value) return
  busy.value = 'reply'
  myMsg.value = null
  try {
    await call('replyInvite', { id: id.value, reply: myReply.value, reason: myReason.value, delegateTo: myDelegate.value })
    const name = staffById.value.get(myDelegate.value)?.name ?? ''
    myMsg.value = { ok: true, text: t('mt.my.sent.' + myReply.value, { name }) }
  } catch (e) {
    myMsg.value = { ok: false, text: errText(e) }
  } finally {
    busy.value = ''
  }
}
// The attendance report (Excel), every day of the meeting.
const reporting = ref(false)
async function attReport() {
  reporting.value = true
  try { await downloadAttendanceReport(id.value, (rank, role) => [te('rank.' + rank) ? t('rank.' + rank) : rank, te('mt.roles.' + role) ? t('mt.roles.' + role) : role].filter(Boolean).join(' · ')) } finally { reporting.value = false }
}
</script>

<template>
  <RouterLink to="/meetings" class="back">
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>{{ t('mt.back') }}
  </RouterLink>

  <section v-if="missing" class="card"><p class="muted">{{ t('mt.notFound') }}</p></section>

  <template v-else-if="booking">
    <header class="head">
      <div class="chips"><span v-for="x in badges" :key="x.text" class="chip" :class="x.cls">{{ x.text }}</span></div>
      <h1 class="page-title">{{ title }}</h1>
      <div class="facts">
        <span v-for="f in facts" :key="f.d" class="fact">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="f.d" /></svg>{{ f.v }}
        </span>
      </div>
    </header>

    <RouterLink v-if="isOrg || hasLetter" :to="`/meetings/${id}/letter`" class="btn btn-ghost self">{{ t('mt.lt.open') }}</RouterLink>

    <div class="tabs" role="tablist">
      <button v-for="x in tabs" :key="x" type="button" role="tab" :aria-selected="tab === x" @click="pick(x)">{{ t('mt.tabs.' + x) }}</button>
    </div>

    <p v-if="msg" class="banner" :class="msg.ok ? 'banner-ok' : 'banner-err'" role="status">{{ msg.text }}</p>

    <!-- Invitation -->
    <div v-if="tab === 'inv'" class="wrap">
      <section v-if="isOrg" class="card main">
        <div class="bar">
          <h2 class="h2 grow">{{ editing ? t('mt.edit') : t('mt.replies') }}</h2>
          <template v-if="!editing">
            <button v-if="booking.status === 'approved' && counts.wait" type="button" class="btn btn-ghost" :disabled="busy === 'remind'" @click="remind">{{ t('mt.remind') }}</button>
            <button v-if="live" type="button" class="btn btn-primary" @click="startEdit">{{ t('mt.edit') }}</button>
          </template>
        </div>
        <p v-if="booking.status !== 'approved' && live" class="banner banner-warn">{{ t('mt.notSent') }}</p>

        <template v-if="!editing">
          <div v-if="anySent" class="counts">
            <div v-for="k in (['yes', 'no', 'del', 'wait'] as const)" :key="k" class="count" :class="RS_CLS[k]"><span class="cn">{{ n(counts[k]) }}</span><span>{{ t('mt.rs.' + k) }}</span></div>
          </div>
          <p v-if="!invites.length && !(details?.guests ?? []).length" class="note pad">{{ t('mt.addPeople') }}</p>
          <div v-for="i in sortedInvites" :key="i.id" class="person" :class="{ off: i.cancelled }">
            <span class="av" aria-hidden="true">{{ initials(i.name) }}</span>
            <span class="who"><span class="nm">{{ i.name }}</span><span class="sub">{{ rankName(i.rank) }} · {{ t('mt.roles.' + i.role) }}</span></span>
            <span v-if="inviteNote(i)" class="pnote">{{ inviteNote(i) }}</span>
            <span v-if="i.sent && !i.cancelled" class="chip" :class="RS_CLS[i.reply]">{{ t('mt.rs.' + i.reply) }}</span>
          </div>
          <div v-for="(g, gi) in details?.guests ?? []" :key="'g' + gi" class="person">
            <span class="av guest" aria-hidden="true">{{ initials(g.name) }}</span>
            <span class="who"><span class="nm">{{ g.name }}</span><span class="sub">{{ [g.org, t('mt.guest')].filter(Boolean).join(' · ') }}</span></span>
            <template v-if="isOrg && cardOf(g)">
              <a class="btn btn-ghost sm" :href="'/g/' + cardOf(g)!.token" target="_blank" rel="noopener">{{ t('mt.gc.open') }}</a>
              <button type="button" class="btn btn-ghost sm" @click="copyCard(cardOf(g)!.token)">{{ copiedCard === cardOf(g)!.token ? t('mt.gc.copied') : t('mt.gc.copy') }}</button>
            </template>
          </div>
          <p v-if="isOrg && (details?.guests ?? []).length && booking?.status !== 'approved'" class="note">{{ t('mt.gc.waitNote') }}</p>
          <div v-if="isOrg && (details?.guests ?? []).length" class="sec-box" :class="{ ok: secSent && !secOff }">
            <span class="sec-t"><strong>{{ secSent && !secOff ? t('bk.sp.sentH') : t('bk.sp.waitH') }}</strong>{{ secText }}
              <span v-if="secSent && secSent.chat && !secSent.telegram" class="err-text">{{ t('bk.sp.tgFail') }}</span></span>
            <button v-if="!secOff && booking?.status === 'approved'" type="button" class="btn btn-ghost" :disabled="secBusy" @click="resendSec">{{ secBusy ? t('bk.sp.sending') : t('bk.sp.resend') }}</button>
          </div>
          <p v-if="secMsg" :class="secMsg.ok ? 'note' : 'err-text'" role="status">{{ secMsg.text }}</p>
        </template>

        <template v-else>
          <label class="field">{{ t('mt.addStaff') }}
            <input v-model="q" class="input" type="search" :placeholder="t('mt.search')" autocomplete="off" />
          </label>
          <div v-if="matches.length" class="matches" role="listbox">
            <button v-for="s in matches" :key="s.id" type="button" class="match" @click="addPerson(s.id)">
              <span class="nm">{{ s.name }}</span><span class="sub">{{ rankName(s.rank) }}</span>
            </button>
          </div>
          <div v-for="(x, xi) in draft.invitees" :key="x.uid" class="person">
            <span class="av" aria-hidden="true">{{ initials(staffById.get(x.uid)?.name ?? '') }}</span>
            <span class="who"><span class="nm">{{ staffById.get(x.uid)?.name ?? x.uid }}</span><span class="sub">{{ rankName(staffById.get(x.uid)?.rank) }}</span></span>
            <select class="input role" :value="x.role" :aria-label="t('mt.role')" @change="setRole(xi, ($event.target as HTMLSelectElement).value as Role)">
              <option v-for="r in ROLES" :key="r" :value="r">{{ t('mt.roles.' + r) }}</option>
            </select>
            <button type="button" class="btn btn-ghost sq" :aria-label="t('mt.remove', { name: staffById.get(x.uid)?.name ?? '' })" @click="draft.invitees.splice(xi, 1)">×</button>
          </div>
          <h3 class="h3">{{ t('mt.guests') }}</h3>
          <div v-for="(g, gi) in draft.guests" :key="gi" class="guest-row">
            <input :value="g.name" class="input" type="text" maxlength="120" :placeholder="t('mt.guestName')" :aria-label="t('mt.guestName')" @input="guestName(g, ($event.target as HTMLInputElement).value)" />
            <input v-model="g.org" class="input" type="text" maxlength="120" :placeholder="t('mt.guestOrg')" :aria-label="t('mt.guestOrg')" />
            <select v-model="g.gender" class="input gsel" :aria-label="t('gender.label')"><option value="">{{ t('gender.label') }}</option><option value="m">{{ t('gender.m') }}</option><option value="f">{{ t('gender.f') }}</option></select>
            <button type="button" class="btn btn-ghost sq" :aria-label="t('mt.remove', { name: g.name })" @click="draft.guests.splice(gi, 1)">×</button>
          </div>
          <button type="button" class="btn btn-ghost self" @click="draft.guests.push({ name: '', org: '', gender: '' })">{{ t('mt.addGuest') }}</button>
          <p class="note">{{ t('mt.guestNote') }}</p>
          <div class="g3">
            <label class="field">{{ t('mt.dress') }}<input v-model="draft.dress" class="input" type="text" maxlength="120" /></label>
            <label class="field">{{ t('mt.replyBy') }}<input v-model="draft.replyBy" class="input" type="datetime-local" /></label>
          </div>
          <label class="field">{{ t('mt.prepare') }}<textarea v-model="draft.prepare" class="input" rows="2" maxlength="500" /></label>
          <p class="note">{{ t('mt.total', { n: n(draft.invitees.length), g: n(draft.guests.filter((g) => g.name.trim()).length) }) }}</p>
          <div class="acts">
            <button type="button" class="btn btn-ghost" @click="cancelEdit">{{ t('mt.cancel') }}</button>
            <button type="button" class="btn btn-primary" :disabled="busy === 'save'" @click="save">{{ busy === 'save' ? t('mt.saving') : t('mt.save') }}</button>
          </div>
        </template>
      </section>

      <section v-if="mine && !isOrg" class="card main">
        <h2 class="h2">{{ t('mt.my.h') }}</h2>
        <p class="sub">{{ t('mt.my.role') }}: <strong>{{ t('mt.roles.' + mine.role) }}</strong><template v-if="mine.delegateOf"> · {{ t('mt.delegateOf', { name: mine.delegateOfName ?? '' }) }}</template></p>
        <p v-if="mine.cancelled || !live" class="banner banner-err">{{ t('mt.my.closed') }}</p>
        <template v-else-if="mine.reply === 'del'">
          <p class="banner banner-ok">{{ t('mt.my.sent.del', { name: mine.delegateToName ?? '' }) }}</p>
        </template>
        <template v-else>
          <p v-if="mine.reply !== 'wait'" class="note">{{ t('mt.my.current', { r: t('mt.rs.' + mine.reply) }) }}</p>
          <div class="rsvp" role="group" :aria-label="t('mt.my.h')">
            <button v-for="r in (['yes', 'no', 'del'] as const)" :key="r" type="button" class="rbtn" :class="'r-' + r" :aria-pressed="myReply === r" @click="myReply = r">{{ t('mt.rs.' + r) }}</button>
          </div>
          <label v-if="myReply === 'no'" class="field">{{ t('mt.my.reason') }}<textarea v-model="myReason" class="input" rows="2" maxlength="300" /></label>
          <label v-if="myReply === 'del'" class="field">{{ t('mt.my.delegate') }}
            <select v-model="myDelegate" class="input">
              <option value="">{{ t('mt.my.choose') }}</option>
              <option v-for="s in delegates" :key="s.id" :value="s.id">{{ s.name }} · {{ rankName(s.rank) }}</option>
            </select>
            <span class="note">{{ t('mt.my.delegateNote') }}</span>
          </label>
          <button type="button" class="btn btn-primary self" :disabled="!myReply || busy === 'reply'" @click="sendReply">{{ t('mt.my.send') }}</button>
        </template>
        <p v-if="myMsg" class="banner" :class="myMsg.ok ? 'banner-ok' : 'banner-err'" role="status">{{ myMsg.text }}</p>
      </section>

      <section v-if="showQr && qrUrl" class="card main qr-card">
        <h2 class="h2">{{ t('mt.qr.h') }}</h2>
        <img :src="qrUrl" class="qr" width="260" height="260" :alt="t('mt.qr.alt', { name: mine!.name })" />
        <p class="nm">{{ mine!.name }}</p>
        <p class="sub">{{ rankName(mine!.rank) }} · {{ t('mt.roles.' + mine!.role) }}</p>
        <p v-if="myToday" class="banner banner-ok" role="status">{{ myToday.late ? t('mt.qr.inLate', { hm: hmOf(myToday.at), min: n(myLateMin) }) : t('mt.qr.in', { hm: hmOf(myToday.at) }) }}</p>
        <p class="note">{{ t('mt.qr.note') }} {{ t('mt.qr.other') }}</p>
      </section>

      <aside class="side">
        <section class="card col">
          <h2 class="h2">{{ t('mt.details') }}</h2>
          <p v-if="!detailRows.length" class="note">—</p>
          <div v-for="r in detailRows" :key="r.k" class="kv">
            <span class="k">{{ r.k }}</span>
            <a v-if="r.href" :href="r.href" target="_blank" rel="noopener" class="v">{{ r.v }}</a>
            <span v-else class="v">{{ r.v }}</span>
          </div>
        </section>
        <ReportIssue v-if="booking?.roomId" :room-id="booking.roomId" :room-name="booking.roomName ?? ''" :booking-id="booking.id" />
        <section v-if="isOrg" class="card col">
          <h2 class="h2">{{ t('mt.changes') }}</h2>
          <p v-if="!(details?.changes ?? []).length" class="note">{{ t('mt.noChanges') }}</p>
          <div v-for="(c, ci) in details?.changes ?? []" :key="ci" class="kv"><span class="v">{{ changeText(c) }}</span><span class="k">{{ dayLabel(dayOf(c.at), locale, false) }} {{ hmOf(c.at) }}</span></div>
        </section>
      </aside>
    </div>

    <!-- Attendance -->
    <section v-else-if="tab === 'att'" class="card col">
      <div class="bar">
        <h2 class="h2 grow">{{ t('mt.att.h') }}</h2>
        <select v-if="days.length > 1" v-model="attDay" class="input day" :aria-label="t('mt.att.day')">
          <option v-for="d in days" :key="d" :value="d">{{ dayLabel(d, locale, false) }}</option>
        </select>
        <button v-if="booking.status === 'approved'" type="button" class="btn btn-ghost" :disabled="reporting" @click="attReport">{{ reporting ? t('mt.scan.loading') : t('mt.scan.report') }}</button>
        <RouterLink v-if="booking.status === 'approved'" :to="`/cards/${id}?meeting=1`" class="btn btn-ghost">{{ t('mt.att.cardsBtn') }}</RouterLink>
        <RouterLink v-if="booking.status === 'approved'" :to="`/meetings/${id}/scan`" class="btn btn-primary">{{ t('mt.att.open') }}</RouterLink>
      </div>
      <p v-if="booking.status !== 'approved'" class="banner banner-warn">{{ t('mt.att.notApproved') }}</p>
      <div class="counts c3">
        <div class="count chip-ok"><span class="cn">{{ n(attCounts.present) }}</span><span>{{ t('mt.att.present') }}</span></div>
        <div class="count chip-warn"><span class="cn">{{ n(attCounts.late) }}</span><span>{{ t('mt.att.late') }}</span></div>
        <div class="count chip-off"><span class="cn">{{ n(attCounts.absent) }}</span><span>{{ t('mt.att.absent') }}</span></div>
      </div>
      <p v-if="attCounts.present" class="note pad">{{ t('mt.att.women', { n: n(attCounts.present), f: n(attCounts.women) }) }}</p>
      <p v-if="!records.length" class="note pad">{{ t('mt.att.none') }}</p>
      <div v-for="x in attRows" :key="x.key" class="person" :class="{ off: !x.rec }">
        <span class="av" :class="{ guest: x.guest }" aria-hidden="true">{{ initials(x.name) }}</span>
        <span class="who"><span class="nm">{{ x.name }}</span><span class="sub">{{ x.sub }}</span></span>
        <template v-if="x.rec">
          <span class="pnote">{{ hmOf(x.rec.at) }} · {{ t('mt.att.method.' + x.rec.method) }}<template v-if="pendingIds.has(x.rec.id)"> · {{ t('mt.att.pending') }}</template></span>
          <span class="chip" :class="x.rec.late ? 'chip-warn' : 'chip-ok'">{{ x.rec.late ? t('mt.att.lateMin', { min: n(lateMin(x.rec)) }) : t('mt.att.onTime') }}</span>
          <button v-if="x.rec.method !== 'qr' && x.rec.by === me" type="button" class="btn btn-ghost" @click="undoMark(x.rec)">{{ t('mt.att.undo') }}</button>
        </template>
        <span v-else class="chip chip-off">{{ t('mt.att.notIn') }}</span>
      </div>
    </section>

    <!-- Files (issue #7) -->
    <FilesTab v-else-if="tab === 'files'" :booking-id="booking.id" :secret-meeting="!!booking.secret" :locked="!!details?.minutesApprovedAt" :organisers="organisers" :topics="(details?.agenda ?? []).map((a) => a.topic)" />

    <!-- Follow-up tasks (issue #8) -->
    <MinutesTab v-else-if="tab === 'min'" :key="booking.id" :booking-id="booking.id" :can-write="canWriteMin" :started="started" />
    <MeetingTasks v-else-if="tab === 'act'" :booking-id="booking.id" :is-org="isOrg" />

    <!-- Agenda -->
    <section v-else class="card col">
      <div class="bar">
        <h2 class="h2 grow">{{ t('mt.agenda') }}</h2>
        <template v-if="isOrg && live">
          <button type="button" class="btn btn-ghost" @click="copyPrev">{{ t('mt.copyPrev') }}</button>
          <button type="button" class="btn btn-ghost" @click="addItem">{{ t('mt.addItem') }}</button>
          <button v-if="booking.status === 'approved' && !agendaDirty && (details?.agenda ?? []).length" type="button" class="btn btn-ghost" :disabled="busy === 'agenda'" @click="sendAgenda">{{ t('mt.sendAgenda') }}</button>
        </template>
      </div>
      <p v-if="plan?.over" class="banner banner-warn" role="alert">{{ t('mt.over', { total: n(plan.total), booked: n(plan.booked) }) }}</p>
      <p v-if="!agendaList.length" class="note pad">{{ t('mt.noAgenda') }}</p>
      <template v-else>
        <div class="ag ag-head" aria-hidden="true"><span>{{ t('mt.cStart') }}</span><span>{{ t('mt.cTopic') }}</span><span>{{ t('mt.cMin') }}</span><span>{{ t('mt.cPresenter') }}</span><span /></div>
        <template v-if="isOrg && live">
          <div v-for="(a, ai) in draft.agenda" :key="ai" class="ag">
            <span class="time">{{ plan ? hmOf(plan.starts[ai]) : '' }}</span>
            <input v-model="a.topic" class="input" type="text" maxlength="200" :aria-label="t('mt.cTopic')" @input="touch" />
            <input v-model.number="a.min" class="input" type="number" min="1" max="600" :aria-label="t('mt.cMin')" @input="touch" />
            <input v-model="a.presenter" class="input" type="text" maxlength="120" :aria-label="t('mt.cPresenter')" @input="touch" />
            <span class="row-acts">
              <button type="button" class="btn btn-ghost sq" :aria-label="t('mt.up')" :disabled="!ai" @click="moveItem(ai, -1)">↑</button>
              <button type="button" class="btn btn-ghost sq" :aria-label="t('mt.down')" :disabled="ai === draft.agenda.length - 1" @click="moveItem(ai, 1)">↓</button>
              <button type="button" class="btn btn-ghost sq" :aria-label="t('mt.delItem')" @click="delItem(ai)">×</button>
            </span>
          </div>
        </template>
        <template v-else>
          <div v-for="(a, ai) in agendaList" :key="ai" class="ag ro">
            <span class="time">{{ plan ? hmOf(plan.starts[ai]) : '' }}</span>
            <span class="topic">{{ a.topic }}</span>
            <span>{{ n(a.min) }}</span>
            <span class="sub">{{ a.presenter }}</span>
            <span />
          </div>
        </template>
        <p v-if="plan" class="note">{{ t('mt.sum', { total: n(plan.total), booked: n(plan.booked) }) }}</p>
      </template>
      <CarriedTasks v-if="isOrg && live" :booking-id="booking.id" :organisers="organisers" :start="booking.slots[0].start" />
      <div v-if="isOrg && agendaDirty" class="acts">
        <button type="button" class="btn btn-ghost" @click="cancelEdit">{{ t('mt.cancel') }}</button>
        <button type="button" class="btn btn-primary" :disabled="busy === 'save'" @click="save">{{ busy === 'save' ? t('mt.saving') : t('mt.save') }}</button>
      </div>
    </section>
  </template>
</template>

<style scoped>
.back { display: inline-flex; align-items: center; gap: 4px; min-height: 44px; align-self: flex-start; font-size: 14px; font-weight: 600; text-decoration: none; }
.head { display: flex; flex-direction: column; gap: 6px; }
.chips { display: flex; flex-wrap: wrap; gap: 6px; }
.chip-info { background: #E3F2FA; color: #005A8C; }
.chip-bad { background: #FDE8E8; color: #A3121A; }
.facts { display: flex; flex-wrap: wrap; gap: 6px 18px; font-size: 14px; color: var(--ink-2); }
.fact { display: inline-flex; align-items: center; gap: 6px; }
.fact svg { color: var(--muted); flex: none; }
.wrap { display: flex; flex-wrap: wrap; gap: 20px; align-items: flex-start; }
.main { flex: 999 1 520px; min-width: 0; display: flex; flex-direction: column; gap: 12px; }
.side { flex: 1 1 300px; min-width: 0; display: flex; flex-direction: column; gap: 16px; }
.col { display: flex; flex-direction: column; gap: 10px; }
.bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.grow { flex: 1 1 auto; min-width: 0; }
.pad { padding: 8px 0; }
.counts { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
.count { display: flex; flex-direction: column; align-items: center; padding: 10px 4px; border-radius: 12px; font-size: 12.5px; font-weight: 600; text-align: center; }
.cn { font-size: 22px; font-weight: 700; }
.person { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 12px; padding: 10px 0; border-top: 1px solid var(--line-soft); }
.person.off { opacity: 0.55; }
.av { width: 36px; height: 36px; border-radius: 50%; background: var(--accent-soft); color: var(--accent-dark); font-size: 13px; font-weight: 700; display: grid; place-items: center; flex: none; }
.av.guest { background: #FBEEE3; color: #8F4510; }
.sec-box { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin-top: 12px; padding: 12px 14px; border-radius: 12px; background: var(--hover); }
.sec-box.ok { background: #EAF3E5; }
.sec-t { flex: 1 1 240px; display: flex; flex-direction: column; gap: 2px; font-size: 13px; line-height: 1.6; color: var(--ink-2); }
.sec-t strong { color: var(--ink); }
.sec-box .btn { min-height: 44px; }
.person .btn.sm { min-height: 44px; padding: 0 12px; font-size: 13px; text-decoration: none; display: inline-flex; align-items: center; }
.who { flex: 1 1 180px; min-width: 0; }
.nm { display: block; font-size: 14.5px; font-weight: 600; }
.sub { display: block; font-size: 12.5px; color: var(--muted); margin: 0; }
.pnote { font-size: 12.5px; color: var(--ink-2); }
.role { flex: 0 1 190px; }
.sq { width: 44px; padding: 0; flex: none; }
.matches { display: flex; flex-direction: column; border: 1px solid var(--line); border-radius: 12px; overflow: hidden; }
.match { display: flex; flex-direction: column; align-items: flex-start; padding: 10px 14px; border: 0; border-top: 1px solid var(--line-soft); background: var(--surface); text-align: left; }
.match:first-child { border-top: 0; }
.match:hover, .match:focus-visible { background: #F7F7FD; }
.h3 { margin: 8px 0 0; font-size: 15px; font-weight: 700; }
/* A guest: name, organisation, gender, remove. On a phone the name gets its own line. */
.guest-row { display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 2fr) 104px auto; gap: 8px; align-items: center; }
.self { align-self: flex-start; }
.g3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; }
.acts { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; }
.kv { display: flex; flex-direction: column; gap: 2px; padding: 8px 0; border-top: 1px solid var(--line-soft); }
.k { font-size: 12.5px; color: var(--muted); }
.v { font-size: 14px; font-weight: 600; overflow-wrap: anywhere; }
.rsvp { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.rbtn { min-height: 50px; border: 1px solid var(--field); border-radius: 12px; background: var(--surface); font-size: 15px; font-weight: 600; }
.r-yes[aria-pressed='true'] { border: 2px solid #3E7B27; background: #EAF3E5; color: #2F5E1D; }
.r-no[aria-pressed='true'] { border: 2px solid #C8161E; background: #FDE8E8; color: #A3121A; }
.r-del[aria-pressed='true'] { border: 2px solid #0077B6; background: #E3F2FA; color: #005A8C; }
.ag { display: grid; grid-template-columns: 60px minmax(0, 1fr) 80px minmax(0, 0.6fr) 150px; gap: 8px; align-items: center; padding: 6px 0; border-top: 1px solid var(--line-soft); }
.ag-head { border-top: 0; font-size: 12.5px; font-weight: 600; color: var(--muted); }
.ag.ro { padding: 10px 0; font-size: 14px; }
.time { font-weight: 700; font-size: 14px; }
.topic { font-weight: 600; }
.row-acts { display: flex; gap: 4px; }
.c3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.day { flex: 0 1 220px; }
.qr-card { align-items: center; text-align: center; gap: 8px; }
.qr-card .nm, .qr-card .sub { margin: 0; }
.qr { width: min(260px, 70vw); height: auto; image-rendering: pixelated; border: 1px solid var(--line); border-radius: 12px; padding: 8px; background: var(--surface); }
@media (max-width: 760px) {
  .guest-row { grid-template-columns: minmax(0, 1fr) 104px auto; }
  .guest-row > .input:first-child { grid-column: 1 / -1; }
  .counts { gap: 6px; }
  .cn { font-size: 18px; }
  .ag-head { display: none; }
  .ag { grid-template-columns: 52px minmax(0, 1fr) 72px; }
  .ag > :nth-child(4) { grid-column: 2 / 4; }
  .ag > :nth-child(5) { grid-column: 2 / 4; }
  .ag.ro > :nth-child(5) { display: none; }
}
</style>
