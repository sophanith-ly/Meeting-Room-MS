<script setup lang="ts">
import QRCode from 'qrcode'
import { browserLocalPersistence, browserSessionPersistence, setPersistence, signInWithCustomToken } from 'firebase/auth'
import { httpsCallable, type FunctionsError } from 'firebase/functions'
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { auth, functions } from '../lib/firebase'
import { setLang } from '../lib/i18n'

const { t, tm, rt, locale } = useI18n()
const router = useRouter()

const PERK_ICONS = [
  'M3 5h18v16H3zM3 10h18M8 3v4M16 3v4',
  'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM18 18h3v3h-3z',
  'M14 3H6v18h12V7zM14 3v4h4M9 14l2 2 4-4',
]
const perks = computed(() => (tm('login.perks') as unknown[]).map((p) => rt(p as never)))
const steps = computed(() => (tm('login.steps') as unknown[]).map((p) => rt(p as never)))

const bot = import.meta.env.VITE_TELEGRAM_BOT ?? 'NIS_Meeting_Bot'
const botUrl = `https://t.me/${bot}`
const qr = ref('')

const phone = ref('')
const digits = ref<string[]>(['', '', '', '', '', ''])
const boxes = ref<HTMLInputElement[]>([])
const sent = ref(false)
const busy = ref(false)
const error = ref('')
const remember = ref(true)

const now = ref(Date.now())
const expiresAt = ref(0)
const resendAt = ref(0)
let timer: number | undefined

const requestCode = httpsCallable<{ phone: string }, { sent: boolean }>(functions, 'requestCode')
const verifyCode = httpsCallable<{ phone: string; code: string }, { token: string }>(functions, 'verifyCode')

const code = computed(() => digits.value.join(''))
const left = computed(() => Math.max(0, Math.ceil((expiresAt.value - now.value) / 1000)))
const resendLeft = computed(() => Math.max(0, Math.ceil((resendAt.value - now.value) / 1000)))
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

// "012 345 678" or "12345678" -> "+855 12 345 678"
const shownPhone = computed(() => {
  const n = phone.value.replace(/\D/g, '').replace(/^855/, '').replace(/^0/, '')
  return '+855 ' + n.replace(/^(\d{2,3})(\d{3})(\d{3,4})$/, '$1 $2 $3')
})

onMounted(async () => {
  timer = window.setInterval(() => (now.value = Date.now()), 1000)
  qr.value = await QRCode.toDataURL(botUrl, { margin: 1, width: 208, color: { dark: '#14181F' } })
})
onUnmounted(() => window.clearInterval(timer))

// Server errors carry a short key in details.reason (see functions/src/auth.ts).
function show(e: unknown) {
  const key = String(((e as FunctionsError)?.details as { reason?: string } | undefined)?.reason ?? '')
  const known = ['bad-phone', 'not-staff', 'telegram-not-linked', 'wait-before-resend', 'bad-code', 'code-wrong', 'code-expired', 'code-locked', 'code-missing']
  error.value = t('login.err.' + (known.includes(key) ? key : 'generic'))
}

async function send() {
  busy.value = true
  error.value = ''
  try {
    await requestCode({ phone: phone.value })
    sent.value = true
    expiresAt.value = Date.now() + 5 * 60_000
    resendAt.value = Date.now() + 60_000
    digits.value = ['', '', '', '', '', '']
    await nextTick()
    boxes.value[0]?.focus()
  } catch (e) {
    show(e)
  } finally {
    busy.value = false
  }
}

async function verify() {
  if (code.value.length !== 6) return
  busy.value = true
  error.value = ''
  try {
    const { data } = await verifyCode({ phone: phone.value, code: code.value })
    await setPersistence(auth, remember.value ? browserLocalPersistence : browserSessionPersistence)
    await signInWithCustomToken(auth, data.token)
    await router.replace('/')
  } catch (e) {
    show(e)
  } finally {
    busy.value = false
  }
}

function onDigit(i: number, ev: Event) {
  const el = ev.target as HTMLInputElement
  const v = el.value.replace(/\D/g, '')
  if (v.length > 1) return fill(i, v)
  digits.value[i] = v
  el.value = v
  if (v && i < 5) boxes.value[i + 1]?.focus()
  if (code.value.length === 6) verify()
}

function onKey(i: number, ev: KeyboardEvent) {
  if (ev.key === 'Backspace' && !digits.value[i] && i > 0) {
    digits.value[i - 1] = ''
    boxes.value[i - 1]?.focus()
    ev.preventDefault()
  } else if (ev.key === 'ArrowLeft' && i > 0) boxes.value[i - 1]?.focus()
  else if (ev.key === 'ArrowRight' && i < 5) boxes.value[i + 1]?.focus()
}

