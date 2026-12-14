// Live data for the booking screens: rooms, bookings near a date range, holidays, room blocks,
// portable equipment and the booking rules. Each listener stops when the component unmounts.
import { collection, doc, onSnapshot, orderBy, query, Timestamp, where } from 'firebase/firestore'
import { computed, onUnmounted, ref, watch, type Ref } from 'vue'
import { at, LIVE, plusDays, type Booking } from '../../lib/booking'
import { db } from '../../lib/firebase'
import { defaultSettings, type Room, type Settings } from '../../lib/rooms'

export type RoomRow = Room & { id: string }
export interface Block { id: string; roomId: string; from: string; to: string; reason: string }
export interface Equip { id: string; name: string; total: number; repair: number }

export function useBookingData(range: Ref<{ from: string; to: string }>) {
  const rooms = ref<RoomRow[]>([])
  const bookings = ref<Booking[]>([])
  const holidays = ref<Record<string, string>>({})
  const blocks = ref<Block[]>([])
  const equipment = ref<Equip[]>([])
  const settings = ref<Settings>(defaultSettings())
  const stops: (() => void)[] = []

  stops.push(onSnapshot(collection(db, 'rooms'), (s) => {
    rooms.value = s.docs.map((d) => ({ id: d.id, ...(d.data() as Room) })).sort((a, b) => a.name.localeCompare(b.name))
  }))
  stops.push(onSnapshot(collection(db, 'roomBlocks'), (s) => (blocks.value = s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Block, 'id'>) })))))
  stops.push(onSnapshot(collection(db, 'equipment'), (s) => (equipment.value = s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Equip, 'id'>) })))))
  stops.push(onSnapshot(doc(db, 'settings/booking'), (s) => (settings.value = { ...defaultSettings(), ...(s.data() ?? {}) })))

  // Bookings and holidays follow the range shown (a booking spans at most 15 days, so look back that far).
  // Holidays reach 15 days past it too, so a booking of several days is warned about every holiday it covers.
  let stopRange: (() => void)[] = []
  watch(range, (r) => {
    stopRange.forEach((f) => f())
    const from = Timestamp.fromMillis(at(r.from, '00:00') - 15 * 86400e3)
    const to = Timestamp.fromMillis(at(r.to, '23:59'))
    stopRange = [
      onSnapshot(query(collection(db, 'bookings'), where('start', '>=', from), where('start', '<=', to), orderBy('start')), (s) => {
        bookings.value = s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Booking, 'id'>) })).filter((b) => LIVE.includes(b.status))
      }),
      onSnapshot(query(collection(db, 'holidays'), where('date', '>=', r.from.slice(0, 8) + '01'), where('date', '<=', plusDays(r.to, 15))), (s) => {
        holidays.value = Object.fromEntries(s.docs.map((d) => [d.id, String(d.get('name'))]))
      }),
    ]
  }, { immediate: true, deep: true })
  onUnmounted(() => [...stops, ...stopRange].forEach((f) => f()))

  const activeRooms = computed(() => rooms.value.filter((r) => r.active))
  const blockOn = (roomId: string, date: string) => blocks.value.find((b) => b.roomId === roomId && b.from <= date && date <= b.to) ?? null
  return { rooms, activeRooms, bookings, holidays, blocks, equipment, settings, blockOn }
}
