const CACHE='booga-v2';
const ASSETS=["./", "index.html", "manifest.webmanifest", "music.mp3", "favicon.ico", "icons/logo.svg", "icons/favicon-32.png", "icons/apple-touch-icon.png", "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-192.png", "icons/maskable-512.png", "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"];
const FONTS=['https://fonts.googleapis.com/css2?family=Montserrat:wght@600;700;800&display=swap','https://fonts.googleapis.com/css2?family=Anton&family=Barlow:wght@400;500;600;700&display=swap'];
// one missing file must not cancel the whole install, so each is cached on its own
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(CACHE),add=u=>c.add(u).catch(()=>console.warn('Not cached:',u));
await Promise.all(ASSETS.map(add));
await Promise.all(FONTS.map(async u=>{try{const r=await fetch(u);if(!r.ok)return;await c.put(u,r.clone());await Promise.all([...(await r.text()).matchAll(/url\((https:[^)]+)\)/g)].map(m=>add(m[1])))}catch(_){}}));
if(!await c.match(ASSETS[ASSETS.length-1]))throw new Error('3D library not cached, will retry');
await self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('booga-')&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
// Chrome asks for audio in byte ranges, so cached files must be able to answer with a slice
async function slice(req,res){const m=/bytes=(\d+)-(\d*)/.exec(req.headers.get('range'));if(!m||res.status!==200)return res;
const buf=await res.arrayBuffer(),a=+m[1],z=m[2]?Math.min(+m[2],buf.byteLength-1):buf.byteLength-1;
return new Response(buf.slice(a,z+1),{status:206,headers:{'Content-Type':res.headers.get('Content-Type')||'audio/mpeg','Content-Range':`bytes ${a}-${z}/${buf.byteLength}`,'Content-Length':String(z-a+1),'Accept-Ranges':'bytes'}})}
self.addEventListener('fetch',e=>{const req=e.request;if(req.method!=='GET')return;
e.respondWith((async()=>{const c=await caches.open(CACHE),page=req.mode==='navigate';
// open from the cache straight away, refresh it in the background for next launch
if(page){const net=fetch(req).then(async r=>{if(r.ok)await c.put(req.url,r.clone());return r});const hit=await c.match(req.url,{ignoreSearch:true})||await c.match('index.html');
if(hit){e.waitUntil(net.catch(()=>{}));return hit}return net}
let res=await c.match(req.url,{ignoreVary:true});
if(!res){res=await fetch(req);if(res.status===200&&/fonts\.(googleapis|gstatic)\.com/.test(req.url))c.put(req.url,res.clone())}
return req.headers.has('range')?slice(req,res):res})())});

// ----- daily 6am earnings notification -----
const money=n=>{for(const [v,u] of [[1e15,'Qa'],[1e12,'T'],[1e9,'B'],[1e6,'M'],[1e3,'K']])if(n>=v)return '$'+Math.floor(n/v*10)/10+u;return '$'+Math.floor(n)};
let busy=Promise.resolve();
const daily=()=>busy=busy.then(async()=>{const now=new Date(),h=now.getHours();if(h<6||h>=12||Notification.permission!=='granted')return;
const c=await caches.open('notify-data'),snap=await c.match('snap');if(!snap)return;const d=await snap.json(),today=now.toDateString(),last=await c.match('last');
if(!d.on||(last&&await last.text()===today))return;const total=d.cash+d.rate*Math.max(0,(now-d.at)/1000);if(total<1)return;
await self.registration.showNotification('Your brainrots have earned '+money(total)+' \u{1F4B0}',{body:'Tap to jump back in and collect it.',icon:'icons/icon-192.png',tag:'daily-earnings',data:'./'});
await c.put('last',new Response(today))}).catch(()=>{});
self.addEventListener('periodicsync',e=>{if(e.tag==='daily-earnings')e.waitUntil(daily())});
self.addEventListener('message',e=>{if(e.data==='daily-earnings')e.waitUntil(daily())});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window'}).then(w=>w.length?w[0].focus():clients.openWindow(e.notification.data)))});
