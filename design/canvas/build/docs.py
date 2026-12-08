from shell import page, CARD, BTN_PRIMARY, BTN_GHOST, CHIP, TABS, tabs_js, LOGO, QR_JS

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
      <sc-if value="{{isInv}}" hint-placeholder-val="{{ true }}">
        <article aria-label="{{t.invTitle}}" style="flex: 0 1 794px; min-width: 0; box-sizing: border-box; background: #FFFFFF; box-shadow: 0 2px 10px rgba(20,24,31,0.12); padding: 56px 64px 64px; display: flex; flex-direction: column; gap: 14px; font-size: 14.5px; line-height: 1.9; color: #000000">
          <div style="display: flex; flex-direction: column; align-items: center; gap: 0">
            <span style="font-family: 'Moul', 'Kantumruy Pro', serif; font-weight: 400; font-size: 16px; line-height: 2">ព្រះរាជាណាចក្រកម្ពុជា</span>
            <span style="font-family: 'Moul', 'Kantumruy Pro', serif; font-weight: 400; font-size: 14.5px; line-height: 2">ជាតិ សាសនា ព្រះមហាក្សត្រ</span>
            <span aria-hidden="true" style="width: 120px; height: 2px; margin-top: 4px; background: #000000"></span>
          </div>
          <div style="display: flex; align-items: flex-start; gap: 12px; margin-top: -10px">
            <div style="display: flex; flex-direction: column; align-items: center; gap: 2px">
              <img src="/_blob/03bdf033fbd37908d09baa8f0dd5acc6" alt="Logo វិទ្យាស្ថានជាតិស្ថិតិ" style="width: 72px; height: 72px; object-fit: contain">
              <span style="font-family: 'Moul', 'Kantumruy Pro', serif; font-weight: 400; font-size: 12.5px; line-height: 2">ក្រសួងផែនការ</span>
              <span style="font-family: 'Moul', 'Kantumruy Pro', serif; font-weight: 400; font-size: 12.5px; line-height: 2">វិទ្យាស្ថានជាតិស្ថិតិ</span>
              <span style="font-size: 13.5px">{{invRef}}</span>
            </div>
          </div>
          <div style="text-align: center; display: flex; flex-direction: column; gap: 0; margin-top: 6px">
            <span style="font-family: 'Moul', 'Kantumruy Pro', serif; font-weight: 400; font-size: 17px; line-height: 2.1">លិខិតអញ្ជើញ</span>
          </div>
          <p style="margin: 0; text-align: center"><strong>សូមគោរពជូន</strong> {{rcpt.to}}</p>
          <div style="display: grid; grid-template-columns: 90px 1fr; gap: 8px"><strong>កម្មវត្ថុ៖</strong><span>សូមអញ្ជើញចូលរួមកិច្ចប្រជុំប្រចាំសប្តាហ៍ថ្នាក់ដឹកនាំ</span></div>
          <p style="margin: 0; text-indent: 32px; text-align: justify">វិទ្យាស្ថានជាតិស្ថិតិ នឹងរៀបចំកិច្ចប្រជុំប្រចាំសប្តាហ៍ថ្នាក់ដឹកនាំ ក្រោមអធិបតីភាព ឯកឧត្តម នាយកវិទ្យាស្ថានជាតិស្ថិតិ ដើម្បីពិនិត្យលទ្ធផលជំរឿនពាក់កណ្តាលឆ្នាំ ការកែសម្រួលវិធីសាស្ត្រ CPI និងថវិកាបន្ទប់ប្រជុំឆ្នាំ ២០២៧។</p>
          <div style="display: flex; flex-direction: column; gap: 0; padding-left: 32px">
            <sc-for list="{{invInfo}}" as="i" hint-placeholder-count="4"><div style="display: grid; grid-template-columns: 110px 1fr; gap: 8px"><span style="font-weight: 700">{{i.k}}</span><span>{{i.v}}</span></div></sc-for>
          </div>
          <p style="margin: 0; text-indent: 32px; text-align: justify">{{rcpt.body}}</p>
          <p style="margin: 0; text-indent: 32px">សូម{{rcpt.honor}} ទទួលនូវការគោរពដ៏ខ្ពង់ខ្ពស់អំពីខ្ញុំ។</p>
          <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: 16px; margin-top: 4px">
            <div style="display: flex; flex-wrap: wrap; gap: 10px"><sc-for list="{{qrs}}" as="q" hint-placeholder-count="3"><div style="display: flex; flex-direction: column; align-items: center; gap: 4px; width: 132px; text-align: center"><svg width="96" height="96" viewBox="-10 -10 230 230" role="img" aria-label="{{q.label}}" style="border: 1px solid #000000"><sc-for list="{{q.cells}}" as="c" hint-placeholder-count="200"><rect x="{{c.x}}" y="{{c.y}}" width="10" height="10" fill="#000000"></rect></sc-for></svg><span style="font-size: 11.5px; line-height: 1.5; font-weight: 700">{{q.label}}</span><span style="font-size: 10.5px; line-height: 1.5; color: #3B434D; font-family: 'Kantumruy Pro', sans-serif">{{q.hint}}</span></div></sc-for></div>
            <div style="display: flex; flex-direction: column; align-items: center; gap: 0; font-size: 14px">
              <span>ថ្ងៃអង្គារ <span style="background: #FFF4C2">..... ខែ.....</span> ឆ្នាំមមី អដ្ឋស័ក ព.ស. ២៥៧០</span>
              <span>រាជធានីភ្នំពេញ ថ្ងៃទី០១ ខែធ្នូ ឆ្នាំ២០២៦</span>
              <span style="font-family: 'Moul', 'Kantumruy Pro', serif; font-weight: 400; font-size: 13.5px; margin-top: 4px">{{signerTitle}}</span>
              <span style="height: 64px; width: 180px; margin: 6px 0; border: 1px dashed {{sigLineInv}}; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 12px; color: {{sigFgInv}}; font-family: 'Kantumruy Pro', sans-serif">{{sigTextInv}}</span>
            </div>
          </div>
        </article>
      </sc-if>

      <sc-if value="{{isMin}}" hint-placeholder-val="{{ false }}">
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

      <sc-if value="{{isInv}}" hint-placeholder-val="{{ true }}">
      <aside style="flex: 1 1 300px; min-width: 0; display: flex; flex-direction: column; gap: 16px">
        <section style="background: #FFFFFF; border: 1px solid #E3E7EA; border-radius: 16px; padding: 20px 22px; display: flex; flex-direction: column; gap: 10px">
          <h2 style="margin: 0; font-size: 16px; font-weight: 700">{{t.makeInv}}</h2>
          <span style="font-size: 13px; font-weight: 600">{{t.lmode}}</span>
          <div role="group" style="display: flex; gap: 4px; padding: 4px; background: #E9EDF0; border-radius: 12px"><sc-for list="{{lmodes}}" as="o" hint-placeholder-count="2"><button type="button" aria-pressed="{{o.aria}}" onClick="{{o.pick}}" style="flex: 1 1 0; min-width: 0; min-height: 44px; padding: 0 6px; border: 0; border-radius: 9px; background: {{o.bg}}; color: {{o.fg}}; font: inherit; font-size: 13px; font-weight: {{o.weight}}">{{o.label}}</button></sc-for></div>
          <p style="margin: 0; font-size: 12.5px; line-height: 1.7; color: #5B6470">{{lmodeNote}}</p>
          <sc-if value="{{perPerson}}" hint-placeholder-val="{{ true }}"><div style="display: flex; flex-direction: column; gap: 6px">
            <span style="font-size: 13px; font-weight: 600">{{t.preview}}</span>
            <div style="display: flex; flex-wrap: wrap; gap: 6px"><sc-for list="{{rcpts}}" as="r" hint-placeholder-count="4"><button type="button" aria-pressed="{{r.aria}}" onClick="{{r.pick}}" style="min-height: 44px; padding: 0 12px; border-radius: 999px; border: 1px solid {{r.line}}; background: {{r.bg}}; color: {{r.fg}}; font: inherit; font-size: 13px">{{r.short}}</button></sc-for></div>
          </div></sc-if>
          <span style="font-size: 13px; font-weight: 600">{{t.qrOn}}</span>
          <sc-for list="{{qopts}}" as="o" hint-placeholder-count="4"><button type="button" onClick="{{o.toggle}}" aria-pressed="{{o.aria}}" style="display: flex; align-items: flex-start; gap: 10px; min-height: 44px; padding: 8px 10px; border: 1px solid #E3E7EA; border-radius: 10px; background: #FFFFFF; font: inherit; text-align: left; opacity: {{o.op}}"><span aria-hidden="true" style="width: 18px; height: 18px; box-sizing: border-box; border-radius: 5px; background: {{o.box}}; border: {{o.line}}; display: flex; align-items: center; justify-content: center; flex: none"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"></path></svg></span><span style="flex: 1"><span style="display: block; font-size: 13.5px; font-weight: 600">{{o.label}}</span><span style="display: block; font-size: 12px; line-height: 1.6; color: #5B6470">{{o.hint}}</span></span></button></sc-for>
          <span style="font-size: 13px; font-weight: 600">{{t.signerL}}</span>
          <div style="display: flex; flex-direction: column; gap: 6px"><sc-for list="{{signers}}" as="g" hint-placeholder-count="3"><button type="button" role="radio" aria-checked="{{g.aria}}" onClick="{{g.pick}}" style="display: flex; align-items: center; gap: 10px; min-height: 44px; padding: 0 10px; border: 1px solid {{g.line}}; border-radius: 10px; background: {{g.bg}}; font: inherit; font-size: 13.5px; text-align: left"><span aria-hidden="true" style="width: 16px; height: 16px; box-sizing: border-box; border-radius: 50%; border: {{g.ring}}; flex: none"></span>{{g.label}}</button></sc-for></div>
        </section>
        <section style="background: #FFFFFF; border: 1px solid #E3E7EA; border-radius: 16px; padding: 20px 22px; display: flex; flex-direction: column; gap: 10px">
          <h2 style="margin: 0; font-size: 16px; font-weight: 700">{{t.status}}</h2>
          <sc-for list="{{invStatus}}" as="s" hint-placeholder-count="4"><div style="display: flex; gap: 10px; align-items: flex-start; font-size: 13.5px; line-height: 1.6"><span style="width: 10px; height: 10px; border-radius: 50%; margin-top: 6px; flex: none; background: {{s.c}}"></span><span><strong>{{s.k}}</strong><br><span style="color: #5B6470">{{s.v}}</span></span></div></sc-for>
          <button type="button" onClick="{{toggleSign}}" style="min-height: 44px; padding: 0 18px; border: 0; border-radius: 10px; background: {{accent}}; color: #FFFFFF; text-decoration: none; font: inherit; font-size: 15px; font-weight: 600; display: inline-flex; align-items: center; justify-content: center; gap: 8px">{{signLabel}}</button>
          <div style="display: flex; flex-wrap: wrap; gap: 8px"><button type="button" style="min-height: 44px; padding: 0 16px; border: 1px solid #CDD3D8; border-radius: 10px; background: #FFFFFF; color: #14181F; text-decoration: none; font: inherit; font-size: 14px; font-weight: 600; display: inline-flex; align-items: center; justify-content: center; gap: 8px; flex: 1">{{exportLabel}}</button><button type="button" onClick="{{send}}" style="min-height: 44px; padding: 0 16px; border: 1px solid #CDD3D8; border-radius: 10px; background: #FFFFFF; color: #14181F; text-decoration: none; font: inherit; font-size: 14px; font-weight: 600; display: inline-flex; align-items: center; justify-content: center; gap: 8px; flex: 1">{{t.sendL}}</button></div>
          <sc-if value="{{sent}}" hint-placeholder-val="{{ false }}"><p role="status" style="margin: 0; padding: 8px 10px; border-radius: 10px; background: {{sentBg}}; color: {{sentFg}}; font-size: 13px; font-weight: 600">{{sentText}}</p></sc-if>
        </section>
        <section style="background: #FFFFFF; border: 1px solid #E3E7EA; border-radius: 16px; padding: 20px 22px; display: flex; flex-direction: column; gap: 8px; background: #FFFBEA; border-color: #F0E2A6">
          <h2 style="margin: 0; font-size: 16px; font-weight: 700">{{t.check}}</h2>
          <p style="margin: 0; font-size: 13px; line-height: 1.75; color: #4B3B00">{{t.invCheck}}</p>
        </section>
      </aside>
      </sc-if>
      <sc-if value="{{notInv}}" hint-placeholder-val="{{ false }}">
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
      </sc-if>
    </div>