function fill(start: number, text: string) {
  const v = text.replace(/\D/g, '').slice(0, 6 - start)
  for (let k = 0; k < v.length; k++) digits.value[start + k] = v[k]
  boxes.value[Math.min(start + v.length, 5)]?.focus()
  if (code.value.length === 6) verify()
}

function onPaste(i: number, ev: ClipboardEvent) {
  ev.preventDefault()
  fill(i, ev.clipboardData?.getData('text') ?? '')
}

function changePhone() {
  sent.value = false
  digits.value = ['', '', '', '', '', '']
  error.value = ''
}
</script>

<template>
  <div class="login">
    <section class="hero">
      <div class="brand">
        <div class="logo-tile"><img src="/nis-logo.jpg" :alt="'Logo ' + t('org')" /></div>
        <div>
          <p class="org">{{ t('org') }}</p>
          <p class="org-sub">{{ locale === 'km' ? t('orgEn') : t('system') }}</p>
        </div>
      </div>
      <h1>{{ t('login.hero') }}</h1>
      <p class="hero-sub">{{ t('login.heroSub') }}</p>
      <ul class="perks">
        <li v-for="(p, i) in perks" :key="i">
          <span class="perk-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="PERK_ICONS[i]" /></svg>
          </span>
          {{ p }}
        </li>
      </ul>
    </section>

    <section class="panel">
      <div class="panel-inner">
        <div role="group" :aria-label="t('language')" class="seg">
          <button type="button" :class="{ on: locale === 'km' }" :aria-pressed="locale === 'km'" @click="setLang('km')">ខ្មែរ</button>
          <button type="button" :class="{ on: locale === 'en' }" :aria-pressed="locale === 'en'" @click="setLang('en')">EN</button>
        </div>

        <form v-if="!sent" class="step" @submit.prevent="send">
          <h2>{{ t('login.title') }}</h2>
          <p class="sub">{{ t('login.sub') }}</p>
          <label for="phone" class="label">{{ t('login.phone') }}</label>
          <div class="phone">
            <span class="prefix">+855</span>
            <input id="phone" v-model="phone" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="12 345 678" />
          </div>
          <button type="submit" class="primary" :disabled="!phone || busy">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4z" /></svg>
            {{ t('login.send') }}
          </button>
          <p class="hint">{{ t('login.sendHint') }}</p>
          <p v-if="error" class="error" role="alert">{{ error }}</p>
        </form>

        <form v-else class="step" @submit.prevent="verify">
          <button type="button" class="back" @click="changePhone">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
            {{ t('login.change') }}
          </button>
          <h2>{{ t('login.codeTitle') }}</h2>
          <p class="sub">{{ t('login.codeSub') }} <b class="num">{{ shownPhone }}</b></p>
          <div class="digits">
            <input
              v-for="(d, i) in digits" :key="i" :ref="(el) => (boxes[i] = el as HTMLInputElement)"
              :value="d" inputmode="numeric" maxlength="6" :autocomplete="i === 0 ? 'one-time-code' : 'off'"
              :aria-label="t('login.digit', { n: i + 1 })"
              @input="onDigit(i, $event)" @keydown="onKey(i, $event)" @paste="onPaste(i, $event)" @focus="($event.target as HTMLInputElement).select()"
            />
          </div>
          <div class="timers">
            <span v-if="left > 0">{{ t('login.expires') }} <b class="num">{{ mmss(left) }}</b></span>
            <span v-else class="warn">{{ t('login.expired') }}</span>
            <button type="button" class="link" :disabled="resendLeft > 0 || busy" @click="send">
              {{ t('login.resend') }}<span v-if="resendLeft > 0" class="num"> ({{ mmss(resendLeft) }})</span>
            </button>
          </div>
          <label class="check"><input v-model="remember" type="checkbox" /> {{ t('login.remember') }}</label>
          <button type="submit" class="primary" :disabled="code.length !== 6 || busy">{{ t('login.login') }}</button>
          <p v-if="error" class="error" role="alert">{{ error }}</p>
        </form>

        <div class="first">
          <img v-if="qr" :src="qr" :alt="t('login.botQr')" width="104" height="104" />
          <div>
            <p class="first-title">{{ t('login.firstTitle') }}</p>
            <ol>
              <li v-for="(s, i) in steps" :key="i">{{ s }}</li>
            </ol>
            <a :href="botUrl" target="_blank" rel="noopener">@{{ bot }}</a>
          </div>
        </div>
        <p class="help">{{ t('login.help') }}</p>
      </div>
    </section>
  </div>
</template>

