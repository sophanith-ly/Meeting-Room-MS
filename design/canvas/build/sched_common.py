# Shared demo data + logic for "My schedule" and "Log a meeting" (web + mobile).
# The JS expects: st, accent, this, and L(km, en) defined by the caller.

SCHED_JS = r'''
    const TY = { IN: ['#1A1A96', '#EBEBFA', '#14147A', L('ក្នុងស្ថាប័ន', 'In-house')], EX: ['#A65015', '#FBEEE3', '#8F4510', L('ខាងក្រៅ', 'External')],
      ON: ['#0077B6', '#E3F2FA', '#005A8C', L('អនឡាញ', 'Online')], PB: ['#5B6470', '#EEF1F3', '#3B434D', L('រវល់ផ្ទាល់ខ្លួន', 'Personal busy')] };
    const PV = { pub: L('ផ្ទៃក្នុង', 'Internal'), dept: L('នាយកដ្ឋានជ្រើស', 'Chosen departments'), sec: L('សម្ងាត់', 'Confidential') };
    const ST = { yes: [L('ចូលរួម', 'Attend'), '#EAF3E5', '#2F5E1D', '#B9D6AC'], rep: [L('ចាត់តំណាង', 'Delegate'), '#E3F2FA', '#005A8C', '#A9D3EA'],
      no: [L('មិនចូលរួម', 'Decline'), '#FDE8E8', '#A3121A', '#F2C4C6'], pend: [L('រង់ចាំ', 'Pending'), '#F5F7F8', '#4B5563', '#CDD3D8'] };
    const att = st.att, post = st.post;
    const stOf = (id, def) => att[id] || def;
    const free = (id, def) => ['rep', 'no'].includes(stOf(id, def));
    const statusRow = (id, def) => { const cur = stOf(id, def);
      return ['yes', 'rep', 'no', 'pend'].map(k => { const on = cur === k;
        return { label: ST[k][0], aria: on ? 'true' : 'false', bg: on ? ST[k][1] : '#FFFFFF', fg: on ? ST[k][2] : '#4B5563', line: on ? ST[k][3] : '#E3E7EA', weight: on ? 700 : 500,
          pick: () => this.setState({ att: { ...att, [id]: k } }) }; }); };
    const filters = [['all', L('ទាំងអស់', 'All'), '#8A939E'], ['IN', TY.IN[3], TY.IN[0]], ['EX', TY.EX[3], TY.EX[0]], ['ON', TY.ON[3], TY.ON[0]], ['PB', TY.PB[3], TY.PB[0]]].map(([id, label, dot]) => {
      const on = st.filter === id; return { label, dot, aria: on ? 'true' : 'false', bg: on ? '#EBEBFA' : '#FFFFFF', fg: on ? '#14147A' : '#3B434D', line: on ? '#BFC0EC' : '#E3E7EA', pick: () => this.setState({ filter: id }) }; });
    const RG = [['all', L('ទាំងអស់', 'All')], ['today', L('ថ្ងៃនេះ', 'Today')], ['tomorrow', L('ថ្ងៃស្អែក', 'Tomorrow')], ['week', L('សប្តាហ៍នេះ', 'This week')], ['next', L('សប្តាហ៍ក្រោយ', 'Next week')], ['month', L('ខែនេះ', 'This month')]];
    const ranges = RG.map(([id, label]) => { const on = st.range === id;
      return { label, aria: on ? 'true' : 'false', bg: on ? '#14181F' : '#FFFFFF', fg: on ? '#FFFFFF' : '#3B434D', line: on ? '#14181F' : '#E3E7EA', pick: () => this.setState({ range: id }) }; });
    const DAYKEYS = { all: ['today', 'tomorrow', 'next'], month: ['today', 'tomorrow', 'next'], today: ['today'], tomorrow: ['tomorrow'], week: ['today', 'tomorrow'], next: ['next'] }[st.range];
    // clashes: real overlap (red) and same part of day (amber); delegated / declined entries do not count
    const CL = { w: ['wk', 'over'], wk: ['w', 'over'], ws: ['wb', 'same'], wb: ['ws', 'same'] };
    const DEF = { w: 'rep', wk: 'yes', ws: 'yes', wb: 'pend', md: 'yes', un: 'pend', ad: 'yes', mp: 'pend' };
    const raw = [
      { key: 'today', label: L('ថ្ងៃនេះ · ព្រហស្បតិ៍ ៣ ធ្នូ', 'Today · Thursday 3 Dec'), today: true, items: [
        { id: 'w', time: '08:00–11:00', k: 'EX', title: L('សិក្ខាសាលាលទ្ធផលជំរឿនកសិកម្ម', 'Agriculture census results workshop'), place: L('ក្រសួងកសិកម្ម សាលប្រជុំធំ', 'Ministry of Agriculture, main hall'), chair: L('អធិបតី៖ ឯកឧត្តម រដ្ឋមន្ត្រី', 'Chair: H.E. the Minister'), pv: 'pub', by: L('កត់ត្រាដោយ ចាន់ធី', 'Logged by Chanthy'), multi: L('ថ្ងៃទី ២/៣ · ដល់ សុក្រ ៤ ធ្នូ', 'Day 2 of 3 · until Fri 4 Dec'), rep: L('លោក សុខា', 'Mr. Sokha') },
        { id: 'wk', time: '10:30–12:00', k: 'IN', title: L('ប្រជុំប្រចាំសប្តាហ៍ថ្នាក់ដឹកនាំ', 'Weekly leadership meeting'), place: L('បន្ទប់មេគង្គ · អ្នកកត់ត្រា', 'Mekong room · minute-taker'), chair: '', pv: 'pub', by: L('ការកក់របស់ខ្ញុំ', 'My booking') },
        { id: 'ws', time: '14:00–16:00', k: 'EX', title: L('សិក្ខាសាលា ក្រសួងផែនការ', 'Ministry of Planning workshop'), place: L('ក្រសួងផែនការ សាល B', 'Ministry of Planning, hall B'), chair: L('អធិបតី៖ ឯកឧត្តម រដ្ឋលេខាធិការ', 'Chair: H.E. the Secretary of State'), pv: 'pub', by: L('កត់ត្រាដោយ ចាន់ធី · កែ 11:20', 'Logged by Chanthy · edited 11:20'), todo: true },
        { id: 'wb', time: '16:30–17:15', k: 'ON', title: L('ប្រជុំអនឡាញជាមួយធនាគារពិភពលោក', 'Call with the World Bank team'), place: 'Zoom', chair: '', pv: 'sec', by: L('កត់ត្រាផ្ទាល់ខ្លួន', 'Personal entry') } ] },
      { key: 'tomorrow', label: L('សុក្រ ៤ ធ្នូ', 'Friday 4 Dec'), items: [
        { id: 'md', time: '08:00–09:00', k: 'PB', title: L('ណាត់ជួបពេទ្យ', 'Medical appointment'), place: L('អ្នកដទៃឃើញត្រឹម «រវល់»', 'Shown to others as Busy'), chair: '', pv: 'sec', by: L('កត់ត្រាផ្ទាល់ខ្លួន', 'Personal entry') },
        { id: 'un', time: '09:00–11:00', k: 'IN', title: L('កិច្ចប្រជុំនាយករងជាមួយ UNFPA', 'Deputy DG meeting with UNFPA'), place: L('បន្ទប់មេគង្គ · រង់ចាំអនុម័ត', 'Mekong room · waiting for approval'), chair: '', pv: 'pub', by: L('ការអញ្ជើញ', 'Invitation') } ] },
      { key: 'next', label: L('ច័ន្ទ ៧ ធ្នូ', 'Monday 7 Dec'), items: [
        { id: 'ad', time: '08:30–10:00', k: 'IN', title: L('ប្រជុំក្រុមរដ្ឋបាល', 'Administration team meeting'), place: L('បន្ទប់តាព្រហ្ម', 'Ta Prohm room'), chair: '', pv: 'dept', by: L('ការកក់របស់ខ្ញុំ', 'My booking') },
        { id: 'mp', time: '13:30–15:00', k: 'EX', title: L('ជួបពិភាក្សាជាមួយដៃគូអភិវឌ្ឍន៍', 'Meeting with development partners'), place: L('ទីស្តីការគណៈរដ្ឋមន្ត្រី', 'Office of the Council of Ministers'), chair: '', pv: 'pub', by: L('កត់ត្រាដោយ ចាន់ធី', 'Logged by Chanthy') } ] }
    ];
    const mkItem = (e, dayLabel) => { const cur = stOf(e.id, DEF[e.id]); const c = CL[e.id];
      const hit = c && !free(e.id, DEF[e.id]) && !free(c[0], DEF[c[0]]) && !post[c[0]] ? c[1] : '';
      return { ...e, c: TY[e.k][0], soft: TY[e.k][1], ink: TY[e.k][2], type: TY[e.k][3], privacy: PV[e.pv], todo: !!e.todo,
        hasMulti: !!e.multi, multi: e.multi || '', hasChair: !!e.chair,
        hasTag: !!hit, tag: hit === 'over' ? L('ជាន់ម៉ោង', 'Time clash') : L('ពេលរសៀលដដែល', 'Same afternoon'), tagBg: hit === 'over' ? '#FDE8E8' : '#FFF4D6', tagFg: hit === 'over' ? '#A3121A' : '#7A5300',
        status: statusRow(e.id, DEF[e.id]), isRep: cur === 'rep', repLine: L('តំណាង៖ ', 'Delegate: ') + (e.rep || L('សូមបញ្ចូលឈ្មោះ', 'enter a name')),
        postpone: () => this.setState({ post: { ...post, [e.id]: dayLabel + ' ' + e.time } }),
        copy: () => this.setState({ view: 'form', copied: e.title }) }; };
    const days = raw.filter(d => DAYKEYS.includes(d.key)).map(d => ({ label: d.label, color: d.today ? accent : '#5B6470',
      items: d.items.filter(e => !post[e.id] && (st.filter === 'all' || st.filter === e.k)).map(e => mkItem(e, d.label)) })).filter(d => d.items.length);
    const allItems = raw.flatMap(d => d.items);
    const postponed = [
      ...(st.resumed ? [] : [{ id: 'pp', title: L('ប្រជុំពិនិត្យថវិកាត្រីមាសទី៤', 'Q4 budget review'), orig: L('អង្គារ ៨ ធ្នូ 09:00', 'Tue 8 Dec 09:00') }]),
      ...Object.keys(post).filter(id => post[id]).map(id => ({ id, title: allItems.find(e => e.id === id).title, orig: post[id] }))
    ].map(p => ({ ...p, origLine: L('ថ្ងៃដើម៖ ', 'Original date: ') + p.orig + L(' · មិនទាន់កំណត់ថ្ងៃថ្មី', ' · new date not set'),
      resume: () => p.id === 'pp' ? this.setState({ resumed: true }) : this.setState({ post: { ...post, [p.id]: '' } }) }));
    const showHoliday = st.range === 'all';
    // history
    const HDEF = { h1: 'yes', h2: 'rep', h3: 'no', h4: 'pend', h5: 'pend' };
    const past = [
      { id: 'h1', when: L('ពុធ ២ ធ្នូ 09:00', 'Wed 2 Dec 09:00'), k: 'IN', title: L('ពិនិត្យប្រព័ន្ធព័ត៌មានវិទ្យា', 'ICT system review'), rep: '' },
      { id: 'h2', when: L('អង្គារ ១ ធ្នូ 14:00', 'Tue 1 Dec 14:00'), k: 'EX', title: L('ប្រជុំគណៈកម្មការរៀបចំទិវាស្ថិតិ', 'Statistics Day committee'), rep: L('លោកស្រី ម៉ាលីស', 'Ms. Malis') },
      { id: 'h3', when: L('ច័ន្ទ ៣០ វិច្ឆិកា 08:30', 'Mon 30 Nov 08:30'), k: 'EX', title: L('ពិធីបើកវគ្គបណ្តុះបណ្តាល ASEAN', 'ASEAN training opening'), rep: '' },
      { id: 'h4', when: L('សុក្រ ២៧ វិច្ឆិកា 15:00', 'Fri 27 Nov 15:00'), k: 'ON', title: L('ប្រជុំអនឡាញ UNICEF', 'UNICEF online meeting'), rep: '' },
      { id: 'h5', when: L('ព្រហស្បតិ៍ ២៦ វិច្ឆិកា 10:00', 'Thu 26 Nov 10:00'), k: 'IN', title: L('ប្រជុំប្រចាំសប្តាហ៍ថ្នាក់ដឹកនាំ', 'Weekly leadership meeting'), rep: '' }
    ];
    const pendN = past.filter(p => stOf(p.id, HDEF[p.id]) === 'pend').length;
    const hfilters = [['all', L('ទាំងអស់', 'All')], ['yes', ST.yes[0]], ['rep', ST.rep[0]], ['no', ST.no[0]], ['pend', ST.pend[0]]].map(([id, label]) => { const on = st.hf === id;
      const n = id === 'all' ? past.length : past.filter(p => stOf(p.id, HDEF[p.id]) === id).length;
      return { label: label + ' ' + n, aria: on ? 'true' : 'false', bg: on ? '#14181F' : '#FFFFFF', fg: on ? '#FFFFFF' : '#3B434D', line: on ? '#14181F' : '#E3E7EA', pick: () => this.setState({ hf: id }) }; });
    const history = past.filter(p => st.hf === 'all' || stOf(p.id, HDEF[p.id]) === st.hf).map(p => { const s = stOf(p.id, HDEF[p.id]);
      return { ...p, c: TY[p.k][0], sLabel: ST[s][0] + (s === 'rep' && p.rep ? ' · ' + p.rep : ''), sBg: ST[s][1], sFg: ST[s][2], status: statusRow(p.id, HDEF[p.id]), isPend: s === 'pend' }; });
    const pendNote = pendN ? L('មានកម្មវិធីកន្លងផុត ' + pendN + ' មិនទាន់កំណត់ស្ថានភាព។ ចុច «រង់ចាំ» ដើម្បីរក។', pendN + ' past entries have no attendance status yet. Choose Pending to find them.') : '';
    // trash (soft delete, 30 days)
    const rs = st.restored;
    const trash = [
      { id: 't1', title: L('ជួបពិភាក្សាជាមួយ JICA', 'Meeting with JICA'), by: L('លុបដោយ ចាន់ធី · ១ ធ្នូ', 'Deleted by Chanthy · 1 Dec'), left: L('លុបជាស្ថាពរក្រោយ ២៨ ថ្ងៃ', 'Removed for good in 28 days') },
      { id: 't2', title: L('ប្រជុំត្រៀមទិវាស្ថិតិ (ស្ទួន)', 'Statistics Day prep (duplicate)'), by: L('លុបដោយ អ្នក · ២៨ វិច្ឆិកា', 'Deleted by you · 28 Nov'), left: L('លុបជាស្ថាពរក្រោយ ២៥ ថ្ងៃ', 'Removed for good in 25 days') }
    ].map(x => ({ ...x, done: !!rs[x.id], notDone: !rs[x.id], restore: () => this.setState({ restored: { ...rs, [x.id]: true } }) }));
    const isUp = st.view2 === 'up', isHist = st.view2 === 'hist', isTrash = st.view2 === 'trash';
'''

