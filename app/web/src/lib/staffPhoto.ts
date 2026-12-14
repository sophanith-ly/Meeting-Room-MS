// Staff photos (issue #3). An Admin's browser makes each picture small (longest side 640 px, JPEG), puts it in
// Storage as staffPhotos/{id}.jpg, and syncStaffPhotos records the link on the person (users/{id}.photoUrl).
// The attendance scanner keeps the photos of the people on its list on the phone, so it shows them offline too.
import { deleteObject, ref as sref, uploadBytes } from 'firebase/storage'
import { call } from './booking'
import { storage } from './firebase'

const MAX_SIDE = 640
const photoPath = (id: string) => `staffPhotos/${id}.jpg`

/** A picture file as a small JPEG; throws when the browser cannot open it (e.g. HEIC on a computer). */
export async function shrinkPhoto(file: Blob): Promise<Blob> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const k = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight))
    const w = Math.max(1, Math.round(img.naturalWidth * k))
    const h = Math.max(1, Math.round(img.naturalHeight * k))
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    const g = c.getContext('2d')!
    g.fillStyle = '#FFFFFF' // a PNG with see-through parts gets white, not black
    g.fillRect(0, 0, w, h)
    g.drawImage(img, 0, 0, w, h)
    return await new Promise<Blob>((ok, bad) => c.toBlob((b) => (b ? ok(b) : bad(new Error('encode'))), 'image/jpeg', 0.85))
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Puts an already small JPEG in Storage (call syncPhotos after). */
export const putPhoto = (id: string, jpeg: Blob) =>
  uploadBytes(sref(storage, photoPath(id)), jpeg, { contentType: 'image/jpeg', cacheControl: 'private, max-age=31536000' })

/** Takes a photo out of Storage (call syncPhotos after). A photo that is already gone is fine. */
export async function dropPhoto(id: string) {
  try {
    await deleteObject(sref(storage, photoPath(id)))
  } catch (e) {
    if ((e as { code?: string }).code !== 'storage/object-not-found') throw e
  }
}

/** Records what Storage now holds for these people (photoUrl set or taken off). */
export const syncPhotos = (ids: string[]) => call<{ set: number; removed: number; missing: string[] }>('syncStaffPhotos', { ids })

// ---- Offline copies for the scanner. Keyed by the photo's link, which carries a version, so a new photo is a new key.
const CACHE = 'staff-photos-v1'

/**
 * The photos of the people on a scanner's list, as links the page can show: a copy kept on the phone when there is
 * one (fetched and kept now when online), else the link itself (shown when online). Needs the bucket's CORS
 * (storage.cors.json) to keep copies; without it, photos still show while online.
 */
export async function photosForScan(list: { uid: string; url: string }[], made: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>()
  for (const p of list) out.set(p.uid, p.url)
  if (!('caches' in window)) return out
  let cache: Cache
  try {
    cache = await caches.open(CACHE)
  } catch {
    return out
  }
  await Promise.all(list.map(async ({ uid, url }) => {
    try {
      let res = await cache.match(url)
      if (!res && navigator.onLine) {
        const got = await fetch(url, { mode: 'cors' })
        if (got.ok) {
          await cache.put(url, got.clone())
          res = got
        }
      }
      if (res) {
        const local = URL.createObjectURL(await res.blob())
        made.push(local)
        out.set(uid, local)
      }
    } catch {
      // No copy (offline, or the bucket has no CORS): the link itself is shown.
    }
  }))
  // Older versions of these photos are not needed any more.
  try {
    const want = new Set(list.map((p) => p.url))
    const ids = new Set(list.map((p) => `staffPhotos%2F${encodeURIComponent(p.uid)}.jpg`))
    for (const req of await cache.keys()) {
      const u = req.url
      if (!want.has(u) && [...ids].some((k) => u.includes(k + '?'))) await cache.delete(req)
    }
  } catch {
    // Tidying only.
  }
  return out
}
