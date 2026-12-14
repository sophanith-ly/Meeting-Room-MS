<script setup lang="ts">
// Admin adds one person (createStaff) or edits one person's details (updateStaff), checked the same way as the Excel import.
// The photo (issue #3) is made small here, put in Storage when the form is saved, and recorded by syncStaffPhotos.
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { call, type CallError } from '../../lib/booking'
import { guessGender } from '../../lib/gender'
import { initials } from '../../lib/initials'
import { dropPhoto, putPhoto, shrinkPhoto, syncPhotos } from '../../lib/staffPhoto'
import type { Dept, Staff } from './types'

const props = defineProps<{ person: Staff | null; depts: Record<string, Dept>; staff: Staff[] }>()
const emit = defineEmits<{ close: [] }>()
const { t, te, locale } = useI18n()

const RANKS = ['chair', 'dg', 'ddg', 'head', 'dhead', 'ohead', 'odhead', 'staff', 'assistant']
const phoneLocal = (p?: string) => (p?.startsWith('+855') ? ('0' + p.slice(4)).replace(/^(\d{3})(\d{3})(\d{3,4})$/, '$1 $2 $3') : p || '')
const p = props.person
const isNew = !p
const f = reactive({
  staffId: '', title: p?.title ?? '', gender: p?.gender || guessGender(p?.title), name: p?.name ?? '', nameLatin: p?.nameLatin ?? '', rank: p?.rank ?? 'staff',
  dept: p?.dept ?? '', office: p?.office ?? '', phone: phoneLocal(p?.phone), email: p?.email ?? '', assists: [...(p?.assists ?? [])] as string[],
})
// An assistant ticks the leaders they work for: active leaders, highest rank first.
const LEADERS = RANKS.slice(0, 7)
const leaders = computed(() =>
  props.staff
    .filter((s) => s.active !== false && s.id !== p?.id && LEADERS.includes(s.rank ?? ''))
    .sort((a, b) => LEADERS.indexOf(a.rank!) - LEADERS.indexOf(b.rank!) || (a.name ?? '').localeCompare(b.name ?? '')),
)
const deptName = (c: string) => {
  const d = props.depts[c]
  return d ? (locale.value === 'en' && d.nameEn ? d.nameEn : d.nameKm || c) : c
}
const deptCodes = Object.keys(props.depts).sort((a, b) => (props.depts[a].order ?? 999) - (props.depts[b].order ?? 999) || a.localeCompare(b))
// Offices come from the Structure tab. A department without a list still takes typed text.
const offices = computed(() => props.depts[f.dept]?.offices ?? [])
const startOffice = f.office
const keepOld = computed(() => !!f.office && f.office === startOffice && f.dept === (p?.dept ?? '') && !offices.value.some((o) => o.nameKm === f.office))
watch(() => f.dept, () => {
  if (offices.value.length && !keepOld.value && !offices.value.some((o) => o.nameKm === f.office)) f.office = ''
})
const officeName = (o: { nameKm: string; nameEn?: string }) => (locale.value === 'en' && o.nameEn ? o.nameEn : o.nameKm)
// The title usually tells the gender (លោក, លោកស្រី …): it follows the title until the Admin picks something else.
watch(() => f.title, (now, before) => {
  const g = guessGender(now)
  if (g && (!f.gender || f.gender === guessGender(before))) f.gender = g
})

// ---- Photo: a new picture (already made small) or the old one taken off; nothing changes until Save.
const pic = ref<{ blob: Blob; url: string } | null>(null)
const drop = ref(false)
const picErr = ref('')
const shrinking = ref(false)
const shown = computed(() => pic.value?.url || (drop.value ? '' : p?.photoUrl || ''))
async function pick(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  picErr.value = ''
  shrinking.value = true
  try {
    const blob = await shrinkPhoto(file)
    if (pic.value) URL.revokeObjectURL(pic.value.url)
    pic.value = { blob, url: URL.createObjectURL(blob) }
    drop.value = false
  } catch {
    picErr.value = t('us.ph.bad')
  } finally {
    shrinking.value = false
  }
}
function removePic() {
  if (pic.value) URL.revokeObjectURL(pic.value.url)
  pic.value = null
  drop.value = true
}
onUnmounted(() => pic.value && URL.revokeObjectURL(pic.value.url))
const photoChanged = () => !!pic.value || (drop.value && !!p?.photoUrl)
async function applyPhoto(id: string) {
  if (pic.value) await putPhoto(id, pic.value.blob)
  else await dropPhoto(id)
  await syncPhotos([id])
}

