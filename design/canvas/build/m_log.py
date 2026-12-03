from mshell import screen, backbar, CARD, H2, INPUT, LABEL, BTN, BTN2, seg, SEG_JS, QR_JS, qr

SEC = CARD + "; display: flex; flex-direction: column; gap: 12px"
BODY = '''    ''' + backbar("កត់ត្រាកិច្ចប្រជុំ", "Schedule.dc.html") + '''
    <section style="''' + SEC + '''">
      <span style="font-size: 13px; font-weight: 600">ប្រភេទ</span>
      ''' + seg("types", 4) + '''
      <label style="''' + LABEL + '''">កត់ត្រាសម្រាប់<select style="''' + INPUT + '''"><option>ឯកឧត្តម នាយកវិទ្យាស្ថាន</option><option>ខ្ញុំផ្ទាល់</option></select></label>
      <p style="margin: -4px 0 0; font-size: 12.5px; color: #5B6470">ថ្នាក់ដឹកនាំនឹងទទួលសារ Telegram។</p>
      <label style="''' + LABEL + '''">ប្រធានបទ *<input type="text" value="សិក្ខាសាលាផែនការស្ថិតិជាតិ ២០២៧" style="''' + INPUT + '''"></label>
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px">
        <label style="''' + LABEL + '''">ថ្ងៃ<input type="text" value="ច័ន្ទ ៧ ធ្នូ" style="''' + INPUT + '''"></label>
        <label style="''' + LABEL + '''">ម៉ោង<input type="text" value="14:00–16:00" style="''' + INPUT + '''"></label>
      </div>
      <label style="''' + LABEL + '''">ធ្វើម្តងទៀត<select style="''' + INPUT + '''"><option>មិនធ្វើម្តងទៀត</option><option>រៀងរាល់សប្តាហ៍</option><option>រៀងរាល់ខែ</option></select></label>
    </section>

    <section style="''' + SEC + '''">
      <h2 style="''' + H2 + '''">អ្នកណាអាចមើលឃើញ</h2>
      ''' + seg("privacy", 3) + '''
      <sc-if value="{{deptOnly}}" hint-placeholder-val="{{ false }}"><div style="display: flex; flex-direction: column; gap: 8px">
              <span style="font-size: 13px; font-weight: 600">នាយកដ្ឋានដែលមើលឃើញ (ជ្រើសបានច្រើន)</span>
              <div style="display: flex; flex-wrap: wrap; gap: 6px"><sc-for list="{{depts}}" as="d" hint-placeholder-count="5"><button type="button" aria-pressed="{{d.aria}}" onClick="{{d.toggle}}" style="min-height: 38px; padding: 0 12px; border-radius: 999px; border: 1px solid {{d.line}}; background: {{d.bg}}; color: {{d.fg}}; font: inherit; font-size: 13px">{{d.label}}</button></sc-for></div>
              <button type="button" onClick="{{mine}}" style="align-self: flex-start; min-height: 36px; padding: 0 4px; border: 0; background: transparent; font: inherit; font-size: 13px; font-weight: 600; color: #1A1A96">ជ្រើសនាយកដ្ឋានដែលខ្ញុំគ្រប់គ្រង</button>
            </div></sc-if>
      <p style="margin: 0; font-size: 12.5px; line-height: 1.7; color: #5B6470">{{privNote}}</p>
    </section>

    <section style="''' + SEC + '''">
      <h2 style="''' + H2 + '''">ទីកន្លែង & ទំនាក់ទំនង</h2>
      <sc-if value="{{isExternal}}" hint-placeholder-val="{{ true }}">
        <div style="display: flex; flex-direction: column; gap: 12px">
          <label style="''' + LABEL + '''">អាសយដ្ឋាន<input type="text" value="ក្រសួងផែនការ សាល B" style="''' + INPUT + '''"></label>
          <div style="display: flex; gap: 10px; align-items: flex-end">
            <label style="''' + LABEL + '''; flex: 1">Google Map<input type="url" value="https://maps.app.goo.gl/..." style="''' + INPUT + '''"></label>
            <span style="border: 1px solid #E3E7EA; border-radius: 8px">''' + qr("qr", 64, "QR ផែនទី") + '''</span>
          </div>
        </div>
      </sc-if>
      <sc-if value="{{isOnline}}" hint-placeholder-val="{{ false }}"><label style="''' + LABEL + '''">តំណអនឡាញ<input type="url" value="https://meet.google.com/abc-defg-hij" style="''' + INPUT + '''"></label></sc-if>
      <label style="''' + LABEL + '''">អ្នកសម្របសម្រួល<input type="text" value="លោក រិទ្ធ · 012 888 456" style="''' + INPUT + '''"></label>
      <label style="''' + LABEL + '''">សម្លៀកបំពាក់<input type="text" value="ឯកសណ្ឋានផ្លូវការ" style="''' + INPUT + '''"></label>
      <span style="font-size: 13px; font-weight: 600">អ្នកចូលរួម</span>
      <sc-for list="{{guests}}" as="g" hint-placeholder-count="2"><div style="display: grid; grid-template-columns: 110px 1fr; gap: 8px"><select aria-label="គោរមងារ" style="''' + INPUT + '''"><option>{{g.h}}</option><option>ឯកឧត្តម</option><option>លោកជំទាវ</option><option>លោក</option><option>លោកស្រី</option></select><input type="text" value="{{g.n}}" aria-label="ឈ្មោះ" style="''' + INPUT + '''"></div></sc-for>
    </section>

    <section style="''' + SEC + '''">
      <h2 style="''' + H2 + '''">ការរៀបចំ</h2>
      <sc-for list="{{check}}" as="c" hint-placeholder-count="3"><label style="display: flex; align-items: center; gap: 10px; min-height: 40px; font-size: 14px"><input type="checkbox" style="width: 20px; height: 20px; accent-color: {{accent}}">{{c}}</label></sc-for>
      <label style="''' + LABEL + '''">ឯកសារ ឬតំណ Drive<input type="url" value="https://drive.google.com/..." style="''' + INPUT + '''"></label>
      <p style="margin: -4px 0 0; padding: 8px 10px; border-radius: 10px; background: #FBEEE3; color: #5C2D0B; font-size: 12.5px; line-height: 1.7">សូមពិនិត្យថាតំណ Drive បានចែករំលែកជាមួយអ្នកចូលរួម។</p>
      <span style="font-size: 13px; font-weight: 600">រំលឹកខ្ញុំ</span>
      <div style="display: flex; flex-wrap: wrap; gap: 6px"><sc-for list="{{reminders}}" as="r" hint-placeholder-count="4"><button type="button" aria-pressed="{{r.aria}}" onClick="{{r.toggle}}" style="min-height: 38px; padding: 0 12px; border-radius: 999px; border: 1px solid {{r.line}}; background: {{r.bg}}; color: {{r.fg}}; font: inherit; font-size: 13px">{{r.label}}</button></sc-for></div>
    </section>
'''

