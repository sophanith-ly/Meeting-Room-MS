from mshell import screen, backbar, CARD, CHIP, H2, INPUT, LABEL, BTN, BTN2, QR_JS, qr

SEC = CARD + "; display: flex; flex-direction: column; gap: 10px"
BODY = '''    ''' + backbar("លិខិតអញ្ជើញ", "Schedule.dc.html") + '''
    <section style="''' + SEC + '''">
      <div style="display: flex; flex-wrap: wrap; gap: 6px"><span style="''' + CHIP + '''; background: #EAF3E5; color: #2F5E1D">បានអនុម័ត</span><span style="''' + CHIP + '''; background: #E3F2FA; color: #005A8C">ចម្រុះ (ផ្ទាល់ + Zoom)</span></div>
      <h1 style="margin: 0; font-size: 19px; font-weight: 700; line-height: 1.55">កិច្ចប្រជុំនាយករងជាមួយ UNFPA</h1>
      <div role="note" style="padding: 8px 10px; border-radius: 10px; background: #FBEEE3; color: #5C2D0B; font-size: 12.5px; line-height: 1.7"><strong>បានផ្លាស់ប្តូរ៖</strong> ម៉ោង 08:30 → 09:00 (១ ធ្នូ)</div>
      <sc-for list="{{rows}}" as="r" hint-placeholder-count="7">
        <div style="display: flex; gap: 10px; font-size: 13.5px; line-height: 1.65"><span style="width: 84px; flex: none; color: #5B6470">{{r.k}}</span><span style="flex: 1; font-weight: 500">{{r.v}}</span></div>
      </sc-for>
    </section>

    <section style="''' + CARD + '''; display: flex; gap: 14px; align-items: center; background: #F7F7FD; border-color: #BFC0EC">
      <span style="border: 1px solid #E3E7EA; border-radius: 10px; padding: 4px; background: #FFFFFF">''' + qr("myqr", 108, "QR វត្តមានផ្ទាល់ខ្លួន") + '''</span>
      <div style="display: flex; flex-direction: column; gap: 4px">
        <strong style="font-size: 15px">QR វត្តមានរបស់ខ្ញុំ</strong>
        <span style="font-size: 12.5px; line-height: 1.7; color: #3B434D">បង្ហាញ QR នេះដល់អ្នកចុះវត្តមាន ពេលមកដល់។ ដំណើរការទោះគ្មានអ៊ីនធឺណិត។</span>
      </div>
    </section>

    <section style="''' + SEC + '''">
      <div style="display: flex; justify-content: space-between; align-items: center"><h2 style="''' + H2 + '''">ទីតាំង</h2><span style="font-size: 12px; color: #5B6470">មានភ្ញៀវខាងក្រៅ</span></div>
      <div style="display: flex; gap: 12px; align-items: center">
        <span style="border: 1px solid #E3E7EA; border-radius: 8px">''' + qr("mapqr", 72, "QR ផែនទី") + '''</span>
        <span style="flex: 1; font-size: 13px; line-height: 1.7">បន្ទប់មេគង្គ ជាន់ ១<br>វិទ្យាស្ថានជាតិស្ថិតិ ភ្នំពេញ</span>
        <a href="#" style="''' + BTN2 + '''; min-height: 40px; padding: 0 12px; font-size: 13px">បើក Map</a>
      </div>
      <div style="display: flex; gap: 12px; align-items: center; padding-top: 10px; border-top: 1px solid #EEF1F3">
        <span style="flex: 1; font-size: 13px; line-height: 1.7">Zoom · ID 845 1200 7731<br>Passcode NIS2026</span>
        <a href="#" style="''' + BTN2 + '''; min-height: 40px; padding: 0 12px; font-size: 13px">ចូល Zoom</a>
      </div>
    </section>

    <section style="''' + SEC + '''">
      <h2 style="''' + H2 + '''">របៀបវារៈ & ឯកសារ</h2>
      <sc-for list="{{agenda}}" as="a" hint-placeholder-count="3"><div style="display: grid; grid-template-columns: 46px 1fr; gap: 8px; font-size: 13.5px; line-height: 1.6"><strong>{{a.t}}</strong><span>{{a.topic}}</span></div></sc-for>
      <a href="#" style="display: flex; align-items: center; gap: 10px; min-height: 44px; padding: 0 12px; border: 1px solid #E3E7EA; border-radius: 12px; text-decoration: none; color: #14181F; font-size: 13.5px"><span style="''' + CHIP + '''; background: #FDE8E8; color: #A3121A">PDF</span>កម្មវិធីសហប្រតិបត្តិការ ២០២៧.pdf</a>
    </section>

    <sc-if value="{{isNo}}" hint-placeholder-val="{{ false }}"><label style="''' + LABEL + '''">មូលហេតុ<textarea rows="2" style="''' + INPUT + '''; padding: 10px 12px; line-height: 1.7">បេសកកម្មនៅខេត្ត</textarea></label></sc-if>
    <sc-if value="{{isDel}}" hint-placeholder-val="{{ false }}"><label style="''' + LABEL + '''">ចាត់តំណាងទៅ<select style="''' + INPUT + '''"><option>រតនា · ជំនួយការ រដ្ឋបាល</option></select><span style="font-weight: 400; font-size: 12.5px; color: #5B6470">អ្នកតំណាងទទួលលិខិតអញ្ជើញ និង QR ផ្ទាល់ខ្លួន។</span></label></sc-if>
    <sc-if value="{{sent}}" hint-placeholder-val="{{ false }}"><p role="status" style="margin: 0; padding: 10px 12px; border-radius: 12px; background: #EAF3E5; color: #2F5E1D; font-size: 13.5px; font-weight: 600; text-align: center">{{sentText}}</p></sc-if>
'''

