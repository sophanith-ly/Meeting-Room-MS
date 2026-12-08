// Phone numbers are stored in E.164 (+855...). Staff type them in many shapes:
// "012 345 678", "+855 12 345 678", "85512345678", and Telegram sends "85512345678".
export function normalizePhone(input: string): string | null {
  const raw = input.trim()
  const digits = raw.replace(/\D/g, '')
  if (!digits) return null
  let e164: string
  if (raw.startsWith('+') || digits.startsWith('855')) e164 = '+' + digits
  else if (digits.startsWith('0')) e164 = '+855' + digits.slice(1)
  else e164 = '+855' + digits
  if (e164.startsWith('+855')) {
    const national = e164.slice(4)
    if (national.startsWith('0') || national.length < 8 || national.length > 9) return null
  } else if (digits.length < 8 || digits.length > 15) {
    return null
  }
  return e164
}
