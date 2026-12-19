// 게임 분석 홈 화면 앱: 늘 새 내용을 먼저 받고, 인터넷이 없을 때만 마지막으로 본 화면을 보여 줍니다.
// v2: 페이지는 기기 저장본(HTTP 캐시)을 건너뛰고 서버에 새 버전이 있는지 매번 확인합니다.
const CACHE = 'game-analysis-v2';
const CORE = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  const page = r.mode === 'navigate' || /\/(index\.html)?$/.test(new URL(r.url).pathname);
  e.respondWith(fetch(page ? new Request(r.url, {cache: 'no-cache', credentials: r.credentials}) : r).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)); return res; }).catch(() => caches.match(r, {ignoreSearch: page}).then(m => m || caches.match('./index.html'))));
});
