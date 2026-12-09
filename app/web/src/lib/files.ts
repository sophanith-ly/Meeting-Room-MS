// Meeting attachments (issue #7). Pure helpers (no Firebase), unit-tested in tests/files.unit.test.ts.
// The server checks the same things (functions/src/file.ts) and storage.rules check size and type.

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
export const ACCEPT = Object.keys(TYPES).map((e) => '.' + e).join(',')
export const VIEWABLE = ['pdf', 'jpg', 'jpeg', 'png']

export interface FileVersion { v: number; object: string; size: number; at: number; by: string; byName: string }
export interface MeetingFile { id: string; name: string; ext: string; secret: boolean; item: string | null; by: string; byName: string; at: number; versions: FileVersion[]; size: number; v: number }

export const extOf = (name: string) => (/\.([A-Za-z0-9]{1,5})$/.exec(name)?.[1] ?? '').toLowerCase()

/** Checks a picked file before it is uploaded. */
export function pickErrors(file: { name: string; size: number }, secret: boolean): string[] {
  const ext = extOf(file.name)
  const out: string[] = []
  if (!TYPES[ext]) out.push('type-bad')
  if (file.size > MAX_BYTES) out.push('too-big')
  if (secret && TYPES[ext] && !VIEWABLE.includes(ext)) out.push('secret-not-viewable')
  return out
}

/** The badge on a file: PDF, DOC, XLS, PPT or JPG (colours from design/canvas/build/meeting.py). */
export function badgeOf(ext: string): { label: string; bg: string; fg: string } {
  const k = ext === 'docx' ? 'doc' : ext === 'xlsx' ? 'xls' : ext === 'pptx' ? 'ppt' : ext === 'jpeg' || ext === 'png' ? 'jpg' : ext
  const C: Record<string, [string, string]> = { pdf: ['#FDE8E8', '#A3121A'], ppt: ['#FBEEE3', '#8F4510'], xls: ['#EAF3E5', '#2F5E1D'], doc: ['#E3F2FA', '#005A8C'], jpg: ['#EBEBFA', '#14147A'] }
  const [bg, fg] = C[k] ?? ['#EEF1F3', '#3B434D']
  return { label: (ext === 'png' ? 'PNG' : k).toUpperCase(), bg, fg }
}

/** 4.2 MB, 0.4 MB, 820 KB. */
export function sizeLabel(bytes: number): string {
  if (bytes >= 100 * 1024) return (bytes / 1024 / 1024).toFixed(1) + ' MB'
  return Math.max(1, Math.round(bytes / 1024)) + ' KB'
}

/** A name for the stored object: random, keeps the extension (storage.rules allow only these). */
export const objectName = (ext: string, rand: string) => `${rand.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40) || 'f'}.${ext}`

/** Newest first, then by name. */
export const sortFiles = <T extends Pick<MeetingFile, 'at' | 'name'>>(list: T[]) => [...list].sort((a, b) => b.at - a.at || a.name.localeCompare(b.name))
