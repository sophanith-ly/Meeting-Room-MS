from shell import page, CARD, BTN_PRIMARY, BTN_GHOST, CHIP

MAIN = '''    <header style="display: flex; flex-wrap: wrap; align-items: center; gap: 14px">
      <div style="flex: 1 1 300px; min-width: 0">
        <h1 style="margin: 0; font-size: 26px; font-weight: 700; line-height: 1.5">{{t.hello}}</h1>
        <p style="margin: 0; font-size: 14.5px; color: #5B6470">{{t.today}}</p>
      </div>
      <label style="flex: 0 1 300px; display: flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 14px; background: #FFFFFF; border: 1px solid #E3E7EA; border-radius: 10px">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#5B6470" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16M21 21l-4.3-4.3"></path></svg>
        <input type="search" placeholder="{{t.search}}" aria-label="{{t.search}}" style="flex: 1; min-width: 0; border: 0; outline: 0; font: inherit; font-size: 14px; background: transparent">
      </label>
      <a href="#" aria-label="{{t.bell}}" style="position: relative; width: 44px; height: 44px; border-radius: 10px; background: #FFFFFF; border: 1px solid #E3E7EA; display: flex; align-items: center; justify-content: center; color: #14181F">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0"></path></svg>
        <span style="position: absolute; top: -6px; right: -6px; min-width: 20px; height: 20px; padding: 0 5px; box-sizing: border-box; border-radius: 999px; background: #C8161E; color: #FFFFFF; font-size: 11.5px; font-weight: 700; display: flex; align-items: center; justify-content: center">៦</span>
      </a>
      <a href="MySchedule.dc.html" style="''' + BTN_GHOST + '''">{{t.addLog}}</a>
      <a href="Booking.dc.html" style="''' + BTN_PRIMARY + '''"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"></path></svg>{{t.book}}</a>
    </header>

    <section aria-label="{{t.stats}}" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 14px">
      <sc-for list="{{stats}}" as="s" hint-placeholder-count="4">
        <a href="{{s.href}}" style="''' + CARD + '''; padding: 16px 18px; text-decoration: none; color: #14181F; display: flex; flex-direction: column; gap: 4px; border-left: 4px solid {{s.color}}">
          <span style="font-size: 13.5px; color: #5B6470; font-weight: 500">{{s.label}}</span>
          <span style="font-size: 30px; font-weight: 700; line-height: 1.3">{{s.value}}</span>
          <span style="font-size: 12.5px; font-weight: 600; color: {{s.ink}}">{{s.note}}</span>
        </a>
      </sc-for>
    </section>

    <div style="display: flex; flex-wrap: wrap; gap: 20px; align-items: flex-start">
      <div style="flex: 999 1 560px; min-width: 0; display: flex; flex-direction: column; gap: 20px">

        <section aria-labelledby="ap-h" style="''' + CARD + '''; display: flex; flex-direction: column; gap: 12px">
          <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap">
            <h2 id="ap-h" style="margin: 0; font-size: 18px; font-weight: 700; flex: 1">{{t.approvals}}</h2>
            <span style="font-size: 12.5px; color: #5B6470">{{t.apHint}}</span>
          </div>
          <sc-for list="{{approvals}}" as="a" hint-placeholder-count="5">
            <article style="border: 1px solid {{a.line}}; background: {{a.bg}}; border-radius: 14px; padding: 14px 16px; display: flex; flex-wrap: wrap; gap: 12px; align-items: center">
              <div style="flex: 1 1 340px; min-width: 0; display: flex; flex-direction: column; gap: 4px">
                <div style="display: flex; flex-wrap: wrap; gap: 6px">
                  <sc-for list="{{a.chips}}" as="c" hint-placeholder-count="2"><span style="''' + CHIP + '''; background: {{c.bg}}; color: {{c.fg}}">{{c.label}}</span></sc-for>
                </div>
                <h3 style="margin: 0; font-size: 15.5px; font-weight: 700; line-height: 1.6">{{a.title}}</h3>
                <p style="margin: 0; font-size: 13.5px; color: #3B434D; line-height: 1.6">{{a.meta}}</p>
                <p style="margin: 0; font-size: 13px; color: #5B6470; line-height: 1.6">{{a.who}}</p>
                <sc-if value="{{a.hasNote}}" hint-placeholder-val="{{ false }}"><p style="margin: 2px 0 0; padding: 8px 10px; border-radius: 10px; background: #FFFFFF; border: 1px dashed #CDD3D8; font-size: 12.5px; line-height: 1.65; color: #3B434D">{{a.note}}</p></sc-if>
              </div>
              <sc-if value="{{a.canAct}}" hint-placeholder-val="{{ true }}">
                <div style="display: flex; gap: 8px; flex: none">
                  <button type="button" onClick="{{a.reject}}" style="''' + BTN_GHOST + '''; color: #C8161E">{{t.reject}}</button>
                  <button type="button" onClick="{{a.approve}}" style="''' + BTN_PRIMARY + '''">{{a.okLabel}}</button>
                </div>
              </sc-if>
              <sc-if value="{{a.isOwn}}" hint-placeholder-val="{{ false }}">
                <span style="flex: none; max-width: 230px; font-size: 12.5px; line-height: 1.6; color: #5B6470">{{t.ownNote}}</span>
              </sc-if>
              <sc-if value="{{a.isDone}}" hint-placeholder-val="{{ false }}">
                <span style="''' + CHIP + '''; flex: none; background: {{a.doneBg}}; color: {{a.doneFg}}">{{a.doneLabel}}</span>
              </sc-if>
            </article>
          </sc-for>
        </section>

        <section aria-labelledby="rm-h" style="''' + CARD + '''; display: flex; flex-direction: column; gap: 12px">
          <div style="display: flex; align-items: center; gap: 12px; flex-wrap: wrap">
            <h2 id="rm-h" style="margin: 0; font-size: 18px; font-weight: 700; flex: 1">{{t.rooms}}</h2>
            <sc-for list="{{legend}}" as="l" hint-placeholder-count="4"><span style="display: inline-flex; align-items: center; gap: 6px; font-size: 12.5px; color: #3B434D"><span style="width: 10px; height: 10px; border-radius: 3px; background: {{l.c}}"></span>{{l.label}}</span></sc-for>
          </div>
          <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 12px">
            <sc-for list="{{rooms}}" as="r" hint-placeholder-count="5">
              <a href="Booking.dc.html" style="text-decoration: none; color: #14181F; border: 1px solid #E3E7EA; border-radius: 14px; padding: 14px; display: flex; flex-direction: column; gap: 6px; background: #FFFFFF">
                <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px">
                  <span style="font-size: 15.5px; font-weight: 700">{{r.name}}</span>
                  <span style="''' + CHIP + '''; background: {{r.bg}}; color: {{r.fg}}">{{r.status}}</span>
                </div>
                <span style="font-size: 12.5px; color: #5B6470">{{r.info}}</span>
                <span style="font-size: 13.5px; line-height: 1.6">{{r.now}}</span>
                <span style="font-size: 12.5px; color: #5B6470">{{r.next}}</span>
              </a>
            </sc-for>
          </div>
        </section>
      </div>

      <aside style="flex: 1 1 340px; min-width: 0; display: flex; flex-direction: column; gap: 20px">
        <section aria-labelledby="my-h" style="''' + CARD + '''; display: flex; flex-direction: column; gap: 10px">
          <div style="display: flex; align-items: center; gap: 8px">
            <h2 id="my-h" style="margin: 0; font-size: 17px; font-weight: 700; flex: 1">{{t.mine}}</h2>
            <a href="MySchedule.dc.html" style="font-size: 13px; font-weight: 600; text-decoration: none; min-height: 32px; display: inline-flex; align-items: center">{{t.all}}</a>
          </div>
          <sc-for list="{{mine}}" as="m" hint-placeholder-count="4">
            <div style="display: flex; gap: 12px; padding: 10px 0; border-top: 1px solid #EEF1F3">
              <span style="width: 54px; flex: none; font-size: 13.5px; font-weight: 700; line-height: 1.6">{{m.time}}</span>
              <span style="width: 4px; flex: none; border-radius: 4px; background: {{m.color}}"></span>
              <span style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px">
                <span style="font-size: 14px; font-weight: 600; line-height: 1.6">{{m.title}}</span>
                <span style="font-size: 12.5px; color: #5B6470; line-height: 1.6">{{m.place}}</span>
                <span style="display: flex; gap: 6px; flex-wrap: wrap"><span style="''' + CHIP + '''; background: {{m.soft}}; color: {{m.ink}}">{{m.type}}</span><span style="''' + CHIP + '''; background: #F5F7F8; color: #4B5563">{{m.privacy}}</span></span>
              </span>
            </div>
          </sc-for>
        </section>

        <section aria-labelledby="ac-h" style="''' + CARD + '''; display: flex; flex-direction: column; gap: 8px">
          <h2 id="ac-h" style="margin: 0; font-size: 17px; font-weight: 700">{{t.actions}}</h2>
          <sc-for list="{{actions}}" as="x" hint-placeholder-count="4">
            <label style="display: flex; gap: 10px; align-items: flex-start; padding: 8px 0; border-top: 1px solid #EEF1F3; min-height: 44px">
              <input type="checkbox" style="width: 18px; height: 18px; margin-top: 4px; accent-color: {{accent}}; flex: none">
              <span style="flex: 1; min-width: 0">
                <span style="display: block; font-size: 14px; font-weight: 500; line-height: 1.6">{{x.task}}</span>
                <span style="display: block; font-size: 12.5px; color: #5B6470">{{x.from}}</span>
              </span>
              <span style="''' + CHIP + '''; flex: none; background: {{x.bg}}; color: {{x.fg}}">{{x.due}}</span>
            </label>
          </sc-for>
        </section>

        <section aria-labelledby="sv-h" style="''' + CARD + '''; display: flex; flex-direction: column; gap: 8px">
          <div>
            <h2 id="sv-h" style="margin: 0; font-size: 17px; font-weight: 700">{{t.services}}</h2>
            <p style="margin: 0; font-size: 12.5px; color: #5B6470">{{t.svHint}}</p>
          </div>
          <sc-for list="{{services}}" as="v" hint-placeholder-count="3">
            <div style="display: flex; gap: 10px; align-items: center; padding: 8px 0; border-top: 1px solid #EEF1F3">
              <span style="flex: 1; min-width: 0">
                <span style="display: block; font-size: 14px; font-weight: 600; line-height: 1.6">{{v.what}}</span>
                <span style="display: block; font-size: 12.5px; color: #5B6470">{{v.where}}</span>
              </span>
              <span style="''' + CHIP + '''; flex: none; background: {{v.bg}}; color: {{v.fg}}">{{v.status}}</span>
            </div>
          </sc-for>
        </section>
      </aside>
    </div>
'''

