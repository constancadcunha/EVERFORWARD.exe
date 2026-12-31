const cacheName = 'everforward-shell-v3';
const shell = ['/manifest.webmanifest', '/icon-192.png', '/icon-512.png', '/countryside.jpg'];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    const page = await fetch('/', {cache:'reload'});
    if (!page.ok) throw new Error('App shell unavailable');
    const html = await page.clone().text();
    const bundled = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map(match=>match[1]);
    // Rooms load on demand, so keep every one of them for offline use.
    const rooms = await fetch('/rooms.json',{cache:'reload'}).then(response=>response.ok?response.json():[]).catch(()=>[]);
    await cache.addAll([...new Set([...shell,...bundled,...rooms])]);
    await cache.put('/',page);
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name=>name.startsWith('everforward-shell-')&&name!==cacheName).map(name=>caches.delete(name)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method!=='GET'||url.origin!==self.location.origin||url.pathname.startsWith('/api/')) return;
  if (request.mode==='navigate') {
    event.respondWith((async()=>{
      try {
        const response=await fetch(request);
        if(response.ok && url.pathname==='/' && response.headers.get('content-type')?.includes('text/html')) {
          const cache=await caches.open(cacheName);
          await cache.put('/',response.clone());
        }
        return response;
      } catch {
        return caches.match('/',{cacheName});
      }
    })());
  } else if (shell.includes(url.pathname)||url.pathname.startsWith('/assets/')||url.pathname.startsWith('/rooms/')||url.pathname.startsWith('/ocr/')) {
    event.respondWith((async()=>{
      const cached=await caches.match(request,{cacheName});
      if(cached)return cached;
      const response=await fetch(request);
      if(response.ok) {
        const cache=await caches.open(cacheName);
        await cache.put(request,response.clone());
      }
      return response;
    })());
  }
});

// The push itself is empty. Your browser's push service never sees what the notice is about.
self.addEventListener('push',event=>{
  event.waitUntil(self.registration.showNotification('EVERFORWARD.exe',{body:'Something is waiting in your workspace.',icon:'/icon-192.png',badge:'/icon-192.png',tag:'everforward-notice'}));
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  event.waitUntil((async()=>{
    const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const workspace=windows.find(client=>new URL(client.url).origin===self.location.origin);
    if(workspace){await workspace.focus();return;}
    await self.clients.openWindow('/#planner');
  })());
});
