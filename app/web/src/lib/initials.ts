// First letter for avatars. Khmer letters carry vowel signs and subscripts, so cut by grapheme
// cluster ("សុខា" -> "សុ"), never by code unit.
const seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
export function initials(name: string): string {
  const s = name.trim()
  if (!s) return ''
  if (/^[A-Za-z]/.test(s)) return s.split(/\s+/).slice(0, 2).map((w) => w[0].toUpperCase()).join('')
  return [...seg.segment(s)][0]?.segment ?? ''
}
