from mshell import screen, CARD, CHIP, H2, check

BODY = '''    <header style="display: flex; align-items: center; gap: 10px">
      <h1 style="margin: 0; font-size: 22px; font-weight: 700; line-height: 1.5; flex: 1">កាលវិភាគរបស់ខ្ញុំ</h1>
      <a href="LogMeeting.dc.html" style="min-height: 44px; padding: 0 14px; border-radius: 12px; background: {{accent}}; color: #FFFFFF; text-decoration: none; font-size: 14px; font-weight: 600; display: flex; align-items: center; gap: 6px"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"></path></svg>កត់ត្រា</a>
    </header>
    <div style="display: flex; gap: 8px; overflow-x: auto; margin: 0 -20px; padding: 0 20px 2px">
      <sc-for list="{{filters}}" as="f" hint-placeholder-count="5"><button type="button" aria-pressed="{{f.aria}}" onClick="{{f.pick}}" style="flex: none; min-height: 38px; padding: 0 12px; border-radius: 999px; border: 1px solid {{f.line}}; background: {{f.bg}}; color: {{f.fg}}; font: inherit; font-size: 13px; font-weight: 600; display: inline-flex; align-items: center; gap: 6px"><span style="width: 8px; height: 8px; border-radius: 50%; background: {{f.dot}}"></span>{{f.label}}</button></sc-for>
    </div>

    <sc-for list="{{days}}" as="d" hint-placeholder-count="3">
      <section style="display: flex; flex-direction: column; gap: 8px">
        <h2 style="margin: 0; font-size: 14px; font-weight: 700; color: {{d.color}}">{{d.label}}</h2>
        <sc-for list="{{d.items}}" as="e" hint-placeholder-count="2">
          <a href="{{e.href}}" style="''' + CARD + '''; padding: 12px 14px; text-decoration: none; color: #14181F; display: flex; gap: 12px">
            <span style="width: 4px; flex: none; border-radius: 4px; background: {{e.c}}"></span>
            <span style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px">
              <span style="font-size: 12.5px; font-weight: 700; color: #3B434D">{{e.time}}</span>
              <span style="font-size: 14.5px; font-weight: 600; line-height: 1.55">{{e.title}}</span>
              <span style="font-size: 12.5px; color: #5B6470">{{e.place}}</span>
              <span style="display: flex; flex-wrap: wrap; gap: 5px; margin-top: 2px">
                <span style="''' + CHIP + '''; background: {{e.soft}}; color: {{e.ink}}">{{e.type}}</span>
                <span style="''' + CHIP + '''; background: #F5F7F8; color: #4B5563">{{e.privacy}}</span>
                <sc-if value="{{e.todo}}" hint-placeholder-val="{{ false }}"><span style="''' + CHIP + '''; background: #FBEEE3; color: #8F4510">ត្រូវបញ្ចូលសង្ខេប</span></sc-if>
              </span>
            </span>
          </a>
        </sc-for>
      </section>
    </sc-for>

    <section style="''' + CARD + '''; display: flex; flex-direction: column; gap: 4px">
      <h2 style="''' + H2 + '''">ការងារត្រូវតាមដាន</h2>
      <sc-for list="{{acts}}" as="a" hint-placeholder-count="3">
        <button type="button" onClick="{{a.toggle}}" aria-pressed="{{a.aria}}" style="display: flex; gap: 10px; align-items: flex-start; padding: 10px 0; border: 0; border-top: 1px solid #EEF1F3; background: transparent; font: inherit; text-align: left; color: #14181F">
          ''' + check("a") + '''
          <span style="flex: 1; min-width: 0"><span style="display: block; font-size: 14px; font-weight: 500; line-height: 1.55; text-decoration: {{a.strike}}">{{a.task}}</span><span style="display: block; font-size: 12px; color: #5B6470">{{a.from}}</span></span>
          <span style="''' + CHIP + '''; background: {{a.bg}}; color: {{a.fg}}">{{a.due}}</span>
        </button>
      </sc-for>
    </section>
    <p style="margin: 0; font-size: 12.5px; line-height: 1.7; color: #5B6470; text-align: center">សារសង្ខេបប្រចាំថ្ងៃ ម៉ោង ០៦:០០ តាម Telegram</p>
'''

