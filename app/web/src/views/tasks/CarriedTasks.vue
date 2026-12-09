<script setup lang="ts">
// Agenda tab, for organisers (issue #8): unfinished tasks from their earlier meetings, which sendAgenda puts on top
// of the agenda as one review item. Same choice as the server (lib/tasks.ts carriedFor).
import { collection, onSnapshot, query, where } from 'firebase/firestore'
import { computed, onUnmounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { dayLabel, today } from '../../lib/booking'
import { db } from '../../lib/firebase'
import { profile } from '../../lib/session'
import { carriedFor, sortTasks, stateOf, type Task } from '../../lib/tasks'

const props = defineProps<{ bookingId: string; organisers: string[]; start: number }>()
const { t, locale } = useI18n()
const open = ref<Task[]>([])
const stop = onSnapshot(query(collection(db, 'tasks'), where('readers', 'array-contains', profile.value?.uid ?? ''), where('done', '==', false)), (s) => {
  open.value = s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Task, 'id'>) }))
}, () => (open.value = []))
onUnmounted(stop)
const list = computed(() => sortTasks(carriedFor(open.value, { id: props.bookingId, organisers: props.organisers, start: props.start })))
</script>

<template>
  <div v-if="list.length" class="carry">
    <h3 class="h3">{{ t('tk.carryH') }}</h3>
    <p class="note">{{ t('tk.carryNote') }}</p>
    <div v-for="x in list" :key="x.id" class="row">
      <span class="grow"><strong>{{ x.title }}</strong><span class="sub">{{ x.ownerName }} · {{ x.srcTitle ? t('tk.from', { title: x.srcTitle }) : '' }}</span></span>
      <span class="chip" :class="stateOf(x, today()) === 'late' ? 'chip-bad' : 'chip-plain'">{{ stateOf(x, today()) === 'late' ? t('tk.state.late') : dayLabel(x.due, locale, false) }}</span>
    </div>
  </div>
</template>

<style scoped>
.carry { display: flex; flex-direction: column; gap: 6px; margin-top: 8px; padding-top: 12px; border-top: 1px solid var(--line); }
.h3 { margin: 0; font-size: 15px; font-weight: 700; }
.row { display: flex; align-items: center; gap: 10px; padding: 6px 0; }
.grow { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.sub { font-size: 12.5px; color: var(--muted); }
.chip-bad { background: #FDE8E8; color: #A3121A; }
</style>
