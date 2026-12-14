// The user guide shown inside the app (issue #55): the renderer, and the real guide file through it.
import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { renderGuide, slug } from '../web/src/lib/guideMd'

const asset = (p: string) => (p.startsWith('img/') || p.endsWith('.pptx') ? '/a/' + p : null)
const r = (md: string) => renderGuide(md, { asset })

describe('guide renderer', () => {
  it('gives headings the ids GitHub gives them', () => {
    expect(slug('ក. ចាប់ផ្តើម')).toBe('ក-ចាប់ផ្តើម')
    expect(slug('ជ. កម្មវិធីបណ្តុះបណ្តាល ៣០ នាទី')).toBe('ជ-កម្មវិធីបណ្តុះបណ្តាល-៣០-នាទី')
    expect(slug('ច. Admin')).toBe('ច-admin')
    expect(r('## ក. ចាប់ផ្តើម')).toBe('<h2 id="ក-ចាប់ផ្តើម">ក. ចាប់ផ្តើម</h2>')
  })

  it('renders bold, links, pictures and code, and escapes the rest', () => {
    expect(r('ចុច **«ផ្ញើ»** <b>x</b> `a<b`')).toBe('<p>ចុច <strong>«ផ្ញើ»</strong> &lt;b&gt;x&lt;/b&gt; <code>a&lt;b</code></p>')
    expect(r('![រូប](img/01.jpg)')).toBe('<p><img src="/a/img/01.jpg" alt="រូប" loading="lazy" /></p>')
    expect(r('[ក](#ក-x) [s](NIS.pptx) [w](https://x.org) [gone](other.md)'))
      .toBe('<p><a href="#ក-x">ក</a> <a href="/a/NIS.pptx" download>s</a> <a href="https://x.org" target="_blank" rel="noopener">w</a> gone</p>')
  })

  it('keeps a numbered list whole across nested items and blank lines', () => {
    const h = r('1. មួយ\n2. ពីរ\n   - ក\n   - ខ\n3. បី\n\n4. បួន\n\nចប់')
    expect(h).toBe('<ol><li>មួយ</li><li>ពីរ<ul><li>ក</li><li>ខ</li></ul></li><li>បី</li><li>បួន</li></ol>\n<p>ចប់</p>')
  })

  it('renders tables, quotes and rules', () => {
    expect(r('| ក | ខ |\n| --- | --- |\n| ១ | **២** |')).toBe('<div class="tbl"><table><thead><tr><th>ក</th><th>ខ</th></tr></thead><tbody><tr><td>១</td><td><strong>២</strong></td></tr></tbody></table></div>')
    expect(r('> ចំណាំ\n> បន្ត\n\n---')).toBe('<blockquote><p>ចំណាំ បន្ត</p></blockquote>\n<hr />')
  })
})

describe('the user guide file', () => {
  const dir = join(__dirname, '../../docs/guide')
  const md = readFileSync(join(dir, 'README.md'), 'utf8')
  const html = r(md)

  it('every "#" link points at a heading of the guide', () => {
    const ids = new Set([...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]))
    const links = [...md.matchAll(/\]\(#([^)]+)\)/g)].map((m) => m[1])
    expect(links.length).toBeGreaterThan(5)
    expect(links.filter((l) => !ids.has(l))).toEqual([])
  })

  it('every picture and file it names exists', () => {
    const paths = [...md.matchAll(/\]\(([^)#][^)]*)\)/g)].map((m) => m[1]).filter((p) => !/^https?:/.test(p))
    expect(paths.filter((p) => !existsSync(join(dir, p)))).toEqual([])
  })

  it('leaves no Markdown marks behind', () => {
    const text = html.replace(/<[^>]+>/g, '')
    expect(text).not.toMatch(/\*\*|^#{1,6} |\]\(/m)
  })
})
