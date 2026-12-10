import { describe, expect, it } from 'vitest'
import { endFits, paginate } from '../web/src/lib/letterFit'

const L = 30 // line height
const S = 300 // a sheet holds 10 lines
const para = (lines: number, gap = 0) => ({ gap, h: lines * L, split: true })
const row = (gap = 0) => ({ gap, h: L, split: false })

describe('letter page fit', () => {
  it('keeps everything on one sheet when it fits', () => {
    expect(paginate([para(4), para(4, 10)], L, S)).toEqual({ sheet: 0, at: 250 })
  })
  it('splits a paragraph between lines, two lines at least on each side', () => {
    // 8 lines used, a 4-line paragraph: 2 fit, 2 go over.
    expect(paginate([para(8), para(4)], L, S)).toEqual({ sheet: 1, at: 60 })
    // 9 lines used: only 1 would fit, so the whole paragraph goes over (orphans).
    expect(paginate([para(9), para(4)], L, S)).toEqual({ sheet: 1, at: 120 })
    // 7 lines used, a 4-line paragraph: 3 would fit but 2 must go over (widows).
    expect(paginate([para(7), para(4)], L, S)).toEqual({ sheet: 1, at: 60 })
  })
  it('moves a row whole and drops the space above it at the top of a sheet', () => {
    expect(paginate([para(9), row(20), row(5)], L, S)).toEqual({ sheet: 1, at: 65 })
  })
  it('runs a very long paragraph over several sheets', () => {
    expect(paginate([para(25)], L, S)).toEqual({ sheet: 2, at: 150 })
  })
  it('says whether the signature fits after the text', () => {
    expect(endFits({ at: 200 }, 10, 90, S)).toBe(true)
    expect(endFits({ at: 210 }, 10, 90, S)).toBe(false)
  })
})
