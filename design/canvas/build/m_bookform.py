from mshell import screen, backbar, CARD, CHIP, H2, INPUT, LABEL, BTN, BTN2, seg, SEG_JS, check

SEC = CARD + "; display: flex; flex-direction: column; gap: 12px"
BODY = '''    ''' + backbar("ព័ត៌មានកិច្ចប្រជុំ", "FindRoom.dc.html", "ជំហាន ២ នៃ ៣ · បន្ទប់អង្គរ · ព្រហ ៣ ធ្នូ 15:00–16:30") + '''
    <div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px"><span style="height: 4px; border-radius: 4px; background: {{accent}}"></span><span style="height: 4px; border-radius: 4px; background: {{accent}}"></span><span style="height: 4px; border-radius: 4px; background: #D5DAE0"></span></div>

    <section style="''' + SEC + '''">
      <h2 style="''' + H2 + '''">មូលដ្ឋាន</h2>
      <label style="''' + LABEL + '''">ចំណងជើង *<input type="text" value="ពិនិត្យផែនការការងារឆ្នាំ ២០២៧" style="''' + INPUT + '''"></label>
      <label style="''' + LABEL + '''">ប្រភេទ<select style="''' + INPUT + '''"><option>ប្រជុំប្រចាំ</option><option>ប្រជុំបច្ចេកទេស</option><option>សិក្ខាសាលា</option><option>វគ្គបណ្តុះបណ្តាល</option></select></label>
      <label style="''' + LABEL + '''">គោលបំណង<textarea rows="2" style="''' + INPUT + '''; padding: 10px 12px; line-height: 1.7">ឯកភាពលើអាទិភាពឆ្នាំ ២០២៧</textarea></label>
      <span style="font-size: 13px; font-weight: 600">កម្រិត</span>
      ''' + seg("levels", 2) + '''
      <sc-if value="{{secret}}" hint-placeholder-val="{{ false }}"><p style="margin: 0; font-size: 12.5px; line-height: 1.7; color: #5B6470">Admin ឃើញត្រឹម អ្នកកក់ បន្ទប់ ម៉ោង ចំនួនមនុស្ស និង «ប្រជុំសម្ងាត់»។</p></sc-if>
    </section>

    <section style="''' + SEC + '''">
      <h2 style="''' + H2 + '''">អ្នកចូលរួម</h2>
      <label style="''' + LABEL + '''">អធិបតី<select style="''' + INPUT + '''"><option>ឯកឧត្តម នាយកវិទ្យាស្ថាន</option></select></label>
      <label style="''' + LABEL + '''">កក់ក្នុងនាម<select style="''' + INPUT + '''"><option>ជំនួស នាយកវិទ្យាស្ថាន</option><option>ខ្ញុំផ្ទាល់</option><option>នាយកដ្ឋានរដ្ឋបាល និងហិរញ្ញវត្ថុ</option></select></label>
      <sc-for list="{{people}}" as="p" hint-placeholder-count="4">
        <div style="display: flex; align-items: center; gap: 10px; padding-top: 10px; border-top: 1px solid #EEF1F3">
          <span style="width: 34px; height: 34px; border-radius: 50%; background: #EBEBFA; color: #14147A; font-size: 12.5px; font-weight: 700; display: flex; align-items: center; justify-content: center; flex: none">{{p.ini}}</span>
          <span style="flex: 1; min-width: 0"><span style="display: block; font-size: 14px; font-weight: 600">{{p.name}}</span><span style="display: block; font-size: 12px; color: #5B6470">{{p.rank}}</span></span>
          <span style="''' + CHIP + '''; background: {{p.bg}}; color: {{p.fg}}">{{p.role}}</span>
        </div>
      </sc-for>
      <div style="display: flex; gap: 8px"><button type="button" style="''' + BTN2 + '''; flex: 1; min-height: 42px; font-size: 13.5px">+ បុគ្គលិក NIS</button><button type="button" style="''' + BTN2 + '''; flex: 1; min-height: 42px; font-size: 13.5px">+ ភ្ញៀវខាងក្រៅ</button></div>
      <p style="margin: 0; font-size: 12.5px; color: #5B6470">សរុប ១២ នាក់ · ភ្ញៀវ ១ (UNFPA)</p>
      <button type="button" onClick="{{sec.toggle}}" aria-pressed="{{sec.aria}}" style="display: flex; align-items: flex-start; gap: 10px; min-height: 44px; padding: 10px; border: 1px solid #E3E7EA; border-radius: 12px; background: #FFFFFF; font: inherit; text-align: left">''' + check("sec") + '''<span style="flex: 1"><span style="display: block; font-size: 13.5px; font-weight: 600">ផ្ញើបញ្ជីភ្ញៀវទៅប៉ុស្តិ៍សន្តិសុខ</span><span style="display: block; font-size: 12px; line-height: 1.6; color: #5B6470">ឈ្មោះ ស្ថាប័ន និងម៉ោងមកដល់ តាម Telegram មួយថ្ងៃមុន</span></span></button>
    </section>

    <section style="''' + SEC + '''">
      <div style="display: flex; justify-content: space-between; align-items: center"><h2 style="''' + H2 + '''">របៀបវារៈ</h2><span style="''' + CHIP + '''; background: #EAF3E5; color: #2F5E1D">៨០ / ៩០ នាទី</span></div>
      <sc-for list="{{agenda}}" as="a" hint-placeholder-count="3">
        <div style="display: grid; grid-template-columns: 46px 1fr 56px; gap: 8px; align-items: center; font-size: 13.5px"><span style="font-weight: 700">{{a.t}}</span><span style="line-height: 1.5">{{a.topic}}</span><span style="text-align: right; color: #5B6470">{{a.m}}</span></div>
      </sc-for>
      <button type="button" style="''' + BTN2 + '''; min-height: 42px; font-size: 13.5px">+ បន្ថែមចំណុច</button>
    </section>

    <section style="''' + SEC + '''">
      <h2 style="''' + H2 + '''">ការរៀបចំ & សេវា</h2>
      <label style="''' + LABEL + '''">សម្លៀកបំពាក់<input type="text" value="ឯកសណ្ឋានផ្លូវការ" style="''' + INPUT + '''"></label>
      <span style="font-size: 13px; font-weight: 600">ការរៀបបន្ទប់</span>
      <div role="radiogroup" aria-label="ការរៀបបន្ទប់" style="display: flex; flex-wrap: wrap; gap: 8px"><sc-for list="{{layouts}}" as="o" hint-placeholder-count="5"><button type="button" role="radio" aria-checked="{{o.aria}}" onClick="{{o.pick}}" style="min-height: 44px; padding: 0 14px; border: {{o.line}}; border-radius: 999px; background: {{o.bg}}; color: {{o.fg}}; font: inherit; font-size: 13.5px; font-weight: 600">{{o.label}}</button></sc-for></div>
      <span style="font-size: 13px; font-weight: 600">សម្ភារៈចល័ត (ខ្ចីពីក្រុមព័ត៌មានវិទ្យា)</span>
      <sc-for list="{{portable}}" as="q" hint-placeholder-count="3">
        <div style="display: flex; align-items: center; gap: 8px">
          <span style="flex: 1; min-width: 0"><span style="display: block; font-size: 13.5px; font-weight: 600">{{q.label}}</span><span style="display: block; font-size: 12px; color: {{q.hc}}">{{q.hint}}</span></span>
          <button type="button" onClick="{{q.minus}}" aria-label="បន្ថយ {{q.label}}" style="width: 44px; height: 44px; border: 1px solid #CDD3D8; border-radius: 10px; background: #FFFFFF; font: inherit; font-size: 18px">−</button>
          <span style="width: 24px; text-align: center; font-weight: 700">{{q.n}}</span>
          <button type="button" onClick="{{q.plus}}" aria-label="បន្ថែម {{q.label}}" style="width: 44px; height: 44px; border: 1px solid #CDD3D8; border-radius: 10px; background: #FFFFFF; font: inherit; font-size: 18px">+</button>
        </div>
      </sc-for>
      <span style="font-size: 13px; font-weight: 600">សេវា</span>
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px">
        <sc-for list="{{services}}" as="v" hint-placeholder-count="6"><button type="button" onClick="{{v.toggle}}" aria-pressed="{{v.aria}}" style="display: flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 10px; border: 1px solid #E3E7EA; border-radius: 12px; background: #FFFFFF; font: inherit; font-size: 13.5px; text-align: left">''' + check("v") + '''{{v.label}}</button></sc-for>
      </div>
      <button type="button" style="''' + BTN2 + '''; min-height: 44px; font-size: 13.5px"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21.4 11.1 12.2 20.3a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5"></path></svg>ភ្ជាប់ឯកសារ (≤ ២០ MB)</button>
    </section>
'''

