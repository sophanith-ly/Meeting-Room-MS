from mshell import screen, CARD, CHIP, H2, check, seg, SEG_JS
from sched_common import SCHED_JS, SCHED_VALS, SCHED_STATE

BODY = '''    <header style="display: flex; align-items: center; gap: 10px">
      <h1 style="margin: 0; font-size: 22px; font-weight: 700; line-height: 1.5; flex: 1">កាលវិភាគរបស់ខ្ញុំ</h1>
      <a href="LogMeeting.dc.html" style="min-height: 44px; padding: 0 14px; border-radius: 12px; background: {{accent}}; color: #FFFFFF; text-decoration: none; font-size: 14px; font-weight: 600; display: flex; align-items: center; gap: 6px"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"></path></svg>កត់ត្រា</a>
    </header>
    ''' + seg('views', 3) + '''
    <sc-if value="{{isUp}}" hint-placeholder-val="{{ true }}">
    <div style="display: flex; flex-direction: column; gap: 12px">
    <label style="position: relative; display: block"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#5B6470" stroke-width="2" stroke-linecap="round" aria-hidden="true" style="position: absolute; left: 12px; top: 14px"><path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14M20 20l-4-4"></path></svg><input type="search" aria-label="ស្វែងរក" placeholder="ស្វែងរក ប្រធានបទ ទីកន្លែង អធិបតី អ្នកចូលរួម" style="min-height: 46px; width: 100%; box-sizing: border-box; padding: 0 12px 0 38px; border: 1px solid #CDD3D8; border-radius: 12px; font: inherit; font-size: 14px; background: #FFFFFF"></label>
    <div style="display: flex; gap: 6px; overflow-x: auto; margin: 0 -20px; padding: 0 20px 2px"><sc-for list="{{ranges}}" as="r" hint-placeholder-count="6"><button type="button" aria-pressed="{{r.aria}}" onClick="{{r.pick}}" style="flex: none; min-height: 38px; padding: 0 12px; border-radius: 999px; border: 1px solid {{r.line}}; background: {{r.bg}}; color: {{r.fg}}; font: inherit; font-size: 13px; font-weight: 600">{{r.label}}</button></sc-for></div>
    <div style="display: flex; gap: 6px; overflow-x: auto; margin: 0 -20px; padding: 0 20px 2px">
      <sc-for list="{{filters}}" as="f" hint-placeholder-count="5"><button type="button" aria-pressed="{{f.aria}}" onClick="{{f.pick}}" style="flex: none; min-height: 38px; padding: 0 12px; border-radius: 999px; border: 1px solid {{f.line}}; background: {{f.bg}}; color: {{f.fg}}; font: inherit; font-size: 13px; font-weight: 600; display: inline-flex; align-items: center; gap: 6px"><span style="width: 8px; height: 8px; border-radius: 50%; background: {{f.dot}}"></span>{{f.label}}</button></sc-for>
    </div>

    <sc-if value="{{hasPost}}" hint-placeholder-val="{{ true }}">
      <section style="display: flex; flex-direction: column; gap: 8px">
        <h2 style="margin: 0; font-size: 14px; font-weight: 700; color: #7A5300">លើកពេល</h2>
        <sc-for list="{{postponed}}" as="p" hint-placeholder-count="1">
          <article style="''' + CARD + '''; border-style: dashed; background: #FBFBFC; display: flex; flex-direction: column; gap: 6px">
            <span style="''' + CHIP + '''; align-self: flex-start; background: #FFF4D6; color: #7A5300">លើកពេល</span>
            <strong style="font-size: 14.5px; line-height: 1.55; color: #5B6470">{{p.title}}</strong>
            <span style="font-size: 12.5px; color: #5B6470">{{p.origLine}}</span>
            <div style="display: flex; gap: 8px"><a href="LogMeeting.dc.html" style="flex: 1; min-height: 44px; border-radius: 12px; border: 1px solid #CDD3D8; color: #14181F; text-decoration: none; font-size: 13.5px; font-weight: 600; display: flex; align-items: center; justify-content: center">ដាក់ថ្ងៃថ្មី</a><button type="button" onClick="{{p.resume}}" style="flex: 1; min-height: 44px; border-radius: 12px; border: 1px solid #CDD3D8; background: #FFFFFF; font: inherit; font-size: 13.5px; font-weight: 600">ប្រព្រឹត្តទៅវិញ</button></div>
          </article>
        </sc-for>
      </section>
    </sc-if>

    <sc-for list="{{days}}" as="d" hint-placeholder-count="3">
      <section style="display: flex; flex-direction: column; gap: 8px">
        <h2 style="margin: 0; font-size: 14px; font-weight: 700; color: {{d.color}}">{{d.label}}</h2>
        <sc-for list="{{d.items}}" as="e" hint-placeholder-count="2">
          <article style="''' + CARD + '''; padding: 12px 14px; display: flex; flex-direction: column; gap: 6px; border-left: 4px solid {{e.c}}">
            <div style="display: flex; flex-wrap: wrap; gap: 5px; align-items: center">
              <span style="font-size: 13px; font-weight: 700; color: #3B434D; margin-right: 4px">{{e.time}}</span>
              <span style="''' + CHIP + '''; background: {{e.soft}}; color: {{e.ink}}">{{e.type}}</span>
              <sc-if value="{{e.hasTag}}" hint-placeholder-val="{{ false }}"><span style="''' + CHIP + '''; background: {{e.tagBg}}; color: {{e.tagFg}}">{{e.tag}}</span></sc-if>
              <sc-if value="{{e.hasMulti}}" hint-placeholder-val="{{ false }}"><span style="''' + CHIP + '''; background: #F5F7F8; color: #3B434D">{{e.multi}}</span></sc-if>
            </div>
            <a href="Invitation.dc.html" style="font-size: 15px; font-weight: 700; line-height: 1.55; color: #14181F; text-decoration: none">{{e.title}}</a>
            <span style="font-size: 12.5px; color: #5B6470; line-height: 1.6">{{e.place}}</span>
            <sc-if value="{{e.hasChair}}" hint-placeholder-val="{{ false }}"><span style="font-size: 12.5px; color: #5B6470">{{e.chair}}</span></sc-if>
            <div role="group" aria-label="ស្ថានភាពចូលរួម" style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 4px; margin-top: 2px"><sc-for list="{{e.status}}" as="s" hint-placeholder-count="4"><button type="button" aria-pressed="{{s.aria}}" onClick="{{s.pick}}" style="min-height: 44px; padding: 0 2px; border-radius: 10px; border: 1px solid {{s.line}}; background: {{s.bg}}; color: {{s.fg}}; font: inherit; font-size: 12px; font-weight: {{s.weight}}">{{s.label}}</button></sc-for></div>
            <sc-if value="{{e.isRep}}" hint-placeholder-val="{{ false }}"><span style="font-size: 13px; font-weight: 600; color: #005A8C">{{e.repLine}}</span></sc-if>
            <div style="display: flex; align-items: center; gap: 4px; border-top: 1px solid #EEF1F3; padding-top: 4px">
              <span style="flex: 1; font-size: 11.5px; color: #8A939E">{{e.by}} · {{e.privacy}}</span>
              <a href="LogMeeting.dc.html" style="min-height: 40px; padding: 0 8px; display: flex; align-items: center; font-size: 13px; font-weight: 600; color: #1A1A96; text-decoration: none">ចម្លង</a>
              <button type="button" onClick="{{e.postpone}}" style="min-height: 40px; padding: 0 8px; border: 0; background: transparent; font: inherit; font-size: 13px; font-weight: 600; color: #7A5300">លើកពេល</button>
            </div>
          </article>
        </sc-for>
      </section>
    </sc-for>
    <sc-if value="{{showHoliday}}" hint-placeholder-val="{{ true }}"><div style="padding: 8px 12px; border-left: 3px solid #C8161E; background: #FDF3F3; border-radius: 0 10px 10px 0; font-size: 13px; color: #A3121A">ព្រហស្បតិ៍ ១ មករា ២០២៧ · ថ្ងៃឈប់សម្រាក៖ ទិវាចូលឆ្នាំសកល</div></sc-if>
    <section style="''' + CARD + '''; display: flex; flex-direction: column; gap: 4px">
      <h2 style="''' + H2 + '''">ការងារត្រូវតាមដាន</h2>
      <sc-for list="{{acts}}" as="a" hint-placeholder-count="3">
        <button type="button" onClick="{{a.toggle}}" aria-pressed="{{a.aria}}" style="display: flex; gap: 10px; align-items: flex-start; padding: 10px 0; border: 0; border-top: 1px solid #EEF1F3; background: transparent; font: inherit; text-align: left; color: #14181F">
          ''' + check("a") + '''
          <span style="flex: 1; min-width: 0"><span style="display: block; font-size: 14px; font-weight: 500; line-height: 1.55; text-decoration: {{a.strike}}">{{a.task}}</span><span style="display: block; font-size: 12px; color: #5B6470">{{a.from}}</span></span>
          <span style="''' + CHIP + '''; background: {{a.bg}}; color: {{a.fg}}">{{a.due}}</span>
        </button>
      </sc-for>
    </section>
    <p style="margin: 0; font-size: 12.5px; line-height: 1.7; color: #5B6470; text-align: center">Telegram៖ ០៦:០០ កម្មវិធីថ្ងៃនេះ · ១៨:០០ កម្មវិធីថ្ងៃស្អែក · មុន ១ ម៉ោង</p>
    </div>
    </sc-if>

    <sc-if value="{{isHist}}" hint-placeholder-val="{{ false }}">
      <div style="display: flex; flex-direction: column; gap: 10px">
        <div style="display: flex; gap: 6px; overflow-x: auto; margin: 0 -20px; padding: 0 20px 2px"><sc-for list="{{hfilters}}" as="r" hint-placeholder-count="5"><button type="button" aria-pressed="{{r.aria}}" onClick="{{r.pick}}" style="flex: none; min-height: 38px; padding: 0 12px; border-radius: 999px; border: 1px solid {{r.line}}; background: {{r.bg}}; color: {{r.fg}}; font: inherit; font-size: 13px; font-weight: 600">{{r.label}}</button></sc-for></div>
        <sc-if value="{{hasPend}}" hint-placeholder-val="{{ true }}"><p style="margin: 0; padding: 10px 12px; border-radius: 12px; background: #FFF4D6; color: #5C4300; font-size: 12.5px; line-height: 1.7">{{pendNote}}</p></sc-if>
        <sc-for list="{{history}}" as="h" hint-placeholder-count="4">
          <article style="''' + CARD + '''; padding: 12px 14px; display: flex; flex-direction: column; gap: 6px; border-left: 4px solid {{h.c}}">
            <span style="font-size: 12.5px; color: #5B6470">{{h.when}}</span>
            <strong style="font-size: 14.5px; line-height: 1.55">{{h.title}}</strong>
            <span style="''' + CHIP + '''; align-self: flex-start; background: {{h.sBg}}; color: {{h.sFg}}">{{h.sLabel}}</span>
            <sc-if value="{{h.isPend}}" hint-placeholder-val="{{ false }}"><div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 4px"><sc-for list="{{h.status}}" as="s" hint-placeholder-count="4"><button type="button" onClick="{{s.pick}}" style="min-height: 44px; border-radius: 10px; border: 1px solid {{s.line}}; background: {{s.bg}}; color: {{s.fg}}; font: inherit; font-size: 12px; font-weight: {{s.weight}}">{{s.label}}</button></sc-for></div></sc-if>
          </article>
        </sc-for>
      </div>
    </sc-if>

    <sc-if value="{{isTrash}}" hint-placeholder-val="{{ false }}">
      <div style="display: flex; flex-direction: column; gap: 10px">
        <p style="margin: 0; font-size: 12.5px; line-height: 1.7; color: #5B6470">ការលុបមិនបាត់ភ្លាមទេ។ ស្តារវិញបានក្នុង ៣០ ថ្ងៃ។ ការកត់ត្រាសម្ងាត់ មានតែម្ចាស់ទើបឃើញ។</p>
        <sc-for list="{{trash}}" as="x" hint-placeholder-count="2">
          <article style="''' + CARD + '''; padding: 12px 14px; display: flex; gap: 10px; align-items: center">
            <span style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px"><strong style="font-size: 14.5px; line-height: 1.55">{{x.title}}</strong><span style="font-size: 12px; color: #5B6470">{{x.by}}</span><span style="font-size: 12px; color: #8A939E">{{x.left}}</span></span>
            <sc-if value="{{x.notDone}}" hint-placeholder-val="{{ true }}"><button type="button" onClick="{{x.restore}}" style="min-height: 44px; padding: 0 14px; border-radius: 12px; border: 1px solid #CDD3D8; background: #FFFFFF; font: inherit; font-size: 13.5px; font-weight: 600">ស្តារវិញ</button></sc-if>
            <sc-if value="{{x.done}}" hint-placeholder-val="{{ false }}"><span style="''' + CHIP + '''; background: #EAF3E5; color: #2F5E1D">បានស្តារ</span></sc-if>
          </article>
        </sc-for>
      </div>
    </sc-if>
'''

