# Shared shell for NIS web pages (Design canvas .dc.html)
import json, os

LOGO = "/_blob/03bdf033fbd37908d09baa8f0dd5acc6"
ROOT = os.path.join(os.path.dirname(__file__), "..", "project", "web")

NAV_ITEMS = [
    ("Dashboard.dc.html", "ផ្ទាំងគ្រប់គ្រង", "Dashboard", "M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z", False),
    ("MySchedule.dc.html", "កាលវិភាគរបស់ខ្ញុំ", "My schedule", "M3 5h18v16H3zM3 10h18M8 3v4M16 3v4M9 15l2 2 4-4", False),
    ("Booking.dc.html", "ប្រតិទិន & កក់បន្ទប់", "Book a room", "M3 5h18v16H3zM3 10h18M8 3v4M16 3v4M12 13v5M9.5 15.5h5", False),
    ("Meeting.dc.html", "កិច្ចប្រជុំ", "Meetings", "M14 3H6v18h12V7zM14 3v4h4M8 12h8M8 16h6", False),
    ("Leaders.dc.html", "ប្រតិទិនថ្នាក់ដឹកនាំ", "Leaders' calendar", "M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1", False),
    ("Docs.dc.html", "ឯកសារផ្លូវការ", "Official documents", "M6 2h9l5 5v15H6zM14 2v6h6M9 13h7M9 17h7", False),
    ("Rooms.dc.html", "បន្ទប់ & ការកំណត់", "Rooms & settings", "M4 21h16M6 21V4h12v17M14 12h.01", False),
    ("Users.dc.html", "អ្នកប្រើប្រាស់", "Users", "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75", False),
    ("Reports.dc.html", "របាយការណ៍", "Reports", "M4 20V10M10 20V4M16 20v-7M22 20H2", True),
]

NAV_HTML = '''  <nav aria-label="ម៉ឺនុយចម្បង" style="flex: 1 1 240px; max-width: 100%; box-sizing: border-box; background: #FFFFFF; border-right: 1px solid #E3E7EA; padding: 24px 16px; display: flex; flex-direction: column; gap: 4px">
    <div style="display: flex; align-items: center; gap: 10px; padding: 0 8px 18px">
      <img src="''' + LOGO + '''" alt="Logo វិទ្យាស្ថានជាតិស្ថិតិ" style="width: 48px; height: 48px; object-fit: contain; border-radius: 8px; flex: none">
      <div>
        <p style="margin: 0; font-size: 14px; font-weight: 700; color: #1A1A96; line-height: 1.6">វិទ្យាស្ថានជាតិស្ថិតិ</p>
        <p style="margin: 0; font-size: 12px; color: #5B6470">ប្រព័ន្ធគ្រប់គ្រងការប្រជុំ</p>
      </div>
    </div>
    <sc-for list="{{nav}}" as="n" hint-placeholder-count="9">
      <a href="{{n.href}}" style="display: flex; align-items: center; gap: 12px; min-height: 44px; padding: 0 12px; border-radius: 10px; text-decoration: none; font-size: 15px; font-weight: {{n.weight}}; background: {{n.bg}}; color: {{n.fg}}">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="{{n.d}}"></path></svg><span style="flex: 1">{{n.label}}</span>
        <sc-if value="{{n.later}}" hint-placeholder-val="{{ false }}"><span style="padding: 1px 7px; border-radius: 6px; background: #EEF1F3; color: #4B5563; font-size: 11.5px; font-weight: 600">ដំ.២</span></sc-if>
      </a>
    </sc-for>
    <div style="margin-top: auto; padding-top: 14px; border-top: 1px solid #EEF1F3; display: flex; flex-direction: column; gap: 10px">
      <div style="display: flex; gap: 8px; align-items: center">
        <div role="group" aria-label="ភាសា" style="display: flex; gap: 2px; padding: 3px; background: #F5F7F8; border-radius: 10px">
          <button type="button" onClick="{{setKm}}" style="min-height: 34px; padding: 0 10px; border: 0; border-radius: 8px; background: {{kmBg}}; font: inherit; font-size: 13px; font-weight: 600; color: #14181F">ខ្មែរ</button>
          <button type="button" onClick="{{setEn}}" style="min-height: 34px; padding: 0 10px; border: 0; border-radius: 8px; background: {{enBg}}; font: inherit; font-size: 13px; font-weight: 600; color: #14181F">EN</button>
        </div>
        <button type="button" onClick="{{toggleBig}}" aria-pressed="{{bigAria}}" aria-label="ពង្រីកអក្សរ" style="min-height: 40px; padding: 0 12px; border: 1px solid #E3E7EA; border-radius: 10px; background: {{bigBg}}; font: inherit; font-size: 14px; font-weight: 700; color: #14181F">A+</button>
      </div>
      <a href="#" style="display: flex; align-items: center; gap: 8px; min-height: 36px; font-size: 13px; font-weight: 600; text-decoration: none"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2zM12 7v4M12 14h.01"></path></svg>រាយការណ៍បញ្ហា / ផ្តល់យោបល់</a>
      <div style="display: flex; align-items: center; gap: 10px">
        <div style="width: 36px; height: 36px; border-radius: 50%; background: #E3F2FA; color: #005A8C; font-size: 14px; font-weight: 700; display: flex; align-items: center; justify-content: center; flex: none">ដា</div>
        <div style="min-width: 0">
          <p style="margin: 0; font-size: 14px; font-weight: 600">ដារ៉ា</p>
          <p style="margin: 0; font-size: 12px; color: #5B6470">Admin · ជំនួយការនាយកវិទ្យាស្ថាន</p>
        </div>
        <a href="Login.dc.html" aria-label="ចាកចេញ" style="margin-left: auto; width: 36px; height: 36px; border-radius: 8px; display: flex; align-items: center; justify-content: center; color: #5B6470; flex: none"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"></path></svg></a>
      </div>
    </div>
  </nav>
'''

