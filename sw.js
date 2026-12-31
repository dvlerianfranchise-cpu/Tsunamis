const CACHE='booga-v1';
const ASSETS=["./", "index.html", "manifest.webmanifest", "music.mp3", "favicon.ico", "icons/logo.svg", "icons/favicon-32.png", "icons/apple-touch-icon.png", "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-192.png", "icons/maskable-512.png", "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('booga-')&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
// Chrome asks for audio in byte ranges, so cached files must be able to answer with a slice
async function slice(req,res){const m=/bytes=(\d+)-(\d*)/.exec(req.headers.get('range'));if(!m||res.status!==200)return res;
const buf=await res.arrayBuffer(),a=+m[1],z=m[2]?Math.min(+m[2],buf.byteLength-1):buf.byteLength-1;
return new Response(buf.slice(a,z+1),{status:206,headers:{'Content-Type':res.headers.get('Content-Type')||'audio/mpeg','Content-Range':`bytes ${a}-${z}/${buf.byteLength}`,'Content-Length':String(z-a+1),'Accept-Ranges':'bytes'}})}
self.addEventListener('fetch',e=>{const req=e.request;if(req.method!=='GET')return;
e.respondWith((async()=>{const c=await caches.open(CACHE),page=req.mode==='navigate';
if(page){try{const r=await fetch(req);if(r.ok)c.put('index.html',r.clone());return r}catch(_){return c.match('index.html')}}
let res=await c.match(req.url);
if(!res){res=await fetch(req);if(res.status===200&&/fonts\.(googleapis|gstatic)\.com/.test(req.url))c.put(req.url,res.clone())}
return req.headers.has('range')?slice(req,res):res})())});
