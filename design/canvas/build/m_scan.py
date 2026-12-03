from mshell import screen, CHIP

CORNER = "position: absolute; width: 34px; height: 34px; border-color: #FFFFFF; border-style: solid"
BODY = '''    <div style="min-height: 844px; box-sizing: border-box; background: #0E1116; color: #FFFFFF; padding: 20px 20px 28px; display: flex; flex-direction: column; gap: 14px">
      <header style="display: flex; align-items: center; gap: 12px">
        <a href="Home.dc.html" aria-label="ត្រលប់ក្រោយ" style="width: 44px; height: 44px; flex: none; border-radius: 12px; background: rgba(255,255,255,0.1); display: flex; align-items: center; justify-content: center"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"></path></svg></a>
        <div style="flex: 1; min-width: 0">
          <p style="margin: 0; font-size: 12.5px; color: #AEB5BE">ស្កេនវត្តមាន · អ្នកចុះវត្តមាន៖ រតនា</p>
          <h1 style="margin: 0; font-size: 16px; font-weight: 700; line-height: 1.55">ពិនិត្យលទ្ធផលជំរឿន · 14:00 · បាយ័ន</h1>
        </div>
      </header>
      <div style="display: flex; gap: 8px; flex-wrap: wrap">
        <span style="''' + CHIP + '''; background: rgba(255,255,255,0.12); color: #FFFFFF">មក ១៤ / ១៨</span>
        <span style="''' + CHIP + '''; background: rgba(166,80,21,0.35); color: #FFD9BF">យឺត ២</span>
        <span style="''' + CHIP + '''; background: rgba(0,119,182,0.35); color: #CDEBFA">គ្មានអ៊ីនធឺណិត · រក្សាទុក ៣</span>
      </div>

      <button type="button" onClick="{{next}}" aria-label="ស្កេន QR (សាកល្បង)" style="position: relative; align-self: center; width: 260px; height: 260px; border: 0; border-radius: 24px; background: radial-gradient(circle at 50% 45%, #2A303A, #161A20); color: #AEB5BE; font: inherit; font-size: 13px">
        <span style="''' + CORNER + '''; top: 18px; left: 18px; border-width: 4px 0 0 4px; border-radius: 10px 0 0 0"></span>
        <span style="''' + CORNER + '''; top: 18px; right: 18px; border-width: 4px 4px 0 0; border-radius: 0 10px 0 0"></span>
        <span style="''' + CORNER + '''; bottom: 18px; left: 18px; border-width: 0 0 4px 4px; border-radius: 0 0 0 10px"></span>
        <span style="''' + CORNER + '''; bottom: 18px; right: 18px; border-width: 0 4px 4px 0; border-radius: 0 0 10px 0"></span>
        <span style="position: absolute; left: 40px; right: 40px; top: 50%; height: 2px; background: {{accent}}; box-shadow: 0 0 12px {{accent}}"></span>
        <span style="position: absolute; left: 0; right: 0; bottom: -30px; text-align: center">ចុចដើម្បីសាកល្បងស្កេនបន្ទាប់</span>
      </button>

      <section role="status" style="margin-top: 22px; border-radius: 18px; background: {{r.bg}}; color: #14181F; padding: 14px; display: flex; gap: 12px; align-items: center">
        <span style="width: 64px; height: 78px; flex: none; border-radius: 10px; background: #FFFFFF; border: 1px solid {{r.line}}; color: {{r.fg}}; font-size: 20px; font-weight: 700; display: flex; align-items: center; justify-content: center">{{r.ini}}</span>
        <span style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px">
          <span style="font-size: 16px; font-weight: 700">{{r.name}}</span>
          <span style="font-size: 12.5px; color: #3B434D">{{r.rank}}</span>
          <span style="font-size: 12.5px; color: #3B434D">{{r.role}}</span>
          <span style="''' + CHIP + '''; align-self: flex-start; margin-top: 4px; background: #FFFFFF; color: {{r.fg}}">{{r.status}}</span>
        </span>
      </section>

      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px">
        <button type="button" style="min-height: 50px; border: 0; border-radius: 14px; background: rgba(255,255,255,0.12); color: #FFFFFF; font: inherit; font-size: 13.5px; font-weight: 600">ស្វែងរកដោយដៃ</button>
        <button type="button" style="min-height: 50px; border: 0; border-radius: 14px; background: rgba(255,255,255,0.12); color: #FFFFFF; font: inherit; font-size: 13.5px; font-weight: 600">+ អ្នកមិនបានអញ្ជើញ</button>
      </div>
      <a href="MeetingNotes.dc.html" style="min-height: 48px; border-radius: 14px; background: #FFFFFF; color: #14181F; text-decoration: none; font-size: 14.5px; font-weight: 600; display: flex; align-items: center; justify-content: center">មើលបញ្ជីវត្តមានពេញ</a>
    </div>
'''

JS = '''    const results = [
      { ini: 'សុ', name: 'សុខា', rank: 'ប្រធាននាយកដ្ឋាន · ស្ថិតិប្រជាសាស្ត្រ', role: 'តួនាទី៖ អ្នកធ្វើបទបង្ហាញ', status: '14:11 · យឺត ១១ នាទី', bg: '#FBEEE3', fg: '#8F4510', line: '#EBC9AE' },
      { ini: 'វិ', name: 'វិចិត្រ', rank: 'នាយករង', role: 'តួនាទី៖ អធិបតី', status: '13:56 · ទាន់ពេល', bg: '#EAF3E5', fg: '#2F5E1D', line: '#B9D6AC' },
      { ini: 'វិ', name: 'វិចិត្រ', rank: 'នាយករង', role: 'បានស្កេនរួចម៉ោង 13:56', status: 'ស្កេនស្ទួន · មិនរាប់', bg: '#FDE8E8', fg: '#A3121A', line: '#F2C4C6' },
      { ini: 'AL', name: 'Ms. Anna Lee', rank: 'UNFPA · ភ្ញៀវខាងក្រៅ', role: 'តួនាទី៖ អ្នកចូលរួម', status: '14:02 · ទាន់ពេល', bg: '#EAF3E5', fg: '#2F5E1D', line: '#B9D6AC' }
    ];
    const r = results[st.i % results.length];
    const vals = { r, next: () => this.setState({ i: st.i + 1 }) };
'''
print(screen("CheckIn.dc.html", "App Attendance Scan", BODY, JS, state="{ i: 0 }", pad="0"))
