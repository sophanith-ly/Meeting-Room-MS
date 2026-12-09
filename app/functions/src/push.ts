// Push notifications on phones and computers (issue #15). Pure, so it is unit-tested (test/push.test.ts).
export const MAX_DEVICES = 10
/** FCM tokens are long base64url-ish strings with a colon; anything else is refused. */
export const okToken = (t: unknown): t is string => typeof t === 'string' && t.length >= 20 && t.length <= 4096 && /^[\w:-]+$/.test(t)

/** The push for one notice. The link opens the app page when APP_URL is set. */
export function pushOf(text: string, link: string | null) {
  return {
    notification: { title: 'NIS', body: text.length > 240 ? text.slice(0, 239) + '…' : text },
    webpush: { notification: { icon: '/icon-192.png', badge: '/icon-192.png', lang: 'km' }, ...(link ? { fcmOptions: { link } } : {}) },
    data: { link: link ?? '' },
  }
}

/** Tokens FCM says are gone: delete them so they are not tried again. */
export const DEAD = ['messaging/registration-token-not-registered', 'messaging/invalid-registration-token', 'messaging/invalid-argument']
