from shell import page, CARD, BTN_PRIMARY, BTN_GHOST, CHIP
from sched_common import SCHED_JS, SCHED_VALS, SCHED_STATE, FORM_JS, FORM_VALS, FORM_STATE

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
      <section aria-labelledby="wk" style="flex: 999 1 560px; min-width: 0; ''' + CARD + '''; display: flex; flex-direction: column; gap: 12px">
        <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 10px">
          <h2 id="wk" style="margin: 0; font-size: 17px; font-weight: 700; flex: 1 1 200px">{{t.week}}</h2>
          <div style="flex: 0 1 360px">''' + SEG.replace('%s', 'views') + '''</div>
        </div>
        <sc-if value="{{isUp}}" hint-placeholder-val="{{ true }}">
        <div style="display: flex; flex-direction: column; gap: 10px">
          <div style="display: flex; flex-wrap: wrap; gap: 10px; align-items: center">
            <input type="search" aria-label="{{t.search}}" placeholder="{{t.search}}" style="''' + INPUT + '''; flex: 1 1 260px; width: auto">
            <div style="display: flex; flex-wrap: wrap; gap: 6px"><sc-for list="{{ranges}}" as="r" hint-placeholder-count="6"><button type="button" aria-pressed="{{r.aria}}" onClick="{{r.pick}}" style="min-height: 36px; padding: 0 12px; border-radius: 999px; border: 1px solid {{r.line}}; background: {{r.bg}}; color: {{r.fg}}; font: inherit; font-size: 13px; font-weight: 600">{{r.label}}</button></sc-for></div>
          </div>
          <sc-if value="{{hasPost}}" hint-placeholder-val="{{ true }}">
            <div style="display: flex; flex-direction: column; gap: 8px; padding-top: 4px">
              <h3 style="margin: 0; font-size: 13.5px; font-weight: 700; color: #7A5300">{{t.postponed}}</h3>
              <sc-for list="{{postponed}}" as="p" hint-placeholder-count="1">
                <div style="display: flex; flex-wrap: wrap; gap: 10px; align-items: center; padding: 12px 14px; border-radius: 14px; border: 1px dashed #CDD3D8; background: #FBFBFC">
                  <span style="''' + CHIP + '''; background: #FFF4D6; color: #7A5300">{{t.postponedChip}}</span>
                  <span style="flex: 1 1 240px; min-width: 0"><strong style="display: block; font-size: 14.5px; color: #5B6470">{{p.title}}</strong><span style="font-size: 12.5px; color: #5B6470">{{p.origLine}}</span></span>
                  <button type="button" onClick="{{toForm}}" style="''' + BTN_GHOST + '''; min-height: 40px">{{t.setDate}}</button>
                  <button type="button" onClick="{{p.resume}}" style="''' + BTN_GHOST + '''; min-height: 40px">{{t.resume}}</button>
                </div>
              </sc-for>
            </div>
          </sc-if>
          <sc-for list="{{days}}" as="d" hint-placeholder-count="3">
            <div style="display: flex; flex-direction: column; gap: 8px; padding-top: 6px">
              <h3 style="margin: 0; font-size: 13.5px; font-weight: 700; color: {{d.color}}">{{d.label}}</h3>
              <sc-for list="{{d.items}}" as="e" hint-placeholder-count="2">
                <article style="display: flex; gap: 12px; padding: 12px 14px; border-radius: 14px; border: 1px solid #E3E7EA; border-left: 4px solid {{e.c}}; background: #FFFFFF">
                  <span style="width: 92px; flex: none; font-size: 13.5px; font-weight: 700; line-height: 1.6">{{e.time}}</span>
                  <span style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 5px">
                    <span style="font-size: 14.5px; font-weight: 700; line-height: 1.6">{{e.title}}</span>
                    <span style="font-size: 12.5px; color: #5B6470; line-height: 1.6">{{e.place}}</span>
                    <sc-if value="{{e.hasChair}}" hint-placeholder-val="{{ false }}"><span style="font-size: 12.5px; color: #5B6470">{{e.chair}}</span></sc-if>
                    <span style="display: flex; flex-wrap: wrap; gap: 6px">
                      <span style="''' + CHIP + '''; background: {{e.soft}}; color: {{e.ink}}">{{e.type}}</span>
                      <span style="''' + CHIP + '''; background: #F5F7F8; color: #4B5563">{{e.privacy}}</span>
                      <sc-if value="{{e.hasTag}}" hint-placeholder-val="{{ false }}"><span style="''' + CHIP + '''; background: {{e.tagBg}}; color: {{e.tagFg}}">{{e.tag}}</span></sc-if>
                      <sc-if value="{{e.hasMulti}}" hint-placeholder-val="{{ false }}"><span style="''' + CHIP + '''; background: #F5F7F8; color: #3B434D">{{e.multi}}</span></sc-if>
                      <sc-if value="{{e.todo}}" hint-placeholder-val="{{ false }}"><button type="button" onClick="{{toAfter}}" style="''' + CHIP + '''; border: 0; background: #FBEEE3; color: #8F4510; font-family: inherit; cursor: pointer">{{t.needSummary}}</button></sc-if>
                    </span>
                    <span style="display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-top: 2px">
                      <span role="group" aria-label="{{t.attendance}}" style="display: flex; gap: 4px"><sc-for list="{{e.status}}" as="s" hint-placeholder-count="4"><button type="button" aria-pressed="{{s.aria}}" onClick="{{s.pick}}" style="min-height: 36px; padding: 0 10px; border-radius: 9px; border: 1px solid {{s.line}}; background: {{s.bg}}; color: {{s.fg}}; font: inherit; font-size: 12.5px; font-weight: {{s.weight}}">{{s.label}}</button></sc-for></span>
                      <sc-if value="{{e.isRep}}" hint-placeholder-val="{{ false }}"><span style="font-size: 13px; font-weight: 600; color: #005A8C">{{e.repLine}}</span></sc-if>
                    </span>
                    <span style="display: flex; flex-wrap: wrap; gap: 4px; align-items: center; border-top: 1px solid #EEF1F3; padding-top: 4px">
                      <span style="flex: 1; font-size: 12px; color: #8A939E">{{e.by}}</span>
                      <button type="button" onClick="{{e.copy}}" style="min-height: 34px; padding: 0 8px; border: 0; background: transparent; font: inherit; font-size: 13px; font-weight: 600; color: #1A1A96">{{t.copy}}</button>
                      <button type="button" onClick="{{e.postpone}}" style="min-height: 34px; padding: 0 8px; border: 0; background: transparent; font: inherit; font-size: 13px; font-weight: 600; color: #7A5300">{{t.postpone}}</button>
                    </span>
                  </span>
                </article>
              </sc-for>
            </div>
          </sc-for>
          <sc-if value="{{showHoliday}}" hint-placeholder-val="{{ true }}"><div style="padding: 8px 12px; border-left: 3px solid #C8161E; background: #FDF3F3; border-radius: 0 10px 10px 0; font-size: 13px; color: #A3121A">{{t.holiday}}</div></sc-if>
          <div style="padding: 12px 14px; border-radius: 12px; background: #F5F7F8; font-size: 13px; line-height: 1.7; color: #3B434D">{{t.digest}}</div>
        </div>
        </sc-if>

        <sc-if value="{{isHist}}" hint-placeholder-val="{{ false }}">
          <div style="display: flex; flex-direction: column; gap: 10px">
            <div style="display: flex; flex-wrap: wrap; gap: 6px"><sc-for list="{{hfilters}}" as="r" hint-placeholder-count="5"><button type="button" aria-pressed="{{r.aria}}" onClick="{{r.pick}}" style="min-height: 36px; padding: 0 12px; border-radius: 999px; border: 1px solid {{r.line}}; background: {{r.bg}}; color: {{r.fg}}; font: inherit; font-size: 13px; font-weight: 600">{{r.label}}</button></sc-for></div>
            <sc-if value="{{hasPend}}" hint-placeholder-val="{{ true }}"><p style="margin: 0; padding: 10px 12px; border-radius: 12px; background: #FFF4D6; color: #5C4300; font-size: 13px; line-height: 1.7">{{pendNote}}</p></sc-if>
            <sc-for list="{{history}}" as="h" hint-placeholder-count="4">
              <div style="display: flex; flex-wrap: wrap; gap: 10px; align-items: center; padding: 10px 14px; border-radius: 12px; border: 1px solid #E3E7EA; border-left: 4px solid {{h.c}}">
                <span style="width: 170px; flex: none; font-size: 13px; color: #5B6470">{{h.when}}</span>
                <strong style="flex: 1 1 200px; font-size: 14px">{{h.title}}</strong>
                <span style="''' + CHIP + '''; background: {{h.sBg}}; color: {{h.sFg}}">{{h.sLabel}}</span>
                <sc-if value="{{h.isPend}}" hint-placeholder-val="{{ false }}"><span style="display: flex; gap: 4px"><sc-for list="{{h.status}}" as="s" hint-placeholder-count="4"><button type="button" onClick="{{s.pick}}" style="min-height: 34px; padding: 0 9px; border-radius: 9px; border: 1px solid {{s.line}}; background: {{s.bg}}; color: {{s.fg}}; font: inherit; font-size: 12.5px">{{s.label}}</button></sc-for></span></sc-if>
              </div>
            </sc-for>
            <h3 style="margin: 8px 0 0; font-size: 14px; font-weight: 700">{{t.audit}}</h3>
            <p style="margin: -6px 0 0; font-size: 12.5px; color: #5B6470">{{t.auditNote}}</p>
            <sc-for list="{{audit}}" as="a" hint-placeholder-count="4"><div style="display: flex; gap: 12px; padding: 8px 0; border-top: 1px solid #EEF1F3; font-size: 13px; line-height: 1.6"><span style="width: 150px; flex: none; color: #5B6470">{{a.when}}</span><span style="flex: 1"><strong>{{a.who}}</strong> · {{a.what}}</span></div></sc-for>
          </div>
        </sc-if>

        <sc-if value="{{isTrash}}" hint-placeholder-val="{{ false }}">
          <div style="display: flex; flex-direction: column; gap: 10px">
            <p style="margin: 0; font-size: 13px; line-height: 1.7; color: #5B6470">{{t.trashNote}}</p>
            <sc-for list="{{trash}}" as="x" hint-placeholder-count="2">
              <div style="display: flex; gap: 12px; align-items: center; padding: 12px 14px; border-radius: 12px; border: 1px solid #E3E7EA">
                <span style="flex: 1; min-width: 0"><strong style="display: block; font-size: 14.5px">{{x.title}}</strong><span style="font-size: 12.5px; color: #5B6470">{{x.by}} · {{x.left}}</span></span>
                <sc-if value="{{x.notDone}}" hint-placeholder-val="{{ true }}"><button type="button" onClick="{{x.restore}}" style="''' + BTN_GHOST + '''; min-height: 40px">{{t.restore}}</button></sc-if>
                <sc-if value="{{x.done}}" hint-placeholder-val="{{ false }}"><span style="''' + CHIP + '''; background: #EAF3E5; color: #2F5E1D">{{t.restored}}</span></sc-if>
              </div>
            </sc-for>
          </div>
        </sc-if>
      </section>

      <section aria-labelledby="fm" style="flex: 1 1 400px; min-width: 0; ''' + CARD + '''; display: flex; flex-direction: column; gap: 12px">
        <sc-if value="{{isForm}}" hint-placeholder-val="{{ true }}">
          <div style="display: flex; flex-direction: column; gap: 12px">
            <h2 id="fm" style="margin: 0; font-size: 18px; font-weight: 700">{{t.formTitle}}</h2>
            <button type="button" onClick="{{scan}}" style="min-height: 48px; border: 1.5px dashed #8FA6C9; border-radius: 12px; background: #EEF3FA; color: #14147A; font: inherit; font-size: 14px; font-weight: 600; display: flex; align-items: center; justify-content: center; gap: 8px"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8"></path></svg>{{scanLabel}}</button>
            <sc-if value="{{scanned}}" hint-placeholder-val="{{ true }}">
              <div style="padding: 10px 12px; border-radius: 12px; background: #FFF6D6; color: #5C4300; font-size: 13px; line-height: 1.7; display: flex; flex-direction: column; gap: 6px">
                <span>{{t.scanNote}}</span>
                <button type="button" onClick="{{toggleAttach}}" style="display: flex; align-items: center; gap: 10px; min-height: 36px; padding: 0; border: 0; background: transparent; font: inherit; font-size: 13.5px; font-weight: 600; color: #14181F; text-align: left"><span style="width: 18px; height: 18px; flex: none; box-sizing: border-box; border-radius: 5px; border: {{attachLine}}; background: {{attachBox}}"></span>{{t.attach}}</button>
              </div>
            </sc-if>
            <sc-if value="{{hasCopied}}" hint-placeholder-val="{{ false }}"><p style="margin: 0; padding: 10px 12px; border-radius: 12px; background: #EBEBFA; color: #14147A; font-size: 13px; line-height: 1.7">{{copiedNote}}</p></sc-if>
            <span style="font-size: 13px; font-weight: 600">{{t.fType}}</span>
            ''' + (SEG.replace("%s", "types")) + '''
            <label style="''' + LABEL + '''">{{t.fFor}}<select style="''' + INPUT + '''"><option>{{t.vFor}}</option><option>{{t.vSelf}}</option></select></label>
            <p style="margin: -4px 0 0; font-size: 12.5px; color: #5B6470">{{t.forNote}}</p>
            <label style="''' + LABEL + '''">{{t.fTopic}} *<input type="text" value="{{t.vTopic}}" style="''' + INPUT + '''; background: {{fb}}"></label>
            <div style="''' + GRID2 + '''">
              <label style="''' + LABEL + '''">{{t.fDate}}<input type="text" value="{{t.vDate}}" style="''' + INPUT + '''; background: {{fb}}"></label>
              <label style="''' + LABEL + '''">{{t.fEnd}}<input type="text" placeholder="{{t.optional}}" style="''' + INPUT + '''"></label>
              <label style="''' + LABEL + '''">{{t.fTime}}<input type="text" value="14:00" style="''' + INPUT + '''; background: {{fb}}"></label>
              <label style="''' + LABEL + '''">{{t.fEndTime}}<input type="text" value="16:00" style="''' + INPUT + '''; background: {{fb}}"></label>
              <label style="''' + LABEL + '''">{{t.fRepeat}}<select style="''' + INPUT + '''"><option>{{t.vRepeat}}</option></select></label>
            </div>
            <div style="padding: 12px; border-radius: 12px; border: 1.5px solid {{clashLine}}; background: #F8F9FA; display: flex; flex-direction: column; gap: 6px">
              <strong style="font-size: 13.5px">{{t.existing}}</strong>
              <sc-for list="{{dayGroups}}" as="g" hint-placeholder-count="2">
                <div style="display: flex; flex-direction: column; gap: 4px">
                  <span style="font-size: 12px; font-weight: 700; color: #5B6470">{{g.label}}</span>
                  <sc-for list="{{g.items}}" as="x" hint-placeholder-count="2"><span style="font-size: 13px; line-height: 1.6; color: {{x.ink}}; display: flex; flex-wrap: wrap; gap: 6px; align-items: center"><sc-if value="{{x.hasTag}}" hint-placeholder-val="{{ false }}"><span style="''' + CHIP + '''; background: {{x.tagBg}}; color: {{x.tagFg}}">{{x.tagLabel}}</span></sc-if>{{x.time}} · {{x.title}}</span></sc-for>
                </div>
              </sc-for>
              <span style="font-size: 12px; line-height: 1.6; color: #5B6470">{{t.clashRule}}</span>
              <sc-if value="{{warned}}" hint-placeholder-val="{{ false }}"><span role="alert" style="font-size: 13px; font-weight: 600; color: #A3121A">{{t.clashWarn}}</span></sc-if>
            </div>
            <span style="font-size: 13px; font-weight: 600">{{t.fPrivacy}}</span>
            ''' + (SEG.replace("%s", "privacy")) + '''
            <sc-if value="{{deptOnly}}" hint-placeholder-val="{{ false }}"><div style="display: flex; flex-direction: column; gap: 8px">
              <span style="font-size: 13px; font-weight: 600">{{t.fWho}}</span>
              <div style="display: flex; flex-wrap: wrap; gap: 6px"><sc-for list="{{depts}}" as="d" hint-placeholder-count="5"><button type="button" aria-pressed="{{d.aria}}" onClick="{{d.toggle}}" style="min-height: 38px; padding: 0 12px; border-radius: 999px; border: 1px solid {{d.line}}; background: {{d.bg}}; color: {{d.fg}}; font: inherit; font-size: 13px">{{d.label}}</button></sc-for></div>
              <button type="button" onClick="{{mine}}" style="align-self: flex-start; min-height: 36px; padding: 0 4px; border: 0; background: transparent; font: inherit; font-size: 13px; font-weight: 600; color: #1A1A96">{{t.vMine}}</button>
            </div></sc-if>
            <sc-if value="{{showRanks}}" hint-placeholder-val="{{ true }}"><div style="display: flex; flex-direction: column; gap: 8px">
              <span style="font-size: 13px; font-weight: 600">{{rankH}}</span>
              <div style="display: flex; flex-wrap: wrap; gap: 6px"><sc-for list="{{ranks}}" as="r" hint-placeholder-count="4"><button type="button" aria-pressed="{{r.aria}}" onClick="{{r.toggle}}" style="min-height: 44px; padding: 0 12px; border-radius: 999px; border: 1px solid {{r.line}}; background: {{r.bg}}; color: {{r.fg}}; font: inherit; font-size: 13px">{{r.label}}</button></sc-for></div>
              <div style="display: flex; flex-wrap: wrap; gap: 4px 14px"><button type="button" onClick="{{leadersOnly}}" style="min-height: 44px; padding: 0 4px; border: 0; background: transparent; font: inherit; font-size: 13px; font-weight: 600; color: #1A1A96">{{leadersLbl}}</button><button type="button" onClick="{{ddgOnly}}" style="min-height: 44px; padding: 0 4px; border: 0; background: transparent; font: inherit; font-size: 13px; font-weight: 600; color: #1A1A96">{{ddgLbl}}</button></div>
              <p role="status" style="margin: 0; padding: 8px 10px; border-radius: 10px; background: #F7F7FD; font-size: 12.5px; line-height: 1.7; color: #14147A">{{whoSees}}</p>
            </div></sc-if>
            <p style="margin: -4px 0 0; font-size: 12.5px; line-height: 1.7; color: #5B6470">{{privNote}}</p>

            <h3 style="''' + SECTION_H + '''">{{t.sPlace}}</h3>
            <sc-if value="{{isExternal}}" hint-placeholder-val="{{ true }}">
              <div style="display: flex; gap: 12px; align-items: flex-end">
                <div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 12px">
                  <label style="''' + LABEL + '''">{{t.fAddr}}<input type="text" value="{{t.vAddr}}" style="''' + INPUT + '''; background: {{fb}}"></label>
                  <div style="display: flex; flex-wrap: wrap; gap: 6px; align-items: center"><span style="font-size: 12px; color: #5B6470">{{t.used}}</span><sc-for list="{{placeSug}}" as="x" hint-placeholder-count="3"><button type="button" style="min-height: 32px; padding: 0 10px; border-radius: 999px; border: 1px solid #E3E7EA; background: #F5F7F8; color: #3B434D; font: inherit; font-size: 12.5px">{{x.v}}</button></sc-for></div>
                  <label style="''' + LABEL + '''">Google Map<input type="url" value="https://maps.app.goo.gl/..." style="''' + INPUT + '''"></label>
                </div>
                <svg width="88" height="88" viewBox="-10 -10 230 230" role="img" aria-label="QR" style="flex: none; border: 1px solid #E3E7EA; border-radius: 8px"><sc-for list="{{qr}}" as="c" hint-placeholder-count="200"><rect x="{{c.x}}" y="{{c.y}}" width="10" height="10" fill="#14181F"></rect></sc-for></svg>
              </div>
            </sc-if>
            <sc-if value="{{isOnline}}" hint-placeholder-val="{{ false }}"><label style="''' + LABEL + '''">{{t.fLink}}<input type="url" value="https://meet.google.com/abc-defg-hij" style="''' + INPUT + '''"></label></sc-if>
            <label style="''' + LABEL + '''">{{t.fChair}}<input type="text" value="{{t.vChair}}" style="''' + INPUT + '''; background: {{fb}}"></label>
            <div style="display: flex; flex-wrap: wrap; gap: 6px; align-items: center"><span style="font-size: 12px; color: #5B6470">{{t.used}}</span><sc-for list="{{chairSug}}" as="x" hint-placeholder-count="3"><button type="button" style="min-height: 32px; padding: 0 10px; border-radius: 999px; border: 1px solid #E3E7EA; background: #F5F7F8; color: #3B434D; font: inherit; font-size: 12.5px">{{x.v}}</button></sc-for></div>
            <div style="''' + GRID2 + '''">
              <label style="''' + LABEL + '''">{{t.fContact}}<input type="text" value="{{t.vContact}}" style="''' + INPUT + '''; background: {{fb}}"></label>
              <label style="''' + LABEL + '''">{{t.fDress}}<input type="text" value="{{t.vDress}}" style="''' + INPUT + '''; background: {{fb}}"></label>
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
            <p style="margin: -4px 0 0; font-size: 12.5px; line-height: 1.7; color: #5B6470">{{tgNote}}</p>
            <div style="display: flex; gap: 10px; justify-content: flex-end; padding-top: 10px; border-top: 1px solid #E3E7EA">
              <button type="button" style="''' + BTN_GHOST + '''">{{t.cancel}}</button>
              <button type="button" onClick="{{save}}" style="''' + BTN_PRIMARY + '''; background: {{saveBg}}">{{saveLabel}}</button>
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
      digest: 'Telegram: 06:00 summary of the day, 18:00 summary of tomorrow, and a reminder before each entry. Bot commands: /today /tomorrow /week /nextweek /month.',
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
      fActions: 'Follow-up tasks', addAction: '+ Add task', signed: 'Signed minutes (PDF)', signedNote: 'Upload the signed copy from the host', pick: 'Choose file', saveAfter: 'Save',
      search: 'Search topic, place, chair, attendees', postponed: 'Postponed', postponedChip: 'Postponed', setDate: 'Set new date', resume: 'Go ahead as planned',
      attendance: 'Attendance', copy: 'Copy', postpone: 'Postpone', holiday: 'Thu 1 Jan 2027 · Public holiday: International New Year',
      audit: 'Change log', auditNote: 'Who added, changed, deleted or restored an entry, and when. The owner sees all; assistants see their own.', trashNote: 'Deleted entries stay here for 30 days and can be restored. Confidential entries are shown only to the owner.',
      restore: 'Restore', restored: 'Restored', scanNote: '7 fields were read (yellow): topic, date, time, place, chair, dress code, coordinator. Check them, above all the date and time, before you save.',
      attach: 'Attach this letter as a file (if not ticked, it is not kept)', fEnd: 'End date (multi-day)', optional: 'Optional', fEndTime: 'End time',
      existing: 'Already on Mon 7 Dec', clashRule: 'No end time counts as 60 minutes. Delegated or declined entries do not count as a clash.',
      clashWarn: 'This time clashes with "Meeting with development partners". Press again if you still want to save.', used: 'Used before:', fChair: 'Chaired by', vChair: 'H.E. the Minister of Planning'
    } : {
      title: 'កាលវិភាគរបស់ខ្ញុំ', sub: 'ការកក់ ការអញ្ជើញដែលបានទទួល និងការកត់ត្រាផ្ទាល់ខ្លួន នៅកន្លែងតែមួយ', filter: 'ត្រងតាមប្រភេទ', leaders: 'ប្រតិទិនថ្នាក់ដឹកនាំ',
      week: 'សប្តាហ៍នេះ · ៣០ វិច្ឆិកា – ៤ ធ្នូ ២០២៦', prev: 'សប្តាហ៍មុន', next: 'សប្តាហ៍បន្ទាប់', needSummary: 'ត្រូវបញ្ចូលសង្ខេប',
      digest: 'Telegram៖ ០៦:០០ សង្ខេបថ្ងៃនេះ · ១៨:០០ សង្ខេបថ្ងៃស្អែក · រំលឹកមុនកម្មវិធីនីមួយៗ។ ពាក្យបញ្ជា Bot៖ /today /tomorrow /week /nextweek /month',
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
      fActions: 'ការងារត្រូវតាមដាន', addAction: '+ បន្ថែមការងារ', signed: 'កំណត់ហេតុដែលបានចុះហត្ថលេខា (PDF)', signedNote: 'ផ្ទុកច្បាប់ចុះហត្ថលេខាពីម្ចាស់កម្មវិធី', pick: 'ជ្រើសឯកសារ', saveAfter: 'រក្សាទុក',
      search: 'ស្វែងរក ប្រធានបទ ទីកន្លែង អធិបតី អ្នកចូលរួម', postponed: 'លើកពេល', postponedChip: 'លើកពេល', setDate: 'ដាក់ថ្ងៃថ្មី', resume: 'ប្រព្រឹត្តទៅវិញ',
      attendance: 'ស្ថានភាពចូលរួម', copy: 'ចម្លង', postpone: 'លើកពេល', holiday: 'ព្រហស្បតិ៍ ១ មករា ២០២៧ · ថ្ងៃឈប់សម្រាក៖ ទិវាចូលឆ្នាំសកល',
      audit: 'កត់ត្រាការកែប្រែ', auditNote: 'អ្នកណាបន្ថែម កែ លុប ឬស្តារ និងពេលណា។ ម្ចាស់ឃើញទាំងអស់ ជំនួយការឃើញតែរបស់ខ្លួន។', trashNote: 'ការកត់ត្រាដែលលុប នៅទីនេះ ៣០ ថ្ងៃ ហើយស្តារវិញបាន។ ការកត់ត្រាសម្ងាត់ មានតែម្ចាស់ទើបឃើញ។',
      restore: 'ស្តារវិញ', restored: 'បានស្តារ', scanNote: 'អានបាន ៧ វាល (ពណ៌លឿង)៖ ប្រធានបទ ថ្ងៃ ម៉ោង ទីកន្លែង អធិបតី សម្លៀកបំពាក់ អ្នកសម្របសម្រួល។ សូមពិនិត្យ ជាពិសេសថ្ងៃ និងម៉ោង មុនរក្សាទុក។',
      attach: 'ភ្ជាប់លិខិតនេះជាឯកសារ (បើមិនធីក មិនរក្សាទុកទេ)', fEnd: 'ដល់ថ្ងៃ (ច្រើនថ្ងៃ)', optional: 'មិនបង្ខំ', fEndTime: 'ដល់ម៉ោង',
      existing: 'មានកម្មវិធីរួចហើយ · ច័ន្ទ ៧ ធ្នូ', clashRule: 'គ្មានម៉ោងបញ្ចប់ សន្មតថា ៦០ នាទី។ កម្មវិធីដែលចាត់តំណាង ឬមិនចូលរួម មិនរាប់ជាជាន់ម៉ោងទេ។',
      clashWarn: 'ម៉ោងនេះជាន់នឹង «ជួបពិភាក្សាជាមួយដៃគូអភិវឌ្ឍន៍»។ ចុចម្តងទៀត បើពិតជាចង់រក្សាទុក។', used: 'ធ្លាប់ប្រើ៖', fChair: 'ក្រោមអធិបតីភាព', vChair: 'ឯកឧត្តម រដ្ឋមន្ត្រីក្រសួងផែនការ'
    };
    const L = (k, e) => en ? e : k;