JS = r'''
    const en = st.lang === 'en';
    const t = en ? {
      hello: 'Good morning, Dara', today: 'Thursday, 3 December 2026 · Administration & Finance', search: 'Search meetings, rooms, minutes, decisions',
      bell: 'Notifications', addLog: '+ Log a meeting', book: 'Book a room', stats: 'Summary',
      approvals: 'Waiting for approval', apHint: 'Reminder after 4 h, then sent to the backup approver', reject: 'Reject',
      ownNote: 'Your own booking: another approver must decide', rooms: 'Rooms today', mine: 'My schedule today', all: 'See all',
      actions: 'My follow-up tasks', services: 'Service requests', svHint: 'For the Administration & Finance team'
    } : {
      hello: 'អរុណសួស្តី ដារ៉ា', today: 'ថ្ងៃព្រហស្បតិ៍ ទី៣ ខែធ្នូ ឆ្នាំ២០២៦ · នាយកដ្ឋានរដ្ឋបាល និងហិរញ្ញវត្ថុ', search: 'ស្វែងរកកិច្ចប្រជុំ បន្ទប់ កំណត់ហេតុ សេចក្តីសម្រេច',
      bell: 'ការជូនដំណឹង', addLog: '+ កត់ត្រាកិច្ចប្រជុំ', book: 'កក់បន្ទប់', stats: 'សង្ខេប',
      approvals: 'សំណើរង់ចាំអនុម័ត', apHint: 'រំលឹកក្រោយ ៤ ម៉ោង រួចបញ្ជូនទៅអ្នកអនុម័តបម្រុង', reject: 'បដិសេធ',
      ownNote: 'ការកក់របស់អ្នកផ្ទាល់ — អ្នកអនុម័តផ្សេងត្រូវសម្រេច', rooms: 'ស្ថានភាពបន្ទប់ថ្ងៃនេះ', mine: 'កាលវិភាគខ្ញុំថ្ងៃនេះ', all: 'មើលទាំងអស់',
      actions: 'ការងារត្រូវតាមដានរបស់ខ្ញុំ', services: 'សំណើសេវាកម្ម', svHint: 'សម្រាប់ក្រុមនាយកដ្ឋានរដ្ឋបាល និងហិរញ្ញវត្ថុ'
    };
    const stats = [
      { label: en ? 'Waiting for approval' : 'រង់ចាំអនុម័ត', value: '៥', note: en ? '2 urgent · 1 over 4 h' : '២ បន្ទាន់ · ១ លើស ៤ ម៉ោង', color: '#A65015', ink: '#8F4510', href: '#' },
      { label: en ? 'Meetings today' : 'កិច្ចប្រជុំថ្ងៃនេះ', value: '៧', note: en ? '3 in progress or next' : '៣ កំពុង ឬបន្ទាប់', color: '#0077B6', ink: '#005A8C', href: 'Booking.dc.html' },
      { label: en ? 'Rooms free now' : 'បន្ទប់ទំនេរឥឡូវ', value: '៣/៥', note: en ? 'Angkor, Preah Vihear, Ta Prohm' : 'អង្គរ ព្រះវិហារ តាព្រហ្ម', color: '#3E7B27', ink: '#2F5E1D', href: 'Rooms.dc.html' },
      { label: en ? 'Minutes to approve' : 'កំណត់ហេតុរង់ចាំអនុម័ត', value: '២', note: en ? 'Waiting for the chair' : 'រង់ចាំអធិបតី', color: '#1A1A96', ink: '#14147A', href: 'Meeting.dc.html' }
    ];
    const d = st.decided;
    const chipOf = { urgent: ['#FDE8E8', '#A3121A', en ? 'Urgent · starts in 2 h' : 'បន្ទាន់ · ចាប់ផ្តើមក្នុង ២ ម៉ោង'],
      late: ['#FBEEE3', '#8F4510', en ? 'Waiting 5 h · sent to backup' : 'រង់ចាំ ៥ ម៉ោង · បញ្ជូនអ្នកបម្រុង'],
      take: ['#EBEBFA', '#14147A', en ? 'Room take-over request' : 'សំណើយកបន្ទប់'],
      secret: ['#EEF1F3', '#3B434D', en ? 'Confidential meeting' : 'ប្រជុំសម្ងាត់'],
      own: ['#E3F2FA', '#005A8C', en ? 'Your booking' : 'ការកក់របស់អ្នក'],
      normal: ['#F5F7F8', '#4B5563', en ? 'New' : 'ថ្មី'] };
    const raw = [
      { id: 'a1', chips: ['urgent'], title: en ? 'Mid-year census results review' : 'ពិនិត្យលទ្ធផលជំរឿនពាក់កណ្តាលឆ្នាំ',
        meta: en ? 'Bayon room · Today 14:00–16:00 · 18 people · water, mic' : 'បន្ទប់បាយ័ន · ថ្ងៃនេះ 14:00–16:00 · ១៨ នាក់ · ទឹក មីក្រូ',
        who: en ? 'Booked by Sokha · on behalf of the Head of Demographic Statistics' : 'កក់ដោយ សុខា · ជំនួស ប្រធាននាយកដ្ឋានស្ថិតិប្រជាសាស្ត្រ' },
      { id: 'a2', chips: ['take'], title: en ? 'Deputy DG meeting with UNFPA' : 'កិច្ចប្រជុំនាយករងជាមួយ UNFPA',
        meta: en ? 'Mekong room · Fri 4 Dec 09:00–11:00 · 12 people' : 'បន្ទប់មេគង្គ · សុក្រ ៤ ធ្នូ 09:00–11:00 · ១២ នាក់',
        who: en ? 'Requested by Deputy DG Vichet · room held by Head of Economic Statistics' : 'ស្នើដោយ នាយករង វិចិត្រ · បន្ទប់កំពុងកក់ដោយ ប្រធាននាយកដ្ឋានស្ថិតិសេដ្ឋកិច្ច',
        note: en ? 'On confirm, the earlier booker is told and offered free rooms: Angkor (20 seats), Ta Prohm (14 seats).' : 'ពេលបញ្ជាក់ ប្រព័ន្ធជូនដំណឹងអ្នកកក់មុន និងស្នើបន្ទប់ទំនេរ៖ អង្គរ (២០ កៅអី) តាព្រហ្ម (១៤ កៅអី)។',
        ok: en ? 'Confirm take-over' : 'បញ្ជាក់ការយកបន្ទប់' },
      { id: 'a3', chips: ['late', 'secret'], title: en ? 'Confidential meeting' : 'ប្រជុំសម្ងាត់',
        meta: en ? 'Angkor room · Mon 7 Dec 08:30–10:00 · 6 people' : 'បន្ទប់អង្គរ · ច័ន្ទ ៧ ធ្នូ 08:30–10:00 · ៦ នាក់',
        who: en ? 'Booked by Head of ICT Department · title and agenda hidden' : 'កក់ដោយ ប្រធាននាយកដ្ឋានព័ត៌មានវិទ្យា · ចំណងជើង និងរបៀបវារៈ លាក់' },
      { id: 'a4', chips: ['own'], title: en ? 'Monthly admin team meeting' : 'ប្រជុំក្រុមរដ្ឋបាលប្រចាំខែ',
        meta: en ? 'Ta Prohm room · Tue 8 Dec 14:00–15:00 · 10 people' : 'បន្ទប់តាព្រហ្ម · អង្គារ ៨ ធ្នូ 14:00–15:00 · ១០ នាក់',
        who: en ? 'Booked by you' : 'កក់ដោយ អ្នក', own: true },
      { id: 'a5', chips: ['normal'], title: en ? 'Price index training (3 days)' : 'វគ្គបណ្តុះបណ្តាលសន្ទស្សន៍តម្លៃ (៣ ថ្ងៃ)',
        meta: en ? 'Mekong room · 14–16 Dec 08:00–17:00 · 30 people · table layout: classroom' : 'បន្ទប់មេគង្គ · ១៤–១៦ ធ្នូ 08:00–17:00 · ៣០ នាក់ · រៀបតុ៖ ថ្នាក់រៀន',
        who: en ? 'Booked by Head of Economic Statistics' : 'កក់ដោយ ប្រធាននាយកដ្ឋានស្ថិតិសេដ្ឋកិច្ច' }
    ];
    const approvals = raw.map(a => {
      const res = d[a.id];
      return { ...a, chips: a.chips.map(k => ({ bg: chipOf[k][0], fg: chipOf[k][1], label: chipOf[k][2] })),
        note: a.note || '', hasNote: !!a.note, okLabel: a.ok || (en ? 'Approve' : 'អនុម័ត'),
        isOwn: !!a.own && !res, canAct: !a.own && !res, isDone: !!res,
        doneLabel: res === 'ok' ? (en ? 'Approved · booker notified' : 'បានអនុម័ត · បានជូនដំណឹង') : (en ? 'Rejected' : 'បានបដិសេធ'),
        doneBg: res === 'ok' ? '#EAF3E5' : '#FDE8E8', doneFg: res === 'ok' ? '#2F5E1D' : '#A3121A',
        bg: a.chips.includes('urgent') ? '#FFFBFA' : '#FFFFFF', line: a.chips.includes('urgent') ? '#F2C4C6' : '#E3E7EA',
        approve: () => this.setState({ decided: { ...d, [a.id]: 'ok' } }), reject: () => this.setState({ decided: { ...d, [a.id]: 'no' } }) };
    });
    const S = { free: ['#EAF3E5', '#2F5E1D', en ? 'Free' : 'ទំនេរ'], busy: ['#FBEEE3', '#8F4510', en ? 'In use' : 'កំពុងប្រើ'],
      soon: ['#E3F2FA', '#005A8C', en ? 'Starts soon' : 'ជិតចាប់ផ្តើម'], block: ['#EEF1F3', '#4B5563', en ? 'Blocked' : 'បិទ'] };
    const legend = [['#3E7B27', S.free[2]], ['#A65015', S.busy[2]], ['#0077B6', S.soon[2]], ['#8A939E', S.block[2]]].map(([c, label]) => ({ c, label }));
    const rooms = [
      { name: en ? 'Angkor' : 'អង្គរ', s: 'free', info: en ? 'Floor 3 · 20 seats · screen, mic' : 'ជាន់ ៣ · ២០ កៅអី · អេក្រង់ មីក្រូ', now: en ? 'Free until 14:00' : 'ទំនេររហូតដល់ 14:00', next: en ? 'Next: 14:00 Budget review' : 'បន្ទាប់៖ 14:00 ពិនិត្យថវិកា' },
      { name: en ? 'Bayon' : 'បាយ័ន', s: 'busy', info: en ? 'Floor 2 · 24 seats · video conference' : 'ជាន់ ២ · ២៤ កៅអី · Video conference', now: en ? 'Labour survey planning · until 11:30' : 'រៀបចំអង្កេតកម្លាំងពលកម្ម · ដល់ 11:30', next: en ? 'Next: 14:00 Census review' : 'បន្ទាប់៖ 14:00 ពិនិត្យជំរឿន' },
      { name: en ? 'Mekong' : 'មេគង្គ', s: 'soon', info: en ? 'Floor 1 · 40 seats · stage, sound' : 'ជាន់ ១ · ៤០ កៅអី · វេទិកា សំឡេង', now: en ? 'DG weekly meeting · 10:30' : 'ប្រជុំប្រចាំសប្តាហ៍នាយក · 10:30', next: en ? 'Starts in 20 min' : 'ចាប់ផ្តើមក្នុង ២០ នាទី' },
      { name: en ? 'Preah Vihear' : 'ព្រះវិហារ', s: 'free', info: en ? 'Floor 3 · 8 seats · TV' : 'ជាន់ ៣ · ៨ កៅអី · ទូរទស្សន៍', now: en ? 'Free all morning' : 'ទំនេរពេញព្រឹក', next: en ? 'Next: 15:30 ICT team' : 'បន្ទាប់៖ 15:30 ក្រុមព័ត៌មានវិទ្យា' },
      { name: en ? 'Ta Prohm' : 'តាព្រហ្ម', s: 'block', info: en ? 'Floor 2 · 14 seats' : 'ជាន់ ២ · ១៤ កៅអី', now: en ? 'Blocked by Admin: air-con repair' : 'Admin បិទ៖ ជួសជុលម៉ាស៊ីនត្រជាក់', next: en ? 'Opens again 4 Dec' : 'បើកវិញ ៤ ធ្នូ' }
    ].map(r => ({ ...r, bg: S[r.s][0], fg: S[r.s][1], status: S[r.s][2] }));
    const TY = { IN: ['#1A1A96', '#EBEBFA', '#14147A', en ? 'In-house' : 'ក្នុងស្ថាប័ន'], EX: ['#A65015', '#FBEEE3', '#8F4510', en ? 'External' : 'ខាងក្រៅ'],
      ON: ['#0077B6', '#E3F2FA', '#005A8C', en ? 'Online' : 'អនឡាញ'], PB: ['#8A939E', '#EEF1F3', '#3B434D', en ? 'Personal' : 'ផ្ទាល់ខ្លួន'] };
    const mine = [
      { time: '08:00', k: 'IN', title: en ? 'Admin team check-in' : 'ប្រជុំក្រុមរដ្ឋបាលព្រឹក', place: en ? 'Preah Vihear room' : 'បន្ទប់ព្រះវិហារ', privacy: en ? 'Department' : 'នាយកដ្ឋាន' },
      { time: '10:30', k: 'IN', title: en ? 'DG weekly meeting' : 'ប្រជុំប្រចាំសប្តាហ៍នាយក', place: en ? 'Mekong room · minute-taker' : 'បន្ទប់មេគង្គ · អ្នកកត់ត្រា', privacy: en ? 'Internal' : 'ផ្ទៃក្នុង' },
      { time: '14:00', k: 'EX', title: en ? 'Ministry of Planning workshop' : 'សិក្ខាសាលា ក្រសួងផែនការ', place: en ? 'Ministry of Planning, hall B' : 'ក្រសួងផែនការ សាល B', privacy: en ? 'Internal' : 'ផ្ទៃក្នុង' },
      { time: '16:30', k: 'ON', title: en ? 'Call with World Bank team' : 'ប្រជុំអនឡាញជាមួយក្រុមធនាគារពិភពលោក', place: 'Zoom', privacy: en ? 'Confidential' : 'សម្ងាត់' }
    ].map(m => ({ ...m, color: TY[m.k][0], soft: TY[m.k][1], ink: TY[m.k][2], type: TY[m.k][3] }));
    const actions = [
      { task: en ? 'Send the 2027 room budget to the DG' : 'ផ្ញើថវិកាបន្ទប់ ២០២៧ ជូននាយក', from: en ? 'From: DG weekly meeting, 26 Nov' : 'ពី៖ ប្រជុំប្រចាំសប្តាហ៍ ២៦ វិច្ឆិកា', due: en ? 'Overdue' : 'ហួសកំណត់', bg: '#FDE8E8', fg: '#A3121A' },
      { task: en ? 'Book Mekong for the year-end ceremony' : 'កក់បន្ទប់មេគង្គ សម្រាប់ពិធីបិទឆ្នាំ', from: en ? 'From: Admin team, 1 Dec' : 'ពី៖ ក្រុមរដ្ឋបាល ១ ធ្នូ', due: en ? 'Today' : 'ថ្ងៃនេះ', bg: '#FBEEE3', fg: '#8F4510' },
      { task: en ? 'Update the staff Excel list' : 'ធ្វើបច្ចុប្បន្នភាពបញ្ជី Excel បុគ្គលិក', from: en ? 'From: ICT meeting, 2 Dec' : 'ពី៖ ប្រជុំព័ត៌មានវិទ្យា ២ ធ្នូ', due: en ? '7 Dec' : '៧ ធ្នូ', bg: '#F5F7F8', fg: '#4B5563' }
    ];
    const services = [
      { what: en ? 'Water 18 · coffee · 2 mics' : 'ទឹក ១៨ · កាហ្វេ · មីក្រូ ២', where: en ? 'Bayon · 14:00 · Census review' : 'បាយ័ន · 14:00 · ពិនិត្យជំរឿន', status: en ? 'To prepare' : 'ត្រូវរៀបចំ', bg: '#FBEEE3', fg: '#8F4510' },
      { what: en ? 'Nameplates 12 · U-shape tables' : 'ស្លាកឈ្មោះ ១២ · រៀបតុរាងអក្សរ U', where: en ? 'Mekong · Fri 09:00' : 'មេគង្គ · សុក្រ 09:00', status: en ? 'In progress' : 'កំពុងរៀបចំ', bg: '#E3F2FA', fg: '#005A8C' },
      { what: en ? 'Banner + water 30' : 'បដា + ទឹក ៣០', where: en ? 'Mekong · 14 Dec training' : 'មេគង្គ · វគ្គ ១៤ ធ្នូ', status: en ? 'Ready' : 'រួចរាល់', bg: '#EAF3E5', fg: '#2F5E1D' }
    ];
    const vals = { t, stats, approvals, legend, rooms, mine, actions, services };
'''

print(page("Dashboard.dc.html", "Web Dashboard", MAIN, JS, state="{ decided: {} }", height=1240))
