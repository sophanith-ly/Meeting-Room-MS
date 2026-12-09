// Card templates in Storage (issue #35): a meeting's own (cardTemplates/{bookingId}/{size}, set by its organisers
// and attendance-takers) and the NIS default (cardTemplateDefaults/{size}, set by Admins). A meeting uses its own
// template, else the default, else the built-in NIS design. See storage.rules.
import { deleteObject, getDownloadURL, ref as sref, uploadBytes } from 'firebase/storage'
import { designGuide, SIZES, templateProblem, type CardSize } from './cards'
import { storage } from './firebase'

export const meetingTemplatePath = (bookingId: string, size: CardSize) => `cardTemplates/${bookingId}/${size}`
export const defaultTemplatePath = (size: CardSize) => `cardTemplateDefaults/${size}`

/** The image's URL, or null when there is none (or it cannot be read). The suffix defeats the browser cache after a replace. */
export async function templateUrl(path: string): Promise<string | null> {
  try {
    return (await getDownloadURL(sref(storage, path))) + '&v=' + Date.now()
  } catch {
    return null
  }
}

/** Upload or replace. Throws Error('type' | 'size' | 'failed'), which the pages show as mt.cards.tpl.err.* */
export async function saveTemplate(path: string, f: File) {
  const bad = templateProblem(f)
  if (bad) throw new Error(bad)
  try {
    await uploadBytes(sref(storage, path), f, { contentType: f.type })
  } catch {
    throw new Error('failed')
  }
}

export async function dropTemplate(path: string) {
  try {
    await deleteObject(sref(storage, path))
  } catch {
    throw new Error('failed')
  }
}

export async function downloadGuide(size: CardSize, qr: string | null) {
  const url = URL.createObjectURL(await designGuide(size, qr))
  const a = document.createElement('a')
  a.href = url
  a.download = `NIS-card-guide-${SIZES[size].w}x${SIZES[size].h}mm.png`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}
