// Meeting attachments (issue #7). Pure, so it is unit-tested (test/file.test.ts).
// Files live under bookingDetails/{bookingId}/files/{fileId}; each upload of a new version keeps the old ones.

export const MAX_BYTES = 20 * 1024 * 1024
export const TYPES: Record<string, string> = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
}
/** Confidential files are shown in the app only, drawn with a watermark: the browser can do that for PDFs and pictures. */
export const VIEWABLE = ['pdf', 'jpg', 'jpeg', 'png']

const ID_RE = /^[A-Za-z0-9_-]{1,60}$/
export const extOf = (name: string) => (/\.([A-Za-z0-9]{1,5})$/.exec(name)?.[1] ?? '').toLowerCase()

export interface FileInput { bookingId: string; fileId: string; object: string; name: string; secret: boolean; item: string | null }

export function cleanFile(raw: unknown): FileInput {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  return {
    bookingId: typeof r.bookingId === 'string' && ID_RE.test(r.bookingId) ? r.bookingId : '',
    fileId: typeof r.fileId === 'string' && ID_RE.test(r.fileId) ? r.fileId : '',
    object: typeof r.object === 'string' && ID_RE.test(r.object.replace(/\.[a-z]{1,5}$/, '')) ? r.object : '',
    name: typeof r.name === 'string' ? r.name.trim().replace(/[\\/\u0000-\u001f]/g, '_').slice(0, 160) : '',
    secret: r.secret === true,
    item: typeof r.item === 'string' && r.item.trim() ? r.item.trim().slice(0, 200) : null,
  }
}

/** Checks the request and the stored object (size and type as Storage reports them). */
export function fileErrors(f: FileInput, obj: { size: number; contentType: string } | null, secretMeeting: boolean): string[] {
  const out: string[] = []
  if (!f.bookingId || !f.fileId || !f.object) out.push('bad-request')
  const ext = extOf(f.name)
  if (!f.name || !TYPES[ext]) out.push('type-bad')
  if (!obj) out.push('upload-missing')
  else {
    if (obj.size > MAX_BYTES) out.push('too-big')
    if (TYPES[ext] && obj.contentType !== TYPES[ext]) out.push('type-bad')
    if (extOf(f.object) !== ext) out.push('type-bad')
  }
  if ((f.secret || secretMeeting) && TYPES[ext] && !VIEWABLE.includes(ext)) out.push('secret-not-viewable')
  return [...new Set(out)]
}

/** Who may add a new version: whoever uploaded it, or the meeting's organisers. Only the uploader deletes. */
export const mayReplace = (uid: string, file: { by: string }, organisers: string[]) => uid === file.by || organisers.includes(uid)
export const mayDelete = (uid: string, file: { by: string }) => uid === file.by

/** Files lock once the minutes are approved (issue #6 sets bookingDetails.minutesApprovedAt). */
export const locked = (details: { minutesApprovedAt?: unknown } | undefined) => !!details?.minutesApprovedAt

/** Watermark text for a confidential file: who is looking and when (Phnom Penh time). */
export function watermark(name: string, at: number): string {
  const d = new Date(at + 7 * 3600e3).toISOString()
  return `${name} · ${d.slice(0, 10)} ${d.slice(11, 16)}`
}
