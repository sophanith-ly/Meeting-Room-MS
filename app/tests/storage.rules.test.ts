import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { doc, setDoc } from 'firebase/firestore'
import { deleteObject, getBytes, ref, uploadBytes } from 'firebase/storage'
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, describe, it } from 'vitest'

// Storage (issue #11): room problem photos go only into the reporter's own folder, and only they and Admins open them.
let env: RulesTestEnvironment
const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3])

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-nis',
    storage: { rules: readFileSync(new URL('../storage.rules', import.meta.url), 'utf8'), host: '127.0.0.1', port: 9199 },
    firestore: { host: '127.0.0.1', port: 8080 },
  })
  await env.clearStorage()
  // Meeting attachments read the meeting's people and the file record from Firestore.
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore()
    await setDoc(doc(db, 'bookingDetails/sm1'), { secret: false, people: ['org', 'inv'] })
    await setDoc(doc(db, 'bookingDetails/sm1/files/open1'), { secret: false })
    await setDoc(doc(db, 'bookingDetails/sm1/files/sec1'), { secret: true })
    // An ordinary file attached before the meeting was made confidential.
    await setDoc(doc(db, 'bookingDetails/sm2'), { secret: true, people: ['org', 'inv'] })
    await setDoc(doc(db, 'bookingDetails/sm2/files/old1'), { secret: false })
    await setDoc(doc(db, 'rosters/sm1'), { scanners: ['org', 'taker'] })
    await setDoc(doc(db, 'cardSets/cs_a'), { editors: ['maker'], people: [] })
  })
})
afterAll(() => env.cleanup())

const as = (uid: string, claims: Record<string, unknown> = {}) => env.authenticatedContext(uid, claims).storage()

describe('room problem photos', () => {
  it('the reporter uploads a small image into their own folder', async () => {
    await assertSucceeds(uploadBytes(ref(as('u1'), 'roomIssues/u1/a1.png'), png, { contentType: 'image/png' }))
    await assertFails(uploadBytes(ref(as('u1'), 'roomIssues/u2/a2.png'), png, { contentType: 'image/png' }))
    await assertFails(uploadBytes(ref(env.unauthenticatedContext().storage(), 'roomIssues/u1/a3.png'), png, { contentType: 'image/png' }))
  })
  it('only images under 5 MB, with a plain name, and no overwrite', async () => {
    await assertFails(uploadBytes(ref(as('u1'), 'roomIssues/u1/a4.pdf'), png, { contentType: 'application/pdf' }))
    await assertFails(uploadBytes(ref(as('u1'), 'roomIssues/u1/a5.png'), png, { contentType: 'image/svg+xml' }))
    await assertFails(uploadBytes(ref(as('u1'), 'roomIssues/u1/big.jpg'), new Uint8Array(5 * 1024 * 1024), { contentType: 'image/jpeg' }))
    await assertFails(uploadBytes(ref(as('u1'), 'roomIssues/u1/a1.png'), png, { contentType: 'image/png' }))
  })
  it('the reporter and Admins read it; other staff do not', async () => {
    await assertSucceeds(getBytes(ref(as('u1'), 'roomIssues/u1/a1.png')))
    await assertSucceeds(getBytes(ref(as('admin1', { admin: true }), 'roomIssues/u1/a1.png')))
    await assertFails(getBytes(ref(as('u2'), 'roomIssues/u1/a1.png')))
  })
  it('everything else stays closed', async () => {
    await assertFails(uploadBytes(ref(as('admin1', { admin: true }), 'other/x.png'), png, { contentType: 'image/png' }))
  })
})