JS = '''    const TY = { IN: ['#1A1A96', '#EBEBFA', '#14147A', 'ក្នុងស្ថាប័ន'], EX: ['#A65015', '#FBEEE3', '#8F4510', 'ខាងក្រៅ'], ON: ['#0077B6', '#E3F2FA', '#005A8C', 'អនឡាញ'], PB: ['#5B6470', '#EEF1F3', '#3B434D', 'រវល់ផ្ទាល់ខ្លួន'] };
    const filters = [['all', 'ទាំងអស់', '#8A939E'], ['IN', TY.IN[3], TY.IN[0]], ['EX', TY.EX[3], TY.EX[0]], ['ON', TY.ON[3], TY.ON[0]], ['PB', TY.PB[3], TY.PB[0]]].map(([id, label, dot]) => { const on = st.filter === id;
      return { label, dot, aria: on ? 'true' : 'false', bg: on ? '#EBEBFA' : '#FFFFFF', fg: on ? '#14147A' : '#3B434D', line: on ? '#BFC0EC' : '#E3E7EA', pick: () => this.setState({ filter: id }) }; });
    const PV = { pub: 'ផ្ទៃក្នុង', dept: 'នាយកដ្ឋាន', sec: 'សម្ងាត់' };
    const raw = [
      { label: 'ថ្ងៃនេះ · ព្រហស្បតិ៍ ៣ ធ្នូ', today: true, items: [
        { time: '10:30–12:00', k: 'IN', title: 'ប្រជុំប្រចាំសប្តាហ៍ថ្នាក់ដឹកនាំ', place: 'បន្ទប់មេគង្គ · អ្នកកត់ត្រា', pv: 'pub', href: 'Invitation.dc.html' },
        { time: '14:00–16:00', k: 'EX', title: 'សិក្ខាសាលា ក្រសួងផែនការ', place: 'ក្រសួងផែនការ សាល B · កត់ត្រាដោយ ចាន់ធី', pv: 'pub', todo: true, href: 'LogMeeting.dc.html' },
        { time: '16:30–17:15', k: 'ON', title: 'ប្រជុំអនឡាញជាមួយធនាគារពិភពលោក', place: 'Zoom', pv: 'sec', href: 'Invitation.dc.html' } ] },
      { label: 'សុក្រ ៤ ធ្នូ', items: [
        { time: '08:00–09:00', k: 'PB', title: 'ណាត់ជួបពេទ្យ', place: 'អ្នកដទៃឃើញត្រឹម «រវល់»', pv: 'sec', href: 'LogMeeting.dc.html' },
        { time: '09:00–11:00', k: 'IN', title: 'កិច្ចប្រជុំនាយករងជាមួយ UNFPA', place: 'បន្ទប់មេគង្គ · ត្រូវឆ្លើយតប', pv: 'pub', href: 'Invitation.dc.html' } ] },
      { label: 'ច័ន្ទ ៧ ធ្នូ', items: [
        { time: '08:30–10:00', k: 'IN', title: 'ប្រជុំក្រុមរដ្ឋបាល', place: 'បន្ទប់តាព្រហ្ម · រង់ចាំអនុម័ត', pv: 'dept', href: 'Invitation.dc.html' } ] }
    ];
    const days = raw.map(d => ({ label: d.label, color: d.today ? accent : '#5B6470',
      items: d.items.filter(e => st.filter === 'all' || st.filter === e.k).map(e => ({ ...e, todo: !!e.todo, c: TY[e.k][0], soft: TY[e.k][1], ink: TY[e.k][2], type: TY[e.k][3], privacy: PV[e.pv] })) }));
    const dn = st.done;
    const acts = [
      { id: 'a', task: 'ផ្ញើថវិកាបន្ទប់ ២០២៧ ជូននាយក', from: 'ប្រជុំប្រចាំសប្តាហ៍ ២៦ វិច្ឆិកា', due: 'ហួសកំណត់', bg: '#FDE8E8', fg: '#A3121A' },
      { id: 'b', task: 'កក់មេគង្គ សម្រាប់ពិធីបិទឆ្នាំ', from: 'ក្រុមរដ្ឋបាល ១ ធ្នូ', due: 'ថ្ងៃនេះ', bg: '#FBEEE3', fg: '#8F4510' },
      { id: 'c', task: 'ធ្វើបច្ចុប្បន្នភាពបញ្ជីបុគ្គលិក', from: 'ប្រជុំព័ត៌មានវិទ្យា ២ ធ្នូ', due: '៧ ធ្នូ', bg: '#F5F7F8', fg: '#4B5563' }
    ].map(a => { const on = !!dn[a.id]; return { ...a, aria: on ? 'true' : 'false', box: on ? '#3E7B27' : '#FFFFFF', line: on ? '1.5px solid #3E7B27' : '1.5px solid #8A939E', strike: on ? 'line-through' : 'none', toggle: () => this.setState({ done: { ...dn, [a.id]: !on } }) }; });
    const vals = { filters, days, acts };
'''
print(screen("Schedule.dc.html", "App My Schedule", BODY, JS, state="{ filter: 'all', done: {} }", tab="Schedule.dc.html"))
