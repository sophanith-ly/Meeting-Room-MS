import { createI18n } from 'vue-i18n'
import { rmEn, rmKm } from './i18n-rooms'
import { usEn, usKm } from './i18n-users'
import { bkEn, bkKm } from './i18n-booking'
import { mtEn, mtKm } from './i18n-meeting'
import { scEn, scKm } from './i18n-schedule'
import { ldEn, ldKm } from './i18n-leaders'
import { riEn, riKm } from './i18n-issues'
import { tkEn, tkKm } from './i18n-tasks'
import { flEn, flKm } from './i18n-files'

// Wording follows the design boards (design/canvas/project/web).
const km = {
  org: 'វិទ្យាស្ថានជាតិស្ថិតិ',
  orgEn: 'National Institute of Statistics',
  system: 'ប្រព័ន្ធគ្រប់គ្រងការប្រជុំ',
  menu: 'ម៉ឺនុយចម្បង',
  menuOpen: 'បើកម៉ឺនុយ',
  menuClose: 'បិទម៉ឺនុយ',
  language: 'ភាសា',
  bigText: 'ពង្រីកអក្សរ',
  offline: 'គ្មានអ៊ីនធឺណិត — បង្ហាញព័ត៌មានដែលបានរក្សាទុកចុងក្រោយ។ ការកក់ ការឆ្លើយ និងការកែប្រែផ្សេងៗ ត្រូវការអ៊ីនធឺណិត។',
  guide: { open: 'សៀវភៅណែនាំអ្នកប្រើ', kmOnly: 'សៀវភៅណែនាំមានជាភាសាខ្មែរ។' },
  fb: {
    btn: 'រាយការណ៍បញ្ហា / ផ្តល់យោបល់', h: 'រាយការណ៍បញ្ហា ឬផ្តល់យោបល់', note: 'សារនេះផ្ញើទៅក្រុម IT ជាមួយឈ្មោះរបស់អ្នក និងទំព័រដែលអ្នកកំពុងមើល។',
    kinds: { problem: 'មានបញ្ហា', idea: 'យោបល់' }, label: 'សរសេរនៅទីនេះ', ph: 'ឧ. ប៊ូតុង «រក្សាទុក» មិនដំណើរការលើទូរស័ព្ទ',
    send: 'ផ្ញើ', cancel: 'បិទ', sent: 'បានផ្ញើ។ អរគុណ! ក្រុម IT នឹងពិនិត្យ។',
    err: { 'text-short': 'សូមសរសេរយ៉ាងតិច ៥ តួអក្សរ។', 'too-many': 'អ្នកបានផ្ញើច្រើនពេក។ សូមរង់ចាំមួយម៉ោង។', generic: 'ផ្ញើមិនបាន។ សូមសាកម្តងទៀត។' },
  },
  signOut: 'ចាកចេញ',
  later: 'ដំ.២',
  nav: {
    dashboard: 'ផ្ទាំងគ្រប់គ្រង', myschedule: 'កាលវិភាគរបស់ខ្ញុំ', booking: 'ប្រតិទិន & កក់បន្ទប់', meeting: 'កិច្ចប្រជុំ',
    cards: 'កាតចូលរួម', scan: 'ស្កេនវត្តមាន', leaders: 'ប្រតិទិនថ្នាក់ដឹកនាំ', docs: 'ឯកសារផ្លូវការ', rooms: 'បន្ទប់ & ការកំណត់', users: 'អ្នកប្រើប្រាស់', services: 'សំណើសេវា', reports: 'របាយការណ៍',
  },
  rank: {
    chair: 'ប្រធានក្រុមប្រឹក្សាភិបាល', dg: 'នាយកវិទ្យាស្ថាន', ddg: 'នាយករងវិទ្យាស្ថាន', head: 'ប្រធាននាយកដ្ឋាន', dhead: 'អនុប្រធាននាយកដ្ឋាន',
    ohead: 'ប្រធានការិយាល័យ', odhead: 'អនុប្រធានការិយាល័យ', staff: 'មន្ត្រី', assistant: 'ជំនួយការ',
  },
  gender: { m: 'ប្រុស', f: 'ស្រី', none: '—', label: 'ភេទ' },
  tab: { home: 'ទំព័រដើម', schedule: 'កាលវិភាគ', book: 'កក់', meetings: 'កិច្ចប្រជុំ', approve: 'អនុម័ត', notices: 'ជូនដំណឹង' },
  install: {
    h: 'ដាក់ «NIS ប្រជុំ» លើអេក្រង់ដើម', why: 'បើកពេញអេក្រង់ដូចកម្មវិធីធម្មតា លឿនជាង ហើយទទួលការជូនដំណឹងលើទូរស័ព្ទបាន។',
    s1: 'ចុចប៊ូតុង Share ក្នុង Safari (iOS 26៖ ចុច «⋯» រួច «Share»)', share: 'Share', s2: 'ជ្រើស «Add to Home Screen» (បើមិនឃើញ ចុច «View More»)', s3: 'ទុក «Open as Web App» ឲ្យបើក ចុច «Add» រួចបើក «NIS ប្រជុំ» ពីអេក្រង់ដើម',
    ok: 'យល់ហើយ', later: 'ពេលក្រោយ', btn: 'ដំឡើង',
  },
  home: {
    meetings: 'កិច្ចប្រជុំរបស់ខ្ញុំ', meetingsNone: 'អ្នកមិនទាន់មានកិច្ចប្រជុំខាងមុខទេ។', all: 'មើលទាំងអស់',
    today: 'ថ្ងៃនេះ', noticesAll: 'មើលការជូនដំណឹងទាំងអស់',
    next: 'កិច្ចប្រជុំបន្ទាប់', open: 'បើក', nowOn: 'កំពុងប្រជុំ', inMin: 'ក្នុង {n} នាទីទៀត', inHr: 'ក្នុង {n} ម៉ោងទៀត',
    later: 'កិច្ចប្រជុំខាងមុខទៀត', quick: 'ប៊ូតុងរហ័ស', q: { book: 'កក់បន្ទប់', log: 'កត់ត្រាកិច្ចប្រជុំ', scan: 'ស្កេនវត្តមាន' },
  },
  settings: {
    h: 'ការកំណត់', show: 'ការបង្ហាញ', dark: 'ពណ៌ផ្ទៃ', light: 'ភ្លឺ', darkOn: 'ងងឹត',
    notices: 'ការជូនដំណឹង', tgNote: 'ផ្ញើសារជូនដំណឹងទៅ Telegram របស់អ្នក។', tgNone: 'Telegram មិនទាន់ភ្ជាប់ទេ។ សូមចូលប្រព័ន្ធម្តងតាម Telegram។',
    session: 'ការចូលប្រព័ន្ធ', all: 'ចាកចេញពីឧបករណ៍ទាំងអស់', allSure: 'ចុចម្តងទៀតដើម្បីបញ្ជាក់',
    allNote: 'ប្រើពេលបាត់ទូរស័ព្ទ ឬបានចូលលើកុំព្យូទ័ររបស់អ្នកដទៃ។ ឧបករណ៍ផ្សេងទៀតនឹងចាកចេញក្នុងរយៈពេលមួយម៉ោង។',
    failed: 'រក្សាទុកមិនបាន។ សូមសាកម្តងទៀត។',
  },
  acct: { h: 'គណនី', settings: 'ការកំណត់', pages: 'ទំព័រទាំងអស់', unread: 'មិនទាន់អាន {n}', allRead: 'អានទាំងអស់', readAll: 'សម្គាល់ថាបានឃើញទាំងអស់', none: 'មិនទាន់មានការជូនដំណឹងទេ។',
    push: {
      h: 'ការជូនដំណឹងលើឧបករណ៍នេះ', on: 'បើក', off: 'បិទ', turnOn: 'បើកការជូនដំណឹង', turnOff: 'បិទលើឧបករណ៍នេះ',
      onNote: 'ឧបករណ៍នេះទទួលការជូនដំណឹងដូចក្នុងប្រព័ន្ធ។', offNote: 'ទទួលការជូនដំណឹងលើទូរស័ព្ទ ឬកុំព្យូទ័រនេះ ទោះមិនបានបើកប្រព័ន្ធក៏ដោយ។',
      'ios-install': 'នៅលើ iPhone៖ ចុច «Share» ក្នុង Safari → «Add to Home Screen» ហើយបើកប្រព័ន្ធពីអេក្រង់ដើម (iOS 16.4 ឡើងទៅ)។',
      denied: 'ការជូនដំណឹងត្រូវបានបិទក្នុងការកំណត់របស់ browser។ សូមបើកវានៅទីនោះ។',
      unsupported: 'Browser នេះមិនគាំទ្រការជូនដំណឹងទេ។ Telegram និងទំព័រ «ជូនដំណឹង» នៅតែដំណើរការ។',
      failed: 'បើកមិនបាន។ សូមសាកម្តងទៀត។',
    },
  },
  soon: 'ទំព័រនេះកំពុងសាងសង់ — ដំណាក់កាល {m}',
  rm: rmKm,
  us: usKm,
  bk: bkKm,
  mt: mtKm,
  sc: scKm,
  ld: ldKm,
  ri: riKm,
  tk: tkKm,
  fl: flKm,
  login: {
    hero: 'កក់បន្ទប់ រៀបចំកិច្ចប្រជុំ និងកត់ត្រាកំណត់ហេតុ នៅកន្លែងតែមួយ',
    heroSub: 'សម្រាប់ថ្នាក់ដឹកនាំ និងមន្ត្រីគ្រប់នាយកដ្ឋាននៃវិទ្យាស្ថានជាតិស្ថិតិ',
    perks: ['មើលបន្ទប់ទំនេរ ហើយកក់បានក្នុងពីរបីនាទី', 'លិខិតអញ្ជើញ របៀបវារៈ និងវត្តមានតាម QR', 'កំណត់ហេតុអនុម័តដោយអធិបតី ចែកចាយដោយសុវត្ថិភាព'],
    title: 'ចូលប្រព័ន្ធ', sub: 'បញ្ចូលលេខទូរស័ព្ទដែលបានចុះក្នុងបញ្ជីបុគ្គលិក',
    phone: 'លេខទូរស័ព្ទ', send: 'ផ្ញើលេខកូដតាម Telegram',
    sendHint: 'លេខកូដ ៦ ខ្ទង់ នឹងផ្ញើទៅ Telegram របស់អ្នក។ មិនចាំបាច់ចាំពាក្យសម្ងាត់ទេ។',
    change: 'ប្តូរលេខទូរស័ព្ទ', codeTitle: 'បញ្ចូលលេខកូដ', codeSub: 'យើងបានផ្ញើលេខកូដ ៦ ខ្ទង់ តាម Telegram ទៅ',
    digit: 'ខ្ទង់ទី {n}', expires: 'លេខកូដផុតកំណត់ក្នុង', expired: 'លេខកូដផុតកំណត់ហើយ', resend: 'ផ្ញើម្តងទៀត',
    remember: 'ចងចាំឧបករណ៍នេះ ៣០ ថ្ងៃ', login: 'ចូលប្រព័ន្ធ',
    firstTitle: 'ប្រើជាលើកដំបូង? ភ្ជាប់ Telegram ជាមុនសិន',
    steps: ['ស្កេន QR ឬបើក Bot របស់ NIS', 'ចុច «ចែករំលែកលេខទូរស័ព្ទ»', 'ប្រព័ន្ធផ្ទៀងផ្ទាត់ជាមួយបញ្ជីបុគ្គលិក រួចអ្នកអាចចូលបាន'],
    botQr: 'QR បើក Telegram Bot',
    help: 'មានបញ្ហា? ទូរស័ព្ទមក Admin ឬចុច «រាយការណ៍បញ្ហា» ក្នុងប្រព័ន្ធ',
    err: {
      'bad-phone': 'លេខទូរស័ព្ទមិនត្រឹមត្រូវ។',
      'not-staff': 'រកមិនឃើញលេខនេះក្នុងបញ្ជីបុគ្គលិក។ សូមទាក់ទង Admin។',
      'telegram-not-linked': 'គណនីមិនទាន់ភ្ជាប់ Telegram។ សូមធ្វើតាមជំហាន «ប្រើជាលើកដំបូង» ខាងក្រោមសិន។',
      'wait-before-resend': 'សូមរង់ចាំ ១ នាទី មុនស្នើលេខកូដម្តងទៀត។',
      'bad-code': 'សូមវាយលេខកូដ ៦ ខ្ទង់។',
      'code-wrong': 'លេខកូដមិនត្រឹមត្រូវ។',
      'code-expired': 'លេខកូដផុតកំណត់។ សូមស្នើថ្មី។',
      'code-locked': 'ព្យាយាមខុសច្រើនដងពេក។ សូមស្នើលេខកូដថ្មី។',
      'code-missing': 'សូមស្នើលេខកូដថ្មី។',
      generic: 'មានបញ្ហា។ សូមព្យាយាមម្តងទៀត។',
    },
  },
}

