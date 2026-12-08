from shell import page, CARD, BTN_GHOST, CHIP

MAIN = '''    <header style="display: flex; flex-wrap: wrap; align-items: center; gap: 14px">
      <div style="flex: 1 1 320px; min-width: 0">
        <h1 style="margin: 0; font-size: 26px; font-weight: 700; line-height: 1.5">{{t.title}}</h1>
        <p style="margin: 0; font-size: 14.5px; color: #5B6470">{{t.sub}}</p>
      </div>
      <select aria-label="{{t.period}}" style="min-height: 44px; padding: 0 12px; border: 1px solid #CDD3D8; border-radius: 10px; font: inherit; font-size: 14px; background: #FFFFFF"><option>{{t.month}}</option></select>
      <button type="button" style="''' + BTN_GHOST + '''">Excel</button>
    </header>
    <div role="note" style="display: flex; gap: 12px; align-items: center; padding: 14px 18px; border-radius: 14px; background: #EBEBFA; color: #14147A; font-size: 14px; line-height: 1.7">
      <span style="''' + CHIP + '''; background: #FFFFFF; color: #14147A; flex: none">{{t.phase}}</span><span>{{t.phaseNote}}</span>
    </div>

    <section style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 14px">
      <sc-for list="{{kpis}}" as="k" hint-placeholder-count="4">
        <div style="''' + CARD + '''; padding: 16px 18px; display: flex; flex-direction: column; gap: 4px">
          <span style="font-size: 13.5px; color: #5B6470">{{k.label}}</span>
          <span style="font-size: 30px; font-weight: 700; line-height: 1.3">{{k.v}}</span>
          <span style="font-size: 12.5px; font-weight: 600; color: {{k.c}}">{{k.note}}</span>
        </div>
      </sc-for>
    </section>

    <div style="display: flex; flex-wrap: wrap; gap: 20px; align-items: flex-start">
      <section style="flex: 1 1 460px; min-width: 0; ''' + CARD + '''; display: flex; flex-direction: column; gap: 12px">
        <h2 style="margin: 0; font-size: 17px; font-weight: 700">{{t.use}}</h2>
        <sc-for list="{{use}}" as="u" hint-placeholder-count="5">
          <div style="display: grid; grid-template-columns: 110px 1fr 48px; gap: 12px; align-items: center; font-size: 13.5px">
            <span style="font-weight: 600">{{u.name}}</span>
            <span style="height: 14px; border-radius: 4px; background: #EEF1F3; overflow: hidden"><span style="display: block; height: 100%; width: {{u.w}}; background: {{accent}}; border-radius: 4px"></span></span>
            <span style="text-align: right; font-weight: 600">{{u.p}}</span>
          </div>
        </sc-for>
      </section>
      <section style="flex: 1 1 460px; min-width: 0; ''' + CARD + '''; display: flex; flex-direction: column; gap: 12px">
        <h2 style="margin: 0; font-size: 17px; font-weight: 700">{{t.byDept}}</h2>
        <sc-for list="{{dept}}" as="d" hint-placeholder-count="5">
          <div style="display: grid; grid-template-columns: 170px 1fr 40px; gap: 12px; align-items: center; font-size: 13.5px">
            <span style="font-weight: 600">{{d.name}}</span>
            <span style="height: 14px; border-radius: 4px; background: #EEF1F3; overflow: hidden"><span style="display: block; height: 100%; width: {{d.w}}; background: #0077B6; border-radius: 4px"></span></span>
            <span style="text-align: right; font-weight: 600">{{d.n}}</span>
          </div>
        </sc-for>
      </section>
    </div>

    <section style="''' + CARD + '''; display: flex; flex-direction: column; gap: 8px">
      <h2 style="margin: 0; font-size: 17px; font-weight: 700">{{t.noShow}}</h2>
      <p style="margin: 0; font-size: 13px; line-height: 1.7; color: #5B6470">{{t.noShowNote}}</p>
      <div style="display: grid; grid-template-columns: 1.6fr 1.4fr 0.8fr 1.4fr 1fr; gap: 10px; font-size: 12.5px; font-weight: 600; color: #5B6470; padding: 4px 0"><span>{{t.nsWho}}</span><span>{{t.nsDept}}</span><span>{{t.nsCount}}</span><span>{{t.nsState}}</span><span></span></div>
      <sc-for list="{{noShows}}" as="n" hint-placeholder-count="4">
        <div style="display: grid; grid-template-columns: 1.6fr 1.4fr 0.8fr 1.4fr 1fr; gap: 10px; align-items: center; padding: 8px 0; border-top: 1px solid #EEF1F3; font-size: 13.5px">
          <span style="font-weight: 600">{{n.name}}</span><span>{{n.dept}}</span><span style="font-weight: 700; color: {{n.c}}">{{n.count}}</span>
          <span style="''' + CHIP + '''; justify-self: start; background: {{n.bg}}; color: {{n.fg}}">{{n.state}}</span>
          <sc-if value="{{n.canLift}}" hint-placeholder-val="{{ false }}"><button type="button" onClick="{{n.lift}}" style="''' + BTN_GHOST + '''; min-height: 38px; padding: 0 12px; font-size: 13px">{{t.lift}}</button></sc-if>
        </div>
      </sc-for>
    </section>

    <section style="''' + CARD + '''; display: flex; flex-direction: column; gap: 8px">
      <h2 style="margin: 0; font-size: 17px; font-weight: 700">{{t.later}}</h2>
      <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 10px">
        <sc-for list="{{later}}" as="l" hint-placeholder-count="6"><div style="padding: 12px 14px; border: 1px dashed #CDD3D8; border-radius: 12px; font-size: 13.5px; line-height: 1.7"><strong style="display: block">{{l.k}}</strong><span style="color: #5B6470">{{l.v}}</span></div></sc-for>
      </div>
    </section>
'''

