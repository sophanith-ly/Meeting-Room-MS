from shell import page, CARD, BTN_PRIMARY, BTN_GHOST, CHIP, TABS, tabs_js, LOGO

MOUL = "font-family: 'Moul', 'Kantumruy Pro', serif; font-weight: 400"
PAPER = "flex: 0 1 794px; min-width: 0; box-sizing: border-box; background: #FFFFFF; box-shadow: 0 2px 10px rgba(20,24,31,0.12); padding: 56px 64px 64px; display: flex; flex-direction: column; gap: 14px; font-size: 14.5px; line-height: 1.9; color: #000000"
HEAD = '''<div style="display: flex; flex-direction: column; align-items: center; gap: 0">
            <span style="''' + MOUL + '''; font-size: 16px; line-height: 2">ព្រះរាជាណាចក្រកម្ពុជា</span>
            <span style="''' + MOUL + '''; font-size: 14.5px; line-height: 2">ជាតិ សាសនា ព្រះមហាក្សត្រ</span>
            <span aria-hidden="true" style="width: 120px; height: 2px; margin-top: 4px; background: #000000"></span>
          </div>
          <div style="display: flex; align-items: flex-start; gap: 12px; margin-top: -10px">
            <div style="display: flex; flex-direction: column; align-items: center; gap: 2px">
              <img src="''' + LOGO + '''" alt="Logo វិទ្យាស្ថានជាតិស្ថិតិ" style="width: 72px; height: 72px; object-fit: contain">
              <span style="''' + MOUL + '''; font-size: 12.5px; line-height: 2">ក្រសួងផែនការ</span>
              <span style="''' + MOUL + '''; font-size: 12.5px; line-height: 2">វិទ្យាស្ថានជាតិស្ថិតិ</span>
              <span style="font-size: 13.5px">{{ref}}</span>
            </div>
          </div>'''
SIDE_H = "margin: 0; font-size: 16px; font-weight: 700"

