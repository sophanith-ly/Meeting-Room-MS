import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { getBytes, ref, uploadBytes } from 'firebase/storage'
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, describe, it } from 'vitest'

// Storage (issue #11): room problem photos go only into the reporter's own folder, and only they and Admins open them.
let env: RulesTestEnvironment
const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3])

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-nis',
    storage: { rules: readFileSync(new URL('../storage.rules', import.meta.url), 'utf8'), host: '127.0.0.1', port: 9199 },
  })
  await env.clearStorage()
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
