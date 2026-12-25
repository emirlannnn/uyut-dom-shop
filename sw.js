// UiGo: работа как приложение. Сначала сеть, без сети — сохранённая копия.
const C='uigo-v10';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(['./','index.html','shop-core.js','firebase-config.js','manifest.webmanifest','icons/icon-192.png','fonts/golos-cyrillic.woff2','fonts/golos-latin.woff2']).catch(()=>{})))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin||r.headers.has('range')||/\.(mp4|mov|webm)$/i.test(new URL(r.url).pathname))return;
 const fresh=r.mode==='navigate'||/\/(index\.html)?$|\.js$/.test(new URL(r.url).pathname);
 e.respondWith((fresh?fetch(r,{cache:'no-cache'}):fetch(r)).then(res=>{if(res.ok){const cp=res.clone();caches.open(C).then(c=>c.put(r,cp))}return res}).catch(()=>caches.match(r).then(m=>m||caches.match('./'))))});
self.addEventListener('notificationclick',e=>{e.notification.close();const u=(e.notification.data&&e.notification.data.url)||'./';
 e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{for(const c of l){if('focus' in c)return c.focus()}return self.clients.openWindow(u)}))});
