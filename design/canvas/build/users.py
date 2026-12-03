from shell import page, CARD, BTN_PRIMARY, BTN_GHOST, CHIP, TABS, tabs_js

INPUT = "min-height: 44px; box-sizing: border-box; padding: 0 12px; border: 1px solid #CDD3D8; border-radius: 10px; font: inherit; font-size: 14.5px; font-weight: 400; background: #FFFFFF; color: #14181F; width: 100%"
LABEL = "display: flex; flex-direction: column; gap: 6px; font-size: 13px; font-weight: 600; min-width: 0"
ROW = "display: flex; align-items: center; gap: 12px; padding: 12px 0; border-top: 1px solid #EEF1F3"
H2 = "margin: 0; font-size: 17px; font-weight: 700"
COLS = "grid-template-columns: minmax(220px, 1.4fr) minmax(150px, 1fr) 120px 110px minmax(180px, 1.2fr) 90px"

MAIN = '''    <header style="display: flex; flex-wrap: wrap; align-items: center; gap: 14px">
      <div style="flex: 1 1 320px; min-width: 0">
        <h1 style="margin: 0; font-size: 26px; font-weight: 700; line-height: 1.5">{{t.title}}</h1>
        <p style="margin: 0; font-size: 14.5px; color: #5B6470">{{t.sub}}</p>
      </div>
    </header>
    ''' + TABS + '''

    <sc-if value="{{tStaff}}" hint-placeholder-val="{{ true }}">
      <section style="''' + CARD + '''; display: flex; flex-direction: column; gap: 10px; overflow-x: auto">
        <div style="display: flex; flex-wrap: wrap; gap: 10px; align-items: center">
          <label style="flex: 1 1 260px; display: flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 12px; border: 1px solid #CDD3D8; border-radius: 10px">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#5B6470" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16M21 21l-4.3-4.3"></path></svg>
            <input type="search" placeholder="{{t.search}}" aria-label="{{t.search}}" style="flex: 1; min-width: 0; border: 0; outline: 0; font: inherit; font-size: 14px">
          </label>
          <select aria-label="{{t.dept}}" style="''' + INPUT + '''; width: 230px"><option>{{t.allDept}}</option></select>
          <select aria-label="{{t.rank}}" style="''' + INPUT + '''; width: 190px"><option>{{t.allRank}}</option></select>
          <span style="font-size: 13px; color: #5B6470">{{t.count}}</span>
        </div>
        <div style="display: grid; ''' + COLS + '''; gap: 12px; min-width: 980px; font-size: 12px; font-weight: 600; color: #5B6470; padding: 4px 0"><span>{{t.cName}}</span><span>{{t.cDept}}</span><span>{{t.cPhone}}</span><span>Telegram</span><span>{{t.cPerm}}</span><span>{{t.cState}}</span></div>
        <sc-for list="{{staff}}" as="p" hint-placeholder-count="7">
          <div style="display: grid; ''' + COLS + '''; gap: 12px; min-width: 980px; align-items: center; padding: 10px 0; border-top: 1px solid #EEF1F3; opacity: {{p.op}}">
            <span style="display: flex; align-items: center; gap: 10px; min-width: 0">
              <span style="width: 38px; height: 46px; border-radius: 8px; background: #EBEBFA; color: #14147A; font-size: 13px; font-weight: 700; display: flex; align-items: center; justify-content: center; flex: none">{{p.ini}}</span>
              <span style="min-width: 0"><span style="display: block; font-size: 14px; font-weight: 600">{{p.name}}</span><span style="display: block; font-size: 12px; color: #5B6470">{{p.rank}}</span></span>
            </span>
            <span style="font-size: 13px; color: #3B434D; line-height: 1.6">{{p.dept}}</span>
            <span style="font-size: 13px">{{p.phone}}</span>
            <span style="''' + CHIP + '''; justify-self: start; background: {{p.tbg}}; color: {{p.tfg}}">{{p.tg}}</span>
            <span style="display: flex; flex-wrap: wrap; gap: 4px"><sc-for list="{{p.perms}}" as="x" hint-placeholder-count="2"><span style="''' + CHIP + '''; background: #F5F7F8; color: #3B434D; font-size: 11.5px">{{x}}</span></sc-for></span>
            <span style="''' + CHIP + '''; justify-self: start; background: {{p.sbg}}; color: {{p.sfg}}">{{p.state}}</span>
          </div>
        </sc-for>
      </section>
    </sc-if>

    <sc-if value="{{tImport}}" hint-placeholder-val="{{ false }}">
      <div style="display: flex; flex-wrap: wrap; gap: 20px; align-items: flex-start">
        <section style="flex: 1 1 360px; min-width: 0; ''' + CARD + '''; display: flex; flex-direction: column; gap: 12px">
          <h2 style="''' + H2 + '''">{{t.impH}}</h2>
          <ol style="margin: 0; padding-left: 20px; font-size: 13.5px; line-height: 1.8; color: #3B434D"><sc-for list="{{impSteps}}" as="s" hint-placeholder-count="4"><li>{{s}}</li></sc-for></ol>
          <div style="border: 1.5px dashed #CDD3D8; border-radius: 14px; padding: 18px; display: flex; flex-direction: column; align-items: center; gap: 10px; text-align: center">
            <span style="width: 44px; height: 44px; border-radius: 10px; background: #EAF3E5; color: #2F5E1D; font-size: 12px; font-weight: 700; display: flex; align-items: center; justify-content: center">XLSX</span>
            <span style="font-size: 14px; font-weight: 600">nis_staff_2026-12.xlsx</span>
            <span style="font-size: 12.5px; color: #5B6470">{{t.fileMeta}}</span>
            <div style="display: flex; gap: 8px"><button type="button" style="''' + BTN_GHOST + '''; min-height: 40px">{{t.template}}</button><button type="button" style="''' + BTN_GHOST + '''; min-height: 40px">{{t.other}}</button></div>
          </div>
        </section>
        <section style="flex: 999 1 520px; min-width: 0; ''' + CARD + '''; display: flex; flex-direction: column; gap: 10px">
          <h2 style="''' + H2 + '''">{{t.check}}</h2>
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 10px">
            <sc-for list="{{impStats}}" as="r" hint-placeholder-count="4"><div style="padding: 10px 12px; border-radius: 12px; background: {{r.bg}}"><span style="display: block; font-size: 24px; font-weight: 700; color: {{r.fg}}">{{r.n}}</span><span style="font-size: 12.5px; color: #3B434D">{{r.label}}</span></div></sc-for>
          </div>
          <sc-for list="{{issues}}" as="i" hint-placeholder-count="4">
            <div style="''' + ROW + '''">
              <span style="''' + CHIP + '''; flex: none; background: {{i.bg}}; color: {{i.fg}}">{{i.kind}}</span>
              <span style="flex: 1; font-size: 13.5px; line-height: 1.6">{{i.text}}</span>
              <button type="button" style="''' + BTN_GHOST + '''; min-height: 36px">{{i.fix}}</button>
            </div>
          </sc-for>
          <div style="display: flex; justify-content: flex-end; gap: 10px; padding-top: 10px; border-top: 1px solid #E3E7EA">
            <button type="button" style="''' + BTN_GHOST + '''">{{t.cancel}}</button>
            <button type="button" style="''' + BTN_PRIMARY + '''">{{t.apply}}</button>
          </div>
        </section>
      </div>
    </sc-if>

    <sc-if value="{{tPerm}}" hint-placeholder-val="{{ false }}">
      <div style="display: flex; flex-wrap: wrap; gap: 20px; align-items: flex-start">
        <section style="flex: 999 1 520px; min-width: 0; ''' + CARD + '''; display: flex; flex-direction: column; gap: 4px">
          <div style="display: flex; align-items: center; gap: 10px"><h2 style="''' + H2 + '''; flex: 1">{{t.grants}}</h2><button type="button" style="''' + BTN_PRIMARY + '''; min-height: 40px">{{t.addGrant}}</button></div>
          <sc-for list="{{grants}}" as="g" hint-placeholder-count="5">
            <div style="''' + ROW + '''">
              <span style="flex: 1; min-width: 0"><span style="display: block; font-size: 14px; font-weight: 600">{{g.who}}</span><span style="display: block; font-size: 12.5px; color: #5B6470">{{g.by}}</span></span>
              <span style="''' + CHIP + '''; background: {{g.bg}}; color: {{g.fg}}">{{g.what}}</span>
              <button type="button" aria-label="{{t.remove}}" style="''' + BTN_GHOST + '''; min-height: 36px; color: #C8161E">{{t.remove}}</button>
            </div>
          </sc-for>
        </section>
        <section style="flex: 1 1 360px; min-width: 0; ''' + CARD + '''; display: flex; flex-direction: column; gap: 10px">
          <h2 style="''' + H2 + '''">{{t.acting}}</h2>
          <p style="margin: 0; font-size: 13px; color: #5B6470; line-height: 1.7">{{t.actingNote}}</p>
          <div style="padding: 12px 14px; border-radius: 12px; background: #FBEEE3; display: flex; flex-direction: column; gap: 2px">
            <strong style="font-size: 14px">{{t.actNow}}</strong><span style="font-size: 13px; color: #5C2D0B">{{t.actNowSub}}</span>
          </div>
          <label style="''' + LABEL + '''">{{t.fPerson}}<select style="''' + INPUT + '''"><option>{{t.vPerson}}</option></select></label>
          <label style="''' + LABEL + '''">{{t.fActAs}}<select style="''' + INPUT + '''"><option>{{t.vActAs}}</option></select></label>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px">
            <label style="''' + LABEL + '''">{{t.fFrom}}<input type="text" value="{{t.vFrom}}" style="''' + INPUT + '''"></label>
            <label style="''' + LABEL + '''">{{t.fTo}}<input type="text" value="{{t.vTo}}" style="''' + INPUT + '''"></label>
          </div>
          <button type="button" style="''' + BTN_PRIMARY + '''">{{t.saveAct}}</button>
        </section>
      </div>
    </sc-if>

    <sc-if value="{{tLeave}}" hint-placeholder-val="{{ false }}">
      <section style="''' + CARD + '''; display: flex; flex-direction: column; gap: 14px; max-width: 860px">
        <h2 style="''' + H2 + '''">{{t.leaveH}}</h2>
        <div style="display: flex; align-items: center; gap: 12px; padding: 12px 14px; border: 1px solid #E3E7EA; border-radius: 12px">
          <span style="width: 40px; height: 48px; border-radius: 8px; background: #EBEBFA; color: #14147A; font-size: 13px; font-weight: 700; display: flex; align-items: center; justify-content: center">ស៊ី</span>
          <span style="flex: 1"><span style="display: block; font-size: 15px; font-weight: 700">{{t.leaver}}</span><span style="display: block; font-size: 13px; color: #5B6470">{{t.leaverSub}}</span></span>
        </div>
        <span style="font-size: 13px; font-weight: 600">{{t.toMove}}</span>
        <sc-for list="{{moves}}" as="m" hint-placeholder-count="4">
          <div style="display: grid; grid-template-columns: 1fr 260px; gap: 12px; align-items: center">
            <span style="font-size: 14px">{{m.what}}</span>
            <select aria-label="{{t.moveTo}}" style="''' + INPUT + '''"><option>{{m.to}}</option></select>
          </div>
        </sc-for>
        <p style="margin: 0; padding: 10px 12px; border-radius: 10px; background: #F5F7F8; font-size: 13px; line-height: 1.7; color: #3B434D">{{t.leaveNote}}</p>
        <div style="display: flex; justify-content: flex-end; gap: 10px"><button type="button" style="''' + BTN_GHOST + '''">{{t.cancel}}</button><button type="button" style="''' + BTN_PRIMARY + '''; background: #C8161E">{{t.deactivate}}</button></div>
      </section>
    </sc-if>

    <sc-if value="{{tAudit}}" hint-placeholder-val="{{ false }}">
      <section style="''' + CARD + '''; display: flex; flex-direction: column; gap: 4px">
        <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 10px"><h2 style="''' + H2 + '''; flex: 1">{{t.audit}}</h2><button type="button" style="''' + BTN_GHOST + '''; min-height: 40px">{{t.export}}</button></div>
        <p style="margin: 0 0 6px; font-size: 13px; color: #5B6470">{{t.auditNote}}</p>
        <sc-for list="{{audit}}" as="a" hint-placeholder-count="6">
          <div style="''' + ROW + '''; font-size: 13.5px">
            <span style="width: 120px; flex: none; color: #5B6470">{{a.when}}</span>
            <span style="width: 150px; flex: none; font-weight: 600">{{a.who}}</span>
            <span style="flex: 1; line-height: 1.6">{{a.what}}</span>
          </div>
        </sc-for>
      </section>
    </sc-if>
'''

