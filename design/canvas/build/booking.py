from shell import page, CARD, BTN_PRIMARY, BTN_GHOST, CHIP, TABS, tabs_js

INPUT = "min-height: 44px; box-sizing: border-box; padding: 0 12px; border: 1px solid #CDD3D8; border-radius: 10px; font: inherit; font-size: 14.5px; font-weight: 400; background: #FFFFFF; color: #14181F; width: 100%"
LABEL = "display: flex; flex-direction: column; gap: 6px; font-size: 13px; font-weight: 600; min-width: 0"
GRID2 = "display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px"
SEG = '''<div role="group" style="display: flex; flex-wrap: wrap; gap: 4px; padding: 4px; background: #E9EDF0; border-radius: 12px; align-self: flex-start">
                <sc-for list="{{%s}}" as="o" hint-placeholder-count="3"><button type="button" aria-pressed="{{o.aria}}" onClick="{{o.pick}}" style="min-height: 38px; padding: 0 14px; border: 0; border-radius: 9px; background: {{o.bg}}; color: {{o.fg}}; font: inherit; font-size: 14px; font-weight: {{o.weight}}">{{o.label}}</button></sc-for>
              </div>'''

MAIN = '''    <header style="display: flex; flex-wrap: wrap; align-items: center; gap: 14px">
      <div style="flex: 1 1 320px; min-width: 0">
        <h1 style="margin: 0; font-size: 26px; font-weight: 700; line-height: 1.5">{{t.title}}</h1>
        <p style="margin: 0; font-size: 14.5px; color: #5B6470">{{t.sub}}</p>
      </div>
      <div style="display: flex; align-items: center; gap: 6px">
        <button type="button" aria-label="{{t.prev}}" style="''' + BTN_GHOST + '''; width: 44px; padding: 0"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"></path></svg></button>
        <span style="min-width: 200px; text-align: center; font-size: 15px; font-weight: 700">{{t.date}}</span>
        <button type="button" aria-label="{{t.next}}" style="''' + BTN_GHOST + '''; width: 44px; padding: 0"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"></path></svg></button>
        <button type="button" style="''' + BTN_GHOST + '''">{{t.todayBtn}}</button>
      </div>
    </header>

    <section aria-labelledby="tl-h" style="''' + CARD + '''; display: flex; flex-direction: column; gap: 12px">
      <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 12px">
        <h2 id="tl-h" style="margin: 0; font-size: 17px; font-weight: 700; flex: 1">{{t.timeline}}</h2>
        <sc-for list="{{legend}}" as="l" hint-placeholder-count="5"><span style="display: inline-flex; align-items: center; gap: 6px; font-size: 12.5px; color: #3B434D"><span style="width: 14px; height: 10px; border-radius: 3px; background: {{l.c}}; border: {{l.b}}"></span>{{l.label}}</span></sc-for>
      </div>
      <div style="display: grid; grid-template-columns: 150px 1fr; align-items: end">
        <span></span>
        <div style="display: grid; grid-template-columns: repeat(11, 1fr); font-size: 12px; color: #5B6470">
          <sc-for list="{{hours}}" as="h" hint-placeholder-count="11"><span style="border-left: 1px solid #E3E7EA; padding-left: 4px">{{h}}</span></sc-for>
        </div>
      </div>
      <sc-for list="{{rows}}" as="r" hint-placeholder-count="5">
        <div style="display: grid; grid-template-columns: 150px 1fr; align-items: stretch; min-height: 58px; border-top: 1px solid #EEF1F3">
          <div style="padding: 8px 10px 8px 0; display: flex; flex-direction: column; justify-content: center">
            <span style="font-size: 14.5px; font-weight: 700">{{r.name}}</span>
            <span style="font-size: 12px; color: #5B6470">{{r.info}}</span>
          </div>
          <div style="position: relative; background: {{r.bg}}; background-image: {{r.pattern}}; border-radius: 8px; margin: 6px 0">
            <sc-for list="{{r.blocks}}" as="b" hint-placeholder-count="3">
              <button type="button" onClick="{{b.pick}}" aria-label="{{b.aria}}" style="position: absolute; top: 3px; bottom: 3px; left: {{b.left}}; width: {{b.width}}; box-sizing: border-box; border: {{b.border}}; border-radius: 7px; background: {{b.bg}}; color: {{b.fg}}; font: inherit; font-size: 12px; font-weight: 600; text-align: left; padding: 2px 8px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; line-height: 1.5">{{b.label}}<span style="display: block; font-weight: 500; opacity: 0.85">{{b.time}}</span></button>
            </sc-for>
            <sc-for list="{{r.buffers}}" as="f" hint-placeholder-count="2"><span aria-hidden="true" style="position: absolute; top: 3px; bottom: 3px; left: {{f.left}}; width: {{f.width}}; border-radius: 4px; background-image: repeating-linear-gradient(135deg, #CDD3D8 0 3px, transparent 3px 7px)"></span></sc-for>
            <sc-if value="{{r.blocked}}" hint-placeholder-val="{{ false }}"><span style="position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 600; color: #3B434D">{{r.blockNote}}</span></sc-if>
          </div>
        </div>
      </sc-for>
      <sc-if value="{{showTake}}" hint-placeholder-val="{{ false }}">
        <div role="alert" style="display: flex; flex-wrap: wrap; gap: 14px; align-items: center; padding: 14px 16px; border-radius: 14px; background: #FBEEE3; border: 1px solid #EBC9AE">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#8F4510" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex: none"><path d="M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0"></path></svg>
          <div style="flex: 1 1 380px; min-width: 0; font-size: 13.5px; line-height: 1.7; color: #5C2D0B">
            <strong style="display: block; font-size: 14.5px">{{t.takeTitle}}</strong>{{t.takeBody}}
          </div>
          <div style="display: flex; gap: 8px; flex-wrap: wrap">
            <button type="button" onClick="{{closeTake}}" style="''' + BTN_GHOST + '''">{{t.otherRoom}}</button>
            <button type="button" onClick="{{closeTake}}" style="''' + BTN_PRIMARY + '''">{{t.askTake}}</button>
          </div>
        </div>
      </sc-if>
    </section>

    <div style="display: flex; flex-wrap: wrap; gap: 20px; align-items: flex-start">
      <section aria-labelledby="f-h" style="flex: 999 1 600px; min-width: 0; ''' + CARD + '''; display: flex; flex-direction: column; gap: 18px">
        <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 12px">
          <h2 id="f-h" style="margin: 0; font-size: 18px; font-weight: 700; flex: 1">{{t.form}}</h2>
          ''' + TABS + '''
        </div>

        <sc-if value="{{tabBasic}}" hint-placeholder-val="{{ true }}">
          <div style="display: flex; flex-direction: column; gap: 14px">
            <label style="''' + LABEL + '''">{{t.fTitle}} *<input type="text" value="{{t.vTitle}}" style="''' + INPUT + '''"></label>
            <div style="''' + GRID2 + '''">
              <label style="''' + LABEL + '''">{{t.fType}}<select style="''' + INPUT + '''"><sc-for list="{{types}}" as="o" hint-placeholder-count="5"><option>{{o}}</option></sc-for></select></label>
              <label style="''' + LABEL + '''">{{t.fRepeat}}<select style="''' + INPUT + '''"><sc-for list="{{repeats}}" as="o" hint-placeholder-count="4"><option>{{o}}</option></sc-for></select></label>
            </div>
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 14px; align-items: end">
              <label style="''' + LABEL + '''">{{t.fDate}}<input type="text" value="{{t.vDate}}" style="''' + INPUT + '''"></label>
              <label style="''' + LABEL + '''">{{t.fStart}}<input type="text" value="15:00" style="''' + INPUT + '''"></label>
              <label style="''' + LABEL + '''">{{t.fEnd}}<input type="text" value="16:30" style="''' + INPUT + '''"></label>
              <label style="display: flex; align-items: center; gap: 10px; min-height: 44px; font-size: 14px; font-weight: 500"><input type="checkbox" onChange="{{toggleMulti}}" style="width: 18px; height: 18px; accent-color: {{accent}}">{{t.multi}}</label>
            </div>
            <sc-if value="{{multi}}" hint-placeholder-val="{{ false }}"><p style="margin: 0; padding: 10px 12px; border-radius: 10px; background: #F5F7F8; font-size: 13px; line-height: 1.7; color: #3B434D">{{t.multiNote}}</p></sc-if>
            <label style="''' + LABEL + '''">{{t.fPurpose}}<textarea rows="3" style="''' + INPUT + '''; padding: 10px 12px; line-height: 1.7">{{t.vPurpose}}</textarea></label>
            <div style="display: flex; flex-direction: column; gap: 6px">
              <span style="font-size: 13px; font-weight: 600">{{t.fLevel}}</span>
              ''' + (SEG % "levels") + '''
              <sc-if value="{{secret}}" hint-placeholder-val="{{ false }}"><p style="margin: 0; font-size: 12.5px; line-height: 1.7; color: #5B6470">{{t.secretNote}}</p></sc-if>
            </div>
          </div>
        </sc-if>

        <sc-if value="{{tabPlace}}" hint-placeholder-val="{{ false }}">
          <div style="display: flex; flex-direction: column; gap: 14px">
            <div style="display: flex; flex-direction: column; gap: 6px">
              <span style="font-size: 13px; font-weight: 600">{{t.fFormat}}</span>
              ''' + (SEG % "formats") + '''
              <p style="margin: 0; font-size: 12.5px; color: #5B6470">{{t.formatNote}}</p>
            </div>
            <sc-if value="{{needRoom}}" hint-placeholder-val="{{ true }}">
              <div style="display: flex; flex-direction: column; gap: 10px">
                <div style="display: grid; grid-template-columns: 160px 1fr; gap: 14px; align-items: end">
                  <label style="''' + LABEL + '''">{{t.fCount}}<input type="number" value="16" style="''' + INPUT + '''"></label>
                  <div style="display: flex; flex-direction: column; gap: 6px">
                    <span style="font-size: 13px; font-weight: 600">{{t.fEquip}}</span>
                    <div style="display: flex; flex-wrap: wrap; gap: 6px"><sc-for list="{{equip}}" as="e" hint-placeholder-count="5"><button type="button" aria-pressed="{{e.aria}}" onClick="{{e.toggle}}" style="min-height: 36px; padding: 0 12px; border-radius: 999px; border: 1px solid {{e.line}}; background: {{e.bg}}; color: {{e.fg}}; font: inherit; font-size: 13px; font-weight: 500">{{e.label}}</button></sc-for></div>
                  </div>
                </div>
                <span style="font-size: 13px; font-weight: 600">{{t.suggest}}</span>
                <sc-for list="{{suggest}}" as="s" hint-placeholder-count="4">
                  <label style="display: flex; gap: 12px; align-items: center; padding: 10px 14px; border: 1px solid {{s.line}}; border-radius: 12px; background: {{s.bg}}; min-height: 44px; opacity: {{s.op}}">
                    <span aria-hidden="true" style="width: 18px; height: 18px; box-sizing: border-box; border-radius: 50%; border: {{s.ring}}; flex: none"></span>
                    <span style="flex: 1; min-width: 0"><span style="display: block; font-size: 14.5px; font-weight: 700">{{s.name}}</span><span style="display: block; font-size: 12.5px; color: #5B6470">{{s.info}}</span></span>
                    <span style="''' + CHIP + '''; background: {{s.cbg}}; color: {{s.cfg}}">{{s.tag}}</span>
                  </label>
                </sc-for>
              </div>
            </sc-if>
            <sc-if value="{{needLink}}" hint-placeholder-val="{{ false }}">
              <div style="display: flex; flex-direction: column; gap: 14px">
                <div style="''' + GRID2 + '''">
                  <label style="''' + LABEL + '''">{{t.fPlatform}}<select style="''' + INPUT + '''"><option>Zoom</option><option>Google Meet</option><option>Microsoft Teams</option></select></label>
                  <label style="''' + LABEL + '''">{{t.fLink}}<input type="url" value="https://zoom.us/j/84512007731" style="''' + INPUT + '''"></label>
                  <label style="''' + LABEL + '''">Meeting ID<input type="text" value="845 1200 7731" style="''' + INPUT + '''"></label>
                  <label style="''' + LABEL + '''">Passcode<input type="text" value="NIS2026" style="''' + INPUT + '''"></label>
                </div>
                <p style="margin: 0; font-size: 12.5px; color: #5B6470">{{t.linkNote}}</p>
              </div>
            </sc-if>
            <sc-if value="{{outside}}" hint-placeholder-val="{{ false }}">
              <div style="''' + GRID2 + '''">
                <label style="''' + LABEL + '''">{{t.fAddress}}<input type="text" value="{{t.vAddress}}" style="''' + INPUT + '''"></label>
                <label style="''' + LABEL + '''">Google Map<input type="url" value="https://maps.app.goo.gl/..." style="''' + INPUT + '''"></label>
              </div>
            </sc-if>
          </div>
        </sc-if>

        <sc-if value="{{tabPeople}}" hint-placeholder-val="{{ false }}">
          <div style="display: flex; flex-direction: column; gap: 14px">
            <div style="''' + GRID2 + '''">
              <label style="''' + LABEL + '''">{{t.fChair}}<select style="''' + INPUT + '''"><option>{{t.vChair}}</option></select></label>
              <label style="''' + LABEL + '''">{{t.fBehalf}}<select style="''' + INPUT + '''"><option>{{t.vBehalf}}</option><option>{{t.vSelf}}</option></select></label>
              <label style="''' + LABEL + '''">{{t.fDept}}<select style="''' + INPUT + '''"><option>{{t.vDept}}</option></select></label>
              <label style="''' + LABEL + '''">{{t.fDeadline}}<input type="text" value="{{t.vDeadline}}" style="''' + INPUT + '''"></label>
            </div>
            <div style="display: flex; flex-direction: column; gap: 8px">
              <div style="display: flex; align-items: center; gap: 10px"><span style="font-size: 13px; font-weight: 600; flex: 1">{{t.fNis}}</span><button type="button" style="''' + BTN_GHOST + '''; min-height: 38px">{{t.addPeople}}</button></div>
              <sc-for list="{{people}}" as="p" hint-placeholder-count="5">
                <div style="display: flex; align-items: center; gap: 12px; padding: 8px 12px; border: 1px solid #E3E7EA; border-radius: 12px">
                  <span style="width: 34px; height: 34px; border-radius: 50%; background: #EBEBFA; color: #14147A; font-size: 13px; font-weight: 700; display: flex; align-items: center; justify-content: center; flex: none">{{p.ini}}</span>
                  <span style="flex: 1; min-width: 0"><span style="display: block; font-size: 14px; font-weight: 600">{{p.name}}</span><span style="display: block; font-size: 12.5px; color: #5B6470">{{p.rank}}</span></span>
                  <select aria-label="{{t.role}}" style="''' + INPUT + '''; width: 170px; min-height: 38px; font-size: 13.5px"><option>{{p.role}}</option></select>
                </div>
              </sc-for>
            </div>
            <div style="display: flex; flex-direction: column; gap: 8px">
              <div style="display: flex; align-items: center; gap: 10px"><span style="font-size: 13px; font-weight: 600; flex: 1">{{t.fGuests}}</span><button type="button" style="''' + BTN_GHOST + '''; min-height: 38px">{{t.addGuest}}</button></div>
              <div style="display: grid; grid-template-columns: 1.2fr 1fr 1fr 1.2fr; gap: 8px; font-size: 12px; font-weight: 600; color: #5B6470"><span>{{t.gName}}</span><span>{{t.gTitle}}</span><span>{{t.gOrg}}</span><span>{{t.gContact}}</span></div>
              <sc-for list="{{guests}}" as="g" hint-placeholder-count="2">
                <div style="display: grid; grid-template-columns: 1.2fr 1fr 1fr 1.2fr; gap: 8px">
                  <input type="text" value="{{g.n}}" aria-label="{{t.gName}}" style="''' + INPUT + '''">
                  <input type="text" value="{{g.ti}}" aria-label="{{t.gTitle}}" style="''' + INPUT + '''">
                  <input type="text" value="{{g.o}}" aria-label="{{t.gOrg}}" style="''' + INPUT + '''">
                  <input type="text" value="{{g.c}}" aria-label="{{t.gContact}}" style="''' + INPUT + '''">
                </div>
              </sc-for>
              <p style="margin: 0; font-size: 12.5px; color: #5B6470">{{t.guestNote}}</p>
              <button type="button" onClick="{{toggleSec}}" aria-pressed="{{secAria}}" style="display: flex; align-items: flex-start; gap: 10px; min-height: 44px; padding: 10px 12px; border: 1px solid #E3E7EA; border-radius: 12px; background: #FFFFFF; font: inherit; text-align: left; cursor: pointer"><span aria-hidden="true" style="width: 18px; height: 18px; margin-top: 3px; box-sizing: border-box; border-radius: 5px; background: {{secBox}}; border: {{secLine}}; display: flex; align-items: center; justify-content: center; flex: none"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"></path></svg></span><span style="flex: 1"><span style="display: block; font-size: 14px; font-weight: 600">{{t.secH}}</span><span style="display: block; font-size: 12.5px; color: #5B6470; line-height: 1.6">{{t.secNote}}</span></span></button>
            </div>
          </div>
        </sc-if>

        <sc-if value="{{tabPrep}}" hint-placeholder-val="{{ false }}">
          <div style="display: flex; flex-direction: column; gap: 14px">
            <div style="''' + GRID2 + '''">
              <label style="''' + LABEL + '''">{{t.fDress}}<input type="text" value="{{t.vDress}}" style="''' + INPUT + '''"></label>
            </div>
            <label style="''' + LABEL + '''">{{t.fPrep}}<textarea rows="2" style="''' + INPUT + '''; padding: 10px 12px; line-height: 1.7">{{t.vPrep}}</textarea></label>
            <div style="display: flex; flex-direction: column; gap: 8px">
              <span style="font-size: 13px; font-weight: 600">{{t.fLayout}}</span>
              <div role="radiogroup" aria-label="{{t.fLayout}}" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 8px">
                <sc-for list="{{layouts}}" as="o" hint-placeholder-count="5"><button type="button" role="radio" aria-checked="{{o.aria}}" onClick="{{o.pick}}" style="display: flex; flex-direction: column; align-items: center; gap: 6px; min-height: 92px; padding: 10px; border: {{o.line}}; border-radius: 12px; background: {{o.bg}}; color: {{o.fg}}; font: inherit; font-size: 13.5px; font-weight: 600; cursor: pointer"><svg width="56" height="40" viewBox="0 0 56 40" aria-hidden="true"><sc-for list="{{o.dots}}" as="d" hint-placeholder-count="8"><rect x="{{d.x}}" y="{{d.y}}" width="{{d.w}}" height="{{d.h}}" rx="2" fill="{{d.f}}"></rect></sc-for></svg>{{o.label}}</button></sc-for>
              </div>
              <p style="margin: 0; font-size: 12.5px; color: #5B6470">{{t.layoutNote}}</p>
            </div>
            <div style="display: flex; flex-direction: column; gap: 8px">
              <span style="font-size: 13px; font-weight: 600">{{t.fPortable}}</span>
              <sc-for list="{{portable}}" as="q" hint-placeholder-count="3">
                <div style="display: flex; align-items: center; gap: 12px; min-height: 52px; padding: 6px 12px; border: 1px solid #E3E7EA; border-radius: 12px">
                  <span style="flex: 1; min-width: 0"><span style="display: block; font-size: 14px; font-weight: 600">{{q.label}}</span><span style="display: block; font-size: 12.5px; color: {{q.hc}}">{{q.hint}}</span></span>
                  <button type="button" onClick="{{q.minus}}" aria-label="{{t.less}} {{q.label}}" style="width: 44px; height: 44px; border: 1px solid #CDD3D8; border-radius: 10px; background: #FFFFFF; font: inherit; font-size: 18px; cursor: pointer">−</button>
                  <span aria-live="polite" style="width: 28px; text-align: center; font-size: 15px; font-weight: 700">{{q.n}}</span>
                  <button type="button" onClick="{{q.plus}}" aria-label="{{t.more}} {{q.label}}" style="width: 44px; height: 44px; border: 1px solid #CDD3D8; border-radius: 10px; background: #FFFFFF; font: inherit; font-size: 18px; cursor: pointer">+</button>
                </div>
              </sc-for>
              <p style="margin: 0; font-size: 12.5px; color: #5B6470">{{t.portNote}}</p>
            </div>
            <div style="display: flex; flex-direction: column; gap: 8px">
              <span style="font-size: 13px; font-weight: 600">{{t.fServices}}</span>
              <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 8px">
                <sc-for list="{{services}}" as="v" hint-placeholder-count="6"><label style="display: flex; align-items: center; gap: 10px; min-height: 44px; padding: 0 12px; border: 1px solid #E3E7EA; border-radius: 10px; font-size: 14px"><span aria-hidden="true" style="width: 18px; height: 18px; box-sizing: border-box; border-radius: 5px; background: {{v.box}}; border: {{v.line}}; display: flex; align-items: center; justify-content: center; flex: none"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"></path></svg></span>{{v.label}}</label></sc-for>
              </div>
              <p style="margin: 0; font-size: 12.5px; color: #5B6470">{{t.svNote}}</p>
            </div>
            <div style="border: 1.5px dashed #CDD3D8; border-radius: 14px; padding: 18px; display: flex; flex-wrap: wrap; align-items: center; gap: 14px">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#5B6470" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"></path></svg>
              <span style="flex: 1 1 260px; font-size: 13.5px; line-height: 1.7; color: #3B434D"><strong>{{t.upload}}</strong><br>{{t.uploadNote}}</span>
              <button type="button" style="''' + BTN_GHOST + '''">{{t.pick}}</button>
            </div>
          </div>
        </sc-if>
      </section>

      <aside style="flex: 1 1 320px; min-width: 0; ''' + CARD + '''; display: flex; flex-direction: column; gap: 12px; position: sticky; top: 20px">
        <h2 style="margin: 0; font-size: 17px; font-weight: 700">{{t.summary}}</h2>
        <sc-for list="{{sum}}" as="s" hint-placeholder-count="5">
          <div style="display: flex; gap: 10px; padding: 6px 0; border-top: 1px solid #EEF1F3"><span style="width: 92px; flex: none; font-size: 12.5px; color: #5B6470">{{s.k}}</span><span style="flex: 1; font-size: 13.5px; font-weight: 600; line-height: 1.6">{{s.v}}</span></div>
        </sc-for>
        <div style="display: flex; gap: 10px; align-items: flex-start; padding: 12px; border-radius: 12px; background: {{flow.bg}}; color: {{flow.fg}}; font-size: 13px; line-height: 1.7">
          <svg style="flex: none; margin-top: 3px" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 7v5l3 2"></path></svg>
          <span>{{flow.text}}</span>
        </div>
        <button type="button" style="''' + BTN_PRIMARY + '''; min-height: 48px">{{flow.cta}}</button>
        <button type="button" style="''' + BTN_GHOST + '''">{{t.draft}}</button>
      </aside>
    </div>
'''

