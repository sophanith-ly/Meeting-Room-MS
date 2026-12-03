from mshell import screen, backbar, CARD, CHIP, H2, INPUT, LABEL, BTN, BTN2, seg, SEG_JS, check

RIGHT = '''<span style="''' + CHIP + '''; background: #FDE8E8; color: #A3121A; flex: none"><span style="width: 7px; height: 7px; border-radius: 50%; background: #C8161E"></span>10:47</span>'''
BODY = '''    ''' + backbar("ប្រជុំប្រចាំសប្តាហ៍ថ្នាក់ដឹកនាំ", "Home.dc.html", "អ្នកកត់ត្រា · បន្ទប់មេគង្គ", RIGHT) + '''
    ''' + seg("tabs", 3) + '''

    <sc-if value="{{tNotes}}" hint-placeholder-val="{{ true }}">
      <div style="display: flex; flex-direction: column; gap: 10px">
        <sc-for list="{{items}}" as="a" hint-placeholder-count="4">
          <section style="''' + CARD + '''; display: flex; flex-direction: column; gap: 10px; border-color: {{a.line}}">
            <button type="button" onClick="{{a.open}}" aria-expanded="{{a.aria}}" style="display: flex; gap: 10px; align-items: center; padding: 0; border: 0; background: transparent; font: inherit; color: #14181F; text-align: left; min-height: 40px">
              <span style="width: 26px; height: 26px; flex: none; border-radius: 50%; background: {{a.nbg}}; color: {{a.nfg}}; font-size: 12.5px; font-weight: 700; display: flex; align-items: center; justify-content: center">{{a.n}}</span>
              <span style="flex: 1; min-width: 0"><span style="display: block; font-size: 14.5px; font-weight: 700; line-height: 1.5">{{a.topic}}</span><span style="display: block; font-size: 12px; color: #5B6470">{{a.meta}}</span></span>
            </button>
            <sc-if value="{{a.isOpen}}" hint-placeholder-val="{{ false }}">
              <div style="display: flex; flex-direction: column; gap: 10px">
                <label style="''' + LABEL + '''">ខ្លឹមសារពិភាក្សា<textarea rows="4" style="''' + INPUT + '''; padding: 10px 12px; line-height: 1.7">{{a.body}}</textarea></label>
                <label style="''' + LABEL + '''">សេចក្តីសម្រេច<textarea rows="2" style="''' + INPUT + '''; padding: 10px 12px; line-height: 1.7; background: #F4F9F1">{{a.dec}}</textarea></label>
              </div>
            </sc-if>
          </section>
        </sc-for>
      </div>
    </sc-if>

    <sc-if value="{{tAtt}}" hint-placeholder-val="{{ false }}">
      <section style="''' + CARD + '''; display: flex; flex-direction: column; gap: 4px">
        <div style="display: flex; justify-content: space-between; align-items: center"><h2 style="''' + H2 + '''">វត្តមាន</h2><span style="font-size: 12.5px; color: #5B6470">QR ១៥ · ដោយដៃ ២</span></div>
        <sc-for list="{{people}}" as="p" hint-placeholder-count="6">
          <button type="button" onClick="{{p.toggle}}" aria-pressed="{{p.aria}}" style="display: flex; gap: 10px; align-items: center; min-height: 52px; padding: 0; border: 0; border-top: 1px solid #EEF1F3; background: transparent; font: inherit; color: #14181F; text-align: left">
            ''' + check("p") + '''
            <span style="flex: 1; min-width: 0"><span style="display: block; font-size: 14px; font-weight: 600">{{p.name}}</span><span style="display: block; font-size: 12px; color: #5B6470">{{p.sub}}</span></span>
            <span style="''' + CHIP + '''; background: {{p.bg}}; color: {{p.fg}}">{{p.state}}</span>
          </button>
        </sc-for>
      </section>
    </sc-if>

    <sc-if value="{{tAct}}" hint-placeholder-val="{{ false }}">
      <section style="''' + CARD + '''; display: flex; flex-direction: column; gap: 10px">
        <h2 style="''' + H2 + '''">ការងារត្រូវតាមដាន</h2>
        <sc-for list="{{acts}}" as="x" hint-placeholder-count="2">
          <div style="display: flex; flex-direction: column; gap: 2px; padding-top: 10px; border-top: 1px solid #EEF1F3"><strong style="font-size: 14px; line-height: 1.6">{{x.task}}</strong><span style="font-size: 12.5px; color: #5B6470">{{x.meta}}</span></div>
        </sc-for>
        <label style="''' + LABEL + '''">ការងារថ្មី<input type="text" placeholder="សរសេរការងារ" style="''' + INPUT + '''"></label>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px"><select aria-label="អ្នកទទួលខុសត្រូវ" style="''' + INPUT + '''"><option>អ្នកទទួលខុសត្រូវ</option></select><input type="text" aria-label="កាលកំណត់" placeholder="កាលកំណត់" style="''' + INPUT + '''"></div>
        <button type="button" style="''' + BTN2 + '''; min-height: 44px; font-size: 14px">+ បន្ថែម (ផ្ញើ Telegram)</button>
      </section>
    </sc-if>
    <sc-if value="{{sent}}" hint-placeholder-val="{{ false }}"><p role="status" style="margin: 0; padding: 12px; border-radius: 12px; background: #EAF3E5; color: #2F5E1D; font-size: 13.5px; line-height: 1.7; text-align: center">បានបិទកិច្ចប្រជុំម៉ោង 12:05 ហើយផ្ញើកំណត់ហេតុជូនអធិបតីអនុម័ត</p></sc-if>
'''

