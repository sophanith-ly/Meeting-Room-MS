// Wording for «ប្រតិទិនថ្នាក់ដឹកនាំ» (issue #10), from design/canvas/build/leaders.py. Avoid "@" in messages (vue-i18n syntax).
export const ldKm = {
  sub: 'មើលថាថ្នាក់ដឹកនាំណារវល់ ឬទំនេរ ក្នុងសប្តាហ៍នេះ ដើម្បីរៀបចំកិច្ចប្រជុំ',
  pdf: 'កម្មវិធីប្រចាំសប្តាហ៍ថ្នាក់ដឹកនាំ (PDF)',
  week: 'សប្តាហ៍ {from} – {to}', prev: 'សប្តាហ៍មុន', next: 'សប្តាហ៍ក្រោយ', thisWeek: 'សប្តាហ៍នេះ',
  free: 'ទំនេរ', busy: 'រវល់', allDay: 'ពេញថ្ងៃ', holiday: 'ថ្ងៃឈប់សម្រាក',
  legend: { IN: 'ក្នុងស្ថាប័ន', EX: 'ខាងក្រៅ / បេសកកម្ម', ON: 'អនឡាញ', PB: 'រវល់ (ឯកជន)', free: 'ទំនេរ' },
  acting: 'ស្តីទី{rank} {from}–{to}',
  none: 'មិនទាន់មានថ្នាក់ដឹកនាំក្នុងបញ្ជីបុគ្គលិកទេ។ Admin នាំចូលពី Excel ក្នុងទំព័រអ្នកប្រើប្រាស់។',
  privPriv: 'អ្នកមានសិទ្ធិ «មើលព័ត៌មានឯកជន»៖ ឃើញប្រធានបទនៃការកត់ត្រាសម្ងាត់។ សិទ្ធិនេះផ្តល់ដោយថ្នាក់ដឹកនាំផ្ទាល់ ឬ Admin។',
  privStaff: 'ការកត់ត្រាសម្ងាត់ បង្ហាញត្រឹម «រវល់»។ អ្នកមានសិទ្ធិ «មើលព័ត៌មានឯកជន» ទើបឃើញប្រធានបទ។',
  common: 'រកពេលទំនេររួម', commonSub: 'ជ្រើសថ្នាក់ដឹកនាំ ដើម្បីមើលពេលដែលគ្រប់គ្នាទំនេរ (08:00–17:00 ថ្ងៃធ្វើការ)',
  pickSome: 'ជ្រើសថ្នាក់ដឹកនាំយ៉ាងតិចម្នាក់។', noFree: 'គ្មានពេលទំនេររួមក្នុងសប្តាហ៍នេះទេ។', bookIt: 'កក់ពេលនេះ',
  print: {
    kingdom: 'ព្រះរាជាណាចក្រកម្ពុជា', motto: 'ជាតិ សាសនា ព្រះមហាក្សត្រ', ministry: 'ក្រសួងផែនការ', nis: 'វិទ្យាស្ថានជាតិស្ថិតិ',
    title: 'កម្មវិធីប្រចាំសប្តាហ៍របស់ថ្នាក់ដឹកនាំ', range: 'ចាប់ពីថ្ងៃទី {from} ដល់ថ្ងៃទី {to}',
    leader: 'ថ្នាក់ដឹកនាំ', printed: 'បោះពុម្ព{when}',
  },
}

export const ldEn: typeof ldKm = {
  sub: 'Who is busy or free this week, so you can plan meetings with leaders',
  pdf: "Weekly leaders' programme (PDF)",
  week: 'Week of {from} – {to}', prev: 'Previous week', next: 'Next week', thisWeek: 'This week',
  free: 'Free', busy: 'Busy', allDay: 'All day', holiday: 'Public holiday',
  legend: { IN: 'In-house', EX: 'External / mission', ON: 'Online', PB: 'Busy (private)', free: 'Free' },
  acting: 'Acting {rank} {from}–{to}',
  none: 'No leaders in the staff list yet. The Admin imports them from Excel on the Users page.',
  privPriv: 'You have "can view private" access: confidential entries show their topic. This access is granted by the leader or by the Admin.',
  privStaff: 'Confidential entries show only "Busy". People with "can view private" access see the topic.',
  common: 'Find a common free time', commonSub: 'Pick leaders to see when all of them are free (08:00–17:00, working days)',
  pickSome: 'Pick at least one leader.', noFree: 'No common free time this week.', bookIt: 'Book this time',
  print: {
    kingdom: 'ព្រះរាជាណាចក្រកម្ពុជា', motto: 'ជាតិ សាសនា ព្រះមហាក្សត្រ', ministry: 'ក្រសួងផែនការ', nis: 'វិទ្យាស្ថានជាតិស្ថិតិ',
    title: 'កម្មវិធីប្រចាំសប្តាហ៍របស់ថ្នាក់ដឹកនាំ', range: 'ចាប់ពីថ្ងៃទី {from} ដល់ថ្ងៃទី {to}',
    leader: 'ថ្នាក់ដឹកនាំ', printed: 'បោះពុម្ព{when}',
  },
}