describe('meeting attachments', () => {
  const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 1, 2, 3])
  const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  it('people on the meeting upload office files, PDFs and pictures under 20 MB, never overwriting', async () => {
    await assertSucceeds(uploadBytes(ref(as('inv'), 'meetingFiles/sm1/open1/a1.pdf'), pdf, { contentType: 'application/pdf' }))
    await assertSucceeds(uploadBytes(ref(as('org'), 'meetingFiles/sm1/sec1/b1.docx'), pdf, { contentType: DOCX }))
    await assertSucceeds(uploadBytes(ref(as('org'), 'meetingFiles/sm1/sec1/b2.png'), pdf, { contentType: 'image/png' }))
    await assertFails(uploadBytes(ref(as('other'), 'meetingFiles/sm1/open1/c1.pdf'), pdf, { contentType: 'application/pdf' }))
    await assertFails(uploadBytes(ref(as('inv'), 'meetingFiles/sm1/open1/a1.pdf'), pdf, { contentType: 'application/pdf' }))
    await assertFails(uploadBytes(ref(as('inv'), 'meetingFiles/sm1/open1/c2.exe'), pdf, { contentType: 'application/octet-stream' }))
    await assertFails(uploadBytes(ref(as('inv'), 'meetingFiles/sm1/open1/c3.pdf'), pdf, { contentType: 'text/html' }))
    await assertFails(uploadBytes(ref(as('inv'), 'meetingFiles/sm1/open1/big.pdf'), new Uint8Array(20 * 1024 * 1024), { contentType: 'application/pdf' }))
    await assertFails(uploadBytes(ref(as('inv'), 'meetingFiles/nope/x/c4.pdf'), pdf, { contentType: 'application/pdf' }))
  })
  it('ordinary files are downloaded by people on the meeting; confidential ones never directly', async () => {
    await assertSucceeds(getBytes(ref(as('inv'), 'meetingFiles/sm1/open1/a1.pdf')))
    await assertFails(getBytes(ref(as('other'), 'meetingFiles/sm1/open1/a1.pdf')))
    await assertFails(getBytes(ref(as('org'), 'meetingFiles/sm1/sec1/b2.png')))
    await assertFails(getBytes(ref(as('admin1', { admin: true }), 'meetingFiles/sm1/sec1/b2.png')))
  })
  it('once the meeting is confidential, even its earlier ordinary files are not downloaded directly', async () => {
    await env.withSecurityRulesDisabled((ctx) => uploadBytes(ref(ctx.storage(), 'meetingFiles/sm2/old1/o1.pdf'), png, { contentType: 'application/pdf' }).then(() => undefined))
    await assertFails(getBytes(ref(as('inv'), 'meetingFiles/sm2/old1/o1.pdf')))
  })
})

describe('attendee card templates (issue #35)', () => {
  it('organisers and attendance-takers upload, replace and remove a template per card size', async () => {
    await assertSucceeds(uploadBytes(ref(as('org'), 'cardTemplates/sm1/small'), png, { contentType: 'image/png' }))
    await assertSucceeds(uploadBytes(ref(as('taker'), 'cardTemplates/sm1/small'), png, { contentType: 'image/jpeg' }))
    await assertSucceeds(uploadBytes(ref(as('org'), 'cardTemplates/sm1/large'), png, { contentType: 'image/png' }))
    await assertSucceeds(getBytes(ref(as('taker'), 'cardTemplates/sm1/large')))
    await assertSucceeds(deleteObject(ref(as('taker'), 'cardTemplates/sm1/large')))
  })
  it('others cannot; only PNG or JPG under 5 MB, and only the two sizes', async () => {
    await assertFails(uploadBytes(ref(as('inv'), 'cardTemplates/sm1/small'), png, { contentType: 'image/png' }))
    await assertFails(getBytes(ref(as('inv'), 'cardTemplates/sm1/small')))
    await assertFails(deleteObject(ref(as('inv'), 'cardTemplates/sm1/small')))
    await assertFails(uploadBytes(ref(as('org'), 'cardTemplates/sm1/small'), png, { contentType: 'image/svg+xml' }))
    await assertFails(uploadBytes(ref(as('org'), 'cardTemplates/sm1/small'), new Uint8Array(5 * 1024 * 1024), { contentType: 'image/png' }))
    await assertFails(uploadBytes(ref(as('org'), 'cardTemplates/sm1/huge'), png, { contentType: 'image/png' }))
    await assertFails(uploadBytes(ref(as('org'), 'cardTemplates/nope/small'), png, { contentType: 'image/png' }))
  })
})

