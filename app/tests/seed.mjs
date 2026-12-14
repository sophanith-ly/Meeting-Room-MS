// Fills the local Firestore emulator with a test Admin and some rooms, so the app can be tried
// by hand. Run it while `firebase emulators:start --project demo-nis` is running:
//   npm --prefix tests run seed
// Sign in with phone 012 345 678. The 6-digit code is not sent to Telegram: it appears in the
// emulator log ([telegram dev]) and in loginCodes/<phone>.devCode in the Emulator UI, or is always
// DEV_LOGIN_CODE when functions/.env.local sets it.
// Running it again resets these documents to the values below; other data is left alone.

import { readFileSync } from 'node:fs'

const HOST = process.env.FIRESTORE_EMULATOR_HOST ?? '127.0.0.1:8080'
const PROJECT = process.env.GCLOUD_PROJECT ?? 'demo-nis'
if (!PROJECT.startsWith('demo-')) throw new Error(`Refusing to seed project "${PROJECT}": only demo-* emulator projects.`)
const BASE = `http://${HOST}/v1/projects/${PROJECT}/databases/(default)/documents`

// Fake data only: never put real staff phone numbers here.
const users = {
  'test-admin': { name: 'Admin សាកល្បង', rank: 'dg', phone: '+85512345678', active: true, admin: true, perms: { can_book: true }, telegramChatId: 1 },
}

// Your own phone, for trying sign-in by hand: put it in tests/seed.local.json, which git ignores, e.g.
//   { "users": { "me": { "name": "ខ្ញុំ", "phone": "+85512345678" } } }
// Each such user gets the test Admin's role and permissions unless the file says otherwise.
try {
  const local = JSON.parse(readFileSync(new URL('./seed.local.json', import.meta.url), 'utf8'))
  for (const [id, u] of Object.entries(local.users ?? {})) users[id] = { ...users['test-admin'], telegramChatId: 2, ...u }
} catch (e) {
  if (e.code !== 'ENOENT') throw e
}

// Same shape as web/src/lib/rooms.ts Room. The app adds "ជាន់" in front of floor itself.
const room = (name, floor, seats, equipment, bookRule = 'all') => ({ name, floor, seats, equipment, mapUrl: '', bookRule, active: true })
const rooms = {
  'room-main': room('សាលប្រជុំធំ', '៣', 80, ['screen', 'projector', 'mic', 'sound', 'stage'], 'leaders'),
  'room-dg': room('បន្ទប់ប្រជុំអគ្គនាយក', '៤', 16, ['tv', 'mic', 'video'], 'dg'),
  'room-a': room('បន្ទប់ប្រជុំ A', '២', 24, ['screen', 'projector', 'whiteboard']),
  'room-b': room('បន្ទប់ប្រជុំ B', '២', 12, ['tv', 'whiteboard']),
  'room-training': room('បន្ទប់បណ្តុះបណ្តាល', '១', 40, ['projector', 'screen', 'mic', 'whiteboard']),
  'room-video': room('បន្ទប់ Video Conference', '៣', 10, ['video', 'tv', 'mic']),
}

/** Plain JS value -> Firestore REST value. */
function toValue(v) {
  if (typeof v === 'string') return { stringValue: v }
  if (typeof v === 'boolean') return { booleanValue: v }
  if (Number.isInteger(v)) return { integerValue: String(v) }
  if (typeof v === 'number') return { doubleValue: v }
  if (Array.isArray(v)) return { arrayValue: { values: v.map(toValue) } }
  if (v && typeof v === 'object') return { mapValue: { fields: toFields(v) } }
  return { nullValue: null }
}
const toFields = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, toValue(v)]))

async function put(path, data) {
  // "Bearer owner" lets the emulator skip security rules, like the Admin SDK.
  const res = await fetch(`${BASE}/${path}`, {
    method: 'PATCH',
    headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ fields: toFields(data) }),
  })
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status} ${await res.text()}`)
  console.log(`ok  ${path}`)
}

try {
  for (const [id, u] of Object.entries(users)) await put(`users/${id}`, u)
  for (const [id, r] of Object.entries(rooms)) await put(`rooms/${id}`, r)
} catch (e) {
  if (e.cause?.code === 'ECONNREFUSED') throw new Error(`No Firestore emulator at ${HOST}. Start it first: firebase emulators:start --project demo-nis`)
  throw e
}
console.log(`Seeded ${Object.keys(users).length} user(s) and ${Object.keys(rooms).length} rooms. Sign in with 012 345 678.`)
