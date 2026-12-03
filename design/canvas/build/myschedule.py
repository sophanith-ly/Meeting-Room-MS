from shell import page, CARD, BTN_PRIMARY, BTN_GHOST, CHIP

INPUT = "min-height: 44px; box-sizing: border-box; padding: 0 12px; border: 1px solid #CDD3D8; border-radius: 10px; font: inherit; font-size: 14.5px; font-weight: 400; background: #FFFFFF; color: #14181F; width: 100%"
LABEL = "display: flex; flex-direction: column; gap: 6px; font-size: 13px; font-weight: 600; min-width: 0"
GRID2 = "display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 12px"
SEG = '''<div role="group" style="display: flex; flex-wrap: wrap; gap: 4px; padding: 4px; background: #E9EDF0; border-radius: 12px">
              <sc-for list="{{%s}}" as="o" hint-placeholder-count="4"><button type="button" aria-pressed="{{o.aria}}" onClick="{{o.pick}}" style="flex: 1 1 auto; min-height: 38px; padding: 0 12px; border: 0; border-radius: 9px; background: {{o.bg}}; color: {{o.fg}}; font: inherit; font-size: 13.5px; font-weight: {{o.weight}}">{{o.label}}</button></sc-for>
            </div>'''
SECTION_H = "margin: 6px 0 0; padding-top: 12px; border-top: 1px solid #EEF1F3; font-size: 13px; font-weight: 700; color: #3B434D; letter-spacing: 0.2px"

