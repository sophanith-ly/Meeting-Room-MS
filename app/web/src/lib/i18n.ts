import { createI18n } from 'vue-i18n'

const messages = {
  km: {
    app: 'ការប្រជុំ និងការកក់បន្ទប់',
    nav: { home: 'ទំព័រដើម', rooms: 'បន្ទប់', booking: 'កក់បន្ទប់', schedule: 'កាលវិភាគ' },
    login: {
      title: 'ចូលប្រព័ន្ធ',
      phone: 'លេខទូរស័ព្ទ',
      sendCode: 'ផ្ញើលេខកូដតាម Telegram',
      code: 'លេខកូដ ៦ ខ្ទង់',
      verify: 'ចូល',
      hint: 'លើកដំបូង៖ បើក NIS Telegram Bot ហើយចុច «ចែករំលែកលេខទូរស័ព្ទ»។',
    },
    soon: 'កំពុងសាងសង់ — ដំណាក់កាល {m}',
    lang: 'English',
  },
  en: {
    app: 'Meetings and room booking',
    nav: { home: 'Home', rooms: 'Rooms', booking: 'Book a room', schedule: 'Schedule' },
    login: {
      title: 'Sign in',
      phone: 'Phone number',
      sendCode: 'Send code by Telegram',
      code: '6-digit code',
      verify: 'Sign in',
      hint: 'First time: open the NIS Telegram Bot and tap "Share phone number".',
    },
    soon: 'Being built — milestone {m}',
    lang: 'ខ្មែរ',
  },
}

export const i18n = createI18n({
  legacy: false,
  locale: localStorage.getItem('lang') ?? 'km',
  fallbackLocale: 'km',
  messages,
})
