from shell import page, CARD, BTN_PRIMARY, BTN_GHOST, CHIP, TABS, tabs_js

ROW = "display: flex; align-items: center; gap: 12px; padding: 10px 0; border-top: 1px solid #EEF1F3"
AV = "width: 36px; height: 36px; border-radius: 50%; background: {{%s.avBg}}; color: {{%s.avFg}}; font-size: 13px; font-weight: 700; display: flex; align-items: center; justify-content: center; flex: none"
H3 = "margin: 0; font-size: 16px; font-weight: 700"

MAIN = '''    <a href="Dashboard.dc.html" style="align-self: flex-start; display: inline-flex; align-items: center; gap: 4px; min-height: 36px; font-size: 14px; font-weight: 600; text-decoration: none"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"></path></svg>{{t.back}}</a>
    <header style="''' + CARD + '''; display: flex; flex-wrap: wrap; gap: 18px; align-items: flex-start">
      <div style="flex: 1 1 480px; min-width: 0; display: flex; flex-direction: column; gap: 8px">
        <div style="display: flex; flex-wrap: wrap; gap: 6px">
          <sc-for list="{{badges}}" as="b" hint-placeholder-count="3"><span style="''' + CHIP + '''; background: {{b.bg}}; color: {{b.fg}}">{{b.label}}</span></sc-for>
        </div>
        <h1 style="margin: 0; font-size: 26px; font-weight: 700; line-height: 1.5">{{t.title}}</h1>
        <div style="display: flex; flex-wrap: wrap; gap: 8px 22px; font-size: 14px; color: #3B434D">
          <sc-for list="{{facts}}" as="f" hint-placeholder-count="4"><span style="display: inline-flex; align-items: center; gap: 8px"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#5B6470" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="{{f.d}}"></path></svg>{{f.v}}</span></sc-for>
        </div>
      </div>
      <div style="display: flex; flex-wrap: wrap; gap: 8px">
        <a href="Docs.dc.html" style="''' + BTN_GHOST + '''">{{t.letter}}</a>
        <button type="button" style="''' + BTN_GHOST + '''">{{t.card}}</button>
        <a href="Booking.dc.html" style="''' + BTN_GHOST + '''">{{t.edit}}</a>
        <button type="button" style="''' + BTN_GHOST + '''; color: #C8161E">{{t.cancel}}</button>
      </div>
    </header>

    ''' + TABS + '''

    <sc-if value="{{tInv}}" hint-placeholder-val="{{ true }}">
      <div style="display: flex; flex-wrap: wrap; gap: 20px; align-items: flex-start">
        <section style="flex: 999 1 520px; min-width: 0; ''' + CARD + '''; display: flex; flex-direction: column; gap: 12px">
          <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 10px">
            <h2 style="''' + H3 + '''; flex: 1">{{t.replies}}</h2>
            <button type="button" onClick="{{remind}}" style="''' + BTN_PRIMARY + '''; min-height: 40px">{{remindLabel}}</button>
          </div>
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 10px">
            <sc-for list="{{rsvp}}" as="r" hint-placeholder-count="4"><div style="padding: 10px 12px; border-radius: 12px; background: {{r.bg}}"><span style="display: block; font-size: 24px; font-weight: 700; color: {{r.fg}}">{{r.n}}</span><span style="font-size: 12.5px; color: #3B434D">{{r.label}}</span></div></sc-for>
          </div>
          <sc-for list="{{invitees}}" as="p" hint-placeholder-count="6">
            <div style="''' + ROW + '''">
              <span style="''' + AV.replace("%s", "p") + '''">{{p.ini}}</span>
              <span style="flex: 1; min-width: 0"><span style="display: block; font-size: 14px; font-weight: 600">{{p.name}}</span><span style="display: block; font-size: 12.5px; color: #5B6470">{{p.sub}}</span></span>
              <span style="font-size: 12.5px; color: #5B6470; max-width: 260px; text-align: right">{{p.note}}</span>
              <span style="''' + CHIP + '''; flex: none; background: {{p.cbg}}; color: {{p.cfg}}">{{p.state}}</span>
            </div>
          </sc-for>
        </section>
        <aside style="flex: 1 1 320px; min-width: 0; display: flex; flex-direction: column; gap: 20px">
          <section style="''' + CARD + '''; display: flex; flex-direction: column; gap: 10px">
            <h2 style="''' + H3 + '''">{{t.details}}</h2>
            <sc-for list="{{details}}" as="d" hint-placeholder-count="6"><div style="display: flex; gap: 10px; font-size: 13.5px; line-height: 1.65"><span style="width: 96px; flex: none; color: #5B6470">{{d.k}}</span><span style="flex: 1; font-weight: 500">{{d.v}}</span></div></sc-for>
            <div style="display: flex; gap: 14px; align-items: center; padding-top: 8px; border-top: 1px solid #EEF1F3">
              <svg width="92" height="92" viewBox="-10 -10 230 230" role="img" aria-label="QR Google Map" style="flex: none; border: 1px solid #E3E7EA; border-radius: 8px"><sc-for list="{{qrMap}}" as="c" hint-placeholder-count="200"><rect x="{{c.x}}" y="{{c.y}}" width="10" height="10" fill="#14181F"></rect></sc-for></svg>
              <span style="font-size: 12.5px; line-height: 1.7; color: #3B434D">{{t.mapNote}}</span>
            </div>
            <div style="display: flex; gap: 10px; align-items: flex-start; padding-top: 8px; border-top: 1px solid #EEF1F3">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2F5E1D" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex: none; margin-top: 2px"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path><path d="m9 12 2 2 4-4"></path></svg>
              <span style="flex: 1; font-size: 12.5px; line-height: 1.7; color: #3B434D"><strong style="display: block; color: #14181F">{{t.secH}}</strong>{{secText}}</span>
              <button type="button" onClick="{{resendSec}}" style="''' + BTN_GHOST + '''; min-height: 40px; padding: 0 12px; font-size: 13px">{{t.resend}}</button>
            </div>
          </section>
          <section style="''' + CARD + '''; display: flex; flex-direction: column; gap: 8px">
            <h2 style="''' + H3 + '''">{{t.changes}}</h2>
            <sc-for list="{{changes}}" as="c" hint-placeholder-count="2"><div style="font-size: 13px; line-height: 1.7; padding-top: 8px; border-top: 1px solid #EEF1F3"><strong>{{c.what}}</strong><br><span style="color: #5B6470">{{c.when}}</span></div></sc-for>
          </section>
        </aside>
      </div>
    </sc-if>

    <sc-if value="{{tAg}}" hint-placeholder-val="{{ false }}">
      <section style="''' + CARD + '''; display: flex; flex-direction: column; gap: 12px">
        <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 10px">
          <h2 style="''' + H3 + '''; flex: 1">{{t.agenda}}</h2>
          <button type="button" style="''' + BTN_GHOST + '''; min-height: 40px">{{t.copyPrev}}</button>
          <button type="button" style="''' + BTN_GHOST + '''; min-height: 40px">{{t.addItem}}</button>
          <button type="button" style="''' + BTN_PRIMARY + '''; min-height: 40px">{{t.sendAgenda}}</button>
        </div>
        <div role="alert" style="display: flex; gap: 10px; align-items: center; padding: 10px 14px; border-radius: 12px; background: #FBEEE3; color: #5C2D0B; font-size: 13.5px"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8F4510" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex: none"><path d="M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0"></path></svg>{{t.over}}</div>
        <div style="display: grid; grid-template-columns: 64px 1fr 90px 200px 120px; gap: 12px; font-size: 12px; font-weight: 600; color: #5B6470; padding: 0 4px"><span>{{t.cStart}}</span><span>{{t.cTopic}}</span><span>{{t.cMin}}</span><span>{{t.cPresenter}}</span><span>{{t.cFiles}}</span></div>
        <sc-for list="{{agenda}}" as="a" hint-placeholder-count="5">
          <div style="display: grid; grid-template-columns: 64px 1fr 90px 200px 120px; gap: 12px; align-items: center; padding: 12px 4px; border-top: 1px solid #EEF1F3">
            <span style="font-size: 14px; font-weight: 700">{{a.start}}</span>
            <span style="min-width: 0"><span style="display: block; font-size: 14.5px; font-weight: 600; line-height: 1.6">{{a.topic}}</span><sc-if value="{{a.carry}}" hint-placeholder-val="{{ false }}"><span style="''' + CHIP + '''; background: #E3F2FA; color: #005A8C; margin-top: 4px">{{t.carry}}</span></sc-if></span>
            <span style="font-size: 14px">{{a.min}}</span>
            <span style="font-size: 13.5px; color: #3B434D">{{a.who}}</span>
            <span style="font-size: 13px; color: #1A1A96; font-weight: 600">{{a.files}}</span>
          </div>
        </sc-for>
        <div style="display: flex; justify-content: flex-end; gap: 18px; padding-top: 10px; border-top: 1px solid #E3E7EA; font-size: 14px"><span>{{t.total}} <strong style="color: #A3121A">{{t.totalV}}</strong></span><span>{{t.booked}} <strong>{{t.bookedV}}</strong></span></div>
      </section>
    </sc-if>

    <sc-if value="{{tAtt}}" hint-placeholder-val="{{ false }}">
      <div style="display: flex; flex-wrap: wrap; gap: 20px; align-items: flex-start">
        <section style="flex: 1 1 340px; min-width: 0; ''' + CARD + '''; display: flex; flex-direction: column; gap: 12px">
          <h2 style="''' + H3 + '''">{{t.lastScan}}</h2>
          <div style="display: flex; gap: 14px; align-items: center; padding: 14px; border-radius: 14px; background: #FBEEE3">
            <span style="width: 72px; height: 88px; border-radius: 10px; background: #FFFFFF; color: #8F4510; font-size: 22px; font-weight: 700; display: flex; align-items: center; justify-content: center; flex: none; border: 1px solid #EBC9AE">សុ</span>
            <span style="min-width: 0; display: flex; flex-direction: column; gap: 2px">
              <span style="font-size: 16px; font-weight: 700">{{t.scanName}}</span>
              <span style="font-size: 13px; color: #3B434D">{{t.scanRank}}</span>
              <span style="font-size: 13px; color: #3B434D">{{t.scanRole}}</span>
              <span style="''' + CHIP + '''; background: #FFFFFF; color: #8F4510; align-self: flex-start; margin-top: 4px">{{t.scanTime}}</span>
            </span>
          </div>
          <p style="margin: 0; font-size: 13px; line-height: 1.7; color: #5B6470">{{t.scanNote}}</p>
          <div style="display: flex; gap: 10px; align-items: flex-start; padding: 10px 12px; border-radius: 12px; background: #FDE8E8; color: #7A0E14; font-size: 13px; line-height: 1.7">{{t.dupNote}}</div>
          <button type="button" style="''' + BTN_GHOST + '''">{{t.manual}}</button>
          <button type="button" style="''' + BTN_GHOST + '''">{{t.walkin}}</button>
        </section>
        <section style="flex: 999 1 520px; min-width: 0; ''' + CARD + '''; display: flex; flex-direction: column; gap: 10px">
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); gap: 10px">
            <sc-for list="{{attStats}}" as="r" hint-placeholder-count="4"><div style="padding: 10px 12px; border-radius: 12px; background: {{r.bg}}"><span style="display: block; font-size: 24px; font-weight: 700; color: {{r.fg}}">{{r.n}}</span><span style="font-size: 12.5px; color: #3B434D">{{r.label}}</span></div></sc-for>
          </div>
          <sc-for list="{{att}}" as="p" hint-placeholder-count="7">
            <div style="''' + ROW + '''">
              <span style="''' + AV.replace("%s", "p") + '''">{{p.ini}}</span>
              <span style="flex: 1; min-width: 0"><span style="display: block; font-size: 14px; font-weight: 600">{{p.name}}</span><span style="display: block; font-size: 12.5px; color: #5B6470">{{p.sub}}</span></span>
              <span style="font-size: 13px; color: #3B434D; width: 110px">{{p.how}}</span>
              <span style="font-size: 14px; font-weight: 600; width: 52px">{{p.time}}</span>
              <span style="''' + CHIP + '''; flex: none; width: 90px; justify-content: center; background: {{p.cbg}}; color: {{p.cfg}}">{{p.state}}</span>
            </div>
          </sc-for>
        </section>
      </div>
    </sc-if>

    <sc-if value="{{tMin}}" hint-placeholder-val="{{ false }}">
      <div style="display: flex; flex-direction: column; gap: 16px">
        <ol aria-label="{{t.minFlow}}" style="margin: 0; padding: 0; list-style: none; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px">
          <sc-for list="{{steps}}" as="s" hint-placeholder-count="4"><li style="padding: 10px 12px; border-radius: 12px; background: {{s.bg}}; color: {{s.fg}}; border: 1px solid {{s.line}}; font-size: 13px; line-height: 1.6"><strong style="display: block; font-size: 14px">{{s.n}} {{s.label}}</strong>{{s.who}}</li></sc-for>
        </ol>
        <div style="display: flex; flex-wrap: wrap; gap: 20px; align-items: flex-start">
          <section style="flex: 999 1 560px; min-width: 0; ''' + CARD + '''; display: flex; flex-direction: column; gap: 14px">
            <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 10px">
              <h2 style="''' + H3 + '''; flex: 1">{{t.minutes}}</h2>
              <a href="Docs.dc.html" style="''' + BTN_GHOST + '''; min-height: 40px">{{t.official}}</a>
              <button type="button" style="''' + BTN_GHOST + '''; min-height: 40px">PDF</button>
              <button type="button" style="''' + BTN_GHOST + '''; min-height: 40px">Word</button>
            </div>
            <p style="margin: 0; font-size: 13px; color: #5B6470">{{t.minMeta}}</p>
            <sc-for list="{{minItems}}" as="m" hint-placeholder-count="3">
              <article style="border-top: 1px solid #EEF1F3; padding-top: 12px; display: flex; flex-direction: column; gap: 6px">
                <h3 style="margin: 0; font-size: 15px; font-weight: 700">{{m.h}}</h3>
                <p style="margin: 0; font-size: 14px; line-height: 1.75; color: #3B434D">{{m.body}}</p>
                <p style="margin: 0; padding: 8px 12px; border-radius: 10px; background: #EAF3E5; color: #2F5E1D; font-size: 13.5px; line-height: 1.7"><strong>{{t.decision}}</strong> {{m.dec}}</p>
              </article>
            </sc-for>
            <div style="display: flex; flex-wrap: wrap; gap: 10px; justify-content: flex-end; padding-top: 12px; border-top: 1px solid #E3E7EA">
              <sc-if value="{{canBack}}" hint-placeholder-val="{{ false }}"><button type="button" onClick="{{stepBack}}" style="''' + BTN_GHOST + '''">{{t.prevStep}}</button></sc-if>
              <sc-if value="{{canNext}}" hint-placeholder-val="{{ true }}"><button type="button" onClick="{{stepNext}}" style="''' + BTN_PRIMARY + '''">{{nextLabel}}</button></sc-if>
              <sc-if value="{{locked}}" hint-placeholder-val="{{ false }}"><span style="''' + CHIP + '''; background: #EEF1F3; color: #3B434D; padding: 8px 14px">{{t.lockedNote}}</span></sc-if>
            </div>
          </section>
          <aside style="flex: 1 1 320px; min-width: 0; display: flex; flex-direction: column; gap: 20px">
            <section style="''' + CARD + '''; display: flex; flex-direction: column; gap: 8px">
              <h2 style="''' + H3 + '''">{{t.recipients}}</h2>
              <p style="margin: 0; font-size: 12.5px; line-height: 1.7; color: #5B6470">{{t.recNote}}</p>
              <sc-for list="{{recipients}}" as="r" hint-placeholder-count="6"><label style="display: flex; align-items: center; gap: 10px; min-height: 40px; font-size: 14px; border-top: 1px solid #EEF1F3"><span aria-hidden="true" style="width: 18px; height: 18px; box-sizing: border-box; border-radius: 5px; background: {{r.box}}; border: {{r.line}}; display: flex; align-items: center; justify-content: center; flex: none"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"></path></svg></span><span style="flex: 1">{{r.name}}</span><span style="font-size: 12px; color: #5B6470">{{r.tag}}</span></label></sc-for>
            </section>
            <section style="''' + CARD + '''; display: flex; flex-direction: column; gap: 8px">
              <h2 style="''' + H3 + '''">{{t.versions}}</h2>
              <sc-for list="{{versions}}" as="v" hint-placeholder-count="3"><div style="font-size: 13px; line-height: 1.7; border-top: 1px solid #EEF1F3; padding-top: 6px"><strong>{{v.n}}</strong> · {{v.who}}<br><span style="color: #5B6470">{{v.when}}</span></div></sc-for>
            </section>
          </aside>
        </div>
      </div>
    </sc-if>

    <sc-if value="{{tFiles}}" hint-placeholder-val="{{ false }}">
      <section style="''' + CARD + '''; display: flex; flex-direction: column; gap: 10px">
        <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 10px">
          <h2 style="''' + H3 + '''; flex: 1">{{t.files}}</h2>
          <button type="button" style="''' + BTN_GHOST + '''; min-height: 40px">{{t.addPhotos}}</button>
          <button type="button" style="''' + BTN_PRIMARY + '''; min-height: 40px">{{t.upload}}</button>
        </div>
        <p style="margin: 0; font-size: 13px; color: #5B6470">{{t.filesNote}}</p>
        <sc-for list="{{files}}" as="f" hint-placeholder-count="5">
          <div style="''' + ROW + '''">
            <span style="width: 40px; height: 40px; border-radius: 10px; background: {{f.bg}}; color: {{f.fg}}; font-size: 11px; font-weight: 700; display: flex; align-items: center; justify-content: center; flex: none">{{f.ext}}</span>
            <span style="flex: 1; min-width: 0"><span style="display: block; font-size: 14px; font-weight: 600">{{f.name}}</span><span style="display: block; font-size: 12.5px; color: #5B6470">{{f.meta}}</span></span>
            <sc-if value="{{f.secret}}" hint-placeholder-val="{{ false }}"><span style="''' + CHIP + '''; background: #EEF1F3; color: #3B434D">{{t.viewOnly}}</span></sc-if>
            <span style="font-size: 12.5px; color: #5B6470; width: 70px">{{f.ver}}</span>
            <button type="button" style="''' + BTN_GHOST + '''; min-height: 38px">{{f.action}}</button>
          </div>
        </sc-for>
      </section>
    </sc-if>

    <sc-if value="{{tAct}}" hint-placeholder-val="{{ false }}">
      <section style="''' + CARD + '''; display: flex; flex-direction: column; gap: 10px">
        <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 10px">
          <h2 style="''' + H3 + '''; flex: 1">{{t.actions}}</h2>
          <button type="button" style="''' + BTN_PRIMARY + '''; min-height: 40px">{{t.addAction}}</button>
        </div>
        <p style="margin: 0; font-size: 13px; color: #5B6470">{{t.actNote}}</p>
        <div style="display: grid; grid-template-columns: 1fr 200px 110px 130px; gap: 12px; font-size: 12px; font-weight: 600; color: #5B6470"><span>{{t.cTask}}</span><span>{{t.cOwner}}</span><span>{{t.cDue}}</span><span>{{t.cState}}</span></div>
        <sc-for list="{{acts}}" as="a" hint-placeholder-count="4">
          <div style="display: grid; grid-template-columns: 1fr 200px 110px 130px; gap: 12px; align-items: center; padding: 10px 0; border-top: 1px solid #EEF1F3; font-size: 14px">
            <span style="font-weight: 600; line-height: 1.6">{{a.task}}</span><span style="color: #3B434D">{{a.owner}}</span><span>{{a.due}}</span><span style="''' + CHIP + '''; justify-self: start; background: {{a.bg}}; color: {{a.fg}}">{{a.state}}</span>
          </div>
        </sc-for>
      </section>
    </sc-if>
'''

