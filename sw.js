const VERSION='65af707da9',FILES=[["./", "ecfc68261b84d5807f6abb515904615d3433d8d2884040e23c264c8a5bcba096"], ["manifest.webmanifest", "e30f95e437ceb3273d46d0e6e082498534572a5b28155b0d390e1b475f034188"], ["icons/apple-touch-icon.png", "dd260c3218d490c33ff43a21246f0f787b53f8059884aaf80cd526976abcc62a"], ["icons/favicon-32.png", "cbc57baf975efbb4cef431a2e0234c0c8358edd94163c6649899a6d291a483c6"], ["icons/icon-192.png", "9918dd2e73c6e289c4d62b9a14500eebd8f2941ea1d9de21070cbfa30abc851a"], ["icons/icon-512.png", "27efabefc4d17fcace4c70240df58c65841750e46085ca98cfdc632d76650fff"], ["icons/maskable-192.png", "abbd8704a23a8d7bf8892ebd975c82f5e0a742d468a5e66e56f863442203c8be"], ["icons/maskable-512.png", "cbf931be2c9856a5defa257937d0e32a88c0e91e10b7cf7e935de126707b3da2"]];
const PRE='konspekt-app-'+new URL(self.registration.scope).pathname+'-',CACHE=PRE+VERSION;
const url=p=>new URL(p,self.registration.scope).href;
const hex=async r=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',await r.arrayBuffer()))].map(b=>b.toString(16).padStart(2,'0')).join('');
async function fill(){
 const c=await caches.open(CACHE);
 for(const [p,h] of FILES){
  const r=await fetch(url(p),{cache:'reload'});
  if(!r.ok||r.redirected)throw new Error(p+': ответ '+r.status);
  if(await hex(r.clone())!==h)throw new Error(p+': файл другой версии');
  await c.put(url(p),r);
 }
}
const tell=async m=>(await clients.matchAll({includeUncontrolled:true})).forEach(x=>x.postMessage(m));
self.addEventListener('install',e=>e.waitUntil(fill().catch(async err=>{await caches.delete(CACHE);await tell({type:'FAIL',reason:String(err.message||err)});throw err})));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith(PRE)&&k!==CACHE)await caches.delete(k);
 await clients.claim();
})()));
self.addEventListener('fetch',e=>{
 const q=e.request,u=new URL(q.url);
 if(q.method!=='GET'||!u.href.startsWith(self.registration.scope))return;
 u.search='';u.hash='';
 const rel=u.href.slice(self.registration.scope.length),key=rel===''||rel==='index.html'?url('./'):u.href;
 e.respondWith(caches.open(CACHE).then(c=>c.match(key)).then(r=>r||fetch(q)));
});
self.addEventListener('message',e=>{
 if(e.data==='SKIP')self.skipWaiting();
 if(e.data==='CHECK')e.waitUntil((async()=>{
  const c=await caches.open(CACHE);let ok=true;
  for(const [p] of FILES)if(!await c.match(url(p)))ok=false;
  if(!ok)try{await fill();ok=true}catch(x){}
  e.source.postMessage({type:'STATE',ok,version:VERSION});
 })());
});
