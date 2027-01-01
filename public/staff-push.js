// Background alerts only. Do not intercept requests or cache private responses.
self.addEventListener('install', (event) => event.waitUntil(self.skipWaiting()))
self.addEventListener('activate', (event) =>
  event.waitUntil(self.clients.claim()),
)
self.addEventListener('push', (event) => {
  let msg
  try {
    msg = event.data?.json()
  } catch {}
  const valid =
    (msg?.event === 'booking' || msg?.event === 'test') &&
    typeof msg.title === 'string' &&
    typeof msg.body === 'string' &&
    typeof msg.tag === 'string'
  event.waitUntil(
    self.registration.showNotification(
      valid ? msg.title : 'Star Premium Sports Hub',
      {
        body: valid ? msg.body : 'Open your dashboard for updates.',
        icon: '/star-192.png',
        tag: valid ? 'star-' + msg.tag : 'star-update',
        dir: 'auto',
      },
    ),
  )
})
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  // Always use the local staff entry point. Leave unsaved counter forms alone.
  const destination = new URL('/?staff=bookings', self.location.origin).href
  event.waitUntil(self.clients.openWindow(destination))
})
