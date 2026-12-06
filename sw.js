/* DAY BY DAY · 서비스 워커: 앱 화면을 기기에 저장해 두고 바로 엽니다 (오프라인에서도 동작)
   전략: 같은 주소의 파일은 저장본을 먼저 보여 주고, 뒤에서 새 버전을 받아 다음 실행부터 반영 */
const VERSION = 'dbd-v2';
const SHELL = ['./', 'index.html', 'base.css', 'theme.css', 'kit.css', 'project.css', 'v2.css',
  'js/bible.js', 'js/data.js', 'js/core.js', 'js/pages.js', 'js/fire.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/apple-touch-icon.png',
  'fonts/Pretendard-Medium-sub.woff2', 'fonts/Pretendard-SemiBold-sub.woff2', 'fonts/Pretendard-Bold-sub.woff2'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;            // Firebase 로그인 · Firestore 는 그대로 네트워크
  const key = req.mode === 'navigate' ? 'index.html' : req;
  e.respondWith(caches.open(VERSION).then(async cache => {
    const hit = await cache.match(key, { ignoreSearch: true });
    const net = fetch(req).then(res => { if (res && res.ok) cache.put(key, res.clone()); return res; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    return (await net) || new Response('오프라인이에요', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }));
});
