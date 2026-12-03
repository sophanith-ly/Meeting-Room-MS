from mshell import screen, LOGO, BTN, BTN2, INPUT, LABEL, CARD

BODY = '''    <div style="display: flex; justify-content: flex-end">
      <div role="group" aria-label="ភាសា" style="display: flex; gap: 2px; padding: 3px; background: #E9EDF0; border-radius: 10px">
        <button type="button" style="min-height: 34px; padding: 0 12px; border: 0; border-radius: 8px; background: #FFFFFF; font: inherit; font-size: 13px; font-weight: 600">ខ្មែរ</button>
        <button type="button" style="min-height: 34px; padding: 0 12px; border: 0; border-radius: 8px; background: transparent; font: inherit; font-size: 13px; color: #4B5563">EN</button>
      </div>
    </div>
    <div style="display: flex; flex-direction: column; align-items: center; gap: 8px; text-align: center; padding: 8px 0 4px">
      <img src="''' + LOGO + '''" alt="Logo វិទ្យាស្ថានជាតិស្ថិតិ" style="width: 88px; height: 88px; object-fit: contain; background: #FFFFFF; border-radius: 20px; border: 1px solid #E3E7EA; padding: 6px; box-sizing: border-box">
      <p style="margin: 4px 0 0; font-size: 18px; font-weight: 700; color: #1A1A96">វិទ្យាស្ថានជាតិស្ថិតិ</p>
      <p style="margin: 0; font-size: 13.5px; color: #5B6470">ប្រព័ន្ធគ្រប់គ្រងការប្រជុំ និងការកក់បន្ទប់</p>
    </div>

    <sc-if value="{{isPhone}}" hint-placeholder-val="{{ true }}">
      <div style="display: flex; flex-direction: column; gap: 14px">
        <h1 style="margin: 0; font-size: 24px; font-weight: 700; line-height: 1.5">ចូលប្រព័ន្ធ</h1>
        <label style="''' + LABEL + '''">លេខទូរស័ព្ទ
          <span style="display: flex; border: 1px solid #CDD3D8; border-radius: 12px; overflow: hidden; background: #FFFFFF">
            <span style="display: flex; align-items: center; padding: 0 12px; background: #F5F7F8; border-right: 1px solid #CDD3D8; font-size: 15px; font-weight: 500">+855</span>
            <input type="tel" inputmode="numeric" value="12 345 678" style="flex: 1; min-width: 0; min-height: 50px; padding: 0 12px; border: 0; font: inherit; font-size: 17px">
          </span>
        </label>
        <button type="button" onClick="{{send}}" style="''' + BTN + '''"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"></path></svg>ផ្ញើលេខកូដតាម Telegram</button>
        <p style="margin: 0; font-size: 13px; line-height: 1.7; color: #5B6470; text-align: center">មិនចាំបាច់ចាំពាក្យសម្ងាត់ទេ</p>
      </div>
    </sc-if>

    <sc-if value="{{isCode}}" hint-placeholder-val="{{ false }}">
      <div style="display: flex; flex-direction: column; gap: 14px">
        <h1 style="margin: 0; font-size: 24px; font-weight: 700; line-height: 1.5">បញ្ចូលលេខកូដ</h1>
        <p style="margin: -8px 0 0; font-size: 14px; line-height: 1.7; color: #5B6470">បានផ្ញើតាម Telegram ទៅ <strong style="color: #14181F">+855 12 345 678</strong></p>
        <div role="group" aria-label="លេខកូដ ៦ ខ្ទង់" style="display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 8px">
          <sc-for list="{{digits}}" as="d" hint-placeholder-count="6"><input type="text" inputmode="numeric" maxlength="1" value="{{d.v}}" aria-label="{{d.label}}" style="min-width: 0; height: 56px; box-sizing: border-box; border: 1.5px solid {{d.line}}; border-radius: 12px; text-align: center; font: inherit; font-size: 22px; font-weight: 700; background: #FFFFFF"></sc-for>
        </div>
        <div style="display: flex; justify-content: space-between; font-size: 13.5px; color: #5B6470"><button type="button" onClick="{{back}}" style="min-height: 40px; padding: 0; border: 0; background: transparent; font: inherit; font-size: 13.5px; font-weight: 600; color: #1A1A96">ប្តូរលេខ</button><span style="display: flex; align-items: center">ផ្ញើម្តងទៀតក្នុង 0:45</span></div>
        <a href="Home.dc.html" style="''' + BTN + '''">ចូលប្រព័ន្ធ</a>
      </div>
    </sc-if>

    <section style="''' + CARD + '''; display: flex; flex-direction: column; gap: 6px; margin-top: 4px">
      <h2 style="margin: 0; font-size: 15px; font-weight: 700">ប្រើជាលើកដំបូង?</h2>
      <p style="margin: 0; font-size: 13px; line-height: 1.75; color: #3B434D">បើក Bot របស់ NIS រួចចុច «ចែករំលែកលេខទូរស័ព្ទ»។ ប្រព័ន្ធផ្ទៀងផ្ទាត់ជាមួយបញ្ជីបុគ្គលិក។</p>
      <a href="#" style="''' + BTN2 + '''; min-height: 44px; font-size: 14px"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0077B6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"></path></svg>បើក @NIS_Meeting_Bot</a>
    </section>
    <a href="#" style="align-self: center; min-height: 40px; display: flex; align-items: center; font-size: 14px; font-weight: 600; text-decoration: none">ចូលដោយលេខកូដតាម Email</a>
'''

JS = '''    const filled = ['4', '8', '2', '0', '', ''];
    const digits = filled.map((v, i) => ({ v, label: 'ខ្ទង់ទី ' + (i + 1), line: i === 4 ? accent : (v ? '#8A939E' : '#CDD3D8') }));
    const vals = { digits, isPhone: st.step === 'phone', isCode: st.step === 'code',
      send: () => this.setState({ step: 'code' }), back: () => this.setState({ step: 'phone' }) };
'''
print(screen("Login.dc.html", "App Login", BODY, JS, state="{ step: 'phone' }", pad="24px 24px 24px"))