BOTTOM = '''<sc-for list="{{rsvp}}" as="r" hint-placeholder-count="3"><button type="button" aria-pressed="{{r.aria}}" onClick="{{r.pick}}" style="flex: 1; min-height: 50px; border-radius: 14px; border: 1.5px solid {{r.line}}; background: {{r.bg}}; color: {{r.fg}}; font: inherit; font-size: 14px; font-weight: 600">{{r.label}}</button></sc-for>'''

JS = QR_JS + '''    const rows = [
      { k: 'ពេល', v: 'សុក្រ ៤ ធ្នូ ២០២៦ · 09:00–11:00' }, { k: 'អធិបតី', v: 'នាយករង វិចិត្រ' },
      { k: 'អ្នករៀបចំ', v: 'ដារ៉ា · ជំនួស នាយករង' }, { k: 'តួនាទីខ្ញុំ', v: 'អ្នកចូលរួម' },
      { k: 'សម្លៀកបំពាក់', v: 'ឯកសណ្ឋានផ្លូវការ' }, { k: 'ការរៀបចំ', v: 'យកទិន្នន័យជំរឿនថ្មីបំផុត' },
      { k: 'ឆ្លើយតបមុន', v: 'ព្រហ ៣ ធ្នូ 17:00' }
    ];
    const agenda = [{ t: '09:00', topic: 'ស្វាគមន៍ និងគោលបំណង' }, { t: '09:15', topic: 'កម្មវិធីសហប្រតិបត្តិការ ២០២៧' }, { t: '10:30', topic: 'ជំហានបន្ទាប់' }];
    const C = { yes: ['#3E7B27', '#EAF3E5', '#2F5E1D'], no: ['#C8161E', '#FDE8E8', '#A3121A'], del: ['#0077B6', '#E3F2FA', '#005A8C'] };
    const rsvp = [['yes', 'ចូលរួម'], ['no', 'បដិសេធ'], ['del', 'ចាត់តំណាង']].map(([id, label]) => { const on = st.rsvp === id;
      return { label, aria: on ? 'true' : 'false', line: on ? C[id][0] : '#CDD3D8', bg: on ? C[id][1] : '#FFFFFF', fg: on ? C[id][2] : '#14181F', pick: () => this.setState({ rsvp: id }) }; });
    const sentText = { yes: 'បានឆ្លើយតប៖ ចូលរួម · អ្នករៀបចំបានទទួលដំណឹង', no: 'បានបដិសេធ ជាមួយមូលហេតុ', del: 'បានចាត់តំណាង · រតនា ទទួល QR' }[st.rsvp] || '';
    const vals = { rows, agenda, rsvp, myqr: qrOf(211), mapqr: qrOf(131), isNo: st.rsvp === 'no', isDel: st.rsvp === 'del', sent: !!st.rsvp, sentText };
'''
print(screen("Invitation.dc.html", "App Invitation", BODY, JS, state="{ rsvp: '' }", bottom=BOTTOM))
