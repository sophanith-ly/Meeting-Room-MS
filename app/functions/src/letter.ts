// Official invitation letters (spec M3 §2). Pure: no Firestore here, so the rules are unit-tested.
// The letter format, seal and numbering still have to be confirmed by the NIS administration office (spec, open items);
// the reference "លេខ៖ ០៤៣ វ.ជ.ស" follows the proposed template in design/canvas/build/docs.py.
export const MODES = ['per', 'one'] as const // one letter per person (with their QR), or one shared letter
export const QR_KINDS = ['att', 'map', 'online', 'docs', 'verify'] as const
export type Mode = (typeof MODES)[number]
export type QrKind = (typeof QR_KINDS)[number]
// The ticks: the letterhead shown, the signing date printed (off = written by hand). Rows are boxes: empty = left off.
export const SHOW_KINDS = ['logo', 'signDate'] as const
export type ShowKind = (typeof SHOW_KINDS)[number]

const KM_DIGITS = '០១២៣៤៥៦៧៨៩'
export const kmDigits = (s: string | number) => String(s).replace(/[0-9]/g, (d) => KM_DIGITS[Number(d)])
export const refText = (n: number) => `លេខ៖ ${kmDigits(String(n).padStart(3, '0'))} វ.ជ.ស`

const RANK_KM: Record<string, string> = {
  chair: 'ប្រធានវិទ្យាស្ថាន', dg: 'នាយកវិទ្យាស្ថាន', ddg: 'នាយករង', head: 'ប្រធាននាយកដ្ឋាន', dhead: 'អនុប្រធាននាយកដ្ឋាន',
  ohead: 'ប្រធានការិយាល័យ', odhead: 'អនុប្រធានការិយាល័យ', staff: 'មន្ត្រី', assistant: 'ជំនួយការ',
}
export const rankKm = (rank: string) => RANK_KM[rank] ?? ''

/** Who may sign: the Director General, a Deputy DG, or someone Admin gave "can_sign" (e.g. the head of administration). */
export const maySign = (u: { rank?: string; perms?: Record<string, boolean>; active?: boolean }) =>
  u.active !== false && (u.rank === 'dg' || u.rank === 'ddg' || !!u.perms?.can_sign)

/** The title under the signature. Anyone but the Director General signs "on behalf" (ជ.). */
export function signerTitle(u: { rank?: string }, deptName: string | null): string[] {
  if (u.rank === 'dg') return ['នាយកវិទ្យាស្ថានជាតិស្ថិតិ']
  const pos = [rankKm(u.rank ?? ''), u.rank === 'ddg' ? '' : deptName ?? ''].filter(Boolean).join(' ')
  return ['ជ.នាយកវិទ្យាស្ថានជាតិស្ថិតិ', pos].filter(Boolean)
}

export interface LetterInput { mode: Mode; qr: Record<QrKind, boolean>; signerUid: string; subject: string; to: string; body: string; phone: string; cite: string; note: string; closing: string; copyTo: string; chair: string; place: string; dress: string; online: string; agenda: string; show: Record<ShowKind, boolean>; ask: boolean }
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
export function cleanLetter(raw: unknown): LetterInput {
  const r = (raw ?? {}) as Record<string, unknown>
  const q = (r.qr ?? {}) as Record<string, unknown>
  const sh = (r.show ?? {}) as Record<string, unknown>
  const mode: Mode = r.mode === 'one' ? 'one' : 'per'
  return {
    mode,
    // A personal attendance QR only makes sense on a letter that names one person.
    qr: { att: mode === 'per' && q.att === true, map: q.map === true, online: q.online === true, docs: q.docs === true, verify: q.verify === true },
    signerUid: /^[\w-]{1,128}$/.test(String(r.signerUid ?? '')) ? String(r.signerUid) : '',
    subject: str(r.subject, 300), to: str(r.to, 3000), body: str(r.body, 3000), phone: str(r.phone, 40), cite: str(r.cite, 1000), note: str(r.note, 600), closing: str(r.closing, 300), chair: str(r.chair, 300), place: str(r.place, 300), dress: str(r.dress, 200), online: str(r.online, 500), agenda: str(r.agenda, 1500), copyTo: str(r.copyTo, 600),
    // On unless ticked off, so letters saved before the ticks existed keep the letterhead and the date.
    show: Object.fromEntries(SHOW_KINDS.map((k) => [k, sh[k] !== false])) as Record<ShowKind, boolean>,
    ask: r.ask === true,
  }
}
export function letterErrors(l: LetterInput): string[] {
  const e: string[] = []
  if (!l.signerUid) e.push('signer-missing')
  if (!l.subject) e.push('subject-missing')
  if (!l.body) e.push('body-missing')
  if (l.mode === 'one' && !l.to) e.push('to-missing')
  return e
}