''' + SCHED_JS + FORM_JS + r'''    const seg = (key, opts) => opts.map(([id, label]) => { const on = st[key] === id; return { label, aria: on ? 'true' : 'false', bg: on ? '#FFFFFF' : 'transparent', fg: on ? '#14181F' : '#4B5563', weight: on ? 600 : 500, pick: () => this.setState({ [key]: id }) }; });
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
    const views = seg('view2', [['up', en ? 'Upcoming' : 'នឹងមកដល់'], ['hist', en ? 'History' : 'ប្រវត្តិ'], ['trash', en ? 'Deleted' : 'បានលុប']]);
    const audit = [
      { when: L('ថ្ងៃនេះ 11:20', 'Today 11:20'), who: L('ចាន់ធី', 'Chanthy'), what: L('កែ «សិក្ខាសាលា ក្រសួងផែនការ»៖ ម៉ោង 13:30 → 14:00', 'Edited "Ministry of Planning workshop": time 13:30 → 14:00') },
      { when: L('ថ្ងៃនេះ 10:05', 'Today 10:05'), who: L('អ្នក', 'You'), what: L('ចាត់តំណាង «សិក្ខាសាលាលទ្ធផលជំរឿនកសិកម្ម» → លោក សុខា', 'Delegated "Agriculture census results workshop" to Mr. Sokha') },
      { when: L('ម្សិលមិញ 16:40', 'Yesterday 16:40'), who: L('ចាន់ធី', 'Chanthy'), what: L('លុប «ជួបពិភាក្សាជាមួយ JICA»', 'Deleted "Meeting with JICA"') },
      { when: L('ម្សិលមិញ 09:12', 'Yesterday 09:12'), who: L('ចាន់ធី', 'Chanthy'), what: L('បន្ថែម «ប្រជុំអនឡាញជាមួយធនាគារពិភពលោក» (សម្ងាត់)', 'Added "Call with the World Bank team" (confidential)') }
    ];
    const afterActs = [{ task: en ? 'Send comments on chapter 3' : 'ផ្ញើមតិលើជំពូកទី៣', owner: en ? 'Planning office' : 'ការិយាល័យផែនការ', due: en ? '15 Dec' : '១៥ ធ្នូ' }, { task: '', owner: '', due: '' }];
    const vals = { t, types, privacy, privNote, depts, mine, qr, guests, check, afterActs, views, audit, toAfter: () => this.setState({ view: 'after' }), ''' + SCHED_VALS + ', ' + FORM_VALS + r''',
      deptOnly: st.priv === 'dept', isExternal: st.type === 'EX', isOnline: st.type === 'ON',
      isForm: st.view === 'form', isAfter: st.view === 'after', toForm: () => this.setState({ view: 'form', copied: '' }) };
'''

print(page("MySchedule.dc.html", "Web My Schedule", MAIN, JS,
           state="{ type: 'EX', priv: 'dept', depts: { eco: true, pop: true }, view: 'form', " + SCHED_STATE + ", " + FORM_STATE + " }", height=1500))
