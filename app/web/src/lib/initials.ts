// First letter for avatars. Khmer letters carry vowel signs and subscripts, so cut by grapheme
// cluster ("សុខា" -> "សុ"), never by code unit.
// A title in front of a guest's name says nothing about who it is, so it is skipped ("លោកស្រី ចាន់ធី" -> "ចា").
const seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
const TITLE = /^(ឯកឧត្តម|លោកជំទាវ|លោកស្រី|លោក|អ្នកស្រី|អ្នកនាង|កញ្ញា|បណ្ឌិត|សាស្ត្រាចារ្យ|ឯ\.ឧ\.?|mr|mrs|ms|miss|dr|prof|h\.e)\.?$/i
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  while (words.length > 1 && TITLE.test(words[0])) words.shift()
  const s = words.join(' ')
  if (!s) return ''
  if (/^[A-Za-z]/.test(s)) return s.split(/\s+/).slice(0, 2).map((w) => w[0].toUpperCase()).join('')
  return [...seg.segment(s)][0]?.segment ?? ''
}
