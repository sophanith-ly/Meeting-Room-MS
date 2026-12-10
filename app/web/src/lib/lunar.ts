// Khmer lunar calendar (ចន្ទគតិ) for official letters (issue #4). Pure: no Firebase, no time zone (dates are
// Phnom Penh calendar days, times are minutes), unit-tested in tests/lunar.unit.test.ts.
//
// The arithmetic is the traditional one (Aharkun, Kromthupul, Avoman, Bodithey) as implemented in momentkh
// (https://github.com/ThyrithSor/momentkh, MIT License, Copyright (c) 2018 ThyrithSor), ported here:
//   - lunar day and month: count Khmer years, then months, from 1 January 1900 = ១កើត ខែបុស្ស;
//   - leap years: អធិកមាស (two months of អាសាឍ, 384 days) or ចន្ទ្រាធិមាស (30-day ជេស្ឋ, 355 days);
//   - ព.ស. (Buddhist era) changes on ១រោច ខែពិសាខ; the animal year at Moha Songkran (Khmer New Year);
//     the ស័ក at midnight of ថ្ងៃឡើងស័ក.

export const LUNAR_MONTHS = ['មិគសិរ', 'បុស្ស', 'មាឃ', 'ផល្គុន', 'ចេត្រ', 'ពិសាខ', 'ជេស្ឋ', 'អាសាឍ', 'ស្រាពណ៍', 'ភទ្របទ', 'អស្សុជ', 'កត្ដិក', 'បឋមាសាឍ', 'ទុតិយាសាឍ']
export const ANIMALS = ['ជូត', 'ឆ្លូវ', 'ខាល', 'ថោះ', 'រោង', 'ម្សាញ់', 'មមី', 'មមែ', 'វក', 'រកា', 'ច', 'កុរ']
export const SAKS = ['សំរឹទ្ធិស័ក', 'ឯកស័ក', 'ទោស័ក', 'ត្រីស័ក', 'ចត្វាស័ក', 'បញ្ចស័ក', 'ឆស័ក', 'សប្តស័ក', 'អដ្ឋស័ក', 'នព្វស័ក']
export const WEEKDAYS = ['អាទិត្យ', 'ចន្ទ', 'អង្គារ', 'ពុធ', 'ព្រហស្បតិ៍', 'សុក្រ', 'សៅរ៍']
const KM = '០១២៣៤៥៦៧៨៩'
const km = (v: string | number) => String(v).replace(/\d/g, (d) => KM[+d])

const JESTH = 6, PISAKH = 5, KADEUK = 11, PATHAMASADH = 12, TUTIYASADH = 13, SRAP = 8

