# Shared shell for NIS mobile screens (390x844)
import json, os

LOGO = "/_blob/03bdf033fbd37908d09baa8f0dd5acc6"
ROOT = os.path.join(os.path.dirname(__file__), "..", "project", "mobile")

TABS = [
    ("Home.dc.html", "ទំព័រដើម", "M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z"),
    ("Schedule.dc.html", "កាលវិភាគ", "M3 5h18v16H3zM3 10h18M8 3v4M16 3v4"),
    ("FindRoom.dc.html", "កក់", "M12 5v14M5 12h14"),
    ("Notifications.dc.html", "ជូនដំណឹង", "M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0"),
    ("Account.dc.html", "គណនី", "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8"),
]

TABBAR = '''  <nav aria-label="ម៉ឺនុយ" style="position: absolute; left: 0; right: 0; bottom: 0; height: 84px; box-sizing: border-box; padding: 8px 6px 20px; background: #FFFFFF; border-top: 1px solid #E3E7EA; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr))">
    <sc-for list="{{tabbar}}" as="t" hint-placeholder-count="5">
      <a href="{{t.href}}" aria-current="{{t.cur}}" style="position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; text-decoration: none; font-size: 11.5px; font-weight: {{t.weight}}; color: {{t.fg}}">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="{{t.d}}"></path></svg>{{t.label}}
        <sc-if value="{{t.dot}}" hint-placeholder-val="{{ false }}"><span style="position: absolute; top: 2px; left: 50%; margin-left: 6px; min-width: 18px; height: 18px; padding: 0 5px; box-sizing: border-box; border-radius: 999px; background: #C8161E; color: #FFFFFF; font-size: 11px; font-weight: 700; display: flex; align-items: center; justify-content: center">៤</span></sc-if>
      </a>
    </sc-for>
  </nav>
'''

def backbar(title, back_href, step=None, right=""):
    sub = '<p style="margin: 0; font-size: 12.5px; color: #5B6470">' + step + '</p>' if step else ""
    return '''<header style="display: flex; align-items: center; gap: 12px">
      <a href="''' + back_href + '''" aria-label="ត្រលប់ក្រោយ" style="width: 44px; height: 44px; flex: none; box-sizing: border-box; border-radius: 12px; background: #FFFFFF; border: 1px solid #E3E7EA; display: flex; align-items: center; justify-content: center"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#14181F" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"></path></svg></a>
      <div style="flex: 1; min-width: 0">''' + sub + '''<h1 style="margin: 0; font-size: 20px; font-weight: 700; line-height: 1.5">''' + title + '''</h1></div>''' + right + '''
    </header>'''

def screen(fname, title, body, js="    const vals = {};\n", state="{}", tab=None, bottom=None, bottom_h=94, pad="20px 20px 24px"):
    props = {"accent": {"editor": "color", "default": "#1A1A96", "options": ["#1A1A96", "#3E7B27", "#A65015", "#0077B6"]},
             "$preview": {"width": 390, "height": 844}}
    scroll_h = 844 - (84 if tab else 0) - (bottom_h if bottom else 0)
    tabs_js = ""
    if tab:
        arr = ", ".join("{ href: %s, label: %s, d: %s }" % (json.dumps(h), json.dumps(l, ensure_ascii=False), json.dumps(d)) for h, l, d in TABS)
        tabs_js = '''    const tabbar = [%s].map(t => ({ ...t, cur: t.href === %s ? 'page' : 'false', fg: t.href === %s ? accent : '#5B6470', weight: t.href === %s ? 700 : 500, dot: t.href === 'Notifications.dc.html' }));
''' % (arr, json.dumps(tab), json.dumps(tab), json.dumps(tab))
    else:
        tabs_js = "    const tabbar = [];\n"
    bottom_html = ""
    if bottom:
        bottom_html = '''  <div style="position: absolute; left: 0; right: 0; bottom: 0; height: ''' + str(bottom_h) + '''px; box-sizing: border-box; padding: 12px 20px 26px; background: #FFFFFF; border-top: 1px solid #E3E7EA; display: flex; gap: 10px; align-items: stretch">
    ''' + bottom + '''
  </div>
'''
    html = '''<!doctype html>
<html lang="km">
<head>
<meta charset="utf-8">
<title>''' + title + '''</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link href="https://fonts.googleapis.com/css2?family=Kantumruy+Pro:wght@400;500;600;700&amp;display=swap" rel="stylesheet">
<style>
body{margin:0}
a{color:#1A1A96}a:hover{color:#14147A}
</style>
</helmet>
<div style="width: 390px; height: 844px; position: relative; overflow: hidden; background: #F5F7F8; color: #14181F; font-family: 'Kantumruy Pro', system-ui, sans-serif">
  <div style="height: ''' + str(scroll_h) + '''px; overflow-y: auto; box-sizing: border-box; padding: ''' + pad + '''; display: flex; flex-direction: column; gap: 16px">
''' + body + '''
  </div>
''' + bottom_html + (TABBAR if tab else "") + '''</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props=\'''' + json.dumps(props, ensure_ascii=False) + '''\'>
class Component extends DCLogic {
  constructor(props) { super(props); this.state = ''' + state + '''; }
  renderVals() {
    const accent = this.props.accent ?? '#1A1A96';
    const st = this.state;
''' + tabs_js + js + '''    return Object.assign({ accent, tabbar }, vals);
  }
}
</script>
</body>
</html>
'''
    with open(os.path.join(ROOT, fname), "w") as f:
        f.write(html)
    return len(html)

