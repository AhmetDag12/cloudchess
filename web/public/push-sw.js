/* CloudChess Web Push Service Worker Handler */
self.addEventListener('push', (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    try {
      payload = { body: event.data ? event.data.text() : '' };
    } catch {
      payload = {};
    }
  }

  event.waitUntil(displayPush(payload || {}));
});

async function displayPush(payload) {
  let en = false;
  try {
    const saved = await caches.match('/preferences/language', { cacheName: 'cloudchess-preferences' });
    en = saved && (await saved.text()) === 'en';
  } catch { /* Storage may be unavailable. */ }
  let title = typeof payload.title === 'string' && payload.title ? payload.title : 'CloudChess';
  let body = typeof payload.body === 'string' ? payload.body : (en ? 'New notification.' : 'Yeni bildirim var.');
  if (en) {
    if (title === 'Maç Daveti') {
      title = 'Game invitation';
      body = body.replace(/ seni satranç maçına davet etti!$/, ' challenged you to a game!');
    } else if (title === 'Turnuva Maçı Başladı') {
      title = 'Tournament game started';
      body = body.replace(/ — Beyaz taşlarla oynuyorsun$/, ' — you play White')
        .replace(/ — Siyah taşlarla oynuyorsun$/, ' — you play Black');
    } else if (title === 'Sıra Sende — Yazışmalı Maç') {
      title = 'Your turn — correspondence game';
      body = body.replace(/\(Oda ([A-Za-z0-9]+)\)$/, '(Room $1)');
    }
  }
  const url = typeof payload.url === 'string' && /^\/(?![\/\\])/.test(payload.url) ? payload.url : '/';
  const tag = typeof payload.tag === 'string' ? payload.tag : 'cloudchess-notify';
  return self.registration.showNotification(title, {
    body, icon: '/icon-192.png', badge: '/favicon-32.png', tag, renotify: true, data: { url },
  });
}

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl =
    (event.notification.data && typeof event.notification.data.url === 'string'
      ? event.notification.data.url
      : '/') || '/';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) {
          client.focus();
          if ('navigate' in client && targetUrl !== '/') {
            return client.navigate(targetUrl);
          }
          return client;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});
