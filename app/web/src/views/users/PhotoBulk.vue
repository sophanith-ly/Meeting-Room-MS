<script setup lang="ts">
// Staff → «ដាក់រូបថតច្រើន» (issue #3): the Admin picks many pictures named by staff ID (NIS-0001.jpg), sees which
// person each one goes to, then they are made small, put in Storage one by one and recorded by syncStaffPhotos.
import { computed, nextTick, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { num } from '../../lib/holidays'
import { matchPhotoFiles, type PhotoMatch } from '../../lib/photoFiles'
import { putPhoto, shrinkPhoto, syncPhotos } from '../../lib/staffPhoto'
import type { Staff } from './types'

const props = defineProps<{ staff: Staff[] }>()
const emit = defineEmits<{ close: [] }>()
const { t, locale } = useI18n()
const n = (v: number) => num(v, locale.value)

const plan = ref<PhotoMatch<File> | null>(null)
const busy = ref(false)
const done = ref(0)
const result = ref<{ ok: number; bad: string[] } | null>(null)
const pickEl = ref<HTMLInputElement | null>(null)
onMounted(() => nextTick(() => pickEl.value?.focus()))

function pick(e: Event) {
  const input = e.target as HTMLInputElement
  const files = [...(input.files ?? [])]
  input.value = ''
  if (!files.length) return
  result.value = null
  plan.value = matchPhotoFiles(files, props.staff)
}
const names = (files: File[]) => files.slice(0, 8).map((f) => f.name).join(', ') + (files.length > 8 ? ' …' : '')
const rows = computed(() => [...(plan.value?.matched ?? [])].sort((a, b) => (a.person.staffId || a.person.id).localeCompare(b.person.staffId || b.person.id)))

async function go() {
  if (!plan.value?.matched.length) return
  busy.value = true
  done.value = 0
  const okIds: string[] = []
  const bad: string[] = []
  let next = 0
  const list = rows.value
  // Three at a time: quick enough for a few hundred photos, gentle on a phone's connection.
  const worker = async () => {
    while (next < list.length) {
      const m = list[next++]
      try {
        await putPhoto(m.person.id, await shrinkPhoto(m.file))
        okIds.push(m.person.id)
      } catch {
        bad.push(m.file.name)
      }
      done.value++
    }
  }
  await Promise.all([worker(), worker(), worker()])
  try {
    for (let i = 0; i < okIds.length; i += 500) await syncPhotos(okIds.slice(i, i + 500))
  } catch {
    bad.push(...okIds.splice(0).map((id) => list.find((m) => m.person.id === id)!.file.name))
  }
  result.value = { ok: okIds.length, bad }
  plan.value = null
  busy.value = false
}
</script>

<template>
  <Teleport to="body">
    <div class="back" @click.self="!busy && emit('close')" @keydown.esc="!busy && emit('close')">
      <section class="card dlg" role="dialog" aria-modal="true" aria-labelledby="pb-h">
        <h2 id="pb-h" class="h2">{{ t('us.ph.bulkH') }}</h2>
        <p class="note">{{ t('us.ph.bulkNote') }}</p>

        <label class="btn pick" :class="plan || result ? 'btn-ghost' : 'btn-primary'" :aria-disabled="busy">
          {{ plan || result ? t('us.ph.chooseMore') : t('us.ph.choose') }}
          <input ref="pickEl" type="file" accept="image/jpeg,image/png,image/webp" multiple class="file" :disabled="busy" @change="pick" />
        </label>

        <template v-if="plan">
          <p v-if="!plan.matched.length" class="warn" role="status">{{ t('us.ph.none') }}</p>
          <template v-else>
            <h3 class="h3">{{ t('us.ph.matched', { n: n(plan.matched.length) }) }}</h3>
            <ul class="rows">
              <li v-for="m in rows" :key="m.person.id">
                <span class="id">{{ m.person.staffId || m.person.id }}</span>
                <span class="nm">{{ m.person.name }}</span>
                <span v-if="m.person.photoUrl" class="chip chip-warn small">{{ t('us.ph.replace') }}</span>
              </li>
            </ul>
          </template>
          <p v-if="plan.unknown.length" class="warn">{{ t('us.ph.unknown', { n: n(plan.unknown.length), names: names(plan.unknown) }) }}</p>
          <p v-if="plan.notImage.length" class="warn">{{ t('us.ph.notImage', { n: n(plan.notImage.length), names: names(plan.notImage) }) }}</p>
        </template>

        <p v-if="busy" class="note" role="status">{{ t('us.ph.going', { done: n(done), n: n(rows.length) }) }}</p>
        <p v-if="result && !result.bad.length" class="ok" role="status">{{ t('us.ph.done', { n: n(result.ok) }) }}</p>
        <p v-else-if="result" class="warn" role="alert">{{ t('us.ph.some', { ok: n(result.ok), bad: n(result.bad.length), names: result.bad.slice(0, 8).join(', ') }) }}</p>

        <div class="acts">
          <button type="button" class="btn btn-ghost" :disabled="busy" @click="emit('close')">{{ t('us.ph.close') }}</button>
          <button v-if="plan?.matched.length" type="button" class="btn btn-primary" :disabled="busy" @click="go">{{ t('us.ph.go', { n: n(plan.matched.length) }) }}</button>
        </div>
      </section>
    </div>
  </Teleport>
</template>

<style scoped>
.back { position: fixed; inset: 0; z-index: 50; background: rgba(20, 24, 31, 0.45); display: grid; grid-template-columns: minmax(0, 620px); justify-content: center; align-content: center; padding: 16px; overflow-y: auto; }
.dlg { width: 100%; min-width: 0; display: flex; flex-direction: column; gap: 10px; }
.h2 { margin: 0; }
.h3 { margin: 4px 0 0; font-size: 14px; font-weight: 700; }
.note { margin: 0; font-size: 13px; color: var(--muted); }
.pick { position: relative; align-self: flex-start; min-height: 48px; display: inline-flex; align-items: center; cursor: pointer; }
.pick:focus-within { outline: 2px solid var(--accent); outline-offset: 2px; }
.file { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; }
.rows { list-style: none; margin: 0; padding: 0; max-height: 40vh; overflow-y: auto; border-top: 1px solid var(--line-soft); }
.rows li { display: flex; align-items: center; gap: 10px; min-height: 40px; border-bottom: 1px solid var(--line-soft); font-size: 14px; }
.id { flex: none; width: 96px; color: var(--muted); font-variant-numeric: tabular-nums; }
.nm { flex: 1; min-width: 0; font-weight: 600; }
.small { font-size: 11.5px; }
.warn { margin: 0; font-size: 13.5px; color: #8F4510; font-weight: 600; overflow-wrap: anywhere; }
.ok { margin: 0; font-size: 14px; color: #2F5E1D; font-weight: 700; }
.acts { display: flex; justify-content: flex-end; gap: 8px; flex-wrap: wrap; }
.acts .btn { min-height: 48px; }
@media (max-width: 760px) {
  .back { grid-template-columns: minmax(0, 1fr); align-content: end; padding: 0; }
  .dlg { border-radius: 16px 16px 0 0; max-height: 92vh; overflow-y: auto; padding-bottom: calc(20px + env(safe-area-inset-bottom)); }
  .acts .btn { flex: 1; }
}
</style>
