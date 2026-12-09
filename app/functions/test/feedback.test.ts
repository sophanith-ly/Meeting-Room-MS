import { describe, expect, it } from 'vitest'
import { cleanFeedback, feedbackErrors, feedbackTo, PER_HOUR, rate } from '../src/feedback'

describe('Report a problem / feedback (issue #16)', () => {
  it('keeps only the app path, never a full address or query', () => {
    expect(cleanFeedback({ kind: 'idea', text: '  ល្អណាស់  ', page: '/meetings/abc' })).toEqual({ kind: 'idea', text: 'ល្អណាស់', page: '/meetings/abc' })
    expect(cleanFeedback({ kind: 'x', text: 'abcdef', page: '/g/tok?secret=1' }).page).toBe('')
    expect(cleanFeedback({ page: 'https://evil.example/' })).toEqual({ kind: 'problem', text: '', page: '' })
    expect(cleanFeedback({ text: 'x'.repeat(2000) }).text).toHaveLength(1000)
  })
  it('needs a few words', () => {
    expect(feedbackErrors(cleanFeedback({ text: 'abc' }))).toEqual(['text-short'])
    expect(feedbackErrors(cleanFeedback({ text: 'ប៊ូតុងខូច' }))).toEqual([])
  })
  it('goes to the IT team, or to Admins while there is none, never back to the sender', () => {
    expect(feedbackTo(['it1', 'me'], ['ad1'], 'me')).toEqual(['it1'])
    expect(feedbackTo([], ['ad1', 'ad2'], 'ad2')).toEqual(['ad1'])
  })
  it('allows a set number an hour', () => {
    let w = rate(undefined, 0)!
    for (let i = 1; i < PER_HOUR; i++) w = rate(w, i * 1000)!
    expect(w.n).toBe(PER_HOUR)
    expect(rate(w, 60e3)).toBeNull()
    expect(rate(w, 3600e3)).toEqual({ since: 3600e3, n: 1 })
  })
})
