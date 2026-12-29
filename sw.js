/* ======================================================================
   Mofit service worker — Workbox 7 (MIT, vendored in wb/, no CDN needed).
   - App shell precached at install (revisioned by the cache tag V)
   - Navigations: NetworkFirst, falls back to the precached shell offline
   - Same-origin + CDN static assets: StaleWhileRevalidate
   - Supabase API calls are never cached (no route matches them)
   If Workbox fails to load, the worker stays a passthrough (no caching).
   ====================================================================== */
importScripts("wb/workbox-sw.js");
const V="20261229-lightclient1";
const SHELL0=["index.html","popups.js?v=20261229-lightclient1","wow-b.js?v=20261229-lightclient1","wow-c.js?v=20261229-lightclient1","wow-d.js?v=20261229-lightclient1","wow-e.js?v=20261229-lightclient1","wow-f.js?v=20261229-lightclient1","mf-load.js?v=20261229-lightclient1","mf-2080.js?v=2080b","mf-2081.js?v=2081a","mf-2082.js?v=2082a","mf-b/boot.js?v=20261229-lightclient1","mf-b/common.js?v=20261229-lightclient1","mf-b/home.js?v=20261229-lightclient1","index.html","index.html","index.html","index.html","index.html","index.html","fonts/Alexandria-arabic-400.woff2","fonts/Alexandria-latin-400.woff2","fonts/SairaEC-latin-600.woff2","fonts/SairaEC-latin-700.woff2","bundle.css?v=splashdesk2-20261219","mf-glass.css?v=glass5-20261223","mf-b2-forge.css?v=b2-forge-20261223a","mf-ember.css?v=ember1","mf-typo.css?v=typo1","splash.css?v=splash6","splash-base-900.webp","splash-base-1080.webp","splash-wm.webp","ironink.css?v=ironink-20261202a","vital.css?v=vital-20261203a","chatpop.css?v=chatpop-20261203a","cine.css?v=20261201-ghfix2","logolife.css?v=20261201-ghfix2","alive.css?v=alive-20261219a","graffiti.css?v=graffiti-20261219a","styles.css?v=qtyedit-20261209c","design.css?v=lightfix20261208","fonts.css?v=gym20261127","mofit-tokens.css?v=gym20261127","mofit-look.css?v=gym20261127","mofit-home.css?v=gym20261127","mofit-breathe.css?v=gym20261127","mofit-warn.css?v=gym20261127","mofit-contrast.css?v=gym20261127","mofit-habits.css?v=habits-20261127","logo.css?v=logointro-20261127","skeleton.css?v=skellabel-20261129","attract.css?v=pack-20261127","fonts/Anton-400-latin.woff2","fonts/Changa-700-arabic.woff2","fonts/Changa-700-latin.woff2","fonts/IBMPlexSansArabic-400-arabic.woff2","fonts/IBMPlexSansArabic-400-latin.woff2","fonts/IBMPlexSansArabic-600-arabic.woff2","fonts/IBMPlexSansArabic-600-latin.woff2","fonts/IBMPlexSansArabic-700-arabic.woff2","fonts/IBMPlexSansArabic-700-latin.woff2","fonts/Outfit-600-latin.woff2","icons-anim.css?v=gym20261127","coachshell.css?v=bootfix1-20261215","dark.css?v=ghfix2-20261201","brand.css?v=brand-20261127","vendor/swiper-bundle.min.css","lottie-star.json","lottie-dumbbell.json","manifest.json","icon.svg","icon-192.png","icon-512.png","apple-touch-icon.png","icon-maskable-512.png","wow-f.css?v=wowf20261129a","wow-c.css?v=wowc20261129a","wow-d.css?v=wowd20261129a","wow-b.css?v=wowb20261129b","wow-e.css?v=wowe20261129a","pfx.css?v=pfx20261129a","exdb/img/Barbell_Deadlift_0.webp","404.html","mf-b/coach.js?v=20261229-lightclient1","mf-b/train.js?v=20261229-lightclient1","mf-b/food.js?v=20261229-lightclient1","mf-b/habits.js?v=20261229-lightclient1","mf-b/body.js?v=20261229-lightclient1","mf-b/form.js?v=20261229-lightclient1","mf-b/ai.js?v=20261229-lightclient1","mf-b2-phone.css?v=phonefix-20261223d","mf-2080.css?v=2080b","mf-2081.css?v=2081a","mf-2082.css?v=2082a","mf-grid.css?v=grid2","mf-nocard.css?v=nc2","mf-nocard-app.css?v=nca5","mf-v11.css?v=v11a","mf-surface.css?v=sfc1","mf-lightfix.css?v=light6-20261225","mf-meas.css?v=meas1","fonts/Alexandria-vietnamese-400.woff2","fonts/Alexandria-latin-ext-400.woff2","fonts/SairaEC-vietnamese-600.woff2","fonts/SairaEC-latin-ext-600.woff2","fonts/SairaEC-vietnamese-700.woff2","fonts/SairaEC-latin-ext-700.woff2","graffiti/spot-a.webp","graffiti/ll-brand.webp","graffiti/logo-big.webp","graffiti/logo-big-wheel.webp","alive/logo-alive.webp","alive/logo-layer-m.webp","alive/logo-layer-f.webp","alive/logo-layer-t.webp","mf-light.css?v=lightclient1","mf-b2-forge.css?v=lightclient1","mf-b2-phone.css?v=lightclient1","mf-typo.css?v=lightclient1","mf-meas.css?v=lightclient1","mf-light.css?v=lightclient2"];
/* First screen: what the login page and the app frame need to open with no network.
   Everything else is warmed in the background after install (see warmRest). */
