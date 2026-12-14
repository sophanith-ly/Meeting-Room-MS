<script setup lang="ts">
// Phone tab «ជូនដំណឹង»: the latest notifications, unread first-class, with "seen" per item or all at once.
import { useI18n } from 'vue-i18n'
import { dayLabel, dayOf, hmOf } from '../lib/booking'
import { num } from '../lib/holidays'
import { markRead, noticeLink, notices, unread, useNoticeText } from '../lib/notices'

const { t, locale } = useI18n()
const text = useNoticeText()
const when = (ms: number) => (ms ? `${dayLabel(dayOf(ms), locale.value, false)} ${hmOf(ms)}` : '')
const readAll = () => unread.value.forEach((x) => markRead(x.id))
</script>

<template>
  <header class="top">
    <div class="grow">
      <h1 class="page-title">{{ t('bk.notices') }}</h1>
      <p class="muted">{{ unread.length ? t('acct.unread', { n: num(unread.length, locale) }) : t('acct.allRead') }}</p>
    </div>
    <button v-if="unread.length" type="button" class="btn btn-ghost" @click="readAll">{{ t('acct.readAll') }}</button>
  </header>
  <section class="card list">
    <p v-if="!notices.length" class="note">{{ t('acct.none') }}</p>
    <div v-for="x in notices" :key="x.id" class="item" :class="{ new: !x.read }">
      <span v-if="!x.read" class="dot" aria-hidden="true" />
      <span class="grow">
        <RouterLink v-if="noticeLink(x)" :to="noticeLink(x)!" class="txt" @click="markRead(x.id)">{{ text(x) }}</RouterLink>
        <span v-else class="txt">{{ text(x) }}</span>
        <span class="sub">{{ when(x.at) }}</span>
      </span>
      <button v-if="!x.read" type="button" class="btn btn-ghost tiny" @click="markRead(x.id)">{{ t('bk.markRead') }}</button>
    </div>
  </section>
</template>

<style scoped>
.top { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 12px; }
.grow { flex: 1; min-width: 0; }
.list { padding-top: 6px; padding-bottom: 6px; }
.item { display: flex; align-items: flex-start; gap: 10px; padding: 14px 0; border-top: 1px solid var(--line-soft); }
.item:first-of-type { border-top: 0; }
.dot { width: 9px; height: 9px; margin-top: 8px; border-radius: 50%; background: var(--accent); flex: none; }
.txt { display: flex; align-items: center; min-height: 44px; font-size: 14.5px; line-height: 1.7; color: var(--ink); }
a.txt { text-decoration: underline; text-decoration-color: var(--line); text-underline-offset: 4px; }
.item:not(.new) .txt { color: var(--ink-2); }
.new .txt { font-weight: 600; }
.sub { display: block; font-size: 12.5px; color: var(--muted); }
.tiny { min-height: 44px; padding: 0 12px; font-size: 13px; }
</style>
