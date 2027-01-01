// UiGo: работа как приложение. Сначала сеть, без сети — сохранённая копия.
const C = 'uigo-v26';
self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(
    caches
      .open(C)
      .then((c) =>
        c.addAll([
          './',
          'index.html',
          'shop.css?v=26',
          'shop.js?v=26',
          'firebase-config.js',
          'manifest.webmanifest',
          'icons/icon-192.png',
          'fonts/golos-cyrillic.woff2',
          'fonts/golos-latin.woff2',
          'logo/glow.webp',
          'logo/letters.webp',
          'logo/lamp-off.webp',
          'logo/lamp.webp',
          'logo/opening.webp',
          'logo/opening-anim.webp',
          'logo/opening.m4a',
          'cat/kitchen.webp?v=2',
          'cat/textile.webp?v=2',
          'cat/storage.webp?v=2',
          'cat/clean.webp?v=2',
          'cat/decor.webp?v=2',
          'cat/light.webp?v=2',
          'cat/bath.webp?v=2',
          'cat/beauty.webp?v=2',
          'cat/sale.webp?v=2',
        ]),
      ),
  );
});
self.addEventListener('activate', (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((k) =>
        Promise.all(k.filter((x) => /^uigo-v[0-9]+$/.test(x) && x !== C).map((x) => caches.delete(x))),
      )
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (
    r.method !== 'GET' ||
    new URL(r.url).origin !== location.origin ||
    r.headers.has('range') ||
    /\.(mp4|mov|webm)$/i.test(new URL(r.url).pathname)
  )
    return;
  const fresh = r.mode === 'navigate' || /\/(index\.html)?$|\.(js|css)$/.test(new URL(r.url).pathname);
  e.respondWith(
    (fresh ? fetch(r, { cache: 'no-cache' }) : fetch(r))
      .then((res) => {
        if (res.ok) {
          const cp = res.clone();
          caches.open(C).then((c) => c.put(r, cp));
        }
        return res;
      })
      .catch(() =>
        caches
          .open(C)
          .then(
            async (c) => (await c.match(r)) || (r.mode === 'navigate' ? c.match('./') : Response.error()),
          ),
      ),
  );
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const u = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((l) => {
      for (const c of l) {
        if ('focus' in c) return c.focus();
      }
      return self.clients.openWindow(u);
    }),
  );
});
// Push от сервера (Firebase Cloud Messaging). Если приложение открыто на экране, уведомление показывает само приложение.
self.addEventListener('push', (e) => {
  let p = {};
  try {
    p = e.data.json();
  } catch (x) {}
  const d = p.data || p.notification || {};
  if (!d.title) return;
  e.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((l) => {
        if (l.some((c) => c.visibilityState === 'visible')) return;
        return self.registration.getNotifications({ tag: d.tag || 'uigo' });
      })
      .then((n) => {
        if (!n || n.some((x) => x.title === d.title)) return; // открытая вкладка уже показала это же
        return self.registration.showNotification(d.title, {
          body: d.body || '',
          icon: 'icons/icon-192.png',
          badge: 'icons/icon-192.png',
          tag: d.tag || 'uigo',
          renotify: true,
          data: { url: d.url || './' },
        });
      }),
  );
});
