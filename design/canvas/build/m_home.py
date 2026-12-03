from mshell import screen, LOGO, BTN, CARD, CHIP, H2

BODY = '''    <header style="display: flex; align-items: center; gap: 12px">
      <img src="''' + LOGO + '''" alt="Logo វិទ្យាស្ថានជាតិស្ថិតិ" style="width: 44px; height: 44px; object-fit: contain; background: #FFFFFF; border: 1px solid #E3E7EA; border-radius: 12px; padding: 3px; box-sizing: border-box">
      <div style="flex: 1; min-width: 0">
        <p style="margin: 0; font-size: 18px; font-weight: 700; line-height: 1.5">អរុណសួស្តី ដារ៉ា</p>
        <p style="margin: 0; font-size: 12.5px; color: #5B6470">ព្រហស្បតិ៍ ៣ ធ្នូ ២០២៦</p>
      </div>
    </header>

    <section style="background: #1A1A96; color: #FFFFFF; border-radius: 20px; padding: 16px; display: flex; flex-direction: column; gap: 10px">
      <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px">
        <span style="font-size: 13px; opacity: 0.85">ប្រជុំបន្ទាប់</span>
        <span style="''' + CHIP + '''; background: #FFFFFF; color: #14147A">ក្នុង ២០ នាទី</span>
      </div>
      <div>
        <p style="margin: 0; font-size: 18px; font-weight: 700; line-height: 1.5">ប្រជុំប្រចាំសប្តាហ៍ថ្នាក់ដឹកនាំ</p>
        <p style="margin: 0; font-size: 13.5px; opacity: 0.9">10:30–12:00 · បន្ទប់មេគង្គ ជាន់ ១ · អធិបតី៖ នាយក</p>
      </div>
      <div style="display: flex; gap: 6px; flex-wrap: wrap"><span style="''' + CHIP + '''; background: rgba(255,255,255,0.16); color: #FFFFFF">តួនាទី៖ អ្នកកត់ត្រា</span><span style="''' + CHIP + '''; background: rgba(255,255,255,0.16); color: #FFFFFF">ឯកសណ្ឋានផ្លូវការ</span></div>
      <div style="display: flex; gap: 8px">
        <a href="Invitation.dc.html" style="flex: 1; min-height: 46px; border-radius: 12px; background: #FFFFFF; color: #14147A; text-decoration: none; font-size: 14.5px; font-weight: 600; display: flex; align-items: center; justify-content: center; gap: 6px"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM18 18h3v3h-3z"></path></svg>QR របស់ខ្ញុំ</a>
        <a href="MeetingNotes.dc.html" style="flex: 1; min-height: 46px; border-radius: 12px; background: rgba(255,255,255,0.16); color: #FFFFFF; text-decoration: none; font-size: 14.5px; font-weight: 600; display: flex; align-items: center; justify-content: center">កត់កំណត់ហេតុ</a>
      </div>
    </section>

    <section aria-label="ត្រូវធ្វើ" style="display: flex; flex-direction: column; gap: 8px">
      <sc-for list="{{todo}}" as="t" hint-placeholder-count="3">
        <a href="{{t.href}}" style="''' + CARD + '''; padding: 12px 14px; text-decoration: none; color: #14181F; display: flex; align-items: center; gap: 12px; border-left: 4px solid {{t.c}}">
          <span style="flex: 1; min-width: 0"><span style="display: block; font-size: 14.5px; font-weight: 700; line-height: 1.6">{{t.title}}</span><span style="display: block; font-size: 12.5px; color: #5B6470">{{t.sub}}</span></span>
          <span style="''' + CHIP + '''; background: {{t.bg}}; color: {{t.fg}}">{{t.n}}</span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8A939E" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"></path></svg>
        </a>
      </sc-for>
    </section>

    <section aria-label="សកម្មភាពរហ័ស" style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px">
      <sc-for list="{{quick}}" as="q" hint-placeholder-count="4">
        <a href="{{q.href}}" style="''' + CARD + '''; padding: 14px; text-decoration: none; color: #14181F; display: flex; flex-direction: column; gap: 8px; min-height: 92px; box-sizing: border-box">
          <span style="width: 38px; height: 38px; border-radius: 10px; background: {{q.bg}}; color: {{q.fg}}; display: flex; align-items: center; justify-content: center"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="{{q.d}}"></path></svg></span>
          <span style="font-size: 14px; font-weight: 600; line-height: 1.5">{{q.label}}</span>
        </a>
      </sc-for>
    </section>

    <section style="display: flex; flex-direction: column; gap: 8px">
      <div style="display: flex; justify-content: space-between; align-items: center"><h2 style="''' + H2 + '''">ថ្ងៃនេះ</h2><a href="Schedule.dc.html" style="min-height: 36px; display: flex; align-items: center; font-size: 13px; font-weight: 600; text-decoration: none">មើលទាំងអស់</a></div>
      <sc-for list="{{today}}" as="m" hint-placeholder-count="3">
        <div style="''' + CARD + '''; padding: 12px 14px; display: flex; gap: 12px">
          <span style="width: 44px; flex: none; font-size: 13.5px; font-weight: 700">{{m.time}}</span>
          <span style="width: 4px; flex: none; border-radius: 4px; background: {{m.c}}"></span>
          <span style="flex: 1; min-width: 0"><span style="display: block; font-size: 14px; font-weight: 600; line-height: 1.6">{{m.title}}</span><span style="display: block; font-size: 12.5px; color: #5B6470">{{m.place}}</span></span>
        </div>
      </sc-for>
    </section>
'''