const SHELL_CORE=["index.html","mf-load.js?v=20261229-lightclient1","mf-2080.js?v=2080b","mf-2081.js?v=2081a","mf-2082.js?v=2082a","mf-b/boot.js?v=20261229-lightclient1","mf-b/common.js?v=20261229-lightclient1","mf-b/home.js?v=20261229-lightclient1","index.html","index.html","index.html","index.html","index.html","index.html","fonts/Alexandria-arabic-400.woff2","fonts/Alexandria-latin-400.woff2","fonts/SairaEC-latin-600.woff2","fonts/SairaEC-latin-700.woff2","bundle.css?v=splashdesk2-20261219","mf-glass.css?v=glass5-20261223","mf-b2-forge.css?v=b2-forge-20261223a","mf-ember.css?v=ember1","mf-lightfix.css?v=light6-20261225","mf-typo.css?v=typo1","splash.css?v=splash6","splash-base-900.webp","splash-base-1080.webp","splash-wm.webp","ironink.css?v=ironink-20261202a","vital.css?v=vital-20261203a","chatpop.css?v=chatpop-20261203a","cine.css?v=20261201-ghfix2","logolife.css?v=20261201-ghfix2","alive.css?v=alive-20261219a","graffiti.css?v=graffiti-20261219a","styles.css?v=qtyedit-20261209c","design.css?v=lightfix20261208","fonts.css?v=gym20261127","mofit-tokens.css?v=gym20261127","mofit-look.css?v=gym20261127","mofit-home.css?v=gym20261127","mofit-breathe.css?v=gym20261127","mofit-warn.css?v=gym20261127","mofit-contrast.css?v=gym20261127","mofit-habits.css?v=habits-20261127","logo.css?v=logointro-20261127","skeleton.css?v=skellabel-20261129","attract.css?v=pack-20261127","fonts/Anton-400-latin.woff2","fonts/Changa-700-arabic.woff2","fonts/Changa-700-latin.woff2","fonts/IBMPlexSansArabic-400-arabic.woff2","fonts/IBMPlexSansArabic-400-latin.woff2","fonts/IBMPlexSansArabic-600-arabic.woff2","fonts/IBMPlexSansArabic-600-latin.woff2","fonts/IBMPlexSansArabic-700-arabic.woff2","fonts/IBMPlexSansArabic-700-latin.woff2","fonts/Outfit-600-latin.woff2","icons-anim.css?v=gym20261127","coachshell.css?v=bootfix1-20261215","dark.css?v=ghfix2-20261201","brand.css?v=brand-20261127","vendor/swiper-bundle.min.css","lottie-star.json","lottie-dumbbell.json","manifest.json","icon.svg","icon-192.png","icon-512.png","apple-touch-icon.png","icon-maskable-512.png","wow-f.css?v=wowf20261129a","wow-c.css?v=wowc20261129a","wow-d.css?v=wowd20261129a","wow-b.css?v=wowb20261129b","wow-e.css?v=wowe20261129a","pfx.css?v=pfx20261129a","exdb/img/Barbell_Deadlift_0.webp","404.html","mf-b2-phone.css?v=phonefix-20261223d","mf-2080.css?v=2080b","mf-2081.css?v=2081a","mf-2082.css?v=2082a","mf-grid.css?v=grid2","mf-nocard.css?v=nc2","mf-nocard-app.css?v=nca5","mf-v11.css?v=v11a","mf-surface.css?v=sfc1","mf-meas.css?v=meas1","fonts/Alexandria-vietnamese-400.woff2","fonts/Alexandria-latin-ext-400.woff2","fonts/SairaEC-vietnamese-600.woff2","fonts/SairaEC-latin-ext-600.woff2","fonts/SairaEC-vietnamese-700.woff2","fonts/SairaEC-latin-ext-700.woff2","graffiti/spot-a.webp","graffiti/ll-brand.webp","graffiti/logo-big.webp","graffiti/logo-big-wheel.webp","alive/logo-alive.webp","alive/logo-layer-m.webp","alive/logo-layer-f.webp","alive/logo-layer-t.webp","mf-light.css?v=lightclient1","mf-b2-forge.css?v=lightclient1","mf-b2-phone.css?v=lightclient1","mf-typo.css?v=lightclient1","mf-meas.css?v=lightclient1","mf-light.css?v=lightclient2"];
const SHELL_REST=SHELL0.filter(u=>SHELL_CORE.indexOf(u)<0);

