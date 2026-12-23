const version = '__VERSION__';
const prefix = 'safarku-';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
async function lookup(request) {
  const keys = (await caches.keys()).filter((key) => key.startsWith(prefix) && !key.endsWith('-temp'));
  if (!keys.length) return fetch(request);
  const url = new URL(request.url);
  url.search = '';
  if (!url.pathname.endsWith('/') && !url.pathname.includes('.')) url.pathname += '/';
  if (url.pathname === '/paket.json') {
    try {
      return await fetch(request);
    } catch {
      /* Use the saved manifest offline. */
    }
  }
  keys.sort((a, b) => Number(b === prefix + version) - Number(a === prefix + version));
  let hit;
  for (const key of keys) {
    const cache = await caches.open(key);
    if (!(await cache.match('/paket.json'))) continue;
    hit = await cache.match(url.href);
    if (hit) break;
  }
  if (!hit) return fetch(request);
  const range = request.headers.get('range');
  if (!range) return hit;
  const parts = /^bytes=(\d+)-(\d*)$/.exec(range);
  if (!parts) return hit;
  const bytes = await hit.arrayBuffer();
  const start = Number(parts[1]);
  const end = parts[2] ? Math.min(Number(parts[2]), bytes.byteLength - 1) : bytes.byteLength - 1;
  if (start > end)
    return new Response(null, {
      status: 416,
      headers: { 'Content-Range': 'bytes */' + bytes.byteLength },
    });
  return new Response(bytes.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': hit.headers.get('Content-Type'),
      'Content-Range': 'bytes ' + start + '-' + end + '/' + bytes.byteLength,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes',
    },
  });
}
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin || req.cache === 'reload')
    return;
  event.respondWith(lookup(req).catch(() => fetch(req)));
});
