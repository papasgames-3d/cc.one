const CACHE = 'cookie-clicker-cache-v2';
const WARM = ['/', '/game.html', '/editorial/site.css', '/editorial/cookie.svg', '/style.css?v=2.050', '/main.js?v=2.058', '/showads.js', '/base64.js', '/img/favicon.ico', '/snd/tick.mp3'];
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.allSettled(WARM.map(url => cache.add(new Request(url, {cache:'reload'}))));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await caches.delete('cookie-clicker-cache-v1');
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const fresh = async () => {
      const response = await fetch(request);
      if (response.ok && response.type === 'basic') await cache.put(request, response.clone()).catch(() => {});
      return response;
    };
    try {
      if (request.mode === 'navigate' || url.pathname.startsWith('/editorial/') || url.pathname === '/robots.txt' || url.pathname === '/sitemap.xml') return await fresh();
      return (await cache.match(request)) || await fresh();
    } catch {
      return (await cache.match(request)) || Response.error();
    }
  })());
});
self.addEventListener('message', event => {
  if (!event.data || event.data.action !== 'backupSave') return;
  event.waitUntil((async () => {
    const cache = await caches.open('cookie-save-backup');
    const response = new Response(String(event.data.saveData), {headers:{'Content-Type':'text/plain'}});
    await cache.put('/save-' + Date.now(), response);
    const clients = await self.clients.matchAll();
    clients.forEach(client => client.postMessage({action:'saveBackup', data:event.data.saveData}));
  })());
});