const busy = ref(false)
const issues = ref<string[]>([])
const msg = ref('')
// A new person already made, when only their photo failed: Save again only edits them and retries the photo.
const created = ref('')
async function save() {
  busy.value = true
  issues.value = []
  msg.value = ''
  try {
    let changed = false
    if (isNew && !created.value) {
      await call('createStaff', f)
      created.value = f.staffId.trim()
      changed = true
    } else {
      const r = await call<{ changes: string[] }>('updateStaff', { id: created.value || p!.id, ...f })
      changed = r.changes.length > 0 || !!created.value
    }
    if (photoChanged()) {
      try {
        await applyPhoto(created.value || p!.id)
      } catch {
        issues.value = [t(created.value ? 'us.ph.failedNew' : 'us.ph.failed')]
        return
      }
      changed = true
    }
    if (!changed) msg.value = t('us.ed.same')
    else emit('close')
  } catch (e) {
    const err = e as CallError
    const list = (err.details.issues as { code: string; value?: string }[] | undefined) ?? []
    issues.value = list.length ? list.map((i) => (te('us.iss.' + i.code) ? t('us.iss.' + i.code, { v: i.value ?? '' }) : i.code)) : [t('us.ed.failed')]
  } finally {
    busy.value = false
  }
}
const first = ref<HTMLInputElement | null>(null)
const idBox = ref<HTMLInputElement | null>(null)
onMounted(() => nextTick(() => (isNew ? idBox.value : first.value)?.focus()))
</script>

<template>
  <Teleport to="body">
    <div class="back" @click.self="emit('close')" @keydown.esc="emit('close')">
      <form class="card dlg" role="dialog" aria-modal="true" aria-labelledby="ed-h" @submit.prevent="save">
        <h2 id="ed-h" class="h2">{{ isNew ? t('us.ed.newH') : t('us.ed.h') }}</h2>
        <p v-if="!isNew" class="note">{{ t('us.ed.staffId') }}: {{ p!.staffId || p!.id }}</p>
        <div class="pic-row">
          <span class="pic" aria-hidden="true"><img v-if="shown" :src="shown" alt="" /><template v-else>{{ initials(f.name) }}</template></span>
          <div class="pic-side">
            <span class="label">{{ t('us.ph.label') }}</span>
            <div class="pic-acts">
              <label class="btn btn-ghost pick" :class="{ busy: shrinking }">{{ shrinking ? t('us.ph.reading') : shown ? t('us.ph.change') : t('us.ph.add') }}<input type="file" accept="image/jpeg,image/png,image/webp" class="file" :disabled="shrinking" @change="pick" /></label>
              <button v-if="shown" type="button" class="btn btn-ghost" @click="removePic">{{ t('us.ph.remove') }}</button>
            </div>
            <p class="note" :class="{ err: picErr }">{{ picErr || t('us.ph.note') }}</p>
          </div>
        </div>
        <div class="grid">
          <label v-if="isNew" class="fld w"><span class="label">{{ t('us.ed.staffId') }}</span><input ref="idBox" v-model="f.staffId" class="input" maxlength="30" required :placeholder="t('us.ed.staffIdPh')" autocapitalize="characters" /></label>
          <label class="fld s"><span class="label">{{ t('us.field.title') }}</span><input v-model="f.title" class="input" maxlength="40" /></label>
          <label class="fld s"><span class="label">{{ t('gender.label') }}</span>
            <select v-model="f.gender" class="input"><option value="">{{ t('gender.none') }}</option><option value="m">{{ t('gender.m') }}</option><option value="f">{{ t('gender.f') }}</option></select></label>
          <label class="fld l"><span class="label">{{ t('us.field.name') }}</span><input ref="first" v-model="f.name" class="input" maxlength="120" required /></label>
          <label class="fld w"><span class="label">{{ t('us.field.nameLatin') }}</span><input v-model="f.nameLatin" class="input" maxlength="120" /></label>
          <label class="fld w"><span class="label">{{ t('us.field.rank') }}</span>
            <select v-model="f.rank" class="input"><option v-for="r in RANKS" :key="r" :value="r">{{ t('rank.' + r) }}</option></select></label>
          <fieldset v-if="f.rank === 'assistant'" class="fld w assists">
            <legend class="label">{{ t('us.ed.assists') }}</legend>
            <p class="note">{{ t('us.ed.assistsNote') }}</p>
            <p v-if="!leaders.length" class="note">{{ t('us.ed.assistsNone') }}</p>
            <div class="ticks">
              <label v-for="l in leaders" :key="l.id" class="tick"><input v-model="f.assists" type="checkbox" :value="l.id" /><span>{{ l.name }} <span class="rk">· {{ t('rank.' + l.rank) }}</span></span></label>
            </div>
          </fieldset>
          <label class="fld w"><span class="label">{{ t('us.field.dept') }}</span>
            <select v-model="f.dept" class="input"><option v-if="!f.dept" value="" disabled>{{ t('us.ed.pickDept') }}</option><option v-for="c in deptCodes" :key="c" :value="c">{{ deptName(c) }}</option></select></label>
          <label class="fld w"><span class="label">{{ t('us.field.office') }}</span>
            <select v-if="offices.length" v-model="f.office" class="input">
              <option value="">{{ t('us.ed.noOffice') }}</option>
              <option v-if="keepOld" :value="f.office">{{ t('us.ed.oldOffice', { v: f.office }) }}</option>
              <option v-for="o in offices" :key="o.nameKm" :value="o.nameKm">{{ officeName(o) }}</option>
            </select>
            <input v-else v-model="f.office" class="input" maxlength="120" /></label>
          <label class="fld h"><span class="label">{{ t('us.field.phone') }}</span><input v-model="f.phone" class="input" type="tel" inputmode="tel" maxlength="30" required /></label>
          <label class="fld h"><span class="label">{{ t('us.field.email') }}</span><input v-model="f.email" class="input" type="email" maxlength="120" /></label>
        </div>
        <p class="note">{{ isNew ? t('us.ed.newNote') : t('us.ed.note') }}</p>
        <ul v-if="issues.length" class="bad" role="alert"><li v-for="x in issues" :key="x">{{ x }}</li></ul>
        <p v-if="msg" class="note" role="status">{{ msg }}</p>
        <div class="acts">
          <button type="button" class="btn btn-ghost" @click="emit('close')">{{ t('us.ed.cancel') }}</button>
          <button type="submit" class="btn btn-primary" :disabled="busy || shrinking">{{ busy ? t('us.ed.saving') : isNew ? t('us.ed.create') : t('us.ed.save') }}</button>
        </div>
      </form>
    </div>
  </Teleport>
