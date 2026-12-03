from mshell import screen, backbar, CARD, CHIP, H2, BTN, BTN2

BODY = '''    ''' + backbar("ពិនិត្យ & ដាក់ស្នើ", "BookForm.dc.html", "ជំហាន ៣ នៃ ៣") + '''
    <div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px"><span style="height: 4px; border-radius: 4px; background: {{accent}}"></span><span style="height: 4px; border-radius: 4px; background: {{accent}}"></span><span style="height: 4px; border-radius: 4px; background: {{accent}}"></span></div>

    <sc-if value="{{done}}" hint-placeholder-val="{{ false }}">
      <div role="status" style="display: flex; flex-direction: column; align-items: center; gap: 6px; text-align: center; padding: 18px; border-radius: 18px; background: #EAF3E5; color: #2F5E1D">
        <span style="width: 52px; height: 52px; border-radius: 50%; background: #3E7B27; display: flex; align-items: center; justify-content: center"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"></path></svg></span>
        <strong style="font-size: 17px">បានដាក់ស្នើការកក់</strong>
        <span style="font-size: 13.5px; line-height: 1.7">អ្នកនឹងទទួលសារ Telegram ពេល Admin សម្រេច។</span>
      </div>
    </sc-if>

    <section style="''' + CARD + '''; padding: 0; overflow: hidden">
      <div style="padding: 14px 16px; border-bottom: 1px solid #EEF1F3">
        <p style="margin: 0; font-size: 12.5px; color: #5B6470">ចំណងជើង</p>
        <p style="margin: 2px 0 0; font-size: 17px; font-weight: 700; line-height: 1.5">ពិនិត្យផែនការការងារឆ្នាំ ២០២៧</p>
      </div>
      <sc-for list="{{rows}}" as="r" hint-placeholder-count="7">
        <div style="display: flex; gap: 12px; padding: 10px 16px; border-bottom: 1px solid #EEF1F3">
          <span style="width: 92px; flex: none; font-size: 12.5px; color: #5B6470; line-height: 1.7">{{r.k}}</span>
          <span style="flex: 1; font-size: 14px; font-weight: 600; line-height: 1.6">{{r.v}}</span>
        </div>
      </sc-for>
    </section>

    <section style="''' + CARD + '''; display: flex; flex-direction: column; gap: 10px">
      <h2 style="''' + H2 + '''">បន្ទាប់ពីដាក់ស្នើ</h2>
      <sc-for list="{{steps}}" as="s" hint-placeholder-count="4">
        <div style="display: flex; gap: 12px; align-items: flex-start">
          <span style="width: 26px; height: 26px; border-radius: 50%; flex: none; background: {{s.bg}}; color: {{s.fg}}; font-size: 12.5px; font-weight: 700; display: flex; align-items: center; justify-content: center">{{s.n}}</span>
          <span style="font-size: 13.5px; line-height: 1.7"><strong>{{s.k}}</strong><br><span style="color: #5B6470">{{s.v}}</span></span>
        </div>
      </sc-for>
    </section>
'''

BOTTOM = '''<sc-if value="{{notDone}}" hint-placeholder-val="{{ true }}"><a href="BookForm.dc.html" style="''' + BTN2 + '''; flex: 1">កែប្រែ</a></sc-if><sc-if value="{{notDone}}" hint-placeholder-val="{{ true }}"><button type="button" onClick="{{submit}}" style="''' + BTN + '''; flex: 2">ដាក់ស្នើការកក់</button></sc-if><sc-if value="{{done}}" hint-placeholder-val="{{ false }}"><a href="Schedule.dc.html" style="''' + BTN + '''; flex: 1">មើលកាលវិភាគរបស់ខ្ញុំ</a></sc-if>'''

JS = '''    const done = !!st.done;
    const rows = [
      { k: 'បន្ទប់', v: 'អង្គរ · ជាន់ ៣ · ២០ កៅអី' }, { k: 'ពេល', v: 'ព្រហ ៣ ធ្នូ ២០២៦ · 15:00–16:30' },
      { k: 'ទម្រង់', v: 'ផ្ទាល់ · កម្រិតធម្មតា' }, { k: 'អធិបតី', v: 'ឯកឧត្តម នាយកវិទ្យាស្ថាន' },
      { k: 'កក់ដោយ', v: 'ដារ៉ា · ជំនួស នាយកវិទ្យាស្ថាន' }, { k: 'អ្នកចូលរួម', v: '១២ នាក់ · ភ្ញៀវ ១' },
      { k: 'សេវា', v: 'ទឹក ១២ · កាហ្វេ · មីក្រូ ២' }
    ];
    const S = (on, cur) => on ? ['#3E7B27', '#FFFFFF'] : cur ? [accent, '#FFFFFF'] : ['#E9EDF0', '#4B5563'];
    const steps = [
      ['ដាក់ស្នើ', 'បានផ្ញើទៅអ្នកអនុម័ត', done, !done],
      ['Admin អនុម័ត', 'រំលឹកក្រោយ ៤ ម៉ោង បើមិនទាន់សម្រេច', false, done],
      ['ផ្ញើលិខិតអញ្ជើញ', 'អ្នកចូលរួមម្នាក់ៗទទួល QR ផ្ទាល់ខ្លួន តាម Telegram', false, false],
      ['សំណើសេវា', 'ផ្ញើទៅនាយកដ្ឋានរដ្ឋបាល និងហិរញ្ញវត្ថុ', false, false]
    ].map(([k, v, on, cur], i) => ({ k, v, n: on ? '✓' : ['១', '២', '៣', '៤'][i], bg: S(on, cur)[0], fg: S(on, cur)[1] }));
    const vals = { done, notDone: !done, rows, steps, submit: () => this.setState({ done: true }) };
'''
print(screen("Confirm.dc.html", "App Confirm Booking", BODY, JS, state="{ done: false }", bottom=BOTTOM))