MAIN = '''    <header style="display: flex; flex-wrap: wrap; align-items: center; gap: 14px">
      <div style="flex: 1 1 320px; min-width: 0">
        <h1 style="margin: 0; font-size: 26px; font-weight: 700; line-height: 1.5">{{t.title}}</h1>
        <p style="margin: 0; font-size: 14.5px; color: #5B6470">{{t.sub}}</p>
      </div>
      <div role="group" aria-label="{{t.filter}}" style="display: flex; flex-wrap: wrap; gap: 6px">
        <sc-for list="{{filters}}" as="f" hint-placeholder-count="5"><button type="button" aria-pressed="{{f.aria}}" onClick="{{f.pick}}" style="min-height: 38px; padding: 0 12px; border-radius: 999px; border: 1px solid {{f.line}}; background: {{f.bg}}; color: {{f.fg}}; font: inherit; font-size: 13px; font-weight: 600; display: inline-flex; align-items: center; gap: 6px"><span style="width: 8px; height: 8px; border-radius: 50%; background: {{f.dot}}"></span>{{f.label}}</button></sc-for>
      </div>
      <a href="Leaders.dc.html" style="''' + BTN_GHOST + '''">{{t.leaders}}</a>
    </header>

    <div style="display: flex; flex-wrap: wrap; gap: 20px; align-items: flex-start">
      <section aria-labelledby="wk" style="flex: 999 1 520px; min-width: 0; ''' + CARD + '''; display: flex; flex-direction: column; gap: 6px">
        <div style="display: flex; align-items: center; gap: 8px">
          <h2 id="wk" style="margin: 0; font-size: 17px; font-weight: 700; flex: 1">{{t.week}}</h2>
          <button type="button" aria-label="{{t.prev}}" style="''' + BTN_GHOST + '''; width: 40px; min-height: 40px; padding: 0"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"></path></svg></button>
          <button type="button" aria-label="{{t.next}}" style="''' + BTN_GHOST + '''; width: 40px; min-height: 40px; padding: 0"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"></path></svg></button>
        </div>
        <sc-for list="{{days}}" as="d" hint-placeholder-count="4">
          <div style="display: flex; flex-direction: column; gap: 8px; padding-top: 12px">
            <h3 style="margin: 0; font-size: 13.5px; font-weight: 700; color: {{d.color}}">{{d.label}}</h3>
            <sc-for list="{{d.items}}" as="e" hint-placeholder-count="2">
              <button type="button" onClick="{{e.pick}}" style="text-align: left; font: inherit; color: #14181F; display: flex; gap: 12px; align-items: stretch; padding: 12px 14px; border-radius: 14px; border: 1px solid {{e.line}}; background: {{e.bg}}; width: 100%">
                <span style="width: 4px; flex: none; border-radius: 4px; background: {{e.color}}"></span>
                <span style="width: 92px; flex: none; font-size: 13.5px; font-weight: 700; line-height: 1.6">{{e.time}}</span>
                <span style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px">
                  <span style="font-size: 14.5px; font-weight: 600; line-height: 1.6">{{e.title}}</span>
                  <span style="font-size: 12.5px; color: #5B6470; line-height: 1.6">{{e.place}}</span>
                  <span style="display: flex; flex-wrap: wrap; gap: 6px">
                    <span style="''' + CHIP + '''; background: {{e.soft}}; color: {{e.ink}}">{{e.type}}</span>
                    <span style="''' + CHIP + '''; background: #F5F7F8; color: #4B5563">{{e.privacy}}</span>
                    <span style="''' + CHIP + '''; background: #FFFFFF; border: 1px solid #E3E7EA; color: #4B5563">{{e.source}}</span>
                    <sc-if value="{{e.todo}}" hint-placeholder-val="{{ false }}"><span style="''' + CHIP + '''; background: #FBEEE3; color: #8F4510">{{t.needSummary}}</span></sc-if>
                  </span>
                </span>
              </button>
            </sc-for>
          </div>
        </sc-for>
        <div style="margin-top: 10px; padding: 12px 14px; border-radius: 12px; background: #F5F7F8; font-size: 13px; line-height: 1.7; color: #3B434D">{{t.digest}}</div>
      </section>

      <section aria-labelledby="fm" style="flex: 1 1 400px; min-width: 0; ''' + CARD + '''; display: flex; flex-direction: column; gap: 12px">
        <sc-if value="{{isForm}}" hint-placeholder-val="{{ true }}">
          <div style="display: flex; flex-direction: column; gap: 12px">
            <h2 id="fm" style="margin: 0; font-size: 18px; font-weight: 700">{{t.formTitle}}</h2>
            <span style="font-size: 13px; font-weight: 600">{{t.fType}}</span>
            ''' + (SEG.replace("%s", "types")) + '''
            <label style="''' + LABEL + '''">{{t.fFor}}<select style="''' + INPUT + '''"><option>{{t.vFor}}</option><option>{{t.vSelf}}</option></select></label>
            <p style="margin: -4px 0 0; font-size: 12.5px; color: #5B6470">{{t.forNote}}</p>
            <label style="''' + LABEL + '''">{{t.fTopic}} *<input type="text" value="{{t.vTopic}}" style="''' + INPUT + '''"></label>
            <div style="''' + GRID2 + '''">
              <label style="''' + LABEL + '''">{{t.fDate}}<input type="text" value="{{t.vDate}}" style="''' + INPUT + '''"></label>
              <label style="''' + LABEL + '''">{{t.fTime}}<input type="text" value="14:00 – 16:00" style="''' + INPUT + '''"></label>
              <label style="''' + LABEL + '''">{{t.fRepeat}}<select style="''' + INPUT + '''"><option>{{t.vRepeat}}</option></select></label>
            </div>
            <span style="font-size: 13px; font-weight: 600">{{t.fPrivacy}}</span>
            ''' + (SEG.replace("%s", "privacy")) + '''
            <sc-if value="{{deptOnly}}" hint-placeholder-val="{{ false }}"><div style="display: flex; flex-direction: column; gap: 8px">
              <span style="font-size: 13px; font-weight: 600">{{t.fWho}}</span>
              <div style="display: flex; flex-wrap: wrap; gap: 6px"><sc-for list="{{depts}}" as="d" hint-placeholder-count="5"><button type="button" aria-pressed="{{d.aria}}" onClick="{{d.toggle}}" style="min-height: 38px; padding: 0 12px; border-radius: 999px; border: 1px solid {{d.line}}; background: {{d.bg}}; color: {{d.fg}}; font: inherit; font-size: 13px">{{d.label}}</button></sc-for></div>
              <button type="button" onClick="{{mine}}" style="align-self: flex-start; min-height: 36px; padding: 0 4px; border: 0; background: transparent; font: inherit; font-size: 13px; font-weight: 600; color: #1A1A96">{{t.vMine}}</button>
            </div></sc-if>
            <p style="margin: -4px 0 0; font-size: 12.5px; line-height: 1.7; color: #5B6470">{{privNote}}</p>

            <h3 style="''' + SECTION_H + '''">{{t.sPlace}}</h3>
            <sc-if value="{{isExternal}}" hint-placeholder-val="{{ true }}">
              <div style="display: flex; gap: 12px; align-items: flex-end">
                <div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 12px">
                  <label style="''' + LABEL + '''">{{t.fAddr}}<input type="text" value="{{t.vAddr}}" style="''' + INPUT + '''"></label>
                  <label style="''' + LABEL + '''">Google Map<input type="url" value="https://maps.app.goo.gl/..." style="''' + INPUT + '''"></label>
                </div>
                <svg width="88" height="88" viewBox="-10 -10 230 230" role="img" aria-label="QR" style="flex: none; border: 1px solid #E3E7EA; border-radius: 8px"><sc-for list="{{qr}}" as="c" hint-placeholder-count="200"><rect x="{{c.x}}" y="{{c.y}}" width="10" height="10" fill="#14181F"></rect></sc-for></svg>
              </div>
            </sc-if>
            <sc-if value="{{isOnline}}" hint-placeholder-val="{{ false }}"><label style="''' + LABEL + '''">{{t.fLink}}<input type="url" value="https://meet.google.com/abc-defg-hij" style="''' + INPUT + '''"></label></sc-if>
            <div style="''' + GRID2 + '''">
              <label style="''' + LABEL + '''">{{t.fContact}}<input type="text" value="{{t.vContact}}" style="''' + INPUT + '''"></label>
              <label style="''' + LABEL + '''">{{t.fDress}}<input type="text" value="{{t.vDress}}" style="''' + INPUT + '''"></label>
            </div>

            <h3 style="''' + SECTION_H + '''">{{t.sPeople}}</h3>
            <sc-for list="{{guests}}" as="g" hint-placeholder-count="2">
              <div style="display: grid; grid-template-columns: 130px 1fr; gap: 8px">
                <select aria-label="{{t.honor}}" style="''' + INPUT + '''"><option>{{g.h}}</option><option>ឯកឧត្តម</option><option>លោកជំទាវ</option><option>លោក</option><option>លោកស្រី</option><option>បណ្ឌិត</option></select>
                <input type="text" value="{{g.n}}" aria-label="{{t.gName}}" style="''' + INPUT + '''">
              </div>
            </sc-for>
            <button type="button" style="''' + BTN_GHOST + '''; min-height: 38px; align-self: flex-start">{{t.addGuest}}</button>

            <h3 style="''' + SECTION_H + '''">{{t.sPrep}}</h3>
            <sc-for list="{{check}}" as="c" hint-placeholder-count="3"><label style="display: flex; align-items: center; gap: 10px; min-height: 40px; font-size: 14px"><input type="checkbox" style="width: 18px; height: 18px; accent-color: {{accent}}">{{c}}</label></sc-for>
            <label style="''' + LABEL + '''">{{t.fDrive}}<input type="url" value="https://drive.google.com/..." style="''' + INPUT + '''"></label>
            <p style="margin: -4px 0 0; padding: 8px 10px; border-radius: 10px; background: #FBEEE3; color: #5C2D0B; font-size: 12.5px; line-height: 1.7">{{t.driveWarn}}</p>
            <span style="font-size: 13px; font-weight: 600">{{t.fRemind}}</span>
            <div style="display: flex; flex-wrap: wrap; gap: 6px"><sc-for list="{{reminders}}" as="r" hint-placeholder-count="4"><button type="button" aria-pressed="{{r.aria}}" onClick="{{r.toggle}}" style="min-height: 36px; padding: 0 12px; border-radius: 999px; border: 1px solid {{r.line}}; background: {{r.bg}}; color: {{r.fg}}; font: inherit; font-size: 13px; font-weight: 500">{{r.label}}</button></sc-for></div>
            <div style="display: flex; gap: 10px; justify-content: flex-end; padding-top: 10px; border-top: 1px solid #E3E7EA">
              <button type="button" style="''' + BTN_GHOST + '''">{{t.cancel}}</button>
              <button type="button" style="''' + BTN_PRIMARY + '''">{{t.save}}</button>
            </div>
          </div>
        </sc-if>

        <sc-if value="{{isAfter}}" hint-placeholder-val="{{ false }}">
          <div style="display: flex; flex-direction: column; gap: 12px">
            <button type="button" onClick="{{toForm}}" style="align-self: flex-start; min-height: 36px; padding: 0 8px 0 2px; border: 0; background: transparent; font: inherit; font-size: 14px; font-weight: 600; color: #1A1A96; display: flex; align-items: center; gap: 4px"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"></path></svg>{{t.newLog}}</button>
            <h2 style="margin: 0; font-size: 18px; font-weight: 700">{{t.afterTitle}}</h2>
            <p style="margin: 0; font-size: 13.5px; color: #5B6470">{{t.afterSub}}</p>
            <label style="''' + LABEL + '''">{{t.fSummary}}<textarea rows="5" style="''' + INPUT + '''; padding: 10px 12px; line-height: 1.7">{{t.vSummary}}</textarea></label>
            <span style="font-size: 13px; font-weight: 600">{{t.fActions}}</span>
            <sc-for list="{{afterActs}}" as="a" hint-placeholder-count="2">
              <div style="display: grid; grid-template-columns: 1fr 140px 100px; gap: 8px">
                <input type="text" value="{{a.task}}" aria-label="{{t.fActions}}" style="''' + INPUT + '''"><input type="text" value="{{a.owner}}" style="''' + INPUT + '''"><input type="text" value="{{a.due}}" style="''' + INPUT + '''">
              </div>
            </sc-for>
            <button type="button" style="''' + BTN_GHOST + '''; min-height: 38px; align-self: flex-start">{{t.addAction}}</button>
            <div style="border: 1.5px dashed #CDD3D8; border-radius: 14px; padding: 16px; display: flex; align-items: center; gap: 12px">
              <span style="width: 40px; height: 40px; border-radius: 10px; background: #FDE8E8; color: #A3121A; font-size: 11px; font-weight: 700; display: flex; align-items: center; justify-content: center; flex: none">PDF</span>
              <span style="flex: 1; font-size: 13.5px; line-height: 1.7"><strong>{{t.signed}}</strong><br><span style="color: #5B6470">{{t.signedNote}}</span></span>
              <button type="button" style="''' + BTN_GHOST + '''; min-height: 40px">{{t.pick}}</button>
            </div>
            <div style="display: flex; justify-content: flex-end"><button type="button" style="''' + BTN_PRIMARY + '''">{{t.saveAfter}}</button></div>
          </div>
        </sc-if>
      </section>
    </div>
'''