JS = r'''
    const en = st.lang === 'en';
    const t = en ? {
      title: 'Users', sub: 'Staff list from Excel, permissions, acting leaders and leavers', search: 'Search name, phone or email', dept: 'Department', allDept: 'All departments',
      rank: 'Rank', allRank: 'All ranks', count: '300 staff · 286 linked to Telegram', cName: 'Name and rank', cDept: 'Department / office', cPhone: 'Phone', cPerm: 'Permissions', cState: 'Status',
      impH: 'Import the staff list', fileMeta: '300 rows · 296 photos · uploaded 3 Dec 15:40', template: 'Download template', other: 'Choose another file',
      check: 'Check before import', cancel: 'Cancel', apply: 'Import 297 rows',
      grants: 'Granted permissions', addGrant: '+ Grant permission', remove: 'Remove',
      acting: 'Acting leaders', actingNote: 'While a leader is away, the Admin can give someone the leader\'s rights for a set period. They end automatically.',
      actNow: 'Vichet is Acting Director General', actNowSub: '3–4 Dec 2026 · DG on mission in Siem Reap',
      fPerson: 'Person', vPerson: 'Sophea · Deputy Director General', fActAs: 'Acting as', vActAs: 'Director General', fFrom: 'From', vFrom: '14 Dec 2026', fTo: 'To', vTo: '18 Dec 2026', saveAct: 'Save acting period',
      leaveH: 'Staff who left or moved', leaver: 'Sinat', leaverSub: 'Officer · Economic Statistics · leaving 31 Dec 2026', toMove: 'Move their items to',
      moveTo: 'Move to', leaveNote: 'The account is switched off, not deleted. Past meetings, minutes and attendance keep the person\'s name.',
      deactivate: 'Switch off the account', audit: 'Activity log', export: 'Export', auditNote: 'Important actions are recorded and cannot be edited.'
    } : {
      title: 'អ្នកប្រើប្រាស់', sub: 'បញ្ជីបុគ្គលិកពី Excel សិទ្ធិ ថ្នាក់ដឹកនាំស្តីទី និងបុគ្គលិកចាកចេញ', search: 'ស្វែងរកឈ្មោះ ទូរស័ព្ទ ឬ Email', dept: 'នាយកដ្ឋាន', allDept: 'គ្រប់នាយកដ្ឋាន',
      rank: 'ឋានៈ', allRank: 'គ្រប់ឋានៈ', count: 'បុគ្គលិក ៣០០ នាក់ · ភ្ជាប់ Telegram ២៨៦ នាក់', cName: 'ឈ្មោះ និងឋានៈ', cDept: 'នាយកដ្ឋាន / ការិយាល័យ', cPhone: 'ទូរស័ព្ទ', cPerm: 'សិទ្ធិ', cState: 'ស្ថានភាព',
      impH: 'នាំចូលបញ្ជីបុគ្គលិក', fileMeta: '៣០០ ជួរ · រូបថត ២៩៦ · ផ្ទុក ៣ ធ្នូ 15:40', template: 'ទាញយកគំរូ Excel', other: 'ជ្រើសឯកសារផ្សេង',
      check: 'ពិនិត្យមុននាំចូល', cancel: 'បោះបង់', apply: 'នាំចូល ២៩៧ ជួរ',
      grants: 'សិទ្ធិដែលបានផ្តល់', addGrant: '+ ផ្តល់សិទ្ធិ', remove: 'ដកចេញ',
      acting: 'ថ្នាក់ដឹកនាំស្តីទី', actingNote: 'ពេលថ្នាក់ដឹកនាំអវត្តមាន Admin អាចផ្តល់សិទ្ធិរបស់ថ្នាក់ដឹកនាំទៅអ្នកផ្សេង ក្នុងរយៈពេលកំណត់។ សិទ្ធិផុតកំណត់ដោយស្វ័យប្រវត្តិ។',
      actNow: 'វិចិត្រ ជានាយកវិទ្យាស្ថានស្តីទី', actNowSub: '៣–៤ ធ្នូ ២០២៦ · នាយកបេសកកម្មនៅសៀមរាប',
      fPerson: 'បុគ្គល', vPerson: 'សុភា · នាយករង', fActAs: 'ស្តីទីជា', vActAs: 'នាយកវិទ្យាស្ថាន', fFrom: 'ចាប់ពី', vFrom: '១៤ ធ្នូ ២០២៦', fTo: 'ដល់', vTo: '១៨ ធ្នូ ២០២៦', saveAct: 'រក្សាទុករយៈពេលស្តីទី',
      leaveH: 'បុគ្គលិកចាកចេញ ឬផ្លាស់ប្តូរ', leaver: 'ស៊ីណាត', leaverSub: 'មន្ត្រី · ស្ថិតិសេដ្ឋកិច្ច · ចាកចេញ ៣១ ធ្នូ ២០២៦', toMove: 'ផ្ទេររបស់ដែលនៅសល់ទៅ',
      moveTo: 'ផ្ទេរទៅ', leaveNote: 'គណនីត្រូវបិទ មិនមែនលុបទេ។ កិច្ចប្រជុំ កំណត់ហេតុ និងវត្តមានពីមុន នៅរក្សាឈ្មោះរបស់គាត់។',
      deactivate: 'បិទគណនី', audit: 'កំណត់ត្រាសកម្មភាព', export: 'នាំចេញ', auditNote: 'សកម្មភាពសំខាន់ៗត្រូវបានកត់ត្រា ហើយមិនអាចកែប្រែបានទេ។'
    };
TABS_PLACEHOLDER
    const TG = { yes: ['#EAF3E5', '#2F5E1D', en ? 'Linked' : 'បានភ្ជាប់'], no: ['#FBEEE3', '#8F4510', en ? 'Not linked' : 'មិនទាន់ភ្ជាប់'], pw: ['#EEF1F3', '#3B434D', en ? 'Password set' : 'ប្រើពាក្យសម្ងាត់'] };
    const SS = { on: ['#EAF3E5', '#2F5E1D', en ? 'Active' : 'សកម្ម'], off: ['#EEF1F3', '#4B5563', en ? 'Off' : 'បិទ'] };
    const P = { book: en ? 'Can book' : 'កក់បាន', behalf: en ? 'Books for DG' : 'កក់ជំនួសនាយក', dept: en ? 'Books for dept.' : 'កក់សម្រាប់នាយកដ្ឋាន', approve: en ? 'Approver' : 'អ្នកអនុម័ត', admin: 'Admin', priv: en ? 'Can view private' : 'មើលព័ត៌មានឯកជន', att: en ? 'Attendance officer' : 'អ្នកចុះវត្តមាន' };
    const staff = [
      { ini: 'ឯក', name: en ? 'H.E. Director General' : 'ឯកឧត្តម នាយកវិទ្យាស្ថាន', rank: en ? 'Director General' : 'នាយកវិទ្យាស្ថាន', dept: en ? 'Directorate' : 'ថ្នាក់ដឹកនាំ', phone: '012 100 200', tg: 'yes', perms: ['book', 'admin'], s: 'on' },
      { ini: 'វិ', name: en ? 'Vichet' : 'វិចិត្រ', rank: en ? 'Deputy Director General' : 'នាយករង', dept: en ? 'Directorate' : 'ថ្នាក់ដឹកនាំ', phone: '012 300 411', tg: 'yes', perms: ['book'], s: 'on' },
      { ini: 'ដា', name: en ? 'Dara' : 'ដារ៉ា', rank: en ? 'Officer' : 'មន្ត្រី', dept: en ? 'Admin & Finance · Admin office' : 'រដ្ឋបាល និងហិរញ្ញវត្ថុ · ការិយាល័យរដ្ឋបាល', phone: '012 345 678', tg: 'yes', perms: ['behalf', 'approve', 'admin', 'priv'], s: 'on' },
      { ini: 'សុ', name: en ? 'Sokha' : 'សុខា', rank: en ? 'Head of Department' : 'ប្រធាននាយកដ្ឋាន', dept: en ? 'Demographic Statistics' : 'ស្ថិតិប្រជាសាស្ត្រ', phone: '011 222 333', tg: 'yes', perms: ['book'], s: 'on' },
      { ini: 'រ៉ា', name: en ? 'Rathana' : 'រតនា', rank: en ? 'Assistant' : 'ជំនួយការ', dept: en ? 'Admin & Finance' : 'រដ្ឋបាល និងហិរញ្ញវត្ថុ', phone: '097 555 0101', tg: 'no', perms: ['att'], s: 'on' },
      { ini: 'ហេ', name: en ? 'Heng' : 'ហេង', rank: en ? 'Officer' : 'មន្ត្រី', dept: en ? 'Economic Statistics · Prices office' : 'ស្ថិតិសេដ្ឋកិច្ច · ការិយាល័យតម្លៃ', phone: '088 909 1122', tg: 'pw', perms: ['dept'], s: 'on' },
      { ini: 'ស៊ី', name: en ? 'Sinat' : 'ស៊ីណាត', rank: en ? 'Officer' : 'មន្ត្រី', dept: en ? 'Economic Statistics' : 'ស្ថិតិសេដ្ឋកិច្ច', phone: '010 777 345', tg: 'yes', perms: [], s: 'off' }
    ].map(p => ({ ...p, perms: p.perms.map(k => P[k]), tbg: TG[p.tg][0], tfg: TG[p.tg][1], tg: TG[p.tg][2], sbg: SS[p.s][0], sfg: SS[p.s][1], state: SS[p.s][2], op: p.s === 'off' ? '0.6' : '1' }));
    const impSteps = en
      ? ['Fill the template: name, rank, department, office, phone, email, photo', 'Upload the file; photos can be inside the Excel or a folder named by phone number', 'Check the problems the system finds', 'Import: new staff are added, changes are updated, missing staff are flagged']
      : ['បំពេញគំរូ៖ ឈ្មោះ ឋានៈ នាយកដ្ឋាន ការិយាល័យ ទូរស័ព្ទ Email រូបថត', 'ផ្ទុកឯកសារ៖ រូបថតនៅក្នុង Excel ឬថតដាក់ឈ្មោះតាមលេខទូរស័ព្ទ', 'ពិនិត្យបញ្ហាដែលប្រព័ន្ធរកឃើញ', 'នាំចូល៖ បុគ្គលិកថ្មីត្រូវបន្ថែម ការប្តូរត្រូវធ្វើបច្ចុប្បន្នភាព បុគ្គលិកបាត់ត្រូវសម្គាល់'];
    const impStats = [['២៩៧', en ? 'Ready' : 'រួចរាល់', '#EAF3E5', '#2F5E1D'], ['៥', en ? 'New staff' : 'បុគ្គលិកថ្មី', '#E3F2FA', '#005A8C'], ['១២', en ? 'Changed' : 'មានការប្តូរ', '#EBEBFA', '#14147A'], ['៣', en ? 'Need fixing' : 'ត្រូវកែ', '#FDE8E8', '#A3121A']].map(([n, label, bg, fg]) => ({ n, label, bg, fg }));
    const IK = { err: ['#FDE8E8', '#A3121A', en ? 'Error' : 'កំហុស'], warn: ['#FBEEE3', '#8F4510', en ? 'Check' : 'ពិនិត្យ'] };
    const issues = [
      { k: 'err', text: en ? 'Row 48: phone 012 345 678 is already used by Dara' : 'ជួរ ៤៨៖ លេខ 012 345 678 ត្រូវបានប្រើរួចដោយ ដារ៉ា', fix: en ? 'Fix' : 'កែ' },
      { k: 'err', text: en ? 'Row 112: department "Stat Econ" not found' : 'ជួរ ១១២៖ រកមិនឃើញនាយកដ្ឋាន «Stat Econ»', fix: en ? 'Match' : 'ផ្គូផ្គង' },
      { k: 'err', text: en ? 'Row 230: rank is empty' : 'ជួរ ២៣០៖ គ្មានឋានៈ', fix: en ? 'Fix' : 'កែ' },
      { k: 'warn', text: en ? 'Sinat is not in the new file: switch off the account?' : 'ស៊ីណាត មិនមានក្នុងឯកសារថ្មី៖ បិទគណនី?', fix: en ? 'Review' : 'ពិនិត្យ' }
    ].map(i => ({ ...i, bg: IK[i.k][0], fg: IK[i.k][1], kind: IK[i.k][2] }));
    const GK = { behalf: ['#EBEBFA', '#14147A'], dept: ['#E3F2FA', '#005A8C'], approve: ['#FBEEE3', '#8F4510'], priv: ['#EEF1F3', '#3B434D'] };
    const grants = [
      { who: en ? 'Dara' : 'ដារ៉ា', by: en ? 'Given by the Director General' : 'ផ្តល់ដោយ នាយកវិទ្យាស្ថាន', k: 'behalf', what: P.behalf },
      { who: en ? 'Heng' : 'ហេង', by: en ? 'Given by the Head of Economic Statistics' : 'ផ្តល់ដោយ ប្រធាននាយកដ្ឋានស្ថិតិសេដ្ឋកិច្ច', k: 'dept', what: P.dept },
      { who: en ? 'Dara' : 'ដារ៉ា', by: en ? 'Given by the Admin' : 'ផ្តល់ដោយ Admin', k: 'approve', what: P.approve },
      { who: en ? 'Chanthy' : 'ចាន់ធី', by: en ? 'Given by the Director General (DG calendar)' : 'ផ្តល់ដោយ នាយកវិទ្យាស្ថាន (ប្រតិទិនផ្ទាល់ខ្លួន)', k: 'priv', what: P.priv },
      { who: en ? 'Dara' : 'ដារ៉ា', by: en ? 'Given by the Admin' : 'ផ្តល់ដោយ Admin', k: 'priv', what: P.priv }
    ].map(g => ({ ...g, bg: GK[g.k][0], fg: GK[g.k][1] }));
    const moves = [
      { what: en ? '2 upcoming bookings' : 'ការកក់ខាងមុខ ២', to: en ? 'Heng (same office)' : 'ហេង (ការិយាល័យដដែល)' },
      { what: en ? '3 open follow-up tasks' : 'ការងារតាមដានមិនទាន់រួច ៣', to: en ? 'Heng (same office)' : 'ហេង (ការិយាល័យដដែល)' },
      { what: en ? 'Organizer of 1 recurring meeting' : 'អ្នករៀបចំកិច្ចប្រជុំប្រចាំ ១', to: en ? 'Head of Economic Statistics' : 'ប្រធាននាយកដ្ឋានស្ថិតិសេដ្ឋកិច្ច' }
    ];
    const audit = [
      { when: en ? '3 Dec 15:42' : '៣ ធ្នូ 15:42', who: en ? 'Dara' : 'ដារ៉ា', what: en ? 'Approved "Census results review" (Bayon, 3 Dec 14:00)' : 'បានអនុម័ត «ពិនិត្យលទ្ធផលជំរឿន» (បាយ័ន ៣ ធ្នូ 14:00)' },
      { when: en ? '3 Dec 14:10' : '៣ ធ្នូ 14:10', who: en ? 'Chanthy' : 'ចាន់ធី', what: en ? 'Saved minutes v3 of "Weekly leadership meeting"' : 'រក្សាទុកកំណត់ហេតុ v3 «ប្រជុំប្រចាំសប្តាហ៍ថ្នាក់ដឹកនាំ»' },
      { when: en ? '3 Dec 10:41' : '៣ ធ្នូ 10:41', who: en ? 'Rathana' : 'រតនា', what: en ? 'Scanned attendance: Sokha (late 11 min)' : 'ស្កេនវត្តមាន៖ សុខា (យឺត ១១ នាទី)' },
      { when: en ? '2 Dec 16:05' : '២ ធ្នូ 16:05', who: 'Admin', what: en ? 'Made Vichet Acting Director General, 3–4 Dec' : 'តែងតាំង វិចិត្រ ជានាយកស្តីទី ៣–៤ ធ្នូ' },
      { when: en ? '2 Dec 09:12' : '២ ធ្នូ 09:12', who: en ? 'Sokha' : 'សុខា', what: en ? 'Viewed confidential file "Census report.pdf"' : 'បានមើលឯកសារសម្ងាត់ «របាយការណ៍ជំរឿន.pdf»' },
      { when: en ? '1 Dec 15:20' : '១ ធ្នូ 15:20', who: en ? 'Dara' : 'ដារ៉ា', what: en ? 'Changed meeting time 10:00 → 10:30 (sent for re-approval)' : 'ប្តូរម៉ោង 10:00 → 10:30 (ស្នើអនុម័តឡើងវិញ)' }
    ];
    const vals = { t, tabs, staff, impSteps, impStats, issues, grants, moves, audit,
      tStaff: st.tab === 'staff', tImport: st.tab === 'import', tPerm: st.tab === 'perm', tLeave: st.tab === 'leave', tAudit: st.tab === 'audit' };
'''

tj = tabs_js("tab", [("staff", "បុគ្គលិក"), ("import", "នាំចូល Excel"), ("perm", "សិទ្ធិ & ស្តីទី"), ("leave", "ចាកចេញ / ផ្ទេរ"), ("audit", "កំណត់ត្រាសកម្មភាព")])
tj = tj.replace("].map(t =>", "].map(x => (en ? { ...x, label: { staff: 'Staff', import: 'Excel import', perm: 'Permissions & acting', leave: 'Leavers', audit: 'Activity log' }[x.id] } : x)).map(t =>")
JS = JS.replace("TABS_PLACEHOLDER", tj)

print(page("Users.dc.html", "Web Users", MAIN, JS, state="{ tab: 'staff' }", height=1000))
