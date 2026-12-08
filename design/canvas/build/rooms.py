from shell import page, CARD, BTN_PRIMARY, BTN_GHOST, CHIP, TABS, tabs_js

INPUT = "min-height: 44px; box-sizing: border-box; padding: 0 12px; border: 1px solid #CDD3D8; border-radius: 10px; font: inherit; font-size: 14.5px; font-weight: 400; background: #FFFFFF; color: #14181F; width: 100%"
LABEL = "display: flex; flex-direction: column; gap: 6px; font-size: 13px; font-weight: 600; min-width: 0"
ROW = "display: flex; align-items: center; gap: 12px; padding: 12px 0; border-top: 1px solid #EEF1F3"
H2 = "margin: 0; font-size: 17px; font-weight: 700"

MAIN = '''    <header style="display: flex; flex-wrap: wrap; align-items: center; gap: 14px">
      <div style="flex: 1 1 320px; min-width: 0">
        <h1 style="margin: 0; font-size: 26px; font-weight: 700; line-height: 1.5">{{t.title}}</h1>
        <p style="margin: 0; font-size: 14.5px; color: #5B6470">{{t.sub}}</p>
      </div>
    </header>
    ''' + TABS + '''

    <sc-if value="{{tRooms}}" hint-placeholder-val="{{ true }}">
      <div style="display: flex; flex-wrap: wrap; gap: 20px; align-items: flex-start">
        <section style="flex: 999 1 560px; min-width: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 14px">
          <sc-for list="{{rooms}}" as="r" hint-placeholder-count="5">
            <article style="''' + CARD + '''; padding: 16px 18px; display: flex; flex-direction: column; gap: 8px; opacity: {{r.op}}">
              <div style="display: flex; align-items: center; gap: 8px">
                <h2 style="margin: 0; font-size: 17px; font-weight: 700; flex: 1">{{r.name}}</h2>
                <span style="''' + CHIP + '''; background: {{r.sbg}}; color: {{r.sfg}}">{{r.status}}</span>
              </div>
              <span style="font-size: 13.5px; color: #3B434D">{{r.info}}</span>
              <div style="display: flex; flex-wrap: wrap; gap: 6px"><sc-for list="{{r.eq}}" as="e" hint-placeholder-count="3"><span style="''' + CHIP + '''; background: #F5F7F8; color: #3B434D">{{e}}</span></sc-for></div>
              <div style="display: flex; align-items: center; gap: 10px; padding-top: 8px; border-top: 1px solid #EEF1F3">
                <svg width="56" height="56" viewBox="-10 -10 230 230" role="img" aria-label="QR Google Map" style="flex: none; border: 1px solid #E3E7EA; border-radius: 6px"><sc-for list="{{r.qr}}" as="c" hint-placeholder-count="200"><rect x="{{c.x}}" y="{{c.y}}" width="10" height="10" fill="#14181F"></rect></sc-for></svg>
                <span style="flex: 1; font-size: 12.5px; color: #5B6470; line-height: 1.6">{{t.qrNote}}</span>
                <button type="button" style="''' + BTN_GHOST + '''; min-height: 38px">{{t.edit}}</button>
              </div>
            </article>
          </sc-for>
        </section>
        <aside style="flex: 1 1 320px; min-width: 0; ''' + CARD + '''; display: flex; flex-direction: column; gap: 12px">
          <h2 style="''' + H2 + '''">{{t.newRoom}}</h2>
          <label style="''' + LABEL + '''">{{t.fName}}<input type="text" placeholder="{{t.phName}}" style="''' + INPUT + '''"></label>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px">
            <label style="''' + LABEL + '''">{{t.fFloor}}<input type="text" placeholder="3" style="''' + INPUT + '''"></label>
            <label style="''' + LABEL + '''">{{t.fSeats}}<input type="number" placeholder="20" style="''' + INPUT + '''"></label>
          </div>
          <span style="font-size: 13px; font-weight: 600">{{t.fEquip}}</span>
          <div style="display: flex; flex-wrap: wrap; gap: 6px"><sc-for list="{{equipOpts}}" as="e" hint-placeholder-count="6"><label style="display: inline-flex; align-items: center; gap: 8px; min-height: 36px; padding: 0 10px; border: 1px solid #E3E7EA; border-radius: 999px; font-size: 13px"><input type="checkbox" style="width: 16px; height: 16px; accent-color: {{accent}}">{{e}}</label></sc-for></div>
          <label style="''' + LABEL + '''">{{t.fMap}}<input type="url" placeholder="https://maps.app.goo.gl/..." style="''' + INPUT + '''"></label>
          <p style="margin: -4px 0 0; font-size: 12.5px; color: #5B6470">{{t.mapNote}}</p>
          <label style="''' + LABEL + '''">{{t.fRule}}<select style="''' + INPUT + '''"><sc-for list="{{rules}}" as="o" hint-placeholder-count="3"><option>{{o}}</option></sc-for></select></label>
          <button type="button" style="''' + BTN_PRIMARY + '''">{{t.save}}</button>
        </aside>
      </div>
    </sc-if>

    <sc-if value="{{tBlocks}}" hint-placeholder-val="{{ false }}">
      <section style="''' + CARD + '''; display: flex; flex-direction: column; gap: 6px">
        <div style="display: flex; align-items: center; gap: 10px"><h2 style="''' + H2 + '''; flex: 1">{{t.blocks}}</h2><button type="button" style="''' + BTN_PRIMARY + '''; min-height: 40px">{{t.addBlock}}</button></div>
        <p style="margin: 0 0 6px; font-size: 13px; color: #5B6470">{{t.blockNote}}</p>
        <sc-for list="{{blocks}}" as="b" hint-placeholder-count="3">
          <div style="''' + ROW + '''">
            <span style="width: 40px; height: 40px; border-radius: 10px; background: #EEF1F3; display: flex; align-items: center; justify-content: center; flex: none"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#3B434D" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4"></path></svg></span>
            <span style="flex: 1; min-width: 0"><span style="display: block; font-size: 14.5px; font-weight: 600">{{b.room}} · {{b.when}}</span><span style="display: block; font-size: 12.5px; color: #5B6470">{{b.why}}</span></span>
            <span style="''' + CHIP + '''; background: {{b.bg}}; color: {{b.fg}}">{{b.state}}</span>
            <button type="button" style="''' + BTN_GHOST + '''; min-height: 38px">{{t.edit}}</button>
          </div>
        </sc-for>
      </section>
    </sc-if>

    <sc-if value="{{tSettings}}" hint-placeholder-val="{{ false }}">
      <div style="display: flex; flex-wrap: wrap; gap: 20px; align-items: flex-start">
        <section style="flex: 1 1 460px; min-width: 0; ''' + CARD + '''; display: flex; flex-direction: column; gap: 4px">
          <h2 style="''' + H2 + '''">{{t.rulesH}}</h2>
          <sc-for list="{{settings}}" as="s" hint-placeholder-count="11">
            <div style="''' + ROW + '''">
              <span style="flex: 1; min-width: 0"><span style="display: block; font-size: 14.5px; font-weight: 600">{{s.k}}</span><span style="display: block; font-size: 12.5px; color: #5B6470; line-height: 1.6">{{s.hint}}</span></span>
              <input type="text" value="{{s.v}}" aria-label="{{s.k}}" style="''' + INPUT + '''; width: 110px; text-align: right">
              <span style="width: 56px; font-size: 13px; color: #5B6470">{{s.unit}}</span>
            </div>
          </sc-for>
        </section>
        <section style="flex: 1 1 400px; min-width: 0; ''' + CARD + '''; display: flex; flex-direction: column; gap: 4px">
          <h2 style="''' + H2 + '''">{{t.approvers}}</h2>
          <p style="margin: 0 0 6px; font-size: 13px; color: #5B6470">{{t.apNote}}</p>
          <sc-for list="{{approvers}}" as="a" hint-placeholder-count="4">
            <div style="''' + ROW + '''">
              <span style="width: 36px; height: 36px; border-radius: 50%; background: #EBEBFA; color: #14147A; font-size: 13px; font-weight: 700; display: flex; align-items: center; justify-content: center; flex: none">{{a.ini}}</span>
              <span style="flex: 1; min-width: 0"><span style="display: block; font-size: 14px; font-weight: 600">{{a.name}}</span><span style="display: block; font-size: 12.5px; color: #5B6470">{{a.rank}}</span></span>
              <span style="''' + CHIP + '''; background: {{a.bg}}; color: {{a.fg}}">{{a.role}}</span>
            </div>
          </sc-for>
          <button type="button" style="''' + BTN_GHOST + '''; margin-top: 8px; align-self: flex-start">{{t.addApprover}}</button>
        </section>
      </div>
    </sc-if>

    <sc-if value="{{tIssues}}" hint-placeholder-val="{{ false }}">
      <section style="''' + CARD + '''; display: flex; flex-direction: column; gap: 4px">
        <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 10px"><h2 style="''' + H2 + '''; flex: 1">{{t.issues}}</h2><span style="''' + CHIP + '''; background: #FBEEE3; color: #8F4510">{{openCount}}</span></div>
        <p style="margin: 0 0 6px; font-size: 13px; color: #5B6470; line-height: 1.7">{{t.issNote}}</p>
        <sc-for list="{{issues}}" as="i" hint-placeholder-count="4">
          <div style="''' + ROW + '''; flex-wrap: wrap">
            <span style="flex: 1 1 300px; min-width: 0"><span style="display: block; font-size: 14.5px; font-weight: 600">{{i.room}} · {{i.what}}</span><span style="display: block; font-size: 12.5px; color: #5B6470; line-height: 1.6">{{i.who}} · {{i.when}}</span></span>
            <span style="''' + CHIP + '''; background: {{i.bg}}; color: {{i.fg}}">{{i.state}}</span>
            <sc-if value="{{i.canSend}}" hint-placeholder-val="{{ true }}"><button type="button" onClick="{{i.send}}" style="''' + BTN_PRIMARY + '''; min-height: 40px">{{t.sendMaint}}</button></sc-if>
            <sc-if value="{{i.canFix}}" hint-placeholder-val="{{ false }}"><button type="button" onClick="{{i.fix}}" style="''' + BTN_GHOST + '''; min-height: 40px">{{t.markFixed}}</button></sc-if>
            <sc-if value="{{i.canSend}}" hint-placeholder-val="{{ true }}"><button type="button" onClick="{{i.block}}" style="''' + BTN_GHOST + '''; min-height: 40px">{{t.blockRoom}}</button></sc-if>
          </div>
        </sc-for>
      </section>
    </sc-if>

    <sc-if value="{{tEquip}}" hint-placeholder-val="{{ false }}">
      <section style="''' + CARD + '''; display: flex; flex-direction: column; gap: 4px">
        <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 10px"><h2 style="''' + H2 + '''; flex: 1">{{t.equipH}}</h2><button type="button" style="''' + BTN_PRIMARY + '''; min-height: 40px">{{t.addItem}}</button></div>
        <p style="margin: 0 0 6px; font-size: 13px; color: #5B6470; line-height: 1.7">{{t.equipNote}}</p>
        <div style="display: grid; grid-template-columns: 1.4fr 0.7fr 0.7fr 2fr; gap: 10px; font-size: 12.5px; font-weight: 600; color: #5B6470; padding: 4px 0"><span>{{t.item}}</span><span>{{t.total}}</span><span>{{t.freeNow}}</span><span>{{t.inUse}}</span></div>
        <sc-for list="{{portable}}" as="q" hint-placeholder-count="3">
          <div style="display: grid; grid-template-columns: 1.4fr 0.7fr 0.7fr 2fr; gap: 10px; align-items: center; padding: 10px 0; border-top: 1px solid #EEF1F3; font-size: 14px">
            <span style="font-weight: 600">{{q.name}}<span style="display: block; font-size: 12px; font-weight: 400; color: #5B6470">{{q.code}}</span></span>
            <span>{{q.total}}</span>
            <span style="''' + CHIP + '''; justify-self: start; background: {{q.bg}}; color: {{q.fg}}">{{q.free}}</span>
            <span style="font-size: 13px; color: #3B434D; line-height: 1.6">{{q.use}}</span>
          </div>
        </sc-for>
      </section>
    </sc-if>

    <sc-if value="{{tHolidays}}" hint-placeholder-val="{{ false }}">
      <section style="''' + CARD + '''; display: flex; flex-direction: column; gap: 6px">
        <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 10px"><h2 style="''' + H2 + '''; flex: 1">{{t.holidays}}</h2><button type="button" style="''' + BTN_GHOST + '''; min-height: 40px">{{t.copyH}}</button><button type="button" style="''' + BTN_GHOST + '''; min-height: 40px">{{t.importH}}</button><button type="button" style="''' + BTN_PRIMARY + '''; min-height: 40px">{{t.addH}}</button></div>
        <p style="margin: 0 0 6px; font-size: 13px; color: #5B6470">{{t.hNote}}</p>
        <label style="display: flex; flex-direction: column; gap: 6px; font-size: 13px; font-weight: 600">{{t.pasteH}}<textarea rows="2" placeholder="{{t.pasteEx}}" style="box-sizing: border-box; padding: 10px 12px; border: 1px solid #CDD3D8; border-radius: 10px; font: inherit; font-size: 14px; font-weight: 400; line-height: 1.7"></textarea></label>
        <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 8px">
          <sc-for list="{{holidays}}" as="h" hint-placeholder-count="10"><div style="display: flex; gap: 12px; align-items: center; padding: 10px 12px; border: 1px solid #E3E7EA; border-radius: 12px"><span style="width: 92px; flex: none; font-size: 13.5px; font-weight: 700; color: #8F4510">{{h.d}}</span><span style="font-size: 14px; line-height: 1.6">{{h.n}}</span></div></sc-for>
        </div>
      </section>
    </sc-if>
'''

