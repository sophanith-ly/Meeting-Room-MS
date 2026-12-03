from mshell import screen, CARD, seg, SEG_JS

BODY = '''    <header style="display: flex; align-items: center; gap: 10px">
      <h1 style="margin: 0; font-size: 22px; font-weight: 700; line-height: 1.5; flex: 1">ការជូនដំណឹង</h1>
      <button type="button" onClick="{{readAll}}" style="min-height: 40px; padding: 0 4px; border: 0; background: transparent; font: inherit; font-size: 13.5px; font-weight: 600; color: #1A1A96">សម្គាល់ថាបានអាន</button>
    </header>
    ''' + seg("filters", 2) + '''
    <p style="margin: -6px 0 0; font-size: 12.5px; color: #5B6470">សារទាំងនេះក៏ផ្ញើតាម Telegram ដែរ។</p>
    <sc-for list="{{groups}}" as="g" hint-placeholder-count="2">
      <section style="display: flex; flex-direction: column; gap: 8px">
        <h2 style="margin: 0; font-size: 13.5px; font-weight: 700; color: #5B6470">{{g.label}}</h2>
        <sc-for list="{{g.items}}" as="n" hint-placeholder-count="4">
          <a href="{{n.href}}" style="''' + CARD + '''; padding: 12px 14px; text-decoration: none; color: #14181F; display: flex; gap: 12px; background: {{n.bg}}">
            <span style="width: 40px; height: 40px; flex: none; border-radius: 12px; background: {{n.ibg}}; color: {{n.ifg}}; display: flex; align-items: center; justify-content: center"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="{{n.d}}"></path></svg></span>
            <span style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px">
              <span style="display: flex; gap: 8px; align-items: baseline"><span style="flex: 1; font-size: 14px; font-weight: 700; line-height: 1.55">{{n.title}}</span><span style="font-size: 11.5px; color: #8A939E; flex: none">{{n.time}}</span></span>
              <span style="font-size: 13px; line-height: 1.65; color: #3B434D">{{n.body}}</span>
            </span>
            <sc-if value="{{n.unread}}" hint-placeholder-val="{{ false }}"><span aria-label="មិនទាន់អាន" style="width: 9px; height: 9px; margin-top: 6px; flex: none; border-radius: 50%; background: #C8161E"></span></sc-if>
          </a>
        </sc-for>
      </section>
    </sc-for>
'''

JS = SEG_JS + '''    const filters = segOf('filter', [['all', 'ទាំងអស់'], ['unread', 'មិនទាន់អាន']]);
    const I = { ok: ['#EAF3E5', '#2F5E1D', 'M20 6 9 17l-5-5'], ask: ['#FBEEE3', '#8F4510', 'M12 8v4l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18'], inv: ['#EBEBFA', '#14147A', 'M4 4h16v16H4zM4 8l8 5 8-5'],
      chg: ['#E3F2FA', '#005A8C', 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z'], room: ['#FDE8E8', '#A3121A', 'M4 21h16M6 21V4h12v17M14 12h.01'], doc: ['#EBEBFA', '#14147A', 'M14 3H6v18h12V7zM14 3v4h4M8 12h8M8 16h6'],
      task: ['#FBEEE3', '#8F4510', 'M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9'], sun: ['#F5F7F8', '#3B434D', 'M12 3v2M12 19v2M5 12H3M21 12h-2M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8'] };
    const rd = st.read;
    const raw = [
      { label: 'ថ្ងៃនេះ', items: [
        { id: 1, k: 'ask', title: 'សំណើបន្ទាន់ត្រូវអនុម័ត', body: 'ពិនិត្យលទ្ធផលជំរឿន · បាយ័ន 14:00 · ចាប់ផ្តើមក្នុង ២ ម៉ោង', time: '11:58', href: 'Approvals.dc.html' },
        { id: 2, k: 'room', title: 'បន្ទប់របស់អ្នកត្រូវបានយក', body: 'នាយករងត្រូវការមេគង្គ សុក្រ 09:00។ បន្ទប់ទំនេរ៖ អង្គរ តាព្រហ្ម។ ចុចដើម្បីប្តូរ។', time: '11:20', href: 'FindRoom.dc.html' },
        { id: 3, k: 'chg', title: 'កិច្ចប្រជុំបានផ្លាស់ប្តូរ', body: 'កិច្ចប្រជុំជាមួយ UNFPA៖ ម៉ោង 08:30 → 09:00', time: '10:05', href: 'Invitation.dc.html' },
        { id: 4, k: 'inv', title: 'ការរំលឹក ៣០ នាទី', body: 'ប្រជុំប្រចាំសប្តាហ៍ថ្នាក់ដឹកនាំ · មេគង្គ 10:30', time: '10:00', href: 'Invitation.dc.html' },
        { id: 5, k: 'sun', title: 'សង្ខេបថ្ងៃនេះ', body: 'កិច្ចប្រជុំ ៣ · ការងារដល់កំណត់ ១ · សំណើរង់ចាំ ៥', time: '06:00', href: 'Schedule.dc.html' } ] },
      { label: 'ម្សិលមិញ', items: [
        { id: 6, k: 'ok', title: 'ការកក់បានអនុម័ត', body: 'ប្រជុំក្រុមរដ្ឋបាល · តាព្រហ្ម ៧ ធ្នូ · លិខិតអញ្ជើញបានផ្ញើ', time: '16:40', href: 'Schedule.dc.html' },
        { id: 7, k: 'doc', title: 'កំណត់ហេតុថ្មី', body: 'ពិនិត្យប្រព័ន្ធព័ត៌មានវិទ្យា · អធិបតីបានអនុម័ត', time: '15:10', href: 'MeetingNotes.dc.html' },
        { id: 8, k: 'task', title: 'ការងារថ្មីសម្រាប់អ្នក', body: 'ធ្វើបច្ចុប្បន្នភាពបញ្ជីបុគ្គលិក · កាលកំណត់ ៧ ធ្នូ', time: '11:30', href: 'Schedule.dc.html' } ] }
    ];
    const groups = raw.map(g => ({ label: g.label, items: g.items.map(n => ({ ...n, unread: n.id <= 3 && !rd, bg: n.id <= 3 && !rd ? '#FAFAFF' : '#FFFFFF', ibg: I[n.k][0], ifg: I[n.k][1], d: I[n.k][2] }))
      .filter(n => st.filter === 'all' || n.unread) })).filter(g => g.items.length);
    const vals = { filters, groups, readAll: () => this.setState({ read: true }) };
'''
print(screen("Notifications.dc.html", "App Notifications", BODY, JS, state="{ filter: 'all', read: false }", tab="Notifications.dc.html"))
