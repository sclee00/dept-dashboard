// 업무대시보드 — 인터넷이 없어도(기내 등) 열리게: 대시보드 파일을 이 기기에 보관해 두는 서비스 워커.
// 인터넷이 되면 늘 새 파일을 받고(받은 것을 보관), 안 되면 보관해 둔 것으로 엽니다. 일정·메일 같은 데이터는
// 대시보드가 원래 이 기기에 저장해 두는 사본을 씁니다(구글 일정은 마지막으로 불러온 것).
const CACHE = 'dash-shell-v1';
const SHELL = ['./', './index.html', './config.js', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => {}))))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('dash-shell-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== self.location.origin) return;           // only the dashboard's own files; Google, Apps Script etc. go straight to the network
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      // network first (newest version), but give up after 6 s on a bad connection
      const r = await Promise.race([fetch(req), new Promise((_, rej) => setTimeout(() => rej(new Error('slow')), 6000))]);
      if (r && r.ok) cache.put(req.mode === 'navigate' ? './index.html' : req, r.clone()).catch(() => {});
      return r;
    } catch {
      const hit = await cache.match(req, { ignoreSearch: true }) || (req.mode === 'navigate' ? await cache.match('./index.html') : null);
      return hit || new Response('오프라인입니다.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    }
  })());
});
