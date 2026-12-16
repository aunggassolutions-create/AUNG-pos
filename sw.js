// AUNG Gas Solutions POS v24-s67-dev16 Service Worker
// Development-only cache namespace. Production caches are never selected for deletion.
const CACHE_PREFIX = 'aung-gas-pos-dev-';
const CACHE_NAME = 'aung-gas-pos-dev-v24-s67-dev16';
const APP_SHELL = ['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./logo.png'];
const REQUIRED_SHELL = ['./','./index.html'];
const OPTIONAL_SHELL = APP_SHELL.filter(p => !REQUIRED_SHELL.includes(p));
self.addEventListener('install', event => {
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE_NAME);
    // Required app files must cache successfully. Optional branding/PWA assets
    // must not prevent the development app from installing when not packaged.
    await cache.addAll(REQUIRED_SHELL);
    await Promise.all(OPTIONAL_SHELL.map(async path => {
      try { await cache.add(path); } catch (e) { /* optional asset unavailable */ }
    }));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(k=>k.startsWith(CACHE_PREFIX)&&k!==CACHE_NAME).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('message', event => {
  if(event.data&&event.data.type==='SKIP_WAITING') event.waitUntil(self.skipWaiting());
});
self.addEventListener('fetch', event => {
  const req=event.request;
  if(req.method!=='GET') return;
  const url=new URL(req.url), scope=new URL(self.registration.scope);
  if(url.origin!==scope.origin||!url.href.startsWith(scope.href)) return;
  if(url.hostname==='script.google.com'||url.hostname==='script.googleusercontent.com') return;
  const isShell=APP_SHELL.some(p=>new URL(p,scope).href===url.href)||url.pathname.endsWith('/index.html')||url.pathname.endsWith('/manifest.webmanifest')||url.pathname.endsWith('/icon-192.png')||url.pathname.endsWith('/icon-512.png')||url.pathname.endsWith('/logo.png');
  if(!isShell) return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE_NAME);
    try { const res=await fetch(req,{cache:'no-store'}); if(res&&res.ok) await cache.put(req,res.clone()); return res; }
    catch(e){ const hit=await cache.match(req)||await cache.match('./index.html'); return hit||new Response('AUNG POS offline: app shell is not cached.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}}); }
  })());
});