describe('default card templates (issue #35)', () => {
  const admin = () => as('admin1', { admin: true })
  it('Admins set, replace and remove the default for each size; everyone signed in reads it', async () => {
    await assertSucceeds(uploadBytes(ref(admin(), 'cardTemplateDefaults/small'), png, { contentType: 'image/png' }))
    await assertSucceeds(uploadBytes(ref(admin(), 'cardTemplateDefaults/small'), png, { contentType: 'image/jpeg' }))
    await assertSucceeds(uploadBytes(ref(admin(), 'cardTemplateDefaults/large'), png, { contentType: 'image/png' }))
    await assertSucceeds(getBytes(ref(as('inv'), 'cardTemplateDefaults/small')))
    await assertFails(getBytes(ref(env.unauthenticatedContext().storage(), 'cardTemplateDefaults/small')))
    await assertSucceeds(deleteObject(ref(admin(), 'cardTemplateDefaults/large')))
  })
  it('others cannot change it; only PNG or JPG under 5 MB, and only the two sizes', async () => {
    await assertFails(uploadBytes(ref(as('org'), 'cardTemplateDefaults/small'), png, { contentType: 'image/png' }))
    await assertFails(deleteObject(ref(as('org'), 'cardTemplateDefaults/small')))
    await assertFails(uploadBytes(ref(admin(), 'cardTemplateDefaults/small'), png, { contentType: 'image/svg+xml' }))
    await assertFails(uploadBytes(ref(admin(), 'cardTemplateDefaults/small'), new Uint8Array(5 * 1024 * 1024), { contentType: 'image/png' }))
    await assertFails(uploadBytes(ref(admin(), 'cardTemplateDefaults/huge'), png, { contentType: 'image/png' }))
  })
})

describe('templates of a card list made without a meeting (issue #35)', () => {
  it("the list's editors upload, read and remove its template; others cannot", async () => {
    await assertSucceeds(uploadBytes(ref(as('maker'), 'cardTemplates/cs_a/large'), png, { contentType: 'image/png' }))
    await assertSucceeds(getBytes(ref(as('maker'), 'cardTemplates/cs_a/large')))
    await assertFails(getBytes(ref(as('org'), 'cardTemplates/cs_a/large')))
    await assertFails(uploadBytes(ref(as('org'), 'cardTemplates/cs_a/small'), png, { contentType: 'image/png' }))
    await assertSucceeds(deleteObject(ref(as('maker'), 'cardTemplates/cs_a/large')))
  })
})

describe('staff photos (issue #3)', () => {
  const admin = () => as('admin1', { admin: true })
  const jpg = new Uint8Array([0xff, 0xd8, 0xff, 1, 2, 3])
  it('Admins put in, replace and take out a JPEG per person; everyone signed in sees it', async () => {
    await assertSucceeds(uploadBytes(ref(admin(), 'staffPhotos/NIS-0001.jpg'), jpg, { contentType: 'image/jpeg' }))
    await assertSucceeds(uploadBytes(ref(admin(), 'staffPhotos/NIS-0001.jpg'), jpg, { contentType: 'image/jpeg' }))
    await assertSucceeds(getBytes(ref(as('inv'), 'staffPhotos/NIS-0001.jpg')))
    await assertFails(getBytes(ref(env.unauthenticatedContext().storage(), 'staffPhotos/NIS-0001.jpg')))
    await assertSucceeds(deleteObject(ref(admin(), 'staffPhotos/NIS-0001.jpg')))
  })
  it('nobody else; only a JPEG under 1 MB named by the staff ID', async () => {
    await assertFails(uploadBytes(ref(as('NIS-0002'), 'staffPhotos/NIS-0002.jpg'), jpg, { contentType: 'image/jpeg' }))
    await assertSucceeds(uploadBytes(ref(admin(), 'staffPhotos/NIS-0003.jpg'), jpg, { contentType: 'image/jpeg' }))
    await assertFails(deleteObject(ref(as('NIS-0003'), 'staffPhotos/NIS-0003.jpg')))
    await assertFails(uploadBytes(ref(admin(), 'staffPhotos/NIS-0004.png'), png, { contentType: 'image/png' }))
    await assertFails(uploadBytes(ref(admin(), 'staffPhotos/NIS-0004.jpg'), png, { contentType: 'image/png' }))
    await assertFails(uploadBytes(ref(admin(), 'staffPhotos/NIS-0004.jpg'), new Uint8Array(1024 * 1024), { contentType: 'image/jpeg' }))
    await assertFails(uploadBytes(ref(admin(), 'staffPhotos/a b.jpg'), jpg, { contentType: 'image/jpeg' }))
  })
})