def nav_js(active):
    items = ",\n      ".join(
        "{ href: %s, km: %s, en: %s, d: %s, later: %s }" % (
            json.dumps(h), json.dumps(km, ensure_ascii=False), json.dumps(en), json.dumps(d), "true" if later else "false")
        for (h, km, en, d, later) in NAV_ITEMS)
    return '''    const navItems = [
      %s
    ];
    const nav = navItems.map(n => ({ ...n, label: st.lang === 'en' ? n.en : n.km,
      bg: n.href === %s ? '#EBEBFA' : 'transparent', fg: n.href === %s ? '#14147A' : '#3B434D', weight: n.href === %s ? 600 : 500 }));
    const shell = { nav, setKm: () => this.setState({ lang: 'km' }), setEn: () => this.setState({ lang: 'en' }),
      kmBg: st.lang === 'km' ? '#FFFFFF' : 'transparent', enBg: st.lang === 'en' ? '#FFFFFF' : 'transparent',
      toggleBig: () => this.setState({ big: !st.big }), bigAria: st.big ? 'true' : 'false', bigBg: st.big ? '#EBEBFA' : '#FFFFFF',
      zoom: st.big ? '1.15' : '1' };
''' % (items, json.dumps(active), json.dumps(active), json.dumps(active))

def page(fname, title, main_html, page_js, state="{}", height=1000, main_style="padding: 28px 36px 40px; display: flex; flex-direction: column; gap: 22px"):
    props = {"accent": {"editor": "color", "default": "#1A1A96", "options": ["#1A1A96", "#3E7B27", "#A65015", "#0077B6"]},
             "$preview": {"width": 1440, "height": height}}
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
<link href="https://fonts.googleapis.com/css2?family=Kantumruy+Pro:wght@400;500;600;700&amp;family=Moul&amp;display=swap" rel="stylesheet">
<style>
body{margin:0}
a{color:#1A1A96}a:hover{color:#14147A}
</style>
</helmet>
<div style="min-height: 100vh; display: flex; flex-wrap: wrap; background: #F5F7F8; color: #14181F; font-family: 'Kantumruy Pro', system-ui, sans-serif">
''' + NAV_HTML + '''
  <main style="flex: 999 1 560px; min-width: 0; box-sizing: border-box; zoom: {{zoom}}; ''' + main_style + '''">
''' + main_html + '''
  </main>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props=\'''' + json.dumps(props, ensure_ascii=False) + '''\'>
class Component extends DCLogic {
  constructor(props) { super(props); this.state = Object.assign({ lang: 'km', big: false }, ''' + state + '''); }
  renderVals() {
    const accent = this.props.accent ?? '#1A1A96';
    const st = this.state;
''' + nav_js(fname) + page_js + '''
    return Object.assign({ accent }, shell, vals);
  }
}
</script>
</body>
</html>
'''
    with open(os.path.join(ROOT, fname), "w") as f:
        f.write(html)
    return len(html)

# small shared bits for page markup
CARD = "background: #FFFFFF; border: 1px solid #E3E7EA; border-radius: 16px; padding: 20px 22px"
BTN_PRIMARY = "min-height: 44px; padding: 0 18px; border: 0; border-radius: 10px; background: {{accent}}; color: #FFFFFF; text-decoration: none; font: inherit; font-size: 15px; font-weight: 600; display: inline-flex; align-items: center; justify-content: center; gap: 8px"
BTN_GHOST = "min-height: 44px; padding: 0 16px; border: 1px solid #CDD3D8; border-radius: 10px; background: #FFFFFF; color: #14181F; text-decoration: none; font: inherit; font-size: 14px; font-weight: 600; display: inline-flex; align-items: center; justify-content: center; gap: 8px"
CHIP = "display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px; border-radius: 999px; font-size: 12.5px; font-weight: 600"

# Tab bar used by several pages: expects {{tabs}} with t.label t.pick t.bg t.fg t.weight t.aria
TABS = '''<div role="tablist" style="display: flex; flex-wrap: wrap; gap: 4px; padding: 4px; background: #E9EDF0; border-radius: 12px; align-self: flex-start; max-width: 100%">
      <sc-for list="{{tabs}}" as="t" hint-placeholder-count="5">
        <button type="button" role="tab" aria-selected="{{t.aria}}" onClick="{{t.pick}}" style="min-height: 40px; padding: 0 16px; border: 0; border-radius: 9px; background: {{t.bg}}; color: {{t.fg}}; font: inherit; font-size: 14px; font-weight: {{t.weight}}; box-shadow: {{t.shadow}}">{{t.label}}</button>
      </sc-for>
    </div>'''

def tabs_js(var, items):
    # items: list of (id,label); state key var
    arr = ", ".join("{ id: %s, label: %s }" % (json.dumps(i), json.dumps(l, ensure_ascii=False)) for i, l in items)
    return '''    const tabs = [%s].map(t => { const on = st.%s === t.id; return { ...t, aria: on ? 'true' : 'false', bg: on ? '#FFFFFF' : 'transparent', fg: on ? '#14181F' : '#4B5563', weight: on ? 600 : 500, shadow: on ? '0 1px 2px rgba(20,24,31,0.1)' : 'none', pick: () => this.setState({ %s: t.id }) }; });
''' % (arr, var, var)

# QR-like decorative pattern (deterministic). Returns JS that defines a const qr(seed) -> array of cells {x,y}
QR_JS = '''    const qr = (seed) => { const out = []; let s = seed; for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) {
      const finder = (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13);
      let on;
      if (finder) { const fx = x > 13 ? x - 14 : x, fy = y > 13 ? y - 14 : y; on = fx === 0 || fx === 6 || fy === 0 || fy === 6 || (fx > 1 && fx < 5 && fy > 1 && fy < 5); }
      else { s = (s * 9301 + 49297) % 233280; on = s / 233280 > 0.52; }
      if (on) out.push({ k: x + '-' + y, x: x * 10, y: y * 10 }); }
      return out; };
'''

def qr_svg(list_hole, size=120, label="QR"):
    return '''<svg width="''' + str(size) + '''" height="''' + str(size) + '''" viewBox="-10 -10 230 230" role="img" aria-label="''' + label + '''" style="background: #FFFFFF; border-radius: 8px; flex: none"><sc-for list="{{''' + list_hole + '''}}" as="c" hint-placeholder-count="200"><rect x="{{c.x}}" y="{{c.y}}" width="10" height="10" fill="#14181F"></rect></sc-for></svg>'''
