/* Keeps the site's files on the reader's device, so that a second visit has them at once and only asks what has changed. See "Files kept on the device" in docs/how-it-works.md.
   data/files.txt, made by the build, has a line for every file: its name, a fingerprint of what is in it, and its size. The browser asks for that list at every visit.
   A file is only ever used if its fingerprint is the one in the list, so nobody is left with an old version after a change. */
const HOME=new URL('./',self.location.href).href,LIST='data/files.txt',STORE='files',PAGES='pages',ROOM=250e6,PATIENCE=4000;
let list=null;

const read=t=>new Map(t.trim().split('\n').map(l=>{const[f,h,n]=l.split(' ');return[f,[h,+n]]}));
const print=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].slice(0,6).map(v=>v.toString(16).padStart(2,'0')).join('');
/* the network, unless it takes too long and there is something else to show */
const soon=(asked,other)=>Promise.race([asked,new Promise(ok=>setTimeout(ok,PATIENCE)).then(other).then(r=>r||asked)]).catch(async x=>{const r=await other();if(r)return r;throw x});

/* the list as it is now. Without a connection, the last one */
const fresh=()=>list=(async()=>{const kept=await caches.open(PAGES),r=await soon(fetch(HOME+LIST,{cache:'no-cache'}).then(async r=>{if(!r.ok)throw Error(r.status);await kept.put(HOME+LIST,r.clone());return r}),()=>kept.match(HOME+LIST));return read(await r.text())})();

/* an article's own page always comes from the network, unless there isn't one */
async function page(q){const kept=await caches.open(PAGES),at=q.url.split(/[?#]/)[0];
  return soon(fetch(at,{cache:'no-cache',redirect:'manual'}).then(r=>{if(r.ok)kept.put(at,r.clone());return r.ok||r.type==='opaqueredirect'?r:fetch(q)}),()=>kept.match(at)).catch(async x=>{const r=await kept.match(HOME);/* the front page can open any address */if(r)return r;throw x})}

const TYPE=f=>({js:'text/javascript',css:'text/css',json:'application/json',jpg:'image/jpeg',png:'image/png',webp:'image/webp',svg:'image/svg+xml',woff2:'font/woff2'})[f.split('.').pop()]||'application/octet-stream';
async function file(f,q){let L;try{L=await(list||fresh())}catch{list=null;return fetch(q)}
  const it=L.get(f);if(!it)return fetch(q);
  const kept=await caches.open(STORE),key=HOME+f+'?'+it[0],had=await kept.match(key);if(had)return had;
  /* the browser may still hold an older copy of its own, so look at what came before trusting it */
  for(const cache of['default','reload']){const r=await fetch(HOME+f,{cache});if(!r.ok)return r;const b=await r.arrayBuffer(),same=await print(b)===it[0],out=()=>new Response(b,{headers:{'content-type':r.headers.get('content-type')||TYPE(f)}});
    if(same)await kept.put(key,out()).catch(()=>{});/* no room left on the device */if(same||cache==='reload')return out()}}

/* what is no longer in the list goes, and beyond ROOM bytes so do the pictures and 3D data that came first */
async function tidy(){const L=await list,kept=await caches.open(STORE);let sum=0;const big=[];
  for(const q of await kept.keys()){const[f,h]=q.url.slice(HOME.length).split('?'),it=L.get(f);if(!it||it[0]!==h){await kept.delete(q);continue}sum+=it[1];if(/^(img|data\/.*\/)/.test(f))big.push([q,it[1]])}
  for(const[q,n]of big){if(sum<ROOM)break;await kept.delete(q);sum-=n}}

self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET'||!q.url.startsWith(HOME)||q.headers.has('range'))return;/* other people's servers are left alone */
  if(q.mode==='navigate'){fresh().catch(()=>{list=null});e.respondWith(page(q));return}
  const f=decodeURIComponent(q.url.slice(HOME.length).split(/[?#]/)[0]);if(f&&f!==LIST&&f!=='sw.js')e.respondWith(file(f,q))});
/* the page has settled: keep what it loaded before this was running, and clear up */
self.addEventListener('message',e=>{if(e.data?.keep)e.waitUntil((async()=>{const own=await caches.open(PAGES);for(const u of e.data.pages||[])await own.add(new Request(u,{cache:'no-cache'})).catch(()=>{});
  for(const u of e.data.keep)if(u.startsWith(HOME)){const f=decodeURIComponent(u.slice(HOME.length).split(/[?#]/)[0]);if(f!==LIST)await file(f,u).catch(()=>{})}await tidy().catch(()=>{})})())});
