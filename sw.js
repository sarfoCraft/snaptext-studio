/* Retire the previously installed optional push worker during advertising review. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    try { const sub = await self.registration.pushManager.getSubscription(); if (sub) await sub.unsubscribe(); } catch (_) {}
    await self.registration.unregister();
  })());
});
