import { describe, expect, it } from 'vitest'
import { okToken, pushOf } from '../src/push'

describe('Push notifications (issue #15)', () => {
  it('accepts FCM-shaped tokens only', () => {
    expect(okToken('dJk3_x-9:APA91bH' + 'a'.repeat(140))).toBe(true)
    expect(okToken('short')).toBe(false)
    expect(okToken('../users/x' + 'a'.repeat(30))).toBe(false)
    expect(okToken(42)).toBe(false)
  })
  it('builds the push with the notice text and the page link', () => {
    const m = pushOf('អ្នកត្រូវបានអញ្ជើញ៖ «ប្រជុំ»', 'https://nis.web.app/meetings/B1')
    expect(m.notification).toEqual({ title: 'NIS', body: 'អ្នកត្រូវបានអញ្ជើញ៖ «ប្រជុំ»' })
    expect(m.webpush.fcmOptions).toEqual({ link: 'https://nis.web.app/meetings/B1' })
    expect(pushOf('x', null).webpush).not.toHaveProperty('fcmOptions')
    expect(pushOf('ក'.repeat(500), null).notification.body).toHaveLength(240)
  })
})
