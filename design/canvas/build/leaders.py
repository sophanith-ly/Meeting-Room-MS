from shell import page, CARD, BTN_PRIMARY, BTN_GHOST, CHIP

MAIN = '''    <header style="display: flex; flex-wrap: wrap; align-items: center; gap: 14px">
      <div style="flex: 1 1 320px; min-width: 0">
        <h1 style="margin: 0; font-size: 26px; font-weight: 700; line-height: 1.5">{{t.title}}</h1>
        <p style="margin: 0; font-size: 14.5px; color: #5B6470">{{t.sub}}</p>
      </div>
      <div role="group" aria-label="{{t.viewAs}}" style="display: flex; gap: 4px; padding: 4px; background: #E9EDF0; border-radius: 12px">
        <sc-for list="{{viewAs}}" as="o" hint-placeholder-count="2"><button type="button" aria-pressed="{{o.aria}}" onClick="{{o.pick}}" style="min-height: 38px; padding: 0 12px; border: 0; border-radius: 9px; background: {{o.bg}}; color: {{o.fg}}; font: inherit; font-size: 13.5px; font-weight: {{o.weight}}">{{o.label}}</button></sc-for>
      </div>
      <a href="Docs.dc.html" style="''' + BTN_GHOST + '''">{{t.pdf}}</a>
    </header>

    <section aria-labelledby="g-h" style="''' + CARD + '''; display: flex; flex-direction: column; gap: 10px; overflow-x: auto">
      <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 12px">
        <h2 id="g-h" style="margin: 0; font-size: 17px; font-weight: 700; flex: 1">{{t.week}}</h2>
        <sc-for list="{{legend}}" as="l" hint-placeholder-count="5"><span style="display: inline-flex; align-items: center; gap: 6px; font-size: 12.5px; color: #3B434D"><span style="width: 10px; height: 10px; border-radius: 3px; background: {{l.c}}"></span>{{l.label}}</span></sc-for>
      </div>
      <div style="display: grid; grid-template-columns: 220px repeat(5, minmax(150px, 1fr)); gap: 6px; min-width: 980px">
        <span></span>
        <sc-for list="{{days}}" as="d" hint-placeholder-count="5"><span style="padding: 8px 10px; border-radius: 10px; background: {{d.bg}}; color: {{d.fg}}; font-size: 13.5px; font-weight: 700; text-align: center">{{d.label}}</span></sc-for>
      </div>
      <sc-for list="{{rows}}" as="r" hint-placeholder-count="8">
        <div style="display: grid; grid-template-columns: 220px repeat(5, minmax(150px, 1fr)); gap: 6px; min-width: 980px">
          <div style="display: flex; align-items: center; gap: 10px; padding: 6px 0">
            <span style="width: 38px; height: 38px; border-radius: 50%; background: #EBEBFA; color: #14147A; font-size: 13px; font-weight: 700; display: flex; align-items: center; justify-content: center; flex: none">{{r.ini}}</span>
            <span style="min-width: 0"><span style="display: block; font-size: 14px; font-weight: 700; line-height: 1.5">{{r.name}}</span><span style="display: block; font-size: 12px; color: #5B6470; line-height: 1.5">{{r.rank}}</span>
              <sc-if value="{{r.acting}}" hint-placeholder-val="{{ false }}"><span style="''' + CHIP + '''; background: #FBEEE3; color: #8F4510; font-size: 11.5px; padding: 1px 8px">{{r.actNote}}</span></sc-if>
            </span>
          </div>
          <sc-for list="{{r.cells}}" as="c" hint-placeholder-count="5">
            <div style="min-height: 64px; border-radius: 10px; background: {{c.bg}}; border: 1px solid {{c.line}}; padding: 5px; display: flex; flex-direction: column; gap: 4px">
              <sc-for list="{{c.items}}" as="e" hint-placeholder-count="2"><span title="{{e.full}}" style="display: block; padding: 3px 7px; border-radius: 7px; background: {{e.bg}}; border-left: 3px solid {{e.c}}; font-size: 12px; line-height: 1.5; color: #14181F; overflow: hidden; white-space: nowrap; text-overflow: ellipsis"><strong>{{e.time}}</strong> {{e.title}}</span></sc-for>
              <sc-if value="{{c.free}}" hint-placeholder-val="{{ false }}"><span style="margin: auto; font-size: 12px; font-weight: 600; color: #2F5E1D">{{t.free}}</span></sc-if>
            </div>
          </sc-for>
        </div>
      </sc-for>
      <p style="margin: 4px 0 0; font-size: 12.5px; line-height: 1.7; color: #5B6470">{{privNote}}</p>
    </section>

    <section aria-labelledby="f-h" style="''' + CARD + '''; display: flex; flex-wrap: wrap; gap: 18px; align-items: flex-start">
      <div style="flex: 1 1 360px; min-width: 0; display: flex; flex-direction: column; gap: 8px">
        <h2 id="f-h" style="margin: 0; font-size: 17px; font-weight: 700">{{t.common}}</h2>
        <p style="margin: 0; font-size: 13px; color: #5B6470">{{t.commonSub}}</p>
        <div style="display: flex; flex-wrap: wrap; gap: 6px"><sc-for list="{{picks}}" as="p" hint-placeholder-count="4"><button type="button" aria-pressed="{{p.aria}}" onClick="{{p.toggle}}" style="min-height: 36px; padding: 0 12px; border-radius: 999px; border: 1px solid {{p.line}}; background: {{p.bg}}; color: {{p.fg}}; font: inherit; font-size: 13px; font-weight: 500">{{p.label}}</button></sc-for></div>
      </div>
      <div style="flex: 1 1 360px; min-width: 0; display: flex; flex-direction: column; gap: 8px">
        <sc-for list="{{slots}}" as="s" hint-placeholder-count="3">
          <div style="display: flex; align-items: center; gap: 12px; padding: 10px 14px; border-radius: 12px; background: #EAF3E5">
            <span style="flex: 1; font-size: 14px; font-weight: 600; color: #2F5E1D">{{s}}</span>
            <a href="Booking.dc.html" style="''' + BTN_PRIMARY + '''; min-height: 38px; padding: 0 14px; font-size: 13.5px">{{t.bookIt}}</a>
          </div>
        </sc-for>
      </div>
    </section>
'''