JS = SEG_JS + "    const L = (k) => k;\n" + SCHED_JS + '''    const views = segOf('view2', [['up', 'នឹងមកដល់'], ['hist', 'ប្រវត្តិ'], ['trash', 'បានលុប']]);
    const dn = st.done;
    const acts = [
      { id: 'a', task: 'ផ្ញើថវិកាបន្ទប់ ២០២៧ ជូននាយក', from: 'ប្រជុំប្រចាំសប្តាហ៍ ២៦ វិច្ឆិកា', due: 'ហួសកំណត់', bg: '#FDE8E8', fg: '#A3121A' },
      { id: 'b', task: 'កក់មេគង្គ សម្រាប់ពិធីបិទឆ្នាំ', from: 'ក្រុមរដ្ឋបាល ១ ធ្នូ', due: 'ថ្ងៃនេះ', bg: '#FBEEE3', fg: '#8F4510' },
      { id: 'c', task: 'ធ្វើបច្ចុប្បន្នភាពបញ្ជីបុគ្គលិក', from: 'ប្រជុំព័ត៌មានវិទ្យា ២ ធ្នូ', due: '៧ ធ្នូ', bg: '#F5F7F8', fg: '#4B5563' }
    ].map(a => { const on = !!dn[a.id]; return { ...a, aria: on ? 'true' : 'false', box: on ? '#3E7B27' : '#FFFFFF', line: on ? '1.5px solid #3E7B27' : '1.5px solid #8A939E', strike: on ? 'line-through' : 'none', toggle: () => this.setState({ done: { ...dn, [a.id]: !on } }) }; });
    const vals = { views, acts, ''' + SCHED_VALS + ''' };
'''
print(screen("Schedule.dc.html", "App My Schedule", BODY, JS, state="{ done: {}, " + SCHED_STATE + " }", tab="Schedule.dc.html"))
