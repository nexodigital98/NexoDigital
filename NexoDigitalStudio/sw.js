const CACHE_NAME="nexodigital-studio-v7";
const CORE_ASSETS=["./","./index.html","./studio.css","./core.mjs","./legacy-adapter.mjs","./legacy-publish.mjs","./history.mjs","./render.mjs","./site-content.mjs","./site-utils.mjs","./store.mjs","./exporter.mjs","./editor.mjs","./cloud.html","./cloud.css","./cloud.mjs","./cloud-client.mjs","./public.html","./public.css","./public.mjs","./qrcode.min.js","./manifest.webmanifest","./sw.js"];
self.addEventListener("install",event=>event.waitUntil((async()=>{const cache=await caches.open(CACHE_NAME);await cache.addAll(CORE_ASSETS);await self.skipWaiting()})()));
self.addEventListener("activate",event=>event.waitUntil((async()=>{const keys=await caches.keys();await Promise.all(keys.filter(key=>key.startsWith("nexodigital-studio-")&&key!==CACHE_NAME).map(key=>caches.delete(key)));await self.clients.claim()})()));
self.addEventListener("fetch",event=>{
 const request=event.request;if(request.method!=="GET")return;const url=new URL(request.url);if(url.origin!==self.location.origin)return;if(url.pathname.startsWith("/.netlify/functions/")||url.pathname==="/.netlify/functions")return;
 if(request.mode==="navigate"){event.respondWith((async()=>{const cache=await caches.open(CACHE_NAME);try{const response=await fetch(request);if(response.ok)await cache.put(request,response.clone());return response}catch{return await cache.match(request)||await cache.match("./index.html")||Response.error()}})());return}
 event.respondWith((async()=>{const cache=await caches.open(CACHE_NAME),cached=await cache.match(request);if(cached)return cached;try{const response=await fetch(request);if(response.ok&&response.type==="basic")await cache.put(request,response.clone());return response}catch{return cached||Response.error()}})());
});
