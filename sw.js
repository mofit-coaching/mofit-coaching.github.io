/* ======================================================================
   Mofit service worker — Workbox 7 (MIT, vendored in wb/, no CDN needed).

   Dec 29 reliability pass. The shell used to be precached by Workbox, whose
   install fetches every URL in the list and fails the WHOLE install when one
   of them fails. That list is 116 entries: on a phone on a weak connection the
   worker often never installed, so no shell was ever cached, and a navigation
   with no network ended on Safari's own page ("يتعذّر فتح هذه الصفحة").

   Now:
   · install caches two small files (index.html and offline.html), each in its
     own try/catch, and can never fail. The rest of the shell is warmed in the
     background and retried on later activations and navigations.
   · the shell HTML lives in a cache that is NOT versioned, so a build change
     cannot leave a phone with no shell. A new build's index.html waits as
     "index.next" until the files it boots are cached, then takes over — an
     update never swaps in a shell that cannot open.
   · every navigation ends on a page: cached page → cached shell →
     offline.html → a page generated here. Never Response.error().
   · navigations are keyed by path, so /?b=<build> (the self-heal reload) and
     /?tab=food find the cached page instead of missing it.
   · same-origin + CDN static assets: StaleWhileRevalidate
   · Supabase API calls are never cached (no route matches them)
   ====================================================================== */