/* Fill the rest of the shell in the background, a few files at a time, so a first
   visit does not pay for the whole app before the login screen can paint. */
async function warmRest(){
  try{
    const conn=self.navigator&&self.navigator.connection;
    if(conn&&(conn.saveData||/2g|3g/.test(conn.effectiveType||""))) return;
    const cache=await caches.open("mofit-static-"+V);
    for(let i=0;i<SHELL_REST.length;i+=6){
      await Promise.all(SHELL_REST.slice(i,i+6).map(async u=>{
        try{ if(await cache.match(u)) return; const r=await fetch(u); if(r&&r.ok) await cache.put(u,r.clone()); }catch(_){ }
      }));
      await new Promise(r=>setTimeout(r,250));
    }
  }catch(_){ }
}

const SHELL=SHELL_CORE;
if(self.workbox){
  const wb=self.workbox;
  wb.setConfig({modulePathPrefix:"wb/"});
  wb.precaching.precacheAndRoute(SHELL.map(u=>({url:u,revision:V})));
  wb.precaching.cleanupOutdatedCaches();
  /* /prices and /form are plain public pages, not the app: never answer them with
     the cached app shell (NetworkFirst would do exactly that on a slow first load).
     Registered before the navigation route, because routes match in order. */
  const PLAIN=/^\/(prices|form)(\/|$)/;
  wb.routing.registerRoute(({request,url})=>request.mode==="navigate"&&PLAIN.test(url.pathname),
    new wb.strategies.NetworkOnly());
  wb.routing.registerRoute(({request})=>request.mode==="navigate",
    new wb.strategies.NetworkFirst({cacheName:"mofit-pages-"+V,networkTimeoutSeconds:3}));
  /* Offline navigation with no cached page yet: answer with the precached index.html
     so the shell opens instead of the browser's offline error. */
  wb.routing.setCatchHandler(async ({event})=>{
    if(event.request.mode==="navigate"){
      if(PLAIN.test(new URL(event.request.url).pathname)) return Response.error();  /* no shell for the plain pages */
      const key=wb.precaching.getCacheKeyForURL("index.html");
      const hit=key?await caches.match(key):null;
      if(hit) return hit;
    }
    return Response.error();
  });
  wb.routing.registerRoute(({url})=>/cdn\.jsdelivr\.net\/npm\/@mediapipe\/tasks-vision@1\.2\.3\//.test(url.href)||/storage\.googleapis\.com\/mediapipe-models\/pose_landmarker\//.test(url.href),
    new wb.strategies.CacheFirst({cacheName:"mofit-pose-v1"}));
  wb.routing.registerRoute(({url,request})=>request.method==="GET"&&(url.origin===location.origin||/jsdelivr|googleapis|gstatic/.test(url.hostname)),
    new wb.strategies.StaleWhileRevalidate({cacheName:"mofit-static-"+V}));
  self.addEventListener("install",e=>self.skipWaiting());
  self.addEventListener("activate",e=>{
    e.waitUntil(warmRest());
    e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.indexOf("mofit-")===0&&k.indexOf("mofit-pose")!==0&&k.indexOf(V)===-1).map(k=>caches.delete(k)))).then(()=>self.clients.claim()).then(()=>self.clients.matchAll({type:"window"})).then(cs=>cs.forEach(c=>c.postMessage({type:"mofit-sw-activated",V:V+"-act"}))));
  });
}

/* web push: show the notification, then focus/open the app on tap */
self.addEventListener("push",e=>{
  let d={}; try{ d=e.data?e.data.json():{}; }catch(_){ }
  e.waitUntil(self.registration.showNotification(d.title||"Mofit",{
    body:d.body||"", icon:"icon-192.png", badge:"icon-192.png",
    tag:d.tag||"mofit", dir:"rtl", lang:"ar",
    data:{url:(d.url||"./")}
  }));
});
self.addEventListener("notificationclick",e=>{
  e.notification.close();
  const url=(e.notification.data&&e.notification.data.url)||"./";
  e.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(list=>{
    for(const c of list){ if("focus" in c) return c.focus(); }
    return clients.openWindow(url);
  }));
});
