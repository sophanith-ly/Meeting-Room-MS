<script setup lang="ts">
import PrefsBar from '../components/PrefsBar.vue'
// Public page behind the verify QR on official letters (spec M3 §2). No sign-in. It shows only the number,
// the date and who signed, never what the letter says.
import { doc, getDoc } from 'firebase/firestore'
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import { db } from '../lib/firebase'
import { dateLong, hm } from '../lib/letter'

const { t } = useI18n()
const route = useRoute()
const rec = ref<{ ref: string; signedAt: number; signerName: string; signerTitle: string[]; revoked: boolean } | null | undefined>(undefined)
onMounted(async () => {
  const id = String(route.params.id)
  if (!/^[\w-]{8,64}$/.test(id)) return (rec.value = null)
  try {
    const s = await getDoc(doc(db, 'verify', id))
    rec.value = s.exists() ? (s.data() as NonNullable<typeof rec.value>) : null
  } catch {
    rec.value = null
  }
})
</script>

<template>
  <main class="vf">
    <header class="hd">
      <img src="/nis-logo.jpg" alt="" class="logo" />
      <div><p class="org">វិទ្យាស្ថានជាតិស្ថិតិ · National Institute of Statistics</p><h1 class="h">{{ t('mt.vf.h') }}</h1></div>
      <PrefsBar />
    </header>
    <p v-if="rec === undefined" class="note">{{ t('mt.vf.loading') }}</p>
    <section v-else-if="rec === null" class="res bad" role="status"><strong>{{ t('mt.vf.missing') }}</strong><span>{{ t('mt.vf.missingNote') }}</span></section>
    <template v-else>
      <section class="res" :class="rec.revoked ? 'bad' : 'ok'" role="status">
        <strong>{{ rec.revoked ? t('mt.vf.revoked') : t('mt.vf.ok') }}</strong>
        <span v-if="rec.revoked">{{ t('mt.vf.revokedNote') }}</span>
      </section>
      <dl class="kv">
        <dt>{{ t('mt.vf.num') }}</dt><dd>{{ rec.ref }}</dd>
        <dt>{{ t('mt.vf.date') }}</dt><dd>{{ dateLong(rec.signedAt) }} · {{ hm(rec.signedAt) }}</dd>
        <dt>{{ t('mt.vf.signer') }}</dt><dd>{{ rec.signerName }}<br /><span class="sub">{{ rec.signerTitle.join(' · ') }}</span></dd>
      </dl>
    </template>
    <p class="note">{{ t('mt.vf.note') }}</p>
  </main>
</template>

<style scoped>
.vf { max-width: 520px; margin: 0 auto; padding: 28px 20px; display: flex; flex-direction: column; gap: 16px; }
.hd { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.hd > div:not(.prefs) { flex: 1 1 200px; }
.logo { width: 52px; height: 52px; object-fit: contain; }
.org { margin: 0; font-size: 12.5px; color: var(--muted); }
.h { margin: 0; font-size: 20px; }
.res { display: flex; flex-direction: column; gap: 4px; padding: 14px 16px; border-radius: 14px; font-size: 15px; }
.res.ok { background: #EAF3E5; color: #2F5E1D; }
.res.bad { background: #FDE8E8; color: #A3121A; }
.kv { margin: 0; display: grid; grid-template-columns: max-content 1fr; gap: 10px 16px; background: #FFFFFF; border: 1px solid var(--line); border-radius: 14px; padding: 16px; }
dt { font-size: 13px; color: var(--muted); }
dd { margin: 0; font-weight: 600; }
.sub { font-weight: 400; font-size: 13px; color: #3B434D; }
</style>