JS = r'''
    const en = st.lang === 'en';
    const t = en ? {
      title: 'Rooms & settings', sub: 'Admin only: rooms, problems, equipment, booking rules and holidays', edit: 'Edit',
      qrNote: 'Map QR is made from the room\'s Map link and printed on invitations.', newRoom: 'Add a room', fName: 'Room name', phName: 'e.g. Angkor',
      fFloor: 'Floor', fSeats: 'Seats', fEquip: 'Equipment', fMap: 'Google Map link', mapNote: 'The QR code is created automatically from this link.',
      fRule: 'Who can book', save: 'Save room', blocks: 'Room blocks', addBlock: '+ Block a room',
      blockNote: 'Blocked rooms cannot be booked. People with bookings in that time are told and offered other rooms.',
      rulesH: 'Booking rules', issues: 'Room problems', issNote: 'Reported by staff from the room page, the invitation or the QR at the door. Admin sends them to the maintenance team by Telegram; the reporter is told when it is fixed.', sendMaint: 'Send to maintenance', markFixed: 'Mark fixed', blockRoom: 'Block room', equipH: 'Portable equipment', addItem: '+ Add item', equipNote: 'Borrowed with a booking. ICT brings items to the room and collects them after. Items under repair cannot be booked.', item: 'Item', total: 'Total', freeNow: 'Free now', inUse: 'Today', approvers: 'Approvers', apNote: 'Every booking needs approval except for the Chairman and the Director General. An approver can never approve their own booking.',
      addApprover: '+ Add approver', holidays: 'Public holidays 2027', importH: 'Import Excel, PDF or photo', copyH: 'Copy from last year', pasteH: 'Paste a list (one line each)', pasteEx: '14-15-16 April 2027 Khmer New Year', addH: '+ Add holiday',
      hNote: 'Bookings are closed on these days, and everyone sees them in schedules, calendars, forms and Telegram. Lunar calendar holidays are entered by the Admin each year from the sub-decree; please check the list. Imported lists are shown for review before saving.'
    } : {
      title: 'បន្ទប់ & ការកំណត់', sub: 'សម្រាប់ Admin៖ បន្ទប់ បញ្ហា សម្ភារៈ វិធានការកក់ និងថ្ងៃឈប់សម្រាក', edit: 'កែប្រែ',
      qrNote: 'QR ផែនទីបង្កើតពីតំណ Map របស់បន្ទប់ ហើយបង្ហាញក្នុងលិខិតអញ្ជើញ។', newRoom: 'បង្កើតបន្ទប់ថ្មី', fName: 'ឈ្មោះបន្ទប់', phName: 'ឧ. អង្គរ',
      fFloor: 'ជាន់', fSeats: 'ចំនួនកៅអី', fEquip: 'ឧបករណ៍', fMap: 'តំណ Google Map', mapNote: 'QR នឹងបង្កើតដោយស្វ័យប្រវត្តិពីតំណនេះ។',
      fRule: 'អ្នកដែលអាចកក់', save: 'រក្សាទុកបន្ទប់', blocks: 'ការបិទបន្ទប់', addBlock: '+ បិទបន្ទប់',
      blockNote: 'បន្ទប់ដែលបិទ មិនអាចកក់បានទេ។ អ្នកដែលមានការកក់ក្នុងពេលនោះ នឹងទទួលការជូនដំណឹង និងបន្ទប់ផ្សេងដែលណែនាំ។',
      rulesH: 'វិធានការកក់', issues: 'បញ្ហាបន្ទប់', issNote: 'បុគ្គលិករាយការណ៍ពីទំព័របន្ទប់ លិខិតអញ្ជើញ ឬ QR នៅមាត់ទ្វារ។ Admin បញ្ជូនទៅក្រុមជួសជុលតាម Telegram ហើយអ្នករាយការណ៍ទទួលដំណឹងពេលជួសជុលរួច។', sendMaint: 'បញ្ជូនទៅក្រុមជួសជុល', markFixed: 'ជួសជុលរួច', blockRoom: 'បិទបន្ទប់', equipH: 'សម្ភារៈចល័ត', addItem: '+ បន្ថែមសម្ភារៈ', equipNote: 'ខ្ចីជាមួយការកក់។ ក្រុមព័ត៌មានវិទ្យាយកមកដាក់ក្នុងបន្ទប់ ហើយយកត្រឡប់ក្រោយប្រជុំ។ សម្ភារៈកំពុងជួសជុល មិនអាចកក់បានទេ។', item: 'សម្ភារៈ', total: 'សរុប', freeNow: 'ទំនេរឥឡូវ', inUse: 'ថ្ងៃនេះ', approvers: 'អ្នកអនុម័ត', apNote: 'ការកក់ទាំងអស់ត្រូវការការអនុម័ត លើកលែងប្រធានក្រុមប្រឹក្សាភិបាល និងនាយកវិទ្យាស្ថាន។ អ្នកអនុម័តមិនអាចអនុម័តការកក់របស់ខ្លួនឯងបានទេ។',
      addApprover: '+ បន្ថែមអ្នកអនុម័ត', holidays: 'ថ្ងៃឈប់សម្រាកឆ្នាំ ២០២៧', importH: 'នាំចូល Excel, PDF ឬរូបថត', copyH: 'ចម្លងពីឆ្នាំមុន', pasteH: 'បិទភ្ជាប់បញ្ជី (មួយបន្ទាត់មួយថ្ងៃ)', pasteEx: '១៤-១៥-១៦ មេសា ២០២៧ ពិធីបុណ្យចូលឆ្នាំថ្មី', addH: '+ បន្ថែមថ្ងៃឈប់',
      hNote: 'មិនអាចកក់បន្ទប់នៅថ្ងៃទាំងនេះ ហើយអ្នកប្រើទាំងអស់ឃើញក្នុងកាលវិភាគ ប្រតិទិន ទម្រង់ និង Telegram។ ថ្ងៃបុណ្យតាមចន្ទគតិ Admin បញ្ចូលរៀងរាល់ឆ្នាំតាមអនុក្រឹត្យ សូមពិនិត្យបញ្ជីឡើងវិញ។ បញ្ជីដែលនាំចូល បង្ហាញឲ្យពិនិត្យមុនរក្សាទុក។'
    };
TABS_PLACEHOLDER
    const qrOf = (seed) => { const out = []; let s = seed; for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) {
      const finder = (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13);
      let on; if (finder) { const fx = x > 13 ? x - 14 : x, fy = y > 13 ? y - 14 : y; on = fx === 0 || fx === 6 || fy === 0 || fy === 6 || (fx > 1 && fx < 5 && fy > 1 && fy < 5); }
      else { s = (s * 9301 + 49297) % 233280; on = s / 233280 > 0.52; }
      if (on) out.push({ x: x * 10, y: y * 10 }); } return out; };
    const SS = { on: ['#EAF3E5', '#2F5E1D', en ? 'Open' : 'បើក'], off: ['#EEF1F3', '#4B5563', en ? 'Blocked' : 'បិទ'] };
    const rooms = [
      { name: en ? 'Angkor' : 'អង្គរ', info: en ? 'Floor 3 · 20 seats' : 'ជាន់ ៣ · ២០ កៅអី', eq: en ? ['Screen', 'Mic'] : ['អេក្រង់', 'មីក្រូ'], s: 'on' },
      { name: en ? 'Bayon' : 'បាយ័ន', info: en ? 'Floor 2 · 24 seats' : 'ជាន់ ២ · ២៤ កៅអី', eq: en ? ['Screen', 'Mic', 'Video conference'] : ['អេក្រង់', 'មីក្រូ', 'Video conference'], s: 'on' },
      { name: en ? 'Mekong' : 'មេគង្គ', info: en ? 'Floor 1 · 40 seats · hall' : 'ជាន់ ១ · ៤០ កៅអី · សាល', eq: en ? ['Stage', 'Sound', 'Projector'] : ['វេទិកា', 'សំឡេង', 'ម៉ាស៊ីនបញ្ចាំង'], s: 'on' },
      { name: en ? 'Preah Vihear' : 'ព្រះវិហារ', info: en ? 'Floor 3 · 8 seats' : 'ជាន់ ៣ · ៨ កៅអី', eq: en ? ['TV'] : ['ទូរទស្សន៍'], s: 'on' },
      { name: en ? 'Ta Prohm' : 'តាព្រហ្ម', info: en ? 'Floor 2 · 14 seats' : 'ជាន់ ២ · ១៤ កៅអី', eq: en ? ['Screen', 'Whiteboard'] : ['អេក្រង់', 'ក្តារខៀន'], s: 'off' }
    ].map((r, i) => ({ ...r, qr: qrOf(17 + i * 13), sbg: SS[r.s][0], sfg: SS[r.s][1], status: SS[r.s][2], op: r.s === 'off' ? '0.75' : '1' }));
    const equipOpts = en ? ['Screen', 'Projector', 'Microphones', 'Video conference', 'Whiteboard', 'Sound system'] : ['អេក្រង់', 'ម៉ាស៊ីនបញ្ចាំង', 'មីក្រូ', 'Video conference', 'ក្តារខៀន', 'ប្រព័ន្ធសំឡេង'];
    const rules = en ? ['Everyone who can book (approval needed)', 'Leaders only', 'Director General\'s office only'] : ['អ្នកមានសិទ្ធិកក់ទាំងអស់ (ត្រូវអនុម័ត)', 'ថ្នាក់ដឹកនាំតែប៉ុណ្ណោះ', 'ការិយាល័យនាយកវិទ្យាស្ថានតែប៉ុណ្ណោះ'];
    const BS = { now: ['#FBEEE3', '#8F4510', en ? 'Now' : 'កំពុងបិទ'], next: ['#E3F2FA', '#005A8C', en ? 'Planned' : 'គ្រោងទុក'], done: ['#EEF1F3', '#4B5563', en ? 'Ended' : 'បានបញ្ចប់'] };
    const blocks = [
      { room: en ? 'Ta Prohm' : 'តាព្រហ្ម', when: en ? '1–4 Dec 2026' : '១–៤ ធ្នូ ២០២៦', why: en ? 'Air-con repair · 2 bookings moved' : 'ជួសជុលម៉ាស៊ីនត្រជាក់ · បានផ្លាស់ការកក់ ២', k: 'now' },
      { room: en ? 'Mekong' : 'មេគង្គ', when: en ? '28–31 Dec 2026' : '២៨–៣១ ធ្នូ ២០២៦', why: en ? 'Reserved for the year-end ceremony' : 'រក្សាទុកសម្រាប់ពិធីបិទឆ្នាំ', k: 'next' },
      { room: en ? 'Bayon' : 'បាយ័ន', when: en ? '10–12 Nov 2026' : '១០–១២ វិច្ឆិកា ២០២៦', why: en ? 'New screen installed' : 'តម្លើងអេក្រង់ថ្មី', k: 'done' }
    ].map(b => ({ ...b, bg: BS[b.k][0], fg: BS[b.k][1], state: BS[b.k][2] }));
    const settings = [
      { k: en ? 'Buffer between meetings' : 'ចន្លោះរវាងកិច្ចប្រជុំ', hint: en ? 'Time to clean and set up the room' : 'ពេលសម្អាត និងរៀបចំបន្ទប់', v: '15', unit: en ? 'min' : 'នាទី' },
      { k: en ? 'Book ahead up to' : 'កក់ទុកមុនបានរហូតដល់', hint: en ? 'Booking horizon' : 'រយៈពេលកក់ទុកជាមុន', v: '90', unit: en ? 'days' : 'ថ្ងៃ' },
      { k: en ? 'Longest booking' : 'រយៈពេលកក់អតិបរមា', hint: en ? 'Per day; longer events use several days' : 'ក្នុងមួយថ្ងៃ ព្រឹត្តិការណ៍វែងប្រើច្រើនថ្ងៃ', v: '9', unit: en ? 'hours' : 'ម៉ោង' },
      { k: en ? 'Approval reminder' : 'រំលឹកអ្នកអនុម័ត', hint: en ? 'Then the request goes to the backup approver' : 'បន្ទាប់មកបញ្ជូនទៅអ្នកអនុម័តបម្រុង', v: '4', unit: en ? 'hours' : 'ម៉ោង' },
      { k: en ? 'Urgent if meeting starts within' : 'បន្ទាន់ បើកិច្ចប្រជុំចាប់ផ្តើមក្នុង', hint: en ? 'Shows the "Urgent" flag to approvers' : 'បង្ហាញស្លាក «បន្ទាន់» ដល់អ្នកអនុម័ត', v: '24', unit: en ? 'hours' : 'ម៉ោង' },
      { k: en ? 'Late after' : 'ចាត់ទុកថាយឺត ក្រោយ', hint: en ? 'Minutes after the start time' : 'នាទីក្រោយម៉ោងចាប់ផ្តើម', v: '10', unit: en ? 'min' : 'នាទី' },
      { k: en ? 'No-show if no check-in within' : 'ចាត់ទុកថាមិនមក បើមិនចុះវត្តមានក្នុង', hint: en ? 'The room is released for others' : 'បន្ទប់ត្រូវដោះលែងឲ្យអ្នកផ្សេងកក់', v: '15', unit: en ? 'min' : 'នាទី' },
      { k: en ? 'No-show limit' : 'ចំនួនមិនមកអតិបរមា', hint: en ? 'Times in 30 days before the limit applies' : 'ចំនួនដងក្នុង ៣០ ថ្ងៃ មុនពេលដាក់កំហិត', v: '3', unit: en ? 'times' : 'ដង' },
      { k: en ? 'Then bookings need approval for' : 'បន្ទាប់មក ការកក់ត្រូវការអនុម័តរយៈពេល', hint: en ? 'Applies even to people who normally book without approval; Admin can lift it' : 'អនុវត្តទោះអ្នកធម្មតាមិនត្រូវការអនុម័ត Admin អាចលុបចោលបាន', v: '30', unit: en ? 'days' : 'ថ្ងៃ' },
      { k: en ? 'Daily summary' : 'សារសង្ខេបប្រចាំថ្ងៃ', hint: en ? 'Sent by Telegram every day' : 'ផ្ញើតាម Telegram រៀងរាល់ថ្ងៃ', v: '06:00', unit: '' },
      { k: en ? 'Backups kept' : 'រក្សាទុកការបម្រុងទុក', hint: en ? 'Automatic backup every day' : 'បម្រុងទុកស្វ័យប្រវត្តិរៀងរាល់ថ្ងៃ', v: '30', unit: en ? 'days' : 'ថ្ងៃ' }
    ];
    const AR = { main: ['#EBEBFA', '#14147A', en ? 'Approver' : 'អ្នកអនុម័ត'], backup: ['#FBEEE3', '#8F4510', en ? 'Backup' : 'អ្នកបម្រុង'], acting: ['#E3F2FA', '#005A8C', en ? 'Acting until 4 Dec' : 'ស្តីទី ដល់ ៤ ធ្នូ'] };
    const approvers = [
      { ini: 'ប្រ', name: en ? 'Head, Admin & Finance' : 'ប្រធាននាយកដ្ឋានរដ្ឋបាល និងហិរញ្ញវត្ថុ', rank: en ? 'Head of Department' : 'ប្រធាននាយកដ្ឋាន', k: 'main' },
      { ini: 'ដា', name: en ? 'Dara' : 'ដារ៉ា', rank: en ? 'Assigned by the Director General' : 'ចាត់តាំងដោយនាយកវិទ្យាស្ថាន', k: 'main' },
      { ini: 'អនុ', name: en ? 'Deputy Head, Admin & Finance' : 'អនុប្រធាននាយកដ្ឋានរដ្ឋបាល', rank: en ? 'Deputy Head of Department' : 'អនុប្រធាននាយកដ្ឋាន', k: 'backup' },
      { ini: 'វិ', name: en ? 'Vichet' : 'វិចិត្រ', rank: en ? 'Deputy DG · Acting DG' : 'នាយករង · នាយកស្តីទី', k: 'acting' }
    ].map(a => ({ ...a, bg: AR[a.k][0], fg: AR[a.k][1], role: AR[a.k][2] }));
    const holidays = (en ? [
      ['1 Jan', 'International New Year'], ['7 Jan', 'Victory over Genocide Day'], ['8 Mar', 'International Women\'s Day'], ['14–16 Apr', 'Khmer New Year (check dates)'],
      ['1 May', 'International Labour Day'], ['14 May', 'King\'s Birthday'], ['24 Sep', 'Constitution Day'], ['29 Oct', 'Coronation Day'], ['9 Nov', 'Independence Day'], ['Lunar', 'Pchum Ben, Water Festival, Visak Bochea (Admin enters dates)']
    ] : [
      ['១ មករា', 'ទិវាចូលឆ្នាំសកល'], ['៧ មករា', 'ទិវាជ័យជម្នះលើរបបប្រល័យពូជសាសន៍'], ['៨ មីនា', 'ទិវានារីអន្តរជាតិ'], ['១៤–១៦ មេសា', 'ពិធីបុណ្យចូលឆ្នាំខ្មែរ (ពិនិត្យថ្ងៃ)'],
      ['១ ឧសភា', 'ទិវាពលកម្មអន្តរជាតិ'], ['១៤ ឧសភា', 'ព្រះរាជពិធីបុណ្យចម្រើនព្រះជន្ម'], ['២៤ កញ្ញា', 'ទិវាប្រកាសរដ្ឋធម្មនុញ្ញ'], ['២៩ តុលា', 'ព្រះរាជពិធីគ្រងព្រះបរមរាជសម្បត្តិ'], ['៩ វិច្ឆិកា', 'ពិធីបុណ្យឯករាជ្យជាតិ'], ['ចន្ទគតិ', 'ភ្ជុំបិណ្ឌ អុំទូក វិសាខបូជា (Admin បញ្ចូលថ្ងៃ)']
    ]).map(([d, n]) => ({ d, n }));
    const IS = { new: ['#FBEEE3', '#8F4510', en ? 'New' : 'ថ្មី'], sent: ['#E3F2FA', '#005A8C', en ? 'With maintenance' : 'នៅក្រុមជួសជុល'], fixed: ['#EAF3E5', '#2F5E1D', en ? 'Fixed' : 'ជួសជុលរួច'], blocked: ['#EEF1F3', '#3B434D', en ? 'Room blocked' : 'បានបិទបន្ទប់'] };
    const iss = st.iss || {};
    const issues = [
      { id: 'a', room: en ? 'Bayon' : 'បាយ័ន', what: en ? 'Air-con not cooling' : 'ម៉ាស៊ីនត្រជាក់មិនត្រជាក់', who: en ? 'Reported by Sokha' : 'រាយការណ៍ដោយ សុខា', when: en ? 'Today 09:20' : 'ថ្ងៃនេះ 09:20', s: 'new' },
      { id: 'b', room: en ? 'Angkor' : 'អង្គរ', what: en ? 'Two ceiling lights out' : 'អំពូលពិដាន ២ ខូច', who: en ? 'Reported by Chanthy' : 'រាយការណ៍ដោយ ចាន់ធី', when: en ? 'Yesterday 15:40' : 'ម្សិលមិញ 15:40', s: 'sent' },
      { id: 'c', room: en ? 'Mekong' : 'មេគង្គ', what: en ? 'Wireless mic battery weak' : 'ថ្មមីក្រូឥតខ្សែខ្សោយ', who: en ? 'Reported by Rathana' : 'រាយការណ៍ដោយ រតនា', when: en ? '2 Dec' : '២ ធ្នូ', s: 'fixed' },
      { id: 'd', room: en ? 'Ta Prohm' : 'តាព្រហ្ម', what: en ? 'Air-con leaking water' : 'ម៉ាស៊ីនត្រជាក់លេចទឹក', who: en ? 'Reported by Dara' : 'រាយការណ៍ដោយ ដារ៉ា', when: en ? '30 Nov' : '៣០ វិច្ឆិកា', s: 'blocked' }
    ].map(i => { const k = iss[i.id] || i.s; const set = (v) => () => this.setState({ iss: { ...iss, [i.id]: v } });
      return { ...i, bg: IS[k][0], fg: IS[k][1], state: IS[k][2], canSend: k === 'new', canFix: k === 'sent' || k === 'blocked', send: set('sent'), fix: set('fixed'), block: set('blocked') }; });
    const nOpen = issues.filter(i => i.canSend || i.canFix).length;
    const openCount = en ? nOpen + ' open' : 'មិនទាន់ដោះស្រាយ ' + '០១២៣៤៥៦៧៨៩'[nOpen];
    const QS = { ok: ['#EAF3E5', '#2F5E1D'], low: ['#FBEEE3', '#8F4510'] };
    const portable = [
      { name: en ? 'Projector' : 'ម៉ាស៊ីនបញ្ចាំង', code: 'PJ-01 … PJ-03', total: en ? '3' : '៣', free: en ? '2' : '២', k: 'ok', use: en ? 'PJ-02 · Angkor 15:00–16:30' : 'PJ-02 · អង្គរ 15:00–16:30' },
      { name: en ? 'Portable speaker' : 'ឧបករណ៍បំពងសំឡេងចល័ត', code: 'SP-01, SP-02', total: en ? '2' : '២', free: en ? '1' : '១', k: 'low', use: en ? 'SP-02 under repair until 10 Dec' : 'SP-02 កំពុងជួសជុល ដល់ ១០ ធ្នូ' },
      { name: en ? 'Laptop' : 'កុំព្យូទ័រយួរដៃ', code: 'LT-01 … LT-04', total: en ? '4' : '៤', free: en ? '3' : '៣', k: 'ok', use: en ? 'LT-01 · Bayon 14:00–16:00' : 'LT-01 · បាយ័ន 14:00–16:00' }
    ].map(q => ({ ...q, bg: QS[q.k][0], fg: QS[q.k][1] }));
    const vals = { t, tabs, issues, openCount, portable, rooms, equipOpts, rules, blocks, settings, approvers, holidays,
      tRooms: st.tab === 'rooms', tBlocks: st.tab === 'blocks', tSettings: st.tab === 'settings', tHolidays: st.tab === 'holidays', tIssues: st.tab === 'issues', tEquip: st.tab === 'equip' };
'''

tj = tabs_js("tab", [("rooms", "បន្ទប់ប្រជុំ"), ("blocks", "ការបិទបន្ទប់"), ("issues", "បញ្ហាបន្ទប់"), ("equip", "សម្ភារៈចល័ត"), ("settings", "វិធាន & អ្នកអនុម័ត"), ("holidays", "ថ្ងៃឈប់សម្រាក")])
tj = tj.replace("].map(t =>", "].map(x => (en ? { ...x, label: { rooms: 'Rooms', blocks: 'Room blocks', issues: 'Room problems', equip: 'Portable equipment', settings: 'Rules & approvers', holidays: 'Holidays' }[x.id] } : x)).map(t =>")
JS = JS.replace("TABS_PLACEHOLDER", tj)

print(page("Rooms.dc.html", "Web Rooms and Settings", MAIN, JS, state="{ tab: 'rooms' }", height=1000))
