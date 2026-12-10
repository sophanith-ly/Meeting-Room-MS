// Where the text of a printed letter ends, sheet by sheet (LetterView.vue's page fit). The letter is laid out off
// screen as one long strip; this replays the page breaks the browser makes when it prints that strip on sheets of
// `sheet` px of text: a paragraph splits between lines but keeps at least two lines on each side (orphans and widows),
// anything else (a heading, a row of the date and venue block) moves whole, and the space before a block is dropped at
// the top of a sheet. Pure, so it is unit-tested (tests/letterFit.unit.test.ts).

export interface Block {
  /** Space between the end of the block before and this one (px). */
  gap: number
  /** Height (px). */
  h: number
  /** A paragraph of text that may split between its lines. */
  split: boolean
}

/** The sheet (0 = first) and the height used on it once every block is placed. */
export function paginate(blocks: Block[], lineH: number, sheet: number): { sheet: number; at: number } {
  let n = 0
  let at = 0
  for (const b of blocks) {
    const gap = at > 0 ? b.gap : 0
    if (at + gap + b.h <= sheet + 0.5) { at += gap + b.h; continue }
    const lines = Math.round(b.h / lineH)
    if (b.split && lines >= 4) {
      let fit = Math.floor((sheet - at - gap + 0.5) / lineH)
      fit = Math.min(fit, lines - 2) // two lines at least go over (widows)
      if (fit >= 2) { // two lines at least stay (orphans)
        let rest = lines - fit
        n++
        while (rest * lineH > sheet + 0.5) { rest -= Math.floor(sheet / lineH); n++ } // a paragraph longer than a sheet
        at = rest * lineH
        continue
      }
    }
    n++
    at = b.h
    while (at > sheet + 0.5) { at -= sheet; n++ } // taller than a sheet: runs on
  }
  return { sheet: n, at }
}

/** Whether a block of `endH` px (the signature, kept whole) fits after the text, `gap` px below it. */
export const endFits = (p: { at: number }, gap: number, endH: number, sheet: number) => p.at + gap + endH <= sheet + 0.5
