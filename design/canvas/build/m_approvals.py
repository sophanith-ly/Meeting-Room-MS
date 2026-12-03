from mshell import screen, backbar, CARD, CHIP, BTN, BTN2

BODY = '''    ''' + backbar("សំណើរង់ចាំអនុម័ត", "Home.dc.html", "រំលឹកក្រោយ ៤ ម៉ោង រួចបញ្ជូនអ្នកបម្រុង") + '''
    <sc-for list="{{reqs}}" as="a" hint-placeholder-count="5">
      <article style="''' + CARD + '''; display: flex; flex-direction: column; gap: 8px; border-color: {{a.line}}; background: {{a.bg}}">
        <div style="display: flex; flex-wrap: wrap; gap: 6px"><sc-for list="{{a.chips}}" as="c" hint-placeholder-count="2"><span style="''' + CHIP + '''; background: {{c.bg}}; color: {{c.fg}}">{{c.label}}</span></sc-for></div>
        <h2 style="margin: 0; font-size: 15.5px; font-weight: 700; line-height: 1.55">{{a.title}}</h2>
        <p style="margin: 0; font-size: 13px; line-height: 1.65; color: #3B434D">{{a.meta}}</p>
        <p style="margin: 0; font-size: 12.5px; line-height: 1.65; color: #5B6470">{{a.who}}</p>
        <sc-if value="{{a.hasNote}}" hint-placeholder-val="{{ false }}"><p style="margin: 0; padding: 8px 10px; border-radius: 10px; border: 1px dashed #CDD3D8; background: #FFFFFF; font-size: 12.5px; line-height: 1.65">{{a.note}}</p></sc-if>
        <sc-if value="{{a.canAct}}" hint-placeholder-val="{{ true }}">
          <div style="display: flex; gap: 8px">
            <button type="button" onClick="{{a.reject}}" style="''' + BTN2 + '''; flex: 1; min-height: 46px; color: #C8161E">បដិសេធ</button>
            <button type="button" onClick="{{a.approve}}" style="''' + BTN + '''; flex: 2; min-height: 46px">{{a.ok}}</button>
          </div>
        </sc-if>
        <sc-if value="{{a.isOwn}}" hint-placeholder-val="{{ false }}"><p style="margin: 0; font-size: 12.5px; color: #5B6470">ការកក់របស់អ្នកផ្ទាល់ · អ្នកអនុម័តផ្សេងត្រូវសម្រេច</p></sc-if>
        <sc-if value="{{a.isDone}}" hint-placeholder-val="{{ false }}"><span style="''' + CHIP + '''; align-self: flex-start; padding: 6px 12px; background: {{a.dbg}}; color: {{a.dfg}}">{{a.dlabel}}</span></sc-if>
      </article>
    </sc-for>
'''

JS = '''    const d = st.decided;
    const CH = { urgent: ['#FDE8E8', '#A3121A', 'បន្ទាន់ · ក្នុង ២ ម៉ោង'], late: ['#FBEEE3', '#8F4510', 'រង់ចាំ ៥ ម៉ោង'], take: ['#EBEBFA', '#14147A', 'សំណើយកបន្ទប់'],
      secret: ['#EEF1F3', '#3B434D', 'ប្រជុំសម្ងាត់'], own: ['#E3F2FA', '#005A8C', 'ការកក់របស់អ្នក'], multi: ['#F5F7F8', '#4B5563', '៣ ថ្ងៃ'] };
    const raw = [
      { id: 'a1', chips: ['urgent'], title: 'ពិនិត្យលទ្ធផលជំរឿនពាក់កណ្តាលឆ្នាំ', meta: 'បាយ័ន · ថ្ងៃនេះ 14:00–16:00 · ១៨ នាក់ · ទឹក មីក្រូ', who: 'កក់ដោយ សុខា · ជំនួស ប្រធាននាយកដ្ឋានស្ថិតិប្រជាសាស្ត្រ' },
      { id: 'a2', chips: ['take'], title: 'កិច្ចប្រជុំនាយករងជាមួយ UNFPA', meta: 'មេគង្គ · សុក្រ ៤ ធ្នូ 09:00–11:00 · ១២ នាក់', who: 'ស្នើដោយ នាយករង · បន្ទប់កំពុងកក់ដោយ ប្រធាននាយកដ្ឋានស្ថិតិសេដ្ឋកិច្ច', note: 'ពេលបញ្ជាក់ អ្នកកក់មុនទទួលដំណឹង និងបន្ទប់ណែនាំ៖ អង្គរ តាព្រហ្ម', ok: 'បញ្ជាក់ការយក' },
      { id: 'a3', chips: ['late', 'secret'], title: 'ប្រជុំសម្ងាត់', meta: 'អង្គរ · ច័ន្ទ ៧ ធ្នូ 08:30–10:00 · ៦ នាក់', who: 'កក់ដោយ ប្រធាននាយកដ្ឋានព័ត៌មានវិទ្យា' },
      { id: 'a4', chips: ['own'], title: 'ប្រជុំក្រុមរដ្ឋបាលប្រចាំខែ', meta: 'តាព្រហ្ម · អង្គារ ៨ ធ្នូ 14:00–15:00 · ១០ នាក់', who: 'កក់ដោយ អ្នក', own: true },
      { id: 'a5', chips: ['multi'], title: 'វគ្គបណ្តុះបណ្តាលសន្ទស្សន៍តម្លៃ', meta: 'មេគង្គ · ១៤–១៦ ធ្នូ 08:00–17:00 · ៣០ នាក់', who: 'កក់ដោយ ប្រធាននាយកដ្ឋានស្ថិតិសេដ្ឋកិច្ច' }
    ];
    const reqs = raw.map(a => { const res = d[a.id]; const urgent = a.chips.includes('urgent');
      return { ...a, chips: a.chips.map(k => ({ bg: CH[k][0], fg: CH[k][1], label: CH[k][2] })), note: a.note || '', hasNote: !!a.note, ok: a.ok || 'អនុម័ត',
        canAct: !a.own && !res, isOwn: !!a.own, isDone: !!res,
        dlabel: res === 'ok' ? 'បានអនុម័ត · បានជូនដំណឹង' : 'បានបដិសេធ', dbg: res === 'ok' ? '#EAF3E5' : '#FDE8E8', dfg: res === 'ok' ? '#2F5E1D' : '#A3121A',
        bg: urgent ? '#FFFBFA' : '#FFFFFF', line: urgent ? '#F2C4C6' : '#E3E7EA',
        approve: () => this.setState({ decided: { ...d, [a.id]: 'ok' } }), reject: () => this.setState({ decided: { ...d, [a.id]: 'no' } }) }; });
    const vals = { reqs };
'''
print(screen("Approvals.dc.html", "App Approvals", BODY, JS, state="{ decided: {} }"))