JS = r'''
    const en = st.lang === 'en';
    const t = en ? {
      title: 'My schedule', sub: 'Your bookings, accepted invitations and personal entries in one place', filter: 'Filter by type', leaders: 'Leaders\' calendar',
      week: 'This week · 30 Nov – 4 Dec 2026', prev: 'Previous week', next: 'Next week', needSummary: 'Add summary',
      digest: 'Every day at 06:00 you get a Telegram summary of the day. You also get a reminder before each meeting at the time you choose.',
      formTitle: 'Log a meeting', fType: 'Type', fFor: 'Entry for', vFor: 'H.E. Director General (I am the assistant)', vSelf: 'Myself',
      forNote: 'When you log for a leader, the leader gets a Telegram message.', fTopic: 'Topic', vTopic: 'Workshop on the 2027 national statistics plan',
      fDate: 'Date', vDate: 'Mon 7 Dec 2026', fTime: 'Time', fRepeat: 'Repeat', vRepeat: 'Does not repeat', fPrivacy: 'Who can see it',
      fWho: 'Departments that can see (choose one or more)', vMine: 'Choose the departments I oversee',
      sPlace: 'Place and contact', fAddr: 'Address', vAddr: 'Ministry of Planning, hall B, Phnom Penh', fLink: 'Online link',
      fContact: 'Coordinator', vContact: 'Mr. Rith · 012 888 456', fDress: 'Dress code', vDress: 'Official uniform',
      sPeople: 'Attendees', honor: 'Honorific', gName: 'Name', addGuest: '+ Add attendee',
      sPrep: 'Preparation', fDrive: 'Files or Drive link (QR added automatically)',
      driveWarn: 'Check that the Drive link is shared with the attendees. People without access will not be able to open it.',
      fRemind: 'Remind me', cancel: 'Cancel', save: 'Save entry',
      newLog: 'New entry', afterTitle: 'After the meeting', afterSub: 'Ministry of Planning workshop · Thu 3 Dec, 14:00 · No approval needed',
      fSummary: 'Summary', vSummary: 'The ministry presented the draft plan. NIS will send comments on chapter 3 by 15 December.',
      fActions: 'Follow-up tasks', addAction: '+ Add task', signed: 'Signed minutes (PDF)', signedNote: 'Upload the signed copy from the host', pick: 'Choose file', saveAfter: 'Save'
    } : {
      title: 'កាលវិភាគរបស់ខ្ញុំ', sub: 'ការកក់ ការអញ្ជើញដែលបានទទួល និងការកត់ត្រាផ្ទាល់ខ្លួន នៅកន្លែងតែមួយ', filter: 'ត្រងតាមប្រភេទ', leaders: 'ប្រតិទិនថ្នាក់ដឹកនាំ',
      week: 'សប្តាហ៍នេះ · ៣០ វិច្ឆិកា – ៤ ធ្នូ ២០២៦', prev: 'សប្តាហ៍មុន', next: 'សប្តាហ៍បន្ទាប់', needSummary: 'ត្រូវបញ្ចូលសង្ខេប',
      digest: 'រៀងរាល់ថ្ងៃ ម៉ោង ០៦:០០ អ្នកទទួលសារសង្ខេបតាម Telegram។ អ្នកក៏ទទួលការរំលឹកមុនកិច្ចប្រជុំនីមួយៗ តាមពេលដែលអ្នកជ្រើស។',
      formTitle: 'កត់ត្រាកិច្ចប្រជុំ', fType: 'ប្រភេទ', fFor: 'កត់ត្រាសម្រាប់', vFor: 'ឯកឧត្តម នាយកវិទ្យាស្ថាន (ខ្ញុំជាជំនួយការ)', vSelf: 'ខ្ញុំផ្ទាល់',
      forNote: 'ពេលកត់ត្រាជំនួសថ្នាក់ដឹកនាំ ថ្នាក់ដឹកនាំនឹងទទួលសារ Telegram។', fTopic: 'ប្រធានបទ', vTopic: 'សិក្ខាសាលាផែនការស្ថិតិជាតិ ២០២៧',
      fDate: 'ថ្ងៃ', vDate: 'ច័ន្ទ ៧ ធ្នូ ២០២៦', fTime: 'ម៉ោង', fRepeat: 'ធ្វើម្តងទៀត', vRepeat: 'មិនធ្វើម្តងទៀត', fPrivacy: 'អ្នកណាអាចមើលឃើញ',
      fWho: 'នាយកដ្ឋានដែលមើលឃើញ (ជ្រើសបានច្រើន)', vMine: 'ជ្រើសនាយកដ្ឋានដែលខ្ញុំគ្រប់គ្រង',
      sPlace: 'ទីកន្លែង និងទំនាក់ទំនង', fAddr: 'អាសយដ្ឋាន', vAddr: 'ក្រសួងផែនការ សាល B ភ្នំពេញ', fLink: 'តំណអនឡាញ',
      fContact: 'អ្នកសម្របសម្រួល', vContact: 'លោក រិទ្ធ · 012 888 456', fDress: 'សម្លៀកបំពាក់', vDress: 'ឯកសណ្ឋានផ្លូវការ',
      sPeople: 'អ្នកចូលរួម', honor: 'គោរមងារ', gName: 'ឈ្មោះ', addGuest: '+ បន្ថែមអ្នកចូលរួម',
      sPrep: 'ការរៀបចំ', fDrive: 'ឯកសារ ឬតំណ Drive (បង្កើត QR ដោយស្វ័យប្រវត្តិ)',
      driveWarn: 'សូមពិនិត្យថាតំណ Drive បានចែករំលែកជាមួយអ្នកចូលរួម។ អ្នកគ្មានសិទ្ធិនឹងមិនអាចបើកបានទេ។',
      fRemind: 'រំលឹកខ្ញុំ', cancel: 'បោះបង់', save: 'រក្សាទុក',
      newLog: 'កត់ត្រាថ្មី', afterTitle: 'ក្រោយកិច្ចប្រជុំ', afterSub: 'សិក្ខាសាលា ក្រសួងផែនការ · ព្រហ ៣ ធ្នូ 14:00 · មិនត្រូវការការអនុម័ត',
      fSummary: 'សេចក្តីសង្ខេប', vSummary: 'ក្រសួងបានបង្ហាញសេចក្តីព្រាងផែនការ។ NIS នឹងផ្ញើមតិលើជំពូកទី៣ មុនថ្ងៃ ១៥ ធ្នូ។',
      fActions: 'ការងារត្រូវតាមដាន', addAction: '+ បន្ថែមការងារ', signed: 'កំណត់ហេតុដែលបានចុះហត្ថលេខា (PDF)', signedNote: 'ផ្ទុកច្បាប់ចុះហត្ថលេខាពីម្ចាស់កម្មវិធី', pick: 'ជ្រើសឯកសារ', saveAfter: 'រក្សាទុក'
    };
    const TY = { IN: ['#1A1A96', '#EBEBFA', '#14147A', en ? 'In-house' : 'ក្នុងស្ថាប័ន'], EX: ['#A65015', '#FBEEE3', '#8F4510', en ? 'External' : 'ខាងក្រៅ'],
      ON: ['#0077B6', '#E3F2FA', '#005A8C', en ? 'Online' : 'អនឡាញ'], PB: ['#5B6470', '#EEF1F3', '#3B434D', en ? 'Personal busy' : 'រវល់ផ្ទាល់ខ្លួន'] };
    const filters = [['all', en ? 'All' : 'ទាំងអស់', '#8A939E'], ['IN', TY.IN[3], TY.IN[0]], ['EX', TY.EX[3], TY.EX[0]], ['ON', TY.ON[3], TY.ON[0]], ['PB', TY.PB[3], TY.PB[0]]].map(([id, label, dot]) => {
      const on = st.filter === id; return { label, dot, aria: on ? 'true' : 'false', bg: on ? '#EBEBFA' : '#FFFFFF', fg: on ? '#14147A' : '#3B434D', line: on ? '#BFC0EC' : '#E3E7EA', pick: () => this.setState({ filter: id }) }; });
    const PV = { pub: en ? 'Internal' : 'ផ្ទៃក្នុង', dept: en ? 'Chosen departments' : 'នាយកដ្ឋានជ្រើសរើស', sec: en ? 'Confidential' : 'សម្ងាត់' };
    const SRC = { book: en ? 'My booking' : 'ការកក់របស់ខ្ញុំ', inv: en ? 'Accepted invitation' : 'ការអញ្ជើញបានទទួល', own: en ? 'Personal entry' : 'កត់ត្រាផ្ទាល់ខ្លួន', asst: en ? 'Logged by Chanthy' : 'កត់ត្រាដោយ ចាន់ធី' };
    const raw = [
      { day: en ? 'Wednesday 2 Dec' : 'ពុធ ២ ធ្នូ', items: [
        { time: '09:00–10:00', k: 'IN', title: en ? 'ICT system review' : 'ពិនិត្យប្រព័ន្ធព័ត៌មានវិទ្យា', place: en ? 'Preah Vihear room' : 'បន្ទប់ព្រះវិហារ', pv: 'dept', src: 'inv' } ] },
      { day: en ? 'Today · Thursday 3 Dec' : 'ថ្ងៃនេះ · ព្រហស្បតិ៍ ៣ ធ្នូ', today: true, items: [
        { time: '10:30–12:00', k: 'IN', title: en ? 'Weekly leadership meeting' : 'ប្រជុំប្រចាំសប្តាហ៍ថ្នាក់ដឹកនាំ', place: en ? 'Mekong room · minute-taker' : 'បន្ទប់មេគង្គ · អ្នកកត់ត្រា', pv: 'pub', src: 'book' },
        { time: '14:00–16:00', k: 'EX', title: en ? 'Ministry of Planning workshop' : 'សិក្ខាសាលា ក្រសួងផែនការ', place: en ? 'Ministry of Planning, hall B' : 'ក្រសួងផែនការ សាល B', pv: 'pub', src: 'asst', todo: true, after: true },
        { time: '16:30–17:15', k: 'ON', title: en ? 'Call with World Bank team' : 'ប្រជុំអនឡាញជាមួយក្រុមធនាគារពិភពលោក', place: 'Zoom', pv: 'sec', src: 'own' } ] },
      { day: en ? 'Friday 4 Dec' : 'សុក្រ ៤ ធ្នូ', items: [
        { time: '08:00–09:00', k: 'PB', title: en ? 'Medical appointment' : 'ណាត់ជួបពេទ្យ', place: en ? 'Shown to others as "Busy"' : 'អ្នកដទៃឃើញត្រឹម «រវល់»', pv: 'sec', src: 'own' },
        { time: '09:00–11:00', k: 'IN', title: en ? 'Deputy DG meeting with UNFPA' : 'កិច្ចប្រជុំនាយករងជាមួយ UNFPA', place: en ? 'Mekong room · waiting for approval' : 'បន្ទប់មេគង្គ · រង់ចាំអនុម័ត', pv: 'pub', src: 'inv' } ] }
    ];
    const days = raw.map(d => ({ label: d.day, color: d.today ? accent : '#5B6470',
      items: d.items.filter(e => st.filter === 'all' || st.filter === e.k).map(e => ({ ...e, todo: !!e.todo, color: TY[e.k][0], soft: TY[e.k][1], ink: TY[e.k][2], type: TY[e.k][3], privacy: PV[e.pv], source: SRC[e.src],
        bg: e.after && st.view === 'after' ? '#F7F7FD' : '#FFFFFF', line: e.after && st.view === 'after' ? '#BFC0EC' : '#E3E7EA',
        pick: () => this.setState({ view: e.after ? 'after' : 'form' }) })) }));
    const seg = (key, opts) => opts.map(([id, label]) => { const on = st[key] === id; return { label, aria: on ? 'true' : 'false', bg: on ? '#FFFFFF' : 'transparent', fg: on ? '#14181F' : '#4B5563', weight: on ? 600 : 500, pick: () => this.setState({ [key]: id }) }; });
    const types = seg('type', [['IN', TY.IN[3]], ['EX', TY.EX[3]], ['ON', TY.ON[3]], ['PB', TY.PB[3]]]);
    const privacy = seg('priv', [['pub', en ? 'Internal (all NIS)' : 'ផ្ទៃក្នុង (NIS ទាំងអស់)'], ['dept', PV.dept], ['sec', PV.sec]]);
    const DL = [['adm', en ? 'Admin & Finance' : 'រដ្ឋបាល និងហិរញ្ញវត្ថុ'], ['eco', en ? 'Economic Statistics' : 'ស្ថិតិសេដ្ឋកិច្ច'], ['pop', en ? 'Demographic Statistics' : 'ស្ថិតិប្រជាសាស្ត្រ'], ['soc', en ? 'Social Statistics' : 'ស្ថិតិសង្គម'], ['ict', en ? 'ICT' : 'ព័ត៌មានវិទ្យា']];
    const ds = st.depts;
    const depts = DL.map(([id, label]) => { const v = !!ds[id];
      return { label, aria: v ? 'true' : 'false', bg: v ? '#EBEBFA' : '#FFFFFF', fg: v ? '#14147A' : '#3B434D', line: v ? '#BFC0EC' : '#E3E7EA', toggle: () => this.setState({ depts: { ...ds, [id]: !v } }) }; });
    const mine = () => this.setState({ depts: { eco: true, pop: true, soc: true } });
    const privNote = { pub: en ? 'All NIS staff can see the topic and time.' : 'បុគ្គលិក NIS ទាំងអស់ឃើញប្រធានបទ និងម៉ោង។',
      dept: en ? 'Only the departments you choose see the details. For a Deputy DG over 2–3 departments, pick all of them. The DG and the Deputy DGs who oversee these departments always see it.' : 'មានតែនាយកដ្ឋានដែលអ្នកជ្រើស ទើបឃើញលម្អិត។ អគ្គនាយករងដែលគ្រប់គ្រង ២–៣ នាយកដ្ឋាន អាចជ្រើសទាំងអស់។ អគ្គនាយក និងអគ្គនាយករងដែលគ្រប់គ្រងនាយកដ្ឋានទាំងនោះ ឃើញជានិច្ច។',
      sec: en ? 'Others see only "Busy". People you give "can view private" access see the details.' : 'អ្នកដទៃឃើញត្រឹម «រវល់»។ អ្នកដែលមានសិទ្ធិ «មើលព័ត៌មានឯកជន» ទើបឃើញលម្អិត។' }[st.priv];
    const qr = []; let s = 59;
    for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) {
      const finder = (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13);
      let on; if (finder) { const fx = x > 13 ? x - 14 : x, fy = y > 13 ? y - 14 : y; on = fx === 0 || fx === 6 || fy === 0 || fy === 6 || (fx > 1 && fx < 5 && fy > 1 && fy < 5); }
      else { s = (s * 9301 + 49297) % 233280; on = s / 233280 > 0.52; }
      if (on) qr.push({ x: x * 10, y: y * 10 });
    }
    const guests = [{ h: en ? 'H.E.' : 'ឯកឧត្តម', n: en ? 'Secretary of State, Ministry of Planning' : 'រដ្ឋលេខាធិការ ក្រសួងផែនការ' }, { h: en ? 'Dr.' : 'បណ្ឌិត', n: en ? 'Director, Planning Department' : 'ប្រធាននាយកដ្ឋានផែនការ' }];
    const check = en ? ['Bring the 2026 statistics yearbook', 'Prepare 3 key comments', 'Confirm the driver at 13:15'] : ['យកសៀវភៅស្ថិតិប្រចាំឆ្នាំ ២០២៦', 'រៀបចំមតិសំខាន់ៗ ៣ ចំណុច', 'បញ្ជាក់អ្នកបើកបរ ម៉ោង 13:15'];
    const rm = st.rem;
    const reminders = [['30', en ? '30 min before' : 'មុន ៣០ នាទី'], ['60', en ? '1 hour before' : 'មុន ១ ម៉ោង'], ['120', en ? '2 hours before' : 'មុន ២ ម៉ោង'], ['1440', en ? '1 day before' : 'មុន ១ ថ្ងៃ']].map(([id, label]) => {
      const on = !!rm[id]; return { label, aria: on ? 'true' : 'false', bg: on ? '#EBEBFA' : '#FFFFFF', fg: on ? '#14147A' : '#3B434D', line: on ? '#BFC0EC' : '#E3E7EA', toggle: () => this.setState({ rem: { ...rm, [id]: !on } }) }; });
    const afterActs = [{ task: en ? 'Send comments on chapter 3' : 'ផ្ញើមតិលើជំពូកទី៣', owner: en ? 'Planning office' : 'ការិយាល័យផែនការ', due: en ? '15 Dec' : '១៥ ធ្នូ' }, { task: '', owner: '', due: '' }];
    const vals = { t, filters, days, types, privacy, privNote, depts, mine, qr, guests, check, reminders, afterActs,
      deptOnly: st.priv === 'dept', isExternal: st.type === 'EX', isOnline: st.type === 'ON',
      isForm: st.view === 'form', isAfter: st.view === 'after', toForm: () => this.setState({ view: 'form' }) };
'''

print(page("MySchedule.dc.html", "Web My Schedule", MAIN, JS,
           state="{ filter: 'all', type: 'EX', priv: 'dept', depts: { eco: true, pop: true }, view: 'form', rem: { '60': true, '1440': true } }", height=1500))