BOTTOM = '''<a href="FindRoom.dc.html" style="''' + BTN2 + '''; flex: 1">ថយក្រោយ</a><a href="Confirm.dc.html" style="''' + BTN + '''; flex: 2">បន្ទាប់៖ ពិនិត្យ</a>'''

JS = SEG_JS + '''    const levels = segOf('level', [['normal', 'ធម្មតា'], ['secret', 'សម្ងាត់']]);
    const R = { chair: ['#EBEBFA', '#14147A', 'អធិបតី'], note: ['#FBEEE3', '#8F4510', 'អ្នកកត់ត្រា'], att: ['#EAF3E5', '#2F5E1D', 'អ្នកចុះវត្តមាន'], pres: ['#E3F2FA', '#005A8C', 'បទបង្ហាញ'] };
    const people = [
      { ini: 'ឯក', name: 'ឯកឧត្តម នាយកវិទ្យាស្ថាន', rank: 'នាយកវិទ្យាស្ថាន', k: 'chair' },
      { ini: 'សុ', name: 'សុខា', rank: 'ប្រធាននាយកដ្ឋានស្ថិតិប្រជាសាស្ត្រ', k: 'pres' },
      { ini: 'ចា', name: 'ចាន់ធី', rank: 'មន្ត្រី រដ្ឋបាល', k: 'note' },
      { ini: 'រ៉ា', name: 'រតនា', rank: 'ជំនួយការ រដ្ឋបាល', k: 'att' }
    ].map(p => ({ ...p, bg: R[p.k][0], fg: R[p.k][1], role: R[p.k][2] }));
    const agenda = [{ t: '15:00', topic: 'បើកកិច្ចប្រជុំ', m: '១០ នាទី' }, { t: '15:10', topic: 'បទបង្ហាញផែនការនាយកដ្ឋាន', m: '៥០ នាទី' }, { t: '16:00', topic: 'ឯកភាពអាទិភាព', m: '២០ នាទី' }];
    const sv = st.sv;
    const services = [['water', 'ទឹកសុទ្ធ'], ['coffee', 'កាហ្វេ / តែ'], ['mic', 'មីក្រូ'], ['plate', 'ស្លាកឈ្មោះ'], ['print', 'បោះពុម្ពឯកសារ'], ['banner', 'បដា']].map(([id, label]) => { const on = !!sv[id];
      return { label, aria: on ? 'true' : 'false', box: on ? accent : '#FFFFFF', line: on ? '1.5px solid ' + accent : '1.5px solid #8A939E', toggle: () => this.setState({ sv: { ...sv, [id]: !on } }) }; });
    const lay = st.lay;
    const layouts = [['u', 'រាងអក្សរ U'], ['round', 'តុមូល'], ['class', 'ថ្នាក់រៀន'], ['board', 'តុប្រជុំវែង'], ['theatre', 'រោងមហោស្រព']].map(([id, label]) => { const on = lay === id;
      return { label, aria: on ? 'true' : 'false', bg: on ? '#EBEBFA' : '#FFFFFF', fg: on ? '#14147A' : '#3B434D', line: on ? '2px solid ' + accent : '1px solid #E3E7EA', pick: () => this.setState({ lay: id }) }; });
    const kn = (n) => String(n).replace(/\\d/g, d => '០១២៣៤៥៦៧៨៩'[d]);
    const pq = st.port;
    const portable = [['proj', 'ម៉ាស៊ីនបញ្ចាំង', 2], ['spk', 'ឧបករណ៍បំពងសំឡេង', 1], ['lap', 'កុំព្យូទ័រយួរដៃ', 3]].map(([id, label, free]) => { const n = pq[id] || 0;
      const set = (v) => this.setState({ port: { ...pq, [id]: Math.max(0, Math.min(free, v)) } });
      return { label, n: kn(n), hint: 'ទំនេរ ' + kn(free) + ' ម៉ោងនេះ', hc: n >= free ? '#8F4510' : '#2F5E1D', minus: () => set(n - 1), plus: () => set(n + 1) }; });
    const sec = { aria: st.sec ? 'true' : 'false', box: st.sec ? accent : '#FFFFFF', line: st.sec ? '1.5px solid ' + accent : '1.5px solid #8A939E', toggle: () => this.setState({ sec: !st.sec }) };
    const vals = { levels, secret: st.level === 'secret', people, agenda, services, layouts, portable, sec };
'''
print(screen("BookForm.dc.html", "App Booking Form", BODY, JS, state="{ level: 'normal', sv: { water: true, coffee: true, mic: true }, lay: 'u', port: { proj: 1 }, sec: true }", bottom=BOTTOM))
