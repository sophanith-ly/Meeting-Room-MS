from mshell import screen, CARD, CHIP, H2, INPUT, LABEL, seg, SEG_JS

BODY = '''    <h1 style="margin: 0; font-size: 22px; font-weight: 700; line-height: 1.5">កក់បន្ទប់</h1>
    ''' + seg("formats", 4) + '''
    <p style="margin: -8px 0 0; font-size: 12.5px; color: #5B6470">{{formatNote}}</p>

    <div style="display: flex; gap: 8px; overflow-x: auto; margin: 0 -20px; padding: 0 20px 2px">
      <sc-for list="{{dates}}" as="d" hint-placeholder-count="5"><button type="button" aria-pressed="{{d.aria}}" onClick="{{d.pick}}" style="flex: none; min-width: 64px; min-height: 58px; border-radius: 14px; border: 1px solid {{d.line}}; background: {{d.bg}}; color: {{d.fg}}; font: inherit; display: flex; flex-direction: column; align-items: center; justify-content: center; line-height: 1.4"><span style="font-size: 12px">{{d.w}}</span><span style="font-size: 17px; font-weight: 700">{{d.n}}</span></button></sc-for>
    </div>
    <div style="display: grid; grid-template-columns: 1fr 1fr 96px; gap: 8px">
      <label style="''' + LABEL + '''">ចាប់ផ្តើម<input type="text" value="15:00" style="''' + INPUT + '''"></label>
      <label style="''' + LABEL + '''">បញ្ចប់<input type="text" value="16:30" style="''' + INPUT + '''"></label>
      <label style="''' + LABEL + '''">ចំនួន<input type="number" value="16" style="''' + INPUT + '''"></label>
    </div>
    <div style="display: flex; flex-wrap: wrap; gap: 6px"><sc-for list="{{equip}}" as="e" hint-placeholder-count="4"><button type="button" aria-pressed="{{e.aria}}" onClick="{{e.toggle}}" style="min-height: 36px; padding: 0 12px; border-radius: 999px; border: 1px solid {{e.line}}; background: {{e.bg}}; color: {{e.fg}}; font: inherit; font-size: 13px; font-weight: 500">{{e.label}}</button></sc-for></div>

    <div style="display: flex; justify-content: space-between; align-items: baseline"><h2 style="''' + H2 + '''">បន្ទប់ណែនាំ</h2><span style="font-size: 12px; color: #5B6470">ជ្រើសតាមទំហំ និងឧបករណ៍</span></div>
    <sc-for list="{{rooms}}" as="r" hint-placeholder-count="5">
      <article style="''' + CARD + '''; display: flex; flex-direction: column; gap: 8px; border-color: {{r.line}}; opacity: {{r.op}}">
        <div style="display: flex; align-items: center; gap: 8px">
          <span style="flex: 1; min-width: 0"><span style="display: block; font-size: 16px; font-weight: 700">{{r.name}}</span><span style="display: block; font-size: 12.5px; color: #5B6470">{{r.info}}</span></span>
          <span style="''' + CHIP + '''; background: {{r.bg}}; color: {{r.fg}}">{{r.tag}}</span>
        </div>
        <div aria-hidden="true" style="position: relative; height: 12px; border-radius: 6px; background: #EAF3E5">
          <sc-for list="{{r.busy}}" as="b" hint-placeholder-count="2"><span style="position: absolute; top: 0; bottom: 0; left: {{b.l}}; width: {{b.w}}; border-radius: 6px; background: {{b.c}}"></span></sc-for>
          <span style="position: absolute; top: -3px; bottom: -3px; left: 72.7%; width: 13.6%; border-radius: 6px; border: 2px solid {{accent}}; box-sizing: border-box"></span>
        </div>
        <div style="display: flex; justify-content: space-between; font-size: 11px; color: #8A939E"><span>07:00</span><span>12:00</span><span>18:00</span></div>
        <sc-if value="{{r.canBook}}" hint-placeholder-val="{{ true }}"><a href="BookForm.dc.html" style="min-height: 44px; border-radius: 12px; background: {{r.btnBg}}; color: {{r.btnFg}}; border: 1px solid {{r.btnLine}}; text-decoration: none; font-size: 14.5px; font-weight: 600; display: flex; align-items: center; justify-content: center">{{r.btn}}</a></sc-if>
        <sc-if value="{{r.hasNote}}" hint-placeholder-val="{{ false }}"><p style="margin: 0; font-size: 12.5px; line-height: 1.7; color: #5C2D0B; background: #FBEEE3; padding: 8px 10px; border-radius: 10px">{{r.note}}</p></sc-if>
      </article>
    </sc-for>
'''