JS = r'''
    const en = st.lang === 'en';
    const t = en ? {
      title: 'Leaders\' calendar', sub: 'Who is busy or free this week, so you can plan meetings with leaders', viewAs: 'View as',
      pdf: 'Weekly leaders\' programme (PDF)', week: 'Week of 30 Nov – 4 Dec 2026', free: 'Free',
      common: 'Find a common free time', commonSub: 'Pick leaders to see when all of them are free (08:00–17:00, working days)', bookIt: 'Book this time'
    } : {
      title: 'ប្រតិទិនថ្នាក់ដឹកនាំ', sub: 'មើលថាថ្នាក់ដឹកនាំណារវល់ ឬទំនេរ ក្នុងសប្តាហ៍នេះ ដើម្បីរៀបចំកិច្ចប្រជុំ', viewAs: 'មើលជា',
      pdf: 'កម្មវិធីប្រចាំសប្តាហ៍ថ្នាក់ដឹកនាំ (PDF)', week: 'សប្តាហ៍ ៣០ វិច្ឆិកា – ៤ ធ្នូ ២០២៦', free: 'ទំនេរ',
      common: 'រកពេលទំនេររួម', commonSub: 'ជ្រើសថ្នាក់ដឹកនាំ ដើម្បីមើលពេលដែលគ្រប់គ្នាទំនេរ (08:00–17:00 ថ្ងៃធ្វើការ)', bookIt: 'កក់ពេលនេះ'
    };
    const priv = st.as === 'priv';
    const viewAs = [['staff', en ? 'Staff' : 'បុគ្គលិកទូទៅ'], ['priv', en ? 'Can view private' : 'មានសិទ្ធិមើលឯកជន']].map(([id, label]) => {
      const on = st.as === id; return { label, aria: on ? 'true' : 'false', bg: on ? '#FFFFFF' : 'transparent', fg: on ? '#14181F' : '#4B5563', weight: on ? 600 : 500, pick: () => this.setState({ as: id }) }; });
    const TY = { IN: ['#1A1A96', '#F3F3FC'], EX: ['#A65015', '#FDF5EF'], ON: ['#0077B6', '#EEF7FC'], SEC: ['#5B6470', '#F1F3F5'] };
    const legend = [['#1A1A96', en ? 'In-house' : 'ក្នុងស្ថាប័ន'], ['#A65015', en ? 'External / mission' : 'ខាងក្រៅ / បេសកកម្ម'], ['#0077B6', en ? 'Online' : 'អនឡាញ'], ['#5B6470', en ? 'Busy (private)' : 'រវល់ (ឯកជន)'], ['#B9D6AC', en ? 'Free' : 'ទំនេរ']].map(([c, label]) => ({ c, label }));
    const dl = en ? ['Mon 30 Nov', 'Tue 1 Dec', 'Wed 2 Dec', 'Thu 3 Dec', 'Fri 4 Dec'] : ['ច័ន្ទ ៣០ វិច្ឆិកា', 'អង្គារ ១ ធ្នូ', 'ពុធ ២ ធ្នូ', 'ព្រហ ៣ ធ្នូ', 'សុក្រ ៤ ធ្នូ'];
    const days = dl.map((label, i) => ({ label, bg: i === 3 ? '#EBEBFA' : '#F5F7F8', fg: i === 3 ? '#14147A' : '#3B434D' }));
    const AD = en ? 'All day' : 'ពេញថ្ងៃ';
    const E = (time, k, km, enT) => ({ time, k, title: en ? enT : km });
    const S = (time, km, enT) => ({ time, k: 'SEC', title: priv ? (en ? enT : km) : (en ? 'Busy' : 'រវល់') });
    const people = [
      { ini: 'ប្រ', name: en ? 'Chairman of the Board' : 'ប្រធានក្រុមប្រឹក្សាភិបាល', rank: en ? 'Board' : 'ក្រុមប្រឹក្សាភិបាល', week: [[E('09:00', 'IN', 'ប្រជុំក្រុមប្រឹក្សាភិបាល', 'Board meeting')], [], [S('14:00', 'ជួបរដ្ឋមន្ត្រី', 'Meeting the Minister')], [], [E('08:30', 'EX', 'ពិធីបើកវេទិកាជាតិ', 'National forum opening')]] },
      { ini: 'នា', name: en ? 'Director General' : 'នាយកវិទ្យាស្ថាន', rank: en ? 'Director General' : 'អគ្គនាយក', week: [[E('08:00', 'IN', 'ប្រជុំបុគ្គលិក', 'Staff meeting'), E('14:00', 'ON', 'ADB call', 'ADB call')], [E('09:00', 'EX', 'ក្រសួងផែនការ', 'Ministry of Planning')], [S('10:00', 'ពិភាក្សាបុគ្គលិក', 'Staffing discussion')], [E('10:30', 'IN', 'ប្រជុំប្រចាំសប្តាហ៍', 'Weekly meeting'), E('15:00', 'EX', 'បេសកកម្ម សៀមរាប', 'Mission, Siem Reap')], [E(AD, 'EX', 'បេសកកម្ម សៀមរាប', 'Mission, Siem Reap')]] },
      { ini: 'វិ', name: en ? 'Vichet' : 'វិចិត្រ', rank: en ? 'Deputy Director General' : 'នាយករង', acting: true, week: [[], [E('09:00', 'IN', 'ពិនិត្យ CPI', 'CPI review')], [], [E('10:30', 'IN', 'ប្រជុំប្រចាំសប្តាហ៍', 'Weekly meeting')], [E('09:00', 'IN', 'ជួប UNFPA', 'Meeting UNFPA')]] },
      { ini: 'សុ', name: en ? 'Sophea' : 'សុភា', rank: en ? 'Deputy Director General' : 'នាយករង', week: [[E('10:00', 'ON', 'World Bank', 'World Bank')], [], [E('08:30', 'IN', 'ក្រុមជំរឿន', 'Census team')], [E('10:30', 'IN', 'ប្រជុំប្រចាំសប្តាហ៍', 'Weekly meeting')], []] },
      { ini: 'សុ', name: en ? 'Sokha' : 'សុខា', rank: en ? 'Head, Demographic Statistics' : 'ប្រធាននាយកដ្ឋានស្ថិតិប្រជាសាស្ត្រ', week: [[], [E('14:00', 'IN', 'ក្រុមវិភាគ', 'Analysis team')], [], [E('10:30', 'IN', 'ប្រជុំប្រចាំសប្តាហ៍', 'Weekly meeting'), E('14:00', 'IN', 'ពិនិត្យជំរឿន', 'Census review')], []] },
      { ini: 'ពិ', name: en ? 'Piseth' : 'ពិសិដ្ឋ', rank: en ? 'Head, Economic Statistics' : 'ប្រធាននាយកដ្ឋានស្ថិតិសេដ្ឋកិច្ច', week: [[E('09:00', 'IN', 'វគ្គ CPI', 'CPI training')], [E('09:00', 'IN', 'វគ្គ CPI', 'CPI training')], [], [S('08:00', 'ណាត់ផ្ទាល់ខ្លួន', 'Personal appointment')], [E('09:00', 'IN', 'ប្រជុំ (មេគង្គ)', 'Meeting (Mekong)')]] },
      { ini: 'ណា', name: en ? 'Nary' : 'ណារី', rank: en ? 'Head, ICT' : 'ប្រធាននាយកដ្ឋានព័ត៌មានវិទ្យា', week: [[], [], [E('09:00', 'IN', 'ពិនិត្យប្រព័ន្ធ', 'System review')], [E(AD, 'EX', 'បេសកកម្ម សៀមរាប', 'Mission, Siem Reap')], [E(AD, 'EX', 'បេសកកម្ម សៀមរាប', 'Mission, Siem Reap')]] },
      { ini: 'ដា', name: en ? 'Head, Admin & Finance' : 'ប្រធាននាយកដ្ឋានរដ្ឋបាល', rank: en ? 'Administration & Finance' : 'រដ្ឋបាល និងហិរញ្ញវត្ថុ', week: [[E('08:00', 'IN', 'ក្រុមរដ្ឋបាល', 'Admin team')], [], [E('14:00', 'IN', 'ថវិកា ២០២៧', 'Budget 2027')], [E('10:30', 'IN', 'ប្រជុំប្រចាំសប្តាហ៍', 'Weekly meeting')], []] }
    ];
    const rows = people.map(p => ({ ...p, acting: !!p.acting, actNote: en ? 'Acting DG 3–4 Dec' : 'នាយកស្តីទី ៣–៤ ធ្នូ',
      cells: p.week.map(items => ({ free: items.length === 0, bg: items.length ? '#FFFFFF' : '#F7FBF5', line: items.length ? '#E3E7EA' : '#D8E9CF',
        items: items.map(e => ({ ...e, full: e.time + ' ' + e.title, c: TY[e.k][0], bg: TY[e.k][1] })) })) }));
    const privNote = priv
      ? (en ? 'You have "can view private" access: confidential entries show their topic. This access is granted by the leader or by the Admin.' : 'អ្នកមានសិទ្ធិ «មើលព័ត៌មានឯកជន»៖ ឃើញប្រធានបទនៃការកត់ត្រាសម្ងាត់។ សិទ្ធិនេះផ្តល់ដោយថ្នាក់ដឹកនាំផ្ទាល់ ឬ Admin។')
      : (en ? 'Confidential entries show only "Busy". People with "can view private" access see the topic.' : 'ការកត់ត្រាសម្ងាត់ បង្ហាញត្រឹម «រវល់»។ អ្នកមានសិទ្ធិ «មើលព័ត៌មានឯកជន» ទើបឃើញប្រធានបទ។');
    const pk = st.pick;
    const picks = [['dg', en ? 'Director General' : 'នាយកវិទ្យាស្ថាន'], ['vi', en ? 'Vichet' : 'វិចិត្រ'], ['so', en ? 'Sokha' : 'សុខា'], ['pi', en ? 'Piseth' : 'ពិសិដ្ឋ']].map(([id, label]) => {
      const on = !!pk[id]; return { label, aria: on ? 'true' : 'false', bg: on ? '#EBEBFA' : '#FFFFFF', fg: on ? '#14147A' : '#3B434D', line: on ? '#BFC0EC' : '#E3E7EA', toggle: () => this.setState({ pick: { ...pk, [id]: !on } }) }; });
    const slots = en ? ['Tue 1 Dec · 14:00–17:00', 'Wed 2 Dec · 14:00–17:00', 'Mon 7 Dec · 08:00–11:00'] : ['អង្គារ ១ ធ្នូ · 14:00–17:00', 'ពុធ ២ ធ្នូ · 14:00–17:00', 'ច័ន្ទ ៧ ធ្នូ · 08:00–11:00'];
    const vals = { t, viewAs, legend, days, rows, privNote, picks, slots };
'''

print(page("Leaders.dc.html", "Web Leaders Calendar", MAIN, JS, state="{ as: 'staff', pick: { dg: true, vi: true, so: true } }", height=1100))
