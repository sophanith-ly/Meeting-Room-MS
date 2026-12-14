// The user guide (docs/guide/README.md) shown inside the app (issue #55), so staff can read it without the code
// repository. A small Markdown renderer for what the guide uses: headings, paragraphs, lists (one level of nesting),
// tables, quotes, rules, bold, inline code, links and pictures. The text is the project's own file; it is escaped
// all the same.

export interface GuideOpts {
  /** The address of a picture or file next to the guide (e.g. "img/01-login.jpg"), or null if there is none. */
  asset: (path: string) => string | null
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** The id GitHub gives a heading, so the guide's own "#…" links work in both places. */
export function slug(text: string): string {
  return text.trim().toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s_-]/gu, '').replace(/\s/g, '-')
}

const plain = (s: string) => s.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\*\*|`/g, '')

function inline(s: string, o: GuideOpts): string {
  const codes: string[] = []
  let h = esc(s).replace(/`([^`]+)`/g, (_, c: string) => `\u0000${codes.push(c) - 1}\u0000`)
  h = h.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, alt: string, src: string) => {
    const url = o.asset(src.replace(/&amp;/g, '&'))
    return url ? `<img src="${esc(url)}" alt="${alt}" loading="lazy" />` : alt
  })
  h = h.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label: string, href: string) => {
    const raw = href.replace(/&amp;/g, '&')
    if (raw.startsWith('#')) return `<a href="${esc(raw)}">${label}</a>`
    if (/^https?:\/\//.test(raw)) return `<a href="${esc(raw)}" target="_blank" rel="noopener">${label}</a>`
    const url = o.asset(raw)
    return url ? `<a href="${esc(url)}" download>${label}</a>` : label
  })
  h = h.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  return h.replace(/\u0000(\d+)\u0000/g, (_, i: string) => `<code>${codes[Number(i)]}</code>`)
}

const LIST = /^(\s*)([-*]|\d+\.)\s+(.*)$/
const cells = (line: string) => line.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim())

export function renderGuide(md: string, o: GuideOpts): string {
  const lines = md.replace(/\r/g, '').split('\n')
  const out: string[] = []
  let para: string[] = []
  const flush = () => { if (para.length) out.push(`<p>${inline(para.join(' '), o)}</p>`); para = [] }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (!line.trim()) { flush(); continue }

    const hd = /^(#{1,6})\s+(.*)$/.exec(line)
    if (hd) {
      flush()
      const n = hd[1].length
      out.push(`<h${n} id="${esc(slug(plain(hd[2])))}">${inline(hd[2], o)}</h${n}>`)
      continue
    }
    if (/^-{3,}\s*$/.test(line)) { flush(); out.push('<hr />'); continue }

    if (line.startsWith('>')) {
      flush()
      const q: string[] = []
      while (i < lines.length && lines[i].startsWith('>')) q.push(lines[i++].replace(/^>\s?/, ''))
      i--
      out.push(`<blockquote><p>${inline(q.join(' '), o)}</p></blockquote>`)
      continue
    }

    if (line.trim().startsWith('|') && /^\s*\|?\s*:?-{3,}/.test(lines[i + 1] ?? '')) {
      flush()
      const head = cells(line)
      i += 2
      const rows: string[][] = []
      while (i < lines.length && lines[i].trim().startsWith('|')) rows.push(cells(lines[i++]))
      i--
      out.push('<div class="tbl"><table><thead><tr>' + head.map((c) => `<th>${inline(c, o)}</th>`).join('') + '</tr></thead><tbody>'
        + rows.map((r) => '<tr>' + r.map((c) => `<td>${inline(c, o)}</td>`).join('') + '</tr>').join('') + '</tbody></table></div>')
      continue
    }

    if (LIST.test(line)) {
      flush()
      // Items, nested by indent. A blank line between items of one list does not end it.
      const stack: { ind: number; tag: 'ul' | 'ol' }[] = []
      let h = ''
      while (i < lines.length) {
        const m = LIST.exec(lines[i])
        if (!m) {
          if (!lines[i].trim() && LIST.test(lines[i + 1] ?? '')) { i++; continue }
          if (lines[i].trim() && /^\s+/.test(lines[i]) && stack.length) { h += ' ' + inline(lines[i].trim(), o); i++; continue }
          break
        }
        const ind = m[1].length
        const tag = /\d/.test(m[2]) ? 'ol' : 'ul'
        const top = stack[stack.length - 1]
        if (!top || ind > top.ind) {
          const start = tag === 'ol' && parseInt(m[2], 10) !== 1 ? ` start="${parseInt(m[2], 10)}"` : ''
          h += `<${tag}${start}>`
          stack.push({ ind, tag })
        } else {
          while (stack.length > 1 && ind < stack[stack.length - 1].ind) h += `</li></${stack.pop()!.tag}>`
          h += '</li>'
        }
        h += `<li>${inline(m[3], o)}`
        i++
      }
      while (stack.length) h += `</li></${stack.pop()!.tag}>`
      out.push(h)
      i--
      continue
    }

    para.push(line.trim())
  }
  flush()
  return out.join('\n')
}
