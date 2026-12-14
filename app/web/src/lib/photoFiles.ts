// Many staff photos at once (issue #3): each file is named by the person's staff ID, as the Excel template says
// (NIS-0001.jpg). Pure, so it is unit-tested; staffPhoto.ts does the uploading.

export interface PhotoPerson { id: string; staffId?: string; name?: string; active?: boolean; photoUrl?: string }
export interface PhotoMatch<F> {
  /** One file per person: the last file wins when a person has two. */
  matched: { file: F; person: PhotoPerson }[]
  /** Files whose name is no staff ID on the list. */
  unknown: F[]
  /** Files that are not pictures. */
  notImage: F[]
}

const PICTURE = /\.(jpe?g|png|webp)$/i
/** The staff ID in a file name: "NIS-0001.jpg", " nis-0001 .JPG" → "NIS-0001". */
export const idOfFile = (name: string) => name.replace(/\.[^.]*$/, '').trim().toUpperCase()

export function matchPhotoFiles<F extends { name: string }>(files: F[], staff: PhotoPerson[]): PhotoMatch<F> {
  const byId = new Map<string, PhotoPerson>()
  for (const s of staff) {
    byId.set(s.id.toUpperCase(), s)
    if (s.staffId) byId.set(s.staffId.trim().toUpperCase(), s)
  }
  const out = new Map<string, { file: F; person: PhotoPerson }>()
  const unknown: F[] = []
  const notImage: F[] = []
  for (const f of files) {
    if (!PICTURE.test(f.name)) notImage.push(f)
    else {
      const p = byId.get(idOfFile(f.name))
      if (p) out.set(p.id, { file: f, person: p })
      else unknown.push(f)
    }
  }
  return { matched: [...out.values()], unknown, notImage }
}