MAIN = '''    <header style="display: flex; flex-wrap: wrap; align-items: center; gap: 14px">
      <div style="flex: 1 1 320px; min-width: 0">
        <h1 style="margin: 0; font-size: 26px; font-weight: 700; line-height: 1.5">{{t.title}}</h1>
        <p style="margin: 0; font-size: 14.5px; color: #5B6470">{{t.sub}}</p>
      </div>
      <button type="button" style="''' + BTN_GHOST + '''">Word</button>
      <button type="button" style="''' + BTN_PRIMARY + '''">{{t.pdf}}</button>
    </header>
    ''' + TABS + '''

    <div style="display: flex; flex-wrap: wrap; gap: 24px; align-items: flex-start">
      <sc-if value="{{isMin}}" hint-placeholder-val="{{ true }}">
        <article aria-label="{{t.minTitle}}" style="''' + PAPER + '''">
          ''' + HEAD + '''
          <div style="text-align: center; display: flex; flex-direction: column; gap: 0; margin-top: 6px">
            <span style="''' + MOUL + '''; font-size: 17px; line-height: 2.1">កំណត់ហេតុ</span>
            <span style="''' + MOUL + '''; font-size: 14px; line-height: 2.1">ស្តីពី កិច្ចប្រជុំប្រចាំសប្តាហ៍ថ្នាក់ដឹកនាំ</span>
          </div>
          <div style="display: flex; flex-direction: column; gap: 0">
            <sc-for list="{{info}}" as="i" hint-placeholder-count="5"><div style="display: grid; grid-template-columns: 150px 1fr; gap: 8px"><span style="font-weight: 700">{{i.k}}</span><span>{{i.v}}</span></div></sc-for>
          </div>
          <sc-for list="{{sections}}" as="s" hint-placeholder-count="3">
            <section style="display: flex; flex-direction: column; gap: 2px">
              <h2 style="margin: 0; font-size: 15px; font-weight: 700">{{s.h}}</h2>
              <p style="margin: 0; text-indent: 32px; text-align: justify">{{s.body}}</p>
              <p style="margin: 0; padding-left: 32px"><strong>សេចក្តីសម្រេច៖</strong> {{s.dec}}</p>
            </section>
          </sc-for>
          <section style="display: flex; flex-direction: column; gap: 6px">
            <h2 style="margin: 0; font-size: 15px; font-weight: 700">ការងារត្រូវអនុវត្ត</h2>
            <table style="width: 100%; border-collapse: collapse; font-size: 13.5px; line-height: 1.7">
              <thead><tr><th style="border: 1px solid #000; padding: 4px 8px; width: 48px">ល.រ</th><th style="border: 1px solid #000; padding: 4px 8px; text-align: left">ការងារ</th><th style="border: 1px solid #000; padding: 4px 8px; width: 150px">អ្នកទទួលខុសត្រូវ</th><th style="border: 1px solid #000; padding: 4px 8px; width: 110px">កាលកំណត់</th></tr></thead>
              <tbody><sc-for list="{{tasks}}" as="r" hint-placeholder-count="3"><tr><td style="border: 1px solid #000; padding: 4px 8px; text-align: center">{{r.n}}</td><td style="border: 1px solid #000; padding: 4px 8px">{{r.task}}</td><td style="border: 1px solid #000; padding: 4px 8px">{{r.who}}</td><td style="border: 1px solid #000; padding: 4px 8px; text-align: center">{{r.due}}</td></tr></sc-for></tbody>
            </table>
          </section>
          <p style="margin: 0; text-indent: 32px">កិច្ចប្រជុំបានបញ្ចប់នៅវេលាម៉ោង ១២ និង ០៥ នាទី ថ្ងៃដដែល។</p>
          <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 0; margin-top: 6px; font-size: 14px">
            <span>ថ្ងៃព្រហស្បតិ៍ <span style="background: #FFF4C2">{{lunar}}</span> ឆ្នាំមមី អដ្ឋស័ក ព.ស. ២៥៧០</span>
            <span>រាជធានីភ្នំពេញ ថ្ងៃទី០៣ ខែធ្នូ ឆ្នាំ២០២៦</span>
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 24px; text-align: center; margin-top: 4px">
            <div style="display: flex; flex-direction: column; align-items: center; gap: 0">
              <span style="font-weight: 700">បានឃើញ និងឯកភាព</span>
              <span style="''' + MOUL + '''; font-size: 13.5px">អធិបតីកិច្ចប្រជុំ</span>
              <span style="height: 70px; width: 180px; margin: 6px 0; border: 1px dashed {{sigLine}}; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 12px; color: {{sigFg}}; font-family: 'Kantumruy Pro', sans-serif">{{sigChair}}</span>
              <span style="''' + MOUL + '''; font-size: 13.5px">នាយកវិទ្យាស្ថាន</span>
            </div>
            <div style="display: flex; flex-direction: column; align-items: center; gap: 0">
              <span style="font-weight: 700">&nbsp;</span>
              <span style="''' + MOUL + '''; font-size: 13.5px">អ្នកធ្វើកំណត់ហេតុ</span>
              <span style="height: 70px; width: 180px; margin: 6px 0; border: 1px dashed #8A939E; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 12px; color: #5B6470; font-family: 'Kantumruy Pro', sans-serif">{{t.sigHere}}</span>
              <span style="font-weight: 700">ចាន់ធី</span>
            </div>
          </div>
        </article>
      </sc-if>

      <sc-if value="{{isWeek}}" hint-placeholder-val="{{ false }}">
        <article aria-label="{{t.weekTitle}}" style="''' + PAPER + '''">
          ''' + HEAD + '''
          <div style="text-align: center; display: flex; flex-direction: column; gap: 0; margin-top: 6px">
            <span style="''' + MOUL + '''; font-size: 16px; line-height: 2.1">កម្មវិធីការងារប្រចាំសប្តាហ៍ របស់ថ្នាក់ដឹកនាំ</span>
            <span style="font-size: 14.5px; font-weight: 700">ពីថ្ងៃទី៣០ ខែវិច្ឆិកា ដល់ថ្ងៃទី០៤ ខែធ្នូ ឆ្នាំ២០២៦</span>
          </div>
          <table style="width: 100%; border-collapse: collapse; font-size: 13px; line-height: 1.7">
            <thead><tr><th style="border: 1px solid #000; padding: 4px 6px; width: 96px">ថ្ងៃ</th><th style="border: 1px solid #000; padding: 4px 6px; width: 70px">ម៉ោង</th><th style="border: 1px solid #000; padding: 4px 6px; text-align: left">កម្មវិធី</th><th style="border: 1px solid #000; padding: 4px 6px; width: 130px">ទីកន្លែង</th><th style="border: 1px solid #000; padding: 4px 6px; width: 130px">ថ្នាក់ដឹកនាំ</th></tr></thead>
            <tbody><sc-for list="{{program}}" as="r" hint-placeholder-count="10"><tr><td style="border: 1px solid #000; padding: 4px 6px; font-weight: 700; vertical-align: top">{{r.day}}</td><td style="border: 1px solid #000; padding: 4px 6px; text-align: center; vertical-align: top">{{r.time}}</td><td style="border: 1px solid #000; padding: 4px 6px; vertical-align: top">{{r.what}}</td><td style="border: 1px solid #000; padding: 4px 6px; vertical-align: top">{{r.where}}</td><td style="border: 1px solid #000; padding: 4px 6px; vertical-align: top">{{r.who}}</td></tr></sc-for></tbody>
          </table>
          <p style="margin: 0; font-size: 13px">កំណត់សម្គាល់៖ កម្មវិធីសម្ងាត់ ឬផ្ទាល់ខ្លួន មិនត្រូវបានបង្ហាញក្នុងឯកសារនេះទេ។</p>
          <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 0; font-size: 14px">
            <span>រាជធានីភ្នំពេញ ថ្ងៃទី២៧ ខែវិច្ឆិកា ឆ្នាំ២០២៦</span>
            <span style="''' + MOUL + '''; font-size: 13.5px; margin-right: 40px">នាយកដ្ឋានរដ្ឋបាល និងហិរញ្ញវត្ថុ</span>
          </div>
        </article>
      </sc-if>

      <aside style="flex: 1 1 300px; min-width: 0; display: flex; flex-direction: column; gap: 16px">
        <section style="''' + CARD + '''; display: flex; flex-direction: column; gap: 10px">
          <h2 style="''' + SIDE_H + '''">{{t.status}}</h2>
          <sc-for list="{{status}}" as="s" hint-placeholder-count="4"><div style="display: flex; gap: 10px; align-items: flex-start; font-size: 13.5px; line-height: 1.6"><span style="width: 10px; height: 10px; border-radius: 50%; margin-top: 6px; flex: none; background: {{s.c}}"></span><span><strong>{{s.k}}</strong><br><span style="color: #5B6470">{{s.v}}</span></span></div></sc-for>
          <button type="button" onClick="{{toggleApprove}}" style="''' + BTN_PRIMARY + '''">{{approveLabel}}</button>
        </section>
        <section style="''' + CARD + '''; display: flex; flex-direction: column; gap: 8px">
          <h2 style="''' + SIDE_H + '''">{{t.parts}}</h2>
          <ul style="margin: 0; padding-left: 18px; font-size: 13.5px; line-height: 1.8; color: #3B434D"><sc-for list="{{parts}}" as="p" hint-placeholder-count="6"><li>{{p}}</li></sc-for></ul>
        </section>
        <section style="''' + CARD + '''; display: flex; flex-direction: column; gap: 8px; background: #FFFBEA; border-color: #F0E2A6">
          <h2 style="''' + SIDE_H + '''">{{t.check}}</h2>
          <p style="margin: 0; font-size: 13px; line-height: 1.75; color: #4B3B00">{{t.checkNote}}</p>
        </section>
      </aside>
    </div>
'''