// ---- Julian day numbers (whole days, no time zone).
export function jdn(y: number, m: number, d: number): number {
  const a = Math.floor((14 - m) / 12)
  const yy = y + 4800 - a
  const mm = m + 12 * a - 3
  return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045
}
export function fromJdn(j: number): { y: number; m: number; d: number } {
  const a = j + 32044
  const b = Math.floor((4 * a + 3) / 146097)
  const c = a - Math.floor((146097 * b) / 4)
  const d = Math.floor((4 * c + 3) / 1461)
  const e = c - Math.floor((1461 * d) / 4)
  const m = Math.floor((5 * e + 2) / 153)
  return { y: 100 * b + d - 4800 + Math.floor(m / 10), m: m + 3 - 12 * Math.floor(m / 10), d: e - Math.floor((153 * m + 2) / 5) + 1 }
}
const daysIn = (y: number, m: number) => [31, (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]

// ---- Year arithmetic on the Buddhist era (BE).
const aharkun = (be: number) => Math.floor((be * 292207 + 499) / 800) + 4
const kromthupul = (be: number) => 800 - ((be * 292207 + 499) % 800)
const avoman = (be: number) => (aharkun(be) * 11 + 25) % 692
function bodithey(be: number) {
  const a = aharkun(be)
  return (Math.floor((a * 11 + 25) / 692) + a + 29) % 30
}
const solarLeap = (be: number) => kromthupul(be) <= 207

function leapDayCalc(be: number): boolean {
  const av = avoman(be)
  if (av === 0 && avoman(be - 1) === 137) return true
  if (solarLeap(be)) return av < 127
  if (av === 137 && avoman(be + 1) === 0) return false
  return av < 138
}
function leapMonth(be: number): boolean {
  const b = bodithey(be), next = bodithey(be + 1)
  if (b === 25 && next === 5) return false
  return (b === 24 && next === 6) || b >= 25 || b < 6
}
const leapCache = new Map<number, number>()
/** 0 ordinary, 1 អធិកមាស (leap month), 2 ចន្ទ្រាធិមាស (leap day). A leap day that falls in a leap-month year moves to a following year. */
export function leapType(be: number): number {
  const hit = leapCache.get(be)
  if (hit !== undefined) return hit
  let r = 0
  if (leapMonth(be)) r = 1
  else if (leapDayCalc(be)) r = 2
  else if (leapMonth(be - 1)) {
    for (let p = be - 1; ; ) {
      if (leapDayCalc(p)) { r = 2; break }
      p -= 1
      if (!leapMonth(p)) break
    }
  }
  leapCache.set(be, r)
  return r
}
const daysInYear = (be: number) => [354, 384, 355][leapType(be)]
function daysInMonth(month: number, be: number) {
  const t = leapType(be)
  if (month === JESTH && t === 2) return 30
  if (month === PATHAMASADH || month === TUTIYASADH) return t === 1 ? 30 : 0
  return month % 2 === 0 ? 29 : 30
}
function nextMonth(month: number, be: number) {
  if (month === JESTH && leapType(be) === 1) return PATHAMASADH
  if (month === KADEUK) return 0
  if (month === PATHAMASADH) return TUTIYASADH
  if (month === TUTIYASADH) return SRAP
  return month + 1
}
/** The rough BE used while counting: the Gregorian year + 543 until April, + 544 from May. */
const roughBe = (y: number, m: number) => y + (m <= 4 ? 543 : 544)

/** Lunar month (index into LUNAR_MONTHS) and day number 0–29 (0 = ១កើត, 15 = ១រោច). */
export function lunarDay(y: number, m: number, d: number): { month: number; dayNum: number } {
  let epoch = jdn(1900, 1, 1)
  let month = 1 // បុស្ស
  let diff = jdn(y, m, d) - epoch
  if (diff > 0) {
    for (;;) {
      const g = fromJdn(epoch)
      const n = daysInYear(roughBe(g.y + 1, g.m))
      if (diff > n) { diff -= n; epoch += n } else break
    }
  } else {
    while (diff < 0) {
      const g = fromJdn(epoch)
      const n = daysInYear(roughBe(g.y, g.m))
      diff += n
      epoch -= n
    }
  }
  while (diff > 0) {
    const g = fromJdn(epoch)
    const be = roughBe(g.y, g.m)
    const n = daysInMonth(month, be)
    if (diff > n) { diff -= n; epoch += n; month = nextMonth(month, be) } else break
  }
  const be = roughBe(y, m)
  const total = daysInMonth(month, be)
  if (diff >= total) { diff %= total; month = nextMonth(month, be) }
  return { month, dayNum: diff }
}

/** ១រោច ខែពិសាខ of that Gregorian year (when the BE changes), as a Julian day number. */
const pisakhCache = new Map<number, number>()
export function pisakhBochea(y: number): number {
  const hit = pisakhCache.get(y)
  if (hit !== undefined) return hit
  let found = jdn(y, 4, 15)
  search: for (let mo = 4; mo <= 6; mo++) {
    for (let d = 1; d <= daysIn(y, mo); d++) {
      const r = lunarDay(y, mo, d)
      if (r.month === PISAKH && r.dayNum === 15) { found = jdn(y, mo, d); break search }
    }
  }
  pisakhCache.set(y, found)
  return found
}

// ---- Khmer New Year (Moha Songkran) on the Chula Sakarat era (JS = AD − 638).
const aharkunJs = (js: number) => Math.floor((js * 292207 + 373) / 800) + 1
const avomanJs = (js: number) => (aharkunJs(js) * 11 + 650) % 692
const kromthupulJs = (js: number) => 800 - ((292207 * js + 373) % 800)
function boditheyJs(js: number) {
  const a = aharkunJs(js)
  return (a + Math.floor((11 * a + 650) / 692)) % 30
}
function adhikameas(js: number) {
  const b = boditheyJs(js), next = boditheyJs(js + 1)
  if (b === 24 && next === 6) return true
  if (b === 25 && next === 5) return false
  return b > 24 || b < 6
}
function chantrathimeas(js: number) {
  const av = avomanJs(js), next = avomanJs(js + 1), prev = avomanJs(js - 1)
  const sl = kromthupulJs(js) <= 207
  if (av === 0 && prev === 137) return true
  if (sl) return av < 127
  if (av === 137 && next === 0) return false
  return av < 138
}
function sunAngsar(js: number, sotin: number): { angsar: number; libda: number } {
  const r2 = 800 * sotin + kromthupulJs(js - 1)
  const reasey = Math.floor(r2 / 24350)
  const r3 = r2 % 24350
  const angsar = Math.floor(r3 / 811)
  const libda = Math.floor((r3 % 811) / 14) - 3
  const avg = 1800 * reasey + 60 * angsar + libda
  const s1 = 1800 * 2 + 60 * 20
  const left = avg - s1 + (avg < s1 ? 1800 * 12 : 0)
  const kaen = Math.floor(left / 1800)
  const rs = kaen <= 2 ? kaen : kaen <= 5 ? 1800 * 6 - left : kaen <= 8 ? left - 1800 * 6 : 1800 * 11 + 60 * 29 + 60 - left
  const lr = { reasey: Math.floor(rs / 1800), angsar: Math.floor((rs % 1800) / 60), libda: rs % 60 }
  const khan = lr.angsar >= 15 ? 2 * lr.reasey + 1 : 2 * lr.reasey
  const pouichalip = lr.angsar >= 15 ? 60 * (lr.angsar - 15) + lr.libda : 60 * lr.angsar + lr.libda
  const map = [[35, 0], [32, 35], [27, 67], [22, 94], [13, 116], [5, 129]]
  const [mult, chhaya] = khan <= 5 ? map[khan] : [0, 134]
  const phol = Math.floor((pouichalip * mult) / 900) + chhaya
  const sun = kaen <= 5 ? avg - phol : avg + phol
  return { angsar: Math.floor((sun % 1800) / 60), libda: sun % 60 }
}
/** Known exceptions (the published moments differ from the arithmetic), Phnom Penh time. */
const NEW_YEAR_FIXED: Record<number, [number, number, number, number]> = {
  1879: [4, 12, 11, 36], 1897: [4, 13, 2, 0], 2011: [4, 14, 13, 12], 2012: [4, 14, 19, 11], 2013: [4, 14, 2, 12], 2014: [4, 14, 8, 7], 2015: [4, 14, 14, 2], 2024: [4, 13, 22, 17],
}
const nyCache = new Map<number, { at: number; lerngSak: number }>()
/** Moha Songkran (minute stamp) and midnight of ថ្ងៃឡើងស័ក for a Gregorian year. Stamps are JDN × 1440 + minutes. */
export function khmerNewYear(y: number): { at: number; lerngSak: number; date: { y: number; m: number; d: number; h: number; mi: number } } {
  const js = y - 638
  const sotins = (kromthupulJs(js - 1) <= 207 ? [363, 364, 365, 366] : [362, 363, 364, 365]).map((s) => sunAngsar(js, s))
  let h = 0, mi = 0
  const zero = sotins.find((s) => s.angsar === 0)
  if (zero) {
    const minutes = 1440 - zero.libda * 24
    h = Math.floor(minutes / 60) % 24
    mi = minutes % 60
  }
  let b = boditheyJs(js)
  if (adhikameas(js - 1) && chantrathimeas(js - 1)) b = (b + 1) % 30
  const ls = { day: b >= 6 ? b - 1 : b, month: b >= 6 ? 4 : 5 }
  const nDays = sotins[0].angsar === 0 ? 4 : 3
  const e = lunarDay(y, 4, 17)
  const diff = ((e.month - 4) * 29 + e.dayNum) - ((ls.month - 4) * 29 + ls.day)
  let day = jdn(y, 4, 17) - (diff + nDays - 1)
  const fixed = NEW_YEAR_FIXED[y]
  if (fixed) { day = jdn(y, fixed[0], fixed[1]); h = fixed[2]; mi = fixed[3] }
  const r = { at: day * 1440 + h * 60 + mi, lerngSak: (day + nDays - 1) * 1440 }
  nyCache.set(y, r)
  const g = fromJdn(day)
  return { ...r, date: { ...g, h, mi } }
}
function newYear(y: number) {
  return nyCache.get(y) ?? khmerNewYear(y)
}

export interface LunarDate {
  weekday: number; day: number; waning: boolean; month: number; be: number; animal: number; sak: number
}

/** The Khmer lunar date of a Phnom Penh calendar day (and time, which matters only around New Year). */
export function lunarDate(y: number, m: number, d: number, h = 12, mi = 0): LunarDate {
  const { month, dayNum } = lunarDay(y, m, d)
  const day0 = jdn(y, m, d)
  const at = day0 * 1440 + h * 60 + mi
  const bochea = pisakhBochea(y) * 1440
  const be = at >= bochea ? y + 544 : y + 543
  let js = be - 1182
  let animal = (((be + 4) % 12) + 12) % 12
  const ny = newYear(y)
  if (at >= ny.at && at <= bochea) animal = (animal + 1) % 12
  if (at >= ny.lerngSak && at <= bochea) js++
  return { weekday: (day0 + 1) % 7, day: dayNum < 15 ? dayNum + 1 : dayNum - 14, waning: dayNum >= 15, month, be, animal, sak: ((js % 10) + 10) % 10 }
}

/** Same words as momentkh's default: ថ្ងៃពុធ ៥រោច ខែមិគសិរ ឆ្នាំម្សាញ់ សប្តស័ក ពុទ្ធសករាជ ២៥៦៩ */
export function lunarFull(l: LunarDate): string {
  return km(`ថ្ងៃ${WEEKDAYS[l.weekday]} ${l.day}${l.waning ? 'រោច' : 'កើត'} ខែ${LUNAR_MONTHS[l.month]} ឆ្នាំ${ANIMALS[l.animal]} ${SAKS[l.sak]} ពុទ្ធសករាជ ${l.be}`)
}

/** The line above the date on an official letter: ថ្ងៃពុធ ៥រោច ខែមិគសិរ ឆ្នាំម្សាញ់ សប្តស័ក ព.ស.២៥៦៩ */
export function lunarKm(ms: number): string {
  const p = new Date(ms + 7 * 3600e3) // Phnom Penh
  const l = lunarDate(p.getUTCFullYear(), p.getUTCMonth() + 1, p.getUTCDate(), p.getUTCHours(), p.getUTCMinutes())
  return km(`ថ្ងៃ${WEEKDAYS[l.weekday]} ${l.day}${l.waning ? 'រោច' : 'កើត'} ខែ${LUNAR_MONTHS[l.month]} ឆ្នាំ${ANIMALS[l.animal]} ${SAKS[l.sak]} ព.ស.${l.be}`)
}
