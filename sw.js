// sw.js — Service Worker (v1.1)
const CACHE = 'nexus-pwa-v3';
const ASSETS = [
    './',
    './index.html',
    './style.css',
    './script.js',
    './img/logos/NEXUS%20DIGITAL.png',
    './img/bg/fondo_tarjeta_digital_web.png'
];
const OPTIONAL_ASSETS = [
    'https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600;700;800&display=swap',
    'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css'
];

self.addEventListener('install', event => {
    event.waitUntil((async () => {
        const cache = await caches.open(CACHE);
        // Core local files are mandatory; a missing optional CDN must not cancel offline installation.
        await cache.addAll(ASSETS);
        await Promise.allSettled(OPTIONAL_ASSETS.map(asset => cache.add(asset)));
        await self.skipWaiting();
    })());
});

self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(keys =>
            Promise.all(keys.filter(key => key.startsWith('nexus-pwa-') && key !== CACHE).map(key => caches.delete(key)))
        ).then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', event => {
    if (event.request.method !== 'GET') return;
    event.respondWith(
        caches.match(event.request).then(cached => {
            const fresh = fetch(event.request).then(response => {
                if (response && response.status === 200 && response.type !== 'opaque') {
                    const clone = response.clone();
                    caches.open(CACHE).then(cache => cache.put(event.request, clone));
                }
                return response;
            }).catch(() => cached || Response.error());
            return cached || fresh;
        })
    );
});