importScripts("wb/workbox-sw.js");
const V="20270102-planstate1";
const SHELL0=["index.html","popups.js?v=20270102-planstate1","wow-b.js?v=20270102-planstate1","wow-c.js?v=20270102-planstate1","wow-d.js?v=20270102-planstate1","wow-e.js?v=20270102-planstate1","wow-f.js?v=20270102-planstate1","mf-load.js?v=20270102-planstate1","mf-2080.js?v=2080b","mf-2081.js?v=2081a","mf-2082.js?v=2082a","mf-b/boot.js?v=20270102-planstate1","mf-b/common.js?v=20270102-planstate1","mf-b/home.js?v=20270102-planstate1","index.html","index.html","index.html","index.html","index.html","index.html","fonts/Alexandria-arabic-400.woff2","fonts/Alexandria-latin-400.woff2","fonts/SairaEC-latin-600.woff2","fonts/SairaEC-latin-700.woff2","bundle.css?v=planrow6-20261231","mf-glass.css?v=glass5-20261223","mf-b2-forge.css?v=b2-forge-20261223a","mf-ember.css?v=ember1","mf-typo.css?v=typo1","splash.css?v=splash6","splash-base-900.webp","splash-base-1080.webp","splash-wm.webp","ironink.css?v=ironink-20261202a","vital.css?v=vital-20261203a","chatpop.css?v=chatpop-20261203a","cine.css?v=20261201-ghfix2","logolife.css?v=20261201-ghfix2","alive.css?v=alive-20261219a","graffiti.css?v=graffiti-20261219a","styles.css?v=qtyedit-20261209c","design.css?v=lightfix20261208","fonts.css?v=gym20261127","mofit-tokens.css?v=gym20261127","mofit-look.css?v=gym20261127","mofit-home.css?v=gym20261127","mofit-breathe.css?v=gym20261127","mofit-warn.css?v=gym20261127","mofit-contrast.css?v=gym20261127","mofit-habits.css?v=habits-20261127","logo.css?v=logointro-20261127","skeleton.css?v=skellabel-20261129","attract.css?v=pack-20261127","fonts/Anton-400-latin.woff2","fonts/Changa-700-arabic.woff2","fonts/Changa-700-latin.woff2","fonts/IBMPlexSansArabic-400-arabic.woff2","fonts/IBMPlexSansArabic-400-latin.woff2","fonts/IBMPlexSansArabic-600-arabic.woff2","fonts/IBMPlexSansArabic-600-latin.woff2","fonts/IBMPlexSansArabic-700-arabic.woff2","fonts/IBMPlexSansArabic-700-latin.woff2","fonts/Outfit-600-latin.woff2","icons-anim.css?v=gym20261127","coachshell.css?v=bootfix1-20261215","dark.css?v=ghfix2-20261201","brand.css?v=brand-20261127","vendor/swiper-bundle.min.css","lottie-star.json","lottie-dumbbell.json","manifest.json","icon.svg","icon-192.png","icon-512.png","apple-touch-icon.png","icon-maskable-512.png","wow-f.css?v=wowf20261129a","wow-c.css?v=wowc20261129a","wow-d.css?v=wowd20261129a","wow-b.css?v=wowb20261129b","wow-e.css?v=wowe20261129a","pfx.css?v=pfx20261129a","exdb/img/Barbell_Deadlift_0.webp","404.html","mf-b/coach.js?v=20270102-planstate1","mf-b/train.js?v=20270102-planstate1","mf-b/food.js?v=20270102-planstate1","mf-b/habits.js?v=20270102-planstate1","mf-b/body.js?v=20270102-planstate1","mf-b/form.js?v=20270102-planstate1","mf-b/ai.js?v=20270102-planstate1","mf-b2-phone.css?v=phonefix-20261223d","mf-2080.css?v=2080c","mf-2081.css?v=2081a","mf-2082.css?v=2082a","mf-grid.css?v=grid2","mf-nocard.css?v=nc2","mf-nocard-app.css?v=nca5","mf-v11.css?v=v11a","mf-surface.css?v=sfc1","mf-lightfix.css?v=light6-20270101","mf-meas.css?v=meas1","fonts/Alexandria-vietnamese-400.woff2","fonts/Alexandria-latin-ext-400.woff2","fonts/SairaEC-vietnamese-600.woff2","fonts/SairaEC-latin-ext-600.woff2","fonts/SairaEC-vietnamese-700.woff2","fonts/SairaEC-latin-ext-700.woff2","graffiti/spot-a.webp","graffiti/ll-brand.webp","graffiti/logo-big.webp","graffiti/logo-big-wheel.webp","alive/logo-alive.webp","alive/logo-layer-m.webp","alive/logo-layer-f.webp","alive/logo-layer-t.webp","mf-light.css?v=lightstates3","mf-b2-forge.css?v=lightclient1","mf-b2-phone.css?v=lightclient1","mf-typo.css?v=lightclient1","mf-meas.css?v=lightclient1","mf-light.css?v=lightstates3","mf-food.css?v=foodsearch1","mf-food.css?v=foodsearch2","mf-light.css?v=lightstates3","motionlab.css?v=20261231-planrow6","motionlab.css?v=20261231-planrow6","motionlab.css?v=20261231-planrow6","motionlab.css?v=20261231-planrow6","motionlab.css?v=20261231-planrow6","mf-meas.css?v=20261231-navlabel3","motionlab.css?v=20261231-planrow6","motionlab.css?v=20261231-planrow6","mf-b/supps.js?v=20270102-planstate1","mf-b/motion.js?v=20270102-planstate1","mf-lightfix.css?v=light6-20270101b","mf-light.css?v=lightstates4","mf-light.css?v=lightstates5"];
const SHELL_CORE=["index.html","mf-load.js?v=20270102-planstate1","mf-2080.js?v=2080b","mf-2081.js?v=2081a","mf-2082.js?v=2082a","mf-b/boot.js?v=20270102-planstate1","mf-b/common.js?v=20270102-planstate1","mf-b/home.js?v=20270102-planstate1","index.html","index.html","index.html","index.html","index.html","index.html","fonts/Alexandria-arabic-400.woff2","fonts/Alexandria-latin-400.woff2","fonts/SairaEC-latin-600.woff2","fonts/SairaEC-latin-700.woff2","bundle.css?v=planrow6-20261231","mf-glass.css?v=glass5-20261223","mf-b2-forge.css?v=b2-forge-20261223a","mf-ember.css?v=ember1","mf-lightfix.css?v=light6-20270101","mf-typo.css?v=typo1","splash.css?v=splash6","splash-base-900.webp","splash-base-1080.webp","splash-wm.webp","ironink.css?v=ironink-20261202a","vital.css?v=vital-20261203a","chatpop.css?v=chatpop-20261203a","cine.css?v=20261201-ghfix2","logolife.css?v=20261201-ghfix2","alive.css?v=alive-20261219a","graffiti.css?v=graffiti-20261219a","styles.css?v=qtyedit-20261209c","design.css?v=lightfix20261208","fonts.css?v=gym20261127","mofit-tokens.css?v=gym20261127","mofit-look.css?v=gym20261127","mofit-home.css?v=gym20261127","mofit-breathe.css?v=gym20261127","mofit-warn.css?v=gym20261127","mofit-contrast.css?v=gym20261127","mofit-habits.css?v=habits-20261127","logo.css?v=logointro-20261127","skeleton.css?v=skellabel-20261129","attract.css?v=pack-20261127","fonts/Anton-400-latin.woff2","fonts/Changa-700-arabic.woff2","fonts/Changa-700-latin.woff2","fonts/IBMPlexSansArabic-400-arabic.woff2","fonts/IBMPlexSansArabic-400-latin.woff2","fonts/IBMPlexSansArabic-600-arabic.woff2","fonts/IBMPlexSansArabic-600-latin.woff2","fonts/IBMPlexSansArabic-700-arabic.woff2","fonts/IBMPlexSansArabic-700-latin.woff2","fonts/Outfit-600-latin.woff2","icons-anim.css?v=gym20261127","coachshell.css?v=bootfix1-20261215","dark.css?v=ghfix2-20261201","brand.css?v=brand-20261127","vendor/swiper-bundle.min.css","lottie-star.json","lottie-dumbbell.json","manifest.json","icon.svg","icon-192.png","icon-512.png","apple-touch-icon.png","icon-maskable-512.png","wow-f.css?v=wowf20261129a","wow-c.css?v=wowc20261129a","wow-d.css?v=wowd20261129a","wow-b.css?v=wowb20261129b","wow-e.css?v=wowe20261129a","pfx.css?v=pfx20261129a","exdb/img/Barbell_Deadlift_0.webp","404.html","mf-b2-phone.css?v=phonefix-20261223d","mf-2080.css?v=2080c","mf-2081.css?v=2081a","mf-2082.css?v=2082a","mf-grid.css?v=grid2","mf-nocard.css?v=nc2","mf-nocard-app.css?v=nca5","mf-v11.css?v=v11a","mf-surface.css?v=sfc1","mf-meas.css?v=meas1","fonts/Alexandria-vietnamese-400.woff2","fonts/Alexandria-latin-ext-400.woff2","fonts/SairaEC-vietnamese-600.woff2","fonts/SairaEC-latin-ext-600.woff2","fonts/SairaEC-vietnamese-700.woff2","fonts/SairaEC-latin-ext-700.woff2","graffiti/spot-a.webp","graffiti/ll-brand.webp","graffiti/logo-big.webp","graffiti/logo-big-wheel.webp","alive/logo-alive.webp","alive/logo-layer-m.webp","alive/logo-layer-f.webp","alive/logo-layer-t.webp","mf-light.css?v=lightstates3","mf-b2-forge.css?v=lightclient1","mf-b2-phone.css?v=lightclient1","mf-typo.css?v=lightclient1","mf-meas.css?v=lightclient1","mf-light.css?v=lightstates3","mf-food.css?v=foodsearch1","mf-food.css?v=foodsearch2","mf-light.css?v=lightstates3","motionlab.css?v=20261231-planrow6","motionlab.css?v=20261231-planrow6","motionlab.css?v=20261231-planrow6","motionlab.css?v=20261231-planrow6","motionlab.css?v=20261231-planrow6","mf-meas.css?v=20261231-navlabel3","motionlab.css?v=20261231-planrow6","motionlab.css?v=20261231-planrow6","mf-b/coach.js?v=20270102-planstate1","mf-b/train.js?v=20270102-planstate1","mf-b/food.js?v=20270102-planstate1","mf-b/habits.js?v=20270102-planstate1","mf-b/body.js?v=20270102-planstate1","mf-b/form.js?v=20270102-planstate1","mf-b/ai.js?v=20270102-planstate1","mf-b/supps.js?v=20270102-planstate1","mf-b/motion.js?v=20270102-planstate1","mf-lightfix.css?v=light6-20270101b","mf-light.css?v=lightstates4","mf-light.css?v=lightstates5"];

