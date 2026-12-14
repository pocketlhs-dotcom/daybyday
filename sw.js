/* DAY BY DAY · 서비스 워커: 앱 화면을 기기에 저장해 두고 바로 엽니다 (오프라인에서도 동작)
   전략: 버전(VERSION)마다 앱 파일 전체를 네트워크에서 새로 받아(브라우저 캐시를 건너뜀) 한 번에 바꿉니다.
   · 실행은 기기 저장본으로 바로 열림 · 오프라인도 동작
   · 앱을 열거나 다시 앞으로 가져오면 새 버전을 확인 → 받으면 화면이 스스로 새로고침 (index.html 아래 스크립트)
   · 배포할 때는 VERSION 만 올리면 됩니다 (안 올리면 기기에 반영되지 않아요) */
const VERSION = 'dbd-v224';
const DATA = 'dbd-data';   // v158: 큰 데이터(가공식품 DB)는 버전과 따로 두고 오래 보관 (파일 이름에 해시가 있어 바뀔 때만 새로 받음)
const SHELL = ['./', 'index.html', 'base.css', 'theme.css', 'kit.css', 'project.css', 'v2.css',
  'js/bible.js', 'js/data.js', 'js/dayai.js', 'js/core.js', 'js/talk.js', 'js/ai.js', 'js/diet.js', 'js/health.js', 'js/dayui.js', 'js/reports.js', 'js/news.js', 'js/pdfnote.js', 'js/pages.js', 'js/fire.js', 'data/foods.json', 'manifest.webmanifest',
  'work/index.html', 'work/fonts.css', 'work/work.css', 'work/work.js', 'work/fi/zip.svg', 'work/fi/img.svg', 'work/fi/pdf.svg', 'work/fi/txt.svg', 'work/fi/upload.svg',   // v167: 업무 버전(ver2) 시안
  'icons/icon-192.png', 'icons/verse-bg.webp', 'icons/apple-touch-icon.png', 'icons/favicon.svg',
  'fonts/Pretendard-Medium-sub.woff2', 'fonts/Pretendard-SemiBold-sub.woff2', 'fonts/Pretendard-Bold-sub.woff2'];

self.addEventListener('install', e => {
  // cache:'reload' = 브라우저가 들고 있던 옛 파일(최대 10분 보관)을 쓰지 않고 서버에서 새로 받기
  e.waitUntil(caches.open(VERSION)
    .then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('dbd-') && k !== VERSION && k !== DATA).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || req.cache === 'no-store' || req.cache === 'reload') return;   // '최신 버전 받기' 같은 직접 새로 받기는 네트워크로
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;            // Firebase 로그인 · Firestore 는 그대로 네트워크
  if (/\/data\/foods-p-[0-9a-f]+\.txt$/.test(url.pathname)) {
    e.respondWith(caches.open(DATA).then(async cache => {
      const hit = await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      const res = await fetch(req);
      if (res && res.ok) {
        const olds = (await cache.keys()).filter(k => /\/data\/foods-p-/.test(k.url) && k.url !== req.url);
        await Promise.all(olds.map(k => cache.delete(k)));
        await cache.put(req, res.clone());
      }
      return res;
    }));
    return;
  }
  const nav = req.mode === 'navigate';
  if (nav && /\/work$/.test(url.pathname)) return;   // v167: /work → /work/ 로 넘기는 건 서버에 맡김
  e.respondWith(caches.open(VERSION).then(async cache => {
    const hit = await cache.match(nav ? (/\/work\/(index\.html)?$/.test(url.pathname) ? 'work/index.html' : 'index.html') : req, { ignoreSearch: true });   // v167: /work/ 은 업무 버전 화면
    if (hit) return hit;
    try {
      const res = await fetch(nav ? req : new Request(req, { cache: 'no-cache' }));
      if (res && res.ok && !nav) cache.put(req, res.clone());
      return res;
    } catch (err) {
      return new Response('오프라인이에요', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    }
  }));
});