JS = SEG_JS + '''    const formats = segOf('format', [['room', 'ផ្ទាល់'], ['online', 'អនឡាញ'], ['hybrid', 'ចម្រុះ'], ['out', 'ក្រៅ NIS']]);
    const formatNote = st.format === 'online' || st.format === 'out' ? 'មិនត្រូវការបន្ទប់ និងមិនត្រូវការការអនុម័ត។' : 'ការកក់បន្ទប់ត្រូវការ Admin អនុម័ត (លើកលែងប្រធាន និងនាយក)។';
    const dates = [['ព្រហ', '៣'], ['សុក្រ', '៤'], ['ច័ន្ទ', '៧'], ['អង្គារ', '៨'], ['ពុធ', '៩']].map(([w, n], i) => { const on = st.day === i;
      return { w, n, aria: on ? 'true' : 'false', bg: on ? accent : '#FFFFFF', fg: on ? '#FFFFFF' : '#14181F', line: on ? accent : '#E3E7EA', pick: () => this.setState({ day: i }) }; });
    const eq = st.equip;
    const equip = [['screen', 'អេក្រង់'], ['mic', 'មីក្រូ'], ['vc', 'Video conference'], ['board', 'ក្តារខៀន']].map(([id, label]) => { const on = !!eq[id];
      return { label, aria: on ? 'true' : 'false', bg: on ? '#EBEBFA' : '#FFFFFF', fg: on ? '#14147A' : '#3B434D', line: on ? '#BFC0EC' : '#E3E7EA', toggle: () => this.setState({ equip: { ...eq, [id]: !on } }) }; });
    const P = (a, b, c) => ({ l: ((a - 7) / 11 * 100).toFixed(1) + '%', w: ((b - a) / 11 * 100).toFixed(1) + '%', c: c || '#E7B48C' });
    const K = { best: ['#EAF3E5', '#2F5E1D', 'សមបំផុត'], free: ['#EAF3E5', '#2F5E1D', 'ទំនេរ'], busy: ['#FBEEE3', '#8F4510', 'ជាប់ម៉ោងនេះ'], small: ['#EEF1F3', '#4B5563', 'តូចពេក'], block: ['#EEF1F3', '#4B5563', 'Admin បិទ'] };
    const rooms = [
      { name: 'អង្គរ', info: 'ជាន់ ៣ · ២០ កៅអី · អេក្រង់ មីក្រូ', k: 'best', busy: [P(8, 9.5)], btn: 'ជ្រើសបន្ទប់នេះ' },
      { name: 'បាយ័ន', info: 'ជាន់ ២ · ២៤ កៅអី · Video conference', k: 'busy', busy: [P(9, 11.5), P(14, 16)], btn: 'ស្នើយកបន្ទប់', note: 'កក់ដោយប្រធាននាយកដ្ឋានស្ថិតិប្រជាសាស្ត្រ។ បើអ្នកមានឋានៈខ្ពស់ជាង អាចស្នើយក ហើយ Admin បញ្ជាក់ជាមុន។' },
      { name: 'មេគង្គ', info: 'ជាន់ ១ · ៤០ កៅអី · ធំពេកសម្រាប់ ១៦ នាក់', k: 'free', busy: [P(10.5, 12), P(13.5, 15, '#CDD3D8')], btn: 'ជ្រើសបន្ទប់នេះ' },
      { name: 'ព្រះវិហារ', info: 'ជាន់ ៣ · ៨ កៅអី', k: 'small', busy: [P(8, 9), P(15.5, 17)] },
      { name: 'តាព្រហ្ម', info: 'ជាន់ ២ · ១៤ កៅអី', k: 'block', busy: [P(7, 18, '#CDD3D8')], note: 'ជួសជុលម៉ាស៊ីនត្រជាក់ ដល់ ៤ ធ្នូ' }
    ].map(r => ({ ...r, bg: K[r.k][0], fg: K[r.k][1], tag: K[r.k][2], canBook: !!r.btn, btn: r.btn || '', note: r.note || '', hasNote: !!r.note,
      line: r.k === 'best' ? '#BFC0EC' : '#E3E7EA', op: r.k === 'small' || r.k === 'block' ? '0.7' : '1',
      btnBg: r.k === 'busy' ? '#FFFFFF' : (r.k === 'best' ? accent : '#FFFFFF'), btnFg: r.k === 'best' ? '#FFFFFF' : '#14181F', btnLine: r.k === 'best' ? accent : '#CDD3D8' }));
    const vals = { formats, formatNote, dates, equip, rooms };
'''
print(screen("FindRoom.dc.html", "App Find Room", BODY, JS, state="{ format: 'room', day: 0, equip: { screen: true, mic: true } }", tab="FindRoom.dc.html"))