const SHELL_REST=SHELL0.filter(u=>SHELL_CORE.indexOf(u)<0);

/* ---------- caches ---------- */
const HTML="mofit-html";       /* index.html, offline.html, index.next — never versioned */
const PAGES="mofit-pages";     /* navigation responses, keyed by path (query ignored) */
const STATIC="mofit-static";   /* css/js/fonts/art, keyed by the full url incl. ?v= */
const OFFLINE="offline.html";
const NAV_CEIL=6000;           /* a hung request must never hold the open forever */

const scopeURL=u=>{ try{ return new URL(u,self.registration.scope).href; }catch(_){ return u; } };
const pathOf=u=>{ try{ return new URL(u,self.registration.scope).pathname.replace(/^\//,""); }catch(_){ return u; } };
const DEDUP=a=>{ const s={},o=[]; a.forEach(u=>{ if(!s[u]){ s[u]=1; o.push(u); } }); return o; };

/* the files index.html cannot open without: a new shell only takes over once these are cached */
const CRIT_NAMES=["index.html","mf-load.js","mf-2080.js","mf-2081.js","mf-2082.js","mf-b/boot.js","mf-b/common.js","mf-b/home.js"];
const CRITICAL=(()=>{ const seen={},out=[];
  SHELL_CORE.forEach(u=>{ const p=pathOf(u); if(CRIT_NAMES.indexOf(p)<0||seen[p]) return; seen[p]=1; out.push(u); });
  return out; })();
const SHELL_ALL=DEDUP(SHELL_CORE.concat(SHELL_REST));

/* ---------- small helpers ---------- */
function fetchCeil(req,ms){
  return new Promise(res=>{
    let done=false, t=null, c=null;
    const fin=v=>{ if(done) return; done=true; if(t) clearTimeout(t); res(v); };
    try{
      if(ms&&typeof AbortController==="function"){ c=new AbortController(); t=setTimeout(()=>{ try{ c.abort(); }catch(_){} },ms); }
      fetch(req,c?{signal:c.signal}:undefined).then(r=>fin(r),()=>fin(null));
    }catch(_){ fin(null); }
  });
}
async function cacheMatch(name,url){
  try{ const c=await caches.open(name); return (await c.match(url))||null; }catch(_){ return null; }
}

/* ---------- the shell ---------- */
async function precacheShell(){
  /* offline.html first: it is the one file that must exist for a navigation to end on a page */
  const off=scopeURL(OFFLINE);
  if(!(await cacheMatch(HTML,off))){
    const r=await fetchCeil(new Request(off,{cache:"reload"}),15000);
    if(r&&r.ok){ try{ const c=await caches.open(HTML); await c.put(off,r.clone()); }catch(_){} }
  }
  const idx=scopeURL("index.html");
  const had=!!(await cacheMatch(HTML,idx));
  const r2=await fetchCeil(new Request(idx,{cache:"reload"}),20000);
  if(r2&&r2.ok){
    try{
      const c=await caches.open(HTML);
      /* a phone that already has a working shell keeps it until the new one can boot */
      if(had&&!(await criticalWarm())) await c.put(scopeURL("index.next"),r2.clone());
      else await c.put(idx,r2.clone());
    }catch(_){}
  }
  await warmCritical();
  await promoteNext();
}
async function criticalWarm(){
  try{
    const c=await caches.open(STATIC);
    for(const u of CRITICAL){
      if(pathOf(u)==="index.html") continue;
      if(!(await c.match(scopeURL(u)))) return false;
    }
    return true;
  }catch(_){ return false; }
}
async function warmCritical(){
  try{
    const c=await caches.open(STATIC);
    for(const u of CRITICAL){
      if(pathOf(u)==="index.html") continue;
      try{
        const k=scopeURL(u);
        if(await c.match(k)) continue;
        const r=await fetchCeil(new Request(k,{cache:"reload"}),25000);
        if(r&&r.ok) await c.put(k,r.clone());
      }catch(_){}
    }
  }catch(_){}
}
async function promoteNext(){
  try{
    const c=await caches.open(HTML);
    const next=await c.match(scopeURL("index.next"));
    if(!next) return;
    if(!(await criticalWarm())) return;          /* not yet: keep the shell that opens */
    await c.put(scopeURL("index.html"),next);
    await c.delete(scopeURL("index.next"));
  }catch(_){}
}
async function shellHtml(){
  return (await cacheMatch(HTML,scopeURL("index.html")))||(await cacheMatch(HTML,scopeURL("index.next")));
}
const INLINE='<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#0A1020"><title>مفيش نت – MO FIT</title><style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0A1020;color:#EAF0FA;font-family:system-ui,-apple-system,sans-serif;text-align:center;padding:24px;background-image:radial-gradient(120% 80% at 50% -10%,rgba(255,107,26,.2),transparent 62%)}.l{font-size:40px;font-weight:800;letter-spacing:.1em;direction:ltr}.l b{color:#FF6B1A}h1{font-size:22px;margin:14px 0 8px}p{color:#A9B4C9;font-size:15px;line-height:1.8;margin:0 0 18px}a{display:inline-block;padding:15px 40px;border-radius:16px;background:linear-gradient(135deg,#FF6B1A,#FF8A2B);color:#fff;text-decoration:none;font-weight:700}</style></head><body><div><div class="l">MO<b>FIT</b></div><h1>مفيش نت</h1><p>اتأكد إن الاتصال شغّال وجرّب تاني.<br>بياناتك ومتابعتك زي ما هي.</p><a href="./">جرّب تاني</a></div></body></html>';
async function offlinePage(plain){
  if(!plain){ const sh=await shellHtml(); if(sh) return sh; }
  const off=await cacheMatch(HTML,scopeURL(OFFLINE));
  if(off) return off;
  return new Response(INLINE,{status:200,headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store"}});
}

/* ---------- warming the rest ---------- */
async function warmRest(){
  try{
    const conn=self.navigator&&self.navigator.connection;
    const slow=conn&&(conn.saveData||/2g|3g/.test(conn.effectiveType||""));
    const c=await caches.open(STATIC);
    const list=DEDUP(SHELL_REST);
    let n=0;
    for(let i=0;i<list.length;i+=6){
      if(slow&&n>=12) break;                    /* a 2G phone gets the design layer, not the whole app */
      await Promise.all(list.slice(i,i+6).map(async u=>{
        try{
          const k=scopeURL(u);
          if(await c.match(k)) return;
          const r=await fetchCeil(new Request(k,{cache:"reload"}),25000);
          if(r&&r.ok) await c.put(k,r.clone());
        }catch(_){}
      }));
      n+=6;
      await new Promise(r=>setTimeout(r,200));
    }
  }catch(_){}
}
let lastWarm=0;
async function warmMissing(){
  if(Date.now()-lastWarm<6e5) return;
  lastWarm=Date.now();
  try{
    const c=await caches.open(STATIC);
    let n=0;
    for(const u of DEDUP(CRITICAL.concat(SHELL_ALL))){
      if(n>=10) break;                        /* a small batch: never a burst over a real open */
      if(pathOf(u)==="index.html") continue;
      try{
        const k=scopeURL(u);
        if(await c.match(k)) continue;
        n++;
        const r=await fetchCeil(new Request(k,{cache:"no-store"}),20000);
        if(r&&r.ok) await c.put(k,r.clone());
      }catch(_){}
    }
  }catch(_){}
}
/* an entry that failed during install is retried on the next navigation, a minute apart,
   so a phone that dropped the connection mid-install heals without a reinstall */
let lastCrit=0;
async function retryCritical(){
  if(Date.now()-lastCrit<6e4) return;
  lastCrit=Date.now();
  try{
    if(await criticalWarm()) return;
    await warmCritical();
    await promoteNext();
  }catch(_){}
}

/* ---------- housekeeping ---------- */
async function pruneOld(){
  try{
    const ks=await caches.keys();
    const keep={}; keep[HTML]=1; keep[PAGES]=1; keep[STATIC]=1; keep["mofit-pose-v1"]=1;
    await Promise.all(ks.filter(k=>!keep[k]&&(k.indexOf("mofit-")===0||k.indexOf("workbox-")===0)).map(k=>caches.delete(k)));
  }catch(_){}
}
/* keep this build and the one before it; anything older is dead weight and can
   push the origin over its quota, which evicts everything including the shell */
async function pruneStatic(){
  try{
    const c=await caches.open(STATIC);
    const ks=await c.keys();
    const tags=[];
    ks.forEach(r=>{ const v=(r.url.match(/[?&]v=(\d{8}-[A-Za-z0-9.]+)/)||[])[1]; if(v&&tags.indexOf(v)<0) tags.push(v); });
    tags.sort().reverse();
    const keep={}; keep[V]=1; let n=0;
    for(const t of tags){ if(t===V) continue; if(n<1){ keep[t]=1; n++; } }
    for(const req of ks){
      const v=(req.url.match(/[?&]v=(\d{8}-[A-Za-z0-9.]+)/)||[])[1];
      if(v&&!keep[v]){ try{ await c.delete(req); }catch(_){} }
    }
  }catch(_){}
}

/* ---------- navigations ---------- */
async function refreshPage(pc,key,request){
  try{
    const r=await fetchCeil(new Request(request.url,{cache:"no-store"}),NAV_CEIL);
    if(r&&r.ok) await pc.put(key,r.clone());
  }catch(_){}
}
async function navResponse(request,event){
  try{ if(event&&event.waitUntil) event.waitUntil(retryCritical()); }catch(_){}
  const url=new URL(request.url);
  const plain=/^\/(prices|form)(\/|$)/.test(url.pathname);
  /* selfheal reloads onto ?b=<build> to pick up a new build: that one must reach the
     network, not the cached page, or it can never move the phone forward */
  const force=/[?&]b=/.test(url.search);
  const key=url.origin+url.pathname;
  if(!plain&&!force){
    try{
      const pc=await caches.open(PAGES);
      const hit=await pc.match(key);
      if(hit){
        /* fresh copy in the background; the open never waits for it */
        try{ if(event&&event.waitUntil) event.waitUntil(refreshPage(pc,key,request)); }catch(_){}
        return hit;
      }
    }catch(_){}
  }
  const off=self.navigator&&self.navigator.onLine===false;
  const net=off?null:await fetchCeil(request,NAV_CEIL);
  if(net){
    if(net.ok&&!plain){ try{ const pc=await caches.open(PAGES); await pc.put(key,net.clone()); }catch(_){} }
    return net;
  }
  return offlinePage(plain);
}

if(self.workbox){
  const wb=self.workbox;
  wb.setConfig({modulePathPrefix:"wb/"});
  wb.routing.registerRoute(({request})=>request.mode==="navigate"&&request.method==="GET",
    ({request,event})=>navResponse(request,event));
  /* last resort: nothing may end on the browser's own error page */
  wb.routing.setCatchHandler(async ({event})=>{
    try{
      if(event&&event.request&&event.request.mode==="navigate"){
        return await offlinePage(/^\/(prices|form)(\/|$)/.test(new URL(event.request.url).pathname));
      }
    }catch(_){}
    return Response.error();
  });
  wb.routing.registerRoute(({url})=>/cdn\.jsdelivr\.net\/npm\/@mediapipe\/tasks-vision@1\.2\.3\//.test(url.href)||/storage\.googleapis\.com\/mediapipe-models\/pose_landmarker\//.test(url.href),
    new wb.strategies.CacheFirst({cacheName:"mofit-pose-v1"}));
  wb.routing.registerRoute(({url,request})=>request.method==="GET"&&(url.origin===location.origin||/jsdelivr|googleapis|gstatic/.test(url.hostname)),
    new wb.strategies.StaleWhileRevalidate({cacheName:STATIC}));
  self.addEventListener("install",e=>{
    e.waitUntil((async()=>{
      try{ await precacheShell(); }catch(_){}
      try{ await self.skipWaiting(); }catch(_){}
    })());
  });
  self.addEventListener("activate",e=>{
    e.waitUntil((async()=>{
      try{ await warmRest(); }catch(_){}
      try{ await warmMissing(); }catch(_){}
      try{ await promoteNext(); }catch(_){}
      try{ await pruneOld(); }catch(_){}
      try{ await pruneStatic(); }catch(_){}
      try{ await self.clients.claim(); }catch(_){}
      try{
        const cs=await self.clients.matchAll({type:"window"});
        cs.forEach(c=>{ try{ c.postMessage({type:"mofit-sw-activated",V:V+"-act"}); }catch(_){} });
      }catch(_){}
    })());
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