<style scoped>
.login { min-height: 100vh; display: flex; flex-wrap: wrap; background: #FFFFFF; }
.hero { flex: 1 1 480px; background: var(--accent); color: #FFFFFF; padding: 56px 64px; display: flex; flex-direction: column; gap: 22px; }
.brand { display: flex; align-items: center; gap: 16px; }
.logo-tile { width: 96px; height: 96px; background: #FFFFFF; border-radius: 20px; display: flex; align-items: center; justify-content: center; flex: none; }
.logo-tile img { width: 80px; height: 80px; object-fit: contain; }
.brand p { margin: 0; }
.org { font-size: 20px; font-weight: 700; }
.org-sub { font-size: 14px; opacity: 0.85; }
h1 { margin: 28px 0 0; font-size: 38px; line-height: 1.45; font-weight: 700; max-width: 560px; }
.hero-sub { margin: 0; font-size: 17px; line-height: 1.7; opacity: 0.9; max-width: 520px; }
.perks { list-style: none; margin: 12px 0 0; padding: 0; display: flex; flex-direction: column; gap: 14px; }
.perks li { display: flex; align-items: center; gap: 14px; font-size: 16px; }
.perk-icon { width: 44px; height: 44px; border-radius: 14px; background: rgba(255, 255, 255, 0.12); display: flex; align-items: center; justify-content: center; flex: none; }

.panel { flex: 1 1 480px; padding: 40px 32px; display: flex; justify-content: center; align-items: center; }
.panel-inner { width: 100%; max-width: 420px; display: flex; flex-direction: column; gap: 22px; }
.seg { align-self: flex-end; display: flex; gap: 2px; padding: 3px; background: #F5F7F8; border-radius: 10px; }
.seg button { min-height: 36px; padding: 0 12px; border: 0; border-radius: 8px; background: transparent; font-size: 13px; font-weight: 600; }
.seg button.on { background: #FFFFFF; box-shadow: 0 1px 2px rgba(20, 24, 31, 0.08); }

.step { display: flex; flex-direction: column; gap: 12px; }
h2 { margin: 0; font-size: 28px; font-weight: 700; line-height: 1.5; }
.sub { margin: 0; font-size: 15px; color: var(--muted); line-height: 1.7; }
.sub b { color: var(--ink); }
.label { margin-top: 8px; font-size: 14px; font-weight: 600; }
.phone { display: flex; height: 48px; border: 1px solid var(--field); border-radius: 12px; overflow: hidden; }
.phone:focus-within { border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft); }
.prefix { display: flex; align-items: center; padding: 0 14px; background: #F5F7F8; border-right: 1px solid var(--field); font-size: 16px; font-weight: 600; color: var(--muted); }
.phone input { flex: 1; min-width: 0; border: 0; outline: 0; padding: 0 14px; font: inherit; font-size: 17px; letter-spacing: 0.04em; }
.primary { margin-top: 4px; height: 50px; border: 0; border-radius: 12px; background: var(--accent); color: #FFFFFF; font-size: 16px; font-weight: 600; display: flex; align-items: center; justify-content: center; gap: 10px; }
.primary:hover:not(:disabled) { background: var(--accent-dark); }
.primary:disabled { opacity: 0.5; }
.hint { margin: 0; font-size: 13px; color: var(--muted); line-height: 1.7; }
.error { margin: 0; padding: 10px 12px; border-radius: 10px; background: #FDECEC; color: #A61B1B; font-size: 14px; }
.back { align-self: flex-start; min-height: 44px; padding: 0 8px 0 0; border: 0; background: transparent; color: var(--accent); font-size: 14px; font-weight: 600; display: flex; align-items: center; gap: 4px; }
.digits { display: flex; gap: 10px; }
.digits input { flex: 1; min-width: 0; height: 58px; border: 1px solid var(--field); border-radius: 12px; text-align: center; font: inherit; font-size: 24px; font-weight: 700; outline: 0; }
.digits input:focus { border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft); }
.timers { display: flex; justify-content: space-between; align-items: center; font-size: 14px; color: var(--muted); }
.timers b { color: var(--ink); }
.warn { color: #A61B1B; }
.link { min-height: 44px; border: 0; background: transparent; color: var(--accent); font-size: 14px; font-weight: 600; }
.link:disabled { color: var(--muted); font-weight: 500; }
.check { display: flex; align-items: center; gap: 10px; min-height: 44px; font-size: 14px; }
.check input { width: 20px; height: 20px; accent-color: var(--accent); }
.num { font-variant-numeric: tabular-nums; }

.first { display: flex; gap: 16px; align-items: flex-start; padding: 16px; border: 1px solid var(--line); border-radius: 16px; background: #FAFBFC; }
.first img { flex: none; border-radius: 8px; background: #FFFFFF; }
.first p { margin: 0; }
.first-title { font-size: 14px; font-weight: 700; }
.first ol { margin: 6px 0; padding-left: 18px; font-size: 13px; color: var(--muted); line-height: 1.7; }
.first a { font-size: 14px; font-weight: 600; text-decoration: none; }
.help { margin: 0; text-align: center; font-size: 13px; color: var(--muted); }

@media (max-width: 600px) {
  .hero { padding: 32px 24px; }
  h1 { font-size: 28px; margin-top: 12px; }
  .panel { padding: 28px 20px; }
}
</style>
