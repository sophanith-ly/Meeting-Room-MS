// Wording for follow-up tasks (issue #8), from design/canvas/build/meeting.py ("acts") and dashboard.py. Avoid "@" in messages (vue-i18n syntax).
export const tkKm = {
  h: 'ការងារត្រូវតាមដាន', mineH: 'ការងារតាមដានរបស់ខ្ញុំ', add: '+ បន្ថែមការងារ', addMine: '+ ការងារផ្ទាល់ខ្លួន',
  note: 'អ្នកទទួលខុសត្រូវទទួលការជូនដំណឹង។ ការងារមិនទាន់រួច ចូលរបៀបវារៈប្រជុំលើកក្រោយរបស់អ្នករៀបចំដដែល។',
  cTask: 'ការងារ', cOwner: 'អ្នកទទួលខុសត្រូវ', cDue: 'ថ្ងៃផុតកំណត់', cState: 'ស្ថានភាព',
  state: { open: 'កំពុងធ្វើ', today: 'ថ្ងៃនេះ', late: 'ហួសកំណត់', done: 'រួចរាល់' },
  from: 'ពី៖ {title}', fromSecret: 'ពី៖ កិច្ចប្រជុំសម្ងាត់', personal: 'ការងារផ្ទាល់ខ្លួន', by: 'ដាក់ដោយ {name}',
  none: 'មិនទាន់មានការងារតាមដានទេ។', mineNone: 'អ្នកមិនមានការងារត្រូវធ្វើទេ។', mineOnly: 'អ្នកឃើញតែការងារដែលជារបស់អ្នក។',
  showDone: 'បង្ហាញដែលរួចរាល់', markDone: 'គូសថារួចរាល់', reopen: 'បើកវិញ', edit: 'កែ', del: 'លុប', delYes: 'ពិតជាលុប?',
  form: { title: 'ការងារ', owner: 'អ្នកទទួលខុសត្រូវ', pick: 'ជ្រើសអ្នកទទួលខុសត្រូវ', due: 'ថ្ងៃផុតកំណត់', save: 'រក្សាទុក', cancel: 'បោះបង់', saving: 'កំពុងរក្សាទុក…' },
  saved: 'បានរក្សាទុក «{title}»', deleted: 'បានលុប «{title}»',
  carryH: 'ការងារមិនទាន់រួច ពីប្រជុំមុន', carryNote: 'ពេលផ្ញើរបៀបវារៈ ចំណុច «ពិនិត្យការងារតាមដានពីប្រជុំមុន» នឹងបន្ថែមនៅខាងលើដោយស្វ័យប្រវត្តិ។ ការងារពីកិច្ចប្រជុំសម្ងាត់មិនចូលទេ។',
  err: {
    'title-missing': 'សូមបំពេញការងារ', 'due-bad': 'សូមជ្រើសថ្ងៃផុតកំណត់', 'owner-missing': 'សូមជ្រើសអ្នកទទួលខុសត្រូវ',
    'not-organiser': 'មានតែអ្នករៀបចំប្រជុំទេ ដែលអាចចាត់ការងារបាន', 'not-yours': 'អ្នកមិនអាចកែការងារនេះបានទេ', 'task-missing': 'រកការងារនេះមិនឃើញ',
    'person-unknown': 'រកមិនឃើញអ្នកនេះក្នុងបញ្ជីបុគ្គលិក', generic: 'មានបញ្ហា។ សូមព្យាយាមម្តងទៀត។',
  },
}

export const tkEn: typeof tkKm = {
  h: 'Follow-up tasks', mineH: 'My follow-up tasks', add: '+ Add task', addMine: '+ Personal task',
  note: "Owners are notified. Unfinished tasks go on the agenda of the same organiser's next meeting.",
  cTask: 'Task', cOwner: 'Owner', cDue: 'Due', cState: 'Status',
  state: { open: 'Open', today: 'Today', late: 'Overdue', done: 'Done' },
  from: 'From: {title}', fromSecret: 'From: a confidential meeting', personal: 'Personal task', by: 'Assigned by {name}',
  none: 'No follow-up tasks yet.', mineNone: 'Nothing to do.', mineOnly: 'You see only the tasks that are yours.',
  showDone: 'Show done', markDone: 'Mark done', reopen: 'Reopen', edit: 'Edit', del: 'Delete', delYes: 'Really delete?',
  form: { title: 'Task', owner: 'Owner', pick: 'Choose an owner', due: 'Due', save: 'Save', cancel: 'Cancel', saving: 'Saving…' },
  saved: 'Saved "{title}"', deleted: 'Deleted "{title}"',
  carryH: 'Unfinished tasks from earlier meetings', carryNote: 'When you send the agenda, a "review of follow-up tasks" item is added on top automatically. Tasks from confidential meetings are left out.',
  err: {
    'title-missing': 'Please enter the task', 'due-bad': 'Please choose a due date', 'owner-missing': 'Please choose an owner',
    'not-organiser': 'Only the meeting organisers can assign tasks', 'not-yours': 'You cannot change this task', 'task-missing': 'This task was not found',
    'person-unknown': 'This person is not in the staff list', generic: 'Something went wrong. Please try again.',
  },
}