JS = r'''
    const en = st.lang === 'en';
    const t = en ? {
      title: 'Reports', sub: 'How rooms are used and how meetings go', period: 'Period', month: 'November 2026',
      phase: 'Phase 2', phaseNote: 'Reports come in Phase 2. This page shows the planned content so it can be agreed now.',
      use: 'Room use (working hours)', byDept: 'Meetings by department', later: 'Also planned for Phase 2',
      noShow: 'No-shows (last 30 days)', noShowNote: 'A no-show is a booking where nobody checked in within 15 minutes. After 3 in 30 days, that person\'s bookings need approval for 30 days. They are told by Telegram after the 2nd.', nsWho: 'Booked by', nsDept: 'Department', nsCount: 'No-shows', nsState: 'Status', lift: 'Lift limit'
    } : {
      title: 'របាយការណ៍', sub: 'ការប្រើប្រាស់បន្ទប់ និងដំណើរការកិច្ចប្រជុំ', period: 'រយៈពេល', month: 'វិច្ឆិកា ២០២៦',
      phase: 'ដំណាក់កាលទី ២', phaseNote: 'របាយការណ៍នឹងមកក្នុងដំណាក់កាលទី២។ ទំព័រនេះបង្ហាញខ្លឹមសារដែលគ្រោងទុក ដើម្បីឯកភាពឥឡូវ។',
      use: 'អត្រាប្រើប្រាស់បន្ទប់ (ម៉ោងធ្វើការ)', byDept: 'ចំនួនកិច្ចប្រជុំតាមនាយកដ្ឋាន', later: 'មុខងារផ្សេងក្នុងដំណាក់កាលទី២',
      noShow: 'ការកក់ហើយមិនមក (៣០ ថ្ងៃចុងក្រោយ)', noShowNote: 'ការកក់ហើយមិនមក គឺគ្មាននរណាចុះវត្តមានក្នុង ១៥ នាទី។ បើ ៣ ដងក្នុង ៣០ ថ្ងៃ ការកក់របស់អ្នកនោះត្រូវការអនុម័តរយៈពេល ៣០ ថ្ងៃ។ អ្នកនោះទទួលការព្រមានតាម Telegram ក្រោយលើកទី២។', nsWho: 'អ្នកកក់', nsDept: 'នាយកដ្ឋាន', nsCount: 'ចំនួនដង', nsState: 'ស្ថានភាព', lift: 'លុបកំហិត'
    };
    const kpis = [
      { label: en ? 'Meetings' : 'កិច្ចប្រជុំ', v: '១២៤', note: en ? '+12% on October' : '+១២% ធៀបតុលា', c: '#2F5E1D' },
      { label: en ? 'On-time attendance' : 'វត្តមានទាន់ពេល', v: '៨៧%', note: en ? 'Late more than 10 min: 9%' : 'យឺតលើស ១០ នាទី៖ ៩%', c: '#8F4510' },
      { label: en ? 'Minutes approved in 3 days' : 'កំណត់ហេតុអនុម័តក្នុង ៣ ថ្ងៃ', v: '៧៨%', note: en ? 'Average 2.1 days' : 'មធ្យម ២.១ ថ្ងៃ', c: '#005A8C' },
      { label: en ? 'Follow-up tasks done on time' : 'ការងារតាមដានរួចទាន់ពេល', v: '៦៤%', note: en ? '18 overdue' : 'ហួសកំណត់ ១៨', c: '#A3121A' }
    ];
    const use = [[en ? 'Mekong' : 'មេគង្គ', 72], [en ? 'Bayon' : 'បាយ័ន', 65], [en ? 'Angkor' : 'អង្គរ', 58], [en ? 'Preah Vihear' : 'ព្រះវិហារ', 41], [en ? 'Ta Prohm' : 'តាព្រហ្ម', 22]].map(([name, p]) => ({ name, w: p + '%', p: p + '%' }));
    const dept = [[en ? 'Economic Statistics' : 'ស្ថិតិសេដ្ឋកិច្ច', 34], [en ? 'Demographic Statistics' : 'ស្ថិតិប្រជាសាស្ត្រ', 29], [en ? 'Admin & Finance' : 'រដ្ឋបាល និងហិរញ្ញវត្ថុ', 26], [en ? 'ICT' : 'ព័ត៌មានវិទ្យា', 19], [en ? 'Directorate' : 'ថ្នាក់ដឹកនាំ', 16]].map(([name, n]) => ({ name, n, w: Math.round(n / 34 * 100) + '%' }));
    const later = en ? [
      { k: 'Decision register', v: 'All decisions from approved minutes, searchable' }, { k: 'Signature on tablet', v: 'Attendees sign on a tablet at the door' },
      { k: 'Google / Outlook calendar', v: 'Meetings appear in personal calendars' }, { k: 'Follow-up dashboard', v: 'Overdue tasks by department and owner' },
      { k: 'Auto-release of rooms', v: 'Free a room if nobody checks in after 15 min' }, { k: 'Waitlist and door screen', v: 'Join a queue for a busy room; screen at each room door' }
    ] : [
      { k: 'បញ្ជីសេចក្តីសម្រេច', v: 'សេចក្តីសម្រេចទាំងអស់ពីកំណត់ហេតុដែលបានអនុម័ត អាចស្វែងរកបាន' }, { k: 'ហត្ថលេខាលើ Tablet', v: 'អ្នកចូលរួមចុះហត្ថលេខាលើ Tablet នៅមាត់ទ្វារ' },
      { k: 'ភ្ជាប់ Google / Outlook Calendar', v: 'កិច្ចប្រជុំបង្ហាញក្នុងប្រតិទិនផ្ទាល់ខ្លួន' }, { k: 'ផ្ទាំងតាមដានការងារ', v: 'ការងារហួសកំណត់ តាមនាយកដ្ឋាន និងអ្នកទទួលខុសត្រូវ' },
      { k: 'ដោះលែងបន្ទប់ស្វ័យប្រវត្តិ', v: 'បើគ្មាននរណាចុះវត្តមានក្រោយ ១៥ នាទី បន្ទប់ត្រូវដោះលែង' }, { k: 'បញ្ជីរង់ចាំ និងអេក្រង់មាត់ទ្វារ', v: 'ចុះឈ្មោះរង់ចាំបន្ទប់ដែលជាប់ អេក្រង់នៅមាត់ទ្វារបន្ទប់' }
    ];
    const NS = { lim: ['#FDE8E8', '#A3121A', en ? 'Needs approval until 4 Jan' : 'ត្រូវអនុម័ត ដល់ ៤ មករា'], warn: ['#FBEEE3', '#8F4510', en ? 'Warned' : 'បានព្រមាន'], ok: ['#EEF1F3', '#4B5563', en ? 'No limit' : 'គ្មានកំហិត'], lifted: ['#EAF3E5', '#2F5E1D', en ? 'Limit lifted by Admin' : 'Admin បានលុបកំហិត'] };
    const lifted = st.lifted || {};
    const noShows = [
      { id: 'a', name: en ? 'Piseth' : 'ពិសិដ្ឋ', dept: en ? 'Economic Statistics' : 'ស្ថិតិសេដ្ឋកិច្ច', count: en ? '3' : '៣', k: 'lim' },
      { id: 'b', name: en ? 'Sreymom' : 'ស្រីមុំ', dept: en ? 'ICT' : 'ព័ត៌មានវិទ្យា', count: en ? '2' : '២', k: 'warn' },
      { id: 'c', name: en ? 'Kosal' : 'កុសល', dept: en ? 'Demographic Statistics' : 'ស្ថិតិប្រជាសាស្ត្រ', count: en ? '1' : '១', k: 'ok' }
    ].map(n => { const k = lifted[n.id] ? 'lifted' : n.k;
      return { ...n, bg: NS[k][0], fg: NS[k][1], state: NS[k][2], c: n.k === 'lim' ? '#A3121A' : '#14181F', canLift: k === 'lim', lift: () => this.setState({ lifted: { ...lifted, [n.id]: true } }) }; });
    const vals = { t, kpis, use, dept, later, noShows };
'''

print(page("Reports.dc.html", "Web Reports", MAIN, JS, height=1000))
