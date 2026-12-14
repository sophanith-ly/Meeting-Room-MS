// Gender (ប្រុស / ស្រី) of staff and guests, so reports can count women: «សរុប ១២ នាក់ (ស្រី ៥ នាក់)».
// Blank when nobody knows. The title in front of a name usually tells, so a blank is filled from it:
// លោក / ឯកឧត្តម are men; លោកស្រី / លោកជំទាវ / កញ្ញា / អ្នកស្រី / អ្នកនាង are women. Other titles (បណ្ឌិត, សម្តេច …)
// say nothing. Same code as functions/src/gender.ts.
export type Gender = 'm' | 'f' | ''

// Women first: លោកស្រី and លោកជំទាវ start with លោក.
const WOMEN = ['លោកស្រី', 'លោកជំទាវ', 'កញ្ញា', 'អ្នកស្រី', 'អ្នកនាង']
const MEN = ['ឯកឧត្តម', 'ឯ.ឧ', 'លោក']
const WOMEN_EN = /^(mrs|ms|miss|madam|mme)\b/i
const MEN_EN = /^mr\b/i

/** The gender a title (or a name written with its title, as guests often are) points to; '' when it does not tell. */
export function guessGender(text: unknown): Gender {
  const s = String(text ?? '').trim()
  if (!s) return ''
  if (WOMEN.some((w) => s.startsWith(w)) || WOMEN_EN.test(s)) return 'f'
  if (MEN.some((w) => s.startsWith(w)) || MEN_EN.test(s)) return 'm'
  return ''
}

/** A gender typed or chosen (Excel «ភេទ», a form): '' when blank, null when it is something else. */
export function parseGender(v: unknown): Gender | null {
  const s = String(v ?? '').trim().toLowerCase()
  if (!s) return ''
  if (['ប្រុស', 'm', 'male', 'man'].includes(s)) return 'm'
  if (['ស្រី', 'f', 'female', 'woman'].includes(s)) return 'f'
  return null
}

/** A stored gender, or '' for anything else. */
export const genderOf = (v: unknown): Gender => (v === 'm' || v === 'f' ? v : '')

/**
 * While someone types a title or a name: the gender follows what the title says, unless they picked another one.
 * `before` is the text before this change.
 */
export function followTitle(before: string, now: string, current: Gender | string | undefined): Gender {
  const was = genderOf(current)
  const g = guessGender(now)
  return g && (!was || was === guessGender(before)) ? g : was
}

/**
 * A head count for minutes and reports: «១២ នាក់ ស្រី ៥ នាក់», or just «១២ នាក់» when nobody's gender is known
 * (records from before genders were kept). `guess`: fill unknown genders from the title in the name (guests).
 */
export function countKm(list: { gender?: string; name?: string }[], km: (n: number) => string, guess = false): string {
  const gs = list.map((x) => genderOf(x.gender) || (guess ? guessGender(x.name) : ''))
  const head = `${km(list.length)} នាក់`
  return gs.some(Boolean) ? `${head} ស្រី ${km(gs.filter((g) => g === 'f').length)} នាក់` : head
}