'''

JS = r'''
    const en = st.lang === 'en';
    const t = en ? {
      title: 'Official documents', sub: 'Proposed standard templates for NIS: invitation letters with QR codes, minutes and the weekly programme. Generated from the meeting data, exported as PDF or Word.', pdf: 'Export PDF',
      invTitle: 'Invitation letter', makeInv: 'Create invitation letter', lmode: 'Letters', preview: 'Preview the letter for', qrOn: 'QR codes on the letter', signerL: 'Signed by', sendL: 'Send', invCheck: 'The personal attendance QR is the same one people see in the app, so a printed letter also works at the door. The verify QR opens an NIS page that confirms the letter is real (number, date, signer). Please confirm the letter wording and the reference number format.',
      minTitle: 'Official minutes', weekTitle: 'Weekly leaders\' programme', sigHere: 'Signature', status: 'Status',
      parts: 'What the template contains', check: 'Please check with NIS',
      checkNote: 'NIS has no official minutes template yet, so this is a proposal. Please confirm the reference number format, the signature layout and who signs. The lunar date (highlighted) is calculated by the system.'
    } : {
      title: 'ឯកសារផ្លូវការ', sub: 'គំរូស្តង់ដារដែលស្នើសម្រាប់ NIS៖ លិខិតអញ្ជើញមាន QR កំណត់ហេតុ និងកម្មវិធីប្រចាំសប្តាហ៍។ បង្កើតពីទិន្នន័យកិច្ចប្រជុំ ហើយនាំចេញជា PDF ឬ Word។', pdf: 'នាំចេញ PDF',
      invTitle: 'លិខិតអញ្ជើញ', makeInv: 'បង្កើតលិខិតអញ្ជើញ', lmode: 'ចំនួនលិខិត', preview: 'មើលលិខិតរបស់', qrOn: 'QR លើលិខិត', signerL: 'អ្នកចុះហត្ថលេខា', sendL: 'ផ្ញើ', invCheck: 'QR វត្តមានផ្ទាល់ខ្លួន គឺ QR ដដែលដែលអ្នកចូលរួមឃើញក្នុងកម្មវិធី ដូច្នេះលិខិតបោះពុម្ពក៏ស្កេននៅមាត់ទ្វារបានដែរ។ QR ផ្ទៀងផ្ទាត់ បើកទំព័រ NIS ដែលបញ្ជាក់ថាលិខិតនេះពិត (លេខ ថ្ងៃ អ្នកចុះហត្ថលេខា)។ សូមបញ្ជាក់ខ្លឹមសារលិខិត និងទម្រង់លេខលិខិត។',
      minTitle: 'កំណត់ហេតុផ្លូវការ', weekTitle: 'កម្មវិធីប្រចាំសប្តាហ៍ថ្នាក់ដឹកនាំ', sigHere: 'ហត្ថលេខា', status: 'ស្ថានភាព',
      parts: 'ផ្នែកនៃគំរូ', check: 'សូមពិនិត្យជាមួយ NIS',
      checkNote: 'NIS មិនទាន់មានគំរូកំណត់ហេតុផ្លូវការទេ ដូច្នេះនេះជាសំណើ។ សូមបញ្ជាក់ទម្រង់លេខលិខិត ប្លង់ហត្ថលេខា និងអ្នកចុះហត្ថលេខា។ ថ្ងៃចន្ទគតិ (ផ្ទៃពណ៌លឿង) គណនាដោយប្រព័ន្ធ។'
    };
