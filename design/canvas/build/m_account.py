from mshell import screen, CARD, CHIP, seg, SEG_JS

H = "margin: 0; font-size: 13px; font-weight: 600; color: #5B6470"
ROWBOX = "background: #FFFFFF; border: 1px solid #E3E7EA; border-radius: 16px; overflow: hidden"
LINK = "display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: 54px; padding: 0 14px; border-top: 1px solid #EEF1F3; text-decoration: none; color: #14181F; font-size: 14.5px"
CHEV = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8A939E" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"></path></svg>'

BODY = '''    <h1 style="margin: 0; font-size: 22px; font-weight: 700; line-height: 1.5">គណនី</h1>
    <section style="''' + CARD + '''; display: flex; align-items: center; gap: 14px">
      <span style="width: 56px; height: 68px; border-radius: 12px; background: #E3F2FA; color: #005A8C; font-size: 20px; font-weight: 700; display: flex; align-items: center; justify-content: center; flex: none">ដា</span>
      <span style="flex: 1; min-width: 0">
        <span style="display: block; font-size: 17px; font-weight: 700">ដារ៉ា</span>
        <span style="display: block; font-size: 12.5px; color: #5B6470; line-height: 1.6">មន្ត្រី · នាយកដ្ឋានរដ្ឋបាល និងហិរញ្ញវត្ថុ<br>+855 12 345 678 · Telegram បានភ្ជាប់</span>
      </span>
    </section>
    <div style="display: flex; flex-wrap: wrap; gap: 6px"><sc-for list="{{perms}}" as="p" hint-placeholder-count="4"><span style="''' + CHIP + '''; background: #EBEBFA; color: #14147A">{{p}}</span></sc-for></div>

    <section style="display: flex; flex-direction: column; gap: 8px">
      <h2 style="''' + H + '''">ភាសា & ការមើល</h2>
      ''' + seg("langs", 2) + '''
      <div style="''' + ROWBOX + '''">
        <sc-for list="{{view}}" as="t" hint-placeholder-count="1">
          <div style="display: flex; align-items: center; gap: 12px; min-height: 58px; padding: 0 14px">
            <span style="flex: 1"><span style="display: block; font-size: {{t.size}}; font-weight: 500">{{t.label}}</span><span style="display: block; font-size: 12px; color: #5B6470">{{t.hint}}</span></span>
            <button type="button" role="switch" aria-checked="{{t.aria}}" aria-label="{{t.label}}" onClick="{{t.toggle}}" style="flex: none; width: 50px; height: 30px; border: 0; border-radius: 999px; padding: 3px; background: {{t.track}}; display: flex; justify-content: {{t.justify}}"><span style="width: 24px; height: 24px; border-radius: 50%; background: #FFFFFF; box-shadow: 0 1px 2px rgba(20,24,31,0.2)"></span></button>
          </div>
        </sc-for>
      </div>
    </section>

    <section style="display: flex; flex-direction: column; gap: 8px">
      <h2 style="''' + H + '''">ការជូនដំណឹង</h2>
      <div style="''' + ROWBOX + '''">
        <sc-for list="{{toggles}}" as="t" hint-placeholder-count="5">
          <div style="display: flex; align-items: center; gap: 12px; min-height: 58px; padding: 0 14px; border-bottom: 1px solid #EEF1F3">
            <span style="flex: 1; min-width: 0"><span style="display: block; font-size: 14.5px; font-weight: 500">{{t.label}}</span><span style="display: block; font-size: 12px; color: #5B6470">{{t.hint}}</span></span>
            <button type="button" role="switch" aria-checked="{{t.aria}}" aria-label="{{t.label}}" onClick="{{t.toggle}}" style="flex: none; width: 50px; height: 30px; border: 0; border-radius: 999px; padding: 3px; background: {{t.track}}; display: flex; justify-content: {{t.justify}}; opacity: {{t.op}}"><span style="width: 24px; height: 24px; border-radius: 50%; background: #FFFFFF; box-shadow: 0 1px 2px rgba(20,24,31,0.2)"></span></button>
          </div>
        </sc-for>
        <div style="display: flex; flex-direction: column; gap: 8px; padding: 12px 14px">
          <span style="font-size: 14.5px; font-weight: 500">រំលឹកមុនប្រជុំ (លំនាំដើម)</span>
          <div style="display: flex; flex-wrap: wrap; gap: 6px"><sc-for list="{{reminders}}" as="r" hint-placeholder-count="4"><button type="button" aria-pressed="{{r.aria}}" onClick="{{r.toggle}}" style="min-height: 36px; padding: 0 12px; border-radius: 999px; border: 1px solid {{r.line}}; background: {{r.bg}}; color: {{r.fg}}; font: inherit; font-size: 13px">{{r.label}}</button></sc-for></div>
        </div>
      </div>
    </section>

    <section style="display: flex; flex-direction: column; gap: 8px">
      <h2 style="''' + H + '''">ជំនួយ</h2>
      <div style="''' + ROWBOX + '''">
        <a href="#" style="''' + LINK + '''; border-top: 0">ផ្តល់សិទ្ធិមើលប្រតិទិនរបស់ខ្ញុំ''' + CHEV + '''</a>
        <a href="#" style="''' + LINK + '''"><span>ពាក្យបញ្ជា Bot<br><span style="font-size: 12px; color: #5B6470">/today /tomorrow /week /nextweek /month</span></span>''' + CHEV + '''</a>
        <a href="#" style="''' + LINK + '''">មគ្គុទ្ទេសក៍ & វីដេអូខ្លីៗ''' + CHEV + '''</a>
        <a href="#" style="''' + LINK + '''">រាយការណ៍បញ្ហា / ផ្តល់យោបល់''' + CHEV + '''</a>
      </div>
    </section>
    <a href="Login.dc.html" style="min-height: 52px; border: 1px solid #E3E7EA; border-radius: 14px; background: #FFFFFF; color: #C8161E; text-decoration: none; font-size: 15px; font-weight: 600; display: flex; align-items: center; justify-content: center">ចាកចេញ</a>
    <p style="margin: 0; font-size: 12px; color: #8A939E; text-align: center">វិទ្យាស្ថានជាតិស្ថិតិ · v1.0 (សាកល្បង)</p>
'''

