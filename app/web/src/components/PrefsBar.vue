<script setup lang="ts">
// Language and larger text, for pages outside the main layout (sign-in, guest card, letter check).
import { useI18n } from 'vue-i18n'
import { setLang } from '../lib/i18n'
import { big, toggleBig } from '../lib/prefs'

const { t, locale } = useI18n()
</script>

<template>
  <div class="prefs">
    <div role="group" :aria-label="t('language')" class="seg">
      <button type="button" :class="{ on: locale === 'km' }" :aria-pressed="locale === 'km'" @click="setLang('km')">ខ្មែរ</button>
      <button type="button" :class="{ on: locale === 'en' }" :aria-pressed="locale === 'en'" @click="setLang('en')">EN</button>
    </div>
    <button type="button" class="big" :class="{ on: big }" :aria-pressed="big" :aria-label="t('bigText')" @click="toggleBig">A+</button>
  </div>
</template>

<style scoped>
.prefs { display: flex; align-items: center; gap: 8px; flex: none; }
.seg { display: flex; gap: 2px; padding: 3px; background: #F5F7F8; border-radius: 10px; }
.seg button { min-height: 44px; min-width: 44px; padding: 0 10px; border: 0; border-radius: 8px; background: transparent; font-size: 13px; font-weight: 600; color: var(--ink); }
.seg button.on { background: #FFFFFF; box-shadow: 0 1px 2px rgba(20, 24, 31, 0.08); }
.big { min-height: 44px; min-width: 44px; padding: 0 12px; border: 1px solid var(--line); border-radius: 10px; background: #FFFFFF; font-size: 14px; font-weight: 700; color: var(--ink); }
.big.on { background: var(--accent-soft); }
</style>