JS = r'''
    const en = st.lang === 'en';
    const t = en ? {
      title: 'Calendar & booking', sub: 'Pick a free slot on the timeline, then fill in the meeting', prev: 'Previous day', next: 'Next day', todayBtn: 'Today',
      date: 'Thursday 3 Dec 2026', timeline: 'Rooms timeline', takeTitle: 'Mekong is already booked 09:00–11:00 on Fri 4 Dec',
      takeBody: 'Held by the Head of Economic Statistics (lower rank). You can ask to take the room: the Admin confirms, then the earlier booker is told and offered free rooms.',
      otherRoom: 'Choose another room', askTake: 'Request the room', form: 'New meeting',
      fTitle: 'Meeting title', vTitle: '2027 work plan review', fType: 'Meeting type', fRepeat: 'Repeat', fDate: 'Date', vDate: 'Thu 3 Dec 2026', fStart: 'Start', fEnd: 'End',
      multi: 'Several days', multiNote: 'Each day gets its own agenda and attendance list.', fPurpose: 'Purpose',
      vPurpose: 'Review department plans and agree the 2027 priorities.', fLevel: 'Level',
      secretNote: 'Admin and approvers only see booker, room, time, headcount and "Confidential meeting". Files are view-only with a watermark.',
      fFormat: 'Format', formatNote: 'Online meetings and meetings outside NIS need no approval.',
      fCount: 'Attendees', fEquip: 'Needed equipment', suggest: 'Suggested rooms (fits the size and equipment, free at this time)',
      fPlatform: 'Platform', fLink: 'Meeting link', linkNote: 'A QR code for the link is added to the invitation automatically.',
      fAddress: 'Address', vAddress: 'Ministry of Planning, Phnom Penh',
      fChair: 'Chair', vChair: 'H.E. Director General', fBehalf: 'Organizer', vBehalf: 'Dara · on behalf of the Director General', vSelf: 'Myself',
      fDept: 'Owning department', vDept: 'Administration & Finance', fDeadline: 'Reply by', vDeadline: 'Wed 2 Dec 17:00',
      fNis: 'NIS attendees (12)', addPeople: '+ Add people', role: 'Role', fGuests: 'External guests (no account)', addGuest: '+ Add guest',
      gName: 'Name', gTitle: 'Title', gOrg: 'Organization', gContact: 'Email / phone',
      guestNote: 'Guests receive an invitation card (image, link and QR) that you share with them.',
      fDress: 'Dress code', vDress: 'Official uniform', fLayout: 'Room layout', layoutNote: 'Administration sets the room up this way before the meeting.', fPortable: 'Portable equipment (borrowed from ICT)', portNote: 'ICT brings the items to the room 15 min before and collects them after. Ask by the day before.', less: 'Fewer', more: 'More', secH: 'Send the guest list to the security post', secNote: 'Security gets names, organisation and arrival time by Telegram the day before, and again if the list changes.', fPrep: 'Preparation notes',
      vPrep: 'Each department brings a 5-slide summary.', fServices: 'Services (sent to Administration & Finance)',
      svNote: 'The team sees requests on their dashboard and marks them ready.', upload: 'Attach files',
      uploadNote: 'PDF, Word, Excel, PowerPoint, JPG, PNG · up to 20 MB each', pick: 'Choose files', summary: 'Summary', draft: 'Save as draft'
    } : {
      title: 'ប្រតិទិន & កក់បន្ទប់', sub: 'ជ្រើសម៉ោងទំនេរលើតារាងពេលវេលា រួចបំពេញព័ត៌មានកិច្ចប្រជុំ', prev: 'ថ្ងៃមុន', next: 'ថ្ងៃបន្ទាប់', todayBtn: 'ថ្ងៃនេះ',
      date: 'ព្រហស្បតិ៍ ៣ ធ្នូ ២០២៦', timeline: 'តារាងពេលវេលាបន្ទប់', takeTitle: 'បន្ទប់មេគង្គ មានការកក់រួច 09:00–11:00 ថ្ងៃសុក្រ ៤ ធ្នូ',
      takeBody: 'កក់ដោយ ប្រធាននាយកដ្ឋានស្ថិតិសេដ្ឋកិច្ច (ឋានៈទាបជាង)។ អ្នកអាចស្នើយកបន្ទប់៖ Admin បញ្ជាក់ជាមុន រួចប្រព័ន្ធជូនដំណឹងអ្នកកក់មុន និងស្នើបន្ទប់ទំនេរផ្សេង។',
      otherRoom: 'ជ្រើសបន្ទប់ផ្សេង', askTake: 'ស្នើយកបន្ទប់', form: 'កិច្ចប្រជុំថ្មី',
      fTitle: 'ចំណងជើងកិច្ចប្រជុំ', vTitle: 'ពិនិត្យផែនការការងារឆ្នាំ ២០២៧', fType: 'ប្រភេទកិច្ចប្រជុំ', fRepeat: 'ធ្វើម្តងទៀត', fDate: 'ថ្ងៃ', vDate: 'ព្រហ ៣ ធ្នូ ២០២៦', fStart: 'ចាប់ផ្តើម', fEnd: 'បញ្ចប់',
      multi: 'ច្រើនថ្ងៃ', multiNote: 'ថ្ងៃនីមួយៗមានរបៀបវារៈ និងបញ្ជីវត្តមានដាច់ដោយឡែក។', fPurpose: 'គោលបំណង',
      vPurpose: 'ពិនិត្យផែនការរបស់នាយកដ្ឋាន និងឯកភាពលើអាទិភាពឆ្នាំ ២០២៧។', fLevel: 'កម្រិត',
      secretNote: 'Admin និងអ្នកអនុម័ត ឃើញតែអ្នកកក់ បន្ទប់ ម៉ោង ចំនួនមនុស្ស និង «ប្រជុំសម្ងាត់»។ ឯកសារមើលបានតែប៉ុណ្ណោះ មាន Watermark។',
      fFormat: 'ទម្រង់', formatNote: 'ប្រជុំអនឡាញ ឬនៅក្រៅ NIS មិនត្រូវការការអនុម័តទេ។',
      fCount: 'ចំនួនអ្នកចូលរួម', fEquip: 'ឧបករណ៍ត្រូវការ', suggest: 'បន្ទប់ណែនាំ (សមទំហំ មានឧបករណ៍ និងទំនេរម៉ោងនេះ)',
      fPlatform: 'កម្មវិធី', fLink: 'តំណប្រជុំ', linkNote: 'QR សម្រាប់តំណ នឹងបញ្ចូលក្នុងលិខិតអញ្ជើញដោយស្វ័យប្រវត្តិ។',
      fAddress: 'អាសយដ្ឋាន', vAddress: 'ក្រសួងផែនការ ភ្នំពេញ',
      fChair: 'អធិបតី', vChair: 'ឯកឧត្តម នាយកវិទ្យាស្ថាន', fBehalf: 'អ្នករៀបចំ', vBehalf: 'ដារ៉ា · ជំនួស នាយកវិទ្យាស្ថាន', vSelf: 'ខ្ញុំផ្ទាល់',
      fDept: 'នាយកដ្ឋានម្ចាស់', vDept: 'នាយកដ្ឋានរដ្ឋបាល និងហិរញ្ញវត្ថុ', fDeadline: 'ឆ្លើយតបមុន', vDeadline: 'ពុធ ២ ធ្នូ 17:00',
      fNis: 'អ្នកចូលរួមក្នុង NIS (១២)', addPeople: '+ បន្ថែមអ្នកចូលរួម', role: 'តួនាទី', fGuests: 'ភ្ញៀវខាងក្រៅ (គ្មានគណនី)', addGuest: '+ បន្ថែមភ្ញៀវ',
      gName: 'ឈ្មោះ', gTitle: 'តួនាទី', gOrg: 'ស្ថាប័ន', gContact: 'Email / ទូរស័ព្ទ',
      guestNote: 'ភ្ញៀវទទួលកាតអញ្ជើញ (រូបភាព តំណ និង QR) ដែលអ្នកចែករំលែកទៅពួកគេ។',
      fDress: 'សម្លៀកបំពាក់', vDress: 'ឯកសណ្ឋានផ្លូវការ', fLayout: 'ការរៀបបន្ទប់', layoutNote: 'រដ្ឋបាលរៀបបន្ទប់តាមរបៀបនេះ មុនកិច្ចប្រជុំ។', fPortable: 'សម្ភារៈចល័ត (ខ្ចីពីក្រុមព័ត៌មានវិទ្យា)', portNote: 'ក្រុមព័ត៌មានវិទ្យាយកមកដាក់ក្នុងបន្ទប់ ១៥ នាទីមុន ហើយយកត្រឡប់ក្រោយប្រជុំ។ សូមស្នើយ៉ាងយូរត្រឹមមួយថ្ងៃមុន។', less: 'បន្ថយ', more: 'បន្ថែម', secH: 'ផ្ញើបញ្ជីភ្ញៀវទៅប៉ុស្តិ៍សន្តិសុខ', secNote: 'សន្តិសុខទទួលឈ្មោះ ស្ថាប័ន និងម៉ោងមកដល់ តាម Telegram មួយថ្ងៃមុន និងម្តងទៀតពេលបញ្ជីប្រែប្រួល។', fPrep: 'កំណត់ចំណាំសម្រាប់ការរៀបចំ',
      vPrep: 'នាយកដ្ឋាននីមួយៗ យកសេចក្តីសង្ខេប ៥ ស្លាយ។', fServices: 'សេវាកម្ម (ផ្ញើទៅនាយកដ្ឋានរដ្ឋបាល និងហិរញ្ញវត្ថុ)',
      svNote: 'ក្រុមការងារឃើញសំណើនៅផ្ទាំងគ្រប់គ្រង ហើយសម្គាល់ថារួចរាល់។', upload: 'ភ្ជាប់ឯកសារ',
      uploadNote: 'PDF, Word, Excel, PowerPoint, JPG, PNG · មិនលើស ២០ MB ក្នុងមួយឯកសារ', pick: 'ជ្រើសឯកសារ', summary: 'សង្ខេប', draft: 'រក្សាទុកជាព្រាង'
    };
''' + "TABS_PLACEHOLDER" + r'''
    const seg = (key, opts) => opts.map(([id, label]) => { const on = st[key] === id; return { label, aria: on ? 'true' : 'false', bg: on ? '#FFFFFF' : 'transparent', fg: on ? '#14181F' : '#4B5563', weight: on ? 600 : 500, pick: () => this.setState({ [key]: id }) }; });
    const levels = seg('level', [['normal', en ? 'Normal' : 'ធម្មតា'], ['secret', en ? 'Confidential' : 'សម្ងាត់']]);
    const formats = seg('format', [['room', en ? 'In person at NIS' : 'ផ្ទាល់ នៅ NIS'], ['online', en ? 'Online' : 'អនឡាញ'], ['hybrid', en ? 'Hybrid' : 'ចម្រុះ'], ['outside', en ? 'Outside NIS' : 'ក្រៅ NIS']]);
    const legend = [
      { c: '#EAF3E5', b: '1px solid #B9D6AC', label: en ? 'Free' : 'ទំនេរ' }, { c: '#FBEEE3', b: '1px solid #EBC9AE', label: en ? 'Approved' : 'បានអនុម័ត' },
      { c: '#FFFFFF', b: '1px dashed #A65015', label: en ? 'Pending' : 'រង់ចាំអនុម័ត' }, { c: 'repeating-linear-gradient(135deg, #CDD3D8 0 3px, transparent 3px 7px)', b: '1px solid #CDD3D8', label: en ? 'Buffer 15 min / blocked' : 'ចន្លោះ ១៥ នាទី / បិទ' },
      { c: '#EBEBFA', b: '1.5px dashed ' + accent, label: en ? 'Your selection' : 'ការជ្រើសរបស់អ្នក' }
    ];
    const hours = ['07', '08', '09', '10', '11', '12', '13', '14', '15', '16', '17'].map(h => h + ':00');
    const pos = (a, b) => ({ left: ((a - 7) / 11 * 100).toFixed(2) + '%', width: ((b - a) / 11 * 100).toFixed(2) + '%' });
    const fmt = x => String(Math.floor(x)).padStart(2, '0') + ':' + (x % 1 ? '30' : '00');
    const blk = (a, b, label, kind, pick) => {
      const k = { ok: ['#FBEEE3', '#5C2D0B', '1px solid #EBC9AE'], pend: ['#FFFFFF', '#8F4510', '1px dashed #A65015'], mine: ['#EBEBFA', '#14147A', '1.5px dashed ' + accent], secret: ['#EEF1F3', '#3B434D', '1px solid #CDD3D8'] }[kind];
      return { ...pos(a, b), label, time: fmt(a) + '–' + fmt(b), bg: k[0], fg: k[1], border: k[2], aria: label + ' ' + fmt(a) + '–' + fmt(b), pick: pick || (() => {}) };
    };
    const buf = (a) => pos(a, a + 0.25);
    const take = () => this.setState({ take: true });
    const rows = [
      { name: en ? 'Angkor' : 'អង្គរ', info: en ? 'Fl. 3 · 20 seats' : 'ជាន់ ៣ · ២០ កៅអី', blocks: [blk(8, 9.5, en ? 'Planning team' : 'ក្រុមផែនការ', 'ok'), blk(15, 16.5, en ? 'Your selection' : 'ការជ្រើសរបស់អ្នក', 'mine')], buffers: [buf(9.5)] },
      { name: en ? 'Bayon' : 'បាយ័ន', info: en ? 'Fl. 2 · 24 seats' : 'ជាន់ ២ · ២៤ កៅអី', blocks: [blk(9, 11.5, en ? 'Labour survey' : 'អង្កេតពលកម្ម', 'ok'), blk(14, 16, en ? 'Census review' : 'ពិនិត្យជំរឿន', 'pend')], buffers: [buf(11.5), buf(16)] },
      { name: en ? 'Mekong' : 'មេគង្គ', info: en ? 'Fl. 1 · 40 seats' : 'ជាន់ ១ · ៤០ កៅអី', blocks: [blk(9, 11, en ? 'Economic Stats (tap to request)' : 'ស្ថិតិសេដ្ឋកិច្ច (ចុចដើម្បីស្នើ)', 'ok', take), blk(13.5, 15, en ? 'Confidential meeting' : 'ប្រជុំសម្ងាត់', 'secret')], buffers: [buf(11), buf(15)] },
      { name: en ? 'Preah Vihear' : 'ព្រះវិហារ', info: en ? 'Fl. 3 · 8 seats' : 'ជាន់ ៣ · ៨ កៅអី', blocks: [blk(8, 9, en ? 'Admin team' : 'ក្រុមរដ្ឋបាល', 'ok'), blk(15.5, 17, en ? 'ICT team' : 'ក្រុមព័ត៌មានវិទ្យា', 'ok')], buffers: [buf(9)] },
      { name: en ? 'Ta Prohm' : 'តាព្រហ្ម', info: en ? 'Fl. 2 · 14 seats' : 'ជាន់ ២ · ១៤ កៅអី', blocks: [], buffers: [], blocked: true, blockNote: en ? 'Blocked by Admin · air-con repair until 4 Dec' : 'Admin បិទ · ជួសជុលម៉ាស៊ីនត្រជាក់ ដល់ ៤ ធ្នូ' }
    ].map(r => ({ ...r, blocked: !!r.blocked, blockNote: r.blockNote || '', bg: r.blocked ? '#F5F7F8' : '#F7FBF5', pattern: r.blocked ? 'repeating-linear-gradient(135deg, #E3E7EA 0 4px, transparent 4px 10px)' : 'none' }));
    const types = en ? ['Regular meeting', 'Technical meeting', 'Workshop', 'Training', 'Meeting with guests'] : ['ប្រជុំប្រចាំ', 'ប្រជុំបច្ចេកទេស', 'សិក្ខាសាលា', 'វគ្គបណ្តុះបណ្តាល', 'ជួបពិភាក្សាជាមួយភ្ញៀវ'];
    const repeats = en ? ['Does not repeat', 'Every week', 'Every month', 'Custom'] : ['មិនធ្វើម្តងទៀត', 'រៀងរាល់សប្តាហ៍', 'រៀងរាល់ខែ', 'កំណត់ខ្លួនឯង'];
    const eq = st.equip;
    const equip = [['screen', en ? 'Screen / projector' : 'អេក្រង់ / ម៉ាស៊ីនបញ្ចាំង'], ['mic', en ? 'Microphones' : 'មីក្រូ'], ['vc', 'Video conference'], ['board', en ? 'Whiteboard' : 'ក្តារខៀន']].map(([id, label]) => {
      const on = !!eq[id]; return { label, aria: on ? 'true' : 'false', bg: on ? '#EBEBFA' : '#FFFFFF', fg: on ? '#14147A' : '#3B434D', line: on ? '#BFC0EC' : '#E3E7EA', toggle: () => this.setState({ equip: { ...eq, [id]: !on } }) }; });
    const suggest = [
      { name: en ? 'Angkor' : 'អង្គរ', info: en ? 'Floor 3 · 20 seats · screen, mic' : 'ជាន់ ៣ · ២០ កៅអី · អេក្រង់ មីក្រូ', tag: en ? 'Best fit' : 'សមបំផុត', ok: 'best' },
      { name: en ? 'Bayon' : 'បាយ័ន', info: en ? 'Floor 2 · 24 seats · screen, mic, video conference' : 'ជាន់ ២ · ២៤ កៅអី · អេក្រង់ មីក្រូ Video conference', tag: en ? 'Free' : 'ទំនេរ', ok: 'yes' },
      { name: en ? 'Mekong' : 'មេគង្គ', info: en ? 'Floor 1 · 40 seats · large for 16 people' : 'ជាន់ ១ · ៤០ កៅអី · ធំពេកសម្រាប់ ១៦ នាក់', tag: en ? 'Free' : 'ទំនេរ', ok: 'yes' },
      { name: en ? 'Preah Vihear' : 'ព្រះវិហារ', info: en ? 'Floor 3 · 8 seats' : 'ជាន់ ៣ · ៨ កៅអី', tag: en ? 'Too small' : 'តូចពេក', ok: 'no' }
    ].map(s => ({ ...s, checked: s.ok === 'best', off: s.ok === 'no', op: s.ok === 'no' ? '0.6' : '1', bg: s.ok === 'best' ? '#F7F7FD' : '#FFFFFF', line: s.ok === 'best' ? '#BFC0EC' : '#E3E7EA',
      ring: s.ok === 'best' ? '6px solid ' + accent : '1.5px solid #8A939E', cbg: s.ok === 'no' ? '#EEF1F3' : '#EAF3E5', cfg: s.ok === 'no' ? '#4B5563' : '#2F5E1D' }));
    const people = [
      { ini: 'ឯក', name: en ? 'H.E. Director General' : 'ឯកឧត្តម នាយកវិទ្យាស្ថាន', rank: en ? 'Director General' : 'នាយកវិទ្យាស្ថាន', role: en ? 'Chair' : 'អធិបតី' },
      { ini: 'វិ', name: en ? 'Vichet' : 'វិចិត្រ', rank: en ? 'Deputy Director General' : 'នាយករង', role: en ? 'Attendee' : 'អ្នកចូលរួម' },
      { ini: 'សុ', name: en ? 'Sokha' : 'សុខា', rank: en ? 'Head of Demographic Statistics' : 'ប្រធាននាយកដ្ឋានស្ថិតិប្រជាសាស្ត្រ', role: en ? 'Presenter' : 'អ្នកធ្វើបទបង្ហាញ' },
      { ini: 'ចា', name: en ? 'Chanthy' : 'ចាន់ធី', rank: en ? 'Officer, Administration' : 'មន្ត្រី រដ្ឋបាល', role: en ? 'Minute-taker' : 'អ្នកកត់ត្រា' },
      { ini: 'រ៉ា', name: en ? 'Rathana' : 'រតនា', rank: en ? 'Assistant, Administration' : 'ជំនួយការ រដ្ឋបាល', role: en ? 'Attendance officer' : 'អ្នកចុះវត្តមាន' }
    ];
    const guests = [{ n: 'Ms. Anna Lee', ti: 'Programme Officer', o: 'UNFPA Cambodia', c: 'anna.lee@example.org' }, { n: '', ti: '', o: '', c: '' }];
    const T = '#8A939E', C = '#14147A';
    const sh = {
      u: [[6,4,44,6,T],[6,10,6,26,T],[44,10,6,26,T],[24,32,8,5,C]],
      round: [[16,10,24,20,T],[24,3,8,5,C],[24,32,8,5,C],[8,17,5,6,C],[43,17,5,6,C]],
      class: [[6,4,44,5,C],[8,14,16,5,T],[32,14,16,5,T],[8,23,16,5,T],[32,23,16,5,T],[8,32,16,5,T],[32,32,16,5,T]],
      board: [[10,12,36,16,T],[4,17,4,6,C],[48,17,4,6,C],[14,5,6,4,C],[25,5,6,4,C],[36,5,6,4,C],[14,31,6,4,C],[36,31,6,4,C]],
      theatre: [[6,4,44,5,C],[8,14,40,4,T],[8,22,40,4,T],[8,30,40,4,T]]
    };
    const lay = st.lay || 'u';
    const layouts = [['u', en ? 'U-shape' : 'រាងអក្សរ U'], ['round', en ? 'Round table' : 'តុមូល'], ['class', en ? 'Classroom' : 'ថ្នាក់រៀន'], ['board', en ? 'Boardroom' : 'តុប្រជុំវែង'], ['theatre', en ? 'Theatre' : 'រោងមហោស្រព']].map(([id, label]) => { const on = lay === id;
      return { label, aria: on ? 'true' : 'false', bg: on ? '#F7F7FD' : '#FFFFFF', fg: on ? '#14147A' : '#3B434D', line: on ? '2px solid ' + accent : '1px solid #E3E7EA', pick: () => this.setState({ lay: id }),
        dots: sh[id].map(([x, y, w, h, f]) => ({ x, y, w, h, f })) }; });
    const kn = (n) => en ? String(n) : String(n).replace(/\d/g, d => '០១២៣៤៥៦៧៨៩'[d]);
    const pq = st.port || {};
    const portable = [['proj', en ? 'Projector' : 'ម៉ាស៊ីនបញ្ចាំង', 2], ['spk', en ? 'Portable speaker' : 'ឧបករណ៍បំពងសំឡេងចល័ត', 1], ['lap', en ? 'Laptop' : 'កុំព្យូទ័រយួរដៃ', 3]].map(([id, label, free]) => { const n = pq[id] || 0;
      const set = (v) => this.setState({ port: { ...pq, [id]: Math.max(0, Math.min(free, v)) } });
      return { label, n: kn(n), hint: free === 0 ? (en ? 'None free at this time' : 'គ្មានទំនេរម៉ោងនេះ') : (en ? free + ' free at this time' : 'ទំនេរ ' + kn(free) + ' ម៉ោងនេះ'), hc: n >= free ? '#8F4510' : '#2F5E1D', minus: () => set(n - 1), plus: () => set(n + 1) }; });
    const sec = st.sec !== false;
    const services = [['water', en ? 'Drinking water' : 'ទឹកសុទ្ធ', true], ['coffee', en ? 'Coffee / tea' : 'កាហ្វេ / តែ', true], ['mic', en ? 'Microphones' : 'មីក្រូ', true], ['plates', en ? 'Nameplates' : 'ស្លាកឈ្មោះ', false], ['banner', en ? 'Banner' : 'បដា', false], ['print', en ? 'Printed documents' : 'បោះពុម្ពឯកសារ', false]].map(([id, label, on]) => ({ label, box: on ? accent : '#FFFFFF', line: on ? '1.5px solid ' + accent : '1.5px solid #8A939E' }));
    const noApproval = st.format === 'online' || st.format === 'outside';
    const flow = noApproval
      ? { bg: '#EAF3E5', fg: '#2F5E1D', text: en ? 'No approval needed. Invitations are sent as soon as you save.' : 'មិនត្រូវការការអនុម័ត។ លិខិតអញ្ជើញនឹងផ្ញើភ្លាមពេលរក្សាទុក។', cta: en ? 'Save and send invitations' : 'រក្សាទុក និងផ្ញើការអញ្ជើញ' }
      : { bg: '#FBEEE3', fg: '#5C2D0B', text: en ? 'Booked for the Director General, so it is approved automatically. Invitations go out right after you submit.' : 'កក់ជំនួសនាយកវិទ្យាស្ថាន ដូច្នេះអនុម័តដោយស្វ័យប្រវត្តិ។ លិខិតអញ្ជើញនឹងផ្ញើភ្លាមក្រោយដាក់ស្នើ។', cta: en ? 'Submit booking' : 'ដាក់ស្នើការកក់' };
    const sum = [
      { k: en ? 'Room' : 'បន្ទប់', v: noApproval ? (en ? 'No room' : 'គ្មានបន្ទប់') : (en ? 'Angkor · Floor 3' : 'អង្គរ · ជាន់ ៣') },
      { k: en ? 'When' : 'ពេល', v: en ? 'Thu 3 Dec · 15:00–16:30' : 'ព្រហ ៣ ធ្នូ · 15:00–16:30' },
      { k: en ? 'Chair' : 'អធិបតី', v: en ? 'Director General' : 'នាយកវិទ្យាស្ថាន' },
      { k: en ? 'People' : 'អ្នកចូលរួម', v: en ? '12 NIS · 1 guest' : '១២ NIS · ភ្ញៀវ ១' },
      { k: en ? 'Services' : 'សេវា', v: en ? 'Water, coffee, mic' : 'ទឹក កាហ្វេ មីក្រូ' },
      { k: en ? 'Layout' : 'ការរៀបបន្ទប់', v: layouts.find(o => o.aria === 'true').label },
      { k: en ? 'Borrowed' : 'សម្ភារៈចល័ត', v: portable.filter(q => q.n !== '0' && q.n !== '០').map(q => q.label + ' ' + q.n).join(', ') || (en ? 'None' : 'គ្មាន') }
    ];
    const vals = { t, tabs, legend, hours, rows, levels, formats, types, repeats, equip, suggest, people, guests, layouts, portable, services, flow, sum,
      secAria: sec ? 'true' : 'false', secBox: sec ? accent : '#FFFFFF', secLine: sec ? '1.5px solid ' + accent : '1.5px solid #8A939E', toggleSec: () => this.setState({ sec: !sec }),
      tabBasic: st.tab === 'basic', tabPlace: st.tab === 'place', tabPeople: st.tab === 'people', tabPrep: st.tab === 'prep',
      multi: !!st.multi, toggleMulti: () => this.setState({ multi: !st.multi }), secret: st.level === 'secret',
      needRoom: st.format === 'room' || st.format === 'hybrid', needLink: st.format === 'online' || st.format === 'hybrid', outside: st.format === 'outside',
      showTake: !!st.take, closeTake: () => this.setState({ take: false }) };
'''

tj = tabs_js("tab", [("basic", "១ មូលដ្ឋាន"), ("place", "២ ទីកន្លែង"), ("people", "៣ អ្នកចូលរួម"), ("prep", "៤ ការរៀបចំ & សេវា")])
tj = tj.replace("].map(t =>", "].map(x => (en ? { ...x, label: { basic: '1 Basics', place: '2 Place', people: '3 People', prep: '4 Preparation' }[x.id] } : x)).map(t =>")
JS = JS.replace("TABS_PLACEHOLDER", tj)

print(page("Booking.dc.html", "Web Booking", MAIN, JS,
           state="{ tab: 'basic', level: 'normal', format: 'room', multi: false, take: true, equip: { screen: true, mic: true }, lay: 'u', port: { proj: 1 }, sec: true }", height=1500))