</template>

<style scoped>
.back { position: fixed; inset: 0; z-index: 50; background: rgba(20, 24, 31, 0.45); display: grid; grid-template-columns: minmax(0, 620px); justify-content: center; align-content: center; padding: 16px; overflow-y: auto; }
.dlg { width: 100%; min-width: 0; display: flex; flex-direction: column; gap: 10px; }
.h2 { margin: 0; }
.note { margin: 0; font-size: 13px; color: var(--muted); }
.grid { display: flex; flex-wrap: wrap; gap: 12px; }
.pic-row { display: flex; gap: 14px; align-items: center; }
.pic { width: 76px; height: 92px; flex: none; border-radius: 10px; overflow: hidden; background: var(--accent-soft); color: var(--accent-dark); font-size: 20px; font-weight: 700; display: flex; align-items: center; justify-content: center; border: 1px solid var(--line); }
.pic img { width: 100%; height: 100%; object-fit: cover; object-position: center 30%; }
.pic-side { min-width: 0; display: flex; flex-direction: column; gap: 6px; }
.pic-acts { display: flex; gap: 8px; flex-wrap: wrap; }
.pic-acts .btn { min-height: 44px; }
.pick { position: relative; cursor: pointer; }
.pick:focus-within { outline: 2px solid var(--accent); outline-offset: 2px; }
.pick.busy { opacity: 0.7; }
.file { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; }
.note.err { color: #C93A3A; font-weight: 600; }
.fld { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.fld .input { width: 100%; }
.s { flex: 1 1 100px; }
.l { flex: 4 1 260px; }
.w { flex: 1 1 100%; }
.assists { border: 1px solid var(--line); border-radius: 12px; padding: 10px 12px; margin: 0; }
.assists legend { padding: 0 4px; }
.assists .note { margin: 0 0 4px; }
.ticks { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 0 12px; max-height: 220px; overflow-y: auto; }
.tick { display: flex; align-items: center; gap: 10px; min-height: 44px; font-size: 14px; cursor: pointer; }
.tick input { width: 20px; height: 20px; accent-color: var(--accent); flex: none; }
.tick .rk { color: var(--muted); font-size: 12.5px; }
.h { flex: 1 1 220px; }
.bad { margin: 0; padding-left: 18px; color: #C93A3A; font-weight: 600; font-size: 14px; }
.acts { display: flex; justify-content: flex-end; gap: 8px; flex-wrap: wrap; }
.acts .btn { min-height: 48px; }
@media (max-width: 760px) {
  .back { grid-template-columns: minmax(0, 1fr); align-content: end; padding: 0; }
  .dlg { border-radius: 16px 16px 0 0; max-height: 92vh; overflow-y: auto; padding-bottom: calc(20px + env(safe-area-inset-bottom)); }
  .acts .btn { flex: 1; }
}
</style>
