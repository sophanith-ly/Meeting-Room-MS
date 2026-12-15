<script setup lang="ts">
// «Waiting for approval»: on the home page of leaders and Admin, and on the «Approve» page.
import { doc, getDoc } from 'firebase/firestore'
import { reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { approvals, H, now, settings } from '../lib/approvals'
import { call, dayLabel, dayOf, hmOf, timeRange, today, type Booking, type CallError } from '../lib/booking'
import { db } from '../lib/firebase'
import { num } from '../lib/holidays'

// On the home page the card is left out while nothing waits (UX review point 5).
defineProps<{ hideEmpty?: boolean }>()
const { t, te, locale } = useI18n()
const n = (v: number) => num(v, locale.value)
const rankName = (r: string) => (te('rank.' + r) ? t('rank.' + r) : r)

// Who holds the slots a take-over asks for.
const held = reactive<Record<string, string>>({})
watch(approvals, (list) => {
  for (const { b } of list) {
    if (b.status !== 'take-pending' || b.id in held) continue
    held[b.id] = '—'
    Promise.all((b.takeFrom ?? []).map((id) => getDoc(doc(db, 'bookings', id)).catch(() => null)))
      .then((docs) => (held[b.id] = docs.filter((d) => d?.exists()).map((d) => `${d!.get('forName')} (${rankName(String(d!.get('forRank')))})`).join(', ') || '—'))
      .catch(() => undefined)
  }
}, { immediate: true })

function chips(a: (typeof approvals.value)[number]) {
  const out: { cls: string; text: string }[] = []
  const start = a.b.slots[0].start
  if (a.b.status === 'take-pending') out.push({ cls: 'take', text: t('bk.chip.take') })
  if (a.urgent) out.push({ cls: 'urgent', text: t('bk.chip.urgent', { h: n(Math.max(0, Math.round((start - now.value) / H))) }) })
  else if (a.late) out.push({ cls: 'late', text: t('bk.chip.late', { h: n(Math.floor(a.age / H)) }) })
  if (a.b.secret) out.push({ cls: 'secret', text: t('bk.chip.secret') })
  if (a.own) out.push({ cls: 'own', text: t('bk.chip.own') })
  if (!out.length) out.push({ cls: 'new', text: t('bk.chip.new') })
  return out
}
const meta = (b: Booking) => {
  const s = b.slots[0]
  const when = dayOf(s.start) === today() ? hmOf(s.start) + '–' + hmOf(s.end) : `${dayLabel(dayOf(s.start), locale.value, false)} ${timeRange(s)}`
  const extra = b.days > 1 ? ` (${n(b.days)} ${locale.value === 'en' ? 'days' : 'ថ្ងៃ'})` : ''
  const sv = b.services?.length ? ' · ' + b.services.map((x) => t('bk.services.' + x)).join(', ') : ''
  return `${b.roomName ?? t('bk.formats.' + b.format)} · ${when}${extra} · ${t('bk.nPeople', { n: n(b.headcount) })}${sv}`
}
const who = (b: Booking) => (b.onBehalfOf ? t('bk.bookedFor', { name: b.bookedByName, who: `${b.forName} (${rankName(b.forRank)})` }) : t('bk.bookedBy', { name: `${b.bookedByName} (${rankName(b.forRank)})` }))
const titleOf = (b: Booking) => (b.secret ? t('bk.secretMeeting') : b.title ?? '')

const busy = ref('')
const err = ref('')
const rejecting = ref('')
const why = ref('')
async function decide(b: Booking, approve: boolean) {
  if (!approve && rejecting.value !== b.id) {
    rejecting.value = b.id
    why.value = ''
    return
  }
  busy.value = b.id
  err.value = ''
  try {
    await call(b.status === 'take-pending' ? 'decideTake' : 'decideBooking', { id: b.id, approve, reason: why.value })
    rejecting.value = ''
  } catch (e) {
    err.value = t('bk.err.' + (te('bk.err.' + (e as CallError).reason) ? (e as CallError).reason : 'unknown'))
  } finally {
    busy.value = ''
  }
}
</script>

<template>
  <section v-if="!hideEmpty || approvals.length || err" class="card ap-card">
    <h2 class="h2">{{ t('bk.approvals') }}</h2>
    <p class="note">{{ t('bk.apHint', { h: n(Number(settings.approvalReminderHours)) }) }}</p>
    <p v-if="err" class="banner banner-err" role="alert">{{ err }}</p>
    <p v-if="!approvals.length" class="note pad">{{ t('bk.apNone') }}</p>
    <article v-for="a in approvals" :key="a.b.id" class="ap">
      <div class="chips"><span v-for="c in chips(a)" :key="c.cls" class="chip" :class="'c-' + c.cls">{{ c.text }}</span></div>
      <strong class="ap-t">{{ titleOf(a.b) }}</strong>
      <span class="sub">{{ meta(a.b) }}</span>
      <span class="sub">{{ who(a.b) }}</span>
      <span v-if="a.b.status === 'take-pending'" class="sub">{{ t('bk.takeNote', { who: held[a.b.id] ?? '—' }) }}</span>
      <p v-if="a.own" class="note">{{ t('bk.ownNote') }}</p>
      <div v-else-if="a.canDecide" class="acts">
        <template v-if="rejecting === a.b.id">
          <input v-model="why" class="input grow" type="text" maxlength="300" :placeholder="t('bk.rejectWhy')" :aria-label="t('bk.rejectWhy')" />
          <button type="button" class="btn btn-danger solid" :disabled="!why.trim() || busy === a.b.id" @click="decide(a.b, false)">{{ t('bk.rejectSend') }}</button>
          <button type="button" class="btn btn-ghost" @click="rejecting = ''">{{ t('bk.cancelEdit') }}</button>
        </template>
        <template v-else>
          <button type="button" class="btn btn-primary" :disabled="busy === a.b.id" @click="decide(a.b, true)">{{ a.b.status === 'take-pending' ? t('bk.confirmTake') : t('bk.approve') }}</button>
          <button type="button" class="btn btn-ghost" @click="decide(a.b, false)">{{ a.b.status === 'take-pending' ? t('bk.refuseTake') : t('bk.reject') }}</button>
        </template>
      </div>
    </article>
  </section>
</template>

<style scoped>
.ap-card { display: flex; flex-direction: column; gap: 6px; }
.pad { padding: 10px 0; }
.grow { flex: 1 1 auto; min-width: 0; }
.ap { display: flex; flex-direction: column; gap: 4px; padding: 14px 0; border-top: 1px solid var(--line-soft); }
.ap-t { font-size: 15px; }
.chips { display: flex; flex-wrap: wrap; gap: 6px; }
.c-urgent { background: #FDE8E8; color: #A3121A; }
.c-late { background: #FBEEE3; color: #8F4510; }
.c-take { background: var(--accent-soft); color: var(--accent-dark); }
.c-secret { background: var(--line-soft); color: var(--ink-2); }
.c-own { background: #E3F2FA; color: #005A8C; }
.c-new { background: var(--hover); color: var(--ink-3); }
.sub { display: block; font-size: 13px; color: var(--muted); }
.acts { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 6px; }
@media (max-width: 760px) { .acts .btn { flex: 1 1 auto; } }
</style>