TABS_PLACEHOLDER
QRJS_PLACEHOLDER
    const signed = !!st.signed;
    const per = st.lmode !== 'one';
    const lmodes = [['per', en ? 'One per person' : 'មួយនាក់មួយច្បាប់'], ['one', en ? 'One shared letter' : 'លិខិតរួមមួយ']].map(([id, label]) => { const on = (per ? 'per' : 'one') === id;
      return { label, aria: on ? 'true' : 'false', bg: on ? '#FFFFFF' : 'transparent', fg: on ? '#14181F' : '#4B5563', weight: on ? 600 : 500, pick: () => this.setState({ lmode: id }) }; });
    const lmodeNote = per ? (en ? '17 letters, each with the person\'s name and personal attendance QR.' : 'លិខិត ១៧ ច្បាប់ ម្នាក់ៗមានឈ្មោះ និង QR វត្តមានផ្ទាល់ខ្លួន។')
      : (en ? 'One letter for everyone, sent to departments. No personal QR: people use the QR in the app.' : 'លិខិតមួយសម្រាប់ទាំងអស់គ្នា ផ្ញើទៅនាយកដ្ឋាន។ គ្មាន QR ផ្ទាល់ខ្លួន៖ អ្នកចូលរួមប្រើ QR ក្នុងកម្មវិធី។');
    const R = [
      { id: 'vi', short: en ? 'Vichet' : 'វិចិត្រ', to: 'ឯកឧត្តម វិចិត្រ នាយករងវិទ្យាស្ថានជាតិស្ថិតិ', honor: 'ឯកឧត្តម', seed: 301, guest: false },
      { id: 'so', short: en ? 'Sokha' : 'សុខា', to: 'លោក សុខា ប្រធាននាយកដ្ឋានស្ថិតិប្រជាសាស្ត្រ', honor: 'លោក', seed: 302, guest: false },
      { id: 'ch', short: en ? 'Chanthy' : 'ចាន់ធី', to: 'លោក ចាន់ធី មន្ត្រីនាយកដ្ឋានរដ្ឋបាល និងហិរញ្ញវត្ថុ', honor: 'លោក', seed: 303, guest: false },
      { id: 'al', short: 'Anna Lee (UNFPA)', to: 'Ms. Anna Lee, Programme Officer, UNFPA Cambodia', honor: 'លោកស្រី', seed: 304, guest: true }
    ];
    const rid = st.rcpt || 'vi';
    const rcpts = R.map(r => { const on = rid === r.id; return { short: r.short, aria: on ? 'true' : 'false', bg: on ? '#EBEBFA' : '#FFFFFF', fg: on ? '#14147A' : '#3B434D', line: on ? '#BFC0EC' : '#E3E7EA', pick: () => this.setState({ rcpt: r.id }) }; });
    const cur = R.find(r => r.id === rid);
    const rcpt = per ? { to: cur.to, honor: cur.honor, body: cur.guest ? 'សូមបង្ហាញ QR នៅលើលិខិតនេះ ដល់ប៉ុស្តិ៍សន្តិសុខ និងអ្នកចុះវត្តមាន ពេលមកដល់។ សូមស្កេន QR ផែនទី ដើម្បីមើលទីតាំង។' : 'សូមស្កេន QR ផ្ទាល់ខ្លួនខាងក្រោម ឬក្នុងកម្មវិធី NIS ពេលមកដល់ ដើម្បីចុះវត្តមាន។' }
      : { to: 'ឯកឧត្តម លោកជំទាវ លោក លោកស្រី ប្រធាន និងអនុប្រធាននាយកដ្ឋាន', honor: 'ឯកឧត្តម លោកជំទាវ លោក លោកស្រី', body: 'សូមបង្ហាញ QR ផ្ទាល់ខ្លួនក្នុងកម្មវិធី NIS ពេលមកដល់ ដើម្បីចុះវត្តមាន។' };
    const qsel = st.qsel || {};
    const QO = [
      ['att', en ? 'Personal attendance QR' : 'QR វត្តមានផ្ទាល់ខ្លួន', en ? 'Scanned at the door; one per person' : 'ស្កេននៅមាត់ទ្វារ ម្នាក់មួយ', 'QR វត្តមាន', 0],
      ['map', en ? 'Map QR' : 'QR ផែនទី', en ? 'Opens Google Maps to the room' : 'បើក Google Maps ទៅបន្ទប់', 'QR ផែនទី', 131],
      ['zoom', en ? 'Online meeting QR' : 'QR ចូលប្រជុំអនឡាញ', en ? 'Opens the Zoom link' : 'បើកតំណ Zoom', 'QR Zoom', 517],
      ['ver', en ? 'Verify QR' : 'QR ផ្ទៀងផ្ទាត់', en ? 'Confirms the letter is genuine' : 'បញ្ជាក់ថាលិខិតពិត', 'QR ផ្ទៀងផ្ទាត់', 733]
    ];
    const qopts = QO.map(([id, label, hint]) => { const off = id === 'att' && !per; const on = !!qsel[id] && !off;
      return { label, hint: off ? (en ? 'Only for one letter per person' : 'សម្រាប់តែលិខិតម្នាក់មួយច្បាប់') : hint, aria: on ? 'true' : 'false', op: off ? '0.55' : '1', box: on ? accent : '#FFFFFF', line: on ? '1.5px solid ' + accent : '1.5px solid #8A939E',
        toggle: () => { if (!off) this.setState({ qsel: { ...qsel, [id]: !qsel[id] } }); } }; });
    const qrs = QO.filter(([id]) => !!qsel[id] && !(id === 'att' && !per)).map(([id, , , cap, seed]) => ({ label: cap,
      hint: id === 'att' ? cur.short : id === 'map' ? 'បន្ទប់មេគង្គ ជាន់ ១' : id === 'zoom' ? 'ID 845 1200 7731' : (signed ? 'លេខ ០៤៣' : 'ពេលចុះហត្ថលេខា'),
      cells: qr(id === 'att' ? cur.seed : seed) }));
    const invInfo = [
      { k: 'ពេលវេលា៖', v: 'ម៉ោង ១០:៣០ ថ្ងៃព្រហស្បតិ៍ ទី០៣ ខែធ្នូ ឆ្នាំ២០២៦' },
      { k: 'ទីកន្លែង៖', v: 'បន្ទប់ប្រជុំមេគង្គ ជាន់ទី១ វិទ្យាស្ថានជាតិស្ថិតិ' },
      { k: 'តាមអនឡាញ៖', v: 'Zoom · ID 845 1200 7731 · Passcode NIS2026' },
      { k: 'សម្លៀកបំពាក់៖', v: 'ឯកសណ្ឋានផ្លូវការ' }
    ];
    const SG = [['dg', en ? 'Director General' : 'នាយកវិទ្យាស្ថាន', 'នាយកវិទ្យាស្ថានជាតិស្ថិតិ'], ['ddg', en ? 'Deputy DG, on behalf' : 'នាយករង (ជំនួស)', 'ជ.នាយកវិទ្យាស្ថានជាតិស្ថិតិ នាយករង'], ['adm', en ? 'Head of Admin & Finance, on behalf' : 'ប្រធាននាយកដ្ឋានរដ្ឋបាល (ជំនួស)', 'ជ.នាយកវិទ្យាស្ថានជាតិស្ថិតិ ប្រធាននាយកដ្ឋានរដ្ឋបាល និងហិរញ្ញវត្ថុ']];
    const sg = st.sg || 'dg';
    const signers = SG.map(([id, label]) => { const on = sg === id; return { label, aria: on ? 'true' : 'false', bg: on ? '#F7F7FD' : '#FFFFFF', line: on ? '#BFC0EC' : '#E3E7EA', ring: on ? '5px solid ' + accent : '1.5px solid #8A939E', pick: () => this.setState({ sg: id, signed: false, sent: false }) }; });
    const sgRow = SG.find(x => x[0] === sg);
    const invStatus = [
      { c: '#3E7B27', k: en ? 'Made from the meeting' : 'បង្កើតពីកិច្ចប្រជុំ', v: en ? 'Time, place, agenda and invitees filled in' : 'ពេល ទីកន្លែង របៀបវារៈ និងអ្នកទទួល បំពេញស្វ័យប្រវត្តិ' },
      { c: signed ? '#3E7B27' : '#A65015', k: signed ? (en ? 'Signed' : 'បានចុះហត្ថលេខា') : (en ? 'Waiting for signature' : 'រង់ចាំហត្ថលេខា'), v: signed ? sgRow[1] + (en ? ' · 1 Dec 15:10' : ' · ១ ធ្នូ 15:10') : (en ? 'Signer told on Telegram' : 'បានជូនដំណឹងអ្នកចុះហត្ថលេខាតាម Telegram') },
      { c: signed ? '#3E7B27' : '#CDD3D8', k: en ? 'Reference number' : 'លេខលិខិត', v: signed ? (en ? 'Given on signing: 043' : 'ផ្តល់ពេលចុះហត្ថលេខា៖ ០៤៣') : (en ? 'Given automatically on signing' : 'ផ្តល់ស្វ័យប្រវត្តិពេលចុះហត្ថលេខា') },
      { c: st.sent && signed ? '#3E7B27' : '#CDD3D8', k: en ? 'Sent' : 'ផ្ញើ', v: en ? 'Telegram and email, with PDF attached' : 'Telegram និង Email ភ្ជាប់ PDF' }
    ];
    const invVals = { lmodes, lmodeNote, perPerson: per, rcpts, rcpt, qopts, qrs, invInfo, signers, invStatus,
      signerTitle: sgRow[2],
      invRef: signed ? 'លេខ៖ ០៤៣ វ.ជ.ស' : 'លេខ៖ .......... វ.ជ.ស',
      sigTextInv: signed ? (en ? 'Signed digitally · 1 Dec 15:10' : 'ចុះហត្ថលេខាតាមប្រព័ន្ធ · ១ ធ្នូ 15:10') : (en ? 'Waiting for signature' : 'រង់ចាំហត្ថលេខា'),
      sigLineInv: signed ? '#3E7B27' : '#8A939E', sigFgInv: signed ? '#2F5E1D' : '#5B6470',
      signLabel: signed ? (en ? 'Undo (demo)' : 'ត្រលប់ (សាកល្បង)') : (en ? 'Sign (demo)' : 'ចុះហត្ថលេខា (សាកល្បង)'),
      toggleSign: () => this.setState({ signed: !signed, sent: false }),
      exportLabel: per ? (en ? 'PDF (17 letters)' : 'PDF (១៧ ច្បាប់)') : (en ? 'PDF (1 letter)' : 'PDF (១ ច្បាប់)'),
      send: () => this.setState({ sent: true }), sent: !!st.sent,
      sentBg: signed ? '#EAF3E5' : '#FBEEE3', sentFg: signed ? '#2F5E1D' : '#8F4510',
      sentText: signed ? (per ? (en ? 'Sent to 17 people by Telegram and email' : 'បានផ្ញើទៅ ១៧ នាក់ តាម Telegram និង Email') : (en ? 'Sent to 5 departments by Telegram and email' : 'បានផ្ញើទៅ ៥ នាយកដ្ឋាន តាម Telegram និង Email')) : (en ? 'Sign first: unsigned letters are not sent' : 'សូមចុះហត្ថលេខាមុន៖ លិខិតមិនទាន់ចុះហត្ថលេខាមិនផ្ញើទេ') };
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
    const vals = { ...invVals, isInv: st.tab === 'inv', notInv: st.tab !== 'inv', t, tabs, info, sections, tasks, program, status, parts,
      isMin: st.tab === 'min', isWeek: st.tab === 'week',
      ref: ok ? 'លេខ៖ ០៤២ វ.ជ.ស' : 'លេខ៖ .......... វ.ជ.ស',
      lunar: '..... ខែ.....',
      sigChair: ok ? (en ? 'Approved digitally · 3 Dec 16:30' : 'អនុម័តតាមប្រព័ន្ធ · ៣ ធ្នូ 16:30') : (en ? 'Waiting for approval' : 'រង់ចាំការអនុម័ត'),
      sigLine: ok ? '#3E7B27' : '#8A939E', sigFg: ok ? '#2F5E1D' : '#5B6470',
      approveLabel: ok ? (en ? 'Undo (demo)' : 'ត្រលប់ (សាកល្បង)') : (en ? 'Approve as chair (demo)' : 'អនុម័តជាអធិបតី (សាកល្បង)'),
      toggleApprove: () => this.setState({ approved: !ok }) };
'''

tj = tabs_js("tab", [("inv", "លិខិតអញ្ជើញ"), ("min", "កំណត់ហេតុផ្លូវការ"), ("week", "កម្មវិធីប្រចាំសប្តាហ៍ថ្នាក់ដឹកនាំ")])
tj = tj.replace("].map(t =>", "].map(x => (en ? { ...x, label: { inv: 'Invitation letter', min: 'Official minutes', week: 'Weekly leaders\\' programme' }[x.id] } : x)).map(t =>")
JS = JS.replace("TABS_PLACEHOLDER", tj).replace("QRJS_PLACEHOLDER\n", QR_JS)

print(page("Docs.dc.html", "Web Official Documents", MAIN, JS, state="{ tab: 'inv', approved: false, lmode: 'per', rcpt: 'vi', sg: 'dg', qsel: { att: true, map: true, ver: true }, signed: false, sent: false }", height=1700))
