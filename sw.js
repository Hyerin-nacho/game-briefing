// 게임 분석 홈 화면 앱: 늘 새 내용을 먼저 받고, 인터넷이 없을 때만 마지막으로 본 화면을 보여 줍니다.
// 폰 알림: GitHub Actions가 Firebase로 보낸 알림을 받아 보여 주고, 누르면 해당 탭을 엽니다.
const CACHE = 'game-analysis-v1';
const CORE = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)); return res; }).catch(() => caches.match(r).then(m => m || caches.match('./index.html'))));
});
self.addEventListener('push', e => {
  let p = {};
  try { p = e.data ? e.data.json() : {}; } catch (_) { p = {data: {body: e.data ? e.data.text() : ''}}; }
  const d = Object.assign({}, p.notification || {}, p.data || {});
  const url = /^\.?\/?#[\w-]*$/.test(d.url || '') ? d.url : './';
  e.waitUntil(self.registration.showNotification(d.title || '게임 분석', {
    body: d.body || '', tag: d.tag || 'game-analysis', icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', data: {url}
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(clients.matchAll({type: 'window', includeUncontrolled: true}).then(ws => {
    const w = ws.find(x => x.url.startsWith(self.registration.scope));
    if (w) return w.focus().then(f => (f || w).navigate ? (f || w).navigate(url) : null).catch(() => clients.openWindow(url));
    return clients.openWindow(url);
  }));
});