JS = r'''
    const en = st.lang === 'en';
    const t = en ? {
      back: 'Back', title: 'Weekly leadership meeting', card: 'Share guest card', letter: 'Official letter (PDF + QR)', edit: 'Edit', cancel: 'Cancel meeting',
      replies: 'Replies', details: 'Invitation details', mapNote: 'Map QR is shown because an external guest is invited.', secH: 'Security post informed', resend: 'Send again', changes: 'Changes sent to attendees',
      agenda: 'Agenda', copyPrev: 'Copy from last meeting', addItem: '+ Add item', sendAgenda: 'Send agenda now',
      over: 'The agenda runs 95 minutes but the room is booked for 90. Shorten an item or extend the booking.',
      cStart: 'Start', cTopic: 'Topic', cMin: 'Minutes', cPresenter: 'Presenter', cFiles: 'Files', carry: 'Carried over: unfinished task',
      total: 'Total', totalV: '95 min', booked: 'Booked', bookedV: '90 min (10:30–12:00)',
      lastScan: 'Last scan', scanName: 'Sokha', scanRank: 'Head of Department · Demographic Statistics', scanRole: 'Role: Presenter',
      scanTime: '10:41 · late 11 min', scanNote: 'Only the attendance officer (Rathana) scans, with the NIS mobile app. Scans are saved offline and sync later.',
      dupNote: 'Vichet was already scanned at 10:28. The second scan was not counted.', manual: 'Search and mark by hand (no phone)', walkin: '+ Add a walk-in attendee',
      minFlow: 'Minutes workflow', minutes: 'Minutes', official: 'Official template', decision: 'Decision:',
      minMeta: 'Minute-taker: Chanthy · Opened 10:32 · Closed 12:05 · 15 present, 2 delegates', prevStep: 'Back a step', lockedNote: 'Locked after approval. Changes create a new version.',
      recipients: 'Minutes recipients', recNote: 'Chosen by the chair or by Administration & Finance. For confidential meetings, only the chair chooses. Attendees are ticked already.',
      versions: 'Version history', files: 'Files', addPhotos: '+ Meeting photos', upload: 'Upload file',
      filesNote: 'Max 20 MB. Only the uploader can delete. Files lock when the minutes are approved; a new upload keeps the old version.',
      viewOnly: 'Confidential · view only · watermark', actions: 'Follow-up tasks', addAction: '+ Add task',
      actNote: 'Owners get a Telegram message. Unfinished tasks appear on the next meeting\'s agenda.', cTask: 'Task', cOwner: 'Owner', cDue: 'Due', cState: 'Status'
    } : {
      back: 'ត្រលប់', title: 'ប្រជុំប្រចាំសប្តាហ៍ថ្នាក់ដឹកនាំ', card: 'ចែករំលែកកាតភ្ញៀវ', letter: 'លិខិតផ្លូវការ (PDF + QR)', edit: 'កែប្រែ', cancel: 'បោះបង់កិច្ចប្រជុំ',
      replies: 'ការឆ្លើយតប', details: 'ព័ត៌មានលិខិតអញ្ជើញ', mapNote: 'បង្ហាញ QR ផែនទី ព្រោះមានភ្ញៀវខាងក្រៅ។', secH: 'បានជូនដំណឹងប៉ុស្តិ៍សន្តិសុខ', resend: 'ផ្ញើម្តងទៀត', changes: 'ការផ្លាស់ប្តូរដែលបានជូនដំណឹង',
      agenda: 'របៀបវារៈ', copyPrev: 'ចម្លងពីកិច្ចប្រជុំមុន', addItem: '+ បន្ថែមចំណុច', sendAgenda: 'ផ្ញើរបៀបវារៈឥឡូវ',
      over: 'របៀបវារៈប្រើ ៩៥ នាទី តែបន្ទប់កក់ត្រឹម ៩០ នាទី។ សូមបន្ថយចំណុចណាមួយ ឬពន្យារការកក់។',
      cStart: 'ម៉ោង', cTopic: 'ប្រធានបទ', cMin: 'នាទី', cPresenter: 'អ្នកធ្វើបទបង្ហាញ', cFiles: 'ឯកសារ', carry: 'ពីកិច្ចប្រជុំមុន៖ ការងារមិនទាន់រួច',
      total: 'សរុប', totalV: '៩៥ នាទី', booked: 'បានកក់', bookedV: '៩០ នាទី (10:30–12:00)',
      lastScan: 'ការស្កេនចុងក្រោយ', scanName: 'សុខា', scanRank: 'ប្រធាននាយកដ្ឋាន · ស្ថិតិប្រជាសាស្ត្រ', scanRole: 'តួនាទី៖ អ្នកធ្វើបទបង្ហាញ',
      scanTime: '10:41 · យឺត ១១ នាទី', scanNote: 'មានតែអ្នកចុះវត្តមាន (រតនា) ទេដែលស្កេន ដោយប្រើកម្មវិធីទូរស័ព្ទ NIS។ ដំណើរការបានទោះគ្មានអ៊ីនធឺណិត ហើយធ្វើសមកាលកម្មពេលក្រោយ។',
      dupNote: 'វិចិត្រ បានស្កេនរួចនៅម៉ោង 10:28។ ការស្កេនលើកទីពីរមិនត្រូវបានរាប់ទេ។', manual: 'ស្វែងរក និងចុះវត្តមានដោយដៃ (ភ្លេចទូរស័ព្ទ)', walkin: '+ បន្ថែមអ្នកមកដោយមិនបានអញ្ជើញ',
      minFlow: 'ដំណើរការកំណត់ហេតុ', minutes: 'កំណត់ហេតុ', official: 'គំរូផ្លូវការ', decision: 'សេចក្តីសម្រេច៖',
      minMeta: 'អ្នកកត់ត្រា៖ ចាន់ធី · បើក 10:32 · បិទ 12:05 · វត្តមាន ១៥ នាក់ តំណាង ២ នាក់', prevStep: 'ថយក្រោយមួយជំហាន', lockedNote: 'ចាក់សោក្រោយអនុម័ត។ ការកែប្រែបង្កើតកំណែថ្មី។',
      recipients: 'អ្នកទទួលកំណត់ហេតុ', recNote: 'អធិបតី ឬនាយកដ្ឋានរដ្ឋបាល និងហិរញ្ញវត្ថុ ជាអ្នកជ្រើស។ ប្រជុំសម្ងាត់៖ អធិបតីតែម្នាក់គត់។ អ្នកចូលរួមត្រូវបានធីករួចជាស្រេច។',
      versions: 'ប្រវត្តិកំណែ', files: 'ឯកសារ', addPhotos: '+ រូបថតកិច្ចប្រជុំ', upload: 'ផ្ទុកឯកសារ',
      filesNote: 'មិនលើស ២០ MB។ មានតែអ្នកបញ្ចូលទេដែលអាចលុប។ ឯកសារចាក់សោពេលកំណត់ហេតុអនុម័ត។ ផ្ទុកថ្មីរក្សាកំណែចាស់។',
      viewOnly: 'សម្ងាត់ · មើលបានតែប៉ុណ្ណោះ · Watermark', actions: 'ការងារត្រូវតាមដាន', addAction: '+ បន្ថែមការងារ',
      actNote: 'ម្ចាស់ការងារទទួលសារ Telegram។ ការងារមិនទាន់រួច នឹងបង្ហាញក្នុងរបៀបវារៈកិច្ចប្រជុំបន្ទាប់។', cTask: 'ការងារ', cOwner: 'អ្នកទទួលខុសត្រូវ', cDue: 'កាលកំណត់', cState: 'ស្ថានភាព'
    };
TABS_PLACEHOLDER
    const badges = [
      { label: en ? 'Approved' : 'បានអនុម័ត', bg: '#EAF3E5', fg: '#2F5E1D' }, { label: en ? 'In person · hybrid' : 'ផ្ទាល់ · ចម្រុះ', bg: '#E3F2FA', fg: '#005A8C' }, { label: en ? 'Normal level' : 'កម្រិតធម្មតា', bg: '#F5F7F8', fg: '#4B5563' }
    ];
    const facts = [
      { d: 'M3 5h18v16H3zM3 10h18M8 3v4M16 3v4', v: en ? 'Thu 3 Dec 2026 · 10:30–12:00' : 'ព្រហស្បតិ៍ ៣ ធ្នូ ២០២៦ · 10:30–12:00' },
      { d: 'M4 21h16M6 21V4h12v17M14 12h.01', v: en ? 'Mekong room · Floor 1' : 'បន្ទប់មេគង្គ · ជាន់ ១' },
      { d: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1', v: en ? 'Chair: Director General' : 'អធិបតី៖ នាយកវិទ្យាស្ថាន' },
      { d: 'M14 3H6v18h12V7zM14 3v4h4', v: en ? 'Booked by Dara · on behalf of the Director General' : 'កក់ដោយ ដារ៉ា · ជំនួស នាយកវិទ្យាស្ថាន' }
    ];
    const RS = { yes: ['#EAF3E5', '#2F5E1D', en ? 'Attending' : 'ចូលរួម'], no: ['#FDE8E8', '#A3121A', en ? 'Declined' : 'បដិសេធ'], del: ['#E3F2FA', '#005A8C', en ? 'Delegated' : 'ចាត់តំណាង'], wait: ['#F5F7F8', '#4B5563', en ? 'No reply' : 'មិនទាន់ឆ្លើយ'] };
    const rsvp = [['yes', '១៤'], ['no', '២'], ['del', '២'], ['wait', '៣']].map(([k, n]) => ({ n, bg: RS[k][0], fg: RS[k][1], label: RS[k][2] }));
    const av = ['#EBEBFA', '#14147A'];
    const invitees = [
      { ini: 'វិ', name: en ? 'Vichet' : 'វិចិត្រ', sub: en ? 'Deputy Director General' : 'នាយករង', k: 'yes', note: '' },
      { ini: 'សុ', name: en ? 'Sokha' : 'សុខា', sub: en ? 'Head of Demographic Statistics · presenter' : 'ប្រធាននាយកដ្ឋានស្ថិតិប្រជាសាស្ត្រ · អ្នកធ្វើបទបង្ហាញ', k: 'yes', note: '' },
      { ini: 'ពិ', name: en ? 'Piseth' : 'ពិសិដ្ឋ', sub: en ? 'Head of Economic Statistics' : 'ប្រធាននាយកដ្ឋានស្ថិតិសេដ្ឋកិច្ច', k: 'del', note: en ? 'Sends deputy Malis' : 'ចាត់ អនុប្រធាន ម៉ាលីស ជំនួស' },
      { ini: 'ណា', name: en ? 'Nary' : 'ណារី', sub: en ? 'Head of ICT' : 'ប្រធាននាយកដ្ឋានព័ត៌មានវិទ្យា', k: 'no', note: en ? 'Mission in Siem Reap' : 'បេសកកម្មនៅខេត្តសៀមរាប' },
      { ini: 'AL', name: 'Ms. Anna Lee', sub: en ? 'UNFPA · external guest' : 'UNFPA · ភ្ញៀវខាងក្រៅ', k: 'yes', note: en ? 'Card shared by organizer' : 'អ្នករៀបចំបានចែកកាត' },
      { ini: 'សំ', name: en ? 'Samnang' : 'សំណាង', sub: en ? 'Deputy Head of Office' : 'អនុប្រធានការិយាល័យ', k: 'wait', note: '' }
    ].map(p => ({ ...p, avBg: av[0], avFg: av[1], cbg: RS[p.k][0], cfg: RS[p.k][1], state: RS[p.k][2] }));
    const details = [
      { k: en ? 'Purpose' : 'គោលបំណង', v: en ? 'Weekly progress and decisions' : 'វឌ្ឍនភាពប្រចាំសប្តាហ៍ និងការសម្រេច' },
      { k: en ? 'Dress code' : 'សម្លៀកបំពាក់', v: en ? 'Official uniform' : 'ឯកសណ្ឋានផ្លូវការ' },
      { k: en ? 'Online' : 'អនឡាញ', v: 'Zoom · ID 845 1200 7731 · NIS2026' },
      { k: en ? 'Reply by' : 'ឆ្លើយតបមុន', v: en ? 'Wed 2 Dec 17:00' : 'ពុធ ២ ធ្នូ 17:00' },
      { k: en ? 'Prepare' : 'ការរៀបចំ', v: en ? 'Each department: 5-slide update' : 'នាយកដ្ឋាននីមួយៗ៖ របាយការណ៍ ៥ ស្លាយ' },
      { k: en ? 'Your QR' : 'QR ផ្ទាល់ខ្លួន', v: en ? 'Each invitee gets a personal QR for attendance' : 'អ្នកទទួលម្នាក់ៗមាន QR ផ្ទាល់ខ្លួនសម្រាប់ចុះវត្តមាន' }
    ];
    const changes = [
      { what: en ? 'Time changed 10:00 → 10:30 (re-approved)' : 'ប្តូរម៉ោង 10:00 → 10:30 (អនុម័តឡើងវិញ)', when: en ? '1 Dec 15:20 · sent by Telegram' : '១ ធ្នូ 15:20 · ផ្ញើតាម Telegram' },
      { what: en ? 'Agenda item 4 added' : 'បន្ថែមចំណុចរបៀបវារៈទី ៤', when: en ? '2 Dec 09:05 · sent by Telegram' : '២ ធ្នូ 09:05 · ផ្ញើតាម Telegram' }
    ];
    const qrMap = []; let s = 131;
    for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) {
      const finder = (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13);
      let on; if (finder) { const fx = x > 13 ? x - 14 : x, fy = y > 13 ? y - 14 : y; on = fx === 0 || fx === 6 || fy === 0 || fy === 6 || (fx > 1 && fx < 5 && fy > 1 && fy < 5); }
      else { s = (s * 9301 + 49297) % 233280; on = s / 233280 > 0.52; }
      if (on) qrMap.push({ x: x * 10, y: y * 10 });
    }
    const agenda = [
      { start: '10:30', topic: en ? 'Opening and last week\'s decisions' : 'បើកកិច្ចប្រជុំ និងសេចក្តីសម្រេចសប្តាហ៍មុន', min: '10', who: en ? 'Director General' : 'នាយកវិទ្យាស្ថាន', files: '' },
      { start: '10:40', topic: en ? 'Census mid-year results' : 'លទ្ធផលជំរឿនពាក់កណ្តាលឆ្នាំ', min: '30', who: en ? 'Sokha' : 'សុខា', files: 'PDF · PPT' },
      { start: '11:10', topic: en ? 'CPI method update' : 'កែសម្រួលវិធីសាស្ត្រ CPI', min: '25', who: en ? 'Malis (for Piseth)' : 'ម៉ាលីស (ជំនួស ពិសិដ្ឋ)', files: 'Excel' },
      { start: '11:35', topic: en ? 'Room budget for 2027' : 'ថវិកាបន្ទប់ប្រជុំ ២០២៧', min: '15', who: en ? 'Dara' : 'ដារ៉ា', files: '', carry: true },
      { start: '11:50', topic: en ? 'Other matters and closing' : 'បញ្ហាផ្សេងៗ និងបិទកិច្ចប្រជុំ', min: '15', who: en ? 'Director General' : 'នាយកវិទ្យាស្ថាន', files: '' }
    ].map(a => ({ ...a, carry: !!a.carry }));
    const AS = { on: ['#EAF3E5', '#2F5E1D', en ? 'On time' : 'ទាន់ពេល'], late: ['#FBEEE3', '#8F4510', en ? 'Late' : 'យឺត'], away: ['#F5F7F8', '#4B5563', en ? 'Not yet' : 'មិនទាន់មក'], walk: ['#E3F2FA', '#005A8C', en ? 'Walk-in' : 'មិនបានអញ្ជើញ'] };
    const attStats = [['on', '១២'], ['late', '៣'], ['away', '៤'], ['walk', '១']].map(([k, n]) => ({ n, bg: AS[k][0], fg: AS[k][1], label: AS[k][2] }));
    const att = [
      { ini: 'ឯក', name: en ? 'Director General' : 'នាយកវិទ្យាស្ថាន', sub: en ? 'Chair' : 'អធិបតី', how: 'QR', time: '10:25', k: 'on' },
      { ini: 'វិ', name: en ? 'Vichet' : 'វិចិត្រ', sub: en ? 'Deputy Director General' : 'នាយករង', how: 'QR', time: '10:28', k: 'on' },
      { ini: 'សុ', name: en ? 'Sokha' : 'សុខា', sub: en ? 'Presenter' : 'អ្នកធ្វើបទបង្ហាញ', how: 'QR', time: '10:41', k: 'late' },
      { ini: 'ម៉ា', name: en ? 'Malis (delegate)' : 'ម៉ាលីស (តំណាង)', sub: en ? 'For Piseth' : 'ជំនួស ពិសិដ្ឋ', how: 'QR', time: '10:30', k: 'on' },
      { ini: 'AL', name: 'Ms. Anna Lee', sub: en ? 'Guest · UNFPA' : 'ភ្ញៀវ · UNFPA', how: en ? 'Guest QR' : 'QR ភ្ញៀវ', time: '10:33', k: 'on' },
      { ini: 'សំ', name: en ? 'Samnang' : 'សំណាង', sub: en ? 'Attendee' : 'អ្នកចូលរួម', how: en ? 'By hand' : 'ដោយដៃ', time: '10:44', k: 'late' },
      { ini: 'បូ', name: en ? 'Bopha' : 'បុប្ផា', sub: en ? 'Officer, Planning' : 'មន្ត្រី ផែនការ', how: en ? 'Walk-in' : 'បន្ថែមថ្មី', time: '10:35', k: 'walk' }
    ].map(p => ({ ...p, avBg: av[0], avFg: av[1], cbg: AS[p.k][0], cfg: AS[p.k][1], state: AS[p.k][2] }));
    const ms = st.mstep;
    const stepDefs = en
      ? [['Draft', 'Minute-taker writes'], ['Chair approval', 'Director General'], ['Choose recipients', 'Chair or Admin & Finance'], ['Shared and locked', 'Recipients notified']]
      : [['ព្រាង', 'អ្នកកត់ត្រាសរសេរ'], ['អធិបតីអនុម័ត', 'នាយកវិទ្យាស្ថាន'], ['ជ្រើសអ្នកទទួល', 'អធិបតី ឬ រដ្ឋបាល និងហិរញ្ញវត្ថុ'], ['ចែកចាយ & ចាក់សោ', 'ជូនដំណឹងអ្នកទទួល']];
    const nums = ['១', '២', '៣', '៤'];
    const steps = stepDefs.map(([label, who], i) => ({ n: nums[i] + '.', label, who,
      bg: i < ms ? '#EAF3E5' : i === ms ? '#EBEBFA' : '#FFFFFF', fg: i < ms ? '#2F5E1D' : i === ms ? '#14147A' : '#5B6470', line: i === ms ? '#BFC0EC' : '#E3E7EA' }));
    const nextLabels = en ? ['Send to chair for approval', 'Approve minutes (chair)', 'Share with recipients'] : ['ផ្ញើជូនអធិបតីអនុម័ត', 'អនុម័តកំណត់ហេតុ (អធិបតី)', 'ចែកចាយទៅអ្នកទទួល'];
    const minItems = [
      { h: en ? '1. Census mid-year results' : '១. លទ្ធផលជំរឿនពាក់កណ្តាលឆ្នាំ', body: en ? 'Sokha presented coverage of 96% and two provinces behind schedule. Members asked for a field check in both provinces.' : 'លោក សុខា បានបង្ហាញអត្រាគ្របដណ្តប់ ៩៦% និងខេត្តពីរដែលយឺតពេល។ សមាជិកស្នើឲ្យចុះពិនិត្យនៅខេត្តទាំងពីរ។', dec: en ? 'Field check in both provinces before 20 Dec.' : 'ចុះពិនិត្យនៅខេត្តទាំងពីរ មុនថ្ងៃទី២០ ធ្នូ។' },
      { h: en ? '2. CPI method update' : '២. កែសម្រួលវិធីសាស្ត្រ CPI', body: en ? 'The new basket weights were discussed. The Deputy DG asked for a comparison with the old weights.' : 'បានពិភាក្សាលើទម្ងន់កញ្ចប់ទំនិញថ្មី។ នាយករងស្នើឲ្យធ្វើការប្រៀបធៀបជាមួយទម្ងន់ចាស់។', dec: en ? 'Approve in principle; comparison due 15 Dec.' : 'ឯកភាពជាគោលការណ៍ ការប្រៀបធៀបត្រូវរួចមុន ១៥ ធ្នូ។' },
      { h: en ? '3. Room budget for 2027' : '៣. ថវិកាបន្ទប់ប្រជុំ ២០២៧', body: en ? 'Carried over from last week. Admin & Finance presented the costs for two new screens.' : 'បន្តពីសប្តាហ៍មុន។ នាយកដ្ឋានរដ្ឋបាល និងហិរញ្ញវត្ថុ បានបង្ហាញថ្លៃអេក្រង់ថ្មីពីរ។', dec: en ? 'Approved, purchase in Q1 2027.' : 'អនុម័ត ទិញក្នុងត្រីមាសទី១ ឆ្នាំ២០២៧។' }
    ];
    const recipients = [
      [en ? 'All 15 attendees' : 'អ្នកចូលរួមទាំង ១៥ នាក់', en ? 'pre-ticked' : 'ធីករួច', true], [en ? '2 delegates' : 'តំណាង ២ នាក់', en ? 'pre-ticked' : 'ធីករួច', true],
      [en ? 'Ms. Anna Lee (email)' : 'Ms. Anna Lee (Email)', en ? 'guest' : 'ភ្ញៀវ', false], [en ? 'Heads of all 5 departments' : 'ប្រធាននាយកដ្ឋានទាំង ៥', '', true],
      [en ? 'Chairman of the Board' : 'ប្រធានក្រុមប្រឹក្សាភិបាល', '', false]
    ].map(([name, tag, on]) => ({ name, tag, box: on ? accent : '#FFFFFF', line: on ? '1.5px solid ' + accent : '1.5px solid #8A939E' }));
    const versions = [
      { n: 'v3', who: en ? 'Chanthy · after chair comments' : 'ចាន់ធី · ក្រោយមតិអធិបតី', when: en ? '3 Dec 14:10' : '៣ ធ្នូ 14:10' },
      { n: 'v2', who: en ? 'Chanthy' : 'ចាន់ធី', when: en ? '3 Dec 12:40' : '៣ ធ្នូ 12:40' },
      { n: 'v1', who: en ? 'Chanthy · first draft' : 'ចាន់ធី · ព្រាងដំបូង', when: en ? '3 Dec 12:10' : '៣ ធ្នូ 12:10' }
    ];
    const FT = { PDF: ['#FDE8E8', '#A3121A'], PPT: ['#FBEEE3', '#8F4510'], XLS: ['#EAF3E5', '#2F5E1D'], DOC: ['#E3F2FA', '#005A8C'], JPG: ['#EBEBFA', '#14147A'] };
    const files = [
      { ext: 'PDF', name: en ? 'Census mid-year report.pdf' : 'របាយការណ៍ជំរឿនពាក់កណ្តាលឆ្នាំ.pdf', meta: en ? '4.2 MB · Sokha · 2 Dec' : '4.2 MB · សុខា · ២ ធ្នូ', ver: 'v2', secret: true, action: en ? 'View' : 'មើល' },
      { ext: 'PPT', name: en ? 'Census slides.pptx' : 'ស្លាយជំរឿន.pptx', meta: en ? '11.8 MB · Sokha · 2 Dec' : '11.8 MB · សុខា · ២ ធ្នូ', ver: 'v1', action: en ? 'Download' : 'ទាញយក' },
      { ext: 'XLS', name: 'CPI_weights_2027.xlsx', meta: en ? '1.1 MB · Malis · 3 Dec' : '1.1 MB · ម៉ាលីស · ៣ ធ្នូ', ver: 'v3', action: en ? 'Download' : 'ទាញយក' },
      { ext: 'DOC', name: en ? 'Room budget 2027.docx' : 'ថវិកាបន្ទប់ ២០២៧.docx', meta: en ? '0.4 MB · Dara · 1 Dec' : '0.4 MB · ដារ៉ា · ១ ធ្នូ', ver: 'v1', action: en ? 'Download' : 'ទាញយក' },
      { ext: 'JPG', name: en ? 'Meeting photos (6)' : 'រូបថតកិច្ចប្រជុំ (៦)', meta: en ? '8.6 MB · Rathana · 3 Dec' : '8.6 MB · រតនា · ៣ ធ្នូ', ver: '', action: en ? 'Open' : 'បើក' }
    ].map(f => ({ ...f, secret: !!f.secret, bg: FT[f.ext][0], fg: FT[f.ext][1] }));
    const XS = { open: ['#F5F7F8', '#4B5563', en ? 'Open' : 'កំពុងធ្វើ'], late: ['#FDE8E8', '#A3121A', en ? 'Overdue' : 'ហួសកំណត់'], done: ['#EAF3E5', '#2F5E1D', en ? 'Done' : 'រួចរាល់'] };
    const acts = [
      { task: en ? 'Field check in two provinces' : 'ចុះពិនិត្យនៅខេត្តពីរ', owner: en ? 'Sokha' : 'សុខា', due: en ? '20 Dec' : '២០ ធ្នូ', k: 'open' },
      { task: en ? 'Compare old and new CPI weights' : 'ប្រៀបធៀបទម្ងន់ CPI ចាស់ និងថ្មី', owner: en ? 'Malis' : 'ម៉ាលីស', due: en ? '15 Dec' : '១៥ ធ្នូ', k: 'open' },
      { task: en ? 'Send room budget to the DG' : 'ផ្ញើថវិកាបន្ទប់ជូននាយក', owner: en ? 'Dara' : 'ដារ៉ា', due: en ? '30 Nov' : '៣០ វិច្ឆិកា', k: 'late' },
      { task: en ? 'Share census slides with provinces' : 'ចែកស្លាយជំរឿនទៅខេត្ត', owner: en ? 'Rathana' : 'រតនា', due: en ? '2 Dec' : '២ ធ្នូ', k: 'done' }
    ].map(a => ({ ...a, bg: XS[a.k][0], fg: XS[a.k][1], state: XS[a.k][2] }));
    const secText = st.secAgain ? (en ? 'Guest list sent again just now: Ms. Anna Lee (UNFPA), arriving 10:15, Mekong room.' : 'បានផ្ញើបញ្ជីភ្ញៀវម្តងទៀតឥឡូវនេះ៖ Ms. Anna Lee (UNFPA) មកដល់ 10:15 បន្ទប់មេគង្គ។')
      : (en ? 'Guest list sent by Telegram on 8 Dec, 16:00: Ms. Anna Lee (UNFPA), arriving 10:15, Mekong room.' : 'បានផ្ញើបញ្ជីភ្ញៀវតាម Telegram ៨ ធ្នូ 16:00៖ Ms. Anna Lee (UNFPA) មកដល់ 10:15 បន្ទប់មេគង្គ។');
    const resendSec = () => this.setState({ secAgain: true });
    const vals = { secText, resendSec, t, tabs, badges, facts, rsvp, invitees, details, changes, qrMap, agenda, attStats, att, steps, minItems, recipients, versions, files, acts,
      tInv: st.tab === 'inv', tAg: st.tab === 'ag', tAtt: st.tab === 'att', tMin: st.tab === 'min', tFiles: st.tab === 'files', tAct: st.tab === 'act',
      remind: () => this.setState({ reminded: true }), remindLabel: st.reminded ? (en ? 'Reminder sent to 3' : 'បានរំលឹក ៣ នាក់') : (en ? 'Remind 3 who have not replied' : 'រំលឹក ៣ នាក់ដែលមិនទាន់ឆ្លើយ'),
      canBack: ms > 0 && ms < 3, canNext: ms < 3, locked: ms === 3, nextLabel: nextLabels[Math.min(ms, 2)],
      stepNext: () => this.setState({ mstep: Math.min(3, ms + 1) }), stepBack: () => this.setState({ mstep: Math.max(0, ms - 1) }) };
'''

tj = tabs_js("tab", [("inv", "លិខិតអញ្ជើញ"), ("ag", "របៀបវារៈ"), ("att", "វត្តមាន QR"), ("min", "កំណត់ហេតុ"), ("files", "ឯកសារ"), ("act", "ការងារតាមដាន")])
tj = tj.replace("].map(t =>", "].map(x => (en ? { ...x, label: { inv: 'Invitation', ag: 'Agenda', att: 'QR attendance', min: 'Minutes', files: 'Files', act: 'Follow-up' }[x.id] } : x)).map(t =>")
JS = JS.replace("TABS_PLACEHOLDER", tj)

print(page("Meeting.dc.html", "Web Meeting", MAIN, JS, state="{ tab: 'inv', mstep: 1, reminded: false }", height=1200))
