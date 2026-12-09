// Push notifications (issue #15). Loaded into the service worker that vite-plugin-pwa builds (workbox.importScripts).
// FCM sends { notification: { title, body, icon }, data: { link }, fcmOptions: { link } }; show it, and open the link on tap.
self.addEventListener('push', (event) => {
  let p = {}
  try { p = event.data ? event.data.json() : {} } catch (e) { p = { notification: { body: event.data && event.data.text() } } }
  const n = p.notification || {}
  const link = (p.fcmOptions && p.fcmOptions.link) || (p.data && p.data.link) || '/'
  event.waitUntil(self.registration.showNotification(n.title || 'NIS', { body: n.body || '', icon: n.icon || '/icon-192.png', badge: '/icon-192.png', lang: 'km', data: { link } }))
})
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = new URL((event.notification.data && event.notification.data.link) || '/', self.location.origin)
  // Only open pages of this app.
  const target = url.origin === self.location.origin ? url.href : self.location.origin + '/'
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    const open = wins.find((w) => w.url.startsWith(self.location.origin))
    if (open) { await open.focus(); return open.navigate(target) }
    return self.clients.openWindow(target)
  })())
})