const en: typeof km = {
  org: 'National Institute of Statistics',
  orgEn: 'National Institute of Statistics',
  system: 'Meeting management system',
  menu: 'Main menu',
  menuOpen: 'Open menu',
  menuClose: 'Close menu',
  language: 'Language',
  bigText: 'Larger text',
  offline: 'No internet — showing what was last saved. Booking, replying and other changes need the internet.',
  guide: { open: 'User guide', kmOnly: 'The user guide is in Khmer.' },
  fb: {
    btn: 'Report a problem / Feedback', h: 'Report a problem or give feedback', note: 'This goes to the IT team with your name and the page you are on.',
    kinds: { problem: 'Problem', idea: 'Idea' }, label: 'Write here', ph: 'e.g. The Save button does not work on my phone',
    send: 'Send', cancel: 'Close', sent: 'Sent. Thank you! The IT team will look at it.',
    err: { 'text-short': 'Please write at least 5 characters.', 'too-many': 'You have sent a lot. Please wait an hour.', generic: 'Could not send. Please try again.' },
  },
  signOut: 'Sign out',
  later: 'Ph.2',
  nav: {
    dashboard: 'Dashboard', myschedule: 'My schedule', booking: 'Book a room', meeting: 'Meetings',
    cards: 'Attendee cards', scan: 'Scan attendance', leaders: "Leaders' calendar", docs: 'Official documents', rooms: 'Rooms & settings', users: 'Users', services: 'Service requests', reports: 'Reports',
  },
  rank: {
    chair: 'Chair of the Board', dg: 'Director of the Institute', ddg: 'Deputy Director of the Institute', head: 'Head of Department', dhead: 'Deputy Head of Department',
    ohead: 'Head of Office', odhead: 'Deputy Head of Office', staff: 'Officer', assistant: 'Assistant',
  },
  gender: { m: 'Male', f: 'Female', none: '—', label: 'Gender' },
  tab: { home: 'Home', schedule: 'Schedule', book: 'Book', meetings: 'Meetings', approve: 'Approve', notices: 'Alerts' },
  install: {
    h: 'Put «NIS ប្រជុំ» on your home screen', why: 'It opens full screen like any app, starts faster and can show notifications on your phone.',
    s1: 'Tap the Share button in Safari (iOS 26: tap «⋯», then «Share»)', share: 'Share', s2: 'Choose «Add to Home Screen» (if hidden, tap «View More»)', s3: 'Keep «Open as Web App» on, tap «Add», then open «NIS ប្រជុំ» from the home screen',
    ok: 'Got it', later: 'Not now', btn: 'Install',
  },
  home: {
    meetings: 'My meetings', meetingsNone: 'You have no meetings coming up.', all: 'See all',
    today: 'Today', noticesAll: 'See all notifications',
    next: 'Next meeting', open: 'Open', nowOn: 'On now', inMin: 'In {n} min', inHr: 'In {n} h',
    later: 'Coming up', quick: 'Quick actions', q: { book: 'Book a room', log: 'Log a meeting', scan: 'Scan attendance' },
  },
  settings: {
    h: 'Settings', show: 'Display', dark: 'Theme', light: 'Light', darkOn: 'Dark',
    notices: 'Notifications', tgNote: 'Notices are also sent to your Telegram.', tgNone: 'Telegram is not linked yet. Sign in once through Telegram.',
    session: 'Signing in', all: 'Sign out of all devices', allSure: 'Tap again to confirm',
    allNote: 'Use this if you lost your phone or signed in on someone else\'s computer. Other devices are signed out within the hour.',
    failed: 'Could not save. Please try again.',
  },
  acct: { h: 'Account', settings: 'Settings', pages: 'All pages', unread: '{n} unread', allRead: 'All read', readAll: 'Mark all as seen', none: 'No notifications yet.',
    push: {
      h: 'Notifications on this device', on: 'On', off: 'Off', turnOn: 'Turn on notifications', turnOff: 'Turn off on this device',
      onNote: 'This device gets the same notices as the app.', offNote: 'Get notices on this phone or computer even when the app is closed.',
      'ios-install': 'On iPhone: tap Share in Safari → Add to Home Screen, then open the app from the home screen (iOS 16.4 or later).',
      denied: 'Notifications are blocked in this browser\'s settings. Please allow them there.',
      unsupported: 'This browser cannot show notifications. Telegram and the Notifications page still work.',
      failed: 'Could not turn on. Please try again.',
    },
  },
  soon: 'This page is being built — milestone {m}',
  rm: rmEn,
  us: usEn,
  bk: bkEn,
  mt: mtEn,
  sc: scEn,
  ld: ldEn,
  ri: riEn,
  tk: tkEn,
  fl: flEn,
  login: {
    hero: 'Book rooms, run meetings and keep minutes in one place',
    heroSub: 'For leaders and officers of every department at the National Institute of Statistics',
    perks: ['See free rooms and book in minutes', 'Invitations, agenda and QR attendance', 'Minutes approved by the chair, shared securely'],
    title: 'Sign in', sub: 'Enter the phone number listed in the staff register',
    phone: 'Phone number', send: 'Send code via Telegram',
    sendHint: 'A 6-digit code will be sent to your Telegram. No password to remember.',
    change: 'Change number', codeTitle: 'Enter the code', codeSub: 'We sent a 6-digit code on Telegram to',
    digit: 'Digit {n}', expires: 'Code expires in', expired: 'The code has expired', resend: 'Resend',
    remember: 'Remember this device for 30 days', login: 'Sign in',
    firstTitle: 'First time? Connect Telegram first',
    steps: ['Scan the QR or open the NIS bot', 'Tap "Share phone number"', 'The bot matches you to the staff list and you can sign in'],
    botQr: 'QR to open the Telegram bot',
    help: 'Need help? Call the Admin or use "Report a problem" inside the system',
    err: {
      'bad-phone': 'This phone number is not valid.',
      'not-staff': 'This number is not in the staff list. Please contact the Admin.',
      'telegram-not-linked': 'Your account is not linked to Telegram yet. Follow the "First time" steps below.',
      'wait-before-resend': 'Please wait 1 minute before asking for a new code.',
      'bad-code': 'Please type the 6-digit code.',
      'code-wrong': 'The code is not correct.',
      'code-expired': 'The code has expired. Please ask for a new one.',
      'code-locked': 'Too many wrong tries. Please ask for a new code.',
      'code-missing': 'Please ask for a new code.',
      generic: 'Something went wrong. Please try again.',
    },
  },
}

/** Rank names in Khmer, for the printed cards (always Khmer). */
export const RANK_KM: Record<string, string> = km.rank

export const i18n = createI18n({
  legacy: false,
  locale: localStorage.getItem('lang') ?? 'km',
  fallbackLocale: 'km',
  messages: { km, en },
})

export function setLang(lang: 'km' | 'en') {
  i18n.global.locale.value = lang
  localStorage.setItem('lang', lang)
  document.documentElement.lang = lang
}