JS = '''    const todo = [
      { title: 'សំណើរង់ចាំអនុម័ត', sub: '២ បន្ទាន់ · ១ លើស ៤ ម៉ោង', n: '៥', c: '#A65015', bg: '#FBEEE3', fg: '#8F4510', href: 'Approvals.dc.html' },
      { title: 'ការអញ្ជើញត្រូវឆ្លើយតប', sub: 'កិច្ចប្រជុំនាយករងជាមួយ UNFPA · ថ្ងៃស្អែក', n: '១', c: '#0077B6', bg: '#E3F2FA', fg: '#005A8C', href: 'Invitation.dc.html' },
      { title: 'អ្នកជាអ្នកចុះវត្តមាន', sub: 'ពិនិត្យលទ្ធផលជំរឿន · 14:00 · បាយ័ន', n: 'ស្កេន', c: '#3E7B27', bg: '#EAF3E5', fg: '#2F5E1D', href: 'CheckIn.dc.html' }
    ];
    const quick = [
      { label: 'កក់បន្ទប់', href: 'FindRoom.dc.html', d: 'M12 5v14M5 12h14', bg: '#EBEBFA', fg: '#14147A' },
      { label: 'កត់ត្រាកិច្ចប្រជុំផ្ទាល់ខ្លួន', href: 'LogMeeting.dc.html', d: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z', bg: '#FBEEE3', fg: '#8F4510' },
      { label: 'ស្កេនវត្តមាន', href: 'CheckIn.dc.html', d: 'M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 12h10', bg: '#EAF3E5', fg: '#2F5E1D' },
      { label: 'ការងារត្រូវតាមដាន (៣)', href: 'Schedule.dc.html', d: 'M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9', bg: '#E3F2FA', fg: '#005A8C' }
    ];
    const today = [
      { time: '10:30', title: 'ប្រជុំប្រចាំសប្តាហ៍ថ្នាក់ដឹកនាំ', place: 'បន្ទប់មេគង្គ · អ្នកកត់ត្រា', c: '#1A1A96' },
      { time: '14:00', title: 'សិក្ខាសាលា ក្រសួងផែនការ', place: 'ក្រសួងផែនការ សាល B', c: '#A65015' },
      { time: '16:30', title: 'ប្រជុំអនឡាញជាមួយធនាគារពិភពលោក', place: 'Zoom · សម្ងាត់', c: '#0077B6' }
    ];
    const vals = { todo, quick, today };
'''
print(screen("Home.dc.html", "App Home", BODY, JS, tab="Home.dc.html"))
