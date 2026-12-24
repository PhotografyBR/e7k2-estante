const V="estante-v5";
const ARQ=["./","index.html","manifest.json","icon-180.png","icon-192.png","icon-512.png","capas/adriana-calcanhotto-p-blico.jpg","capas/at-the-gates-the-ghost-of-a-future-dead.jpg","capas/evergrey-in-search-of-truth.jpg","capas/fates-warning-parallels.jpg","capas/imminence-axis-mundi.jpg","capas/karnivool-in-verses.jpg","capas/khemmis-khemmis.jpg","capas/seventh-wonder-mercy-falls.jpg","capas/skindred-you-got-this.jpg","capas/soen-lotus.jpg","capas/spirit-adrift-infinite-illumination.jpg","capas/triosphere-oceans-above-stars-below.jpg","capas/trivium-crown-in-the-grave.jpg","capas/tungsten-ashes.jpg","capas/urne-setting-fire-to-the-sky.jpg"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(ARQ)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{
 if(e.request.method!=="GET")return;
 e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(V).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match("index.html"))));
});
