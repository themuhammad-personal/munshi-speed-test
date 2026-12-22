/* coi-serviceworker: GitHub Pages COOP/COEP header দিতে পারে না, তাই এই
   service worker প্রতিটা response-এ সেই header যোগ করে দেয়। তাতে পেজ
   cross-origin isolated হয়, SharedArrayBuffer পাওয়া যায়, আর
   onnxruntime-web WASM একাধিক core (thread) ব্যবহার করতে পারে।
   প্রথমবার চালু হলে পেজ একবার reload লাগে (index.html নিজেই করে)।
   ORT runtime ফাইল (ort-wasm-simd-threaded.*) cache-first রাখা হয় যাতে
   14.8 MB wasm বারবার ডাউনলোড না হয়। মডেলের ওজন index.html নিজের
   Cache Storage-এ রাখে, এখানে ছোঁয়া হয় না। */
'use strict';

function addHeaders(resp) {
  if (!resp || resp.status === 0) return resp;
  const headers = new Headers(resp.headers);
  headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  headers.set('Cross-Origin-Embedder-Policy', 'credentialless');
  headers.set('Cross-Origin-Resource-Policy', 'cross-origin');
  return new Response(resp.body, {
    status: resp.status,
    statusText: resp.statusText,
    headers: headers
  });
}

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.cache === 'only-if-cached' && req.mode !== 'same-origin') return;
  event.respondWith((async () => {
    const url = new URL(req.url);
    const isOrtRuntime = /ort-wasm-simd-threaded\.(wasm|mjs)$/.test(url.pathname);
    if (isOrtRuntime) {
      const cache = await caches.open('munshi-ort-v1');
      const hit = await cache.match(req);
      if (hit) return addHeaders(hit);
      const resp = await fetch(req);
      if (resp.ok && resp.status === 200) {
        try { await cache.put(req, resp.clone()); } catch (e) { /* cache না হলেও চলবে */ }
      }
      return addHeaders(resp);
    }
    const resp = await fetch(req);
    return addHeaders(resp);
  })());
});
