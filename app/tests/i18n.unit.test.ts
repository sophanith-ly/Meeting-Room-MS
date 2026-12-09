// Language and screen rules (issue #16): every text in Khmer and English, every key the code asks for exists,
// and no emoji on screen. Telegram messages (functions) are not screens and may use them.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'

vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined })
const { i18n } = await import('../web/src/lib/i18n')
const msgs = i18n.global.messages.value as unknown as { km: Record<string, unknown>; en: Record<string, unknown> }

type Leaf = { path: string; value: unknown }
function leaves(o: unknown, path = ''): Leaf[] {
  if (o && typeof o === 'object') return Object.entries(o as Record<string, unknown>).flatMap(([k, v]) => leaves(v, path ? `${path}.${k}` : k))
  return [{ path, value: o }]
}
const placeholders = (s: unknown) => (typeof s === 'string' ? [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort() : [])

const SRC = join(__dirname, '../web/src')
const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f)
  return statSync(p).isDirectory() ? files(p) : /\.(vue|ts)$/.test(f) ? [p] : []
})
const code = files(SRC).map((p) => ({ p: p.slice(SRC.length + 1), s: readFileSync(p, 'utf8') }))

describe('Khmer and English (issue #16)', () => {
  const km = new Map(leaves(msgs.km).map((l) => [l.path, l.value]))
  const en = new Map(leaves(msgs.en).map((l) => [l.path, l.value]))

  it('every Khmer text has an English one, and the other way round', () => {
    expect([...km.keys()].filter((k) => !en.has(k))).toEqual([])
    expect([...en.keys()].filter((k) => !km.has(k))).toEqual([])
  })
  it('no text is empty, and both languages fill in the same {names}', () => {
    const bad = [...km.keys()].filter((k) => en.has(k)).flatMap((k) => {
      const a = km.get(k), b = en.get(k)
      if (typeof a === 'string' && !a.trim()) return [`${k} (km empty)`]
      if (typeof b === 'string' && !b.trim()) return [`${k} (en empty)`]
      return placeholders(a).join() === placeholders(b).join() ? [] : [`${k}: ${placeholders(a)} / ${placeholders(b)}`]
    })
    expect(bad).toEqual([])
  })
  it('no "@" or "|" in messages (vue-i18n would treat them as links and plurals)', () => {
    const bad = [...km, ...en].filter(([, v]) => typeof v === 'string' && /@|\|/.test(v)).map(([k]) => k)
    expect(bad).toEqual([])
  })
  it('every key the screens ask for exists', () => {
    const missing = new Set<string>()
    for (const { p, s } of code) {
      for (const m of s.matchAll(/(?<![\w.])\$?t\(\s*'([a-zA-Z][\w.-]*)'/g)) {
        const key = m[1]
        const hit = key.endsWith('.') ? [...km.keys()].some((k) => k.startsWith(key)) : km.has(key) || [...km.keys()].some((k) => k.startsWith(key + '.'))
        if (!hit) missing.add(`${p}: ${key}`)
      }
    }
    expect([...missing]).toEqual([])
  })
})

describe('No emoji on screen (issue #16)', () => {
  // ❧ is the ornament under «ព្រះរាជាណាចក្រកម្ពុជា» on official documents: a printer's sign, not an emoji.
  it('no screen or message text uses emoji', () => {
    const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{2B55}\u{1F000}-\u{1F2FF}]\u{FE0F}?/u
    const bad = code.flatMap(({ p, s }) => s.replaceAll('❧', '').split('\n').map((line, i) => ({ p, i: i + 1, line })).filter((l) => EMOJI.test(l.line)).map((l) => `${l.p}:${l.i} ${l.line.trim().slice(0, 60)}`))
    expect(bad).toEqual([])
  })
})