FORM_JS = r'''
    const scanned = !!st.scanned;
    const fb = scanned ? '#FFF6D6' : '#FFFFFF';
    const scan = () => this.setState({ scanned: !scanned, attach: false });
    const attachBox = st.attach ? '#3E7B27' : '#FFFFFF', attachLine = st.attach ? '1.5px solid #3E7B27' : '1.5px solid #8A939E';
    const toggleAttach = () => this.setState({ attach: !st.attach });
    const copiedNote = st.copied ? L('បានចម្លងពី «' + st.copied + '»។ សូមជ្រើសថ្ងៃថ្មី។', 'Copied from "' + st.copied + '". Choose the new date.') : '';
    const dayGroups = [
      { label: L('ពេលព្រឹក', 'Morning'), items: [{ time: '08:30–10:00', title: L('ប្រជុំក្រុមរដ្ឋបាល', 'Administration team meeting'), tag: '' }] },
      { label: L('ពេលរសៀល', 'Afternoon'), items: [
        { time: '13:30–15:00', title: L('ជួបពិភាក្សាជាមួយដៃគូអភិវឌ្ឍន៍', 'Meeting with development partners'), tag: 'over' },
        { time: '16:30', title: L('ពិធីចុះហត្ថលេខា MoU', 'MoU signing'), tag: 'same' } ] }
    ].map(g => ({ ...g, items: g.items.map(x => ({ ...x, hasTag: !!x.tag, tagLabel: x.tag === 'over' ? L('ជាន់ម៉ោង', 'Time clash') : L('ពេលរសៀលដដែល', 'Same afternoon'),
      tagBg: x.tag === 'over' ? '#FDE8E8' : '#FFF4D6', tagFg: x.tag === 'over' ? '#A3121A' : '#7A5300', ink: x.tag === 'over' ? '#A3121A' : '#14181F' })) }));
    const warned = !!st.warned;
    const clashLine = warned ? '#C8161E' : '#E3E7EA';
    const saveLabel = warned ? L('រក្សាទុក ទោះម៉ោងជាន់គ្នា', 'Save despite the clash') : L('រក្សាទុក', 'Save');
    const saveBg = warned ? '#C8161E' : accent;
    const save = () => this.setState({ warned: true });
    const sug = (arr) => arr.map(v => ({ v }));
    const placeSug = sug([L('ក្រសួងផែនការ សាល B', 'Ministry of Planning, hall B'), L('ទីស្តីការគណៈរដ្ឋមន្ត្រី', 'Office of the Council of Ministers'), L('វិទ្យាស្ថានជាតិស្ថិតិ សាលធំ', 'NIS main hall')]);
    const chairSug = sug([L('ឯកឧត្តម រដ្ឋមន្ត្រី', 'H.E. the Minister'), L('ឯកឧត្តម រដ្ឋលេខាធិការ', 'H.E. the Secretary of State')]);
    const rm = st.rem;
    const reminders = [['6', L('០៦:០០ ថ្ងៃកម្មវិធី', '06:00 on the day')], ['60', L('មុន ១ ម៉ោង', '1 hour before')], ['30', L('មុន ៣០ នាទី', '30 min before')], ['1440', L('មុន ១ ថ្ងៃ', '1 day before')]].map(([id, label]) => {
      const on = !!rm[id]; return { label, aria: on ? 'true' : 'false', bg: on ? '#EBEBFA' : '#FFFFFF', fg: on ? '#14147A' : '#3B434D', line: on ? '#BFC0EC' : '#E3E7EA', toggle: () => this.setState({ rem: { ...rm, [id]: !on } }) }; });
    const tgNote = L('សារ ១៨:០០ «កម្មវិធីថ្ងៃស្អែក» ផ្ញើជារៀងរាល់ថ្ងៃ។ ពេលប្តូរថ្ងៃ ម៉ោង ទីកន្លែង លុប លើកពេល ឬចាត់តំណាង អ្នកពាក់ព័ន្ធទទួលដំណឹងភ្លាម។ សារ Bot មិនអាច forward បានទេ។',
      'A 18:00 "Tomorrow" summary is sent every day. When the date, time or place changes, or the entry is deleted, postponed or delegated, the people involved are told at once. Bot messages cannot be forwarded.');
    const scanLabel = scanned ? L('បានអានលិខិត · ស្កេនម្តងទៀត', 'Letter read · scan again') : L('ស្កេនលិខិតអញ្ជើញ (បំពេញស្វ័យប្រវត្តិ)', 'Scan the invitation letter (auto-fill)');
    const RK = [['ddg', L('អគ្គនាយករងទាំងអស់', 'All Deputy DGs')], ['head', L('ប្រធាននាយកដ្ឋាន', 'Heads of department')], ['dhead', L('អនុប្រធាននាយកដ្ឋាន', 'Deputy heads')], ['staff', L('មន្ត្រីផ្សេងទៀត', 'Other staff')]];
    const rkSel = st.ranks || {};
    const ranks = RK.map(([id, label]) => { const v = !!rkSel[id];
      return { label, aria: v ? 'true' : 'false', bg: v ? '#EBEBFA' : '#FFFFFF', fg: v ? '#14147A' : '#3B434D', line: v ? '#BFC0EC' : '#E3E7EA', toggle: () => this.setState({ ranks: { ...rkSel, [id]: !v } }) }; });
    const leadersOnly = () => this.setState({ ranks: { ddg: true, head: true, dhead: true, staff: false } });
    const ddgOnly = () => this.setState({ ranks: { ddg: true, head: false, dhead: false, staff: false } });
    const kmn = (n) => L(String(n).replace(/\d/g, d => '០១២៣៤៥៦៧៨៩'[d]), String(n));
    const nDept = Object.values(st.depts || {}).filter(Boolean).length;
    const inDept = st.priv === 'dept';
    const who = [L('អគ្គនាយក', 'the DG')];
    if (rkSel.ddg) who.push(L('អគ្គនាយករងទាំងអស់', 'all Deputy DGs')); else if (inDept) who.push(L('អគ្គនាយករងដែលគ្រប់គ្រងនាយកដ្ឋានទាំងនោះ', 'the Deputy DGs over those departments'));
    const lower = RK.slice(1).filter(([id]) => rkSel[id]).map(([, l]) => l);
    if (lower.length) who.push(lower.join(L(' ', ', ')) + (inDept ? L(' ក្នុងនាយកដ្ឋាន ' + kmn(nDept) + ' ដែលជ្រើស', ' in the ' + nDept + ' chosen departments') : L(' ទាំងអស់ក្នុង NIS', ' across NIS')));
    const whoSees = L('អ្នកមើលឃើញលម្អិត៖ ', 'Who sees the details: ') + who.join(L(' · ', ' · ')) + (rkSel.staff && !inDept ? L('។', '.') : L('។ អ្នកផ្សេងឃើញត្រឹម «រវល់»។', '. Everyone else sees only "Busy".'));
    const rankVals = { ranks, leadersOnly, ddgOnly, whoSees, showRanks: st.priv !== 'sec',
      rankH: L('តួនាទីដែលមើលឃើញ', 'Ranks that can see'), leadersLbl: L('ថ្នាក់ដឹកនាំប៉ុណ្ណោះ', 'Leaders only'), ddgLbl: L('អគ្គនាយករងប៉ុណ្ណោះ', 'Deputy DGs only') };
'''

FORM_VALS = "...rankVals, scanned, fb, scan, attachBox, attachLine, toggleAttach, copiedNote, hasCopied: !!st.copied, dayGroups, clashLine, warned, saveLabel, saveBg, save, placeSug, chairSug, reminders, tgNote, scanLabel"
SCHED_VALS = "filters, ranges, days, postponed, hasPost: postponed.length > 0, showHoliday, hfilters, history, pendNote, hasPend: pendN > 0, trash, isUp, isHist, isTrash"
SCHED_STATE = "filter: 'all', range: 'all', view2: 'up', hf: 'all', att: {}, post: {}, resumed: false, restored: {}"
FORM_STATE = "ranks: { ddg: true, head: true, dhead: true, staff: true }, scanned: true, attach: false, warned: false, copied: '', rem: { '6': true, '60': true }"