CARD = "background: #FFFFFF; border: 1px solid #E3E7EA; border-radius: 16px; padding: 14px 16px"
CHIP = "display: inline-flex; align-items: center; gap: 6px; padding: 2px 9px; border-radius: 999px; font-size: 12px; font-weight: 600"
BTN = "min-height: 50px; border: 0; border-radius: 14px; background: {{accent}}; color: #FFFFFF; text-decoration: none; font: inherit; font-size: 15px; font-weight: 600; display: flex; align-items: center; justify-content: center; gap: 8px"
BTN2 = "min-height: 50px; border: 1px solid #CDD3D8; border-radius: 14px; background: #FFFFFF; color: #14181F; text-decoration: none; font: inherit; font-size: 15px; font-weight: 600; display: flex; align-items: center; justify-content: center; gap: 8px"
INPUT = "min-height: 46px; box-sizing: border-box; padding: 0 12px; border: 1px solid #CDD3D8; border-radius: 12px; font: inherit; font-size: 15px; background: #FFFFFF; color: #14181F; width: 100%"
LABEL = "display: flex; flex-direction: column; gap: 6px; font-size: 13px; font-weight: 600"
H2 = "margin: 0; font-size: 16px; font-weight: 700"

QR_JS = '''    const qrOf = (seed) => { const out = []; let s = seed; for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) {
      const finder = (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13);
      let on; if (finder) { const fx = x > 13 ? x - 14 : x, fy = y > 13 ? y - 14 : y; on = fx === 0 || fx === 6 || fy === 0 || fy === 6 || (fx > 1 && fx < 5 && fy > 1 && fy < 5); }
      else { s = (s * 9301 + 49297) % 233280; on = s / 233280 > 0.52; }
      if (on) out.push({ x: x * 10, y: y * 10 }); } return out; };
'''

def qr(hole, size, label="QR"):
    return '<svg width="' + str(size) + '" height="' + str(size) + '" viewBox="-10 -10 230 230" role="img" aria-label="' + label + '" style="flex: none; background: #FFFFFF; border-radius: 8px"><sc-for list="{{' + hole + '}}" as="c" hint-placeholder-count="200"><rect x="{{c.x}}" y="{{c.y}}" width="10" height="10" fill="#14181F"></rect></sc-for></svg>'

def seg(hole, n=3):
    return '''<div role="group" style="display: flex; gap: 4px; padding: 4px; background: #E9EDF0; border-radius: 12px"><sc-for list="{{''' + hole + '''}}" as="o" hint-placeholder-count="''' + str(n) + '''"><button type="button" aria-pressed="{{o.aria}}" onClick="{{o.pick}}" style="flex: 1 1 0; min-width: 0; min-height: 40px; padding: 0 6px; border: 0; border-radius: 9px; background: {{o.bg}}; color: {{o.fg}}; font: inherit; font-size: 13px; font-weight: {{o.weight}}">{{o.label}}</button></sc-for></div>'''

SEG_JS = '''    const segOf = (key, opts) => opts.map(([id, label]) => { const on = st[key] === id; return { label, aria: on ? 'true' : 'false', bg: on ? '#FFFFFF' : 'transparent', fg: on ? '#14181F' : '#4B5563', weight: on ? 600 : 500, pick: () => this.setState({ [key]: id }) }; });
'''

def check(js_bool_hole):
    return '<span aria-hidden="true" style="width: 20px; height: 20px; box-sizing: border-box; border-radius: 6px; background: {{' + js_bool_hole + '.box}}; border: {{' + js_bool_hole + '.line}}; display: flex; align-items: center; justify-content: center; flex: none"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"></path></svg></span>'
