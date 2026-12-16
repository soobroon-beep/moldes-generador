const C='moldes-v24',F=['./','index.html','pesos.js','lectura.js','tacitas.js','detector.js','objetos.js','formas.js','reconstruir.js','regalos.js','corona.js','filtros.js','taller.js','perfiles.js','capas.js','gorro.js','referencias.js','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.hostname==='api.openai.com')return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok&&(u.origin===location.origin||/cdnjs|fonts/.test(u.hostname))){const c=r.clone();caches.open(C).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request)))});