JS = r'''
    const en = st.lang === 'en';
    const t = en ? {
      title: 'Official documents', sub: 'Proposed standard templates for NIS. Generated from the meeting data, exported as PDF or Word.', pdf: 'Export PDF',
      minTitle: 'Official minutes', weekTitle: 'Weekly leaders\' programme', sigHere: 'Signature', status: 'Status',
      parts: 'What the template contains', check: 'Please check with NIS',
      checkNote: 'NIS has no official minutes template yet, so this is a proposal. Please confirm the reference number format, the signature layout and who signs. The lunar date (highlighted) is calculated by the system.'
    } : {
      title: 'ឯកសារផ្លូវការ', sub: 'គំរូស្តង់ដារដែលស្នើសម្រាប់ NIS។ បង្កើតពីទិន្នន័យកិច្ចប្រជុំ ហើយនាំចេញជា PDF ឬ Word។', pdf: 'នាំចេញ PDF',
      minTitle: 'កំណត់ហេតុផ្លូវការ', weekTitle: 'កម្មវិធីប្រចាំសប្តាហ៍ថ្នាក់ដឹកនាំ', sigHere: 'ហត្ថលេខា', status: 'ស្ថានភាព',
      parts: 'ផ្នែកនៃគំរូ', check: 'សូមពិនិត្យជាមួយ NIS',
      checkNote: 'NIS មិនទាន់មានគំរូកំណត់ហេតុផ្លូវការទេ ដូច្នេះនេះជាសំណើ។ សូមបញ្ជាក់ទម្រង់លេខលិខិត ប្លង់ហត្ថលេខា និងអ្នកចុះហត្ថលេខា។ ថ្ងៃចន្ទគតិ (ផ្ទៃពណ៌លឿង) គណនាដោយប្រព័ន្ធ។'
    };
TABS_PLACEHOLDER
    const ok = !!st.approved;
    const info = [
      { k: 'ពេលវេលា៖', v: 'ម៉ោង ១០:៣០ ដល់ ១២:០៥ ថ្ងៃព្រហស្បតិ៍ ទី០៣ ខែធ្នូ ឆ្នាំ២០២៦' },
      { k: 'ទីកន្លែង៖', v: 'បន្ទប់ប្រជុំមេគង្គ ជាន់ទី១ វិទ្យាស្ថានជាតិស្ថិតិ (និងតាម Zoom)' },
      { k: 'អធិបតី៖', v: 'ឯកឧត្តម នាយកវិទ្យាស្ថានជាតិស្ថិតិ' },
      { k: 'អ្នកចូលរួម៖', v: 'វត្តមាន ១៥ រូប តំណាង ០២ រូប អវត្តមានមានច្បាប់ ០២ រូប (បញ្ជីភ្ជាប់)' },
      { k: 'អ្នកធ្វើកំណត់ហេតុ៖', v: 'លោក ចាន់ធី មន្ត្រីនាយកដ្ឋានរដ្ឋបាល និងហិរញ្ញវត្ថុ' }
    ];
    const sections = [
      { h: '១. លទ្ធផលជំរឿនពាក់កណ្តាលឆ្នាំ', body: 'លោក សុខា ប្រធាននាយកដ្ឋានស្ថិតិប្រជាសាស្ត្រ បានបង្ហាញអត្រាគ្របដណ្តប់ ៩៦% និងខេត្តចំនួនពីរដែលយឺតពេល។ អង្គប្រជុំបានស្នើឲ្យចុះពិនិត្យដល់មូលដ្ឋាន។', dec: 'ចុះពិនិត្យនៅខេត្តទាំងពីរ មុនថ្ងៃទី២០ ខែធ្នូ ឆ្នាំ២០២៦។' },
      { h: '២. ការកែសម្រួលវិធីសាស្ត្រ CPI', body: 'អង្គប្រជុំបានពិភាក្សាលើទម្ងន់កញ្ចប់ទំនិញថ្មី។ នាយករងបានស្នើឲ្យធ្វើការប្រៀបធៀបជាមួយទម្ងន់ចាស់ មុនដាក់ឲ្យប្រើប្រាស់។', dec: 'ឯកភាពជាគោលការណ៍ ហើយការប្រៀបធៀបត្រូវរួចរាល់មុនថ្ងៃទី១៥ ខែធ្នូ។' },
      { h: '៣. ថវិកាបន្ទប់ប្រជុំឆ្នាំ ២០២៧', body: 'នាយកដ្ឋានរដ្ឋបាល និងហិរញ្ញវត្ថុ បានបង្ហាញតម្លៃអេក្រង់ថ្មីចំនួនពីរ សម្រាប់បន្ទប់អង្គរ និងព្រះវិហារ។', dec: 'អនុម័ត ហើយអនុវត្តការទិញក្នុងត្រីមាសទី១ ឆ្នាំ២០២៧។' }
    ];
    const tasks = [
      { n: '១', task: 'ចុះពិនិត្យជំរឿននៅខេត្តពីរ', who: 'លោក សុខា', due: '២០/១២/២០២៦' },
      { n: '២', task: 'ប្រៀបធៀបទម្ងន់ CPI ចាស់ និងថ្មី', who: 'លោកស្រី ម៉ាលីស', due: '១៥/១២/២០២៦' },
      { n: '៣', task: 'រៀបចំលទ្ធកម្មអេក្រង់ថ្មី', who: 'នាយកដ្ឋានរដ្ឋបាល', due: '៣១/០៣/២០២៧' }
    ];
    const program = [
      { day: 'ច័ន្ទ ៣០/១១', time: '០៨:០០', what: 'ប្រជុំបុគ្គលិកប្រចាំខែ', where: 'បន្ទប់មេគង្គ', who: 'នាយកវិទ្យាស្ថាន' },
      { day: '', time: '០៩:០០', what: 'ប្រជុំក្រុមប្រឹក្សាភិបាល', where: 'បន្ទប់បាយ័ន', who: 'ប្រធានក្រុមប្រឹក្សាភិបាល' },
      { day: 'អង្គារ ០១/១២', time: '០៩:០០', what: 'ពិភាក្សាផែនការស្ថិតិជាតិ', where: 'ក្រសួងផែនការ', who: 'នាយកវិទ្យាស្ថាន' },
      { day: '', time: '០៩:០០', what: 'ពិនិត្យវិធីសាស្ត្រ CPI', where: 'បន្ទប់អង្គរ', who: 'នាយករង វិចិត្រ' },
      { day: 'ពុធ ០២/១២', time: '០៨:៣០', what: 'ប្រជុំក្រុមជំរឿន', where: 'បន្ទប់បាយ័ន', who: 'នាយករង សុភា' },
      { day: 'ព្រហ ០៣/១២', time: '១០:៣០', what: 'ប្រជុំប្រចាំសប្តាហ៍ថ្នាក់ដឹកនាំ', where: 'បន្ទប់មេគង្គ', who: 'នាយកវិទ្យាស្ថាន' },
      { day: '', time: '១៥:០០', what: 'បេសកកម្មនៅខេត្តសៀមរាប', where: 'ខេត្តសៀមរាប', who: 'នាយកវិទ្យាស្ថាន' },
      { day: 'សុក្រ ០៤/១២', time: '០៨:៣០', what: 'ពិធីបើកវេទិកាជាតិស្តីពីទិន្នន័យ', where: 'សណ្ឋាគារ (ភ្នំពេញ)', who: 'ប្រធានក្រុមប្រឹក្សាភិបាល' },
      { day: '', time: '០៩:០០', what: 'ជួបពិភាក្សាជាមួយ UNFPA', where: 'បន្ទប់មេគង្គ', who: 'នាយករង វិចិត្រ (ស្តីទី)' }
    ];
    const status = en ? [
      { c: '#3E7B27', k: 'Draft written', v: 'Chanthy · v3 · 3 Dec 14:10' },
      { c: ok ? '#3E7B27' : '#A65015', k: ok ? 'Approved by the chair' : 'Waiting for the chair', v: ok ? 'Director General · 3 Dec 16:30' : 'Director General was notified on Telegram' },
      { c: '#CDD3D8', k: 'Reference number', v: ok ? 'Given on approval: 042' : 'Given automatically on approval' },
      { c: '#CDD3D8', k: 'Shared and locked', v: 'After recipients are chosen' }
    ] : [
      { c: '#3E7B27', k: 'បានសរសេរព្រាង', v: 'ចាន់ធី · v3 · ៣ ធ្នូ 14:10' },
      { c: ok ? '#3E7B27' : '#A65015', k: ok ? 'អធិបតីបានអនុម័ត' : 'រង់ចាំអធិបតីអនុម័ត', v: ok ? 'នាយកវិទ្យាស្ថាន · ៣ ធ្នូ 16:30' : 'បានជូនដំណឹងនាយកវិទ្យាស្ថាន តាម Telegram' },
      { c: '#CDD3D8', k: 'លេខលិខិត', v: ok ? 'ផ្តល់ពេលអនុម័ត៖ ០៤២' : 'ផ្តល់ដោយស្វ័យប្រវត្តិពេលអនុម័ត' },
      { c: '#CDD3D8', k: 'ចែកចាយ & ចាក់សោ', v: 'ក្រោយជ្រើសអ្នកទទួល' }
    ];
    const parts = en
      ? ['National header and NIS logo', 'Reference number (automatic)', 'Time, place, chair, attendance, minute-taker', 'Discussion and decision per agenda item', 'Follow-up table with owner and due date', 'Lunar and solar date, Khmer numerals', 'Signatures of the chair and minute-taker']
      : ['ក្បាលលិខិតជាតិ និង Logo NIS', 'លេខលិខិត (ស្វ័យប្រវត្តិ)', 'ពេលវេលា ទីកន្លែង អធិបតី វត្តមាន អ្នកកត់ត្រា', 'ខ្លឹមសារ និងសេចក្តីសម្រេច តាមចំណុចរបៀបវារៈ', 'តារាងការងារ អ្នកទទួលខុសត្រូវ និងកាលកំណត់', 'កាលបរិច្ឆេទចន្ទគតិ និងសុរិយគតិ លេខខ្មែរ', 'ហត្ថលេខាអធិបតី និងអ្នកធ្វើកំណត់ហេតុ'];
    const vals = { t, tabs, info, sections, tasks, program, status, parts,
      isMin: st.tab === 'min', isWeek: st.tab === 'week',
      ref: ok ? 'លេខ៖ ០៤២ វ.ជ.ស' : 'លេខ៖ .......... វ.ជ.ស',
      lunar: '..... ខែ.....',
      sigChair: ok ? (en ? 'Approved digitally · 3 Dec 16:30' : 'អនុម័តតាមប្រព័ន្ធ · ៣ ធ្នូ 16:30') : (en ? 'Waiting for approval' : 'រង់ចាំការអនុម័ត'),
      sigLine: ok ? '#3E7B27' : '#8A939E', sigFg: ok ? '#2F5E1D' : '#5B6470',
      approveLabel: ok ? (en ? 'Undo (demo)' : 'ត្រលប់ (សាកល្បង)') : (en ? 'Approve as chair (demo)' : 'អនុម័តជាអធិបតី (សាកល្បង)'),
      toggleApprove: () => this.setState({ approved: !ok }) };
'''

tj = tabs_js("tab", [("min", "កំណត់ហេតុផ្លូវការ"), ("week", "កម្មវិធីប្រចាំសប្តាហ៍ថ្នាក់ដឹកនាំ")])
tj = tj.replace("].map(t =>", "].map(x => (en ? { ...x, label: { min: 'Official minutes', week: 'Weekly leaders\\' programme' }[x.id] } : x)).map(t =>")
JS = JS.replace("TABS_PLACEHOLDER", tj)

print(page("Docs.dc.html", "Web Official Documents", MAIN, JS, state="{ tab: 'min', approved: false }", height=1700))