BOTTOM = '''<button type="button" style="''' + BTN2 + '''; flex: 1">រក្សាទុក</button><button type="button" onClick="{{close}}" style="''' + BTN + '''; flex: 2">{{closeLabel}}</button>'''

JS = SEG_JS + '''    const tabs = segOf('tab', [['notes', 'កំណត់ហេតុ'], ['att', 'វត្តមាន'], ['act', 'ការងារ']]);
    const raw = [
      { topic: 'បើកកិច្ចប្រជុំ និងសេចក្តីសម្រេចសប្តាហ៍មុន', meta: '10:30 · ១០ នាទី · នាយក', done: true, body: '', dec: '' },
      { topic: 'លទ្ធផលជំរឿនពាក់កណ្តាលឆ្នាំ', meta: '10:40 · ៣០ នាទី · សុខា', done: false, body: 'លោក សុខា បង្ហាញអត្រាគ្របដណ្តប់ ៩៦% និងខេត្តពីរដែលយឺតពេល។ សមាជិកស្នើឲ្យចុះពិនិត្យ។', dec: 'ចុះពិនិត្យនៅខេត្តទាំងពីរ មុន ២០ ធ្នូ។' },
      { topic: 'កែសម្រួលវិធីសាស្ត្រ CPI', meta: '11:10 · ២៥ នាទី · ម៉ាលីស', done: false, body: '', dec: '' },
      { topic: 'ថវិកាបន្ទប់ប្រជុំ ២០២៧', meta: '11:35 · ១៥ នាទី · ដារ៉ា · ពីកិច្ចប្រជុំមុន', done: false, body: '', dec: '' }
    ];
    const items = raw.map((a, i) => { const open = st.open === i;
      return { ...a, n: a.done ? '✓' : ['១', '២', '៣', '៤'][i], isOpen: open, aria: open ? 'true' : 'false', line: open ? '#BFC0EC' : '#E3E7EA',
        nbg: a.done ? '#3E7B27' : open ? accent : '#E9EDF0', nfg: a.done || open ? '#FFFFFF' : '#4B5563', open: () => this.setState({ open: open ? -1 : i }) }; });
    const S = { qr: ['#EAF3E5', '#2F5E1D', 'QR'], late: ['#FBEEE3', '#8F4510', 'យឺត'], hand: ['#E3F2FA', '#005A8C', 'ដោយដៃ'], no: ['#F5F7F8', '#4B5563', 'អវត្តមាន'] };
    const pr = st.present;
    const people = [
      { id: 'dg', name: 'នាយកវិទ្យាស្ថាន', sub: 'អធិបតី', k: 'qr' }, { id: 'vi', name: 'វិចិត្រ', sub: 'នាយករង', k: 'qr' },
      { id: 'so', name: 'សុខា', sub: 'អ្នកធ្វើបទបង្ហាញ', k: 'late' }, { id: 'ma', name: 'ម៉ាលីស (តំណាង)', sub: 'ជំនួស ពិសិដ្ឋ', k: 'qr' },
      { id: 'sa', name: 'សំណាង', sub: 'អ្នកចូលរួម', k: 'hand' }, { id: 'na', name: 'ណារី', sub: 'បដិសេធ · បេសកកម្ម', k: 'no' }
    ].map(p => { const on = p.k !== 'no' || !!pr[p.id]; const k = p.k === 'no' && pr[p.id] ? 'hand' : p.k;
      return { ...p, aria: on ? 'true' : 'false', box: on ? '#3E7B27' : '#FFFFFF', line: on ? '1.5px solid #3E7B27' : '1.5px solid #8A939E', bg: S[k][0], fg: S[k][1], state: S[k][2], toggle: () => this.setState({ present: { ...pr, [p.id]: !pr[p.id] } }) }; });
    const acts = [{ task: 'ចុះពិនិត្យជំរឿននៅខេត្តពីរ', meta: 'សុខា · ២០ ធ្នូ' }, { task: 'ប្រៀបធៀបទម្ងន់ CPI', meta: 'ម៉ាលីស · ១៥ ធ្នូ' }];
    const vals = { tabs, items, people, acts, tNotes: st.tab === 'notes', tAtt: st.tab === 'att', tAct: st.tab === 'act', sent: !!st.sent,
      close: () => this.setState({ sent: true }), closeLabel: st.sent ? 'បានផ្ញើជូនអធិបតី' : 'បិទប្រជុំ & ផ្ញើជូនអធិបតី' };
'''
print(screen("MeetingNotes.dc.html", "App Meeting Notes", BODY, JS, state="{ tab: 'notes', open: 1, present: {}, sent: false }", bottom=BOTTOM))
