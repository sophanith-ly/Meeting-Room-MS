<script setup lang="ts">
import QRCode from 'qrcode'
import { addDoc, collection, deleteDoc, doc, getDocs, limit, onSnapshot, orderBy, query, serverTimestamp, setDoc, Timestamp, where } from 'firebase/firestore'
import { computed, onUnmounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { db } from '../../lib/firebase'
import { num, rangeLabel } from '../../lib/holidays'
import { BOOK_RULES, EQUIPMENT, emptyRoom, roomErrors, type Room } from '../../lib/rooms'

const { t, locale } = useI18n()

type RoomDoc = Room & { id: string }
const rooms = ref<RoomDoc[]>([])
const loaded = ref(false)
const qr = ref<Record<string, string>>({})

const stop = onSnapshot(query(collection(db, 'rooms'), orderBy('name')), (snap) => {
  rooms.value = snap.docs.map((d) => ({ ...emptyRoom(), ...(d.data() as Partial<Room>), id: d.id }))
  loaded.value = true
})
onUnmounted(stop)

// Map QR for each room, made from its Google Map link.
watch(rooms, async (list) => {
  const out: Record<string, string> = {}
  for (const r of list) if (r.mapUrl) out[r.id] = await QRCode.toDataURL(r.mapUrl, { margin: 1, width: 112, color: { dark: '#14181F' } })
  qr.value = out
})

const editingId = ref<string | null>(null)
const form = ref<Room>(emptyRoom())
const tried = ref(false)
const busy = ref(false)
const status = ref<'' | 'saved' | 'error'>('')
const errors = computed(() => roomErrors(form.value, rooms.value.filter((r) => r.id !== editingId.value).map((r) => r.name)))
const showErr = (k: string) => tried.value && errors.value.includes(k)
const nameErr = computed(() => (showErr('name') ? 'name' : showErr('nameTaken') ? 'nameTaken' : ''))

function info(r: Room) {
  const seats = num(r.seats, locale.value)
  return r.floor ? t('rm.floorSeats', { floor: num(r.floor, locale.value), seats }) : t('rm.seatsOnly', { seats })
}

function startEdit(r: RoomDoc) {
  const { id, ...rest } = r
  editingId.value = id
  form.value = { ...rest, equipment: [...rest.equipment] }
  tried.value = false
  status.value = ''
  del.value = null
  document.getElementById('room-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function reset() {
  editingId.value = null
  form.value = emptyRoom()
  tried.value = false
  del.value = null
}

async function save() {
  tried.value = true
  status.value = ''
  if (errors.value.length) return
  busy.value = true
  const f = form.value
  const data = { name: f.name.trim(), floor: f.floor.trim(), seats: f.seats, equipment: f.equipment, mapUrl: f.mapUrl.trim(), bookRule: f.bookRule, active: f.active, updatedAt: serverTimestamp() }
  try {
    if (editingId.value) await setDoc(doc(db, 'rooms', editingId.value), data, { merge: true })
    else await addDoc(collection(db, 'rooms'), { ...data, createdAt: serverTimestamp() })
    reset()
    status.value = 'saved'
  } catch {
    status.value = 'error'
  } finally {
    busy.value = false
  }
}

// Deleting asks first; rooms with upcoming bookings show them (spec: warn and list them).
const del = ref<null | { checking: boolean; upcoming: { id: string; title: string; when: string }[] }>(null)
async function askDelete() {
  if (!editingId.value) return
  del.value = { checking: true, upcoming: [] }
  try {
    const snap = await getDocs(query(collection(db, 'bookings'), where('roomId', '==', editingId.value), where('start', '>=', Timestamp.now()), orderBy('start'), limit(20)))
    // Browsers lack Khmer date formats, so build "២៨ ធ្នូ ២០២៦ 09:00" ourselves.
    const fmt = (d: Date) => {
      const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      return `${rangeLabel(day, day, locale.value, true)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
    }
    del.value = {
      checking: false,
      upcoming: snap.docs.map((d) => ({ id: d.id, title: String(d.get('title') ?? ''), when: d.get('start') instanceof Timestamp ? fmt(d.get('start').toDate()) : '' })),
    }
  } catch {
    del.value = null
    status.value = 'error'
  }
}
async function confirmDelete() {
  if (!editingId.value) return
  busy.value = true
  try {
    await deleteDoc(doc(db, 'rooms', editingId.value))
    reset()
  } catch {
    status.value = 'error'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="wrap">
    <section class="grid">
      <p v-if="!loaded" class="note">{{ t('rm.loading') }}</p>
      <section v-else-if="!rooms.length" class="card"><p class="muted">{{ t('rm.empty') }}</p></section>
      <article v-for="r in rooms" :key="r.id" class="card room" :class="{ off: !r.active, editing: r.id === editingId }">
        <div class="room-head">
          <h2 class="h2">{{ r.name }}</h2>
          <span class="chip" :class="r.active ? 'chip-ok' : 'chip-off'">{{ r.active ? t('rm.open') : t('rm.closed') }}</span>
        </div>
        <span class="info">{{ info(r) }}</span>
        <div v-if="r.equipment.length" class="chips">
          <span v-for="e in r.equipment" :key="e" class="chip chip-plain">{{ t('rm.equip.' + e) }}</span>
        </div>
        <span class="rule">{{ t('rm.rule.' + r.bookRule) }}</span>
        <div class="room-foot">
          <a v-if="qr[r.id]" :href="r.mapUrl" target="_blank" rel="noopener" class="qr"><img :src="qr[r.id]" :alt="'QR Google Map ' + r.name" width="56" height="56" /></a>
          <span v-else class="qr qr-none" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12zM12 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5" /></svg>
          </span>
          <span class="qr-note">{{ r.mapUrl ? t('rm.qrNote') : t('rm.noMap') }}</span>
          <button type="button" class="btn btn-ghost small" @click="startEdit(r)">{{ t('rm.edit') }}</button>
        </div>
      </article>
    </section>

    <form id="room-form" class="card side" novalidate @submit.prevent="save">
      <h2 class="h2">{{ editingId ? t('rm.editRoom') : t('rm.newRoom') }}</h2>
      <label class="field">{{ t('rm.fName') }}
        <input v-model="form.name" class="input" type="text" maxlength="60" :placeholder="t('rm.phName')" :aria-invalid="!!nameErr" />
        <span v-if="nameErr" class="err-text">{{ t('rm.err.' + nameErr) }}</span>
      </label>
      <div class="two">
        <label class="field">{{ t('rm.fFloor') }}
          <input v-model="form.floor" class="input" type="text" maxlength="20" placeholder="3" :aria-invalid="showErr('floor')" />
        </label>
        <label class="field">{{ t('rm.fSeats') }}
          <input v-model.number="form.seats" class="input" type="number" min="1" max="1000" step="1" placeholder="20" :aria-invalid="showErr('seats')" />
        </label>
      </div>
      <span v-if="showErr('seats')" class="err-text">{{ t('rm.err.seats') }}</span>
      <fieldset class="equip">
        <legend>{{ t('rm.fEquip') }}</legend>
        <label v-for="e in EQUIPMENT" :key="e" class="pill" :class="{ on: form.equipment.includes(e) }">
          <input v-model="form.equipment" type="checkbox" :value="e" /> {{ t('rm.equip.' + e) }}
        </label>
      </fieldset>
      <label class="field">{{ t('rm.fMap') }}
        <input v-model="form.mapUrl" class="input" type="url" inputmode="url" placeholder="https://maps.app.goo.gl/..." :aria-invalid="showErr('mapUrl')" />
        <span v-if="showErr('mapUrl')" class="err-text">{{ t('rm.err.mapUrl') }}</span>
      </label>
      <p class="note tight">{{ t('rm.mapNote') }}</p>
      <label class="field">{{ t('rm.fRule') }}
        <select v-model="form.bookRule" class="input">
          <option v-for="o in BOOK_RULES" :key="o" :value="o">{{ t('rm.rule.' + o) }}</option>
        </select>
      </label>
      <label class="check"><input v-model="form.active" type="checkbox" /> {{ t('rm.fActive') }}</label>

      <p v-if="status === 'error'" class="banner banner-err" role="alert">{{ t('rm.err.save') }}</p>
      <p v-else-if="status === 'saved'" class="banner banner-ok" role="status">{{ t('rm.saved') }}</p>

      <div v-if="del" class="banner banner-warn" role="alert">
        <template v-if="del.checking">{{ t('rm.checking') }}</template>
        <template v-else>
          <p class="del-text">{{ del.upcoming.length ? t('rm.delHas', { name: form.name, n: num(del.upcoming.length, locale) }) : t('rm.delAsk', { name: form.name }) }}</p>
          <ul v-if="del.upcoming.length" class="upcoming">
            <li v-for="b in del.upcoming" :key="b.id">{{ b.when }} · {{ b.title }}</li>
          </ul>
          <div class="row">
            <button type="button" class="btn btn-danger solid" :disabled="busy" @click="confirmDelete">{{ del.upcoming.length ? t('rm.delAnyway') : t('rm.delYes') }}</button>
            <button type="button" class="btn btn-ghost" @click="del = null">{{ t('rm.cancel') }}</button>
          </div>
        </template>
      </div>

      <button type="submit" class="btn btn-primary" :disabled="busy">{{ busy ? t('rm.saving') : t('rm.save') }}</button>
      <div v-if="editingId && !del" class="row">
        <button type="button" class="btn btn-ghost grow" @click="reset">{{ t('rm.cancel') }}</button>
        <button type="button" class="btn btn-danger grow" @click="askDelete">{{ t('rm.del') }}</button>
      </div>
    </form>
  </div>
</template>

<style scoped>
.wrap { display: flex; flex-wrap: wrap; gap: 20px; align-items: flex-start; }
.grid { flex: 999 1 560px; min-width: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 14px; }
.room { padding: 16px 18px; display: flex; flex-direction: column; gap: 8px; }
.room.off { opacity: 0.75; }
.room.editing { border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft); }
.room-head { display: flex; align-items: center; gap: 8px; }
.room-head .h2 { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.info { font-size: 13.5px; color: var(--ink-2); }
.rule { font-size: 12.5px; color: var(--muted); }
.chips { display: flex; flex-wrap: wrap; gap: 6px; }
.room-foot { margin-top: auto; display: flex; align-items: center; gap: 10px; padding-top: 8px; border-top: 1px solid var(--line-soft); }
.qr { flex: none; width: 56px; height: 56px; border: 1px solid var(--line); border-radius: 6px; overflow: hidden; display: flex; align-items: center; justify-content: center; }
.qr img { display: block; }
.qr-none { color: #9AA3AD; background: var(--surface-2); }
.qr-note { flex: 1; font-size: 12.5px; color: var(--muted); line-height: 1.6; }
.small { min-height: 44px; }
.side { flex: 1 1 320px; min-width: 0; display: flex; flex-direction: column; gap: 12px; scroll-margin-top: 20px; }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.equip { margin: 0; padding: 0; border: 0; display: flex; flex-wrap: wrap; gap: 6px; }
.equip legend { padding: 0; margin-bottom: 6px; font-size: 13px; font-weight: 600; }
.pill { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 12px; border: 1px solid var(--line); border-radius: 999px; font-size: 13px; cursor: pointer; }
.pill.on { border-color: var(--accent); background: var(--accent-soft); color: var(--accent-dark); }
.pill input { width: 16px; height: 16px; margin: 0; accent-color: var(--accent); }
.tight { margin-top: -4px; font-size: 12.5px; }
.check { display: flex; align-items: center; gap: 10px; min-height: 44px; font-size: 14px; }
.check input { width: 20px; height: 20px; accent-color: var(--accent); }
.row { display: flex; gap: 8px; flex-wrap: wrap; }
.grow { flex: 1; }
.del-text { margin: 0 0 6px; }
.upcoming { margin: 0 0 8px; padding-left: 18px; font-size: 13px; }
</style>