BOTTOM = '''<a href="Schedule.dc.html" style="''' + BTN2 + '''; flex: 1">បោះបង់</a><a href="Schedule.dc.html" style="''' + BTN + '''; flex: 2">រក្សាទុក</a>'''

JS = SEG_JS + QR_JS + '''    const types = segOf('type', [['IN', 'ក្នុង'], ['EX', 'ខាងក្រៅ'], ['ON', 'អនឡាញ'], ['PB', 'ផ្ទាល់ខ្លួន']]);
    const privacy = segOf('priv', [['pub', 'ផ្ទៃក្នុង'], ['dept', 'នាយកដ្ឋានជ្រើស'], ['sec', 'សម្ងាត់']]);
    const DL = [['adm', (false) ? 'Admin & Finance' : 'រដ្ឋបាល និងហិរញ្ញវត្ថុ'], ['eco', (false) ? 'Economic Statistics' : 'ស្ថិតិសេដ្ឋកិច្ច'], ['pop', (false) ? 'Demographic Statistics' : 'ស្ថិតិប្រជាសាស្ត្រ'], ['soc', (false) ? 'Social Statistics' : 'ស្ថិតិសង្គម'], ['ict', (false) ? 'ICT' : 'ព័ត៌មានវិទ្យា']];
    const ds = st.depts;
    const depts = DL.map(([id, label]) => { const v = !!ds[id];
      return { label, aria: v ? 'true' : 'false', bg: v ? '#EBEBFA' : '#FFFFFF', fg: v ? '#14147A' : '#3B434D', line: v ? '#BFC0EC' : '#E3E7EA', toggle: () => this.setState({ depts: { ...ds, [id]: !v } }) }; });
    const mine = () => this.setState({ depts: { eco: true, pop: true, soc: true } });
    const privNote = { pub: 'បុគ្គលិក NIS ទាំងអស់ឃើញប្រធានបទ និងម៉ោង។', dept: 'មានតែនាយកដ្ឋានដែលបានជ្រើស ទើបឃើញលម្អិត។ អគ្គនាយក និងអគ្គនាយករងដែលគ្រប់គ្រងនាយកដ្ឋានទាំងនោះ ឃើញជានិច្ច។', sec: 'អ្នកដទៃឃើញត្រឹម «រវល់»។ អ្នកមានសិទ្ធិមើលព័ត៌មានឯកជន ទើបឃើញលម្អិត។' }[st.priv];
    const guests = [{ h: 'ឯកឧត្តម', n: 'រដ្ឋលេខាធិការ ក្រសួងផែនការ' }, { h: 'លោក', n: 'ប្រធាននាយកដ្ឋានផែនការ' }];
    const check = ['យកសៀវភៅស្ថិតិប្រចាំឆ្នាំ', 'រៀបចំមតិសំខាន់ៗ ៣ ចំណុច', 'បញ្ជាក់អ្នកបើកបរ 13:15'];
    const rm = st.rem;
    const reminders = [['30', 'មុន ៣០ នាទី'], ['60', 'មុន ១ ម៉ោង'], ['120', 'មុន ២ ម៉ោង'], ['1440', 'មុន ១ ថ្ងៃ']].map(([id, label]) => { const on = !!rm[id];
      return { label, aria: on ? 'true' : 'false', bg: on ? '#EBEBFA' : '#FFFFFF', fg: on ? '#14147A' : '#3B434D', line: on ? '#BFC0EC' : '#E3E7EA', toggle: () => this.setState({ rem: { ...rm, [id]: !on } }) }; });
    const vals = { types, privacy, privNote, depts, mine, guests, check, reminders, qr: qrOf(59),
      deptOnly: st.priv === 'dept', isExternal: st.type === 'EX', isOnline: st.type === 'ON' };
'''
print(screen("LogMeeting.dc.html", "App Log Meeting", BODY, JS, state="{ type: 'EX', priv: 'dept', depts: { eco: true, pop: true }, rem: { '60': true, '1440': true } }", bottom='''<a href="Schedule.dc.html" style="''' + BTN2 + '''; flex: 1">បោះបង់</a><a href="Schedule.dc.html" style="''' + BTN + '''; flex: 2">រក្សាទុក</a>'''))