JS = SEG_JS + '''    const langs = segOf('lang', [['km', 'ខ្មែរ'], ['en', 'English']]);
    const on = st.on;
    const sw = (id, label, hint, locked) => { const v = !!on[id];
      return { label, hint, aria: v ? 'true' : 'false', track: v ? accent : '#CDD3D8', justify: v ? 'flex-end' : 'flex-start', op: locked ? '0.6' : '1',
        toggle: () => { if (!locked) this.setState({ on: { ...on, [id]: !v } }); } }; };
    const view = [{ ...sw('big', 'ពង្រីកអក្សរ', 'អក្សរធំជាងមុន ងាយអាន'), size: on.big ? '18px' : '14.5px' }];
    const toggles = [
      sw('tg', 'Telegram', 'ផ្លូវចម្បង · មិនអាចបិទបាន', true),
      sw('push', 'Push notification', 'ការជូនដំណឹងក្នុងកម្មវិធី'),
      sw('digest', 'សារសង្ខេប ០៦:០០', 'កាលវិភាគ និងការងារថ្ងៃនេះ'),
      sw('eve', 'សារសង្ខេប ១៨:០០', 'កម្មវិធីថ្ងៃស្អែក'),
      sw('mail', 'Email', 'ផ្លូវបម្រុង បើ Telegram មិនដំណើរការ')
    ];
    const rm = st.rem;
    const reminders = [['6', '០៦:០០ ថ្ងៃកម្មវិធី'], ['30', '៣០ នាទី'], ['60', '១ ម៉ោង'], ['1440', '១ ថ្ងៃ']].map(([id, label]) => { const v = !!rm[id];
      return { label, aria: v ? 'true' : 'false', bg: v ? '#EBEBFA' : '#FFFFFF', fg: v ? '#14147A' : '#3B434D', line: v ? '#BFC0EC' : '#E3E7EA', toggle: () => this.setState({ rem: { ...rm, [id]: !v } }) }; });
    const perms = ['Admin', 'អ្នកអនុម័ត', 'កក់ជំនួសនាយក', 'មើលព័ត៌មានឯកជន'];
    const vals = { langs, view, toggles, reminders, perms };
'''
print(screen("Account.dc.html", "App Account and Settings", BODY, JS, state="{ lang: 'km', on: { tg: true, push: true, digest: true, eve: true, mail: false, big: false }, rem: { '6': true, '60': true } }", tab="Account.dc.html"))
