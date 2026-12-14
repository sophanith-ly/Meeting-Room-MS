<script setup lang="ts">
// Admin blocks a room for whole days. The roomBlockNotice function tells everyone with a booking then.
import { addDoc, collection, deleteDoc, doc, onSnapshot, serverTimestamp } from 'firebase/firestore'
import { computed, onUnmounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import { today } from '../../lib/booking'
import { db } from '../../lib/firebase'
import { rangeLabel } from '../../lib/holidays'
import { profile } from '../../lib/session'

const { t, locale } = useI18n()
interface Block { id: string; roomId: string; from: string; to: string; reason: string }
const rooms = ref<{ id: string; name: string }[]>([])
const blocks = ref<Block[]>([])
const stops = [
  onSnapshot(collection(db, 'rooms'), (s) => (rooms.value = s.docs.map((d) => ({ id: d.id, name: String(d.get('name')) })).sort((a, b) => a.name.localeCompare(b.name)))),
  onSnapshot(collection(db, 'roomBlocks'), (s) => (blocks.value = s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Block, 'id'>) })))),
]
onUnmounted(() => stops.forEach((f) => f()))

const list = computed(() => [...blocks.value].sort((a, b) => Number(a.to < today()) - Number(b.to < today()) || a.from.localeCompare(b.from)))
const roomName = (id: string) => rooms.value.find((r) => r.id === id)?.name ?? id
// From a room problem (Room problems tab, "Block room"): the room and the reason come in the address.
const route = useRoute()
const form = ref({ roomId: typeof route.query.room === 'string' ? route.query.room : '', from: today(), to: today(), reason: typeof route.query.reason === 'string' ? route.query.reason.slice(0, 200) : '' })
const tried = ref(false)
const bad = computed(() => !form.value.roomId || !form.value.from || !form.value.to || form.value.to < form.value.from)
const status = ref<'' | 'saved' | 'error'>('')
async function add() {
  tried.value = true
  if (bad.value) return
  status.value = ''
  try {
    await addDoc(collection(db, 'roomBlocks'), { ...form.value, reason: form.value.reason.trim(), by: profile.value?.uid ?? '', at: serverTimestamp() })
    form.value = { roomId: '', from: today(), to: today(), reason: '' }
    tried.value = false
    status.value = 'saved'
  } catch {
    status.value = 'error'
  }
}
const armed = ref('')
async function remove(b: Block) {
  if (armed.value !== b.id) return void (armed.value = b.id)
  armed.value = ''
  await deleteDoc(doc(db, 'roomBlocks', b.id)).catch(() => (status.value = 'error'))
}
</script>

<template>
  <section class="card box">
    <h2 class="h2">{{ t('bk.blk.h') }}</h2>
    <p class="note">{{ t('bk.blk.note') }}</p>
    <p v-if="status === 'error'" class="banner banner-err" role="alert">{{ t('bk.errSave') }}</p>
    <p v-else-if="status === 'saved'" class="banner banner-ok" role="status">{{ t('bk.saved') }}</p>
    <form class="add" novalidate @submit.prevent="add">
      <label class="field">{{ t('bk.blk.room') }}
        <select v-model="form.roomId" class="input" :aria-invalid="tried && !form.roomId">
          <option value="" disabled>—</option>
          <option v-for="r in rooms" :key="r.id" :value="r.id">{{ r.name }}</option>
        </select>
      </label>
      <label class="field">{{ t('bk.blk.from') }}<input v-model="form.from" class="input" type="date" /></label>
      <label class="field">{{ t('bk.blk.to') }}<input v-model="form.to" class="input" type="date" :min="form.from" :aria-invalid="tried && form.to < form.from" /></label>
      <label class="field wide">{{ t('bk.blk.reason') }}<input v-model="form.reason" class="input" type="text" maxlength="200" :placeholder="t('bk.blk.reasonPh')" /></label>
      <button type="submit" class="btn btn-primary">{{ t('bk.blk.add') }}</button>
    </form>
    <p v-if="tried && bad" class="err-text">{{ t('bk.blk.bad') }}</p>
    <p v-if="!list.length" class="note">{{ t('bk.blk.none') }}</p>
    <div v-for="b in list" :key="b.id" class="row" :class="{ past: b.to < today() }">
      <span class="grow"><strong>{{ roomName(b.roomId) }}</strong><span class="sub">{{ rangeLabel(b.from, b.to, locale, true) }}<template v-if="b.reason"> · {{ b.reason }}</template></span></span>
      <span v-if="b.to < today()" class="chip chip-off">{{ t('bk.blk.past') }}</span>
      <button type="button" class="btn tiny" :class="armed === b.id ? 'btn-danger solid' : 'btn-ghost'" @click="remove(b)" @blur="armed = ''">{{ armed === b.id ? t('bk.blk.removeYes') : t('bk.blk.remove') }}</button>
    </div>
  </section>
</template>

<style scoped>
.box { display: flex; flex-direction: column; gap: 10px; max-width: 920px; }
.add { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; align-items: end; padding: 14px; border: 1px solid var(--line); border-radius: 12px; background: var(--surface-2); }
.wide { grid-column: span 2; }
.row { display: flex; align-items: center; gap: 12px; padding: 12px 0; border-top: 1px solid var(--line-soft); }
.row.past { opacity: 0.65; }
.grow { flex: 1 1 auto; min-width: 0; }
.sub { display: block; font-size: 13px; color: var(--muted); }
.tiny { min-height: 44px; padding: 0 12px; font-size: 13px; }
</style>
