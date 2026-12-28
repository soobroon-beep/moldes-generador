const C='moldes-v36',F=['./','index.html','motor.js','dibujo.js','vectorial.js','cambios.js','dictado.js','banco.js','pesos.js','lectura.js','tacitas.js','detector.js','objetos.js','formas.js','reconstruir.js','regalos.js','corona.js','filtros.js','taller.js','perfiles.js','capas.js','gorro.js','referencias.js','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x!=='recortador-2').map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||/openai\.com|anthropic\.com|googleapis\.com$/.test(u.hostname)&&!/fonts/.test(u.hostname))return;
  // el recortador pesa 56 MB: se baja una sola vez
  if(u.origin===location.origin&&u.pathname.includes('/sam/'))return e.respondWith(caches.open('recortador-2').then(c=>c.match(e.request).then(m=>m||fetch(e.request).then(r=>{if(r.ok)c.put(e.request,r.clone());return r}))));
  e.respondWith(fetch(e.request).then(r=>{if(r.ok&&(u.origin===location.origin||/cdnjs|fonts/.test(u.hostname))){const c=r.clone();caches.open(C).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request)))});
