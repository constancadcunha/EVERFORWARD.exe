const cacheName = 'everforward-shell-v6';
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
    // The small icons and the typeface are named inside the style sheets.
    const inside = (await Promise.all(bundled.filter(name=>name.endsWith('.css')).map(name=>fetch(name).then(response=>response.text())))).flatMap(text=>[...text.matchAll(/url\(["']?(\/assets\/[^"')]+)/g)].map(match=>match[1]));
    await cache.addAll([...new Set([...shell,...bundled,...inside,...rooms])]);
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
      // A file in /assets/ has a new name whenever it changes, so the kept one is always right. A painting keeps its name,
      // so the server is asked first, and the kept one is for when there is no connection.
      const named=url.pathname.startsWith('/assets/')||url.pathname.startsWith('/ocr/');
      if(cached&&named)return cached;
      let response;
      try { response=await fetch(request); } catch(error) { if(cached)return cached; throw error; }
      if(!response.ok&&cached)return cached;
      // A page sent in place of a missing picture is never kept.
      if(response.ok&&!response.headers.get('content-type')?.includes('text/html')) {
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
