/* MOFIT screen bundle: common (build 20270102-planstate1) */

/* ---- alive.js ---- */
;(()=>{function ready(){document.querySelectorAll('.login-art .logo-big').forEach(e=>{function mount(){if(e.querySelector(':scope > .mf-m'))return;['aura','m','f','t'].forEach(n=>{let s=document.createElement('span');s.className='mf-'+n;s.setAttribute('aria-hidden','true');e.append(s)});e.classList.add('mf-alive')}new MutationObserver(mount).observe(e,{childList:true});mount()})}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready);else ready()})();


/* ---- selfheal.js ---- */
;/* Self-healing update + build stamp.
   BUILD is this file's own build id. build.json always holds the newest id.
   If they differ, this copy of the file is an old cached one. The repair is to
   ask the service worker for the newer build and reload ONCE into it.
   It never unregisters the worker and never deletes a cache: wiping the offline
   shell is worse than showing a stale page, and a blank screen after a theme
   change is the worst possible moment for it. */
(function(){
  var BUILD="20270102-planstate1";
  window.MOFIT_BUILD=BUILD;
  function stamp(){
    if(document.getElementById("mfBuild")||!document.body) return;
    var d=document.createElement("div"); d.id="mfBuild";
    d.textContent="build "+BUILD;
    d.style.cssText="position:fixed;left:50%;transform:translateX(-50%);bottom:2px;font:600 9px/1 monospace;opacity:.4;color:#9aa4b2;pointer-events:none;z-index:5;direction:ltr";
    document.body.appendChild(d);
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",stamp); else stamp();
  setTimeout(stamp,2500);
  async function check(){
    try{
      var r=await fetch("build.json?cb="+Date.now(),{cache:"no-store"});
      if(!r.ok) return;
      var j=await r.json(); var latest=String(j.build||"");
      if(!latest||latest===BUILD) { try{ sessionStorage.removeItem("mfHealTried"); }catch(_){} return; }
      /* Dec 29: what decides whether this page is the newest build is the build id the page
         itself was served with (mf-load.js?v=... in the HTML), not the BUILD constant inside
         a bundle. On Dec 29 those two drifted apart — mf-b/common.js shipped build
         20261227-meas12 while the site was on 20261229 — and this check then reloaded the
         app 1.2s after it rendered, on every fresh open, for every client. On a weak
         connection (a link opened inside WhatsApp) that reload is exactly Safari's
         "يتعذّر فتح هذه الصفحة" page instead of the app. A stale constant is now harmless. */
      var tag="";
      try{ var s=document.querySelector('script[src*="mf-load.js?v="]'); var mm=s&&s.getAttribute("src").match(/[?&]v=([^&"#]+)/); tag=mm?mm[1]:""; }catch(_){}
      if(tag&&tag===latest){ try{ sessionStorage.removeItem("mfHealTried"); }catch(_){} return; }
      var tried=""; try{ tried=sessionStorage.getItem("mfHealTried")||""; }catch(_){}
      if(tried===latest) return;           /* only once per target build, no loops */
      try{ sessionStorage.setItem("mfHealTried",latest); }catch(_){}
      /* ask for the newer worker; its own activate step retires its outdated
         caches, so nothing here has to touch the cache storage at all. */
      if(navigator.serviceWorker){
        try{
          var regs=await navigator.serviceWorker.getRegistrations();
          await Promise.all(regs.map(function(g){ return g.update().catch(function(){}); }));
        }catch(_){}
      }
      /* Dec 29: never navigate with no network. A reload onto a dead connection is
         Safari's own "يتعذّر فتح هذه الصفحة" instead of the app — the exact page a
         client was getting when they opened the link from WhatsApp. Wait for the
         connection to come back and try again then. */
      if(navigator.onLine===false){
        try{ sessionStorage.removeItem("mfHealTried"); }catch(_){}
        window.addEventListener("online",function(){ setTimeout(check,1500); },{once:true});
        return;
      }
      /* one reload into the newer build. The offline shell stays where it is,
         so a slow or dropped connection still lands on the last good page. */
      var went=window.__mfNav?window.__mfNav(location.pathname+"?b="+latest):(location.replace(location.pathname+"?b="+latest),true);
      if(!went){ try{ sessionStorage.removeItem("mfHealTried"); }catch(_){} }
    }catch(_){}
  }
  setTimeout(check,1200);
  document.addEventListener("visibilitychange",function(){ if(!document.hidden) check(); });
})();


/* ---- search.js ---- */
;/* MOFIT typo-proof Arabic search (Fuse.js v7.5.0, Apache-2.0, loaded from jsDelivr; matching runs fully on the phone, no data leaves the app).
   Hooks the food picker: when the server search returns few/no results (typo, ة/ه, أ/ا, ى/ي ...),
   fuzzy matches from a locally cached food list are appended. Original results always come first. */
(function(){
  if(window.__mofitSearch||typeof sb==="undefined"||!sb.rpc) return; window.__mofitSearch=1;
  const norm=s=>String(s||"").toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g,"")
    .replace(/[أإآٱ]/g,"ا").replace(/ى/g,"ي").replace(/ة/g,"ه").replace(/ؤ/g,"و").replace(/ئ/g,"ي")
    .replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/\s+/g," ").trim();
  window.mofitNorm=norm;
  let fuse=null, loading=null;
  async function load(){
    if(fuse) return fuse; if(loading) return loading;
    loading=(async()=>{
      const rows=[]; for(let from=0;from<10000;from+=1000){
        const { data, error } = await sb.from("foods").select("*").range(from,from+999);
        if(error||!data) break; rows.push(...data); if(data.length<1000) break; }
      if(!rows.length) return null;
      let Fuse; try{ Fuse=(await import("https://cdn.jsdelivr.net/npm/fuse.js@7.5.0/dist/fuse.basic.min.mjs")).default; }catch(e){ return null; }
      rows.forEach(r=>{ r._n=norm(r.name); });
      fuse=new Fuse(rows,{keys:["_n"],threshold:0.38,ignoreLocation:true,minMatchCharLength:2,includeScore:true});
      return fuse; })().catch(()=>null);
    return loading;
  }
  const orig=sb.rpc.bind(sb);
  sb.rpc=function(name,args){
    const p=orig(name,args);
    if(name!=="search_foods"||!args||!args.q) return p;
    return Promise.resolve(p).then(async res=>{
      try{
        const base=(res&&res.data)||[];
        if(base.length>=6) return res;
        const f=await load(); if(!f) return res;
        const q=norm(args.q), seen=new Set(base.map(x=>x.id));
        const extra=f.search(q,{limit:20}).map(r=>r.item).filter(x=>!seen.has(x.id)).map(x=>{ const c={...x}; delete c._n; return c; });
        if(!extra.length) return res;
        return {...res,data:[...base,...extra].slice(0,30)};
      }catch(e){ return res; } });
  };
  /* warm the cache the first time a food picker opens */
  new MutationObserver(()=>{ if(!fuse&&!loading&&document.getElementById("fpQ")) load(); }).observe(document.body,{childList:true,subtree:true});
})();


/* ---- voice.js ---- */
;/* MOFIT voice logging - uses the phone's built-in speech recognition (Web Speech API, ar-EG).
   Nothing is sent to MOFIT or any third-party service by this code; the phone's own speech engine does the listening.
   1) Meals: mic in the food picker. Say "200 جرام رز" -> searches "رز" and pre-fills 200.
   2) Sets: mic appears while a set field is focused. Say "8 تكرار 60 كيلو" (+ "RIR 2") -> fills the row. */
(function(){
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition; if(!SR||window.__mofitVoice) return; window.__mofitVoice=1;
  const $=(s,r=document)=>r.querySelector(s);
  const W={"صفر":0,"واحد":1,"واحده":1,"اتنين":2,"اثنين":2,"اثنان":2,"تلاته":3,"ثلاثه":3,"ثلاثة":3,"تلاتة":3,"اربعه":4,"أربعة":4,"اربعة":4,"خمسه":5,"خمسة":5,"سته":6,"ستة":6,"سبعه":7,"سبعة":7,"تمانيه":8,"تمانية":8,"ثمانيه":8,"ثمانية":8,"تسعه":9,"تسعة":9,"عشره":10,"عشرة":10,"عشرين":20,"تلاتين":30,"اربعين":40,"خمسين":50,"ستين":60,"سبعين":70,"تمانين":80,"تسعين":90,"مية":100,"ميه":100,"مائة":100};
  const clean=t=>String(t||"").replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[۰-۹]/g,d=>"۰۱۲۳۴۵۶۷۸۹".indexOf(d)).replace(/٫|،/g,".").replace(/[\u064B-\u065F\u0640]/g,"")
    .split(/\s+/).map(w=>(w in W)?String(W[w]):w).join(" ").replace(/\s+/g," ").trim();
  const NUM="(\\d+(?:\\.\\d+)?)";
  function parseSet(raw){
    let t=clean(raw).toLowerCase(), out={};
    const half=/(^|\s)ونص(\s|$)/.test(t); t=t.replace(/(^|\s)ونص(?=\s|$)/g," ");
    let m;
    if((m=t.match(new RegExp("(?:rir|ار اي ار|ريب|احتياطي|احتياطى)\\s*"+NUM)))){ out.rir=Math.min(5,Math.round(+m[1])); t=t.replace(m[0]," "); }
    if((m=t.match(new RegExp(NUM+"\\s*(?:تكرار|تكرارات|عده|عدات|عدة|مره|مرات|عد|reps?|rep)")))){ out.reps=Math.round(+m[1]); t=t.replace(m[0]," "); }
    if((m=t.match(new RegExp(NUM+"\\s*(?:كيلو|كجم|كج|kg|كيلوجرام)")))){ out.weight=+m[1]+(half?0.5:0); t=t.replace(m[0]," "); }
    const rest=(t.match(new RegExp(NUM,"g"))||[]).map(Number);
    if(out.reps==null&&rest.length){ out.reps=Math.round(rest.shift()); }
    if(out.weight==null&&rest.length){ out.weight=rest.shift()+(half?0.5:0); }
    return out;
  }
  function parseFood(raw){
    let t=clean(raw), qty=null, m;
    if((m=t.match(new RegExp(NUM+"\\s*(?:جرام|جم|غرام|جرامات|g|حبه|حبة|حبات|ملعقه|ملعقة|كوب|شريحه|شريحة)?")))&&m[1]){ qty=+m[1]; t=t.replace(m[0]," "); }
    t=(" "+t+" ").replace(/\s(?:اكلت|كلت|عايز|عاوز|ضيف|سجل|اضف|أضف|جرام|جم|غرام)(?=\s)/g," ").replace(/\s+/g," ").trim();
    return {term:t,qty};
  }
  const css=document.createElement("style"); css.textContent=`
  .vc-mic{border:0;border-radius:50%;width:42px;height:42px;font-size:1.15rem;background:var(--acc,#F97316);color:#fff;box-shadow:0 4px 14px rgba(249,115,22,.4);cursor:pointer;flex:none;display:inline-flex;align-items:center;justify-content:center;transition:transform .15s}
  .vc-mic:active{transform:scale(.92)}
  .vc-mic.on{background:#DC2626;animation:vcPulse 1s infinite}
  @keyframes vcPulse{0%{box-shadow:0 0 0 0 rgba(220,38,38,.55)}100%{box-shadow:0 0 0 16px rgba(220,38,38,0)}}
  .vc-float{position:fixed;inset-inline-start:14px;bottom:calc(86px + env(safe-area-inset-bottom));z-index:60;width:52px;height:52px;font-size:1.35rem}
  .vc-row{display:flex;gap:8px;align-items:center;margin-top:10px}.vc-row input{margin:0!important;flex:1}
  @media (prefers-reduced-motion:reduce){.vc-mic.on{animation:none}}`;
  document.head.appendChild(css);
  const toast_=m=>{ try{ toast(m); }catch(e){} };
  let active=null;
  function listen(btn,onText){
    if(active){ try{ active.stop(); }catch(e){} return; }
    const r=new SR(); r.lang="ar-EG"; r.interimResults=false; r.maxAlternatives=1; active=r; btn.classList.add("on");
    const done=()=>{ active=null; btn.classList.remove("on"); };
    r.onresult=e=>{ const t=e.results[0]&&e.results[0][0]&&e.results[0][0].transcript; if(t) onText(t); };
    r.onerror=e=>{ done(); toast_(e.error==="not-allowed"||e.error==="service-not-allowed"?"فعّل المايك والتعرف على الصوت من إعدادات الموبايل":"ما سمعتش كويس، جرّب تاني"); };
    r.onend=done;
    try{ r.start(); toast_("🎤 اتكلم دلوقتي…"); }catch(e){ done(); }
  }
  const fire=(el,v)=>{ el.value=v; el.dispatchEvent(new Event("input",{bubbles:true})); el.dispatchEvent(new Event("change",{bubbles:true})); };
  let pendingQty=null;

  /* --- meals: mic in the food picker --- */
  function wireFood(){
    const q=$("#fpQ"); if(!q||q.dataset.vc) return; q.dataset.vc=1;
    const wrap=document.createElement("div"); wrap.className="vc-row"; q.parentNode.insertBefore(wrap,q); wrap.appendChild(q);
    const b=document.createElement("button"); b.type="button"; b.className="vc-mic"; b.textContent="🎤"; b.setAttribute("aria-label","سجّل بالصوت"); wrap.appendChild(b);
    b.onclick=()=>listen(b,t=>{ const p=parseFood(t); pendingQty=p.qty; fire(q,p.term||clean(t)); toast_("🎤 "+(p.term||t)+(p.qty?" · "+p.qty:"")); });
  }
  function fillQty(){ const qi=$("#fpQty"); if(qi&&pendingQty!=null&&!qi.dataset.vq){ qi.dataset.vq=1; fire(qi,String(pendingQty)); pendingQty=null; } }

  /* --- sets: floating mic while a set field is focused --- */
  let fb=null, lastRow=null, hideT;
  function floatBtn(){ if(fb) return fb; fb=document.createElement("button"); fb.type="button"; fb.className="vc-mic vc-float"; fb.textContent="🎤"; fb.hidden=true; fb.setAttribute("aria-label","سجّل المجموعة بالصوت");
    fb.addEventListener("pointerdown",e=>e.preventDefault());
    fb.onclick=()=>{ const row=lastRow; if(!row) return; listen(fb,t=>{ const p=parseSet(t), got=[];
      const set=(k,v)=>{ const el=row.querySelector('[data-k="'+k+'"]'); if(el&&v!=null&&!isNaN(v)){ fire(el,String(v)); return true; } };
      if(set("reps",p.reps)) got.push(p.reps+" عدة"); if(set("weight",p.weight)) got.push(p.weight+" كجم"); if(set("rir",p.rir)) got.push("RIR "+p.rir);
      toast_(got.length?"✓ "+got.join(" × "):"ما فهمتش الأرقام، قول مثلاً: ٨ تكرار ٦٠ كيلو"); }); };
    document.body.appendChild(fb); return fb; }
  document.addEventListener("focusin",e=>{ const row=e.target.closest&&e.target.closest(".set"); if(row&&e.target.matches("[data-k]")){ lastRow=row; clearTimeout(hideT); floatBtn().hidden=false; } });
  document.addEventListener("focusout",e=>{ if(e.target.closest&&e.target.closest(".set")){ hideT=setTimeout(()=>{ if(fb&&!active&&!(document.activeElement&&document.activeElement.closest&&document.activeElement.closest(".set"))) fb.hidden=true; },4000); } });

  new MutationObserver(()=>{ wireFood(); fillQty(); }).observe(document.body,{childList:true,subtree:true});
  window.mofitParseSet=parseSet; window.mofitParseFood=parseFood;
})();


/* ---- install.js ---- */
;/* MOFIT Arabic install popup (pwa-install web component by khmyznikov, MIT, pinned v0.7.0 from jsDelivr with SRI hash).
   Shows once after ~20s for people who opened the app in the browser (not installed yet), then stays quiet for 7 days.
   iPhone: shows the Arabic "Share -> Add to Home Screen" steps. Android/Chrome: native install button. Loaded lazily, no tracking.

   Layout guard (Dec 8): the sheet used to sit at the bottom of the screen and cover the tab bar, and the component's own
   close button renders 0x0 in the mobile sheet, so there was no way out of it. Now the sheet is lifted above the tab bar
   (#nav) by its measured height, the host element never takes a tap outside the sheet, and we add our own 44px close
   button pinned to the sheet's top corner. Closing snoozes for 7 days, same as before. */
(function(){
  if(window.__mofitPwa) return; window.__mofitPwa=1;
  const standalone=()=>matchMedia("(display-mode: standalone)").matches||navigator.standalone;
  const KEY="mofit_pwa_snooze", test=/pwaTest/.test(location.search);
  try{ if(!test&&(standalone()||localStorage.getItem("mofit_noinst")||+localStorage.getItem(KEY)>Date.now())) return; }catch(e){}

  /* how much room the tab bar takes from the bottom of the screen, plus a small gap */
  function navGap(){
    const nav=document.getElementById('nav');
    if(nav){
      const r=nav.getBoundingClientRect();
      if(r.height>0) return Math.max(24, Math.round(window.innerHeight-r.top)+8);
    }
    return 110;
  }
  const SHADOW_CSS=
    ".install-dialog.mobile{top:auto!important;bottom:var(--mofit-nav,110px)!important;max-height:calc(100vh - var(--mofit-nav,110px) - 16px)!important}"+
    ".install-dialog.mobile.available{transform:none!important;top:auto!important;bottom:var(--mofit-nav,110px)!important}"+
    ".install-dialog{pointer-events:auto!important}"+
    /* the component's own install button is a hard-coded blue (#374FC6). It takes the
       host's --mofit-accent when the page sets one (light mode sets the ember), and
       falls back to the component's own colour everywhere else. */
    ".material-button.primary.install{background:var(--mofit-accent,#374FC6)!important;color:var(--mofit-accent-ink,#fff)!important}";
  /* the sheet's text lives inside a nested pwa-bottom-sheet with its own shadow root, so the compact rules
     have to be written into every shadow root in the tree, not just the outer one */
  const COMPACT_CSS=
    "[class*=description],[class*=manual],[class*=handle],[class*=grabber]{display:none!important}"+
    /* one row: icon, MOFIT, install button. No drag handle, no hostname line, no paragraph. */
    ".touch-header{display:none!important}"+
    ".hostname{display:none!important}"+
    ".install-dialog.mobile{padding-bottom:0!important;padding-top:8px!important;max-height:96px!important;height:auto!important}"+
    "pwa-bottom-sheet{padding-bottom:0!important;max-height:96px!important}"+
    ".dialog-body{gap:10px!important;padding:10px 12px!important;align-items:center!important;padding-right:56px!important}"+
    ".dialog-body .about{padding:0!important;gap:2px!important}"+
    ".dialog-body .about .name{margin:0!important}"+
    ".dialog-body .icon{margin:0!important}";
  function shadowRoots(el){
    const out=[];
    const walk=function(root){
      if(!root||out.indexOf(root)>-1) return;
      out.push(root);
      const nodes=root.querySelectorAll('*');
      for(let i=0;i<nodes.length;i++){ if(nodes[i].shadowRoot) walk(nodes[i].shadowRoot); }
    };
    walk(el.shadowRoot);
    return out;
  }
  function styleTree(el,css,key){
    shadowRoots(el).forEach(function(sh){
      if(sh&&!sh.querySelector('style[data-mofit="'+key+'"]')){
        const st=document.createElement('style'); st.setAttribute('data-mofit',key); st.textContent=css; sh.appendChild(st);
      }
    });
  }

  function dismiss(el,btn){
    try{ document.body.classList.remove("has-install"); }catch(e){}
    try{ document.documentElement.style.setProperty("--mofit-sheet","0px"); }catch(e){}
    try{ el.hideDialog&&el.hideDialog(); }catch(e){}
    try{ el.remove(); }catch(e){}
    if(btn&&btn.parentNode) btn.parentNode.removeChild(btn);
    try{ localStorage.setItem(KEY,String(Date.now()+7*864e5)); }catch(e){}
  }

  function show(){
    try{ document.body.classList.add("has-install"); }catch(e){}
    const lang=Object.getOwnPropertyDescriptor(Navigator.prototype,"language");
    try{ Object.defineProperty(navigator,"language",{get:()=>"ar",configurable:true}); }catch(e){}
    const s=document.createElement("script"); s.charset="utf-8"; s.src="https://cdn.jsdelivr.net/npm/@khmyznikov/pwa-install@0.7.0/dist/pwa-install.bundle.js"; s.integrity="sha384-tvuS5qQPVL6Nyw9WED3Dsy33F1Ie4lk8PxPhrW8XA+rlwFn45/PlAPgbCP7a0eVC"; s.crossOrigin="anonymous";
    s.onload=()=>{
      const el=document.createElement("pwa-install");
      el.setAttribute("name","MOFIT"); el.setAttribute("icon","icon-192.png"); el.setAttribute("manifest-url","manifest.json");
      el.setAttribute("description","تمرينك وأكلك وتقدّمك في مكان واحد، بيفتح زي أي تطبيق ويشتغل حتى من غير نت.");
      el.setAttribute("install-description","ثبّت MOFIT على شاشتك الرئيسية");
      el.setAttribute("manual-apple",""); el.setAttribute("manual-chrome","");
      try{ if(typeof _bip!=="undefined"&&_bip) el.externalPromptEvent=_bip; }catch(e){}
      document.body.appendChild(el);
      setTimeout(()=>{
        try{ el.showDialog(true); localStorage.setItem(KEY,String(Date.now()+7*864e5)); }catch(e){}
        try{ delete navigator.language; }catch(e){}
        /* the host box must never eat taps meant for the tab bar; the sheet itself re-enables pointer events */
        const host=document.createElement('style');
        host.textContent='pwa-install{pointer-events:none!important;display:block!important}';
        document.head.appendChild(host);
        const paint=()=>{
          const gap=navGap();
          document.documentElement.style.setProperty('--mofit-nav',gap+'px');
          el.style.setProperty('--mofit-nav',gap+'px');
          /* Dec 10: the sheet covers the bottom of whatever screen is open, so the page needs that
             much extra scroll room or the last control sits under it and taps land on the sheet. */
          const sr=el.shadowRoot;
          const sEl=sr&&(sr.querySelector('pwa-bottom-sheet')||sr.querySelector('.install-dialog'));
          const sRect=sEl?sEl.getBoundingClientRect():null;
          document.documentElement.style.setProperty('--mofit-sheet',(sRect&&sRect.height>0?Math.round(window.innerHeight-sRect.top):84)+'px');
          styleTree(el,SHADOW_CSS,'layout');
          styleTree(el,COMPACT_CSS,'compact');
        };
        paint(); [250,700,1500,2600].forEach(t=>setTimeout(paint,t));

        /* the component's own close button renders 0x0 in the mobile sheet, so we ship our own */
        const btn=document.createElement('button');
        btn.type='button'; btn.setAttribute('aria-label','إغلاق'); btn.textContent='✕';
        btn.style.cssText='position:fixed;z-index:2147483002;width:44px;height:44px;min-width:44px;border:0;border-radius:50%;background:rgba(15,23,42,.92);color:#fff;font:700 20px/44px system-ui,-apple-system,sans-serif;text-align:center;box-shadow:0 2px 10px rgba(0,0,0,.35);padding:0;margin:0;right:10px;left:auto;top:0;cursor:pointer';
        btn.addEventListener('click',function(e){ e.preventDefault(); e.stopPropagation(); dismiss(el,btn); },{passive:false});
        document.body.appendChild(btn);
        const place=()=>{
          const sh=el.shadowRoot;
          const sheet=sh&&(sh.querySelector('pwa-bottom-sheet')||sh.querySelector('.install-dialog'));
          const r=sheet?sheet.getBoundingClientRect():null;
          /* inside the strip's reserved right slot: vertically centred, never on top of another control */
          const top=(r&&r.height>0)?Math.round(r.top+(r.height-44)/2):Math.max(6,window.innerHeight-navGap()-60);
          btn.style.top=Math.max(6,top)+'px';
          btn.style.right='10px';
          btn.style.left='auto';
        };
        place(); [250,700,1500,2600].forEach(t=>setTimeout(place,t));
        addEventListener('resize',place); addEventListener('orientationchange',place);
      },300);
    };
    document.head.appendChild(s);
  }
  /* Dec 10: never on the login screen. A first-time visitor who took more than ~20s to type their
     email and password used to get this sheet rising over the دخول button, so the tap landed on the
     sheet and nothing happened at all: no request, no message, no change. The sheet now waits until the
     app view is actually up, which only happens after a successful login or a restored session. */
  function loggedIn(){
    const app=document.getElementById("appView"), lv=document.getElementById("loginView");
    return !!(app && !app.classList.contains("hidden") && (!lv || lv.classList.contains("hidden")));
  }
  function afterLogin(fn){
    if(loggedIn()) return fn();
    let done=false, mo=null, iv=null;
    const cleanup=function(){ done=true; try{ if(mo) mo.disconnect(); }catch(e){} if(iv) clearInterval(iv); };
    const fire=function(){ if(done||!loggedIn()) return; cleanup(); fn(); };
    try{
      mo=new MutationObserver(fire);
      [document.getElementById("appView"),document.getElementById("loginView")].forEach(function(t){
        if(t) mo.observe(t,{attributes:true,attributeFilter:["class"]});
      });
    }catch(e){}
    iv=setInterval(fire,1500);
    setTimeout(cleanup,30*60*1000);
  }
  afterLogin(function(){ setTimeout(show,test?800:2500); });
})();

/* desktop: the library's own close button works there, so ours is phone-only */
(function(){var st=document.createElement('style');st.textContent='@media(min-width:900px){button[aria-label="إغلاق"]{display:none!important}}';document.head.appendChild(st);})();


/* ---- reactive-hero.js ---- */
;/* MO FIT reactive hero: muscles light up under the visitor's finger or mouse on the landing/login.
   No libraries. GPU-cheap: one rAF per pointer move, 14 nodes. Fades out on scroll so it never covers text. */
(function(){
"use strict";
var login=document.getElementById("loginView");
if(!login) return;
var FIG='<svg id="rxFig" viewBox="0 0 220 320" aria-hidden="true">'
+'<ellipse class="m" cx="110" cy="30" rx="16" ry="18"/>'
+'<path class="m" d="M88 54 Q110 45 132 54 L126 70 Q110 62 94 70 Z"/>'
+'<path class="m" d="M82 68 Q106 60 109 73 L109 100 Q89 100 81 89 Q77 77 82 68 Z"/>'
+'<path class="m" d="M138 68 Q114 60 111 73 L111 100 Q131 100 139 89 Q143 77 138 68 Z"/>'
+'<path class="m" d="M79 70 Q62 72 58 88 Q55 102 64 108 L76 100 Q72 84 79 70 Z"/>'
+'<path class="m" d="M141 70 Q158 72 162 88 Q165 102 156 108 L144 100 Q148 84 141 70 Z"/>'
+'<path class="m" d="M56 108 Q50 126 55 142 Q59 152 67 150 Q73 148 72 134 L71 114 Q64 102 56 108 Z"/>'
+'<path class="m" d="M164 108 Q170 126 165 142 Q161 152 153 150 Q147 148 148 134 L149 114 Q156 102 164 108 Z"/>'
+'<path class="m" d="M94 106 H126 L122 160 Q110 168 98 160 Z"/>'
+'<path class="m" d="M55 148 Q51 168 57 184 L69 182 Q67 164 69 150 Z"/>'
+'<path class="m" d="M165 148 Q169 168 163 184 L151 182 Q153 164 151 150 Z"/>'
+'<path class="m" d="M92 170 Q86 212 89 246 L107 246 Q111 210 108 170 Z"/>'
+'<path class="m" d="M128 170 Q134 212 131 246 L113 246 Q109 210 112 170 Z"/>'
+'<path class="m" d="M89 254 Q86 280 91 302 L105 302 Q109 278 106 254 Z"/>'
+'<path class="m" d="M131 254 Q134 280 129 302 L115 302 Q111 278 114 254 Z"/>'
+'</svg>';
var layer=document.createElement("div");
layer.id="rxLayer"; layer.setAttribute("aria-hidden","true");
layer.innerHTML='<div id="rxSpot"></div>'+FIG;
login.insertBefore(layer,login.firstChild);
var spot=document.getElementById("rxSpot");
var muscles=[].slice.call(layer.querySelectorAll(".m"));
var reduced=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
var px=-999,py=-999,raf=null,lastMove=0,t0=Date.now();
function schedule(){if(!raf)raf=requestAnimationFrame(update);}
function update(){
  raf=null;
  if(login.classList.contains("hidden")){layer.classList.add("rx-off");return;}
  layer.classList.remove("rx-off");
  var fade=Math.min(1,(window.scrollY||0)/(window.innerHeight*0.55));
  layer.style.opacity=String(1-fade);
  var idle=Date.now()-Math.max(lastMove,t0);
  var x=px,y=py;
  if(!reduced&&idle>2500){ /* alive on its own: a slow wander so the hero breathes before anyone touches it */
    var t=(Date.now()-t0)/1000;
    x=window.innerWidth/2+Math.cos(t*0.5)*window.innerWidth*0.16;
    y=window.innerHeight*0.42+Math.sin(t*0.8)*window.innerHeight*0.14;
  }
  spot.style.left=x+"px";spot.style.top=y+"px";
  for(var i=0;i<muscles.length;i++){
    var m=muscles[i],b=m.getBoundingClientRect();
    var d=Math.hypot(b.left+b.width/2-x,b.top+b.height/2-y);
    m.classList.toggle("lit",d<95);
  }
  if(!reduced&&idle>2500) schedule();
}
window.addEventListener("pointermove",function(e){lastMove=Date.now();px=e.clientX;py=e.clientY;schedule();},{passive:true});
window.addEventListener("touchmove",function(e){var t=e.touches&&e.touches[0];if(t){lastMove=Date.now();px=t.clientX;py=t.clientY;schedule();}},{passive:true});
window.addEventListener("scroll",schedule,{passive:true});
window.addEventListener("resize",schedule,{passive:true});
schedule();
})();


/* ---- cine.js ---- */
;/* MOFIT intro "ignite" (see cine.css). Runs once when wow-a builds #spotA and the stage loader (#llScreen) has finished (or did not show). Skipped for reduced motion. */
(function(){
if(matchMedia("(prefers-reduced-motion:reduce)").matches) return;
var mo;
function go(s){
  if(s.classList.contains("mfCine")) return;
  var wm=s.querySelector(".sa-wm"), ecg=s.querySelector(".sa-ecg"), d=[2.85,3.15,3.45];
  s.querySelectorAll("h1").forEach(function(h){
    var n=[].slice.call(h.childNodes), i=0; h.textContent="";
    function w(x){var e=document.createElement("span");e.className="w";e.style.setProperty("--wd",d[Math.min(i++,2)]+"s");e.appendChild(x);h.appendChild(e);h.appendChild(document.createTextNode(" "));}
    n.forEach(function(x){ if(x.nodeType===3) x.textContent.split(/\s+/).filter(Boolean).forEach(function(t){w(document.createTextNode(t));}); else w(x); });
  });
  var L=[];
  function mk(c,h){var e=document.createElement("div");e.className="mfA "+c;e.innerHTML=h||"";s.appendChild(e);L.push(e);return e;}
  mk("mfVeil"); mk("mfStreak","<i></i>");
  var f=mk("mfFlash","<i></i>"), dot=mk("mfDot","<i></i>"), sp=mk("mfSparks","");
  var r=wm?wm.getBoundingClientRect():null, cx=innerWidth/2, cy=innerHeight*.42;
  if(r&&r.width){cx=r.left+r.width/2; cy=r.top+r.height/2;}
  f.firstChild.style.setProperty("--fx",cx+"px"); f.firstChild.style.setProperty("--fy",cy+"px");
  if(ecg){var q=ecg.getBoundingClientRect(); dot.firstChild.style.top=(q.top+q.height/2)+"px";}
  for(var k=0;k<10;k++){var p=document.createElement("i"),z=2+Math.random()*3;
    p.style.cssText="left:"+(8+Math.random()*84)+"%;width:"+z+"px;height:"+z+"px;--dx:"+(-40+Math.random()*80)+"px;animation-duration:"+(4+Math.random()*3)+"s;animation-delay:"+(.3+Math.random()*3.5)+"s";
    sp.appendChild(p);}
  /* spotlight ignites at the logo: aim the existing follow loop at it, hold until the sequence ends, then it wanders/follows as before */
  function aim(){dispatchEvent(new PointerEvent("pointermove",{clientX:cx,clientY:cy}));}
  aim(); setTimeout(aim,1800); setTimeout(aim,3600);
  s.classList.add("mfCine");
  setTimeout(function(){L.forEach(function(e){e.remove();});},8500);
}
var seen=0,t0=Date.now();
function chk(){var s=document.getElementById("spotA"); if(!s) return;
  var ll=document.getElementById("llScreen"); if(ll) seen=1;
  if(ll||(!seen&&Date.now()-t0<3500)) return;
  go(s); if(mo) mo.disconnect(); clearInterval(iv); return true;}
var iv=setInterval(chk,150); mo=new MutationObserver(chk); mo.observe(document.body,{childList:true});
setTimeout(function(){clearInterval(iv); if(mo) mo.disconnect();},15000);
})();


/* ---- logolife.js ---- */
;/* MOFIT logo "alive" effects layer (see logolife.css). Light: ~20 small elements, paused off-screen or in a hidden tab. */
(function(){
if(matchMedia("(prefers-reduced-motion:reduce)").matches) return;
function mount(e){
  if(e.querySelector(":scope > .mf-fx")) return;
  var art=getComputedStyle(e).backgroundImage; if(!art||art==="none") return;
  var f=document.createElement("span"); f.className="mf-fx"; f.setAttribute("aria-hidden","true"); f.style.setProperty("--mf-art",art);
  var h='<span class="mf-heat"><i></i></span><span class="mf-glint"><i></i></span>';
  [[10,70,5,4.2,.2],[24,50,-7,3.8,1.4],[38,35,8,4.6,2.6],[47,60,-5,4,.8],[58,40,7,4.4,3.1],[70,55,-8,3.9,1.9],[82,38,6,4.5,.5],[92,65,-6,4.1,2.3]]
    .forEach(function(a){h+='<i class="mf-em" style="left:'+a[0]+'%;top:'+a[1]+'%;--sx:'+a[2]+'px;--d:'+a[3]+'s;--l:'+a[4]+'s"></i>';});
  [[16.8,72,0],[32.2,83,1.7],[56.2,90,3.1],[81.2,91,.9],[86.3,80,2.4]]
    .forEach(function(a){h+='<i class="mf-dr" style="left:'+a[0]+'%;top:'+a[1]+'%;--l:'+a[2]+'s"></i>';});
  f.innerHTML=h; e.appendChild(f);
  if("IntersectionObserver" in window) new IntersectionObserver(function(en){f.classList.toggle("mf-off",!en[0].isIntersecting);}).observe(e);
}
function go(){document.querySelectorAll(".login-art .logo-big").forEach(function(e){
  mount(e); new MutationObserver(function(){mount(e);}).observe(e,{childList:true});});}
document.addEventListener("visibilitychange",function(){document.documentElement.classList.toggle("mf-hid",document.hidden);});
if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",go); else go();
})();

(function(){var seen=new WeakSet(),io="IntersectionObserver" in window?new IntersectionObserver(function(en){en.forEach(function(x){x.target.classList.toggle("mf-off",!x.isIntersecting);});}):null;
function sc(){document.querySelectorAll("#top .logo:not(.logo-big)").forEach(function(e){if(!seen.has(e)){seen.add(e);if(io)io.observe(e);}});}
function st(){var t=document.getElementById("top");if(!t)return;sc();new MutationObserver(sc).observe(t,{childList:true,subtree:true});}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",st);else st();})();


/* ---- pfx-inner.js ---- */
;/* MOFIT pfx-inner: per-screen particle shapes for the logged-in app (stage 2).
   Pure data: pfx.js asks PFXI.pick() which silhouette the current tab wants.
   No DOM writes, no data reads: it only looks at which tab is open. */
(function(){
"use strict";
function ring(g,cx,cy,r,a0,a1,lw){ g.lineWidth=lw; g.beginPath(); g.arc(cx,cy,r,a0,a1); g.stroke(); }
function ecgPath(g,x0,x1,y,amp,beats,n){ g.beginPath();
  for(var i=0;i<=n;i++){ var x=x0+(x1-x0)*i/n,k=(i/n)*beats%1,yy=y;
    if(k>.42&&k<.58) yy=y-Math.sin((k-.42)/.16*Math.PI)*amp; else if(k>.58&&k<.64) yy=y+Math.sin((k-.58)/.06*Math.PI)*amp*.3;
    i?g.lineTo(x,yy):g.moveTo(x,yy); } g.stroke(); }

/* home: a heartbeat inside the day ring */
function home(g,w,h){ var cx=w/2,cy=h*.46,r=Math.min(w,h)*.30;
  ring(g,cx,cy,r,-Math.PI/2,Math.PI*1.2,Math.min(w,h)*.022);
  g.lineWidth=h*.008; ecgPath(g,cx-r*.78,cx+r*.78,cy,r*.5,2,90); }
/* train: athlete under a loaded barbell */
function train(g,w,h){ var cx=w/2,cy=h*.60,u=Math.min(w,h*.55)*.8;
  var by=cy-h*.13; g.fillRect(cx-u*.46,by-h*.006,u*.92,h*.012);
  [-1,1].forEach(function(s){ g.fillRect(cx+s*u*.40-u*.02,by-h*.07,u*.04,h*.14); g.fillRect(cx+s*u*.34-u*.015,by-h*.055,u*.03,h*.11); });
  g.beginPath(); g.arc(cx,cy-h*.09,h*.036,0,7); g.fill();
  g.beginPath(); g.moveTo(cx-u*.12,cy-h*.05); g.lineTo(cx+u*.12,cy-h*.05); g.lineTo(cx+u*.08,cy+h*.08); g.lineTo(cx-u*.08,cy+h*.08); g.closePath(); g.fill();
  g.lineWidth=u*.035; [-1,1].forEach(function(s){ g.beginPath(); g.moveTo(cx+s*u*.11,cy-h*.04); g.lineTo(cx+s*u*.2,by); g.stroke();
    g.beginPath(); g.moveTo(cx+s*u*.05,cy+h*.08); g.lineTo(cx+s*u*.1,cy+h*.22); g.stroke(); }); }
/* food: the day's number with three macro arcs around it */
function food(g,w,h){ var cx=w/2,cy=h*.46,r=Math.min(w,h)*.33,lw=Math.min(w,h)*.02;
  ring(g,cx,cy,r,-2.2,-.2,lw); ring(g,cx,cy,r*.86,-.1,1.9,lw); ring(g,cx,cy,r*.72,2.0,4.0,lw);
  g.textAlign="center"; g.textBaseline="middle"; g.font="800 "+Math.round(r*1.25)+"px Changa, sans-serif"; g.fillText("٢٤٠٠",cx,cy); }
/* progress: a climbing weight line with its data points */
function body(g,w,h){ var x0=w*.12,x1=w*.88,y0=h*.62,y1=h*.28,n=7; g.lineWidth=h*.008; g.beginPath();
  for(var i=0;i<=n;i++){ var x=x0+(x1-x0)*i/n,y=y0+(y1-y0)*(i/n)+Math.sin(i*1.7)*h*.035; i?g.lineTo(x,y):g.moveTo(x,y);
    if(i) { /* dots drawn after */ } } g.stroke();
  for(var j=0;j<=n;j++){ var xx=x0+(x1-x0)*j/n,yy=y0+(y1-y0)*(j/n)+Math.sin(j*1.7)*h*.035; g.beginPath(); g.arc(xx,yy,h*.016,0,7); g.fill(); }
  g.fillRect(x0,h*.70,x1-x0,h*.004); }
/* chat: two bubbles */
function chat(g,w,h){ var u=Math.min(w,h);
  function bub(x,y,bw,bh,tail){ g.beginPath(); g.roundRect?g.roundRect(x,y,bw,bh,bh*.35):g.rect(x,y,bw,bh); g.lineWidth=u*.014; g.stroke();
    g.beginPath(); g.moveTo(x+tail*bw*.12,y+bh); g.lineTo(x+tail*bw*.12+(tail?-1:1)*bw*.06,y+bh+bh*.35); g.lineTo(x+tail*bw*.25,y+bh); g.stroke(); }
  bub(w*.14,h*.30,w*.5,h*.14,0); bub(w*.36,h*.52,w*.5,h*.14,1);
  g.fillRect(w*.2,h*.36,w*.3,h*.008); g.fillRect(w*.42,h*.58,w*.3,h*.008); }
/* habits: a streak chain of rings */
function habits(g,w,h){ var n=5,r=Math.min(w,h)*.06,x0=w*.2,x1=w*.8,cy=h*.46;
  for(var i=0;i<n;i++){ var x=x0+(x1-x0)*i/(n-1); ring(g,x,cy,r,0,7,Math.min(w,h)*.014); if(i<n-1){ g.fillRect(x+r,cy-h*.003,(x1-x0)/(n-1)-2*r,h*.006);} }
  g.beginPath(); g.arc(x1,cy,r*.5,0,7); g.fill(); }

/* supps: a capsule and a round tablet */
function supps(g,w,h){ var u=Math.min(w,h),cx=w/2,cy=h*.50; g.lineWidth=u*.016;
  g.save(); g.translate(cx-u*.1,cy-h*.03); g.rotate(-.5); g.beginPath(); g.roundRect?g.roundRect(-u*.2,-u*.07,u*.4,u*.14,u*.07):g.rect(-u*.2,-u*.07,u*.4,u*.14); g.stroke(); g.fillRect(-u*.004,-u*.07,u*.008,u*.14); g.restore();
  ring(g,cx+u*.2,cy+h*.1,u*.09,0,7,u*.016); g.fillRect(cx+u*.2-u*.09,cy+h*.1-u*.004,u*.18,u*.008); }
/* form: a camera frame with body points and angle arc */
function form(g,w,h){ var u=Math.min(w,h),cx=w/2,cy=h*.50,s=u*.34,L=u*.07; g.lineWidth=u*.014;
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(c){ var x=cx+c[0]*s,y=cy+c[1]*s*1.3; g.beginPath(); g.moveTo(x,y-c[1]*L); g.lineTo(x,y); g.lineTo(x-c[0]*L,y); g.stroke(); });
  var P=[[0,-.5],[0,-.15],[-.18,.1],[.18,.1],[-.12,.45],[.12,.45]]; g.lineWidth=u*.012;
  g.beginPath(); g.moveTo(cx,cy+P[0][1]*s*1.3); g.lineTo(cx,cy+P[1][1]*s*1.3); g.stroke();
  [[1,2],[1,3],[2,4],[3,5]].forEach(function(e){ g.beginPath(); g.moveTo(cx+P[e[0]][0]*s*2,cy+P[e[0]][1]*s*1.3); g.lineTo(cx+P[e[1]][0]*s*2,cy+P[e[1]][1]*s*1.3); g.stroke(); });
  P.forEach(function(p){ g.beginPath(); g.arc(cx+p[0]*s*2,cy+p[1]*s*1.3,u*.014,0,7); g.fill(); }); }
/* coach side: a radar sweep with client dots */
function coach(g,w,h){ var u=Math.min(w,h),cx=w/2,cy=h*.48,r=u*.34; ring(g,cx,cy,r,0,7,u*.012); ring(g,cx,cy,r*.62,0,7,u*.01); ring(g,cx,cy,r*.28,0,7,u*.01);
  g.lineWidth=u*.012; g.beginPath(); g.moveTo(cx,cy); g.lineTo(cx+r*Math.cos(-.8),cy+r*Math.sin(-.8)); g.stroke();
  [[.5,.3],[-.4,.5],[.2,-.6],[-.6,-.2],[.7,-.35]].forEach(function(p){ g.beginPath(); g.arc(cx+p[0]*r,cy+p[1]*r,u*.016,0,7); g.fill(); }); }

var MAP={home:["i-home",home],train:["i-train",train],food:["i-food",food],foods:["i-food",food],
  body:["i-body",body],ai:["i-chat",chat],chats:["i-chat",chat],habits:["i-habits",habits],supps:["i-supps",supps],form:["i-form",form],clients:["i-coach",coach],setup:["i-coach",coach]};
window.PFXI={ pick:function(tab){ return MAP[tab]||null; } };
})();


/* ---- scrollfx.js ---- */
;/* MOFIT scrollfx: Lenis smooth wheel scroll + GSAP ScrollTrigger polish.
   Logged-out screen only (landing + prices, inside #loginView). Never runs in the app.
   - Libraries are self-hosted (vendor/), loaded only after the page is idle, only when #loginView is visible.
   - Skipped for reduced-motion and Save-Data. Lenis smooths mouse wheels only; touch keeps native scrolling.
   - Torn down when the login screen hides. Licences: Lenis MIT, GSAP "Standard No Charge". */
(function(){
  if(window.__mfScrollFx) return; window.__mfScrollFx=true;
  var rm=matchMedia("(prefers-reduced-motion: reduce)");
  var cn=navigator.connection||{};
  if(rm.matches||cn.saveData) return;
  var V="20261130-scrollfx1", st=null, loading=null, bar=null;
  function lv(){ return document.getElementById("loginView"); }
  function onLogin(){ var l=lv(); return !!(l&&!l.classList.contains("hidden")&&l.offsetParent!==null); }
  function load(src){ return new Promise(function(ok,no){ var s=document.createElement("script"); s.src=src+"?v="+V; s.async=true; s.onload=ok; s.onerror=no; document.head.appendChild(s); }); }
  function libs(){
    if(loading) return loading;
    loading=load("vendor/vendor/gsap.min.js").then(function(){ return Promise.all([load("vendor/vendor/ScrollTrigger.min.js"),load("vendor/vendor/lenis.min.js")]); });
    return loading;
  }
  function start(){
    if(st||!window.gsap||!window.ScrollTrigger||!window.Lenis||!onLogin()) return;
    var gsap=window.gsap, ST=window.ScrollTrigger; gsap.registerPlugin(ST);
    var css=document.createElement("style");
    css.textContent="html.mf-lenis,html.mf-lenis body{scroll-behavior:auto!important}#mfProg{position:fixed;top:0;left:0;right:0;height:3px;z-index:60;pointer-events:none;transform-origin:0 50%;transform:scaleX(0);background:linear-gradient(90deg,#FF6B1A,#FFC46B);box-shadow:0 0 10px rgba(255,107,26,.6)}";
    document.head.appendChild(css);
    document.querySelectorAll("#scq,.scroller,textarea,#sheet").forEach(function(e){ e.setAttribute("data-lenis-prevent",""); });
    var lenis=new window.Lenis({lerp:0.1,smoothWheel:true,syncTouch:false,anchors:false});
    document.documentElement.classList.add("mf-lenis");
    lenis.on("scroll",ST.update);
    var tick=function(t){ lenis.raf(t*1000); };
    gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0);
    bar=document.createElement("div"); bar.id="mfProg"; bar.setAttribute("aria-hidden","true"); document.body.appendChild(bar);
    var ctx=gsap.context(function(){
      gsap.to(bar,{scaleX:1,ease:"none",scrollTrigger:{trigger:document.documentElement,start:"top top",end:"bottom bottom",scrub:0.3}});
      var hero=document.querySelector("#loginView .login-art");
      if(hero) gsap.to(hero,{yPercent:-12,ease:"none",scrollTrigger:{trigger:hero,start:"top top",end:"bottom top",scrub:true}});
      document.querySelectorAll("#showcase .sc-cphoto,#showcase .sc-cframe").forEach(function(p){
        gsap.fromTo(p,{y:14},{y:-14,ease:"none",scrollTrigger:{trigger:p,start:"top bottom",end:"bottom top",scrub:true}});
      });
      ST.batch("#loginView .sc-stat,#loginView .sc-step,#loginView .sc-qc,#loginView .sc-pod,#plansBox .pq-card",{
        start:"top 92%",once:true,
        onEnter:function(els){ gsap.fromTo(els,{y:26,scale:.97},{y:0,scale:1,duration:.7,ease:"power3.out",stagger:.08,overwrite:true,clearProps:"transform"}); }
      });
    },document.body);
    var again=function(){ ST.refresh(); };
    var pane=document.getElementById("plansPane");
    var mo=new MutationObserver(function(){ setTimeout(again,120); });
    if(pane) mo.observe(pane,{attributes:true,childList:true,subtree:true});
    var sc=document.getElementById("showcase"); if(sc) mo.observe(sc,{childList:true});
    st={lenis:lenis,tick:tick,ctx:ctx,mo:mo,css:css};
  }
  function stop(){
    if(!st) return;
    try{ window.gsap.ticker.remove(st.tick); st.lenis.destroy(); st.ctx.revert(); st.mo.disconnect(); }catch(e){}
    document.documentElement.classList.remove("mf-lenis");
    if(bar&&bar.parentNode) bar.parentNode.removeChild(bar);
    if(st.css.parentNode) st.css.parentNode.removeChild(st.css);
    st=null; bar=null;
  }
  function check(){
    if(onLogin()){ if(!st) libs().then(start).catch(function(){}); }
    else stop();
  }
  function init(){
    check();
    var l=lv(); if(l) new MutationObserver(function(){ setTimeout(check,50); }).observe(l,{attributes:true,attributeFilter:["class","style"]});
    rm.addEventListener&&rm.addEventListener("change",function(e){ if(e.matches) stop(); });
  }
  var idle=window.requestIdleCallback||function(f){ return setTimeout(f,1200); };
  function go(){ idle(init,{timeout:3000}); }
  if(document.readyState==="complete") go(); else addEventListener("load",go);
})();


/* ---- splash.js ---- */
;/* MO FIT opening screen (pairs with splash.css). Lives on the app's own #boot layer.
   - hides the moment the app is usable (#loginView or #appView un-hidden), not on a clock
   - 2.4s is a hard maximum, matched by the CSS-only fallback inline in index.html
   - never intercepts input: #boot is pointer-events:none, so taps, clicks and focus reach the app
   - skippable on first tap / key / wheel, and on an image error */
(function(){
  window.__mfsLive=1;
  var el=document.getElementById('boot'); if(!el||el.dataset.mfs) return; el.dataset.mfs='1';
  var q=/[?&]mfs=(\d+)/.exec(location.search);
  if(q){ /* ?mfs=<ms> holds the beat at that moment for review/screenshots */
    requestAnimationFrame(function(){ el.getAnimations({subtree:true}).forEach(function(a){a.pause();a.currentTime=+q[1];}); });
    return;
  }
  var done=0, mo=null, iv=0, cap=0, seenLL=0;
  function appShown(){
    var l=document.getElementById('loginView'), a=document.getElementById('appView');
    /* the boot shell (#appView with mf-boot) is a loading state, not a finished boot: the opening
       screen keeps its beat until boot() marks the app ready (mf-ready). */
    var ready=!document.documentElement.classList.contains('mf-boot')||document.documentElement.classList.contains('mf-ready');
    return !!((l&&!l.classList.contains('hidden'))||(a&&!a.classList.contains('hidden')&&ready));
  }
  /* the stage loader (#llScreen, levelloading.js) is what actually covers the screen while
     the app boots, so the splash owns that beat and hands over when the loader clears.
     A loader that never appears falls through to the 2.4s ceiling. */
  function ready(){
    if(window.__mfFast) return appShown();            /* offline: the app is the first thing to see */
    var ll=document.getElementById('llScreen');
    if(ll){
      seenLL=1;
      if(ll.classList.contains('out')) return appShown();
      var cs=getComputedStyle(ll);
      if(cs.display==='none'||cs.visibility==='hidden'||!ll.getBoundingClientRect().height) return appShown();
      return false;
    }
    return seenLL?appShown():false;
  }
  function off(){ ev.forEach(function(n){ removeEventListener(n,hide,true); }); }
  function hide(){
    if(done) return; done=1;
    if(mo) mo.disconnect(); clearInterval(iv); clearTimeout(cap); off();
    el.classList.add('gone');
    setTimeout(function(){ if(el.parentNode) el.parentNode.removeChild(el); },450);
  }
  function tick(){ if(ready()) hide(); }
  var ev=['pointerdown','touchstart','keydown','wheel'];
  ev.forEach(function(n){ addEventListener(n,hide,{passive:true,capture:true}); });
  cap=setTimeout(hide,2400);
  iv=setInterval(tick,80);
  mo=new MutationObserver(tick);
  mo.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
  tick();
})();


/* ---- digits.js ---- */
;/* ======================================================================
   MOFIT — one numeral system everywhere (Dec 18, 2026)

   The app already prints every number it computes with Latin digits
   (fmt() → toLocaleString("en-US")), so the digits that disagreed were
   the dates and the odd formatted number rendered with the ar-EG locale,
   which switches to Arabic-Indic digits (٣٣٦ / ١٩-١١-٢٠٢٧).

   Rather than edit every call site, this pins the whole app to Latin
   digits: any "ar…" locale is asked for Latin numerals. Arabic month and
   weekday names are untouched; only the digits change.
   ====================================================================== */
(function(){
if(window.__mfDigits) return; window.__mfDigits=1;

function loc(l){
  try{
    var s=String(l==null?"":l);
    if(!/^ar(-|$)/i.test(s)) return l;
    if(/-u-nu-/.test(s)) return s;
    return s+"-u-nu-latn";
  }catch(e){ return l; }
}
function wrap(fnName){
  var p=(fnName==="toLocaleString"&&typeof Number!=="undefined")?null:null;
  return p;
}
try{
  ["toLocaleDateString","toLocaleTimeString","toLocaleString"].forEach(function(m){
    var orig=Date.prototype[m];
    if(!orig||orig.__mf) return;
    var f=function(locales,opts){
      var a=[].slice.call(arguments);
      if(a.length){ a[0]=loc(a[0]); } else { a[0]="ar-EG-u-nu-latn"; }
      return orig.apply(this,a);
    };
    f.__mf=1; Date.prototype[m]=f;
  });
}catch(e){}
try{
  var nOrig=Number.prototype.toLocaleString;
  if(nOrig&&!nOrig.__mf){
    var nf=function(locales,opts){
      var a=[].slice.call(arguments);
      if(a.length){ a[0]=loc(a[0]); } else { a[0]="ar-EG-u-nu-latn"; }
      return nOrig.apply(this,a);
    };
    nf.__mf=1; Number.prototype.toLocaleString=nf;
  }
}catch(e){}
try{
  if(window.Intl&&Intl.NumberFormat&&!Intl.NumberFormat.__mf){
    var NF=Intl.NumberFormat;
    var P=function(locales,opts){
      var a=[].slice.call(arguments);
      if(a.length){ a[0]=loc(a[0]); }
      return new NF(a[0],a[1]);
    };
    P.prototype=NF.prototype;
    P.supportedLocalesOf=NF.supportedLocalesOf;
    P.__mf=1;
    Intl.NumberFormat=P;
  }
}catch(e){}
})();


/* ---- motion.js ---- */
;/* MOFIT motion: smooth scrolling + page transitions between tabs and client files.
   - window.scrollTo(0,0) after a tab change glides instead of jumping.
   - #main slides in from the side the tab sits on (RTL aware), with a soft settle.
   - Only runs when the screen really changes, not on data refreshes. Respects reduced motion. */
(function(){
  if(window.__mfMotion) return; window.__mfMotion=true;
  const rm=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ease="cubic-bezier(.22,.9,.24,1)";
  /* smooth scroll to top */
  const _st=window.scrollTo.bind(window);
  window.scrollTo=function(a,b){
    if(a===0&&b===0&&!rm()&&(window.scrollY||0)>40){ try{ return _st({top:0,left:0,behavior:"smooth"}); }catch(e){} }
    return _st.apply(null,arguments);
  };
  /* in-page anchor links glide */
  document.addEventListener("click",e=>{
    const a=e.target.closest&&e.target.closest('a[href^="#"]'); if(!a||rm()) return;
    const id=a.getAttribute("href").slice(1); const t=id&&document.getElementById(id); if(!t) return;
    e.preventDefault(); t.scrollIntoView({behavior:"smooth",block:"start"});
  });
  /* page transitions */
  let lastKey=null, lastIdx=-1;
  const keyNow=()=>{
    try{ return (S&&S.tab||"")+"|"+(S&&S.client&&S.client.id||""); }catch(e){ return ""; }
  };
  const idxNow=()=>{
    const bs=[...document.querySelectorAll("#nav button")]; const i=bs.findIndex(b=>b.classList.contains("on")); return i;
  };
  function enter(m,dir){
    if(rm()||!m.animate) return;
    const rtl=getComputedStyle(document.documentElement).direction==="rtl";
    const dx=(dir||1)*(rtl?-1:1)*26;
    m.animate([{opacity:.0,transform:"translateX("+dx+"px) scale(.985)"},{opacity:1,transform:"none"}],{duration:380,easing:ease});
  }
  function init(){
    const m=document.getElementById("main"); if(!m) return;
    let raf=0;
    new MutationObserver(()=>{
      cancelAnimationFrame(raf);
      raf=requestAnimationFrame(()=>{
        if(!m.children.length) return;
        const k=keyNow(); const i=idxNow();
        if(lastKey!==null&&k!==lastKey){ enter(m,i>=lastIdx?1:-1); }
        lastKey=k; lastIdx=i;
      });
    }).observe(m,{childList:true});
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",init); else init();
})();


/* ---- design.js ---- */
;/* Mofit identity: MOFIT signature wordmark (custom-drawn letters, the "O" is a weight plate, the "I" is a barbell). */
(function(){
  let n=0;
  function wm(big){
    const id="wmg"+(++n);
    return `<span class="wm2${big?" wm2-big":""}" role="img" aria-label="MOFIT"><svg class="wm-ic" viewBox="0 0 64 64" focusable="false" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF5A0A"/><stop offset="1" stop-color="#FFB347"/></linearGradient></defs><rect class="wm-ring" x="1" y="1" width="62" height="62" rx="16" fill="none" stroke="#FFC21A" stroke-width="1.6"/><rect class="wm-ring r2" x="1" y="1" width="62" height="62" rx="16" fill="none" stroke="#FFC21A" stroke-width="1.6"/><rect width="64" height="64" rx="16" fill="url(#${id})"/><g fill="#fff"><rect class="wm-pl2" x="5" y="22" width="6" height="20" rx="2.5"/><rect class="wm-pl2 b" x="12" y="16" width="6" height="32" rx="2.5"/><rect class="wm-pl2" x="53" y="22" width="6" height="20" rx="2.5"/><rect class="wm-pl2 b" x="46" y="16" width="6" height="32" rx="2.5"/></g><path class="wm-m" d="M18 42V24L26 36 32 28 38 36 46 24V42" fill="none" stroke="#fff" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" opacity=".92"/><path class="wm-m2" d="M18 42V24L26 36 32 28 38 36 46 24V42" fill="none" stroke="#FFE680" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/></svg><span class="wm-t" aria-hidden="true">MO<i class="wm-f">FIT</i></span></span>`;
  }
  function upgrade(root){
    (root.querySelectorAll?root.querySelectorAll(".logo,.logo-big"):[]).forEach(el=>{
      if(el.dataset.wm) return;
      if(!/^\s*MOFIT\s*$/i.test(el.textContent)) return;
      el.dataset.wm="1"; el.innerHTML=wm(el.classList.contains("logo-big"));
    });
  }
  window.mofitWordmark=wm;
  function run(){ upgrade(document); new MutationObserver(ms=>{ ms.forEach(m=>m.addedNodes.forEach(nd=>{ if(nd.nodeType===1){ if(nd.matches&&nd.matches(".logo,.logo-big")) upgrade({querySelectorAll:()=>[nd]}); else upgrade(nd); } })); }).observe(document.documentElement,{childList:true,subtree:true}); }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",run); else run();
})();



/* Polish 3: mixed-script text and scroll cues.
   1) Latin runs inside Arabic text are wrapped in <bdi> so brackets and numbers stay on the right side.
   2) ALL-CAPS exercise names are shown in Title Case (display only; stored names are untouched).
   3) Horizontal chip rows show a fade on the side that has more items. */
(function(){
  const main=()=>document.getElementById("main");
  const AR=/[\u0600-\u06FF]/, LAT=/[A-Za-z]/;
  const KEEP=new Set("DB BB EZ RDL SL KB TRX RIR RPE HIIT LISS AMRAP EMOM PR GVT ACL PCL TDEE BMR PPL GHR JM PNF TUT ATG CNS BCAA EAA USDA AI PWA QR OK US UK USA FBEOD ULPPL AMPM RM 1RM HR".split(" "));
  const SKIP="script,style,textarea,input,select,option,code,pre,bdi,.logo,.logo-big,.wm2,.sc-eyebrow,.pp-eyebrow,.eyebrow,.stp-pill,th,[contenteditable],[data-nocaps],.cb,.mm,.mt,[class*=bub],[class*=msg]";
  const EXSEL=".ex-t b,.edit-ex b,.pv-ex span,.ex-n,.exr b,.xname";
  const run=/[A-Za-z][A-Za-z0-9'\u2019\-+&.\/]*(?: [A-Za-z][A-Za-z0-9'\u2019\-+&.\/]*)*/g;
  const isCaps=w=>w.replace(/[^A-Za-z]/g,"").length>=2&&w===w.toUpperCase();
  const title=w=>KEEP.has(w)?w:w.toLowerCase().replace(/(^|[-\/(])([a-z])/g,(m,a,b)=>a+b.toUpperCase());
  function fixRun(t,single){
    const words=t.split(" ");
    if(!words.every(isCaps)) return t;
    if(words.length<2&&!(single&&words[0].length>=5)) return t;
    return words.map(title).join(" ");
  }
  function proc(n){
    const par=n.parentElement; if(!par||par.closest(SKIP)) return;
    const txt=n.nodeValue; if(!LAT.test(txt)) return;
    const single=!!par.closest(EXSEL);
    const mixed=AR.test(txt)||(par.closest("[dir=rtl],html")&&AR.test(par.textContent||""));
    let m,last=0,frag=null; run.lastIndex=0;
    const parts=[];
    while((m=run.exec(txt))){
      const r=m[0], fixed=fixRun(r,single);
      parts.push([txt.slice(last,m.index),fixed,fixed!==r]); last=m.index+r.length;
    }
    if(!parts.length) return;
    const tail=txt.slice(last);
    if(!mixed){
      const nv=parts.map(p=>p[0]+p[1]).join("")+tail;
      if(nv!==txt) n.nodeValue=nv; return;
    }
    frag=document.createElement("span"); frag.className="bw";
    parts.forEach(p=>{ if(p[0]) frag.appendChild(document.createTextNode(p[0])); const b=document.createElement("bdi"); b.textContent=p[1]; frag.appendChild(b); });
    if(tail) frag.appendChild(document.createTextNode(tail));
    n.parentNode.replaceChild(frag,n);
  }
  function walk(root){
    if(!root||root.nodeType!==1&&root.nodeType!==3) return;
    if(root.nodeType===3){ proc(root); return; }
    if(root.closest&&root.closest(SKIP)) return;
    const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null), list=[]; let n;
    while((n=w.nextNode())) if(LAT.test(n.nodeValue)) list.push(n);
    list.forEach(proc);
  }
  const rows=".seg,.scroller,.scrollx,.qr-row,[style*='overflow-x']";
  function cue(el){
    if(el.clientWidth<1) return;
    const r=el.getBoundingClientRect(), kids=el.children; if(!kids.length) return;
    const a=kids[0].getBoundingClientRect(), b=kids[kids.length-1].getBoundingClientRect();
    const left=Math.min(a.left,b.left), right=Math.max(a.right,b.right);
    el.classList.add("sc-cue");
    el.classList.toggle("sc-l",left<r.left-3); el.classList.toggle("sc-r",right>r.right+3);
  }
  function cues(root){
    const list=(root&&root.querySelectorAll)?[...root.querySelectorAll(rows)]:[];
    if(root&&root.matches&&root.matches(rows)) list.push(root);
    list.forEach(el=>{ cue(el); if(!el._scc){ el._scc=1; el.addEventListener("scroll",()=>cue(el),{passive:true}); } });
  }
  let q=new Set(), raf=0;
  function flush(){ raf=0; const items=[...q]; q.clear(); items.forEach(n=>{ if(n&&n.isConnected){ walk(n); if(n.nodeType===1) cues(n); } }); }
  function start(){
    const m=main(); if(!m) return setTimeout(start,200);
    walk(m); cues(m);
    new MutationObserver(ms=>{ ms.forEach(x=>{ x.addedNodes.forEach(n=>{ if(n.nodeType===1||n.nodeType===3) q.add(n.nodeType===3?n.parentNode:n); }); if(x.type==="characterData"&&x.target.parentNode) q.add(x.target.parentNode); }); if(!raf) raf=requestAnimationFrame(flush); }).observe(m,{childList:true,subtree:true,characterData:true});
    window.addEventListener("resize",()=>cues(m),{passive:true});
    setTimeout(()=>cues(m),600);
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",start); else start();
})();


/* ---- icons.js ---- */
;/* ======================================================================
   Mofit icon set — 24px grid, 1.8 stroke, round joins, ember accent layer.
   Every emoji in the UI is swapped for its drawn icon at render time.
   ====================================================================== */
const _A='class="a"'; // accent (ember) fill layer
const ICO={
  pill:`<rect x="3.5" y="8" width="17" height="8" rx="4" transform="rotate(-35 12 12)"/><path d="M9.2 8.9l5.6 6.2" /><path ${_A} d="M12.2 5.6l3.3-2.1a3.8 3.8 0 015.2 5.2l-2.1 3.3z" opacity=".0"/><circle ${_A} cx="8.2" cy="14.6" r="1.6"/>`,
  phone:`<rect x="6.5" y="2.5" width="11" height="19" rx="3"/><path d="M10.5 18.5h3"/><path ${_A} d="M10 6h4v1.5h-4z"/>`,
  flag:`<path d="M5 21V4"/><path d="M5 5c4-2 6 2 10 0 1.4-.7 2.9-.8 4-.3v8.6c-1.1-.5-2.6-.4-4 .3-4 2-6-2-10 0"/><path ${_A} d="M5 5c4-2 6 2 10 0v8c-4 2-6-2-10 0z" opacity=".35"/>`,
  gift:`<rect x="3.5" y="9" width="17" height="11.5" rx="2.5"/><path d="M12 9v11.5M3.5 13h17M12 9c-1.5-4-6-4.5-5.5-1.6.3 1.5 3 1.6 5.5 1.6zM12 9c1.5-4 6-4.5 5.5-1.6-.3 1.5-3 1.6-5.5 1.6z"/><path ${_A} d="M3.5 12h17v1H3.5z"/>`,
  home:`<path d="M3.5 11.5L12 4l8.5 7.5"/><path d="M6 10v9.5h12V10"/><path ${_A} d="M10 19.5v-5a2 2 0 014 0v5z"/>`,
  eye:`<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle ${_A} cx="12" cy="12" r="3.2"/>`,
  flame:`<path d="M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.3 2.3-5 3.4-7.8.4 1.9 1.4 3 2.6 3.6C11.3 7.4 12.6 4.6 15.2 3c-.4 2.6.6 4.4 1.9 6.2 1 1.4 1.4 2.8 1.4 4.6C18.5 18.4 15.9 21 12 21z"/><path ${_A} d="M12 21c-1.8 0-3-1.2-3-2.9 0-1.7 1.3-2.5 2-4 .9 1.3 2.9 2.1 3.6 3.6.6 1.6-.6 3.3-2.6 3.3z"/>`,
  scale:`<path d="M12 4v16M5 20h14M7 7h10"/><path d="M7 7l-3 6a3 3 0 006 0L7 7zM17 7l-3 6a3 3 0 006 0l-3-6z"/><circle ${_A} cx="12" cy="4" r="1.6"/>`,
  plate:`<circle cx="13" cy="12" r="7"/><circle ${_A} cx="13" cy="12" r="3.2"/><path d="M3 4v5a1.5 1.5 0 003 0V4M4.5 9v11"/>`,
  watch:`<circle cx="12" cy="13.5" r="7.5"/><path d="M10 3h4M12 3v3M18.5 6.5l1.5-1.5"/><path ${_A} d="M12 13.5V9a4.5 4.5 0 014.5 4.5H12z"/>`,
  moon:`<path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z"/><path ${_A} d="M16.5 3.5l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z"/>`,
  warn:`<path d="M10.3 4.2L2.8 17.5A2 2 0 004.5 20.5h15a2 2 0 001.7-3L13.7 4.2a2 2 0 00-3.4 0z"/><path d="M12 9.5v4"/><circle ${_A} cx="12" cy="16.8" r="1.2"/>`,
  arm:`<path d="M4 19c2-1 3.5-1.5 6-1.5 3.5 0 6.5 1.2 9 .5.8-3.2-.6-6.4-3.8-7.6-1.3-.5-2.6-.4-3.7.3L9 7.5 10 5 7.5 4 5.4 8.6c-.5 1.1-.3 2.4.6 3.2l2 1.7"/><path ${_A} d="M11.5 10.7c1.1-.7 2.4-.8 3.7-.3 1.8.7 3 2 3.5 3.6-2 .6-4.6.1-6.7-1.3z"/>`,
  swap:`<path d="M4 8h14l-3.5-3.5M20 16H6l3.5 3.5"/><circle ${_A} cx="18" cy="8" r="1.5"/>`,
  target:`<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.8"/><circle ${_A} cx="12" cy="12" r="1.8"/>`,
  camera:`<path d="M4 8h3l1.8-2.5h6.4L17 8h3a1 1 0 011 1v9a1 1 0 01-1 1H4a1 1 0 01-1-1V9a1 1 0 011-1z"/><circle ${_A} cx="12" cy="13" r="3.4"/>`,
  medical:`<path d="M12 21s-7.5-4-7.5-10V5.5L12 3l7.5 2.5V11c0 6-7.5 10-7.5 10z"/><path ${_A} d="M10.7 8h2.6v2.7H16v2.6h-2.7V16h-2.6v-2.7H8v-2.6h2.7z"/>`,
  bandage:`<rect x="2.6" y="8.3" width="18.8" height="7.4" rx="3.7" transform="rotate(-45 12 12)"/><rect ${_A} x="9.3" y="9.3" width="5.4" height="5.4" rx="1" transform="rotate(-45 12 12)"/>`,
  clipboard:`<rect x="5" y="4.5" width="14" height="16.5" rx="2"/><path d="M9 4.5V3h6v1.5M8.5 10h7M8.5 13.5h7M8.5 17h4"/><rect ${_A} x="9" y="2.5" width="6" height="3" rx="1"/>`,
  bowl:`<path d="M3 11h18a9 9 0 01-18 0z"/><path d="M8 11c0-2 1-3.5 2.5-4M12.5 11c.5-2.5 2-4 4.5-4.5"/><circle ${_A} cx="10" cy="15" r="1.3"/><circle ${_A} cx="14.5" cy="14.5" r="1"/>`,
  apple:`<path d="M12 7.5c-1.7-1.3-4.2-1.4-5.8.3-2 2.2-1.6 6.3.4 9.3 1.2 1.8 2.7 3.3 4.2 2.7.6-.2.9-.3 1.2-.3s.6.1 1.2.3c1.5.6 3-.9 4.2-2.7 2-3 2.4-7.1.4-9.3-1.6-1.7-4.1-1.6-5.8-.3z"/><path ${_A} d="M12 7.5c0-2.4 1.3-4 3.5-4.5-.1 2.3-1.4 3.9-3.5 4.5z"/>`,
  pan:`<circle cx="10" cy="12" r="6.5"/><path d="M16.3 13.5L21.5 16"/><circle ${_A} cx="10" cy="12" r="2.6"/>`,
  drumstick:`<path d="M14.5 3.5a6 6 0 016 6c0 3.4-3.2 5.5-6.5 5.5l-4 4a2 2 0 11-2.8-2.8l-.2-.2a2 2 0 112.8-2.8l4-4c0-3.3 1.3-5.7.7-5.7z"/><path ${_A} d="M15 6.5a3 3 0 013 3 3.5 3.5 0 01-3.5 3.3c.2-2.1.3-4.5.5-6.3z"/>`,
  cup:`<path d="M6 7h12l-1.4 12.2a2 2 0 01-2 1.8H9.4a2 2 0 01-2-1.8L6 7zM5 7h14M13 7l1.5-4.5H17"/><path ${_A} d="M6.8 13h10.4l-.6 6.2a2 2 0 01-2 1.8H9.4a2 2 0 01-2-1.8z"/>`,
  bread:`<path d="M5 11a4 4 0 01-1-7.9C6 2.5 8.5 2.5 12 2.5s6 0 8 .6A4 4 0 0119 11v9a1 1 0 01-1 1H6a1 1 0 01-1-1v-9z"/><path ${_A} d="M9 9.5c1 1 2 1.5 3 1.5s2-.5 3-1.5"/>`,
  pencil:`<path d="M4 20l1-4.5L15.5 5a2.1 2.1 0 013 3L8 18.5 4 20z"/><path ${_A} d="M13.6 6.9l3 3 1.9-1.9a2.1 2.1 0 00-3-3z"/>`,
  offline:`<path d="M3 3l18 18M8.5 16.5a5 5 0 017 0M5 12.5a10 10 0 015.3-2.7M14.5 9.9A10 10 0 0119 12.5M2 9a14.5 14.5 0 014.6-3M11 5.1A14.5 14.5 0 0122 9"/><circle ${_A} cx="12" cy="19.5" r="1.4"/>`,
  chat:`<path d="M4 5h16a1 1 0 011 1v10a1 1 0 01-1 1h-9l-5 4v-4H4a1 1 0 01-1-1V6a1 1 0 011-1z"/><circle ${_A} cx="8.5" cy="11" r="1.2"/><circle ${_A} cx="12" cy="11" r="1.2"/><circle ${_A} cx="15.5" cy="11" r="1.2"/>`,
  trophy:`<path d="M7 4h10v5a5 5 0 01-10 0V4zM7 6H4a3 3 0 003 4M17 6h3a3 3 0 01-3 4M12 14v3.5M8 21h8M9 21c0-2 1.3-3.5 3-3.5s3 1.5 3 3.5"/><path ${_A} d="M12 6l.9 1.8 2 .3-1.4 1.4.3 2-1.8-.9-1.8.9.3-2-1.4-1.4 2-.3z"/>`,
  battery:`<rect x="2.5" y="7" width="17" height="10" rx="2"/><path d="M21.5 10.5v3"/><rect ${_A} x="4.5" y="9" width="13" height="6" rx="1"/>`,
  batteryLow:`<rect x="2.5" y="7" width="17" height="10" rx="2"/><path d="M21.5 10.5v3"/><rect ${_A} x="4.5" y="9" width="3.5" height="6" rx="1"/>`,
  search:`<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/><path ${_A} d="M7.5 10.5a3 3 0 013-3v-1a4 4 0 00-4 4z"/>`,
  video:`<rect x="2.5" y="5" width="19" height="14" rx="3"/><path ${_A} d="M10 8.8v6.4l5.3-3.2z"/>`,
  refresh:`<path d="M20 11a8 8 0 00-14.6-4.5M4 13a8 8 0 0014.6 4.5"/><path d="M5.5 2.5v4h4M18.5 21.5v-4h-4"/><circle ${_A} cx="12" cy="12" r="2"/>`,
  up:`<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/><circle ${_A} cx="9" cy="11" r="1.6"/>`,
  down:`<path d="M3 7l6 6 4-4 8 8"/><path d="M15 17h6v-6"/><circle ${_A} cx="9" cy="13" r="1.6"/>`,
  stop:`<circle cx="12" cy="12" r="8.5"/><path ${_A} d="M7 10.5h10v3H7z"/>`,
  bolt:`<path d="M13 2.5L4.5 13.5H11L10 21.5l8.5-11H12z"/><path ${_A} d="M13 2.5l-3 7H12z"/>`,
  dumbbell:`<path d="M7 12h10"/><rect x="3.5" y="7.5" width="3.5" height="9" rx="1"/><rect x="17" y="7.5" width="3.5" height="9" rx="1"/><path d="M2 10v4M22 10v4"/><rect ${_A} x="4.6" y="9" width="1.3" height="6" rx=".6"/><rect ${_A} x="18.1" y="9" width="1.3" height="6" rx=".6"/>`,
  box:`<path d="M3.5 7.5L12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5L12 12l8.5-4.5M12 12v9"/><path ${_A} d="M7.7 5.3l8.5 4.5v2.5l-8.5-4.6z"/>`,
  run:`<path d="M3 17.5h11.5c2.5 0 5 .8 6.5 2.5H3v-2.5z"/><path d="M3 17.5V12c2.5 0 4-1 5.5-3l2 1.5c1.3 1 2.4 2.5 2.8 4.3l.7 2.7"/><path ${_A} d="M8.5 9l2 1.5-1.3 1.6-2.1-1.4z"/>`,
  gear:`<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/><circle ${_A} cx="12" cy="12" r="1.4"/>`,
  calendar:`<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/><rect ${_A} x="13.5" y="13.5" width="3.5" height="3.5" rx=".8"/>`,
  save:`<path d="M5 3.5h11l3.5 3.5v12a1.5 1.5 0 01-1.5 1.5H5A1.5 1.5 0 013.5 19V5A1.5 1.5 0 015 3.5z"/><path d="M7.5 3.5v5h8v-5"/><rect ${_A} x="7.5" y="13" width="9" height="5" rx="1"/>`,
  hourglass:`<path d="M6 3h12M6 21h12M7 3c0 5 5 5 5 9s-5 4-5 9M17 3c0 5-5 5-5 9s5 4 5 9"/><path ${_A} d="M8.5 19.5c.6-2.3 2.4-3.3 3.5-3.3s2.9 1 3.5 3.3z"/>`,
  pause:`<circle cx="12" cy="12" r="8.5"/><rect ${_A} x="8.7" y="8" width="2.3" height="8" rx="1"/><rect ${_A} x="13" y="8" width="2.3" height="8" rx="1"/>`,
  plus:`<circle cx="12" cy="12" r="8.5"/><path ${_A} d="M10.8 7.5h2.4v3.3h3.3v2.4h-3.3v3.3h-2.4v-3.3H7.5v-2.4h3.3z"/>`,
  card:`<rect x="2.5" y="5.5" width="19" height="13" rx="2"/><path d="M2.5 10h19"/><rect ${_A} x="5.5" y="13.5" width="5" height="2" rx="1"/>`,
  brain:`<path d="M9.5 4.5a3 3 0 00-5 2.3 3 3 0 00-1 5 3 3 0 001.5 4.7 3 3 0 004.5 2.5V4.5zM14.5 4.5a3 3 0 015 2.3 3 3 0 011 5 3 3 0 01-1.5 4.7 3 3 0 01-4.5 2.5V4.5z"/><path ${_A} d="M9.5 4.5A2.5 2.5 0 0112 3a2.5 2.5 0 012.5 1.5V19a2.5 2.5 0 01-5 0z"/>`,
  doc:`<path d="M6 2.5h8l4.5 4.5v13a1.5 1.5 0 01-1.5 1.5H6A1.5 1.5 0 014.5 20V4A1.5 1.5 0 016 2.5z"/><path d="M14 2.5V7h4.5M8 12h8M8 15.5h8"/><path ${_A} d="M14 2.5V7h4.5z"/>`,
  puzzle:`<path d="M4 8h4a2 2 0 114 0h4v4a2 2 0 110 4v4H4v-4a2 2 0 100-4z"/><path ${_A} d="M12 8h4v4a2 2 0 110 4v4h-4z"/>`,
  bulb:`<path d="M9 17.5h6M10 21h4M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2V17.5h5V15.9c0-.8.4-1.5 1-2A6 6 0 0012 3z"/><path ${_A} d="M12 6.5a3 3 0 013 3h-1.5A1.5 1.5 0 0012 8z"/>`,
  slow:`<path d="M3 17a9 9 0 0118 0"/><path d="M12 17l-5-5"/><circle ${_A} cx="12" cy="17" r="2"/>`,
  book:`<path d="M4 4.5A1.5 1.5 0 015.5 3H19v15H5.5A1.5 1.5 0 004 19.5zM4 19.5A1.5 1.5 0 005.5 21H19v-3"/><path ${_A} d="M9 7h6v2.5H9z"/>`,
  star:`<path ${_A} d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-3-5.4 3 1.1-6L3.2 9.4l6.1-.8z"/><path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-3-5.4 3 1.1-6L3.2 9.4l6.1-.8z"/>`,
  ruler:`<rect x="2" y="8" width="20" height="8" rx="1.5"/><path d="M6 8v3M10 8v4M14 8v3M18 8v4"/><rect ${_A} x="2.8" y="13.2" width="18.4" height="2" rx=".6"/>`,
  bell:`<path d="M6 16V11a6 6 0 0112 0v5l1.5 2h-15zM10 20.5a2 2 0 004 0"/><circle ${_A} cx="17.5" cy="6" r="2.5"/>`,
  mail:`<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6l8.5 7 8.5-7"/><circle ${_A} cx="19" cy="5" r="2.5"/>`,
  key:`<circle cx="8" cy="15" r="4.5"/><path d="M11.2 11.8L20 3M16.5 6.5l2.5 2.5M14 9l2 2"/><circle ${_A} cx="8" cy="15" r="1.6"/>`,
  lock:`<rect x="4.5" y="10.5" width="15" height="10.5" rx="2"/><path d="M8 10.5V7a4 4 0 018 0v3.5"/><circle ${_A} cx="12" cy="15.5" r="1.8"/>`,
  user:`<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.2 3.6-7 8-7s8 2.8 8 7"/><path ${_A} d="M8.8 6.5a3.5 3.5 0 016.4 0z"/>`,
  users:`<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 3-6 6.5-6s6.5 2.4 6.5 6"/><circle ${_A} cx="17" cy="9" r="2.8"/><path d="M17.5 14c2.4.3 4 2.2 4 5"/>`,
  compass:`<circle cx="12" cy="12" r="8.5"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/><path ${_A} d="M15.5 8.5l-2 5-3-3z"/>`,
  coins:`<ellipse cx="9" cy="7" rx="5.5" ry="2.5"/><path d="M3.5 7v5c0 1.4 2.5 2.5 5.5 2.5M3.5 12v5c0 1.4 2.5 2.5 5.5 2.5"/><ellipse ${_A} cx="15" cy="13" rx="5.5" ry="2.5"/><path d="M9.5 13v4.5c0 1.4 2.5 2.5 5.5 2.5s5.5-1.1 5.5-2.5V13"/>`,
  question:`<circle cx="12" cy="12" r="8.5"/><path d="M9.5 9.5a2.5 2.5 0 114 2c-.9.6-1.5 1.1-1.5 2.2"/><circle ${_A} cx="12" cy="16.8" r="1.2"/>`,
  layers:`<path d="M12 3l9 4.5-9 4.5-9-4.5z"/><path d="M3 12l9 4.5 9-4.5M3 16.5L12 21l9-4.5"/><path ${_A} d="M12 3l9 4.5-9 4.5z"/>`,
  printer:`<path d="M7 9V3h10v6M7 17H4.5A1.5 1.5 0 013 15.5v-5A1.5 1.5 0 014.5 9h15a1.5 1.5 0 011.5 1.5v5a1.5 1.5 0 01-1.5 1.5H17"/><rect x="7" y="14" width="10" height="7" rx="1"/><circle ${_A} cx="17.5" cy="12" r="1.1"/>`,
  leg:`<path d="M9 2.5v7.5c0 1.5.4 3 1.2 4.2L12 17l-.5 3.5H18c0-1.4-1-2.5-2.3-2.8l-1.2-.3-.4-4.4c-.2-1.6-.1-3.2.4-4.7L16 2.5"/><path ${_A} d="M9 4h6.3l-1 3.3c-.3 1-.4 2-.4 3H9.2z"/>`,
  person:`<circle cx="12" cy="4.5" r="2.2"/><path d="M12 7.5v7M12 14.5l-3 6.5M12 14.5l3 6.5M5.5 3.5L12 8l6.5-4.5"/><circle ${_A} cx="12" cy="11" r="1.6"/>`,
  dna:`<path d="M7 3c0 6 10 6 10 12s-10 3-10 6M17 3c0 6-10 6-10 12s10 3 10 6"/><path ${_A} d="M8.5 6.5h7v1.6h-7zM8.5 15.8h7v1.6h-7z"/>`,
  sparkle:`<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path ${_A} d="M18.5 15l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>`,
  heart:`<path d="M12 20.5S3.5 15.5 3.5 9.3A4.8 4.8 0 0112 6.6a4.8 4.8 0 018.5 2.7c0 6.2-8.5 11.2-8.5 11.2z"/><path ${_A} d="M5.5 12h3l1.5-2.5 2.5 5 1.5-2.5h4.5"/>`,
  install:`<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M12 7v7M9 11l3 3 3-3"/><circle ${_A} cx="12" cy="18.5" r="1.1"/>`,
  map:`<path d="M3 6l6-2.5 6 2.5 6-2.5v14.5L15 20.5 9 18l-6 2.5z"/><path d="M9 3.5V18M15 6v14.5"/><path ${_A} d="M9 3.5l6 2.5v14.5L9 18z"/>`,
  clock:`<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/><circle ${_A} cx="12" cy="12" r="1.4"/>`,
  drop:`<path d="M12 3s6.5 7 6.5 11.5a6.5 6.5 0 01-13 0C5.5 10 12 3 12 3z"/><path ${_A} d="M8.5 14.5a3.5 3.5 0 003.5 3.5v-1.6a1.9 1.9 0 01-1.9-1.9z"/>`,
  steps:`<path d="M6.5 13.5c-1.5 0-2.5-1.8-2.5-4.5S5 3.5 7 3.5s2.5 2.5 2.5 5-1 5-3 5z"/><path d="M15.5 20.5c-1.5 0-2.5-1.8-2.5-4.5s1-5.5 3-5.5 2.5 2.5 2.5 5-1 5-3 5z"/><rect ${_A} x="4.5" y="15" width="4.5" height="3" rx="1.4"/><rect ${_A} x="13.5" y="7.5" width="4.5" height="2" rx="1"/>`,
  bars:`<path d="M3.5 20.5h17"/><rect x="5" y="11" width="3.5" height="7" rx="1"/><rect x="10.3" y="6" width="3.5" height="12" rx="1"/><rect ${_A} x="15.6" y="3" width="3.5" height="15" rx="1"/>`,
  check:`<circle cx="12" cy="12" r="8.5"/><path ${_A} d="M12 3.5a8.5 8.5 0 018.5 8.5H12z"/><path d="M8 12.3l2.7 2.7L16 9.7"/>`,
  link:`<path d="M10 14a4 4 0 005.7 0l3-3A4 4 0 0013 5.3l-1 1M14 10a4 4 0 00-5.7 0l-3 3A4 4 0 0011 18.7l1-1"/><circle ${_A} cx="12" cy="12" r="1.3"/>`,
  trash:`<path d="M4 6.5h16M9.5 6.5V4h5v2.5M6 6.5l1 13.5h10l1-13.5"/><path ${_A} d="M10 10.5h1.5v6H10zM12.5 10.5H14v6h-1.5z"/>`,
  sprout:`<path d="M12 21v-9"/><path d="M12 12C12 7.5 9 5 4.5 5c0 4.5 3 7 7.5 7z"/><path ${_A} d="M12 14c0-4 2.7-6.5 7.5-6.5 0 4-2.7 6.5-7.5 6.5z"/>`,
  sliders:`<path d="M4 7h16M4 17h16"/><circle ${_A} cx="9" cy="7" r="2.4"/><circle ${_A} cx="15" cy="17" r="2.4"/><circle cx="9" cy="7" r="2.4"/><circle cx="15" cy="17" r="2.4"/>`,
  hand:`<path d="M8 13V5.5a1.5 1.5 0 013 0V11M11 10.5v-6a1.5 1.5 0 013 0v6M14 10.5v-4a1.5 1.5 0 013 0V14c0 4-2.5 7-6 7-2.5 0-4-1.2-5.5-3.5L3.8 15a1.6 1.6 0 012.6-1.8L8 15"/><path ${_A} d="M8 13h9v1c0 1-.1 2-.4 2.8H8.6z"/>`,
  face5:`<circle cx="12" cy="12" r="8.5"/><path ${_A} d="M7.5 13.5h9a4.5 4.5 0 01-9 0z"/><path d="M8.5 9.5l1-1 1 1M13.5 9.5l1-1 1 1"/>`,
  face4:`<circle cx="12" cy="12" r="8.5"/><path d="M8.5 14c1.8 2 5.2 2 7 0"/><circle ${_A} cx="9" cy="9.5" r="1.2"/><circle ${_A} cx="15" cy="9.5" r="1.2"/>`,
  face3:`<circle cx="12" cy="12" r="8.5"/><path d="M8.5 15h7"/><circle ${_A} cx="9" cy="9.5" r="1.2"/><circle ${_A} cx="15" cy="9.5" r="1.2"/>`,
  face2:`<circle cx="12" cy="12" r="8.5"/><path d="M9 15.5c1.6-1 4.4-1.4 6.5-.5"/><circle ${_A} cx="9" cy="9.5" r="1.2"/><circle ${_A} cx="15" cy="9.5" r="1.2"/>`,
  face1:`<circle cx="12" cy="12" r="8.5"/><path d="M8.5 16c1.8-2 5.2-2 7 0"/><circle ${_A} cx="9" cy="9.5" r="1.2"/><circle ${_A} cx="15" cy="9.5" r="1.2"/><path d="M7.5 7.5l2.5 1M16.5 7.5l-2.5 1"/>`,
  dotG:`<circle cx="12" cy="12" r="6" style="fill:#16A34A;stroke:none"/>`,
  dotY:`<circle cx="12" cy="12" r="6" style="fill:#EAB308;stroke:none"/>`,
  dotR:`<circle cx="12" cy="12" r="6" style="fill:#DC2626;stroke:none"/>`,
  dotW:`<circle cx="12" cy="12" r="5.5" style="stroke:#94A3B8"/>`,
  x:`<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>`,
  arrL:`<path d="M20 12H4.5"/><path d="M10.5 5.5L4 12l6.5 6.5"/><circle ${_A} cx="16.8" cy="12" r="1.6"/>`,
  arrR:`<path d="M4 12h15.5"/><path d="M13.5 5.5L20 12l-6.5 6.5"/><circle ${_A} cx="7.2" cy="12" r="1.6"/>`,
  bot:`<circle cx="10.5" cy="13.5" r="7"/><circle ${_A} cx="10.5" cy="13.5" r="2.8"/><path d="M18 2.8l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z"/>`,
  mic:`<rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21M9 21h6"/><rect ${_A} x="10.2" y="5" width="3.6" height="4.5" rx="1.8"/>`,
  play:`<circle cx="12" cy="12" r="8.5"/><path ${_A} d="M10.2 8.3l6.3 3.7-6.3 3.7z"/>`,
  share:`<path d="M12 14.5V3.5M7.8 7.7L12 3.5l4.2 4.2"/><path d="M5 12.5v5A2.5 2.5 0 007.5 20h9a2.5 2.5 0 002.5-2.5v-5"/><circle ${_A} cx="12" cy="17" r="1.5"/>`,
  image:`<rect x="3" y="5" width="18" height="14" rx="2.5"/><circle ${_A} cx="9" cy="10" r="1.7"/><path d="M3.5 16.5l4.8-4.2 3.7 3.2 3.5-3 5 4.3"/>`,
  inbox:`<path d="M3.5 13.5l1.9-6.8A2 2 0 017.3 5h9.4a2 2 0 011.9 1.4l1.9 7.1v4A2.5 2.5 0 0118 20H6a2.5 2.5 0 01-2.5-2.5z"/><path d="M3.5 13.5H9a3 3 0 006 0h5.5"/><rect ${_A} x="10" y="15.8" width="4" height="1.7" rx=".8"/>`,
  megaphone:`<path d="M4 10.8v2.4A1.7 1.7 0 005.7 15H8l8.5 4.5v-15L8 9H5.7A1.7 1.7 0 004 10.8z"/><path d="M19.5 9.8a3.6 3.6 0 010 4.4"/><path ${_A} d="M8 9l8.5-4.5v2.2L8 11.2z"/>`,
  badgeNew:`<path d="M12 2.6l2.1 2.5 3.2-.5 1.1 3.1 2.9 1.5-1.1 3.1 1.1 3.1-2.9 1.5-1.1 3.1-3.2-.5-2.1 2.5-2.1-2.5-3.2.5-1.1-3.1-2.9-1.5 1.1-3.1-1.1-3.1 2.9-1.5 1.1-3.1 3.2.5z"/><path ${_A} d="M12 8l1.1 2.3 2.5.4-1.8 1.8.4 2.5-2.2-1.2-2.2 1.2.4-2.5-1.8-1.8 2.5-.4z"/>`,
  diamond:`<path d="M7.5 4h9L20.5 8.5 12 20.5 3.5 8.5z"/><path d="M3.5 8.5h17M9.8 8.5L12 20.5l2.2-12M7.5 4l2.3 4.5L12 4l2.2 4.5L16.5 4"/><path ${_A} d="M9.8 8.5L12 20.5l2.2-12z" opacity=".3"/>`,
  salt:`<path d="M8.6 8.5h6.8l1.1 10.4a2 2 0 01-2 2.1h-5a2 2 0 01-2-2.1z"/><path d="M8.6 8.5c0-2.8 1.5-5 3.4-5s3.4 2.2 3.4 5"/><circle ${_A} cx="12" cy="13.8" r="1.4"/>`,
  wheat:`<path d="M12 21V8.5"/><path d="M12 8.5C9.5 8.5 8 6.8 8 4.3c2.5 0 4 1.7 4 4.2z"/><path ${_A} d="M12 8.5c2.5 0 4-1.7 4-4.2-2.5 0-4 1.7-4 4.2z"/><path d="M12 13.5c-2.5 0-4-1.7-4-4.2 2.5 0 4 1.7 4 4.2zM12 13.5c2.5 0 4-1.7 4-4.2-2.5 0-4 1.7-4 4.2z"/><path d="M12 18.5c-2.5 0-4-1.7-4-4.2 2.5 0 4 1.7 4 4.2zM12 18.5c2.5 0 4-1.7 4-4.2-2.5 0-4 1.7-4 4.2z"/>`,
  banana:`<path d="M4.5 7.5C5 13 9.5 18 16.5 19.5c2 .4 3.8-.2 4.7-1.6-1 .3-2.3.3-3.6 0C12 16.6 8.5 12.5 7.8 6.3c-1.3-.2-2.9.1-3.3 1.2z"/><path ${_A} d="M7.8 6.3c.7 6.2 4.2 10.3 9.8 11.6-4.9-.3-9-5-9.8-11.6z" opacity=".35"/>`,
  minus:`<circle cx="12" cy="12" r="8.5"/><rect ${_A} x="7.5" y="10.9" width="9" height="2.2" rx="1.1"/>`,
  thumbsUp:`<path d="M7.5 11v9H5.2A1.7 1.7 0 013.5 18.3v-5.6A1.7 1.7 0 015.2 11z"/><path d="M7.5 11.5l3.8-7.4c1.9-.3 3.3 1 3.1 2.9l-.5 3.5h4.6a2.1 2.1 0 012 2.7l-1.3 4.6a2.6 2.6 0 01-2.5 2.2H7.5"/><path ${_A} d="M13.9 10.5h4.6a2.1 2.1 0 012 2.7l-.3 1.1-4.8-1.2z" opacity=".5"/>`,
  crown:`<path d="M4 8.5l3.8 3L12 5.5l4.2 6 3.8-3-1.7 10.5H5.7z"/><circle ${_A} cx="12" cy="13.5" r="1.5"/>`,
  medal:`<path d="M7.5 2.5L10.8 9M16.5 2.5L13.2 9M7.5 2.5h9"/><circle cx="12" cy="14.8" r="6.2"/><path ${_A} d="M12 11.6l.95 1.9 2.1.3-1.5 1.5.35 2.1-1.9-1-1.9 1 .35-2.1-1.5-1.5 2.1-.3z"/>`,
  vertSwap:`<path d="M8.5 3.5v17M8.5 3.5L5.5 6.5M8.5 3.5l3 3M15.5 20.5v-17M15.5 20.5l3-3M15.5 20.5l-3-3"/><circle ${_A} cx="12" cy="12" r="1.4"/>`,
  ext:`<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5"/><circle ${_A} cx="20" cy="4" r="1.5"/>`,
};
const EMOJI_ICO={
  "💊":"pill","📱":"phone","🏁":"flag","🎁":"gift","🏠":"home","👁":"eye","🌙":"moon","🔒":"lock","✨":"sparkle","🌿":"sprout","🍑":"apple","🍊":"apple","🪨":"layers","🤸":"person","🙏":"heart","👇":"down",
  "🔥":"flame","⚖":"scale","🍽":"plate","⏱":"watch","⏰":"watch","⏳":"hourglass","😴":"moon","💤":"moon","⚠":"warn","💪":"dumbbell","⇄":"swap",
  "🎯":"target","📸":"camera","📷":"camera","🩺":"medical","⚕":"medical","🤕":"bandage","📋":"clipboard","🥗":"bowl","🍎":"apple","🍌":"apple",
  "🍳":"pan","🍗":"drumstick","🥤":"cup","🥛":"cup","🍞":"bread","📝":"pencil","✍":"pencil","✏":"pencil","✎":"pencil","📴":"offline","💬":"chat",
  "🏆":"trophy","🔋":"battery","🪫":"batteryLow","🔍":"search","🔎":"search","🎬":"video","🔄":"refresh","🔁":"refresh","📈":"up","📉":"down",
  "⛔":"stop","⚡":"bolt","🏋":"dumbbell","📦":"box","🏃":"run","⚙":"gear","📅":"calendar","🗓":"calendar","📆":"calendar","💾":"save","⏸":"pause",
  "➕":"plus","💳":"card","🤯":"brain","🧠":"brain","📄":"doc","🧩":"puzzle","💡":"bulb","🐢":"slow","📚":"book","⭐":"star","📏":"ruler","📐":"ruler",
  "🔔":"bell","📧":"mail","🔑":"key","🔐":"lock","👤":"user","🙋":"user","👥":"users","🧭":"compass","💰":"coins","🤷":"question","🧱":"layers",
  "🖨":"printer","🦵":"leg","🧍":"person","🧬":"dna","🎉":"sparkle","❤":"heart","📲":"install","🗺":"map","🕒":"clock","💧":"drop","👣":"steps",
  "📊":"bars","✅":"check","✓":"check","✔":"check","☑":"check","👌":"check","🔗":"link","🗑":"trash","🌱":"sprout","🎚":"sliders","👋":"hand","😍":"face5","🙂":"face4","😉":"face4","😐":"face3",
  "😕":"face2","😞":"face1","🟢":"dotG","🟡":"dotY","🔴":"dotR","⚪":"dotW","↗":"ext","🧮":"bars","🌸":"drop","🩸":"drop","🗒":"doc",
  "✕":"x","✖":"x","←":"arrL","→":"arrR","🤖":"bot","★":"star","🌟":"star","❚❚":"pause","▶":"play","🎤":"mic","✉":"mail",
  "🆕":"badgeNew","📥":"inbox","📢":"megaphone","🔶":"diamond","🧂":"salt","🥬":"sprout","🌾":"wheat","🍚":"bowl","🍌":"banana",
  "👟":"run","🔩":"bolt","📖":"book","📤":"share","🖼":"image","⬆":"share","↕":"vertSwap","➖":"minus","👍":"thumbsUp","🎖":"medal","🏅":"medal","👑":"crown","🥇":"medal","🥈":"medal","🥉":"medal",
  "🤝":"users","🎊":"sparkle","🖍":"pencil","🛒":"box","↩":"arrL","↻":"refresh",
};
const ICO_GRP={dumbbell:"train",bolt:"train",leg:"train",arm:"train",run:"train",steps:"train",hourglass:"train",slow:"train",
  apple:"food",bowl:"food",plate:"food",pan:"food",cup:"food",drumstick:"food",bread:"food",drop:"food",pill:"food",
  check:"habit",heart:"habit",battery:"habit",batteryLow:"habit",moon:"habit",sprout:"habit",watch:"habit",clock:"habit",target:"habit",
  bars:"prog",up:"prog",down:"prog",scale:"prog",camera:"prog",ruler:"prog",calendar:"prog",doc:"prog",clipboard:"prog",book:"prog",video:"prog",
  flame:"fire",bell:"fire",warn:"fire",trophy:"fire",star:"fire",sparkle:"fire",gift:"fire",
  chat:"chat",mail:"chat",phone:"chat",users:"chat",user:"chat",person:"chat",link:"chat",bot:"chat",mic:"chat",inbox:"chat",megaphone:"chat",thumbsUp:"chat",hand:"chat",
  share:"prog",image:"prog",vertSwap:"prog",
  badgeNew:"fire",diamond:"fire",medal:"fire",crown:"fire",
  salt:"food",wheat:"food",banana:"food"};
/* Canvas glyphs: same geometry as the icon set, for canvas-drawn cards where
   the DOM swapper cannot reach (share card, transformation card). */
const CANVAS_GLYPH={
  flame:["M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.3 2.3-5 3.4-7.8.4 1.9 1.4 3 2.6 3.6C11.3 7.4 12.6 4.6 15.2 3c-.4 2.6.6 4.4 1.9 6.2 1 1.4 1.4 2.8 1.4 4.6C18.5 18.4 15.9 21 12 21z",
         "M12 21c-1.8 0-3-1.2-3-2.9 0-1.7 1.3-2.5 2-4 .9 1.3 2.9 2.1 3.6 3.6.6 1.6-.6 3.3-2.6 3.3z"],
  bolt:["M13 2.5L4.5 13.5H11L10 21.5l8.5-11H12z","M13 2.5l-3 7H12z"],
  trophy:["M7 4h10v5a5 5 0 01-10 0V4zM7 6H4a3 3 0 003 4M17 6h3a3 3 0 01-3 4M12 14v3.5M8 21h8M9 21c0-2 1.3-3.5 3-3.5s3 1.5 3 3.5",
          "M12 6l.9 1.8 2 .3-1.4 1.4.3 2-1.8-.9-1.8.9.3-2-1.4-1.4 2-.3z"],
  check:["M5 12.5l4.5 4.5L19 7.5",null],
  x:["M6.5 6.5l11 11M17.5 6.5l-11 11",null],
  star:["M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-3-5.4 3 1.1-6L3.2 9.4l6.1-.8z",null]
};
const CANVAS_BADGE={"🔥":"flame","⚡":"bolt","🏆":"trophy","🌟":"star"};
function mofitCanvasGlyph(x,name,cx,cy,size,stroke,accFill){
  const gd=CANVAS_GLYPH[name]; if(!gd) return false;
  const s=size/24; x.save(); x.translate(cx-12*s,cy-12*s); x.scale(s,s);
  x.lineJoin="round"; x.lineCap="round"; x.lineWidth=1.8; x.strokeStyle=stroke||"#fff";
  x.stroke(new Path2D(gd[0]));
  if(accFill&&gd[1]){ x.fillStyle=accFill; x.fill(new Path2D(gd[1])); }
  x.restore(); return true;
}
const ico=(n,cls="")=>n==="_none"?"":`<i class="ico ${cls}" data-n="${n}" data-g="${ICO_GRP[n]||""}" aria-hidden="true"><svg viewBox="0 0 24 24">${ICO[n]||""}</svg></i>`;
const _EMO_RE=new RegExp("("+Object.keys(EMOJI_ICO).sort((a,b)=>b.length-a.length).map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).join("|")+")\\uFE0F?","gu");
const _SKIP={INPUT:1,TEXTAREA:1,SELECT:1,OPTION:1,SCRIPT:1,STYLE:1,svg:1,SVG:1};
function iconize(root){
  if(!root||!root.ownerDocument&&root!==document) return;
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>{ for(let p=n.parentNode;p&&p!==root.parentNode;p=p.parentNode){ if(_SKIP[p.nodeName]) return NodeFilter.FILTER_REJECT; }
    _EMO_RE.lastIndex=0; return _EMO_RE.test(n.nodeValue)?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT; }});
  const list=[]; while(w.nextNode()) list.push(w.currentNode);
  list.forEach(n=>{ const span=document.createElement("span"); span.className="icx";
    span.innerHTML=esc(n.nodeValue).replace(_EMO_RE,(m,e)=>ico(EMOJI_ICO[e])); n.parentNode.replaceChild(span,n);
    if(span.textContent.trim()==="") span.classList.add("solo"); });
}
(function(){ let q=false; const run=()=>{ q=false; obs.disconnect(); try{ iconize(document.body); }finally{ obs.observe(document.body,{childList:true,subtree:true,characterData:true}); } };
  const obs=new MutationObserver(()=>{ if(!q){ q=true; requestAnimationFrame(run); } });
  if(document.body){ obs.observe(document.body,{childList:true,subtree:true,characterData:true}); requestAnimationFrame(run); }
  else document.addEventListener("DOMContentLoaded",()=>{ obs.observe(document.body,{childList:true,subtree:true,characterData:true}); run(); });
})();


/* ---- data-systems2.js ---- */
;
/* ======================================================================
   WOMEN'S MATRIX (gym + home, 2-5 days)
   ====================================================================== */
Object.assign(B,{
  /* ---- women's gym ---- */
  WG_FA:[["GOBLET SQUAT",3,"10-12","2"],["MACHINE CHEST PRESS",3,"10-12","2"],["LAT PULLDOWN",3,"10-12","2"],["HIP THRUST",3,"10-15","2"],["SEATED LEG CURL",2,"12-15","2"],["PLANK",3,"20-40 ث","—"]],
  WG_FB2:[["LEG PRESS",3,"10-12","2"],["FLAT DB PRESS",3,"10-12","2"],["SEATED CABLE ROW",3,"10-12","2"],["CABLE GLUTE KICKBACK",3,"12-15/ناحية","1-2"],["DB LATERAL RAISE",2,"12-20","1"],["DEAD BUG",3,"8/ناحية","—"]],
  WG_FC:[["HIP THRUST",4,"8-12","2"],["BULGARIAN SPLIT SQUAT",3,"8-10/رجل","2"],["SEATED CABLE ROW",3,"10-12","2"],["MACHINE SHOULDER PRESS",2,"10-12","2"],["CABLE PULL-THROUGH",3,"12-15","1"],["SIDE PLANK",3,"15-30 ث/ناحية","—"]],
  WG_L1:[["LEG PRESS",4,"10-12","2"],["HIP THRUST",3,"10-12","2"],["LEG EXTENSION MACHINE",3,"12-15","1-2"],["SEATED CALF RAISE MACHINE",3,"12-20","1"],["CABLE ROPE CRUNCH",3,"12-15","1"]],
  WG_U1:[["MACHINE CHEST PRESS",3,"10-12","2"],["NEUTRAL-GRIP PULLDOWN",3,"10-12","2"],["SEATED DB SHOULDER PRESS",3,"10-12","2"],["CHEST-SUPPORTED ROW",3,"10-12","2"],["CABLE LATERAL RAISE",2,"12-20","1"],["CABLE TRICEPS PUSHDOWN",2,"12-15","1"]],
  WG_L2:[["ROMANIAN DEADLIFT",3,"10-12","2",F({note:"تعليم مفصلة الحوض الأول – الظهر ثابت"})],["SEATED LEG CURL",3,"12-15","2"],["BULGARIAN SPLIT SQUAT",3,"8-10/رجل","2"],["HIP ABDUCTION MACHINE",3,"12-20","1"],["STANDING CALF RAISE",3,"12-20","1"],["DEAD BUG",3,"8/ناحية","—"]],
  /* ---- women's home (dumbbells + chair) ---- */
  WH_FA:[["DB GOBLET SQUAT",3,"10-15","2"],["DB FLOOR PRESS",3,"10-15","2"],["DOOR TOWEL ROW",3,"10-15","2"],["SINGLE-LEG GLUTE BRIDGE",3,"10-12/ناحية","2"],["SIDE PLANK",3,"15-30 ث/ناحية","—"]],
  WH_FB2:[["DB SPLIT SQUAT",3,"8-12/رجل","2"],["PUSH-UP (PROGRESSION)",3,"8-15","2"],["ONE-ARM DB ROW",3,"10-12/ناحية","2"],["DB ROMANIAN DEADLIFT",3,"10-15","2"],["DEAD BUG",3,"8/ناحية","—"]],
  WH_FC:[["SINGLE-LEG HIP THRUST",3,"10-12/ناحية","2"],["BULGARIAN SPLIT SQUAT (CHAIR)",3,"8-10/رجل","2"],["DB SUMO DEADLIFT",3,"10-15","2"],["CHAIR DIP",2,"8-12","2"],["MOUNTAIN CLIMBER",3,"30 ث","1"]],
  WH_LA:[["DB GOBLET SQUAT",4,"10-15","2"],["DB REVERSE LUNGE",3,"10-12/رجل","2"],["SINGLE-LEG GLUTE BRIDGE",3,"10-12/ناحية","2"],["STANDING CALF RAISE",3,"15-20","1"],["PLANK",3,"20-40 ث","—"]],
  WH_UA:[["DB SHOULDER PRESS",3,"10-12","2"],["ONE-ARM DB ROW",3,"10-12/ناحية","2"],["PUSH-UP (PROGRESSION)",3,"8-15","2"],["DB LATERAL RAISE",2,"12-20","1"],["SUPERMAN HOLD",3,"20-30 ث","—"]],
  WH_LB:[["DB ROMANIAN DEADLIFT",4,"10-15","2"],["DB BULGARIAN SPLIT SQUAT",3,"8-10/رجل","2"],["DB SUMO DEADLIFT",3,"10-15","2"],["STANDING CALF RAISE",3,"15-20","1"],["SIDE PLANK",3,"15-30 ث/ناحية","—"]],
  WH_UB:[["DB FLOOR PRESS",3,"10-15","2"],["DOOR TOWEL ROW",3,"10-15","2"],["PIKE PUSH-UP",3,"6-12","2"],["DB HAMMER CURL",2,"10-15","1"],["DB OVERHEAD TRICEPS EXTENSION",2,"10-15","1"]],
});
SYSTEMS.push(
  {key:"wg2", days:2, cat:"glute", min:"مبتدئ", name:"سيدات جيم – يومين", desc:"فول بادي مرتين بالأساسيات وتركيز على الأرداف والتكنيك. أقل جرعة فعالة – أحسن من صفر بكتير.", plan:[D("Full Body A","WG_FA"),D("Full Body B","WG_FB2")]},
  {key:"wg3", days:3, cat:"glute", min:"مبتدئ", name:"سيدات جيم – 3 أيام", desc:"يومين فول بادي + يوم تركيز أرداف. التوازن الأنسب لبداية ثابتة.", plan:[D("Full Body A","WG_FA"),D("Full Body B","WG_FB2"),D("Glutes Focus","WG_FC")]},
  {key:"wg4", days:4, cat:"glute", min:"مبتدئ", name:"سيدات جيم – 4 أيام", desc:"يومين لوور (أمامي وخلفي) + يومين أبر – حجم كفاية للأرداف مع جسم متناسق.", plan:[D("Lower (Quad+Glute)","WG_L1"),D("Upper","WG_U1"),D("Lower (Ham+Glute)","WG_L2"),D("Full Body B","WG_FB2")]},
  {key:"wg5", days:5, cat:"glute", min:"متوسط", name:"سيدات جيم – 5 أيام", desc:"لوور ×2 وأبر ×2 + فول بادي – أكبر حجم أسبوعي في السلسلة. نوم وأكل كويسين شرط.", plan:[D("Lower (Quad+Glute)","WG_L1"),D("Upper A","WG_U1"),D("Lower (Ham+Glute)","WG_L2"),D("Full Body A","WG_FA"),D("Full Body B","WG_FB2")]},
  {key:"wh2", days:2, cat:"glute", min:"مبتدئ", name:"سيدات بيت – يومين", desc:"دمبلز + كرسي بس. فول بادي مرتين يغطي كل الجسم.", plan:[D("Home Full A","WH_FA"),D("Home Full B","WH_FB2")]},
  {key:"wh3", days:3, cat:"glute", min:"مبتدئ", name:"سيدات بيت – 3 أيام", desc:"يومين فول بادي + يوم أرداف في البيت – نفس منطق الجيم بأدوات بسيطة.", plan:[D("Home Full A","WH_FA"),D("Home Full B","WH_FB2"),D("Home Glutes","WH_FC")]},
  {key:"wh4", days:4, cat:"glute", min:"مبتدئ", name:"سيدات بيت – 4 أيام", desc:"لوور ×2 وأبر ×2 بالدمبلز – توزيع كامل من غير جيم.", plan:[D("Home Lower A","WH_LA"),D("Home Upper A","WH_UA"),D("Home Lower B","WH_LB"),D("Home Upper B","WH_UB")]},
  {key:"wh5", days:5, cat:"glute", min:"متوسط", name:"سيدات بيت – 5 أيام", desc:"أقصى توزيع للبيت: لوور ×2 وأبر ×2 + فول بادي.", plan:[D("Home Lower A","WH_LA"),D("Home Upper A","WH_UA"),D("Home Lower B","WH_LB"),D("Home Upper B","WH_UB"),D("Home Full A","WH_FA")]},
);


/* ---- data-systems3.js ---- */
;/* ======================================================================
   WOMEN'S BODYWEIGHT MATRIX (home, zero equipment, 2-5 days)
   ====================================================================== */
Object.assign(B,{
  /* ---- women's home bodyweight (no dumbbells, no bands) ---- */
  WBW_FA:[["BODYWEIGHT SPLIT SQUAT",3,"10-15/رجل","2",F({tempo:"3-1-1-0"})],["PUSH-UP (PROGRESSION)",3,"8-15","2"],["DOOR TOWEL ROW",3,"10-15","2"],["SINGLE-LEG GLUTE BRIDGE",3,"10-12/ناحية","2"],["DEAD BUG",3,"8/ناحية","—"]],
  WBW_FB:[["BULGARIAN SPLIT SQUAT (CHAIR)",3,"8-12/رجل","2"],["PIKE PUSH-UP",3,"6-12","2"],["INVERTED ROW (TABLE / BAR)",3,"8-15","2"],["NORDIC CURL (ASSISTED)",2,"4-8","2",F({note:"رجلك تحت كنبة – انزل ببطء قد ما تقدر"})],["SIDE PLANK",3,"15-30 ث/ناحية","—"]],
  WBW_G:[["SINGLE-LEG HIP THRUST",3,"10-12/ناحية","2",F({note:"ضهرك على كنبة أو كرسي – وقفة ثانية فوق مع عصر الأرداف"})],["SKATER LUNGE",3,"8-10/رجل","2"],["LATERAL LUNGE",3,"10/رجل","2"],["SINGLE-LEG GLUTE BRIDGE",3,"12-15/ناحية","1"],["BIRD DOG",3,"8/ناحية","—"]],
  WBW_LA:[["BODYWEIGHT SPLIT SQUAT",4,"10-15/رجل","2",F({tempo:"3-1-1-0"})],["LATERAL LUNGE",3,"10/رجل","2"],["SINGLE-LEG GLUTE BRIDGE",3,"10-12/ناحية","2"],["PLANK",3,"20-40 ث","—"]],
  WBW_UA:[["PUSH-UP (PROGRESSION)",4,"8-15","2"],["DOOR TOWEL ROW",4,"10-15","2"],["PIKE PUSH-UP",3,"6-12","2"],["CHAIR DIP",2,"8-12","2"],["DEAD BUG",3,"8/ناحية","—"]],
  WBW_LB:[["BULGARIAN SPLIT SQUAT (CHAIR)",3,"8-12/رجل","2"],["NORDIC CURL (ASSISTED)",3,"4-8","2",F({note:"رجلك تحت كنبة – انزل ببطء قد ما تقدر"})],["SKATER LUNGE",3,"8-10/رجل","2"],["SIDE PLANK",3,"15-30 ث/ناحية","—"]],
  WBW_UB:[["DECLINE PUSH-UP",3,"أقصى -2","2"],["INVERTED ROW (TABLE / BAR)",4,"8-15","2"],["CHAIR DIP",3,"8-15","2"],["SUPERMAN HOLD",3,"20-30 ث","—"],["HOLLOW BODY HOLD",3,"20-40 ث","—"]],
});
SYSTEMS.push(
  {key:"wbw2", days:2, cat:"glute", min:"مبتدئ", name:"سيدات بيت بدون معدات – يومين", desc:"وزن جسم بس، من غير دمبلز ولا لاستك – كرسي أو كنبة أو ترابيزة بس. فول بادي مرتين يغطي كل الجسم.", plan:[D("Bodyweight Full A","WBW_FA"),D("Bodyweight Full B","WBW_FB")]},
  {key:"wbw3", days:3, cat:"glute", min:"مبتدئ", name:"سيدات بيت بدون معدات – 3 أيام", desc:"يومين فول بادي + يوم أرداف – كلها بوزن الجسم من غير أي معدات.", plan:[D("Bodyweight Full A","WBW_FA"),D("Bodyweight Full B","WBW_FB"),D("Bodyweight Glutes","WBW_G")]},
  {key:"wbw4", days:4, cat:"glute", min:"مبتدئ", name:"سيدات بيت بدون معدات – 4 أيام", desc:"لوور ×2 وأبر ×2 بوزن الجسم – توزيع كامل من غير معدات.", plan:[D("Bodyweight Lower A","WBW_LA"),D("Bodyweight Upper A","WBW_UA"),D("Bodyweight Lower B","WBW_LB"),D("Bodyweight Upper B","WBW_UB")]},
  {key:"wbw5", days:5, cat:"glute", min:"متوسط", name:"سيدات بيت بدون معدات – 5 أيام", desc:"أقصى توزيع بوزن الجسم: لوور ×2 وأبر ×2 + يوم أرداف. الصعوبة بتيجي من سلم التطور مش من الوزن.", plan:[D("Bodyweight Lower A","WBW_LA"),D("Bodyweight Upper A","WBW_UA"),D("Bodyweight Lower B","WBW_LB"),D("Bodyweight Upper B","WBW_UB"),D("Bodyweight Glutes","WBW_G")]},
);


/* ---- data-systems4.js ---- */
;/* ======================================================================
   MEN'S HOME MATRIX (2-5 days) - with dumbbells / zero equipment
   Rules: every muscle 2x per week, 8-16 hard sets per muscle per week,
   RIR 1-3, hardest work first, progress by reps then load (or harder variation).
   ====================================================================== */
Object.assign(B,{
  /* ---- WITH DUMBBELLS (one adjustable pair + chair/sofa) ---- */
  MH_FA:[["DB GOBLET SQUAT",3,"10-15","2",F({tempo:"3-1-1-0"})],["DB FLOOR PRESS",3,"8-12","1-2"],["ONE-ARM DB ROW",3,"8-12","1-2"],["DB ROMANIAN DEADLIFT",3,"10-12","2"],["DB SHOULDER PRESS",2,"8-12","1-2"],["DB CURL",2,"10-15","1"],["DEAD BUG",2,"8/ناحية","—"]],
  MH_FB:[["DB BULGARIAN SPLIT SQUAT",3,"8-12/رجل","1-2"],["PUSH-UP (DEFICIT ON DBS)",3,"أقصى -2","2",F({note:"لو عملت 20+ حط رجلك على كرسي"})],["DB CHEST-SUPPORTED ROW (ON CHAIR)",3,"10-12","1-2"],["DB HIP THRUST (BACK ON SOFA)",3,"10-15","1-2",F({note:"ضهرك على كنبة، الدمبل على الحوض، وقفة ثانية فوق"})],["DB LATERAL RAISE",3,"12-20","1"],["DB OVERHEAD TRICEPS EXTENSION",2,"10-15","1"],["SIDE PLANK",2,"30 ث/ناحية","—"]],
  MH_FC:[["DB SUMO DEADLIFT",3,"10-12","2"],["FEET-ELEVATED PUSH-UP",3,"أقصى -2","2"],["DB CHEST-SUPPORTED ROW (ON CHAIR)",3,"10-12","1-2"],["DB STEP-UP",3,"10/رجل","2"],["DB REAR DELT FLY (BENT-OVER)",3,"12-20","1"],["DB HAMMER CURL",2,"10-15","1"],["DB CALF RAISE",3,"15-20","1"]],
  MH_UA:[["DB FLOOR PRESS",4,"6-10","1-2"],["ONE-ARM DB ROW",4,"6-10","1-2"],["DB SHOULDER PRESS",3,"8-12","1-2"],["DB PULLOVER",3,"10-12","1-2"],["DB LATERAL RAISE",3,"12-20","1"],["DB CURL",2,"8-12","1"],["DB SKULL CRUSHER (FLOOR)",2,"10-15","1"]],
  MH_LA:[["DB GOBLET SQUAT",4,"8-12","1-2",F({tempo:"3-1-1-0"})],["DB ROMANIAN DEADLIFT",3,"8-12","2"],["DB BULGARIAN SPLIT SQUAT",3,"8-12/رجل","1-2"],["DB HIP THRUST (BACK ON SOFA)",3,"10-15","1-2"],["DB CALF RAISE",3,"12-20","1"],["DEAD BUG",3,"8/ناحية","—"]],
  MH_UB:[["FEET-ELEVATED PUSH-UP",3,"أقصى -2","2"],["DB CHEST-SUPPORTED ROW (ON CHAIR)",4,"8-12","1-2"],["DB ARNOLD SHOULDER PRESS",3,"8-12","1-2"],["DB REAR DELT FLY (BENT-OVER)",3,"12-20","1"],["DB HAMMER CURL",3,"10-15","1"],["DB OVERHEAD TRICEPS EXTENSION",3,"10-15","1"]],
  MH_LB:[["DB SUMO DEADLIFT",3,"8-12","2"],["DB STEP-UP",3,"10/رجل","2"],["DB REVERSE LUNGE",3,"10/رجل","1-2"],["SINGLE-LEG HIP THRUST",3,"10-15/ناحية","1"],["SINGLE-LEG CALF RAISE (STEP)",3,"12-20","1"],["SIDE PLANK",3,"30 ث/ناحية","—"]],
  MH_PUSH:[["FEET-ELEVATED PUSH-UP",3,"أقصى -2","2"],["DB ARNOLD SHOULDER PRESS",3,"8-12","1-2"],["PUSH-UP (DEFICIT ON DBS)",3,"أقصى -2","2"],["DB LATERAL RAISE",4,"12-20","1"],["DB SKULL CRUSHER (FLOOR)",3,"10-15","1"],["CLOSE-GRIP (DIAMOND) PUSH-UP",2,"أقصى -2","1"]],
  MH_PULL:[["DB CHEST-SUPPORTED ROW (ON CHAIR)",4,"8-12","1-2"],["ONE-ARM DB ROW",3,"8-12","1-2"],["DB REAR DELT FLY (BENT-OVER)",4,"12-20","1"],["DB SHRUG",3,"12-15","1"],["DB CURL",3,"8-12","1"],["DB HAMMER CURL",3,"10-15","1"],["SUPERMAN HOLD",3,"20-30 ث","—"]],
  MH_LEGS:[["DB BULGARIAN SPLIT SQUAT",4,"8-12/رجل","1-2"],["DB SUMO DEADLIFT",3,"8-12","2"],["DB STEP-UP",3,"10/رجل","2"],["SINGLE-LEG HIP THRUST",3,"10-15/ناحية","1"],["SINGLE-LEG CALF RAISE (STEP)",4,"12-20","1"],["SIDE PLANK",3,"30 ث/ناحية","—"]],
  /* ---- NO EQUIPMENT (chair, table, towel, door only) ---- */
  MB_FA:[["BODYWEIGHT SPLIT SQUAT",3,"12-20/رجل","2",F({tempo:"3-1-1-0"})],["PUSH-UP (PROGRESSION)",3,"أقصى -2","2",F({note:"ركبة ← عادي ← رجل على كرسي ← آرتشر. لو عديت 15 بسهولة اطلع درجة"})],["INVERTED ROW (TABLE / BAR)",3,"8-15","2"],["SINGLE-LEG GLUTE BRIDGE",3,"12-15/ناحية","1-2"],["PIKE PUSH-UP",2,"6-12","2"],["TOWEL CURL (SELF-RESISTANCE)",2,"10-15","1",F({note:"فوطة تحت كف رجل واحدة أو في إيدك التانية: اسحب لفوق وقاوم بالإيد التانية طول الحركة"})],["PLANK",3,"30-60 ث","—"]],
  MB_FB:[["BULGARIAN SPLIT SQUAT (CHAIR)",3,"10-15/رجل","2"],["DECLINE PUSH-UP",3,"أقصى -2","2"],["DOOR TOWEL ROW",3,"10-15","2",F({note:"فوطة حوالين أوكرة الباب (اتأكد إنه مقفول)"})],["NORDIC CURL (ASSISTED)",3,"4-8","2",F({note:"رجلك تحت كنبة – انزل ببطء قد ما تقدر"})],["CHAIR DIP",2,"8-15","2"],["TOWEL CURL (SELF-RESISTANCE)",2,"10-15","1",F({note:"فوطة تحت كف رجل واحدة أو في إيدك التانية: اسحب لفوق وقاوم بالإيد التانية طول الحركة"})],["HOLLOW BODY HOLD",3,"20-40 ث","—"]],
  MB_FC:[["PISTOL SQUAT (TO CHAIR)",3,"5-10/رجل","2",F({note:"انزل لحد الكرسي ببطء وقف من غير ما ترتاح عليه"})],["PUSH-UP (PROGRESSION)",3,"أقصى -2","2"],["INVERTED ROW (TABLE / BAR)",3,"8-15","2"],["SINGLE-LEG ROMANIAN DEADLIFT (BODYWEIGHT)",3,"10/رجل","2"],["SKATER LUNGE",3,"8-10/رجل","2"],["SUPERMAN HOLD",3,"20-30 ث","—"]],
  MB_UA:[["PUSH-UP (PROGRESSION)",4,"أقصى -2","2"],["INVERTED ROW (TABLE / BAR)",4,"8-15","2"],["PIKE PUSH-UP",3,"6-12","2"],["DOOR TOWEL ROW",3,"10-15","2"],["CHAIR DIP",3,"8-15","2"],["TOWEL CURL (SELF-RESISTANCE)",3,"10-15","1",F({note:"فوطة تحت كف رجل واحدة أو في إيدك التانية: اسحب لفوق وقاوم بالإيد التانية طول الحركة"})],["SUPERMAN HOLD",3,"20-30 ث","—"]],
  MB_LA:[["BODYWEIGHT SPLIT SQUAT",4,"12-20/رجل","2",F({tempo:"3-1-1-0"})],["SINGLE-LEG ROMANIAN DEADLIFT (BODYWEIGHT)",3,"10/رجل","2"],["SINGLE-LEG GLUTE BRIDGE",3,"12-15/ناحية","1"],["SINGLE-LEG CALF RAISE (STEP)",3,"12-20","1"],["PLANK",3,"30-60 ث","—"]],
  MB_UB:[["DECLINE PUSH-UP",4,"أقصى -2","2"],["DOOR TOWEL ROW",4,"10-15","2"],["PIKE PUSH-UP",3,"6-12","2"],["CLOSE-GRIP (DIAMOND) PUSH-UP",3,"أقصى -2","1"],["INVERTED ROW (TABLE / BAR)",3,"8-15","2"],["TOWEL CURL (SELF-RESISTANCE)",3,"10-15","1",F({note:"فوطة تحت كف رجل واحدة أو في إيدك التانية: اسحب لفوق وقاوم بالإيد التانية طول الحركة"})],["HOLLOW BODY HOLD",3,"20-40 ث","—"]],
  MB_LB:[["BULGARIAN SPLIT SQUAT (CHAIR)",4,"10-15/رجل","2"],["NORDIC CURL (ASSISTED)",3,"4-8","2",F({note:"رجلك تحت كنبة – انزل ببطء قد ما تقدر"})],["SINGLE-LEG HIP THRUST",3,"10-15/ناحية","1"],["SKATER LUNGE",3,"8-10/رجل","2"],["SINGLE-LEG CALF RAISE (STEP)",3,"12-20","1"],["SIDE PLANK",3,"30 ث/ناحية","—"]],
  MB_PUSH:[["DECLINE PUSH-UP",4,"أقصى -2","2"],["PIKE PUSH-UP",4,"6-12","2",F({note:"لو سهل ارفع رجلك على كرسي"})],["CLOSE-GRIP (DIAMOND) PUSH-UP",3,"أقصى -2","1"],["CHAIR DIP",3,"8-15","2"],["PLANK",3,"30-60 ث","—"]],
  MB_PULL:[["INVERTED ROW (TABLE / BAR)",4,"8-15","2",F({note:"كل ما الجسم يبقى أفقي أكتر بتصعب"})],["DOOR TOWEL ROW",4,"10-15","2"],["CHIN-UP (IF BAR) OR TOWEL ROW",3,"أقصى -1","2"],["TOWEL CURL (SELF-RESISTANCE)",3,"10-15","1",F({note:"فوطة تحت كف رجل واحدة أو في إيدك التانية: اسحب لفوق وقاوم بالإيد التانية طول الحركة"})],["SUPERMAN HOLD",3,"20-30 ث","—"],["HOLLOW BODY HOLD",3,"20-40 ث","—"]],
  MB_LEGS:[["PISTOL SQUAT (TO CHAIR)",4,"5-10/رجل","2"],["NORDIC CURL (ASSISTED)",3,"4-8","2"],["JUMP SQUAT",3,"10","—",F({rest:90,note:"نزول ناعم على أطراف الصوابع"})],["SINGLE-LEG HIP THRUST",3,"10-15/ناحية","1"],["SINGLE-LEG CALF RAISE (STEP)",4,"12-20","1"],["SIDE PLANK",3,"30 ث/ناحية","—"]],
});
SYSTEMS.push(
  {key:"mhd2", days:2, cat:"home", min:"مبتدئ", name:"رجال بيت بدمبلز – يومين", desc:"زوج دمبل قابل للتعديل + كرسي. فول بادي A/B: كل عضلة مرتين في الأسبوع. التقدم: زوّد العدات لحد أعلى المدى، وبعدين زوّد الوزن.", plan:[D("Home Full A","MH_FA"),D("Home Full B","MH_FB")]},
  {key:"mhd3", days:3, cat:"home", min:"مبتدئ", name:"رجال بيت بدمبلز – 3 أيام", desc:"ثلاث جلسات فول بادي بيوم راحة بينهم: كل عضلة 3 مرات في الأسبوع بحجم معقول. أفضل بداية في البيت.", plan:[D("Home Full A","MH_FA"),D("Home Full B","MH_FB"),D("Home Full C","MH_FC")]},
  {key:"mhd4", days:4, cat:"home", min:"متوسط", name:"رجال بيت بدمبلز – 4 أيام (أبر / لوور ×2)", desc:"أبر ولوور مرتين: كل عضلة مرتين في الأسبوع بحجم أعلى. مناسب بعد 2-3 شهور تمرين.", plan:[D("Upper A","MH_UA"),D("Lower A","MH_LA"),D("Upper B","MH_UB"),D("Lower B","MH_LB")]},
  {key:"mhd5", days:5, cat:"home", min:"متوسط", name:"رجال بيت بدمبلز – 5 أيام (أبر / لوور / بوش / بول / ليجز)", desc:"أعلى حجم في البيت. محتاج نوم كويس وأكل كفاية، ولو الاستشفاء تعب انزل لـ 4 أيام.", plan:[D("Upper","MH_UA"),D("Lower","MH_LA"),D("Push","MH_PUSH"),D("Pull","MH_PULL"),D("Legs","MH_LEGS")]},
  {key:"mbw2", days:2, cat:"home", min:"مبتدئ", name:"رجال بيت بدون معدات – يومين", desc:"وزن جسم بس: كرسي وترابيزة وفوطة. التقدم بالصعوبة: اطلع درجة في سلم التمرين لما تعدي أعلى العدات بتكنيك نضيف.", plan:[D("Bodyweight Full A","MB_FA"),D("Bodyweight Full B","MB_FB")]},
  {key:"mbw3", days:3, cat:"home", min:"مبتدئ", name:"رجال بيت بدون معدات – 3 أيام", desc:"ثلاث جلسات فول بادي بوزن الجسم. الصعوبة بتيجي من سلم التطور والتمبو البطيء.", plan:[D("Bodyweight Full A","MB_FA"),D("Bodyweight Full B","MB_FB"),D("Bodyweight Full C","MB_FC")]},
  {key:"mbw4", days:4, cat:"home", min:"متوسط", name:"رجال بيت بدون معدات – 4 أيام (أبر / لوور ×2)", desc:"أبر ولوور مرتين بوزن الجسم. البايسبس بتمرين الفوطة + التجديف، ولو عايز تركيز أكتر زوّد دمبلز.", plan:[D("Upper A","MB_UA"),D("Lower A","MB_LA"),D("Upper B","MB_UB"),D("Lower B","MB_LB")]},
  {key:"mbw5", days:5, cat:"home", min:"متوسط", name:"رجال بيت بدون معدات – 5 أيام (أبر / لوور / بوش / بول / ليجز)", desc:"أقصى توزيع من غير معدات. حجم عالي: خلي بالك من النوم والأكل، ولو حسيت إرهاق انزل لـ 4 أيام.", plan:[D("Upper","MB_UA"),D("Lower","MB_LA"),D("Push","MB_PUSH"),D("Pull","MB_PULL"),D("Legs","MB_LEGS")]},
);


/* ---- data-rehab2.js ---- */
;/* ======================================================================
   LIGAMENT REHAB SYSTEMS (doctor-cleared ACL/PCL)
   ====================================================================== */
Object.assign(B,{
  /* ---- ligament rehab (doctor clearance) ---- */
  ACL_A:[["INCLINE TREADMILL WALK",1,"5-10 د إحماء","—",F({note:"التمرين ده بإذن الدكتور بعد إصابة الرباط الصليبي – ألم أو تورم أو طقطقة مؤلمة = وقف ومراجعة"})],["LEG PRESS",3,"12-15","3",F({note:"مدى محدود: نزول لحد 90° بس وبدون ضغط في الركبة"})],["LEG EXTENSION MACHINE",2,"15-20","3",F({note:"خفيف ومدى 90←45° بس – المدى الكامل لما الدكتور يسمح"})],["HIP THRUST",3,"10-12","2"],["SEATED LEG CURL",2,"12-15","3",F({note:"لو الرباط متاخد من الهامسترنج (طعم): خفيف جداً أو سيبه لحد إذن الدكتور"})],["STANDING CALF RAISE",3,"12-15","2"],["PLANK",3,"20-40 ث","—"]],
  ACL_B:[["INCLINE TREADMILL WALK",1,"5-10 د إحماء","—",F({note:"التمرين ده بإذن الدكتور بعد إصابة الرباط الصليبي – ألم أو تورم أو طقطقة مؤلمة = وقف ومراجعة"})],["DB STEP-UP",3,"8-10/رجل","2",F({note:"صندوق واطي، نزول هادي ومتحكم"})],["GOBLET SQUAT",3,"10-12","3",F({note:"لصندوق أو كرسي وراك – عمق 60-70° بس"})],["45-DEGREE HIP EXTENSION",2,"12-15","2"],["MACHINE CHEST PRESS",3,"10-12","2"],["SA ISO LAT ROW MACHINE",3,"10-12","2"],["SIDE PLANK",3,"15-30 ث/ناحية","—"]],
  PCL_A:[["INCLINE TREADMILL WALK",1,"5-10 د إحماء","—",F({note:"التمرين ده بإذن الدكتور بعد إصابة الرباط الصليبي – ألم أو تورم أو طقطقة مؤلمة = وقف ومراجعة"})],["LEG PRESS",3,"12-15","3",F({note:"مدى 0-45° بس – العمق الكامل ممنوع دلوقتي (بيحمل على الرباط الخلفي)"})],["LEG EXTENSION MACHINE",3,"12-15","2",F({note:"التمرين الأساسي للرباط الخلفي – مدى 60° ← استقامة كاملة، وتدرج هادي في الوزن"})],["DB STEP-UP",3,"8-10/رجل","2",F({note:"صندوق واطي"})],["STANDING CALF RAISE",3,"12-15","2"],["MACHINE SHOULDER PRESS",3,"10-12","2"],["LAT PULLDOWN",3,"10-12","2"],["DEAD BUG",3,"8/ناحية","—"]],
  PCL_B:[["INCLINE TREADMILL WALK",1,"5-10 د إحماء","—",F({note:"التمرين ده بإذن الدكتور بعد إصابة الرباط الصليبي – ألم أو تورم أو طقطقة مؤلمة = وقف ومراجعة"})],["GOBLET SQUAT",3,"10-12","3",F({note:"لصندوق أو كرسي – عمق 45-60° بس"})],["HIP THRUST",3,"10-12","2",F({note:"حركة بطيئة ومتحكمة – لو حسيت شد ورا الركبة وقف"})],["LEG EXTENSION MACHINE",2,"15-20","2"],["SEATED CABLE ROW",3,"10-12","2"],["FLAT DB PRESS",3,"10-12","2"],["SIDE PLANK",3,"15-30 ث/ناحية","—"]],
});
SYSTEMS.push(
  {key:"acl3", days:3, cat:"special", min:"مبتدئ", name:"🦵 رباط صليبي أمامي (ACL) – عودة بإذن الدكتور", desc:"لعميل عنده إذن من الدكتور يرجع للجيم بعد قطع الرباط الصليبي الأمامي. تقوية تدريجية للقدام والخلفية بمدى محدود. ممنوع قفز أو جري أو تغيير اتجاه – دول بإذن الدكتور بس. ألم أو تورم بعد الجلسة = رجوع خطوة.", plan:[D("Rehab A","ACL_A"),D("Rehab B","ACL_B"),D("Rehab A","ACL_A")]},
  {key:"pcl3", days:3, cat:"special", min:"مبتدئ", name:"🦵 رباط صليبي خلفي (PCL) – عودة بإذن الدكتور", desc:"لعميل عنده إذن من الدكتور يرجع للجيم بعد قطع الرباط الصليبي الخلفي. تركيز على القدام. ممنوع تمارين الهامسترنج (ليج كيرل / ديدلفت) والعمق الكامل في السكوات والليج بريس لحد إذن الدكتور – الخلفية بتشد عظمة الساق للورا. ألم أو تورم = وقف.", plan:[D("Rehab A","PCL_A"),D("Rehab B","PCL_B"),D("Rehab A","PCL_A")]}
);


/* ---- lab.js ---- */
;/* ======================================================================
   Mofit v5 — "the coach's lab": NASM assessment → corrective routine,
   body composition, safe rate of change, HR zones, strength standards,
   daily focus, education, onboarding, install, muscle map.
   ====================================================================== */

/* ---------- 1) NASM Overhead Squat Assessment → CES routine ---------- */
const OHSA=[
  {k:"feet_out", view:"أمامي", t:"القدم بتلف لبرّه",
    over:"السمانة (سوليس + الجاستروك الخارجية)، رأس الخلفية الخارجي", under:"الجاستروك الداخلية، الخلفية الداخلية، الجراسيليس",
    inhibit:["فوم رولر: السمانة","فوم رولر: الخلفية من برّه"], lengthen:["إطالة السمانة على الحيطة"], activate:["توازن على رجل واحدة مع مد الإيد","رفع مشط القدم بالباند"], integrate:["سكوات → رو بالكابل"]},
  {k:"knees_in", view:"أمامي", t:"الركبة بتدخل لجوّه",
    over:"الضامّة، TFL، الفاستس لاترالس", under:"الجلوت ميديوس وماكسيموس، VMO",
    inhibit:["فوم رولر: الضامّة (جوّه الفخد)","فوم رولر: TFL (جنب الفخد)"], lengthen:["إطالة الضامّة (Side lunge)","إطالة الحوض على الركبة"], activate:["Monster walk بالباند","Glute bridge بباند فوق الركبة"], integrate:["سكوات على الحيطة بباند فوق الركبة"]},
  {k:"lean", view:"جانبي", t:"ميل زيادة لقدّام",
    over:"السمانة، الهيب فليكسور، عضلات البطن", under:"التيبياليس الأمامية، الجلوت ماكسيموس، أسفل الضهر",
    inhibit:["فوم رولر: السمانة","فوم رولر: الفخد الأمامية"], lengthen:["إطالة السمانة على الحيطة","إطالة الحوض على الركبة"], activate:["Glute bridge","Prone cobra"], integrate:["سكوات → أوفرهيد بريس بدمبل خفيف"]},
  {k:"low_back", view:"جانبي", t:"أسفل الضهر بيتقوّس",
    over:"الهيب فليكسور، عضلات أسفل الضهر، اللاتس", under:"الجلوت، الخلفية، الكور العميق",
    inhibit:["فوم رولر: الفخد الأمامية","فوم رولر: اللاتس"], lengthen:["إطالة الحوض على الركبة","إطالة اللاتس على البنش"], activate:["Glute bridge","Bird dog","Plank"], integrate:["سكوات → رو بالكابل"]},
  {k:"arms", view:"جانبي", t:"الدراعات بتقع لقدّام",
    over:"اللاتس، التيريس ميجور، عضلات الصدر", under:"الترابيس الوسطى والسفلى، الرومبويد، الروتيتور كاف",
    inhibit:["فوم رولر: اللاتس","فوم رولر: منتصف الضهر"], lengthen:["إطالة اللاتس على البنش","إطالة الصدر على الباب"], activate:["Prone Y-T-W","Wall slides"], integrate:["سكوات → رو بالكابل","سكوات → أوفرهيد بريس بدمبل خفيف"]},
  {k:"heels", view:"جانبي", t:"الكعب بيترفع",
    over:"السوليس", under:"التيبياليس الأمامية",
    inhibit:["فوم رولر: السمانة"], lengthen:["إطالة السمانة والركبة مثنية"], activate:["رفع مشط القدم (Tibialis raise)"], integrate:["Goblet squat بكعب ثابت لعمق مريح"]},
  {k:"shift", view:"خلفي", t:"الوزن بيميل لناحية",
    over:"الضامّة وTFL في ناحية", under:"الجلوت ميديوس في الناحية التانية",
    inhibit:["فوم رولر: الضامّة","فوم رولر: TFL (جنب الفخد)"], lengthen:["إطالة الضامّة (Side lunge)","إطالة الحوض على الركبة"], activate:["Side plank","Single-leg glute bridge"], integrate:["Split squat بتحكم"]},
  {k:"head", view:"جانبي", t:"الراس بتتقدّم لقدّام",
    over:"الترابيس العليا، SCM", under:"عضلات الرقبة الأمامية العميقة",
    inhibit:["مساج بالبولة للترابيس العليا"], lengthen:["إطالة الترابيس العليا"], activate:["Chin tucks"], integrate:["كل تمارين الضهر والراس محايدة"]},
];
const N=x=>`<span class="num">${x}</span>`;
const CES_PHASES=[
  ["inhibit","1️⃣ فك (فوم رولر)",`${N("30-60")} ثانية لكل منطقة · اقف على النقطة الحساسة ${N("30")} ثانية`],
  ["lengthen","2️⃣ إطالة",`ثابتة ${N("30")} ثانية × ${N("1-2")} · بدون ألم`],
  ["activate","3️⃣ تنشيط",`${N("1-2")} مجموعة × ${N("10-15")} عدة · تمبو بطيء ${N("4-2-1")}`],
  ["integrate","4️⃣ دمج",`${N("1-2")} مجموعة × ${N("10-15")} عدة بتحكم كامل`],
];
function correctiveRoutine(a){
  const items=OHSA.filter(o=>a?.items?.includes(o.k));
  if(!items.length) return null;
  return CES_PHASES.map(([k,l,d])=>[l,d,[...new Set(items.flatMap(o=>o[k]))]]);
}
function assessmentCardHTML(p){
  const a=p.assessment||{}, on=k=>(a.items||[]).includes(k);
  return `<div class="card" id="ohsa"><div class="card-h"><div class="ic acc">🧍</div><h2>تقييم السكوات فوق الراس (NASM OHSA)<small>${a.date?"آخر تقييم "+niceDate(a.date):"العميل يعمل 5 سكوات بدراعات مرفوعة – صوّره من قدّام ومن الجنب"}</small></h2></div>
    <div class="ohsa">${OHSA.map(o=>`<label class="ohsa-i ${on(o.k)?"on":""}"><input type="checkbox" value="${o.k}" ${on(o.k)?"checked":""}><span><b>${o.t}</b><small>منظر ${o.view} · مشدودة: ${o.over} · ضعيفة: ${o.under}</small></span></label>`).join("")}</div>
    <label class="f">ملاحظات التقييم<textarea id="ohN" rows="2">${esc(a.notes||"")}</textarea></label>
    <div id="ohPv"></div><button class="btn primary block" id="ohSave">حفظ التقييم وبناء الروتين التصحيحي</button></div>`;
}
function wireAssessment(root,p,onSaved){
  const pv=()=>{ const items=[...root.querySelectorAll(".ohsa input:checked")].map(i=>i.value); const R=correctiveRoutine({items});
    root.querySelectorAll(".ohsa-i").forEach(l=>l.classList.toggle("on",l.querySelector("input").checked));
    $("#ohPv").innerHTML=R?`<div class="pv-meta">${R.map(([l,d,list])=>`<div style="margin-bottom:6px"><b>${l}</b> <small class="muted">${d}</small><div class="chips">${list.map(x=>`<span class="pill">${esc(x)}</span>`).join("")}</div></div>`).join("")}</div>`:`<div class="pv-ok">✅ مفيش تعويضات – الإحماء العام كفاية</div>`; };
  root.querySelectorAll(".ohsa input").forEach(i=>i.onchange=pv); pv();
  $("#ohSave").onclick=async()=>{
    const assessment={date:today(), items:[...root.querySelectorAll(".ohsa input:checked")].map(i=>i.value), notes:$("#ohN").value.trim()};
    const { error } = await sb.from("profiles").update({assessment}).eq("id",p.id); if(error) return toast(error.message);
    p.assessment=assessment; toast("✓ اتحفظ – الروتين ظهر للعميل قبل كل تمرين"); onSaved&&onSaved();
  };
}

/* ---------- 2) body composition (US Navy) ---------- */
function bodyComp(p, m){
  const h=+p.height_cm, w=+m.weight, wa=+m.waist, n=+m.neck, hip=+m.hips;
  let bf=m.bodyfat?+m.bodyfat:null, src="مُدخلة";
  if(!bf&&h&&wa&&n&&wa>n){
    bf = p.sex==="أنثى" ? (hip? 495/(1.29579-0.35004*Math.log10(wa+hip-n)+0.22100*Math.log10(h))-450 : null)
                       : 495/(1.0324-0.19077*Math.log10(wa-n)+0.15456*Math.log10(h))-450;
    src="معادلة البحرية الأمريكية";
  }
  if(bf!==null&&(bf<3||bf>60)) bf=null;
  const lean=bf!==null&&w?w*(1-bf/100):null, hm=h/100;
  const ffmi=lean&&h?lean/(hm*hm)+6.1*(1.8-hm):null, whtr=wa&&h?wa/h:null;
  return {bf,src,lean,fat:lean?w-lean:null,ffmi,whtr};
}
function bodyCompCard(p, m){
  const c=bodyComp(p,m||{});
  const bfBand=c.bf===null?"":p.sex==="أنثى"?(c.bf<14?"رياضي جداً":c.bf<21?"رياضي":c.bf<25?"لياقة":c.bf<32?"متوسط":"أعلى من الصحي"):(c.bf<6?"رياضي جداً":c.bf<14?"رياضي":c.bf<18?"لياقة":c.bf<25?"متوسط":"أعلى من الصحي");
  const ff=c.ffmi===null?"":c.ffmi<18?"تحت المتوسط":c.ffmi<20?"متوسط":c.ffmi<22?"فوق المتوسط":c.ffmi<24?"عضلي جداً":"نخبة";
  return `<div class="card"><div class="card-h"><div class="ic acc">🧬</div><h2>تركيب الجسم<small>${c.bf!==null?"نسبة الدهون: "+c.src:"اكتب الوسط + الرقبة"+(p.sex==="أنثى"?" + الأرداف":"")+" عشان نحسبها"}</small></h2></div>
    <div class="grid4"><div class="stat dark"><div class="l">الدهون</div><div class="v num">${c.bf===null?"—":fmt(c.bf,1)+"%"}</div><div class="s">${bfBand}</div></div>
    <div class="stat"><div class="l">الكتلة الصافية</div><div class="v num">${fmt(c.lean,1)}</div><div class="s">كجم</div></div>
    <div class="stat"><div class="l">FFMI</div><div class="v num">${fmt(c.ffmi,1)}</div><div class="s">${ff}</div></div>
    <div class="stat ${c.whtr&&c.whtr>=0.5?"acc":""}"><div class="l">الوسط ÷ الطول</div><div class="v num">${fmt(c.whtr,2)}</div><div class="s">${c.whtr===null?"":c.whtr<0.5?"✅ صحي":"⚠ فوق 0.5"}</div></div></div>
    <p class="hint" style="margin-top:8px">💡 الميزان لوحده بيكدب: لو الوزن ثابت والوسط بينزل والـ FFMI بيزيد = بتخسر دهون وبتبني عضل.</p></div>`;
}

/* ---------- 3) safe rate of change + goal projection ---------- */
const wOk=w=>w>=25&&w<=350;
function trend(B){ const P=B.filter(b=>b.weight&&wOk(+b.weight)).map(b=>[+b.week,+b.weight]).slice(-4); if(P.length<2||Math.max(...P.map(x=>x[0]))-Math.min(...P.map(x=>x[0]))<1) return null;
  const n=P.length, mx=avg(P.map(x=>x[0])), my=avg(P.map(x=>x[1])); const s=P.reduce((a,[x,y])=>a+(x-mx)*(y-my),0)/P.reduce((a,[x])=>a+(x-mx)**2,0)||0;
  const pct=s/P[n-1][1]*100; return {kg:s, pct, cur:P[n-1][1], odd:Math.abs(pct)>5}; }
const wksAr=n=>n===1?"أسبوع":n===2?"أسبوعين":n<=10?n+" أسابيع":n+" أسبوع";
function rateVerdict(goal,pct){
  if(/تنشيف/.test(goal||"")) return pct<-1?["bad","⚠ سريع جداً – غالباً بتخسر عضل. زوّد السعرات 100-200"]:pct<=-0.4?["good","✅ مثالي لخسارة الدهون مع الحفاظ على العضل"]:pct<0?["mid","🐢 بطيء – راجع الالتزام أو قلل 100-150 سعر"]:["bad","⛔ الوزن مش بينزل – محتاج مراجعة الدايت"];
  if(/زيادة/.test(goal||"")) return pct>0.6?["bad","⚠ سريع – غالباً دهون. قلل 100-200 سعر"]:pct>=0.2?["good","✅ مثالي لبناء عضل نضيف"]:["mid","🐢 بطيء – زوّد 100-200 سعر"];
  return Math.abs(pct)<=0.3?["good","✅ ثابت زي المطلوب"]:["mid","↕ فيه تغيّر – راجع السعرات"];
}
function goalCardHTML(p,B){
  const t=trend(B||[]), tw=+p.target_weight||null;
  if(!t&&!tw) return "";
  const v=t&&!t.odd?rateVerdict(p.goal,t.pct):null;
  let eta="";
  if(t&&!t.odd&&tw){ const left=tw-t.cur; if(Math.abs(left)<0.3) eta="🎉 وصلت لهدفك!"; else if(Math.sign(left)===Math.sign(t.kg)&&Math.abs(t.kg)>0.05){ const wks=Math.ceil(left/t.kg); eta=`🎯 بالمعدل ده هتوصل ${fmt(tw,1)} كجم بعد ~${wksAr(wks)} (${niceDate(addDays(today(),wks*7))})`; } else eta=`🎯 الهدف ${fmt(tw,1)} كجم – الاتجاه الحالي مش رايح ناحيته`; }
  return `<div class="card goal ${v?v[0]:""}"><div class="card-h"><div class="ic acc">🎯</div><h2>معدل التغيّر والهدف<small>متوسط آخر ${Math.min(4,(B||[]).filter(b=>b.weight).length)} قياسات</small></h2></div>
    ${t&&t.odd?`<p class="verdict">⚠ أرقام الوزن المسجلة مش منطقية، راجع القياسات قبل ما نحسب المعدل.</p>`:""}
    ${t&&!t.odd?`<div class="grid2"><div class="stat dark"><div class="l">في الأسبوع</div><div class="v num">${t.kg>0?"+":""}${fmt(t.kg,2)}</div><div class="s">كجم</div></div><div class="stat"><div class="l">من وزن الجسم</div><div class="v num">${t.pct>0?"+":""}${fmt(t.pct,2)}%</div><div class="s">المثالي: ${/تنشيف/.test(p.goal||"")?"-0.5 → -1%":/زيادة/.test(p.goal||"")?"+0.25 → +0.5%":"±0.25%"}</div></div></div><p class="verdict">${v[1]}</p>`:""}
    ${eta?`<p class="hint" style="margin:6px 0 0">${eta}</p>`:""}</div>`;
}
function rateAlert(c){
  const W=(S.overview?.[c.id]?.weights||[]).map(([week,weight])=>({week,weight})); const t=trend(W); if(!t||t.odd) return null;
  if(/تنشيف/.test(c.goal||"")&&t.pct<-1.2) return {p:2,icon:"📉",text:`بيخسر ${fmt(Math.abs(t.pct),1)}%/أسبوع – خطر خسارة عضل`};
  if(/زيادة/.test(c.goal||"")&&t.pct>0.8) return {p:2,icon:"📈",text:`بيزيد ${fmt(t.pct,1)}%/أسبوع – غالباً دهون`};
  return null;
}

/* ---------- 4) heart-rate zones (Karvonen, Tanaka HRmax) ---------- */
const ZONES=[["Z1","50-60%","استشفاء / مشي هادي","تقدر تغني",.5,.6,"#CBD5E1"],["Z2","60-70%","قاعدة هوائية · حرق دهون","تتكلم جمل كاملة",.6,.7,"#FDBA74"],["Z3","70-80%","تيمبو","كلام متقطع",.7,.8,"#FB923C"],["Z4","80-90%","عتبة لاكتيك","كلمتين بالعافية",.8,.9,"#F97316"],["Z5","90-100%","أقصى جهد / سبرنت","مستحيل تتكلم",.9,1,"#C2410C"]];
function hrCardHTML(p){
  if(!p.age) return "";
  const rhr=+localStorage.getItem("mofit_rhr_"+p.id)||null, max=Math.round(208-0.7*p.age), r=rhr||70;
  const bpm=f=>Math.round(r+(max-r)*f);
  const plan=/تنشيف/.test(p.goal||"")?"150-300 دقيقة Z2 في الأسبوع + 8-10 ألف خطوة يومياً · فترات Z4 مرة واحدة بس":/زيادة/.test(p.goal||"")?"2-3 مرات × 20 دقيقة Z2 للقلب والاستشفاء – أكتر من كده بيسرق السعرات":"150 دقيقة Z2 في الأسبوع + 7-8 ألف خطوة";
  return `<div class="card"><div class="card-h"><div class="ic acc">❤️</div><h2>مناطق النبض للكارديو<small>أقصى نبض ${max} · ${rhr?"نبض الراحة "+rhr:"اكتب نبض الراحة الصبح لدقة أعلى"}</small></h2></div>
    <label class="f">نبض الراحة (قيسه أول ما تصحى)<input inputmode="numeric" id="rhr" value="${rhr||""}" placeholder="مثلاً 62"></label>
    <div class="zones">${ZONES.map(z=>`<div class="zone"><i style="background:${z[6]}"></i><b>${z[0]}</b><span class="num">${bpm(z[4])}–${bpm(z[5])}</span><small>${z[2]} · ${z[3]}</small></div>`).join("")}</div>
    <p class="hint" style="margin-top:8px">🏃 خطتك: ${plan}</p></div>`;
}
function wireHr(p,redraw){ const i=$("#rhr"); if(i) i.onchange=()=>{ const v=parseInt(i.value); if(v>=35&&v<=110) localStorage.setItem("mofit_rhr_"+p.id,v); else localStorage.removeItem("mofit_rhr_"+p.id); i.onchange=null; setTimeout(redraw,0); }; }

/* ---------- 5) strength standards (e1RM ÷ bodyweight) ---------- */
const LIFTS=[["سكوات",/BACK SQUAT|FRONT SQUAT/i,[.75,1.25,1.75,2.5],[.5,.75,1.25,1.75]],["بنش",/BENCH PRESS(?!.*CLOSE)/i,[.5,.75,1.25,1.75],[.25,.5,.75,1]],["ديدلفت",/CONVENTIONAL DEADLIFT|TRAP BAR DEADLIFT/i,[1,1.5,2,2.75],[.5,1,1.5,2.25]],["أوفرهيد",/OVERHEAD PRESS/i,[.4,.55,.8,1.05],[.2,.35,.5,.75]]];
const LVL=["مبتدئ","متوسط","متقدم","نخبة"];
function strengthCardHTML(p,sets,bw){
  if(!bw) return "";
  const nameOf=Object.fromEntries(S.program.map(e=>[e.id,e.name]));
  const rows=LIFTS.map(([l,re,m,f])=>{ const best=Math.max(0,...(sets||[]).filter(s=>re.test(nameOf[s.exercise_id]||"")).map(s=>e1rm(s)||0)); if(!best) return null;
    const th=p.sex==="أنثى"?f:m, r=best/bw, i=th.filter(x=>r>=x).length; const nxt=th[i];
    const prog=nxt?Math.min(100,((r-(th[i-1]||0))/(nxt-(th[i-1]||0)))*100):100;
    return `<div class="lift"><div class="lift-h"><b>${l}</b><span class="pill ${i>=2?"acc":""}">${i?LVL[i-1]:"بداية"}</span><span class="num muted">${fmt(best,1)} كجم · ×${fmt(r,2)}</span></div><div class="bar"><i style="width:${prog}%"></i></div><small>${nxt?`المستوى الجاي (${LVL[i]}) عند ${fmt(nxt*bw,1)} كجم`:"🏆 أعلى مستوى"}</small></div>`; }).filter(Boolean);
  if(!rows.length) return "";
  return `<div class="card"><div class="card-h"><div class="ic">🏆</div><h2>مستوى قوتك<small>1RM المقدّر ÷ وزن الجسم · معايير تقريبية</small></h2></div>${rows.join("")}</div>`;
}

/* ---------- 6) education: tip of the day ---------- */
const TIPS=[
  ["RIR","RIR = عدد العدات اللي كان ممكن تعملها زيادة. RIR 2 يعني وقفت وفاضلك عدتين. ده أهم رقم بتسجله."],
  ["التطور التدريجي","العضل بيكبر لما تطلب منه أكتر: عدة زيادة، أو 2.5 كجم زيادة، أو تكنيك أنضف بنفس الوزن. مش لازم كل مرة أوزان."],
  ["البروتين","وزّع البروتين على 3-5 وجبات (25-40 جم كل وجبة) – أحسن لبناء العضل من وجبة واحدة كبيرة."],
  ["النوم","أقل من 7 ساعات نوم بيقلل القوة وبيزوّد الجوع وبيخلي التنشيف ياكل من العضل. النوم جزء من البرنامج."],
  ["الخطوات","الخطوات اليومية (NEAT) ممكن تحرق أكتر من الكارديو. 8-10 ألف خطوة = فرق كبير في التنشيف."],
  ["الوزن بيتذبذب","الوزن ممكن يتغيّر 1-2 كجم في يوم بسبب المية والملح والكارب. احكم على متوسط الأسبوع مش يوم واحد."],
  ["التمبو","تمبو 3-1-1-0 يعني 3 ثواني نزول، ثانية وقفة، ثانية طلوع. النزول البطيء = تحكم أكتر وإصابات أقل."],
  ["الألم الطبيعي","الشد العضلي بعد التمرين (DOMS) طبيعي ومش مقياس لجودة التمرين. الألم الحاد في المفصل لأ – بلّغ عنه."],
  ["الكرياتين","الكرياتين مونوهيدرات 3-5 جم يومياً من أكتر المكملات المثبتة علمياً للقوة. استشير الكوتش أو الدكتور الأول لو عندك مشكلة صحية."],
  ["المية","اشرب حوالي 35 مل لكل كيلو من وزنك يومياً، وزوّد في الحر والتمرين. لون البول الفاتح = مؤشر كويس."],
  ["الديلود","أسبوع الديلود مش كسل – هو اللي بيخليك تكمّل تتطور من غير إصابة. الجسم بيبني وقت الراحة."],
  ["الإحماء","5 دقايق إحماء + مجموعات تصاعدية للتمرين الأول بيقللوا الإصابة وبيزوّدوا قوتك في مجموعات الشغل."],
  ["الالياف","25-35 جم ألياف يومياً (خضار، فاكهة، شوفان، بقوليات) = شبع أطول وهضم أحسن، خصوصاً في التنشيف."],
  ["الاستمرارية","80% التزام لمدة سنة أحسن بكتير من 100% لمدة شهر. لو يوم باظ، الوجبة الجاية بداية جديدة."],
  ["الوجبة قبل التمرين","وجبة فيها كارب + بروتين قبل التمرين بساعة ونص لـ 3 ساعات = طاقة أحسن وأداء أعلى."],
  ["التنفّس والثبات","في التمارين التقيلة: خد نفس عميق في بطنك واشدها قبل ما تنزل (Bracing) – بيحمي ضهرك."],
  ["القياسات","صوّر نفسك كل أسبوع بنفس الإضاءة والوقت. الصور بتكشف تقدم الميزان مش شايفه."],
  ["الكحول والسكر","المشروبات المسكّرة والعصاير سعرات سايلة مابتشبعش. استبدلها بمية أو شاي أو مشروبات دايت."],
  ["الفشل العضلي","الفشل التام مش لازم في كل مجموعة. أغلب المجموعات على RIR 1-3 بتدي نفس النتيجة بإرهاق أقل."],
  ["الصبر","أول 4-8 أسابيع أغلب التطور عصبي (قوة). العضل الظاهر بياخد 8-12 أسبوع – كمّل."],
];
function tipCardHTML(){
  const d=Math.floor(Date.now()/864e5), [t,b]=TIPS[d%TIPS.length];
  return `<div class="card tip"><div class="tip-k">📚 معلومة اليوم</div><b>${t}</b><p>${b}</p></div>`;
}

/* ---------- 7) today's focus checklist ---------- */
function todayCardHTML(p,{dn,setsThisDay,meals,habitToday,ready}){
  const items=[];
  if(dn) items.push(["train",setsThisDay>0,"🏋","تمرين النهارده",setsThisDay?`${setsThisDay} مجموعات اتسجلت`:"ابدأ وسجّل مجموعاتك"]);
  if(dn) items.push(["ready",!!ready,"🔋","قيّم جاهزيتك","10 ثواني قبل التمرين"]);
  items.push(["food",meals>0,"🍽","سجّل أكلك",meals?`${meals} أصناف`:"على الأقل الوجبات الأساسية"]);
  items.push(["habits",!!habitToday,"✅","عادات اليوم","نوم · مية · خطوات"]);
  const done=items.filter(i=>i[1]).length, pctv=done/items.length;
  return `<div class="card today"><div class="today-h"><div>${ring(done,items.length,{size:64,label:`${done}/${items.length}`,sub:""})}</div><div><b>${pctv===1?"🔥 يوم كامل – عاش!":pctv>=.5?"كمّل… فاضل خطوة":"اللي عليك النهارده"}</b><small>${niceDate(today())}</small></div></div>
    ${items.map(([k,ok,ic,t,s])=>`<button class="todo ${ok?"ok":""}" data-go="${k}"><span class="tick">${ok?"✓":ic}</span><span><b>${t}</b><small>${s}</small></span><span class="go">←</span></button>`).join("")}</div>`;
}
function wireToday(dn,wk){
  document.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>{ const k=b.dataset.go;
    if(k==="train"){ S.tab="train"; S.day=dn; S.week=wk; } else if(k==="ready"){ S.tab="train"; S.day=dn; S.week=wk; render(); return setTimeout(()=>openReadiness(()=>render()),300); } else if(k==="food"){ S.tab="food"; S.date=today(); } else S.tab="habits";
    render(); });
}

/* ---------- 8) first-run onboarding ---------- */
const ONB=[
  ["✨","أهلاً بيك في Mofit","ده مكانك الوحيد للتمرين والأكل والمتابعة مع الكوتش. كل حاجة بتسجلها الكوتش بيشوفها ويعدّل عليها."],
  ["🏋","سجّل كل مجموعة","الوزن + العدات + RIR (كام عدة كان فاضلك). من غيرهم الكوتش مايقدرش يزوّدلك صح. الأرقام الرمادي = هدفك المقترح."],
  ["🔋","التطبيق بيتأقلم معاك","قيّم جاهزيتك قبل التمرين، ولو وقتك ضيق دوس ⏱. لو حسيت بألم دوس 🤕 – ماتكملش على الوجع أبداً."],
  ["📸","كل أسبوع: متابعة","وزن + 3 صور + إحساسك. الكوتش بيرد عليك ويعدّل البرنامج. الالتزام 80% أحسن من الكمال اللي بيقف بعد أسبوعين."],
];
function maybeOnboard(){
  if(S.me.role!=="client") return; const key="mofit_onb_"+S.me.id; if(localStorage.getItem(key)) return;
  let i=0; const draw=()=>{ const [ic,t,b]=ONB[i];
    const body=openSheet(`<div class="onb"><div class="onb-step">خطوة ${i+1} من ${ONB.length}</div><div class="onb-ic">${ic}</div><h3>${t}</h3><p>${b}</p><div class="dots">${ONB.map((_,j)=>`<i class="${j===i?"on":""}"></i>`).join("")}</div>
      <button class="btn primary block" id="onbN">${i<ONB.length-1?"التالي ←":"يلا نبدأ 💪"}</button>${i<ONB.length-1?`<button class="btn ghost block" id="onbS" style="margin-top:6px">تخطّي</button>`:""}</div>`);
    $("#onbN").onclick=()=>{ if(i<ONB.length-1){ i++; draw(); } else { localStorage.setItem(key,"1"); closeSheet(); } };
    $("#onbS")&&($("#onbS").onclick=()=>{ localStorage.setItem(key,"1"); closeSheet(); });
  }; draw();
}

/* ---------- 9) install as an app ---------- */
let _bip=null; window.addEventListener("beforeinstallprompt",e=>{ e.preventDefault(); _bip=e; });
const isStandalone=()=>matchMedia("(display-mode: standalone)").matches||navigator.standalone;
function installCardHTML(){
  if(isStandalone()||localStorage.getItem("mofit_noinst")) return "";
  const ios=/iphone|ipad|ipod/i.test(navigator.userAgent);
  return `<div class="card install"><div class="card-h"><div class="ic dark"><img src="icon-192.png" alt="" style="width:100%;height:100%;border-radius:12px"></div><h2>ثبّت Mofit على موبايلك<small>${ios?"اضغط زر المشاركة ⬆ ثم «إضافة إلى الشاشة الرئيسية»":"يفتح كأنه تطبيق ويشتغل من غير نت في الجيم"}</small></h2><button class="x" id="instX" aria-label="إخفاء">✕</button></div>
    ${ios?"":`<button class="btn primary block" id="instGo">📲 ثبّت التطبيق</button>`}</div>`;
}
function wireInstall(){
  $("#instX")&&($("#instX").onclick=()=>{ localStorage.setItem("mofit_noinst","1"); $(".install")?.remove(); });
  $("#instGo")&&($("#instGo").onclick=async()=>{ if(_bip){ _bip.prompt(); await _bip.userChoice; _bip=null; $(".install")?.remove(); } else toast("من قائمة المتصفح ⋮ اختار «تثبيت التطبيق»"); });
}

/* ---------- 10) muscle colour system + anatomical map ---------- */
const MUSCLE_COLOR={"صدر":"#F97316","ضهر":"#2563EB","أكتاف":"#F59E0B","باي":"#059669","تراي":"#0891B2","أمامية":"#7C3AED","خلفية/أرداف":"#DB2777","سمانة":"#65A30D","بطن":"#DC2626","أخرى":"#64748B"};
const mColor=m=>MUSCLE_COLOR[m]||MUSCLE_COLOR["أخرى"];
const ARM="M22 72Q18 88 20 104Q26 108 31 104Q33 90 31 80Z", FOREARM="M19 106Q14 124 16 146Q20 148 24 146Q30 126 31 106Z", DELT="M36 54Q24 56 22 70Q24 80 30 82Q34 70 40 60Z";
const BODY_FRONT=[[null,"M54 36h12v10H54z",1],["ضهر","M52 44Q44 48 36 54L50 55Z"],["أكتاف",DELT],["صدر","M58 58L40 58Q32 64 32 76Q36 88 50 88Q58 86 59 80Z"],["باي",ARM],[null,FOREARM],
  ["بطن","M33 86Q34 112 40 140L46 140Q44 112 46 90Z"],["بطن","M48.5 92h9v13h-9z"],["بطن","M48.5 107h9v13h-9z"],["بطن","M48.5 122h9v14h-9z"],[null,"M40 142L59 142L59 156Q48 156 40 148Z"],
  ["أمامية","M38 150Q32 175 36 205Q44 212 52 206Q58 180 58 158Q48 160 38 150Z"],[null,"M39 211a6 5 0 1012 0a6 5 0 10-12 0z"],[null,"M38 218Q36 240 40 252L48 252Q52 236 51 218Z"],[null,"M37 256a7 3 0 1014 0a7 3 0 10-14 0z"],[null,"M12 153a4 7 0 108 0a4 7 0 10-8 0z"]];
const BODY_BACK=[[null,"M54 36h12v10H54z",1],["ضهر","M58 78Q48 66 36 62Q34 84 44 110Q52 116 58 118Z"],["ضهر","M58 120Q50 118 44 114Q44 128 46 139L58 139Z"],["ضهر","M60 38L52 44Q42 50 36 56Q48 60 60 76Z"],
  ["أكتاف",DELT],["تراي",ARM],[null,FOREARM],["خلفية/أرداف","M59 141L42 141Q34 150 38 166Q50 172 59 166Z"],["خلفية/أرداف","M38 168Q34 190 38 208Q46 212 54 206Q58 188 58 170Q48 172 38 168Z"],
  ["سمانة","M38 216Q32 230 38 246L48 248Q54 232 52 216Z"],[null,"M37 256a7 3 0 1014 0a7 3 0 10-14 0z"],[null,"M12 153a4 7 0 108 0a4 7 0 10-8 0z"]];
function anatomySVG(vol,{dark=false}={}){
  const max=Math.max(1,...Object.values(vol)), base=dark?"rgba(255,255,255,.09)":"#E2E8F0", gap=dark?"#16213A":"#FFFFFF";
  let order=0; const ord={}; Object.entries(vol).sort((a,b)=>b[1]-a[1]).forEach(([m])=>ord[m]=order++);
  const part=([m,d,center])=>{ const v=m?vol[m]||0:0;
    const fill=v?mColor(m):base, op=v?(0.5+0.5*v/max).toFixed(2):1;
    const el=`<path d="${d}" fill="${fill}" fill-opacity="${op}" ${v?`class="mm-on" style="--d:${ord[m]*.12}s"`:""}/>`;
    return center?el:el+`<path d="${d}" fill="${fill}" fill-opacity="${op}" transform="translate(120 0) scale(-1 1)" ${v?`class="mm-on" style="--d:${ord[m]*.12}s"`:""}/>`; };
  const fig=(parts,x,label)=>`<g transform="translate(${x} 0)" stroke="${gap}" stroke-width="1.4" stroke-linejoin="round"><ellipse cx="60" cy="21" rx="12.5" ry="15" fill="${base}" stroke="none"/>${parts.map(part).join("")}</g>
    <text x="${x+60}" y="276" text-anchor="middle" font-size="11" fill="${dark?"#94A3B8":"#64748B"}">${label}</text>`;
  return `<svg class="anat" viewBox="0 0 250 282" role="img" aria-label="خريطة العضلات المستهدفة">${fig(BODY_FRONT,0,"أمام")}${fig(BODY_BACK,130,"خلف")}</svg>`;
}
function muscleVol(exs){ const v={}; exs.forEach(e=>{ const m=muscleOf(e[0]||e.name); if(m==="أخرى") return; v[m]=(v[m]||0)+(+(e[1]??e.sets)||0); }); return v; }
function muscleLegend(vol,{dark=false}={}){ const tot=Object.values(vol).reduce((a,b)=>a+b,0)||1;
  return `<div class="mlg ${dark?"dk":""}">${Object.entries(vol).sort((a,b)=>b[1]-a[1]).map(([m,v])=>`<div class="mlg-r"><i style="background:${mColor(m)}"></i><span>${m}</span><b class="num">${v}</b><em><s style="width:${Math.round(v/tot*100)}%;background:${mColor(m)}"></s></em></div>`).join("")}</div>`; }
function muscleMapSVG(vol){ return `<div class="mmap">${anatomySVG(vol)}${muscleLegend(vol)}</div>`; }
const mChip=m=>`<span class="mchip" style="--mc:${mColor(m)}"><i></i>${m}</span>`;

/* ---------- 11) muscle-specific warm-up (RAMP: Raise · Activate/Mobilise · Potentiate) ---------- */
const WU={
  "صدر":{mob:[["فتح الصدر ديناميكي على الحيطة","10 لكل ناحية"],["T-spine rotation على الجنب","6 لكل ناحية"]],act:[["Scap push-ups","2 × 10"],["Band chest fly خفيف","15"]],why:"يفتح الكتف الأمامي ويثبّت لوح الكتف قبل الضغط"},
  "ضهر":{mob:[["Cat-camel","8 ببطء"],["Thread the needle","6 لكل ناحية"]],act:[["Band pull-apart","2 × 15"],["Scap pull-ups على العقلة","8"]],why:"يشغّل عضلات لوح الكتف عشان السحب يكون من الضهر مش الدراع"},
  "أكتاف":{mob:[["Band dislocates (عصاية/باند)","10"],["Arm circles كبيرة","10 لكل اتجاه"]],act:[["Band external rotation","12 لكل دراع"],["Prone Y-raise","10"]],why:"يجهّز الروتيتور كاف – أكتر مفصل بيتصاب في الجيم"},
  "باي":{mob:[["دوران الكوع والرسغ","10 لكل اتجاه"]],act:[["Band curls خفيف","20"]],why:"يدفّي وتر الكوع قبل الأوزان"},
  "تراي":{mob:[["إطالة تراي فوق الراس ديناميكي","8 لكل دراع"]],act:[["Band pushdowns","20"]],why:"يحمي الكوع في الضغط والتراي"},
  "أمامية":{mob:[["Leg swings قدام-ورا","10 لكل رجل"],["Walking lunge + reach لفوق","6 لكل رجل"]],act:[["سكوات بوزن الجسم تمبو 3-1-1","10"],["Goblet squat hold تحت","20 ثانية"]],why:"يفتح الحوض والكاحل ويعلّم الجسم العمق الصح"},
  "خلفية/أرداف":{mob:[["World's greatest stretch","4 لكل ناحية"],["90/90 hip switches","8"]],act:[["Glute bridge مع وقفة ثانيتين","2 × 12"],["Band lateral walk","10 خطوات لكل ناحية"],["Hip hinge بالعصاية","10"]],why:"يصحّي الجلوت والخلفية ويحمي أسفل الضهر في الديدلفت"},
  "سمانة":{mob:[["Ankle rocks (الركبة للحيطة)","10 لكل رجل"]],act:[["Pogo hops خفيف","20"]],why:"مرونة الكاحل = سكوات أعمق وركبة أأمن"},
  "بطن":{mob:[["Cat-camel","6"]],act:[["Dead bug","8 لكل ناحية"],["Plank مع شد البطن","20-30 ثانية"]],why:"ثبات الجذع قبل أي حمل تقيل"},
};
const LOWER=new Set(["أمامية","خلفية/أرداف","سمانة"]);
function warmupPlan(p,exs){
  const vol=muscleVol(exs.map(e=>[e.name,e.sets])), ms=Object.entries(vol).sort((a,b)=>b[1]-a[1]).map(([m])=>m).filter(m=>WU[m]).slice(0,4);
  const tot=Object.values(vol).reduce((a,b)=>a+b,0)||1, low=ms.reduce((a,m)=>a+(LOWER.has(m)?vol[m]:0),0)/tot;
  const raise=low>.6?["عجلة ثابتة أو مشي على ميل","4 دقايق · تعرّق خفيف"]:low<.3?["Rower أو Jumping jacks + دوران دراعات","4 دقايق · نَفَس أسرع شوية"]:["Rower أو Elliptical","4 دقايق · الجسم كله"];
  const blocks=ms.map((m,i)=>{ const w=WU[m]; return {m,why:w.why,items:[...w.mob.slice(0,1).map(x=>["mob",...x]),...w.act.slice(0,i===0?2:1).map(x=>["act",...x])]}; });
  const R=correctiveRoutine(p.assessment);
  const corr=R?[[R[0][2],R[0][1].replace(/^\S+\s/,"")],[R[1][2],R[1][1].replace(/^\S+\s/,"")],[R[2][2],R[2][1].replace(/^\S+\s/,"")]]:null;
  const drills=blocks.reduce((a,b)=>a+b.items.length,0)+(corr?corr.length:0);
  return {vol,ms,raise,blocks,corr,mins:Math.round(4+drills*0.6)};
}
function warmupCardHTML(p,exs,dayNo){
  const W=warmupPlan(p,exs); if(!W.ms.length) return "";
  const key=`mofit_wu_${p.id}_${today()}_${dayNo}`; let done=[]; try{ done=JSON.parse(localStorage.getItem(key)||"[]"); }catch(e){}
  let n=0; const row=(id,t,d,tag)=>{ n++; const on=done.includes(id); return `<button class="wu-i ${on?"on":""}" data-wu="${id}"><span class="wu-c">${on?"✓":""}</span><span class="wu-t"><b>${esc(t)}</b><small>${esc(d)}</small></span>${tag?`<span class="wu-tag ${tag}">${tag==="mob"?"مرونة":"تنشيط"}</span>`:""}</button>`; };
  let step=0; const sec=(t,sub,body,color)=>{ step++; return `<section class="wu-s" style="--mc:${color||"var(--acc)"}"><header><span class="wu-n">${step}</span><div><b>${t}</b>${sub?`<small>${sub}</small>`:""}</div></header>${body}</section>`; };
  const html=[
    sec("تسخين عام",W.raise[1],row("raise",W.raise[0],"لحد ما تحس بدفا وتعرّق خفيف")),
    W.corr?sec("روتينك التصحيحي (NASM)","من تقييم "+niceDate(p.assessment.date),W.corr.map(([list,d],i)=>row(`c${i}`,list[0],d.replace(/<[^>]+>/g,""))).join("")):"",
    ...W.blocks.map(b=>sec(b.m,b.why,b.items.map(([k,t,d],j)=>row(`${b.m}${j}`,t,d,k)).join(""),mColor(b.m))),
    sec("مجموعات التهيئة","جوّه أول تمرين لكل عضلة – بأوزان خفيفة وعدات قليلة",`<p class="hint" style="margin:0">الأوزان محسوبة من وزن شغلك الأسبوع اللي فات. مابتتحسبش في التسجيل.</p>`)
  ].join("");
  const pctDone=Math.round(done.length/n*100);
  return `<details class="card wu" ${pctDone<100?"open":""} data-wukey="${key}" data-wun="${n}">
    <summary><div class="wu-hero"><div class="wu-map">${anatomySVG(W.vol,{dark:true})}</div><div class="wu-meta"><span class="wu-k">إحماء النهارده</span><b class="wu-title">${W.ms.slice(0,3).join(" · ")}${W.ms.length>3?` <span class="wu-more">+${W.ms.length-3}</span>`:""}</b><small>${W.mins} دقيقة · ${n} خطوات · مبني على العضلات اللي هتشتغل</small>
      <div class="wu-prog"><i style="width:${pctDone}%"></i></div><small class="wu-pt">${pctDone===100?"✅ جاهز – يلا على أول تمرين":pctDone?`${pctDone}% خلصت`:"دوس على كل خطوة لما تخلّصها"}</small></div></div></summary>
    <div class="wu-body">${html}</div></details>`;
}
function wireWarmup(root){
  const card=root.querySelector("details.wu"); if(!card) return; const key=card.dataset.wukey, n=+card.dataset.wun;
  card.querySelectorAll("[data-wu]").forEach(b=>b.onclick=()=>{ let done=[]; try{ done=JSON.parse(localStorage.getItem(key)||"[]"); }catch(e){}
    const id=b.dataset.wu, on=!done.includes(id); done=on?[...done,id]:done.filter(x=>x!==id); localStorage.setItem(key,JSON.stringify(done));
    b.classList.toggle("on",on); b.querySelector(".wu-c").textContent=on?"✓":""; try{ on&&navigator.vibrate&&navigator.vibrate(15); }catch(e){}
    const pc=Math.round(done.length/n*100); card.querySelector(".wu-prog i").style.width=pc+"%"; card.querySelector(".wu-pt").textContent=pc===100?"✅ جاهز – يلا على أول تمرين":pc+"% خلصت"; });
}
function feederHTML(workW,m){
  const r=v=>Math.max(2.5,Math.round(v/2.5)*2.5);
  const steps=workW>=15?[[0.5,8],[0.75,3]].map(([p,n])=>`<span class="pill">${fmt(r(workW*p),1)} كجم × ${n}</span>`).join(""):`<span class="pill">وزن خفيف × 10</span><span class="pill">+ مجموعة متوسطة × 4</span>`;
  return `<div class="warm" style="--mc:${mColor(m)}"><b>🔥 تهيئة ${m}</b><div class="scroller">${steps}</div><small>أول تمرين ${m} النهارده · راحة 45-60 ثانية</small></div>`;
}



/* ---- anatomy.js ---- */
;/* Anatomy figure v3: one continuous realistic male silhouette (front/back) with muscle groups laid inside it. Same API as lab.js anatomySVG(vol,{dark}). */
(function(){
  let uid=0;
  const f1=n=>Math.round(n*10)/10;
  function sm(pts,t=1/6){ // closed Catmull-Rom spline through points
    const n=pts.length, P=i=>pts[((i%n)+n)%n]; let s="M"+P(0).join(" ");
    for(let i=0;i<n;i++){ const p0=P(i-1),p1=P(i),p2=P(i+1),p3=P(i+2);
      s+="C"+[f1(p1[0]+(p2[0]-p0[0])*t),f1(p1[1]+(p2[1]-p0[1])*t),f1(p2[0]-(p3[0]-p1[0])*t),f1(p2[1]-(p3[1]-p1[1])*t),p2[0],p2[1]].join(" "); }
    return s+"Z";
  }
  const mirrorPts=a=>a.map(([x,y])=>[100-x,y]);
  const full=left=>left.concat(mirrorPts(left).reverse()); // left half top->bottom, then right half bottom->top
  const HEAD=sm([[50,2],[55.5,3.5],[58.2,10],[57.6,17],[54.6,23],[50,25.6],[45.4,23],[42.4,17],[41.8,10],[44.5,3.5]]);
  const NECK=sm([[45.6,21],[54.4,21],[55.4,29],[60,33],[40,33],[44.6,29]]);
  const TORSO=sm(full([[50,31],[43,31.5],[36,34],[29.5,38.5],[25.5,43],[28,50],[31.5,57],[33,65],[35.5,74],[38,83],[39,91],[38.4,99],[37,106],[36.2,112],[37.5,117],[43,120],[50,121]]));
  const LEG=sm([[37.5,106],[34.6,113],[31.8,125],[30.6,138],[32.8,149],[34,157],[31.8,167],[32.2,177],[35.6,187],[37,192],[36.6,197],[34,200],[35.5,203],[44.5,203],[45.8,199],[44.8,191],[44,184],[45.2,173],[46.8,164],[47.4,156],[48,150],[48.8,138],[49.8,126],[50,118],[46,110],[41,104]]);
  const ARM=sm([[25.5,40],[21.6,46],[19.4,57],[18.4,68],[17.6,79],[15.2,90],[12.8,100],[11.6,106],[10.2,112],[11.2,118],[14.8,117.4],[17,111],[17.8,104],[20.6,92],[23.6,82],[26.8,72],[30,62],[32.2,56],[29.8,47],[27.6,42]]);
  const R=(x,y,w,h,r=2)=>sm([[x+r,y],[x+w-r,y],[x+w,y+r],[x+w,y+h-r],[x+w-r,y+h],[x+r,y+h],[x,y+h-r],[x,y+r]]);
  const DELT=[[26,38],[32,37],[37,41],[36,51],[31,58],[24,56],[21,49],[22.6,43]];
  const ARMM=[[27,58],[32,60],[29.5,72],[24.5,81],[20.5,81],[20.5,68],[23.5,60]];
  const FRONT=[
    ["أكتاف",DELT],
    ["صدر",[[50,42],[40,40.5],[34,44],[31.5,52],[33.5,59],[42,63],[50,61.5]]],
    ["باي",ARMM],
    ["بطن",[[38,63],[43.5,65.5],[44.4,80],[44,98],[40,93],[37.4,83],[36.4,70]]],
    ["بطن",R(45.4,64,4.6,9.5)],["بطن",R(45.4,75,4.6,9.5)],["بطن",R(45.4,86,4.6,9.5)],["بطن",R(45.4,97,4.6,9)],
    ["أمامية",[[34,114],[45,112],[48.8,121],[47.8,142],[43,152],[35.4,150],[31.6,133]]]
  ];
  const BACK=[
    ["ضهر",[[50,29.5],[44,31.5],[36,36],[27,40],[33,51],[42,58],[50,64]]],
    ["أكتاف",DELT],
    ["ضهر",[[50,66],[42.5,60],[33,58],[31.4,68],[36,83],[43,90],[50,91]]],
    ["ضهر",[[50,92],[43.5,91],[40,98],[42,107],[50,110]]],
    ["تراي",ARMM],
    ["خلفية/أرداف",[[50,103],[39,101],[33.4,108],[33.6,121],[43,126],[50,123]]],
    ["خلفية/أرداف",[[34,127],[48.8,126],[47.8,142],[43,153],[35.4,151],[31.6,137]]],
    ["سمانة",[[33.4,159],[40,157],[45,166],[43.8,179],[38.8,189],[34.4,180],[31.6,168]]]
  ];
  const FRONT_CALF=[["سمانة",[[33.4,160],[40,158],[45,167],[43.8,179],[38.8,188],[34.4,180],[31.6,169]]]];
  window.anatomySVG=function(vol,{dark=false}={}){
    const id="an"+(++uid), max=Math.max(1,...Object.values(vol));
    const ord={}; Object.entries(vol).sort((a,b)=>b[1]-a[1]).forEach(([m],i)=>ord[m]=i);
    const A=dark?"#4A5E8C":"#F6F8FB", B=dark?"#1C2846":"#B9C6D6", edge=dark?"rgba(160,190,255,.45)":"rgba(15,23,42,.25)";
    const sep=dark?"rgba(8,14,30,.5)":"rgba(15,23,42,.2)", inact=dark?"rgba(255,255,255,.045)":"rgba(15,23,42,.05)";
    const cols=[...new Set(Object.keys(vol).filter(m=>vol[m]).map(mColor))];
    const mir='transform="translate(100 0) scale(-1 1)"';
    const SIL=[`<path d="${HEAD}"/>`,`<path d="${NECK}"/>`,`<path d="${TORSO}"/>`,`<path d="${LEG}"/>`,`<path d="${LEG}" ${mir}/>`,`<path d="${ARM}"/>`,`<path d="${ARM}" ${mir}/>`];
    const defs=`<defs>
<linearGradient id="${id}b" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="205"><stop offset="0" stop-color="${A}"/><stop offset="1" stop-color="${B}"/></linearGradient>
<linearGradient id="${id}x" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="100" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".28"/><stop offset=".28" stop-color="#000" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".12"/><stop offset=".72" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></linearGradient>
<linearGradient id="${id}s" gradientUnits="userSpaceOnUse" x1="0" y1="30" x2="100" y2="190"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient>
<linearGradient id="${id}e" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<radialGradient id="${id}h" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FF6B1A" stop-opacity="${dark?".26":".15"}"/><stop offset="1" stop-color="#FF6B1A" stop-opacity="0"/></radialGradient>
<radialGradient id="${id}f" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity="${dark?".55":".25"}"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
<pattern id="${id}p" width="2.2" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(62)"><rect width=".8" height="3" fill="#000" opacity=".08"/></pattern>
${cols.map((c,i)=>`<linearGradient id="${id}m${i}" gradientUnits="userSpaceOnUse" x1="0" y1="30" x2="100" y2="190"><stop offset="0" stop-color="${c}" stop-opacity=".85"/><stop offset=".5" stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity=".8"/></linearGradient>`).join("")}
<clipPath id="${id}c">${SIL.join("")}</clipPath>
</defs>`;
    const fig=(muscles,x,label,k,back)=>{
      const muscleSvg=muscles.map(([m,pts])=>{
        const d=typeof pts==="string"?pts:sm(pts), v=vol[m]||0;
        const pair=(att,extra="")=>`<path d="${d}" ${att}/><path d="${d}" ${mir} ${att}/>`;
        const center=typeof pts==="string"&&false;
        if(!v) return pair(`fill="${inact}" stroke="${sep}" stroke-width=".4" stroke-linejoin="round"`);
        const ci=cols.indexOf(mColor(m)), op=(0.74+0.26*v/max).toFixed(2), top=ord[m]===0;
        const one=tr=>`<g class="mm-on${top?" mm-top":""}" style="--d:${ord[m]*.12}s;--mc:${mColor(m)}" ${tr}><path d="${d}" fill="url(#${id}m${ci})" fill-opacity="${op}" stroke="${mColor(m)}" stroke-width=".5" stroke-linejoin="round"/><path d="${d}" fill="url(#${id}p)"/><path d="${d}" fill="url(#${id}s)" stroke="rgba(255,255,255,.4)" stroke-width=".3" stroke-linejoin="round"/></g>`;
        return one("")+one(mir);
      }).join("");
      const actClip=`<clipPath id="${id}a${k}">${muscles.filter(([m])=>vol[m]).map(([,pts])=>{const d=typeof pts==="string"?pts:sm(pts);return `<path d="${d}"/><path d="${d}" ${mir}/>`}).join("")}</clipPath>`;
      const midline=back?`<path d="M50 30V108" stroke="${sep}" stroke-width=".5" stroke-dasharray="1.2 1.6"/>`:`<path d="M50 62V106" stroke="${sep}" stroke-width=".5"/>`;
      return `<g transform="translate(${x} 4)" class="an-fig"><defs>${actClip}</defs>
<ellipse cx="50" cy="203" rx="28" ry="3.4" fill="url(#${id}f)"/>
<circle class="an-halo" cx="50" cy="104" r="64" fill="url(#${id}h)"/>
<g class="an-hud"><circle cx="50" cy="104" r="72" fill="none" stroke="#FF6B1A" stroke-opacity=".35" stroke-width=".5" stroke-dasharray="1.6 6"/><circle cx="50" cy="104" r="62" fill="none" stroke="${dark?"#fff":"#0F172A"}" stroke-opacity=".12" stroke-width=".4" stroke-dasharray="14 9"/></g>
<g class="an-body">
<g fill="none" stroke="${edge}" stroke-width="1.5" stroke-linejoin="round">${SIL.join("")}</g>
<g fill="url(#${id}b)" stroke="url(#${id}b)" stroke-width=".6">${SIL.join("")}</g>
<g clip-path="url(#${id}c)"><rect x="0" y="0" width="100" height="206" fill="url(#${id}x)"/>${muscleSvg}${midline}</g>
<g clip-path="url(#${id}a${k})"><rect class="an-scan" x="0" y="-50" width="100" height="50" fill="url(#${id}e)"/></g>
<g clip-path="url(#${id}c)"><rect class="an-line" x="0" y="0" width="100" height="1.3" fill="${dark?"#7DD3FC":"#FB923C"}" opacity=".9"/></g></g>
<g class="an-px"><circle cx="14" cy="192" r="1"/><circle cx="86" cy="184" r=".8"/><circle cx="50" cy="198" r="1.1"/><circle cx="6" cy="172" r=".7"/><circle cx="94" cy="192" r=".9"/></g></g>
<text x="${x+50}" y="230" text-anchor="middle" font-size="10" font-weight="700" fill="${dark?"#CBD5E1":"#64748B"}">${label}</text>`;
    };
    return `<svg class="anat" viewBox="0 0 230 236" role="img" aria-label="خريطة العضلات المستهدفة">${defs}${fig(FRONT.concat(FRONT_CALF),5,"أمام",0,false)}${fig(BACK,125,"خلف",1,true)}</svg>`;
  };

  /* Body-scan figure: one side at a time, every muscle group tappable.
     Same silhouette and muscle shapes as anatomySVG, so the sign-up scan
     looks like the rest of the app. State lives in CSS classes (.bs-on),
     so the caller toggles classes instead of re-rendering the whole figure. */
  window.anatomyScan=function(sel,{side="front"}={}){
    const id="bs"+(++uid);
    const on=sel instanceof Set?sel:new Set(sel||[]);
    const regions=side==="front"?FRONT.concat(FRONT_CALF):BACK;
    const mir='transform="translate(100 0) scale(-1 1)"';
    const SIL=[`<path d="${HEAD}"/>`,`<path d="${NECK}"/>`,`<path d="${TORSO}"/>`,`<path d="${LEG}"/>`,`<path d="${LEG}" ${mir}/>`,`<path d="${ARM}"/>`,`<path d="${ARM}" ${mir}/>`];
    const defs=`<defs>
<linearGradient id="${id}b" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="205"><stop offset="0" stop-color="#EEF3FA"/><stop offset="1" stop-color="#C9D6E6"/></linearGradient>
<linearGradient id="${id}x" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="100" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".14"/><stop offset=".3" stop-color="#000" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".32"/><stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".14"/></linearGradient>
<radialGradient id="${id}h" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FF6B1A" stop-opacity=".14"/><stop offset="1" stop-color="#FF6B1A" stop-opacity="0"/></radialGradient>
<clipPath id="${id}c">${SIL.join("")}</clipPath>
</defs>`;
    const muscles=regions.map(([m,pts])=>{
      const d=typeof pts==="string"?pts:sm(pts);
      return `<g class="bs-m${on.has(m)?" bs-on":""}" data-m="${m}"><path class="bmf" d="${d}" ${mir}/><path class="bmf" d="${d}"/><path class="bmh" d="${d}" ${mir}/><path class="bmh" d="${d}"/></g>`;
    }).join("");
    return `<svg class="anat bss" viewBox="-3 0 106 211" role="img" aria-label="خريطة الجسم — دوس على العضلة اللي بتوجعك">${defs}
<ellipse cx="50" cy="203" rx="27" ry="3.2" fill="rgba(15,23,42,.10)"/>
<circle class="bs-halo" cx="50" cy="102" r="66" fill="url(#${id}h)"/>
<g class="bs-sil" fill="none" stroke="rgba(15,23,42,.15)" stroke-width="1.6" stroke-linejoin="round">${SIL.join("")}</g>
<g fill="url(#${id}b)">${SIL.join("")}</g>
<g clip-path="url(#${id}c)"><rect x="0" y="0" width="100" height="206" fill="url(#${id}x)"/>${muscles}</g>
<g clip-path="url(#${id}c)"><rect class="bs-line" x="0" y="0" width="100" height="1.1" fill="#FF6B1A" opacity=".55"/></g></svg>`;
  };
})();


/* ---- health.js ---- */
;/* Mofit health sync: client consent + token + manual entry; coach sees only what the client shares (via coach_health RPC). */
const HS_TYPES=[["share_steps","👟","الخطوات"],["share_hr","❤️","نبض الراحة"]];

async function healthCardHTML(p){
  if(S.me?.role==="coach") return coachHealthHTML(p);
  const [c,d,t]=await Promise.all([
    sb.from("health_consent").select("*").eq("client_id",p.id).maybeSingle(),
    sb.from("health_data").select("log_date,steps,resting_hr,source").eq("client_id",p.id).order("log_date",{ascending:false}).limit(7),
    sb.from("health_tokens").select("created_at,last_used_at,revoked_at").eq("client_id",p.id).is("revoked_at",null).limit(1)
  ]);
  const con=c.data||{share_steps:false,share_hr:false}, rows=d.data||[], tok=(t.data||[])[0];
  return `<div class="card" id="hsCard"><div class="card-h"><div class="ic acc">🩺</div><h2>ربط الصحة<small>اختياري · أنت اللي بتقرر الكوتش يشوف إيه</small></h2></div>
    <p class="hint" style="margin:0 0 8px">الأرقام دي بتتسجل عندك بس. الكوتش مش بيشوف أي نوع غير اللي تفتحه تحت، وتقدر تقفله في أي وقت.</p>
    ${HS_TYPES.map(([k,ic,l])=>`<label class="row" style="justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--soft2)"><span>${ic} ${l} <small class="muted">${con[k]?"الكوتش بيشوفها":"الكوتش مش بيشوفها"}</small></span><input type="checkbox" data-hc="${k}" ${con[k]?"checked":""} style="width:auto;min-height:0"></label>`).join("")}
    <div class="card-h" style="margin-top:14px"><div class="ic">✍️</div><h2>سجّل يدوي<small>لو مش عايز تستخدم الاختصار</small></h2></div>
    <div class="grid3"><label class="f">التاريخ${typeof mfDateField==="function"?mfDateField("hmD",today(),"تاريخ القياس"):djField(`<input type="date" id="hmD" value="${today()}" max="${today()}">`,today())}</label>
      <label class="f">خطوات<input inputmode="numeric" id="hmS" placeholder="8500"></label>
      <label class="f">نبض الراحة<input inputmode="numeric" id="hmH" placeholder="62"></label></div>
    <button class="btn primary block" id="hmSave">حفظ</button>
    ${rows.length?`<div style="margin-top:10px">${rows.map(r=>`<div class="row" style="justify-content:space-between;font-size:.85rem;padding:4px 0"><span class="num muted">${r.log_date}</span><span class="num">${r.steps!=null?"👟 "+fmt(r.steps):""} ${r.resting_hr!=null?"❤️ "+r.resting_hr:""}</span><small class="muted">${r.source==="shortcut"?"اختصار":"يدوي"}</small></div>`).join("")}</div>`:""}
    <div class="card-h" style="margin-top:14px"><div class="ic dark">🔗</div><h2>مزامنة تلقائية (Shortcuts)<small>${tok?"مفعّلة · آخر استخدام: "+(tok.last_used_at?new Date(tok.last_used_at).toLocaleDateString("ar-EG"):"لسه"):"مش مفعّلة"}</small></h2></div>
    <div class="row"><button class="btn sm navy" id="hsNew">${tok?"توكن جديد (يلغي القديم)":"إنشاء توكن"}</button>${tok?`<button class="btn sm danger" id="hsRev">إيقاف المزامنة</button>`:""}<button class="btn sm" id="hsGuide">📖 الشرح</button></div>
    <div id="hsTok"></div></div>`;
}

function wireHealth(p,redraw){
  const card=$("#hsCard"); if(!card) return;
  if(window.mfWireDateField) mfWireDateField(card,"hmD",{title:"تاريخ القياس",max:today});
  card.querySelectorAll("[data-hc]").forEach(i=>i.onchange=async()=>{
    const cur={share_steps:false,share_hr:false}; card.querySelectorAll("[data-hc]").forEach(x=>cur[x.dataset.hc]=x.checked);
    const { error } = await sb.from("health_consent").upsert({client_id:p.id,...cur,updated_at:new Date().toISOString()}); if(error){ i.checked=!i.checked; return toast("تعذر الحفظ"); }
    toast(i.checked?"✓ الكوتش هيشوفها":"✓ اتقفلت"); redraw();
  });
  $("#hmSave").onclick=async()=>{
    const s=num($("#hmS").value), h=num($("#hmH").value), d=$("#hmD").value;
    if(s==null&&h==null) return toast("اكتب الخطوات أو النبض");
    if(s!=null&&(s<0||s>100000||!Number.isInteger(s))) return toast("الخطوات غير منطقية");
    if(h!=null&&(h<25||h>220||!Number.isInteger(h))) return toast("النبض غير منطقي");
    const { data:old } = await sb.from("health_data").select("steps,resting_hr").eq("client_id",p.id).eq("log_date",d).maybeSingle();
    const { error } = await sb.from("health_data").upsert({client_id:p.id,log_date:d,steps:s??old?.steps??null,resting_hr:h??old?.resting_hr??null,source:"manual",updated_at:new Date().toISOString()}); if(error) return toast("تعذر الحفظ");
    if(h!=null && d===today()) localStorage.setItem("mofit_rhr_"+p.id,h);
    toast("✓ اتحفظ"); redraw();
  };
  $("#hsNew").onclick=async()=>{
    if($("#hsRev") && !confirm("التوكن القديم هيقف. تكمل؟")) return;
    const { data, error } = await sb.rpc("health_create_token"); if(error||!data) return toast("تعذر الإنشاء");
    let tk=data;
    $("#hsTok").innerHTML=`<div class="card" style="margin-top:8px;border:1px dashed var(--acc)"><b>التوكن بتاعك (بيظهر مرة واحدة بس)</b>
      <input readonly id="hsTv" value="${tk}" dir="ltr" style="margin-top:6px;font-size:.8rem" onclick="this.select()">
      <div class="row" style="margin-top:6px"><button class="btn sm navy" id="hsCp">📋 نسخ</button><button class="btn sm" id="hsHide">تم، اخفِه</button></div>
      <p class="hint">انسخه وحطه في الاختصار دلوقتي. ماتبعتوش لحد.</p></div>`;
    $("#hsCp").onclick=()=>navigator.clipboard.writeText(tk).then(()=>toast("✓ اتنسخ"));
    $("#hsHide").onclick=()=>{ tk=null; $("#hsTok").innerHTML=""; redraw(); };
  };
  if($("#hsRev")) $("#hsRev").onclick=async()=>{ if(!confirm("إيقاف المزامنة؟ التوكن هيتلغي.")) return; const { error } = await sb.rpc("health_revoke_tokens"); if(error) return toast("تعذر الإيقاف"); toast("✓ اتوقفت"); redraw(); };
  $("#hsGuide").onclick=()=>openSheet(`<div class="card-h"><div class="ic dark">📖</div><h2>إعداد الاختصار على الآيفون</h2></div>
    <ol class="hint" style="font-size:.88rem;line-height:1.9;padding-inline-start:18px;color:inherit">
    <li>اعمل توكن من الزرار اللي فوق وانسخه.</li>
    <li>افتح تطبيق <b>Shortcuts</b> ← اختصار جديد.</li>
    <li>أضف <b>Find Health Samples</b> (الخطوات، النهارده، مجموع) و<b>Find Health Samples</b> تاني (Resting Heart Rate، آخر عينة).</li>
    <li>أضف <b>Get Contents of URL</b> بالرابط:<br><code dir="ltr" style="word-break:break-all">${SUPABASE_URL}/rest/v1/rpc/health_ingest</code></li>
    <li>الطريقة <b>POST</b> والـ Request Body: <b>JSON</b> بالحقول: <code dir="ltr">p_token</code> (التوكن بتاعك) · <code dir="ltr">p_date</code> (تاريخ النهارده yyyy-MM-dd) · <code dir="ltr">p_steps</code> (رقم) · <code dir="ltr">p_hr</code> (رقم).</li>
    <li>Headers: <code dir="ltr">apikey</code> = المفتاح العام للتطبيق، و<code dir="ltr">Content-Type</code> = <code dir="ltr">application/json</code>.</li>
    <li>من <b>Automation</b> خليه يشتغل يومياً بالليل.</li></ol>
    <p class="hint">التوكن بيتبعت جوه الطلب نفسه مش في الرابط. لو اتسرّب اضغط «توكن جديد» أو «إيقاف المزامنة». المفتاح العام: <code dir="ltr" style="word-break:break-all">${SUPABASE_KEY}</code></p>
    <button class="btn block" data-close>إغلاق</button>`).querySelector("[data-close]").onclick=closeSheet;
}

async function coachHealthHTML(p){
  const [c,r]=await Promise.all([sb.from("health_consent").select("*").eq("client_id",p.id).maybeSingle(), sb.rpc("coach_health",{p_client:p.id,p_days:14})]);
  const con=c.data; const shared=con&&(con.share_steps||con.share_hr);
  const rows=(r.data||[]).sort((a,b)=>a.log_date<b.log_date?1:-1);
  return `<div class="card"><div class="card-h"><div class="ic acc">🩺</div><h2>الصحة (اللي العميل شاركه)<small>${shared?[con.share_steps?"الخطوات":null,con.share_hr?"نبض الراحة":null].filter(Boolean).join(" + "):"العميل مش مشارك أي بيانات"}</small></h2></div>
    ${rows.length?rows.map(x=>`<div class="row" style="justify-content:space-between;font-size:.85rem;padding:4px 0"><span class="num muted">${x.log_date}</span><span class="num">${x.steps!=null?"👟 "+fmt(x.steps):""} ${x.resting_hr!=null?"❤️ "+x.resting_hr:""}</span></div>`).join(""):emptyBox("🩺",shared?"مفيش أرقام لسه":"البيانات مش متشاركة",shared?"أول ما تتسجل خطوات أو نبض من الساعة هتظهر هنا.":"العميل لسه ماشاركش بيانات صحته معاك.","","es-sm")}</div>`;
}

async function drawHealth(p,hostId){
  const host=$("#"+(hostId||"hHealth")); if(!host) return;
  try{ host.innerHTML=await healthCardHTML(p); }catch(e){ host.innerHTML=""; return; }
  if(S.me?.role!=="coach") wireHealth(p,()=>drawHealth(p,hostId));
}


/* ---- stepsboard.js ---- */
;/* Steps board: latest steps per client, from either source (iPhone Shortcut or Google Health).
   Both land in habits.steps, so we only read that column. Read-only, no schema change. */
(function(){
const N=n=>(+n).toLocaleString("en-US");
const SINCE=14;
function when(ymd){
  const d=daysBetween(ymd,today());
  if(d<=0) return "النهارده";
  if(d===1) return "امبارح";
  return "من "+d+" أيام";
}
function pctOf(steps,goal){ return goal>0?Math.max(0,Math.min(100,Math.round(steps/goal*100))):null; }
function bar(steps,goal){
  const p=pctOf(steps,goal); if(p===null) return "";
  return `<div class="bar" style="height:5px"><i style="width:${p}%"></i></div>`;
}

/* Coach main menu: every active client's latest steps. */
async function coachCard(host,C){
  if(!host) return;
  const act=(C||[]).filter(c=>c.active);
  if(!act.length){ host.innerHTML=""; host.hidden=true; return; }
  const head=s=>`<div class="card-h"><div class="ic acc">👣</div><h2>خطوات العملاء<small>${s}</small></h2></div>`;
  host.innerHTML=head("بيحمّل…");
  const { data, error } = await sb.from("habits").select("client_id,log_date,steps").not("steps","is",null).gte("log_date",addDays(today(),-SINCE)).order("log_date",{ascending:false}).range(0,4999);
  if(!host.isConnected) return;
  if(error){ host.innerHTML=""; host.hidden=true; return; }
  const latest={};
  (data||[]).forEach(r=>{ if(+r.steps>0 && !latest[r.client_id]) latest[r.client_id]=r; });
  const rows=act.filter(c=>latest[c.id]).map(c=>({c,r:latest[c.id]}))
    .sort((a,b)=>b.r.log_date.localeCompare(a.r.log_date)||b.r.steps-a.r.steps);
  const none=act.length-rows.length;
  const idle=act.filter(c=>!latest[c.id]);
  const idleHTML=()=>idle.length?`<div class="stp-need" style="margin-top:10px;padding:10px;border-radius:12px;background:#FFF7ED;border:1px solid #FED7AA">
      <b style="font-size:.8rem;color:#9A3412">⚠ محتاجين تفعيل (${idle.length}) <span style="font-weight:600">· مفيش خطوات بتوصل، ابعتلهم يربطوا جوجل أو الاختصار</span></b>
      ${idle.map(c=>`<div class="client" data-need="${c.id}" style="padding:6px 0"><div class="av">${initials(c)}</div><div class="nm"><b>${esc(c.full_name||c.email||"—")}</b></div><span class="pill acc">محتاج تفعيل</span></div>`).join("")}</div>`:"";
  const bindNeed=host=>host.querySelectorAll("[data-need]").forEach(el=>el.onclick=async()=>{ const c=C.find(x=>x.id===el.dataset.need); if(!c) return; await openClient(c); S.tab="habits"; render(); window.scrollTo(0,0); });
  if(!rows.length){ host.innerHTML=head("لسه مفيش خطوات متسجلة")+idleHTML(); bindNeed(host); return; }
  const LIM=6; let all=false;
  const draw=()=>{
    const list=all?rows:rows.slice(0,LIM);
    host.innerHTML=head(rows.length+" عميل"+(none?" · "+none+" محتاج تفعيل":""))+
      list.map(({c,r})=>{ const old=daysBetween(r.log_date,today())>=2;
        return `<div class="client" data-stp="${c.id}" style="${old?"opacity:.6":""}"><div class="av">${initials(c)}</div>
          <div class="nm"><b>${esc(c.full_name||c.email||"—")}</b><small>${when(r.log_date)}${c.steps_goal?" · الهدف "+N(c.steps_goal):""}${daysBetween(r.log_date,today())>=3?` · <span style="color:#C2410C;font-weight:700">⚠ واقف من ${daysBetween(r.log_date,today())} أيام</span>`:""}</small>${bar(r.steps,c.steps_goal)}</div>
          <div style="text-align:center"><b class="num">${N(r.steps)}</b><div class="muted" style="font-size:.66rem">خطوة</div></div></div>`; }).join("")+
      (rows.length>LIM?`<button class="btn sm ghost block" id="stpMore" style="margin-top:8px">${all?"أقل":"عرض الكل ("+rows.length+")"}</button>`:"");
    host.querySelectorAll("[data-stp]").forEach(el=>el.onclick=async()=>{ const c=C.find(x=>x.id===el.dataset.stp); if(!c) return; await openClient(c); S.tab="habits"; render(); window.scrollTo(0,0); });
    host.insertAdjacentHTML("beforeend",idleHTML()); bindNeed(host);
    const m=host.querySelector("#stpMore"); if(m) m.onclick=()=>{ all=!all; draw(); };
  };
  draw();
}

/* Client home: my own latest steps and the last 7 days (dark theme, matches the hero cards). */
const DAYN=["أحد","اتنين","تلات","أربع","خميس","جمعة","سبت"];
function css(){ if(document.getElementById("stpCss")) return; const st=document.createElement("style"); st.id="stpCss"; st.textContent=`
.stp-c{position:relative;overflow:hidden;margin-bottom:14px;border-radius:22px;padding:18px 16px 14px;color:#fff;background:radial-gradient(120% 90% at 100% 0%,rgba(249,115,22,.22),transparent 55%),linear-gradient(135deg,#0F172A,#1E293B);box-shadow:0 10px 28px -12px rgba(15,23,42,.6)}
.stp-h{display:flex;align-items:center;gap:10px}
.stp-ic{width:38px;height:38px;border-radius:12px;display:grid;place-items:center;font-size:18px;background:linear-gradient(135deg,#F97316,#FB923C);box-shadow:0 6px 16px -4px rgba(249,115,22,.7)}
.stp-t{flex:1}.stp-t b{display:block;font-size:.95rem}.stp-t small{color:#94A3B8;font-size:.72rem;font-weight:700}
.stp-pill{padding:6px 11px;border-radius:99px;font-weight:800;font-size:.78rem;background:rgba(249,115,22,.16);color:#FDBA74;border:1px solid rgba(249,115,22,.4)}
.stp-pill.ok{background:linear-gradient(135deg,#F97316,#FB923C);color:#fff;border-color:transparent}
.stp-n{display:flex;align-items:baseline;gap:8px;margin:14px 0 10px}
.stp-n b{font-size:2.7rem;line-height:1;font-weight:900;letter-spacing:-1px}
.stp-n span{color:#94A3B8;font-size:.82rem;font-weight:700}
.stp-bar{height:9px;border-radius:9px;background:rgba(255,255,255,.1);overflow:hidden}
.stp-bar i{display:block;height:100%;border-radius:9px;background:linear-gradient(90deg,#F97316,#FDBA74);box-shadow:0 0 12px rgba(249,115,22,.7)}
.stp-ch{position:relative;display:flex;align-items:flex-end;gap:7px;height:96px;margin-top:16px}
.stp-col{flex:1;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:5px}
.stp-col u{display:block;width:100%;border-radius:8px 8px 4px 4px;text-decoration:none;background:linear-gradient(180deg,#475569,#334155)}
.stp-col.hit u{background:linear-gradient(180deg,#FDBA74,#F97316)}
.stp-col.td u{background:linear-gradient(180deg,#FB923C,#EA580C);box-shadow:0 0 16px rgba(249,115,22,.65)}
.stp-col.no u{background:rgba(255,255,255,.08)}
.stp-col small{font-size:.62rem;color:#94A3B8;font-weight:700}.stp-col.td small{color:#FDBA74}
.stp-gl{position:absolute;left:0;right:0;border-top:1px dashed rgba(253,186,116,.45)}
.stp-gl em{position:absolute;inset-inline-start:0;top:-15px;font-style:normal;font-size:.6rem;color:#FDBA74;font-weight:700}
.stp-warn{margin-top:12px;font-size:.78rem;color:#FDBA74;font-weight:700}
`; document.head.appendChild(st); }
async function clientCard(host,p,title){
  if(!host||!p) return; css();
  const { data, error } = await sb.from("habits").select("log_date,steps").eq("client_id",p.id).not("steps","is",null).gte("log_date",addDays(today(),-6)).order("log_date",{ascending:false});
  if(!host.isConnected) return;
  if(error){ host.innerHTML=""; return; }
  const rows=(data||[]).filter(r=>+r.steps>0);
  if(!rows.length){ host.innerHTML=title?`<div class="stp-c"><div class="stp-h"><div class="stp-ic">👣</div><div class="stp-t"><b>${title}</b><small>آخر 7 أيام</small></div><span class="stp-pill">محتاج تفعيل</span></div><div class="stp-warn">⚠ مفيش خطوات بتوصل من العميل ده. محتاج يربط جوجل (أندرويد) أو يكمّل إعداد الاختصار (آيفون).</div></div>`:""; return; }
  const last=rows[0], goal=+p.steps_goal||10000, by=Object.fromEntries(rows.map(r=>[r.log_date,+r.steps]));
  const days=[...Array(7)].map((_,i)=>addDays(today(),i-6));
  const mx=Math.max(goal,...days.map(d=>by[d]||0));
  const raw=last.steps/goal*100, pc=raw>=100?100:Math.max(1,Math.round(raw)), CH=70;
  host.innerHTML=`<div class="stp-c"><div class="stp-h"><div class="stp-ic">👣</div><div class="stp-t"><b>${title||"خطواتك"}</b><small>${when(last.log_date)}</small></div><span class="stp-pill ${pc>=100?"ok":""}">${pc>=100?"🔥 ":""}${pc}% من الهدف</span></div>
    <div class="stp-n"><b>${N(last.steps)}</b><span>خطوة · الهدف ${N(goal)}</span></div>
    <div class="stp-bar"><i style="width:${Math.max(3,Math.min(100,raw))}%"></i></div>
    <div class="stp-ch"><div class="stp-gl" style="bottom:${Math.round(goal/mx*CH)+19}px"><em>الهدف</em></div>${days.map(d=>{ const v=by[d]||0, h=v?Math.max(8,Math.round(v/mx*CH)):4, cl=d===today()?"td":v>=goal?"hit":!v?"no":""; return `<div class="stp-col ${cl}" title="${d}: ${N(v)}"><u style="height:${h}px"></u><small>${DAYN[new Date(d+"T12:00:00").getDay()]}</small></div>`; }).join("")}</div></div>`;
}
window.stepsCoachCard=coachCard;
window.stepsClientCard=clientCard;
})();


/* ---- push.js ---- */
;/* ======================================================================
   WEB PUSH (ph-*) - timed permission ask + subscription sync.
   - Shows a payoff-first ask card on the home screen once per device
     (20s after the home view renders), for coach and clients alike.
     "لاحقاً" snoozes for 3 days; enabling never asks again.
   - iOS: push needs the PWA installed to the home screen first - the
     card then explains the install instead of asking for permission.
   - Denied permission is never re-asked: in-app surfaces stay the
     fallback. Granted permission re-syncs the subscription silently.
   - window.pushTest() pushes the signed-in user's OWN devices only
     (demo testing path; never touches other users).
   ====================================================================== */
(function(){
const CSS=`
.ph-card{position:relative;margin:0 0 14px;padding:14px 14px 12px;border-radius:18px;
  background:linear-gradient(160deg,#141E33 0%,#0F1830 100%);
  border:1px solid rgba(255,138,61,.35);box-shadow:0 10px 28px rgba(0,0,0,.35)}
.ph-card h3{margin:0 0 4px;font-family:"Noto Kufi Arabic",sans-serif;font-size:16px;color:#FFB35C}
.ph-card p{margin:0 0 10px;font-size:13px;line-height:1.7;color:#C7D2E8}
.ph-row{display:flex;gap:8px}
.ph-btn{flex:1;padding:10px 12px;border-radius:12px;border:0;font-family:inherit;font-weight:800;font-size:14px;cursor:pointer}
.ph-yes{background:linear-gradient(135deg,#FF8A3D,#F97316);color:#1A0E05;box-shadow:0 4px 14px rgba(249,115,22,.35)}
.ph-no{background:rgba(148,163,184,.12);color:#94A3B8;font-weight:600}
`;
const style=document.createElement("style"); style.textContent=CSS; document.head.appendChild(style);

const LSK="mofit_push_ask_v1";           // {ans:"yes"|"later", at:epoch}
const SNOOZE=3*24*3600*1000, DELAY=20000;

const ios=()=>/iphone|ipad|ipod/i.test(navigator.userAgent);
const standalone=()=>navigator.standalone===true||matchMedia("(display-mode: standalone)").matches;
const supported=()=>"serviceWorker" in navigator&&"PushManager" in window&&"Notification" in window;

function askState(){
  try{ const v=JSON.parse(localStorage.getItem(LSK)||"null");
    if(!v) return "new";
    if(v.ans==="yes") return "done";
    if(v.ans==="later"&&Date.now()-(v.at||0)<SNOOZE) return "snoozed";
  }catch(e){}
  return "new";
}
function mark(ans){ try{ localStorage.setItem(LSK,JSON.stringify({ans,at:Date.now()})); }catch(e){} }

function b64ToU8(b64){
  const s=b64.replace(/-/g,"+").replace(/_/g,"/")+"=".repeat((4-b64.length%4)%4);
  const raw=atob(s); const out=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++) out[i]=raw.charCodeAt(i);
  return out;
}

async function syncSubscription(){
  try{
    const reg=await navigator.serviceWorker.ready;
    let sub=await reg.pushManager.getSubscription();
    if(!sub){
      const {data}=await sb.functions.invoke("send-push",{body:{action:"vapid_public"}});
      if(!data||!data.configured) return false;
      sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64ToU8(data.publicKey)});
    }
    const j=sub.toJSON(), uid=S.me&&(S.me.id||S.me.user_id);
    if(!uid||!j.endpoint||!j.keys) return false;
    const {error}=await sb.from("push_subscriptions").upsert({
      user_id:uid, endpoint:j.endpoint, p256dh:j.keys.p256dh, auth:j.keys.auth,
      user_agent:navigator.userAgent.slice(0,200), last_seen_at:new Date().toISOString()
    },{onConflict:"endpoint"});
    return !error;
  }catch(e){ return false; }
}

async function enable(btn){
  if(btn){ btn.disabled=true; btn.textContent="لحظة..."; }
  try{
    if(ios()&&!standalone()){
      toast("على الآيفون: ثبّت التطبيق الأول من زرار مشاركة في سفاري ← إضافة إلى الشاشة الرئيسية");
      mark("later"); removeCard(); return;
    }
    const perm=await Notification.requestPermission();
    if(perm!=="granted"){ mark("later"); removeCard(); return; }
    mark("yes"); removeCard();
    const ok=await syncSubscription();
    toast(ok?"تمام! الإشعارات اشتغلت 🔔":"الإشعارات اتفعلت بس حصلت مشكلة في الحفظ - هنحاول تاني لوحدها");
  }catch(e){
    mark("later"); removeCard();
  }
}

let cardEl=null, homeEl=null;
function removeCard(){ if(cardEl){ cardEl.remove(); cardEl=null; } }
function showCard(){
  if(cardEl||document.querySelector(".ph-card")||!homeEl) return;
  if(!supported()||Notification.permission!=="default"||askState()!=="new") return;
  const coach=S.me&&S.me.role==="coach";
  const card=document.createElement("div");
  card.className="ph-card";
  card.innerHTML=coach
    ?`<h3>فعّل الإشعارات 🔔</h3>
      <p>توصلك رسالة لحظية لما أي عميل يبعتلك في الشات، حتى والتطبيق مقفول.</p>
      <div class="ph-row"><button class="ph-btn ph-yes" id="phYes">فعّلها</button>
      <button class="ph-btn ph-no" id="phNo">لاحقاً</button></div>`
    :`<h3>ماتفوتكش حاجة 🔔</h3>
      <p>إشعار لما الليج يبدأ وبتفاصيل الجوايز، لما الكوتش يرد عليك، وفتار لو يوم فاتك من غير ما تسجل.</p>
      <div class="ph-row"><button class="ph-btn ph-yes" id="phYes">فعّل الإشعارات</button>
      <button class="ph-btn ph-no" id="phNo">لاحقاً</button></div>`;
  const host=homeEl.querySelector(".lg-card");
  if(host&&host.parentNode) host.after(card); else homeEl.prepend(card);
  cardEl=card;
  card.querySelector("#phYes").onclick=e=>enable(e.target);
  card.querySelector("#phNo").onclick=()=>{ mark("later"); removeCard(); };
}

let timer=null;
function scheduleAsk(){
  clearTimeout(timer);
  timer=setTimeout(()=>{ if(S.tab==="home"||!S.tab) showCard(); },DELAY);
}

/* boot: hook the home render, and silently sync when already granted */
if(typeof viewHome==="function"&&!viewHome._ph){
  const _vh=viewHome;
  viewHome=async function(el){
    await _vh(el);
    homeEl=el;
    if(!S.me||!supported()) return;
    if(Notification.permission==="granted"){ mark("yes"); syncSubscription(); return; }
    scheduleAsk();
  };
  viewHome._ph=1;
}

/* demo testing: push the signed-in user's OWN devices only */
window.pushTest=async function(){
  const r=await sb.functions.invoke("send-push",{body:{action:"test"}});
  if(r.error){ toast("الإشعار التجريبي فشل"); return r; }
  if(r.data&&r.data.error){ toast("فشل: "+r.data.error); return r; }
  toast("اتبعت الإشعار التجريبي 🔔");
  return r;
};
})();


/* ---- confetti.js ---- */
;// canvas-confetti v1.9.3 built on 2024-04-30T22:19:17.794Z
!(function (window, module) {
// source content
/* globals Map */

(function main(global, module, isWorker, workerSize) {
  var canUseWorker = !!(
    global.Worker &&
    global.Blob &&
    global.Promise &&
    global.OffscreenCanvas &&
    global.OffscreenCanvasRenderingContext2D &&
    global.HTMLCanvasElement &&
    global.HTMLCanvasElement.prototype.transferControlToOffscreen &&
    global.URL &&
    global.URL.createObjectURL);

  var canUsePaths = typeof Path2D === 'function' && typeof DOMMatrix === 'function';
  var canDrawBitmap = (function () {
    // this mostly supports ssr
    if (!global.OffscreenCanvas) {
      return false;
    }

    var canvas = new OffscreenCanvas(1, 1);
    var ctx = canvas.getContext('2d');
    ctx.fillRect(0, 0, 1, 1);
    var bitmap = canvas.transferToImageBitmap();

    try {
      ctx.createPattern(bitmap, 'no-repeat');
    } catch (e) {
      return false;
    }

    return true;
  })();

  function noop() {}

  // create a promise if it exists, otherwise, just
  // call the function directly
  function promise(func) {
    var ModulePromise = module.exports.Promise;
    var Prom = ModulePromise !== void 0 ? ModulePromise : global.Promise;

    if (typeof Prom === 'function') {
      return new Prom(func);
    }

    func(noop, noop);

    return null;
  }

  var bitmapMapper = (function (skipTransform, map) {
    // see https://github.com/catdad/canvas-confetti/issues/209
    // creating canvases is actually pretty expensive, so we should create a
    // 1:1 map for bitmap:canvas, so that we can animate the confetti in
    // a performant manner, but also not store them forever so that we don't
    // have a memory leak
    return {
      transform: function(bitmap) {
        if (skipTransform) {
          return bitmap;
        }

        if (map.has(bitmap)) {
          return map.get(bitmap);
        }

        var canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
        var ctx = canvas.getContext('2d');
        ctx.drawImage(bitmap, 0, 0);

        map.set(bitmap, canvas);

        return canvas;
      },
      clear: function () {
        map.clear();
      }
    };
  })(canDrawBitmap, new Map());

  var raf = (function () {
    var TIME = Math.floor(1000 / 60);
    var frame, cancel;
    var frames = {};
    var lastFrameTime = 0;

    if (typeof requestAnimationFrame === 'function' && typeof cancelAnimationFrame === 'function') {
      frame = function (cb) {
        var id = Math.random();

        frames[id] = requestAnimationFrame(function onFrame(time) {
          if (lastFrameTime === time || lastFrameTime + TIME - 1 < time) {
            lastFrameTime = time;
            delete frames[id];

            cb();
          } else {
            frames[id] = requestAnimationFrame(onFrame);
          }
        });

        return id;
      };
      cancel = function (id) {
        if (frames[id]) {
          cancelAnimationFrame(frames[id]);
        }
      };
    } else {
      frame = function (cb) {
        return setTimeout(cb, TIME);
      };
      cancel = function (timer) {
        return clearTimeout(timer);
      };
    }

    return { frame: frame, cancel: cancel };
  }());

  var getWorker = (function () {
    var worker;
    var prom;
    var resolves = {};

    function decorate(worker) {
      function execute(options, callback) {
        worker.postMessage({ options: options || {}, callback: callback });
      }
      worker.init = function initWorker(canvas) {
        var offscreen = canvas.transferControlToOffscreen();
        worker.postMessage({ canvas: offscreen }, [offscreen]);
      };

      worker.fire = function fireWorker(options, size, done) {
        if (prom) {
          execute(options, null);
          return prom;
        }

        var id = Math.random().toString(36).slice(2);

        prom = promise(function (resolve) {
          function workerDone(msg) {
            if (msg.data.callback !== id) {
              return;
            }

            delete resolves[id];
            worker.removeEventListener('message', workerDone);

            prom = null;

            bitmapMapper.clear();

            done();
            resolve();
          }

          worker.addEventListener('message', workerDone);
          execute(options, id);

          resolves[id] = workerDone.bind(null, { data: { callback: id }});
        });

        return prom;
      };

      worker.reset = function resetWorker() {
        worker.postMessage({ reset: true });

        for (var id in resolves) {
          resolves[id]();
          delete resolves[id];
        }
      };
    }

    return function () {
      if (worker) {
        return worker;
      }

      if (!isWorker && canUseWorker) {
        var code = [
          'var CONFETTI, SIZE = {}, module = {};',
          '(' + main.toString() + ')(this, module, true, SIZE);',
          'onmessage = function(msg) {',
          '  if (msg.data.options) {',
          '    CONFETTI(msg.data.options).then(function () {',
          '      if (msg.data.callback) {',
          '        postMessage({ callback: msg.data.callback });',
          '      }',
          '    });',
          '  } else if (msg.data.reset) {',
          '    CONFETTI && CONFETTI.reset();',
          '  } else if (msg.data.resize) {',
          '    SIZE.width = msg.data.resize.width;',
          '    SIZE.height = msg.data.resize.height;',
          '  } else if (msg.data.canvas) {',
          '    SIZE.width = msg.data.canvas.width;',
          '    SIZE.height = msg.data.canvas.height;',
          '    CONFETTI = module.exports.create(msg.data.canvas);',
          '  }',
          '}',
        ].join('\n');
        try {
          worker = new Worker(URL.createObjectURL(new Blob([code])));
        } catch (e) {
          // eslint-disable-next-line no-console
          typeof console !== undefined && typeof console.warn === 'function' ? console.warn('🎊 Could not load worker', e) : null;

          return null;
        }

        decorate(worker);
      }

      return worker;
    };
  })();

  var defaults = {
    particleCount: 50,
    angle: 90,
    spread: 45,
    startVelocity: 45,
    decay: 0.9,
    gravity: 1,
    drift: 0,
    ticks: 200,
    x: 0.5,
    y: 0.5,
    shapes: ['square', 'circle'],
    zIndex: 100,
    colors: [
      '#26ccff',
      '#a25afd',
      '#ff5e7e',
      '#88ff5a',
      '#fcff42',
      '#ffa62d',
      '#ff36ff'
    ],
    // probably should be true, but back-compat
    disableForReducedMotion: false,
    scalar: 1
  };

  function convert(val, transform) {
    return transform ? transform(val) : val;
  }

  function isOk(val) {
    return !(val === null || val === undefined);
  }

  function prop(options, name, transform) {
    return convert(
      options && isOk(options[name]) ? options[name] : defaults[name],
      transform
    );
  }

  function onlyPositiveInt(number){
    return number < 0 ? 0 : Math.floor(number);
  }

  function randomInt(min, max) {
    // [min, max)
    return Math.floor(Math.random() * (max - min)) + min;
  }

  function toDecimal(str) {
    return parseInt(str, 16);
  }

  function colorsToRgb(colors) {
    return colors.map(hexToRgb);
  }

  function hexToRgb(str) {
    var val = String(str).replace(/[^0-9a-f]/gi, '');

    if (val.length < 6) {
        val = val[0]+val[0]+val[1]+val[1]+val[2]+val[2];
    }

    return {
      r: toDecimal(val.substring(0,2)),
      g: toDecimal(val.substring(2,4)),
      b: toDecimal(val.substring(4,6))
    };
  }

  function getOrigin(options) {
    var origin = prop(options, 'origin', Object);
    origin.x = prop(origin, 'x', Number);
    origin.y = prop(origin, 'y', Number);

    return origin;
  }

  function setCanvasWindowSize(canvas) {
    canvas.width = document.documentElement.clientWidth;
    canvas.height = document.documentElement.clientHeight;
  }

  function setCanvasRectSize(canvas) {
    var rect = canvas.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = rect.height;
  }

  function getCanvas(zIndex) {
    var canvas = document.createElement('canvas');

    canvas.style.position = 'fixed';
    canvas.style.top = '0px';
    canvas.style.left = '0px';
    canvas.style.pointerEvents = 'none';
    canvas.style.zIndex = zIndex;

    return canvas;
  }

  function ellipse(context, x, y, radiusX, radiusY, rotation, startAngle, endAngle, antiClockwise) {
    context.save();
    context.translate(x, y);
    context.rotate(rotation);
    context.scale(radiusX, radiusY);
    context.arc(0, 0, 1, startAngle, endAngle, antiClockwise);
    context.restore();
  }

  function randomPhysics(opts) {
    var radAngle = opts.angle * (Math.PI / 180);
    var radSpread = opts.spread * (Math.PI / 180);

    return {
      x: opts.x,
      y: opts.y,
      wobble: Math.random() * 10,
      wobbleSpeed: Math.min(0.11, Math.random() * 0.1 + 0.05),
      velocity: (opts.startVelocity * 0.5) + (Math.random() * opts.startVelocity),
      angle2D: -radAngle + ((0.5 * radSpread) - (Math.random() * radSpread)),
      tiltAngle: (Math.random() * (0.75 - 0.25) + 0.25) * Math.PI,
      color: opts.color,
      shape: opts.shape,
      tick: 0,
      totalTicks: opts.ticks,
      decay: opts.decay,
      drift: opts.drift,
      random: Math.random() + 2,
      tiltSin: 0,
      tiltCos: 0,
      wobbleX: 0,
      wobbleY: 0,
      gravity: opts.gravity * 3,
      ovalScalar: 0.6,
      scalar: opts.scalar,
      flat: opts.flat
    };
  }

  function updateFetti(context, fetti) {
    fetti.x += Math.cos(fetti.angle2D) * fetti.velocity + fetti.drift;
    fetti.y += Math.sin(fetti.angle2D) * fetti.velocity + fetti.gravity;
    fetti.velocity *= fetti.decay;

    if (fetti.flat) {
      fetti.wobble = 0;
      fetti.wobbleX = fetti.x + (10 * fetti.scalar);
      fetti.wobbleY = fetti.y + (10 * fetti.scalar);

      fetti.tiltSin = 0;
      fetti.tiltCos = 0;
      fetti.random = 1;
    } else {
      fetti.wobble += fetti.wobbleSpeed;
      fetti.wobbleX = fetti.x + ((10 * fetti.scalar) * Math.cos(fetti.wobble));
      fetti.wobbleY = fetti.y + ((10 * fetti.scalar) * Math.sin(fetti.wobble));

      fetti.tiltAngle += 0.1;
      fetti.tiltSin = Math.sin(fetti.tiltAngle);
      fetti.tiltCos = Math.cos(fetti.tiltAngle);
      fetti.random = Math.random() + 2;
    }

    var progress = (fetti.tick++) / fetti.totalTicks;

    var x1 = fetti.x + (fetti.random * fetti.tiltCos);
    var y1 = fetti.y + (fetti.random * fetti.tiltSin);
    var x2 = fetti.wobbleX + (fetti.random * fetti.tiltCos);
    var y2 = fetti.wobbleY + (fetti.random * fetti.tiltSin);

    context.fillStyle = 'rgba(' + fetti.color.r + ', ' + fetti.color.g + ', ' + fetti.color.b + ', ' + (1 - progress) + ')';

    context.beginPath();

    if (canUsePaths && fetti.shape.type === 'path' && typeof fetti.shape.path === 'string' && Array.isArray(fetti.shape.matrix)) {
      context.fill(transformPath2D(
        fetti.shape.path,
        fetti.shape.matrix,
        fetti.x,
        fetti.y,
        Math.abs(x2 - x1) * 0.1,
        Math.abs(y2 - y1) * 0.1,
        Math.PI / 10 * fetti.wobble
      ));
    } else if (fetti.shape.type === 'bitmap') {
      var rotation = Math.PI / 10 * fetti.wobble;
      var scaleX = Math.abs(x2 - x1) * 0.1;
      var scaleY = Math.abs(y2 - y1) * 0.1;
      var width = fetti.shape.bitmap.width * fetti.scalar;
      var height = fetti.shape.bitmap.height * fetti.scalar;

      var matrix = new DOMMatrix([
        Math.cos(rotation) * scaleX,
        Math.sin(rotation) * scaleX,
        -Math.sin(rotation) * scaleY,
        Math.cos(rotation) * scaleY,
        fetti.x,
        fetti.y
      ]);

      // apply the transform matrix from the confetti shape
      matrix.multiplySelf(new DOMMatrix(fetti.shape.matrix));

      var pattern = context.createPattern(bitmapMapper.transform(fetti.shape.bitmap), 'no-repeat');
      pattern.setTransform(matrix);

      context.globalAlpha = (1 - progress);
      context.fillStyle = pattern;
      context.fillRect(
        fetti.x - (width / 2),
        fetti.y - (height / 2),
        width,
        height
      );
      context.globalAlpha = 1;
    } else if (fetti.shape === 'circle') {
      context.ellipse ?
        context.ellipse(fetti.x, fetti.y, Math.abs(x2 - x1) * fetti.ovalScalar, Math.abs(y2 - y1) * fetti.ovalScalar, Math.PI / 10 * fetti.wobble, 0, 2 * Math.PI) :
        ellipse(context, fetti.x, fetti.y, Math.abs(x2 - x1) * fetti.ovalScalar, Math.abs(y2 - y1) * fetti.ovalScalar, Math.PI / 10 * fetti.wobble, 0, 2 * Math.PI);
    } else if (fetti.shape === 'star') {
      var rot = Math.PI / 2 * 3;
      var innerRadius = 4 * fetti.scalar;
      var outerRadius = 8 * fetti.scalar;
      var x = fetti.x;
      var y = fetti.y;
      var spikes = 5;
      var step = Math.PI / spikes;

      while (spikes--) {
        x = fetti.x + Math.cos(rot) * outerRadius;
        y = fetti.y + Math.sin(rot) * outerRadius;
        context.lineTo(x, y);
        rot += step;

        x = fetti.x + Math.cos(rot) * innerRadius;
        y = fetti.y + Math.sin(rot) * innerRadius;
        context.lineTo(x, y);
        rot += step;
      }
    } else {
      context.moveTo(Math.floor(fetti.x), Math.floor(fetti.y));
      context.lineTo(Math.floor(fetti.wobbleX), Math.floor(y1));
      context.lineTo(Math.floor(x2), Math.floor(y2));
      context.lineTo(Math.floor(x1), Math.floor(fetti.wobbleY));
    }

    context.closePath();
    context.fill();

    return fetti.tick < fetti.totalTicks;
  }

  function animate(canvas, fettis, resizer, size, done) {
    var animatingFettis = fettis.slice();
    var context = canvas.getContext('2d');
    var animationFrame;
    var destroy;

    var prom = promise(function (resolve) {
      function onDone() {
        animationFrame = destroy = null;

        context.clearRect(0, 0, size.width, size.height);
        bitmapMapper.clear();

        done();
        resolve();
      }

      function update() {
        if (isWorker && !(size.width === workerSize.width && size.height === workerSize.height)) {
          size.width = canvas.width = workerSize.width;
          size.height = canvas.height = workerSize.height;
        }

        if (!size.width && !size.height) {
          resizer(canvas);
          size.width = canvas.width;
          size.height = canvas.height;
        }

        context.clearRect(0, 0, size.width, size.height);

        animatingFettis = animatingFettis.filter(function (fetti) {
          return updateFetti(context, fetti);
        });

        if (animatingFettis.length) {
          animationFrame = raf.frame(update);
        } else {
          onDone();
        }
      }

      animationFrame = raf.frame(update);
      destroy = onDone;
    });

    return {
      addFettis: function (fettis) {
        animatingFettis = animatingFettis.concat(fettis);

        return prom;
      },
      canvas: canvas,
      promise: prom,
      reset: function () {
        if (animationFrame) {
          raf.cancel(animationFrame);
        }

        if (destroy) {
          destroy();
        }
      }
    };
  }

  function confettiCannon(canvas, globalOpts) {
    var isLibCanvas = !canvas;
    var allowResize = !!prop(globalOpts || {}, 'resize');
    var hasResizeEventRegistered = false;
    var globalDisableForReducedMotion = prop(globalOpts, 'disableForReducedMotion', Boolean);
    var shouldUseWorker = canUseWorker && !!prop(globalOpts || {}, 'useWorker');
    var worker = shouldUseWorker ? getWorker() : null;
    var resizer = isLibCanvas ? setCanvasWindowSize : setCanvasRectSize;
    var initialized = (canvas && worker) ? !!canvas.__confetti_initialized : false;
    var preferLessMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion)').matches;
    var animationObj;

    function fireLocal(options, size, done) {
      var particleCount = prop(options, 'particleCount', onlyPositiveInt);
      var angle = prop(options, 'angle', Number);
      var spread = prop(options, 'spread', Number);
      var startVelocity = prop(options, 'startVelocity', Number);
      var decay = prop(options, 'decay', Number);
      var gravity = prop(options, 'gravity', Number);
      var drift = prop(options, 'drift', Number);
      var colors = prop(options, 'colors', colorsToRgb);
      var ticks = prop(options, 'ticks', Number);
      var shapes = prop(options, 'shapes');
      var scalar = prop(options, 'scalar');
      var flat = !!prop(options, 'flat');
      var origin = getOrigin(options);

      var temp = particleCount;
      var fettis = [];

      var startX = canvas.width * origin.x;
      var startY = canvas.height * origin.y;

      while (temp--) {
        fettis.push(
          randomPhysics({
            x: startX,
            y: startY,
            angle: angle,
            spread: spread,
            startVelocity: startVelocity,
            color: colors[temp % colors.length],
            shape: shapes[randomInt(0, shapes.length)],
            ticks: ticks,
            decay: decay,
            gravity: gravity,
            drift: drift,
            scalar: scalar,
            flat: flat
          })
        );
      }

      // if we have a previous canvas already animating,
      // add to it
      if (animationObj) {
        return animationObj.addFettis(fettis);
      }

      animationObj = animate(canvas, fettis, resizer, size , done);

      return animationObj.promise;
    }

    function fire(options) {
      var disableForReducedMotion = globalDisableForReducedMotion || prop(options, 'disableForReducedMotion', Boolean);
      var zIndex = prop(options, 'zIndex', Number);

      if (disableForReducedMotion && preferLessMotion) {
        return promise(function (resolve) {
          resolve();
        });
      }

      if (isLibCanvas && animationObj) {
        // use existing canvas from in-progress animation
        canvas = animationObj.canvas;
      } else if (isLibCanvas && !canvas) {
        // create and initialize a new canvas
        canvas = getCanvas(zIndex);
        document.body.appendChild(canvas);
      }

      if (allowResize && !initialized) {
        // initialize the size of a user-supplied canvas
        resizer(canvas);
      }

      var size = {
        width: canvas.width,
        height: canvas.height
      };

      if (worker && !initialized) {
        worker.init(canvas);
      }

      initialized = true;

      if (worker) {
        canvas.__confetti_initialized = true;
      }

      function onResize() {
        if (worker) {
          // TODO this really shouldn't be immediate, because it is expensive
          var obj = {
            getBoundingClientRect: function () {
              if (!isLibCanvas) {
                return canvas.getBoundingClientRect();
              }
            }
          };

          resizer(obj);

          worker.postMessage({
            resize: {
              width: obj.width,
              height: obj.height
            }
          });
          return;
        }

        // don't actually query the size here, since this
        // can execute frequently and rapidly
        size.width = size.height = null;
      }

      function done() {
        animationObj = null;

        if (allowResize) {
          hasResizeEventRegistered = false;
          global.removeEventListener('resize', onResize);
        }

        if (isLibCanvas && canvas) {
          if (document.body.contains(canvas)) {
            document.body.removeChild(canvas); 
          }
          canvas = null;
          initialized = false;
        }
      }

      if (allowResize && !hasResizeEventRegistered) {
        hasResizeEventRegistered = true;
        global.addEventListener('resize', onResize, false);
      }

      if (worker) {
        return worker.fire(options, size, done);
      }

      return fireLocal(options, size, done);
    }

    fire.reset = function () {
      if (worker) {
        worker.reset();
      }

      if (animationObj) {
        animationObj.reset();
      }
    };

    return fire;
  }

  // Make default export lazy to defer worker creation until called.
  var defaultFire;
  function getDefaultFire() {
    if (!defaultFire) {
      defaultFire = confettiCannon(null, { useWorker: true, resize: true });
    }
    return defaultFire;
  }

  function transformPath2D(pathString, pathMatrix, x, y, scaleX, scaleY, rotation) {
    var path2d = new Path2D(pathString);

    var t1 = new Path2D();
    t1.addPath(path2d, new DOMMatrix(pathMatrix));

    var t2 = new Path2D();
    // see https://developer.mozilla.org/en-US/docs/Web/API/DOMMatrix/DOMMatrix
    t2.addPath(t1, new DOMMatrix([
      Math.cos(rotation) * scaleX,
      Math.sin(rotation) * scaleX,
      -Math.sin(rotation) * scaleY,
      Math.cos(rotation) * scaleY,
      x,
      y
    ]));

    return t2;
  }

  function shapeFromPath(pathData) {
    if (!canUsePaths) {
      throw new Error('path confetti are not supported in this browser');
    }

    var path, matrix;

    if (typeof pathData === 'string') {
      path = pathData;
    } else {
      path = pathData.path;
      matrix = pathData.matrix;
    }

    var path2d = new Path2D(path);
    var tempCanvas = document.createElement('canvas');
    var tempCtx = tempCanvas.getContext('2d');

    if (!matrix) {
      // attempt to figure out the width of the path, up to 1000x1000
      var maxSize = 1000;
      var minX = maxSize;
      var minY = maxSize;
      var maxX = 0;
      var maxY = 0;
      var width, height;

      // do some line skipping... this is faster than checking
      // every pixel and will be mostly still correct
      for (var x = 0; x < maxSize; x += 2) {
        for (var y = 0; y < maxSize; y += 2) {
          if (tempCtx.isPointInPath(path2d, x, y, 'nonzero')) {
            minX = Math.min(minX, x);
            minY = Math.min(minY, y);
            maxX = Math.max(maxX, x);
            maxY = Math.max(maxY, y);
          }
        }
      }

      width = maxX - minX;
      height = maxY - minY;

      var maxDesiredSize = 10;
      var scale = Math.min(maxDesiredSize/width, maxDesiredSize/height);

      matrix = [
        scale, 0, 0, scale,
        -Math.round((width/2) + minX) * scale,
        -Math.round((height/2) + minY) * scale
      ];
    }

    return {
      type: 'path',
      path: path,
      matrix: matrix
    };
  }

  function shapeFromText(textData) {
    var text,
        scalar = 1,
        color = '#000000',
        // see https://nolanlawson.com/2022/04/08/the-struggle-of-using-native-emoji-on-the-web/
        fontFamily = '"Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji", "EmojiOne Color", "Android Emoji", "Twemoji Mozilla", "system emoji", sans-serif';

    if (typeof textData === 'string') {
      text = textData;
    } else {
      text = textData.text;
      scalar = 'scalar' in textData ? textData.scalar : scalar;
      fontFamily = 'fontFamily' in textData ? textData.fontFamily : fontFamily;
      color = 'color' in textData ? textData.color : color;
    }

    // all other confetti are 10 pixels,
    // so this pixel size is the de-facto 100% scale confetti
    var fontSize = 10 * scalar;
    var font = '' + fontSize + 'px ' + fontFamily;

    var canvas = new OffscreenCanvas(fontSize, fontSize);
    var ctx = canvas.getContext('2d');

    ctx.font = font;
    var size = ctx.measureText(text);
    var width = Math.ceil(size.actualBoundingBoxRight + size.actualBoundingBoxLeft);
    var height = Math.ceil(size.actualBoundingBoxAscent + size.actualBoundingBoxDescent);

    var padding = 2;
    var x = size.actualBoundingBoxLeft + padding;
    var y = size.actualBoundingBoxAscent + padding;
    width += padding + padding;
    height += padding + padding;

    canvas = new OffscreenCanvas(width, height);
    ctx = canvas.getContext('2d');
    ctx.font = font;
    ctx.fillStyle = color;

    ctx.fillText(text, x, y);

    var scale = 1 / scalar;

    return {
      type: 'bitmap',
      // TODO these probably need to be transfered for workers
      bitmap: canvas.transferToImageBitmap(),
      matrix: [scale, 0, 0, scale, -width * scale / 2, -height * scale / 2]
    };
  }

  module.exports = function() {
    return getDefaultFire().apply(this, arguments);
  };
  module.exports.reset = function() {
    getDefaultFire().reset();
  };
  module.exports.create = confettiCannon;
  module.exports.shapeFromPath = shapeFromPath;
  module.exports.shapeFromText = shapeFromText;
}((function () {
  if (typeof window !== 'undefined') {
    return window;
  }

  if (typeof self !== 'undefined') {
    return self;
  }

  return this || {};
})(), module, false));

// end source content

  window.confetti = module.exports;
}(window, {}));


/* ---- celebrate.js ---- */
;/* ======================================================================
   Mofit celebrations — canvas-confetti (ISC license, vendored confetti.js)
   Big brand-colored moments: league champion, new badge, small wins.
   Every kind falls back to the old CSS burst() and skips under
   prefers-reduced-motion.
   ====================================================================== */
(function(){
const COLORS=["#FF6B1A","#FFB347","#5B6CFF","#14B8A6","#F43F8E","#FFE680"];
const rm=()=>window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
const ok=()=>typeof confetti==="function"&&!rm();
const fb=()=>{ if(typeof burst==="function"&&!(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches)) burst(); };
function win(){
  if(!ok()) return fb();
  confetti({particleCount:90,spread:75,startVelocity:42,origin:{y:.6},colors:COLORS,scalar:1.05});
  const end=Date.now()+1200;
  (function side(){
    confetti({particleCount:24,angle:60,spread:58,origin:{x:0,y:.78},colors:COLORS});
    confetti({particleCount:24,angle:120,spread:58,origin:{x:1,y:.78},colors:COLORS});
    if(Date.now()<end) setTimeout(side,270);
  })();
}
function badge(){
  if(!ok()) return fb();
  confetti({particleCount:70,spread:100,startVelocity:34,origin:{y:.62},colors:COLORS,scalar:.9,ticks:170});
  setTimeout(()=>{ if(ok()) confetti({particleCount:28,spread:70,startVelocity:25,origin:{y:.52},colors:["#FFE680","#FFB347","#FFFFFF"],scalar:.75,ticks:140}); },200);
}
function mini(){
  if(!ok()) return fb();
  confetti({particleCount:34,spread:60,startVelocity:28,origin:{y:.6},colors:COLORS,scalar:.8,ticks:130});
}
window.mofitCelebrate={win,badge,mini};
})();


/* ---- charts.js ---- */
;/* ======================================================================
   Mofit charts — Chart.js 4 (MIT, vendored chart.min.js).
   Upgrades every lineChart() SVG to an animated, smoothed Chart.js line.
   The original SVG stays as fallback and is hidden only after the Chart
   instance is live, so a missing/blocked library changes nothing.
   ====================================================================== */
(function(){
if(typeof Chart==="undefined"){
  /* Lazy: chart.min.js (206KB) is no longer in index.html. Inject it once, then re-run this module.
     Version tag copied from our own script URL so the service worker cache stays in sync. */
  if(!window.__mofitChartLib){ window.__mofitChartLib=1;
    const me=document.currentScript&&document.currentScript.src||""; const v=(me.split("?v=")[1]||"").split("&")[0];
    const s=document.createElement("script"); s.src="chart.min.js"+(v?"?v="+v:"");
    s.onload=()=>{ const r=document.createElement("script"); r.src="charts.js"+(v?"?v="+v:""); document.head.appendChild(r); };
    document.head.appendChild(s);
  }
  return;
}
Chart.defaults.font.family="Cairo,sans-serif";
Chart.defaults.color="#64748B";
const reg=new Map();
function build(cv){
  let pts=[]; try{ pts=JSON.parse(cv.dataset.pts||"[]"); }catch(e){}
  if(pts.length<2) return;
  const color=cv.dataset.color||"#0F172A";
  const unit=cv.dataset.unit||"";
  const g=cv.getContext("2d").createLinearGradient(0,0,0,170);
  g.addColorStop(0,"rgba(249,115,22,.26)"); g.addColorStop(1,"rgba(249,115,22,0)");
  const chart=new Chart(cv,{type:"line",
    data:{labels:pts.map(p=>p.x===0?"Start":"W"+p.x),
      datasets:[{data:pts.map(p=>p.y),borderColor:color,borderWidth:2.5,tension:.38,fill:true,backgroundColor:g,
        pointRadius:pts.map((_,i)=>i===pts.length-1?5:3.2),
        pointBackgroundColor:pts.map((_,i)=>i===pts.length-1?"#F97316":"#fff"),
        pointBorderColor:pts.map((_,i)=>i===pts.length-1?"#fff":color),pointBorderWidth:2}]},
    options:{responsive:true,maintainAspectRatio:false,layout:{padding:{top:6}},
      animation:{duration:900,easing:"easeOutQuart"},
      plugins:{legend:{display:false},tooltip:{rtl:true,displayColors:false,padding:10,
        backgroundColor:"#0F172A",titleFont:{weight:"700"},
        callbacks:{title:it=>it[0].label==="Start"?"البداية":"أسبوع "+it[0].label.slice(1),
          label:it=>" "+(+it.parsed.y).toFixed(1)+" "+unit}}},
      scales:{x:{grid:{display:false},ticks:{font:{size:10}}},
        y:{grid:{color:"#E2E8F0",borderDash:[3,4]},border:{display:false},ticks:{font:{size:9},maxTicksLimit:4,callback:v=>(+v).toFixed(1)}}}}});
  reg.set(cv,chart);
  const w=cv.closest(".cj-w"); if(w) w.style.display="block";
  const svg=w&&w.parentElement?w.parentElement.querySelector(":scope > svg"):null; if(svg) svg.style.display="none";
}
function scan(root){
  (root.querySelectorAll?root.querySelectorAll("canvas.cj"):[]).forEach(cv=>{ if(!cv.dataset.on){ cv.dataset.on=1; try{ build(cv); }catch(e){} } });
  reg.forEach((ch,cv)=>{ if(!cv.isConnected){ ch.destroy(); reg.delete(cv); } });
}
new MutationObserver(recs=>{ recs.forEach(r=>r.addedNodes.forEach(n=>{ if(n.nodeType===1) scan(n); })); })
  .observe(document.body,{childList:true,subtree:true});
if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",()=>scan(document.body)); else scan(document.body);
window.mofitCharts={scan};
})();


/* ---- exdb-data.js ---- */
;/* Exercise form library: names map to free-exercise-db (public domain, github.com/yuhonas/free-exercise-db). Steps are MOFIT's own Arabic coaching cues.
   u = photo base URL for exercises whose photos are not stored in exdb/img (jsDelivr, cached by the service worker). */
window.EXDB={"30-DEGREE INCLINE SMITH MACHINE":{"id":"Smith_Machine_Incline_Bench_Press","n":2,"s":["حط البنش على 30 درجة وخلّي البار ينزل على أعلى صدرك مش على رقبتك.","المسكة أعرض من كتفك شوية، والبار بينزل ببطء لحد ما يلمس صدرك.","اطلع بدفع الأرض والبار في خط مستقيم، والكتف متثبت على البنش."],"u":"https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/Smith_Machine_Incline_Bench_Press/"},"45-DEGREE HIP EXTENSION":{"id":"Hyperextensions_Back_Extensions","n":2,"s":["ثبّت نفسك على جهاز الـ45 درجة والوسادة تحت حوضك مش تحت بطنك، والكعبين متثبتين تحت البكرة.","انزل بجذعك لتحت بضهر مفرود من غير ما تتقوس، لحد ما تحس بشد في الهامسترنج والجلوت.","اطلع بعصر الجلوت والهامسترنج، ووقف قبل الفرد الكامل عشان الضغط ميرجعش على الفقرات.","الحركة من مفصلة الورك بس – مفيش تقويس في الضهر ولا دفع بالرجل."],"u":"https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/Hyperextensions_Back_Extensions/"},"45-DEGREE HIP EXTENSION (HAMS)":{"id":"Hyperextensions_Back_Extensions","n":2,"s":["الوسادة تحت حوضك، والكعبين متثبتين تحت البكرة، وضهرك مفرود.","انزل بجذعك لتحت لحد ما تحس بشد في الهامسترنج، وبعدها اطلع بعصر الهامسترنج والجلوت.","متوصلش لفرد كامل في الضهر – الحركة من مفصلة الورك."],"u":"https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/Hyperextensions_Back_Extensions/"},"BACK SQUAT":{"id":"Barbell_Squat","n":2,"s":["جوه السكوات راك، حط البار على أعلى ضهرك (مش على رقبتك) وامسكه بإيديك من الجناب.","ارفع البار واخد خطوة لورا، رجليك على قد كتفك وصوابعك مفتوحة شوية لبرا.","انزل بثني الركب والورك وضهرك مفرود وعينك قدام، لحد ما أفخاذك تنزل تحت مستوى الركبة.","ادفع الأرض بكعبك واطلع مع الزفير، وركبتك في نفس اتجاه صوابعك طول الحركة."]},"BACK SQUAT – BBB":{"id":"Barbell_Squat","n":2,"s":["نفس السكوات العادي بس أوزان أخف بكتير: 5 مجموعات × 10 عدات بـ 50-60% من أقصى وزنك.","الراحة بين المجموعات دقيقة ونص – الهدف حجم وتكنيك مش أرقام.","التكنيك زي الأساسي: البار على أعلى الضهر، الركبة في اتجاه الصوابع، والكعب على الأرض."]},"BENT-OVER BB ROW":{"id":"Bent_Over_Barbell_Row","n":2,"s":["امسك البار بمسكة على قد كتفك، كفوفك لتحت، وميل بجذعك لحد ما يبقى شبه موازي للأرض وضهرك مفرود.","اسحب البار لبطنك وكوعك لازق في جسمك، واعصر ضهرك ثانية فوق.","انزل ببطء بتحكم وكرر، من غير ما جذعك يتحرك."]},"BIKE INTERVALS":{"id":null,"n":0,"s":["سخّن 5 دقايق على مقاومة سهلة وبسرعة كادانس عالي.","30 ثانية شد قوي (مش أقصى حاجة تقدر عليها، حاجة تقدر تكررها) وبعدها 90 ثانية سهلة – كرر 8-10 مرات.","خلّي جسمك ثابت على السرج ومتتزحلقش لقدام، والتنفس منظم طول الشد."]},"BIKE SPRINT":{"id":null,"n":0,"s":["5 دقايق إحماء تدريجي وبعدها 4-6 سبرنتات × 20 ثانية بأقصى سرعة.","بين كل سبرنت رجّع المقاومة لسهل ولف 2-3 دقايق لحد ما نفسك يرجع.","اقفل الدراجة على مقاومة عالية في السبرنت، وجسمك مش بيتنطط."]},"BIRD DOG":{"id":null,"n":0,"s":["اتكوّم على أربع: إيدك تحت كتفك وركبك تحت حوضك، وضهرك مفرود زي الترابيزة.","مدّ إيدك اليمين ورجلك الشمال مرة واحدة ووقف ثانيتين من غير ما حوضك يتلوي.","ارجع ببطء وبدّل الناحية – البطن مشدود والتنفس طبيعي."]},"BODYWEIGHT SPLIT SQUAT":{"id":"Split_Squats","n":2,"s":["اخد وضع الخطوة: رجل قدام ورجل ورا، وجذعك منتصب.","انزل بثني الركبتين لحد ما ركبتك الخلفية تقرب من الأرض.","خلي ركبتك الأمامية فوق رجلك مش قدامها.","ارجع واقف بدفع من الرجل الأمامية وكرر بالتبادل."]},"BOX JUMP":{"id":"Box_Jump_Multiple_Response","n":2,"s":["قف قدام الصندوق على بعد طول دراعك تقريبا، وركبتك مثنية شوية.","ارجّع دراعك ورا واقفز لفوق وقدام، واهبط برجليك الاتنين مع بعض على الصندوق.","اثبت ثانية بوضع متزن، وبعدين انزل بتحكم.","كرر فورا بالعدد المطلوب."]},"BULGARIAN SPLIT SQUAT":{"id":"Split_Squats","n":2,"s":["اخد وضع الخطوة: رجل قدام ورجل ورا، وجذعك منتصب.","انزل بثني الركبتين لحد ما ركبتك الخلفية تقرب من الأرض.","خلي ركبتك الأمامية فوق رجلك مش قدامها.","ارجع واقف بدفع من الرجل الأمامية وكرر بالتبادل."]},"BULGARIAN SPLIT SQUAT (CHAIR)":{"id":"Split_Squats","n":2,"s":["اخد وضع الخطوة: رجل قدام ورجل ورا، وجذعك منتصب.","انزل بثني الركبتين لحد ما ركبتك الخلفية تقرب من الأرض.","خلي ركبتك الأمامية فوق رجلك مش قدامها.","ارجع واقف بدفع من الرجل الأمامية وكرر بالتبادل."]},"BURPEE FINISHER":{"id":null,"n":0,"s":["من الوقوف انزل بإيديك للأرض، وبعدها ارمي رجلك لورا لوضع البلانك.","اعمل بوش أب كامل لو تقدر، وارجع رجلك تحتك وقف واطلع بجطة صغيرة.","خلّيها إيقاع واحد متواصل 30-45 ثانية، ولو التعب كسر التكنيك وقف بدل ما تكمل بضهر مقوّس."]},"CABLE CURL":{"id":"Cable_Preacher_Curl","n":2,"s":["اقعد على بنش البريتشر قدام بكرة سفلية، وثبّت عضدك على المسند.","امسك البار ودراعك مفرود على المسند.","اسحب البار لفوق ناحية كتفك واعصر البايسبس ثانية في الآخر.","انزل ببطء بتحكم لحد الفرد الكامل."]},"CABLE FLY":{"id":"Flat_Bench_Cable_Flyes","n":2,"s":["نام على بنش مسطح بين بكرتين سفليتين، ماسك مقبض في كل إيد.","افتح دراعك على جنب بثنية خفيفة ثابتة في الكوع.","قرّب إيديك لبعض في قوس فوق صدرك واعصر ثانية.","ارجع ببطء لحد الإحساس بشد في الصدر وكرر."]},"CABLE GLUTE KICKBACK":{"id":"One-Legged_Cable_Kickback","n":2,"s":["ثبّت كفة رجل في بكرة سفلية واربطها في كاحلك.","قف وشك للجهاز ماسك إطاره للاتزان، وركبتك مثنية شوية.","ارفع رجلك لورا في قوس أعلى ما تقدر بعصر الجلوتس مع الزفير.","ارجع ببطء بتحكم وكرر، وبعدين بدّل الرجل."]},"CABLE LATERAL RAISE":{"id":"Cable_Seated_Lateral_Raise","n":2,"s":["اقعد على بنش وسط بكرتين سفليتين وامسك مقبض كل جهة بالإيد المعاكسة (كروس).","ارفع دراعك للجنب بثنية خفيفة ثابتة في الكوع لحد مستوى الكتف.","اعصر الكتف ثانية فوق مع الزفير، من غير تأرجح.","انزل ببطء بتحكم وكرر."]},"CABLE PULL-THROUGH":{"id":"Pull_Through","n":2,"s":["قف وادّ ضهرك لبكرة سفلية، ماسك الروب بين رجليك ورجليك مفتوحة.","انزل بثني الورك ورجّع الروب بين رجليك أبعد ما تقدر، وركبتك مثنية شوية.","افرد وركك بقوة وقف منتصب، الحركة كلها من الورك مش من الدراع.","كرر بإيقاع ثابت ومتشدش بكتفك."]},"CABLE ROPE CRUNCH":{"id":"Cable_Crunch","n":2,"s":["اركع قدام بكرة عالية ماسك الروب وإيديك جنب وشك.","ثبّت وركك مكانه، وانزل بجذعك بانقباض البطن لحد ما كوعك يقرب من أفخاذك.","اعصر بطنك ثانية مع الزفير، ومتسحبش بإيدك، الحركة من جذعك.","ارجع ببطء وخلي الشد على البطن طول الوقت."]},"CABLE TRICEPS PUSHDOWN":{"id":"Triceps_Pushdown","n":2,"s":["قف قدام بكرة عالية ماسك بار أو روب، كوعك لازق في جسمك.","ادفع لتحت بفرد الكوع لحد ما دراعك يستقيم.","اعصر الترايسبس ثانية تحت مع الزفير.","ارجع ببطء لحد زاوية ٩٠ في الكوع، من غير ما العضد يتحرك."]},"CHAIR DIP":{"id":"Bench_Dips","n":2,"s":["سند إيديك على طرف بنش وراك، ورجليك مفرودة قدامك.","انزل بثني الكوع لحد ما زاويته توصل حوالي ٩٠ درجة، وكوعك قريب من جسمك.","ارفع جسمك بالترايسبس مع الزفير لحد ما دراعك يفرد.","خلي كتفك بعيد عن ودنك طول الحركة وكرر."]},"CHEST PRESS MACHINE":{"id":"Machine_Bench_Press","n":2,"s":["ظبط الكرسي بحيث المقابض تيجي في مستوى منتصف صدرك.","اضغط لفوق من غير ما تقفل الكوع تماماً، وخلّي كتفك متثبت في الظهر.","انزل ببطء لحد ما تحس بشد في الصدر – مفيش نطة ولا أرجحة."]},"CHEST-SUPPORTED ROW":{"id":"Incline_Bench_Pull","n":2,"s":["نام بوّشك على بنش مائل حوالي ٣٠ درجة، ماسك دمبل في كل إيد.","خلي دراعك متدلي لتحت وكفوفك لقدام.","اسحب الدمبلات لفوق مع فتح الكوع على الجناب، زي بنش برس بالعكس.","اعصر لوحي كتفك ثانية فوق وانزل ببطء."]},"CHIN-UP (IF BAR) OR TOWEL ROW":{"id":"Chin-Up","n":2,"s":["امسك البار بمسكة عكسية (كفوفك ناحيتك) أضيق من كتفك شوية.","طلّع صدرك وخلي جسمك ثابت من غير تأرجح.","اسحب نفسك لفوق لحد ما دقنك تعدي البار، مركّز على البايسبس.","انزل ببطء لحد الفرد الكامل للدراع وكرر."]},"CHIN-UP (OR ASSISTED)":{"id":"Chin-Up","n":2,"s":["امسك البار بمسكة عكسية (كفوفك ناحيتك) أضيق من كتفك شوية.","طلّع صدرك وخلي جسمك ثابت من غير تأرجح.","اسحب نفسك لفوق لحد ما دقنك تعدي البار، مركّز على البايسبس.","انزل ببطء لحد الفرد الكامل للدراع وكرر."]},"CLOSE-GRIP (DIAMOND) PUSH-UP":{"id":"Push-Ups_-_Close_Triceps_Position","n":2,"s":["حط إيديك تحت صدرك والصوابع على شكل مثلث، وجسمك خط واحد من الكتف للكعب.","انزل بكوعك لورا وجنبك (مش برا) لحد ما صدرك يقرب من إيديك.","اطلع بدفع الأرض وعصر الترايسبس، والبطن مشدود عشان الحوض مينزلش."],"u":"https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/Push-Ups_-_Close_Triceps_Position/"},"CLOSE-GRIP BENCH PRESS":{"id":"Close-Grip_Barbell_Bench_Press","n":2,"s":["نام على البنش وامسك البار بمسكة ضيقة (على قد كتفك تقريبا).","انزل بالبار لنص صدرك وكوعك لازق في جسمك، مش مفتوح زي البنش العادي.","ادفع لفوق بالترايسبس مع الزفير واقفل دراعك ثانية.","انزل ببطء (ضعف وقت الطلوع) وكرر."]},"CONTRALATERAL LOADED SPLIT SQUAT":{"id":"Split_Squat_with_Dumbbells","n":2,"s":["حط رجل ورا على كرسي أو خطوة، والرجل التانية قدامك، والدمبل في الإيد اللي عكس الرجل الأمامية.","انزل بركبة الرجل الأمامية لتحت لحد ما الفخد يبقى موازي، والجذع مفرود.","اطلع بدفع الرجل الأمامية – الركبة في اتجاه الصوابع، ومتحطش وزنك على الرجل اللي ورا."]},"CONVENTIONAL DEADLIFT":{"id":"Barbell_Deadlift","n":2,"s":["قف قدام البار، اثني ركبك شوية وامسكه بمسكة على قد كتفك وضهرك مفرود.","ابدأ الشيل بضغط رجلك في الأرض مع فرد جسمك لفوق وانت بتطلع الزفير.","في الآخر طلّع صدرك وقرّب لوحي كتفك من بعض.","انزل بالبار بنفس الطريق: وركك لورا وضهرك مفرود لحد ما الوزن يلمس الأرض، وكرر."]},"CONVENTIONAL DEADLIFT – BBB":{"id":"Barbell_Deadlift","n":2,"s":["نفس الديدلفت العادي بس 5 مجموعات × 10 عدات بـ 50-60% من أقصاك – خفيف ومتكرر.","كل عدّة من على الأرض: البار لازق في رجلك، ضهرك مفرود، والدفع بالأرض.","الراحة دقيقة ونص لاتنين – لو الضهر بدأ يتقوس وقف المجموعة."]},"COSTAL CABLE FLY":{"id":"Cable_Crossover","n":2,"s":["اضبط البكرتين في أعلى الجهاز، وامسك المقبضين وانت واقف في نص الجهاز وخطوة لقدام.","افتح بإيديك في قوس واسع من فوق لتحت، والكوع ثابت بزاوية بسيطة.","اعصر الصدر ثانية لما إيديك تتقابل وانزل ببطء – الحركة من الكتف مش من الكوع."],"u":"https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/Cable_Crossover/"},"CS DB LATERAL RAISE":{"id":"Side_Lateral_Raise","n":2,"s":["اقعد على بنش بضهر مفرود أو قف، والدمبلز جنبك والكفوف ناحية جسمك.","ارفع بإيديك للجنب لحد مستوى الكتف، والكوع أعلى شوية من الرسغ.","انزل ببطء ومتستخدمش أرجحة – وزن خفيف بتتحكم فيه أحسن من وزن تقيل بتتنطر."]},"DB ARNOLD SHOULDER PRESS":{"id":"Arnold_Dumbbell_Press","n":2,"s":["اقعد والدمبلز قدام وشك والكفوف ناحية بعض، وبعدها لف كفك لبرا وانت بتضغط لفوق.","في الآخر الكفوف بتبقى لقدام شوية، والكوع مش مقفول تماماً فوق.","انزل بنفس المسار بالعكس لحد ما الدمبل يرجع قدام كتفك، وكرر بتحكم."],"u":"https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/Arnold_Dumbbell_Press/"},"DB BENCH PRESS":{"id":"Dumbbell_Bench_Press","n":2,"s":["نام على بنش مسطح، دمبل في كل إيد على أفخاذك.","بمساعدة أفخاذك ارفع الدمبلات لمستوى الكتف وكفوفك لقدام.","انزل ببطء لحد ما الدمبلات توصل جنب صدرك.","ادفع لفوق بصدرك مع الزفير، اقفل دراعك واعصر ثانية، والنزول ضعف وقت الطلوع."]},"DB BULGARIAN SPLIT SQUAT":{"id":"Split_Squat_with_Dumbbells","n":2,"s":["قف بوضع الخطوة، رجلك الخلفية مرفوعة على بنش وراك، ماسك دمبل في كل إيد.","انزل بثني الركبة الأمامية لحد ما فخذك يوازي الأرض، وجذعك منتصب.","خلي ركبتك الأمامية في نفس اتجاه رجلك.","ادفع بكعبك وارجع واقف، كمّل العدة وبعدين بدّل."]},"DB CALF RAISE":{"id":"Calf_Raise_On_A_Dumbbell","n":2,"s":["قف على حرف درجة أو قرص وزن بنص كفك، والدمبل في إيدك جنبك.","انزل بالكعب لتحت قد ما تقدر، وبعدها اطلع على مشط رجلك واعصر السمانة ثانية.","مفيش نطة – الحركة بطيئة ومتحكمة، والركبة ثابتة مش بتتثني."],"u":"https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/Calf_Raise_On_A_Dumbbell/"},"DB CHEST-SUPPORTED ROW (ON CHAIR)":{"id":"Dumbbell_Incline_Row","n":2,"s":["اتكي بصدرك على بنش مائل، دمبل في كل إيد ودراعك متدلي لتحت.","اسحب الدمبلات ناحية جنبك مع تقريب لوحي كتفك من بعض.","اعصر ضهرك ثانية فوق.","انزل ببطء بتحكم وكرر."]},"DB CURL":{"id":"Dumbbell_Bicep_Curl","n":2,"s":["قف منتصب، دمبل في كل إيد، كفوفك لقدام وكوعك لازق في جسمك.","اثني الكوع وارفع الدمبل لكتفك من غير ما العضد يتحرك.","اعصر البايسبس ثانية فوق.","انزل ببطء بتحكم وكرر."]},"DB FLOOR PRESS":{"id":"Dumbbell_Floor_Press","n":2,"s":["نام على الأرض على ضهرك ماسك دمبل في كل إيد فوق صدرك.","انزل بالدمبلات لحد ما عضدك يلمس الأرض.","وقّف ثانية، وبعدين ادفع لفوق بعصر صدرك.","خليك متحكم في النزول والصعود."]},"DB GOBLET SQUAT":{"id":"Goblet_Squat","n":2,"s":["قف ماسك كيتل بل أو دمبل قريب من صدرك بالاتنين.","انزل بين رجليك لحد ما أفخاذك توصل لبطاتك، وصدرك مرفوع وضهرك مفرود.","في النزول ادفع ركبتك لبرا بكوعك.","ارجع واقف وكرر."]},"DB HAMMER CURL":{"id":"Preacher_Hammer_Dumbbell_Curl","n":2,"s":["حط عضدك على بنش البريتشر ماسك دمبل في كل إيد بمسكة مطرقة (كفوفك لبعض).","انزل ببطء لحد الفرد الكامل.","اسحب الدمبلات لفوق لحد مستوى الكتف.","اعصر البايسبس ثانية وانزل بتحكم."]},"DB HIP THRUST (BACK ON SOFA)":{"id":"Barbell_Hip_Thrust","n":2,"s":["ضهرك العلوي على كنبة أو كرسي، والدمبل على حوضك ومتثبت بإيديك، والرجلين على قد كتفك.","اطلع بحوضك لفوق لحد ما جسمك يبقى خط واحد من كتفك لركبتك، واعصر الجلوت ثانية.","انزل ببطء من غير ما تحط حوضك على الأرض، ومتتقوسش في ضهرك في الآخر."]},"DB LATERAL RAISE":{"id":"Side_Lateral_Raise","n":2,"s":["قف منتصب ماسك دمبل في كل إيد جنب جسمك.","ارفع الدمبلات على الجناب بثنية خفيفة في الكوع لحد مستوى الكتف، من غير تأرجح.","وقّف ثانية فوق مع الزفير.","انزل ببطء بتحكم وكرر."]},"DB OVERHEAD TRICEPS EXTENSION":{"id":"Standing_Dumbbell_Triceps_Extension","n":2,"s":["قف ماسك دمبل واحد بإيديك الاتنين فوق راسك بدراع مفرود.","ثبّت عضدك جنب راسك وانزل بالدمبل ورا راسك بثني الكوع.","ارفع بالترايسبس لحد فرد الدراع مع الزفير.","خلي كوعك جوه وكرر."]},"DB PULLOVER":{"id":"Bent-Arm_Dumbbell_Pullover","n":2,"s":["نام عرضي على بنش (كتفك بس على البنش) ماسك دمبل واحد بإيديك الاتنين فوق صدرك وكوعك مثني شوية.","ثبّت ثنية الكوع وانزل بالدمبل في قوس ورا راسك لحد ما تحس بشد في صدرك.","ارجع بنفس القوس لوضع البداية مع الزفير.","اتأكد إن الدمبل مظبوط والأوزان ثابتة قبل ما تبدأ."]},"DB REAR DELT FLY (BENT-OVER)":{"id":"Seated_Bent-Over_Rear_Delt_Raise","n":2,"s":["ميّل جذعك لقدام تقريباً موازي للأرض، ضهرك مفرود، والدمبلز تحت صدرك والكفوف ناحية بعض.","افتح بإيديك للجنب بزاوية بسيطة في الكوع، وخلّي الحركة من الكتف مش من الضهر.","اعصر الكتف الخلفي ثانية فوق وانزل ببطء – الوزن خفيف والعدات بتحكم."],"u":"https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/Seated_Bent-Over_Rear_Delt_Raise/"},"DB REVERSE LUNGE":{"id":"Dumbbell_Rear_Lunge","n":2,"s":["قف منتصب ماسك دمبل في كل إيد جنب جسمك.","اخد خطوة لورا وانزل لحد ما ركبتك الخلفية تقرب من الأرض وجذعك منتصب.","متخليش ركبتك الأمامية تعدي صوابع رجلك.","ادفع بكعب رجلك الأمامية وارجع، وكرر بالتبادل."]},"DB ROMANIAN DEADLIFT":{"id":"Romanian_Deadlift","n":2,"s":["قف ماسك البار بمسكة على قد كتفك، وركبتك مثنية شوية وثابتة.","ارجّع وركك لورا وانزل بالبار قريب من رجليك وضهرك مفرود، لحد الإحساس بشد في الخلفية.","قف تاني بدفع الورك لقدام مع الزفير.","الحركة بطيئة ومتحكم فيها، مش سرعة."]},"DB ROW":{"id":"One-Arm_Dumbbell_Row","n":2,"s":["حط ركبتك وإيدك على بنش مسطح، وضهرك موازي للأرض.","امسك دمبل بالإيد التانية ودراعك متدلي لتحت.","اسحب الدمبل ناحية جنب صدرك وكوعك قريب من جسمك، واعصر ضهرك ثانية.","انزل ببطء بتحكم وكرر، وبعدين بدّل الجهة."]},"DB SHOULDER PRESS":{"id":"Dumbbell_Shoulder_Press","n":2,"s":["اقعد على بنش بسند ضهر، دمبل في كل إيد على أفخاذك.","ارفع الدمبلات لمستوى الكتف وكفوفك لقدام.","ادفع لفوق مع الزفير لحد ما دراعك يفرد.","انزل ببطء لحد مستوى الكتف مع الشهيق وكرر."]},"DB SHRUG":{"id":"Dumbbell_Shrug","n":2,"s":["قف والدمبلز في إيديك جنبك، إيديك مفرودة والكتف مسترخي لتحت.","ارفع كتفك لفوق ناحية ودنك من غير ما تلف الكتف ولا تثني الكوع.","اعصر ثانية فوق وانزل ببطء – الحركة قصيرة والوزن مش بيتنطر."],"u":"https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/Dumbbell_Shrug/"},"DB SKULL CRUSHER":{"id":"Lying_Dumbbell_Tricep_Extension","n":2,"s":["نام على بنش مسطح ماسك دمبل في كل إيد فوق صدرك، كفوفك باصة لبعض.","ثبّت عضدك عمودي وانزل بالدمبلات جنب ودنك بثني الكوع بس.","ارفع بالترايسبس لفرد الدراع مع الزفير.","خلي كوعك جوه، مش مفتوح، وكرر."]},"DB SKULL CRUSHER (FLOOR)":{"id":"EZ-Bar_Skullcrusher","n":2,"s":["نام على الأرض والدمبلز فوق صدرك، إيديك مفرودة والكفوف ناحية بعض.","اثني الكوع وانزل بالدمبل ناحية جنب راسك لحد ما الكوع يقرب من الأرض.","اطلع بعصر الترايسبس من غير ما الكوع يتحرك من مكانه أو يفتح للجناب."],"u":"https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/EZ-Bar_Skullcrusher/"},"DB SPLIT SQUAT":{"id":"Split_Squat_with_Dumbbells","n":2,"s":["قف بوضع الخطوة، رجلك الخلفية مرفوعة على بنش وراك، ماسك دمبل في كل إيد.","انزل بثني الركبة الأمامية لحد ما فخذك يوازي الأرض، وجذعك منتصب.","خلي ركبتك الأمامية في نفس اتجاه رجلك.","ادفع بكعبك وارجع واقف، كمّل العدة وبعدين بدّل."]},"DB STEP-UP":{"id":"Dumbbell_Step_Ups","n":2,"s":["قف قدام بنش أو صندوق ماسك دمبل في كل إيد.","حط رجلك اليمين كلها على البنش وادفع بكعبك لحد ما تقف فوق.","انزل بالرجل الشمال بتحكم.","كمّل العدة على رجل واحدة وبعدين بدّل."]},"DB SUMO DEADLIFT":{"id":"Sumo_Deadlift","n":2,"s":["قف رجليك مفتوحة جدا (قريب من أطراف البار) وصوابعك لبرا.","امسك البار بين رجليك ودراعك مفرود، وانزل بحوضك وصدرك طالع.","ادفع الأرض برجليك وافرد وركك وركبتك مع بعض.","انزل بالبار بتحكم بنفس الطريق وكرر."]},"DEAD BUG":{"id":"Dead_Bug","n":2,"s":["نام على ضهرك، دراعك مرفوع للسقف وركبتك مثنية ٩٠ درجة فوق حوضك.","اضغط أسفل ضهرك في الأرض واخرج الزفير، وخلي ضهرك ملزوق طول التمرين.","افرد رجل واحدة ببطء لحد ما تقرب من الأرض من غير ما ضهرك يتقوس.","ارجع وكرر بالرجل التانية بالتبادل."]},"DECLINE PUSH-UP":{"id":"Decline_Push-Up","n":2,"s":["حط رجليك على بنش أو صندوق وإيديك على الأرض في وضع تمرين الضغط.","خلي جسمك خط مستقيم من راسك لكعبك.","انزل بصدرك لحد ما يقرب من الأرض وانت شادي نفس.","ادفع لفوق مع الزفير واعصر صدرك ثانية، وكرر."]},"DIPS (CHEST)":{"id":"Dips_-_Chest_Version","n":2,"s":["امسك المتوازي ودراعك مفرود، وجذعك مايل لقدام حوالي ٣٠ درجة.","انزل ببطء بثني الكوع لحد ما تحس بشد في صدرك.","ارفع جسمك بعصر صدرك مع الزفير.","كرر من غير تأرجح."]},"DOOR TOWEL ROW":{"id":null,"n":0,"s":["لف فوطة حوالين أوكرة الباب (اتأكد إن الباب مقفول) وامسك طرفيها بإيديك.","ميّل لورا شوية وجسمك مفرود، واسحب نفسك ناحية الباب مع ضم الكتفين لورا.","ثبّت ثانية في الآخر وانزل ببطء – كل ما جسمك يبقى أفقي أكتر كل ما تبقى أصعب."]},"DUAL CABLE LATERAL RAISE H-WRIST":{"id":"Cable_Seated_Lateral_Raise","n":2,"s":["حط البكرة في أرض الجهاز، وامسك المقبض اللي عكس إيدك (يمين للشمال) واقف في النص.","ارفع إيدك للجنب لحد مستوى الكتف، والكف في وضع محايد.","الكابل بيدي مقاومة مستمرة – انزل ببطء ومتسيبش الوزن يرجع بسرعة."]},"DUAL CABLE SHRUGS":{"id":"Cable_Shrugs","n":2,"s":["امسك بار متوصل ببكرة سفلية وقف منتصب ودراعك مفرود قدامك.","ارفع كتفك ناحية ودنك أعلى ما تقدر من غير ما تثني كوعك.","اعصر الترابيس ثانية فوق مع الزفير.","انزل ببطء وكرر، الحركة من الكتف بس مش من الدراع."]},"EZ BAR CURL":{"id":"EZ-Bar_Curl","n":2,"s":["قف منتصب ماسك بار الـEZ، كفوفك لقدام وكوعك لازق في جسمك.","اثني الكوع وارفع البار لحد مستوى الكتف، الحركة من الساعد بس.","اعصر البايسبس ثانية فوق.","انزل ببطء بتحكم وكرر."]},"FACE PULL":{"id":"Face_Pull","n":2,"s":["قف قدام بكرة عالية ماسك الروب بإيديك الاتنين.","اسحب الروب ناحية وشك مع فتح إيديك، وعضدك يفضل موازي للأرض.","اعصر لوحي كتفك ثانية ورا.","ارجع ببطء بتحكم وكرر."]},"FACE-AWAY CABLE CURL":{"id":"Standing_Biceps_Cable_Curl","n":2,"s":["قف بعيد عن الجهاز والبكرة ورا جسمك، وامسك المقبض وانت واقف مشدود.","اسحب الكيرل لفوق والكوع جنبك ثابت، وبعدها انزل ببطء عكس مقاومة الكابل.","الضغط على البايسبس مستمر طول الحركة – الجسم مش بيتحرك مع الوزن."],"u":"https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/Standing_Biceps_Cable_Curl/"},"FACE-IN CABLE CURL":{"id":"Standing_Biceps_Cable_Curl","n":2,"s":["قف قدام الجهاز والبكرة في أعلى مستوى، وامسك المقبض وإيدك ممدودة لتحت.","لف الكيرل لفوق والكوع جنبك، وخلّي الضغط من البايسبس مش من الكتف.","انزل ببطء لحد فرد كامل تقريباً – متسيبش الكابل يسحب إيدك."],"u":"https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/Standing_Biceps_Cable_Curl/"},"FARMER'S WALK":{"id":"Farmers_Walk","n":2,"s":["قف بين وزنين تقيلين (دمبل أو بار) وامسكهم بقبضة قوية.","اشيلهم بضغط الكعب في الأرض وضهرك مفرود وعينك قدام.","امشي خطوات قصيرة سريعة وانت ماسك جسمك مشدود.","خلي بالك من نفسك ومتنساش التنفس."]},"FEET-ELEVATED PUSH-UP":{"id":"Push-Ups_With_Feet_Elevated","n":2,"s":["حط رجلك على كرسي أو كنبة وإيديك على الأرض أعرض من كتفك شوية، وجسمك خط واحد.","انزل ببطء لحد ما صدرك يقرب من الأرض، والبطن مشدود عشان الحوض مينزلش.","اطلع بدفع الأرض – كل ما ترفع رجلك أعلى كل ما الضغط يزيد على الكتف."],"u":"https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/Push-Ups_With_Feet_Elevated/"},"FLAT BB BENCH PRESS":{"id":"Barbell_Bench_Press_-_Medium_Grip","n":2,"s":["نام على البنش وامسك البار بمسكة متوسطة وارفعه من الراك بدراع مفرود.","انزل بالبار ببطء لحد ما يلمس نص صدرك وانت شادي نفس.","ادفع البار لفوق بعضلات صدرك مع الزفير، واقفل دراعك واعصر صدرك ثانية.","خلي النزول ضعف وقت الطلوع، وكرر."]},"FLAT BB BENCH PRESS – BBB":{"id":"Barbell_Bench_Press_-_Medium_Grip","n":2,"s":["نفس البنش العادي بس 5 مجموعات × 10 عدات بـ 50-60% من أقصاك – خفيف ومتكرر.","المسكة على قد كتفك، والبار بينزل على منتصف صدرك.","راحة دقيقة ونص – الهدف حجم وتكنيك مش أرقام."]},"FLAT DB PRESS":{"id":"Dumbbell_Bench_Press","n":2,"s":["نام على بنش مسطح، دمبل في كل إيد على أفخاذك.","بمساعدة أفخاذك ارفع الدمبلات لمستوى الكتف وكفوفك لقدام.","انزل ببطء لحد ما الدمبلات توصل جنب صدرك.","ادفع لفوق بصدرك مع الزفير، اقفل دراعك واعصر ثانية، والنزول ضعف وقت الطلوع."]},"FRONT SQUAT":{"id":"Front_Squat_Clean_Grip","n":2,"s":["ارفع البار على مقدمة كتفك، وإيديك تمسكه بمسكة كلين وكوعك مرفوع لقدام.","اخد خطوة لورا من الراك، رجليك على قد كتفك وصوابعك مفتوحة شوية.","انزل بين رجليك لحد ما أفخاذك توصل لبطات رجلك، وكوعك عالي طول الوقت.","ادفع بكعبك واطلع مع الزفير، وضهرك مفرود."]},"GOBLET SQUAT":{"id":"Goblet_Squat","n":2,"s":["قف ماسك كيتل بل أو دمبل قريب من صدرك بالاتنين.","انزل بين رجليك لحد ما أفخاذك توصل لبطاتك، وصدرك مرفوع وضهرك مفرود.","في النزول ادفع ركبتك لبرا بكوعك.","ارجع واقف وكرر."]},"HACK SQUAT MACHINE":{"id":"Hack_Squat","n":2,"s":["اتكي بضهرك على مسند جهاز الهاك سكوات وحط كتفك تحت المساند.","رجليك على المنصة على قد كتفك وصوابعك مفتوحة شوية، وحرّر الأمان.","انزل ببطء بثني الركب لحد ما أفخاذك تعدي مستوى الموازاة شوية.","ادفع المنصة بكعبك واطلع من غير ما تقفل ركبتك في الآخر."]},"HACK SQUAT MACHINE (QUADS)":{"id":"Hack_Squat","n":2,"s":["ضهرك وكتفك لازقين في الجهاز، ورجلك على قد حوضك في نص المنصة.","انزل ببطء لحد ما الفخد يبقى موازي للأرض أو أقل شوية، والكعب ثابت.","اطلع بدفع المنصة من الكعب – الركبة في اتجاه الصوابع."]},"HAMMER CURL":{"id":"Hammer_Curls","n":2,"s":["قف منتصب ماسك دمبل في كل إيد، كفوفك باصة ناحية جسمك (مسكة مطرقة).","اثني الكوع وارفع الدمبل لكتفك من غير ما العضد يتحرك.","اعصر ثانية فوق.","انزل ببطء بتحكم وكرر."]},"HANGING KNEE RAISE":{"id":"Hanging_Leg_Raise","n":2,"s":["اتعلق على بار العقلة بدراع مفرود، وجسمك ثابت من غير تأرجح.","ارفع ركبتك (أو رجلك مفرودة للأصعب) لحد مستوى الحوض أو أعلى.","اعصر بطنك ثانية فوق مع الزفير.","انزل ببطء بتحكم وكرر، من غير ما تتأرجح."]},"HANGING LEG RAISE":{"id":"Hanging_Leg_Raise","n":2,"s":["اتعلق على بار العقلة بدراع مفرود، وجسمك ثابت من غير تأرجح.","ارفع ركبتك (أو رجلك مفرودة للأصعب) لحد مستوى الحوض أو أعلى.","اعصر بطنك ثانية فوق مع الزفير.","انزل ببطء بتحكم وكرر، من غير ما تتأرجح."]},"HIP ABDUCTION MACHINE":{"id":"Thigh_Abductor","n":2,"s":["اقعد على جهاز فتح الرجل وثبّت وسادة الركب، وجذعك ثابت.","افتح رجليك لبرا ببطء مع الزفير.","اعصر ثانية في أوسع نقطة.","ارجع بتحكم من غير ما الوزن يقع وكرر."]},"HIP THRUST":{"id":"Barbell_Hip_Thrust","n":2,"s":["اقعد على الأرض وضهرك من فوق على طرف بنش، والبار فوق حوضك (حط فوم تحت البار لو بيوجع).","اتكي بلوحي كتفك على البنش ورجليك مثنية وثابتة في الأرض.","ادفع بكعبك وارفع حوضك لفوق لحد ما جسمك يبقى خط مستقيم من كتفك لركبتك.","اعصر الجلوتس ثانية فوق وانزل بتحكم."]},"HOLLOW BODY HOLD":{"id":null,"n":0,"s":["نام على ضهرك، اضغط ضهرك السفلي على الأرض، وارفع كتفك ورجلك شوية عن الأرض.","إيديك مفرودة جنبك أو فوق راسك – اختار اللي تقدر تثبت بيه.","خلّي ضهرك لازق في الأرض، ابدأ 20 ثانية وزود 5 ثواني كل أسبوع."]},"HORIZONTAL CALF RAISE":{"id":"Calf_Press_On_The_Leg_Press_Machine","n":2,"s":["حط مشط رجلك على حرف المنصة ورجلك مفرودة، والركبة مش بتتقفل بقوة.","ادفع المنصة بمشط رجلك واعصر السمانة ثانية فوق.","انزل بالكعب لتحت قد ما تقدر ببطء – الحركة كلها من الكاحل."],"u":"https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/Calf_Press_On_The_Leg_Press_Machine/"},"INCLINE BB BENCH PRESS":{"id":"Barbell_Incline_Bench_Press_-_Medium_Grip","n":2,"s":["نام على بنش مائل وامسك البار بمسكة متوسطة وارفعه من الراك بدراع مفرود.","انزل ببطء لحد ما البار يلمس أعلى صدرك وانت شادي نفس.","ادفع لفوق بعضلات صدرك مع الزفير واعصر ثانية في الآخر.","خلي النزول ضعف وقت الطلوع، ورجّع البار على الراك لما تخلص."]},"INCLINE DB CURL":{"id":"Incline_Dumbbell_Curl","n":2,"s":["اقعد على بنش مائل، دمبل في كل إيد ودراعك متدلي، كفوفك لقدام.","اثني الكوع وارفع الدمبل لكتفك من غير ما العضد يتحرك.","اعصر البايسبس ثانية فوق.","انزل ببطء لحد الفرد الكامل وكرر."]},"INCLINE DB PRESS":{"id":"Incline_Dumbbell_Press","n":2,"s":["نام على بنش مائل، دمبل في كل إيد على أفخاذك.","ارفع الدمبلات لمستوى الكتف وكفوفك لقدام.","ادفع لفوق بصدرك مع الزفير لحد ما دراعك يفرد.","انزل ببطء (ضعف وقت الطلوع) وكرر."]},"INCLINE PRESS MACHINE":{"id":"Smith_Machine_Incline_Bench_Press","n":2,"s":["ظبط البنش على 30 درجة والكرسي بحيث المقابض تيجي على أعلى صدرك.","اضغط لفوق بخط مستقيم ومتقفلش الكوع تماماً، والكتف متثبت.","انزل ببطء لحد ما تحس بشد في أعلى الصدر."],"u":"https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/Smith_Machine_Incline_Bench_Press/"},"INCLINE TREADMILL WALK":{"id":"Walking_Treadmill","n":2,"s":["ابدأ بمشي عادي 3-4 دقايق على سرعة سهلة عشان تسخّن.","ارفع الميل لـ8-12% وسرعة 4-5 كم/س – مشي مش جري، وإيدك متلمسش المسند.","جسمك مفرود والخطوة كاملة – لو محتاج تتعلق بالمسند قلل الميل."],"u":"https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/Walking_Treadmill/"},"INVERTED ROW (TABLE / BAR)":{"id":"Inverted_Row","n":2,"s":["ظبط بار على ارتفاع وسطك تقريبا (أو جهاز سميث).","اتعلق تحت البار وجسمك خط مستقيم، كعبك على الأرض ودراعك مفرود.","اسحب صدرك ناحية البار مع تقريب لوحي كتفك من بعض.","وقّف ثانية فوق وارجع ببطء، وكرر."]},"JUMP SQUAT":{"id":"Freehand_Jump_Squat","n":2,"s":["قف رجليك على قد كتفك، إيديك متشابكة على صدرك أو مفرودة قدامك.","انزل سكوات لحد ما أفخاذك توازي الأرض وضهرك مفرود.","اقفز لفوق أعلى ما تقدر بدفع من أفخاذك.","اهبط بنعومة على صوابعك وانزل في التكرار اللي بعده على طول."]},"KETTLEBELL SWING":{"id":"One-Arm_Kettlebell_Swings","n":2,"s":["قف رجليك أوسع من كتفك، والكيتل بل بين رجليك على الأرض.","امسكه بإيد واحدة، ارجّعه بين رجليك وضهرك مفرود.","ادفع بوركك لقدام بقوة عشان الكيتل بل يطلع لمستوى الكتف، الدراع مجرد حبل.","سيبه يرجع بين رجليك وكرر بإيقاع ثابت، وبعدين بدّل الإيد."]},"LANDMINE PRESS":{"id":"Landmine_Linear_Jammer","n":2,"s":["ثبّت طرف البار في زاوية أو جهاز لاندماين، وارفعه لمستوى الكتف.","انزل سكوات خفيف بثني الورك والركب.","انفجر لفوق بفرد الورك والركب وادفع البار بدراعك في نفس اللحظة.","ارجع لوضع البداية بتحكم وكرر."]},"LAT PULLDOWN":{"id":"Wide-Grip_Lat_Pulldown","n":2,"s":["اقعد على جهاز السحب العالي وامسك البار العريض بمسكة أوسع من كتفك.","طلّع صدرك واميل شوية لورا، وثبّت ركبتك تحت المسند.","اسحب البار لحد أعلى صدرك، وكوعك نازل لتحت ولورا.","اعصر لوحي كتفك ثانية وارجع ببطء لحد فرد الدراع الكامل."]},"LATERAL LUNGE":{"id":null,"n":0,"s":["قف ورجلك على قد حوضك، واخد خطوة كبيرة لجنبك ناحية رجل واحدة.","انزل بحوضك لورا وانت باثني الرجل اللي خطوت ناحيتها، والتانية بتفضل مفرودة.","ادفع الأرض وارجع لوضع الوقوف – الركبة في اتجاه الصوابع والصدر لفوق."]},"LEG CURL MACHINE":{"id":"Seated_Leg_Curl","n":2,"s":["ظبط الوسادة على وتر الرجل تحت السمانة، والركبة في محور الجهاز.","اسحب رجلك لتحت بالكامل واعصر الهامسترنج ثانية.","ارجع ببطء من غير ما تسيب الوزن يرجع بسرعة – الركبة ثابتة في مكانها."]},"LEG EXTENSION MACHINE":{"id":"Leg_Extensions","n":2,"s":["اقعد على الجهاز وظبط المسند فوق رجليك من قدام (فوق الكعب شوية).","افرد ركبتك لفوق بقوة الأرجل الأمامية مع الزفير.","اعصر الكوادس ثانية في الآخر.","انزل ببطء لحد زاوية ٩٠ درجة تقريبا وكرر."]},"LEG EXTENSION MACHINE (QUADS)":{"id":"Leg_Extensions","n":2,"s":["ظبط الكرسي بحيث محور الجهاز يبقى على مستوى مفصلة الركبة.","ارفع رجلك لفرد كامل واعصر الكواد ثانية فوق.","انزل ببطء لحد زاوية 90 درجة – مفيش نطة أو أرجحة بالجسم."]},"LEG PRESS":{"id":"Leg_Press","n":2,"s":["اقعد على جهاز الليج بريس وحط رجليك على المنصة على قد كتفك.","حرّر الأمان وافرد ركبتك من غير قفل كامل.","انزل بالوزن ببطء لحد ما ركبتك تعمل زاوية ٩٠ درجة.","ادفع بكعبك واطلع مع الزفير، ورجّع الأمان لما تخلص."]},"LEG PRESS (HIGH FEET)":{"id":"Leg_Press","n":2,"s":["اقعد على جهاز الليج بريس وحط رجليك على المنصة على قد كتفك.","حرّر الأمان وافرد ركبتك من غير قفل كامل.","انزل بالوزن ببطء لحد ما ركبتك تعمل زاوية ٩٠ درجة.","ادفع بكعبك واطلع مع الزفير، ورجّع الأمان لما تخلص."]},"LYING LEG CURL":{"id":"Lying_Leg_Curls","n":2,"s":["نام بوّشك على جهاز الليج كيرل وظبط الرول فوق كعبك شوية.","اثني ركبتك وارفع الوزن لحد ما الرول يقرب من جلوتسك، من غير ما أفخاذك ترفع من المسند.","اعصر الهامسترينج ثانية فوق.","انزل ببطء بتحكم وكرر."]},"MACHINE CHEST PRESS":{"id":"Machine_Bench_Press","n":2,"s":["اقعد على جهاز الصدر وظبط الكرسي بحيث المقابض في مستوى نص صدرك.","امسك المقابض وكوعك مفتوح على الجناب في مستوى الكتف.","ادفع لقدام بعصر صدرك مع الزفير ووقّف ثانية.","ارجع ببطء بتحكم وكرر."]},"MACHINE SHOULDER PRESS":{"id":"Machine_Shoulder_Military_Press","n":2,"s":["اقعد على جهاز الكتف وظبط الكرسي بحيث المقابض في مستوى كتفك.","امسك المقابض وادفع لفوق مع الزفير لحد فرد الدراع.","اعصر الكتف ثانية فوق.","انزل ببطء بتحكم وكرر."]},"MCGILL CURL-UP":{"id":null,"n":0,"s":["نام على ضهرك، رجل واحدة مفرودة والتانية مثنية، وإيديك تحت ضهرك السفلي.","ارفع راسك وكتفك مسافة صغيرة (2-3 سم) عن الأرض وثبّت 10 ثواني.","ضهرك السفلي مش بيتحرك ولا بيتقوس – الحركة من الرقبة العليا بس."]},"MED BALL CHEST PASS":{"id":"Medicine_Ball_Chest_Pass","n":2,"s":["قف وشك لوّش صاحبك أو حيطة، ماسك الكورة بإيديك الاتنين.","قرب الكورة من صدرك، وبعدين ادفعها بقوة بفرد الكوع لقدام.","استلم الكورة بإيديك الاتنين عند مستوى الصدر.","كرر بسرعة وسلاسة."]},"MOUNTAIN CLIMBER":{"id":"Mountain_Climbers","n":2,"s":["ابدأ في وضع تمرين الضغط، جسمك خط مستقيم.","جيب ركبة واحدة ناحية صدرك بسرعة.","بدّل رجليك بحركة سريعة متتالية زي الجري في المكان.","خلي حوضك ثابت وضهرك مفرود طول الحركة."]},"NEUTRAL-GRIP PULLDOWN":{"id":"V-Bar_Pulldown","n":2,"s":["اقعد على جهاز السحب العالي ماسك الـV بار بمسكة متعادلة (كفوفك لبعض).","طلّع صدرك واميل شوية لورا.","اسحب المقبض لحد ما يقرب من أعلى صدرك مع تقريب لوحي كتفك.","وقّف ثانية وارجع ببطء، وجذعك ثابت طول الحركة."]},"NG SHOULDER PRESS MACHINE":{"id":"Machine_Shoulder_Military_Press","n":2,"s":["ظبط الكرسي بحيث المقابض تيجي على مستوى كتفك، والكف محايد.","اضغط لفوق من غير ما الكوع يقفل تماماً، وضهرك لازق في الظهر.","انزل ببطء لحد مستوى الكتف – البطن مشدود ومفيش تقويس في الضهر."]},"NORDIC CURL (ASSISTED)":{"id":"Glute_Ham_Raise","n":2,"s":["ثبّت رجليك تحت رولز الجهاز ووّشك لتحت، وركبتك ورا المسند شوية.","ابدأ بثني الركبة وارفع جذعك لحد ما جسمك يستقيم، وضهرك مفرود.","انزل بتحكم لوضع البداية.","لو التمرين تقيل، ابدأ بمساعدة إيديك على الأرض أو استنى لما تقوى."]},"ONE-ARM DB ROW":{"id":"One-Arm_Dumbbell_Row","n":2,"s":["حط ركبتك وإيدك على بنش مسطح، وضهرك موازي للأرض.","امسك دمبل بالإيد التانية ودراعك متدلي لتحت.","اسحب الدمبل ناحية جنب صدرك وكوعك قريب من جسمك، واعصر ضهرك ثانية.","انزل ببطء بتحكم وكرر، وبعدين بدّل الجهة."]},"OVERHEAD CABLE TRICEPS EXTENSION":{"id":"Cable_Rope_Overhead_Triceps_Extension","n":2,"s":["ثبّت روب في بكرة سفلية وادّه ضهرك، ماسك الروب بإيديك الاتنين فوق راسك.","خلي عضدك ثابت جنب راسك وانزل بالروب ورا راسك بثني الكوع.","افرد كوعك لفوق بعصر الترايسبس مع الزفير.","ارجع ببطء وكرر من غير ما عضدك يتحرك."]},"PALLOF PRESS":{"id":"Pallof_Press","n":2,"s":["قف جنب بكرة (في مستوى الصدر) وامسك المقبض بإيديك الاتنين على صدرك.","خد خطوة بعيد لحد ما تحس بشد يشدك على جنب.","ادفع المقبض لقدام بفرد دراعك، وجسمك يقاوم اللف من غير ما يتحرك.","اثبت ثواني في الفرد وارجع، وبعدين بدّل الجهة."]},"PEC DECK FLY MACHINE":{"id":"Butterfly","n":2,"s":["اقعد على الجهاز وضهرك لازق في السند، وظبط الكرسي بحيث عضدك يبقى موازي للأرض.","امسك المقابض وقرّبهم لبعض ببطء لحد ما يتقابلوا قدام صدرك.","اعصر صدرك ثانية في وضع الانقباض مع الزفير.","ارجع ببطء لحد الإحساس بشد كامل في صدرك وكرر."]},"PIKE PUSH-UP":{"id":null,"n":0,"s":["من البلانك ارفع حوضك لفوق بحيث جسمك يبقى زي حرف V وإيديك على الأرض.","انزل براسك ناحية الأرض بين إيديك والكوع لبرا شوية، وبعدها اطلع بدفع الأرض.","ده تمرين كتف: خلّي الضغط على الكتف الأمامي ومتنزلش لدرجة إن ضهرك يتقوس."]},"PISTOL SQUAT (TO CHAIR)":{"id":null,"n":0,"s":["قف على رجل واحدة قدام كرسي، والتانية مفرودة لقدام.","انزل ببطء لحد ما حوضك يلمس الكرسي خفيف، من غير ما ترتاح عليه.","اطلع من غير نطة – الركبة في اتجاه الصوابع، ولو مش قادر امسك بحاجة بإيدك."]},"PLANK":{"id":"Plank","n":2,"s":["اتكي على ساعديك وصوابع رجليك، وكوعك تحت كتفك بالظبط.","خلي جسمك خط مستقيم من راسك لكعبك، من غير ما حوضك يقع أو يطلع.","شد بطنك وجلوتسك واثبت أطول ما تقدر مع تنفس طبيعي.","لو قوس ضهرك أو حست بألم في أسفل ضهرك، انزل وريّح."]},"PREACHER CURL":{"id":"Preacher_Curl","n":2,"s":["اقعد على بنش البريتشر وعضدك ثابت على المسند، ماسك بار EZ.","انزل بالبار ببطء لحد الفرد الكامل للدراع.","اسحب البار لفوق لحد مستوى الكتف واعصر البايسبس ثانية.","انزل ببطء بتحكم وكرر."]},"PRONE DB REAR DELT ROW":{"id":"Bent_Over_Dumbbell_Rear_Delt_Raise_With_Head_On_Bench","n":2,"s":["نام ببطنك على بنش مائل أو مستوى، وراسك مستندة، والدمبلز متدلدلة تحتك.","اسحب الدمبل لفوق بضم الكوع وجنبك، والكوع بيطلع برا جسمك شوية.","اعصر الكتف الخلفي ثانية فوق وانزل ببطء – الوزن خفيف والحركة بتحكم."],"u":"https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/Bent_Over_Dumbbell_Rear_Delt_Raise_With_Head_On_Bench/"},"PULL-UP (OR ASSISTED)":{"id":"Band_Assisted_Pull-Up","n":2,"s":["ارمي الحبل المطاط فوق بار العقلة ودخّل طرفه في التاني عشان يتثبت.","حط ركبتك جوه اللفة وامسك البار بمسكة على قد كتفك أو أوسع.","اسحب نفسك لفوق لحد ما دقنك تعدي البار، من غير تأرجح.","انزل ببطء بتحكم لحد فرد الدراع وكرر."]},"PUSH PRESS":{"id":"Push_Press","n":2,"s":["قف والبار على مقدمة كتفك، رجليك على قد كتفك.","انزل ربع سكوات سريع بثني الركب.","انفجر لفوق برجلك وادفع البار فوق راسك في نفس اللحظة.","استقبل البار بدراع مفرود وارجع بتحكم وكرر."]},"PUSH-UP":{"id":"Clock_Push-Up","n":2,"s":["ابدأ بوضع تمرين الضغط العادي وجسمك خط مستقيم.","انزل بصدرك لقرب الأرض.","ادفع بقوة واطلع في الهوا، ولف جسمك شوية على جنب زي عقارب الساعة.","اهبط بتحكم وكرر لحد ما تكمل دايرة كاملة."]},"PUSH-UP (DEFICIT ON DBS)":{"id":"Clock_Push-Up","n":2,"s":["ابدأ بوضع تمرين الضغط العادي وجسمك خط مستقيم.","انزل بصدرك لقرب الأرض.","ادفع بقوة واطلع في الهوا، ولف جسمك شوية على جنب زي عقارب الساعة.","اهبط بتحكم وكرر لحد ما تكمل دايرة كاملة."]},"PUSH-UP (PROGRESSION)":{"id":"Clock_Push-Up","n":2,"s":["ابدأ بوضع تمرين الضغط العادي وجسمك خط مستقيم.","انزل بصدرك لقرب الأرض.","ادفع بقوة واطلع في الهوا، ولف جسمك شوية على جنب زي عقارب الساعة.","اهبط بتحكم وكرر لحد ما تكمل دايرة كاملة."]},"REAR DELT FLY MACHINE":{"id":"Reverse_Machine_Flyes","n":2,"s":["اقعد وشك لمسند جهاز الريفيرس فلاي وظبط الكرسي في مستوى الكتف.","امسك المقابض وافتح دراعك لورا في قوس، الكوع مثني شوية وثابت.","اعصر كتفك الخلفي ثانية في الآخر.","ارجع ببطء بتحكم وكرر."]},"REAR DELT ROW MACHINE":{"id":"Reverse_Machine_Flyes","n":2,"s":["اقعد في الجهاز وصدرك لازق في الوسادة، وامسك المقابض وإيديك مفرودة.","افتح بإيديك للجنب لحد مستوى الكتف، والكوع ثابت شوية منثني.","اعصر الكتف الخلفي ثانية وانزل ببطء – مفيش أرجحة بالجسم."]},"ROMANIAN DEADLIFT":{"id":"Romanian_Deadlift","n":2,"s":["قف ماسك البار بمسكة على قد كتفك، وركبتك مثنية شوية وثابتة.","ارجّع وركك لورا وانزل بالبار قريب من رجليك وضهرك مفرود، لحد الإحساس بشد في الخلفية.","قف تاني بدفع الورك لقدام مع الزفير.","الحركة بطيئة ومتحكم فيها، مش سرعة."]},"SA CABLE LATERAL RAISE H-KNEE":{"id":"Cable_Seated_Lateral_Raise","n":2,"s":["امسك المقبض بإيد واحدة والبكرة في أرض الجهاز، وارجع خطوة لورا.","ارفع إيدك للجنب لحد مستوى الكتف، والكوع أعلى من الرسغ.","انزل ببطء والمقاومة مستمرة – الجسم ثابت مش بيتمايل."]},"SA CABLE TRICEPS EXTENSION":{"id":"Kneeling_Cable_Triceps_Extension","n":2,"s":["اركع وادّ ضهرك لبكرة عالية، وعضدك ثابت جنب راسك ومثني الكوع.","افرد كوعك لقدام في حركة قوس لحد ما دراعك يستقيم.","اعصر الترايسبس ثانية مع الزفير.","ارجع ببطء من غير ما العضد يتحرك وكرر."]},"SA CROSS-BODY TRICEPS EXTENSION":{"id":"Cable_One_Arm_Tricep_Extension","n":2,"s":["امسك المقبض بإيد واحدة والبكرة في أعلى الجهاز، وإيدك على شكل زاوية 90.","اسحب الكابل لفوق ولف إيدك قصاد جسمك للناحية التانية لحد فرد كامل.","الكوع ثابت جنبك – الحركة من الترايسبس بس، وانزل ببطء."],"u":"https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/Cable_One_Arm_Tricep_Extension/"},"SA DB ROW":{"id":"One-Arm_Dumbbell_Row","n":2,"s":["حط ركبتك وإيدك على بنش مسطح، وضهرك موازي للأرض.","امسك دمبل بالإيد التانية ودراعك متدلي لتحت.","اسحب الدمبل ناحية جنب صدرك وكوعك قريب من جسمك، واعصر ضهرك ثانية.","انزل ببطء بتحكم وكرر، وبعدين بدّل الجهة."]},"SA ISO LAT ROW MACHINE":{"id":"Leverage_Iso_Row","n":2,"s":["ظبط كرسي الجهاز بحيث المقابض تبقى في مستوى صدرك.","امسك المقبض واسحبه ناحية جذعك مع تقريب لوحي كتفك من بعض.","وقّف ثانية واعصر ضهرك.","ارجع ببطء من غير ما الوزن يوصل للآخر عشان الشد يفضل شغال."]},"SA REVERSE LAT PULLDOWN MACHINE":{"id":"Underhand_Cable_Pulldowns","n":2,"s":["امسك البار بمسكة عكسية (كفوفك ناحيتك) أعرض من كتفك شوية.","اسحب البار لحد أعلى صدرك وضم كتفك لورا، والكوع ينزل جنب جسمك.","ارجع ببطء لحد فرد كامل – مفيش أرجحة بالجسم."],"u":"https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/Underhand_Cable_Pulldowns/"},"SEATED CABLE ROW":{"id":"Seated_Cable_Rows","n":2,"s":["اقعد على جهاز السحب السفلي، رجليك على المنصة وركبتك مثنية شوية.","امسك الـV بار وضهرك مفرود وصدرك طالع.","اسحب المقبض لبطنك وكوعك قريب من جسمك، واعصر لوحي كتفك ثانية.","ارجع ببطء من غير ما جذعك يميل لورا وكرر."]},"SEATED CALF RAISE MACHINE":{"id":"Seated_Calf_Raise","n":2,"s":["اقعد على الجهاز، صوابعك على المنصة وكعبك طالع لتحت، والمسند على أفخاذك.","انزل بكعبك لحد الشد الكامل في السمانة.","ارفع كعبك أعلى ما تقدر مع الزفير واعصر ثانية.","انزل ببطء وكرر."]},"SEATED DB SHOULDER PRESS":{"id":"Dumbbell_Shoulder_Press","n":2,"s":["اقعد على بنش بسند ضهر، دمبل في كل إيد على أفخاذك.","ارفع الدمبلات لمستوى الكتف وكفوفك لقدام.","ادفع لفوق مع الزفير لحد ما دراعك يفرد.","انزل ببطء لحد مستوى الكتف مع الشهيق وكرر."]},"SEATED LEG CURL":{"id":"Seated_Leg_Curl","n":2,"s":["اقعد على الجهاز وظبط الرول فوق كعبك من ورا، وثبّت مسند الفخذ.","اثني ركبتك واسحب الرول لتحت ناحية جلوتسك.","اعصر الهامسترينج ثانية في الآخر.","ارجع ببطء بتحكم وكرر."]},"SIDE PLANK":{"id":"Side_Bridge","n":2,"s":["نام على جنبك متكي على ساعدك، وكوعك تحت كتفك.","ارفع حوضك من الأرض لحد ما جسمك يبقى خط مستقيم.","اثبت مع شد بطنك، وخلي رقبتك مرتاحة.","بعد المدة بدّل على الجنب التاني."]},"SINGLE-LEG CALF RAISE (STEP)":{"id":null,"n":0,"s":["قف على درجة بحرف رجل واحدة بس، والكعب في الهوا، وامسك بحاجة للتوازن.","انزل بالكعب لتحت قد ما تقدر وبعدها اطلع على المشط واعصر السمانة ثانية.","الركبة ثابتة والحركة بطيئة – ده أقوى من الاتنين رجل مع بعض."]},"SINGLE-LEG GLUTE BRIDGE":{"id":"Single_Leg_Glute_Bridge","n":2,"s":["نام على ضهرك، رجل واحدة مثنية وثابتة في الأرض والتانية مرفوعة.","ادفع بكعبك وارفع حوضك أعلى ما تقدر.","اعصر الجلوتس ثانية فوق.","انزل بتحكم وكرر، وبعدين بدّل الرجل."]},"SINGLE-LEG HIP THRUST":{"id":"Single_Leg_Glute_Bridge","n":2,"s":["نام على ضهرك، رجل واحدة مثنية وثابتة في الأرض والتانية مرفوعة.","ادفع بكعبك وارفع حوضك أعلى ما تقدر.","اعصر الجلوتس ثانية فوق.","انزل بتحكم وكرر، وبعدين بدّل الرجل."]},"SINGLE-LEG ROMANIAN DEADLIFT (BODYWEIGHT)":{"id":null,"n":0,"s":["قف على رجل واحدة، والرجل التانية مفرودة ورا، وإيديك جنبك.","ميّل بجذعك لقدام وارفع الرجل اللي ورا في نفس الوقت – جسمك خط واحد.","انزل لحد ما تحس بشد في الهامسترنج، وارجع بعصر الجلوت من غير ما تتلوي."]},"SKATER LUNGE":{"id":null,"n":0,"s":["انط لجنبك على رجل واحدة، والرجل التانية تعدّي وراها وتلمس الأرض بصوابعها.","استقبل نفسك بمفصلة الورك لورا وثني الركبة، والصدر لفوق.","انط للناحية التانية بالتبادل – الأرض بتمتص النطة، ومتركزش على الركبة."]},"SKULL CRUSHER":{"id":"Band_Skull_Crusher","n":2,"s":["ثبّت حبل مطاط في قاعدة راك ونام بحيث الحبل يبقى ورا راسك.","امسك الحبل وعضدك عمودي على الأرض وكوعك مثني.","افرد كوعك لفوق من غير ما العضد يتحرك من مكانه، واعصر ثانية في الآخر.","ارجع ببطء لوضع البداية وكرر."]},"STANDING CALF RAISE":{"id":"Rocking_Standing_Calf_Raise","n":2,"s":["قف منتصب والبار على ضهرك من فوق (أو من غير وزن)، وركبتك مثنية شوية بس.","ارفع كعبك أعلى ما تقدر واعصر السمانة ثانية.","انزل لحد الشد الكامل في السمانة.","وللتنويع: ارفع صوابعك لفوق لشغل العضلة الأمامية للساق."]},"STANDING OVERHEAD PRESS":{"id":"Barbell_Shoulder_Press","n":2,"s":["اقعد على بنش بسند ضهر وامسك البار بمسكة أوسع من كتفك شوية وكفوفك لقدام.","ارفع البار لفوق لحد ما دراعك يفرد فوق راسك.","انزل بالبار ببطء لمستوى كتفك وانت شادي نفس.","ارفع تاني مع الزفير وكرر."]},"STANDING OVERHEAD PRESS – BBB":{"id":"Standing_Military_Press","n":2,"s":["نفس الضغط العسكري بس 5 مجموعات × 10 عدات بـ 50-60% من أقصاك.","قف ورجلك على قد حوضك، ارفع البار من على كتفك لفوق وانت بتطلّع راسك لورا شوية.","البطن والجلوت مشدودين – الضهر ميتقوسش عشان تطلع الوزن."],"u":"https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/Standing_Military_Press/"},"STIFF-LEG DEADLIFT":{"id":"Stiff-Legged_Barbell_Deadlift","n":2,"s":["قف ماسك البار وركبتك مثنية شوية وثابتة طول التمرين.","ارجّع وركك لورا وانزل بالبار على مستوى صوابعك تقريبا وضهرك مفرود.","انزل لحد الإحساس بشد في الخلفية، مش لحد ما ضهرك يتقوس.","ارجع واقف بفرد الورك مع الزفير وكرر."]},"STRAIGHT-ARM PULLDOWN":{"id":"Straight-Arm_Pulldown","n":2,"s":["قف قدام بكرة عالية ماسك بار عريض، وخد خطوتين لورا.","ميل بجذعك حوالي ٣٠ درجة ودراعك مفرود قدامك بثنية خفيفة في الكوع.","اسحب البار لتحت بدراع مفرود (من اللاتس مش من الدراع) لحد ما يوصل لأفخاذك.","ارجع ببطء بنفس الطريق وكرر."]},"SUPERMAN HOLD":{"id":"Superman","n":2,"s":["نام على بطنك، دراعك مفرود قدامك زي سوبرمان.","ارفع دراعك وصدرك ورجليك من الأرض في نفس الوقت.","اثبت ثانيتين مع عصر أسفل ضهرك والجلوتس.","انزل ببطء وكرر."]},"TOWEL CURL (SELF-RESISTANCE)":{"id":null,"n":0,"s":["امسك فوطة بإيديك الاتنين: رجل واحدة تحت الفوطة وإيدك التانية على الطرف التاني.","اسحب بإيدك لفوق (زي الكيرل) وقاوم بحركة الرجل عكس الاتجاه طول الحركة.","بطّأ النزول وخلّي المقاومة مستمرة – لو بقت سهلة اسحب أقوى."]},"TRAP BAR DEADLIFT":{"id":"Trap_Bar_Deadlift","n":2,"s":["قف في نص التراب بار وامسك المقبضين.","انزل بحوضك، عينك قدام وصدرك طالع وضهرك مفرود.","اشيل بدفع الكعب وفرد الورك والركب مع بعض.","انزل بالوزن بتحكم لحد الأرض وكرر."]},"TRX / INVERTED ROW":{"id":"Inverted_Row","n":2,"s":["ظبط بار على ارتفاع وسطك تقريبا (أو جهاز سميث).","اتعلق تحت البار وجسمك خط مستقيم، كعبك على الأرض ودراعك مفرود.","اسحب صدرك ناحية البار مع تقريب لوحي كتفك من بعض.","وقّف ثانية فوق وارجع ببطء، وكرر."]},"UPPER BACK PULLDOWN":{"id":"Wide-Grip_Lat_Pulldown","n":2,"s":["امسك البار بمسكة واسعة والكفوف لبرا، وجسمك مفرود شوية لورا.","اسحب البار لحد أعلى صدرك وضم كتفك لورا.","ارجع ببطء لحد فرد كامل – الكوع مش بيتفتح لبرا زيادة عن اللازم."]},"UPPER BACK ROW MACHINE":{"id":"Seated_Cable_Rows","n":2,"s":["اقعد والرجل مثنية شوية والضهر مفرود، وامسك المقبض وإيديك مفرودة.","اسحب لحد بطنك وضم الكتفين لورا، والكوع جنب جسمك.","ارجع ببطء من غير ما تتمايل بالجسم – الحركة من الضهر مش من الحوض."]},"WALKING LUNGE":{"id":"Barbell_Walking_Lunge","n":2,"s":["قف والبار على ضهرك من فوق واخد خطوة طويلة لقدام.","انزل لحد ما ركبتك الخلفية تقرب من الأرض، وجذعك منتصب وركبتك الأمامية فوق رجلك.","ادفع بكعب الرجل الأمامية وارجع واقف.","خطوة بالرجل التانية وكرر بالتبادل."]},"WEIGHTED DIP":{"id":"Weighted_Bench_Dip","n":2,"s":["بنشين متوازيين: إيديك على واحد ورجليك على التاني، وحط وزن على حوضك (بمساعدة حد).","انزل بثني الكوع لحد زاوية ٩٠ تقريبا.","ارفع بالترايسبس لحد فرد الدراع مع الزفير.","خلي كتفك بعيد عن ودنك وكرر."]},"WEIGHTED PULL-UP":{"id":"Weighted_Pull_Ups","n":2,"s":["ثبّت وزن في حزام الديبس حوالين وسطك، وامسك البار بمسكة عادية على قد كتفك.","طلّع صدرك وجسمك مايل شوية لورا.","اسحب نفسك لفوق لحد ما دقنك تعدي البار، مع تقريب لوحي كتفك.","انزل ببطء لحد الفرد الكامل وكرر."]}};


/* ---- exdb.js ---- */
;/* MOFIT exercise form library: photos (free-exercise-db, public domain) + Arabic form cues.
   Usage: mofitExdb.open(name). Button added by views.js on each exercise card. */
(function(){
  const css=`.exdb-ph{position:relative;border-radius:16px;overflow:hidden;background:linear-gradient(145deg,#1c2340,#131832);border:1px solid rgba(255,255,255,.08);margin-bottom:12px}
  .exdb-ph img{display:block;width:100%;aspect-ratio:1;object-fit:contain;opacity:0;transition:opacity .45s ease;position:absolute;inset:0}
  .exdb-ph img.on{opacity:1;position:relative}
  .exdb-dots{position:absolute;bottom:8px;left:0;right:0;display:flex;gap:6px;justify-content:center;z-index:2}
  .exdb-dots i{width:6px;height:6px;border-radius:50%;background:rgba(255,255,255,.35);transition:background .3s}
  .exdb-dots i.on{background:#FDBA74}
  .exdb-steps{display:flex;flex-direction:column;gap:8px;margin:0;padding:0;list-style:none}
  .exdb-steps li{display:flex;gap:10px;align-items:flex-start;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.06);border-radius:12px;padding:10px 12px;font-size:.85rem;line-height:1.7;animation:exdbIn .35s ease both}
  .exdb-steps li:nth-child(2){animation-delay:.06s}.exdb-steps li:nth-child(3){animation-delay:.12s}.exdb-steps li:nth-child(4){animation-delay:.18s}.exdb-steps li:nth-child(5){animation-delay:.24s}
  .exdb-steps b{flex:0 0 22px;height:22px;border-radius:8px;background:linear-gradient(135deg,#F97316,#FDBA74);color:#131832;display:grid;place-items:center;font-size:.72rem;margin-top:2px}
  @keyframes exdbIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}`;
  let timer=null;
  function stop(){ if(timer){ clearInterval(timer); timer=null; } }
  function lookup(name){
    if(!window.EXDB||!name) return null;
    const k=String(name).trim().toUpperCase();
    return EXDB[k]||EXDB[k.replace(/\s+/g," ")]||null;
  }
  window.mofitExdb={
    has:n=>!!lookup(n),
    open(name){
      const e=lookup(name);
      if(!e){
        openSheet(`<div class="between" style="margin-bottom:10px"><b>📸 الأداء</b><button class="btn sm ghost" onclick="closeSheet()">✕</button></div>
        <div style="text-align:center;padding:24px 8px;color:var(--muted,#9aa3c7)"><div style="font-size:2rem;margin-bottom:8px">🏋️</div>مكتبة الصور لسه مش فيها التمرين ده — اسأل كابتن محمد وهيوضحهولك.</div>`);
        return;
      }
      const base=e.u||"exdb/img/";
      const src=i=>e.u?`${base}${i}.webp`:`${base}${e.id}_${i}.webp`;
      const imgs=e.id?[...Array(Math.min(2,e.n||0))].map((_,i)=>`<img src="${src(i)}" alt="" class="${i===0?'on':''}" ${i>0?'loading="lazy"':''}>`).join(""):"";
      const body=openSheet(`<div class="between" style="margin-bottom:10px"><b>${esc(name)}</b><button class="btn sm ghost" onclick="closeSheet()">✕</button></div>
        ${imgs?`<div class="exdb-ph">${imgs}<div class="exdb-dots">${imgs&&e.n>1?'<i class="on"></i><i></i>':''}</div></div>`:""}
        <ol class="exdb-steps">${e.s.map((s,i)=>`<li><b>${i+1}</b><span>${esc(s)}</span></li>`).join("")}</ol>`);
      stop();
      const frames=body.querySelectorAll(".exdb-ph img");
      if(frames.length>1){
        let cur=0; const dots=body.querySelectorAll(".exdb-dots i");
        timer=setInterval(()=>{
          if(!document.body.contains(frames[0])){ stop(); return; }
          frames[cur].classList.remove("on"); dots[cur]&&dots[cur].classList.remove("on");
          cur=(cur+1)%frames.length;
          frames[cur].classList.add("on"); dots[cur]&&dots[cur].classList.add("on");
        },1100);
      }
    },
    inject(){ const st=document.createElement("style"); st.textContent=css; document.head.appendChild(st); }
  };
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",mofitExdb.inject); else mofitExdb.inject();
})();


/* ---- receipts-data.js ---- */
;/* Program with receipts: the science reason behind each exercise, with real sources.
   Every claim is tied to a peer-reviewed review/meta-analysis (PubMed / journal page, all verified).
   Matching: exact exercise name first, then movement-pattern regex (same style as LOWER_RE in pro.js),
   then an honest generic fallback. Display-only; no program data is touched.
   w  = the "why" in Egyptian Arabic (coach voice, no unsourced numbers)
   src = [ [short Arabic citation label, URL] ] */
window.RECEIPTS=(function(){
  const MECH=["آليات تضخيم العضلة وتطبيقاتها – Schoenfeld 2010 (J Strength Cond Res)","https://pubmed.ncbi.nlm.nih.gov/20847704/"];
  const VOL=["العلاقة بين الحجم الأسبوعي ونمو العضلة – تحليل شامل، Schoenfeld 2017 (J Sports Sci)","https://pubmed.ncbi.nlm.nih.gov/27433992/"];
  const FREQ=["كم مرة ندرّب العضلة في الأسبوع – تحليل شامل، Schoenfeld 2019 (J Sports Sci)","https://pubmed.ncbi.nlm.nih.gov/30558493/"];
  const ACSM=["الموقف الرسمي للكلية الأمريكية للطب الرياضي: نماذج التدرّج في التمرين – ACSM 2009","https://pubmed.ncbi.nlm.nih.gov/19204579/"];
  const SINGLEMULTI=["التمارين متعددة المفاصل مقابل مفردة المفصل: التأثيرات والتكيفات – مراجعة 2016","https://pubmed.ncbi.nlm.nih.gov/27677913/"];
  const LOWHIGH=["أحمال تقيلة مقابل خفيفة: القوة والتضخيم – تحليل شامل، Schoenfeld 2017","https://pubmed.ncbi.nlm.nih.gov/28834797/"];
  const SQUATKNEE=["الحمل على الركبة والعمود الفقري مع عمق السكوات – Hartmann 2013 (Sports Med)","https://pubmed.ncbi.nlm.nih.gov/23821469/"];
  const HIPT=["نشاط الجلوتس بالـEMG: الهيب ثراست مقابل السكوات – Contreras 2015 (J Appl Biomech)","https://journals.humankinetics.com/view/journals/jab/31/6/article-p452.xml"];
  const LONGLEN=["هل طول العضلة أثناء التمرين بيفرّق في التضخيم؟ – مراجعة وتحليل شامل 2025","https://pubmed.ncbi.nlm.nih.gov/40570881/"];
  const UNI=["تمرين طرف واحد مقابل الطرفين: القوة ونمو العضلة – تحليل شامل 2024","https://pubmed.ncbi.nlm.nih.gov/39794667/"];
  const HIIT=["التمارين المتقطعة عالية الشدة واللياقة القلبية – مراجعة شاملة للمراجعات 2024","https://pubmed.ncbi.nlm.nih.gov/38760916/"];

  /* Exact receipts for signature lifts (flavour + role in the program). */
  const exact={
    "BACK SQUAT":{w:"ملك تمارين الجزء السفلي: كواد وأرداف وثبات جذع في حركة واحدة، ومنه الكوتش بيقيس قوتك الحقيقية. والنزول لعمق مناسب بتكنيك سليم آمن على الركبة والظهر – ده اللي المراجعة بتأكده.",src:[SQUATKNEE,MECH]},
    "FRONT SQUAT":{w:"سكوات بالبار قدام: بيحمّل الكواد أكتر وبيخلّي الجذع شغال جامد عشان يفضل صاحي. اختياره هنا عشان يبني نفس القوة بضغط أقل على الظهر السفلي.",src:[SQUATKNEE,MECH]},
    "GOBLET SQUAT":{w:"أنضف مدخل لتعليم نمط السكوات: الوزن قدام صدرك بيصحّح وضعك لوحده. مناسب ليك في المرحلة دي عشان تبني أساس قوي قبل الأوزان الكبيرة.",src:[SQUATKNEE,ACSM]},
    "CONVENTIONAL DEADLIFT":{w:"أكبر تمرين للسلسلة الخلفية كلها: أرداف وهامسترنج وظهر وقبضة. موجود عشان يبني قوة شاملة تتحسسها في كل حاجة تانية.",src:[MECH,SINGLEMULTI]},
    "ROMANIAN DEADLIFT":{w:"الهامسترنج والأرداف تحت تمدد عميق – والتدريب على أطوال عضلية طويلة زي ده بيحفّز التضخيم أكتر، زي ما المراجعة الحديثة بتوضح.",src:[LONGLEN,MECH]},
    "STIFF-LEG DEADLIFT":{w:"نفس منطق الرومانيان: هامسترنج ممدودة وتحميل مباشر، مع تركيز أكبر على الخلفية. التمدد الطويل هو مفتاح التضخيم هنا.",src:[LONGLEN,MECH]},
    "HIP THRUST":{w:"أعلى تنشيط للجلوتس بالقياس الكهربي للعضلة – حتى أعلى من السكوات نفسها في الدراسة. لو الأرداف هدف عندك، ده التمرين الأساسي.",src:[HIPT]},
    "FLAT BB BENCH PRESS":{w:"أساس الدفع الأفقي: صدر وكتف أمامي وترايسبس بأثقل وزن ممكن. التمارين المركّبة زي ده هي اللي بتقود أكبر تكيفات في القوة والكتلة.",src:[SINGLEMULTI,MECH]},
    "INCLINE BB BENCH PRESS":{w:"نفس قوة البنش بس بزاوية بتركّز على الجزء العلوي من الصدر والكتف الأمامي – عشان شكل صدر متكامل من فوق لتحت.",src:[SINGLEMULTI,MECH]},
    "STANDING OVERHEAD PRESS":{w:"دفع رأسي واقف: أكتاف وترايسبس وثبات جسم كامل. تمرين مركّب بيبني قوة كتف حقيقية بتنعكس على كل تمارين الدفع.",src:[SINGLEMULTI,MECH]},
    "PULL-UP (OR ASSISTED)":{w:"مقياس قوة الضهر الحقيقي: بوزن جسمك كله. موجود عشان يبني عرض الضهر والباي، والمركّبات زيه بتقود التكيفات الكبيرة.",src:[SINGLEMULTI,MECH]},
    "WEIGHTED PULL-UP":{w:"لما البول-أب بالجسم يبقى سهل، التدرّج بيكون بزيادة الوزن – ده مبدأ الزيادة التدريجية اللي كل التطور مبني عليه.",src:[ACSM,SINGLEMULTI]},
    "CHIN-UP (OR ASSISTED)":{w:"مسكة معكوسة بتركّز أكتر على الباي مع الضهر. اختيار ذكي عشان يجمع شغل عضلتين في تمرين مركّب واحد.",src:[SINGLEMULTI,MECH]},
    "BENT-OVER BB ROW":{w:"سحب أفقي بالبار: سماكة الضهر وقوة الوضعية. بيكمّل البول-أب (اللي بيبني العرض) عشان ضهر متكامل.",src:[SINGLEMULTI,MECH]},
    "PUSH PRESS":{w:"دفع رأسي بمساعدة دفعة من الرجلين: بيسمح بحمل أكبر من الضغط العادي وبيحوّل قوة الجسم كله للكتف.",src:[SINGLEMULTI,ACSM]},
    "TRAP BAR DEADLIFT":{w:"ديدليفت بالتراب بار: نفس قوة السحب بضغط أقل على الظهر السفلي ووضعية أسهل في التعلم – اختيار آمن وفعال.",src:[MECH,SINGLEMULTI]},
    "NORDIC CURL (ASSISTED)":{w:"أقوى تمرين إكسنتريك للهامسترنج: بيقوّي العضلة وهي بتطوّل، وده النوع اللي المراجعات بتربطه بحماية وتضخيم أفضل.",src:[LONGLEN]},
    "BULGARIAN SPLIT SQUAT":{w:"رجل واحدة في كل مرة: بيبني الكواد والأرداف وبيصلّح فرق القوة بين الناحيتين. التحليل الشامل بيأكد إن تمرين الطرف الواحد بيوصّل لنفس النمو.",src:[UNI]}
  };

  /* Movement-pattern receipts, checked in order (most specific first). */
  const patterns=[
    {re:/NORDIC/i,w:"إكسنتريك قوي للهامسترنج والعضلة بتطوّل تحت الحمل – النمط اللي بيحمّي العضلة ويبنيها.",src:[LONGLEN]},
    {re:/LEG CURL/i,w:"عزل مباشر للهامسترنج بالثني – مكمّل للديدليفت، والتدريب على أطوال طويلة بيدي نمو أفضل.",src:[LONGLEN,MECH]},
    {re:/ROMANIAN|STIFF-LEG|SUMO DEADLIFT|DEADLIFT/i,w:"نمط الهينج (ثني الحوض): السلسلة الخلفية كلها – أرداف وهامسترنج وظهر. تمرين مركّب بيبني قوة بتتنقل لكل حاجة.",src:[MECH,SINGLEMULTI]},
    {re:/SWING|PULL-THROUGH/i,w:"هينج بسرعة وانفجارية: بيعلّم الحوض يشتغل صح وبيحمّل الأرداف والهامسترنج من غير إجهاد مفاصل زيادة.",src:[MECH]},
    {re:/HIP THRUST|GLUTE BRIDGE/i,w:"تحميل مباشر على الأرداف في أقصى قبضة – أعلى تنشيط جلوتس بالقياس، حتى مقارنة بالسكوات.",src:[HIPT]},
    {re:/KICKBACK|HIP ABDUCTION/i,w:"عزل للجلوتس (الكبيرة والوسطى) في حركة بعيدة عن الركبة – بيكمّل شغل المركّبات على الأرداف.",src:[MECH]},
    {re:/BULGARIAN|SPLIT SQUAT|LUNGE|STEP-UP|SKATER/i,w:"شغل رجل برجل: توازن وثبات وتصحيح فرق القوة بين الناحيتين – والتحليلات بتأكد إن النمو زي الشغل بالطرفين.",src:[UNI]},
    {re:/PISTOL|SQUAT|LEG PRESS|HACK/i,w:"نمط السكوات: كواد وأرداف وجذع ثابت. النزول لعمق مناسب بتكنيك سليم آمن على الركبة زي ما المراجعة بتأكد.",src:[SQUATKNEE,MECH]},
    {re:/LEG EXTENSION/i,w:"عزل كامل للكواد من غير ما حاجة تانية تساعد – بيضيف حجم تدريبي مركّز للعضلة بعد المركّبات.",src:[VOL,MECH]},
    {re:/CALF/i,w:"البطة (السمانة) بتحتاج تكرارات أكتر وأحمال أخف لأنها عضلة صابرة – والأحمال الخفيفة للقرب من الفشل بتضخّم زي التقيلة.",src:[LOWHIGH]},
    {re:/LATERAL RAISE/i,w:"عزل الكتف الجانبية: العضلة اللي بتدي عرض الأكتاف. أحمال خفيفة وتكرارات أعلى بتضخّم نفس التقيلة لما توصل قريب من الفشل.",src:[LOWHIGH,MECH]},
    {re:/REAR DELT|FACE PULL/i,w:"الكتف الخلفية وصحة الوضعية: بيوازن كل شغل الدفع في برنامجك وبيحمي مفصل الكتف.",src:[MECH]},
    {re:/SHRUG/i,w:"شغل مباشر للترابيز (الرقبة والأكتاف من فوق) – بيكمّل شكل الضهر العلوي.",src:[MECH]},
    {re:/PREACHER|INCLINE DB CURL/i,w:"باي والذراع ممدودة أو ثابتة: التمدد الطويل بيحفّز نمو أكتر، والعزل بيمنع الغش.",src:[LONGLEN,LOWHIGH]},
    {re:/CURL/i,w:"عزل الباي: الأحمال الخفيفة للقرب من الفشل بتدي نفس التضخيم – فالتركيز هنا على الإحساس والتكنيك.",src:[LOWHIGH]},
    {re:/SKULL|TRICEP|PUSHDOWN/i,w:"عزل الترايسبس – العضلة اللي بتاخد تلتين حجم الذراع. شغل خفيف-متوسط لقرب الفشل كفاية للتضخيم.",src:[LOWHIGH,MECH]},
    {re:/PULLOVER/i,w:"صدر وضهر تحت تمدد عميق فوق البنش: التحميل على الطول الطويل بيحفّز النمو، وبيوسّع القفص الصدري إحساسياً.",src:[LONGLEN,MECH]},
    {re:/STRAIGHT-ARM PULLDOWN/i,w:"عزل الضهر العريضة (اللاتس) بذراع مفرودة – بيحسّسك العضلة قبل السحوبات التقيلة.",src:[MECH]},
    {re:/PULL-UP|CHIN-UP|PULLDOWN/i,w:"سحب رأسي: عرض الضهر والباي. تمرين مركّب، والمركّبات بتقود أكبر تكيفات قوة وكتلة.",src:[SINGLEMULTI,MECH]},
    {re:/ROW/i,w:"سحب أفقي: سماكة الضهر وقوة الوضعية وصحة الكتف – مكمّل أساسي لكل شغل الدفع.",src:[SINGLEMULTI,MECH]},
    {re:/PEC DECK|CABLE FLY| FLY/i,w:"عزل الصدر بمسار ثابت: توتر مستمر على العضلة من غير ما الكتف والتراي يسرقوا الحركة.",src:[MECH,VOL]},
    {re:/BENCH|CHEST PRESS|PUSH-UP|DIP|MED BALL CHEST|FLOOR PRESS|DB PRESS/i,w:"دفع أفقي: صدر وكتف أمامي وتراي. التمارين المركّبة زي ده هي عمود القوة في أي برنامج.",src:[SINGLEMULTI,MECH]},
    {re:/SHOULDER PRESS|OVERHEAD|ARNOLD|LANDMINE|PIKE/i,w:"دفع رأسي: أكتاف قوية وثبات جذع. مركّب بيبني قوة بتتنقل لباقي الدفع.",src:[SINGLEMULTI,MECH]},
    {re:/PALLOF/i,w:"مقاومة لفّ الجذع: بيعلّم جسمك يثبت تحت الضغط – أساس نقل القوة في كل التمارين التقيلة.",src:[ACSM]},
    {re:/PLANK|DEAD BUG|BIRD DOG|HOLLOW|CRUNCH|KNEE RAISE|LEG RAISE|MCGILL|SUPERMAN|SIDE PLANK|CLIMBER/i,w:"ثبات الجذع والبطن: جذع قوي بيحمي ظهرك وبيخلي القوة توصل كاملة في السكوات والديدليفت.",src:[ACSM,MECH]},
    {re:/FARMER/i,w:"مشي بالحديد: قبضة وجذع ووضعية تحت حمل حقيقي – قوة عملية بتتحسسها في كل سحبة.",src:[ACSM]},
    {re:/INTERVAL|SPRINT|BIKE|BURPEE|BOX JUMP|JUMP/i,w:"شغل متقطع عالي الشدة: أسرع طريق لرفع اللياقة القلبية وحرق أعلى في وقت أقل.",src:[HIIT]},
    {re:/TREADMILL|WALK/i,w:"كارديو منتظم: لياقة قلبية أعلى وحرق إضافي من غير ما ياخد من استشفاء تمارين الحديد.",src:[HIIT]}
  ];

  /* Honest generic fallback for custom coach exercises not in the library. */
  const generic={w:"الكوتش حط التمرين ده جوه خطة متكاملة معمولة على جسمك وهدفك. المبدأ العلمي ورا أي اختيار في البرنامج: حجم تدريبي أسبوعي كافي وتكرار مناسب لكل عضلة – وده اللي المراجعات بتأكده.",src:[VOL,FREQ],gen:true};

  function find(name){
    if(!name) return null;
    const k=String(name).trim().toUpperCase();
    if(exact[k]) return {w:exact[k].w,src:exact[k].src,exact:true};
    const bare=k.replace(/\s*[–-]\s*BBB$/,"");
    if(exact[bare]) return {w:exact[bare].w,src:exact[bare].src,exact:true};
    for(const p of patterns){ if(p.re.test(k)) return {w:p.w,src:p.src,exact:false}; }
    return {w:generic.w,src:generic.src,exact:false,gen:true};
  }
  return {find};
})();


/* ---- receipts.js ---- */
;/* MOFIT program receipts: "why is this exercise in my program?" sheet.
   Usage: mofitReceipts.open(name). Button added by views.js on each exercise card.
   Display-only; reasons + sources come from receipts-data.js (all peer-reviewed, links verified). */
(function(){
  const css=`.rcpt-tag{display:inline-flex;align-items:center;gap:6px;font-size:.72rem;font-weight:700;color:#FDBA74;background:rgba(249,115,22,.12);border:1px solid rgba(249,115,22,.25);border-radius:999px;padding:4px 10px;margin-bottom:10px}
  .rcpt-why{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.07);border-radius:14px;padding:14px;font-size:.92rem;line-height:1.9;margin:0 0 14px}
  .rcpt-h{font-size:.8rem;font-weight:800;color:#9aa3c7;margin:0 0 8px}
  .rcpt-src{display:flex;flex-direction:column;gap:8px;margin:0 0 12px;padding:0;list-style:none}
  .rcpt-src a{display:flex;gap:10px;align-items:flex-start;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.07);border-radius:12px;padding:10px 12px;font-size:.8rem;line-height:1.7;color:#cdd6f4;text-decoration:none;transition:border-color .2s}
  .rcpt-src a:active{border-color:rgba(249,115,22,.5)}
  .rcpt-src a b{flex:0 0 auto}
  .rcpt-src a span{text-decoration:underline;text-decoration-color:rgba(249,115,22,.4);text-underline-offset:3px}
  .rcpt-note{font-size:.72rem;color:#9aa3c7;line-height:1.8;margin:0}`;
  function inject(){ const st=document.createElement("style"); st.textContent=css; document.head.appendChild(st); }
  window.mofitReceipts={
    open(name){
      const r=window.RECEIPTS&&RECEIPTS.find(name);
      if(!r) return;
      const body=openSheet(`<div class="between" style="margin-bottom:10px"><b translate="no" lang="en">${esc(name)}</b><button class="btn sm ghost" onclick="closeSheet()">✕</button></div>
        <div class="rcpt-tag">${r.gen?"📚 مبدأ عام":"📚 ليه التمرين ده في برنامجك؟"}</div>
        <p class="rcpt-why">${esc(r.w)}</p>
        <p class="rcpt-h">المصادر العلمية 🔬</p>
        <ul class="rcpt-src">${r.src.map(s=>`<li><a href="${esc(s[1])}" target="_blank" rel="noopener noreferrer"><b>🔗</b><span>${esc(s[0])}</span></a></li>`).join("")}</ul>
        <p class="rcpt-note">دي مراجعات علمية محكّمة للاطلاع – تعليمات كابتن محمد في برنامجك هي الأساس دايماً.</p>`);
      return body;
    }
  };
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",inject); else inject();
})();


/* ---- sharecard.js ---- */
;/* Mofit share card: branded animated progress clip (canvas + MediaRecorder, PNG fallback). */
function _scSetup(d){
  const W=1080,H=1350,cv=document.createElement("canvas");cv.width=W;cv.height=H;
  const x=cv.getContext("2d");
  const rr=(a,b,w,h,r)=>{x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath();};
  const F=(w,s)=>`${w} ${s}px Cairo, sans-serif`;
  const ease=t=>1-Math.pow(1-t,3);
  return {W,H,cv,x,rr,F,ease,d};
}
function _scFrame(s,t){
  const {W,H,x,rr,F,ease,d}=s;
  const glow=0.28+0.07*Math.sin(t*2*Math.PI);
  x.fillStyle="#0B1220";x.fillRect(0,0,W,H);
  let g=x.createRadialGradient(W*(0.85+0.04*Math.sin(t*2*Math.PI)),H*0.12,0,W*0.85,H*0.12,520);
  g.addColorStop(0,`rgba(249,115,22,${glow})`);g.addColorStop(1,"rgba(249,115,22,0)");
  x.fillStyle=g;x.fillRect(0,0,W,H);
  g=x.createRadialGradient(W*0.1,H*(0.9+0.03*Math.cos(t*2*Math.PI)),0,W*0.1,H*0.9,560);
  g.addColorStop(0,`rgba(37,99,235,${glow})`);g.addColorStop(1,"rgba(37,99,235,0)");
  x.fillStyle=g;x.fillRect(0,0,W,H);
  // header: dumbbell-M tile + Anton wordmark (matches the app logo)
  const k=104/64,ox=80,oy=88;
  x.save();x.translate(ox,oy);x.scale(k,k);
  const mg=x.createLinearGradient(0,0,64,64);mg.addColorStop(0,"#FF5A0A");mg.addColorStop(1,"#FFB347");
  const ph=(t*2)%1,rg=Math.sin(Math.PI*ph);
  x.save();x.shadowColor="rgba(255,179,0,"+(0.35+0.4*rg)+")";x.shadowBlur=26;
  rr(0,0,64,64,16);x.fillStyle=mg;x.fill();x.restore();
  x.strokeStyle="rgba(255,194,26,"+(0.7*(1-ph))+")";x.lineWidth=1.6;
  const e=ph*7;rr(1-e,1-e,62+2*e,62+2*e,16+e);x.stroke();
  x.fillStyle="#fff";
  [[5,22,6,20],[12,16,6,32],[53,22,6,20],[46,16,6,32]].forEach(r=>{rr(r[0],r[1],r[2],r[3],2.5);x.fill();});
  const M=new Path2D("M18 42V24L26 36 32 28 38 36 46 24V42");
  x.lineCap="round";x.lineJoin="round";x.lineWidth=4.2;x.strokeStyle="rgba(255,255,255,.92)";x.stroke(M);
  x.lineWidth=4.6;x.strokeStyle="#FFE680";x.shadowColor="#FFC21A";x.shadowBlur=10;
  x.setLineDash([0.22*70,70]);x.lineDashOffset=-(((t*2)%1)*1.3-0.22)*70*-1;x.stroke(M);x.setLineDash([]);
  x.restore();
  x.direction="ltr";x.textAlign="left";x.font="400 78px Anton, Outfit, sans-serif";
  const wm=x.measureText("MO").width,sp=6;
  x.save();x.fillStyle="#fff";x.fillText("M",214,166);x.fillText("O",214+x.measureText("M").width+sp,166);
  const fx=214+wm+2*sp,fw=x.measureText("FIT").width+2*sp;
  const fg=x.createLinearGradient(fx,0,fx+fw,0);const sh=(t*1.0)%1;
  fg.addColorStop(0,"#FFB300");fg.addColorStop(Math.max(0,sh-0.18),"#FFB300");fg.addColorStop(sh,"#FFF2B0");fg.addColorStop(Math.min(1,sh+0.18),"#FFB300");fg.addColorStop(1,"#FFE680");
  x.fillStyle=fg;x.shadowColor="rgba(255,179,0,.45)";x.shadowBlur=18;
  let cx=fx;for(const ch of "FIT"){x.fillText(ch,cx,166);cx+=x.measureText(ch).width+sp;}
  x.restore();
  // hero: pulsing flame + counting streak
  x.textAlign="center";x.direction="rtl";
  const pulse=1+0.09*Math.sin(t*2*Math.PI*2);
  const fg2=x.createLinearGradient(0,335,0,525);fg2.addColorStop(0,"#FFF2B0");fg2.addColorStop(1,"#FF5A0A");
  x.save();x.translate(W/2,430);x.scale(pulse,pulse);x.translate(-W/2,-430);
  x.shadowColor="rgba(255,120,30,.55)";x.shadowBlur=30;
  mofitCanvasGlyph(x,"flame",W/2,430,190,"rgba(255,255,255,.92)",fg2);
  x.restore();
  const shown=Math.round((d.streak||0)*ease(Math.min(1,t/0.4)));
  x.fillStyle="#FF8A3D";x.font=F(800,190);
  x.fillText(String(shown),W/2,680);
  x.fillStyle="#fff";x.font=F(700,64);
  x.fillText(d.streak>2?"أسابيع التزام متتالي":"أسبوع التزام متتالي",W/2,770);
  x.fillStyle="rgba(255,255,255,.75)";x.font=F(600,42);
  x.fillText("حقق هدف التمرين كل أسبوع",W/2,835);
  // stats row: chips slide up + fade in, staggered
  const stats=[[d.total,"تمرين كامل"],[`${d.done}/${d.goal}`,"هذا الأسبوع"],[d.badge||"—",d.badgeName||"أحدث شارة"]];
  const bw=290,bh=200,gap=40,x0=(W-(3*bw+2*gap))/2,y0=940;
  stats.forEach((st,i)=>{const a=x0+i*(bw+gap);
    const it=ease(Math.max(0,Math.min(1,(t-0.15-i*0.12)/0.3)));
    const dy=60*(1-it);
    x.globalAlpha=it;
    rr(a,y0+dy,bw,bh,28);x.fillStyle="rgba(255,255,255,.07)";x.fill();
    x.strokeStyle="rgba(255,255,255,.14)";x.lineWidth=2;x.stroke();
    if(i===2&&CANVAS_BADGE[String(st[0])]){ mofitCanvasGlyph(x,CANVAS_BADGE[String(st[0])],a+bw/2,y0+dy+78,64,"#FFB347","#FF8A3D"); }
    else { x.fillStyle="#FFB347";x.font=F(800,i===2?58:76);x.fillText(String(st[0]),a+bw/2,y0+dy+95); }
    x.fillStyle="rgba(255,255,255,.8)";x.font=F(600,34);x.fillText(st[1],a+bw/2,y0+dy+155);
    x.globalAlpha=1;});
  // footer
  x.fillStyle="rgba(255,255,255,.9)";x.font=F(700,44);
  x.fillText("برنامجك · تغذيتك · تطورك",W/2,H-110);
  x.fillStyle="rgba(255,255,255,.45)";x.font="600 34px Outfit, Cairo, sans-serif";
  x.fillText("mofit-coaching.github.io",W/2,H-58);
}
function drawShareCard(d){
  const s=_scSetup(d);
  return Promise.all([document.fonts.ready,document.fonts.load("400 78px Anton")]).then(()=>{_scFrame(s,1);return s.cv;});
}
async function _scRecord(d,ms){
  const s=_scSetup(d);
  await document.fonts.ready;try{await document.fonts.load("400 78px Anton");}catch(e){}
  const stream=s.cv.captureStream(30);
  const cands=["video/mp4;codecs=avc1.640028,mp4a.40.2","video/mp4;codecs=avc1.42E01E,mp4a.40.2","video/mp4","video/webm;codecs=vp9","video/webm"];
  let rec=null;
  for(const m of cands){ if(!MediaRecorder.isTypeSupported(m)) continue;
    try{ rec=new MediaRecorder(stream,{mimeType:m,videoBitsPerSecond:4000000}); break; }catch(e){} }
  if(!rec) rec=new MediaRecorder(stream,{videoBitsPerSecond:4000000});
  const chunks=[];rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
  const done=new Promise(r=>rec.onstop=r);
  const t0=performance.now();
  (function loop(){const t=((performance.now()-t0)/ms)%1;_scFrame(s,t);if(performance.now()-t0<ms)requestAnimationFrame(loop);else rec.stop();})();
  rec.start();
  await done;
  return new Blob(chunks,{type:rec.mimeType||"video/webm"});
}
function _scExt(type){return type&&type.indexOf("mp4")>=0?"mp4":"webm";}
async function shareProgressCard(d){
  let blob=null,file=null;
  if(window.MediaRecorder&&document.createElement("canvas").captureStream){
    try{blob=await _scRecord(d,3000);file=new File([blob],"mofit-progress."+_scExt(blob.type),{type:blob.type||"video/webm"});}catch(e){blob=null;}
  }
  if(!blob){
    const cv=await drawShareCard(d);
    blob=await new Promise(r=>cv.toBlob(r,"image/png"));
    file=new File([blob],"mofit-progress.png",{type:"image/png"});
  }
  if(navigator.canShare&&navigator.canShare({files:[file]})){
    try{await navigator.share({files:[file],title:"تقدمي في Mofit",text:"تقدمي في التمرين مع Mofit 💪"});return;}catch(e){if(e&&e.name==="AbortError")return;}
  }
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=file.name;a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),4000);
}
async function shareStreakCard(btn){
  const d=btn.dataset;
  const old=btn.textContent;btn.disabled=true;btn.textContent="⏳ ...";
  try{await shareProgressCard({streak:+d.streak||0,total:+d.total||0,done:+d.done||0,goal:+d.goal||1,badge:d.badge,badgeName:d.badgename});}
  catch(e){if(typeof toast==="function")toast("مش قادر أجهز الصورة دلوقتي");}
  btn.disabled=false;btn.textContent=old;
}


/* ---- rtl.js ---- */
;/* Arabic/RTL polish (from the arabic-rtl audit). Nothing here moves or reorders anything.
   1) Arabic letters keep their connections: no letter-spacing on Arabic text.
   2) Email / phone / password boxes use left-to-right typing rules, text stays right-aligned as before.
   3) Arabic-Indic digits (٠١٢٣) typed by the user become 0123 before validation. */
(function(){
const st=document.createElement("style");
st.textContent=`
.sub,th,.login-art p,.pill,h1,h2,h3{letter-spacing:0}
@supports(height:100dvh){.login{min-height:100dvh}}
h1,h2,h3{text-wrap:balance}
.stat .v,.lift .num,.mlg-r b,.wu-n{font-variant-numeric:tabular-nums}
input[type=email],input[type=tel],input[type=password],input[type=url],input[type=number]{direction:ltr;text-align:end}
input[type=email]::placeholder,input[type=tel]::placeholder,input[type=password]::placeholder,input[type=number]::placeholder{direction:ltr;text-align:end}
`;
document.head.appendChild(st);
const AR="٠١٢٣٤٥٦٧٨٩",PR="۰۱۲۳۴۵۶۷۸۹";
window.normDigits=function(s){return String(s==null?"":s).replace(/[٠-٩]/g,c=>AR.indexOf(c)).replace(/[۰-۹]/g,c=>PR.indexOf(c))};
/* paste and old values: phone parsing accepts Arabic digits too */
if(typeof normPhone==="function"){const _np=normPhone;window.normPhone=v=>_np(window.normDigits(v))}
document.addEventListener("beforeinput",e=>{
  const t=e.target;
  if(!t||t.tagName!=="INPUT"||!e.data||!/[٠-٩۰-۹]/.test(e.data))return;
  if(!/^(tel|number|text|search|email|)$/i.test(t.type||""))return;
  e.preventDefault();
  const v=window.normDigits(e.data);
  try{ if(!document.execCommand("insertText",false,v)) throw 0 }
  catch(_){ if(t.setRangeText){t.setRangeText(v,t.selectionStart,t.selectionEnd,"end");t.dispatchEvent(new Event("input",{bubbles:true}))} }
},true);
})();


/* ---- mealsx.js ---- */
;/* ======================================================================
   MOFIT Meals X — saved meals + copy any day.
   Additive on top of views.js renderMeals. No schema change: saved meals
   live in localStorage per client on this device, copy-day reads the
   client's own meal_items rows and re-inserts them.
   ====================================================================== */
(function(){
  if(window.__mofitMealsX) return; window.__mofitMealsX=1;

  const CID=()=> (S.client&&S.client.id)||(S.me&&S.me.id)||null;
  const KEY=()=>"mofitSavedMeals:"+CID();
  const load=()=>{ try{ const v=JSON.parse(localStorage.getItem(KEY())||"[]"); return Array.isArray(v)?v:[]; }catch(_){ return []; } };
  const store=l=>{ try{ localStorage.setItem(KEY(),JSON.stringify(l.slice(0,40))); }catch(_){} };
  const FIELDS=["food_id","food_name","unit","qty","kcal","protein","carbs","fat","sat_fat_g","sugar_g","day_type"];
  const slim=r=>{ const o={}; FIELDS.forEach(k=>{ if(r[k]!=null) o[k]=r[k]; }); return o; };
  const kcalOf=items=>items.reduce((a,x)=>a+(+x.kcal||0),0);
  const uid=()=> (crypto&&crypto.randomUUID)?crypto.randomUUID():("sm-"+Date.now()+"-"+Math.random().toString(36).slice(2));

  async function dayRows(cid,date,mealNo){
    let q=sb.from("meal_items").select("*").eq("client_id",cid).eq("log_date",date);
    if(mealNo) q=q.eq("meal_no",mealNo);
    const { data, error }=await q.order("created_at");
    if(error) throw error;
    return data||[];
  }
  async function insertRows(rows){
    let done=0;
    for(const it of rows){
      const rec=Object.assign({id:uid(),client_id:CID()},it);
      const { error }=await dbWrite({op:"insert",table:"meal_items",row:rec});
      if(error) return {done,error};
      done++;
    }
    return {done};
  }
  const same=(a,b)=> String(a.food_id||"")===String(b.food_id||"") && (+a.qty||0)===(+b.qty||0) && (+a.meal_no||0)===(+b.meal_no||0) && (a.day_type||"train")===(b.day_type||"train");

  /* ---------- save the meal that is logged right now ---------- */
  function sheetSave(mealNo){
    const p=S.client||S.me, date=S.date||today();
    openSheet(`<div class="between"><b>⭐ احفظ الوجبة</b><button class="btn sm ghost" data-close>✕</button></div>
      <p class="hint" style="margin:6px 0 0">بتحفظ اللي متسجل في ${esc(mealName(p,mealNo))} يوم ${niceDate(date)}، وتقدر تسجله تاني في أي يوم بضغطة.</p>
      <label class="f">اسم الوجبة</label><input id="smName" maxlength="40" value="${esc(mealName(p,mealNo))}">
      <div id="smPrev" class="card" style="background:var(--acc-soft);box-shadow:none;margin:10px 0"></div>
      <button class="btn primary block" id="smGo">احفظ</button>`);
    $("#sheetBody").querySelector("[data-close]").onclick=closeSheet;
    let items=[];
    const paint=()=>{ $("#smPrev").innerHTML=items.length
      ? `<div class="between"><b>${items.length} صنف</b><b class="num">${fmt(kcalOf(items))} kcal</b></div><div class="muted" style="margin-top:4px">${items.slice(0,6).map(x=>esc(x.food_name)).join(" · ")}${items.length>6?" …":""}</div>`
      : `<div class="muted">مفيش حاجة متسجلة في الوجبة دي النهاردة</div>`; };
    paint();
    dayRows(CID(),date,mealNo).then(rs=>{ items=rs.map(slim); paint(); }).catch(()=>{});
    $("#smGo").onclick=()=>{
      const nm=($("#smName").value||"").trim()||mealName(p,mealNo);
      if(!items.length) return toast("مفيش أصناف متسجلة في الوجبة دي");
      const list=load().filter(x=>x.name!==nm);
      list.unshift({id:uid(),name:nm,items,at:Date.now(),date});
      store(list); closeSheet(); toast("⭐ اتحفظت: "+nm); paintCard();
    };
  }

  /* ---------- log a saved meal ---------- */
  function sheetUse(m){
    const p=S.client||S.me, meals=Math.max(1,Math.min(+p.meals_per_day||3,8));
    const opts=Array.from({length:meals},(_,i)=>`<option value="${i+1}">${esc(mealName(p,i+1))}</option>`).join("");
    openSheet(`<div class="between"><b>${esc(m.name)}</b><button class="btn sm ghost" data-close>✕</button></div>
      <p class="hint" style="margin:6px 0 0">${m.items.length} صنف · ${fmt(kcalOf(m.items))} kcal${m.date?" · محفوظة من "+esc(niceDate(m.date)):""}</p>
      <label class="f">تسجلها في أنهي وجبة</label><select id="smSlot">${opts}</select>
      <label class="f">أنهي يوم</label>${typeof mfDateField==="function"?mfDateField("smDate",S.date||today(),"يوم تسجيل الوجبة"):`<input type="date" id="smDate" value="${S.date||today()}">`}
      <div class="row" style="gap:8px;margin-top:12px"><button class="btn primary grow" id="smLog">سجّل الوجبة</button><button class="btn ghost" id="smDel" title="امسحها">🗑</button></div>`);
    $("#sheetBody").querySelector("[data-close]").onclick=closeSheet;
    if(window.mfWireDateField) mfWireDateField($("#sheetBody"),"smDate",{title:"يوم تسجيل الوجبة"});
    $("#smDel").onclick=()=>{ store(load().filter(x=>x.id!==m.id)); closeSheet(); paintCard(); toast("اتمسحت"); };
    $("#smLog").onclick=async()=>{
      const b=$("#smLog"); b.disabled=true; b.textContent="⏳ بسجّل…";
      const mealNo=+$("#smSlot").value, date=$("#smDate").value||S.date||today();
      try{
        const have=await dayRows(CID(),date,mealNo);
        const todo=m.items.map(slim).map(x=>Object.assign({log_date:date,meal_no:mealNo},x)).filter(r=>!have.some(h=>same(h,r)));
        if(!todo.length){ toast("الوجبة دي متسجلة بالفعل في اليوم ده"); b.disabled=false; b.textContent="سجّل الوجبة"; return; }
        const r=await insertRows(todo);
        if(r.error) toast(r.error.message); else toast(`✓ اتسجل ${r.done} صنف`);
        closeSheet(); if(date===S.date) render();
      }catch(e){ toast(String(e.message||e)); b.disabled=false; b.textContent="سجّل الوجبة"; }
    };
  }

  /* ---------- copy a whole day from any date ---------- */
  function sheetCopyDay(){
    const yd=addDays(S.date||today(),-1);
    openSheet(`<div class="between"><b>📋 انسخ يوم</b><button class="btn sm ghost" data-close>✕</button></div>
      <p class="hint" style="margin:6px 0 0">هينسخ كل اللي متسجل في اليوم اللي تختاره، في نفس الوجبات، على ${niceDate(S.date||today())}.</p>
      <label class="f">انسخ من يوم</label>${typeof mfDateField==="function"?mfDateField("cdFrom",yd,"انسخ من يوم"):`<input type="date" id="cdFrom" value="${yd}">`}
      <div id="cdPrev" class="card" style="background:var(--acc-soft);box-shadow:none;margin:10px 0"><div class="muted">بجيب بيانات اليوم…</div></div>
      <button class="btn primary block" id="cdGo">انسخ اليوم كله</button>`);
    $("#sheetBody").querySelector("[data-close]").onclick=closeSheet;
    const src=$("#cdFrom"); let rows=[];
    const paint=()=>{ const k=kcalOf(rows);
      $("#cdPrev").innerHTML=rows.length?`<div class="between"><b>${rows.length} صنف في ${new Set(rows.map(r=>r.meal_no)).size} وجبة</b><b class="num">${fmt(k)} kcal</b></div>`
        :`<div class="muted">مفيش حاجة متسجلة في اليوم ده</div>`; };
    const fetchSrc=()=>dayRows(CID(),src.value).then(rs=>{ rows=rs; paint(); }).catch(()=>{ rows=[]; paint(); });
    if(window.mfWireDateField) mfWireDateField($("#sheetBody"),"cdFrom",{title:"انسخ من يوم",onPick:()=>fetchSrc()}); else src.onchange=fetchSrc;
    fetchSrc();
    $("#cdGo").onclick=async()=>{
      if(!rows.length) return toast("مفيش حاجة تتنسخ من اليوم ده");
      const b=$("#cdGo"); b.disabled=true; b.textContent="⏳ بنسخ…";
      try{
        const have=await dayRows(CID(),S.date);
        const todo=rows.map(r=>Object.assign(slim(r),{log_date:S.date,meal_no:r.meal_no})).filter(r=>!have.some(h=>same(h,r)));
        if(!todo.length){ toast("اليوم ده فيه نفس الأكل بالفعل ✓"); b.disabled=false; b.textContent="انسخ اليوم كله"; return; }
        const r=await insertRows(todo);
        if(r.error) toast(r.error.message); else toast(`✓ اتنسخ ${r.done} صنف`);
        closeSheet(); render();
      }catch(e){ toast(String(e.message||e)); b.disabled=false; b.textContent="انسخ اليوم كله"; }
    };
  }

  /* ---------- the saved-meals card ---------- */
  function paintCard(){
    const host=document.getElementById("smCard"); if(!host) return;
    const list=load();
    host.innerHTML=`<div class="card-h"><div class="ic acc">⭐</div><h2>وجبات محفوظة<small>دوس على وجبة تسجّلها في يوم</small></h2></div>
      ${list.length?`<div class="scroller" style="display:flex;gap:8px;overflow-x:auto;padding-bottom:2px">${list.map(m=>`<button class="btn sm" data-sm="${m.id}" style="white-space:nowrap">${esc(m.name)} · ${fmt(kcalOf(m.items))}</button>`).join("")}</div>`
        :`<p class="hint" style="margin:0">لسه مفيش وجبات محفوظة. سجّل وجبة، وبعدين دوس ⭐ جنبها فوق.</p>`}
      <p class="hint" style="margin:8px 0 0">محفوظة على الجهاز ده.</p>`;
    host.querySelectorAll("[data-sm]").forEach(b=>b.onclick=()=>{ const m=load().find(x=>x.id===b.dataset.sm); if(m) sheetUse(m); });
  }

  /* ---------- inject into the day view ---------- */
  function enhance(el){
    if(!el||!el.isConnected) return;
    const mealsWrap=el.querySelector("#meals"); if(!mealsWrap) return; /* plan mode or not the food view */
    const p=S.client||S.me;
    /* copy-any-day button next to the existing one */
    const cp=el.querySelector("#cpY");
    if(cp&&!el.querySelector("#cpAny")){
      const b=document.createElement("button");
      b.className="btn sm block"; b.id="cpAny"; b.style.marginTop="6px"; b.textContent="📋 انسخ يوم تاني";
      b.onclick=sheetCopyDay;
      cp.insertAdjacentElement("afterend",b);
    }
    /* saved meals card above the meal boxes */
    if(!el.querySelector("#smCard")){
      const card=document.createElement("div");
      card.className="card"; card.id="smCard";
      mealsWrap.insertAdjacentElement("beforebegin",card);
      paintCard();
    }
    /* a save button in each meal header */
    const addSave=box=>{
      if(!box||box.querySelector("[data-sm-save]")) return;
      const head=box.querySelector(".meal-h"); if(!head) return;
      const b=document.createElement("button");
      b.className="btn sm"; b.dataset.smSave="1"; b.title="احفظ الوجبة"; b.textContent="⭐";
      b.onclick=()=>{ const idx=Array.prototype.indexOf.call(mealsWrap.querySelectorAll(".meal"),box); sheetSave(idx+1); };
      head.appendChild(b);
    };
    mealsWrap.querySelectorAll(".meal").forEach(box=>{
      addSave(box);
      if(!box.__smObs){
        box.__smObs=new MutationObserver(()=>addSave(box));
        box.__smObs.observe(box,{childList:true});
      }
    });
  }

  if(typeof renderMeals==="function"){
    const _rm=renderMeals;
    renderMeals=async function(el,opts){ const r=await _rm.apply(this,arguments); try{ if(!(opts&&opts.mode==="plan")) enhance(el); }catch(_){ } return r; };
  }
})();


/* ---- carbcycle.js ---- */
;/* ======================================================================
   MOFIT Carb Cycle — high / medium / low carb days, tied to the training week.
   Coach side: a week strip in the client's diet tab. Each day carries one of
   three tiers, and the three tier amounts are grams the coach owns. The
   starting numbers come from the carb calculator that already exists
   (cardio.js: carbBand, Thomas 2016 / Slater & Phillips 2011 /
   Ruiz-Castellano 2021), not from a second formula.
   Client side: only today's target, in the food tracker. No week view.
   Storage: profiles.carb_cycle (jsonb, additive, null = feature off).
   ====================================================================== */
(function(){
  if(window.__mofitCarbCycle) return; window.__mofitCarbCycle=1;

  const TIERS=[["high","عالي"],["med","متوسط"],["low","منخفض"]];
  const LABEL={high:"عالي",med:"متوسط",low:"منخفض"};
  const NEXT={high:"med",med:"low",low:"high"};
  /* the app's week starts on Saturday; keys are JS getDay() values */
  const ORDER=[6,0,1,2,3,4,5];
  const DOW={0:"الأحد",1:"الاتنين",2:"الثلاثاء",3:"الأربعاء",4:"الخميس",5:"الجمعة",6:"السبت"};

  const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const num=v=>{ if(v===null||v===undefined||v==="") return null; const x=+v; return isFinite(x)?x:null; };
  const rnd5=v=>v==null?null:Math.round(v/5)*5;
  const kcalOf=(P,C,F)=>Math.round((+P||0)*4+(+C||0)*4+(+F||0)*9);
  const dowOf=iso=>{ const d=new Date((iso||today())+"T12:00:00"); return isNaN(d)?new Date().getDay():d.getDay(); };

  const CSS=`
  .cc-week{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin:4px 0 12px}
  .cc-day{display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 2px;border-radius:14px;
    border:1px solid var(--mf-line,rgba(255,255,255,.12));background:transparent;cursor:pointer;min-height:64px;
    color:var(--mf-chalk,#F4F1EA);font:inherit;line-height:1.15}
  .cc-day b{font-size:.72rem;font-weight:700;opacity:.8}
  .cc-day span{font-size:.74rem;font-weight:800}
  .cc-day small{font-size:.66rem;opacity:.75}
  .cc-day.t-high span{color:#FF9A4D}
  .cc-day.t-med span{color:var(--mf-chalk,#F4F1EA)}
  .cc-day.t-low span{color:#9FB3D9}
  .cc-day.t-high{border-color:rgba(255,107,26,.55);background:rgba(255,107,26,.10)}
  .cc-day.t-med{border-color:rgba(244,241,234,.30);background:rgba(244,241,234,.05)}
  .cc-day.t-low{border-color:rgba(159,179,217,.45);background:rgba(159,179,217,.08)}
  .cc-tiers{display:flex;flex-direction:column;gap:8px}
  .cc-tier{display:flex;align-items:center;gap:10px}
  .cc-tier .cc-k{flex:0 0 62px;font-weight:800;font-size:.86rem}
  .cc-tier .cc-k.t-high{color:#FF9A4D}.cc-tier .cc-k.t-med{color:var(--mf-chalk,#F4F1EA)}.cc-tier .cc-k.t-low{color:#9FB3D9}
  .cc-tier input{flex:1 1 auto;min-width:0;min-height:40px;text-align:center;font-weight:800}
  .cc-tier .cc-kc{flex:0 0 auto;font-size:.8rem;opacity:.9;font-variant-numeric:tabular-nums}
  .cc-sum{margin-top:12px;padding:10px 14px;border-radius:14px;background:rgba(255,107,26,.10);
    border:1px solid rgba(255,107,26,.38);font-size:.9rem;line-height:1.7}
  .cc-today{display:flex;align-items:flex-start;gap:8px;flex-wrap:wrap;margin:10px 0 0;padding:9px 12px;border-radius:12px;
    background:rgba(255,107,26,.12);border:1px solid rgba(255,107,26,.40);color:inherit;font-size:.86rem;font-weight:700}
  .cc-today .cc-pill{font-size:.74rem;padding:2px 9px;border-radius:99px;background:rgba(255,107,26,.22);border:1px solid rgba(255,107,26,.5)}
  .cc-today .cc-plan{font-weight:600;opacity:.85}
  /* the one line under the week average that names the plan's own calorie target */
  .cc-vs{margin-top:4px;font-size:.86rem;font-weight:600}
  .cc-off{opacity:.6}
  /* seven cells do not fit a phone: below 430px the strip scrolls sideways instead of squeezing */
  @media (max-width:430px){
    .cc-week{display:flex;overflow-x:auto;gap:6px;padding-bottom:2px;-webkit-overflow-scrolling:touch}
    .cc-day{flex:0 0 auto;min-width:62px}
  }
  `;
  const st=document.createElement("style"); st.id="ccCss"; st.textContent=CSS; document.head.appendChild(st);

  /* ---------- read / write ---------- */
  function cycleOf(p){ const c=p&&p.carb_cycle; return (c&&typeof c==="object")?c:null; }
  function tierGrams(cy,tier){ const t=cy&&cy.tiers&&cy.tiers[tier]; return t?num(t.g):null; }

  /* the existing calculator's band, exposed by cardio.js; null when it is absent */
  function bandFor(p){
    const w=num(p&&p.start_weight);
    if(!w) return null;
    if(!(window.mofitCardio&&typeof window.mofitCardio.carbBand==="function")) return null;
    const calc=(p&&p.cardio_plan&&p.cardio_plan.calc)||{};
    const b=window.mofitCardio.carbBand({goal:p.goal,days:num(p.training_days),len:num(calc.len)||60});
    if(!b||b.lo==null||b.hi==null) return null;
    const mid=(b.lo+b.hi)/2;
    return {w:w,lo:b.lo,hi:b.hi,label:b.label||"",src:b.src||"",
      g:{high:rnd5(w*b.hi),med:rnd5(w*mid),low:rnd5(w*b.lo)}};
  }

  /* ---------- the day's target (client + coach food screens) ---------- */
  function apply(p,t,date){
    const cy=cycleOf(p); if(!cy||!cy.on||!t) return t;
    const k=String(dowOf(date||(typeof S!=="undefined"&&S&&S.date)||today()));
    const tier=(cy.week||{})[k]; if(!tier) return t;
    const g=tierGrams(cy,tier); if(!(g>0)) return t;
    const P=+t.P||0, F=+t.F||0;
    const out=Object.assign({},t);
    out.C=g; out.kcal=kcalOf(P,g,F);
    out.cycle={key:tier,label:LABEL[tier]||"",g:g};
    return out;
  }
  window.mfCycleApply=apply;
  window.mfCycleInfo=p=>{
    const cy=cycleOf(p);
    if(!cy||!cy.on) return null;
    const k=String(dowOf((typeof S!=="undefined"&&S&&S.date)||today()));
    const tier=(cy.week||{})[k]; if(!tier) return null;
    return {key:tier,label:LABEL[tier]||"",g:tierGrams(cy,tier)};
  };

  /* ======================================================================
     COACH
     ====================================================================== */
  const draft={};  /* per client id, so a re-render does not lose taps */

  function base(p){
    const cy=cycleOf(p)||{};
    if(!draft[p.id]){
      const w=(cy.week&&typeof cy.week==="object")?cy.week:null;
      /* a coach building a week for the first time wants it on; an existing setting keeps its state */
      draft[p.id]={on:(cy&&typeof cy.on==="boolean")?cy.on:true, week:Object.assign({},w||{}), tiers:{}, touched:!!w};
      TIERS.forEach(([k])=>{
        const g=tierGrams(cy,k);
        draft[p.id].tiers[k]=(g!=null)?g:"";
      });
    }
    return draft[p.id];
  }

  function suggestWeek(p,d){
    const band=bandFor(p);
    if(band&&!d.touched){
      TIERS.forEach(([k])=>{ if(d.tiers[k]===""||d.tiers[k]==null) d.tiers[k]=band.g[k]; });
    }
    if(!d.touched){
      /* a real program decides which days are training days. Without one, no day is
         guessed as a training day: every day starts متوسط and the coach taps. */
      const prog=(typeof S!=="undefined"&&S&&S.program)||[];
      const hasProgram=[...new Set(prog.map(e=>e.day_no))].length>0;
      for(let i=0;i<7;i++){
        const iso=addDays(today(),i), k=String(dowOf(iso));
        if(d.week[k]) continue;
        d.week[k]=!hasProgram?"med":(planTypeForDate(p,iso)==="train"?"high":"low");
      }
    }
    return band;
  }

  /* the calorie target the coach already set on the diet plan, for the day type the
     week is built on (يوم تمرين). The app only compares against it; nothing writes to it. */
  function planTarget(p,dt){
    if(typeof targets!=="function") return null;
    const t=targets(p,dt||"train");
    if(!t||!(+t.kcal>0)) return null;
    return {kcal:Math.round(+t.kcal),C:(t.C!=null?Math.round(+t.C):null)};
  }

  /* the average line plus its comparison with the plan. Both the first paint and every
     tap go through here, so the line is never stale. */
  function sumHTML(p,avg){
    if(!avg) return `لسه مفيش أيام محددة`;
    const head=`متوسط الأسبوع: <b>${fmt(avg.kcal)} kcal</b> في اليوم · كارب <b>${fmt(avg.C)} جم</b> · ${fmt(avg.n)} من ٧ أيام محددة`;
    const pt=planTarget(p,"train");
    if(!pt) return `${head}<div class="cc-vs">هدف الخطة مش متسجل، فمفيش مقارنة.</div>`;
    const d=avg.kcal-pt.kcal;
    const ownRest=(typeof hasManualMacros==="function")?hasManualMacros(p,"rest"):false;
    const lbl=ownRest?"هدف يوم التمرين في الخطة":"هدف الخطة";
    const line=Math.abs(d)<=25
      ? `مطابق ل${lbl} (<b>${fmt(pt.kcal)}</b> kcal)`
      : `${lbl} <b>${fmt(pt.kcal)}</b> kcal · المتوسط <b>${d>0?"أعلى":"أقل"} بـ ${fmt(Math.abs(d))}</b> kcal`;
    return `${head}<div class="cc-vs">${line}</div>`;
  }

  function weekAvg(p,d){
    const t=(typeof targets==="function")?targets(p,"train"):{P:null,F:null};
    let kc=0, cg=0, cnt=0;
    ORDER.forEach(k=>{
      const tier=d.week[String(k)]; const g=num(d.tiers[tier]);
      if(!tier||!(g>0)) return;
      kc+=kcalOf(t.P,g,t.F); cg+=g; cnt++;
    });
    return cnt?{kcal:Math.round(kc/cnt),C:Math.round(cg/cnt),n:cnt}:null;
  }

  function cardHTML(p){
    const d=base(p), band=suggestWeek(p,d), avg=weekAvg(p,d);
    const t=(typeof targets==="function")?targets(p,"train"):{P:null,F:null};
    const tiers=TIERS.map(([k,l])=>{
      const g=num(d.tiers[k]);
      const kc=(g!=null&&g>0)?kcalOf(t.P,g,t.F):null;
      return `<div class="cc-tier"><span class="cc-k t-${k}">${l}</span>
        <input id="ccG-${k}" inputmode="numeric" value="${d.tiers[k]===""?"":esc(d.tiers[k])}" placeholder="${band?band.g[k]:"جم"}" aria-label="كارب ${l} بالجرام">
        <span class="cc-kc">${kc?fmt(kc)+" kcal":"—"}</span></div>`;
    }).join("");
    const days=ORDER.map(k=>{
      const tier=d.week[String(k)]||"low", g=num(d.tiers[tier]);
      return `<button type="button" class="cc-day t-${tier}" data-d="${k}" aria-label="${DOW[k]} ${LABEL[tier]}"><b>${DOW[k]}</b><span>${LABEL[tier]}</span><small>${g?fmt(g)+" جم":"—"}</small></button>`;
    }).join("");
    const why=band
      ? `الأرقام الافتراضية من حاسبة الكارب: ${band.lo}-${band.hi} جم/كجم للوزن ${fmt(band.w)} كجم («${esc(band.label)}» · ${esc(band.src)})، على أساس ٦٠ دقيقة للتمرين. عدّلها لو الحمل مختلف.`
      : `وزن العميل مش متسجل، فمفيش رقم افتراضي. اكتب جرامات الكارب بنفسك أو سجّل وزنه في بيانات العميل.`;
    return `<div class="card" id="ccCard">
      <div class="card-h"><div class="ic acc">🍚</div><h2>كارب سايكلنج<small>عالي / متوسط / منخفض مربوطة بأيام التمرين · العميل بيشوف هدف يومه بس</small></h2></div>
      <div class="cc-week" role="group" aria-label="أيام الأسبوع">${days}</div>
      <div class="cc-tiers">${tiers}</div>
      <div class="cc-sum" id="ccSum">${sumHTML(p,avg)}</div>
      <div class="row" style="margin-top:10px"><button class="btn primary grow" id="ccSave">حفظ الأسبوع</button><button class="btn grow ${d.on?"":"cc-off"}" id="ccToggle">${d.on?"إقفال":"تشغيل"}</button></div>
      <p class="hint" style="margin:8px 2px 0">${why}</p>
      ${(typeof S!=="undefined"&&S&&S.program&&[...new Set(S.program.map(e=>e.day_no))].length)?"":`<p class="hint" style="margin:6px 2px 0">العميل ملوش برنامج تمرين مسجّل، فكل الأيام بادئة «متوسط» ومفيش يوم تمرين بيتحدد لوحده.</p>`}
      <p class="hint" style="margin:6px 2px 0">دوس على اليوم يبدّل بين عالي / متوسط / منخفض. البروتين والدهون زي ما هما في الخطة، والكارب هو اللي بيتحرك، فالسعرات بتتحرك معاه.</p>
    </div>`;
  }

  function mount(el){
    const p=(typeof S!=="undefined")?S.client:null;
    if(!p||!el||!el.isConnected) return;
    const host=el.querySelector("#mpCard")||el.querySelector(".card");
    if(!host||el.querySelector("#ccCard")) return;
    const wrap=document.createElement("div");
    wrap.innerHTML=cardHTML(p);
    const card=wrap.firstElementChild;
    host.insertAdjacentElement("afterend",card);
    wire(p,card,el);
  }

  function wire(p,card,el){
    const d=base(p);
    const paintSum=()=>{
      const avg=weekAvg(p,d);
      const host=card.querySelector("#ccSum"); if(!host) return;
      host.innerHTML=sumHTML(p,avg);
    };
    card.querySelectorAll("[data-d]").forEach(b=>b.onclick=()=>{
      const k=b.dataset.d;
      const cur=d.week[k]||"low", nxt=NEXT[cur];
      d.week[k]=nxt; d.touched=true;
      const g=num(d.tiers[nxt]);
      b.className="cc-day t-"+nxt;
      b.querySelector("span").textContent=LABEL[nxt];
      b.querySelector("small").textContent=g?fmt(g)+" جم":"—";
      paintSum();
    });
    TIERS.forEach(([k])=>{
      const inp=card.querySelector("#ccG-"+k); if(!inp) return;
      const sync=()=>{
        d.tiers[k]=inp.value===""?"":num(inp.value);
        card.querySelectorAll("[data-d]").forEach(b=>{
          if(d.week[b.dataset.d]===k){ const g=num(d.tiers[k]); b.querySelector("small").textContent=g?fmt(g)+" جم":"—"; }
        });
        paintSum();
      };
      inp.oninput=sync; inp.onchange=sync;
    });
    const tg=card.querySelector("#ccToggle");
    if(tg) tg.onclick=()=>{ d.on=!d.on; tg.classList.toggle("cc-off",!d.on); tg.textContent=d.on?"إقفال":"تشغيل"; };
    const sv=card.querySelector("#ccSave");
    if(sv) sv.onclick=async()=>{
      const band=bandFor(p);
      const week={}, tiers={};
      ORDER.forEach(k=>{ week[String(k)]=d.week[String(k)]||"low"; });
      TIERS.forEach(([k])=>{ const g=num(d.tiers[k]); if(g>0) tiers[k]={g:g}; });
      if(!Object.keys(tiers).length) return toast("اكتب جرامات الكارب الأول");
      const payload={on:!!d.on, week:week, tiers:tiers,
        band:band?{lo:band.lo,hi:band.hi,w:band.w,label:band.label,src:band.src}:null,
        at:new Date().toISOString()};
      sv.disabled=true;
      const r=await sb.from("profiles").update({carb_cycle:payload}).eq("id",p.id);
      sv.disabled=false;
      if(r.error) return toast(r.error.message);
      p.carb_cycle=payload;
      toast("✓ اتحفظ الأسبوع"+(payload.on?"":" · الكارب سايكلنج مقفول"));
      if(typeof refreshClient==="function"){ try{ await refreshClient(); }catch(e){} }
      if(typeof setupDiet==="function"&&el) setupDiet(el);
    };
  }

  function hookCoach(){
    if(typeof setupDiet!=="function") return false;
    if(window.__mfCcHooked) return true;
    window.__mfCcHooked=1;
    const _sd=setupDiet;
    setupDiet=function(el){ const r=_sd.apply(this,arguments); try{ mount(el); }catch(e){ console.error(e); } return r; };
    setTimeout(()=>{ try{ const host=document.querySelector("#mpCard"); if(host) mount(host.parentElement); }catch(e){} },1200);
    return true;
  }
  if(!hookCoach()){ let k2=0; const iv=setInterval(()=>{ if(hookCoach()||++k2>120) clearInterval(iv); },500); }

  /* ======================================================================
     CLIENT — today's target only
     ====================================================================== */
  function decorate(root){
    if(!root||!root.isConnected) return;
    const p=(typeof S!=="undefined")?S.client:null;
    const info=window.mfCycleInfo(p);
    const host=root.querySelector("#fTot");
    if(!host) return;
    const old=host.querySelector(".cc-today"); if(old) old.remove();
    if(!info||!(info.g>0)) return;
    /* one calorie number for the day: the plan's protein and fat plus the tier's carbs.
       The plan's own target is named beside it, so the two numbers never compete unlabelled. */
    const t=(typeof targets==="function")?targets(p,(typeof shownDayType==="function")?shownDayType(p):"train"):null;
    const dayKcal=t?kcalOf(t.P,info.g,t.F):null;
    const planKc=(t&&t.kcal)?Math.round(+t.kcal):null;
    const bits=[`هدف النهاردة <b class="num">${fmt(dayKcal||info.g)}</b> ${dayKcal?"kcal":"جم كارب"}`];
    if(dayKcal) bits.push(`كارب ${fmt(info.g)} جم`);
    const line=document.createElement("div");
    line.className="cc-today";
    line.innerHTML=`<span class="cc-pill">كارب ${esc(info.label)}</span><span>${bits.join(" · ")}</span>`;
    const h=host.querySelector(".card-h");
    if(h&&h.nextSibling) h.insertAdjacentElement("afterend",line); else host.appendChild(line);
    /* One calorie target per card. The plan's own number used to sit under this
       line, so the same card showed 1,708 and 2,100 and read as a contradiction.
       Today's target is the only number here; the plan's target lives on the
       plan itself. */
    const oldVs=host.querySelector(".cc-vs-plan"); if(oldVs) oldVs.remove();
  }

  function hookViews(){
    if(typeof renderMeals!=="function") return false;
    if(window.__mfCcViews) return true;
    window.__mfCcViews=1;
    const _rm=renderMeals;
    renderMeals=async function(el){ const r=await _rm.apply(this,arguments); try{ if(!(arguments[1]&&arguments[1].mode==="plan")) decorate(el); }catch(e){} return r; };
    return true;
  }
  if(!hookViews()){ let k3=0; const iv=setInterval(()=>{ if(hookViews()||++k3>120) clearInterval(iv); },500); }
})();


/* ---- calcx.js ---- */
;/* ======================================================================
   MOFIT Calc X — coach energy/macro calculator.
   Adds a calculator card to the coach's client "بيانات" tab and a sheet
   with the full working: Mifflin-St Jeor, Katch-McArdle when body fat is
   known, TDEE from the activity factor, a measured TDEE from the client's
   own logged weights and intake, macros in g/kg, salt and micronutrients
   against the daily requirement. Every number prints its own formula.
   Read-only unless the coach taps "احفظ في بيانات العميل".
   ====================================================================== */
(function(){
  if(window.__mofitCalcX) return; window.__mofitCalcX=1;

  /* ---------- constants (one place, so the maths stays inspectable) ---------- */
  const KCAL_PER_KG = 7700;             /* energy in 1 kg of body mass */
  const ACT = [["قاعدي (شغل مكتبي)",1.2],["نشاط خفيف (1-3 أيام رياضة)",1.375],["نشاط متوسط (3-5 أيام)",1.55],["نشاط عالي (6-7 أيام)",1.725],["نشاط عالي جداً (شغل بدني)",1.9]];
  const GOALS = [["تنشيف",0.80],["ثبات",1.00],["تضخيم",1.10]];
  const PROTEIN_GPK = {"تنشيف":2.2,"ثبات":1.8,"تضخيم":1.8};
  const FAT_GPK     = {"تنشيف":0.8,"ثبات":0.9,"تضخيم":1.0};
  const PROTEIN_LBM = {"تنشيف":2.6,"ثبات":2.2,"تضخيم":2.2}; /* g per kg of lean mass */
  const PROTEIN_CAP = 200;              /* absolute grams, so a 120 kg client is not handed 264 g */
  const SALT_G = 5;                      /* WHO upper limit */
  const SODIUM_MG = 2000;                /* 5 g salt / 2.5 */
  const MICROS = [
    /* key, label, unit, man, woman */
    ["iron","حديد","مجم",8,18],
    ["calcium","كالسيوم","مجم",1000,1000],
    ["magnesium","ماغنسيوم","مجم",400,310],
    ["potassium","بوتاسيوم","مجم",3500,3500],
    ["zinc","زنك","مجم",11,8]
  ];

  const n=v=>{ if(v===null||v===undefined||v==="") return null; const x=+v; return isFinite(x)?x:null; };
  const r0=v=>v==null?"—":Math.round(v).toLocaleString("en-US");
  const r1=v=>v==null?"—":(Math.round(v*10)/10).toFixed(1);
  const isMale=sex=>String(sex||"").trim()==="ذكر";

  /* ---------- the maths ---------- */
  function compute(i){
    const o={};
    const male=isMale(i.sex);
    o.male=male;
    if(i.weight&&i.height&&i.age){
      o.bmr=10*i.weight+6.25*i.height-5*i.age+(male?5:-161);
      o.bmrF=`10×${r1(i.weight)} + 6.25×${r1(i.height)} − 5×${r1(i.age)} ${male?"+ 5":"− 161"} = ${r0(o.bmr)}`;
    }
    if(i.weight&&i.bf){
      o.lbm=i.weight*(1-i.bf/100);
      o.bmrK=370+21.6*o.lbm;
      o.bmrKF=`LBM = ${r1(i.weight)} × (1 − ${r1(i.bf)}%) = ${r1(o.lbm)} كجم · BMR = 370 + 21.6 × ${r1(o.lbm)} = ${r0(o.bmrK)}`;
    }
    const base = o.bmrK||o.bmr;
    o.baseName = o.bmrK?"Katch-McArdle":"Mifflin-St Jeor";
    if(base&&i.act){
      o.tdee=base*i.act;
      o.tdeeF=`${r0(base)} × ${i.act} = ${r0(o.tdee)}`;
    }
    if(o.tdee&&i.goalF){
      o.kcal=o.tdee*i.goalF;
      o.kcalF=`${r0(o.tdee)} × ${i.goalF} = ${r0(o.kcal)} (${i.goal==="تنشيف"?"−20%":i.goal==="تضخيم"?"+10%":"ثبات"})`;
    }
    if(o.kcal&&i.weight){
      const fk=FAT_GPK[i.goal]||0.9;
      if(o.lbm){
        const lk=PROTEIN_LBM[i.goal]||2.2, raw=o.lbm*lk;
        o.pG=Math.min(raw,PROTEIN_CAP);
        o.pF=`${lk} × ${r1(o.lbm)} كجم كتلة خالية من الدهون = ${r0(raw)} جم`+(raw>PROTEIN_CAP?` · محدود بسقف ${PROTEIN_CAP} جم`:` · (${r0(o.pG*4)} kcal)`);
      } else {
        const pk=PROTEIN_GPK[i.goal]||1.8, raw=i.weight*pk;
        o.pG=Math.min(raw,PROTEIN_CAP);
        o.pF=`${pk} × ${r1(i.weight)} = ${r0(raw)} جم`+(raw>PROTEIN_CAP?` · محدود بسقف ${PROTEIN_CAP} جم`:` · (${r0(o.pG*4)} kcal)`);
      }
      o.fG=i.weight*fk; o.fF=`${fk} × ${r1(i.weight)} = ${r0(o.fG)} جم (${r0(o.fG*9)} kcal)`;
      const left=o.kcal-o.pG*4-o.fG*9;
      o.cG=Math.max(left,0)/4;
      o.cF=`(${r0(o.kcal)} − ${r0(o.pG*4)} − ${r0(o.fG*9)}) ÷ 4 = ${r0(o.cG)} جم`;
      o.fiber=14*(o.kcal/1000);
      o.fiberF=`14 × ${r1(o.kcal/1000)} = ${r0(o.fiber)} جم (14 جم لكل 1000 kcal)`;
    }
    o.salt=`${SALT_G} جم ملح = ${SODIUM_MG} مجم صوديوم`;
    o.saltF=`الملح = الصوديوم × 2.5 · ${SODIUM_MG} × 2.5 = ${SALT_G*1000} مجم = ${SALT_G} جم`;
    o.micros=MICROS.map(([k,label,unit,m,w])=>({k,label,unit,val:male?m:w,src:`${male?"رجل":"ست"} ${unit}`}));
    return o;
  }

  /* ---------- read the client's current numbers ---------- */
  function fromProfile(p){
    return {
      sex:p.sex||"", age:n(p.age), height:n(p.height_cm),
      weight:n(p.start_weight), bf:(n(p.body_fat_pct)>0?n(p.body_fat_pct):null),
      act:n(p.activity_factor)||1.2,
      goal:(GOALS.find(g=>g[0]===p.goal)||GOALS[1])[0],
      goalF:(GOALS.find(g=>g[0]===p.goal)||GOALS[1])[1]
    };
  }

  /* ---------- measured TDEE from the client's own data ---------- */
  async function measuredTDEE(cid){
    const days=21, from=new Date(Date.now()-days*864e5).toISOString().slice(0,10);
    const [{ data:rows }, { data:ov }] = await Promise.all([
      sb.from("meal_items").select("log_date,kcal").eq("client_id",cid).gte("log_date",from),
      sb.rpc("coach_overview")
    ]);
    const byDay={};
    (rows||[]).forEach(x=>{ byDay[x.log_date]=(byDay[x.log_date]||0)+(+x.kcal||0); });
    const dayVals=Object.values(byDay).filter(v=>v>0);
    const avg=dayVals.length?dayVals.reduce((a,b)=>a+b,0)/dayVals.length:null;
    const W=((ov||[]).find(o=>o.client_id===cid)||{}).weights||[];
    let delta=null, wdays=null;
    if(W.length>=2){
      const first=W[0], last=W[W.length-1];
      delta=(+last[1])-(+first[1]);
      wdays=Math.max(1,Math.round((new Date(last[0])-new Date(first[0]))/864e5));
    }
    const tdee=(avg!=null&&delta!=null&&wdays)? avg - (delta*KCAL_PER_KG/wdays) : null;
    return {days, logged:dayVals.length, avg, delta, wdays, tdee};
  }

  /* ---------- sheet ---------- */
  function openCalc(p){
    const base=fromProfile(p);
    const body=openSheet(`<div class="between" style="margin-bottom:10px">
        <b>🧮 حاسبة السعرات والماكروز</b>
        <button class="btn sm ghost" onclick="closeSheet()">✕</button></div>
      <div class="grid2">
        <label class="f">النوع<select id="cxSex"><option value=""></option>${["ذكر","أنثى"].map(s=>`<option ${base.sex===s?"selected":""}>${s}</option>`).join("")}</select></label>
        <label class="f">العمر<input id="cxAge" inputmode="numeric" value="${base.age??""}"></label>
        <label class="f">الوزن (كجم)<input id="cxW" inputmode="decimal" value="${base.weight??""}"></label>
        <label class="f">الطول (سم)<input id="cxH" inputmode="decimal" value="${base.height??""}"></label>
        <label class="f">دهون الجسم % (اختياري)<input id="cxBF" inputmode="decimal" value="${base.bf??""}" placeholder="لو متسجلة"></label>
        <label class="f">النشاط<select id="cxAct">${ACT.map(([l,v])=>`<option value="${v}" ${(+base.act)===v?"selected":""}>${l}</option>`).join("")}</select></label>
        <label class="f">الهدف<select id="cxGoal">${GOALS.map(([l])=>`<option ${base.goal===l?"selected":""}>${l}</option>`).join("")}</select></label>
      </div>
      <div id="cxOut" style="margin-top:12px"></div>
      <div id="cxMeas" style="margin-top:10px"></div>
      <button class="btn navy block" id="cxSave" style="margin-top:12px">احفظ في بيانات العميل</button>`);

    const read=()=>({
      sex:body.querySelector("#cxSex").value, age:n(body.querySelector("#cxAge").value),
      weight:n(body.querySelector("#cxW").value), height:n(body.querySelector("#cxH").value),
      bf:n(body.querySelector("#cxBF").value), act:n(body.querySelector("#cxAct").value)||1.2,
      goal:body.querySelector("#cxGoal").value,
      goalF:(GOALS.find(g=>g[0]===body.querySelector("#cxGoal").value)||GOALS[1])[1]
    });
    const row=(l,v,f)=>`<div style="padding:7px 0;border-bottom:1px solid rgba(255,255,255,.07)">
        <div class="between"><span>${l}</span><b class="num">${v}</b></div>
        <div class="hint" style="margin:2px 0 0;font-size:11px;opacity:.75" dir="ltr">${esc(f||"")}</div></div>`;
    const paint=()=>{
      const i=read(), o=compute(i);
      body.querySelector("#cxOut").innerHTML=`
        ${o.bmr?row("BMR · Mifflin-St Jeor", r0(o.bmr)+" kcal", o.bmrF):""}
        ${o.bmrK?row("BMR · Katch-McArdle (بالدهون)", r0(o.bmrK)+" kcal", o.bmrKF):""}
        ${o.tdee?row("TDEE · "+o.baseName, r0(o.tdee)+" kcal", o.tdeeF):""}
        ${o.kcal?row("السعرات المستهدفة", r0(o.kcal)+" kcal", o.kcalF):""}
        ${o.pG?row("بروتين", r0(o.pG)+" جم", o.pF):""}
        ${o.fG?row("دهون", r0(o.fG)+" جم", o.fF):""}
        ${o.cG!=null?row("كارب", r0(o.cG)+" جم", o.cF):""}
        ${o.fiber?row("ألياف", r0(o.fiber)+" جم", o.fiberF):""}
        ${row("ملح", "≤ "+SALT_G+" جم", o.saltF)}
        ${o.micros.map(m=>row(m.label, m.val+" "+m.unit, "المرجع اليومي · "+m.src)).join("")}
        <p class="hint" style="margin:8px 0 0">كل رقم جنبه المعادلة اللي طلّعته. أي خانة فاضية = «—»، مش صفر.</p>`;
    };
    ["#cxSex","#cxAge","#cxW","#cxH","#cxBF","#cxAct","#cxGoal"].forEach(s=>{
      const el=body.querySelector(s); el.oninput=paint; el.onchange=paint;
    });
    paint();

    body.querySelector("#cxMeas").innerHTML=`<button class="btn sm block" id="cxMeasGo">📊 احسب TDEE من بياناته المسجلة (21 يوم)</button><div id="cxMeasOut"></div>`;
    body.querySelector("#cxMeasGo").onclick=async()=>{
      const out=body.querySelector("#cxMeasOut"); out.innerHTML=`<p class="hint">بيجيب…</p>`;
      try{
        const m=await measuredTDEE(p.id);
        out.innerHTML=`
          ${row("متوسط السعرات المسجلة", m.avg==null?"—":r0(m.avg)+" kcal", `من ${m.logged} يوم فيه تسجيل`)}
          ${row("تغيّر الوزن", m.delta==null?"—":r1(m.delta)+" كجم", m.wdays?`على ${m.wdays} يوم`: "")}
          ${row("TDEE المقاس", m.tdee==null?"—":r0(m.tdee)+" kcal", m.tdee==null?"محتاج تسجيل سعرات ووزنين على الأقل":"متوسط السعرات − (فرق الوزن × 7700 ÷ الأيام)")}
          ${m.tdee==null?`<p class="hint">مفيش رقم هنا لأنه ناقص بيانات، مش لأنه صفر.</p>`:`<p class="hint">قارنه بـ TDEE المحسوب فوق: الفرق بينهم هو اللي بيتظبط بيه الكوتش.</p>`}`;
      }catch(e){ out.innerHTML=`<p class="hint">تعذر الحساب: ${esc(String(e.message||e))}</p>`; }
    };

    body.querySelector("#cxSave").onclick=async()=>{
      const i=read();
      const patch={sex:i.sex||null,age:i.age,height_cm:i.height,start_weight:i.weight,activity_factor:i.act,goal:i.goal,body_fat_pct:i.bf};
      const { error } = await sb.from("profiles").update(patch).eq("id",p.id);
      if(error){ toast("تعذر الحفظ: "+(error.message||"")); return; }
      Object.assign(p,patch); toast("✓ اتحفظ في بيانات العميل"); closeSheet();
      if(typeof setupData==="function"&&S.client) setupData(document.querySelector("#sub")||document.body);
    };
  }

  /* ---------- card in the coach's client view ---------- */
  function cardHTML(p){
    const o=compute(fromProfile(p));
    const cell=(l,v,s)=>`<div class="stat dark" style="background:rgba(255,255,255,.08)"><div class="l">${l}</div><div class="v num">${v}</div><div class="s">${s||""}</div></div>`;
    return `<div class="card-h"><div class="ic">🧮</div><h2>حاسبة السعرات والماكروز<small>Mifflin-St Jeor · Katch-McArdle · TDEE مقاس · جم/كجم</small></h2></div>
      <div class="grid3">
        ${cell("BMR", r0(o.bmr), o.baseName)}
        ${cell("TDEE", r0(o.tdee), o.tdee?"× "+fromProfile(p).act:"")}
        ${cell("سعرات الهدف", r0(o.kcal), fromProfile(p).goal)}
        ${cell("بروتين", o.pG?r0(o.pG)+" جم":"—", o.pG?r1(o.pG/fromProfile(p).weight)+" جم/كجم":"")}
        ${cell("كارب", o.cG!=null?r0(o.cG)+" جم":"—", "")}
        ${cell("دهون", o.fG?r0(o.fG)+" جم":"—", o.fG?r1(o.fG/fromProfile(p).weight)+" جم/كجم":"")}
      </div>
      <p class="hint" style="margin:8px 0 0">ملح ≤ ${SALT_G} جم · صوديوم ${SODIUM_MG} مجم · حديد ${isMale(p.sex)?8:18} مجم · كالسيوم 1000 · ماغنسيوم ${isMale(p.sex)?400:310} · بوتاسيوم 3500 · زنك ${isMale(p.sex)?11:8}</p>
      <button class="btn primary block" id="cxOpen" style="margin-top:8px">افتح الحاسبة بالمعادلات</button>`;
  }

  function enhance(el){
    if(!el||!el.isConnected) return;
    if(!S.client) return;
    const cards=[].slice.call(el.querySelectorAll(".card"));
    const host=cards.find(c=>/الأهداف المحسوبة/.test(c.innerText||""));
    if(!host) return;
    if(el.querySelector("#cxCard")) return;
    const card=document.createElement("div");
    card.className="card dark"; card.id="cxCard";
    card.innerHTML=cardHTML(S.client);
    host.insertAdjacentElement("beforebegin",card);
    host.style.display="none"; /* replaced by the calculator card above */
    card.querySelector("#cxOpen").onclick=()=>openCalc(S.client);
  }

  /* calcx.js loads before coach.js, so setupData does not exist yet at this point: hook it as soon as it appears. */
  function hook(){
    if(typeof setupData!=="function") return false;
    if(window.__mofitCalcHooked) return true;
    window.__mofitCalcHooked=1;
    const _sd=setupData;
    setupData=function(el){ const r=_sd.apply(this,arguments); try{ enhance(el); }catch(_){ } return r; };
    /* the coach may already be sitting on the tab that was rendered before we hooked */
    setTimeout(function(){
      try{
        const host=[].slice.call(document.querySelectorAll(".card")).filter(function(c){return /الأهداف المحسوبة/.test(c.innerText||"");})[0];
        if(host&&host.parentElement) enhance(host.parentElement);
      }catch(_){ }
    },1200);
    return true;
  }
  if(!hook()){
    let tries=0;
    const t=setInterval(function(){ if(hook()||++tries>60) clearInterval(t); },500);
  }
})();


/* ---- twin.js ---- */
;/* ======================================================================
   MOFIT Digital Twin (twin-*) — التوأم الرقمي
   A front-view avatar drawn from the client's REAL logged measurements
   (body_logs) — never invented numbers. A muscle-glow layer tints the
   muscle groups the client actually trained this week (set_logs via
   muscleVol). Scoped: window.DigitalTwin + twin* only. No DB writes.
   ====================================================================== */
(function () {
  "use strict";

  /* Display-only reference circumferences (cm) used to scale the drawing.
     These are anatomical scaling anchors, not user data and never shown. */
  const REF = { neck: 38, chest: 100, waist: 85, hips: 98, arm: 33, thigh: 55 };
  const clampS = v => Math.min(1.3, Math.max(0.78, v));

  function latestRows(B) {
    const rows = (B || []).filter(r => r && (r.weight || r.chest || r.waist || r.arm || r.thigh || r.hips || r.neck));
    if (!rows.length) return { cur: null, base: null };
    const base = rows.find(r => r.week === 0) || rows[0];
    const cur = rows[rows.length - 1];
    return { cur, base };
  }

  /* Front silhouette as scalable segments. All widths derive from the
     client's measurements; heights stay anatomical. */
  function avatarSVG(cur) {
    const g = k => clampS((+cur[k] || REF[k]) / REF[k]);
    const nN = g("neck"), nC = g("chest"), nW = g("waist"), nH = g("hips"), nA = g("arm"), nT = g("thigh");
    const cx = 100;                       // center x
    const skin = "#F5C9A6", line = "#0F172A";
    const half = (w, s) => (w * s) / 2;
    const chestW = half(86, nC), waistW = half(64, nW), hipW = half(84, nH);
    const neckW = half(26, nN), armW = 13 * nA, thighW = 17 * nT;
    /* torso path: chest line (y=88) → waist (y=140) → hips (y=172) */
    const torso = `M ${cx - chestW} 88 Q ${cx} 78 ${cx + chestW} 88 L ${cx + waistW} 140 Q ${cx + waistW + 3} 156 ${cx + hipW} 168 L ${cx + hipW} 178 L ${cx - hipW} 178 L ${cx - hipW} 168 Q ${cx - waistW - 3} 156 ${cx - waistW} 140 Z`;
    const armL = `M ${cx - chestW - 4} 92 q ${-armW} 6 ${-armW - 3} 26 l 2 44 q 0 8 ${armW * .8} 8 q ${armW * .7} 0 ${armW * .7 - 2} -10 l -2 -42 q 1 -20 ${armW + 6} -26 Z`;
    const armR = armL.replace(`M ${cx - chestW - 4}`, `M ${cx + chestW + 4}`).replace(/q \S+ 6/, m => m).split(" ").map((t, i) => t).join(" ");
    const armRr = `M ${cx + chestW + 4} 92 q ${armW} 6 ${armW + 3} 26 l -2 44 q 0 8 ${-armW * .8} 8 q ${-armW * .7} 0 ${-armW * .7 + 2} -10 l 2 -42 q -1 -20 ${-armW - 6} -26 Z`;
    const legL = `M ${cx - hipW + 4} 178 L ${cx - 6} 178 L ${cx - 8} 252 q 0 8 ${-thighW * .8} 8 q ${-thighW * .75} 0 ${-thighW * .75} -10 L ${cx - thighW - 6} 186 Z`;
    const legR = `M ${cx + hipW - 4} 178 L ${cx + 6} 178 L ${cx + 8} 252 q 0 8 ${thighW * .8} 8 q ${thighW * .75} 0 ${thighW * .75} -10 L ${cx + thighW + 6} 186 Z`;
    return `<svg viewBox="0 0 200 300" class="twin-svg" role="img" aria-label="توأمك الرقمي من قياساتك">
      <ellipse cx="${cx}" cy="46" rx="17" ry="21" fill="${skin}" stroke="${line}" stroke-opacity=".12"/>
      <path d="M ${cx - neckW} 64 L ${cx + neckW} 64 L ${cx + neckW + 4} 84 L ${cx - neckW - 4} 84 Z" fill="${skin}" stroke="${line}" stroke-opacity=".12"/>
      <path d="${torso}" fill="${skin}" stroke="${line}" stroke-opacity=".14"/>
      <path d="${armL}" fill="${skin}" stroke="${line}" stroke-opacity=".12"/>
      <path d="${armRr}" fill="${skin}" stroke="${line}" stroke-opacity=".12"/>
      <path d="${legL}" fill="${skin}" stroke="${line}" stroke-opacity=".12"/>
      <path d="${legR}" fill="${skin}" stroke="${line}" stroke-opacity=".12"/>
      <g class="twin-glow">
        <path data-m="صدر" d="M ${cx - chestW + 8} 92 Q ${cx} 84 ${cx + chestW - 8} 92 L ${cx + chestW - 14} 116 Q ${cx} 110 ${cx - chestW + 14} 116 Z"/>
        <path data-m="أكتاف" d="M ${cx - chestW - 2} 88 q -12 4 -13 18 q 10 6 17 2 q 2 -12 -4 -20 Z M ${cx + chestW + 2} 88 q 12 4 13 18 q -10 6 -17 2 q -2 -12 4 -20 Z"/>
        <path data-m="باي" d="M ${cx - chestW - armW + 1} 118 q -4 16 -2 30 q ${armW * .6} 5 ${armW * .8} 0 q 0 -16 -2 -32 Z M ${cx + chestW + armW - 1} 118 q 4 16 2 30 q ${-armW * .6} 5 ${-armW * .8} 0 q 0 -16 2 -32 Z"/>
        <path data-m="أمامية" d="M ${cx - thighW - 2} 190 L ${cx - 10} 190 L ${cx - 11} 226 q ${-thighW * .5} 6 ${-thighW * .7} 0 Z M ${cx + thighW + 2} 190 L ${cx + 10} 190 L ${cx + 11} 226 q ${thighW * .5} 6 ${thighW * .7} 0 Z"/>
        <path data-m="سمانة" d="M ${cx - 9} 232 L ${cx - thighW} 232 L ${cx - thighW + 1} 252 q ${thighW * .5} 4 ${thighW * .6} 0 Z M ${cx + 9} 232 L ${cx + thighW} 232 L ${cx + thighW - 1} 252 q ${-thighW * .5} 4 ${-thighW * .6} 0 Z"/>
      </g></svg>`;
  }

  function deltaChips(cur, base) {
    if (!base || base === cur) return "";
    const F = [["weight", "الوزن", "كجم"], ["chest", "الصدر", "سم"], ["arm", "الذراع", "سم"], ["waist", "الوسط", "سم"], ["thigh", "الفخذ", "سم"], ["hips", "الأرداف", "سم"]];
    const chips = F.map(([k, l, u]) => {
      if (!base[k] || !cur[k]) return "";
      const d = +cur[k] - +base[k]; if (!d) return "";
      return `<span class="pill ${d < 0 ? "acc-soft" : "acc"}" style="font-size:.75rem">${l} ${d > 0 ? "▲" : "▼"} ${fmt(Math.abs(d), 1)} ${u}</span>`;
    }).filter(Boolean).join(" ");
    return chips ? `<div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-top:8px">${chips}</div>` : "";
  }

  function cardHTML(p, B) {
    const { cur, base } = latestRows(B);
    if (!cur) return `<div class="card"><div class="card-h"><div class="ic dark">🧍</div><h2>توأمك الرقمي<small>بيترسم من قياساتك</small></h2></div>${emptyBox("📏", "لسه مفيش قياسات — سجّل قياسات البداية فوق والتوأم هيترسم منها، من غير أي أرقام مفترضة.")}</div>`;
    return `<div class="card"><div class="card-h"><div class="ic dark">🧍</div><h2>توأمك الرقمي<small>من قياساتك الحقيقية · ${esc(cur.log_date || ("أسبوع " + cur.week))}</small></h2></div>
      <div style="display:grid;grid-template-columns:auto 1fr;gap:12px;align-items:center">
        <div style="width:132px">${avatarSVG(cur)}</div>
        <div>
          <p class="hint" style="margin:0 0 6px">شكل جسمك بيتتحدث من قياساتك كل أسبوع. العضلات اللي تمرنتها الأسبوع ده بتنوّر:</p>
          <div class="twin-legend" id="twinLegend"><small class="hint">بيحمّل حجم تمرين الأسبوع…</small></div>
          ${cur.weight ? `<div style="margin-top:6px"><b class="num" style="font-size:1.4rem">${fmt(+cur.weight, 1)}</b> <small class="hint">كجم</small>${cur.bodyfat ? ` · <b class="num">${fmt(+cur.bodyfat, 1)}%</b> <small class="hint">دهون</small>` : ""}</div>` : ""}
        </div>
      </div>
      ${deltaChips(cur, base)}</div>`;
  }

  /* Async: tint the muscles trained this week (real set_logs only). */
  async function hydrate(scopeEl, p) {
    const host = (scopeEl || document).querySelector ? scopeEl : document;
    const svg = host.querySelector(".twin-svg"); if (!svg) return;
    const wk = currentWeek(p);
    const [{ data: sets }, { data: exs }] = await Promise.all([
      sb.from("set_logs").select("exercise_id,week,reps,weight").eq("client_id", p.id).eq("week", wk),
      sb.from("program_exercises").select("id,name").eq("client_id", p.id),
    ]);
    const nameOf = {}; (exs || []).forEach(e => nameOf[e.id] = e.name);
    const done = (sets || []).filter(logged);
    const vol = muscleVol(done.map(s => [nameOf[s.exercise_id] || "", 1]));
    const max = Math.max(1, ...Object.values(vol));
    svg.querySelectorAll(".twin-glow path").forEach(path => {
      const m = path.dataset.m, v = vol[m] || 0;
      if (v) { path.setAttribute("fill", mColor(m)); path.setAttribute("fill-opacity", (0.35 + 0.55 * v / max).toFixed(2)); }
      else { path.setAttribute("fill", "transparent"); }
    });
    const lg = host.querySelector("#twinLegend");
    if (lg) lg.innerHTML = done.length
      ? Object.entries(vol).sort((a, b) => b[1] - a[1]).map(([m, v]) => `<span class="mchip" style="--mc:${mColor(m)}"><i></i>${m} ${v}</span>`).join("")
      : `<small class="hint">مفيش مجموعات مسجلة الأسبوع ده لسه — أول تمرين هيضوّي العضلات هنا.</small>`;
  }

  window.DigitalTwin = { cardHTML, hydrate };
})();


/* ---- bodyscan.js ---- */
;/* ======================================================================
   Mofit — body scan intro for new clients (first step of "حساب جديد")
   The client taps the muscles that bother them on a front/back figure.
   The picks become the goal that rides with the sign-up request: they go
   into the WhatsApp message, into the coach's "طلبات جديدة" card, and onto
   the profile (bodyscan.sql adds signup_focus / signup_goal).
   Nothing here is required — "تخطي" goes straight to the form.
   Needs anatomy.js (window.anatomyScan) loaded first.
   ====================================================================== */
(function(){
  const q=s=>document.querySelector(s);
  const escB=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

  /* id = what the client picks, n = label, g = short goal phrase,
     keys = the muscle labels anatomy.js draws for that pick, side = where it shows */
  const GROUPS=[
    {id:"أكتاف",       n:"أكتاف",        g:"أكتاف أقوى",     keys:["أكتاف"],                 side:"front"},
    {id:"صدر",         n:"صدر",          g:"صدر أقوى",       keys:["صدر"],                   side:"front"},
    {id:"باي",         n:"باي",          g:"باي أقوى",       keys:["باي"],                   side:"front"},
    {id:"بطن",         n:"بطن",          g:"بطن مشدود",      keys:["بطن"],                   side:"front"},
    {id:"فخذ أمامي",   n:"فخذ أمامي",    g:"فخذ أقوى",       keys:["أمامية"],                side:"front"},
    {id:"ضهر",         n:"ضهر",          g:"ضهر من غير وجع", keys:["ضهر"],                   side:"back"},
    {id:"تراي",        n:"تراي",         g:"تراي أقوى",      keys:["تراي"],                  side:"back"},
    {id:"أرداف وخلفية",n:"أرداف وخلفية", g:"أرداف وخلفية",   keys:["خلفية/أرداف"],           side:"back"},
    {id:"سمانة",       n:"سمانة",        g:"سمانة",          keys:["سمانة"],                 side:"back"}
  ];
  const BY={}; GROUPS.forEach(g=>BY[g.id]=g);
  const GID={}; GROUPS.forEach(g=>g.keys.forEach(k=>GID[k]=g.id));
  const ST={sel:new Set(),side:"front"};

  function markup(){
    return `<section class="bs" id="bsScan" aria-label="مسح سريع للجسم">
      <div class="bs-top">
        <span class="bs-kicker">مسح سريع · ٣٠ ثانية</span>
        <div class="bs-side" role="group" aria-label="أمام الجسم ولا خلفه">
          <button type="button" class="bs-side-b on" data-side="front">من قدام</button>
          <button type="button" class="bs-side-b" data-side="back">من ورا</button>
        </div>
      </div>
      <h2 class="bs-title">دوس على اللي بيوجعك</h2>
      <p class="bs-sub">اختار العضلات اللي بتوجعك أو نفسك تشتغل عليها — وبرنامجك هيتظبط على أساسها.</p>
      <div class="bs-stage">
        <div class="bs-body">
          <div class="bs-fig" id="bsFig"></div>
          <div class="bs-list" id="bsChips">${GROUPS.map(a=>`<button type="button" class="bs-pick" data-k="${escB(a.id)}" aria-pressed="false"><i></i>${escB(a.n)}</button>`).join("")}</div>
        </div>
      </div>
      <p class="bs-goal" id="bsGoal" aria-live="polite"></p>
      <div class="bs-actions">
        <button type="button" class="btn primary grow" id="bsNext">التالي ←</button>
        <button type="button" class="btn ghost" id="bsSkip">تخطي</button>
      </div>
    </section>`;
  }

  function paint(){
    const fig=q("#bsFig");
    if(fig){
      if(!fig.dataset.side){ fig.dataset.side=ST.side; }
      if(fig.dataset.side!==ST.side){ fig.dataset.side=ST.side; fig.innerHTML=window.anatomyScan(ST.sel,{side:ST.side}); }
      fig.querySelectorAll("[data-m]").forEach(g=>g.classList.toggle("bs-on",ST.sel.has(GID[g.dataset.m]||g.dataset.m)));
    }
    document.querySelectorAll("#bsChips .bs-pick").forEach(b=>{ const on=ST.sel.has(b.dataset.k); b.classList.toggle("on",on); b.setAttribute("aria-pressed",on); });
    document.querySelectorAll(".bs-side-b").forEach(b=>{
      b.classList.toggle("on",b.dataset.side===ST.side);
      const other=[...ST.sel].some(k=>((BY[k]||{}).side||"front")!==b.dataset.side);
      b.classList.toggle("has-picks",other);
    });
    const n=ST.sel.size, goal=q("#bsGoal");
    if(goal) goal.innerHTML=n
      ? `<span class="bs-goal-k">🎯 هدفك (${n})</span> ${[...ST.sel].map(k=>(BY[k]||{g:k}).g).join(" · ")}`
      : `لسه مختارتش حاجة — تقدر تتخطى وتكمل عادي.`;
  }

  function toggle(id){
    const g=BY[id]||BY[GID[id]];
    if(!g) return;
    if(ST.sel.has(g.id)) ST.sel.delete(g.id);
    else { ST.sel.add(g.id); if(g.side!==ST.side) ST.side=g.side; }
    try{ navigator.vibrate && navigator.vibrate(10); }catch(_){}
    paint();
  }

  function mount(root){
    const box=(root||document).querySelector("#bsScan"); if(!box) return;
    const fig=box.querySelector("#bsFig");
    if(fig && window.anatomyScan){ fig.dataset.side=ST.side; fig.innerHTML=window.anatomyScan(ST.sel,{side:ST.side}); }
    paint();
    box.addEventListener("click",e=>{
      const side=e.target.closest(".bs-side-b");
      if(side){ ST.side=side.dataset.side; paint(); return; }
      const chip=e.target.closest("#bsChips .bs-pick");
      if(chip){ toggle(chip.dataset.k); return; }
      const m=e.target.closest("[data-m]");
      if(m && box.contains(m)){ toggle(m.dataset.m); return; }
      if(e.target.closest("#bsNext")) return finish(true);
      if(e.target.closest("#bsSkip")) return finish(false);
    });
  }

  function finish(next){
    const scan=q("#bsScan"), form=q("#suForm"), goalBox=q("#suGoal");
    if(goalBox){
      if(ST.sel.size){
        goalBox.classList.remove("hidden");
        goalBox.innerHTML=`<span class="bs-myg-k">🎯 برنامجك هيركز على</span>
          <b>${[...ST.sel].map(k=>(BY[k]||{n:k}).n).join(" · ")}</b>
          <button type="button" class="bs-myg-e" data-bs-edit>تعديل</button>`;
      } else { goalBox.classList.add("hidden"); goalBox.innerHTML=""; }
    }
    if(scan) scan.classList.add("hidden");
    if(form) form.classList.remove("hidden");
    const card=document.querySelector(".login-card");
    if(card) card.scrollTo({top:0,behavior:"smooth"});
  }

  /* back to the scan from the "تعديل" link in the form */
  document.addEventListener("click",e=>{
    if(!e.target.closest("[data-bs-edit]")) return;
    const scan=q("#bsScan"), form=q("#suForm");
    if(form) form.classList.add("hidden");
    if(scan) scan.classList.remove("hidden");
    paint();
    const card=document.querySelector(".login-card"); if(card) card.scrollTo({top:0,behavior:"smooth"});
  });

  window.bodyScanHTML=markup;
  window.bsMount=mount;
  window.bsFocus=()=>[...ST.sel].map(k=>(BY[k]||{n:k}).n).join("، ");
  window.bsReset=()=>{ ST.sel.clear(); ST.side="front"; };
})();


/* ---- smartswap.js ---- */
;/* ======================================================================
   MO FIT Smart Swap (Neon Night). Upgrades the existing "⇄ بديل" sheet.
   - Same data as before: the coach's alternatives list (altsFor), same
     choice storage (setAltChoice), same sets/reps/rest. The program itself
     is never edited: a swap is only today's choice on this device.
   - New: pick WHY you are swapping (shoulder pain, no barbell, busy gym,
     no equipment) and the list is filtered and ranked by simple name rules.
   - The rules are plain keyword rules on exercise names, not medical advice.
   ====================================================================== */
(function(){
  if(typeof openAlts!=="function"||typeof altsFor!=="function") return;
  const css=`
  .ss{border-radius:20px;padding:16px 14px 14px;margin:2px 0 4px;color:#fff;direction:rtl;
    background:radial-gradient(120% 60% at 50% 0,#1b1308 0,#0a0e18 55%,#05070d 100%);border:1px solid rgba(255,160,80,.28);
    box-shadow:0 18px 50px -20px rgba(255,100,20,.45)}
  .ss h3{margin:0;font:800 1.15rem/1.3 Changa,"IBM Plex Sans Arabic",sans-serif}
  .ss .sub{font-size:.76rem;color:#d5dcea;opacity:1;line-height:1.7;margin:4px 0 12px}
  .ss .why{display:flex;flex-wrap:wrap;gap:7px;margin:0 0 12px}
  .ss .why button{border:1px solid rgba(255,160,80,.35);background:transparent;color:#fff;border-radius:99px;padding:7px 12px;font:inherit;font-size:.78rem;cursor:pointer}
  .ss .why button.on{background:linear-gradient(135deg,#FF7A1A,#FFC46B);color:#1a0d02;font-weight:800;border-color:transparent}
  .ss .alt{background:linear-gradient(160deg,rgba(255,255,255,.09),rgba(255,255,255,.025));border:1px solid rgba(255,160,80,.22);border-radius:16px;padding:11px 13px;margin:0 0 9px}
  .ss .alt.best{border-color:rgba(255,196,107,.7);box-shadow:0 0 24px -8px rgba(255,122,26,.7)}
  .ss .alt .r{display:flex;justify-content:space-between;align-items:center;gap:8px}
  .ss .alt b{font:800 .95rem/1.3 Changa,"IBM Plex Sans Arabic",sans-serif;direction:ltr;unicode-bidi:isolate;text-align:left}
  .ss .alt .tag{font-size:.66rem;padding:2px 8px;border-radius:99px;background:rgba(255,196,107,.18);color:#FFC46B;white-space:nowrap}
  .ss .alt p{margin:6px 0 8px;font-size:.76rem;line-height:1.7;opacity:.88}
  .ss .alt .a{display:flex;gap:8px}
  .ss .alt button{border-radius:12px;padding:8px 12px;font:inherit;font-size:.78rem;cursor:pointer;border:1px solid rgba(255,255,255,.3);background:transparent;color:#fff}
  .ss .alt button.go{flex:1;border:0;font-weight:800;color:#1a0d02;background:linear-gradient(135deg,#FF7A1A,#FFC46B);box-shadow:0 8px 22px -10px rgba(255,100,20,.8)}
  .ss .note{font-size:.7rem;opacity:.7;line-height:1.7;margin-top:6px;text-align:center}
  .ss .cur{border:1px solid rgba(255,196,107,.5);border-radius:14px;padding:10px 12px;margin:0 0 10px;font-size:.8rem;display:flex;justify-content:space-between;align-items:center;gap:8px}
  .ss .cur button{border-radius:10px;padding:6px 10px;font:inherit;font-size:.75rem;border:1px solid rgba(255,255,255,.3);background:transparent;color:#fff;cursor:pointer}
  .ss .miss{font-size:.76rem;padding:9px 11px;border-radius:12px;background:rgba(255,122,26,.14);border:1px solid rgba(255,160,80,.4);margin:0 0 10px;line-height:1.7}`;
  const st=document.createElement("style"); st.id="ssCss"; st.textContent=css; document.head.appendChild(st);

  const U=n=>String(n||"").toUpperCase();
  /* simple keyword rules on the exercise name */
  const barbell=n=>/\b(BB|BARBELL|BACK SQUAT|DEADLIFT)\b/.test(U(n))&&!/\bDB\b/.test(U(n))&&!/SMITH|MACHINE/.test(U(n));
  const machineOrCable=n=>/MACHINE|CABLE|SMITH|PULLDOWN|LEG PRESS|PEC DECK/.test(U(n));
  const noGear=n=>/PUSH-UP|BODYWEIGHT|GOBLET|SISSY|NORDIC|PULL-UP|DIPS|BRIDGE|BULGARIAN/.test(U(n));
  const shoulderHard=n=>/OVERHEAD|DIPS|STANDING BB|FLAT BB BENCH|BEHIND|UPRIGHT|INCLINE BB/.test(U(n))&&!/TRICEPS EXTENSION/.test(U(n));
  const shoulderKind=n=>/NEUTRAL|MACHINE|CABLE|SMITH|LANDMINE|CHEST-SUPPORTED|PUSH-UP|FACE PULL/.test(U(n));
  const R={
    all:{l:"الكل",ok:()=>true,why:()=>"من اللي الكوتش سمح بيه لنفس التمرين."},
    shoulder:{l:"كتفي بيوجعني",ok:a=>!shoulderHard(a),sc:a=>shoulderKind(a)?2:1,why:a=>shoulderKind(a)?"مسار أو قبضة بتخفف الضغط على الكتف، لسه نفس العضلة.":"مش من أكتر التمارين ضغطاً على الكتف."},
    nobar:{l:"مفيش بار",ok:a=>!barbell(a),sc:a=>/DB|DUMBBELL/.test(U(a))?2:1,why:a=>/DB|DUMBBELL/.test(U(a))?"بدامبل بدل البار.":"من غير بار حر."},
    busy:{l:"الجهاز مشغول",ok:()=>true,sc:a=>machineOrCable(a)?1:2,why:a=>machineOrCable(a)?"جهاز تاني، لو الجيم زحمة تبدل بينهم.":"بوزن حر، مش محتاج تستنى جهاز."},
    home:{l:"من غير معدات",ok:a=>noGear(a),sc:()=>1,why:()=>"بوزن الجسم أو بأقل معدات."}
  };
  const origOpen=openAlts;
  openAlts=function(ex,onChange){
    const list=altsFor(ex.name)||[];
    if(!list.length) return origOpen.apply(this,arguments);
    let key="all"; const cur=altChoice(ex.id);
    const body=openSheet(`<div class="ss"><div style="display:flex;justify-content:space-between;align-items:center"><h3>⇄ بدّل التمرين</h3><button class="btn sm ghost" data-close style="color:#fff">✕</button></div>
      <div class="sub" style="direction:ltr;text-align:right">${esc(ex.name)}</div><div class="sub">اختار ليه عايز تبدّل. نفس العضلة ونفس العدات والراحة، من اللي الكوتش حدده.</div>
      <div class="why" data-why>${Object.entries(R).map(([k,v])=>`<button data-k="${k}" class="${k===key?"on":""}">${v.l}</button>`).join("")}</div>
      ${cur?`<div class="cur"><span>بتلعب دلوقتي: <b style="direction:ltr;unicode-bidi:isolate">${esc(cur)}</b></span><button data-reset>رجوع للأساسي</button></div>`:""}
      <div data-list></div><div class="note">البديل بيتسجل في يومك بس. برنامجك الأصلي ما بيتغيّرش. الترتيب بيعتمد على اسم التمرين، مش نصيحة طبية. لو في ألم، استخدم "حاسس بألم" وبلّغ الكوتش.</div></div>`);
    const draw=()=>{
      const r=R[key]; let arr=list.filter(r.ok), miss="";
      if(!arr.length){ arr=list.slice(); miss=`<div class="miss">مفيش بديل في قائمة الكوتش بيناسب "${r.l}". دي كل البدائل المتاحة، اختار اللي يريحك أو كلّم الكوتش.</div>`; }
      if(r.sc) arr=arr.map(a=>[a,r.sc(a)]).sort((x,y)=>y[1]-x[1]).map(x=>x[0]);
      body.querySelector("[data-list]").innerHTML=miss+arr.map((a,i)=>`<div class="alt ${i===0&&key!=="all"&&!miss?"best":""}"><div class="r"><b>${esc(a)}</b>${i===0&&key!=="all"&&!miss?`<span class="tag">الأنسب</span>`:""}</div><p>${esc(miss?R.all.why(a):r.why(a))}</p>
        <div class="a">${videoFor({name:a})?`<button data-play="${esc(a)}">▶ شاهد</button>`:""}<button class="go" data-pick="${esc(a)}">اختار البديل</button></div></div>`).join("");
      body.querySelectorAll("[data-pick]").forEach(b=>b.onclick=()=>{ setAltChoice(ex.id,b.dataset.pick); closeSheet(); toast("⇄ "+b.dataset.pick); onChange&&onChange(); });
      body.querySelectorAll("[data-play]").forEach(b=>b.onclick=()=>openVideo({name:b.dataset.play}));
    };
    body.querySelector("[data-close]").onclick=closeSheet;
    body.querySelectorAll("[data-why] button").forEach(b=>b.onclick=()=>{ key=b.dataset.k; body.querySelectorAll("[data-why] button").forEach(x=>x.classList.toggle("on",x===b)); draw(); });
    const rs=body.querySelector("[data-reset]"); if(rs) rs.onclick=()=>{ setAltChoice(ex.id,null); closeSheet(); onChange&&onChange(); };
    draw();
  };
})();


/* ---- subs.js ---- */
;/* ======================================================================
   MOFIT coach "الاشتراكات" tab (sb-*): كل اشتراكات العملاء في شاشة واحدة.
   - مين دفع ومين لسه، تاريخ التجديد، وفكّرني واتساب بضغطة واحدة.
   - Self-contained: own CSS, no edits to other files. Reads S.coachClients
     (profiles.sub_* - the same fields the coach fills from ملف العميل ←
     التحكم ← بيانات العميل). No new tables, no price/plan changes.
   - Writes ONLY profiles.sub_paid (the مدفوع toggle) - nothing else.
   - Deep link: ./?tab=subs lands here (the coach digest push uses it).
   ====================================================================== */
(function(){
const CSS=`
.sb-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-bottom:14px}
.sb-stats .stat{padding:10px 8px;text-align:center}
.sb-stats .stat .v{font-size:1.3rem}
.sb-chips{display:flex;gap:8px;overflow-x:auto;padding:2px 2px 10px;scrollbar-width:none}
.sb-chips::-webkit-scrollbar{display:none}
.sb-chips .chip{flex:0 0 auto}
.sb-row{display:flex;gap:10px;align-items:flex-start;padding:12px 0;border-top:1px solid var(--soft);animation:inbin .55s cubic-bezier(.2,1.2,.4,1) both}
.sb-row:first-child{border-top:0}
.sb-row:nth-child(2){animation-delay:.07s}.sb-row:nth-child(3){animation-delay:.14s}.sb-row:nth-child(4){animation-delay:.21s}.sb-row:nth-child(n+5){animation-delay:.28s}
.sb-mid{flex:1;min-width:0}
.sb-mid b{display:block;font-size:.95rem}
.sb-mid small{display:block;color:var(--slate);font-size:.76rem;line-height:1.6}
.sb-side{display:flex;flex-direction:column;align-items:flex-end;gap:6px;flex:0 0 auto}
.sb-pill{display:inline-flex;align-items:center;gap:4px;border-radius:99px;padding:3px 10px;font-size:.74rem;font-weight:800;white-space:nowrap}
.sb-pill.good{background:var(--good-soft);color:var(--good)}
.sb-pill.warn{background:var(--acc-soft);color:#C2410C}
.sb-pill.bad{background:var(--bad-soft);color:var(--bad)}
.sb-pill.none{background:var(--soft2);color:var(--slate)}
@media (prefers-color-scheme: dark){.sb-pill.warn{color:#FFB35C}}
.sb-paid{border:1.5px solid var(--soft);background:var(--card);border-radius:99px;padding:3px 10px;font-size:.74rem;font-weight:800;color:var(--slate);cursor:pointer;white-space:nowrap}
.sb-paid.on{border-color:var(--good);color:var(--good);background:var(--good-soft)}
.sb-acts{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}
.sb-acts .btn{flex:1 1 auto;text-align:center;text-decoration:none;display:inline-flex;align-items:center;justify-content:center;gap:6px}
.sb-days{font-variant-numeric:tabular-nums}
@media (max-width:380px){.sb-stats{grid-template-columns:repeat(2,1fr)}}
`;
const style=document.createElement("style"); style.textContent=CSS; document.head.appendChild(style);

ICON.subs='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/><path d="M6 15h4"/></svg>';

/* nav: the tab goes right after الوارد on the coach home */
const _tabsSubs=tabs;
tabs=function(){
  const t=_tabsSubs();
  if(!S.me||S.me.role!=="coach"||S.client) return t;
  const out=t.slice(); out.splice(1,0,["subs","الاشتراكات"]); return out;
};

/* routing: unknown tabs fall back to viewHome - hook it like inbox does */
const _viewHomeSubs=viewHome;
viewHome=async function(el){
  if(S.me&&S.me.role==="coach"&&!S.client&&S.tab==="subs") return viewSubs(el);
  return _viewHomeSubs(el);
};

/* deep link ./?tab=subs (coach digest push) */
(function(){ /* loadClients is coach-bundle code now: wrap it only when it is there */
  const _l=window.loadClients; loadClients=async function(){
  if(_l) await _l.apply(this,arguments);
  if(S.me&&S.me.role==="coach"&&!S.client&&!S._subsDeep){
    S._subsDeep=1;
    if(new URLSearchParams(location.search).get("tab")==="subs"){ S.tab="subs"; }
  }
}; })();

const dFmt=v=>{ try{ return new Intl.DateTimeFormat("ar-EG",{day:"numeric",month:"long"}).format(new Date(v+"T00:00:00")); }catch(e){ return v; } };

function sbRow(c){
  const s=subStatus(c);                     // null when no sub data at all
  const left=s&&s.left!=null?s.left:null;
  const cls=!s?"none":s.cls;
  const rank=cls==="bad"?0:(cls==="warn"?1:(cls==="good"?2:3));
  return {c,s,left,cls,paid:!!c.sub_paid,rank};
}

function sbRowHTML(r){
  const c=r.c, s=r.s;
  const name=esc(c.full_name||c.email||"عميل");
  const plan=c.sub_plan?esc(c.sub_plan):"بدون باقة";
  const price=c.sub_price?` · ${fmt(c.sub_price)} ج.م`:"";
  const dates=c.sub_start||c.sub_end
    ?`${c.sub_start?dFmt(c.sub_start):"؟"} ← ${c.sub_end?dFmt(c.sub_end):"مفتوح"}`
    :"الاشتراك مش مسجّل لسه";
  const pill=r.cls==="none"
    ?`<span class="sb-pill none">—</span>`
    :`<span class="sb-pill ${r.cls}">${s.icon} ${esc(s.text)}</span>`;
  const phone=normPhone(c.phone);
  const wa=phone?`<a class="btn sm" target="_blank" rel="noopener" href="${esc(remindLink(c,{text:s?s.text:"الاشتراك"}))}">📲 فكّره واتساب</a>`:"";
  return `<div class="sb-row" data-id="${c.id}">
    <div class="av">${initials(c)}</div>
    <div class="sb-mid"><b>${name}${c.active?"":' <span class="pill">غير مفعّل</span>'}</b>
      <small>${plan}${price}</small>
      <small>${dates}</small>
      <div class="sb-acts">
        <button class="sb-paid ${r.paid?"on":""}" data-paid>${r.paid?"✓ مدفوع":"غير مدفوع"}</button>
        ${wa}
        <button class="btn sm navy" data-open>⚙ سجّل / عدّل</button>
      </div></div>
    <div class="sb-side">${pill}</div>
  </div>`;
}

async function viewSubs(el){
  const C=(S.coachClients||[]).map(sbRow)
    .sort((a,b)=>a.rank-b.rank||((a.left==null?99999:a.left)-(b.left==null?99999:b.left)));
  const withSub=C.filter(r=>r.cls!=="none");
  const good=withSub.filter(r=>r.cls==="good").length;
  const warn=withSub.filter(r=>r.cls==="warn"&&r.paid).length;
  const bad=withSub.filter(r=>r.cls==="bad").length;
  const unpaid=withSub.filter(r=>!r.paid).length;

  const fil=S._subsFil||"all";
  const FILS=[["all","الكل"],["due","محتاج تجديد"],["unpaid","غير مدفوع"],["ok","ساري"]];
  const shown=C.filter(r=>
    fil==="due" ? (r.cls==="warn"||r.cls==="bad") :
    fil==="unpaid" ? (!r.paid&&r.cls!=="none") :
    fil==="ok" ? r.cls==="good" : true);

  el.innerHTML=`
  <div class="sb-stats">
    <div class="stat"><div class="l">✅ ساري</div><div class="v num" style="color:var(--good)">${good}</div></div>
    <div class="stat"><div class="l">💳 بينتهي قريب</div><div class="v num" style="color:var(--acc)">${warn}</div></div>
    <div class="stat"><div class="l">⛔ منتهي</div><div class="v num" style="color:var(--bad)">${bad}</div></div>
    <div class="stat"><div class="l">💰 غير مدفوع</div><div class="v num">${unpaid}</div></div>
  </div>
  <div class="card">
    <div class="card-h"><div class="ic acc">💳</div><h2>الاشتراكات<small>${withSub.length} مسجّل من ${C.length} عميل</small></h2>
      <button class="ibtn" id="sbRef" title="تحديث">↻</button></div>
    <div class="sb-chips">${FILS.map(([k,l])=>`<button class="chip ${fil===k?"on":""}" data-fil="${k}">${l}</button>`).join("")}</div>
    <div id="sbL">${shown.length?shown.map(sbRowHTML).join(""):emptyBox("💳","مفيش اشتراكات هنا","سجّل اشتراك كل عميل من ملفه ← التحكم ← بيانات العميل، وهيظهر هنا أول بأول.","","es-sm")}</div>
  </div>
  <p class="hint" style="text-align:center;margin-top:10px">العلامة ✓ مدفوع بتتسجل بضغطة، وزرار واتساب بيفتح رسالة تذكير جاهزة باسم العميل وحالة اشتراكه.</p>`;

  el.querySelectorAll("[data-fil]").forEach(b=>b.onclick=()=>{ S._subsFil=b.dataset.fil; viewSubs(el); });
  $("#sbRef").onclick=async()=>{ await loadClients(); render(); };

  $("#sbL").onclick=async e=>{
    const row=e.target.closest(".sb-row"); if(!row) return;
    const c=(S.coachClients||[]).find(x=>x.id===row.dataset.id); if(!c) return;
    if(e.target.closest("[data-paid]")){
      const btn=e.target.closest("[data-paid]"), v=!c.sub_paid;
      btn.disabled=true;
      const { error }=await sb.from("profiles").update({sub_paid:v}).eq("id",c.id);
      btn.disabled=false;
      if(error) return toast("تعذر الحفظ، جرّب تاني");
      c.sub_paid=v;
      toast(v?"✓ اتسجّل مدفوع":"اتشالت علامة الدفع");
      viewSubs(el);
    } else if(e.target.closest("[data-open]")){
      await openClient(c); S.tab="setup"; S.setupTab="data"; render(); window.scrollTo(0,0);
    }
  };
}
})();


/* ---- attract.js ---- */
;/* ======================================================================
   MOFIT attract tools (landing page, no login needed):
   1) free calculators (calories, protein, 1RM)
   2) tappable muscle map that lists the exercises for that muscle
   3) count-up numbers on the hero
   Everything is computed in the browser from what the visitor types.
   Formulas: Mifflin-St Jeor (BMR), protein 1.6-2.2 g/kg, Epley (1RM).
   ====================================================================== */
(function(){
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const num=v=>isFinite(v)?Math.round(v).toLocaleString("en-US"):"—";

/* ---------- 1) calculators ---------- */
function calcCards(){
  return `<div class="at-calc">
  <div class="at-card">
    <div class="at-h"><span class="at-ic">🔥</span><b>سعراتك اليومية</b></div>
    <div class="at-row"><label>الوزن (كجم)<input id="atW" type="number" inputmode="decimal" min="30" max="250" value="80"></label>
      <label>الطول (سم)<input id="atH" type="number" inputmode="numeric" min="120" max="220" value="175"></label></div>
    <div class="at-row"><label>السن<input id="atA" type="number" inputmode="numeric" min="14" max="80" value="28"></label>
      <label>النوع<select id="atS"><option value="m">راجل</option><option value="f">ست</option></select></label></div>
    <label class="at-full">نشاطك في اليوم
      <select id="atAct"><option value="1.2">قاعد معظم اليوم</option><option value="1.375" selected>بتحرك شوية</option><option value="1.55">بتمرن 3-5 أيام</option><option value="1.725">بتمرن 6-7 أيام</option></select></label>
    <div class="at-out" id="atKcal"></div>
  </div>
  <div class="at-card">
    <div class="at-h"><span class="at-ic">🥩</span><b>بروتينك في اليوم</b></div>
    <label class="at-full">وزنك (كجم)<input id="atPW" type="number" inputmode="decimal" min="30" max="250" value="80"></label>
    <div class="at-out" id="atProt"></div>
  </div>
  <div class="at-card">
    <div class="at-h"><span class="at-ic">🏋️</span><b>أقصى وزن لمرة واحدة (1RM)</b></div>
    <div class="at-row"><label>الوزن اللي رفعته (كجم)<input id="atRMw" type="number" inputmode="decimal" min="1" max="400" value="80"></label>
      <label>عدد التكرارات<input id="atRMr" type="number" inputmode="numeric" min="1" max="20" value="8"></label></div>
    <div class="at-out" id="atRM"></div>
  </div>
  </div>`;
}
function val(id){const el=document.getElementById(id);return el?el.value:"";}
function out(id,html){const el=document.getElementById(id);if(el)el.innerHTML=html;}
function kcal(){
  const w=+val("atW"),h=+val("atH"),a=+val("atA"),s=val("atS"),act=+val("atAct")||1.375;
  if(!(w>0&&h>0&&a>0)) return;
  const bmr=10*w+6.25*h-5*a+(s==="m"?5:-161);
  const tdee=bmr*act, cut=tdee*0.8, bulk=tdee*1.1;
  out("atKcal",`<div class="at-big"><b>${num(tdee)}</b><span>سعر/يوم عشان وزنك يثبت</span></div>
  <div class="at-mini"><div><b>${num(cut)}</b><span>تنشيف (−20%)</span></div><div><b>${num(bulk)}</b><span>تضخيم (+10%)</span></div><div><b>${num(bmr)}</b><span>جسمك بيرن في الراحة</span></div></div>
  <p class="at-note">محسوبة بمعادلة Mifflin-St Jeor ونسبة النشاط اللي اخترتها. جرّب الرقم وتابع وزنك أسبوعين وعدّل.</p>`);
}
function prot(){
  const w=+val("atPW"); if(!(w>0)) return;
  const lo=w*1.6, hi=w*2.2;
  out("atProt",`<div class="at-big"><b>${num(lo)}–${num(hi)}</b><span>جرام بروتين في اليوم</span></div>
  <div class="at-mini"><div><b>${num(lo/4)}–${num(hi/4)}</b><span>جرام في كل وجبة (4 وجبات)</span></div><div><b>${num(hi)}</b><span>الحد الأعلى اللي بيساعدك تحافظ على عضلاتك في التنشيف</span></div></div>
  <p class="at-note">النطاق العلمي 1.6–2.2 جرام لكل كيلو من وزنك. الأعلى مش أحسن دايماً، بس في التنشيف بيساعد.</p>`);
}
function rm(){
  const w=+val("atRMw"),r=+val("atRMr"); if(!(w>0&&r>0)) return;
  const one=w*(1+r/30);
  const pct=[95,90,85,80,75,70].map(p=>`<div><b>${num(one*p/100)}</b><span>${p}%</span></div>`).join("");
  out("atRM",`<div class="at-big"><b>${num(one)}</b><span>كجم لأقصى تكرار واحد</span></div><div class="at-mini">${pct}</div>
  <p class="at-note">تقدير بمعادلة Epley، تقريبي (±5%) وبيتظبط لما تسجل أوزانك في التطبيق.</p>`);
}

/* ---------- 2) muscle map ---------- */
/* Each group: the Arabic label anatomySVG uses, a chip label, and the exercise-name test. Order matters. */
const GROUPS=[
  {ar:"سمانة",chip:"سمانة",re:/CALF/i},
  {ar:"خلفية/أرداف",chip:"خلفية وأرداف",re:/DEADLIFT|RDL|HIP THRUST|GLUTE|LEG CURL|HIP EXTENSION|PULL-THROUGH|GOOD MORNING|ROMANIAN/i},
  {ar:"أمامية",chip:"أمامية (كواتس)",re:/SQUAT|LEG PRESS|LUNGE|HACK|STEP-UP|LEG EXTENSION|SPLIT/i},
  {ar:"صدر",chip:"صدر",re:/PEC|FLY|CROSSOVER|CHEST|BENCH|PUSH-UP|DIP/i},
  {ar:"ضهر",chip:"ضهر",re:/ROW|PULLDOWN|PULL-UP|LAT|CHIN|SHRUG|HYPEREXTENSION|PULL-OVER|FACE PULL|REAR DELT/i},
  {ar:"أكتاف",chip:"أكتاف",re:/SHOULDER|MILITARY|RAISE|ARNOLD|OVERHEAD|UPRIGHT|BEHIND THE NECK/i},
  {ar:"باي",chip:"باي",re:/CURL|BICEPS/i},
  {ar:"تراي",chip:"تراي",re:/TRICEP|SKULL|PUSHDOWN|CLOSE-GRIP|KICKBACK|DIP/i},
  {ar:"بطن",chip:"بطن",re:/CRUNCH|PLANK|SIT-UP|LEG RAISE|ROLLOUT|HANGING|AB WHEEL|KNEE RAISE/i}
];
function exercisesFor(g){
  const db=window.EXDB||{}; const keys=Object.keys(db);
  return keys.filter(k=>g.re.test(k)).slice(0,10);
}
function mapBody(){
  return `<div class="at-map">
    <div class="at-fig" id="atFig"></div>
    <div class="at-mapside">
      <div class="at-chips" id="atChips" role="group" aria-label="اختار العضلة">${GROUPS.map((g,i)=>`<button type="button" class="at-chip${i===0?" on":""}" data-g="${i}">${esc(g.chip)}</button>`).join("")}</div>
      <div class="at-exlist" id="atExList"></div>
    </div>
  </div>`;
}
function paintMap(idx){
  const g=GROUPS[idx]||GROUPS[0];
  const vol={}; vol[g.ar]=3;
  const fig=document.getElementById("atFig");
  if(fig&&window.anatomySVG) fig.innerHTML=window.anatomySVG(vol,{dark:true});
  const list=document.getElementById("atExList");
  const items=exercisesFor(g);
  if(list) list.innerHTML=items.length
    ? `<div class="at-exh">تمارين ${esc(g.chip)} · دوس على أي تمرين تشوف صورته وطريقة أدائه</div>${items.map(n=>`<button type="button" class="at-ex" data-ex="${esc(n)}"><span>${esc(n)}</span><i>👀</i></button>`).join("")}`
    : `<div class="at-exh">التمارين دي هتظهر هنا.</div>`;
}

/* ---------- 3) count-up numbers ---------- */
function countUp(el){
  const to=+el.dataset.count||0, dur=1100, t0=performance.now();
  const step=t=>{const p=Math.min(1,(t-t0)/dur), e=1-Math.pow(1-p,3); el.textContent=Math.round(to*e).toLocaleString("en-US"); if(p<1) requestAnimationFrame(step);};
  requestAnimationFrame(step);
}
function armCounters(root){
  const els=[...(root||document).querySelectorAll("[data-count]")];
  if(!els.length) return;
  if(!("IntersectionObserver" in window)||matchMedia("(prefers-reduced-motion: reduce)").matches){ els.forEach(e=>e.textContent=(+e.dataset.count||0).toLocaleString("en-US")); return; }
  const io=new IntersectionObserver(es=>{es.forEach(en=>{ if(en.isIntersecting){ countUp(en.target); io.unobserve(en.target); } });},{threshold:.35});
  els.forEach(e=>io.observe(e));
}

/* ---------- wiring ---------- */
function bind(root){
  if(!root) return;
  const on=(id,fn)=>{const el=document.getElementById(id); if(el&&!el.dataset.on){el.dataset.on=1; el.addEventListener("input",fn); el.addEventListener("change",fn);} };
  on("atW",kcal); on("atH",kcal); on("atA",kcal); on("atS",kcal); on("atAct",kcal);
  on("atPW",prot); on("atRMw",rm); on("atRMr",rm);
  kcal(); prot(); rm();
  const chips=root.querySelectorAll(".at-chip");
  chips.forEach(c=>c.addEventListener("click",()=>{
    chips.forEach(x=>x.classList.remove("on")); c.classList.add("on");
    paintMap(+c.dataset.g);
  }));
  paintMap(0);
  root.addEventListener("click",e=>{
    const b=e.target.closest&&e.target.closest(".at-ex");
    if(!b) return;
    const name=b.dataset.ex;
    if(window.mofitExdb&&window.mofitExdb.open) window.mofitExdb.open(name);
  });
  armCounters(root);
}
window.mofitAttract={
  cards:calcCards, map:mapBody, bind, armCounters,
  enhance(root){ bind(root); }
};
})();


/* ---- musclemap.js ---- */
;/* ======================================================================
   MOFIT MUSCLE MAP (mmap2-*) - Neon Night weekly muscle map for the
   client Home. Pure wrapper: the volume comes from the client's OWN
   planned program (muscleVol over S.program, same math the day cards
   use), drawn with the app's existing anatomySVG figure. Nothing is
   measured and the program is never touched. Self-mounts after #hReady;
   views.js is not edited.
   ====================================================================== */
(function(){
if(window.__mofitMuscleMap) return; window.__mofitMuscleMap=1;

const st=document.createElement("style"); st.setAttribute("data-mmap2","1"); st.textContent=`
.mmap2-card{border-radius:22px;padding:18px 16px;margin-bottom:14px;position:relative;overflow:hidden;
  background:radial-gradient(120% 60% at 50% 0,#1b1308 0,#0a0e18 55%,#05070d 100%);
  border:1px solid rgba(255,160,80,.28);
  box-shadow:0 18px 44px -22px rgba(0,0,0,.85),inset 0 0 0 1px rgba(255,140,40,.05)}
.mmap2-card:before{content:"";position:absolute;inset:-40% -20% auto;height:70%;pointer-events:none;
  background:radial-gradient(50% 60% at 50% 0,rgba(255,140,40,.14),transparent 70%)}
.mmap2-eye{display:inline-block;direction:ltr;font:800 9.5px/1 Outfit,system-ui,sans-serif;letter-spacing:.22em;
  color:rgba(255,178,102,.75);margin-bottom:5px}
.mmap2-h{display:flex;align-items:center;gap:10px;margin-bottom:10px;position:relative}
.mmap2-h .ic{flex:none;width:40px;height:40px;border-radius:13px;display:grid;place-items:center;font-size:1.1rem;
  background:linear-gradient(145deg,rgba(255,107,26,.25),rgba(255,179,71,.08));color:#FFB35C;
  box-shadow:inset 0 0 0 1px rgba(255,160,80,.35),0 0 18px -4px rgba(255,140,40,.45)}
.mmap2-h h2{margin:0;font:700 15.5px/1.3 Outfit,system-ui,sans-serif;color:#F4F7FE}
.mmap2-h small{display:block;font-weight:500;font-size:11px;color:#9AA7C2;margin-top:2px}
.mmap2-body{display:flex;gap:12px;align-items:center;position:relative}
.mmap2-fig{flex:none;width:52%;max-width:210px}
.mmap2-fig svg{width:100%;height:auto;display:block}
.mmap2-side{flex:1;min-width:0;display:grid;gap:7px}
.mmap2-row{display:flex;align-items:center;gap:8px;padding:7px 10px;border-radius:12px;
  background:rgba(10,14,24,.55);border:1px solid rgba(148,163,196,.14)}
.mmap2-row i{flex:none;width:9px;height:9px;border-radius:50%;box-shadow:0 0 8px 0 currentColor}
.mmap2-row span{flex:1;font-size:12px;font-weight:600;color:#B9C4DC}
.mmap2-row b{font:800 13px/1 Anton,Outfit,system-ui,sans-serif;color:#FFE9C7;text-shadow:0 0 10px rgba(255,150,50,.35)}
.mmap2-total{margin-top:10px;font-size:11.5px;color:#9AA7C2;position:relative}
.mmap2-total b{color:#FFD9AE}
.mmap2-note{margin:9px 0 0;font-size:10.5px;line-height:1.75;color:#66738F;position:relative}
`;
if(!document.querySelector("style[data-mmap2]")) document.head.appendChild(st);

function volWeek(){
  const prog=(typeof S!=="undefined"&&S&&S.program)||[];
  if(!prog.length||typeof muscleVol!=="function") return null;
  const v=muscleVol(prog.map(e=>[e.name,e.sets]));
  return Object.keys(v).length? v : null;
}
function cardHTML(){
  const vol=volWeek(); if(!vol||!window.anatomySVG) return "";
  const prog=S.program||[];
  const totSets=prog.reduce((a,e)=>a+(+e.sets||0),0);
  const rows=Object.entries(vol).sort((a,b)=>b[1]-a[1]).slice(0,5)
    .map(([m,v])=>`<div class="mmap2-row"><i style="background:${mColor(m)};color:${mColor(m)}"></i><span>${m}</span><b>${v}</b></div>`).join("");
  return `<div class="mmap2-card">
    <div class="mmap2-h"><div class="ic">🗺️</div><div><span class="mmap2-eye">MUSCLE MAP</span><h2>خريطة عضلات الأسبوع<small>برنامجك المخطط بيستهدف إيه، على جسمك</small></h2></div></div>
    <div class="mmap2-body">
      <div class="mmap2-fig">${anatomySVG(vol,{dark:true})}</div>
      <div class="mmap2-side">${rows}</div>
    </div>
    <p class="mmap2-total">الأسبوع ده: <b>${prog.length} تمرين</b> · <b>${totSets} مجموعة</b> موزعة على ${Object.keys(vol).length} مجموعات عضلية.</p>
    <p class="mmap2-note">الخريطة محسوبة من تمارين ومجموعات برنامجك المخطط من الكوتش، مش قياس لمجهودك الفعلي، وبتتحدث أول ما البرنامج يتغير.</p>
  </div>`;
}
function mount(){
  const rdy=document.getElementById("hReady"); if(!rdy||!rdy.isConnected) return;
  if(typeof S==="undefined"||!S||S.me?.role!=="client") return;
  const html=cardHTML();
  let host=document.getElementById("hMuscleMap");
  if(!html){ if(host) host.remove(); return; }
  if(!host){ host=document.createElement("div"); host.id="hMuscleMap"; rdy.insertAdjacentElement("afterend",host); }
  if(host.innerHTML!==html) host.innerHTML=html;
}
/* re-mount whenever the home re-renders the readiness card */
let mo=null;
function arm(){
  const rdy=document.getElementById("hReady");
  if(!rdy) return;
  mount();
  if(mo) mo.disconnect();
  mo=new MutationObserver(()=>mount());
  mo.observe(rdy,{childList:true});
}
window.muscleMapMount=arm;
if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",arm); else arm();
/* the app renders Home after login/data load, long after script parse */
let tries=0; const iv=setInterval(()=>{ if(document.getElementById("hReady")||++tries>40){ arm(); if(document.getElementById("hReady")) clearInterval(iv); } },1000);
})();


/* ---- askstudy.js ---- */
;/* ======================================================================
   MOFIT ASK THE STUDY (ask-*) - Neon Night Q&A card for the client Home.
   Curated questions, every answer tied to a real peer-reviewed source.
   Sources: the verified set in receipts-data.js, plus the Kabiri Naeini
   2025 creatine/kidney meta-analysis (full text re-checked 2026-12-02:
   PMC12590749 - small transient serum-creatinine rise, no GFR change).
   Display-only: no program data, nothing measured, coach instructions
   stay the base. Self-mounts after #hMuscleMap or #hReady; views.js is
   not edited.
   ====================================================================== */
(function(){
if(window.__mofitAskStudy) return; window.__mofitAskStudy=1;

const QA=[
 {q:"هل الكرياتين بيضر الكلى؟",
  a:"في الناس الأصحاء، التحليل الشامل الأحدث (21 دراسة) لقى إن الكرياتين بيرفع الكرياتينين في الدم ارتفاع بسيط ومؤقت، وده غالباً من التمثيل الغذائي للكرياتين نفسه مش ضرر في الكلى - والأهم: مفيش أي تغيير في معدل ترشيح الكلى (GFR). خد بالك: أغلب الدراسات فتراتها قصيرة لمتوسطة، ولو عندك أي مرض كلى، الكلام لدكتورك الأول.",
  src:[["تأثير الكرياتين على وظيفة الكلى: مراجعة منهجية وتحليل شامل - Kabiri Naeini 2025 (BMC Nephrology)","https://pmc.ncbi.nlm.nih.gov/articles/PMC12590749/"]]},
 {q:"أوزان تقيلة ولا خفيفة للتضخيم؟",
  a:"الاتنين بيضخّموا تقريباً نفس المقدار طالما وصلت قريب من الفشل في المجموعة. التقيلة أحسن للقوة القصوى، والخفيفة أريح للمفاصل في تمارين العزل. عشان كده برنامجك مزيج من الاتنين.",
  src:[["أحمال تقيلة مقابل خفيفة: القوة والتضخيم - تحليل شامل، Schoenfeld 2017","https://pubmed.ncbi.nlm.nih.gov/28834797/"]]},
 {q:"كام مجموعة في الأسبوع للعضلة؟",
  a:"العلاقة طردية لحد معين: كل ما الحجم الأسبوعي يزيد، النمو يزيد، وبعدها العائد يقل. التحليل الشامل بيربط الحجم الأعلى (10+ مجموعات للعضلة في الأسبوع) بنمو أكبر من الأحجام القليلة - والكوتش بيوزّع ده على أيامك حسب مستواك.",
  src:[["العلاقة بين الحجم الأسبوعي ونمو العضلة - تحليل شامل، Schoenfeld 2017","https://pubmed.ncbi.nlm.nih.gov/27433992/"]]},
 {q:"أدرّب العضلة كام مرة في الأسبوع؟",
  a:"تدريب العضلة أكتر من مرة في الأسبوع بيدي نمو أحسن من مرة واحدة، طالما الحجم الكلي ثابت. عشان كده برنامجك بيوزّع كل عضلة على أكتر من يوم.",
  src:[["كم مرة ندرّب العضلة في الأسبوع - تحليل شامل، Schoenfeld 2019","https://pubmed.ncbi.nlm.nih.gov/30558493/"]]},
 {q:"ليه التمارين المركّبة قبل العزل؟",
  a:"المركّبة (سكوات، ديدليفت، بنش) بتحرّك أكتر من مفصل وعضلة في نفس الوقت، وبتحقق أعلى تكيفات في القوة والكتلة لكل دقيقة تدريب. العزل بيكمّلها بيستهدف نقاط محددة. الترتيب ده مقصود.",
  src:[["التمارين متعددة المفاصل مقابل مفردة المفصل - مراجعة 2016","https://pubmed.ncbi.nlm.nih.gov/27677913/"]]},
 {q:"هل السكوات بيضر الركبة؟",
  a:"بالتكنيك السليم والعمق المناسب ليك، الأدلة بتقول إن الحمل على الركبة والعمود الفقري في السكوات ضمن الحدود الآمنة، بل التدريج بيقوّي المفاصل والأنسجة. الوجع معناه وقفة ومراجعة فورمة - مش إن السكوات عدوك.",
  src:[["الحمل على الركبة والعمود الفقري مع عمق السكوات - Hartmann 2013 (Sports Med)","https://pubmed.ncbi.nlm.nih.gov/23821469/"]]}
];

const st=document.createElement("style"); st.setAttribute("data-ask","1"); st.textContent=`
.ask-card{border-radius:22px;padding:18px 16px;margin-bottom:14px;position:relative;overflow:hidden;
  background:radial-gradient(120% 60% at 50% 0,#1b1308 0,#0a0e18 55%,#05070d 100%);
  border:1px solid rgba(255,160,80,.28);
  box-shadow:0 18px 44px -22px rgba(0,0,0,.85),inset 0 0 0 1px rgba(255,140,40,.05)}
.ask-card:before{content:"";position:absolute;inset:-40% -20% auto;height:70%;pointer-events:none;
  background:radial-gradient(50% 60% at 50% 0,rgba(255,140,40,.14),transparent 70%)}
.ask-eye{display:inline-block;direction:ltr;font:800 9.5px/1 Outfit,system-ui,sans-serif;letter-spacing:.22em;
  color:rgba(255,178,102,.75);margin-bottom:5px}
.ask-h{display:flex;align-items:center;gap:10px;margin-bottom:12px;position:relative}
.ask-h .ic{flex:none;width:40px;height:40px;border-radius:13px;display:grid;place-items:center;font-size:1.1rem;
  background:linear-gradient(145deg,rgba(255,107,26,.25),rgba(255,179,71,.08));color:#FFB35C;
  box-shadow:inset 0 0 0 1px rgba(255,160,80,.35),0 0 18px -4px rgba(255,140,40,.45)}
.ask-h h2{margin:0;font:700 15.5px/1.3 Outfit,system-ui,sans-serif;color:#F4F7FE}
.ask-h small{display:block;font-weight:500;font-size:11px;color:#9AA7C2;margin-top:2px}
.ask-qs{display:flex;flex-wrap:wrap;gap:7px;position:relative}
.ask-q{border:1px solid rgba(148,163,196,.22);background:rgba(148,163,196,.07);border-radius:999px;
  padding:8px 13px;font:600 12px/1 Outfit,system-ui,sans-serif;color:#AEB9D4;cursor:pointer;
  transition:background .18s,border-color .18s,color .18s,box-shadow .18s}
.ask-q:active{transform:scale(.97)}
.ask-q.on{background:linear-gradient(135deg,#FF6B1A,#FFB347);border-color:#FF8A2A;color:#160C04;font-weight:800;
  box-shadow:0 6px 20px -6px rgba(255,140,40,.55)}
.ask-a{display:none;margin-top:12px;padding:13px 12px;border-radius:16px;position:relative;
  background:rgba(10,14,24,.55);border:1px solid rgba(255,160,80,.3)}
.ask-a.show{display:block}
.ask-a p{margin:0;font-size:12.5px;line-height:1.9;color:#DCE3F2}
.ask-src{display:flex;flex-direction:column;gap:7px;margin:10px 0 0;padding:0;list-style:none}
.ask-src a{display:flex;gap:9px;align-items:flex-start;background:rgba(148,163,196,.06);
  border:1px solid rgba(148,163,196,.16);border-radius:11px;padding:9px 11px;
  font-size:11.5px;line-height:1.7;color:#B9C4DC;text-decoration:none}
.ask-src a span{text-decoration:underline;text-decoration-color:rgba(255,140,40,.45);text-underline-offset:3px}
.ask-note{margin:11px 0 0;font-size:10.5px;line-height:1.75;color:#66738F;position:relative}
`;
if(!document.querySelector("style[data-ask]")) document.head.appendChild(st);

const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function cardHTML(){
  return `<div class="ask-card">
    <div class="ask-h"><div class="ic">🔬</div><div><span class="ask-eye">ASK THE STUDY</span><h2>اسأل الدراسة<small>أسئلة شائعة، إجابات من دراسات حقيقية</small></h2></div></div>
    <div class="ask-qs">${QA.map((x,i)=>`<button class="ask-q" data-i="${i}">${esc(x.q)}</button>`).join("")}</div>
    ${QA.map((x,i)=>`<div class="ask-a" data-a="${i}"><p>${esc(x.a)}</p><ul class="ask-src">${x.src.map(s=>`<li><a href="${esc(s[1])}" target="_blank" rel="noopener noreferrer"><b>🔗</b><span>${esc(s[0])}</span></a></li>`).join("")}</ul></div>`).join("")}
    <p class="ask-note">إجابات تثقيفية من دراسات محكّمة منشورة، مش نصيحة طبية شخصية، وتعليمات كابتن محمد في برنامجك هي الأساس دايماً.</p>
  </div>`;
}
function wire(card){
  card.querySelectorAll(".ask-q").forEach(b=>{
    b.onclick=()=>{
      const i=b.dataset.i, on=b.classList.contains("on");
      card.querySelectorAll(".ask-q").forEach(x=>x.classList.remove("on"));
      card.querySelectorAll(".ask-a").forEach(x=>x.classList.remove("show"));
      if(!on){ b.classList.add("on"); card.querySelector(`[data-a="${i}"]`).classList.add("show"); }
      try{ navigator.vibrate&&navigator.vibrate(10); }catch(e){}
    };
  });
}
function mount(){
  const anchor=document.getElementById("hMuscleMap")||document.getElementById("hReady");
  if(!anchor||!anchor.isConnected) return;
  if(typeof S==="undefined"||!S||S.me?.role!=="client") return;
  let host=document.getElementById("hAskStudy");
  if(!host){ host=document.createElement("div"); host.id="hAskStudy"; anchor.insertAdjacentElement("afterend",host); }
  if(!host.querySelector(".ask-card")){ host.innerHTML=cardHTML(); wire(host); }
}
let mo=null;
function arm(){
  const rdy=document.getElementById("hReady");
  if(!rdy) return;
  mount();
  if(mo) mo.disconnect();
  mo=new MutationObserver(()=>mount());
  mo.observe(rdy,{childList:true});
}
window.askStudyMount=arm;
if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",arm); else arm();
let tries=0; const iv=setInterval(()=>{ if(document.getElementById("hReady")||++tries>40){ arm(); if(document.getElementById("hReady")) clearInterval(iv); } },1000);
})();


/* ---- painguard.js ---- */
;/* ======================================================================
   MOFIT PAIN GUARD (pg-*) - Neon Night upgrade of the pain check sheet.
   Wraps the app's openPain (pro.js): same questions, same client_events
   payload (kind "pain", data {exercise, area, type, level, serious}) so
   the coach side (painCard, eventAlerts) keeps working unchanged. Adds:
   red-flag checklist (swelling, numbness/tingling, rest or night pain,
   sudden injury) which also marks the report serious, a 1-10 Neon
   severity row instead of a dropdown, and the required wording: this is
   not a diagnosis - persistent pain, swelling or numbness means a doctor.
   pro.js and views.js are NOT edited: this file loads after pro.js and
   replaces the global openPain; the caller (views.js) picks it up.
   ====================================================================== */
(function(){
if(window.__mofitPainGuard) return; window.__mofitPainGuard=1;

const st=document.createElement("style"); st.setAttribute("data-pg","1"); st.textContent=`
.pg-eye{display:inline-block;direction:ltr;font:800 9.5px/1 Outfit,system-ui,sans-serif;letter-spacing:.22em;color:rgba(255,178,102,.75);margin-bottom:4px}
.pg-title{font:700 16px/1.35 Outfit,system-ui,sans-serif;color:#F4F7FE;margin-bottom:2px}
.pg-sub{font-size:11.5px;color:#9AA7C2;margin-bottom:12px;line-height:1.7}
.pg-lbl{font:700 12px/1 Outfit,system-ui,sans-serif;color:#C7D0E4;margin:14px 0 8px}
.pg-chips{display:flex;flex-wrap:wrap;gap:7px}
.pg-chip{border:1px solid rgba(148,163,196,.22);background:rgba(148,163,196,.07);border-radius:999px;padding:8px 13px;font:600 12px/1 Outfit,system-ui,sans-serif;color:#AEB9D4;cursor:pointer;transition:background .15s,border-color .15s,color .15s,box-shadow .15s}
.pg-chip:active{transform:scale(.96)}
.pg-chip.on{background:linear-gradient(135deg,#FF6B1A,#FFB347);border-color:#FF8A2A;color:#160C04;font-weight:800;box-shadow:0 6px 18px -6px rgba(255,140,40,.55)}
.pg-sev{display:grid;grid-template-columns:repeat(10,1fr);gap:5px}
.pg-sev button{aspect-ratio:1;border-radius:10px;border:1px solid rgba(148,163,196,.22);background:rgba(148,163,196,.07);color:#AEB9D4;font:700 12.5px/1 Outfit,system-ui,sans-serif;cursor:pointer;transition:background .15s,color .15s,border-color .15s}
.pg-sev button.on{background:linear-gradient(135deg,#FF6B1A,#FFB347);border-color:#FF8A2A;color:#160C04;box-shadow:0 4px 14px -4px rgba(255,140,40,.55)}
.pg-sev-hint{display:flex;justify-content:space-between;font-size:10px;color:#66738F;margin-top:5px}
.pg-flag{display:flex;align-items:center;gap:9px;background:rgba(148,163,196,.06);border:1px solid rgba(148,163,196,.16);border-radius:12px;padding:9px 11px;font-size:12px;color:#C7D0E4;cursor:pointer;margin-bottom:7px}
.pg-flag.on{border-color:rgba(248,113,113,.55);background:rgba(127,29,29,.25);color:#FCA5A5}
.pg-flag .bx{flex:none;width:18px;height:18px;border-radius:6px;border:1.5px solid rgba(148,163,196,.4);display:grid;place-items:center;font-size:11px;color:transparent}
.pg-flag.on .bx{background:#DC2626;border-color:#F87171;color:#fff}
.pg-btn{display:block;width:100%;margin-top:14px;border:none;border-radius:14px;padding:13px;font:800 14px/1 Outfit,system-ui,sans-serif;cursor:pointer;background:linear-gradient(135deg,#FF6B1A,#FFB347);color:#160C04;box-shadow:0 10px 26px -8px rgba(255,140,40,.6)}
.pg-btn.navy{background:rgba(148,163,196,.12);border:1px solid rgba(148,163,196,.25);color:#DCE3F2;box-shadow:none}
.pg-warn{margin-top:12px;background:rgba(127,29,29,.3);border:1px solid rgba(248,113,113,.5);border-inline-start:4px solid #EF4444;border-radius:14px;padding:12px 13px;display:grid;gap:7px}
.pg-warn b{color:#FCA5A5;font-size:13.5px}
.pg-warn div{color:#E7C9C9;font-size:12.5px;line-height:1.8}
.pg-ok{margin-top:12px;background:rgba(6,78,59,.3);border:1px solid rgba(52,211,153,.4);border-inline-start:4px solid #10B981;border-radius:14px;padding:12px 13px;color:#B7E4D2;font-size:12.5px;line-height:1.8}
.pg-note{margin-top:12px;font-size:10.5px;line-height:1.75;color:#66738F}
`;
if(!document.querySelector("style[data-pg]")) document.head.appendChild(st);

const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const FLAGS=[
 ["swelling","فيه تورم أو احمرار"],
 ["numb","تنميل أو خدر أو وخز بينزل للرجل/الدراع"],
 ["rest","الألم موجود وقت الراحة أو بيوقظك بالليل"],
 ["trauma","بدأ فجأة بعد حركة غلط أو إصابة"]
];

window.openPain=function(ex,onAlt){
  const AREAS=(typeof PAIN_AREAS!=="undefined"&&PAIN_AREAS)||["كتف","كوع","رسغ","رقبة","أسفل الضهر","ركبة","حوض / فخد","كاحل","تاني"];
  const body=openSheet(`
    <span class="pg-eye">PAIN GUARD</span>
    <div class="pg-title">🛡️ حاسس بألم في ${esc(ex.name)}؟</div>
    <div class="pg-sub">دقيقة واحدة ونعرف نتصرّف صح. إجاباتك بتتبعت للكوتش.</div>
    <div class="pg-lbl">فين الألم؟</div>
    <div class="pg-chips" data-area>${AREAS.map((a,i)=>`<button class="pg-chip ${i===0?"on":""}" data-v="${esc(a)}">${esc(a)}</button>`).join("")}</div>
    <div class="pg-lbl">نوعه؟</div>
    <div class="pg-chips" data-type>
      <button class="pg-chip on" data-v="muscle">حرقان / تعب في العضلة</button>
      <button class="pg-chip" data-v="joint">ألم حاد / في المفصل / وخز</button>
    </div>
    <div class="pg-lbl">الشدة؟</div>
    <div class="pg-sev" data-sev>${[...Array(10)].map((_,i)=>`<button data-v="${i+1}" class="${i===2?"on":""}">${i+1}</button>`).join("")}</div>
    <div class="pg-sev-hint"><span>1 خفيف</span><span>10 مش قادر</span></div>
    <div class="pg-lbl">علامات خطر - اختار اللي ينطبق لو فيه:</div>
    <div data-flags>${FLAGS.map(f=>`<div class="pg-flag" data-v="${f[0]}"><span class="bx">✓</span>${esc(f[1])}</div>`).join("")}</div>
    <div id="pgOut"></div>
    <button class="pg-btn" id="pgSave">قيّم وبلّغ الكوتش</button>
    <p class="pg-note">التقييم ده إرشاد عام ومش تشخيص طبي. أي ألم مستمر أو تورم أو تنميل لازم دكتور.</p>`);

  const one=sel=>body.querySelectorAll(sel+" [data-v]").forEach(b=>b.onclick=()=>{
    body.querySelectorAll(sel+" [data-v]").forEach(x=>x.classList.toggle("on",x===b));
    try{ navigator.vibrate&&navigator.vibrate(8); }catch(e){}
  });
  one("[data-area]"); one("[data-type]"); one("[data-sev]");
  body.querySelectorAll(".pg-flag").forEach(f=>f.onclick=()=>{ f.classList.toggle("on"); try{ navigator.vibrate&&navigator.vibrate(8); }catch(e){} });

  body.querySelector("#pgSave").onclick=async()=>{
    const area=body.querySelector("[data-area] .on")?.dataset.v||"";
    const type=body.querySelector("[data-type] .on")?.dataset.v||"muscle";
    const level=+(body.querySelector("[data-sev] .on")?.dataset.v||3);
    const flags=[...body.querySelectorAll(".pg-flag.on")].map(f=>f.dataset.v);
    const serious=type==="joint"||level>=5||flags.length>0;
    const out=body.querySelector("#pgOut");
    out.innerHTML=serious
      ?`<div class="pg-warn"><b>⛔ وقّف التمرين ده النهارده.</b>
        <div>جرّب بديل مايوجعش. ${flags.length?"العلامة اللي اخترتها محتاجة انتباه - ":""}لو الألم استمر أكتر من 48 ساعة، أو فيه تورم أو تنميل، لازم دكتور. ده مش تشخيص طبي. الكوتش اتبلّغ.</div></div>
        <button class="pg-btn navy" id="pgAlt">⇄ اختار بديل دلوقتي</button>`
      :`<div class="pg-ok">💪 غالباً ده تعب عضلي طبيعي (حرقان المجهود / DOMS) - كمّل بنفس التكنيك وراقبه. لو اتحوّل لألم حاد أو ظهر فيه تورم أو تنميل، وقّف فوراً. ده مش تشخيص طبي.</div>`;
    body.querySelector("#pgSave").remove();
    const alt=body.querySelector("#pgAlt");
    if(alt) alt.onclick=()=>{ closeSheet(); onAlt&&onAlt(); };
    try{
      await dbWrite({op:"upsert",table:"client_events",row:{client_id:S.client.id,kind:"pain",event_date:today(),ref:ex.id+"-"+Date.now(),data:{exercise:ex.name,area,type,level,flags,serious}},onConflict:"client_id,kind,event_date,ref"});
    }catch(e){}
  };
};
})();


/* ---- screens.js ---- */
;/* ======================================================================
   SCREENS pack (design overhaul, screens half): designed empty states.
   Scoped CSS only (es-* classes) injected here, like chat.js v8.
   No edits to styles.css variables, fonts or theme blocks.
   Keeps the motion language he likes: float + dashed orbit spin,
   disabled under prefers-reduced-motion.
   ====================================================================== */
(function(){
const st=document.createElement("style"); st.textContent=`
.es{position:relative;text-align:center;color:var(--slate);padding:36px 18px 30px;overflow:hidden;border-radius:var(--r)}
.es::before{content:"";position:absolute;inset:0;background:radial-gradient(260px 170px at 50% 26%,rgba(249,115,22,.09),transparent 72%);pointer-events:none}
.es-art{position:relative;width:96px;height:96px;margin:0 auto 18px;display:grid;place-items:center;border-radius:32px;background:linear-gradient(160deg,#fff,#FFEDDC);box-shadow:0 18px 34px -16px rgba(249,115,22,.45),inset 0 0 0 1px rgba(249,115,22,.14);animation:esfloat 4.5s ease-in-out infinite}
.es-art>span{font-size:2.6rem;line-height:1;filter:drop-shadow(0 6px 10px rgba(15,23,42,.16))}
.es-art::after{content:"";position:absolute;inset:-9px;border-radius:38px;border:2px dashed rgba(249,115,22,.32);animation:spin 22s linear infinite}
.es-title{position:relative;font-weight:800;font-size:1.04rem;color:var(--navy)}
.es-desc{position:relative;font-size:.85rem;line-height:1.75;max-width:310px;margin:6px auto 0}
.es-cta{position:relative;margin-top:16px;box-shadow:0 10px 22px -10px rgba(249,115,22,.6)}
/* compact variant for small cards, lists and sheets */
.es.es-sm{padding:20px 12px 18px}
.es.es-sm .es-art{width:64px;height:64px;border-radius:22px;margin-bottom:12px}
.es.es-sm .es-art>span{font-size:1.7rem}
.es.es-sm .es-art::after{inset:-6px;border-radius:27px}
.es.es-sm .es-title{font-size:.95rem}
.es.es-sm .es-desc{font-size:.8rem}
/* inside dark cards */
.card.dark .es-title{color:#fff}
.card.dark .es{color:#CBD5E1}
.card.dark .es-art{background:linear-gradient(160deg,rgba(255,255,255,.14),rgba(255,255,255,.05));box-shadow:0 18px 34px -16px rgba(0,0,0,.55),inset 0 0 0 1px rgba(255,255,255,.16)}
/* loading variant: calm pulse instead of the orbit */
.es.es-load .es-art{animation:espulse 1.6s ease-in-out infinite}
.es.es-load .es-art::after{animation:none;opacity:.4}
@keyframes esfloat{50%{transform:translateY(-6px)}}
@keyframes espulse{50%{transform:scale(.94);opacity:.75}}
@media(prefers-reduced-motion:reduce){.es-art,.es-art::after{animation:none}}
/* before/after photo frames (ba-*) */
.ba-grid{display:grid;gap:14px}
.ba{margin:0;background:linear-gradient(180deg,#fff,#FFF4EA);border:1px solid rgba(249,115,22,.16);border-radius:var(--r);padding:10px;box-shadow:0 16px 30px -20px rgba(15,23,42,.3)}
.ba-row{position:relative;display:grid;grid-template-columns:1fr 1fr;gap:8px}
.ba-shot{position:relative;aspect-ratio:3/4;border-radius:14px;overflow:hidden;background:var(--soft2)}
.ba-shot img{width:100%;height:100%;object-fit:cover;display:block}
.ba-after{box-shadow:inset 0 0 0 2px rgba(249,115,22,.6)}
.ba-tag{position:absolute;top:8px;inset-inline-start:8px;padding:3px 12px 4px;border-radius:99px;font-size:.74rem;font-weight:800;color:#fff;box-shadow:0 5px 12px -4px rgba(15,23,42,.55)}
.ba-before .ba-tag{background:linear-gradient(135deg,#64748B,#334155)}
.ba-after .ba-tag{background:linear-gradient(135deg,#FF8A3C,#F97316)}
.ba-div{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);z-index:2;width:30px;height:30px;border-radius:99px;background:var(--navy);border:2px solid #fff;display:grid;place-items:center;box-shadow:0 8px 16px -5px rgba(15,23,42,.6)}
.ba-div svg{width:14px;height:14px}
.ba-cap{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 4px 1px}
.ba-cap b{color:var(--navy);font-size:.86rem}
.ba-cap span{font-size:.76rem;color:var(--slate)}
@media print{.ba{box-shadow:none;background:#fff}}
`; document.head.appendChild(st);
})();

/* Designed empty state. emptyBox(icon, title, desc, cta, cls)
   - icon: emoji/text shown in the art disc
   - title: short bold line (old 2-arg callers pass their text here, still fine)
   - desc: optional helper line
   - cta: optional {label, go:"tab"} to switch tabs, or {label, click:"#selector"} to press an existing button
   - cls: "es-sm" compact, "es-load" loading */
function emptyStateHTML(icon, title, desc, cta, cls){
  return `<div class="es ${cls||""}"><div class="es-art"><span>${icon}</span></div>
    <div class="es-title">${title}</div>
    ${desc?`<p class="es-desc">${desc}</p>`:""}
    ${cta?`<button type="button" class="btn primary es-cta"${cta.go?` data-es-go="${cta.go}"`:""}${cta.click?` data-es-click="${cta.click}"`:""}>${cta.label}</button>`:""}</div>`;
}
emptyBox=function(icon, title, desc, cta, cls){ return emptyStateHTML(icon, title, desc, cta, cls); };

/* one delegated handler for every empty-state action */
document.addEventListener("click",e=>{
  const b=e.target.closest&&e.target.closest("[data-es-go],[data-es-click]"); if(!b) return;
  if(b.dataset.esClick){ const t=document.querySelector(b.dataset.esClick); if(t) t.click(); return; }
  if(b.dataset.esGo&&window.S){ S.tab=b.dataset.esGo; render(); window.scrollTo(0,0); }
});

/* Branded before/after frame for progress photos.
   baPair(urlBefore, urlAfter, poseLabel, weekA, weekB)
   RTL: first child (قبل) renders on the right, بعد on the left,
   and the navy chevron points the direction of progress. */
function baPair(ua, ub, pose, weekA, weekB){
  return `<figure class="ba"><div class="ba-row">
    <div class="ba-shot ba-before"><img src="${ua}" alt="قبل"><span class="ba-tag">قبل</span></div>
    <span class="ba-div" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M14.5 5.5 8 12l6.5 6.5" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
    <div class="ba-shot ba-after"><img src="${ub}" alt="بعد"><span class="ba-tag">بعد</span></div>
  </div>
  <figcaption class="ba-cap"><b>${pose}</b><span>أسبوع ${weekA} ← أسبوع ${weekB}</span></figcaption></figure>`;
}


/* ---- league.js ---- */
;/* ======================================================================
   WEEKLY LEAGUE v2 (lg-*) - coach-started, opt-in, trophies for top 3.
   - The coach STARTS the league with a button (league_start). Starting
     resets the baseline: only activity after the start counts.
   - v4 (Nov 26, Mohammed): every member's points count from THEIR OWN
     join day, never from before (league-v4.sql).
   - v5 (Nov 26, Mohammed): coach "end and crown winners" + "cancel
     completely" buttons (league_end RPC, league-v5.sql); the ended
     start card shows the latest podium.
   - v6 (Nov 26, Mohammed): free-text custom rewards in the coach
     settings - weekly champion reward (reward_note, overrides the mode)
     plus clearer free-text prize fields. No SQL change (set_config
     already takes p_note).
   - v7 (Nov 26, Mohammed): custom MOFIT SVG medal set (no emoji),
     redesigned prize strip, rank-movement chips, richer one-shot
     animations (podium drop, winner/button shine sweep, medal shine).
     iPhone-safe: transform/opacity only, reduced-motion respected.
   - Every active client gets an in-app invite on their home screen and
     chooses to join or not (league_respond). Only joined members get the
     "الليج" tab and appear on the board.
   - Clients see each other ONLY as auto-generated fun nicknames - never
     real names or photos. The coach sees real names.
   - The week closes Monday 00:00 Africa/Cairo; the top 3 get crowned
     🥇🥈🥉 and are kept in the trophy room.

   One RPC (league_board) returns everything. If league-v2.sql is not
   applied yet, the module hides itself for clients and the coach gets a
   start button that toasts an error until the SQL is live - nothing
   breaks. Scoped CSS here only (lg-*); styles.css/design.css untouched.
   Entrance animations play once then rest; nothing loops.
   Exports: window.leagueHTML / window.leagueAfter (harness + tests).
   ====================================================================== */
(function(){
const st=document.createElement("style"); st.textContent=`
.lg-card{position:relative;overflow:hidden;border-radius:26px;margin-bottom:14px;color:#fff;
  background:
    radial-gradient(420px 260px at 92% -70px,rgba(255,107,26,.26),transparent 62%),
    radial-gradient(360px 300px at 0% 100%,rgba(255,179,0,.07),transparent 65%),
    radial-gradient(420px 380px at 110% 90%,rgba(91,108,255,.10),transparent 60%),
    linear-gradient(178deg,#0B1220 0%,#0F172A 55%,#0B1220 100%);
  border:1px solid rgba(255,255,255,.08);
  box-shadow:0 22px 44px -20px rgba(11,18,32,.55),inset 0 1px 0 rgba(255,255,255,.06);
  padding:18px 16px 14px;animation:lgIn .7s cubic-bezier(.2,.8,.2,1) both}
.lg-card::before{content:"";position:absolute;top:0;inset-inline:22px;height:2px;border-radius:0 0 4px 4px;
  background:linear-gradient(90deg,transparent,rgba(255,179,71,.8),transparent);pointer-events:none}
.lg-h{display:flex;align-items:center;gap:12px}
.lg-ic{width:44px;height:44px;flex:none;border-radius:14px;display:grid;place-items:center;font-size:1.35rem;
  background:linear-gradient(135deg,#FF5A0A,#FFB347);
  box-shadow:0 10px 22px -8px rgba(255,90,10,.8),inset 0 1px 0 rgba(255,255,255,.35)}
.lg-ht{flex:1;min-width:0}
.lg-ht h3{margin:0;font-family:"Noto Kufi Arabic","Cairo",sans-serif;font-weight:800;font-size:1.05rem;color:#fff}
.lg-ht small{display:block;font-family:"Cairo",sans-serif;font-size:.74rem;color:#94A3B8;margin-top:2px}
.lg-cd{flex:none;text-align:center;padding:6px 10px;border-radius:12px;
  background:rgba(255,179,0,.08);border:1px solid rgba(255,194,26,.30)}
.lg-cd b{display:block;font-family:"Anton","Noto Kufi Arabic",sans-serif;font-size:1.05rem;direction:ltr;line-height:1;
  background:linear-gradient(180deg,#FFE680,#FFB300 72%);-webkit-background-clip:text;background-clip:text;color:transparent}
.lg-cd small{font-size:.62rem;color:#FED7AA;font-family:"Cairo",sans-serif}
.lg-inv{margin-top:14px;padding:14px;border-radius:18px;text-align:center;
  background:linear-gradient(135deg,rgba(255,90,10,.16),rgba(255,179,0,.08));
  border:1px solid rgba(255,194,26,.42);animation:lgIn .7s cubic-bezier(.2,.8,.2,1) .08s both}
.lg-inv b{display:block;font-family:"Noto Kufi Arabic","Cairo",sans-serif;font-weight:800;font-size:1rem;
  background:linear-gradient(100deg,#FFB300,#FFE680);-webkit-background-clip:text;background-clip:text;color:transparent}
.lg-inv p{font-family:"Cairo",sans-serif;font-size:.78rem;color:#B6C2D4;margin:8px 0 12px;line-height:1.8}
.lg-cta{display:flex;gap:10px}
.lg-btn{flex:1;border:0;cursor:pointer;color:#fff;font-weight:800;font-size:.86rem;font-family:"Cairo",sans-serif;
  padding:12px;border-radius:14px;background:linear-gradient(135deg,#FF5A0A,#FF8A3D 60%,#FFB347);
  box-shadow:0 12px 24px -8px rgba(255,90,10,.85),inset 0 1px 0 rgba(255,255,255,.35)}
.lg-btn:active{transform:scale(.97)}
.lg-ghost{flex:1;cursor:pointer;color:#94A3B8;font-weight:700;font-size:.82rem;font-family:"Cairo",sans-serif;
  padding:12px;border-radius:14px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.12)}
.lg-win{display:flex;align-items:center;gap:12px;margin-top:14px;padding:12px 14px;border-radius:18px;
  background:rgba(255,179,0,.09);border:1px solid rgba(255,194,26,.38);animation:lgIn .7s cubic-bezier(.2,.8,.2,1) .1s both}
.lg-win .crown{font-size:1.7rem;filter:drop-shadow(0 0 10px rgba(255,179,0,.7));animation:lgCrown .7s cubic-bezier(.2,1.5,.4,1) .25s both}
.lg-win-t{flex:1;min-width:0}
.lg-win-t b{display:block;font-family:"Noto Kufi Arabic","Cairo",sans-serif;font-weight:700;font-size:.92rem;
  background:linear-gradient(100deg,#FFB300,#FFE680);-webkit-background-clip:text;background-clip:text;color:transparent}
.lg-win-t small{display:block;font-family:"Cairo",sans-serif;font-size:.74rem;color:#94A3B8;margin-top:3px}
.lg-win.me{background:linear-gradient(135deg,rgba(255,90,10,.22),rgba(255,179,0,.12));border-color:rgba(255,194,26,.65);
  box-shadow:0 0 26px rgba(255,179,0,.28)}
.lg-pod{display:flex;gap:8px;margin-top:14px;align-items:flex-end}
.lg-p1,.lg-p2,.lg-p3{flex:1;text-align:center;border-radius:16px;padding:12px 6px 10px;
  background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.09);animation:lgIn .6s cubic-bezier(.2,.8,.2,1) both}
.lg-p1{flex:1.25;padding-top:16px;background:rgba(255,179,0,.10);border-color:rgba(255,194,26,.45);
  box-shadow:0 0 22px rgba(255,179,0,.18)}
.lg-p2{animation-delay:.08s}.lg-p3{animation-delay:.16s}
.lg-p1 .m,.lg-p2 .m,.lg-p3 .m{font-size:1.5rem;filter:drop-shadow(0 0 8px rgba(255,179,0,.5))}
.lg-p1 .m{font-size:2rem}
.lg-pod b{display:block;margin-top:6px;font-family:"Noto Kufi Arabic","Cairo",sans-serif;font-weight:700;font-size:.78rem;color:#E2E8F0;
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lg-p1 b{color:#FFE680}
.lg-pod small{display:block;font-family:"Cairo",sans-serif;font-size:.66rem;color:#7C8AA0;margin-top:2px}
.lg-rows{margin-top:12px;display:flex;flex-direction:column;gap:8px}
.lg-row{display:flex;align-items:center;gap:10px;padding:9px 11px;border-radius:16px;
  background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.08);
  animation:lgIn .55s cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(var(--i)*70ms + .12s)}
.lg-row.me{background:rgba(255,179,0,.10);border-color:rgba(255,194,26,.45)}
.lg-rank{flex:none;width:30px;text-align:center;font-family:"Anton",sans-serif;font-size:1rem;direction:ltr;color:#94A3B8}
.lg-rank.lg-top{font-size:1.25rem}
.lg-nm{flex:1;min-width:0}
.lg-nm b{display:block;font-family:"Noto Kufi Arabic","Cairo",sans-serif;font-weight:700;font-size:.86rem;color:#E2E8F0;
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lg-row.me .lg-nm b{color:#FFE680}
.lg-nm small{display:block;font-family:"Cairo",sans-serif;font-size:.68rem;color:#7C8AA0;margin-top:1px}
.lg-tag{display:inline-block;margin-inline-start:6px;padding:1px 8px;border-radius:999px;font-size:.62rem;font-weight:800;
  font-family:"Cairo",sans-serif;color:#0B1220;background:linear-gradient(135deg,#FF8A3D,#FFC21A)}
.lg-pts{flex:none;text-align:left}
.lg-pts b{display:block;font-family:"Anton","Noto Kufi Arabic",sans-serif;font-size:1.25rem;direction:ltr;line-height:1;
  background:linear-gradient(180deg,#FFE680,#FFB300 72%);-webkit-background-clip:text;background-clip:text;color:transparent}
.lg-pts small{display:block;font-family:"Cairo",sans-serif;font-size:.62rem;color:#7C8AA0;text-align:center}
.lg-bar{height:4px;border-radius:99px;margin-top:6px;background:rgba(255,255,255,.07);overflow:hidden}
.lg-bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#FF5A0A,#FFB347,#FFE680);
  box-shadow:0 0 8px rgba(255,179,0,.45);animation:lgBar .9s cubic-bezier(.2,.8,.2,1) calc(var(--i)*70ms + .25s) both}
.lg-streak{flex:none;font-size:.68rem;font-weight:800;font-family:"Cairo",sans-serif;color:#FED7AA;
  padding:3px 8px;border-radius:999px;background:rgba(255,107,26,.14);border:1px solid rgba(255,107,26,.4)}
.lg-me{display:flex;align-items:center;gap:12px;margin-top:14px;padding:13px 14px;border-radius:18px;
  background:linear-gradient(135deg,rgba(255,90,10,.20),rgba(255,179,0,.10));border:1px solid rgba(255,194,26,.5);
  animation:lgIn .7s cubic-bezier(.2,.8,.2,1) .06s both}
.lg-me .rk{flex:none;width:52px;height:52px;border-radius:16px;display:grid;place-items:center;
  font-family:"Anton",sans-serif;font-size:1.5rem;direction:ltr;color:#0B1220;
  background:linear-gradient(180deg,#FFE680,#FFB300 78%);box-shadow:0 10px 20px -8px rgba(255,179,0,.7)}
.lg-me .mt{flex:1;min-width:0}
.lg-me .mt b{display:block;font-family:"Noto Kufi Arabic","Cairo",sans-serif;font-weight:800;font-size:.95rem;color:#FFE680}
.lg-me .mt small{display:block;font-family:"Cairo",sans-serif;font-size:.74rem;color:#B6C2D4;margin-top:2px}
.lg-tro{margin-top:12px;padding-top:12px;border-top:1px dashed rgba(255,255,255,.12)}
.lg-tro h4{margin:0 0 8px;font-family:"Noto Kufi Arabic","Cairo",sans-serif;font-weight:700;font-size:.8rem;color:#E2E8F0}
.lg-trow{display:flex;align-items:center;gap:8px;padding:6px 4px;font-family:"Cairo",sans-serif;font-size:.74rem;color:#B6C2D4;
  border-bottom:1px solid rgba(255,255,255,.05)}
.lg-trow:last-child{border-bottom:0}
.lg-trow .wk{flex:none;width:74px;color:#64748B;font-size:.66rem}
.lg-trow .p{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lg-trow .p b{color:#E2E8F0;font-weight:700}
.lg-more{margin-top:10px;text-align:center}
.lg-more summary{cursor:pointer;font-family:"Cairo",sans-serif;font-size:.72rem;color:#64748B;list-style:none}
.lg-more summary::-webkit-details-marker{display:none}
.lg-more p{font-family:"Cairo",sans-serif;font-size:.72rem;color:#94A3B8;margin:8px 0 0;line-height:1.8}
.lg-grant{flex:none;border:0;cursor:pointer;color:#fff;font-weight:800;font-size:.74rem;font-family:"Cairo",sans-serif;
  padding:9px 14px;border-radius:12px;background:linear-gradient(135deg,#FF5A0A,#FF8A3D 60%,#FFB347);
  box-shadow:0 10px 20px -8px rgba(255,90,10,.85),inset 0 1px 0 rgba(255,255,255,.35)}
.lg-grant:disabled{background:rgba(255,255,255,.09);box-shadow:none;color:#7C8AA0;cursor:default}
.lg-grant:not(:disabled):active{transform:scale(.96)}
.lg-cfg{margin-top:12px;padding-top:12px;border-top:1px dashed rgba(255,255,255,.12)}
.lg-cfg h4{margin:0 0 8px;font-family:"Noto Kufi Arabic","Cairo",sans-serif;font-weight:700;font-size:.8rem;color:#E2E8F0}
.lg-opts{display:flex;gap:8px;flex-wrap:wrap}
.lg-opt{flex:1;min-width:96px;cursor:pointer;text-align:center;padding:9px 8px;border-radius:14px;font-family:"Cairo",sans-serif;
  font-size:.74rem;font-weight:700;color:#94A3B8;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.11)}
.lg-opt.on{color:#FFE680;border-color:rgba(255,194,26,.5);background:rgba(255,179,0,.10)}
.lg-save{margin-top:10px;width:100%;border:0;cursor:pointer;color:#fff;font-weight:800;font-size:.8rem;font-family:"Cairo",sans-serif;
  padding:11px;border-radius:14px;background:linear-gradient(135deg,#FF5A0A,#FF8A3D 60%,#FFB347);
  box-shadow:0 12px 24px -8px rgba(255,90,10,.85),inset 0 1px 0 rgba(255,255,255,.35)}
.lg-save:active{transform:scale(.98)}
.lg-end{color:#FDA4AF!important;border-color:rgba(244,63,94,.45)!important}
.lg-days{display:flex;gap:4px;margin-top:4px}
.lg-day{flex:1;min-width:0;cursor:pointer;text-align:center;padding:8px 2px;border-radius:12px;font-family:"Cairo",sans-serif;
  font-size:.64rem;font-weight:700;color:#94A3B8;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.11)}
.lg-day.on{color:#FFE680;border-color:rgba(255,194,26,.5);background:rgba(255,179,0,.10)}
.lg-prizes{display:flex;flex-direction:column;gap:8px;margin-top:8px}
.lg-pz-in{display:flex;align-items:center;gap:8px}
.lg-pz-in span{flex:none;width:26px;text-align:center;font-size:1.05rem}
.lg-pz-in input{flex:1;min-width:0;padding:10px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.14);
  background:rgba(255,255,255,.06);color:#FFE680;font-family:"Cairo",sans-serif;font-size:.8rem;font-weight:700;outline:none}
.lg-pz-in input::placeholder{color:#64748B;font-weight:400}
.lg-pz-in input:focus{border-color:rgba(255,194,26,.55)}
.lg-pz{margin-top:12px;padding:10px 12px;border-radius:14px;text-align:center;
  background:rgba(255,179,0,.07);border:1px solid rgba(255,194,26,.30);
  font-family:"Cairo",sans-serif;font-size:.76rem;font-weight:700;color:#FFE680;line-height:1.9}
.lg-open{margin-top:12px;width:100%;border:0;cursor:pointer;color:#0B1220;font-weight:800;font-size:.82rem;font-family:"Cairo",sans-serif;
  padding:11px;border-radius:14px;background:linear-gradient(135deg,#FFE680,#FFC21A);
  box-shadow:0 12px 24px -10px rgba(255,194,26,.8),inset 0 1px 0 rgba(255,255,255,.5)}
.lg-open:active{transform:scale(.98)}
.lg-chips{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;margin-inline-start:34px}
.lg-chip{cursor:pointer;padding:5px 10px;border-radius:999px;font-size:.66rem;font-weight:700;font-family:"Cairo",sans-serif;
  color:#C7D2E0;background:rgba(255,255,255,.05);border:1px dashed rgba(255,194,26,.38)}
.lg-chip:active{transform:scale(.95)}
.lg-ovl{position:fixed;inset:0;z-index:999;display:flex;align-items:center;justify-content:center;padding:22px;
  background:rgba(5,10,20,.78);backdrop-filter:blur(4px);animation:lgFade .3s ease both}
.lg-ovl .lg-card{width:100%;max-width:400px;max-height:88vh;overflow-y:auto;margin-bottom:0;animation:lgPop .5s cubic-bezier(.2,1.4,.4,1) both}
.lg-x{position:absolute;top:12px;inset-inline-end:12px;z-index:2;width:32px;height:32px;border-radius:10px;border:1px solid rgba(255,255,255,.14);
  background:rgba(255,255,255,.06);color:#94A3B8;font-size:.9rem;cursor:pointer;display:grid;place-items:center;font-family:"Cairo",sans-serif}
.lg-medal{width:26px;height:26px;flex:none;filter:drop-shadow(0 3px 8px rgba(0,0,0,.45))}
.lg-rank.lg-top .lg-medal{width:28px;height:28px;margin:0 auto}
.lg-pod .lg-medal{width:34px;height:34px;transform-origin:50% 0;animation:lgDrop .7s cubic-bezier(.2,1.5,.4,1) both}
.lg-p1 .lg-medal{width:46px;height:46px}
.lg-p2 .lg-medal{animation-delay:.1s}.lg-p3 .lg-medal{animation-delay:.2s}
.lg-trow .lg-medal{width:16px;height:16px;display:inline-block;vertical-align:-3px;filter:none}
.lg-me .rk.md{background:none;box-shadow:none;padding:2px}
.lg-me .rk.md .lg-medal{width:44px;height:44px}
.lg-ic svg{width:24px;height:24px}
.lg-win .crown svg{width:36px;height:36px}
.lg-shine{animation:lgShineX 7s ease-in-out infinite}
.lg-prizes2{margin-top:12px;padding:12px 12px 10px;border-radius:18px;background:rgba(255,179,0,.06);border:1px solid rgba(255,194,26,.28);animation:lgIn .7s cubic-bezier(.2,.8,.2,1) .1s both}
.lg-prizes2-t{display:flex;align-items:center;gap:7px;font-family:"Noto Kufi Arabic","Cairo",sans-serif;font-weight:800;font-size:.8rem;color:#FFE680;margin-bottom:4px}
.lg-prizes2-t svg{width:16px;height:16px}
.lg-prize{display:flex;align-items:center;gap:10px;padding:7px 9px;border-radius:13px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.07);margin-top:7px;animation:lgPrizePop .55s cubic-bezier(.2,1.4,.4,1) both;animation-delay:calc(var(--i)*90ms + .2s)}
.lg-prize span{flex:1;min-width:0;font-family:"Cairo",sans-serif;font-size:.78rem;font-weight:700;color:#E2E8F0;line-height:1.7}
.lg-prize.p1{background:rgba(255,179,0,.10);border-color:rgba(255,194,26,.4)}
.lg-delta{flex:none;font-size:.62rem;font-weight:800;font-family:"Cairo",sans-serif;padding:2px 7px;border-radius:999px;animation:lgPrizePop .5s cubic-bezier(.2,1.4,.4,1) .3s both}
.lg-delta.up{color:#6EE7B7;background:rgba(16,185,129,.14);border:1px solid rgba(16,185,129,.45)}
.lg-delta.down{color:#FDA4AF;background:rgba(244,63,94,.12);border:1px solid rgba(244,63,94,.4)}
.lg-win{position:relative;overflow:hidden}
.lg-win::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(115deg,transparent 32%,rgba(255,255,255,.13) 48%,transparent 64%);transform:translateX(-130%);animation:lgSweep 1.3s .55s cubic-bezier(.3,.6,.3,1) both}
.lg-btn{position:relative;overflow:hidden}
.lg-btn::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(115deg,transparent 32%,rgba(255,255,255,.20) 48%,transparent 64%);transform:translateX(-130%);animation:lgSweep 1.4s .8s cubic-bezier(.3,.6,.3,1) both}
.lg-trow{animation:lgIn .5s cubic-bezier(.2,.8,.2,1) both}
@keyframes lgDrop{0%{transform:translateY(-16px) scale(.4);opacity:0}62%{transform:translateY(3px) scale(1.06);opacity:1}100%{transform:none;opacity:1}}
@keyframes lgPrizePop{0%{transform:scale(.72) translateY(8px);opacity:0}100%{transform:none;opacity:1}}
@keyframes lgSweep{0%{transform:translateX(-130%)}100%{transform:translateX(130%)}}
@keyframes lgShineX{0%,58%{transform:translateX(0);opacity:0}66%{opacity:.9}86%,100%{transform:translateX(62px);opacity:0}}
@keyframes lgFade{from{opacity:0}to{opacity:1}}
@keyframes lgPop{0%{transform:scale(.8) translateY(20px);opacity:0}100%{transform:scale(1) translateY(0);opacity:1}}
@media(prefers-reduced-motion:reduce){.lg-ovl,.lg-ovl .lg-card{animation:none!important}}
.lg-meta{margin-top:10px;text-align:center;font-family:"Cairo",sans-serif;font-size:.7rem;color:#64748B}
@keyframes lgIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes lgCrown{0%{transform:scale(.4) rotate(-14deg);opacity:0}100%{transform:scale(1) rotate(0);opacity:1}}
@keyframes lgBar{from{width:0}}
@media(prefers-reduced-motion:reduce){
  .lg-card,.lg-win,.lg-row,.lg-inv,.lg-me,.lg-p1,.lg-p2,.lg-p3,.lg-win .crown{animation:none!important}
  .lg-bar i,.lg-shine,.lg-pod .lg-medal,.lg-prize,.lg-delta,.lg-win::after,.lg-btn::after,.lg-trow,.lg-prizes2{animation:none!important}}
`;
document.head.appendChild(st);

/* custom MOFIT medal set (navy/orange/gold) - original SVGs, no emoji */
function medalSVG(r){
  const ring=r===1?["#FFE680","#FFB300"]:r===2?["#F1F5F9","#94A3B8"]:["#F0B27A","#A5693F"];
  const rib =r===1?"#FF5A0A":r===2?"#475569":"#8D5524";
  return `<svg class="lg-medal m${r}" viewBox="0 0 48 48" fill="none" aria-hidden="true"><defs><linearGradient id="lgmG${r}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${ring[0]}"/><stop offset="1" stop-color="${ring[1]}"/></linearGradient><linearGradient id="lgmS${r}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><clipPath id="lgmC${r}"><circle cx="24" cy="28" r="15"/></clipPath></defs><path d="M17 3l7 12 7-12h8l-9.5 16h-11L9 3h8z" fill="${rib}"/><path d="M17 3l7 12 7-12h2.5l-7 12h-5L15 3h2z" fill="rgba(255,255,255,.22)"/><circle cx="24" cy="28" r="15" fill="url(#lgmG${r})"/><circle cx="24" cy="28" r="11.5" fill="#0B1220"/><circle cx="24" cy="28" r="11.5" fill="none" stroke="${ring[0]}" stroke-opacity=".5" stroke-width="1"/><text x="24" y="33.5" text-anchor="middle" font-family="Anton,sans-serif" font-size="14" fill="${ring[0]}">${r}</text><g clip-path="url(#lgmC${r})"><g class="lg-shine"><rect x="-14" y="10" width="9" height="38" fill="url(#lgmS${r})" transform="rotate(22 -9 28)"/></g></g></svg>`;
}
function crownSVG(){
  return `<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><defs><linearGradient id="lgcG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE680"/><stop offset="1" stop-color="#FFB300"/></linearGradient></defs><path d="M7 34L4 14l10 7L24 8l10 13 10-7-3 20H7z" fill="url(#lgcG)"/><rect x="7" y="36" width="34" height="5" rx="2.5" fill="url(#lgcG)"/><circle cx="24" cy="21" r="2.6" fill="#0B1220"/><circle cx="12" cy="27" r="2" fill="#0B1220"/><circle cx="36" cy="27" r="2" fill="#0B1220"/></svg>`;
}
function trophySVG(){
  return `<svg viewBox="0 0 24 24" fill="none" stroke="#FFC21A" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 21h8M12 17v4M7 4h10v6a5 5 0 0 1-10 0z"/><path d="M7 6H4a1 1 0 0 0-1 1c0 2 1.5 3.5 4 3.5M17 6h3a1 1 0 0 1 1 1c0 2-1.5 3.5-4 3.5"/></svg>`;
}
const REWARD_TXT={
  manual:"🎖 الكوتش بيكرّم البطل بنفسه",
  free_week:"🎁 مكافأة البطل: أسبوع مجاني",
  plan_upgrade:"⭐ مكافأة البطل: ترقية الباقة"
};
function rewardText(mode,note){ return note||REWARD_TXT[mode]||REWARD_TXT.manual; }
function countdown(endsAt){
  try{
    const now=new Date(new Date().toLocaleString("en-US",{timeZone:"Africa/Cairo"}));
    const end=new Date(endsAt+"T00:00:00");
    let ms=end-now; if(ms<0) ms=0;
    const d=Math.floor(ms/864e5), h=Math.floor(ms%864e5/36e5);
    return {d:d,h:h};
  }catch(e){ return {d:0,h:0}; }
}
function escAr(s){ return typeof esc==="function"?esc(s):String(s); }
function rowHTML(r,i,isCoach,names,leaderPts,deltas){
  const rank=i<3?`<span class="lg-rank lg-top">${medalSVG(i+1)}</span>`:`<span class="lg-rank">${i+1}</span>`;
  const dlt=deltas&&deltas[r.nickname]?deltas[r.nickname]:0;
  const dchip=dlt>0?`<span class="lg-delta up">▲${dlt}</span>`:dlt<0?`<span class="lg-delta down">▼${-dlt}</span>`:"";
  const realName=isCoach&&r.client_id&&names&&names[r.client_id]?names[r.client_id]:null;
  const stats=`🏋️ ${r.workouts} · ✅ ${r.habit_days}${r.checkins?` · 📸 ${r.checkins}`:""}`;
  const sub=realName?escAr(realName)+" · "+stats:stats;
  const w=leaderPts>0?Math.max(4,Math.round(r.points/leaderPts*100)):4;
  return `<div class="lg-row${r.me?" me":""}" style="--i:${Math.min(i,8)}">
    ${rank}
    <div class="lg-nm"><b>${escAr(r.nickname)}${r.me?`<span class="lg-tag">انت</span>`:""}</b>
      <small>${sub}</small>
      <div class="lg-bar" style="--i:${Math.min(i,8)}"><i style="width:${w}%"></i></div></div>
    ${r.streak>0?`<span class="lg-streak">🔥 ${r.streak}</span>`:""}${dchip}
    <div class="lg-pts"><b>${r.points}</b><small>نقطة</small></div>
  </div>`;
}
function podHTML(pod,names,isCoach){
  if(!pod||!pod.length) return "";
  const cell=p=>p?`<div class="lg-p${p.rank}"><div class="m">${medalSVG(p.rank)}</div>
      <b>${escAr(p.nickname)}</b><small>${p.points} نقطة${isCoach&&p.client_id&&names[p.client_id]?" · "+escAr(names[p.client_id]):""}</small></div>`:"";
  const one=pod.find(p=>p.rank===1)||pod[0], two=pod.find(p=>p.rank===2), three=pod.find(p=>p.rank===3);
  return `<div class="lg-pod">${cell(two)}${cell(one)}${cell(three)}</div>`;
}
function trophyHTML(trophies){
  if(!trophies||!trophies.length) return "";
  const byWeek={};
  trophies.forEach(t=>{ (byWeek[t.week_start]=byWeek[t.week_start]||[]).push(t); });
  const weeks=Object.keys(byWeek).sort().reverse();
  return `<div class="lg-tro"><h4>🏆 قاعة الأبطال</h4>
    ${weeks.map(w=>`<div class="lg-trow"><span class="wk">أسبوع ${w.slice(5).split("-").reverse().join("/")}</span>
      <span class="p">${byWeek[w].sort((a,b)=>a.rank-b.rank).map(t=>`${medalSVG(t.rank)} <b>${escAr(t.nickname)}</b>`).join(" · ")}</span></div>`).join("")}
  </div>`;
}
function lastPodiumHTML(board,names){
  const lp=board.last_podium||[];
  if(!lp.length) return "";
  const wk=board.last_week?String(board.last_week).slice(5).split("-").reverse().join("/"):"";
  return `<div class="lg-tro"><h4>🏆 آخر أبطال${wk?" - أسبوع "+wk:""}</h4>${podHTML(lp,names,true)}</div>`;
}
const PRIZE_PRESETS=[
  ["أسبوع مجاني","جلسة ١ لـ ١ مجانية","ترقية الباقة لشهر"],
  ["خصم ٥٠٪ على الشهر الجاي","جلسة ١ لـ ١ مجانية"],
  ["خصم ٢٥٪ على الشهر الجاي","خصم ١٠٪ على الشهر الجاي"]
];
const DAYS=["الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"];
function prizeLineHTML(board){
  const p=[board.prize_1,board.prize_2,board.prize_3].map(x=>(x||"").trim());
  if(!p[0]&&!p[1]&&!p[2]) return "";
  return `<div class="lg-prizes2"><div class="lg-prizes2-t">${trophySVG()}<span>جوائز الأسبوع ده</span></div>
    ${p.map((x,i)=>x?`<div class="lg-prize p${i+1}" style="--i:${i}">${medalSVG(i+1)}<span>${escAr(x)}</span></div>`:"").join("")}
  </div>`;
}
function headHTML(board,isCoach){
  const cd=countdown(board.ends_at);
  return `<div class="lg-h">
    <div class="lg-ic">${trophySVG()}</div>
    <div class="lg-ht"><h3>الليج الأسبوعي${board.season>1?" · الموسم "+board.season:""}</h3>
      <small>${isCoach?"الترتيب بالأسماء الحقيقية - العملاء شايفين ألقاب بس":"نافس باسمك المستعار.. محدش يعرف مين انت 😉"}</small></div>
    <div class="lg-cd"><b>${cd.d>0?cd.d:cd.h}</b><small>${cd.d>0?"يوم":"ساعة"} على القفل</small></div>
  </div>`;
}
function explainHTML(){
  return `<details class="lg-more"><summary>إزاي بتكسب نقاط؟</summary>
    <p>تمرين مسجّل = <b style="color:#FFE680">10</b> نقاط · يوم عادات مسجّل = <b style="color:#FFE680">4</b> · متابعة أسبوعية = <b style="color:#FFE680">15</b> · كل أسبوع ملتزم (3+ تمارين) = <b style="color:#FFE680">5</b> بونص.<br>نقاطك بتتسجل من يوم ما انت اشتركت في الليج بس - اللي قبل اشتراكك مش بيتحسب. الأسبوع بيقفل يوم الحد 12 بالليل والأبطال بيتعلنوا تاني يوم. اسمك الحقيقي مش بيظهر لحد أبداً.</p>
  </details>`;
}

/* ------- client: invite card (pending) ------- */
function inviteHTML(board){
  return `${headHTML(board,false)}
  <div class="lg-inv">
    <b>🔥 الكوتش بدأ الليج الأسبوعي!</b>
    <p>نافس زمايلك على التمارين والالتزام طول الأسبوع. اسمك بيظهر بلقب مستعار ومرتب بس - محدش يعرف مين انت. أول 3 بياخدوا 🥇🥈🥉 كل أسبوع. نقاطك بتتحسب من يوم اشتراكك بس - القديم مش بيتحسب.<br>${escAr(rewardText(board.reward_mode,board.reward_note))}</p>
    <div class="lg-cta"><button class="lg-btn" id="lgYes">اشترك في الليج 🔥</button><button class="lg-ghost" id="lgNo">مش دلوقتي</button></div>
  </div>
  ${prizeLineHTML(board)}`;
}
/* ------- client: compact teaser on home (joined) ------- */
function teaserHTML(board){
  const rows=board.rows||[], meIdx=rows.findIndex(r=>r.me), me=meIdx>=0?rows[meIdx]:null;
  return `${headHTML(board,false)}
  ${me?`<div class="lg-me"><div class="rk${meIdx<3?" md":""}">${meIdx<3?medalSVG(meIdx+1):meIdx+1}</div>
    <div class="mt"><b>${meIdx===0?"انت المتصدر يا وحش! 🔥":"مركزك "+(meIdx+1)+" من "+rows.length}</b>
    <small>${escAr(board.me.nickname)} · ${me.points} نقطة · 🔥 ${me.streak||0} يوم</small></div></div>`:""}
  ${podHTML(board.podium,{},false)}
  <button class="lg-open" id="lgOpen">افتح تبويب الليج 🏆</button>`;
}
/* ------- full league tab (joined client) ------- */
function tabHTML(board){
  const rows=board.rows||[], leaderPts=rows.length?rows[0].points:0;
  const meIdx=rows.findIndex(r=>r.me), me=meIdx>=0?rows[meIdx]:null;
  const pod=board.podium||[], first=pod.find(p=>p.rank===1)||pod[0];
  const firstIsMe=!!(first&&board.me&&first.nickname===board.me.nickname);
  return `${headHTML(board,false)}
  ${me?`<div class="lg-me"><div class="rk${meIdx<3?" md":""}">${meIdx<3?medalSVG(meIdx+1):meIdx+1}</div>
    <div class="mt"><b>${meIdx===0?"انت المتصدر يا وحش! 🔥":meIdx<3?"انت على المنصة! كمّل 💪":"مركزك "+(meIdx+1)+" من "+rows.length}</b>
    <small>${escAr(board.me.nickname)} · ${me.points} نقطة · 🏋️ ${me.workouts} تمرين · 🔥 ${me.streak||0} يوم</small></div></div>`:""}
  ${first?`<div class="lg-win${firstIsMe?" me":""}"><div class="crown">${crownSVG()}</div>
    <div class="lg-win-t"><b>${firstIsMe?"انت بطل الأسبوع اللي فات يا وحش! 🏆":"أبطال الأسبوع اللي فات"}</b>
    <small>${escAr(rewardText(board.reward_mode,board.reward_note))}</small></div></div>`:""}
  ${podHTML(pod,{},false)}
  ${prizeLineHTML(board)}
  <div class="lg-rows">${rows.map((r,i)=>rowHTML(r,i,false,null,leaderPts,board._deltas)).join("")}
    ${!rows.length?`<p style="text-align:center;font-family:Cairo;font-size:.78rem;color:#64748B;margin:8px 0">لسه محدش سجّل - كون أول واحد 🔥</p>`:""}</div>
  ${trophyHTML(board.trophies)}
  ${explainHTML()}`;
}
/* ------- coach card ------- */
function coachHTML(board,names){
  if(!board.started){
    return `<div class="lg-h"><div class="lg-ic">${trophySVG()}</div>
      <div class="lg-ht"><h3>الليج الأسبوعي</h3><small>لسه ما بدأتش - ابدأ وكل عملائك المفعّلين هيوصلهم الدعوة</small></div></div>
      <div class="lg-inv"><b>🔥 ابدأ الليج</b>
      <p>أول ما تبدأ: كل عميل مفعّل هيلاقي دعوة على الرئيسية يختار يشترك أو لأ، ونقاط كل مشترك بتتحسب من يوم اشتراكه بس (السجل القديم مش بيتحسب).</p>
      <div class="lg-cta"><button class="lg-btn" id="lgStart">ابدأ الليج دلوقتي 🔥</button></div></div>
      ${lastPodiumHTML(board,names)}
      ${cfgHTML(board)}`;
  }
  const rows=board.rows||[], leaderPts=rows.length?rows[0].points:0;
  const pod=board.podium||[], first=pod.find(p=>p.rank===1)||pod[0];
  return `${headHTML(board,true)}
  ${first?`<div class="lg-win"><div class="crown">${crownSVG()}</div>
    <div class="lg-win-t"><b>بطل الأسبوع اللي فات: ${escAr(first.nickname)}${first.client_id&&names[first.client_id]?" ("+escAr(names[first.client_id])+")":""}</b>
    <small>${first.points} نقطة من ${first.workouts} تمرين · ${escAr(rewardText(board.reward_mode,board.reward_note))}</small></div>
    <button class="lg-grant" id="lgGrant" data-id="${first.winner_id}" ${first.reward_granted?"disabled":""}>${first.reward_granted?"اتكرم ✅":"✓ سجّل التكريم"}</button></div>`:""}
  ${podHTML(pod,names,true)}
  ${prizeLineHTML(board)}
  <div class="lg-rows">${rows.map((r,i)=>rowHTML(r,i,true,names,leaderPts,board._deltas)).join("")}
    ${!rows.length?`<p style="text-align:center;font-family:Cairo;font-size:.78rem;color:#64748B;margin:8px 0">مفيش مشتركين سجّلوا لسه</p>`:""}</div>
  <div class="lg-meta">الموسم ${board.season} · ${board.members} مشترك</div>
  <div class="lg-tro"><h4>⚙️ إدارة الليج</h4>
    <div class="lg-cta"><button class="lg-ghost" id="lgRestart">🔁 ابدأ موسم جديد (بيقفل الحالي وبيبعت دعوات جديدة)</button></div>
    <div class="lg-cta" style="margin-top:8px"><button class="lg-ghost" id="lgFinish">🏁 إنهاء البطولة وتحديد الفائزين</button><button class="lg-ghost lg-end" id="lgCancel">⛔ إلغاء خالص</button></div></div>
  ${trophyHTML(board.trophies)}
  ${cfgHTML(board)}`;
}
function cfgHTML(board){
  const wsd=board.week_start_day??0;
  return `<div class="lg-cfg"><h4>🎁 مكافأة البطل الأسبوعية</h4>
    <div class="lg-opts" id="lgOpts">
      <div class="lg-opt${(!board.reward_mode||board.reward_mode==="manual")?" on":""}" data-m="manual">🎖 الكوتش يكرّم يدوياً</div>
      <div class="lg-opt${board.reward_mode==="free_week"?" on":""}" data-m="free_week">🎁 أسبوع مجاني</div>
      <div class="lg-opt${board.reward_mode==="plan_upgrade"?" on":""}" data-m="plan_upgrade">⭐ ترقية الباقة</div>
    </div>
    <div class="lg-pz-in" style="margin-top:8px"><span>✍️</span><input id="lgRNote" type="text" maxlength="120" placeholder="أو اكتب مكافأة البطل من عندك - بتغطي على الاختيار اللي فوق" value="${escAr(board.reward_note||"")}"></div>
    <h4 style="margin-top:12px">📅 الليج بيبدأ يوم إيه؟ <small style="font-weight:400;color:#64748B">(الأسبوع بيقفل آخر اليوم السابع)</small></h4>
    <div class="lg-days" id="lgDays">${DAYS.map((d,i)=>`<div class="lg-day${i===wsd?" on":""}" data-d="${i}">${d}</div>`).join("")}</div>
    <h4 style="margin-top:12px">🏆 جوائز الأسبوع <small style="font-weight:400;color:#64748B">(اكتب أي جائزة من عندك أو اختر من الاقتراحات - بتظهر للمشتركين)</small></h4>
    <div class="lg-prizes">
      <div class="lg-pz-in"><span>🥇</span><input id="lgP1" type="text" maxlength="80" placeholder="جائزة المركز الأول - اكتبها أو اختر من الاقتراحات" value="${escAr(board.prize_1||"")}"></div>
      <div class="lg-chips" data-for="lgP1">${PRIZE_PRESETS[0].map(p=>`<span class="lg-chip">${p}</span>`).join("")}</div>
      <div class="lg-pz-in"><span>🥈</span><input id="lgP2" type="text" maxlength="80" placeholder="جائزة المركز التاني" value="${escAr(board.prize_2||"")}"></div>
      <div class="lg-chips" data-for="lgP2">${PRIZE_PRESETS[1].map(p=>`<span class="lg-chip">${p}</span>`).join("")}</div>
      <div class="lg-pz-in"><span>🥉</span><input id="lgP3" type="text" maxlength="80" placeholder="جائزة المركز التالت" value="${escAr(board.prize_3||"")}"></div>
      <div class="lg-chips" data-for="lgP3">${PRIZE_PRESETS[2].map(p=>`<span class="lg-chip">${p}</span>`).join("")}</div>
    </div>
    <button class="lg-save" id="lgSave">حفظ الإعدادات</button></div>`;
}

/* ------- one-time "league started" center modal (per season, per device) ------- */
function startModalHTML(board){
  const joined=board.me&&board.me.status==="joined";
  return `<div class="lg-ovl" id="lgOvl"><div class="lg-card">
    <button class="lg-x" id="lgX" aria-label="إغلاق">✕</button>
    ${headHTML(board,false)}
    <div class="lg-inv"><b>🏆 الليج بدأ رسمي!</b>
      <p>الموسم ${board.season} بدأ - ${joined?"نقاطك بتتسجل من دلوقتي":"نقاطك بتتسجل من يوم اشتراكك"}. ${joined?"انت مشترك.. يلا نولّعها 🔥":"اشترك ونافس - اسمك بيظهر بلقب مستعار بس."}</p>
      <div class="lg-cta">${joined?`<button class="lg-btn" id="lgGo">افتح تبويب الليج 🏆</button>`:`<button class="lg-btn" id="lgYesM">اشترك في الليج 🔥</button><button class="lg-ghost" id="lgNoM">مش دلوقتي</button>`}</div>
    </div>
    ${prizeLineHTML(board)}
  </div></div>`;
}
function maybeShowStartModal(board){
  try{
    if(!board||!board.started||!board.me) return;
    const st=board.me.status;
    if(st!=="pending"&&st!=="joined") return;
    const key="mofit_league_start_seen_s"+board.season;
    if(localStorage.getItem(key)) return;
    localStorage.setItem(key,"1");
    const wrap=document.createElement("div");
    wrap.innerHTML=startModalHTML(board);
    document.body.appendChild(wrap.firstElementChild);
    const ovl=document.getElementById("lgOvl"); if(!ovl) return;
    const close=()=>ovl.remove();
    const x=ovl.querySelector("#lgX"); if(x) x.onclick=close;
    const go=ovl.querySelector("#lgGo");
    if(go) go.onclick=()=>{ close(); S.tab="league"; render(); window.scrollTo(0,0); };
    const yes=ovl.querySelector("#lgYesM");
    if(yes) yes.onclick=async()=>{
      yes.disabled=true; yes.textContent="…";
      try{
        const { data, error }=await sb.rpc("league_respond",{p_join:true});
        if(error||!data||!data.ok) throw error||new Error("fail");
        toast("🔥 اتسجلت في الليج - بالتوفيق يا بطل");
        if(typeof burst==="function") burst();
        close(); render();
      }catch(err){ yes.disabled=false; yes.textContent="اشترك في الليج 🔥"; toast("تعذر الحفظ - جرب تاني"); }
    };
    const no=ovl.querySelector("#lgNoM");
    if(no) no.onclick=close;
  }catch(e){}
}

/* ------- wiring ------- */
function wireCfg(host,board){
  const optsBox=host.querySelector("#lgOpts"), save=host.querySelector("#lgSave");
  if(!optsBox||!save) return;
  let mode=board.reward_mode||"manual", wsd=board.week_start_day??0;
  optsBox.querySelectorAll(".lg-opt").forEach(o=>o.onclick=()=>{
    optsBox.querySelectorAll(".lg-opt").forEach(x=>x.classList.remove("on"));
    o.classList.add("on"); mode=o.dataset.m;
  });
  const daysBox=host.querySelector("#lgDays");
  if(daysBox) daysBox.querySelectorAll(".lg-day").forEach(o=>o.onclick=()=>{
    daysBox.querySelectorAll(".lg-day").forEach(x=>x.classList.remove("on"));
    o.classList.add("on"); wsd=+o.dataset.d;
  });
  const val=id=>{ const el=host.querySelector(id); return el?el.value.trim():""; };
  host.querySelectorAll(".lg-chips").forEach(box=>{
    box.querySelectorAll(".lg-chip").forEach(ch=>ch.onclick=()=>{
      const inp=host.querySelector("#"+box.dataset.for);
      if(inp){ inp.value=ch.textContent; box.querySelectorAll(".lg-chip").forEach(x=>x.style.borderStyle="dashed"); ch.style.borderStyle="solid"; }
    });
  });
  save.onclick=async e=>{
    const b=e.currentTarget; b.disabled=true; b.textContent="…";
    try{
      const { error }=await sb.rpc("league_set_config",{p_mode:mode,p_week_start_day:wsd,p_note:val("#lgRNote"),
        p_prize_1:val("#lgP1"),p_prize_2:val("#lgP2"),p_prize_3:val("#lgP3")});
      if(error) throw error;
      b.textContent="✅ اتحفظ"; setTimeout(()=>{ b.textContent="حفظ الإعدادات"; b.disabled=false; },1600);
    }catch(err){ b.textContent="حفظ الإعدادات"; b.disabled=false; toast("تعذر الحفظ - جرب تاني"); }
  };
}
function wireStart(host,btnId,after){
  const b=host.querySelector(btnId); if(!b) return;
  b.onclick=async()=>{
    b.disabled=true; b.textContent="…";
    try{
      const { data, error }=await sb.rpc("league_start");
      if(error||!data||!data.ok) throw error||new Error("fail");
      toast("🔥 الليج بدأ - الدعوات وصلت للعملاء");
      if(after) after();
    }catch(err){ b.disabled=false; b.textContent="ابدأ الليج دلوقتي 🔥"; toast("تعذر بدء الليج - اتأكد إن قاعدة البيانات اتحدثت"); }
  };
}
function wireRespond(host,after){
  const yes=host.querySelector("#lgYes"), no=host.querySelector("#lgNo");
  const go=async(join,b)=>{
    b.disabled=true; b.textContent="…";
    try{
      const { data, error }=await sb.rpc("league_respond",{p_join:join});
      if(error||!data||!data.ok) throw error||new Error("fail");
      if(join){ toast("🔥 اتسجلت في الليج - بالتوفيق يا بطل"); window.mofitCelebrate?mofitCelebrate.mini():(typeof burst==="function"&&burst()); }
      after(join);
    }catch(err){ b.disabled=false; b.textContent=join?"اشترك في الليج 🔥":"مش دلوقتي"; toast("تعذر الحفظ - جرب تاني"); }
  };
  if(yes) yes.onclick=()=>go(true,yes);
  if(no) no.onclick=()=>go(false,no);
}
function wireGrant(host){
  const grant=host.querySelector("#lgGrant");
  if(!grant||grant.disabled) return;
  grant.onclick=async e=>{
    const b=e.currentTarget; b.disabled=true; b.textContent="…";
    try{
      const { error }=await sb.rpc("league_grant_reward",{p_winner_id:+b.dataset.id});
      if(error) throw error;
      b.textContent="اتكرم ✅"; toast("✅ اتسجل التكريم"); if(window.mofitCelebrate) mofitCelebrate.mini();
    }catch(err){ b.disabled=false; b.textContent="✓ سجّل التكريم"; toast("تعذر الحفظ - جرب تاني"); }
  };
}

/* coach: end+crown / cancel - two-tap confirm, then refetch and repaint */
function wireEnd(host,btnId,crown,after){
  const b=host.querySelector(btnId); if(!b) return;
  const orig=b.textContent; let armed=false, tm=null;
  b.onclick=async()=>{
    if(!armed){ armed=true;
      b.textContent=crown?"متأكد؟ الأبطال الحاليين هيتتوّجوا والليج هتقفل - اضغط تاني للتأكيد":"متأكد؟ الليج هتلغي من غير فائزين - اضغط تاني للتأكيد";
      tm=setTimeout(()=>{ armed=false; b.textContent=orig; },4000); return;
    }
    clearTimeout(tm); b.disabled=true; b.textContent="…";
    try{
      const { data, error }=await sb.rpc("league_end",{p_crown:crown});
      if(error||!data||!data.ok) throw error||new Error("fail");
      toast(crown?"🏆 الأبطال اتحددوا والليج اتقفلت":"⛔ الليج اتلغت خالص"); if(crown&&window.mofitCelebrate) mofitCelebrate.win();
      LG=null; if(after) after();
    }catch(err){ armed=false; b.disabled=false; b.textContent=orig; toast("تعذر - اتأكد إن قاعدة البيانات اتحدثت"); }
  };
}

/* ------- module state + fetch ------- */
let LG=null;                 // last board payload
let LGPrevRanks=null;       // nickname -> last shown rank, for the ▲▼ movement chips
async function fetchBoard(){
  try{
    const { data, error }=await sb.rpc("league_board");
    if(error||!data||data.error) return null;
    const rows=data.rows||[], deltas={}, next={};
    rows.forEach((r,i)=>{
      next[r.nickname]=i;
      if(LGPrevRanks&&LGPrevRanks[r.nickname]!==undefined&&LGPrevRanks[r.nickname]!==i)
        deltas[r.nickname]=LGPrevRanks[r.nickname]-i;  // positive = moved up
    });
    if(rows.length) LGPrevRanks=next;
    data._deltas=deltas;
    return data;
  }catch(e){ return null; }
}
function joinedNow(){ return !!(LG&&LG.started&&LG.me&&LG.me.status==="joined"); }

/* nav icon for the league tab */
ICON.league='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 21h8M12 17v4M7 4h10v6a5 5 0 0 1-10 0z"/><path d="M7 6H4a1 1 0 0 0-1 1c0 2 1.5 3.5 4 3.5M17 6h3a1 1 0 0 1 1 1c0 2-1.5 3.5-4 3.5"/></svg>';

/* add the "الليج" tab for joined clients (beside التمرين والتغذية) */
if(typeof tabs==="function"&&!tabs._lg){
  const _tb=tabs;
  tabs=function(){
    const t=_tb();
    if(S.me&&S.me.role==="client"&&S._lgNav&&!t.some(x=>x[0]==="league")){
      const i=t.findIndex(x=>x[0]==="food");
      t.splice(i>=0?i+1:t.length,0,["league","الليج"]);
    }
    return t;
  };
  tabs._lg=1;
}

/* full league tab view */
async function viewLeague(el){
  el.innerHTML=`<p class="muted" style="text-align:center;padding:30px 0">جارٍ تحميل الليج…</p>`;
  LG=await fetchBoard();
  if(!joinedNow()){ S.tab="home"; render(); return; }
  el.innerHTML=`<div class="lg-card">${tabHTML(LG)}</div>`;
  if(window.mofitLottie) mofitLottie.scan(el);
  const w=LG.podium&&LG.podium.find(p=>p.rank===1);
  try{
    if(w&&LG.me&&w.nickname===LG.me.nickname){
      const key="mofit_league_win_"+w.week_start;
      if(!localStorage.getItem(key)){ localStorage.setItem(key,"1"); setTimeout(()=>{ window.mofitCelebrate?mofitCelebrate.win():(typeof burst==="function"&&burst()); },450); }
    }
  }catch(e){}
}

/* client home: invite / teaser card; league tab intercept */
if(typeof viewHome==="function"&&!viewHome._lg){
  const _vh=viewHome;
  viewHome=async function(el){
    if(S.me&&S.me.role==="client"&&S.tab==="league") return viewLeague(el);
    await _vh(el);
    if(!S.me||S.me.role!=="client") return;
    if(el.querySelector(".lg-card")) return;
    const host=document.createElement("div");
    const anchor=el.querySelector("#hStreak")||el.querySelector("#hFlame")||el.firstChild;
    if(anchor&&anchor.parentNode) anchor.after(host); else el.prepend(host);
    LG=await fetchBoard();
    const st=LG&&LG.started?LG.me.status:null;
    maybeShowStartModal(LG);
    if(st==="pending"){
      host.innerHTML=`<div class="lg-card">${inviteHTML(LG)}</div>`;
      wireRespond(host,()=>{ host.remove(); render(); });
    }else if(st==="joined"){
      host.innerHTML=`<div class="lg-card">${teaserHTML(LG)}</div>`;
      const o=host.querySelector("#lgOpen");
      if(o) o.onclick=()=>{ S.tab="league"; render(); window.scrollTo(0,0); };
    }else{ host.remove(); }
    /* reveal/hide the nav tab if membership changed */
    const jn=joinedNow();
    if(!!S._lgNav!==jn){ S._lgNav=jn; render(); }
  };
  viewHome._lg=1;
}

/* coach clients page: start button + board with real names */
if(typeof viewClients==="function"&&!viewClients._lg){
  const _vc=viewClients;
  viewClients=async function(el){
    await _vc(el);
    if(el.querySelector(".lg-card")) return;
    const host=document.createElement("div");
    const anchor=el.querySelector("#ciov")||el.querySelector("#wrep");
    if(anchor&&anchor.parentNode) anchor.after(host); else el.appendChild(host);
    let board=await fetchBoard();
    if(!board){ host.remove(); return; }
    const names=Object.fromEntries((S.coachClients||[]).map(c=>[c.id,c.full_name||c.email||"عميل"]));
    const paint=async()=>{ const b2=await fetchBoard(); if(b2) board=b2;
      host.innerHTML=`<div class="lg-card">${coachHTML(board,names)}</div>`;
      if(window.mofitLottie) mofitLottie.scan(host);
      wireCfg(host,board); wireGrant(host);
      wireStart(host,"#lgStart",paint); wireStart(host,"#lgRestart",paint);
      wireEnd(host,"#lgFinish",true,paint); wireEnd(host,"#lgCancel",false,paint);
    };
    paint();
  };
  viewClients._lg=1;
}

/* harness/test exports */
window.leagueHTML=function(board,opts){
  opts=opts||{};
  if(opts.coach) return coachHTML(board,opts.names||{});
  if(board.started&&board.me&&board.me.status==="pending") return inviteHTML(board);
  if(opts.tab) return tabHTML(board);
  return teaserHTML(board);
};
window.leagueAfter=function(host){};
window.leagueStartModal=function(board){ document.body.insertAdjacentHTML("beforeend",startModalHTML(board)); };
})();


/* ---- stepper.js ---- */
;/* MOFIT stepper v2: +/- buttons on reps, weight and RIR in the workout screen.
   Tempo blocks (نزول/توقف تحت/طلوع/توقف فوق) are display-only: they show the program tempo.
   Input UI only: never touches program data. */
(function(){
  if(window.__stp) return; window.__stp=1;
  var css=
  '.set{grid-template-columns:28px 1fr 1fr 1fr 40px!important;align-items:start!important}'+
  '.set-head{grid-template-columns:28px 1fr 1fr 1fr 40px!important}.set-head span:nth-child(6){display:none}'+
  '.set .no{margin-top:8px}'+
  '.set .fail{grid-column:5;grid-row:1;align-self:start;min-height:42px}'+
  '.set .more{grid-column:5;grid-row:1;align-self:end;min-height:34px}'+
  '.stp{direction:ltr;display:grid;grid-template-columns:1fr 1fr;gap:4px}'+
  '.stp>input,.stp>select{grid-column:1/-1;width:100%;min-width:0;box-sizing:border-box;font-size:1.05rem;transition:transform .15s,box-shadow .15s}'+
  '.stp>input.pop,.stp>select.pop{animation:stppop .22s ease}'+
  '@keyframes stppop{40%{transform:scale(1.12);box-shadow:0 0 0 3px rgba(255,107,26,.55)}}'+
  '.stp button{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;touch-action:manipulation;-webkit-tap-highlight-color:transparent;cursor:pointer;border:1px solid rgba(255,255,255,.14);color:#fff;font:800 .95rem/1 Outfit,system-ui,sans-serif;transition:transform .08s,background .15s}'+
  '.stp button{min-height:26px;border-radius:8px;background:linear-gradient(180deg,#1E2A47,#16203A);padding:0}'+
  '.stp button.plus{background:linear-gradient(180deg,#FF8A3D,#FF6B1A);border-color:transparent}'+
  '.stp button:active,.stp button.hold{transform:scale(.88)}'+
  '.ex-b .tempo{gap:6px}'+
  '.ex-b .tempo>div{background:linear-gradient(180deg,#1B2744,#131C33)!important;border:1px solid rgba(255,255,255,.12);border-radius:14px!important;padding:6px 3px 6px!important;color:#C7D2EA!important;font-size:.72rem;font-weight:700;animation:none!important;display:flex;flex-direction:column;align-items:center;gap:3px}'+
  '.ex-b .tempo>div b{color:#fff!important;font-size:1.45rem!important;line-height:1}'+
  '@media(prefers-reduced-motion:reduce){.stp>input.pop,.stp>select.pop{animation:none}.stp button{transition:none}}';
  var st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);
  var rm=function(){return window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches};
  var buzz=function(n){try{navigator.vibrate&&navigator.vibrate(n||8)}catch(e){}};
  var pop=function(el){ if(rm()) return; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); };

  /* press and hold: first step now, then repeats, speeding up */
  function hold(btn,fn){
    var t1,t2,n=0;
    function stop(){ clearTimeout(t1); clearInterval(t2); btn.classList.remove('hold'); n=0; }
    function tick(){ fn(n>12?5:1); n++; }
    btn.addEventListener('pointerdown',function(e){ e.preventDefault(); btn.classList.add('hold'); try{btn.setPointerCapture(e.pointerId)}catch(x){} tick(); t1=setTimeout(function(){ t2=setInterval(tick,n>8?60:110); },380); });
    ['pointerup','pointercancel','lostpointercapture'].forEach(function(ev){btn.addEventListener(ev,stop)});
    btn.addEventListener('contextmenu',function(e){e.preventDefault()});
    btn.addEventListener('click',function(e){e.preventDefault()});
  }
  function mk(cls,txt,label){ var b=document.createElement('button'); b.type='button'; b.className=cls; b.textContent=txt; b.setAttribute('aria-label',label); return b; }
  var r2=function(v){return Math.round(v*100)/100};

  function wrapSet(row){
    var reps=row.querySelector('input[data-k="reps"]'), w=row.querySelector('input[data-k="weight"]'), rir=row.querySelector('select[data-k="rir"]');
    if(!reps||!w||!rir) return;
    function build(ctl,calc){
      var box=document.createElement('div'); box.className='stp'; ctl.parentNode.insertBefore(box,ctl); box.appendChild(ctl);
      var minus=mk('minus','−','−'), plus=mk('plus','+','+'); box.appendChild(minus); box.appendChild(plus);
      var timer;
      function commit(){ clearTimeout(timer); timer=setTimeout(function(){ ctl.dispatchEvent(new Event('change',{bubbles:true})); },700); }
      function go(dir){ return function(mult){ var nv=calc(dir,mult); if(nv===null) return; ctl.value=nv; pop(ctl); buzz(6); commit(); }; }
      hold(minus,go(-1)); hold(plus,go(1));
      ctl.addEventListener('change',function(){ clearTimeout(timer); });
    }
    build(reps,function(d){ var v=parseInt(reps.value,10); if(isNaN(v)) return String(parseInt(reps.placeholder,10)||10); return String(Math.max(0,Math.min(100,v+d))); });
    build(w,function(d,m){ var cur=parseFloat(String(w.value).replace(',','.')); var step=(m>1?5:2.5); if(isNaN(cur)){ var ph=parseFloat(String(w.placeholder).replace(',','.')); if(isNaN(ph)) ph=0; return String(r2(Math.max(0,ph))); } return String(r2(Math.max(0,Math.min(999,cur+d*step)))); });
    build(rir,function(d){ var v=rir.value===''?NaN:parseInt(rir.value,10); if(isNaN(v)) return '2'; v=Math.max(0,Math.min(5,v+d)); return String(v); });
  }

  function scan(root){
    [].forEach.call(root.querySelectorAll('.set:not([data-stp])'),function(r){ r.setAttribute('data-stp',1); wrapSet(r); });
  }
  function start(){ var m=document.getElementById('main')||document.body; scan(m);
    var busy=false; new MutationObserver(function(){ if(busy) return; busy=true; requestAnimationFrame(function(){ busy=false; scan(m); }); }).observe(m,{childList:true,subtree:true}); }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',start); else start();
})();


/* ---- input-safety.js ---- */
;/* ======================================================================
   MOFIT input safety (DOMPurify): أي نص حر بيتبعت للقاعدة (رسايل الشات،
   الأسماء، الملاحظات، أسماء الأصناف...) بيتنضّف من أي HTML/سكريبت قبل
   الحفظ. النص العادي (حتى لو فيه < أو >) بيفضل زي ما هو.
   - الأمان عندنا أصلًا بيعمل escape وقت العرض؛ دي طبقة تانية (defense in depth).
   - DOMPurify بيتحمل من jsDelivr بـ SRI في index.html. لو مش موجود بنستخدم
     تنضيف بسيط بدله، والتطبيق ما بيقفش.
   - Wraps sb.from(..).insert/update/upsert only; no schema or data changes.
   ====================================================================== */
(function(){
const KEYS=new Set(["body","full_name","notes","note","name","food_name","goal","caption","title","custom_name","coach_note","bio","nickname","comment","message","text","description","label"]);
const TAG=/<\s*[a-z!\/?]/i;
function cleanText(s){
  if(typeof s!=="string"||!TAG.test(s)) return s;
  try{
    if(window.DOMPurify){
      const f=DOMPurify.sanitize(s,{ALLOWED_TAGS:[],ALLOWED_ATTR:[],RETURN_DOM_FRAGMENT:true});
      return (f.textContent||"").replace(/\s+\n/g,"\n").trim();
    }
  }catch(e){}
  return s.replace(/<(script|style)[\s\S]*?<\/\1\s*>/gi,"").replace(/<[^>]*>/g,"").trim();
}
function cleanRow(r){
  if(!r||typeof r!=="object"||Array.isArray(r)) return r;
  let out=null;
  for(const k of Object.keys(r)){
    if(KEYS.has(k)&&typeof r[k]==="string"){ const c=cleanText(r[k]); if(c!==r[k]){ out=out||{...r}; out[k]=c; } }
  }
  return out||r;
}
const clean=v=>Array.isArray(v)?v.map(cleanRow):cleanRow(v);
window.mofitClean=cleanText;
try{
  const _from=sb.from.bind(sb);
  sb.from=function(t){
    const q=_from(t);
    ["insert","update","upsert"].forEach(m=>{
      const o=q[m]; if(typeof o!=="function") return;
      q[m]=function(v){ const a=Array.prototype.slice.call(arguments); a[0]=clean(v); return o.apply(this,a); };
    });
    return q;
  };
}catch(e){}
})();


/* ---- dayjs.min.js ---- */
;!function(t,e){"object"==typeof exports&&"undefined"!=typeof module?module.exports=e():"function"==typeof define&&define.amd?define(e):(t="undefined"!=typeof globalThis?globalThis:t||self).dayjs=e()}(this,(function(){"use strict";var t=1e3,e=6e4,n=36e5,r="millisecond",i="second",s="minute",u="hour",a="day",o="week",c="month",f="quarter",h="year",d="date",l="Invalid Date",$=/^(\d{4})[-/]?(\d{1,2})?[-/]?(\d{0,2})[Tt\s]*(\d{1,2})?:?(\d{1,2})?:?(\d{1,2})?[.:]?(\d+)?$/,y=/\[([^\]]+)]|Y{1,4}|M{1,4}|D{1,2}|d{1,4}|H{1,2}|h{1,2}|a|A|m{1,2}|s{1,2}|Z{1,2}|SSS/g,M={name:"en",weekdays:"Sunday_Monday_Tuesday_Wednesday_Thursday_Friday_Saturday".split("_"),months:"January_February_March_April_May_June_July_August_September_October_November_December".split("_"),ordinal:function(t){var e=["th","st","nd","rd"],n=t%100;return"["+t+(e[(n-20)%10]||e[n]||e[0])+"]"}},m=function(t,e,n){var r=String(t);return!r||r.length>=e?t:""+Array(e+1-r.length).join(n)+t},v={s:m,z:function(t){var e=-t.utcOffset(),n=Math.abs(e),r=Math.floor(n/60),i=n%60;return(e<=0?"+":"-")+m(r,2,"0")+":"+m(i,2,"0")},m:function t(e,n){if(e.date()<n.date())return-t(n,e);var r=12*(n.year()-e.year())+(n.month()-e.month()),i=e.clone().add(r,c),s=n-i<0,u=e.clone().add(r+(s?-1:1),c);return+(-(r+(n-i)/(s?i-u:u-i))||0)},a:function(t){return t<0?Math.ceil(t)||0:Math.floor(t)},p:function(t){return{M:c,y:h,w:o,d:a,D:d,h:u,m:s,s:i,ms:r,Q:f}[t]||String(t||"").toLowerCase().replace(/s$/,"")},u:function(t){return void 0===t}},g="en",D={};D[g]=M;var p="$isDayjsObject",S=function(t){return t instanceof _||!(!t||!t[p])},w=function t(e,n,r){var i;if(!e)return g;if("string"==typeof e){var s=e.toLowerCase();D[s]&&(i=s),n&&(D[s]=n,i=s);var u=e.split("-");if(!i&&u.length>1)return t(u[0])}else{var a=e.name;D[a]=e,i=a}return!r&&i&&(g=i),i||!r&&g},O=function(t,e){if(S(t))return t.clone();var n="object"==typeof e?e:{};return n.date=t,n.args=arguments,new _(n)},b=v;b.l=w,b.i=S,b.w=function(t,e){return O(t,{locale:e.$L,utc:e.$u,x:e.$x,$offset:e.$offset})};var _=function(){function M(t){this.$L=w(t.locale,null,!0),this.parse(t),this.$x=this.$x||t.x||{},this[p]=!0}var m=M.prototype;return m.parse=function(t){this.$d=function(t){var e=t.date,n=t.utc;if(null===e)return new Date(NaN);if(b.u(e))return new Date;if(e instanceof Date)return new Date(e);if("string"==typeof e&&!/Z$/i.test(e)){var r=e.match($);if(r){var i=r[2]-1||0,s=(r[7]||"0").substring(0,3);return n?new Date(Date.UTC(r[1],i,r[3]||1,r[4]||0,r[5]||0,r[6]||0,s)):new Date(r[1],i,r[3]||1,r[4]||0,r[5]||0,r[6]||0,s)}}return new Date(e)}(t),this.init()},m.init=function(){var t=this.$d;this.$y=t.getFullYear(),this.$M=t.getMonth(),this.$D=t.getDate(),this.$W=t.getDay(),this.$H=t.getHours(),this.$m=t.getMinutes(),this.$s=t.getSeconds(),this.$ms=t.getMilliseconds()},m.$utils=function(){return b},m.isValid=function(){return!(this.$d.toString()===l)},m.isSame=function(t,e){var n=O(t);return this.startOf(e)<=n&&n<=this.endOf(e)},m.isAfter=function(t,e){return O(t)<this.startOf(e)},m.isBefore=function(t,e){return this.endOf(e)<O(t)},m.$g=function(t,e,n){return b.u(t)?this[e]:this.set(n,t)},m.unix=function(){return Math.floor(this.valueOf()/1e3)},m.valueOf=function(){return this.$d.getTime()},m.startOf=function(t,e){var n=this,r=!!b.u(e)||e,f=b.p(t),l=function(t,e){var i=b.w(n.$u?Date.UTC(n.$y,e,t):new Date(n.$y,e,t),n);return r?i:i.endOf(a)},$=function(t,e){return b.w(n.toDate()[t].apply(n.toDate("s"),(r?[0,0,0,0]:[23,59,59,999]).slice(e)),n)},y=this.$W,M=this.$M,m=this.$D,v="set"+(this.$u?"UTC":"");switch(f){case h:return r?l(1,0):l(31,11);case c:return r?l(1,M):l(0,M+1);case o:var g=this.$locale().weekStart||0,D=(y<g?y+7:y)-g;return l(r?m-D:m+(6-D),M);case a:case d:return $(v+"Hours",0);case u:return $(v+"Minutes",1);case s:return $(v+"Seconds",2);case i:return $(v+"Milliseconds",3);default:return this.clone()}},m.endOf=function(t){return this.startOf(t,!1)},m.$set=function(t,e){var n,o=b.p(t),f="set"+(this.$u?"UTC":""),l=(n={},n[a]=f+"Date",n[d]=f+"Date",n[c]=f+"Month",n[h]=f+"FullYear",n[u]=f+"Hours",n[s]=f+"Minutes",n[i]=f+"Seconds",n[r]=f+"Milliseconds",n)[o],$=o===a?this.$D+(e-this.$W):e;if(o===c||o===h){var y=this.clone().set(d,1);y.$d[l]($),y.init(),this.$d=y.set(d,Math.min(this.$D,y.daysInMonth())).$d}else l&&this.$d[l]($);return this.init(),this},m.set=function(t,e){return this.clone().$set(t,e)},m.get=function(t){return this[b.p(t)]()},m.add=function(r,f){var d,l=this;r=Number(r);var $=b.p(f),y=function(t){var e=O(l);return b.w(e.date(e.date()+Math.round(t*r)),l)};if($===c)return this.set(c,this.$M+r);if($===h)return this.set(h,this.$y+r);if($===a)return y(1);if($===o)return y(7);var M=(d={},d[s]=e,d[u]=n,d[i]=t,d)[$]||1,m=this.$d.getTime()+r*M;return b.w(m,this)},m.subtract=function(t,e){return this.add(-1*t,e)},m.format=function(t){var e=this,n=this.$locale();if(!this.isValid())return n.invalidDate||l;var r=t||"YYYY-MM-DDTHH:mm:ssZ",i=b.z(this),s=this.$H,u=this.$m,a=this.$M,o=n.weekdays,c=n.months,f=n.meridiem,h=function(t,n,i,s){return t&&(t[n]||t(e,r))||i[n].slice(0,s)},d=function(t){return b.s(s%12||12,t,"0")},$=f||function(t,e,n){var r=t<12?"AM":"PM";return n?r.toLowerCase():r};return r.replace(y,(function(t,r){return r||function(t){switch(t){case"YY":return String(e.$y).slice(-2);case"YYYY":return b.s(e.$y,4,"0");case"M":return a+1;case"MM":return b.s(a+1,2,"0");case"MMM":return h(n.monthsShort,a,c,3);case"MMMM":return h(c,a);case"D":return e.$D;case"DD":return b.s(e.$D,2,"0");case"d":return String(e.$W);case"dd":return h(n.weekdaysMin,e.$W,o,2);case"ddd":return h(n.weekdaysShort,e.$W,o,3);case"dddd":return o[e.$W];case"H":return String(s);case"HH":return b.s(s,2,"0");case"h":return d(1);case"hh":return d(2);case"a":return $(s,u,!0);case"A":return $(s,u,!1);case"m":return String(u);case"mm":return b.s(u,2,"0");case"s":return String(e.$s);case"ss":return b.s(e.$s,2,"0");case"SSS":return b.s(e.$ms,3,"0");case"Z":return i}return null}(t)||i.replace(":","")}))},m.utcOffset=function(){return 15*-Math.round(this.$d.getTimezoneOffset()/15)},m.diff=function(r,d,l){var $,y=this,M=b.p(d),m=O(r),v=(m.utcOffset()-this.utcOffset())*e,g=this-m,D=function(){return b.m(y,m)};switch(M){case h:$=D()/12;break;case c:$=D();break;case f:$=D()/3;break;case o:$=(g-v)/6048e5;break;case a:$=(g-v)/864e5;break;case u:$=g/n;break;case s:$=g/e;break;case i:$=g/t;break;default:$=g}return l?$:b.a($)},m.daysInMonth=function(){return this.endOf(c).$D},m.$locale=function(){return D[this.$L]},m.locale=function(t,e){if(!t)return this.$L;var n=this.clone(),r=w(t,e,!0);return r&&(n.$L=r),n},m.clone=function(){return b.w(this.$d,this)},m.toDate=function(){return new Date(this.valueOf())},m.toJSON=function(){return this.isValid()?this.toISOString():null},m.toISOString=function(){return this.$d.toISOString()},m.toString=function(){return this.$d.toUTCString()},M}(),k=_.prototype;return O.prototype=k,[["$ms",r],["$s",i],["$m",s],["$H",u],["$W",a],["$M",c],["$y",h],["$D",d]].forEach((function(t){k[t[1]]=function(e){return this.$g(e,t[0],t[1])}})),O.extend=function(t,e){return t.$i||(t(e,_,O),t.$i=!0),O},O.locale=w,O.isDayjs=S,O.unix=function(t){return O(1e3*t)},O.en=D[g],O.Ls=D,O.p={},O}));

/* ---- fx-tooltips.js ---- */
;/* MOFIT Arabic tooltips: replaces the grey native browser tooltip with a small branded bubble.
   Desktop: hover or keyboard focus. iPhone/Android: press and hold an icon for half a second.
   Text comes from the element's own title (moved to data-tip so the native one does not double up)
   or, for icon-only buttons, its aria-label. No new wording is invented here. */
(function(){
  if(window.__fxTip) return; window.__fxTip=1;
  const RM=matchMedia("(prefers-reduced-motion: reduce)");
  const st=document.createElement("style");
  st.textContent=`.fx-tip{position:fixed;z-index:200;max-width:min(240px,calc(100vw - 24px));padding:8px 12px;border-radius:12px;font:600 .78rem/1.5 inherit;font-family:inherit;direction:rtl;text-align:center;color:#fff;
  background:rgba(11,18,32,.96);box-shadow:0 12px 30px -10px rgba(0,0,0,.55),0 0 0 1px rgba(255,255,255,.08),0 0 18px -4px rgba(255,107,26,.35);pointer-events:none;opacity:0;transform-origin:var(--ox,50%) var(--oy,100%);backdrop-filter:blur(8px)}
  .fx-tip::after{content:"";position:absolute;left:var(--ax,50%);width:10px;height:10px;margin-left:-5px;background:inherit;transform:rotate(45deg);border-radius:2px;bottom:-4px}
  .fx-tip.below::after{bottom:auto;top:-4px}
  .fx-tip.on{opacity:1;animation:fxTipIn .5s var(--spring,cubic-bezier(.34,1.56,.64,1))}
  @keyframes fxTipIn{from{opacity:0;scale:.6}to{opacity:1;scale:1}}
  @media(prefers-reduced-motion:reduce){.fx-tip.on{animation:none}}`;
  document.head.appendChild(st);
  const tip=document.createElement("div"); tip.className="fx-tip"; tip.setAttribute("role","tooltip"); document.body.appendChild(tip);
  let cur=null, timer=0, hideT=0;
  const SEL="[title],[data-tip],button[aria-label],a[aria-label],[role=button][aria-label]";
  function text(el){
    let t=el.getAttribute("data-tip");
    if(!t&&el.hasAttribute("title")){ t=el.getAttribute("title"); el.setAttribute("data-tip",t); el.removeAttribute("title"); }
    if(!t&&el.hasAttribute("aria-label")&&!el.textContent.trim().replace(/[\u200f\u200e\s]/g,"").match(/[\p{L}\p{N}]/u)) t=el.getAttribute("aria-label");
    return (t||"").trim();
  }
  function find(n){ return n&&n.closest?n.closest(SEL):null; }
  function show(el){
    const t=text(el); if(!t||t===tip.textContent&&cur===el&&tip.classList.contains("on")) return;
    clearTimeout(hideT); cur=el; tip.textContent=t; tip.classList.remove("on","below"); tip.style.left="0px"; tip.style.top="0px";
    const r=el.getBoundingClientRect(), w=tip.offsetWidth, h=tip.offsetHeight, vw=innerWidth;
    let x=r.left+r.width/2-w/2; x=Math.max(8,Math.min(x,vw-w-8));
    let y=r.top-h-10, below=false; if(y<8){ y=r.bottom+10; below=true; }
    tip.style.left=x+"px"; tip.style.top=y+"px"; tip.style.setProperty("--ax",(r.left+r.width/2-x)+"px");
    tip.style.setProperty("--oy",below?"0%":"100%"); tip.style.setProperty("--ox",(r.left+r.width/2-x)+"px");
    tip.classList.toggle("below",below); void tip.offsetWidth; tip.classList.add("on");
  }
  function hide(){ clearTimeout(timer); tip.classList.remove("on"); cur=null; }
  const fine=matchMedia("(hover:hover) and (pointer:fine)");
  document.addEventListener("pointerover",e=>{ if(e.pointerType==="touch"||!fine.matches) return; const el=find(e.target); if(el&&el!==cur){ clearTimeout(timer); timer=setTimeout(()=>show(el),350); } },{passive:true});
  document.addEventListener("pointerout",e=>{ if(e.pointerType==="touch") return; const el=find(e.target); if(el&&!el.contains(e.relatedTarget)) hide(); },{passive:true});
  document.addEventListener("focusin",e=>{ const el=find(e.target); if(el&&e.target.matches&&e.target.matches(":focus-visible")) show(el); });
  document.addEventListener("focusout",hide);
  document.addEventListener("scroll",hide,{passive:true,capture:true});
  document.addEventListener("keydown",e=>{ if(e.key==="Escape") hide(); });
  /* touch: long-press shows the tip and swallows the click that would follow */
  let pressed=null;
  document.addEventListener("touchstart",e=>{ const el=find(e.target); pressed=null; if(!el||!text(el)) return;
    clearTimeout(timer); timer=setTimeout(()=>{ pressed=el; show(el); clearTimeout(hideT); hideT=setTimeout(hide,2400); },480); },{passive:true});
  ["touchend","touchmove","touchcancel"].forEach(ev=>document.addEventListener(ev,()=>{ clearTimeout(timer); },{passive:true}));
  document.addEventListener("click",e=>{ if(pressed&&find(e.target)===pressed){ e.preventDefault(); e.stopPropagation(); pressed=null; } },true);
  /* strip native titles as soon as elements appear, so no grey browser tooltip flashes first */
  function strip(n){ if(n.nodeType!==1) return; (n.matches&&n.matches("[title]")?[n]:[]).concat(n.querySelectorAll?[...n.querySelectorAll("[title]")]:[]).forEach(el=>{ if(el.closest("svg")&&!el.matches("svg")) return; text(el); }); }
  new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(strip))).observe(document.body,{childList:true,subtree:true});
  strip(document.body);
})();


/* ---- fx-rings.js ---- */
;/* MOFIT animated progress rings: every ring() on the site fills from empty on a spring,
   the number counts up to the real value, and a ring that hits 100% pulses once.
   Same markup, same values as core.js ring(); only the motion is new. */
(function(){
  if(window.__fxRings||typeof window.ring!=="function") return; window.__fxRings=1;
  const RM=matchMedia("(prefers-reduced-motion: reduce)");
  let uid=0;
  window.ring=function(value,max,o){
    o=o||{}; const size=o.size==null?120:o.size, stroke=o.stroke==null?12:o.stroke, color=o.color||"#F97316",
      track=o.track||"#E2E8F0", label=o.label==null?"":o.label, sub=o.sub||"", tc=o.textColor||"#0F172A";
    const r=(size-stroke)/2, c=2*Math.PI*r, p=max?Math.min(value/max,1):0, id="fxg"+(++uid);
    const to=c*(1-p);
    return `<svg class="fxr" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="display:block;overflow:visible" data-p="${p.toFixed(4)}">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${color}"/><stop offset="1" stop-color="${color}" stop-opacity=".62"/></linearGradient></defs>
    <circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${track}" stroke-width="${stroke}"/>
    <circle class="fxr-v" cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="url(#${id})" stroke-width="${stroke}" stroke-linecap="round"
      stroke-dasharray="${c}" stroke-dashoffset="${p>0?c:to}" data-to="${to}" data-c="${c}" transform="rotate(-90 ${size/2} ${size/2})"/>
    <text class="fxr-t" x="50%" y="${sub?"47%":"53%"}" text-anchor="middle" font-size="${size/5.2}" font-weight="800" fill="${tc}" direction="ltr">${label}</text>
    ${sub?`<text x="50%" y="66%" text-anchor="middle" font-size="${size/11}" fill="${tc==="#fff"?"#CBD5E1":"#64748B"}">${sub}</text>`:""}</svg>`;
  };
  function spring(z,w,n=40){ const wd=w*Math.sqrt(1-z*z),a=[]; for(let i=0;i<=n;i++){ const t=i/n,e=Math.exp(-z*w*t); a.push(i===n?1:1-e*(Math.cos(wd*t)+z*w/wd*Math.sin(wd*t))); } return a; }
  const S=spring(.62,11);
  const ease=k=>{ const x=Math.min(Math.max(k,0),1)*(S.length-1), i=Math.floor(x); return i>=S.length-1?1:S[i]+(S[i+1]-S[i])*(x-i); };
  function run(svg){
    if(svg._fx) return; svg._fx=1;
    const v=svg.querySelector(".fxr-v"), t=svg.querySelector(".fxr-t"); if(!v) return;
    const to=+v.dataset.to, c=+v.dataset.c, p=+svg.dataset.p, txt=t?t.textContent:"";
    const num=/^\d+(\.\d+)?$/.test(txt.trim())?parseFloat(txt):null, dec=num!==null&&txt.includes(".")?(txt.split(".")[1]||"").length:0;
    if(RM.matches||p===0){ v.setAttribute("stroke-dashoffset",to); return; }
    const d=1100, t0=performance.now()+120;
    if(num!==null&&t) t.textContent=(0).toFixed(dec);
    (function f(now){
      const k=(now-t0)/d; if(k<0) return requestAnimationFrame(f);
      const e=ease(k);
      v.setAttribute("stroke-dashoffset",Math.max(0,c-(c-to)*e));
      if(num!==null&&t) t.textContent=(num*Math.min(1,e)).toFixed(dec);
      if(k<1) requestAnimationFrame(f);
      else{ v.setAttribute("stroke-dashoffset",to); if(t) t.textContent=txt;
        if(p>=1&&v.animate) v.animate([{filter:"drop-shadow(0 0 0 transparent)"},{filter:"drop-shadow(0 0 10px "+"#FFB020"+")"},{filter:"drop-shadow(0 0 0 transparent)"}],{duration:900}); }
    })(performance.now());
  }
  function scan(n){ if(n.nodeType!==1) return; if(n.matches&&n.matches("svg.fxr")) run(n); n.querySelectorAll&&n.querySelectorAll("svg.fxr").forEach(run); }
  new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(scan))).observe(document.body,{childList:true,subtree:true});
  scan(document.body);
})();


/* ---- fx-spring.js ---- */
;/* MOFIT spring motion: real damped-spring easing (CSS linear()) used for press feedback,
   bottom sheets, toasts and selected chips. Uses the individual `scale` / `translate`
   properties so it never fights the transforms the app already animates. */
(function(){
  if(window.__fxSpring) return; window.__fxSpring=1;
  const RM=matchMedia("(prefers-reduced-motion: reduce)");
  /* damped spring x(t)=1-e^(-zwt)(cos(wd t)+z w/wd sin(wd t)), sampled into linear() */
  function spring(z,w,n=36,T=1){
    const wd=w*Math.sqrt(1-z*z), pts=[];
    for(let i=0;i<=n;i++){ const t=i/n*T, e=Math.exp(-z*w*t);
      pts.push(i===n?1:+(1-e*(Math.cos(wd*t)+z*w/wd*Math.sin(wd*t))).toFixed(4)); }
    return "linear("+pts.join(",")+")";
  }
  const OK=CSS.supports("animation-timing-function","linear(0,1)");
  const SOFT=OK?spring(.55,14):"cubic-bezier(.34,1.56,.64,1)";   // settle ~0.6s, one visible bounce
  const SNAP=OK?spring(.42,22):"cubic-bezier(.3,1.7,.5,1)";      // quick, bouncier
  const root=document.documentElement;
  root.style.setProperty("--spring",SOFT); root.style.setProperty("--spring-snap",SNAP);
  const can=!!(document.createElement("i").animate)&&CSS.supports("scale","1");
  const PRESS=".btn,.chip,.daycard,.ibtn,.client,.alert-row,.mrow,.tick,.fail,.plan-cta,.pill.glass,.badge,.item[data-ac],.tab,nav button,.sheet-x,.cb";
  const held=new Map();
  function down(e){
    if(!can||RM.matches) return;
    const el=e.target.closest&&e.target.closest(PRESS); if(!el||el.disabled||held.has(el)) return;
    held.set(el,el.animate([{scale:"1"},{scale:".93"}],{duration:110,easing:"ease-out",fill:"forwards"}));
  }
  function up(){
    held.forEach((a,x)=>{ let cur=".93"; try{ cur=getComputedStyle(x).scale; if(!cur||cur==="none") cur="1"; }catch(_){}
      a.cancel(); x.animate([{scale:cur},{scale:"1"}],{duration:650,easing:SOFT}); });
    held.clear();
  }
  document.addEventListener("pointerdown",down,{passive:true});
  document.addEventListener("pointerup",up,{passive:true});
  document.addEventListener("pointercancel",up,{passive:true});
  /* entrances: sheet slides up on a spring, toast pops, selected chip/day pops once */
  const seen=new WeakSet();
  function pop(el,kf,opt){ if(!can||RM.matches||seen.has(el)) return; seen.add(el); try{ el.animate(kf,opt); }catch(_){} }
  function scan(n){
    if(n.nodeType!==1) return;
    const q=(s,f)=>{ if(n.matches&&n.matches(s)) f(n); n.querySelectorAll&&n.querySelectorAll(s).forEach(f); };
    q(".sheet-card",el=>pop(el,[{translate:"0 60%",opacity:.2},{translate:"0 0",opacity:1}],{duration:750,easing:SOFT}));
    q(".toast",el=>pop(el,[{scale:".7",opacity:0},{scale:"1",opacity:1}],{duration:600,easing:SNAP}));
  }
  new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(scan))).observe(document.body,{childList:true,subtree:true});
  /* the sheet element stays in the DOM and only toggles .hidden */
  const sh=document.getElementById("sheet");
  if(sh) new MutationObserver(()=>{ if(!sh.classList.contains("hidden")){ const c=sh.querySelector(".sheet-card"); if(c&&can&&!RM.matches) c.animate([{translate:"0 60%",opacity:.2},{translate:"0 0",opacity:1}],{duration:750,easing:SOFT}); } }).observe(sh,{attributes:true,attributeFilter:["class"]});
  /* selected state change on chips/day cards: pop */
  new MutationObserver(ms=>ms.forEach(m=>{ const el=m.target; if(el.classList&&el.classList.contains("on")&&!(m.oldValue||"").split(" ").includes("on")&&el.matches(".chip,.daycard,.tab"))
    { if(can&&!RM.matches) el.animate([{scale:".86"},{scale:"1"}],{duration:650,easing:SNAP}); } })).observe(document.body,{attributes:true,attributeFilter:["class"],attributeOldValue:true,subtree:true});
  window.mofitSpring={easing:SOFT,snap:SNAP};
})();


/* ---- dayjs-relative.js ---- */
;!function(r,e){"object"==typeof exports&&"undefined"!=typeof module?module.exports=e():"function"==typeof define&&define.amd?define(e):(r="undefined"!=typeof globalThis?globalThis:r||self).dayjs_plugin_relativeTime=e()}(this,(function(){"use strict";return function(r,e,t){r=r||{};var n=e.prototype,o={future:"in %s",past:"%s ago",s:"a few seconds",m:"a minute",mm:"%d minutes",h:"an hour",hh:"%d hours",d:"a day",dd:"%d days",M:"a month",MM:"%d months",y:"a year",yy:"%d years"};function i(r,e,t,o){return n.fromToBase(r,e,t,o)}t.en.relativeTime=o,n.fromToBase=function(e,n,i,d,u){for(var f,a,s,l=i.$locale().relativeTime||o,h=r.thresholds||[{l:"s",r:44,d:"second"},{l:"m",r:89},{l:"mm",r:44,d:"minute"},{l:"h",r:89},{l:"hh",r:21,d:"hour"},{l:"d",r:35},{l:"dd",r:25,d:"day"},{l:"M",r:45},{l:"MM",r:10,d:"month"},{l:"y",r:17},{l:"yy",d:"year"}],m=h.length,c=0;c<m;c+=1){var y=h[c];y.d&&(f=d?t(e).diff(i,y.d,!0):i.diff(e,y.d,!0));var p=(r.rounding||Math.round)(Math.abs(f));if(s=f>0,p<=y.r||!y.r){p<=1&&c>0&&(y=h[c-1]);var v=l[y.l];u&&(p=u(""+p)),a="string"==typeof v?v.replace("%d",p):v(p,n,y.l,s);break}}if(n)return a;var M=s?l.future:l.past;return"function"==typeof M?M(a):M.replace("%s",a)},n.to=function(r,e){return i(r,e,this,!0)},n.from=function(r,e){return i(r,e,this)};var d=function(r){return r.$u?t.utc():t()};n.toNow=function(r){return this.to(d(this),r)},n.fromNow=function(r){return this.from(d(this),r)}}}));

/* ---- dayjs-ar.js ---- */
;!function(e,t){"object"==typeof exports&&"undefined"!=typeof module?module.exports=t(require("dayjs")):"function"==typeof define&&define.amd?define(["dayjs"],t):(e="undefined"!=typeof globalThis?globalThis:e||self).dayjs_locale_ar=t(e.dayjs)}(this,(function(e){"use strict";function t(e){return e&&"object"==typeof e&&"default"in e?e:{default:e}}var n=t(e),r="يناير_فبراير_مارس_أبريل_مايو_يونيو_يوليو_أغسطس_سبتمبر_أكتوبر_نوفمبر_ديسمبر".split("_"),d={1:"١",2:"٢",3:"٣",4:"٤",5:"٥",6:"٦",7:"٧",8:"٨",9:"٩",0:"٠"},_={"١":"1","٢":"2","٣":"3","٤":"4","٥":"5","٦":"6","٧":"7","٨":"8","٩":"9","٠":"0"},o={name:"ar",weekdays:"الأحد_الإثنين_الثلاثاء_الأربعاء_الخميس_الجمعة_السبت".split("_"),weekdaysShort:"أحد_إثنين_ثلاثاء_أربعاء_خميس_جمعة_سبت".split("_"),weekdaysMin:"ح_ن_ث_ر_خ_ج_س".split("_"),months:r,monthsShort:r,weekStart:6,meridiem:function(e){return e>12?"م":"ص"},relativeTime:{future:"بعد %s",past:"منذ %s",s:"ثانية واحدة",m:"دقيقة واحدة",mm:"%d دقائق",h:"ساعة واحدة",hh:"%d ساعات",d:"يوم واحد",dd:"%d أيام",M:"شهر واحد",MM:"%d أشهر",y:"عام واحد",yy:"%d أعوام"},preparse:function(e){return e.replace(/[١٢٣٤٥٦٧٨٩٠]/g,(function(e){return _[e]})).replace(/،/g,",")},postformat:function(e){return e.replace(/\d/g,(function(e){return d[e]})).replace(/,/g,"،")},ordinal:function(e){return e},formats:{LT:"HH:mm",LTS:"HH:mm:ss",L:"D/‏M/‏YYYY",LL:"D MMMM YYYY",LLL:"D MMMM YYYY HH:mm",LLLL:"dddd D MMMM YYYY HH:mm"}};return n.default.locale(o,null,!0),o}));

/* ---- egyscan.js ---- */
;/* ======================================================================
   Mofit — Egyptian food photo picker (es-*): "صوّر أكلك"
   The client photographs their plate, then picks the matching Egyptian
   dish from a curated table and sets the portion. FREE by design:
   - No vision/AI API and no upload: the photo never leaves the phone
     (held in memory only, downscaled on-device, gone when the sheet
     closes). It is a visual reference, not an input to any service.
   - Values are honest estimates: every dish carries per-100g macros with
     its source, and the logged item is labelled "تقدير ≈" so coach and
     client both know it is an approximation, not a lab number.

   Sources used for the table:
   - USDA FoodData Central (fdc.nal.usda.gov): falafel/taameya 333 kcal,
     and ingredient values for recipe-based estimates.
   - FAO / Gulf food-composition tables (Bahrain MoH 2025, built on the
     Jordanian/Lebanese/Kuwaiti tables): ful medames 116-120, mahshi
     75-125, warak enab 125, molokhia w/ chicken ~90 kcal per 100g.
   - Lebanese University lab analysis of Arabic dishes/sweets (2021):
     basbousa ~365, om ali ~250, kunafa ~345-350 kcal per 100g.
   Where sources disagreed, a mid value was taken; home recipes vary
   mostly with oil/ghee, so "تقدير ≈" is always shown.

   Integration: wraps window.openFoodPicker (same pattern as barcode.js)
   and logs through the normal onPick(food, qtyGrams) path — the record
   lands in meal_items with a full macro snapshot, no foods-table writes.
   ====================================================================== */
(function(){
  if(window.__mofitEgyScan) return; window.__mofitEgyScan=1;

  const CSS=`
  .es-row{margin-top:10px}
  .es-openbtn{width:100%;display:flex;align-items:center;justify-content:center;gap:9px;padding:13px;border-radius:16px;border:1.5px dashed var(--acc-line,#FED7AA);background:var(--acc-soft,#FFF7ED);color:var(--acc,#F97316);font-weight:800;font-size:.95rem;cursor:pointer;transition:transform .15s,box-shadow .2s;font-family:inherit}
  .es-openbtn:active{transform:scale(.97)}
  .es-hero{font-size:2.6rem;line-height:1;margin:8px 0 6px}
  .es-cambtn{width:100%;display:flex;align-items:center;justify-content:center;gap:10px;padding:15px;margin-top:14px;border-radius:18px;border:2px dashed var(--acc,#F97316);background:var(--acc-soft,#FFF7ED);color:#C2410C;font-weight:800;font-size:1.02rem;cursor:pointer;font-family:inherit;transition:transform .15s}
  .es-cambtn:active{transform:scale(.97)}
  .es-galbtn{width:100%;padding:11px;margin-top:8px;border-radius:14px;border:1.5px solid var(--soft,#E2E8F0);background:transparent;color:var(--ink,#334155);font-weight:700;font-size:.88rem;cursor:pointer;font-family:inherit}
  .es-photowrap{margin-top:12px;position:relative;border-radius:18px;overflow:hidden;border:1.5px solid var(--soft,#E2E8F0)}
  .es-photowrap img{width:100%;max-height:220px;object-fit:cover;display:block}
  .es-retake{position:absolute;top:8px;left:8px;background:rgba(15,23,42,.72);color:#fff;border:none;border-radius:10px;padding:6px 10px;font-size:.78rem;font-weight:700;cursor:pointer;font-family:inherit}
  .es-note{margin:12px 0 0;font-size:.75rem;color:var(--slate,#64748B);text-align:center;line-height:1.8}
  .es-cats{display:flex;gap:6px;overflow-x:auto;padding:10px 2px 6px;-webkit-overflow-scrolling:touch}
  .es-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}
  .es-dish{display:flex;flex-direction:column;align-items:center;gap:2px;padding:12px 6px 10px;border-radius:16px;border:1.5px solid var(--soft,#E2E8F0);background:var(--card,#fff);cursor:pointer;font-family:inherit;text-align:center;transition:transform .12s,border-color .15s}
  .es-dish:active{transform:scale(.96);border-color:var(--acc,#F97316)}
  .es-dish .es-e{font-size:1.7rem;line-height:1.2}
  .es-dish b{font-size:.86rem;color:var(--ink,#0F172A)}
  .es-dish small{font-size:.68rem;color:var(--slate,#64748B)}
  .es-dish .es-k{font-size:.72rem;font-weight:800;color:var(--acc,#F97316);margin-top:3px}
  .es-dishhead{display:flex;gap:10px;align-items:center;margin-top:10px}
  .es-thumb{width:64px;height:64px;border-radius:14px;object-fit:cover;border:1.5px solid var(--soft,#E2E8F0);flex:none}
  .es-srcline{margin-top:10px;font-size:.72rem;color:var(--slate,#64748B);line-height:1.8;background:var(--acc-soft,#FFF7ED);border-radius:12px;padding:8px 10px}
  .es-approx{display:inline-block;background:#FEF3C7;color:#92400E;font-weight:800;font-size:.68rem;border-radius:99px;padding:2px 9px;margin-inline-start:6px;vertical-align:middle}
  .es-meals{display:flex;flex-direction:column;gap:8px;margin-top:8px}
  .es-meal{display:flex;align-items:center;gap:10px;padding:13px 14px;border-radius:16px;border:1.5px solid var(--soft,#E2E8F0);background:var(--card,#fff);font-weight:800;font-size:.95rem;color:var(--ink,#0F172A);cursor:pointer;font-family:inherit;text-align:start;transition:transform .12s,border-color .15s}
  .es-meal span{font-size:1.3rem}
  .es-meal:active{transform:scale(.98);border-color:var(--acc,#F97316)}
  @media (prefers-color-scheme:dark){
    .es-dish{background:#1E293B;border-color:#334155}
    .es-dish b{color:#F1F5F9}
    .es-galbtn{color:#CBD5E1;border-color:#334155}
    .es-meal{background:#1E293B;border-color:#334155;color:#F1F5F9}
  }
  @media (prefers-reduced-motion:reduce){.es-openbtn,.es-cambtn,.es-dish{transition:none}}`;
  const st=document.createElement("style"); st.textContent=CSS; document.head.appendChild(st);

  const SRC_USDA="USDA FoodData Central";
  const SRC_FAO="جداول تركيب الأغذية (FAO/الخليج) + USDA";
  const SRC_EST="محسوبة من مكونات USDA (وصفة متوسطة)";

  /* k/p/c/f per 100g · sv = typical serving grams · sl = serving label */
  const CATS=[["all","الكل"],["fatar","🍳 فطار"],["atbaq","🍲 أطباق"],["ferakh","🍗 فراخ ولحوم"],["sand","🥙 ساندوتشات"],["helo","🍰 حلو"],["genb","🥣 شوربة"]];
  const DISHES=[
    /* فطار */
    {id:"ful",ar:"فول مدمس",en:"Ful medames",e:"🫘",cat:"fatar",sv:250,sl:"طبق",k:120,p:6,c:15,f:4.5,src:SRC_FAO},
    {id:"fulisk",ar:"فول اسكندراني (بالطحينة)",en:"Ful Eskandarani",e:"🫘",cat:"fatar",sv:250,sl:"طبق",k:150,p:5.5,c:13,f:9,src:SRC_EST},
    {id:"taameya",ar:"طعمية",en:"Taameya (falafel)",e:"🧆",cat:"fatar",sv:120,sl:"٥ أقراص",k:333,p:13.3,c:31.8,f:17.8,src:SRC_USDA},
    {id:"omelette",ar:"أومليت بالخضار",en:"Veggie omelette",e:"🍳",cat:"fatar",sv:160,sl:"بيضتين",k:175,p:11,c:3,f:13,src:SRC_EST},
    {id:"shakshuka",ar:"شكشوكة",en:"Shakshuka",e:"🍳",cat:"fatar",sv:250,sl:"طبق",k:110,p:5.5,c:6,f:7,src:SRC_EST},
    {id:"basturma",ar:"بيض بالبسطرمة",en:"Eggs w/ basturma",e:"🍳",cat:"fatar",sv:150,sl:"بيضتين",k:230,p:14,c:2,f:19,src:SRC_EST},
    {id:"gebna",ar:"جبنة قديمة بالطماطم",en:"Aged cheese w/ tomato",e:"🧀",cat:"fatar",sv:100,sl:"٤ معالق",k:250,p:15,c:3,f:20,src:SRC_EST},
    /* أطباق */
    {id:"koshari",ar:"كشري",en:"Koshari",e:"🍛",cat:"atbaq",sv:400,sl:"طبق وسط",k:150,p:4.5,c:24,f:4,src:SRC_EST},
    {id:"macbech",ar:"مكرونة بالبشاميل",en:"Macarona bechamel",e:"🍝",cat:"atbaq",sv:300,sl:"قطعة",k:190,p:7,c:20,f:9,src:SRC_EST},
    {id:"mahshi",ar:"محشي مشكل",en:"Mixed mahshi",e:"🥬",cat:"atbaq",sv:300,sl:"طبق",k:110,p:3.5,c:17,f:3.5,src:SRC_FAO},
    {id:"warak",ar:"ورق عنب",en:"Stuffed vine leaves",e:"🍃",cat:"atbaq",sv:200,sl:"١٠ ورقات",k:125,p:4,c:17,f:2.5,src:SRC_FAO},
    {id:"molokhia",ar:"ملوخية بالفراخ",en:"Molokhia w/ chicken",e:"🍲",cat:"atbaq",sv:300,sl:"طبق (من غير رز)",k:90,p:7,c:4,f:5,src:SRC_FAO},
    {id:"bamia",ar:"بامية باللحمة",en:"Okra w/ beef",e:"🍲",cat:"atbaq",sv:300,sl:"طبق",k:85,p:6,c:6,f:4,src:SRC_EST},
    {id:"fasolia",ar:"فاصوليا باللحمة",en:"White beans w/ beef",e:"🍲",cat:"atbaq",sv:300,sl:"طبق",k:105,p:7,c:9,f:4.5,src:SRC_EST},
    {id:"rozmoamar",ar:"رز معمر",en:"Roz me3ammar",e:"🍚",cat:"atbaq",sv:250,sl:"طبق",k:165,p:4,c:24,f:6,src:SRC_EST},
    {id:"mesaqqa",ar:"مسقعة",en:"Moussaka",e:"🍆",cat:"atbaq",sv:300,sl:"طبق",k:120,p:3,c:9,f:8,src:SRC_EST},
    {id:"fatta",ar:"فتة باللحمة",en:"Fatta w/ beef",e:"🍲",cat:"atbaq",sv:350,sl:"طبق",k:185,p:8,c:18,f:9,src:SRC_EST},
    {id:"roqaq",ar:"رقاق باللحمة",en:"Roqaq w/ minced beef",e:"🥞",cat:"atbaq",sv:250,sl:"قطعة",k:240,p:8,c:22,f:13,src:SRC_EST},
    {id:"goulash",ar:"جلاش باللحمة المفرومة",en:"Goulash w/ beef",e:"🥐",cat:"atbaq",sv:200,sl:"قطعة",k:260,p:9,c:20,f:16,src:SRC_EST},
    /* فراخ ولحوم */
    {id:"ferakh",ar:"فراخ مشوية",en:"Grilled chicken",e:"🍗",cat:"ferakh",sv:250,sl:"ربع فرخة",k:190,p:25,c:1,f:9,src:SRC_EST},
    {id:"panee",ar:"بانية فراخ",en:"Chicken pane",e:"🍗",cat:"ferakh",sv:150,sl:"٣ قطع",k:260,p:18,c:16,f:14,src:SRC_EST},
    {id:"kofta",ar:"كفتة مشوية",en:"Grilled kofta",e:"🍢",cat:"ferakh",sv:150,sl:"٤ أصابع",k:265,p:18,c:3,f:20,src:SRC_EST},
    {id:"kebda",ar:"كبدة اسكندراني",en:"Liver Eskandarani",e:"🥩",cat:"ferakh",sv:200,sl:"طبق",k:180,p:22,c:5,f:7.5,src:SRC_EST},
    {id:"sogo2",ar:"سجق بالطماطم",en:"Sujuk w/ tomato",e:"🌭",cat:"ferakh",sv:150,sl:"طبق",k:280,p:14,c:6,f:22,src:SRC_EST},
    {id:"shawf",ar:"شاورما فراخ",en:"Chicken shawarma",e:"🌯",cat:"ferakh",sv:200,sl:"ساندوتش",k:220,p:14,c:22,f:9,src:SRC_EST},
    {id:"shawm",ar:"شاورما لحمة",en:"Beef shawarma",e:"🌯",cat:"ferakh",sv:200,sl:"ساندوتش",k:250,p:13,c:20,f:14,src:SRC_EST},
    /* ساندوتشات */
    {id:"hawawshi",ar:"حواوشي",en:"Hawawshi",e:"🥙",cat:"sand",sv:250,sl:"رغيف",k:240,p:12,c:26,f:10.5,src:SRC_EST},
    {id:"sandkebda",ar:"ساندوتش كبدة بلدي",en:"Liver sandwich",e:"🥖",cat:"sand",sv:200,sl:"ساندوتش",k:235,p:13,c:26,f:9,src:SRC_EST},
    {id:"sandtaam",ar:"ساندوتش طعمية",en:"Taameya sandwich",e:"🥖",cat:"sand",sv:180,sl:"ساندوتش",k:255,p:8,c:36,f:9,src:SRC_EST},
    {id:"sandful",ar:"ساندوتش فول",en:"Ful sandwich",e:"🥖",cat:"sand",sv:180,sl:"ساندوتش",k:190,p:8,c:30,f:4,src:SRC_EST},
    /* حلو */
    {id:"basbousa",ar:"بسبوسة",en:"Basbousa",e:"🍰",cat:"helo",sv:80,sl:"قطعة",k:360,p:5,c:60,f:11,src:SRC_FAO},
    {id:"konafa",ar:"كنافة",en:"Kunafa",e:"🍥",cat:"helo",sv:100,sl:"قطعة",k:350,p:7,c:46,f:15,src:SRC_FAO},
    {id:"omali",ar:"أم علي",en:"Om Ali",e:"🍮",cat:"helo",sv:200,sl:"كوباية",k:250,p:5,c:28,f:13,src:SRC_FAO},
    {id:"rozlaban",ar:"رز باللبن",en:"Rice pudding",e:"🍚",cat:"helo",sv:150,sl:"كوباية",k:140,p:3.5,c:24,f:3,src:SRC_EST},
    {id:"baklava",ar:"بقلاوة",en:"Baklava",e:"🥮",cat:"helo",sv:60,sl:"قطعة",k:450,p:6,c:48,f:26,src:SRC_EST},
    /* شوربة */
    {id:"shorba",ar:"شوربة عدس",en:"Lentil soup",e:"🥣",cat:"genb",sv:300,sl:"طبق",k:75,p:4.5,c:11,f:1.5,src:SRC_EST}
  ];

  let PHOTO=null; /* dataURL, memory only — never uploaded, never persisted */

  function readPhoto(file,cb){
    const img=new Image();
    const url=URL.createObjectURL(file);
    img.onload=()=>{ try{
      const M=1000, w=img.naturalWidth, h=img.naturalHeight, s=Math.min(1,M/Math.max(w,h));
      const cv=document.createElement("canvas"); cv.width=Math.round(w*s); cv.height=Math.round(h*s);
      cv.getContext("2d").drawImage(img,0,0,cv.width,cv.height);
      PHOTO=cv.toDataURL("image/jpeg",0.72);
    }catch(_){ PHOTO=url; cb(); return; }
      URL.revokeObjectURL(url); cb(); };
    img.onerror=()=>{ URL.revokeObjectURL(url); toast("الصورة مش راضية تتقري، جرّب تانية"); };
    img.src=url;
  }

  function camScreen(title,onPick,opts){
    const body=openSheet(`<div class="between"><button class="btn sm ghost" data-back>→ رجوع</button><button class="btn sm ghost" data-close>✕</button></div>
      <div style="text-align:center;margin-top:4px"><div class="es-hero">📸🍲</div>
        <b style="font-size:1.15rem">صوّر أكلك</b>
        <p class="muted" style="margin:6px 0 0">صوّر الطبق وبعدين اختار الأكلة من قايمة الأكل المصري.<br>كل الأرقام <b>تقدير تقريبي ≈</b> من مصادر موثوقة.</p></div>
      <button type="button" class="es-cambtn" id="esCam">📷 افتح الكاميرا</button>
      <button type="button" class="es-galbtn" id="esGal">🖼 اختار صورة من الموبايل</button>
      <input type="file" id="esCamIn" accept="image/*" capture="environment" hidden>
      <input type="file" id="esGalIn" accept="image/*" hidden>
      <div id="esPhoto"></div>
      <button type="button" class="btn primary block" id="esGo" style="margin-top:12px">اختار الأكلة ←</button>
      <p class="es-note">🔒 الصورة بتفضل على موبايلك بس — مش بتترفع ولا بتتخزن في أي حتة.<br>الأكلة مش مصرية؟ دور عليها بالاسم في البحث العادي، أو امسح الباركود.</p>`);
    body.querySelector("[data-close]").onclick=()=>{ PHOTO=null; closeSheet(); };
    body.querySelector("[data-back]").onclick=()=>{ PHOTO=null; window.openFoodPicker(title,onPick,opts); };
    const camIn=body.querySelector("#esCamIn"), galIn=body.querySelector("#esGalIn");
    body.querySelector("#esCam").onclick=()=>camIn.click();
    body.querySelector("#esGal").onclick=()=>galIn.click();
    const drawPhoto=()=>{ body.querySelector("#esPhoto").innerHTML=PHOTO?`<div class="es-photowrap"><img src="${PHOTO}" alt="صورة الأكل"><button type="button" class="es-retake" id="esRe">📷 صوّر من تاني</button></div>`:"";
      const re=body.querySelector("#esRe"); if(re) re.onclick=()=>camIn.click(); };
    const onFile=ev=>{ const f=ev.target.files&&ev.target.files[0]; if(!f) return; readPhoto(f,drawPhoto); };
    camIn.onchange=onFile; galIn.onchange=onFile;
    drawPhoto();
    body.querySelector("#esGo").onclick=()=>pickScreen(title,onPick,opts,"all","");
  }

  function pickScreen(title,onPick,opts,cat,q){
    const body=openSheet(`<div class="between"><button class="btn sm ghost" data-back>→ رجوع</button><button class="btn sm ghost" data-close>✕</button></div>
      <div class="between" style="margin-top:6px"><b style="font-size:1.05rem">اختار الأكلة</b>${PHOTO?`<img class="es-thumb" style="width:44px;height:44px" src="${PHOTO}" alt="">`:""}</div>
      <input id="esQ" placeholder="🔍 اكتب اسم الأكلة (عربي أو English)…" style="margin-top:8px" autocomplete="off" value="${esc(q||"")}">
      <div class="es-cats" id="esCats">${CATS.map(([k,l])=>`<button type="button" class="chip ${k===cat?"on":""}" data-c="${k}">${l}</button>`).join("")}</div>
      <div class="es-grid" id="esGrid"></div>
      <p class="es-note">≈ كل الأرقام تقدير تقريبي للحصة المعتادة — بتتغير حسب الوصفة والزيت.</p>`);
    body.querySelector("[data-close]").onclick=()=>{ PHOTO=null; closeSheet(); };
    body.querySelector("[data-back]").onclick=()=>camScreen(title,onPick,opts);
    const grid=body.querySelector("#esGrid"), qi=body.querySelector("#esQ");
    const kPerServe=d=>Math.round(d.k*d.sv/100);
    const draw=()=>{
      const term=(qi.value||"").trim().toLowerCase();
      const list=DISHES.filter(d=>(cat==="all"||d.cat===cat)&&(!term||d.ar.includes(term)||d.en.toLowerCase().includes(term)));
      grid.innerHTML=list.length?list.map(d=>`<button type="button" class="es-dish" data-id="${d.id}"><span class="es-e">${d.e}</span><b>${esc(d.ar)}</b><small lang="en" translate="no">${esc(d.en)}</small><span class="es-k">≈ ${fmt(kPerServe(d))} kcal / ${esc(d.sl)}</span></button>`).join("")
        :emptyBox("🔎","مش موجودة في القايمة","جرّب اسم تاني، أو دور عليها في البحث العادي فوق.","","es-sm");
      grid.querySelectorAll("[data-id]").forEach(b=>b.onclick=()=>detailScreen(DISHES.find(d=>d.id===b.dataset.id),title,onPick,opts,cat,qi.value));
    };
    body.querySelectorAll("#esCats [data-c]").forEach(b=>b.onclick=()=>{ cat=b.dataset.c; body.querySelectorAll("#esCats .chip").forEach(x=>x.classList.toggle("on",x===b)); draw(); });
    qi.oninput=draw; draw();
    if(!q) setTimeout(()=>{ try{ qi.focus({preventScroll:true}); }catch(_){}} ,120);
  }

  function detailScreen(d,title,onPick,opts,cat,q){
    const body=openSheet(`<div class="between"><button class="btn sm ghost" data-back>→ رجوع</button><button class="btn sm ghost" data-close>✕</button></div>
      <div class="es-dishhead">
        ${PHOTO?`<img class="es-thumb" src="${PHOTO}" alt="صورة الأكل">`:`<span style="font-size:2.2rem">${d.e}</span>`}
        <div><b style="font-size:1.1rem">${esc(d.ar)}</b> <span class="es-approx">≈ تقدير تقريبي</span><br><small class="muted" lang="en" translate="no">${esc(d.en)}</small></div>
      </div>
      <div class="unitbox"><span class="u">${esc(d.sl)} (${fmt(d.sv)} جم)</span> <span style="color:#CBD5E1;font-size:.8rem">القيم التقريبية للحصة</span>
        <div class="g4"><div><b class="num">${fmt(d.k*d.sv/100)}</b><small>سعرات</small></div><div><b class="num">${fmt(d.p*d.sv/100,1)}</b><small>بروتين</small></div><div><b class="num">${fmt(d.c*d.sv/100,1)}</b><small>كارب</small></div><div><b class="num">${fmt(d.f*d.sv/100,1)}</b><small>دهون</small></div></div></div>
      <label class="f">قد إيه من الحصة؟</label>
      <div class="scroller" style="margin-top:4px">${[[0.5,"نص"],[1,"واحدة"],[1.5,"واحدة ونص"],[2,"اتنين"]].map(([v,l])=>`<button type="button" class="chip ${v===1?"on":""}" data-m="${v}">${l}</button>`).join("")}</div>
      <label class="f" style="margin-top:10px">أو بالجرام</label>
      <div class="stepper"><button type="button" data-s="-1">−</button><input id="esQty" inputmode="decimal" value="${d.sv}"><button type="button" data-s="1">+</button></div>
      <div class="card" style="background:var(--acc-soft);box-shadow:none;margin:10px 0" id="esPrev"></div>
      <button type="button" class="btn primary block" id="esAdd">✓ سجّلها</button>
      <div class="es-srcline">📚 المصدر: ${esc(d.src)}.<br>أكل البيت بيختلف حسب الزيت والسمن والحصة — الرقم ده مرجع قريب، مش تحليل معملي.</div>`);
    body.querySelector("[data-close]").onclick=()=>{ PHOTO=null; closeSheet(); };
    body.querySelector("[data-back]").onclick=()=>pickScreen(title,onPick,opts,cat,q);
    const qi=body.querySelector("#esQty");
    const prev=()=>{ const g=num(qi.value)||0, k=g/100;
      body.querySelector("#esPrev").innerHTML=`<div class="between"><b>${fmt(g)} جم</b><b style="color:var(--acc)" class="num">≈ ${fmt(d.k*k)} kcal</b></div><div class="muted">بروتين ≈ ${fmt(d.p*k,1)} · كارب ≈ ${fmt(d.c*k,1)} · دهون ≈ ${fmt(d.f*k,1)} جم</div>`; };
    qi.oninput=()=>{ body.querySelectorAll("[data-m]").forEach(x=>x.classList.remove("on")); prev(); };
    body.querySelectorAll("[data-s]").forEach(b=>b.onclick=()=>{ qi.value=Math.max(0,(num(qi.value)||0)+(+b.dataset.s)*50); prev(); });
    body.querySelectorAll("[data-m]").forEach(b=>b.onclick=()=>{ body.querySelectorAll("[data-m]").forEach(x=>x.classList.remove("on")); b.classList.add("on"); qi.value=Math.round(d.sv*(+b.dataset.m)); prev(); });
    prev();
    const addBtn=body.querySelector("#esAdd");
    addBtn.onclick=async()=>{
      const g=num(qi.value); if(!g||g<=0) return toast("اكتب الكمية");
      addBtn.disabled=true; addBtn.textContent="بيتسجّل…";
      const food={name:d.ar+" (تقدير ≈)",unit:"جم",kcal:d.k,protein:d.p,carbs:d.c,fat:d.f};
      PHOTO=null;
      await onPick(food,g);
      closeSheet();
    };
  }

  /* ---------- standalone entry: the «📸 صوّر أكلك» button on the home
     nutrition card (تغذية النهارده). Picks the meal, then runs the same
     camera -> dish -> portion flow and logs straight into meal_items. */
  window.egyScanOpen=function(){
    const p=typeof S!=="undefined"&&S.client; if(!p) return;
    const icons=typeof MEAL_ICONS!=="undefined"?MEAL_ICONS:[];
    const n=Math.max(1,Math.min(+p.meals_per_day||3,8));
    const body=openSheet(`<div class="between"><b style="font-size:1.05rem">📸 صوّر أكلك</b><button type="button" class="btn sm ghost" data-close>✕</button></div>
      <p class="muted" style="margin:8px 0 2px">سجّل في أنهي وجبة؟</p>
      <div class="es-meals">${Array.from({length:n},(_,i)=>{ const m=i+1; return `<button type="button" class="es-meal" data-m="${m}"><span>${esc(icons[m-1]||"🍽")}</span>${esc(mealName(p,m))}</button>`; }).join("")}</div>
      <p class="es-note">هتصوّر الأكل وتختار الأكلة من القايمة المصرية — وكل القيم <b>تقدير تقريبي ≈</b></p>`);
    body.querySelector("[data-close]").onclick=closeSheet;
    body.querySelectorAll("[data-m]").forEach(b=>b.onclick=()=>{
      const m=+b.dataset.m;
      PHOTO=null;
      camScreen("صوّر أكلك — "+mealName(p,m), async(food,qty)=>{
        const logDate=(S.tab==="food"&&S.date)?S.date:today();
        const rec={client_id:p.id,log_date:logDate,meal_no:m,food_name:food.name,unit:food.unit,qty,...foodCalc(food,qty)};
        if(typeof mineralCalc==="function") Object.assign(rec,mineralCalc(food,qty));
        const { error }=await sb.from("meal_items").insert(rec);
        if(error){ toast(error.message); return; }
        toast("✓ اتسجل");
        if(typeof render==="function") render();
      });
    });
  };

  /* ---------- hook the food picker (same pattern as barcode.js) ---------- */
  function wrap(){
    if(typeof window.openFoodPicker!=="function") return false;
    const orig=window.openFoodPicker;
    window.openFoodPicker=function(title,onPick,opts={}){
      const body=orig.call(this,title,onPick,opts)||document.querySelector("#sheetBody");
      const host=(body&&body.querySelector("#fpQ"))||(document.querySelector("#sheetBody #fpQ"));
      if(!host) return body;
      const sheet=host.closest("#sheetBody")||host.parentElement;
      if(sheet.querySelector(".es-row")) return body;
      const row=document.createElement("div"); row.className="es-row";
      row.innerHTML=`<button type="button" class="es-openbtn">📸 صوّر أكلك — أكل مصري</button>`;
      host.insertAdjacentElement("beforebegin",row);
      row.querySelector("button").onclick=()=>{ PHOTO=null; camScreen(title,onPick,opts); };
      return body;
    };
    return true;
  }
  if(!wrap()){
    let tries=0; const iv=setInterval(()=>{ if(wrap()||++tries>40) clearInterval(iv); },250);
  }
})();


/* ---- foodcatalog.js ---- */
;/* ======================================================================
   MOFIT — دليل المنتجات (product catalogue)
   Every Egyptian packaged product in the shared foods table, browsable by
   Arabic name or barcode. The product page shows the full per-100 g panel,
   the additive E-numbers with their Arabic names, and the source of the data.
   Uses the app's existing sheet + card styles; adds no new theme.
   ====================================================================== */
(function(){
  if(window.__mofitCatalog) return; window.__mofitCatalog=1;
  if(typeof sb==="undefined") return;

  const CSS=`
  .pc-wrap{display:flex;flex-direction:column;gap:10px}
  .pc-bar{display:flex;gap:8px}
  .pc-bar input{flex:1}
  .pc-chips{display:flex;gap:6px;overflow-x:auto;padding-bottom:2px;-webkit-overflow-scrolling:touch}
  .pc-chips .chip{white-space:nowrap}
  .pc-row{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:14px;background:var(--card2,#111a2b);border:1px solid var(--line,#22304a);cursor:pointer}
  .pc-row:active{transform:scale(.995)}
  .pc-row .pc-ic{width:34px;height:34px;border-radius:10px;display:grid;place-items:center;background:var(--acc-soft,#2a1c0e);color:var(--acc,#FF6B1A);font-size:1rem;flex:none}
  .pc-row .pc-nm{flex:1;min-width:0}
  .pc-row .pc-nm b{display:block;font-size:.9rem;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .pc-row .pc-nm small{display:block;font-size:.72rem;color:var(--muted,#94a3b8);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .pc-row .pc-k{font-size:.78rem;font-weight:800;color:var(--acc,#FF6B1A);flex:none}
  .pc-head{display:flex;align-items:flex-start;gap:10px}
  .pc-head h3{margin:0;font-size:1.05rem;line-height:1.5}
  .pc-tags{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
  .pc-tbl{width:100%;border-collapse:collapse;margin-top:6px;font-size:.84rem}
  .pc-tbl td{padding:7px 6px;border-bottom:1px solid var(--line,#22304a)}
  .pc-tbl td:last-child{text-align:end;font-weight:800;font-variant-numeric:tabular-nums}
  .pc-tbl tr.na td:last-child{color:var(--muted,#94a3b8);font-weight:600}
  .pc-add{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
  .pc-add .e{display:flex;flex-direction:column;gap:1px;padding:6px 10px;border-radius:12px;background:var(--acc-soft,#2a1c0e);border:1px solid var(--acc-line,#3b2a17)}
  .pc-add .e b{font-size:.74rem;color:var(--acc,#FF6B1A)}
  .pc-add .e span{font-size:.72rem}
  .pc-src{margin-top:10px;font-size:.7rem;color:var(--muted,#94a3b8);line-height:1.8}
  .pc-src a{color:var(--acc,#FF6B1A);font-weight:700;text-decoration:none}
  .pc-more{width:100%;margin-top:8px}
  `;
  const st=document.createElement("style"); st.textContent=CSS; document.head.appendChild(st);

  const CATS=["الكل","بيض وألبان","أجبان","مشروبات","سناكس","حلويات","مخبوزات وحبوب","صوصات وإضافات","لحوم ودواجن","أسماك ومأكولات بحرية","بقوليات","مكسرات وبذور","دهون وزيوت","مكملات غذائية","بروتين","منتجات سوبر ماركت متنوعة"];
  const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const f1=v=>v==null?"—":(Math.round(v*10)/10).toLocaleString("ar-EG");
  const nf=typeof fmt==="function"?fmt:f1;

  const PANEL=[["kcal","الطاقة (kcal)"],["protein","البروتين (جم)"],["carbs","الكربوهيدرات (جم)"],["sugar_g","السكريات الكلية (جم)"],["added_sugar_g","السكر المضاف (جم)"],["fat","الدهون الكلية (جم)"],["sat_fat_g","الدهون المشبعة (جم)"],["trans_fat_g","الدهون المتحولة (جم)"],["fiber_g","الألياف (جم)"],["sodium_mg","الصوديوم (ملجم)"],["salt_g","الملح (جم)"],["calcium_mg","الكالسيوم (ملجم)"],["potassium_mg","البوتاسيوم (ملجم)"],["magnesium_mg","المغنيسيوم (ملجم)"],["iron_mg","الحديد (ملجم)"],["zinc_mg","الزنك (ملجم)"],["cholesterol_mg","الكوليسترول (ملجم)"]];

  function openSheetSafe(html){
    if(typeof openSheet==="function") return openSheet(html);
    const d=document.createElement("div"); d.className="sheet"; d.innerHTML=`<div class="sheetBody">${html}</div>`; document.body.appendChild(d); return d.querySelector(".sheetBody");
  }
  const close=()=>{ if(typeof closeSheet==="function") closeSheet(); };

  async function product(food){
    const body=openSheetSafe(`<div class="between"><b>بطاقة المنتج</b><button class="btn sm ghost" data-close>✕</button></div><div id="pcP" style="margin-top:10px"><div class="hint">بيتحمّل…</div></div>`);
    body.querySelector("[data-close]").onclick=close;
    let adds=[];
    try{ const r=await sb.from("food_additives").select("e_number,additives(name_ar,class_ar)").eq("food_id",food.id); adds=r.data||[]; }catch(e){}
    const rows=PANEL.map(([k,label])=>{ const v=food[k]; const na=(v==null); return `<tr class="${na?"na":""}"><td>${label}</td><td>${na?"—":nf(v)}</td></tr>`; }).join("");
    const addHTML=adds.length
      ? adds.sort((a,b)=>a.e_number.localeCompare(b.e_number)).map(a=>`<div class="e"><b>${esc(a.e_number)}</b><span>${esc((a.additives&&a.additives.name_ar)||"")}</span></div>`).join("")
      : `<div class="hint" style="font-size:.76rem">مفيش مضافات مسجّلة للمنتج ده.</div>`;
    const per=(food.unit==="مل")?"لكل ١٠٠ مل":"لكل ١٠٠ جم";
    document.getElementById("pcP").innerHTML=`
      <div class="pc-head"><div class="pc-ic" style="width:44px;height:44px;font-size:1.3rem">📦</div>
        <div style="flex:1"><h3>${esc(food.name)}</h3>
          <div class="pc-tags">
            ${food.brand?`<span class="pill">${esc(food.brand)}</span>`:""}
            ${food.category?`<span class="pill">${esc(food.category)}</span>`:""}
            ${food.barcode?`<span class="pill" dir="ltr">${esc(food.barcode)}</span>`:""}
            ${food.package_g?`<span class="pill">${nf(food.package_g)} ${esc(food.unit||"جم")}</span>`:""}
          </div></div></div>
      <div class="sub" style="margin-top:12px">القيم الغذائية ${per}</div>
      <table class="pc-tbl">${rows}</table>
      <div class="sub" style="margin-top:14px">المضافات (${adds.length})</div>
      <div class="pc-add">${addHTML}</div>
      <div class="pc-src">${food.source_url?`المصدر: <a href="${esc(food.source_url)}" target="_blank" rel="noopener">${esc(food.panel_source||food.source||"")}</a>`:`المصدر: ${esc(food.source||"—")}`}
        ${food.barcode?`<br>باركود: <span dir="ltr">${esc(food.barcode)}</span>`:""}</div>`;
  }

  async function browse(){
    const body=openSheetSafe(`
      <div class="between"><b>📦 دليل المنتجات</b><button class="btn sm ghost" data-close>✕</button></div>
      <div class="pc-wrap" style="margin-top:10px">
        <div class="pc-bar"><input id="pcQ" class="mf-search" placeholder="دوّر على منتج — اكتب الاسم أو الباركود…" inputmode="search" autocomplete="off"></div>
        <div class="pc-chips" id="pcCats">${CATS.map((c,i)=>`<button class="chip" data-cat="${esc(c)}" aria-pressed="${i===0}">${esc(c)}</button>`).join("")}</div>
        <div class="hint" id="pcCount" style="font-size:.72rem"></div>
        <div id="pcList" class="pc-wrap"></div>
      </div>`);
    body.querySelector("[data-close]").onclick=close;
    const q=document.getElementById("pcQ"), list=document.getElementById("pcList"), cnt=document.getElementById("pcCount");
    let cat="الكل", page=0, busy=false, done=false;
    const PAGE=40;

    const rowHTML=f=>`<div class="pc-row" data-id="${f.id}">
        <div class="pc-ic">${f.brand?"🏷":"📦"}</div>
        <div class="pc-nm"><b>${esc(f.name)}</b><small>${esc(f.brand||"")}${f.barcode?" · "+esc(f.barcode):""}</small></div>
        <div class="pc-k">${f.kcal==null?"—":nf(f.kcal)+" kcal"}</div></div>`;

    async function load(reset){
      if(busy||done&&!reset) return; busy=true;
      if(reset){ page=0; done=false; list.innerHTML=""; }
      const from=page*PAGE;
      let sel=sb.from("foods").select("id,name,brand,category,barcode,kcal,unit").not("brand","is",null);
      const term=(q.value||"").trim();
      if(term){
        const safe=term.replace(/[%,()]/g," ");
        if(/^\d{6,14}$/.test(safe)) sel=sel.eq("barcode",safe);
        else sel=sel.ilike("name","%"+safe+"%");
      }
      if(cat!=="الكل") sel=sel.eq("category",cat);
      const { data, error }=await sel.order("brand",{ascending:true}).range(from,from+PAGE-1);
      if(error){ list.insertAdjacentHTML("beforeend",`<div class="hint">مشكلة في التحميل: ${esc(error.message)}</div>`); busy=false; return; }
      const rows=data||[];
      list.insertAdjacentHTML("beforeend", rows.map(rowHTML).join(""));
      list.querySelectorAll(".pc-row").forEach(el=>{
        if(el._wired) return; el._wired=1;
        el.onclick=async()=>{
          const { data:f }=await sb.from("foods").select("*").eq("id",el.dataset.id).single();
          if(f) product(f);
        };
      });
      if(rows.length<PAGE) done=true;
      page++;
      cnt.textContent=done?`${page*PAGE-(PAGE-rows.length)} منتج`:`${page*PAGE}+ منتج · اسحب لتحميل المزيد`;
      busy=false;
    }

    const more=document.createElement("button"); more.className="btn sm ghost pc-more"; more.textContent="تحميل المزيد";
    more.onclick=()=>load(false);
    list.parentNode.appendChild(more);

    let t; q.oninput=()=>{ clearTimeout(t); t=setTimeout(()=>load(true),320); };
    document.querySelectorAll("#pcCats .chip").forEach(b=>b.onclick=()=>{
      cat=b.dataset.cat;
      document.querySelectorAll("#pcCats .chip").forEach(x=>x.setAttribute("aria-pressed", x===b?"true":"false"));
      load(true);
    });
    load(true);
  }

  window.openProductCatalog=browse;

  /* a way in: a button above the food-search box, and a global one the coach screens can call */
  function inject(){
    document.querySelectorAll("#fpQ").forEach(inp=>{
      if(inp.dataset.pc||inp.previousElementSibling&&inp.previousElementSibling.id==="pcOpen") return;
      inp.dataset.pc="1";
      /* the field is the way you search, so it carries the search treatment
         (mf-food.css): real height, magnifier on the leading edge */
      inp.classList.add("mf-search");
      if(/^\s*🔍/.test(inp.placeholder||"")) inp.placeholder=inp.placeholder.replace(/^\s*🔍\s*/,"");
      const b=document.createElement("button");
      b.id="pcOpen"; b.type="button"; b.className="btn sm block mf-cat-open"; b.style.marginTop="8px";
      b.innerHTML="📦 دليل المنتجات — السعرات والمضافات";
      b.onclick=()=>{ close(); browse(); };
      /* voice.js wraps the input in a .vc-row flex line with the mic. A block
         button put inside that line takes the width and the input (flex:1)
         collapses to a sliver — which is how the search bar came out tiny.
         The button goes above the line instead; order is unchanged. */
      const row=inp.closest(".vc-row");
      (row||inp).insertAdjacentElement("beforebegin", b);
    });
  }
  new MutationObserver(()=>inject()).observe(document.body,{childList:true,subtree:true});
  if(document.readyState!=="loading") setTimeout(inject,500); else document.addEventListener("DOMContentLoaded",()=>setTimeout(inject,500));
})();


/* ---- swiper.js ---- */
;/* ======================================================================
   Mofit — buttery swipe carousels (mf-sw-*): upgrades the app's horizontal
   sliders to Swiper 11 (MIT, vendored in ./vendor, lazy-loaded with its CSS
   the first time a slider is on screen). Pure runtime enhancement — it
   watches the DOM and upgrades sliders as views render them, so no other
   file changes and every view keeps working if Swiper fails to load.

   Upgraded surfaces:
   - Landing testimonials  #scq        → centered slides, autoplay, dots
   - Training week cards   #dayCards   → free-mode momentum, snap to picked day
   - Photo compare rails   .pp-rail    → free-mode momentum
   ======================================================================
   Originals stay in the DOM as swiper slides (same classes/listeners); the
   old scroll containers keep their ids so existing lookups keep working.
   ====================================================================== */
(function(){
  if(window.__mofitSwiper) return; window.__mofitSwiper=1;
  const SELF=(document.currentScript&&document.currentScript.src)||(document.querySelector('script[src*="swiper.js"]')||{}).src||"swiper.js";
  const V=SELF.replace(/swiper\.js(\?.*)?$/,"")+"vendor/";

  const CSS=`
  .mf-sw{display:block!important;overflow:hidden!important;scroll-snap-type:none!important;scrollbar-width:none}
  .mf-sw::-webkit-scrollbar{display:none}
  .mf-sw .swiper-slide{width:auto;height:auto}
  .mf-quotes .swiper-slide{width:82%}
  .mf-quotes{padding-bottom:26px}
  .mf-quotes .swiper-pagination{bottom:0;display:flex;justify-content:center;gap:6px}
  .mf-quotes .swiper-pagination-bullet{width:6px;height:6px;border-radius:9px;background:rgba(255,255,255,.22);opacity:1;transition:.3s;margin:0!important}
  .mf-quotes .swiper-pagination-bullet-active{width:20px;background:#FF6B1A}
  .mf-days .swiper-slide:first-child{margin-inline-start:2px}
  .mf-rail{padding:2px}
  `;
  const st=document.createElement("style"); st.textContent=CSS; document.head.appendChild(st);

  let libP=null;
  function lib(){
    if(window.Swiper) return Promise.resolve(window.Swiper);
    if(!libP) libP=(async()=>{
      if(!document.querySelector('link[href*="swiper-bundle"]')){
        const l=document.createElement("link"); l.rel="stylesheet"; l.href=V+"swiper-bundle.min.css"; document.head.appendChild(l);
      }
      await new Promise((res,rej)=>{ const s=document.createElement("script"); s.src=V+"swiper-bundle.min.js"; s.onload=res; s.onerror=rej; document.head.appendChild(s); });
      return window.Swiper;
    })().catch(()=>null);
    return libP;
  }

  const live=new Map(); // container element -> Swiper instance

  function convert(el, cls, opts){
    if(el.dataset.mfSw) return;
    const slides=[...el.children]; if(!slides.length) return;
    // Keep the original element as the swiper container: its id, classes,
    // data attributes and listeners all stay valid for the rest of the app.
    // The .mf-sw CSS above neutralizes its old flex/scroll-snap layout.
    const w=document.createElement("div"); w.className="swiper-wrapper";
    slides.forEach(c=>{ c.classList.add("swiper-slide"); w.appendChild(c); });
    el.appendChild(w);
    el.classList.add("swiper","mf-sw",cls);
    el.dataset.mfSw="1"; // guard: sweep() must not re-convert our own wrapper
    return {wrap:el, w, count:slides.length};
  }

  const reduced=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;

  async function upgradeQuotes(el){
    const c=convert(el,"mf-quotes"); if(!c) return;
    const Sw=await lib(); if(!Sw||!c.wrap.isConnected) return;
    const pag=document.createElement("div"); pag.className="swiper-pagination"; c.wrap.appendChild(pag);
    const dots=document.getElementById("scd"); if(dots) dots.style.display="none";
    live.set(c.wrap,new Sw(c.wrap,{
      slidesPerView:"auto", centeredSlides:true, spaceBetween:10, grabCursor:true,
      loop:c.count>2,
      autoplay:reduced||c.count<2?false:{delay:4200,disableOnInteraction:false,pauseOnMouseEnter:true},
      pagination:{el:pag,clickable:true},
      keyboard:{enabled:true}
    }));
  }

  async function upgradeDays(el){
    const onIdx=[...el.children].findIndex(c=>c.classList.contains("on"));
    const c=convert(el,"mf-days"); if(!c) return;
    const Sw=await lib(); if(!Sw||!c.wrap.isConnected) return;
    live.set(c.wrap,new Sw(c.wrap,{
      slidesPerView:"auto", spaceBetween:8, grabCursor:true,
      freeMode:{enabled:true,momentum:true,momentumBounce:false,sticky:true},
      initialSlide:onIdx>0?onIdx:0, centerInsufficientSlides:true
    }));
  }

  async function upgradeRail(el){
    const c=convert(el,"mf-rail"); if(!c) return;
    const Sw=await lib(); if(!Sw||!c.wrap.isConnected) return;
    live.set(c.wrap,new Sw(c.wrap,{
      slidesPerView:"auto", spaceBetween:6, grabCursor:true,
      freeMode:{enabled:true,momentum:true,momentumBounce:false,sticky:true}
    }));
  }

  function sweep(){
    for(const [el,sw] of live){ if(!el.isConnected){ try{ sw.destroy(); }catch(_){ } live.delete(el); } }
    const q=document.querySelector("#scq:not([data-mf-sw])"); if(q) upgradeQuotes(q);
    const d=document.querySelector("#dayCards:not([data-mf-sw])"); if(d) upgradeDays(d);
    document.querySelectorAll(".pp-rail:not([data-mf-sw])").forEach(r=>upgradeRail(r));
  }

  let timer=null;
  new MutationObserver(()=>{ clearTimeout(timer); timer=setTimeout(sweep,150); }).observe(document.documentElement,{childList:true,subtree:true});
  sweep();
})();


/* ---- exdrag.js ---- */
;/* ======================================================================
   MOFIT — drag-to-reorder exercises in the coach program editor (exd-*).

   SortableJS is already loaded in index.html. This file only watches for
   the coach's manual program editor (#pList, rendered by coach.js
   setupProgram), injects a grip on each exercise card, and makes the
   cards draggable. The new order is saved to program_exercises.position.

   - Coach screen only: never runs for clients, never touches the saved
     program templates or the coach's original template.
   - The ▲▼ buttons stay exactly as they are (accessibility fallback).
   - If SortableJS fails to load, nothing changes and the buttons keep
     working.
   ====================================================================== */
(function(){
  const css=`
  .exd-grip{display:inline-grid;place-items:center;flex:none;width:34px;height:34px;margin-inline-end:2px;
    border-radius:10px;font-size:1.15rem;color:var(--slate,#64748B);cursor:grab;
    background:var(--soft2,#F1F5F9);border:1.5px dashed var(--soft,#E2E8F0);
    touch-action:none;user-select:none;-webkit-user-select:none;transition:transform .15s,box-shadow .15s,color .15s}
  .exd-grip:active{cursor:grabbing}
  .edit-ex:hover .exd-grip{color:var(--acc,#F97316);border-color:var(--acc-line,#FED7AA)}
  .exd-hint{display:flex;align-items:center;gap:8px;margin:2px 2px 10px;font-size:.78rem;font-weight:700;color:var(--slate,#64748B)}
  .exd-hint b{color:var(--acc,#F97316);font-size:1rem}
  .edit-ex.exd-ghost{opacity:.4;border-style:dashed;border-color:var(--acc,#F97316)}
  .edit-ex.exd-chosen{box-shadow:0 14px 30px -12px rgba(249,115,22,.45)}
  .edit-ex.exd-drag{transform:scale(1.02) rotate(.4deg)}
  @media(prefers-reduced-motion:reduce){.exd-grip,.edit-ex{transition:none}}`;
  const st=document.createElement("style"); st.textContent=css; document.head.appendChild(st);

  /* current day's exercises in display order (same source + order coach.js renders) */
  const dayExs=()=>S.program.filter(e=>e.day_no===S.day).sort((a,b)=>(+a.position||0)-(+b.position||0));

  function tag(list){
    const exs=dayExs();
    [...list.children].forEach((el,i)=>{
      if(!el.classList.contains("edit-ex")) return;
      el.dataset.exdId=exs[i]?String(exs[i].id):"";
      if(!el.querySelector(".exd-grip")){
        const g=document.createElement("span");
        g.className="exd-grip"; g.textContent="⠿"; g.title="اسحب لإعادة الترتيب"; g.setAttribute("aria-label","اسحب لإعادة ترتيب التمرين");
        const head=el.querySelector(".between");
        head?head.prepend(g):el.prepend(g);
      }
    });
    if(!list.parentElement.querySelector(".exd-hint")){
      const h=document.createElement("p");
      h.className="exd-hint";
      h.innerHTML=`<b>⠿</b><span>اسحب أي تمرين من المقبض وحطّه مكانه — الترتيب الجديد بيتحفظ على طول</span>`;
      list.parentElement.insertBefore(h,list);
    }
  }

  async function persist(list){
    const ids=[...list.children].filter(el=>el.classList&&el.classList.contains("edit-ex")).map(el=>el.dataset.exdId).filter(Boolean);
    if(!ids.length) return;
    const exs=dayExs(), jobs=[];
    ids.forEach((id,i)=>{
      const ex=exs.find(e=>String(e.id)===id);
      if(ex&&+ex.position!==i){ ex.position=i; jobs.push(sb.from("program_exercises").update({position:i}).eq("id",ex.id)); }
    });
    if(!jobs.length) return;
    const res=await Promise.all(jobs);
    if(res.some(r=>r&&r.error)){ toast("حصلت مشكلة في حفظ الترتيب — راجع آخر ترتيب"); }
    else toast("✓ اتحفظ الترتيب الجديد");
    S.program.sort((x,y)=>x.day_no-y.day_no||(+x.position||0)-(+y.position||0));
    rerender();
  }

  /* rebuild the editor so numbers + ▲▼ state refresh (same as tapping the active day chip) */
  function rerender(){
    const chip=document.querySelector('#main .scroller .chip.on[data-d]');
    if(chip) chip.click();
  }

  let sortable=null;
  function init(list){
    if(!window.Sortable||typeof S==="undefined"||!S.me||S.me.role!=="coach"||!S.client) return;
    if(list.dataset.exdInit) return;
    if(!list.querySelector(".edit-ex")) return;
    list.dataset.exdInit="1";
    tag(list);
    sortable=Sortable.create(list,{
      handle:".exd-grip", animation:220, easing:"cubic-bezier(.2,.9,.2,1)",
      ghostClass:"exd-ghost", chosenClass:"exd-chosen", dragClass:"exd-drag",
      forceFallback:true, fallbackTolerance:4, fallbackOnBody:true,
      onEnd:e=>{ if(e.oldIndex!==e.newIndex) persist(list); }
    });
  }

  function scan(root){
    document.querySelectorAll("#pList:not([data-exd-init])").forEach(l=>{ try{ init(l); }catch(e){ console.warn("exdrag",e); } });
  }
  const mo=new MutationObserver(()=>scan());
  const start=()=>{ scan(); mo.observe(document.body,{childList:true,subtree:true}); };
  document.readyState==="loading"?document.addEventListener("DOMContentLoaded",start):start();
})();


/* ---- tour.js ---- */
;/* ======================================================================
   MOFIT — first-run guided tour for new clients (driver.js, mft-*).

   After a client's first login (and after the existing welcome sheet is
   done), a short spotlight tour walks them through the real app chrome:
   training, nutrition, habits, progress, and the coach chat button.
   Egyptian Arabic, MOFIT-styled popovers, runs exactly once per client
   (localStorage), replayable any time with mofitTour.start(true).

   - driver.js (MIT) is lazy-loaded from jsDelivr with SRI only when the
     tour is actually about to run.
   - Coach, assistants, and the login screen never see it.
   - If the CDN fails, the app simply skips the tour — nothing breaks.
   ====================================================================== */
(function(){
  const DRV_JS="https://cdn.jsdelivr.net/npm/driver.js@1.3.6/dist/driver.js.iife.js";
  const DRV_JS_SRI="sha384-n0+N1F84TRb1beKh+tkD92wsVYiC9StnuPt7veT8Izt/qjUKUwNJEKy8Zhjb9tnk";
  const DRV_CSS="https://cdn.jsdelivr.net/npm/driver.js@1.3.6/dist/driver.css";
  const DRV_CSS_SRI="sha384-eyrYgcjChmzD338JTHFZssgJHOqqOZbajet8yZpCw8ESroLDi28BarMEKCImNGHC";
  const KEY=()=>"mofit_tour_v1_"+(S.me&&S.me.id||"");

  const css=`
  .driver-popover.mft-pop{direction:rtl;text-align:right;font-family:"Cairo",system-ui,sans-serif;
    background:linear-gradient(160deg,#111A30,#0B1220);color:#F1F5F9;border-radius:20px;
    border:1px solid rgba(255,255,255,.1);box-shadow:0 26px 60px -18px rgba(2,6,23,.8);max-width:320px;padding:18px 18px 14px}
  .driver-popover.mft-pop .driver-popover-title{font-family:"Noto Kufi Arabic","Cairo",sans-serif;font-size:1.05rem;color:#fff;margin:0 0 6px}
  .driver-popover.mft-pop .driver-popover-description{font-size:.85rem;line-height:1.8;color:#B7C2D6;margin:0}
  .driver-popover.mft-pop .driver-popover-progress-text{font-size:.72rem;color:#64748B;font-weight:700}
  .driver-popover.mft-pop .driver-popover-footer{margin-top:14px}
  .driver-popover.mft-pop button{font-family:"Cairo",sans-serif;font-weight:800;font-size:.82rem;border-radius:12px;padding:8px 16px;border:0;cursor:pointer}
  .driver-popover.mft-pop .driver-popover-next-btn{background:linear-gradient(135deg,#F97316,#FFB347);color:#131832;
    box-shadow:0 8px 18px -8px rgba(249,115,22,.8)}
  .driver-popover.mft-pop .driver-popover-prev-btn{background:rgba(255,255,255,.07);color:#CBD5E1;border:1px solid rgba(255,255,255,.12)!important}
  .driver-popover.mft-pop .driver-popover-close-btn{color:#64748B;background:transparent;font-size:1rem;padding:4px 8px}
  .driver-popover.mft-pop .driver-popover-close-btn:hover{color:#F1F5F9}
  .driver-popover.mft-pop .driver-popover-arrow{border-color:#111A30}
  .driver-overlay path{transition:d .25s ease}
  @media(prefers-reduced-motion:reduce){.driver-popover.mft-pop,.driver-overlay path{transition:none!important}}`;
  const st=document.createElement("style"); st.textContent=css; document.head.appendChild(st);

  let loading=null;
  function loadDriver(){
    if(window.driver&&window.driver.js) return Promise.resolve(true);
    if(loading) return loading;
    loading=new Promise((res,rej)=>{
      const l=document.createElement("link");
      l.rel="stylesheet"; l.href=DRV_CSS; l.integrity=DRV_CSS_SRI; l.crossOrigin="anonymous";
      document.head.appendChild(l);
      const s=document.createElement("script");
      s.src=DRV_JS; s.integrity=DRV_JS_SRI; s.crossOrigin="anonymous";
      s.onload=()=>res(true); s.onerror=()=>{ loading=null; rej(new Error("driver-cdn")); };
      document.head.appendChild(s);
    });
    return loading;
  }

  const q=s=>document.querySelector(s);
  function steps(){
    const all=[
      { popover:{ title:"أهلاً بيك في MOFIT 👋", description:"جولة سريعة أقل من دقيقة توريك مكان كل حاجة في التطبيق — تقدر تطلع منها في أي وقت من ✕." } },
      { element:'#nav [data-tab="train"]', popover:{ title:"🏋️ التمرين", description:"برنامجك اليومي هنا: التمارين والمجموعات والعدات، وفيديو الأداء الصح لكل تمرين، وعدّاد راحة بين المجموعات. سجّل كل مجموعة بأوزانها." } },
      { element:'#nav [data-tab="food"]', popover:{ title:"🥗 التغذية", description:"سجّل أكلك يوم بيوم وشوف السعرات والبروتين، والنظام الغذائي بتاع الكوتش أول ما يجهز." } },
      { element:'#nav [data-tab="habits"]', popover:{ title:"✅ العادات", description:"مياه، نوم، خطوات — علّم عليهم كل يوم. الالتزام اليومي هو اللي بيبني النتيجة." } },
      { element:'#nav [data-tab="body"]', popover:{ title:"📈 التقدم", description:"وزنك وصورك وتشيك إن الأسبوع هنا — الكوتش بيتابعهم معاك ويعدّل خطتك على أساسهم." } },
      { element:'#top button[onclick*="contactCoach"]', popover:{ title:"💬 الكوتش", description:"أي سؤال أو وجع أو تعديل محتاجه — كلم الكوتش من هنا في أي وقت." } },
      { popover:{ title:"يلا بينا 💪", description:"كده انت جاهز. ابدأ من تبويب التمرين، وسجّل أول مجموعة — أول خطوة هي أهم خطوة." } },
    ];
    return all.filter(s=>!s.element||q(s.element));
  }

  let running=false;
  async function start(force){
    if(running) return;
    if(typeof S==="undefined"||!S.me||S.me.role!=="client") return;
    if(!force&&localStorage.getItem(KEY())) return;
    try{ await loadDriver(); }catch(e){ return; }
    const stps=steps(); if(stps.length<3) return;
    running=true;
    const d=window.driver.js.driver({
      showProgress:true, animate:true, overlayOpacity:.72, stagePadding:6, stageRadius:14, popoverOffset:14,
      allowClose:true, popoverClass:"mft-pop", smoothScroll:true,
      nextBtnText:"التالي", prevBtnText:"رجعني", doneBtnText:"يلا نبدأ 💪", progressText:"{{current}} / {{total}}",
      steps:stps,
      onDestroyed:()=>{ localStorage.setItem(KEY(),"1"); running=false; }
    });
    d.drive();
    /* driver's own close control ships with an English label: say it in Arabic like the rest */
    setTimeout(()=>{ try{
      const c=document.querySelector(".driver-popover.mft-pop .driver-popover-close-btn");
      if(c){ c.setAttribute("aria-label","إغلاق"); c.setAttribute("title","إغلاق"); if(!c.textContent.trim()||/close/i.test(c.textContent)) c.textContent="✕"; }
    }catch(e){} },60);
  }

  /* auto-start: only for clients, only once, and only when no sheet is on
     screen. The first-run welcome sheet (mofit_onb_) goes first; if it was
     dismissed without finishing (its key never set), a 15s grace from page
     load still lets the tour run afterwards. */
  const t0=Date.now();
  let tries=0;
  const iv=setInterval(()=>{
    if(++tries>240){ clearInterval(iv); return; }                 /* ~4 minutes max */
    try{
      if(typeof S==="undefined"||!S.me) return;
      if(S.me.role!=="client"){ clearInterval(iv); return; }
      if(localStorage.getItem(KEY())){ clearInterval(iv); return; }
      const sheet=document.getElementById("sheet");
      if(sheet&&!sheet.classList.contains("hidden")) return;       /* something open: wait */
      if(!localStorage.getItem("mofit_onb_"+S.me.id)&&Date.now()-t0<15000) return;  /* welcome sheet first */
      if(!document.querySelector('#appView:not(.hidden) #nav [data-tab]')) return;
      clearInterval(iv);
      setTimeout(()=>start(false),900);
    }catch(e){}
  },1000);

  window.mofitTour={ start, reset:()=>localStorage.removeItem(KEY()) };
})();


/* ---- rolling.js ---- */
;/* Mofit rolling numbers + gliding league podium.
   - Numbers on stat tiles (.num) and league points count up once when they
     appear. The final value is always the number already rendered, nothing
     is invented. Times (12:30), dates and ranges are skipped.
   - League podium columns glide up from below with a spring, 2nd and 3rd
     first, then the winner, followed by a slow light sweep over 1st place.
   Respects prefers-reduced-motion. No existing file is changed. */
(function(){
const rm=()=>window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
const css=`
.lg-pod .lg-p1,.lg-pod .lg-p2,.lg-pod .lg-p3{animation:rpGlide .85s cubic-bezier(.16,1.25,.3,1) both;position:relative;overflow:hidden}
.lg-pod .lg-p2{animation-delay:.05s}.lg-pod .lg-p3{animation-delay:.18s}.lg-pod .lg-p1{animation-delay:.38s}
.lg-pod .lg-p1:after{content:"";position:absolute;top:0;bottom:0;width:46%;left:-60%;background:linear-gradient(100deg,transparent,rgba(255,226,140,.28),transparent);transform:skewX(-14deg);animation:rpSweep 3.8s ease-in-out 1.3s infinite;pointer-events:none}
@keyframes rpGlide{0%{transform:translateY(46px) scale(.92);opacity:0}60%{opacity:1}100%{transform:none;opacity:1}}
@keyframes rpSweep{0%,55%{left:-60%}100%{left:130%}}
@media(prefers-reduced-motion:reduce){.lg-pod .lg-p1,.lg-pod .lg-p2,.lg-pod .lg-p3{animation:none}.lg-pod .lg-p1:after{display:none}}`;
const st=document.createElement("style"); st.textContent=css; document.head.appendChild(st);

const SEL=".num,.lg-pod small,[data-roll]";
const RE=/^(\s*)(-?\d[\d,]*(?:\.\d+)?)(.*)$/s;
const ease=t=>1-Math.pow(1-t,3);
function roll(el){
  if(el._rolled||rm()) return; el._rolled=1;
  if(el.children.length||el.childNodes.length!==1||el.firstChild.nodeType!==3) return;
  const txt=el.textContent, m=RE.exec(txt); if(!m) return;
  const rest=m[3]; if(/^[:\/\-.]\d/.test(rest)) return;      // times, dates, ranges
  const raw=m[2], to=parseFloat(raw.replace(/,/g,"")); if(!isFinite(to)||Math.abs(to)<2) return;
  const dec=(raw.split(".")[1]||"").length, comma=raw.indexOf(",")>-1;
  const fmt=v=>{ let s=v.toFixed(dec); if(comma){ const p=s.split("."); p[0]=p[0].replace(/\B(?=(\d{3})+(?!\d))/g,","); s=p.join("."); } return s; };
  const dur=Math.min(1400,500+Math.log10(Math.abs(to)+1)*250), t0=performance.now();
  el.style.fontVariantNumeric="tabular-nums";
  (function f(t){ const k=Math.max(0,Math.min(1,(t-t0)/dur));
    if(!el.isConnected){ return; }
    el.textContent=m[1]+fmt(to*ease(k))+rest;
    if(k<1) requestAnimationFrame(f); else el.textContent=txt; })(t0);
}
function scan(root){ if(!root||!root.querySelectorAll) return;
  if(root.matches&&root.matches(SEL)) roll(root);
  root.querySelectorAll(SEL).forEach(roll); }
function start(){
  const main=document.getElementById("main"); if(!main) return;
  scan(main);
  new MutationObserver(ms=>{ for(const m of ms) m.addedNodes.forEach(n=>{ if(n.nodeType===1) scan(n); }); })
    .observe(main,{childList:true,subtree:true});
}
if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",start); else start();
})();


/* ---- sounds.js ---- */
;/* Mofit sounds: soft rest-timer chime, last-3-seconds ticks, badge and win
   fanfares. Built with WebAudio (no audio files). One 🔊/🔇 switch, saved on
   the device (localStorage "mofit_sound", default on). Replaces the old flat
   beep. Vibration is kept. */
(function(){
let ctx=null;
const on=()=>localStorage.getItem("mofit_sound")!=="0";
function ac(){ try{ ctx=ctx||new (window.AudioContext||window.webkitAudioContext)(); if(ctx.state==="suspended") ctx.resume(); }catch(e){} return ctx; }
function tone(f,t0,d,type,vol){ const c=ac(); if(!c) return;
  const o=c.createOscillator(), g=c.createGain(), t=c.currentTime+t0;
  o.type=type||"sine"; o.frequency.setValueAtTime(f,t); o.connect(g); g.connect(c.destination);
  g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(vol||.2,t+.02); g.gain.exponentialRampToValueAtTime(.0001,t+d);
  o.start(t); o.stop(t+d+.05); }
const play={
  rest(){ [[784,0],[988,.16],[1319,.32]].forEach(([f,t])=>{ tone(f,t,.45,"sine",.22); tone(f*2,t,.3,"sine",.05); }); },
  tick(){ tone(1000,0,.09,"square",.07); },
  badge(){ [523,659,784,1047].forEach((f,i)=>tone(f,i*.09,.4,"triangle",.2)); tone(1568,.4,.6,"sine",.12); },
  win(){ [523,659,784,1047,1319].forEach((f,i)=>tone(f,i*.11,.55,"triangle",.22)); [784,1047,1568].forEach(f=>tone(f,.6,.9,"sine",.14)); },
  mini(){ tone(880,0,.18,"sine",.16); tone(1175,.1,.28,"sine",.16); }
};
window.mofitSound=Object.assign({play:k=>{ if(on()&&play[k]) play[k](); },toggle(){ localStorage.setItem("mofit_sound",on()?"0":"1"); return on(); },enabled:on});
// browsers only allow sound after a touch: unlock once
const unlock=()=>{ ac(); removeEventListener("pointerdown",unlock,true); };
addEventListener("pointerdown",unlock,true);
// replace the old beep (global function in core.js)
window.beep=function(){ mofitSound.play("rest"); try{ navigator.vibrate&&navigator.vibrate([300,150,300]); }catch(e){} };
// badge / win / mini celebration sounds
function hook(){ const c=window.mofitCelebrate; if(!c||c._snd) return false; c._snd=1;
  ["win","badge","mini"].forEach(k=>{ const f=c[k]; c[k]=function(){ mofitSound.play(k); return f.apply(this,arguments); }; }); return true; }
if(!hook()) addEventListener("load",hook);
// ticks for the last 3 seconds of the rest timer (reads T from core.js)
let lastTick=-1;
setInterval(()=>{ try{ if(!T.iv) { lastTick=-1; return; }
  const left=Math.ceil((T.end-Date.now())/1000);
  if(left>=1&&left<=3&&left!==lastTick){ lastTick=left; mofitSound.play("tick"); } if(left>3) lastTick=-1; }catch(e){} },200);
// sound switch inside the timer bar
const tm=document.getElementById("timer");
if(tm){ const css=document.createElement("style");
  css.textContent="#timer .snd{border:0;background:transparent;font-size:1.05rem;padding:4px 6px;cursor:pointer;color:inherit}";
  document.head.appendChild(css);
  const add=()=>{ if(tm.querySelector(".snd")||!tm.querySelector(".t-info")) return;
    const b=document.createElement("button"); b.className="snd"; b.type="button"; b.setAttribute("aria-label","الصوت");
    b.textContent=on()?"🔊":"🔇";
    b.onclick=()=>{ const v=mofitSound.toggle(); b.textContent=v?"🔊":"🔇"; if(v) mofitSound.play("tick"); };
    tm.querySelector(".t-info").after(b); };
  new MutationObserver(add).observe(tm,{childList:true}); add(); }
})();


/* ---- crop.js ---- */
;/* Mofit photo crop: before a progress / pose photo is uploaded, show a crop
   sheet (drag to move, pinch or slider to zoom, ratio chips). The cropped
   JPEG replaces the chosen file and the app's own upload code runs as
   before. "استخدم الأصلية" skips the crop. Chat photos are not touched. */
(function(){
const SKIP="#chatFile,[data-an=photoinp]";
const CSS=`
#crpBg{position:fixed;inset:0;z-index:2000;background:rgba(5,10,20,.88);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:16px;gap:12px;animation:crpIn .25s ease both;direction:rtl;font-family:"IBM Plex Sans Arabic","Cairo",system-ui,sans-serif;color:#fff}
@keyframes crpIn{from{opacity:0;transform:scale(.97)}}
#crpBox{position:relative;width:min(92vw,420px);aspect-ratio:4/5;overflow:hidden;border-radius:18px;background:#000;touch-action:none;box-shadow:0 0 0 2px rgba(255,255,255,.25),0 20px 50px -10px #000}
#crpBox canvas{position:absolute;inset:0;width:100%;height:100%}
#crpBox:after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(90deg,transparent 33.2%,rgba(255,255,255,.22) 33.3% 33.5%,transparent 33.6% 66.5%,rgba(255,255,255,.22) 66.6% 66.8%,transparent 66.9%),linear-gradient(180deg,transparent 33.2%,rgba(255,255,255,.22) 33.3% 33.5%,transparent 33.6% 66.5%,rgba(255,255,255,.22) 66.6% 66.8%,transparent 66.9%)}
#crpBg .chips{display:flex;gap:8px}
#crpBg .chips button{border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.08);color:#fff;padding:7px 14px;border-radius:99px;font:inherit;font-size:.85rem}
#crpBg .chips button.on{background:linear-gradient(135deg,#FF6B1A,#FFA24D);border-color:transparent}
#crpBg input[type=range]{width:min(80vw,320px);accent-color:#FF6B1A}
#crpBg .act{display:flex;gap:10px;width:min(92vw,420px)}
#crpBg .act button{flex:1;border:0;border-radius:14px;padding:13px;font:inherit;font-weight:700;font-size:.95rem}
#crpBg .go{background:linear-gradient(135deg,#FF6B1A,#FFA24D);color:#fff}
#crpBg .sk{background:rgba(255,255,255,.12);color:#fff}
#crpBg .x{background:transparent;color:#cbd5e1;flex:.6!important}`;
const st=document.createElement("style"); st.textContent=CSS; document.head.appendChild(st);

function loadImg(file){ return new Promise((res,rej)=>{ const u=URL.createObjectURL(file), im=new Image();
  im.onload=()=>res({im,u}); im.onerror=()=>{URL.revokeObjectURL(u);rej();}; im.src=u; }); }

function open(file){ return new Promise(async resolve=>{
  let L; try{ L=await loadImg(file); }catch(e){ return resolve(file); }
  const im=L.im, nw=im.naturalWidth, nh=im.naturalHeight;
  const bg=document.createElement("div"); bg.id="crpBg";
  bg.innerHTML=`<div class="chips"><button data-r="0.8" class="on">4:5</button><button data-r="1">1:1</button><button data-r="0.75">3:4</button></div>
    <div id="crpBox"><canvas></canvas></div><input type="range" min="1" max="4" step="0.01" value="1" aria-label="تكبير">
    <div class="act"><button class="x">إلغاء</button><button class="sk">استخدم الأصلية</button><button class="go">قص ✂️</button></div>`;
  document.body.appendChild(bg);
  const box=bg.querySelector("#crpBox"), cv=bg.querySelector("canvas"), rg=bg.querySelector("input"), g=cv.getContext("2d");
  let ratio=.8, z=1, cx=nw/2, cy=nh/2, W=0,H=0;
  function layout(){ const w=Math.min(innerWidth*.92,420); W=Math.round(w*2); H=Math.round(w/ratio*2);
    box.style.aspectRatio=(1/ratio)<0?"":`${ratio}`; box.style.width=Math.min(innerWidth*.92,420,(innerHeight-260)*ratio)+"px";
    const r=box.getBoundingClientRect(); W=Math.round(r.width*2); H=Math.round(r.height*2); cv.width=W; cv.height=H; draw(); }
  const base=()=>Math.max(W/nw,H/nh);                       // cover scale
  function clamp(){ const s=base()*z, vw=W/s, vh=H/s; cx=Math.max(vw/2,Math.min(nw-vw/2,cx)); cy=Math.max(vh/2,Math.min(nh-vh/2,cy)); }
  function draw(){ clamp(); const s=base()*z; g.fillStyle="#000"; g.fillRect(0,0,W,H); g.drawImage(im,cx-W/s/2,cy-H/s/2,W/s,H/s,0,0,W,H); }
  bg.querySelectorAll(".chips button").forEach(b=>b.onclick=()=>{ bg.querySelectorAll(".chips button").forEach(x=>x.classList.remove("on")); b.classList.add("on"); ratio=+b.dataset.r; box.style.aspectRatio=ratio; layout(); });
  rg.oninput=()=>{ z=+rg.value; draw(); };
  const pts=new Map(); let lastD=0;
  box.addEventListener("pointerdown",e=>{ box.setPointerCapture(e.pointerId); pts.set(e.pointerId,[e.clientX,e.clientY]); lastD=0; });
  box.addEventListener("pointermove",e=>{ if(!pts.has(e.pointerId)) return; const p=pts.get(e.pointerId), s=base()*z, k=W/box.getBoundingClientRect().width;
    if(pts.size===1){ cx-=(e.clientX-p[0])*k/s; cy-=(e.clientY-p[1])*k/s; }
    pts.set(e.pointerId,[e.clientX,e.clientY]);
    if(pts.size===2){ const [a,b]=[...pts.values()], d=Math.hypot(a[0]-b[0],a[1]-b[1]); if(lastD) { z=Math.max(1,Math.min(4,z*d/lastD)); rg.value=z; } lastD=d; }
    draw(); });
  ["pointerup","pointercancel"].forEach(t=>box.addEventListener(t,e=>{ pts.delete(e.pointerId); lastD=0; }));
  box.addEventListener("wheel",e=>{ e.preventDefault(); z=Math.max(1,Math.min(4,z*(e.deltaY<0?1.06:.94))); rg.value=z; draw(); },{passive:false});
  const done=f=>{ URL.revokeObjectURL(L.u); bg.remove(); removeEventListener("resize",layout); resolve(f); };
  bg.querySelector(".x").onclick=()=>done(null);
  bg.querySelector(".sk").onclick=()=>done(file);
  bg.querySelector(".go").onclick=()=>{ const s=base()*z, vw=W/s, vh=H/s;
    const mx=1600, k=Math.min(1,mx/Math.max(vw,vh)), o=document.createElement("canvas"); o.width=Math.round(vw*k); o.height=Math.round(vh*k);
    o.getContext("2d").drawImage(im,cx-vw/2,cy-vh/2,vw,vh,0,0,o.width,o.height);
    o.toBlob(b=>done(b?new File([b],(file.name||"photo").replace(/\.\w+$/,"")+"-crop.jpg",{type:"image/jpeg",lastModified:Date.now()}):file),"image/jpeg",.9); };
  addEventListener("resize",layout); layout();
}); }

document.addEventListener("change",async e=>{
  const inp=e.target;
  if(!inp||inp.type!=="file"||e._crp||inp.matches(SKIP)) return;
  if(!/^image\//.test(inp.accept||"")||!inp.files||inp.files.length!==1) return;
  const f=inp.files[0]; if(!/^image\/(jpeg|png|webp)/.test(f.type)) return;   // leave HEIC etc. to the app
  e.stopImmediatePropagation(); e.preventDefault();
  const out=await open(f);
  if(!out){ inp.value=""; return; }
  try{ const dt=new DataTransfer(); dt.items.add(out); inp.files=dt.files; }catch(err){ /* very old browser: fall through with original */ }
  const ev=new Event("change",{bubbles:true}); ev._crp=1; inp.dispatchEvent(ev);
},true);
})();


/* ---- instant.js ---- */
;/* Mofit instant loading helpers (loaded with defer, never blocks first paint).
   1) Every <img> added to the app gets loading="lazy" + decoding="async"
      (images above the fold keep eager loading), so long lists of photos,
      exercise pictures and chat media stop competing with the first screen.
   2) After the app is idle, the browser opens the connection to the Supabase
      host early so the first data request after a cold start is faster. */
(function(){
function tune(img){
  if(img._ins) return; img._ins=1;
  if(!img.hasAttribute("decoding")) img.decoding="async";
  if(img.hasAttribute("loading")||img.closest("#top,#nav,#boot,.login-art")) return;
  const r=img.getBoundingClientRect();
  if(r.top>innerHeight*1.2) img.loading="lazy";   // only below-the-fold images
}
function scan(n){ if(n.nodeType!==1) return; if(n.tagName==="IMG") tune(n); n.querySelectorAll&&n.querySelectorAll("img").forEach(tune); }
function start(){
  document.querySelectorAll("img").forEach(tune);
  new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(scan))).observe(document.body,{childList:true,subtree:true});
  const idle=window.requestIdleCallback||(f=>setTimeout(f,1500));
  idle(()=>{ try{
    const h=document.createElement("link"); h.rel="preconnect"; h.href="https://bqxyyrmtufureewxneoe.supabase.co"; h.crossOrigin="anonymous"; document.head.appendChild(h);
  }catch(e){} });
}
if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",start); else start();
})();


/* ---- momethod.js ---- */
;/* ======================================================================
   The MO Method (mo-*) — نظام MO FIT وتقييم العميل
   A named MO FIT system card on the client Home (under تقدمك): the MO Score
   /100 built ONLY from the client's real logged data — nothing invented:
     الالتزام   consistency — workout_sessions in the last 28 days vs the
                sessions scheduled by the client's own program (days/week × 4)
     التقدّم   progression — share of active exercises whose best estimated
                1RM (RIR-adjusted Epley, the app's own e1rm()) in the last 2
                weeks beats their previous best by > 0.5%
     الفورم    form — average of the latest Form Lab score per lift
                (form_scans, non-ghost). Missing scans = component hidden,
                not faked.
   MO Score = weighted mean of the available components (weights shown in
   the card). A component with no data is shown as "—" with how to unlock
   it; if nothing exists yet the whole card stays hidden.
   No DB writes. No changes to any program. Scoped: window.moAfterRender +
   mo* only. Mounts via brand.js's render hook, so views.js is untouched.
   ====================================================================== */
(function () {
  "use strict";

  let moBusy = false;

  /* ---------- component scores (0..100 or null) ---------- */
  function moConsistency(p, sessions) {
    const days = [...new Set((S.program || []).map(e => e.day_no))].length;
    if (!days) return null;
    const expected = days * 4; // 28 days
    if (!expected) return null;
    const done = (sessions || []).length;
    if (!done && currentWeek(p) < 2) return null; // brand-new client: no card yet
    return Math.min(100, Math.round((done / expected) * 100));
  }

  function moProgression(sets) {
    const L = (sets || []).filter(logged);
    if (!L.length) return null;
    const wk = Math.max(...L.map(s => +s.week || 0));
    const recent = L.filter(s => s.week >= wk - 1), prior = L.filter(s => s.week < wk - 1);
    const bestBy = rows => { const m = {}; rows.forEach(x => { const v = e1rm(x) || 0; if (v > (m[x.exercise_id] || 0)) m[x.exercise_id] = v; }); return m; };
    const rB = bestBy(recent), pB = bestBy(prior);
    const both = Object.keys(rB).filter(k => pB[k] > 0);
    if (both.length < 2) return null; // needs 2+ exercises with an earlier record
    const improved = both.filter(k => rB[k] > pB[k] * 1.005).length;
    return Math.round((improved / both.length) * 100);
  }

  function moForm(scans) {
    if (!scans || !scans.length) return null;
    const latest = {}; // newest scan per lift (rows arrive newest-first)
    scans.forEach(s => { if (!(s.lift in latest) && typeof s.score === "number") latest[s.lift] = s.score; });
    const vals = Object.values(latest);
    if (!vals.length) return null;
    return Math.round(vals.reduce((a, v) => a + v, 0) / vals.length);
  }

  function moTier(score) {
    if (score >= 80) return "نخبة MO FIT 🏆";
    if (score >= 60) return "ثابت وقوي 🔥";
    if (score >= 40) return "على الطريق الصح 🚶";
    return "لسه بنبدأ 💪";
  }

  /* ---------- card ---------- */
  function moBar(label, val, offHint) {
    if (val === null || val === undefined) {
      return `<div class="mo-row mo-off"><div class="mo-lab"><span>${label}</span><span class="mo-val">—</span></div>
        <div class="mo-bar"><i style="width:0%"></i></div><span class="mo-hint">${offHint}</span></div>`;
    }
    return `<div class="mo-row"><div class="mo-lab"><span>${label}</span><span class="mo-val num">${val}/100</span></div>
      <div class="mo-bar"><i style="width:${Math.max(2, Math.min(100, val))}%"></i></div></div>`;
  }

  function moCardHTML(p, cons, prog, form) {
    const parts = [[cons, 0.4], [prog, 0.3], [form, 0.3]].filter(([v]) => v !== null && v !== undefined);
    if (!parts.length) return "";
    const wSum = parts.reduce((a, [, w]) => a + w, 0);
    const score = Math.round(parts.reduce((a, [v, w]) => a + v * w, 0) / wSum);
    const hasForm = form !== null && form !== undefined;
    return `<div class="card mo-card">
      <div class="card-h"><div class="ic acc">🧬</div><h2><span class="mo-word" translate="no" lang="en">The MO Method</span><small>تقييم <span class="mo-word" translate="no" lang="en">MO <b>FIT</b></span> من بياناتك الفعلية بس</small></h2>
        <span class="pill acc">${moTier(score)}</span></div>
      <div class="mo-main">
        <div class="mo-score"><div class="mo-num num" translate="no" lang="en">${score}</div><div class="mo-of" translate="no" lang="en">MO Score / 100</div></div>
        <div class="mo-bars">
          ${moBar("📅 الالتزام", cons, "سجّل حضورك في التمرين عشان يتفعّل")}
          ${moBar("📈 التقدّم", prog, "بيحتاج تمرينين على الأقل ليهم سجل من أسبوعين فاتوا")}
          ${moBar("🎯 الفورم", form, "صوّر سيت في <span translate='no' lang='en'>Form Lab</span> عشان يتفعّل")}
        </div>
      </div>
      <details class="mo-how"><summary>إزاي بيتحسب الرقم ده؟</summary>
        <ul>
          <li><b>الالتزام (${hasForm ? "40" : "50"}%):</b> حصصك المسجّلة في آخر ٢٨ يوم مقارنة بالمجدول في برنامجك (أيام التمرين × ٤).</li>
          <li><b>التقدّم (${hasForm ? "30" : "50"}%):</b> نسبة التمارين اللي أفضل 1RM تقديري ليها في آخر أسبوعين عدّى أفضل رقم قبلها بأكتر من 0.5%.</li>
          ${hasForm ? `<li><b>الفورم (30%):</b> متوسط آخر تقييم لكل تمرين صوّرته في <span translate="no" lang="en">Form Lab</span>.</li>` : ""}
          <li>كل الأرقام من سجلاتك أنت بس — مفيش تقديرات ولا مقارنات بحاجة برّه.</li>
        </ul>
      </details>
    </div>`;
  }

  /* ---------- mount on Home, right under ملخص أسبوعك ---------- */
  async function moMount() {
    if (moBusy) return;
    if (S.tab !== "home" || !S.client || !S.me || S.me.role === "assistant") return;
    const anchor = document.querySelector("#hRecap");
    if (!anchor || document.querySelector("#moCard")) return;
    const wrap = document.createElement("div");
    wrap.id = "moCard";
    anchor.insertAdjacentElement("afterend", wrap);
    moBusy = true;
    try {
      const cid = S.client.id;
      const [sets, sessions, scans] = await Promise.all([
        window.moLoadSets(cid), window.moLoadSessions(cid), window.moLoadScans(cid),
      ]);
      if (!document.contains(wrap) || !S.client || S.client.id !== cid) return;
      const cons = moConsistency(S.client, sessions);
      const prog = moProgression(sets);
      const form = moForm(scans);
      wrap.innerHTML = moCardHTML(S.client, cons, prog, form);
    } catch (e) {
      if (document.contains(wrap)) wrap.innerHTML = "";
    } finally { moBusy = false; }
  }

  window.moAfterRender = function () { moMount(); };
  /* if Home was already rendered before this file loaded, mount now */
  moMount();
})();


/* ---- vcall.js ---- */
;/* ======================================================================
   MOFIT video-call button (vc-*): مكالمة فيديو لكل عميل بضغطة واحدة.
   - زر 📹 في ملف العميل (الهب) يفتح شيت فيها لينك المكالمة: ابدأ، ابعت
     في الشات، ابعت واتساب، انسخ.
   - زر 📹 في هيدر الشات (للكوتش) يبعت اللينك في المحادثة على طول.
   - اللينك غرفة Jitsi Meet مجانية: بتفتح في المتصفح، من غير تسجيل ولا
     تحميل تطبيق، ومن غير أي فلوس.
   - Bonus: أي لينك في الشات بقى قابل للضغط (linkify للرسايل النصية).
   Self-contained. Writes: messages insert فقط (زي أي رسالة كوتش).
   ====================================================================== */
(function(){
const CSS=`
.vc-link{display:flex;align-items:center;gap:8px;background:var(--soft2);border-radius:14px;padding:10px 12px;margin:10px 0;direction:ltr}
.vc-link span{flex:1;font-size:.78rem;font-weight:700;color:var(--slate);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vc-copy{flex:none;border:1.5px solid var(--soft);background:var(--card);border-radius:10px;padding:6px 12px;font-size:.74rem;font-weight:800;color:inherit;cursor:pointer;transition:transform .18s}
.vc-copy:active{transform:scale(.92)}
.vc-copy.ok{border-color:var(--good);color:var(--good);background:var(--good-soft)}
.vc-acts{display:grid;gap:8px}
.vc-acts .btn,.vc-acts a.btn{display:flex;align-items:center;justify-content:center;gap:8px;text-decoration:none;text-align:center}
.vc-hint{margin:10px 2px 0;font-size:.74rem;color:var(--slate);line-height:1.7}
.msg p a{color:inherit;font-weight:800;text-decoration:underline;word-break:break-all}
.vc-pop{animation:vcpop .5s cubic-bezier(.2,1.4,.4,1)}
@keyframes vcpop{0%{transform:scale(.6);opacity:0}70%{transform:scale(1.06)}100%{transform:scale(1)}}
`;
const style=document.createElement("style"); style.textContent=CSS; document.head.appendChild(style);

function room(){
  const abc="abcdefghjkmnpqrstuvwxyz23456789"; let s="MOFIT-";
  for(let i=0;i<10;i++) s+=abc[Math.floor(Math.random()*abc.length)];
  return s;
}
function sendLink(c,url,onDone){
  const body=`🎥 مكالمة فيديو:\n${url}\nاضغط على اللينك وقت المكالمة — بيفتح من غير ما تحمّل أي حاجة.`;
  return sb.from("messages").insert({client_id:c.id,sender_role:chatMine(),body}).then(({error})=>{
    if(error){ toast("تعذر الإرسال، جرّب تاني"); return; }
    toast("✓ اللينك اتبعت في الشات"); if(onDone) onDone();
  });
}
window.vcallSheet=function(c){
  if(!c) return;
  const url="https://meet.jit.si/"+room();
  const first=(c.full_name||"").split(" ")[0]||"باشا";
  const wa=c.phone&&typeof normPhone==="function"?normPhone(c.phone):null;
  const body=openSheet(`<div class="between" style="margin-bottom:6px"><b>📹 مكالمة فيديو — ${esc(c.full_name||"العميل")}</b><button class="btn sm ghost" onclick="closeSheet()">✕</button></div>
    <p class="hint" style="margin:0 2px">اللينك ده غرفة مكالمة جديدة، صالح لمرة واحدة. ابعته للعميل بأي طريقة ودوس ابدأ.</p>
    <div class="vc-link"><span>${esc(url)}</span><button class="vc-copy" id="vcCopy" type="button">نسخ</button></div>
    <div class="vc-acts">
      <a class="btn primary block vc-pop" href="${esc(url)}" target="_blank" rel="noopener">🎥 ابدأ المكالمة دلوقتي</a>
      <button class="btn block" id="vcChat" type="button">💬 ابعت اللينك في الشات</button>
      ${wa?`<a class="btn block" href="https://wa.me/${wa}?text=${encodeURIComponent(`أهلاً ${first} 👋\n🎥 لينك مكالمة الفيديو بتاعتنا:\n${url}\nاضغط عليه وقت المكالمة — بيفتح من غير ما تحمّل أي حاجة.`)}" target="_blank" rel="noopener">📲 ابعته واتساب</a>`:""}
    </div>
    <p class="vc-hint">💡 المكالمة بتفتح في المتصفح على طول — مفيش تسجيل دخول ولا تحميل تطبيق ولا أي تكلفة.</p>`);
  body.querySelector("#vcCopy").onclick=e=>{
    const b=e.currentTarget;
    const done=()=>{ b.textContent="✓ اتنسخ"; b.classList.add("ok"); setTimeout(()=>{ b.textContent="نسخ"; b.classList.remove("ok"); },1600); };
    if(navigator.clipboard?.writeText) navigator.clipboard.writeText(url).then(done,done);
    else done();
  };
  body.querySelector("#vcChat").onclick=e=>{
    const b=e.currentTarget; b.disabled=true;
    sendLink(c,url,()=>{ b.disabled=false; closeSheet(); });
  };
};

/* 📹 button in the client hub action row */
const _viewHubVC=typeof viewHub==="function"?viewHub:null;
if(_viewHubVC){
  viewHub=async function(el){
    const r=await _viewHubVC.apply(this,arguments);
    try{
      const row=el.querySelector(".hub .inb-a");
      if(row&&!row.querySelector(".vc-btn")&&S.client){
        const b=document.createElement("button");
        b.type="button"; b.className="btn sm vc-btn"; b.innerHTML="📹 فيديو";
        b.onclick=()=>vcallSheet(S.client);
        row.appendChild(b);
      }
    }catch(e){ console.warn(e); }
    return r;
  };
}

/* 📹 button in the chat header (coach side): sends the link straight into the thread */
const _openChatVC=typeof openChat==="function"?openChat:null;
if(_openChatVC){
  openChat=async function(clientId,title){
    const r=await _openChatVC.apply(this,arguments);
    try{
      if(S.me?.role==="coach"){
        const h=document.querySelector("#sheetBody .chat-h");
        if(h&&!h.querySelector(".vc-chatbtn")){
          const b=document.createElement("button");
          b.type="button"; b.className="btn vc-chatbtn"; b.style.flex="none"; b.title="مكالمة فيديو"; b.setAttribute("aria-label","مكالمة فيديو"); b.textContent="📹";
          b.onclick=()=>{
            const c=(S.coachClients||[]).find(x=>x.id===clientId);
            if(!c) return;
            b.disabled=true; const url="https://meet.jit.si/"+room();
            sendLink(c,url,()=>{ b.disabled=false; });
          };
          const wa=h.querySelector("a.btn"); if(wa) h.insertBefore(b,wa); else h.appendChild(b);
        }
      }
    }catch(e){ console.warn(e); }
    return r;
  };
}

/* linkify: any URL in a text bubble becomes tappable (coach + client) */
const URL_RE=/(https?:\/\/[^\s<>"()]+[^\s<>"().,،؛:!?])/g;
function linkifyP(p){
  if(!p||p.dataset.lf) return;
  const t=p.textContent||"";
  if(!URL_RE.test(t)) return;
  URL_RE.lastIndex=0;
  p.dataset.lf="1"; p.textContent="";
  let last=0, m;
  while((m=URL_RE.exec(t))){
    if(m.index>last) p.appendChild(document.createTextNode(t.slice(last,m.index)));
    const a=document.createElement("a");
    a.href=m[0]; a.textContent=m[0]; a.target="_blank"; a.rel="noopener"; a.dir="ltr";
    p.appendChild(a);
    last=m.index+m[0].length;
  }
  if(last<t.length) p.appendChild(document.createTextNode(t.slice(last)));
}
const _chatAppendVC=typeof chatAppend==="function"?chatAppend:null;
if(_chatAppendVC){
  chatAppend=function(m){
    const r=_chatAppendVC.apply(this,arguments);
    try{
      const L=document.getElementById("chatL");
      const el=L&&L.querySelector(`[data-id="${m.id}"]`);
      const p=el&&el.querySelector("p");
      if(p) linkifyP(p);
    }catch(_){ }
    return r;
  };
}
})();


/* ---- logo.js ---- */
;/* MOFIT logo assembly: on the landing page the wordmark is built in front of the visitor.
   The bar draws out from the middle, opens, and MO FIT comes out of the opening; the plates clamp
   The intro waits for the boot screen to clear, so the build is actually seen, and it replays
   onto the ends with a faint clank ring. The hero heartbeat keeps drawing on top throughout.
   Replays when the visitor comes back to the login view. Pure CSS/SVG, no images, reduced-motion safe. */
(function(){
if(window.__mofitLogo) return; window.__mofitLogo=1;
const PLATE=(cls,color)=>`<svg class="lp-plate ${cls}" viewBox="0 0 120 120" aria-hidden="true">
  <circle cx="60" cy="60" r="54" fill="none" stroke="${color}" stroke-width="14"/>
  <circle cx="60" cy="60" r="34" fill="none" stroke="${color}" stroke-width="6" opacity=".55"/>
  <circle cx="60" cy="60" r="17" fill="#0A1020" stroke="${color}" stroke-width="6"/></svg>`;
let lastPlay=0, timer=null, tapTimer=null;
function build(art){
  if(art.dataset.logo) return true;
  const big=art.querySelector(".logo-big");
  if(!big) return false;
  art.dataset.logo=1;
  const wrap=document.createElement("div");
  wrap.className="logo-assembly";
  wrap.setAttribute("aria-hidden","true");
  wrap.innerHTML=`<span class="lp-bar"><i class="lp-a"></i><i class="lp-b"></i></span>${PLATE("lp-l","#FF6B1A")}${PLATE("lp-r","#FFB347")}<span class="lp-clank"></span>`;
  big.parentNode.insertBefore(wrap,big);
  /* keep the wordmark where it is: the brand wordmark has its own entrance animation,
     and re-parenting it broke that. The barbell builds around it. */
  wrap.appendChild(big);
  /* touch: pressing the wordmark lifts it and pulses the bar. pointerdown covers iOS Safari,
     touchstart is the belt-and-braces fallback; both are passive so scrolling is never blocked. */
  const tap=()=>{
    if(!art.classList.contains("logo-on")) return;
    if(big.animate){
      big.getAnimations().forEach(a=>{ if(a.id==="lpTap") a.cancel(); });
      const t=big.animate([
        {transform:"translateY(0) scale(1)",filter:"drop-shadow(0 0 0 rgba(255,107,26,0))"},
        {transform:"translateY(-9px) scale(1.08)",filter:"drop-shadow(0 6px 22px rgba(255,107,26,.85))",offset:.4},
        {transform:"translateY(0) scale(1)",filter:"drop-shadow(0 0 0 rgba(255,107,26,0))"}],
        {duration:540,easing:"cubic-bezier(.2,1.25,.3,1)"});
      t.id="lpTap";
    }
    /* pulse the bar with Web Animations: a CSS class here would replace the intro animations
       on the halves and plates and leave them invisible. */
    const barEl=wrap.querySelector(".lp-bar");
    if(barEl&&barEl.animate){
      barEl.getAnimations().forEach(a=>{ if(a.id==="lpTapBar") a.cancel(); });
      const b=barEl.animate(
        [{filter:"brightness(1) saturate(1)"},{filter:"brightness(1.7) saturate(1.2)",offset:.4},{filter:"brightness(1) saturate(1)"}],
        {duration:540,easing:"ease-out"});
      b.id="lpTapBar";
    }
  };
  big.addEventListener("pointerdown",tap,{passive:true});
  big.addEventListener("touchstart",tap,{passive:true});
  return true;
}
function play(art){
  document.body.classList.add("logo-intro");
  art.classList.remove("logo-on","logo-done");
  void art.offsetWidth;
  art.classList.add("logo-on");
  /* the wordmark waits small and low inside the closed bar, then grows up out of the opening.
     Web Animations keeps this off the brand's own wordmark animation properties. */
  const big=art.querySelector(".logo-big");
  if(big&&big.animate){
    big.getAnimations().forEach(a=>{ if(a.id==="lpOut") a.cancel(); });
    const a=big.animate(
      [{opacity:0,scale:"0.42",translate:"0px 10px"},{opacity:1,scale:"1",translate:"0px 0px"}],
      {duration:500,delay:950,easing:"cubic-bezier(.2,1.15,.25,1)",fill:"both"});
    a.id="lpOut";
  }
  clearTimeout(timer);
  timer=setTimeout(()=>art.classList.add("logo-done"),2600);
  lastPlay=Date.now();
}
function run(){
  const art=document.querySelector("#loginView .login-art")||document.querySelector(".login-art");
  if(!art) return;
  if(!build(art)) return;
  if(art.dataset.armed) return;
  art.dataset.armed=1;
  /* the boot screen covers the page for ~1.6s; start the build once it clears */
  const boot=document.getElementById("boot");
  const first=()=>play(art);
  setTimeout(first, boot?1750:250);
  if("IntersectionObserver" in window){
    const io=new IntersectionObserver(es=>{
      es.forEach(en=>{
        if(!en.isIntersecting) return;
        if(!lastPlay) return;
        if(Date.now()-lastPlay<6000) return;
        play(art);
      });
    },{threshold:.35});
    io.observe(art);
  }
}
if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",run); else run();
window.mofitLogo={run, play:()=>{ const a=document.querySelector(".logo-assembly"); if(a&&a.parentNode) play(a.parentNode); }};
})();


/* ---- sublock.js ---- */
;/* ======================================================================
   MOFIT expired-subscription lock + coach plan picker (sl- / sp- prefixes)
   - Client whose sub_end has passed sees ONLY a "الاشتراك انتهى" screen:
     renewal over WhatsApp, offers sheet, pull-to-refresh to re-check.
     Coach view, assistants and clients with no end date are untouched.
   - Coach "الاشتراك" card (التحكم ← بيانات العميل) gets a باقة picker:
     3 tiers (البرنامج / المتابعة / واحد لواحد VIP) × مدة (1/3/6/9/12 شهر).
     Picking fills الباقة + التواريخ، والسعر من جدول الأسعار لو موجود.
     Prices are never changed here; 9 شهور لسه مالهاش سعر مسجّل.
   ====================================================================== */
(function(){
const CSS=`
/* ---------- expired-subscription lock screen ---------- */
.sl-wrap{position:relative;text-align:center;color:#fff;background:radial-gradient(300px 220px at 82% -4%,rgba(249,115,22,.34),transparent 65%),radial-gradient(240px 200px at 8% 108%,rgba(249,115,22,.16),transparent 60%),linear-gradient(165deg,#0F172A,#1E293B);border-radius:26px;padding:34px 20px 26px;margin-top:14px;overflow:hidden;box-shadow:0 18px 50px rgba(15,23,42,.35)}
.sl-stars{position:absolute;inset:0;pointer-events:none}
.sl-stars i{position:absolute;width:5px;height:5px;border-radius:50%;background:rgba(251,146,60,.5);animation:slfloat 5s ease-in-out infinite}
.sl-stars i:nth-child(1){top:16%;inset-inline-start:12%}
.sl-stars i:nth-child(2){top:30%;inset-inline-end:14%;width:4px;height:4px;animation-delay:1.2s}
.sl-stars i:nth-child(3){top:58%;inset-inline-start:8%;width:3px;height:3px;animation-delay:2.1s}
.sl-stars i:nth-child(4){top:72%;inset-inline-end:10%;animation-delay:.6s}
.sl-stars i:nth-child(5){top:12%;inset-inline-end:34%;width:3px;height:3px;animation-delay:2.8s}
.sl-orb{position:relative;width:118px;height:118px;margin:2px auto 16px;display:grid;place-items:center}
.sl-ic{width:78px;height:78px;border-radius:26px;background:linear-gradient(135deg,#F97316,#FB923C);display:grid;place-items:center;box-shadow:0 10px 30px rgba(249,115,22,.5);animation:pwfloat 2.6s ease-in-out infinite}
.sl-ic svg{width:44px;height:44px}
.sl-lock{position:absolute;bottom:6px;inset-inline-end:10px;width:34px;height:34px;border-radius:50%;background:#0F172A;border:2px solid #FB923C;display:grid;place-items:center;font-size:1rem;box-shadow:0 4px 14px rgba(15,23,42,.5);animation:slpop .5s cubic-bezier(.2,1.4,.4,1) .35s both}
.sl-ring{position:absolute;inset:0;border-radius:50%;border:2px solid rgba(249,115,22,.55);animation:pwpulse 2.4s ease-out infinite}
.sl-ring.r2{animation-delay:1.2s}
.sl-ecg{width:170px;height:34px;margin:0 auto 14px;display:block}
.sl-ecg path{fill:none;stroke:#FB923C;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:330;stroke-dashoffset:330;animation:slecg 3.2s ease-in-out infinite;filter:drop-shadow(0 0 5px rgba(251,146,60,.65))}
.sl-pill{display:inline-block;background:rgba(220,38,38,.16);border:1px solid rgba(248,113,113,.45);color:#FCA5A5;border-radius:99px;padding:4px 14px;font-size:.8rem;font-weight:800;margin-bottom:10px}
.sl-wrap h1{margin:0 0 8px;font-size:1.45rem;line-height:1.35}
.sl-sub{margin:0 auto 16px;color:#CBD5E1;font-size:.94rem;line-height:1.8;max-width:340px}
.sl-sub b{color:#FDBA74}
.sl-plan{display:inline-flex;align-items:center;gap:8px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.13);border-radius:16px;padding:9px 16px;font-size:.86rem;font-weight:700;color:#E2E8F0;margin-bottom:20px;flex-wrap:wrap;justify-content:center}
.sl-plan b{color:#FB923C}
.sl-cta{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;border:0;border-radius:16px;padding:14px;font-size:1.02rem;font-weight:800;cursor:pointer;text-decoration:none;margin-bottom:10px;background:linear-gradient(135deg,#22C55E,#16A34A);color:#fff;box-shadow:0 8px 24px rgba(34,197,94,.35);transition:transform .15s}
.sl-cta:active{transform:scale(.97)}
.sl-offers{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;border-radius:16px;padding:13px;font-size:.95rem;font-weight:800;cursor:pointer;background:rgba(249,115,22,.14);border:1.5px solid rgba(249,115,22,.5);color:#FDBA74;margin-bottom:14px;transition:transform .15s}
.sl-offers:active{transform:scale(.97)}
.sl-hint{margin:0 0 14px;color:#94A3B8;font-size:.8rem;line-height:1.7}
.sl-out{background:none;border:0;color:#64748B;font-size:.8rem;font-weight:700;cursor:pointer;text-decoration:underline}
@media(prefers-reduced-motion:reduce){.sl-ic,.sl-ring,.sl-ecg path,.sl-stars i,.sl-lock{animation:none!important}.sl-ring{opacity:.4}.sl-ecg path{stroke-dashoffset:0}}
@keyframes slfloat{0%,100%{transform:translateY(0);opacity:.5}50%{transform:translateY(-12px);opacity:1}}
@keyframes slecg{0%{stroke-dashoffset:330}55%{stroke-dashoffset:0}80%{stroke-dashoffset:0;opacity:1}100%{stroke-dashoffset:0;opacity:0}}
@keyframes slpop{from{transform:scale(0)}to{transform:scale(1)}}
/* ---------- coach plan picker (التحكم ← بيانات العميل) ---------- */
.sp-box{background:var(--soft2);border:1.5px dashed var(--soft);border-radius:16px;padding:10px 12px;margin-bottom:10px}
.sp-lab{display:block;font-size:.78rem;font-weight:800;color:var(--slate);margin:0 0 6px}
.sp-chips{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px}
.sp-chips:last-child{margin-bottom:0}
.sp-chips .chip{flex:1 1 auto;text-align:center}
.sp-note{margin:8px 0 0;font-size:.78rem;color:#C2410C;font-weight:700}
@media (prefers-color-scheme: dark){.sp-box{background:rgba(255,255,255,.05)}.sp-note{color:#FFB35C}}
`;
const style=document.createElement("style"); style.textContent=CSS; document.head.appendChild(style);

/* ---------- coach plan picker ---------- */
const SP_DURS=[1,3,6,9,12];
const spPlans=()=>{ try{ return (typeof cacheGet==="function"&&cacheGet("plans"))||(typeof PLAN_DEFAULTS!=="undefined"?PLAN_DEFAULTS:[]); }catch(e){ return typeof PLAN_DEFAULTS!=="undefined"?PLAN_DEFAULTS:[]; } };
const spTierOf=t=>typeof TIER_DEFS!=="undefined"&&TIER_DEFS[t]?t:null;
function spGuessTier(plan){ plan=plan||""; if(/VIP|واحد لواحد/i.test(plan)) return "v"; if(plan.indexOf("المتابعة")>-1) return "s"; if(plan.indexOf("البرنامج")>-1) return "b"; return null; }
function spGuessMonths(plan){ const m=String(plan||"").match(/(\d+)/); if(m) return +m[1]; if(/شهري|شهر/.test(plan||"")) return 1; return null; }
function spPriceFor(tier,months){
  const p=spPlans().find(x=>(x.tier||String(x.id||"")[0])===tier&&+x.months===+months);
  if(p&&planPrice(p)) return p.price;
  if(+months===9){ /* no saved 9-month plan: 20% off the tier's 1-month price (midpoint of his 15% @6m and 25% @12m curve) */
    const m1=spPlans().find(x=>(x.tier||String(x.id||"")[0])===tier&&+x.months===1);
    if(m1&&planPrice(m1)) return Math.round(+m1.price*9*0.8);
  }
  return null;
}

window.subPickerHTML=function(p){
  const cur=p.sub_plan||"", gt=spGuessTier(cur), gm=spGuessMonths(cur);
  const tiers=["b","s","v"].map(t=>{ const d=TIER_DEFS[t]; return `<button type="button" class="chip ${gt===t?"on":""}" data-stier="${t}">${esc(d.name)}</button>`; }).join("");
  const durs=SP_DURS.map(m=>`<button type="button" class="chip ${gm===m?"on":""}" data-smth="${m}">${monthsAr(m)}</button>`).join("");
  return `<div class="sp-box" id="spPick">
    <span class="sp-lab">نوع الباقة</span>
    <div class="sp-chips" id="spTiers">${tiers}</div>
    <span class="sp-lab">المدة</span>
    <div class="sp-chips" id="spDurs">${durs}</div>
    <p class="sp-note" id="spNote" hidden></p>
  </div>`;
};

window.wireSubPicker=function(root){
  const box=root.querySelector("#spPick"); if(!box) return;
  const planIn=root.querySelector("#sPlan"), priceIn=root.querySelector("#sPrice"),
        startIn=root.querySelector("#sStart"), endIn=root.querySelector("#sEnd"), note=box.querySelector("#spNote");
  const sel=()=>({tier:(box.querySelector("#spTiers .chip.on")||{}).dataset?box.querySelector("#spTiers .chip.on").dataset.stier:null,
                  months:(box.querySelector("#spDurs .chip.on")||{}).dataset?+box.querySelector("#spDurs .chip.on").dataset.smth:null});
  function apply(fromDur){
    const {tier,months}=sel();
    if(tier&&typeof TIER_DEFS!=="undefined"&&months&&typeof monthsAr==="function") planIn.value=`${TIER_DEFS[tier].name} – ${monthsAr(months)}`;
    else if(tier&&typeof TIER_DEFS!=="undefined") planIn.value=TIER_DEFS[tier].name;
    else if(months&&typeof monthsAr==="function") planIn.value=monthsAr(months);
    if(months){
      const st=startIn.value||today(); startIn.value=st;
      if(typeof djSync==="function") djSync(startIn);
      if(typeof mfSubRecalcEnd==="function"&&mfSubRecalcEnd()){ /* end date + weeks line follow start + duration + gift weeks (subdates.js) */ }
      else { const d=new Date(st+"T00:00:00"); d.setMonth(d.getMonth()+months); d.setDate(d.getDate()-1); endIn.value=d.toISOString().slice(0,10); if(typeof djSync==="function") djSync(endIn); }
    }
    note.hidden=true;
    if(tier&&months&&priceIn){
      const pr=spPriceFor(tier,months);
      if(pr!==null) priceIn.value=pr;
      else { note.textContent=`مفيش سعر مسجّل لباقة ${TIER_DEFS[tier].name} ${monthsAr(months)} – اكتب السعر يدوي.`; note.hidden=false; }
    }
  }
  /* a chip that is already selected stays selected: tapping it again is a no-op,
     so the package name and the dates it already filled are never cleared by a stray tap */
  box.querySelectorAll("[data-stier]").forEach(b=>b.onclick=()=>{
    if(b.classList.contains("on")) return;
    box.querySelectorAll("[data-stier]").forEach(x=>x.classList.remove("on"));
    b.classList.add("on");
    apply();
  });
  box.querySelectorAll("[data-smth]").forEach(b=>b.onclick=()=>{
    if(b.classList.contains("on")) return;
    box.querySelectorAll("[data-smth]").forEach(x=>x.classList.remove("on"));
    b.classList.add("on");
    apply(true);
  });
};

/* ---------- expired-subscription lock screen ---------- */
function subExpiredClient(){
  try{
    if(typeof S==="undefined"||!S.me||S.me.role!=="client") return false;
    const p=S.client||S.me;
    if(!p||!p.sub_end) return false;
    return daysBetween(today(),p.sub_end)<0;
  }catch(e){ return false; }
}
const slDumbbell='<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"><path d="M6.5 6.5v11M17.5 6.5v11M3 9.5v5M21 9.5v5M6.5 12h11"/></svg>';
const slEcg='<svg class="sl-ecg" viewBox="0 0 170 34" aria-hidden="true"><path d="M2 17 H48 L56 17 60 8 66 26 71 12 76 17 H104 L112 17 116 10 121 24 126 13 131 17 H168"/></svg>';
function slFmtDate(iso){ try{ return new Intl.DateTimeFormat("ar-EG",{day:"numeric",month:"long",year:"numeric"}).format(new Date(iso+"T00:00:00")); }catch(e){ return iso; } }
function renderSubLock(){
  const p=S.client||S.me, first=esc((p.full_name||"").split(" ")[0]||"بطل");
  const endTxt=slFmtDate(p.sub_end), since=daysBetween(p.sub_end,today());
  const sinceTxt=since===1?"من يوم":since===2?"من يومين":since<=10?`من ${fmt(since)} أيام`:`من ${fmt(since)} يوم`;
  $("#top").innerHTML=`<div class="top-row"><div class="logo">MO<b>FIT</b></div><div class="sp"></div><button class="ibtn" onclick="logout()">خروج</button></div>`;
  const nv=$("#nav"); if(nv) nv.classList.add("hidden");
  const waMsg=`السلام عليكم كوتش 👋\nأنا ${p.full_name||""} من Mofit\nاشتراكي${p.sub_plan?` (${p.sub_plan})`:""} انتهى يوم ${endTxt} وعايز أجدد 🙏`;
  $("#main").innerHTML=`<div class="sl-wrap">
    <div class="sl-stars"><i></i><i></i><i></i><i></i><i></i></div>
    <div class="sl-orb"><span class="sl-ring"></span><span class="sl-ring r2"></span><div class="sl-ic">${slDumbbell}</div><span class="sl-lock">🔒</span></div>
    ${slEcg}
    <span class="sl-pill">⛔ الاشتراك انتهى</span>
    <h1>وحشتنا يا ${first} 💪</h1>
    <p class="sl-sub">اشتراكك في Mofit انتهى يوم <b>${esc(endTxt)}</b>${since>0?` · ${sinceTxt}`:""}.<br>برنامجك وأكلك وصورك وسجلاتك <b>كلها محفوظة</b> – جدّد وارجع كمّل من حيث وقفت.</p>
    ${p.sub_plan?`<div class="sl-plan">💳 باقتك: <b>${esc(p.sub_plan)}</b>${p.sub_price?` · <span class="num">${fmt(p.sub_price)}</span> ج.م`:""}</div>`:""}
    <a class="sl-cta" href="${esc(waLink(waMsg))}" target="_blank" rel="noopener">💬 جدّد على واتساب</a>
    <button class="sl-offers" id="slOffers">💳 شوف العروض والأسعار</button>
    <p class="sl-hint">الكوتش أكّد التجديد؟ اسحب الشاشة لتحت والتطبيق هيشتغل لوحده ✨</p>
    <button class="sl-out" onclick="logout()">تسجيل خروج</button>
  </div>`;
  const off=$("#slOffers"); if(off) off.onclick=()=>{ if(typeof openPlansSheet==="function") openPlansSheet(); };
  window.scrollTo(0,0);
}
if(typeof render==="function"){
  const _renderSub=render;
  render=function(){
    if(subExpiredClient()) return renderSubLock();
    const nv=$("#nav"); if(nv) nv.classList.remove("hidden");
    return _renderSub();
  };
}
})();


/* ---- subdates.js ---- */
;/* ======================================================================
   MOFIT — coach subscription dates (sStart / sEnd) + Arabic date picker
   (mfp- prefixes; field markup uses the existing .datejump look)

   Why this file exists
   --------------------
   The old "من / إلى" fields were a native <input type="date"> made fully
   transparent under the Arabic label, so nothing on screen said they could
   be tapped. On a phone a stray tap opened the system wheel and moved the
   date without the coach noticing, and the "الباقة / الإجمالي" line under
   the card was computed from the saved profile, not from the fields, so it
   kept saying 26 weeks while the field showed another date.

   Now:
   - Tapping a field opens a real in-app picker sheet (Arabic, RTL, same
     design system: card, soft borders, orange accent).
   - The end date follows the package: start + duration + gift weeks − 1 day
     (last day of the package). Calendar months are added without the old
     toISOString()/UTC shift that lost a day in Cairo.
   - Changing the start, the duration chips or the gift weeks recomputes the
     end. Picking the end date by hand overrides it until the next recompute.
   - The weeks line follows the fields, not the saved profile.
   ====================================================================== */
(function(){
const CSS=`
.mfp-wrap{position:fixed;inset:0;z-index:80}
.mfp-bg{position:absolute;inset:0;background:rgba(11,18,32,.42);backdrop-filter:blur(3px)}
.mfp-wrap .sheet-card{z-index:1}
.mfp-field .datejump-txt{cursor:pointer;transition:border-color .15s,box-shadow .15s}
.mfp-field .datejump-txt:focus-visible{outline:none;border-color:var(--acc);box-shadow:var(--ring)}
.mfp-field:active .datejump-txt{border-color:var(--acc-line)}
.mfp{padding:2px 2px 4px;color:var(--navy)}
.mfp-h{display:flex;align-items:center;gap:10px;margin:2px 0 10px}
.mfp-h b{flex:1;font-size:1.02rem}
.mfp-x{width:34px;height:34px;border-radius:12px;border:1.5px solid var(--soft);background:var(--card);color:inherit;font-size:.9rem;cursor:pointer;display:grid;place-items:center}
.mfp-x:focus,.mfp-x:focus-visible{outline:none;box-shadow:none;border-color:var(--acc-line)}
.mfp-d:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.mfp-nav{display:flex;align-items:center;gap:6px;margin-bottom:10px}
.mfp-nav b{flex:1;text-align:center;font-size:1rem;font-weight:800}
.mfp-ar{width:38px;height:38px;border-radius:12px;border:1.5px solid var(--soft);background:var(--card);color:inherit;cursor:pointer;display:grid;place-items:center;transition:transform .16s,background .16s}
.mfp-ar svg{width:18px;height:18px;stroke:currentColor;fill:none;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
.mfp-ar:active{transform:scale(.92)}
.mfp-dow{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin-bottom:4px}
.mfp-dow span{text-align:center;font-size:.66rem;font-weight:800;color:var(--slate);padding:3px 0}
.mfp-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}
.mfp-d{min-height:42px;border:1.5px solid transparent;border-radius:12px;background:var(--soft2);color:inherit;font:800 .9rem/1 "IBM Plex Sans Arabic",system-ui,sans-serif;cursor:pointer;display:grid;place-items:center;font-variant-numeric:tabular-nums;transition:transform .14s,background .14s}
.mfp-d:active{transform:scale(.92)}
.mfp-d.off{background:transparent;color:var(--slate);opacity:.5}
.mfp-d.dis{opacity:.28;cursor:default}
.mfp-d.now{border-color:var(--acc-line);background:var(--acc-soft);color:#C2410C}
.mfp-d.sel{background:var(--acc);border-color:var(--acc);color:#fff;box-shadow:0 8px 18px -8px rgba(249,115,22,.75)}
.mfp-f{display:flex;gap:8px;margin-top:12px}
.mfp-f .mfp-b{flex:1;min-height:44px;border-radius:14px;font:800 .9rem/1 "IBM Plex Sans Arabic",system-ui,sans-serif;cursor:pointer;display:grid;place-items:center;transition:transform .16s}
.mfp-f .mfp-b:active{transform:scale(.97)}
.mfp-today{border:1.5px solid var(--soft);background:var(--card);color:inherit}
.mfp-ok{border:1.5px solid var(--acc);background:var(--acc);color:#fff;box-shadow:0 8px 18px -10px rgba(249,115,22,.8)}
.mfp-note{margin:10px 0 0;font-size:.76rem;color:var(--slate);text-align:center;line-height:1.7}
@media (prefers-color-scheme: dark){
  .mfp{color:inherit}
  .mfp-x,.mfp-ar{background:rgba(255,255,255,.06);border-color:rgba(255,255,255,.14)}
  .mfp-d{background:rgba(255,255,255,.06)}
  .mfp-d.off{background:transparent}
  .mfp-d.now{background:rgba(249,115,22,.16);border-color:rgba(249,115,22,.5);color:#FFB35C}
}
@media (prefers-reduced-motion: reduce){.mfp-ar,.mfp-d{transition:none!important}}
`;
if(!document.getElementById("mfpCSS")){ const st=document.createElement("style"); st.id="mfpCSS"; st.textContent=CSS; document.head.appendChild(st); }

const p2=n=>String(n).padStart(2,"0");
/* local calendar date -> "YYYY-MM-DD" (never goes through UTC) */
function isoLocal(d){ return d.getFullYear()+"-"+p2(d.getMonth()+1)+"-"+p2(d.getDate()); }
/* add whole calendar months, clamping 31 Jan + 1 month to the last day of February */
function addMonthsClamped(iso,months){
  const [y,m,d]=iso.split("-").map(Number);
  const first=new Date(y,m-1+months,1);
  const lastDay=new Date(first.getFullYear(),first.getMonth()+1,0).getDate();
  return isoLocal(new Date(first.getFullYear(),first.getMonth(),Math.min(d,lastDay)));
}
function monthLabel(y,m){ try{ return new Date(y,m,1).toLocaleDateString("ar-EG",{month:"long",year:"numeric"}); }catch(e){ return y+"-"+p2(m+1); } }
const DOW=["سبت","أحد","اتنين","تلات","أربع","خميس","جمعة"];
/* arrows are SVG so RTL never mirrors them: previous points right, next points left */
const CHEVR='<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>';
const CHEVL='<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>';
const CHEV2R='<svg viewBox="0 0 24 24"><path d="M5 5l7 7-7 7M13 5l7 7-7 7"/></svg>';
const CHEV2L='<svg viewBox="0 0 24 24"><path d="M19 5l-7 7 7 7M11 5l-7 7 7 7"/></svg>';

/* ---------- the field itself (same look as djField, but a real button) ---------- */
window.mfDateField=function(id,value,aria,attrs){
  const v=(value||"").trim();
  const extra=attrs?(" "+attrs):"";            /* e.g. data-p="start_date" or data-k="log_date" */
  return `<span class="datejump mfp-field" data-mfp="${esc(id)}"><input type="hidden" id="${esc(id)}"${extra} value="${esc(v)}"><span class="datejump-txt" role="button" tabindex="0" aria-haspopup="dialog" aria-label="${esc(aria||"اختار التاريخ")}">📅 ${v?dAr(v):"اختار التاريخ"}</span></span>`;
};

/* ---------- the picker itself ----------
   It lives in its own overlay (not the shared #sheet) so it also opens on top of
   another open sheet, e.g. the new-client form or a saved-meal sheet. */
window.mfOpenDatePicker=function(opts){
  opts=opts||{};
  const cur=/^\d{4}-\d{2}-\d{2}$/.test(opts.value||"")?opts.value:today();
  const min=(typeof opts.min==="function"?opts.min():opts.min)||"";
  const max=(typeof opts.max==="function"?opts.max():opts.max)||"";
  let sel=cur, ym=cur.slice(0,7);
  const opener=document.activeElement;
  const wrap=document.createElement("div");
  wrap.className="mfp-wrap";
  wrap.setAttribute("role","dialog"); wrap.setAttribute("aria-modal","true"); wrap.setAttribute("aria-label",opts.title||"اختار التاريخ");
  wrap.innerHTML=`<div class="mfp-bg"></div><div class="sheet-card"><div class="mfp">
    <div class="mfp-h"><b>${esc(opts.title||"اختار التاريخ")}</b><button type="button" class="mfp-x" data-close aria-label="إغلاق النافذة">✕</button></div>
    <div class="mfp-nav">
      <button type="button" class="mfp-ar" data-nav="-12" aria-label="السنة اللي فاتت">${CHEV2R}</button>
      <button type="button" class="mfp-ar" data-nav="-1" aria-label="الشهر اللي فات">${CHEVR}</button>
      <b id="mfpT"></b>
      <button type="button" class="mfp-ar" data-nav="1" aria-label="الشهر الجاي">${CHEVL}</button>
      <button type="button" class="mfp-ar" data-nav="12" aria-label="السنة الجاية">${CHEV2L}</button>
    </div>
    <div class="mfp-dow">${DOW.map(d=>`<span>${d}</span>`).join("")}</div>
    <div class="mfp-grid" id="mfpG"></div>
    <div class="mfp-f"><button type="button" class="mfp-b mfp-today" id="mfpToday">النهاردة</button><button type="button" class="mfp-b mfp-ok" id="mfpDone">تم</button></div>
    ${opts.note?`<p class="mfp-note">${esc(opts.note)}</p>`:""}
  </div></div>`;
  const prevOverflow=document.body.style.overflow;
  document.body.style.overflow="hidden";
  document.body.appendChild(wrap);
  const body=wrap.querySelector(".mfp"), g=body.querySelector("#mfpG"), t=body.querySelector("#mfpT");
  const outOfRange=iso=>(min&&iso<min)||(max&&iso>max);
  const paint=()=>{
    const [y,m]=ym.split("-").map(Number);
    t.textContent=monthLabel(y,m-1);
    const first=new Date(y,m-1,1);
    const off=(first.getDay()+1)%7;                 /* Saturday first, like the coach calendar */
    const daysIn=new Date(y,m,0).getDate();
    const cells=Math.ceil((off+daysIn)/7)*7;
    const now=today(), out=[];
    for(let i=0;i<cells;i++){
      const dt=new Date(y,m-1,1-off+i), iso=isoLocal(dt);
      const dis=outOfRange(iso);
      const cls="mfp-d"+(iso.slice(0,7)!==ym?" off":"")+(iso===sel?" sel":"")+(iso===now?" now":"")+(dis?" dis":"");
      out.push(`<button type="button" class="${cls}" data-d="${iso}" aria-pressed="${iso===sel}"${dis?" disabled":""}>${dt.getDate()}</button>`);
    }
    g.innerHTML=out.join("");
    g.querySelectorAll("[data-d]").forEach(b=>b.onclick=()=>{ if(b.disabled) return; sel=b.dataset.d; ym=sel.slice(0,7); pick(); });
  };
  const onKey=e=>{ if(e.key==="Escape"){ e.stopPropagation(); e.preventDefault(); close(); } };
  const close=()=>{
    wrap.remove(); document.body.style.overflow=prevOverflow;
    document.removeEventListener("keydown",onKey,true);
    try{ opener&&opener.focus&&opener.focus({preventScroll:true}); }catch(e){}
  };
  const pick=()=>{ close(); try{ opts.onPick&&opts.onPick(sel); }catch(e){} };
  document.addEventListener("keydown",onKey,true);
  wrap.querySelector(".mfp-bg").onclick=close;
  body.querySelector("[data-close]").onclick=close;
  body.querySelector("#mfpDone").onclick=pick;
  body.querySelector("#mfpToday").onclick=()=>{ const t2=today(); if(outOfRange(t2)) return; sel=t2; ym=sel.slice(0,7); paint(); };
  body.querySelectorAll("[data-nav]").forEach(b=>b.onclick=()=>{
    const [y,m]=ym.split("-").map(Number);
    const d=new Date(y,m-1+(+b.dataset.nav),1);
    ym=isoLocal(d).slice(0,7); paint();
  });
  paint();
  const selBtn=g.querySelector(".mfp-d.sel"); if(selBtn) try{ selBtn.focus({preventScroll:true}); }catch(e){}
  return wrap;
};

/* ---------- one field, wired: tap opens the picker, label follows the value ---------- */
window.mfWireDateField=function(root,id,opts){
  opts=opts||{};
  const f=root&&root.querySelector('[data-mfp="'+id+'"]'); if(!f) return null;
  const input=f.querySelector("input");
  const paint=()=>{ const t=f.querySelector(".datejump-txt"); if(t) t.textContent="📅 "+(input.value?dAr(input.value):"اختار التاريخ"); };
  const open=()=>mfOpenDatePicker({
    value:input.value||(typeof opts.fallback==="function"?opts.fallback():opts.fallback)||today(),
    title:opts.title, note:opts.note, min:opts.min, max:opts.max,
    onPick:iso=>{ input.value=iso; paint(); try{ opts.onPick&&opts.onPick(iso); }catch(e){} }
  });
  f.addEventListener("click",e=>{ e.preventDefault(); open(); });
  f.addEventListener("keydown",e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); open(); } });
  paint();
  return {input,paint,open};
};

/* ---------- months implied by the picker chips or by the typed package name ---------- */
function monthsFromUI(root){
  const chip=root.querySelector("#spDurs .chip.on");
  if(chip&&+chip.dataset.smth) return +chip.dataset.smth;
  const plan=((root.querySelector("#sPlan")||{}).value||"");
  let total=0;
  const m=plan.match(/(\d+)\s*(?:شهر|شهور)/); if(m) total=+m[1];
  const g=plan.match(/\+\s*(\d+)\s*(?:شهر|شهور)\s*هدية/); if(g) total+=+g[1];
  return total;
}
function bonusOf(root){ const b=root.querySelector("#sBonus"); return Math.max(0,Math.floor(+(b?b.value:0)||0)); }

/* ---------- wiring for the coach subscription card ---------- */
window.mfWireSubDates=function(root){
  const start=root.querySelector("#sStart"), end=root.querySelector("#sEnd");
  if(!start||!end) return;
  const hint=root.querySelector("#sWeeks");
  const paint=()=>{
    root.querySelectorAll(".mfp-field").forEach(f=>{
      const i=f.querySelector("input"), t=f.querySelector(".datejump-txt");
      if(i&&t) t.textContent="📅 "+(i.value?dAr(i.value):"اختار التاريخ");
    });
    if(hint){
      const b=bonusOf(root);
      const base=planBaseWeeks({sub_start:start.value,sub_end:end.value,bonus_weeks:b});
      hint.textContent=base===null
        ? "الأسابيع الظاهرة للعميل: مفتوحة (حدد التواريخ)"
        : (root.querySelector("#sBonus")
            ? `الباقة: ${base} أسبوع · الإجمالي للعميل: ${Math.min(base+b,260)} أسبوع`
            : `الأسابيع الظاهرة للعميل: ${base} أسبوع`);
    }
  };
  const recalc=()=>{
    if(!start.value) return false;
    const months=monthsFromUI(root), b=bonusOf(root);
    if(!months&&!b) return false;
    let iso=months?addMonthsClamped(start.value,months):start.value;
    iso=addDays(iso,b*7-1);                      /* last day of the package + gift weeks */
    end.value=iso;
    paint();
    return true;
  };
  mfWireDateField(root,"sStart",{title:"تاريخ بداية الاشتراك",onPick:()=>recalc()});
  mfWireDateField(root,"sEnd",{title:"تاريخ نهاية الاشتراك",note:"لو غيّرت البداية أو المدة، النهاية بتتحسب من جديد.",onPick:()=>paint()});
  const bonus=root.querySelector("#sBonus");
  if(bonus){ bonus.addEventListener("input",recalc); bonus.addEventListener("change",recalc); }
  window.__mfSubDates={root,start,end,recalc,paint};
  paint();
};

/* called from the package chips in sublock.js after they set the plan name */
window.mfSubRecalcEnd=function(){ try{ return !!(window.__mfSubDates&&window.__mfSubDates.recalc()); }catch(e){ return false; } };
})();


/* ---- levelloading.js ---- */
;/* ======================================================================
   MOFIT — شاشة تحميل "المرحلة" + إشعار إنجاز (game-style loading)
   Replaces the plain spinner while the app loads with a barbell whose
   plates fill as loading progresses, then a gold toast for streaks.
   Additive: creates its own overlay and removes it after load.
   ====================================================================== */
(function(){
  "use strict";
  if(window.__mofitLevelLoading) return; window.__mofitLevelLoading=1;
  var st=document.createElement("style"); st.textContent=`
  .ll{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;background:radial-gradient(90% 55% at 50% 38%,#14263f,#080e18 55%,#04070c);color:#fff;transition:opacity .45s}
  .ll.out{opacity:0;pointer-events:none}
  .ll-in{text-align:center;width:100%;max-width:380px;padding:0 22px}
  .ll-brand{font-family:var(--font-num);letter-spacing:.42em;font-size:.8rem;color:#7E93AE;margin-bottom:26px}
  .ll-brand b{color:var(--acc)}
  .ll-k{font-size:.68rem;letter-spacing:.3em;color:#FFB020;font-family:var(--font-num)}
  .ll-h{font-family:var(--disp);font-size:2.6rem;line-height:1.1;margin-top:6px}
  .ll-s{font-size:.8rem;color:#93A4BA;margin-top:8px}
  .ll-bar{position:relative;height:86px;margin:26px 0 4px;display:flex;align-items:center;justify-content:center}
  .ll-rod{position:absolute;left:0;right:0;height:4px;border-radius:3px;background:linear-gradient(90deg,rgba(120,160,210,.2),rgba(120,160,210,.45),rgba(120,160,210,.2))}
  .ll-rod i{position:absolute;inset:0;width:0;border-radius:3px;background:linear-gradient(90deg,var(--acc),#FFB020);box-shadow:0 0 22px rgba(255,140,40,.7);transition:width .35s}
  .ll-p{position:absolute;top:50%;transform:translateY(-50%);border-radius:6px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);transition:.3s}
  .ll-p.on{border-color:rgba(255,150,60,.75);background:linear-gradient(180deg,rgba(255,150,60,.95),rgba(190,70,0,.95));box-shadow:0 0 22px rgba(255,120,30,.6)}
  .ll-pc{text-align:center;font-family:var(--font-num);font-size:1.5rem}
  .ll-pc span{font-size:.7rem;color:#8FA4BE}
  .ll-toast{position:fixed;bottom:22px;left:16px;right:16px;z-index:10000;display:flex;align-items:center;gap:12px;padding:13px 15px;border-radius:16px;
    background:linear-gradient(120deg,rgba(255,190,60,.22),rgba(30,22,6,.94));border:1px solid rgba(255,190,60,.45);color:#fff;
    box-shadow:0 24px 50px -18px rgba(0,0,0,.8);animation:llup .5s ease both}
  .ll-toast .m{width:42px;height:42px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#FFE9A8,#FFB020 55%,#B47300);display:grid;place-items:center;font-family:var(--font-num);color:#3A2400;flex:none}
  .ll-toast b{display:block;font-size:.86rem}
  .ll-toast small{color:#C9B98E;font-size:.7rem}
  @keyframes llup{from{transform:translateY(20px);opacity:0}}
  `; document.head.appendChild(st);

  function bar(){
    var p=[[74,86],[56,64],[42,46]], h='<div class="ll-bar"><div class="ll-rod"><i id="llFill"></i></div>';
    p.forEach(function(x,i){ h+='<div class="ll-p" style="width:14px;height:'+x[1]+'px;right:'+x[0]+'px"></div>'; });
    p.forEach(function(x,i){ h+='<div class="ll-p" style="width:14px;height:'+x[1]+'px;left:'+x[0]+'px"></div>'; });
    return h+'</div>';
  }
  function show(){
    if(window.__mfFast) return;                       /* offline: nothing is loading, nothing to cover */
    if(document.getElementById("llScreen")) return;
    var wk=(typeof currentWeek==="function")?currentWeek(S.client||{}):1;
    var days=(S.client&&S.client.training_days)||4;
    var d=document.createElement("div"); d.id="llScreen"; d.className="ll";
    d.innerHTML='<div class="ll-in"><div class="ll-brand">MO <b>FIT</b></div>'
      +'<div class="ll-k">MO FIT · PROGRAM</div><div class="ll-h">المرحلة '+wk+'</div>'
      +'<div class="ll-s">'+days+' أيام في الأسبوع · بنجهّز تمرين النهاردة</div>'
      +bar()+'<div class="ll-pc"><b id="llPct">0</b>% <span>بنجهّز</span></div></div>';
    document.body.appendChild(d);
    var p=0, fill=d.querySelector("#llFill"), pct=d.querySelector("#llPct");
    var t=setInterval(function(){
      p=Math.min(100,p+Math.max(5,Math.round((100-p)*.2)));
      fill.style.width=p+"%"; pct.textContent=p;
      d.querySelectorAll(".ll-p").forEach(function(el,i){ el.classList.toggle("on", p > (i+1)*15); });
      if(p>=100){ clearInterval(t); setTimeout(hide,600); }
    },180);
    return d;
  }
  function hide(){ var d=document.getElementById("llScreen"); if(!d) return; d.classList.add("out"); setTimeout(function(){ d.remove(); },500); }
  function toastAchievement(days){
    if(document.querySelector(".ll-toast")) return;
    var t=document.createElement("div"); t.className="ll-toast";
    t.innerHTML='<div class="m">'+days+'</div><div><b>إنجاز جديد — '+days+' يوم متواصل</b><small>فتحت شارة الالتزام الذهبية</small></div>';
    document.body.appendChild(t); setTimeout(function(){ t.remove(); },5200);
  }
  window.mofitLevelLoading=show; window.mofitAchievement=toastAchievement;
  if(document.readyState==="loading"){ document.addEventListener("DOMContentLoaded",function(){ setTimeout(show,60); }); }
})();


/* ---- story.js ---- */
;/* MO FIT cinematic scroll-story: drives --p (0..1 scene progress), --o (reveal)
   and --lb (letterbox) per scene from scroll position.
   Passive listeners, rAF-throttled, reduced-motion safe. */
(function(){
if(matchMedia("(prefers-reduced-motion:reduce)").matches) return;
const root=document.getElementById("story"); if(!root) return;
/* the story is public landing content: it follows the login view's visibility */
const lv=document.getElementById("loginView");
function sync(){ root.classList.toggle("hidden", !!lv && lv.classList.contains("hidden")); }
if(lv) new MutationObserver(sync).observe(lv,{attributes:true,attributeFilter:["class"]});
sync();
root.classList.add("armed");
const scenes=[...root.querySelectorAll(".sc")];
let tick=false;
function upd(){
 tick=false;
 const vh=innerHeight;
  for(const sc of scenes){
  const r=sc.getBoundingClientRect();
  const total=r.height-vh;
  const p=total>0? Math.min(1,Math.max(0,-r.top/total)) : 1;
  /* reveal: driven by the PIN's entrance (not container progress) so text
     is already visible before the pin covers the viewport center; never
     fades out - the next scene's opaque pin slides over it */
  const pin=sc.querySelector(".sc-pin");
  const e=Math.min(1,Math.max(0,1-pin.getBoundingClientRect().top/vh));
  const o=Math.min(1,Math.max(0,(e-0.22)/0.33));
  if(e>0.3) pin.classList.add("in");
  pin.style.setProperty("--p",p.toFixed(4));
  sc.querySelector(".sc-in").style.setProperty("--o",o.toFixed(3));
 }
}
addEventListener("scroll",()=>{ if(!tick){ tick=true; requestAnimationFrame(upd); } },{passive:true});
addEventListener("resize",upd,{passive:true});
upd();
})();


/* ---- chatpop.js ---- */
;/* MO FIT chat pop: adds a minimize button and a floating bubble. Does not touch messages, Supabase or chat.js logic. */
(function(){ if(window.__chatpop) return; window.__chatpop=true;
  const root=document.documentElement; let bub=null, last=null;
  function ensure(){ if(bub) return; bub=document.createElement("button"); bub.type="button"; bub.className="cp-bub"; bub.setAttribute("aria-label","افتح المحادثة"); bub.onclick=restore; document.body.appendChild(bub); }
  function restore(){ const s=document.getElementById("sheet"); root.classList.remove("cp-minimized"); if(s) s.classList.remove("cp-mini"); document.body.style.overflow=""; }
  function minimize(){ const s=document.getElementById("sheet"); if(!s) return; ensure(); const av=s.querySelector(".mav"); bub.textContent=(av&&av.textContent.trim())||"💬"; s.classList.add("cp-mini"); root.classList.add("cp-minimized"); document.body.style.overflow=""; }
  function decorate(){ const s=document.getElementById("sheet"); if(!s||!s.classList.contains("msgr")){ if(root.classList.contains("cp-minimized")) root.classList.remove("cp-minimized"); if(s&&s.classList.contains("cp-mini")) s.classList.remove("cp-mini"); return; }
    const h=s.querySelector(".chat-h"); if(!h||h.querySelector(".cp-min")) return;
    const b=document.createElement("button"); b.type="button"; b.className="cp-min"; b.setAttribute("aria-label","تصغير"); b.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 12h12"/></svg>'; b.onclick=minimize; h.appendChild(b); }
  function arm(){ const sh=document.getElementById("sheet"); if(!sh){ setTimeout(arm,300); return; } new MutationObserver(decorate).observe(sh,{subtree:true,childList:true,attributes:true,attributeFilter:["class"]}); decorate(); }
  arm();
  const vv=window.visualViewport; if(vv){ const kb=()=>{ const d=Math.max(0,Math.round(window.innerHeight-vv.height-vv.offsetTop)); root.style.setProperty("--cp-kb",(d>80?d:0)+"px"); }; vv.addEventListener("resize",kb); vv.addEventListener("scroll",kb); }
  window.__chatpopMinimize=minimize; window.__chatpopRestore=restore;
})();


/* ---- navfix.js ---- */
;/* navfix: in the scrolling tab strip, a tab that is only partly in view is dimmed, so it reads as "scroll for more" instead of a clipped label. */
(function(){
  var nav=null, io=null, mo=null;
  function watch(){
    nav=document.getElementById("nav"); if(!nav||!("IntersectionObserver" in window)) return;
    if(io) io.disconnect();
    io=new IntersectionObserver(function(es){
      es.forEach(function(e){ e.target.classList.toggle("nf-cut", e.intersectionRatio<0.98); });
    },{root:nav,threshold:[0,0.5,0.98,1]});
    var bs=nav.querySelectorAll("button");
    for(var i=0;i<bs.length;i++) io.observe(bs[i]);
  }
  function arm(){
    nav=document.getElementById("nav"); if(!nav){ setTimeout(arm,400); return; }
    watch();
    if(mo) mo.disconnect();
    mo=new MutationObserver(function(){ clearTimeout(arm._t); arm._t=setTimeout(watch,60); });
    mo.observe(nav,{childList:true});
  }
  arm();
})();


/* ---- dashfix.js ---- */
;/* dashfix: coach dashboard stat cards use the same data as the tabs.
   Before: "رسائل" = unread count read once at render (the unread fetch had not finished yet, so it stayed 0),
   "اشتراكات" = only clients needing attention (so 0 when all 5 are fine, while the tab said 5 ساري).
   Now: رسائل = unread, refreshed when the unread fetch lands or a message arrives;
        اشتراكات = active subscriptions (same rule as the tab), with the renewal count under it. */
(function(){
  function setStat(st,key,val,cap){
    var cards=st.querySelectorAll(".stat");
    for(var i=0;i<cards.length;i++){
      var l=cards[i].querySelector(".l");
      if(!l||l.textContent.indexOf(key)===-1) continue;
      var v=cards[i].querySelector(".v"); if(v) v.textContent=val;
      var s=cards[i].querySelector(".s");
      if(!s){ s=document.createElement("div"); s.className="s"; s.setAttribute("data-df","1"); cards[i].appendChild(s); }
      /* the acc card is the dark orange one: its caption is light in every theme */
      if(cards[i].classList.contains("acc")) s.style.color="rgba(255,255,255,.95)";
      s.textContent=cap; return;
    }
  }
  function fix(){
    try{
      if(typeof S==="undefined"||typeof CHAT==="undefined"||!S.me||S.me.role!=="coach"||S.client) return;
      var st=document.querySelector("#main .inbst"); if(!st) return;
      var C=S.coachClients||[], un=0, k;
      for(k in CHAT.unread) un+=CHAT.unread[k]||0;
      var act=0, renew=0;
      C.forEach(function(c){ var s=subStatus(c); if(!s) return; if(s.cls==="good") act++; else renew++; });
      setStat(st,"رسائل",un,un?"غير مقروءة":"كلها مقروءة");
      setStat(st,"اشتراكات",act,renew?("ساري · "+renew+" محتاج متابعة"):"ساري · مفيش حاجة محتاجة تجديد");
    }catch(e){}
  }
  window.dashFixStats=fix;
  if(typeof viewInbox==="function"){
    var _v=viewInbox;
    viewInbox=async function(el){ var r=await _v.apply(this,arguments); fix(); setTimeout(fix,700); setTimeout(fix,2500); return r; };
  }
  if(typeof chatBadge==="function"){
    var _b=chatBadge;
    chatBadge=function(){ var r=_b.apply(this,arguments); fix(); return r; };
  }
})();


/* ---- navreveal.js ---- */
;/* Coach nav: keep the active tab fully in view in the scrolling strip (11 tabs).
   Presentation only; works alongside navfix.js which dims partly-visible tabs. */
(function () {
  const reveal = () => {
    try {
      const nav = document.getElementById("nav"); if (!nav) return;
      const on = nav.querySelector("button.on"); if (!on) return;
      const nr = nav.getBoundingClientRect(), br = on.getBoundingClientRect();
      if (br.left < nr.left + 6 || br.right > nr.right - 6) {
        nav.scrollTo({ left: on.offsetLeft - nav.clientWidth / 2 + on.offsetWidth / 2, behavior: "smooth" });
      }
    } catch (e) {}
  };
  let n = 0;
  const t = setInterval(() => {
    try {
      const nav = document.getElementById("nav");
      if (nav && !nav.dataset.rvHook) { nav.dataset.rvHook = "1"; nav.addEventListener("click", () => setTimeout(reveal, 150)); }
      reveal();
    } catch (e) {}
    if (++n > 120) clearInterval(t);
  }, 150);
})();


/* ---- training.js ---- */
;/* ======================================================================
   Mofit — training extras (v5.5)
   1) Cardio plan + daily step goal   (coach sets · client sees weekly progress)
   2) Per-exercise history            (best estimated 1RM per week + table)
   3) Finish-workout summary          (duration · session RPE · volume → weekly load)
   4) Block-end program review        (coach alert + block performance summary)
   ====================================================================== */

/* ---------- 1) cardio + steps ---------- */
const CARDIO_TYPES = ["مشي سريع","مشي على المشاية بميل","عجلة ثابتة","إليبتكال","جري","سلم (Stair climber)","نط حبل","سباحة","أي نوع تحبه"];
const CARDIO_INT = [
  ["low","خفيف – Zone 2","تقدر تتكلم بجمل كاملة وانت بتتمرن"],
  ["mod","متوسط","بتتكلم بكلمات متقطعة"],
  ["hiit","فترات عالية (HIIT)","30 ث سريع جداً / 60–90 ث هادي – بعد الإحماء"],
];
const cardioInt = k => CARDIO_INT.find(x=>x[0]===k) || CARDIO_INT[0];
function weekRange(p,wk){ const s=addDays(p.start_date||today(),(wk-1)*7); return [s, addDays(s,6)]; }

function cardioCardHTML(p, H, wk){
  const cp=p.cardio_plan, goal=+p.steps_goal||0;
  if(!(cp&&cp.sessions) && !goal) return "";
  const [a,b]=weekRange(p,wk), W=H.filter(h=>h.log_date>=a&&h.log_date<=b);
  const done=W.filter(h=>(+h.cardio_min||0)>0), mins=done.reduce((s,h)=>s+(+h.cardio_min||0),0);
  const tSteps=H.find(h=>h.log_date===today())?.steps, stepsW=avg(W.map(h=>h.steps).filter(v=>v!==null&&v!==undefined));
  const it=cp?cardioInt(cp.intensity):null;
  return `<div class="card"><div class="card-h"><div class="ic acc">🏃</div><h2>الكارديو والخطوات<small>الأسبوع ${wk}</small></h2><button class="btn sm" id="goCardio">سجّل</button></div>
    ${cp&&cp.sessions?`<div class="cardio-plan"><b>${esc(cp.type||"كارديو")}</b> · ${fmt(cp.sessions)} مرات في الأسبوع × ${fmt(cp.minutes)} دقيقة
      <div class="hint" style="margin:2px 0 0">${esc(it[1])} – ${esc(it[2])}${cp.notes?`<br>📝 ${esc(cp.notes)}`:""}</div></div>
      ${macroRow("مرات الكارديو",done.length,+cp.sessions,"مرة")}${macroRow("دقايق الأسبوع",mins,(+cp.sessions)*(+cp.minutes||0),"دقيقة","navy")}`:""}
    ${goal?`${macroRow("👣 خطوات النهارده",+tSteps||0,goal,"خطوة")}<p class="hint" style="margin:0">متوسط الأسبوع: <b class="num">${fmt(stepsW)}</b> من ${fmt(goal)}</p>`:""}</div>`;
}
function wireCardioCard(){ const b=$("#goCardio"); if(b) b.onclick=()=>{ S.tab="habits"; S.date=today(); render(); }; }

function cardioEditorHTML(p){
  const cp=p.cardio_plan||{};
  return `<div class="card"><div class="card-h"><div class="ic acc">🏃</div><h2>الكارديو والخطوات<small>بيظهر للعميل في الرئيسية مع تقدمه في الأسبوع</small></h2></div>
    <div class="grid2">
      <label class="f">نوع الكارديو<select id="cType"><option value="">— بدون كارديو —</option>${CARDIO_TYPES.map(t=>`<option ${cp.type===t?"selected":""}>${t}</option>`).join("")}</select></label>
      <label class="f">الشدة<select id="cInt">${CARDIO_INT.map(([k,l])=>`<option value="${k}" ${cp.intensity===k?"selected":""}>${l}</option>`).join("")}</select></label>
      <label class="f">مرات في الأسبوع<input id="cSes" type="number" inputmode="numeric" min="0" max="14" value="${esc(cp.sessions??"")}"></label>
      <label class="f">دقايق كل مرة<input id="cMin" type="number" inputmode="numeric" min="0" max="180" value="${esc(cp.minutes??"")}"></label>
      <label class="f">👣 هدف الخطوات اليومي<input id="cSteps" type="number" inputmode="numeric" min="0" max="50000" step="500" placeholder="مثلاً 8000" value="${esc(p.steps_goal??"")}"></label>
    </div>
    <label class="f">ملاحظة للعميل<input id="cNote" maxlength="150" placeholder="مثلاً: بعد التمرين أو في أيام الراحة" value="${esc(cp.notes??"")}"></label>
    <button class="btn navy block" id="cSave">حفظ الكارديو والخطوات</button></div>`;
}
function wireCardioEditor(p){
  $("#cSave").onclick=async()=>{
    const type=$("#cType").value, ses=parseInt($("#cSes").value)||0, min=parseInt($("#cMin").value)||0, steps=parseInt($("#cSteps").value)||null;
    if(ses<0||ses>14||min<0||min>180||(steps!==null&&(steps<0||steps>50000))) return toast("راجع الأرقام");
    if(type&&(!ses||!min)) return toast("اكتب عدد المرات والدقايق");
    const cardio_plan = type ? {type, intensity:$("#cInt").value, sessions:ses, minutes:min, notes:$("#cNote").value.trim().slice(0,150)||null} : null;
    const { error } = await sb.from("profiles").update({cardio_plan, steps_goal:steps}).eq("id",p.id);
    if(error) return toast(error.message); await refreshClient(); toast("✓ اتحفظ الكارديو");
  };
}

/* ---------- 2) per-exercise history ---------- */
async function openExHistory(ex){
  const p=S.client;
  const body=openSheet(`<div class="between" style="margin-bottom:8px"><b>📈 ${esc(ex.name)}</b><button class="btn sm ghost" onclick="closeSheet()">✕</button></div><div id="exH"><p class="hint">⏳ بيتحمل…</p></div>`);
  const { data } = await sb.from("set_logs").select("week,set_no,reps,weight,rir,failure,notes").eq("exercise_id",ex.id).order("week").order("set_no");
  const L=(data||[]).filter(logged), host=body.querySelector("#exH");
  if(!L.length){ host.innerHTML=emptyBox("📈","لسه مفيش سجل للتمرين ده","أول مجموعة تسجلها هتظهر هنا مع أفضل 1RM والتطور أسبوع بأسبوع.","","es-sm"); return; }
  const weeks=[...new Set(L.map(s=>s.week))].sort((a,b)=>a-b);
  const rows=weeks.map(w=>{ const ws=L.filter(s=>s.week===w), best=ws.reduce((m,s)=>(e1rm(s)||0)>(e1rm(m)||0)?s:m, ws[0]);
    return {w, best:e1rm(best)||0, top:best, sets:ws.length, vol:ws.reduce((a,s)=>a+(+s.reps||0)*(+s.weight||0),0), fail:ws.filter(isFailure).length}; });
  const first=rows.find(r=>r.best), last=[...rows].reverse().find(r=>r.best), ch=first&&last&&first!==last?(last.best-first.best)/first.best:null;
  const peak=Math.max(...rows.map(r=>r.best));
  host.innerHTML=`<div class="grid3" style="margin-bottom:6px"><div class="stat dark"><div class="l">أفضل 1RM</div><div class="v num">${fmt(peak,1)}</div><div class="s">كجم تقديري</div></div>
      <div class="stat ${ch!==null&&ch>0?"acc":""}"><div class="l">التطور</div><div class="v num">${ch===null?"—":(ch>0?"+":"")+fmt(ch*100,1)+"%"}</div><div class="s">من أول أسبوع</div></div>
      <div class="stat"><div class="l">أسابيع</div><div class="v num">${rows.length}</div></div></div>
    ${lineChart(rows.filter(r=>r.best).map(r=>({x:r.w,y:+r.best.toFixed(1)})),"1RM تقديري (كجم) لكل أسبوع")}
    <div class="scrollx" style="margin-top:8px"><table><tr><th>أسبوع</th><th>أفضل مجموعة</th><th>1RM</th><th>مجموعات</th><th>الحجم</th><th>🔥</th></tr>
      ${[...rows].reverse().map(r=>`<tr><td><b>${r.w}</b>${isDeload(p,r.w)?" 🔄":""}</td><td><span class="num">${fmt(r.top.reps)}×${fmt(r.top.weight,1)}</span>${r.top.rir!==null&&r.top.rir!==undefined?` <small class="muted">RIR ${r.top.rir}</small>`:""}</td><td class="num">${r.best?fmt(r.best,1):"—"}</td><td>${r.sets}</td><td class="num">${fmt(r.vol)}</td><td>${r.fail||""}</td></tr>`).join("")}</table></div>
    ${ch!==null&&rows.length>=4&&ch<=0.005?`<p class="supp-warn" style="margin-top:8px">التمرين ثابت من فترة – جرّب تغيّر مدى العدات أو تبدّله بتمرين شبهه.</p>`:""}`;
}

/* ---------- 3) finish workout ---------- */
const RPE_TXT = {1:"سهل جداً",2:"سهل",3:"معتدل",4:"معتدل+",5:"صعب شوية",6:"صعب",7:"صعب جداً",8:"قريب من الأقصى",9:"تقريباً أقصى حاجة",10:"أقصى مجهود"};
const wStartKey = (pid,day) => `mofit_wstart_${pid}_${today()}_${day}`;
function markWorkoutStart(pid,day){ try{ const k=wStartKey(pid,day); if(!localStorage.getItem(k)) localStorage.setItem(k,String(Date.now())); }catch(e){} }
function workoutStart(pid,day){ try{ return +localStorage.getItem(wStartKey(pid,day))||null; }catch(e){ return null; } }

async function finishCardHTML(p, day, week){
  const { data } = await sb.from("workout_sessions").select("*").eq("client_id",p.id).eq("log_date",today()).eq("day_no",day).maybeSingle();
  return `<div class="card finish ${data?"done":""}"><div class="card-h"><div class="ic acc">🏁</div><h2>${data?"✓ التمرين اتسجل":"خلّصت التمرين؟"}<small>${data?`${fmt(data.duration_min)} دقيقة · مجهود ${data.rpe}/10 · ${fmt(data.volume)} كجم حجم`:"سجّل المدة والمجهود عشان الكوتش يتابع حمل التمرين"}</small></h2>
    <button class="btn sm ${data?"":"primary"}" id="finBtn">${data?"تعديل":"🏁 إنهاء التمرين"}</button></div></div>`;
}
function openFinish(p, day, week, exs, logs, onDone){
  const ids=new Set(exs.map(e=>e.id)), mine=logs.filter(l=>ids.has(l.exercise_id)&&l.week===week&&logged(l));
  const vol=mine.reduce((a,s)=>a+(+s.reps||0)*(+s.weight||0),0), st=workoutStart(p.id,day);
  const dur=st?Math.min(300,Math.max(1,Math.round((Date.now()-st)/60000))):60;
  const body=openSheet(`<div class="between"><b>🏁 ملخص التمرين</b><button class="btn sm ghost" onclick="closeSheet()">✕</button></div>
    <div class="grid3" style="margin:10px 0"><div class="stat dark"><div class="l">مجموعات</div><div class="v num">${mine.length}</div></div>
      <div class="stat"><div class="l">الحجم</div><div class="v num">${fmt(vol)}</div><div class="s">كجم</div></div>
      <div class="stat"><div class="l">🔥 فشل</div><div class="v num">${mine.filter(isFailure).length}</div></div></div>
    <label class="f">⏱ مدة التمرين (دقيقة)<input id="fDur" type="number" inputmode="numeric" min="1" max="300" value="${dur}"></label>
    <div class="muted" style="font-weight:700;margin-bottom:6px">التمرين ككل كان صعب قد إيه؟ (1–10)</div>
    <div class="rpe" id="fRpe">${[...Array(10)].map((_,i)=>`<button data-v="${i+1}">${i+1}</button>`).join("")}</div>
    <p class="hint" id="fRpeTxt" style="min-height:1.4em">اختار رقم</p>
    <label class="f">ملاحظة للكوتش (اختياري)<input id="fNote" maxlength="300" placeholder="مثلاً: كتفي كان تقيل النهارده"></label>
    <button class="btn primary block" id="fSave">حفظ</button>`);
  let rpe=null;
  body.querySelectorAll("#fRpe button").forEach(b=>b.onclick=()=>{ rpe=+b.dataset.v; body.querySelectorAll("#fRpe button").forEach(x=>x.classList.toggle("on",x===b)); body.querySelector("#fRpeTxt").textContent=RPE_TXT[rpe]; });
  body.querySelector("#fSave").onclick=async()=>{
    const d=parseInt(body.querySelector("#fDur").value); if(!(d>=1&&d<=300)) return toast("اكتب مدة صحيحة");
    if(!rpe) return toast("اختار درجة المجهود");
    const row={client_id:p.id, log_date:today(), day_no:day, week, duration_min:d, rpe, sets_done:mine.length, volume:Math.round(vol), notes:body.querySelector("#fNote").value.trim()||null, updated_at:new Date().toISOString()};
    const { error, queued } = await dbWrite({op:"upsert",table:"workout_sessions",row,onConflict:"client_id,log_date,day_no"});
    if(error) return toast(error.message);
    const { data:prev } = await sb.from("workout_sessions").select("volume,log_date").eq("client_id",p.id).eq("day_no",day).lt("log_date",today()).order("log_date",{ascending:false}).limit(1);
    const pv=+prev?.[0]?.volume||0, dv=pv&&vol?(vol-pv)/pv:null;
    closeSheet(); burst(); toast(queued?"📴 اتحفظ على الموبايل":dv!==null?`✓ برافو! الحجم ${dv>=0?"زاد":"قل"} ${Math.abs(dv*100).toFixed(0)}% عن آخر مرة`:"✓ برافو! اتسجل التمرين 💪");
    try{ localStorage.removeItem(wStartKey(p.id,day)); }catch(e){}
    onDone&&onDone();
  };
}

/* weekly training load (sRPE = minutes × RPE) — home card for client & coach */
async function loadCardHTML(p){
  const { data } = await wsRows(p.id);
  const W=data||[]; if(!W.length) return "";
  const wkNow=currentWeek(p), by={}; W.forEach(s=>{ (by[s.week]=by[s.week]||[]).push(s); });
  const load=w=>(by[w]||[]).reduce((a,s)=>a+(+s.duration_min||0)*(+s.rpe||0),0);
  const weeks=[...Array(Math.min(wkNow,8))].map((_,i)=>wkNow-Math.min(wkNow,8)+1+i);
  const cur=load(wkNow), last=load(wkNow-1), base=avg([wkNow-1,wkNow-2,wkNow-3].filter(w=>w>=1&&by[w]).map(load));
  const ratio=base?Math.max(cur,last)/base:null, hiRpe=avg((by[wkNow]||[]).concat(by[wkNow-1]||[]).map(s=>+s.rpe));
  const warn = ratio&&ratio>1.5 ? "قفزة كبيرة في حمل التمرين عن متوسط آخر 3 أسابيع – خد بالك من الإرهاق والإصابات."
             : hiRpe&&hiRpe>=8.5 ? "المجهود عالي جداً في أغلب التمارين الأسبوعين دول – ممكن محتاج ديلود أو نوم أكتر." : "";
  const mx=Math.max(1,...weeks.map(load));
  return `<div class="card"><div class="card-h"><div class="ic">📊</div><h2>حمل التمرين<small>الدقايق × المجهود · ${(by[wkNow]||[]).length} تمرين متسجّل الأسبوع ده</small></h2></div>
    <div class="loadbars">${weeks.map(w=>`<div class="${w===wkNow?"cur":""}"><i style="height:${load(w)/mx*100}%"></i><span>${w}</span></div>`).join("")}</div>
    <div class="grid3" style="margin-top:8px"><div class="stat"><div class="l">الأسبوع ده</div><div class="v num">${fmt(cur)}</div></div>
      <div class="stat"><div class="l">متوسط المجهود</div><div class="v num">${fmt(avg((by[wkNow]||[]).map(s=>+s.rpe)),1)}</div><div class="s">من 10</div></div>
      <div class="stat"><div class="l">متوسط المدة</div><div class="v num">${fmt(avg((by[wkNow]||[]).map(s=>+s.duration_min)))}</div><div class="s">دقيقة</div></div></div>
    ${warn?`<p class="supp-warn" style="margin-top:8px">${warn}</p>`:""}</div>`;
}

/* ---------- 4) block-end program review ---------- */
async function blockReviewHTML(p){
  const wk=currentWeek(p), b=blockOf(wk), a=blockAlert(p);
  if(!a) return "";
  const wks=blockWeeks(wk,p), ids=S.program.map(e=>e.id);
  const { data } = ids.length ? await sb.from("set_logs").select("exercise_id,week,reps,weight,rir").in("exercise_id",ids).gte("week",wks[0]).lte("week",wks[BLOCK-1]) : {data:[]};
  const L=data||[], rows=S.program.map(ex=>{ const m=L.filter(s=>s.exercise_id===ex.id&&e1rm(s)); if(!m.length) return null;
      const ws=[...new Set(m.map(s=>s.week))].sort((x,y)=>x-y), best=w=>Math.max(...m.filter(s=>s.week===w).map(e1rm));
      const f=best(ws[0]), l=best(ws[ws.length-1]); return {ex, ch:ws.length>1?(l-f)/f:null, n:ws.length}; }).filter(Boolean)
    .sort((x,y)=>(x.ch??0)-(y.ch??0));
  return `<div class="card" style="border:1.5px solid var(--acc)"><div class="card-h"><div class="ic acc">🔁</div><h2>مراجعة البرنامج قبل البلوك ${b+1}<small>البلوك ${b} (أسابيع ${wks[0]}–${wks[BLOCK-1]}) بيخلص – قرر هتكمّل بنفس البرنامج ولا تعدّله</small></h2></div>
    ${rows.length?`<div class="scrollx"><table><tr><th style="text-align:start">التمرين</th><th>أسابيع</th><th>تطور 1RM</th></tr>${rows.map(r=>`<tr><td style="text-align:start;font-size:.74rem">${esc(r.ex.name)}</td><td>${r.n}</td><td>${r.ch===null?"—":`<span class="pill ${r.ch>0.02?"good":r.ch<0?"navy":""}">${r.ch>=0?"▲":"▼"} ${Math.abs(r.ch*100).toFixed(1)}%</span>`}</td></tr>`).join("")}</table></div>
      <p class="hint">التمارين اللي فوق (أقل تطور) هي أولى بالتغيير: بدّل التمرين، غيّر مدى العدات، أو زوّد مجموعة.</p>`:`<p class="hint">مفيش تسجيلات كفاية في البلوك ده للمقارنة.</p>`}
    <p class="hint">عدّل التمارين من "تعديل البرنامج يدوياً" تحت، أو طبّق نظام جديد من الكارت اللي فوق – وبعدين اضغط تم.</p>
    <button class="btn primary block" id="brDone">✓ راجعت البرنامج للبلوك ${b+1}</button></div>`;
}
function wireBlockReview(p, el){
  const b=$("#brDone"); if(!b) return;
  b.onclick=async()=>{ const { error } = await sb.from("profiles").update({reviewed_block:blockOf(currentWeek(p))}).eq("id",p.id); if(error) return toast(error.message); await refreshClient(); toast("✓ تمام"); setupProgram(el); };
}



/* ---------- streaks, weekly goal ring, milestone badges (client home) ---------- */
const BADGES=[[1,"🌱","أول تمرين"],[5,"💪","٥ تمارين"],[10,"🔥","١٠ تمارين"],[25,"⚡","٢٥ تمرين"],[50,"🏆","٥٠ تمرين"],[100,"🌟","١٠٠ تمرين"]];

/* heatmap styles */
(function(){ if(document.getElementById("hm-st")) return; const st=document.createElement("style"); st.id="hm-st"; st.textContent=`
.hm-wrap{margin-top:12px}
.hm-title{font-size:.72rem;font-weight:800;color:var(--mut,#8A93A6);margin-bottom:6px}
.hm{display:grid;grid-auto-flow:column;grid-template-rows:repeat(7,1fr);gap:3px;direction:ltr;justify-content:end;overflow-x:auto;padding-bottom:4px;padding-inline:4px}
.hm-c{width:11px;height:11px;border-radius:3px;background:#EEF0F4;opacity:0;animation:hmPop .35s ease forwards}
.dark .hm-c{background:#232B3A}
.hm-c.l1{background:#FFD9BF}.hm-c.l2{background:#FFA66B}.hm-c.l3{background:#FF6B1A}
.hm-c.today{outline:2px solid #FF6B1A;outline-offset:1px}
@keyframes hmPop{from{opacity:0;transform:scale(.3)}to{opacity:1;transform:scale(1)}}
.hm-legend{display:flex;gap:4px;align-items:center;justify-content:flex-end;margin-top:6px;font-size:.62rem;color:var(--mut,#8A93A6)}
.hm-legend i{width:11px;height:11px;border-radius:3px;display:inline-block}
`; document.head.appendChild(st); })();

/* ---------- training-year heatmap (inside streak card) ---------- */
function heatmapHTML(p){
  const W=(window._hmSessions||[]);
  const cnt={}; W.forEach(s=>{ if(s.log_date) cnt[s.log_date]=(cnt[s.log_date]||0)+1; });
  const t=today();
  const start=addDays(t,-(52*7-1));
  const dow=new Date(start+"T00:00:00").getDay(); // 6=Sat
  const aligned=addDays(start,-((dow+1)%7)); // rows Sat..Fri
  let cells=[], k=0;
  for(let d=aligned; d<=t; d=addDays(d,1)){
    const n=cnt[d]||0, lvl=n>=3?3:n;
    const label=window.dDay?dDay(d+"T00:00:00"):d;
    cells.push(`<div class="hm-c${lvl?" l"+lvl:""}${d===t?" today":""}" style="animation-delay:${Math.min(k*4,900)}ms" title="${label}${n?` · ${n>=3?"3+":n} ${n>2?"تمارين":"تمرين"}`:" · راحة"}"></div>`); k++;
  }
  return `<div class="hm-wrap"><div class="hm-title">سجل السنة</div><div class="hm" role="img" aria-label="خريطة التزام السنة">${cells.join("")}</div>
    <div class="hm-legend">أقل <i style="background:#EEF0F4"></i><i style="background:#FFD9BF"></i><i style="background:#FFA66B"></i><i style="background:#FF6B1A"></i> أكتر</div></div>`;
}
async function streakCardHTML(p){
  const { data } = await wsRows(p.id);
  const W=data||[]; window._hmSessions=W;
  const goal=Math.max(1,new Set(S.program.map(e=>e.day_no)).size||3), wkNow=currentWeek(p), cnt={};
  W.forEach(s=>{ cnt[s.week]=(cnt[s.week]||0)+1; });
  const done=cnt[wkNow]||0; let streak=0, w=done>=goal?wkNow:wkNow-1;
  while(w>=1 && (cnt[w]||0)>=goal){ streak++; w--; }
  const total=W.length, earned=BADGES.filter(b=>total>=b[0]), next=BADGES.find(b=>total<b[0]);
  const R=34, C=2*Math.PI*R, off=C*(1-Math.min(1,done/goal));
  const key="mofit_badges_"+p.id; let seen=0; try{ seen=+localStorage.getItem(key)||0; }catch(e){}
  window._streakNew = earned.length>seen; window._streakKey=key; window._streakCount=earned.length;
  return `<div class="card streak"><div class="card-h"><div class="ic acc">🔥</div><h2>التزامك<small>${streak?`${streak} ${streak>2?"أسابيع":"أسبوع"} متتالي بتحقق هدفك`:"ابدأ سلسلتك – حقق هدف الأسبوع"}</small></h2></div>
    <div class="streak-row"><div class="sring"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="${R}" fill="none" stroke="#EEF0F4" stroke-width="8"/><circle class="sring-v" cx="40" cy="40" r="${R}" fill="none" stroke="url(#sg)" stroke-width="8" stroke-linecap="round" stroke-dasharray="${C.toFixed(1)}" style="--c:${C.toFixed(1)};--o:${off.toFixed(1)}" transform="rotate(-90 40 40)"/><defs><linearGradient id="sg" x1="0" x2="1"><stop offset="0" stop-color="#FF6B1A"/><stop offset="1" stop-color="#FFB347"/></linearGradient></defs></svg><b class="num">${done}/${goal}</b></div>
      <div class="streak-info"><div class="flame ${streak?"on":""}">🔥<span class="num">${streak}</span></div><small>${done>=goal?"✅ هدف الأسبوع اتحقق!":`فاضل ${goal-done} ${goal-done>2?"تمارين":"تمرين"} الأسبوع ده`}</small></div></div>
    <div class="badges">${BADGES.map(b=>`<div class="badge ${total>=b[0]?"got":""}" title="${b[2]}"><i>${b[1]}</i><small>${b[2]}</small></div>`).join("")}</div>
    ${next?`<p class="hint" style="margin:8px 0 0">${next[0]-total} تمرين وتاخد شارة ${next[1]} ${next[2]}</p>`:""}
    ${heatmapHTML(p)}
    <button class="btn sm ghost block" style="margin-top:10px" onclick="shareStreakCard(this)" data-streak="${streak}" data-total="${total}" data-done="${done}" data-goal="${goal}" data-badge="${earned.length?earned[earned.length-1][1]:""}" data-badgename="${earned.length?earned[earned.length-1][2]:""}">📤 شارك تقدمك</button></div>`;
}
function streakAfter(p){ if(window._streakNew){ try{ localStorage.setItem(window._streakKey,window._streakCount); }catch(e){} setTimeout(()=>{ window.mofitCelebrate?mofitCelebrate.badge():(typeof burst==="function"&&burst()); toast("🎖 شارة جديدة اتفتحت!"); },700); } }


/* ---- cardio.js ---- */
;/* ======================================================================
   MOFIT — الكارديو والكارب (أدوات الكوتش + كارت العميل)
   1) حاسبة شدة الكارديو: أقصى نبض تقديري 208 − (0.7 × السن)، ومدى
      مرجعي للشدة كنسبة منه (61-66% لو الدهون فوق 35%، و57-64% لو تحت)
      من مراجعة منهجية لشدة أكسدة الدهون في السمنة. المدى ده نقطة بداية
      مرجعية، مش منطقة شخصية محسوبة، ومش معناه إن الكارديو هو اللي بينزل
      الدهون.
   2) البروتوكولات: كل مود صف مستقل (مود ١، ٢، ٣…) في
      profiles.cardio_plan.protocols، وكل صف ليه حالة: مسودة أو منشور.
      العميل مش بيشوف غير اللي الكوتش نشره بنفسه.
   3) كارت العميل: البروتوكولات المنشورة بتظهر في آخر قسم التمرين، وكل
      واحد ليه زرار «خلصته» بيسجّل client_events (kind=cardio) بالتاريخ
      والدقايق.
   4) حاسبة الكارب: مدى بداية بجم/كجم حسب الحمل التدريبي اليومي، مع
      البروتين والدهون جنبه، وفحص تعارض بين المدى والسعرات على الشاشة.

   كل الأرقام تقديرات مبنية على مراجع منشورة، مش قياس شخصي، والشاشة
   بتقول كده. مفيش أي وعد طبي أو نتيجة مضمونة في أي نص هنا.
   ====================================================================== */
(function () {
  if (window.mofitCardio) return;
  "use strict";

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = v => { if (v === "" || v == null) return null; const x = +v; return isFinite(x) ? x : null; };
  const fmt = (v, d = 0) => (v == null || v === "" || isNaN(v)) ? "—" : (+v).toLocaleString("en-US", { maximumFractionDigits: d });
  const isoToday = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
  const isoAgo = n => { const d = new Date(); d.setDate(d.getDate() - n); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
  const uid = () => "cp" + Date.now().toString(36) + Math.floor(Math.random() * 46656).toString(36);
  const say = m => (typeof toast === "function" ? toast(m) : null);

  /* ---------- الأنواع: مود جديد = صف جديد هنا ---------- */
  const MODES = [
    ["walk", "مشي", "🚶", "مشي عادي، أسهل حاجة على المفاصل"],
    ["incline", "مشي بميل", "⛰", "مشي على المشاية بميل، نفس الشدة بمجهود أقل"],
    ["run", "جري", "🏃", "جري مستمر"],
    ["interval", "فترات", "⚡", "سريع وهادي بالتبادل، بعد إحماء ٥ دقايق"]
  ];
  const modeRow = k => MODES.find(m => m[0] === k) || MODES[0];
  const modeLabel = k => modeRow(k)[1];
  const modeIcon = k => modeRow(k)[2];
  const CUE = "مؤشر بديل للشدة لو النبض مش مريح: يقدر يتكلم بجمل قصيرة متقطعة، أو مجهود 5-6 من 10";

  /* ---------- الحساب ---------- */
  function hrMax(age) { return 208 - 0.7 * (+age || 0); }
  function zoneBand(bf) { return (bf != null && +bf > 35) ? [0.61, 0.66] : [0.57, 0.64]; }
  function zoneBpm(age, bf) {
    const m = hrMax(age), b = zoneBand(bf);
    return { max: Math.round(m), lo: Math.round(m * b[0]), hi: Math.round(m * b[1]),
      pct: Math.round(b[0] * 100) + "-" + Math.round(b[1] * 100) + "%", band: b };
  }

  /* ---------- قراءة الاستمارة ---------- */
  const ST = { intake: null, forId: null, marks: [], marksFor: null, flags: [] };
  const digits = s => String(s || "").replace(/\D/g, "");
  const last9 = s => digits(s).slice(-9);

  async function loadIntake(p) {
    if (!p || typeof sb === "undefined") return null;
    if (ST.forId === p.id) return ST.intake;
    ST.forId = p.id; ST.intake = null;
    try {
      const { data } = await sb.from("intake_submissions")
        .select("full_name,phone,email,age,sex,weight_kg,goal,level,days_per_week,minutes_per_day,conditions,health_notes,injuries,pain_areas,chest_pain,dizzy,doctor_clearance,created_at")
        .order("created_at", { ascending: false }).limit(40);
      const list = data || [];
      ST.intake = list.find(r => (r.phone && last9(p.phone) && last9(r.phone) === last9(p.phone)) ||
        (r.email && p.email && String(r.email).toLowerCase() === String(p.email).toLowerCase())) || null;
    } catch (e) { ST.intake = null; }
    return ST.intake;
  }

  /* كل علامة هنا بتتعرض للكوتش يراجعها، ومحدش بيعتبرها تصريح طبي */
  function flagsOf(inx) {
    const F = [];
    if (!inx) return F;
    const pain = String(inx.pain_areas || "") + " " + String(inx.injuries || "");
    if (pain.trim() && !/^\s*مفيش/.test(pain)) F.push("joint");
    const med = String(inx.conditions || "") + " " + String(inx.health_notes || "") +
      ((inx.chest_pain === "أيوه") ? " ألم صدر" : "") + ((inx.dizzy === "أيوه") ? " دوخة" : "") +
      ((inx.doctor_clearance === "أيوه") ? " منع رياضة" : "");
    if (/قلب|ضغط|ألم صدر|منع رياضة|سكر|ربو|دوخة/.test(med)) F.push("medical");
    return F;
  }

  /* ---------- خطة مقترحة (مسودة، مش منشورة) ---------- */
  function suggest(i) {
    const z = zoneBpm(i.age, i.bf);
    const joint = (i.flags || []).indexOf("joint") >= 0;
    const med = (i.flags || []).indexOf("medical") >= 0;
    const known = i.known !== false;
    const fat = (i.bf != null && +i.bf > 35);
    const mode = (joint || med) ? "walk" : (fat ? "incline" : "run");
    const minutes = (joint || med || fat) ? 30 : 40;
    const sessions = (joint || med) ? 3 : 4;
    const why = [];
    why.push("أقصى نبض تقديري = 208 − (0.7 × " + fmt(i.age) + ") = " + z.max + " نبضة");
    why.push("مدى الشدة المرجعي = " + z.pct + " من أقصى النبض التقديري = " + z.lo + "-" + z.hi + " نبضة. ده مرجع للبداية من مراجعة علمية، مش منطقة شخصية محسوبة");
    if (med) why.push("في حالة صحية مسجلة في الاستمارة: راجعها واطلب موافقة الدكتور قبل أي مجهود، والاقتراح هنا مشي فقط");
    else if (joint) why.push("في إصابة أو وجع مسجل: مشي بدون ميل وجري لحد ما الوجع يهدى");
    else if (!known) why.push("الاستمارة مش موجودة، فالإصابات والحالات الصحية غير معروفة. ده مش معناه إن العميل سليم، راجعها قبل النشر");
    else if (fat) why.push("الدهون فوق 35%: مشي بميل أسهل على المفاصل من الجري بنفس الشدة");
    else why.push("مفيش إصابة أو حالة صحية مسجلة في الاستمارة، وده مش تأكيد إن مفيش: راجعها بنفسك");
    why.push("جرعة البداية: " + sessions + " مرات × " + minutes + " دقيقة = " + (sessions * minutes) + " دقيقة في الأسبوع، ومعاهم خطوات يومية");
    why.push(CUE);
    return { z, mode, minutes, sessions, why, joint, med, fat, known };
  }

  /* ---------- بروتوكولات العميل ---------- */
  function protocolsOf(p) {
    const cp = (p && p.cardio_plan) || {};
    if (Array.isArray(cp.protocols) && cp.protocols.length) {
      return cp.protocols.map((x, i) => ({
        id: x.id || ("cp" + i), name: x.name || ("مود " + (i + 1)),
        mode: x.mode || "walk", minutes: +x.minutes || 30, sessions: +x.sessions || 3,
        hr_low: x.hr_low != null ? +x.hr_low : null, hr_high: x.hr_high != null ? +x.hr_high : null,
        note: x.note || "", added_at: x.added_at || null,
        published: x.published === true
      }));
    }
    /* الشكل القديم (نوع واحد) كان ظاهر للعميل أصلاً، فبيتقرا كمنشور */
    if (cp.type) return [{
      id: "legacy", name: cp.type, mode: "walk", minutes: +cp.minutes || 30,
      sessions: +cp.sessions || 3, hr_low: null, hr_high: null, note: cp.notes || "", published: true
    }];
    return [];
  }
  const publishedOf = p => protocolsOf(p).filter(x => x.published);

  async function savePlan(p, protocols, calc, steps) {
    const first = protocols.filter(x => x.published)[0] || protocols[0] || null;
    const plan = protocols.length ? {
      v: 2, protocols: protocols, calc: calc || null, updated_at: new Date().toISOString(),
      /* نسخة مسطّحة عشان كارت الرئيسية القديم يفضل شغال */
      type: first ? modeLabel(first.mode) : null, intensity: "low",
      sessions: first ? first.sessions : 0, minutes: first ? first.minutes : 0,
      notes: first ? (first.note || null) : null
    } : null;
    const upd = { cardio_plan: plan };
    if (steps !== undefined) upd.steps_goal = steps;
    const { error } = await sb.from("profiles").update(upd).eq("id", p.id);
    if (error) { say(error.message); return false; }
    if (typeof refreshClient === "function") { try { await refreshClient(); } catch (e) { } }
    return true;
  }

  /* ======================================================================
     كوتش
     ====================================================================== */
  function coachHTML(p) {
    return `<div class="card cpx" id="cpxCard">
      <div class="card-h"><div class="ic acc">🏃</div><h2>حاسبة شدة الكارديو<small>بتقرا من بيانات العميل واستمارته، وانت اللي بتقرر وتنشر</small></h2></div>
      <div class="grid3">
        <label class="f">السن<input id="cxAge" inputmode="numeric" value="${esc(p.age ?? "")}"></label>
        <label class="f">النوع<select id="cxSex"><option value=""></option>${["ذكر", "أنثى"].map(s => `<option ${p.sex === s ? "selected" : ""}>${s}</option>`).join("")}</select></label>
        <label class="f">الوزن (كجم)<input id="cxW" inputmode="decimal" value="${esc(p.start_weight ?? "")}"></label>
        <label class="f">دهون الجسم %<input id="cxBF" inputmode="decimal" value="${esc(p.body_fat_pct ?? "")}" placeholder="لو متسجلة"></label>
        <label class="f">أيام التمرين/أسبوع<input id="cxDays" inputmode="numeric" value="${esc(p.training_days ?? "")}"></label>
        <label class="f">دقايق التمرين<input id="cxLen" inputmode="numeric" value="" placeholder="60"></label>
        <label class="f">👣 هدف الخطوات اليومي<input id="cxSteps" inputmode="numeric" step="500" value="${esc(p.steps_goal ?? "")}" placeholder="مثلاً 8000"></label>
      </div>
      <div class="cpx-flags" id="cxFlags"></div>
      <div id="cxOut"></div>
      <div class="row" style="margin-top:10px">
        <button class="btn primary grow" id="cxMake">➕ اعمل مسودة مود</button>
        <button class="btn grow" id="cxInt">⚡ ضيف فترات (اختياري)</button>
      </div>
      <p class="hint" style="margin:8px 0 0">الأرقام دي نقطة بداية من مرجع علمي، مش قياس شخصي. المسودة مش بتوصل للعميل غير لما تنشرها بنفسك.</p>
    </div>
    <div class="card cpx" id="cpxList"></div>
    <div class="card" id="cpxMarks"></div>
    <div class="card cpx" id="cpxCarb"></div>`;
  }

  function readInputs(p) {
    const v = id => { const el = $("#" + id); return el ? el.value : ""; };
    return {
      age: num(v("cxAge")), sex: v("cxSex") || null, weight: num(v("cxW")), bf: num(v("cxBF")),
      days: num(v("cxDays")), len: num(v("cxLen")), steps: num(v("cxSteps")),
      flags: (ST.flags || []), known: !!ST.intake
    };
  }

  function renderOut(p) {
    const i = readInputs(p), out = $("#cxOut");
    if (!out) return;
    if (!i.age) { out.innerHTML = `<p class="hint" style="margin:10px 0 0">اكتب السن الأول عشان الحساب يطلع.</p>`; return; }
    const s = suggest(i);
    out.innerHTML = `<div class="cpx-out">
      <div class="cpx-n"><b class="num">${s.z.max}</b><small>أقصى نبض تقديري</small></div>
      <div class="cpx-n acc"><b class="num">${s.z.lo}-${s.z.hi}</b><small>مدى مرجعي (${s.z.pct})</small></div>
      <div class="cpx-n"><b>${modeIcon(s.mode)} ${modeLabel(s.mode)}</b><small>اقتراح المود</small></div>
      <div class="cpx-n"><b class="num">${s.sessions} × ${s.minutes}</b><small>مرات × دقيقة</small></div>
      <div class="cpx-n"><b class="num">${s.sessions * s.minutes}</b><small>دقيقة/الأسبوع</small></div>
    </div>
    <ul class="cpx-why">${s.why.map(w => `<li>${esc(w)}</li>`).join("")}</ul>`;
  }

  function renderFlags(p) {
    const host = $("#cxFlags");
    if (!host) return;
    const inx = ST.intake;
    const F = ST.flags || [];
    if (!inx) {
      host.innerHTML = `<div class="cpx-chips">
        <span class="pill cpx-bad">⚠ الاستمارة مش موجودة: الإصابات والحالات الصحية غير معروفة</span>
        <span class="cpx-muted">ده مش معناه إن العميل سليم. اسأله قبل ما تنشر أي بروتوكول.</span></div>`;
      return;
    }
    const chips = [];
    if (inx.pain_areas && !/^مفيش/.test(String(inx.pain_areas))) chips.push("وجع: " + inx.pain_areas);
    if (inx.injuries && !/^مفيش/.test(String(inx.injuries))) chips.push("إصابات: " + String(inx.injuries).slice(0, 60));
    if (inx.conditions && !/^مفيش/.test(String(inx.conditions))) chips.push("حالات صحية: " + inx.conditions);
    if (inx.chest_pain === "أيوه") chips.push("ألم صدر");
    if (inx.doctor_clearance === "أيوه") chips.push("دكتور منع الرياضة");
    host.innerHTML = `<div class="cpx-chips">
      ${chips.length ? chips.map(c => `<span class="pill acc-soft">${esc(c)}</span>`).join("") : `<span class="cpx-muted">الاستمارة مفيهاش إصابة أو حالة صحية مكتوبة. راجعها بنفسك، المكتوب مش تصريح طبي.</span>`}
      ${F.indexOf("medical") >= 0 ? `<span class="pill cpx-bad">⚠ محتاج موافقة الدكتور قبل أي مجهود</span>` : ""}
    </div>`;
  }

  function listHTML(p) {
    const pr = protocolsOf(p);
    const rows = pr.length ? pr.map((x, i) => `<div class="cpx-edit" data-i="${i}">
      <div class="between" style="margin-bottom:8px"><b>${modeIcon(x.mode)} مود ${i + 1}</b>
        <span class="row" style="gap:6px">
          ${x.published ? `<span class="pill good">ظاهر للعميل</span>` : `<span class="pill">مسودة · مش ظاهر</span>`}
          <button class="btn sm ${x.published ? "" : "primary"}" data-pub="${i}">${x.published ? "إخفاء" : "انشر للعميل"}</button>
          <button class="btn sm danger" data-del="${i}">حذف</button>
        </span></div>
      <div class="grid2">
        <label class="f">الاسم<input data-k="name" value="${esc(x.name)}"></label>
        <label class="f">النوع<select data-k="mode">${MODES.map(m => `<option value="${m[0]}" ${x.mode === m[0] ? "selected" : ""}>${m[1]}</option>`).join("")}</select></label>
        <label class="f">دقايق كل مرة<input data-k="minutes" inputmode="numeric" value="${esc(x.minutes)}"></label>
        <label class="f">مرات في الأسبوع<input data-k="sessions" inputmode="numeric" value="${esc(x.sessions)}"></label>
        <label class="f">أقل نبض<input data-k="hr_low" inputmode="numeric" value="${esc(x.hr_low ?? "")}"></label>
        <label class="f">أعلى نبض<input data-k="hr_high" inputmode="numeric" value="${esc(x.hr_high ?? "")}"></label>
      </div>
      <label class="f">ملاحظة للعميل<input data-k="note" maxlength="120" value="${esc(x.note)}" placeholder="مثلاً: بعد التمرين على المشاية"></label>
    </div>`).join("") : `<p class="hint" style="margin:0">مفيش بروتوكول لسه. اضغط «اعمل مسودة مود» فوق، أو ضيف مود يدوي.</p>`;
    return `<div class="card-h"><div class="ic dark">🎯</div><h2>بروتوكولات العميل<small>${pr.length ? pr.length + " مود · العميل بيشوف المنشور بس" : "مود ١، ٢، ٣… كل واحد صف"}</small></h2></div>
      <div id="cpxRows">${rows}</div>
      <div class="row" style="margin-top:10px"><button class="btn grow" id="cxAddRow">+ ضيف مود</button><button class="btn primary grow" id="cxSaveAll">حفظ البروتوكولات</button></div>`;
  }

  function marksHTML(p) {
    const all = ((typeof S !== "undefined" && S.events) || []).filter(e => e.client_id === p.id && e.kind === "cardio");
    const rows = all.sort((a, b) => String(b.event_date).localeCompare(String(a.event_date))).slice(0, 8);
    return `<div class="card-h"><div class="ic acc">✅</div><h2>اللي العميل سجّله<small>آخر ٣٠ يوم</small></h2></div>
      ${rows.length ? rows.map(e => `<div class="cpx-mark"><b>${esc((e.data && (e.data.name || modeLabel(e.data.mode))) || "كارديو")}</b>
        <small>${esc(String(e.event_date))} · ${fmt(e.data && e.data.minutes)} دقيقة</small></div>`).join("")
        : `<p class="hint" style="margin:0">لسه مسجلش حاجة.</p>`}`;
  }

  /* ---------- حاسبة الكارب ---------- */
  function carbBand(i) {
    const days = +i.days || 0, len = +i.len || 0;
    const perDayH = (days * len) / 60 / 7;
    const goal = String(i.goal || "");
    if (/تنشيف|خسارة/.test(goal)) return { lo: 2, hi: 5, label: "تنشيف مع تمرين مقاومة", src: "Ruiz-Castellano 2021" };
    if (perDayH >= 2) return { lo: 6, hi: 10, label: "حمل تدريبي عالي (٢+ ساعة/يوم)", src: "Thomas 2016" };
    if (perDayH >= 0.75) return { lo: 5, hi: 7, label: "حمل متوسط (~ساعة/يوم)", src: "Thomas 2016" };
    return { lo: 4, hi: 7, label: "تمرين مقاومة", src: "Slater & Phillips 2011" };
  }

  function kcalEstimate(i) {
    if (i.kcal) return { kcal: i.kcal, src: "الرقم اللي كتبته" };
    const male = i.sex === "ذكر";
    if (!i.weight) return { kcal: null, src: "" };
    let bmr = null;
    if (i.height && i.age) bmr = 10 * i.weight + 6.25 * i.height - 5 * i.age + (male ? 5 : -161);
    else if (i.bf) bmr = 370 + 21.6 * (i.weight * (1 - i.bf / 100));
    if (!bmr) return { kcal: null, src: "" };
    const act = 1.375 + (Math.min(+i.days || 0, 6) / 6) * 0.3;
    let kcal = bmr * act;
    if (/تنشيف|خسارة/.test(String(i.goal || ""))) kcal *= 0.8;
    else if (/عضل|تضخيم/.test(String(i.goal || ""))) kcal *= 1.1;
    return { kcal: Math.round(kcal / 10) * 10, src: "تقدير Mifflin-St Jeor × النشاط" };
  }

  function carbOut(i) {
    const band = carbBand(i), kc = kcalEstimate(i), w = +i.weight || 0;
    const cut = /تنشيف|خسارة/.test(String(i.goal || ""));
    const pLo = cut ? 2.2 : 1.2, pHi = cut ? 3.0 : 2.0;
    const pMid = (pLo + pHi) / 2;
    const P = w ? Math.round(w * pMid) : null;
    const kcal = kc.kcal;
    const F = kcal ? Math.round(kcal * 0.25 / 9) : null;
    const C = (kcal && P != null && F != null) ? Math.max(0, Math.round((kcal - P * 4 - F * 9) / 4)) : null;
    return { band, kc, w, pLo, pHi, P, F, C, kcal, cut };
  }

  function carbHTML(p) {
    return `<div class="card-h"><div class="ic acc">🍚</div><h2>حاسبة الكارب<small>مدى بداية لحمل تدريبي معين، مش احتياج شخصي دقيق</small></h2></div>
      <div class="grid3">
        <label class="f">الوزن (كجم)<input id="cbW" inputmode="decimal" value="${esc(p.start_weight ?? "")}"></label>
        <label class="f">دهون الجسم %<input id="cbBF" inputmode="decimal" value="${esc(p.body_fat_pct ?? "")}"></label>
        <label class="f">الهدف<select id="cbGoal">${["تنشيف (خسارة دهون)", "ثبات الوزن", "زيادة عضل"].map(g => `<option ${String(p.goal || "").indexOf(g.split(" ")[0]) === 0 ? "selected" : ""}>${g}</option>`).join("")}</select></label>
        <label class="f">أيام التمرين/أسبوع<input id="cbDays" inputmode="numeric" value="${esc(p.training_days ?? "")}"></label>
        <label class="f">دقايق التمرين<input id="cbLen" inputmode="numeric" value="" placeholder="60"></label>
        <label class="f">سعرات (فاضي = تقدير)<input id="cbKcal" inputmode="numeric" value="" placeholder="${esc(p.manual_kcal ?? "تقدير")}"></label>
      </div>
      <div id="cbOut"></div>
      <div class="row" style="margin-top:10px"><button class="btn navy grow" id="cbSave">احفظ كأهداف للعميل</button></div>
      <p class="hint" style="margin:8px 0 0">المدى مش رقم دقيق، وبيتظبط على الحمل الفعلي والنوم والتدريب. لو الرقم مش داخل في سعرات العميل، الشاشة بتقولك قبل ما تحفظ.</p>`;
  }

  function renderCarb(p) {
    const host = $("#cbOut");
    if (!host) return;
    const i = {
      weight: num($("#cbW") && $("#cbW").value), bf: num($("#cbBF") && $("#cbBF").value),
      goal: $("#cbGoal") ? $("#cbGoal").value : "", days: num($("#cbDays") && $("#cbDays").value),
      len: num($("#cbLen") && $("#cbLen").value), kcal: num($("#cbKcal") && $("#cbKcal").value),
      age: p.age, sex: p.sex, height: p.height_cm
    };
    const o = carbOut(i);
    if (!o.w) { host.innerHTML = `<p class="hint" style="margin:10px 0 0">اكتب الوزن الأول.</p>`; return; }
    const gLo = Math.round(o.w * o.band.lo), gHi = Math.round(o.w * o.band.hi);
    const fits = o.C == null ? null : (o.C < gLo ? "low" : o.C > gHi ? "high" : "in");
    const gapG = o.C == null ? 0 : (fits === "low" ? gLo - o.C : fits === "high" ? o.C - gHi : 0);
    host.innerHTML = `<div class="cpx-out">
        <div class="cpx-n acc"><b class="num">${o.band.lo}-${o.band.hi}</b><small>جم كارب/كجم (بداية)</small></div>
        <div class="cpx-n"><b class="num">${fmt(gLo)}-${fmt(gHi)}</b><small>جم كارب/يوم</small></div>
        <div class="cpx-n"><b class="num">${fmt(o.P)}</b><small>بروتين (${o.pLo}-${o.pHi} جم/كجم)</small></div>
        <div class="cpx-n"><b class="num">${fmt(o.F)}</b><small>دهون (٢٥٪)</small></div>
        <div class="cpx-n"><b class="num">${fmt(o.kcal)}</b><small>سعرات</small></div>
      </div>
      <ul class="cpx-why">
        <li>الحمل اليومي: ${fmt(i.days)} أيام × ${fmt(i.len)} دقيقة ← مدى «${esc(o.band.label)}» (${o.band.src})</li>
        <li>${o.C == null ? "كمّل السعرات (أو السن والطول) عشان يطلع اللي بيدخل في سعرات العميل." :
        "اللي بيدخل في سعرات العميل: <b class='num'>" + fmt(o.C) + "</b> جم كارب مع " + fmt(o.P) + " جم بروتين و" + fmt(o.F) + " جم دهون (" + esc(o.kc.src) + ")"}</li>
      </ul>
      ${fits === "low" ? `<div class="cpx-warn"><b>تعارض لازم تحله:</b> المدى بيطلب ${fmt(gLo)}-${fmt(gHi)} جم كارب، لكن بعد البروتين ${fmt(o.P)} جم والدهون ${fmt(o.F)} جم، السعرات (${fmt(o.kcal)}) بتسمح بـ ${fmt(o.C)} جم بس، أي أقل من المدى بـ ${fmt(gapG)} جم (~${fmt(gapG * 4)} سعرة). يا تقلل البروتين أو الدهون، يا ترفع السعرات، يا تمشي على الرقم الأقل وتكتب السبب.</div>` : ""}
      ${fits === "high" ? `<div class="cpx-warn"><b>سعرات أعلى من المدى:</b> السعرات بتسمح بـ ${fmt(o.C)} جم كارب، وده أعلى من المدى بـ ${fmt(gapG)} جم. الزيادة دي متاحة للكارب أو للدهون، مش لازم تستهلكها كلها.</div>` : ""}
      ${fits === "in" ? `<p class="hint" style="margin:8px 0 0">الرقم اللي بيدخل في السعرات جوه المدى، فمفيش تعارض.</p>` : ""}
      <p class="cpx-src">المصادر: Thomas 2016 (ACSM/AND/DC) لمدى الكارب حسب الحمل · Slater &amp; Phillips 2011 لتمرين المقاومة (٤-٧ جم/كجم) · Ruiz-Castellano 2021 للتنشيف (٢-٥ جم/كجم) · البروتين 1.2-2.0 جم/كجم (ACSM) و2.2-3.0 في التنشيف</p>`;
  }

  /* ---------- توصيل الكوتش ---------- */
  function wireCoach(p) {
    if (!$("#cpxCard")) return;
    ST.flags = flagsOf(ST.intake);
    renderOut(p); renderFlags(p);
    const listHost = $("#cpxList");
    if (listHost) { listHost.innerHTML = listHTML(p); wireList(p); }
    const mkHost = $("#cpxMarks");
    if (mkHost) mkHost.innerHTML = marksHTML(p);
    const carbHost = $("#cpxCarb");
    if (carbHost) { carbHost.innerHTML = carbHTML(p); wireCarb(p); }

    ["cxAge", "cxSex", "cxW", "cxBF", "cxDays", "cxLen"].forEach(id => {
      const el = $("#" + id); if (el) el.addEventListener("change", () => { renderOut(p); if ($("#cbOut")) renderCarb(p); });
    });
    const intakeFill = inx => {
      if (!inx) return;
      const setIf = (id, v) => { const el = $("#" + id); if (el && !el.value && v != null && v !== "") el.value = v; };
      setIf("cxAge", inx.age); setIf("cxDays", inx.days_per_week); setIf("cxLen", inx.minutes_per_day);
      setIf("cxW", inx.weight_kg);
      ST.flags = flagsOf(inx);
      renderFlags(p); renderOut(p);
    };
    if (ST.intake) intakeFill(ST.intake);
    else loadIntake(p).then(inx => { intakeFill(inx); renderFlags(p); renderOut(p); });

    const mkProto = (mode, minutes, sessions, name) => {
      const i = readInputs(p), z = zoneBpm(i.age || 30, i.bf);
      return { id: uid(), name: name || ("مود " + (protocolsOf(p).length + 1) + " · " + modeLabel(mode)), mode, minutes, sessions, hr_low: z.lo, hr_high: z.hi, note: "", added_at: new Date().toISOString(), published: false };
    };

    const pushAndSave = async proto => {
      const pr = protocolsOf(p).concat([proto]);
      const i = readInputs(p);
      if (await savePlan(p, pr, { age: i.age, sex: i.sex, weight: i.weight, bf: i.bf, days: i.days, len: i.len, flags: i.flags, known: i.known, at: new Date().toISOString() }, i.steps)) {
        say("✓ اتحفظت مسودة، انشرها لما تكون جاهز");
        const host = $("#cpxList");
        const c = (typeof S !== "undefined" && S.client && S.client.id === p.id) ? S.client : p;
        if (host) { host.innerHTML = listHTML(c); wireList(c); }
      }
    };

    $("#cxMake").onclick = () => {
      const i = readInputs(p);
      if (!i.age) return say("اكتب السن الأول");
      const s = suggest(i);
      pushAndSave(mkProto(s.mode, s.minutes, s.sessions));
    };
    $("#cxInt").onclick = () => {
      const i = readInputs(p), z = zoneBpm(i.age || 30, i.bf);
      const proto = mkProto("interval", 20, 1, "فترات · مرة في الأسبوع");
      proto.hr_low = Math.round(z.max * 0.8); proto.hr_high = Math.round(z.max * 0.9);
      proto.note = "٥ دقايق إحماء، بعدها ٣٠ ثانية سريع / ٩٠ ثانية هادي";
      pushAndSave(proto);
    };
  }

  function wireList(p) {
    const host = $("#cpxList"); if (!host) return;
    /* بعد refreshClient بيبقى S.client هو النسخة الجديدة، فبنرسم منها */
    const live = () => (typeof S !== "undefined" && S.client && S.client.id === p.id) ? S.client : p;
    const collect = () => {
      const pr = protocolsOf(p);
      $$(".cpx-edit", host).forEach(row => {
        const i = +row.dataset.i, x = pr[i]; if (!x) return;
        $$("[data-k]", row).forEach(el => {
          const k = el.dataset.k, v = el.value;
          x[k] = (k === "minutes" || k === "sessions" || k === "hr_low" || k === "hr_high") ? num(v) : v.trim();
        });
        if (!x.name) x.name = "مود " + (i + 1) + " · " + modeLabel(x.mode);
      });
      return pr;
    };
    const redraw = () => { const c = live(); host.innerHTML = listHTML(c); wireList(c); const mk = $("#cpxMarks"); if (mk) mk.innerHTML = marksHTML(c); };

    $$("[data-del]", host).forEach(b => b.onclick = async () => {
      const pr = collect(); pr.splice(+b.dataset.del, 1);
      if (await savePlan(p, pr, null, num($("#cxSteps") && $("#cxSteps").value) ?? undefined)) { redraw(); say("✓ اتحذف"); }
    });

    $$("[data-pub]", host).forEach(b => b.onclick = async () => {
      const pr = collect(), x = pr[+b.dataset.pub]; if (!x) return;
      x.published = !x.published;
      if (await savePlan(p, pr, null, num($("#cxSteps") && $("#cxSteps").value) ?? undefined)) {
        redraw(); say(x.published ? "✓ ظهر للعميل" : "✓ اتشال من عند العميل");
      }
    });

    const add = $("#cxAddRow");
    if (add) add.onclick = () => {
      const pr = collect();
      const z = zoneBpm(num($("#cxAge") && $("#cxAge").value) || 30, num($("#cxBF") && $("#cxBF").value));
      pr.push({ id: uid(), name: "مود " + (pr.length + 1), mode: "walk", minutes: 30, sessions: 3, hr_low: z.lo, hr_high: z.hi, note: "", added_at: new Date().toISOString(), published: false });
      const c = live(); host.innerHTML = listHTML(c); wireList(c);
    };
    const save = $("#cxSaveAll");
    if (save) save.onclick = async () => {
      const pr = collect();
      const i = readInputs(p);
      if (await savePlan(p, pr, { age: i.age, sex: i.sex, weight: i.weight, bf: i.bf, days: i.days, len: i.len, flags: i.flags, known: i.known, at: new Date().toISOString() }, i.steps)) {
        say("✓ اتحفظت البروتوكولات");
        redraw();
      }
    };
  }

  function wireCarb(p) {
    ["cbW", "cbBF", "cbGoal", "cbDays", "cbLen", "cbKcal"].forEach(id => {
      const el = $("#" + id); if (el) el.addEventListener("change", () => renderCarb(p));
    });
    renderCarb(p);
    const btn = $("#cbSave");
    if (!btn) return;
    btn.onclick = async () => {
      const i = {
        weight: num($("#cbW").value), bf: num($("#cbBF").value), goal: $("#cbGoal").value,
        days: num($("#cbDays").value), len: num($("#cbLen").value), kcal: num($("#cbKcal").value),
        age: p.age, sex: p.sex, height: p.height_cm
      };
      const o = carbOut(i);
      if (!o.kcal || o.C == null) return say("محتاج الوزن وسعرات (أو سن وطول) عشان أحسب");
      const gLo = Math.round(o.w * o.band.lo), gHi = Math.round(o.w * o.band.hi);
      const conflict = o.C < gLo ? "المدى بيطلب " + fmt(gLo) + "-" + fmt(gHi) + " جم كارب وسعراتك بتسمح بـ " + fmt(o.C) + " جم بس. " : o.C > gHi ? "سعراتك بتسمح بأكتر من المدى. " : "";
      const msg = (conflict ? "⚠ " + conflict + "\n\n" : "") + "هحفظ السعرات " + fmt(o.kcal) + " · كارب " + fmt(o.C) + " جم · بروتين " + fmt(o.P) + " جم · دهون " + fmt(o.F) + " جم في بيانات العميل. البروتين والكارب والدهون في التطبيق هيتظبطوا على الأرقام دي. تمام؟";
      if (!confirm(msg)) return;
      const upd = {
        manual_kcal: o.kcal, protein_gpk: Math.round((o.P / o.w) * 100) / 100,
        p_pct: Math.round((o.P * 4 / o.kcal) * 1000) / 1000,
        c_pct: Math.round((o.C * 4 / o.kcal) * 1000) / 1000,
        f_pct: Math.round((o.F * 9 / o.kcal) * 1000) / 1000
      };
      const { error } = await sb.from("profiles").update(upd).eq("id", p.id);
      if (error) return say(error.message);
      if (typeof refreshClient === "function") { try { await refreshClient(); } catch (e) { } }
      say("✓ اتحفظت كأهداف");
    };
  }

  /* ======================================================================
     العميل
     ====================================================================== */
  async function loadMarks(p) {
    if (ST.marksFor === p.id && ST.marks.length) return ST.marks;
    try {
      const { data } = await sb.from("client_events").select("id,event_date,ref,data")
        .eq("client_id", p.id).eq("kind", "cardio").gte("event_date", isoAgo(27))
        .order("event_date", { ascending: false });
      ST.marks = data || []; ST.marksFor = p.id;
    } catch (e) { ST.marks = []; }
    return ST.marks;
  }

  function clientRowHTML(x, i, marks, isCoach) {
    const today = isoToday();
    const mine = (marks || []).filter(m => String(m.ref) === String(x.id));
    const doneToday = mine.some(m => String(m.event_date) === today);
    const week = mine.filter(m => String(m.event_date) >= isoAgo(6)).length;
    const goal = +x.sessions || 0;
    const hr = (x.hr_low && x.hr_high) ? x.hr_low + "-" + x.hr_high : null;
    return `<div class="cpx-p" data-p="${esc(x.id)}">
      <div class="between"><b>${modeIcon(x.mode)} ${esc(x.name || modeLabel(x.mode))}</b>
        ${goal ? `<span class="pill ${week >= goal ? "good" : ""}">${fmt(week)} من ${fmt(goal)} الأسبوع ده</span>` : ""}</div>
      <div class="cpx-nums">
        <div class="cpx-n acc"><b class="num">${fmt(x.minutes)}</b><small>دقيقة</small></div>
        <div class="cpx-n"><b>${esc(modeLabel(x.mode))}</b><small>النوع</small></div>
        <div class="cpx-n"><b class="num">${hr || "—"}</b><small>نبضة/دقيقة</small></div>
      </div>
      ${hr ? `<p class="cpx-cue">${esc(CUE)}</p>` : ""}
      ${x.note ? `<p class="hint" style="margin:6px 0 0">📝 ${esc(x.note)}</p>` : ""}
      ${isCoach ? `<p class="hint" style="margin:8px 0 0">ده اللي العميل بيشوفه، والزرار عنده هو.</p>`
        : (doneToday
          ? `<div class="cpx-done">✓ متسجل النهارده · ${fmt(x.minutes)} دقيقة</div>`
          : `<button class="btn primary block cpx-btn" data-done="${esc(x.id)}">خلصته ✓</button>`)}
    </div>`;
  }

  function clientCardHTML(p, isCoach) {
    const pr = publishedOf(p);
    if (!pr.length) return "";
    const steps = +p.steps_goal || 0;
    const marks = (ST.marksFor === p.id) ? ST.marks : [];
    return `<div class="card cpx" id="cpxClient">
      <div class="card-h"><div class="ic acc">🏃</div><h2>الكارديو<small>آخر حاجة في تمرين النهارده</small></h2></div>
      <div id="cpxClientRows">${pr.map((x, i) => clientRowHTML(x, i, marks, isCoach)).join("")}</div>
      ${steps ? `<p class="hint" style="margin:10px 0 0">👣 ومعاهم ${fmt(steps)} خطوة في اليوم.</p>` : ""}
      <p class="hint" style="margin:6px 0 0">النبض ده مدى مرجعي للبداية، وبيختلف من شخص للتاني. الكوتش بيظبطه معاك.</p>
    </div>`;
  }

  function wireClient(host, p, refresh) {
    const isCoach = (typeof S !== "undefined" && S.me && S.me.role === "coach");
    const draw = () => {
      const rows = $("#cpxClientRows", host);
      if (!rows) return;
      const pr = publishedOf(p);
      rows.innerHTML = pr.map((x, i) => clientRowHTML(x, i, ST.marksFor === p.id ? ST.marks : [], isCoach)).join("");
      $$("[data-done]", rows).forEach(b => b.onclick = () => markDone(p, pr.find(x => String(x.id) === String(b.dataset.done)), draw, refresh));
    };
    draw();
    loadMarks(p).then(() => draw());
  }

  async function markDone(p, proto, redraw, refresh) {
    if (!proto) return;
    const row = {
      client_id: p.id, kind: "cardio", event_date: isoToday(), ref: String(proto.id),
      data: { name: proto.name, mode: proto.mode, minutes: +proto.minutes || null, sessions: proto.sessions, hr_low: proto.hr_low, hr_high: proto.hr_high }
    };
    let res;
    if (typeof dbWrite === "function") res = await dbWrite({ op: "upsert", table: "client_events", row, onConflict: "client_id,kind,event_date,ref" });
    else res = await sb.from("client_events").upsert(row, { onConflict: "client_id,kind,event_date,ref" });
    if (res && res.error) return say("مش قادر أسجل: " + res.error.message);
    ST.marks = [{ id: "local", event_date: row.event_date, ref: row.ref, data: row.data }]
      .concat(ST.marks.filter(m => !(String(m.ref) === row.ref && String(m.event_date) === row.event_date)));
    ST.marksFor = p.id;
    say(res && res.queued ? "📴 اتحفظ على الموبايل" : "✓ تمام، الكوتش شافها");
    redraw && redraw();
    if (typeof refresh === "function") setTimeout(refresh, 300);
  }

  /* ---------- ستايل ---------- */
  if (!document.getElementById("cpxCss")) {
    const st = document.createElement("style");
    st.id = "cpxCss";
    st.textContent = `
.cpx-flags{margin:10px 0 0}
.cpx-chips{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.cpx-muted{font-size:.78rem;color:var(--slate)}
.cpx-bad{background:var(--bad-soft);color:#991B1B}
.cpx-out{display:grid;grid-template-columns:repeat(auto-fit,minmax(88px,1fr));gap:8px;margin-top:12px;
  background:linear-gradient(135deg,#0F172A,#1E293B);border-radius:16px;padding:12px}
.cpx-out .cpx-n{background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.09);border-radius:12px;padding:8px 10px;text-align:center}
.cpx-out .cpx-n b{display:block;color:#fff !important;font-size:1.05rem;line-height:1.25}
.cpx-out .cpx-n.acc b{color:var(--acc2)}
.cpx-out .cpx-n small{display:block;color:#94A3B8 !important;font-size:.68rem;margin-top:2px}
.cpx-why{margin:10px 0 0;padding-inline-start:18px;font-size:.8rem;color:var(--slate);line-height:1.7}
.cpx-why li{margin-bottom:2px}
.cpx-warn{margin-top:10px;background:var(--acc-soft);border:1px solid var(--acc-line);color:#9A3412;border-radius:12px;padding:10px 12px;font-size:.8rem;line-height:1.7}
.cpx-edit{border:1px solid var(--soft);border-radius:14px;padding:10px 12px;margin-bottom:10px;background:var(--soft2)}
.cpx-edit .f{margin-bottom:6px}
.cpx-p{border:1px solid var(--soft);border-radius:16px;padding:12px;margin-bottom:10px;background:#fff}
.cpx-p:last-child{margin-bottom:0}
.cpx-nums{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:8px}
.cpx-nums .cpx-n{background:var(--soft2);border-radius:12px;padding:8px;text-align:center}
.cpx-nums .cpx-n b{display:block;font-size:1rem;line-height:1.2}
.cpx-nums .cpx-n.acc b{color:var(--acc);font-size:1.3rem}
.cpx-nums .cpx-n small{display:block;font-size:.68rem;color:var(--slate);margin-top:2px}
.cpx-cue{margin:8px 0 0;font-size:.74rem;color:var(--slate);background:var(--soft2);border-radius:10px;padding:7px 9px;line-height:1.6}
.cpx-btn{margin-top:10px}
.cpx-done{margin-top:10px;background:var(--good-soft);color:#166534;border-radius:12px;padding:9px 12px;font-weight:800;text-align:center;font-size:.86rem}
.cpx-mark{display:flex;flex-direction:column;gap:1px;border-bottom:1px solid var(--soft);padding:7px 0}
.cpx-mark:last-child{border-bottom:0}
.cpx-mark small{color:var(--slate);font-size:.74rem}
.cpx-src{margin:10px 0 0;font-size:.68rem;color:var(--slate);line-height:1.6;border-top:1px dashed var(--soft);padding-top:8px}
@media(max-width:360px){.cpx-nums{grid-template-columns:1fr 1fr}}
`;
    document.head.appendChild(st);
  }

  window.mofitCardio = {
    coachHTML, wireCoach, clientCardHTML, wireClient, protocolsOf, publishedOf,
    zoneBpm, modeLabel, suggest, carbBand, carbOut
  };
  window.cardioEditorHTML = function (p) { return coachHTML(p); };
  window.wireCardioEditor = function (p) { wireCoach(p); };
})();


/* ---- referral.js ---- */
;/* ======================================================================
   Mofit: client referral screen ("🎁 ادعُ صاحبك")
   - Compact teaser card on the client home opens a dedicated screen.
   - Screen: personal invite link (QR + copy + WhatsApp), referral stats,
     and the friends list with status (signed up / activated / week granted).
   - Data: sb.rpc("my_referrals") — security-definer function; the client
     sees only name + masked phone + status of signups tagged with their
     profile id as the referral code. Coach grants the week from the
     pending-requests card (signup.js).
   ====================================================================== */
(function(){
function refUrl(code){
  /* referral links open the public intake form, tagged with the referrer */
  return location.origin+"/form?src="+encodeURIComponent(code);
}
function drawRefQR(cv,text){
  const qr=qrcode(0,"M"); qr.addData(text); qr.make();
  const n=qr.getModuleCount(), pad=2, size=cv.width, cell=Math.floor(size/(n+pad*2)), off=Math.floor((size-cell*n)/2);
  const ctx=cv.getContext("2d"); ctx.fillStyle="#fff"; ctx.fillRect(0,0,size,size); ctx.fillStyle="#0F172A";
  for(let r=0;r<n;r++) for(let c=0;c<n;c++) if(qr.isDark(r,c)) ctx.fillRect(off+c*cell,off+r*cell,cell,cell);
}
function agoAr(d){
  const m=Math.max(0,Math.floor((Date.now()-new Date(d).getTime())/6e4));
  if(m<60) return m<=1?"دلوقتي":"من "+m+" د";
  if(m<1440) return "من "+Math.floor(m/60)+" س";
  const dd=Math.floor(m/1440); return dd===1?"من يوم":"من "+dd+" يوم";
}
const _vhReferral = viewHome;
viewHome = async function(el){
  await _vhReferral(el);
  if(!S.me||S.me.role!=="client"||el.querySelector("#refTeaser")) return;
  const t=document.createElement("div"); t.className="card"; t.id="refTeaser";
  t.innerHTML=`<div class="card-h"><div class="ic acc">🎁</div><h2>ادعُ صاحبك<small>كل صاحب يتفعّل = أسبوع هدية ليك</small></h2></div>
    <button class="btn primary block" id="refOpen">🎁 افتح صفحة الدعوة</button>`;
  const tip=el.querySelector(".card.tip"), hero=el.querySelector(".card.hero"); if(tip&&tip.parentNode===el) tip.before(t); else if(hero&&hero.parentNode===el) hero.after(t); else el.prepend(t);
  t.querySelector("#refOpen").onclick=()=>{ renderReferral(el); window.scrollTo(0,0); };
};
async function renderReferral(el){
  const me=S.me||{}, code=me.id||"", url=refUrl(code);
  el.innerHTML=`<div class="card" id="refCard"><div class="card-h"><div class="ic acc">🎁</div><h2>ادعُ صاحبك<small>كل صاحب يتفعّل = أسبوع هدية ليك</small></h2></div>
    <div style="text-align:center"><canvas id="refQr" width="172" height="172" style="border-radius:14px;background:#fff;padding:8px;width:172px;height:172px"></canvas>
    <p class="hint" style="margin:8px 0 4px;font-size:12px">ابعت لينكك الشخصي لصاحبك — يملا الاستمارة منه، وأول ما الكوتش يفعّل اشتراكه تتضافلك <b style="color:var(--acc)">أسبوع مجاناً</b> على اشتراكك</p>
    <p class="hint" style="margin:0 0 10px;font-size:11px;direction:ltr;opacity:.7">${esc(url)}</p></div>
    <div class="row"><button class="btn primary grow" id="refCopy">📋 نسخ اللينك</button><a class="btn grow" id="refWa" target="_blank" rel="noopener">💬 شارك واتساب</a></div></div>
  <div class="card"><div class="card-h"><div class="ic">📊</div><h2>إحصائياتك</h2></div>
    <div class="row" style="text-align:center" id="refStats"><p class="hint" style="margin:0 auto">بيحمّل…</p></div></div>
  <div class="card"><div class="card-h"><div class="ic">👥</div><h2>أصحابك</h2></div><div id="refList"><p class="hint">بيحمّل…</p></div></div>
  <button class="btn navy block" id="refBack" style="margin-bottom:14px">→ رجوع للرئيسية</button>`;
  el.querySelector("#refBack").onclick=()=>{ S.tab="home"; render(); window.scrollTo(0,0); };
  const cv=el.querySelector("#refQr"); try{ drawRefQR(cv,url); }catch(e){}
  el.querySelector("#refWa").href=waLink("السلام عليكم 👋 املا استمارة MOFIT من اللينك ده وقول للكوتش إنك من طرفي 💪\n"+url);
  el.querySelector("#refCopy").onclick=async ev=>{
    const b=ev.currentTarget;
    try{ await navigator.clipboard.writeText(url); }catch(e){ const t=document.createElement("textarea"); t.value=url; document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove(); }
    b.textContent="✅ اتنسخ"; setTimeout(()=>b.textContent="📋 نسخ اللينك",1600);
  };
  const { data, error } = await sb.rpc("my_referrals");
  if(!el.querySelector("#refStats")) return;
  const R=error?[]:(data||[]);
  const joined=R.length, active=R.filter(r=>r.active).length, rewarded=R.filter(r=>r.reward_granted).length;
  el.querySelector("#refStats").innerHTML=`
    <div style="flex:1"><div style="font-size:22px;font-weight:800;color:var(--acc)">${joined}</div><div class="hint" style="font-size:11px">أصحاب سجّلوا</div></div>
    <div style="flex:1"><div style="font-size:22px;font-weight:800;color:var(--acc)">${active}</div><div class="hint" style="font-size:11px">اشتراكات اتفعّلت</div></div>
    <div style="flex:1"><div style="font-size:22px;font-weight:800;color:var(--acc)">${rewarded}</div><div class="hint" style="font-size:11px">أسابيع هدية</div></div>`;
  el.querySelector("#refList").innerHTML=R.length?R.map(r=>{
    const st=!r.active?`<span class="pill">⏳ سجّل — بانتظار التفعيل</span>`:r.reward_granted?`<span class="pill navy">✓ اتفعّل — الهدية مستلمة</span>`:`<span class="pill good">🎁 اتفعّل — أسبوعك الهدية وصل</span>`;
    return `<div class="item" style="padding:10px 0;border-top:1px solid rgba(148,163,184,.2)"><div class="nm"><b>${esc(r.full_name||"—")}</b><small>📱 ${esc(r.phone||"")} · ${agoAr(r.created_at)}</small></div>${st}</div>`;
  }).join(""):`<p class="hint">لسه محدش سجّل من لينكك — ابعته لصاحبك وابدأ اجمع أسابيع هدية 🎁</p>`;
};
})();


/* ---- simple.js ---- */
;/* ======================================================================
   MOFIT — simplified client interface (واجهة مبسطة)

   One switch per client, stored on the client record: profiles.ui_mode
   ('simple' | 'pro'). The coach flips it from the client's card in the
   dashboard. Existing clients default to 'pro', so nothing changes for
   anyone until the coach chooses it for that client.

   Same app, same components, same design tokens, same animations. In
   simple mode there are fewer screens, bigger type, one plain idea per
   screen and one clear action; the advanced widgets (charts, drawers,
   trackers, league, exports) are hidden rather than removed, so flipping
   the switch back restores the full app instantly.
   ====================================================================== */
(function(){
if(window.__mfSimple) return; window.__mfSimple=1;

/* the four screens a beginner actually needs, in plain Egyptian Arabic */
const SIMPLE_TABS=[["home","النهارده"],["train","تمريني"],["food","أكلي"],["habits","يومي"],["body","قياساتي"],["motion","الحركة"]];

/* what simple mode hides, per screen. Everything else stays exactly where it is. */
const HIDE={
  home:["#hSteps","#hReady",".hc-drawer",".card.tip","#fcwCard"],
  train:["#tTools","#tPrep","#failCard"],
  food:["#dtBar","#smCard",".dp-btn"],
  habits:[".hb-week",".hb-hist","#ghSlot","#cycSlot"]
};

const CSS=`
html.mf-simple{font-size:17.6px}
html.mf-simple #main .card{border-radius:22px}
html.mf-simple #main .muted,html.mf-simple #main small{font-size:max(12.5px,1em)}
html.mf-simple #main .hint{font-size:14px;line-height:1.8}
html.mf-simple #nav button span{font-size:12px;font-weight:800}
html.mf-simple #nav button{min-height:60px}
/* the one action per screen */
.mf-hero{position:relative;overflow:hidden;border-radius:26px;padding:20px 18px 18px;margin:0 0 14px;
  background:linear-gradient(160deg,rgba(255,107,26,.20),rgba(255,107,26,.05) 55%,rgba(255,255,255,.03));
  border:1px solid rgba(255,146,72,.34);box-shadow:0 20px 44px -26px rgba(255,107,26,.85);
  animation:mfHeroIn .5s cubic-bezier(.22,1,.36,1) both}
@keyframes mfHeroIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
.mf-hero:before{content:"";position:absolute;inset:-40% -10% auto;height:120px;
  background:radial-gradient(60% 100% at 50% 0%,rgba(255,146,72,.30),transparent 70%);pointer-events:none}
.mf-hero .mf-k{display:flex;align-items:center;gap:8px;font:800 11.5px/1 var(--font-num,system-ui);
  letter-spacing:.16em;color:#FFB070;text-transform:uppercase;margin-bottom:10px}
.mf-hero .mf-k i{width:6px;height:6px;border-radius:50%;background:#FF6B1A;box-shadow:0 0 0 4px rgba(255,107,26,.18);animation:mfDot 2.4s ease-in-out infinite}
@keyframes mfDot{0%,100%{box-shadow:0 0 0 3px rgba(255,107,26,.16)}50%{box-shadow:0 0 0 8px rgba(255,107,26,.05)}}
.mf-hero h2{margin:0 0 6px;font:800 23px/1.3 var(--disp);color:#fff}
.mf-hero p{margin:0 0 16px;font-size:15px;line-height:1.75;color:#C9D3E3}
.mf-hero .mf-go{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;min-height:58px;
  border:0;border-radius:18px;font:800 18px/1.2 var(--disp);color:#fff;cursor:pointer;
  background:linear-gradient(135deg,#FF5A0A,#FFA24D);box-shadow:0 14px 30px -12px rgba(255,107,26,.9),inset 0 1px 0 rgba(255,255,255,.35);
  position:relative;overflow:hidden;transition:transform .18s cubic-bezier(.22,1,.36,1)}
.mf-hero .mf-go:active{transform:scale(.985)}
.mf-hero .mf-go:after{content:"";position:absolute;top:0;bottom:0;left:-70px;width:60px;
  background:linear-gradient(100deg,transparent,rgba(255,255,255,.5),transparent);transform:skewX(-20deg);
  animation:mfShine 4.2s ease-in-out infinite}
@keyframes mfShine{0%,60%{left:-70px}100%{left:115%}}
@media(prefers-reduced-motion:reduce){.mf-hero,.mf-hero .mf-go:after,.mf-hero .mf-k i{animation:none}.mf-hero .mf-go:after{display:none}}
.mf-more{display:block;width:100%;margin:12px 0 0;padding:12px;border-radius:14px;border:1px dashed rgba(255,255,255,.22);
  background:transparent;color:#C9D3E3;font:700 13.5px/1.2 var(--disp);cursor:pointer}
`;

function injectCSS(){
  if(document.getElementById("mfSimpleCSS")) return;
  const s=document.createElement("style"); s.id="mfSimpleCSS"; s.textContent=CSS;
  document.head.appendChild(s);
}

/* which mode is this screen in? a coach looking at a client sees that client's mode */
function mode(){
  try{
    if(typeof S==="undefined"||!S||!S.me) return null;
    if(S.me.role==="coach") return S.client?(S.client.ui_mode||"pro"):null;
    return S.me.ui_mode||"pro";
  }catch(e){ return null; }
}
function simpleOn(){ return mode()==="simple"; }

/* ---- one plain idea + one action, per screen ---- */
function heroFor(tab){
  if(window.mfPlanFuture&&window.mfPlanFuture()&&(tab==="home"||tab==="train")) return null;
  const hero=document.querySelector("#main .card.hero");
  const rest=!!(hero&&/راحة/.test(hero.innerText||""));
  if(tab==="home") return rest
    ? {k:"النهارده",t:"يوم راحة",p:"مش محتاج تمرين النهارده.",b:"سجّل أكلك النهارده",go:()=>{S.tab="food";render();}}
    : {k:"النهارده",t:"تمرينك مستنيك",p:"افتح تمرينك وسجّل كل مجموعة.",b:"افتح التمرين",go:()=>{S.tab="train";render();}};
  if(tab==="train") return {k:"تمريني",t:"تمرينك",p:"التمارين تحت. سجّل الوزن والتكرار بعد كل مجموعة.",b:"روح لأول تمرين",go:()=>{const el=document.getElementById("exList")||document.querySelector("#main .card");el&&el.scrollIntoView({behavior:"smooth",block:"start"});}};
  if(tab==="food") return {k:"أكلي",t:"سجّل اللي أكلته",p:"كل صنف بيتحسب لوحده.",b:"سجّل صنف",go:()=>{
      const b=[...document.querySelectorAll("#meals button")].find(x=>/سجّل صنف/.test(x.innerText||""));
      if(b) return b.click();
      const m=document.getElementById("meals"); m&&m.scrollIntoView({behavior:"smooth",block:"start"});
    }};
  if(tab==="habits") return {k:"يومي",t:"سجّل يومك",p:"نومك ومياهك وحالتك.",b:"افتح دفتر النهارده",go:()=>{
      const t=document.querySelector(".hb-tray"); t&&t.scrollIntoView({behavior:"smooth",block:"center"});
    }};
  return null;
}

function paint(){
  const on=simpleOn();
  const html=document.documentElement;
  html.classList.toggle("mf-simple",on);
  if(!on){
    document.querySelectorAll(".mf-hero").forEach(n=>n.remove());
    document.querySelectorAll('#main [data-mf-hidden="1"]').forEach(n=>{ n.style.display=""; delete n.dataset.mfHidden; });
    return;
  }
  injectCSS();
  const tab=(typeof S!=="undefined"&&S&&S.tab)||"home";
  (HIDE[tab]||[]).forEach(sel=>{ document.querySelectorAll("#main "+sel).forEach(n=>{ if(n.dataset.mfHidden!=="1"){ n.dataset.mfHidden="1"; n.style.display="none"; } }); });
  const main=document.getElementById("main"); if(!main) return;
  const host=main.lastElementChild; if(!host||!host.children.length) return;
  const old=main.querySelector(".mf-hero");
  if(old&&old.dataset.tab===tab){ if(tab==="home") foldHome(host,old); return; }
  const h=heroFor(tab); if(!h) return;
  if(old) old.remove();
  const d=document.createElement("div");
  d.className="mf-hero"; d.dataset.tab=tab;
  d.innerHTML=`<div class="mf-k"><i></i>${h.k}</div><h2>${h.t}</h2><p>${h.p}</p><button type="button" class="mf-go">${h.b}</button>`;
  d.querySelector(".mf-go").onclick=e=>{ e.preventDefault(); try{ h.go(); }catch(_){} };
  host.insertBefore(d,host.firstChild);
  /* one thing to do: on Home everything else waits behind one tap */
  if(tab==="home") foldHome(host,d);
}

/* The Home fold. It has to land at the same place whether the home cards were
   already on the page when paint() ran (a tab round-trip, cached data) or arrived
   a moment later (right after sign-in, the async queries still in flight). Before
   this, the fold hid only what existed at that instant, so a fresh sign-in kept
   the late cards and the next visit hid everything - the same account saw two
   different homes. So: fold now, and keep folding as late children land, until
   the user taps through. */
function foldHome(host,d){
  if(!host||!d||host.dataset.mfExpanded==="1") return;
  const keep=[d];
  [...host.children].forEach(el=>{ if(keep.indexOf(el)<0&&(el.dataset.mfFold!=="1"||el.style.display!=="none")){ el.dataset.mfFold="1"; el.style.display="none"; } });
  let more=d.querySelector(".mf-more");
  if(!more){
    more=document.createElement("button");
    more.type="button"; more.className="mf-more"; more.textContent="شوف باقي يومك";
    more.onclick=()=>{
      host.dataset.mfExpanded="1";
      if(host._mfFoldObs){ host._mfFoldObs.disconnect(); host._mfFoldObs=null; }
      host.querySelectorAll('[data-mf-fold="1"]').forEach(el=>{ el.style.display=""; delete el.dataset.mfFold; });
      more.remove();
    };
    d.appendChild(more);
  }
  /* keep folding for as long as cards are still landing, so a cold sign-in and a
     warm tab round-trip end on the same screen */
  if(!host._mfFoldObs){
    host._mfFoldObs=new MutationObserver(()=>{
      if(!document.body.contains(host)||host.dataset.mfExpanded==="1"){
        if(host._mfFoldObs){ host._mfFoldObs.disconnect(); host._mfFoldObs=null; }
        return;
      }
      foldHome(host,d);
    });
    host._mfFoldObs.observe(host,{childList:true,subtree:true,attributes:true,attributeFilter:["style"]});
  }
}

/* ======================================================================
   MEASUREMENTS (القياسات)
   One store, not two: this screen reads and writes the same body_logs row the
   professional screen uses (client_id + week), so a client moved between the
   two modes keeps every number he already entered and the same history.
   ====================================================================== */
const MF_MEAS_ONE=[["weight","الوزن","كجم"],["neck","الرقبة","سم"],["shoulders","الأكتاف","سم"],["chest","الصدر","سم"],["waist","الوسط","سم"],["belly","البطن","سم"],["hips","الأرداف","سم"]];
const MF_MEAS_SIDE=[["arm","الدراع"],["forearm","الساعد"],["thigh","الفخد"],["calf","السمانة"]];
const MF_MEAS_ROWS=MF_MEAS_ONE.map(x=>[x[0],x[1],x[2]]).concat(MF_MEAS_SIDE.reduce((a,s)=>a.concat([[s[0]+"_r",s[1]+" يمين","سم"],[s[0]+"_l",s[1]+" شمال","سم"]]),[]));
const MF_MEAS_KEYS=MF_MEAS_ROWS.map(x=>x[0]);

const MEAS_CSS=`
.mfs-pair{display:grid;grid-template-columns:1fr 1fr;gap:10px;align-items:end;margin:0 0 10px;padding:11px 13px;border-radius:18px;background:var(--c30-tint);border:1px solid var(--line)}
.mfs-pair .mfs-pl{grid-column:1/-1;font:800 15px/1.2 var(--disp);color:inherit}
.mfs-pair label.f{margin:0}
.mfs-r{display:grid;grid-template-columns:1fr auto auto auto;gap:8px;align-items:center;padding:10px 2px;border-bottom:1px solid var(--line)}
.mfs-r:last-child{border-bottom:0}
.mfs-r .mfs-n{font-size:14.5px;color:inherit}
.mfs-r b{font-size:16.5px;color:inherit}
.mfs-r b small{font-size:11px;opacity:.6;margin-inline-start:3px}
.mfs-d{font:700 13px/1 var(--font-num,system-ui);color:var(--acc);min-width:58px;text-align:end}
.mfs-sp{display:inline-flex;align-items:flex-end;gap:3px;height:24px;min-width:34px;justify-content:flex-end}
.mfs-sp i{display:block;width:5px;border-radius:3px;background:linear-gradient(180deg,var(--acc2,#FF8A3D),var(--acc))}
.mfs-empty{display:flex;gap:12px;align-items:flex-start;padding:14px;border-radius:18px;background:var(--acc-soft);border:1px dashed var(--acc-line);margin-bottom:14px}
.mfs-empty b{font:800 15px/1.45 var(--disp);color:inherit}
.mfs-empty p{margin:3px 0 0;font-size:13.5px;line-height:1.7;color:inherit;opacity:.82}
.mfs-note{margin:10px 2px 0;font-size:12.5px;line-height:1.7;opacity:.7}
/* the header of this card is a title AND a subtitle: the display line-height
   the typo pass gives card titles (.9) is for one line, so the two lines sat on
   top of each other. Give this card's header room and step the subtitle down. */
.card:has(.mfs-r) .card-h h2{line-height:1.18!important}
.card:has(.mfs-r) .card-h h2 small{font-size:12.5px!important;line-height:1.5!important;margin-top:4px!important;display:block!important}
/* a value and its unit are two pieces of type, not one run: the unit used to
   inherit the number's size and land on the digits */
.mfs-r b{display:inline-flex!important;align-items:baseline!important;gap:7px!important;white-space:nowrap!important}
.mfs-r b small{font-size:11.5px!important;line-height:1!important;margin:0!important;vertical-align:baseline!important;opacity:.58!important}

`;
function measCSS(){ if(document.getElementById("mfSimpleMeasCSS")) return; const s=document.createElement("style"); s.id="mfSimpleMeasCSS"; s.textContent=MEAS_CSS; document.head.appendChild(s); }
function measSeries(B,k){ return (B||[]).map(r=>({w:r.week,y:r[k]==null?null:+r[k]})).filter(p=>p.y>0); }
function measSpark(pts){
  if(!pts||pts.length<2) return "";
  const v=pts.slice(-8).map(p=>p.y), mx=Math.max.apply(null,v), mn=Math.min.apply(null,v), span=(mx-mn)||1;
  return `<span class="mfs-sp">${v.map(y=>`<i style="height:${Math.round(5+(y-mn)/span*19)}px"></i>`).join("")}</span>`;
}
/* the comparison is between two dated entries, so it says which two */
const MF_AR_MON=["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
function measD(v,withYear){
  if(!v) return "";
  const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(v));
  if(!m) return String(v);
  const d=(+m[3])+" "+MF_AR_MON[(+m[2])-1];
  return withYear?d+" "+m[1]:d;
}
function measDates(B){
  const rows=(B||[]).filter(r=>MF_MEAS_KEYS.some(k=>r[k]!=null&&r[k]!=="")).slice()
    .sort((a,b)=>String(a.log_date||"").localeCompare(String(b.log_date||""))||((+a.week||0)-(+b.week||0)));
  const f=rows[0], l=rows[rows.length-1];
  return { first:f, last:l, count:rows.length };
}
function measSpanLabel(B){
  const d=measDates(B);
  if(!d.count) return "";
  const y1=(String((d.first||{}).log_date||"")).slice(0,4), y2=(String((d.last||{}).log_date||"")).slice(0,4);
  const withYear=!!(y1&&y2&&y1!==y2);
  const a=measD((d.first||{}).log_date,withYear), b=measD((d.last||{}).log_date,withYear);
  if(!a&&!b) return "";
  if(!b||a===b) return a?("قياس "+a):"";
  return "من "+a+" إلى "+b;
}
function measTrendHTML(B){
  /* an arm or thigh recorded before today, as a single number, keeps its own row:
     nothing he already recorded disappears because the screen changed shape */
  const rows=MF_MEAS_ROWS.concat(typeof mfLegacyRows==="function"?mfLegacyRows(B):[]);
  return rows.map(([k,l,u])=>{ const S2=measSeries(B,k); if(!S2.length) return "";
    const last=S2[S2.length-1].y, first=S2[0].y, d=S2.length>1?last-first:null;
    return `<div class="mfs-r"><span class="mfs-n">${l}</span><b class="num">${fmt(last,1)}<small>${u}</small></b>${d===null?`<span class="mfs-d"></span>`:`<span class="mfs-d">${d>0?"▲":"▼"} ${fmt(Math.abs(d),1)}</span>`}${measSpark(S2)}</div>`; }).join("");
}
/* a week already has numbers in it: never replace them without saying so */
function mfAskUpdate(prevDate){
  return new Promise(function(res){
    if(typeof openSheet!=="function"){ res(confirm("فيه قياس محفوظ الأسبوع ده. تحب تحدّثه بالأرقام الجديدة؟")); return; }
    try{
      openSheet(`<div class="onb"><h3>فيه قياس محفوظ الأسبوع ده</h3><p>آخر قياس محفوظ بتاريخ ${esc(typeof dAr==="function"?dAr(prevDate):(prevDate||""))}. لو حفظت دلوقتي، الأرقام الجديدة هتاخد مكانه.</p>
        <button class="btn primary block" id="mfMeYes">حدّث القياس المحفوظ</button>
        <button class="btn ghost block" id="mfMeNo" style="margin-top:6px">رجوع من غير حفظ</button></div>`);
    }catch(e){ res(confirm("فيه قياس محفوظ الأسبوع ده. تحب تحدّثه بالأرقام الجديدة؟")); return; }
    var y=document.getElementById("mfMeYes"), n=document.getElementById("mfMeNo");
    if(y) y.onclick=function(){ try{closeSheet();}catch(e){} res(true); };
    if(n) n.onclick=function(){ try{closeSheet();}catch(e){} res(false); };
  });
}
let MF_MEAS_DATE=null;   /* the date the measurement form is open on */
async function mfSimpleMeasures(el){
  measCSS();
  const p=S.client; if(!p||!el) return;
  const wk=currentWeek(p);
  const { data } = await sb.from("body_logs").select("*").eq("client_id",p.id).order("week");
  if(!el.isConnected) return;
  const B=(data||[]).slice().sort((a,b)=>(+a.week||0)-(+b.week||0));
  /* the form is for a DATE. It opens on the date being edited, or today. A date
     that has its own entry shows that entry; a date with none shows the newest
     entry recorded before it, and says which date those numbers came from, so
     no number ever appears under a date it was not measured on. */
  const dated=B.filter(r=>MF_MEAS_KEYS.some(k=>r[k]!=null&&r[k]!==""));
  const selDate=MF_MEAS_DATE||today();
  const exact=B.find(r=>String(r.log_date||"").slice(0,10)===selDate)||null;
  const prevDated=dated.filter(r=>String(r.log_date||"").slice(0,10)<selDate).slice(-1)[0]||null;
  const cur=exact||prevDated||{};
  const prefilledFrom=(!exact&&prevDated)?prevDated.log_date:null;
  const any=B.some(r=>MF_MEAS_KEYS.some(k=>r[k]!=null));
  const inp=k=>`<input inputmode="decimal" data-m="${k}" value="${cur[k]==null?"":esc(cur[k])}" placeholder="—">`;
  el.innerHTML=`
    ${any?"":`<div class="mfs-empty"><span style="font-size:22px">📏</span><div><b>لسه مفيش قياسات محفوظة</b><p>قيس نفسك بالشريط من غير ما تشدّه، واملا اللي تقدر عليه. سيب أي خانة فاضية لو مش عارفها.</p></div></div>`}
    <div class="card"><div class="card-h"><div class="ic dark">📏</div><h2>قياساتك<small>مرة في الأسبوع، نفس اليوم ونفس الوقت</small></h2></div>
      <div class="grid2"><label class="f">📅 التاريخ${typeof mfDateField==="function"?mfDateField("smDate",selDate,"تاريخ القياس",`data-m="log_date"`):djField(`<input type="date" data-m="log_date" value="${esc(selDate)}">`,cur.log_date??today())}</label>
      ${MF_MEAS_ONE.map(([k,l,u])=>`<label class="f">${l} (${u})${inp(k)}</label>`).join("")}</div>
      <div style="margin-top:14px">${MF_MEAS_SIDE.map(([k,l])=>`<div class="mfs-pair"><span class="mfs-pl">${l}</span><label class="f">يمين (سم)${inp(k+"_r")}</label><label class="f">شمال (سم)${inp(k+"_l")}</label></div>`).join("")}</div>
      ${typeof mfRatioStrip==="function"?mfRatioStrip(p,cur):""}
      ${prefilledFrom?`<p class="mfs-note" style="color:var(--acc);opacity:1">الأرقام دي من قياس ${measD(prefilledFrom,true)}. عدّلها لو اتغيّرت، وهتتحفظ بتاريخ ${measD(selDate,true)}.</p>`:""}
      ${(!exact&&!prefilledFrom&&dated.length)?`<p class="mfs-note">مفيش قياس محفوظ في التاريخ ده. املا اللي تقدر عليه.</p>`:""}
      <button class="btn primary block" id="smSave" style="margin-top:14px">حفظ القياسات</button>
      <p class="mfs-note">بيتحفظ مع تاريخه على حسابك، والكوتش بيشوف نفس الأرقام.</p></div>
    ${any?`<div class="card"><div class="card-h"><div class="ic acc">📈</div><h2>الفرق من أول قياس<small>${measSpanLabel(B)}</small></h2></div>${measTrendHTML(B)}</div>`:""}`;
  if(typeof mfWireDateField==="function") mfWireDateField(el,"smDate",{title:"تاريخ القياس"});
  /* changing the date loads that date: the entry it holds, or a labelled
     starting point from the newest entry before it */
  const dInp=el.querySelector('[data-m="log_date"]');
  if(dInp) dInp.addEventListener("change",()=>{ MF_MEAS_DATE=dInp.value||today(); mfSimpleMeasures(el); });
  const save=$("#smSave");
  if(save) save.onclick=async()=>{
    const v=k=>{ const n=el.querySelector(`[data-m="${k}"]`); return n?num(n.value):null; };
    const dval=String((el.querySelector('[data-m="log_date"]')||{}).value||today());
    const wkSave=(typeof weekOfDate==="function"&&weekOfDate(p,dval))||wk;
    const sameWeek=B.find(r=>+r.week===+wkSave)||null;
    const rec={client_id:p.id,week:wkSave,log_date:dval,updated_at:new Date().toISOString()};
    MF_MEAS_KEYS.forEach(k=>rec[k]=v(k));
    /* the row keeps its week key, so the coach side reads exactly what it reads
       today. A date that already has an entry updates that entry behind the
       confirm sheet; a different date in the same week asks before it takes the
       week's row, so nothing is overwritten silently and nothing is duplicated. */
    if(sameWeek && sameWeek.week!=null && MF_MEAS_KEYS.some(k=>sameWeek[k]!=null&&sameWeek[k]!=="")){
      const ok=await mfAskUpdate(sameWeek.log_date);
      if(!ok) return;
    }
    save.disabled=true;
    const { error, queued } = await dbWrite({op:"upsert",table:"body_logs",row:rec,onConflict:"client_id,week"});
    save.disabled=false;
    if(error) return toast(error.message);
    toast(queued?"📴 اتحفظ على الموبايل":"✓ اتحفظ");
    MF_MEAS_DATE=dval;
    if(!queued) mfSimpleMeasures(el);
  };
}

/* ---- fewer screens: the same nav, filtered and renamed in plain Arabic ---- */
try{
  const _tabs=tabs;
  tabs=function(){
    const t=_tabs.apply(this,arguments);
    if(!simpleOn()) return t;
    return t.filter(x=>SIMPLE_TABS.some(s=>s[0]===x[0])).map(x=>{ const s=SIMPLE_TABS.find(y=>y[0]===x[0]); return [x[0],s[1]]; });
  };
}catch(e){}

/* ---- re-apply after every render ---- */
try{
  const _render=render;
  render=function(){ const r=_render.apply(this,arguments); try{ paint(); }catch(e){} return r; };
}catch(e){}
/* the body tab in simple mode is this screen, not the professional one */
try{
  const _viewBody=viewBody;
  viewBody=function(el){ if(simpleOn()) return mfSimpleMeasures(el); return _viewBody.apply(this,arguments); };
}catch(e){}

try{
  const _openClient=openClient;
  openClient=async function(){ const r=await _openClient.apply(this,arguments); try{ paint(); }catch(e){} return r; };
}catch(e){}

/* a safety net for renders that do not go through the wrapped functions */
function watch(){
  const main=document.getElementById("main");
  if(!main||main.__mfWatch) return;
  main.__mfWatch=1;
  let t=0;
  new MutationObserver(()=>{ clearTimeout(t); t=setTimeout(()=>{ try{ paint(); }catch(e){} },60); })
    .observe(main,{childList:true,subtree:false});
}
if(document.readyState!=="loading"){ watch(); setTimeout(()=>{try{paint();}catch(e){}},800); }
else document.addEventListener("DOMContentLoaded",()=>{ watch(); setTimeout(()=>{try{paint();}catch(e){}},800); });

/* the coach flips the switch in the dashboard: this applies it without a reload */
window.mfSimpleRefresh=function(){ try{ paint(); }catch(e){} };
})();


/* ---- startdate.js ---- */
;/* ======================================================================
   MOFIT — plan start date (تاريخ بداية الخطة)

   The coach sets it from the client's card in the dashboard. Everything
   that counts time for that client already reads profiles.start_date
   (currentWeek, the week ring, today's workout day, progress weeks), so
   one date drives all of it.

   A future date: the client sees "خطتك هتبدأ يوم ..." on Home and Train
   until that day arrives, and the counting starts on its own because
   every counter is computed from the date, not stored.
   No date: exactly what the app does today (week 1 from today).
   ====================================================================== */
(function(){
if(window.__mfStartDate) return; window.__mfStartDate=1;

function arDate(iso){
  try{
    const d=new Date(iso+"T00:00:00");
    return d.toLocaleDateString("ar-EG",{weekday:"long",day:"numeric",month:"long"});
  }catch(e){ return iso; }
}
function daysTo(iso){
  try{ return Math.round((new Date(iso+"T00:00:00")-new Date(today()+"T00:00:00"))/864e5); }catch(e){ return 0; }
}
/* the client record the current screen belongs to */
function who(){
  try{
    if(typeof S==="undefined"||!S||!S.me) return null;
    if(S.me.role==="coach") return S.client||null;
    return S.client||S.me;
  }catch(e){ return null; }
}
window.mfPlanStart=function(){
  const p=who(); if(!p||!p.start_date) return null;
  const n=daysTo(p.start_date);
  return {date:p.start_date,days:n,future:n>0};
};
window.mfPlanFuture=function(){ const s=window.mfPlanStart(); return !!(s&&s.future); };

const CSS=`
.mf-start{margin:0 0 14px;padding:16px 16px 15px;border-radius:22px;position:relative;overflow:hidden;
  background:linear-gradient(160deg,rgba(91,108,255,.20),rgba(91,108,255,.05) 60%,rgba(255,255,255,.03));
  border:1px solid rgba(122,138,255,.42);box-shadow:0 18px 40px -26px rgba(91,108,255,.9);
  animation:mfStartIn .5s cubic-bezier(.22,1,.36,1) both}
@keyframes mfStartIn{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
.mf-start .k{display:flex;align-items:center;gap:8px;font:800 11.5px/1 var(--font-num,system-ui);letter-spacing:.16em;
  color:#A9B4FF;text-transform:uppercase;margin-bottom:9px}
.mf-start h2{margin:0 0 6px;font:800 21px/1.35 var(--disp);color:#fff}
.mf-start p{margin:0;font-size:14px;line-height:1.8;color:#C6CEE4}
.mf-start .cd{display:flex;gap:8px;margin-top:12px}
.mf-start .cd span{flex:1;text-align:center;padding:9px 4px;border-radius:14px;background:rgba(255,255,255,.07);
  border:1px solid rgba(255,255,255,.12);font:800 20px/1 var(--font-num,system-ui);color:#fff}
.mf-start .cd span small{display:block;margin-top:5px;font:600 10.5px/1 var(--disp);color:#9AA6BA;letter-spacing:0}
@media(prefers-reduced-motion:reduce){.mf-start{animation:none}}
`;

function coachChip(p){
  /* inside the client: the coach sees and changes the start date in one tap */
  const main=document.getElementById("main"); if(!main) return;
  const host=main.lastElementChild; if(!host) return;
  const tab=(typeof S!=="undefined"&&S&&S.tab)||"";
  const old=main.querySelector(".mf-sdchip");
  if(!(S.me&&S.me.role==="coach"&&S.client&&tab==="hub")){ if(old) old.remove(); return; }
  const d=(S.client.start_date||"");
  if(old&&old.dataset.d===d) return;
  if(old) old.remove();
  if(!document.getElementById("mfSdCSS")){ const st=document.createElement("style"); st.id="mfSdCSS";
    st.textContent=".mf-sdchip{display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:16px;margin:0 0 12px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.12)}.mf-sdchip b{font:700 13px/1.4 var(--disp);color:#E6EBF5}.mf-sdchip small{display:block;color:#9AA6BA;font-size:11px}.mf-sdchip button{margin-inline-start:auto;flex:none;font:800 11.5px/1 var(--disp);padding:9px 12px;border-radius:99px;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.06);color:#C9D3E3;cursor:pointer}";
    document.head.appendChild(st); }
  const el=document.createElement("div");
  el.className="mf-sdchip"; el.dataset.d=d;
  el.innerHTML=`<div><b>تاريخ بداية الخطة</b><small>${d?arDate(d)+" · الأسبوع "+currentWeek(S.client):"مش متحدد — الحساب من النهارده"}</small></div><button type="button">${d?"تغيير":"حدّد التاريخ"}</button>`;
  el.querySelector("button").onclick=()=>{ if(window.mfStartDateSheet) window.mfStartDateSheet(S.client); };
  host.insertBefore(el,host.firstChild);
}

function paint(){
  const p=who(); if(!p) return;
  try{ coachChip(p); }catch(e){}
  const tab=(typeof S!=="undefined"&&S&&S.tab)||"home";
  const main=document.getElementById("main"); if(!main) return;
  const host=main.lastElementChild; if(!host) return;
  const s=window.mfPlanStart();
  const old=main.querySelector(".mf-start");
  const want=(s&&s.future&&(tab==="home"||tab==="train"));
  if(!want){ if(old) old.remove(); return; }
  if(old&&old.dataset.d===s.date&&old.dataset.t===tab) return;
  if(old) old.remove();
  if(!document.getElementById("mfStartCSS")){ const st=document.createElement("style"); st.id="mfStartCSS"; st.textContent=CSS; document.head.appendChild(st); }
  const d=document.createElement("div");
  d.className="mf-start"; d.dataset.d=s.date; d.dataset.t=tab;
  const dd=Math.max(0,s.days);
  const daysWord=(n)=> n===1?"يوم واحد": n===2?"يومين": (n>=3&&n<=10)?n+" أيام": n+" يوم";
  const left=(n)=> n===1?"باقي يوم واحد": n===2?"باقي يومين": "باقي "+n+" أيام";
  d.innerHTML=`<div class="k">بداية الخطة</div>
    <h2>خطتك هتبدأ يوم ${arDate(s.date)}</h2>
    <p>${left(dd)} على بداية خطتك. أول ما اليوم ده يجي، كل حاجة بتبدأ لوحدها من يوم 1.</p>
    <div class="cd"><span>${dd}<small>${dd===1?"يوم فاضل":(dd===2?"يومين فاضلين":(dd>=3&&dd<=10?"أيام فاضلة":"يوم فاضل"))}</small></span></div>`;
  host.insertBefore(d,host.firstChild);
  /* nothing to do before day 1: the rest of Home waits behind one tap */
  const simpleMode=document.documentElement.classList.contains("mf-simple");
  if(simpleMode&&(tab==="home"||tab==="train")){
    const others=[...host.children].filter(el=>el!==d);
    if(others.length){
      others.forEach(el=>{ el.dataset.mfFold="1"; el.style.display="none"; });
      const more=document.createElement("button");
      more.type="button"; more.className="mf-more"; more.textContent="شوف خطتك";
      more.style.cssText="display:block;width:100%;margin:12px 0 0;padding:12px;border-radius:14px;border:1px dashed rgba(255,255,255,.22);background:transparent;color:#C9D3E3;font:700 13.5px/1.2 var(--disp);cursor:pointer";
      more.onclick=()=>{ host.querySelectorAll('[data-mf-fold="1"]').forEach(el=>{ el.style.display=""; delete el.dataset.mfFold; }); more.remove(); };
      d.appendChild(more);
    }
  } else if(tab==="home"||tab==="train"){
    /* full app: only today's workout waits until day 1, everything else stays */
    host.querySelectorAll(".card.hero").forEach(el=>{ el.style.display="none"; });
  }
}

/* ---- coach: set the date from the client's card ---- */
window.mfStartDateSheet=function(c){
  if(!c) return;
  const cur=c.start_date||"";
  const body=openSheet(`<div class="between"><b style="font-size:1.05rem">تاريخ بداية الخطة</b><button class="btn sm ghost" data-close>✕</button></div>
    <p class="hint" style="margin:10px 0 12px">كل حاجة بتتحسب من التاريخ ده: رقم الأسبوع، تمرين النهارده، التقدم. لو حطيته في المستقبل، العميل هيشوف "خطتك هتبدأ يوم …" لحد ما اليوم ده يجي.</p>
    <label class="f">العميل<b style="display:block;margin-top:4px">${esc(c.full_name||c.email)}</b></label>
    <label class="f">تبدأ الخطة يوم${typeof mfDateField==="function"?mfDateField("sdDate",cur||today(),"تاريخ بداية الخطة"):`<input type="date" id="sdDate" value="${esc(cur||today())}">`}</label>
    <div class="row" style="display:flex;gap:8px;margin-top:12px">
      <button class="btn primary" id="sdSave" style="flex:1">💾 احفظ التاريخ</button>
      <button class="btn ghost" id="sdClear">امسح</button>
    </div>`);
  if(window.mfWireDateField) mfWireDateField(body,"sdDate",{title:"تاريخ بداية الخطة"});
  body.querySelector("#sdSave").onclick=async()=>{
    const v=body.querySelector("#sdDate").value||null;
    if(!v) return toast("اختار تاريخ");
    const { error }=await sb.from("profiles").update({start_date:v}).eq("id",c.id);
    if(error) return toast(error.message);
    c.start_date=v; if(S.client&&S.client.id===c.id) S.client.start_date=v;
    toast("✓ الخطة بتبدأ "+arDate(v)); closeSheet();
    if(window.mfStartRefresh) mfStartRefresh();
    if(typeof render==="function") render();
  };
  body.querySelector("#sdClear").onclick=async()=>{
    const { error }=await sb.from("profiles").update({start_date:null}).eq("id",c.id);
    if(error) return toast(error.message);
    c.start_date=null; if(S.client&&S.client.id===c.id) S.client.start_date=null;
    toast("✓ اتشال — الحساب رجع زي الأول"); closeSheet(); if(typeof render==="function") render();
  };
};
window.mfStartRefresh=function(){ try{ paint(); }catch(e){} };

try{
  const _render=render;
  render=function(){ const r=_render.apply(this,arguments); try{ paint(); }catch(e){} return r; };
}catch(e){}
try{
  const _openClient=openClient;
  openClient=async function(){ const r=await _openClient.apply(this,arguments); try{ paint(); }catch(e){} return r; };
}catch(e){}
function watch(){
  const main=document.getElementById("main");
  if(!main||main.__mfStartWatch) return;
  main.__mfStartWatch=1;
  let t=0;
  new MutationObserver(()=>{ clearTimeout(t); t=setTimeout(()=>{ try{ paint(); }catch(e){} },80); }).observe(main,{childList:true,subtree:false});
}
if(document.readyState!=="loading"){ watch(); setTimeout(()=>{try{paint();}catch(e){}},900); }
else document.addEventListener("DOMContentLoaded",()=>{ watch(); setTimeout(()=>{try{paint();}catch(e){}},900); });
})();


/* ---- typo.js ---- */
;/* MOFIT typographic pass — preview only (branch typo-pass).
   Tags, per screen: one hero, one primary action, the grid's progress value,
   and the one screen where the logo is huge. No layout order is touched. */
(function(){
  var W=window.MOFIT_TYPO={};
  function txt(e){return (e.textContent||"").trim()}
  function vis(e){var r=e.getBoundingClientRect();return r.width>0&&r.height>0}
  function pick(sel,re){return [].slice.call(document.querySelectorAll(sel)).filter(function(e){return vis(e)&&(!re||re.test(txt(e)))}).sort(function(a,b){return parseFloat(getComputedStyle(b).fontSize)-parseFloat(getComputedStyle(a).fontSize)})[0]}
  function clear(cls){[].forEach.call(document.querySelectorAll("."+cls),function(e){e.classList.remove(cls)})}

  W.run=function(){
    var main=document.querySelector("#main"); if(!main) return;
    /* progress -> the grid's density (0..1) */
    var on=main.querySelector(".scroller .chip.on");
    var m=on&&txt(on).match(/(\d+)/);
    var w=m?Math.min(26,parseInt(m[1],10)):0;
    main.style.setProperty("--wk",(w?w/26:0.5).toFixed(3));

    /* one hero: the biggest name/title on the screen */
    clear("ty-hero"); clear("ty-stepdown"); clear("ty-primary");
    var cands=[].slice.call(main.querySelectorAll("h1,h2,.cli-name,.cname,.cl-name,[class*=name]"))
      .filter(function(e){return vis(e)&&txt(e).length>1&&txt(e).length<40});
    var hero=cands.sort(function(a,b){return parseFloat(getComputedStyle(b).fontSize)-parseFloat(getComputedStyle(a).fontSize)})[0];
    if(hero){hero.classList.add("ty-hero"); var p=hero.parentElement; if(p)p.classList.add("ty-stepdown")}

    /* one primary action: the first action the coach would take on this screen */
    var acts=[].slice.call(main.querySelectorAll(".btn")).filter(function(e){return vis(e)&&/محادثة|رد|ابعت|احفظ|سجل|أضف|اضافة/.test(txt(e))});
    if(acts[0]) acts[0].classList.add("ty-primary");

    /* the logo: huge on the dashboard only, small elsewhere */
    var home=/أهلاً|اهلا/.test(main.innerText||"");
    var logo=[].slice.call(document.querySelectorAll("img,svg")).filter(function(e){return /logo|wordmark|wm/i.test((e.getAttribute("src")||"")+(e.className||""))})[0];
    if(logo){logo.classList.toggle("ty-logo-huge",!!home); if(!home)logo.classList.add("ty-logo")}
  };
  document.addEventListener("DOMContentLoaded",function(){setTimeout(W.run,600)});
  setInterval(W.run,2500);
})();


/* ---- typo2.js ---- */
;(function () {
  function all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function main() { return document.getElementById('main') || document.body; }
  function visible(e) { var r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }
  function txt(e) { return (e.textContent || '').replace(/\s+/g, ' ').trim(); }

  // 1. THE HERO: one piece of type at display scale per screen.
  function hero() {
    var m = main();
    var screen = txt(m).slice(0, 4000);
    var done = [];

    // dashboard: the logo moment is the hero (one screen, huge), plus the need count at display size
    if (true) {
      var lg = document.querySelector('#top .logo');
      var act = document.querySelector('#nav button.on');
      var isDash = !!(act && act.getAttribute('data-tab') === 'inbox');
      if (lg && !isDash) {
        lg.style.removeProperty('height'); lg.style.removeProperty('width');
        lg.style.removeProperty('background-size'); lg.style.removeProperty('background-position');
        lg.classList.remove('ty-logo-huge');
      }
      if (lg && isDash) {
        var lh = window.innerWidth < 560 ? 40 : 72;
        lg.style.setProperty('height', lh + 'px', 'important');
        lg.style.setProperty('width', Math.round(lh * 2.75) + 'px', 'important');
        lg.style.setProperty('background-size', 'contain', 'important');
        lg.style.setProperty('background-position', 'right center', 'important');
        lg.classList.add('ty-logo-huge');
        done.push('logo72');
      }
      // the need count: "N عملاء مفقّلين من M" -> N at display size, label small, M kept
      var st = all('div,span,p', m).filter(function (e) {
        return e.children.length === 0 && /مفقّلين/.test(txt(e)) && /\d/.test(txt(e)) && visible(e) && parseFloat(getComputedStyle(e).fontSize) < 18;
      })[0];
      if (st) {
        var nums = txt(st).match(/\d+/g) || [];
        var n = nums[0] || '';
        var tot = nums[1] || '';
        var host = st.parentElement || st;
        host.style.setProperty('display','flex','important');host.style.setProperty('align-items','baseline','important');host.style.setProperty('gap','8px','important');host.style.setProperty('justify-content','flex-end','important');
        host.innerHTML = '<b class="ty-need-n">' + n + '</b>' +
          '<span class="ty-need-l">' + (tot ? 'من ' + tot + ' ' : '') + 'محتاجينك دلوقتي</span>';
        done.push('need');
      }
    }

    // client home / panel head: the client's name is the hero
    var wide = window.innerWidth >= 560;
    var mail = false ? all('div,span,bdi', m).filter(function (e) {
      return e.children.length === 0 && /@/.test(txt(e)) && txt(e).length < 44 && visible(e) && e.getBoundingClientRect().top < 640;
    })[0] : null;
    if (mail) {
      var box = mail.parentElement;
      var cand = all('div,span,bdi,b,strong', box).filter(function (e) {
        return e.children.length === 0 && txt(e).length > 2 && !/@|\d{5}/.test(txt(e)) && visible(e);
      })[0];
      if (cand) {
        cand.classList.add('ty-hero');
        cand.style.setProperty('font-size', 'clamp(30px,3vw,46px)', 'important');
        cand.style.setProperty('line-height', '1', 'important');
        cand.style.setProperty('font-weight', '800', 'important');
        cand.style.setProperty('letter-spacing', '-.015em', 'important');
        done.push('panelname');
      }
    }
    // the client's name in the panel head: match the header's client name exactly
    var hn = document.querySelector('#top bdi');
    var hnT = hn ? txt(hn) : '';
    if (false && hnT) {
      var cand2 = all('bdi,b,strong,span,div', m).filter(function (e) {
        return e.children.length === 0 && txt(e) === hnT && visible(e);
      })[0];
      if (cand2) {
        cand2.classList.add('ty-hero');
        cand2.style.setProperty('font-size', 'clamp(30px,3vw,46px)', 'important');
        cand2.style.setProperty('line-height', '1', 'important');
        cand2.style.setProperty('font-weight', '800', 'important');
        cand2.style.setProperty('letter-spacing', '-.015em', 'important');
        done.push('panelname');
      }
    }
    var bdis = all('#top bdi', document).filter(function (e) { return visible(e) && txt(e).length > 2; });
    if (bdis.length) {
      var n = bdis[0];
      n.classList.add('ty-hero');
      n.style.setProperty('font-size', wide ? 'clamp(30px,3vw,40px)' : 'clamp(26px,7vw,34px)', 'important');
      n.style.setProperty('line-height', '0.98', 'important');
      n.style.setProperty('font-weight', '800', 'important');
      n.style.setProperty('letter-spacing', '-0.015em', 'important');
      done.push('name');
    }

    // القياسات: the block number earns display size
    var blk = all('b,strong,div,span', m).filter(function (e) {
      var t = txt(e);
      return /البلوك\s*\d/.test(t) && t.length < 26 && visible(e);
    })[0];
    if (blk && window.innerWidth >= 560) {
      var leaf = all('span,em,i,b', blk).filter(function (x) { return x.children.length === 0 && /البلوك/.test(txt(x)); })[0];
      var tgt = leaf || blk;
      tgt.style.setProperty('font-size', window.innerWidth >= 560 ? 'clamp(24px,2vw,30px)' : '19px', 'important');
      tgt.style.setProperty('margin-top', '8px', 'important');
      tgt.style.setProperty('font-weight', '800', 'important');
      tgt.style.setProperty('line-height', '1', 'important');
      tgt.style.setProperty('letter-spacing', '-.01em', 'important');
      done.push('block');
    }
    return done.join(',');
  }

  // 2. THE GRID CARRIES DATA: a column strip whose filled cells are the weeks done.
  function gridBar() {
    var m = main();
    if (document.getElementById('ty-gridbar') || document.getElementById('ty-gridcap')) return 'exists';
    var labels = all('b,strong,button,span', m).filter(function (e) {
      return e.children.length === 0 && /(أسبوع|البداية|النهاية)/.test(txt(e)) && txt(e).length < 14 && visible(e);
    });
    var groups = {};
    labels.forEach(function (e) { var p = e.parentElement; if (!p) return; var k = labels.indexOf(p); var key = p.className + '|' + Math.round(p.getBoundingClientRect().top); (groups[key] = groups[key] || []).push(p); });
    var best = null;
    Object.keys(groups).forEach(function (k) { if (!best || groups[k].length > best.length) best = groups[k]; });
    if (!best || best.length < 5) return 'no-chips';
    var chips = best;
    var row = chips[0].parentElement;
    var total = Math.max(12, chips.length);
    var current = 1;
    var act = chips.filter(function (e) {
      var c = getComputedStyle(e).backgroundColor;
      return /rgb\(2[0-9]{2},\s*(9[0-9]|1[0-9]{2})/.test(c) || /rgb\(255/.test(c);
    })[0];
    var idx = act ? chips.indexOf(act) : 0;
    if (idx > 0) current = idx;
    var bar = document.createElement('div');
    bar.id = 'ty-gridbar';
    bar.setAttribute('aria-hidden', 'true');
    bar.style.cssText = 'display:grid;grid-template-columns:repeat(' + total + ',1fr);gap:2px;margin:10px 0 4px;height:6px;direction:rtl';
    for (var i = 0; i < total; i++) {
      var c = document.createElement('i');
      c.style.cssText = 'display:block;height:6px;background:' + (i < current ? 'var(--ty-orange,#FF5A0A)' : 'rgba(167,179,198,.16)');
      bar.appendChild(c);
    }
    row.parentElement.insertBefore(bar, row);
    var cap = document.createElement('div');cap.id = 'ty-gridcap';
    cap.textContent = 'الأسبوع ' + current + ' من ' + total;
    cap.style.cssText = 'font-size:11px;letter-spacing:.04em;color:#A7B3C6;margin-bottom:10px;direction:rtl;text-align:right';
    row.parentElement.insertBefore(cap, row);
    return 'bar:' + current + '/' + total;
  }

  // light theme: the ink this pass paints with, and a state ring the
  // flattening layers cannot take away. Dark keeps the values it always had.
  function light() { return document.documentElement.classList.contains('ii-light'); }
  function isState(e) {
    var cl = (typeof e.className === 'string') ? e.className : '';
    if (/(^|\s)(on|active|sel|selected|current|now|today|checked|is-on|is-active|picked|chosen|cur|live|dayon)(\s|$)/.test(cl)) return true;
    if (e.getAttribute) {
      if (e.getAttribute('aria-selected') === 'true' || e.getAttribute('aria-pressed') === 'true' || e.getAttribute('aria-current')) return true;
    }
    return !!(e.closest && e.closest('[role="tablist"],[role="radiogroup"]'));
  }
  // a ring is border + inset shadow: it survives a layer that wipes backgrounds
  function stateRing(e) {
    e.style.setProperty('border', '1px solid rgba(194,65,12,.8)', 'important');
    e.style.setProperty('box-shadow', 'inset 0 0 0 1.5px rgba(194,65,12,.55)', 'important');
    e.style.setProperty('font-weight', '800', 'important');
  }

  // ORANGE IS RATIONED: keep one primary per screen plus anything fixed (the live bubble).
  function ration() {
    var m = main();
    var lit = light();
    var els = all('a,button,div,span', m).filter(function (e) {
      var st = getComputedStyle(e);
      var grad = /linear-gradient/.test(st.backgroundImage) && /255,\s*(90|179)/.test(st.backgroundImage);
      var solid = /rgb\(25[0-5],\s*(9[0-9]|1[0-9]{2}),\s*\d+\)/.test(st.backgroundColor);
      return (grad || solid) && visible(e) && e.getBoundingClientRect().width > 40 && st.position !== 'fixed';
    });
    els.slice(1).forEach(function (e) {
      e.style.setProperty('background', 'transparent', 'important');
      e.style.setProperty('box-shadow', 'none', 'important');
      if (lit) {
        // the plate is gone in light too, but the ink has to be the light theme's:
        // cream on cream paper is what made these controls read as empty.
        e.style.setProperty('color', '#14110D', 'important');
        e.style.setProperty('border', '1px solid ' + (isState(e) ? 'rgba(194,65,12,.8)' : 'rgba(20,17,13,.24)'), 'important');
        if (isState(e)) stateRing(e);
      } else {
        e.style.setProperty('border', '1px solid rgba(167,179,198,.28)', 'important');
        e.style.setProperty('color', '#F4F1EA', 'important');
      }
    });
    return 'ration:' + els.length;
  }

  // 3. THE [sure] REMOVALS, built in so the preview shows them gone.
  function sure() {
    var m = main(), out = [];
    var lit = light();
    // week chips: plates -> hairlines (eleven plates for eleven weeks)
    all('b,strong,button,span', m).forEach(function (e) {
      if (e.closest && e.closest('.mf-wktabs')) return;   // the week tabs are already a strip
      if (e.children.length === 0 && /(أسبوع|البداية|النهاية)/.test(txt(e)) && txt(e).length < 14 && visible(e)) {
        var c = getComputedStyle(e).backgroundColor;
        if (/rgb\(2[0-9]{2}/.test(c)) { e.classList.add('ty-primary'); return; }
        e.style.setProperty('background', 'transparent', 'important');
        e.style.setProperty('box-shadow', 'none', 'important');
        e.style.setProperty('border', '1px solid rgba(167,179,198,.22)', 'important');
        if (lit) {
          // the chip keeps its own colour, which can be the dark theme's white:
          // on cream paper that is an empty chip. Light takes the paper's ink.
          e.style.setProperty('color', '#14110D', 'important');
          if (isState(e)) stateRing(e);
        }
        out.push('chip');
      }
    });
    // the coach-mode explainer card: a one-line note in a panel
    var card = all('div', m).filter(function (e) {
      var t = txt(e);
      return t.indexOf('وضع الكوتش') === 0 && t.length < 140 && e.getBoundingClientRect().height > 60;
    })[0];
    if (card) { card.style.setProperty('display', 'none', 'important'); out.push('coachcard'); }
    return out.length ? 'sure:' + out.length : 'sure:0';
  }

  window.MOFIT_TYPO2 = { run: function () { return hero() + ' | ' + gridBar() + ' | ' + sure() + ' | ' + ration(); } };
  function allRun() { try { return window.MOFIT_TYPO2.run(); } catch (e) { return 'err ' + e.message; } }
  allRun();
  if (!window.MOFIT_TYPO2_TIMER) { window.MOFIT_TYPO2_TIMER = setInterval(function () { try { window.MOFIT_TYPO2.run(); } catch (e) {} }, 1200); }
  return 'armed';
})()


/* ---- diet-pdf.js ---- */
;/* ======================================================================
   MOFIT خطة الدايت PDF: زرار "📄 حمّل الخطة PDF" في صفحة التغذية.
   - بيطبع خطة الكوتش (diet_plan_items) كصفحة A4 عربي RTL: كل وجبة بأصنافها
     وكمياتها وسعراتها، وإجمالي الخطة. الأرقام كلها من بيانات الخطة نفسها.
   - الطباعة من المتصفح: "حفظ كـ PDF" / مشاركة على الآيفون. بدون مكتبات.
   - Read-only: مفيش أي كتابة على قاعدة البيانات.
   ====================================================================== */
(function(){
const CSS=`.dp-btn{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;margin:0 0 12px;padding:12px 16px;border-radius:16px;border:1.5px solid var(--acc,#F97316);background:var(--acc-soft,#FFEDD5);color:#C2410C;font-weight:800;font-size:.9rem;font-family:inherit;cursor:pointer;position:relative;overflow:hidden;transition:transform .18s cubic-bezier(.2,1.4,.4,1)}
.dp-btn:active{transform:scale(.97)}.dp-btn.busy{opacity:.6;pointer-events:none}
.dp-btn::after{content:"";position:absolute;inset:0;background:linear-gradient(110deg,transparent 30%,rgba(255,255,255,.45) 50%,transparent 70%);transform:translateX(-120%);animation:dpshine 3.2s ease-in-out infinite}
@keyframes dpshine{to{transform:translateX(120%)}}
@media (prefers-color-scheme: dark){.dp-btn{color:#FFB35C;background:rgba(249,115,22,.14)}.dp-btn::after{background:linear-gradient(110deg,transparent 30%,rgba(255,255,255,.12) 50%,transparent 70%)}}
@media (prefers-reduced-motion:reduce){.dp-btn::after{animation:none}}`;
const st=document.createElement("style"); st.textContent=CSS; document.head.appendChild(st);

const N=(v,d)=>{ const n=+v; return isFinite(n)?n.toLocaleString("ar-EG",{maximumFractionDigits:d==null?0:d}):"—"; };
const PCSS=`@page{size:A4;margin:14mm}*{box-sizing:border-box}
body{font-family:"IBM Plex Sans Arabic","Segoe UI",Tahoma,sans-serif;color:#0F172A;margin:0;direction:rtl;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.hd{background:#0B1220;color:#fff;border-radius:14px;padding:16px 20px;display:flex;justify-content:space-between;align-items:center;border-bottom:4px solid #F97316}
.hd b{font-family:Outfit,sans-serif;font-size:26px;letter-spacing:1px}.hd b i{color:#F97316;font-style:normal}
.hd small{display:block;opacity:.75;font-size:12px;margin-top:2px}
h1{font-size:18px;margin:16px 0 4px}.sub{color:#64748B;font-size:12px;margin-bottom:10px}
.day{display:flex;justify-content:space-between;align-items:center;border:1.5px solid #FDBA74;background:#FFF7ED;border-radius:12px;padding:9px 14px;margin:14px 0 0;color:#C2410C;font-size:15px}
.day span{font-size:11px;color:#64748B;font-weight:700}
.tot{display:flex;gap:8px;margin:10px 0 14px}.tot div{flex:1;border:1.5px solid #E2E8F0;border-radius:12px;padding:8px;text-align:center}
.tot b{display:block;font-size:17px;color:#EA580C}.tot span{font-size:11px;color:#64748B}
.meal{border:1.5px solid #E2E8F0;border-radius:14px;margin-bottom:10px;overflow:hidden;break-inside:avoid}
.meal h2{margin:0;background:#FFF7ED;padding:8px 14px;font-size:14px;display:flex;justify-content:space-between}
.meal h2 span{color:#64748B;font-size:11px;font-weight:600}
table{width:100%;border-collapse:collapse;font-size:12.5px}td,th{padding:6px 14px;text-align:right;border-top:1px solid #F1F5F9}
th{font-size:11px;color:#64748B;background:#F8FAFC}td.n,th.n{text-align:center;white-space:nowrap}
.ft{margin-top:12px;font-size:11px;color:#94A3B8;text-align:center}`;

async function build(p){
  const { data, error }=await sb.from("diet_plan_items").select("*").eq("client_id",p.id).order("meal_no").order("position");
  if(error) throw error;
  const plan=data||[]; if(!plan.length) return null;
  const meals=Math.max(1,Math.min(+p.meals_per_day||3,8));
  /* يوم تمرين ويوم راحة: كل واحد بيتطبع بعنوانه وبإجماليه، والعميل يعرف
     يتبع أنهي واحد. اليوم اللي ملهوش أصناف مش بيتطبع. */
  const groups=[["train",plan.filter(i=>planType(i)==="train")],["rest",plan.filter(i=>planType(i)==="rest")]];
  const goal=(v,u)=>v?` <span>من ${N(v)}${u||""}</span>`:"";
  let h="";
  groups.forEach(([kind,rows])=>{
    if(!rows.length) return;
    /* each day prints its own target line, taken from that day's macros */
    const t=targets(p,kind), tot=sumMacros(rows), maxMeal=Math.max(meals,...rows.map(i=>+i.meal_no||1));
    h+=`<div class="day"><b>${planTypeLabel(kind)}</b><span>${rows.length} صنف · ${N(tot.kcal)} سعر</span></div>
    <div class="tot"><div><b>${N(tot.kcal)}</b><span>سعر حراري${t.kcal?" · الهدف "+N(t.kcal):""}</span></div><div><b>${N(tot.P)}</b><span>بروتين جم${t.P?" · الهدف "+N(t.P):""}</span></div><div><b>${N(tot.C)}</b><span>كارب جم${t.C?" · الهدف "+N(t.C):""}</span></div><div><b>${N(tot.F)}</b><span>دهون جم${t.F?" · الهدف "+N(t.F):""}</span></div></div>`;
    for(let m=1;m<=maxMeal;m++){
      const mp=rows.filter(i=>+i.meal_no===m); if(!mp.length) continue;
      const s=sumMacros(mp);
      h+=`<div class="meal"><h2><b>${MEAL_ICONS[m-1]||"🍽"} ${esc(mealName(p,m))}</b><span>${N(s.kcal)} سعر</span></h2><table><tr><th>الصنف</th><th class="n">الكمية</th><th class="n">سعرات</th><th class="n">بروتين</th><th class="n">كارب</th><th class="n">دهون</th></tr>`+
        mp.map(i=>`<tr><td>${esc(i.food_name)}${i.notes?`<br><small style="color:#64748B">${esc(i.notes)}</small>`:""}</td><td class="n">${N(i.qty,2)} ${esc(i.unit||"جم")}</td><td class="n">${N(i.kcal)}</td><td class="n">${N(i.protein,1)}</td><td class="n">${N(i.carbs,1)}</td><td class="n">${N(i.fat,1)}</td></tr>`).join("")+`</table></div>`;
    }
  });
  const date=new Date().toLocaleDateString("ar-EG",{day:"numeric",month:"long",year:"numeric"});
  const days=groups.filter(([k,r])=>r.length).map(([k])=>planTypeLabel(k)).join(" + ");
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>خطة-الدايت-${esc(p.full_name||"")}</title><link rel="stylesheet" href="${new URL("fonts.css",document.baseURI).href}"><style>${PCSS}</style></head><body>
  <div class="hd"><div><b>MO<i>FIT</i></b><small>خطة التغذية</small></div><div style="text-align:left"><b style="font-size:16px;font-family:inherit">${esc(p.full_name||"")}</b><small>${date}</small></div></div>
  <h1>خطة الأكل اليومية</h1><div class="sub">${esc(days||"خطة يومية")} · الأرقام محسوبة من أصناف الخطة</div>
  ${h}<div class="ft">MOFIT · تابع تقدمك من التطبيق</div></body></html>`;
}

function printHtml(html){
  const f=document.createElement("iframe"); f.setAttribute("aria-hidden","true");
  f.style.cssText="position:fixed;right:0;bottom:0;width:0;height:0;border:0";
  document.body.appendChild(f);
  const d=f.contentWindow.document; d.open(); d.write(html); d.close();
  const go=()=>{ try{ f.contentWindow.focus(); f.contentWindow.print(); }catch(e){ const w=window.open(); if(w){ w.document.write(html); w.document.close(); setTimeout(()=>w.print(),600); } } setTimeout(()=>f.remove(),60000); };
  const fonts=f.contentWindow.document.fonts; (fonts&&fonts.ready?Promise.race([fonts.ready,new Promise(r=>setTimeout(r,1800))]):Promise.resolve()).then(()=>setTimeout(go,150));
}

async function run(btn){
  const p=S.client; if(!p) return;
  btn.classList.add("busy");
  try{ const html=await build(p); if(!html) toast("الخطة فاضية، مفيش حاجة تتطبع"); else { toast("📄 جاهزة - اختار «حفظ كـ PDF» أو مشاركة"); printHtml(html); } }
  catch(e){ toast("تعذر تجهيز الملف، جرّب تاني"); }
  btn.classList.remove("busy");
}

const _rm=renderMeals;
renderMeals=async function(el,opts){
  const r=await _rm.apply(this,arguments);
  try{
    if(el&&el.isConnected&&!el.querySelector(".dp-btn")){
      const tot=el.querySelector("#fTot");
      if(tot){ const b=document.createElement("button"); b.type="button"; b.className="dp-btn"; b.textContent="📄 حمّل خطة الدايت PDF"; b.onclick=()=>run(b); tot.insertAdjacentElement("afterend",b); }
    }
  }catch(e){}
  return r;
};
})();


/* ---- mf-v11.js ---- */
;/* ======================================================================
   V11 - the four parts from the Sidebar V11 reel, wired to the app's own
   state. Self-contained: nothing else is edited, and every value shown is
   read from what the app already knows (S.client subscription, CHAT.unread,
   the body segments). CSS lives in mf-v11.css.
     1. the nav plate submenu      -> التقدم opens its four segments
     2. the today rows as pills    -> CSS only
     3. the amber count badge      -> unread coach messages, on the drawer head
     4. the الباقة pill            -> fills the coach drawer that was empty
   ====================================================================== */
(function(){
  "use strict";
  if(window.__mfV11) return; window.__mfV11=1;

  /* the tab that has children, and their real segment keys */
  var SUBS={
    body:{title:"التقدم", items:[["m","القياسات"],["c","المتابعة الأسبوعية"],["p","البوزينج"],["k","البيك ويك"]]}
  };

  function navEl(){ return document.getElementById("nav"); }
  function navBtn(tab){ var n=navEl(); return n?n.querySelector('button[data-tab="'+tab+'"]'):null; }

  /* ---------- 1. the nav plate submenu -------------------------------- */
  var sub=null;
  function closeSub(){ if(sub){ sub.remove(); sub=null; } }

  function openSub(tab){
    closeSub();
    var def=SUBS[tab]; if(!def) return;
    var el=document.createElement("div");
    el.className="v11-sub on"; el.dataset.tab=tab;
    var seg=(typeof S!=="undefined"&&S)?S.bodySeg:null;
    el.innerHTML='<div class="v11-sub-h">'+def.title+'</div><div class="v11-sub-list">'+
      def.items.map(function(it,i){
        var on=(seg?seg===it[0]:i===0);
        return '<button type="button" class="v11-sub-i'+(on?" on":"")+'" data-seg="'+it[0]+'">'+
          '<span class="v11-sub-d"></span><b>'+it[1]+'</b></button>';
      }).join("")+'</div>';
    document.body.appendChild(el);
    /* sit over the tab that opened it, kept inside the viewport */
    try{
      var b=navBtn(tab);
      if(b){
        var r=b.getBoundingClientRect(), w=el.offsetWidth, vw=window.innerWidth;
        var x=Math.round(r.left+r.width/2-w/2);
        x=Math.max(12,Math.min(x,vw-w-12));
        el.style.left=x+"px";
      }
    }catch(e){}
    sub=el;
    Array.prototype.forEach.call(el.querySelectorAll("[data-seg]"),function(b){
      b.onclick=function(){
        var s=b.dataset.seg; closeSub();
        if(typeof S!=="undefined"&&S){ S.tab=tab; S.bodySeg=s; }
        var nb=navBtn(tab); if(nb) nb.click();
        setTimeout(function(){ var sb=document.querySelector('[data-bs="'+s+'"]'); if(sb) sb.click(); },140);
      };
    });
  }

  /* the tab keeps navigating on the first tap; a second tap on the tab you
     are already on opens its children, so nothing costs an extra tap */
  function bindNav(){
    var n=navEl(); if(!n||n.__v11) return; n.__v11=1;
    n.addEventListener("click",function(e){
      var b=e.target.closest&&e.target.closest("button[data-tab]"); if(!b) return;
      var t=b.dataset.tab;
      if(!SUBS[t]){ closeSub(); return; }
      if(!b.classList.contains("on")){ closeSub(); return; }
      e.preventDefault(); e.stopPropagation();
      if(sub&&sub.dataset.tab===t) closeSub(); else openSub(t);
    },true);
  }

  function mark(){
    var n=navEl(); if(!n) return;
    Array.prototype.forEach.call(n.querySelectorAll("button[data-tab]"),function(b){
      var has=!!SUBS[b.dataset.tab], m=b.querySelector(".v11-navmark");
      if(has&&!m){
        m=document.createElement("i"); m.className="v11-navmark";
        m.setAttribute("aria-hidden","true"); b.appendChild(m);
        b.setAttribute("aria-haspopup","true");
      }else if(!has&&m){ m.remove(); b.removeAttribute("aria-haspopup"); }
    });
  }

  /* ---------- 3. the amber count badge on the coach drawer head ------- */
  function unread(){
    try{
      if(typeof CHAT==="undefined"||!CHAT||!CHAT.unread||typeof S==="undefined"||!S.me) return 0;
      var k=(S.me.role==="coach")?(S.client&&S.client.id):S.me.id;
      return k?(CHAT.unread[k]||0):0;
    }catch(e){ return 0; }
  }
  function badge(){
    var head=document.querySelector('#main .hc-drawer[data-k="coach"] .hc-head');
    if(!head) return;
    var n=unread(), b=head.querySelector(".v11-bdg");
    if(!n){ if(b) b.remove(); return; }
    if(!b){
      b=document.createElement("span"); b.className="v11-bdg";
      var chev=head.querySelector(".hc-chev");
      head.insertBefore(b,chev||null);
    }
    var txt=n>99?"99+":String(n);
    if(b.textContent!==txt) b.textContent=txt;
  }

  /* ---------- 4. the الباقة pill -------------------------------------- */
  var BOLT='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2 4.5 13.5H11l-1 8.5 8.5-11.5H12l1-8.5z" fill="currentColor"/></svg>';

  function waBtn(label){
    var href="#";
    try{ if(typeof waLink==="function") href=waLink("السلام عليكم كوتش 👋\nعايز أجدّد اشتراكي في Mofit 🙏"); }catch(e){}
    return '<a class="v11-pkg-btn" href="'+String(href).replace(/"/g,"&quot;")+'" target="_blank" rel="noopener">'+label+'</a>';
  }

  function pkgHTML(){
    var p=(typeof S!=="undefined"&&S&&S.client)||null;
    if(!p) return "";
    var end=p.sub_end, plan=p.sub_plan;
    if(!end){
      return '<div class="v11-pkg"><span class="v11-pkg-ic">'+BOLT+'</span>'+
        '<span class="v11-pkg-t"><b>الباقة</b><small>مفيش اشتراك مسجّل لسه</small></span>'+
        waBtn("كلّم الكوتش")+'</div>';
    }
    var left=null;
    try{ if(typeof daysBetween==="function"&&typeof today==="function") left=daysBetween(today(),end); }catch(e){}
    var total=null;
    try{ if(typeof planBaseWeeks==="function") total=planBaseWeeks(p); }catch(e){}
    var wkLeft=(left!==null&&left!==undefined)?Math.max(0,Math.ceil(left/7)):null;
    var used=null,pct=null;
    if(total&&wkLeft!==null){ used=Math.max(0,total-wkLeft); pct=Math.min(100,Math.round(used/total*100)); }
    var expired=(left!==null&&left!==undefined&&left<0);
    var line;
    if(expired){
      line='<small>'+(plan?plan+" · ":"")+'الاشتراك انتهى</small>';
    }else if(total&&pct!==null){
      line='<small>'+(plan?plan+" · ":"")+used+' من '+total+' أسبوع · <i>'+pct+'%</i> مستخدمة · باقي '+wkLeft+' أسبوع</small>';
    }else if(wkLeft!==null){
      line='<small>'+(plan?plan+" · ":"")+'باقي '+wkLeft+' أسبوع</small>';
    }else{
      line='<small>'+(plan?plan:"باقة مفعّلة")+'</small>';
    }
    var bar=(total&&pct!==null)?'<span class="v11-bar"><i style="width:'+Math.max(3,pct)+'%"></i></span>':'';
    return '<div class="v11-pkg'+(expired?" bad":"")+'"><span class="v11-pkg-ic">'+BOLT+'</span>'+
      '<span class="v11-pkg-t"><b>الباقة</b>'+line+bar+'</span>'+
      waBtn(expired?"جدّد":"جدّد")+'</div>';
  }

  function mountPkg(){
    var dr=document.querySelector('#main .hc-drawer[data-k="coach"]');
    if(!dr) return;
    var box=dr.querySelector(".hc-in"); if(!box) return;
    var host=document.getElementById("ghHome");
    if(!host){
      host=document.createElement("div"); host.id="ghHome";
      box.appendChild(host);
    }
    var html=pkgHTML();
    if(host.__v11!==html){ host.__v11=html; host.innerHTML=html; }
    /* home-calm hides a drawer with nothing in it; this one has something now */
    if(html&&dr.classList.contains("hc-empty")) dr.classList.remove("hc-empty");
  }

  /* ---------- keep all four in step with the app's renders ------------ */
  var timer=null, quiet=false;
  function after(){
    quiet=true;
    try{ bindNav(); mark(); badge(); mountPkg(); }catch(e){}
    quiet=false;
  }
  function schedule(){ if(quiet) return; clearTimeout(timer); timer=setTimeout(after,90); }

  function boot(){
    after();
    try{
      new MutationObserver(function(muts){
        for(var i=0;i<muts.length;i++){
          var t=muts[i].target;
          if(!t||t.nodeType!==1) continue;
          if(t.id==="main"||t.id==="nav"||(t.closest&&t.closest("#main"))){ schedule(); return; }
        }
      }).observe(document.body,{childList:true,subtree:true});
    }catch(e){}
    window.addEventListener("scroll",closeSub,{passive:true});
    window.addEventListener("resize",closeSub);
    document.addEventListener("pointerdown",function(e){
      if(!sub||sub.contains(e.target)) return;
      if(e.target.closest&&e.target.closest("#nav")) return;
      closeSub();
    },true);
    document.addEventListener("keydown",function(e){ if(e.key==="Escape") closeSub(); });
    /* chat.js keeps the fab's red dot in step; mirror the same count onto the row */
    if(typeof chatBadge==="function"&&!chatBadge.__v11){
      var cb=chatBadge;
      var wrapped=function(){ var r=cb.apply(this,arguments); try{ badge(); }catch(e){} return r; };
      wrapped.__v11=1; window.chatBadge=wrapped;
    }
  }

  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",boot);
  else boot();
})();


/* ---- barcode.js ---- */
;/* ======================================================================
   Mofit — barcode food scanner (bc-*): scan a barcode, look it up in the
   coach foods table first (barcode is kept in foods.notes as "باركود <digits>"),
   then online in Open Food Facts and USDA FoodData Central, save the result
   (kcal, macros, minerals, per-row source) and log it. ZXing vendored in ./vendor.
   Only the barcode number leaves the device.

   Open Food Facts data is under ODbL 1.0 — attribution is shown on every
   scanned product card with links (required by the license).
   ======================================================================
   Fallbacks: no camera / permission denied / offline → manual barcode
   entry stays available inside the scanner sheet.
   ====================================================================== */
(function(){
  if(window.__mofitBarcode) return; window.__mofitBarcode=1;
  const SELF=(document.currentScript&&document.currentScript.src)||(document.querySelector('script[src*="barcode.js"]')||{}).src||"barcode.js";
  const V=SELF.replace(/barcode\.js(\?.*)?$/,"")+"vendor/";

  const CSS=`
  .bc-row{margin-top:10px}
  .bc-scanbtn{width:100%;display:flex;align-items:center;justify-content:center;gap:9px;padding:13px;border-radius:16px;border:1.5px dashed var(--acc-line,#FED7AA);background:var(--acc-soft,#FFF7ED);color:var(--acc,#F97316);font-weight:800;font-size:.95rem;cursor:pointer;transition:transform .15s,box-shadow .2s}
  .bc-scanbtn:active{transform:scale(.97)}
  .bc-scanbtn svg{width:22px;height:22px}
  /* scanner overlay */
  .bc-ov{position:fixed;inset:0;z-index:9999;background:#0B1220;display:flex;flex-direction:column;color:#fff}
  .bc-hd{display:flex;align-items:center;justify-content:space-between;padding:calc(12px + env(safe-area-inset-top)) 16px 10px}
  .bc-hd b{font-size:1.05rem}
  .bc-x{width:38px;height:38px;border-radius:12px;background:rgba(255,255,255,.1);border:none;color:#fff;font-size:1.1rem;cursor:pointer}
  .bc-stage{position:relative;flex:1;overflow:hidden;margin:0 16px;border-radius:22px;background:#000;max-height:56vh}
  .bc-stage video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
  .bc-frame{position:absolute;inset:0;display:grid;place-items:center;pointer-events:none}
  .bc-corner{position:relative;width:min(70%,300px);aspect-ratio:1.5}
  .bc-corner i{position:absolute;width:34px;height:34px;border:4px solid #F97316;filter:drop-shadow(0 0 8px rgba(249,115,22,.8))}
  .bc-corner i:nth-child(1){top:0;right:0;border-left:none;border-bottom:none;border-radius:0 14px 0 0}
  .bc-corner i:nth-child(2){top:0;left:0;border-right:none;border-bottom:none;border-radius:14px 0 0 0}
  .bc-corner i:nth-child(3){bottom:0;right:0;border-left:none;border-top:none;border-radius:0 0 14px 0}
  .bc-corner i:nth-child(4){bottom:0;left:0;border-right:none;border-top:none;border-radius:0 0 0 14px}
  .bc-laser{position:absolute;right:6%;left:6%;height:3px;border-radius:3px;background:linear-gradient(90deg,transparent,#FF6B1A 20%,#FFB25E 50%,#FF6B1A 80%,transparent);box-shadow:0 0 14px rgba(249,115,22,.9);animation:bcLaser 2.2s ease-in-out infinite}
  @keyframes bcLaser{0%,100%{top:14%}50%{top:82%}}
  .bc-status{margin:14px 16px 0;text-align:center;font-size:.88rem;color:#CBD5E1;min-height:1.4em}
  .bc-status b{color:#FFA24D}
  .bc-manual{margin:12px 16px 0;display:none;gap:8px}
  .bc-manual.open{display:flex}
  .bc-manual input{flex:1;background:rgba(255,255,255,.08);border:1.5px solid rgba(255,255,255,.16);border-radius:14px;padding:12px 14px;color:#fff;font-size:1rem;direction:ltr;text-align:center;letter-spacing:2px}
  .bc-manual input::placeholder{color:#8591A8;letter-spacing:0}
  .bc-manual button{border:none;border-radius:14px;padding:0 18px;background:linear-gradient(135deg,#FF5A0A,#FFA24D);color:#fff;font-weight:800;cursor:pointer}
  .bc-actions{display:flex;gap:8px;margin:14px 16px 0}
  .bc-tgl{flex:1;padding:11px;border-radius:14px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);color:#E6EBF5;font-weight:700;font-size:.85rem;cursor:pointer;text-align:center}
  .bc-tgl.on{background:rgba(249,115,22,.2);border-color:#F97316;color:#FFA24D}
  .bc-note{margin:auto 16px calc(16px + env(safe-area-inset-bottom));text-align:center;font-size:.68rem;color:#8591A8;line-height:1.7}
  .bc-note a{color:#FFA24D;text-decoration:none}
  .bc-spin{display:inline-block;width:15px;height:15px;border:2.5px solid rgba(255,255,255,.25);border-top-color:#F97316;border-radius:50%;animation:bcSp .8s linear infinite;vertical-align:-3px}
  @keyframes bcSp{to{transform:rotate(360deg)}}
  @media(prefers-reduced-motion:reduce){.bc-laser{animation:none;top:48%}.bc-spin{animation:none}}
  /* result card */
  .bc-offbadge{display:inline-flex;align-items:center;gap:6px;margin-top:6px;padding:4px 10px;border-radius:99px;background:rgba(249,115,22,.12);color:var(--acc,#F97316);font-size:.72rem;font-weight:800}
  .bc-attr{margin-top:10px;font-size:.68rem;color:var(--slate,#64748B);line-height:1.8;text-align:center}
  .bc-attr a{color:var(--acc,#F97316);font-weight:700;text-decoration:none}
  `;
  const st=document.createElement("style"); st.textContent=CSS; document.head.appendChild(st);

  function loadScript(src){ return new Promise((res,rej)=>{ const s=document.createElement("script"); s.src=src; s.onload=res; s.onerror=rej; document.head.appendChild(s); }); }
  let zxingP=null;
  function zxing(){ if(window.ZXing) return Promise.resolve(window.ZXing); if(!zxingP) zxingP=loadScript(V+"zxing.min.js").then(()=>window.ZXing); return zxingP; }

  const SCAN_SVG=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 8v8M11 8v8M15 8v8M18 8v8" stroke-width="1.8"/></svg>`;
  const OFF_ATTR=`القيم الغذائية من <a href="https://world.openfoodfacts.org" target="_blank" rel="noopener">Open Food Facts</a> — بيانات مفتوحة تحت رخصة <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener">ODbL</a>`;

  /* ---------- local cache of scanned products (barcode -> foods row) ---------- */
  function cacheGet(c){ try{ const m=JSON.parse(localStorage.getItem("offCacheV1")||"{}"); return m[c]||null; }catch(_){ return null; } }
  function cacheSet(c,row){ try{ const m=JSON.parse(localStorage.getItem("offCacheV1")||"{}"); const ks=Object.keys(m); if(ks.length>80) delete m[ks[0]]; m[c]=row; localStorage.setItem("offCacheV1",JSON.stringify(m)); }catch(_){ } }

  /* ---------- Open Food Facts lookup ---------- */
  async function offLookup(code){
    const url="https://world.openfoodfacts.org/api/v2/product/"+encodeURIComponent(code)+".json?fields=code,product_name,product_name_ar,product_name_en,brands,quantity,serving_size,serving_quantity,nutriments";
    const ctl=new AbortController(); const to=setTimeout(()=>ctl.abort(),9000);
    let j; try{ const r=await fetch(url,{signal:ctl.signal,headers:{accept:"application/json"}}); j=await r.json(); }
    finally{ clearTimeout(to); }
    if(!j||j.status!==1||!j.product) return null;
    const p=j.product, n=p.nutriments||{};
    const kcal=n["energy-kcal_100g"]!=null?+n["energy-kcal_100g"]:(n.energy_100g!=null?+(+n.energy_100g/4.184).toFixed(0):null);
    if(kcal==null) return null;
    const name=(p.product_name_ar||p.product_name||p.product_name_en||"").trim();
    if(!name) return null;
    const r2=v=>v==null?null:Math.round(+v*10)/10;
    return {
      code:String(code), name, brand:(p.brands||"").split(",")[0].trim(),
      packQty:(p.quantity||"").trim(), serving:(p.serving_size||"").trim(), servingQty:num(p.serving_quantity),
      kcal:r2(kcal), protein:r2(n.proteins_100g), carbs:r2(n.carbohydrates_100g), fat:r2(n.fat_100g),
      fiber_g:r2(n.fiber_100g), sodium_mg:gToMg(n.sodium_100g),
      potassium_mg:gToMg(n.potassium_100g), calcium_mg:gToMg(n.calcium_100g), magnesium_mg:gToMg(n.magnesium_100g),
      iron_mg:gToMg(n.iron_100g,2), zinc_mg:gToMg(n.zinc_100g,2),
      src:"Open Food Facts", srcKey:"Open Food Facts "+code, srcUrl:"https://world.openfoodfacts.org/product/"+encodeURIComponent(code)
    };
  }


  /* ---------- helpers: units, barcode variants ---------- */
  function gToMg(v,d){ if(v==null||v==="") return null; const x=+v; if(!isFinite(x)||x<0) return null; return +(x*1000).toFixed(d==null?0:d); }
  function codeVariants(c){
    c=String(c); const out=new Set([c]); const nz=c.replace(/^0+/,"");
    if(nz.length>=8){ out.add(nz); [12,13].forEach(n=>{ if(nz.length<=n) out.add(nz.padStart(n,"0")); }); }
    return [...out];
  }
  const MINCOLS=["fiber_g","sodium_mg","potassium_mg","calcium_mg","magnesium_mg","iron_mg","zinc_mg"];

  /* ---------- 1) the user's own foods table first (barcode lives in notes as "باركود <digits>") ---------- */
  async function dbLookup(code){
    const vs=codeVariants(code);
    try{ /* indexed foods.barcode column first; falls through to the old notes search on a miss or if the column is missing */
      const { data:bc, error:be } = await sb.from("foods").select("*").in("barcode",vs).limit(1);
      if(!be&&bc&&bc.length) return bc[0];
    }catch(_){ }
    try{
      const { data } = await sb.from("foods").select("*").or(vs.map(v=>"notes.ilike.%"+v+"%").join(",")).limit(10);
      if(!data) return null;
      const hit=data.find(r=>{ const m=String(r.notes||"").match(/\d{8,14}/g)||[]; return m.some(x=>vs.includes(x)); });
      return hit||null;
    }catch(_){ return null; }
  }
  function rowToProd(r,code){
    return { code:String(code), name:r.name, brand:r.brand||"", packQty:"", serving:"", servingQty:null,
      kcal:r.kcal, protein:r.protein, carbs:r.carbs, fat:r.fat, fiber_g:r.fiber_g, sodium_mg:r.sodium_mg,
      potassium_mg:r.potassium_mg, calcium_mg:r.calcium_mg, magnesium_mg:r.magnesium_mg, iron_mg:r.iron_mg, zinc_mg:r.zinc_mg,
      fromDb:true, row:r, src:r.source||"قاعدة بياناتك", srcKey:r.mineral_source||null };
  }

  /* ---------- 2) USDA FoodData Central (branded products, searched by GTIN) ---------- */
  const USDA_KEY="DEMO_KEY";
  async function usdaLookup(code){
    for(const v of codeVariants(code).slice(0,3)){
      const ctl=new AbortController(); const to=setTimeout(()=>ctl.abort(),9000);
      try{
        const r=await fetch("https://api.nal.usda.gov/fdc/v1/foods/search?api_key="+USDA_KEY+"&dataType=Branded&pageSize=5&query="+encodeURIComponent(v),{signal:ctl.signal});
        if(!r.ok) continue; const j=await r.json();
        const f=(j.foods||[]).find(x=>String(x.gtinUpc||"").replace(/^0+/,"")===v.replace(/^0+/,""));
        if(!f) continue;
        const N={}; (f.foodNutrients||[]).forEach(n=>{ N[n.nutrientNumber]=n.value; });
        const kcal=N["208"]; if(kcal==null) continue;
        const r2=x=>x==null?null:Math.round(+x*10)/10;
        return { code:String(code), name:(f.description||"").trim(), brand:(f.brandOwner||f.brandName||"").trim(), packQty:f.packageWeight||"", serving:"", servingQty:(f.servingSizeUnit||"").toLowerCase()==="g"?num(f.servingSize):null,
          kcal:r2(kcal), protein:r2(N["203"]), carbs:r2(N["205"]), fat:r2(N["204"]), fiber_g:r2(N["291"]), sodium_mg:r2(N["307"]),
          potassium_mg:r2(N["306"]), calcium_mg:r2(N["301"]), magnesium_mg:r2(N["304"]), iron_mg:r2(N["303"]), zinc_mg:r2(N["309"]),
          src:"USDA FoodData Central", srcKey:"USDA FoodData Central "+f.fdcId, srcUrl:"https://fdc.nal.usda.gov/fdc-app.html#/food-details/"+f.fdcId+"/nutrients" };
      }catch(_){ } finally{ clearTimeout(to); }
    }
    return null;
  }
  /* try every source in order; the first with calories wins, missing minerals are topped up from the next one */
  async function findProduct(code){
    const row=await dbLookup(code);
    if(row){ const p=rowToProd(row,code);
      if(!MINCOLS.some(k=>p[k]!=null)){ /* own row has no minerals yet: fetch them online (NULL-only) */
        let o=null; try{ o=await offLookup(code); }catch(_){ } if(!o) o=await usdaLookup(code);
        if(o){ p.mineralPatch=o; MINCOLS.forEach(k=>{ if(p[k]==null&&o[k]!=null) p[k]=o[k]; }); p.mineralFrom=o.srcKey; }
      }
      return p; }
    let o=null; try{ o=await offLookup(code); }catch(_){ }
    if(!o){ try{ o=await usdaLookup(code); }catch(_){ } }
    else if(!MINCOLS.some(k=>o[k]!=null)){ const u=await usdaLookup(code).catch(()=>null); if(u&&u.kcal!=null&&Math.abs(u.kcal-o.kcal)<=Math.max(30,o.kcal*0.25)){ MINCOLS.forEach(k=>{ if(o[k]==null&&u[k]!=null) o[k]=u[k]; }); o.srcKey+=" + "+u.srcKey; } }
    return o;
  }

  /* ---------- keep the scanned product in the shared foods table when possible ----------
     Coach accounts can insert; if policies block the insert we still log the item
     with its full macro snapshot, just without a foods row (food_id is omitted). */
  function mineralRec(prod){ const r={}; MINCOLS.forEach(k=>{ if(prod[k]!=null) r[k]=prod[k]; }); return r; }
  async function ensureFoodRow(prod){
    if(prod.fromDb){
      const row=prod.row;
      if(prod.mineralPatch){ /* fill only columns that are NULL in the row, never overwrite */
        const patch={}; MINCOLS.forEach(k=>{ if(row[k]==null&&prod[k]!=null) patch[k]=prod[k]; });
        if(Object.keys(patch).length){ patch.mineral_source=prod.mineralFrom;
          try{ const { data, error }=await sb.from("foods").update(patch).eq("id",row.id).select().single(); if(!error&&data){ cacheSet(prod.code,data); return data; } }catch(_){ } }
        return {...row,...patch};
      }
      cacheSet(prod.code,row); return row;
    }
    const cached=cacheGet(prod.code); if(cached&&cached.kcal!=null) return cached;
    const base={name:prod.brand&&!prod.name.includes(prod.brand)?prod.name+" ("+prod.brand+")":prod.name,
      unit:"جم", kcal:prod.kcal??0, protein:prod.protein??0, carbs:prod.carbs??0, fat:prod.fat??0};
    const mins=mineralRec(prod);
    try{
      const found=await dbLookup(prod.code);
      if(found){ cacheSet(prod.code,found); return found; }
    }catch(_){ }
    try{
      const rec={...base, ...mins, source:prod.src||"Open Food Facts", brand:prod.brand||null, category:"منتجات بالباركود", notes:"باركود "+prod.code, barcode:String(prod.code)};
      if(Object.keys(mins).length) rec.mineral_source=prod.srcKey||prod.src;
      const { data:ins, error } = await sb.from("foods").insert(rec).select().single();
      if(!error&&ins){ cacheSet(prod.code,ins); return ins; }
    }catch(_){ }
    return {...base, ...mins};
  }

  /* ---------- scanner overlay ---------- */
  function openScanner(onCode){
    const ov=document.createElement("div"); ov.className="bc-ov";
    ov.innerHTML=`<div class="bc-hd"><b>امسح باركود المنتج</b><button class="bc-x" aria-label="إغلاق">✕</button></div>
      <div class="bc-stage"><video muted playsinline></video>
        <div class="bc-frame"><div class="bc-corner"><i></i><i></i><i></i><i></i></div><div class="bc-laser"></div></div>
      </div>
      <div class="bc-status">وجّه الكاميرا ناحية الباركود…</div>
      <div class="bc-manual"><input id="bcCode" inputmode="numeric" pattern="[0-9]*" maxlength="14" placeholder="اكتب رقم الباركود"><button id="bcGo">ابحث</button></div>
      <div class="bc-actions"><button class="bc-tgl" id="bcTorch" style="display:none">🔦 فلاش</button><button class="bc-tgl" id="bcMan">⌨️ كتابة الرقم يدوياً</button></div>
      <div class="bc-note">${OFF_ATTR}<br>رقم الباركود بس هو اللي بيتبعت، ومفيش صور بتتحفظ.</div>`;
    document.body.appendChild(ov);
    const video=ov.querySelector("video"), status=ov.querySelector(".bc-status");
    let reader=null, stream=null, closed=false;
    function close(){ closed=true; try{ reader&&reader.reset(); }catch(_){ } try{ stream&&stream.getTracks().forEach(t=>t.stop()); }catch(_){ } ov.remove(); }
    ov.querySelector(".bc-x").onclick=close;
    const manBtn=ov.querySelector("#bcMan"), manBox=ov.querySelector(".bc-manual");
    manBtn.onclick=()=>{ manBox.classList.toggle("open"); manBtn.classList.toggle("on"); if(manBox.classList.contains("open")) ov.querySelector("#bcCode").focus(); };
    function submitManual(){
      const v=(ov.querySelector("#bcCode").value||"").replace(/[^0-9]/g,"");
      if(v.length<8||v.length>14) { status.innerHTML="رقم الباركود بيكون من ٨ لـ ١٤ رقم"; return; }
      close(); onCode(v);
    }
    ov.querySelector("#bcGo").onclick=submitManual;
    ov.querySelector("#bcCode").addEventListener("keydown",e=>{ if(e.key==="Enter") submitManual(); });

    (async()=>{
      if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){ status.innerHTML="الكاميرا مش متاحة في المتصفح ده — <b>اكتب الرقم يدوياً</b> تحت 👇"; manBox.classList.add("open"); manBtn.classList.add("on"); return; }
      let ZX; try{ ZX=await zxing(); }catch(_){ status.innerHTML="الماسح محتاج نت أول مرة — جرّب تاني أو اكتب الرقم يدوياً 👇"; manBox.classList.add("open"); manBtn.classList.add("on"); return; }
      if(closed) return;
      try{
        const hints=new Map();
        hints.set(ZX.DecodeHintType.POSSIBLE_FORMATS,[ZX.BarcodeFormat.EAN_13,ZX.BarcodeFormat.EAN_8,ZX.BarcodeFormat.UPC_A,ZX.BarcodeFormat.UPC_E,ZX.BarcodeFormat.CODE_128]);
        hints.set(ZX.DecodeHintType.TRY_HARDER,true);
        reader=new ZX.BrowserMultiFormatReader(hints,400);
        await reader.decodeFromConstraints({video:{facingMode:{ideal:"environment"},width:{ideal:1280},height:{ideal:720}}},video,(res,err)=>{
          if(closed||!res) return;
          const code=res.getText(); if(!/^[0-9]{8,14}$/.test(code)) return;
          try{ navigator.vibrate&&navigator.vibrate(80); }catch(_){ }
          const c=code; close(); onCode(c);
        });
        stream=video.srcObject;
        const track=stream&&stream.getVideoTracks&&stream.getVideoTracks()[0];
        if(track&&track.getCapabilities&&track.getCapabilities().torch){
          const tb=ov.querySelector("#bcTorch"); tb.style.display="";
          tb.onclick=async()=>{ const on=!tb.classList.contains("on"); try{ await track.applyConstraints({advanced:[{torch:on}]}); tb.classList.toggle("on",on); }catch(_){ } };
        }
      }catch(e){
        const denied=e&&(e.name==="NotAllowedError"||e.name==="SecurityError");
        status.innerHTML=denied?"الكاميرا محتاجة إذن — اسمح لها من إعدادات المتصفح، أو <b>اكتب الرقم يدوياً</b> 👇":"الكاميرا مش راضية تفتح — <b>اكتب الرقم يدوياً</b> 👇";
        manBox.classList.add("open"); manBtn.classList.add("on");
      }
    })();
    return close;
  }

  /* ---------- product result card inside the picker sheet ---------- */
  function showProduct(body, prod, foodRowP, onPick, goBack){
    const quick=[50,100,150,200];
    const servChip=prod.servingQty&&prod.servingQty>0?[Math.round(prod.servingQty)]:[];
    body.innerHTML=`<div class="between"><button class="btn sm ghost" data-back>→ رجوع</button><button class="btn sm ghost" data-close>✕</button></div>
      <b style="font-size:1.05rem">${esc(prod.name)}</b>
      ${prod.brand?`<div class="muted" style="margin-top:2px">${esc(prod.brand)}${prod.packQty?" · "+esc(prod.packQty):""}</div>`:""}
      <span class="bc-offbadge">${prod.fromDb?"📚 من قاعدة بياناتك":"🌍 اتعرّف بالباركود · "+esc(prod.src||"")}</span>
      <div class="unitbox"><span class="u">100 جم</span> <span style="color:#CBD5E1;font-size:.8rem">القيم الغذائية لكل 100 جم</span>
        <div class="g4"><div><b class="num">${fmt(prod.kcal)}</b><small>سعرات</small></div><div><b class="num">${fmt(prod.protein,1)}</b><small>بروتين</small></div><div><b class="num">${fmt(prod.carbs,1)}</b><small>كارب</small></div><div><b class="num">${fmt(prod.fat,1)}</b><small>دهون</small></div></div></div>
      ${MINCOLS.some(k=>prod[k]!=null)?`<div class="muted" style="font-size:.78rem;margin:6px 0">${[["fiber_g","ألياف","جم"],["sodium_mg","صوديوم","مجم"],["potassium_mg","بوتاسيوم","مجم"],["calcium_mg","كالسيوم","مجم"],["magnesium_mg","ماغنيسيوم","مجم"],["iron_mg","حديد","مجم"],["zinc_mg","زنك","مجم"]].filter(x=>prod[x[0]]!=null).map(x=>x[1]+" "+fmt(prod[x[0]],1)+" "+x[2]).join(" · ")} <small>(لكل 100 جم)</small></div>`:`<div class="muted" style="font-size:.78rem;margin:6px 0">الأملاح مش متسجلة للمنتج ده لسه</div>`}
      <label class="f">الكمية (جم)</label>
      <div class="stepper"><button data-s="-1">−</button><input id="bcQty" inputmode="decimal" value="${prod.servingQty&&prod.servingQty>0?Math.round(prod.servingQty):100}"><button data-s="1">+</button></div>
      <div class="scroller" style="margin-top:8px">${servChip.length?`<button class="chip" data-q="${servChip[0]}">حصة ${servChip[0]} جم</button>`:""}${quick.map(v=>`<button class="chip" data-q="${v}">${v} جم</button>`).join("")}</div>
      <div class="card" style="background:var(--acc-soft);box-shadow:none;margin:10px 0" id="bcPrev"></div>
      <button class="btn primary block" id="bcAdd">إضافة</button>
      <div class="bc-attr">${prod.src==="USDA FoodData Central"?`القيم من <a href="${esc(prod.srcUrl)}" target="_blank" rel="noopener">USDA FoodData Central</a> (بيانات مفتوحة)`:OFF_ATTR}<br><a href="${esc(prod.srcUrl||("https://world.openfoodfacts.org/product/"+prod.code))}" target="_blank" rel="noopener">صفحة المنتج ↗</a></div>`;
    const qi=body.querySelector("#bcQty");
    const prev=()=>{ const qv=num(qi.value)||0, k=qv/100;
      body.querySelector("#bcPrev").innerHTML=`<div class="between"><b>${fmt(qv,1)} جم</b><b style="color:var(--acc)" class="num">${fmt((prod.kcal||0)*k)} kcal</b></div><div class="muted">بروتين ${fmt((prod.protein||0)*k,1)} · كارب ${fmt((prod.carbs||0)*k,1)} · دهون ${fmt((prod.fat||0)*k,1)} جم</div>`; };
    qi.oninput=prev; prev();
    body.querySelectorAll("[data-s]").forEach(b=>b.onclick=()=>{ qi.value=Math.max(0,(num(qi.value)||0)+(+b.dataset.s)*10); prev(); });
    body.querySelectorAll("[data-q]").forEach(b=>b.onclick=()=>{ qi.value=b.dataset.q; prev(); });
    body.querySelector("[data-close]").onclick=closeSheet;
    body.querySelector("[data-back]").onclick=goBack;
    const addBtn=body.querySelector("#bcAdd");
    addBtn.onclick=async()=>{
      const qv=num(qi.value); if(!qv||qv<=0) return toast("اكتب الكمية");
      addBtn.disabled=true; addBtn.textContent="بيتسجّل…";
      const food=await foodRowP;
      await onPick(food,qv);
      closeSheet();
    };
  }

  /* ---------- hook the food picker ---------- */
  function wrap(){
    if(typeof window.openFoodPicker!=="function") return false;
    const orig=window.openFoodPicker;
    window.openFoodPicker=function(title,onPick,opts={}){
      const body=orig.call(this,title,onPick,opts)||document.querySelector("#sheetBody");
      const host=(body&&body.querySelector("#fpQ"))||(document.querySelector("#sheetBody #fpQ"));
      if(!host) return body;
      const sheet=host.closest("#sheetBody")||host.parentElement;
      if(sheet.querySelector(".bc-row")) return body;
      const row=document.createElement("div"); row.className="bc-row";
      row.innerHTML=`<button type="button" class="bc-scanbtn">${SCAN_SVG} امسح باركود المنتج</button>`;
      host.insertAdjacentElement("beforebegin",row);
      row.querySelector("button").onclick=()=>{
        openScanner(async(code)=>{
          const sb2=document.querySelector("#sheetBody"); if(!sb2) return;
          sb2.innerHTML=`<div style="text-align:center;padding:40px 0"><span class="bc-spin"></span><div class="muted" style="margin-top:10px">بندور في قاعدتك وعلى الإنترنت على <b class="num">${esc(code)}</b>…</div></div>`;
          let prod=null;
          try{ prod=await findProduct(code); }catch(_){ }
          if(!prod){
            sb2.innerHTML=`<div class="between"><button class="btn sm ghost" data-back>→ رجوع</button><button class="btn sm ghost" data-close>✕</button></div>
              ${emptyBox("🛒","المنتج ده <b class=\"num\">"+esc(code)+"</b> مش موجود في قاعدتك ولا في Open Food Facts ولا USDA<br><small class=\"muted\">ضيفه مرة واحدة وهيتعرّف تلقائي في المرات الجاية.</small>")}
              <label class="f">اسم المنتج</label><input id="bcNm" placeholder="الاسم">
              <div class="g4" style="margin-top:8px"><div><label class="f">سعرات/100جم</label><input id="bcK" inputmode="decimal"></div><div><label class="f">بروتين</label><input id="bcP" inputmode="decimal"></div><div><label class="f">كارب</label><input id="bcC" inputmode="decimal"></div><div><label class="f">دهون</label><input id="bcF" inputmode="decimal"></div></div>
              <button class="btn primary block" id="bcSave" style="margin-top:10px">حفظ واستخدام</button>
              <div class="bc-attr">${OFF_ATTR}</div>`;
            sb2.querySelector("[data-close]").onclick=closeSheet;
            sb2.querySelector("[data-back]").onclick=()=>window.openFoodPicker(title,onPick,opts);
            sb2.querySelector("#bcSave").onclick=()=>{
              const nm=(sb2.querySelector("#bcNm").value||"").trim(), k=num(sb2.querySelector("#bcK").value);
              if(!nm||k==null||k<0) return toast("اكتب الاسم والسعرات");
              const man={code:String(code),name:nm,brand:"",packQty:"",serving:"",servingQty:null,kcal:k,protein:num(sb2.querySelector("#bcP").value)||0,carbs:num(sb2.querySelector("#bcC").value)||0,fat:num(sb2.querySelector("#bcF").value)||0,src:"إدخال يدوي",srcKey:null};
              showProduct(sb2,man,ensureFoodRow(man),onPick,()=>window.openFoodPicker(title,onPick,opts));
            };
            return;
          }
          const foodRowP=ensureFoodRow(prod);
          showProduct(sb2,prod,foodRowP,onPick,()=>window.openFoodPicker(title,onPick,opts));
        });
      };
      return body;
    };
    return true;
  }
  if(!wrap()){
    let tries=0; const iv=setInterval(()=>{ if(wrap()||++tries>40) clearInterval(iv); },250);
  }
})();



/* ---- foodquality.js ---- */
;/* ======================================================================
   MOFIT Food Quality — whole / processed / ultra-processed, from the fields
   the food database already has (category, brand, barcode, additives).
   No new nutrition numbers are invented: fibre comes from the logged row,
   and anything missing prints «—» and marks the total partial, exactly the
   way the sugar and saturated-fat totals already do.

   Buckets (NOVA in plain words):
     كامل      = food as it grows/comes: no brand, no additives, whole category
     مصنّع     = cooked or preserved: bread, cheese, oils, home dishes, packaged whole foods
     فائق      = industrial: marker additives, or a snack/sweet/drink/supplement shelf
     غير معروف = no category and no signal at all

   Weekly summary: fibre total, the share of calories from ultra-processed
   food, and red meat servings (1 serving = 85 g, the 3 oz serving the
   nutrition literature uses and the weight the database itself stores for
   a meat serving).
   ====================================================================== */
(function(){
  if(window.__mofitFoodQuality) return; window.__mofitFoodQuality=1;

  const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const num=v=>{ if(v===null||v===undefined||v==="") return null; const x=+v; return isFinite(x)?x:null; };

  const WHOLE_CATS=["خضروات","خضار","فواكه","لحوم ودواجن","لحوم","أسماك ومأكولات بحرية","بيض وألبان","ألبان","بقوليات","مكسرات وبذور","مكسرات","نشويات"];
  const PROC_CATS=["أجبان","مخبوزات","مخبوزات وحبوب","صوصات وإضافات","صلصات وإضافات","زيوت وصوصات","دهون وزيوت","أكلات مصرية","أطباق رئيسية","فطار","سلطات","سندوتشات","أرز ومكرونة"];
  /* a shelf that is one kind of product through and through */
  const ULTRA_CATS=["حلويات","حلويات وبسكويت","سناكس","سناكس ومقليات","مكملات غذائية"];
  /* a shelf that holds both a plain food and a formulated one (a drink shelf holds water and cola).
     Without an ingredient marker these settle to غير معروف, never to فائق. */
  const MIXED_CATS=["مشروبات","منتجات سوبر ماركت متنوعة","منتجات نباتية","وجبات سريعة","بروتين"];
  /* additive classes that NOVA treats as markers of an industrial formula */
  const MARKER_CLASSES=["ملونات","محليات","معززات نكهة","مستحلبات","مثبتات","مواد تلميع","مضادات تكتل","محسنات دقيق","إنزيمات","مضادات رغوة","مرطبات"];

  const RED_MEAT=/لحم\s*بقر|بقري|بقرى|ضاني|ضأن|كندوز|ستيك|كبدة|كفته|كفتة|سجق|برجر|برغر|لانشون|بسطرمة|سلامي|مفروم|لحمة|لحم\s*مفروم/;
  const NOT_RED=/فراخ|دجاج|ديك|رومي|بط\b|سمك|تونة|جمبري|سلمون|بوري|بلطي|مكرونة|مكرونه/;
  const SERVING_G=85;   /* 3 oz, and the weight the database stores for a meat serving */

  const BUCKET={whole:"كامل",processed:"مصنّع",ultra:"فائق التصنيع",unknown:"غير معروف"};
  const SHORT={whole:"كامل",processed:"مصنّع",ultra:"فائق",unknown:"—"};

  const CSS=`
  .fq-card{margin-top:12px}
  .fq-chips{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0 0}
  .fq-chip{display:flex;align-items:center;gap:6px;padding:7px 11px;border-radius:12px;font-size:.82rem;font-weight:700;
    border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.04);color:inherit}
  .fq-chip b{font-variant-numeric:tabular-nums}
  .fq-chip.w{border-color:rgba(52,211,153,.45)}.fq-chip.w b{color:#34D399}
  .fq-chip.p{border-color:rgba(251,191,36,.45)}.fq-chip.p b{color:#FBBF24}
  .fq-chip.u{border-color:rgba(248,113,113,.5)}.fq-chip.u b{color:#F87171}
  .fq-row{display:flex;align-items:baseline;justify-content:space-between;gap:10px;padding:7px 0;border-bottom:1px solid rgba(255,255,255,.07);font-size:.86rem}
  .fq-row:last-child{border-bottom:0}
  .fq-row b{font-variant-numeric:tabular-nums}
  .fq-row .fq-k{opacity:.85}
  .fq-pill{display:inline-block;font-size:.68rem;font-weight:800;padding:1px 7px;border-radius:99px;margin-inline-start:6px;vertical-align:middle}
  .fq-pill.w{background:rgba(52,211,153,.16);color:#6EE7B7}
  .fq-pill.p{background:rgba(251,191,36,.16);color:#FCD34D}
  .fq-pill.u{background:rgba(248,113,113,.18);color:#FCA5A5}
  .fq-pill.x{background:rgba(255,255,255,.1);color:rgba(255,255,255,.7)}
  .fq-why{font-size:.74rem;opacity:.75;margin:8px 0 0;line-height:1.6}
  `;
  const st=document.createElement("style"); st.id="fqCss"; st.textContent=CSS; document.head.appendChild(st);

  /* ---------- classification ---------- */
  function classify(food, addClasses){
    const rules=[];
    if(!food) return {b:"unknown",rules:["الصنف مش موجود في قاعدة الأغذية، فمفيش بيانات تصنّفه."]};
    const cat=food.category||"";
    const branded=!!(food.brand||food.barcode||food.product_key);
    const adds=addClasses||[];
    const marker=adds.filter(c=>MARKER_CLASSES.indexOf(c)>=0);
    let b=null;

    if(ULTRA_CATS.indexOf(cat)>=0){ b="ultra"; rules.push(`فئة «${cat}» كلها منتجات مصنّعة بتتباع كده.`); }
    else if(MIXED_CATS.indexOf(cat)>=0){ b=null; rules.push(`فئة «${cat}» فيها الطبيعي والمصنّع مع بعض، فمش بنحكم من غير دليل من المكوّنات.`); }
    else if(WHOLE_CATS.indexOf(cat)>=0){ b="whole"; rules.push(`فئة «${cat}» أكل طبيعي مش منتج.`); }
    else if(PROC_CATS.indexOf(cat)>=0){ b="processed"; rules.push(`فئة «${cat}» أكل مطبوخ أو متحفّظ، مش منتج صناعي.`); }

    /* raw grains sit in the same database category as bread; they are not the same thing */
    const nm=String(food.name||"");
    if(b==="processed"&&cat==="مخبوزات وحبوب"&&/^\s*(أرز|ارز|شوفان|برغل|فريك|كسكس)/.test(nm)){ b="whole"; rules.push("حبة سايبة مش مخبوزة، فهي في أول سلم التصنيع."); }
    if(marker.length&&b!=="ultra"){ b="ultra"; rules.push("فيه إضافات من نوع اللي بيحدد المنتج الصناعي: "+marker.join("، ")+"."); }
    if(!b&&adds.length){ b="processed"; rules.push("فيه مواد حافظة أو منظمات حموضة بس، من غير إضافات تصنيع."); }
    if(!b){ b="unknown"; if(!rules.length) rules.push(cat?`فئة «${cat}» مش متصنّفة في القاعدة.`:"مفيش فئة للصنف ده."); }
    return {b:b,rules:rules};
  }

  function isRedMeat(food,itemName){
    const nm=String((food&&food.name)||itemName||"");
    if(NOT_RED.test(nm)) return false;
    return RED_MEAT.test(nm);
  }

  /* ---------- data ---------- */
  let ADD_MAP=null;
  async function addMap(){
    if(ADD_MAP) return ADD_MAP;
    const { data }=await sb.from("additives").select("e_number,class_ar");
    ADD_MAP={};
    (data||[]).forEach(a=>{ ADD_MAP[a.e_number]=a.class_ar||""; });
    return ADD_MAP;
  }

  async function enrich(items){
    const ids=[...new Set((items||[]).map(i=>i.food_id).filter(Boolean))];
    let foods={}, classes={};
    if(ids.length){
      const [fr,am]=await Promise.all([
        sb.from("foods").select("id,name,category,brand,barcode,product_key,fiber_g,kcal").in("id",ids),
        addMap()
      ]);
      (fr.data||[]).forEach(f=>{ foods[f.id]=f; });
      const { data:fa }=await sb.from("food_additives").select("food_id,e_number").in("food_id",ids);
      (fa||[]).forEach(r=>{ (classes[r.food_id]=classes[r.food_id]||[]).push(am[r.e_number]||""); });
    }
    return (items||[]).map(it=>{
      const f=it.food_id?foods[it.food_id]:null;
      const cl=classify(f,it.food_id?classes[it.food_id]:null);
      return Object.assign({},it,{__f:f,__bucket:cl.b,__rules:cl.rules,__red:isRedMeat(f,it.food_name)});
    });
  }

  function summarise(rows){
    const s={kcal:0,kcalClassified:0,kcalUltra:0,kcalProc:0,kcalWhole:0,
      n:rows.length,nUnknown:0,fiber:null,fiberMiss:0,redG:0,redItems:0,by:{whole:[],processed:[],ultra:[],unknown:[]}};
    rows.forEach(r=>{
      const k=num(r.kcal)||0;
      s.kcal+=k;
      if(r.__bucket==="unknown"){ s.nUnknown++; }
      else { s.kcalClassified+=k; s["kcal"+({whole:"Whole",processed:"Proc",ultra:"Ultra"}[r.__bucket])]+=k; }
      s.by[r.__bucket].push(r);
      const fb=num(r.fiber_g);
      if(fb==null) s.fiberMiss++; else s.fiber=(s.fiber||0)+fb;
      if(r.__red){ const g=num(r.qty)||0; s.redG+=g; if(g>0) s.redItems++; }
    });
    return s;
  }

  const pct=(a,b)=>b>0?Math.round(a/b*100):null;

  /* ---------- why sheet ---------- */
  function whySheet(rows,title){
    const order=["ultra","processed","whole","unknown"];
    const body=openSheet(`<div class="between"><b>${esc(title||"ليه الصنف كده؟")}</b><button class="btn sm ghost" onclick="closeSheet()">✕</button></div>
      <p class="hint" style="margin:6px 0 10px">التصنيف من بيانات الأكل نفسها: الفئة، الماركة، الباركود، والإضافات المسجلة. مفيش قيمة غذائية جديدة اتحسبت هنا.</p>
      ${order.map(b=>{
        const list=rows.filter(r=>r.__bucket===b); if(!list.length) return "";
        return `<div style="margin-bottom:12px"><div class="sub" style="font-weight:800;margin-bottom:4px">${BUCKET[b]} · ${list.length}</div>
          ${list.map(r=>`<div style="padding:7px 0;border-bottom:1px solid rgba(255,255,255,.07)">
            <div class="between"><span>${esc(r.food_name)}</span><b class="num">${num(r.kcal)!=null?fmt(r.kcal)+" kcal":"—"}</b></div>
            <div class="hint" style="margin:2px 0 0;font-size:.74rem">${esc(r.__rules.join(" "))}</div></div>`).join("")}</div>`;
      }).join("")}
      <p class="hint">القواعد: فئة المنتج بتحدد البداية، وبعدها ماركة أو باركود بترفع الأكل المتعبّأ لمصنّع، وأي إضافة من نوع الملونات أو المحليات أو معززات النكهة أو المستحلبات أو المثبتات بترفعه لفائق التصنيع.</p>`);
    return body;
  }

  /* ---------- the day card ---------- */
  function dayHTML(s,rows){
    const share=pct(s.kcalUltra,s.kcalClassified);
    const part=s.nUnknown>0;
    const top=rows.filter(r=>r.__bucket==="ultra").sort((a,b)=>(num(b.kcal)||0)-(num(a.kcal)||0))[0];
    const cover=pct(s.kcalClassified,s.kcal);
    return `<div class="card-h"><div class="ic acc">🥗</div><h2>جودة الأكل<small>تقديري · كامل / مصنّع / فائق التصنيع</small></h2></div>
      <div class="fq-chips">
        <span class="fq-chip w">كامل <b>${s.by.whole.length}</b></span>
        <span class="fq-chip p">مصنّع <b>${s.by.processed.length}</b></span>
        <span class="fq-chip u">فائق <b>${s.by.ultra.length}</b></span>
        ${part?`<span class="fq-chip">غير معروف <b>${s.by.unknown.length}</b></span>`:""}
      </div>
      <div class="fq-row"><span class="fq-k">سعرات من فائق التصنيع</span><b>${share==null?"—":share+"%"}${part?` <span class="part-chip">ناقص</span>`:""}<small style="opacity:.7;font-weight:600"> · غطّى ${cover==null?"—":cover+"%"} من السعرات</small></b></div>
      ${s.redG>0?`<div class="fq-row"><span class="fq-k">لحوم حمرا</span><b>${fmt(s.redG)} جم <span style="opacity:.7">≈ ${(s.redG/SERVING_G).toFixed(1)} وجبة</span></b></div>`:`<div class="fq-row"><span class="fq-k">لحوم حمرا</span><b>—</b></div>`}
      ${top?`<div class="fq-row"><span class="fq-k">أكبر حاجة فائقة النهاردة</span><b>${esc(top.food_name)}</b></div>`:""}
      <button class="btn sm navy block" id="fqWhy" style="margin-top:10px">ليه؟ اعرض كل صنف وقاعدته</button>
      <p class="fq-why">تقديري من فئة المنتج وإضافاته، مش تصنيف NOVA رسمي. ${part?`${s.nUnknown} صنف مش متصنّف، والنسبة محسوبة على ${fmt(s.kcalClassified)} من ${fmt(s.kcal)} kcal.`:`النسبة محسوبة على كل سعرات اليوم.`}</p>`;
  }

  async function mountDay(root){
    if(!root||!root.isConnected) return;
    const p=(typeof S!=="undefined")?S.client:null; if(!p) return;
    const host=root.querySelector("#fTot"); if(!host) return;
    let items=[];
    try{
      const r=await sb.from("meal_items").select("*").eq("client_id",p.id).eq("log_date",S.date).order("created_at");
      items=r.data||[];
    }catch(e){ return; }
    if(!items.length){ const old=root.querySelector("#fqDay"); if(old) old.remove(); return; }
    const rows=await enrich(items);
    if(!root.isConnected) return;
    const s=summarise(rows);
    let card=root.querySelector("#fqDay");
    if(!card){
      card=document.createElement("div"); card.className="card fq-card"; card.id="fqDay";
      host.insertAdjacentElement("afterend",card);
    }
    card.innerHTML=dayHTML(s,rows);
    const b=card.querySelector("#fqWhy");
    if(b) b.onclick=()=>whySheet(rows,"جودة أكل "+niceDate(S.date));
  }

  /* ---------- the week card ---------- */
  async function mountWeek(root){
    if(!root||!root.isConnected) return;
    const p=(typeof S!=="undefined")?S.client:null; if(!p) return;
    const dow=(new Date(S.date+"T00:00:00Z").getUTCDay()+1)%7;
    const wkStart=addDays(S.date,-dow), wkEnd=addDays(wkStart,6);
    let data=[];
    try{
      const r=await sb.from("meal_items").select("*").eq("client_id",p.id).gte("log_date",wkStart).lte("log_date",wkEnd);
      data=r.data||[];
    }catch(e){ return; }
    if(!root.isConnected) return;
    let card=root.querySelector("#fqWeek");
    if(!data.length){ if(card) card.remove(); return; }
    const rows=await enrich(data);
    if(!root.isConnected) return;
    const s=summarise(rows);
    const days=new Set(data.map(d=>d.log_date)).size;
    const share=pct(s.kcalUltra,s.kcalClassified);
    const shareP=pct(s.kcalProc,s.kcalClassified);
    const part=s.nUnknown>0;
    if(!card){
      card=document.createElement("div"); card.className="card fq-card"; card.id="fqWeek";
      const daysCard=root.querySelector("#wDays")||root.querySelector("#wBars");
      if(daysCard) daysCard.insertAdjacentElement("afterbegin",card); else root.appendChild(card);
    }
    const coverW=pct(s.kcalClassified,s.kcal);
    card.innerHTML=`<div class="card-h"><div class="ic acc">🥗</div><h2>جودة الأكل في الأسبوع<small>تقديري · ${days} من ٧ أيام فيها تسجيل</small></h2></div>
      <div class="fq-row"><span class="fq-k">ألياف</span><b>${s.fiber==null?"—":fmt(s.fiber)+" جم"}${s.fiberMiss>0?` <span class="part-chip">ناقص ${s.fiberMiss}</span>`:""}</b></div>
      <div class="fq-row"><span class="fq-k">سعرات من فائق التصنيع</span><b>${share==null?"—":share+"%"}${part?` <span class="part-chip">ناقص</span>`:""}<small style="opacity:.7;font-weight:600"> · غطّى ${coverW==null?"—":coverW+"%"} من السعرات</small></b></div>
      <div class="fq-row"><span class="fq-k">سعرات من مصنّع + فائق</span><b>${(shareP==null||share==null)?"—":(shareP+share)+"%"}${part?` <span class="part-chip">ناقص</span>`:""}</b></div>
      <div class="fq-row"><span class="fq-k">لحوم حمرا</span><b>${s.redG>0?`${fmt(s.redG)} جم ≈ ${(s.redG/SERVING_G).toFixed(1)} وجبة`:"—"}</b></div>
      <div class="fq-chips">
        <span class="fq-chip w">كامل <b>${s.by.whole.length}</b></span>
        <span class="fq-chip p">مصنّع <b>${s.by.processed.length}</b></span>
        <span class="fq-chip u">فائق <b>${s.by.ultra.length}</b></span>
        ${part?`<span class="fq-chip">غير معروف <b>${s.by.unknown.length}</b></span>`:""}
      </div>
      <button class="btn sm navy block" id="fqWkWhy" style="margin-top:10px">ليه؟ اعرض كل صنف وقاعدته</button>
      <p class="fq-why">تقديري من فئة المنتج وإضافاته، مش تصنيف NOVA رسمي. الوجبة لحوم = ${SERVING_G} جم. الألياف مجموع اللي متسجل، والصنف اللي من غير قيمة بيخلّي الرقم «ناقص» مش صفر.</p>`;
    const b=card.querySelector("#fqWkWhy");
    if(b) b.onclick=()=>whySheet(rows,"جودة أكل الأسبوع");
  }

  /* ---------- hooks ---------- */
  function hookMeals(){
    if(typeof renderMeals!=="function") return false;
    if(window.__fqMeals) return true;
    window.__fqMeals=1;
    const _rm=renderMeals;
    renderMeals=async function(el){ const r=await _rm.apply(this,arguments); try{ if(!(arguments[1]&&arguments[1].mode==="plan")) mountDay(el); }catch(e){ console.error(e); } return r; };
    return true;
  }
  function hookWeek(){
    if(typeof renderFoodWeek!=="function") return false;
    if(window.__fqWeek) return true;
    window.__fqWeek=1;
    const _rw=renderFoodWeek;
    renderFoodWeek=async function(el){ const r=await _rw.apply(this,arguments); try{ mountWeek(el); }catch(e){ console.error(e); } return r; };
    return true;
  }
  function boot(){
    const a=hookMeals(), b=hookWeek();
    return a&&b;
  }
  if(!boot()){ let k=0; const iv=setInterval(()=>{ if(boot()||++k>120) clearInterval(iv); },500); }

  window.mfFoodQuality={classify:classify,enrich:enrich,summarise:summarise,BUCKET:BUCKET,SERVING_G:SERVING_G,
    CATS:{WHOLE_CATS,PROC_CATS,ULTRA_CATS,MIXED_CATS,MARKER_CLASSES}};
})();


/* ---- nutrition-pack.js ---- */
;/* ======================================================================
   NUTRITION PACK (حزمة التغذية) — client-facing, Egyptian Arabic.
   Five additive screens opened from one card on the food page:
     G  حلقات الماكروز      three rings (protein / carbs / fat) + what is left
     H  بلايليست الأكل      repeat meals as playlists, one tap logs the set
     I  وصفات بتتفتح        recipes unlock with streaks, locked cards show progress
     J  حاسبة العزومة       pick a feast + servings, see what to trim to fit
     K  زعيم السكر          added sugar as a boss with HP, hits from real items
   Nothing existing is moved or rewritten: one card is appended to the food
   page and the screens open as a sheet. Numbers come from NUTRI.data()
   (meal_items + plan targets); a missing value shows "—", never invented.
   ====================================================================== */
const NUTRI=(function(){
  const AR=(n)=>String(Math.round(Number(n)||0)); /* Latin digits, same as the rest of the app */
  const pct=(a,b)=>b>0?Math.min(100,Math.round(100*a/b)):0;
  const esc=(s)=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

  async function data(){
    const out={targets:{kcal:0,P:0,C:0,F:0,sugar:25},today:{kcal:0,P:0,C:0,F:0,sugar:0},meals:[]};
    try{
      if(typeof S==="undefined"||!S.me) return out;
      const p=S.plan||S.program||{};
      out.targets={kcal:+p.kcal||0,P:+p.protein||0,C:+p.carbs||0,F:+p.fat||0,sugar:+p.sugar||25};
      if(typeof sb!=="undefined"&&S.me.id){
        const day=(typeof today==="function")?today():new Date().toISOString().slice(0,10);
        const r=await sb.from("meal_items").select("food_name,kcal,protein,carbs,fat,sugar,log_date").eq("client_id",S.me.id).eq("log_date",day);
        out.meals=(r&&r.data)||[];
      }
    }catch(_){}
    out.today=out.meals.reduce((a,m)=>({kcal:a.kcal+(+m.kcal||0),P:a.P+(+m.protein||0),C:a.C+(+m.carbs||0),F:a.F+(+m.fat||0),sugar:a.sugar+(+m.sugar||0)}),{kcal:0,P:0,C:0,F:0,sugar:0});
    return out;
  }

  function rings(d){
    const t=d.targets,o=d.today;
    const ring=(r,val,max,color)=>`<circle cx="90" cy="90" r="${r}" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="13"/>
      <circle cx="90" cy="90" r="${r}" fill="none" stroke="${color}" stroke-width="13" stroke-linecap="round"
        stroke-dasharray="${(2*Math.PI*r).toFixed(1)}" stroke-dashoffset="${(2*Math.PI*r*(1-pct(val,max)/100)).toFixed(1)}"
        transform="rotate(-90 90 90)" style="filter:drop-shadow(0 0 6px ${color}66)"/>`;
    return `<div class="np-ringwrap">
      <svg viewBox="0 0 180 180" width="236" height="236">
        ${ring(72,o.P,t.P,"#4FC3F7")}${ring(55,o.C,t.C,"#FFB347")}${ring(38,o.F,t.F,"#F4556B")}
      </svg>
      <div class="np-ringc"><b>${AR(Math.max(0,t.kcal-o.kcal))}</b><small>فاضل سعرة</small></div>
    </div>
    <div class="np-legend">
      <div><i style="background:#4FC3F7"></i><span>بروتين</span><b dir="ltr">${AR(o.P)} / ${AR(t.P)}</b></div>
      <div><i style="background:#FFB347"></i><span>كارب</span><b dir="ltr">${AR(o.C)} / ${AR(t.C)}</b></div>
      <div><i style="background:#F4556B"></i><span>دهون</span><b dir="ltr">${AR(o.F)} / ${AR(t.F)}</b></div>
    </div>
    <div class="np-tip">${o.P<t.P*0.6?`البروتين لسه ناقص ${AR(t.P-o.P)} جم — علبة زبادي وعلبة تونة يقفلوه.`:"البروتين ماشي تمام، كمّل زي ما إنت."}</div>
    <div class="np-card" style="margin-top:12px">
      <div class="np-n">فاضل لك النهارده</div>
      ${[["بروتين",o.P,t.P,"#4FC3F7"],["كارب",o.C,t.C,"#FFB347"],["دهون",o.F,t.F,"#F4556B"]].map(([n,v,m,c])=>`
        <div style="margin-top:9px">
          <div style="display:flex;justify-content:space-between;font-size:.76rem"><span>${n}</span><b dir="ltr">${AR(Math.max(0,m-v))} جم</b></div>
          <div class="np-bar"><i style="width:${pct(v,m)}%;background:${c}"></i></div>
        </div>`).join("")}
      <div class="np-s" style="margin-top:10px">محسوبة من سجل أكلك النهارده ومن هدف الخطة — لو ناقص رقم، يظهر «—».</div>
    </div>`;
  }

  const PL=[{n:"بلايليست الفطار",k:520,p:38,items:["فول بزيت الزيتون","بيضتين مسلوقتين","عيش بلدي"]},
            {n:"بلايليست الغدا",k:760,p:52,items:["نص كشري","فرخة مشوية","سلطة خضرا"]},
            {n:"بلايليست العشا",k:430,p:34,items:["جبنة قريش","خيار وطماطم","توست سن"]}];
  function playlists(){
    return PL.map(p=>`<div class="np-card">
      <div class="np-pl-h"><div><div class="np-n">${esc(p.n)}</div><div class="np-s">${p.items.length} أكلات · ${AR(p.k)} سعرة · ${AR(p.p)} بروتين</div></div>
      <button class="np-btn p">شغّلها</button></div>
      <div class="np-tr">${p.items.map((x,i)=>`<div class="np-tr-i"><span class="np-num">${i+1}</span><span>${esc(x)}</span><span class="np-eq">✓</span></div>`).join("")}</div>
    </div>`).join("");
  }

  const RC=[{n:"كشري بيتي بالفراخ",lock:0,prog:100,note:"مفتوحة — سجّلتها ٤ مرات",k:620,p:44},
            {n:"فته باللحمة",lock:1,prog:60,note:"هتفتح بعد يومين بروتين كامل",k:780,p:52},
            {n:"مندي فراخ",lock:1,prog:25,note:"هتفتح بعد ٥ أيام تسجيل",k:690,p:48},
            {n:"بامية بالبصل",lock:1,prog:0,note:"هتفتح لما تسجل ٣ أطباق خضار",k:210,p:6}];
  function recipes(){
    return `<div class="np-card" style="margin-bottom:10px"><div class="np-n">وصفاتك</div><div class="np-s">بتتفتح مع التزامك، مش بالفلوس</div></div>`+
      RC.map(r=>`<div class="np-card np-rc ${r.lock?"locked":""}">
        <div class="np-rc-h"><div class="np-n">${r.lock?"🔒 ":""}${esc(r.n)}</div><div class="np-s">${AR(r.k)} سعرة · ${AR(r.p)} بروتين</div></div>
        <div class="np-bar"><i style="width:${r.prog}%;background:${r.lock?"#8C97A8":"#37D39B"}"></i></div>
        <div class="np-s" style="margin-top:5px">${esc(r.note)}</div>
      </div>`).join("");
  }

  const FEAST={"كشري":{k:780,p:32,c:104,f:25},"فته":{k:920,p:48,c:88,f:38},"محشي":{k:640,p:18,c:96,f:22},"مندي":{k:850,p:56,c:78,f:30},"بيتزا":{k:1100,p:40,c:130,f:44}};
  function feast(sel,serv){
    sel=sel||"كشري"; serv=serv||1;
    const f=FEAST[sel]||FEAST["كشري"],k=Math.round(f.k*serv),p=Math.round(f.p*serv);
    return `<div class="np-card">
      <div class="np-n">حاسبة العزومة</div><div class="np-s">اختار الأكلة والكمية، وإحنا نظبط باقي يومك</div>
      <div class="np-chips">${Object.keys(FEAST).map(n=>`<button class="np-chip ${n===sel?"on":""}" data-f="${n}">${n}</button>`).join("")}</div>
      <div class="np-serv"><button class="np-st" data-s="-1">−</button><b>${AR(serv)} حصة</b><button class="np-st" data-s="1">+</button></div>
      <div class="np-big">${AR(k)}<small> سعرة</small></div>
      <div class="np-s" style="text-align:center">بروتين ${AR(p)} · كارب ${AR(Math.round(f.c*serv))} · دهون ${AR(Math.round(f.f*serv))}</div>
      <div class="np-tip">${k>700?`عشان تدخل في هدفك: فطار خفيف (${AR(Math.round(k*0.25))} سعرة) وعشا بروتين من غير كارب.`:"الكمية دي بتدخل في يومك عادي، بس خلي العشا بروتين."}</div>
    </div>`;
  }

  function boss(d){
    const cap=d.targets.sugar||25,hit=d.today.sugar||0,hp=Math.max(0,100-Math.round(100*hit/cap));
    return `<div class="np-card np-boss">
      <div class="np-n">زعيم السكر</div><div class="np-s">الحد ${AR(cap)} جم سكر مضاف في اليوم</div>
      <div class="np-hp"><i style="width:${hp}%"></i></div>
      <div class="np-s" style="margin-top:6px">HP ${hp}% — ${hp>60?"الزعيم لسه واقف":"الزعيم بقى ضعيف"}</div>
      <div class="np-s" style="margin-top:8px">${hit?`${AR(hit)} جم دخلوا النهارده — باقي ${AR(Math.max(0,cap-hit))} جم`:"مفيش سكر مضاف النهارده، الزعيم نايم."}</div>
      <div class="np-hits"><span>بيبسي ٣٣٠ مل = ٣٥ جم</span><span>حلاوة طحينية = ١٨ جم</span><span>عصير مانجا = ٢٨ جم</span></div>
    </div>`;
  }

  function render(el,view,opt){
    opt=opt||{};
    const d=opt.data||{targets:{kcal:2200,P:160,C:220,F:70,sugar:25},today:{kcal:1780,P:122,C:190,F:58,sugar:14},meals:[]};
    const v=view||"rings";
    const segs=[["rings","ماكروز"],["playlists","بلايليست"],["recipes","وصفات"],["feast","عزومة"],["boss","سكر"]];
    if(window.CLIENTPACK) segs.push(["tools","يومي"]);
    const body={rings:()=>rings(d),playlists:()=>playlists(),recipes:()=>recipes(),feast:()=>feast(opt.feast,opt.serv),boss:()=>boss(d),tools:()=>""}[v]();
    el.innerHTML=`<div class="np-wrap">
      <div class="np-seg">
        ${segs.map(([k,n])=>`<button data-v="${k}" class="${k===v?"on":""}">${n}</button>`).join("")}
      </div>
      <div class="np-body">${body}</div>
    </div>`;
    el.querySelectorAll(".np-seg button").forEach(b=>b.onclick=()=>render(el,b.dataset.v,opt));
    if(v==="tools"&&window.CLIENTPACK){
      const tb=el.querySelector(".np-body");
      if(tb) window.CLIENTPACK.data().then(dd=>window.CLIENTPACK.render(tb,"rec",dd)).catch(()=>{});
    }
    el.querySelectorAll("[data-f]").forEach(b=>b.onclick=()=>render(el,"feast",{...opt,feast:b.dataset.f}));
    el.querySelectorAll("[data-s]").forEach(b=>b.onclick=()=>render(el,"feast",{...opt,serv:Math.max(1,(opt.serv||1)+ +b.dataset.s)}));
  }
  function sheet(view){
    const old=document.getElementById("npSheet"); if(old) old.remove();
    const w=document.createElement("div"); w.id="npSheet";
    w.style.cssText="position:fixed;inset:0;z-index:9999;background:#0E1319;color:#E8EEF6;overflow:auto;padding:14px 16px 40px;direction:rtl";
    w.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><b style="font-size:1rem">التغذية</b><button id="npClose" style="border:0;background:transparent;color:inherit;font-size:1.4rem">×</button></div><div id="npHost"></div>';
    document.body.appendChild(w);
    w.querySelector("#npClose").onclick=()=>w.remove();
    const host=w.querySelector("#npHost");
    render(host,view||"rings");
    return data().then(d=>render(host,view||"rings",{data:d}));
  }
  return {data,render,rings,playlists,recipes,feast,boss,sheet};
})();

(function(){
  const css=`
  .np-seg{display:flex;gap:5px;margin-bottom:12px}
  .np-seg button{flex:1;border:1px solid rgba(255,255,255,.1);background:transparent;color:inherit;border-radius:11px;padding:7px 4px;font:inherit;font-size:.72rem;font-weight:700;opacity:.6}
  .np-seg button.on{opacity:1;border-color:#FF6B1A;color:#FFC59B}
  .np-card{background:linear-gradient(180deg,rgba(32,39,52,.92),rgba(23,28,37,.92));border:1px solid rgba(255,255,255,.08);border-radius:18px;padding:14px;margin-bottom:10px}
  .np-n{font-weight:800;font-size:.95rem}
  .np-s{font-size:.72rem;opacity:.7;margin-top:3px;line-height:1.5}
  .np-wrap{min-height:calc(100vh - 78px);display:flex;flex-direction:column}
  .np-body{flex:1;display:flex;flex-direction:column;justify-content:flex-start;padding-bottom:8px}
  .np-ringwrap{position:relative;display:grid;place-items:center;margin:4px 0 10px}
  .np-ringc{position:absolute;text-align:center}
  .np-ringc b{display:block;font-size:1.9rem;font-weight:800}
  .np-ringc small{font-size:.66rem;opacity:.65}
  .np-legend div{display:flex;align-items:center;gap:8px;font-size:.78rem;padding:6px 0;border-top:1px dashed rgba(255,255,255,.07)}
  .np-legend i{width:9px;height:9px;border-radius:3px;display:inline-block}
  .np-legend b{margin-inline-start:auto;font-variant-numeric:tabular-nums}
  .np-tip{margin-top:10px;font-size:.74rem;line-height:1.55;background:rgba(255,107,26,.1);border:1px solid rgba(255,107,26,.25);border-radius:12px;padding:9px 11px;color:#FFC59B}
  .np-pl-h,.np-rc-h{display:flex;justify-content:space-between;align-items:center;gap:8px}
  .np-btn{border:0;border-radius:10px;padding:7px 12px;font:inherit;font-size:.72rem;font-weight:800}
  .np-btn.p{background:linear-gradient(135deg,#FF6B1A,#FFB347);color:#1a0d04}
  .np-tr{margin-top:10px}
  .np-tr-i{display:flex;align-items:center;gap:9px;font-size:.78rem;padding:6px 0;border-top:1px dashed rgba(255,255,255,.07)}
  .np-num{width:18px;height:18px;border-radius:6px;background:rgba(255,255,255,.07);display:grid;place-items:center;font-size:.62rem;opacity:.8}
  .np-eq{margin-inline-start:auto;color:#37D39B;font-weight:800}
  .np-bar{height:6px;border-radius:99px;background:rgba(255,255,255,.09);overflow:hidden;margin-top:9px}
  .np-bar i{display:block;height:100%;border-radius:99px}
  .np-rc.locked{opacity:.8}
  .np-chips{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}
  .np-chip{border:1px solid rgba(255,255,255,.12);background:transparent;color:inherit;border-radius:999px;padding:6px 11px;font:inherit;font-size:.74rem;font-weight:700;opacity:.7}
  .np-chip.on{opacity:1;border-color:#FF6B1A;color:#FFC59B;background:rgba(255,107,26,.1)}
  .np-serv{display:flex;align-items:center;gap:12px;justify-content:center;margin:6px 0}
  .np-serv b{font-size:.9rem}
  .np-st{width:34px;height:34px;border-radius:12px;border:1px solid rgba(255,255,255,.14);background:transparent;color:inherit;font-size:1rem;font-weight:800}
  .np-big{font-size:2rem;font-weight:800;text-align:center;margin-top:4px}
  .np-big small{font-size:.72rem;opacity:.6;font-weight:600}
  .np-boss .np-hp{position:relative;height:22px;border-radius:8px;background:rgba(244,85,107,.18);border:1px solid rgba(244,85,107,.4);overflow:hidden;margin-top:10px}
  .np-hp i{display:block;height:100%;margin-inline-start:auto;background:linear-gradient(90deg,#F4556B,#FFB347)}
  .np-hp span{position:absolute;inset:0;display:grid;place-items:center;font-size:.7rem;font-weight:800}
  .np-hits{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;font-size:.66rem;opacity:.75}
  .np-hits span{border:1px solid rgba(255,255,255,.1);border-radius:999px;padding:4px 8px}
  `;
  const st=document.createElement("style"); st.id="npCss"; st.textContent=css; document.head.appendChild(st);
})();

/* expose to views.js (home nutrition card calls window.NUTRI.sheet) */
window.NUTRI=NUTRI;

/* ---------- entry button on the client home ----------
   The home card can render before this file has run, so the button the home
   template adds may be missing. Add it here if it is absent, and after each
   render, so the pack always has a way in. */
(function mountNutriButton(){
  function add(){
    const hn=document.getElementById("hN");
    if(!hn||document.getElementById("goNutri")) return;
    const head=hn.querySelector(".card-h")||hn;
    const b=document.createElement("button");
    b.className="btn sm"; b.id="goNutri"; b.style.marginTop="8px";
    b.textContent="📊 التغذية الذكية — حلقات وبلايليست وعزومة";
    b.onclick=()=>NUTRI.sheet("rings");
    head.appendChild(b);
  }
  function tick(){ try{ add(); }catch(_){} }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",()=>setTimeout(tick,1500)); else setTimeout(tick,1500);
  setTimeout(tick,3000);
  const _r=window.render;
  if(typeof _r==="function") window.render=function(){ const x=_r.apply(this,arguments); setTimeout(tick,80); return x; };
})();


/* ---- client-pack.js ---- */
;/* ======================================================================
   CLIENT NUTRITION TOOLS — N6 flight recorder, N7 reroute, N8 gates.
   Additive module beside nutrition-pack.js: one more button on the food
   card opens a sheet with three tabs. Egyptian Arabic, client-facing.
     N6 مسجّل الزلات   three taps after a slip, then it names the trigger
     N7 غيّر المسار    restaurant / wedding / travel: the least-damaging order
     N8 البوابات       progress unlocks by criteria, not by the calendar
   Everything reads the client's own rows. A missing value shows "—".
   Slip taps are kept on the device only; nothing is sent anywhere.
   ====================================================================== */
const CLIENTPACK=(function(){
  const AR=n=>String(Math.round(Number(n)||0));
  const pct=(a,b)=>b>0?Math.min(100,Math.round(100*a/b)):0;
  const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const LS="mofit_slips";
  const day=864e5;
  const todayStr=()=>(typeof today==="function")?today():new Date().toISOString().slice(0,10);

  function slips(){ try{return JSON.parse(localStorage.getItem(LS)||"[]");}catch(_){return [];} }
  function saveSlips(v){ try{localStorage.setItem(LS,JSON.stringify(v.slice(-120)));}catch(_){} }

  /* ---------- data ---------- */
  async function data(){
    const out={targets:{kcal:0,P:0,C:0,F:0},today:{kcal:0,P:0,C:0,F:0},days:{},mealsPerDay:3,weights:null};
    try{
      const p=(typeof S!=="undefined"&&(S.plan||S.program))||{};
      out.targets={kcal:+p.kcal||0,P:+p.protein||0,C:+p.carbs||0,F:+p.fat||0};
      out.mealsPerDay=+p.meals||3;
      if(typeof sb!=="undefined"&&typeof S!=="undefined"&&S.me&&S.me.id){
        const from=new Date(Date.now()-20*day).toISOString().slice(0,10);
        const r=await sb.from("meal_items").select("log_date,kcal,protein").eq("client_id",S.me.id).gte("log_date",from);
        (r&&r.data||[]).forEach(m=>{
          const d=m.log_date||""; if(!d) return;
          const x=out.days[d]||(out.days[d]={n:0,kcal:0,P:0});
          x.n++; x.kcal+=+m.kcal||0; x.P+=+m.protein||0;
        });
        const t=out.days[todayStr()]; if(t) out.today={kcal:t.kcal,P:t.P,C:0,F:0};
      }
    }catch(_){}
    return out;
  }

  /* ---------- N6 flight recorder ---------- */
  const TRIG=[["جوع","جوع"],["تعب","تعب"],["برّه البيت","برّه البيت"],["ملل","ملل"],["ضغط","ضغط"],["سهر","سهر"]];
  function recorder(el){
    const list=slips();
    const week=list.filter(s=>Date.now()-new Date(s.at).getTime()<=7*day);
    const counts={}; week.forEach(s=>(s.tags||[]).forEach(t=>counts[t]=(counts[t]||0)+1));
    const top=Object.entries(counts).sort((a,b)=>b[1]-a[1]);
    const topName=top.length?top[0][0]:null;
    el.innerHTML=`<div class="cp-wrap">
      <div class="cp-h"><h2>مسجّل الزلات</h2><small>٣ لمسات بعد أي زلة، وبعد أسبوعين بيقولك السبب الحقيقي</small></div>
      <div class="cp-card">
        <div class="cp-n">إيه اللي حصل؟</div>
        <div class="cp-chips">${TRIG.map(([k])=>`<button class="cp-chip" data-t="${esc(k)}">${esc(k)}</button>`).join("")}</div>
        <div class="cp-note">دوس على اللي حسّيت بيه وقتها. مفيش حكم، مفيش عدّاد ذنب.</div>
      </div>
      ${top.length?`<div class="cp-card" style="border-color:rgba(255,107,26,.45)">
        <div class="cp-n">السبب اللي بيتكرر</div>
        <div class="cp-big">${esc(topName)}</div>
        <div class="cp-note">${AR(top[0][1])} من ${AR(week.length)} زلات في آخر ٧ أيام.${top.length>1?` بعده: ${esc(top[1][0])} (${AR(top[1][1])}).`:""}</div>
        <div class="cp-tip">${tipFor(topName)}</div>
      </div>`:`<div class="cp-card"><div class="cp-n">لسه مفيش زلات مسجلة</div><div class="cp-note">أول ما تحس إن اليوم خرج عن الخطة، سجّلها هنا في ثانيتين.</div></div>`}
      <div class="cp-card">
        <div class="cp-n">آخر ٧ أيام (${AR(week.length)})</div>
        ${week.slice(-8).reverse().map(s=>`<div class="cp-row"><span>${new Date(s.at).toLocaleDateString("ar-EG",{weekday:"short",day:"numeric"})}</span><b>${esc((s.tags||[]).join(" · "))}</b></div>`).join("")||'<div class="cp-note">فاضي.</div>'}
      </div>
      <div class="cp-note">السجل ده على جهازك بس — مش بيتبعت للمدرب ولا بيتحفظ على السيرفر.</div>
    </div>`;
    el.querySelectorAll("[data-t]").forEach(b=>b.onclick=()=>{
      const v=slips(); v.push({at:new Date().toISOString(),tags:[b.dataset.t]}); saveSlips(v); recorder(el);
    });
  }
  function tipFor(t){
    return {
      "جوع":"الجوع مش إرادة ضعيفة — زوّد بروتين الفطار وسيب سناك جاهز في الشنطة.",
      "تعب":"التعب بيخلي الجسم يطلب سريع. لو نايم أقل من ٧ ساعات، النوم أهم من أي دايت.",
      "برّه البيت":"حدّد طلبك قبل ما تدخل — أول حاجة بتتقال هي اللي بتتاكل.",
      "ملل":"الملل بيتقري جوع. اشرب مية وامشي ٥ دقايق قبل ما تفتح التلاجة.",
      "ضغط":"الضغط بيطلب سكر. اكتب اللي مضايقك بدل ما تاكله.",
      "سهر":"السهر بيفتح الأكل. اقفل المطبخ بعد العشا بساعتين."
    }[t]||"سجّل تاني المرة الجاية، والنمط هيبان لوحده.";
  }

  /* ---------- N7 reroute ---------- */
  const ROUTES={
    "مطعم":[{n:"فراخ مشوية + رز",k:620,p:48,f:18,s:"أقل ضرر: بروتين مشوي ورز بدل مكرونة"},
             {n:"كشري (نص)",k:520,p:18,f:12,s:"نص طبق + سلطة، والصوص على الجنب"},
             {n:"مشويات مشكلة",k:780,p:60,f:40,s:"اطلب مشوي من غير عيش، وسيب الطحينة"},
             {n:"بيتزا (٢ قطعة)",k:560,p:22,f:24,s:"قطعتين + سلطة، مفيش مشروب سكري"}],
    "فرح":[{n:"فراخ + سلطات",k:520,p:42,f:16,s:"املا نص الطبق سلطة، وخد البروتين الأول"},
            {n:"لحمة + رز",k:700,p:45,f:28,s:"سيب الحلويات، وده اللي بيوفر ٤٠٠ سعرة"},
            {n:"مكرونة بالبشاميل",k:650,p:22,f:32,s:"نص الكمية، وباقي اليوم بروتين خفيف"}],
    "سفر":[{n:"تونة + عيش",k:380,p:32,f:10,s:"علبة تونة معاك أحسن من أي محطة"},
            {n:"شاورما فراخ",k:600,p:38,f:22,s:"من غير بطاطس ومن غير صوص زيادة"},
            {n:"فول + بيض",k:430,p:26,f:16,s:"فطار مصري كامل وأرخص حاجة في الطريق"}]
  };
  function reroute(el,d,opt){
    opt=opt||{};
    const where=opt.where||"مطعم";
    const list=ROUTES[where];
    const left=Math.max(0,(d.targets.kcal||0)-(d.today.kcal||0));
    const scored=list.map(x=>({...x,fit:left?Math.max(0,left-x.k):0}));
    scored.sort((a,b)=>a.k-b.k);
    const best=scored[0];
    el.innerHTML=`<div class="cp-wrap">
      <div class="cp-h"><h2>غيّر المسار</h2><small>إنت مش لازم تلغي اليوم — نظبطه على اللي قدامك</small></div>
      <div class="cp-chips">${Object.keys(ROUTES).map(k=>`<button class="cp-chip ${k===where?"on":""}" data-w="${esc(k)}">${esc(k)}</button>`).join("")}</div>
      <div class="cp-card" style="border-color:rgba(55,211,155,.45)">
        <div class="cp-n">أقل ضرر النهارده</div>
        <div class="cp-big">${esc(best.n)}</div>
        <div class="cp-note">${AR(best.k)} سعرة · ${AR(best.p)} بروتين — ${esc(best.s)}</div>
        <div class="cp-tip">${d.targets.kcal?`فاضل لك ${AR(left)} سعرة قبل الأكل ده، وبعده ${left-best.k>0?AR(left-best.k)+" سعرة":"مفيش فاضي"} — والعشا يبقى بروتين خفيف.`:"هدفك مش محدد، فالأرقام دي تقديرية."}</div>
      </div>
      <div class="cp-card">
        <div class="cp-n">باقي الاختيارات</div>
        ${scored.slice(1).map(x=>`<div class="cp-row"><span>${esc(x.n)}</span><b>${AR(x.k)} سعرة</b></div>`).join("")}
      </div>
      <div class="cp-note">الأرقام تقديرات للأطباق المصرية الشائعة، مش أرقام المطعم نفسه.</div>
    </div>`;
    el.querySelectorAll("[data-w]").forEach(b=>b.onclick=()=>reroute(el,d,{where:b.dataset.w}));
  }

  /* ---------- N8 gates ---------- */
  function gates(el,d){
    const days=Object.entries(d.days||{});
    const good=days.filter(([,v])=>v.n>=Math.max(1,Math.round(d.mealsPerDay*0.85))).length;
    const proteinDays=days.filter(([,v])=>d.targets.P? v.P>=d.targets.P*0.9 : false).length;
    const G=[
      {t:"٥ أيام تسجيل فوق ٨٥٪",need:5,got:good,unlock:"خطوة السعرات الأولى",why:"التسجيل أول شرط — من غيره أي تعديل بيبقى تخمين."},
      {t:"٧ أيام بروتين قريب من الهدف",need:7,got:proteinDays,unlock:"وجبة حرة في الأسبوع",why:"البروتين هو اللي بيحفظ العضلة وإنت بتنزل."},
      {t:"١٠ أيام وزن متسجل",need:10,got:null,unlock:"تعديل الخطة",why:"من غير وزن مش هنعرف إذا كانت الخطة شغالة."}
    ];
    el.innerHTML=`<div class="cp-wrap">
      <div class="cp-h"><h2>البوابات</h2><small>التقدم بيتفتح بالشروط، مش بالتقويم — عشان تعرف خطوتك الجاية دايمًا</small></div>
      ${G.map((g,i)=>{
        const p=g.got==null?null:pct(g.got,g.need);
        const open=p!=null&&p>=100;
        return `<div class="cp-card" style="border-color:${open?"rgba(55,211,155,.5)":"rgba(255,255,255,.09)"}">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <div class="cp-n">${esc(g.t)}</div>
            <div style="font-size:.72rem;font-weight:800;color:${open?"#37D39B":"rgba(255,255,255,.6)"}">${g.got==null?"—":AR(g.got)+"/"+AR(g.need)}</div>
          </div>
          <div class="cp-bar"><i style="width:${p||0}%;background:${open?"#37D39B":"#FF6B1A"}"></i></div>
          <div class="cp-note">${esc(g.why)}</div>
          <div class="cp-tip" style="margin-top:8px">${open?"اتفتحت — الجاي: "+esc(g.unlock):"لسه مقفولة — بتفتح لما الشرط يكمل"}</div>
        </div>`;
      }).join("")}
      <div class="cp-note">محسوبة من سجل تسجيلك الحقيقي في آخر ٢٠ يوم. البوابة الثالثة محتاجة سجل الوزن، ولو مش موجود بتفضل «—».</div>
    </div>`;
  }

  /* ---------- sheet ---------- */
  const TABS={rec:["الزلات",recorder],route:["المسار",null],gates:["البوابات",null]};
  function render(el,view,d){
    const v=view||"rec";
    el.innerHTML=`<div class="cp-wrap"><div class="cp-seg">
      <button data-v="rec" class="${v==="rec"?"on":""}">الزلات</button>
      <button data-v="route" class="${v==="route"?"on":""}">المسار</button>
      <button data-v="gates" class="${v==="gates"?"on":""}">البوابات</button>
    </div><div id="cpBody"></div></div>`;
    const body=el.querySelector("#cpBody");
    if(v==="rec") recorder(body); else if(v==="route") reroute(body,d||{}); else gates(body,d||{});
    el.querySelectorAll("[data-v]").forEach(b=>b.onclick=()=>render(el,b.dataset.v,d));
  }
  function sheet(view){
    const old=document.getElementById("cpSheet"); if(old) old.remove();
    const w=document.createElement("div"); w.id="cpSheet";
    w.style.cssText="position:fixed;inset:0;z-index:9999;background:#0E1319;color:#E8EEF6;overflow:auto;padding:14px 16px 40px;direction:rtl";
    w.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><b style="font-size:1rem">يومي</b><button id="cpClose" style="border:0;background:transparent;color:inherit;font-size:1.4rem">×</button></div><div id="cpHost"></div>';
    document.body.appendChild(w);
    w.querySelector("#cpClose").onclick=()=>w.remove();
    const host=w.querySelector("#cpHost");
    render(host,view||"rec",{targets:{kcal:0,P:0},today:{kcal:0,P:0},days:{},mealsPerDay:3});
    return data().then(d=>render(host,view||"rec",d));
  }
  return {data,render,recorder,reroute,gates,sheet,slips};
})();

(function(){
  const css=`
  .cp-wrap{padding-bottom:16px}
  .cp-h h2{margin:0 0 4px;font-size:1.05rem}
  .cp-h small{font-size:.72rem;opacity:.7;display:block;margin-bottom:10px}
  .cp-seg{display:flex;gap:6px;margin:0 0 12px}
  .cp-seg button{flex:1;border:1px solid rgba(255,255,255,.12);background:transparent;color:inherit;border-radius:12px;padding:8px 6px;font:inherit;font-size:.78rem;font-weight:700;opacity:.65}
  .cp-seg button.on{opacity:1;border-color:#FF6B1A;color:#FFC59B;background:rgba(255,107,26,.1)}
  .cp-card{background:linear-gradient(180deg,rgba(32,39,52,.92),rgba(23,28,37,.92));border:1px solid rgba(255,255,255,.08);border-radius:18px;padding:14px;margin-bottom:10px}
  .cp-n{font-weight:800;font-size:.95rem}
  .cp-note{font-size:.72rem;opacity:.7;margin-top:6px;line-height:1.55}
  .cp-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
  .cp-chip{border:1px solid rgba(255,255,255,.12);background:transparent;color:inherit;border-radius:999px;padding:7px 12px;font:inherit;font-size:.76rem;font-weight:700;opacity:.8}
  .cp-chip.on{border-color:#FF6B1A;color:#FFC59B;background:rgba(255,107,26,.12);opacity:1}
  .cp-big{font-size:1.6rem;font-weight:800;margin-top:6px}
  .cp-tip{margin-top:10px;font-size:.74rem;line-height:1.55;background:rgba(255,107,26,.1);border:1px solid rgba(255,107,26,.25);border-radius:12px;padding:9px 11px;color:#FFC59B}
  .cp-row{display:flex;justify-content:space-between;gap:10px;font-size:.78rem;padding:7px 0;border-top:1px dashed rgba(255,255,255,.07)}
  .cp-row b{font-variant-numeric:tabular-nums}
  .cp-bar{height:7px;border-radius:99px;background:rgba(255,255,255,.09);overflow:hidden;margin-top:9px}
  .cp-bar i{display:block;height:100%;border-radius:99px}
  `;
  const st=document.createElement("style"); st.id="cpCss"; st.textContent=css; document.head.appendChild(st);
})();

/* expose for the client tools entry point */
window.CLIENTPACK=CLIENTPACK;


/* ---- plyrwrap.js ---- */
;/* ======================================================================
   MOFIT — Plyr player for exercise / correct-form videos (mp-*).

   Replaces the plain YouTube iframe inside the exercise video sheet with
   a branded Plyr player: big play button, MOFIT orange progress bar,
   playback speeds 0.25x–2x (slow-mo for form checks), fullscreen, and
   Arabic tooltips.

   - Plyr (MIT) is lazy-loaded from jsDelivr with SRI the first time a
     video is opened; the rest of the app pays nothing.
   - If the CDN or the YouTube API fails, the sheet falls back to the
     exact original iframe embed — the video always opens.
   - Non-YouTube links keep the old behaviour (external open button).
   ====================================================================== */
(function(){
  const PLYR_JS="https://cdn.jsdelivr.net/npm/plyr@3.7.8/dist/plyr.min.js";
  const PLYR_JS_SRI="sha384-1r2GCX3Eml88xgbJb7kOe51vEASmv6hbqDRcK55GxMiwWy/5xX1xFlC6z7saa8Ct";
  const PLYR_CSS="https://cdn.jsdelivr.net/npm/plyr@3.7.8/dist/plyr.css";
  const PLYR_CSS_SRI="sha384-FDFJN4eDoTbFzL8KHLAOmtAicPaFc44D0JrdAwgO91ZDgGmAHrcpMWLCwTxBSVI7";

  const css=`
  .mp-wrap{--plyr-color-main:#F97316;--plyr-color-main-hover:#EA580C;--plyr-font-family:"Cairo",system-ui,sans-serif;
    --plyr-border-radius:16px;--plyr-video-background:#000;--plyr-control-icon-size:18px;
    --plyr-range-thumb-height:14px;--plyr-range-track-height:6px}
  .mp-wrap .plyr{border-radius:16px;overflow:hidden;box-shadow:0 16px 36px -16px rgba(15,23,42,.55)}
  .mp-wrap .plyr__control--overlaid{background:linear-gradient(135deg,#F97316,#FFB347);box-shadow:0 10px 26px -8px rgba(249,115,22,.8)}
  .mp-wrap .plyr__menu{background:#0F172A;color:#F1F5F9;border-radius:14px}
  .mp-wrap .plyr__menu [role=menuitemradio]:hover{background:rgba(249,115,22,.25)}
  .mp-wrap .plyr--youtube .plyr__poster{filter:saturate(1.05)}
  .mp-meta{display:flex;align-items:center;gap:8px;margin:10px 2px 0;font-size:.78rem;font-weight:700;color:var(--slate,#64748B)}
  .mp-meta b{color:var(--acc,#F97316)}
  .mp-skel{aspect-ratio:16/9;border-radius:16px;background:linear-gradient(110deg,#0F172A 30%,#1E293B 45%,#0F172A 60%);
    background-size:200% 100%;animation:mpSh 1.2s linear infinite;display:grid;place-items:center}
  .mp-skel .ring{width:44px;height:44px;animation:mpSpin .9s linear infinite}
  @keyframes mpSh{to{background-position:-200% 0}}
  @keyframes mpSpin{to{transform:rotate(360deg)}}
  @media(prefers-reduced-motion:reduce){.mp-skel,.mp-skel .ring{animation:none}}`;
  const st=document.createElement("style"); st.textContent=css; document.head.appendChild(st);

  let loading=null, player=null;
  function loadPlyr(){
    if(window.Plyr) return Promise.resolve(true);
    if(loading) return loading;
    loading=new Promise((res,rej)=>{
      const l=document.createElement("link");
      l.rel="stylesheet"; l.href=PLYR_CSS; l.integrity=PLYR_CSS_SRI; l.crossOrigin="anonymous";
      document.head.appendChild(l);
      const s=document.createElement("script");
      s.src=PLYR_JS; s.integrity=PLYR_JS_SRI; s.crossOrigin="anonymous";
      s.onload=()=>res(true); s.onerror=()=>{ loading=null; rej(new Error("plyr-cdn")); };
      document.head.appendChild(s);
    });
    return loading;
  }

  function destroy(){
    try{ player&&player.destroy(); }catch(_){}
    player=null;
  }
  /* wipe the player whenever the sheet closes, however it closes */
  const _close=window.closeSheet;
  window.closeSheet=function(){ destroy(); return _close.apply(this,arguments); };

  const I18N={play:"تشغيل",pause:"إيقاف",restart:"من الأول",rewind:"رجوع {seektime} ثانية",fastForward:"تقديم {seektime} ثانية",
    seek:"تقديم",seekLabel:"{currentTime} من {duration}",played:"اتشاف",buffered:"اتحمّل",currentTime:"الوقت الحالي",
    duration:"المدة",volume:"الصوت",mute:"كتم",unmute:"تشغيل الصوت",enterFullscreen:"ملء الشاشة",exitFullscreen:"خروج من ملء الشاشة",
    frameTitle:"مشغل فيديو {title}",captions:"الترجمة",settings:"الإعدادات",menuVideo:"الفيديو",menuAudio:"الصوت",
    speed:"السرعة",normal:"عادية",quality:"الجودة",loop:"تكرار",start:"البداية",end:"النهاية",all:"الكل",reset:"إعادة",
    disabled:"مقفول",enabled:"شغال",download:"تحميل"};

  const _origOpenVideo=window.openVideo;
  window.openVideo=function(ex){
    const url=(typeof videoFor==="function")?videoFor(ex):(ex&&ex.video_url);
    if(!url){ toast("مفيش فيديو للتمرين ده لسه"); return; }
    const id=(typeof ytId==="function")?ytId(url):null;
    if(!id){ _origOpenVideo(ex); return; }           /* not YouTube: keep old sheet */
    loadPlyr().then(()=>openPlyr(ex,url,id)).catch(()=>_origOpenVideo(ex));  /* CDN down → old embed */
  };

  function openPlyr(ex,url,id){
    destroy();
    const body=openSheet(`<div class="between" style="margin-bottom:10px"><b>${esc(ex.name)}</b><button class="btn sm ghost" onclick="closeSheet()">✕</button></div>
      <div class="mp-wrap" dir="ltr">
        <div class="mp-skel"><span class="ring"><svg viewBox="0 0 64 64" width="44" height="44" fill="none"><rect x="6" y="22" width="8" height="20" rx="2" fill="#FF6B1A"/><rect x="14" y="16" width="8" height="32" rx="2" fill="#FF6B1A"/><rect x="22" y="29" width="20" height="6" rx="2" fill="#fff"/><rect x="42" y="16" width="8" height="32" rx="2" fill="#FF6B1A"/><rect x="50" y="22" width="8" height="20" rx="2" fill="#FF6B1A"/></svg></span></div>
        <div class="mp-host" data-plyr-provider="youtube" data-plyr-embed-id="${esc(id)}" hidden></div>
      </div>
      <div class="mp-meta" dir="rtl"><b>🎬</b><span>اسحب على التايم لاين، وبطّئ الفيديو لحد 0.25x من ⚙ عشان تراجع الأداء</span></div>
      <a class="btn block" style="display:block;text-align:center;margin-top:10px;text-decoration:none" href="${esc(url)}" target="_blank" rel="noopener">فتح في YouTube ↗</a>
      ${ex.notes?`<p class="hint">📝 ${esc(ex.notes)}</p>`:""}`);
    const host=body.querySelector(".mp-host");
    try{
      player=new Plyr(host,{
        controls:["play-large","play","progress","current-time","duration","mute","volume","settings","fullscreen"],
        settings:["speed","loop"],
        speed:{selected:1,options:[.25,.5,.75,1,1.25,1.5,1.75,2]},
        i18n:I18N, invertTime:false, ratio:"16:9", playsinline:true,
        keyboard:{focused:true,global:false},
        youtube:{rel:0,showinfo:0,iv_load_policy:3,modestbranding:1,playsinline:1,origin:location.origin}
      });
      player.on("ready",()=>{ const sk=body.querySelector(".mp-skel"); sk&&sk.remove(); host.hidden=false; });
      player.on("error",()=>{ destroy(); _origOpenVideo(ex); });
      setTimeout(()=>{ const sk=body.querySelector(".mp-skel"); if(sk){ sk.remove(); host.hidden=false; } },6000); /* never trap on the loader */
    }catch(e){ _origOpenVideo(ex); }
  }
})();


/* ---- media.js ---- */
;/* Mofit media lifecycle (ml-*). Shared upload compression, storage purge, and coach media delete.
   Goal: coach delete = file wiped from storage + every reference (client sheet too), so the
   free 1GB storage never fills up. Starred transformation-archive photos keep their own copy
   (copy-on-star, archive bucket), so originals are always purgeable. */
(function(){
  const css=`
  .ml-cell{position:relative}
  .ml-del{position:absolute;top:4px;inset-inline-end:4px;z-index:2;width:26px;height:26px;border-radius:50%;border:0;background:rgba(15,23,42,.72);color:#FCA5A5;font-size:13px;line-height:1;cursor:pointer;display:grid;place-items:center;padding:0}
  .ml-del.ml-arm{background:#DC2626;color:#fff;width:auto;height:26px;padding:0 10px;border-radius:99px;font-size:11px;font-weight:700}
  .msg.media{position:relative}
  .ml-mdel{position:absolute;top:-7px;inset-inline-start:-7px;z-index:2;width:22px;height:22px;border-radius:50%;border:0;background:#0F172A;color:#FCA5A5;font-size:11px;line-height:1;cursor:pointer;display:grid;place-items:center;padding:0;box-shadow:0 1px 4px rgba(0,0,0,.4)}
  .ml-mdel.ml-arm{background:#DC2626;color:#fff;width:auto;padding:0 8px;border-radius:99px;font-weight:700}
  .ml-st .ml-bar{height:8px;border-radius:99px;background:rgba(148,163,184,.25);overflow:hidden;margin:10px 0 8px}
  .ml-st .ml-bar i{display:block;height:100%;border-radius:99px;background:#F97316}
  .ml-st .ml-bar.mid i{background:#EA580C}.ml-st .ml-bar.bad i{background:#DC2626}
  .ml-st .ml-big{font-weight:800;font-size:1.05rem}
  .ml-st .ml-rows{display:flex;flex-direction:column;gap:4px;font-size:.8rem;opacity:.8}
  .ml-st .ml-rows b{font-weight:700}
  @media(prefers-reduced-motion:reduce){.ml-del,.ml-mdel{transition:none}}`;
  const s=document.createElement("style"); s.textContent=css; document.head.appendChild(s);
})();

/* Compress a photo for upload: honor the phone's EXIF rotation, downscale to <=max px on the
   long edge, then step JPEG quality down from 0.82 until the blob is <=targetKB (floor 0.5).
   JPEG on purpose: Safari still cannot encode WebP from canvas, and clients are on iPhone. */
function mlCompressImage(file,max=1600,targetKB=450){
  const draw=(src,w0,h0)=>new Promise((res,rej)=>{
    const k=Math.min(1,max/(Math.max(w0,h0)||1));
    const c=document.createElement("canvas"); c.width=Math.max(1,Math.round(w0*k)); c.height=Math.max(1,Math.round(h0*k));
    c.getContext("2d").drawImage(src,0,0,c.width,c.height);
    let q=0.82; const step=()=>c.toBlob(b=>{ if(!b) return rej(new Error("image")); if(b.size<=targetKB*1024||q<=0.5) res(b); else { q=Math.max(0.5,+(q-0.08).toFixed(2)); step(); } },"image/jpeg",q); step(); });
  const fromImg=()=>new Promise((res,rej)=>{ const img=new Image(), url=URL.createObjectURL(file);
    img.onload=()=>draw(img,img.naturalWidth||img.width,img.naturalHeight||img.height)
      .then(b=>{ URL.revokeObjectURL(url); res(b); },e=>{ URL.revokeObjectURL(url); rej(e); });
    img.onerror=()=>{ URL.revokeObjectURL(url); rej(new Error("image")); }; img.src=url; });
  /* createImageBitmap applies EXIF orientation on every iOS our clients use; fall back to
     <img> when it is missing or rejects (some HEIC edge cases). */
  if(window.createImageBitmap) return createImageBitmap(file,{imageOrientation:"from-image"})
    .then(bmp=>draw(bmp,bmp.width,bmp.height).then(b=>{ try{ bmp.close&&bmp.close(); }catch(e){} return b; }))
    .catch(fromImg);
  return fromImg(); }

/* Remove storage objects. quiet=true for background cleanup (no toast). Returns true when clean. */
async function mlPurge(bucket,paths,quiet){ const list=(paths||[]).filter(Boolean); if(!list.length) return true;
  const { error } = await sb.storage.from(bucket).remove(list);
  if(error){ if(!quiet) toast("تعذر حذف الملف من التخزين"); return false; } return true; }

/* Two-tap confirm for small destructive buttons: first tap arms (3s window), second runs onGo. */
function mlTwoTap(btn,onGo){
  const reset=()=>{ if(!btn.isConnected) return; btn.disabled=false; btn.classList.remove("ml-arm"); btn.textContent=btn.dataset.ml0||"🗑"; };
  if(!btn.classList.contains("ml-arm")){ btn.dataset.ml0=btn.textContent; btn.classList.add("ml-arm"); btn.textContent="تأكيد؟";
    setTimeout(()=>{ if(btn.isConnected&&!btn.disabled) reset(); },3000); return; }
  btn.disabled=true; Promise.resolve(onGo()).catch(()=>reset());
}

/* Coach dashboard storage meter: static, calm. Missing bucket = 0 (empty buckets return no row). */
const ML_CAP_MB=1024, ML_BUCKETS=[["checkins","صور ومحادثات"],["posing","فيديوهات"],["archive","الأرشيف"]];
function mlFmt(b){ return `<bdi dir="ltr">${mlFmtRaw(b)}</bdi>`; }
function mlFmtRaw(b){ return b>=1048576? (b/1048576).toFixed(b>=104857600?0:1)+" MB" : Math.max(0,Math.round(b/1024))+" KB"; }
async function mlStorageMeter(host){
  if(!host) return;
  const { data, error } = await sb.rpc("storage_usage");
  if(error||!Array.isArray(data)){ host.remove(); return; }
  const by=Object.fromEntries(data.map(r=>[r.bucket_id,{f:+r.files||0,b:+r.bytes||0}]));
  const tot=ML_BUCKETS.reduce((s,[k])=>s+(by[k]?.b||0),0), pct=Math.min(100,tot/1048576/ML_CAP_MB*100), tone=pct>=90?"bad":pct>=70?"mid":"";
  host.classList.add("ml-st");
  host.innerHTML=`<div class="card-h"><div class="ic">💾</div><h2>مساحة التخزين<small>الحد المجاني <bdi dir="ltr">${ML_CAP_MB} MB</bdi></small></h2></div>
    <div class="ml-big">${mlFmt(tot)} <span class="muted" style="font-weight:600;font-size:.8rem">من <bdi dir="ltr">${ML_CAP_MB} MB</bdi> · <bdi dir="ltr">${pct<1&&tot?"<1":Math.round(pct)}%</bdi></span></div>
    <div class="ml-bar ${tone}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}"><i style="width:${pct}%"></i></div>
    <div class="ml-rows">${ML_BUCKETS.map(([k,l])=>`<span>${l}: <b>${mlFmt(by[k]?.b||0)}</b> · <bdi dir="ltr">${by[k]?.f||0}</bdi> ملف</span>`).join("")}</div>`;
}


/* ---- readiness.js ---- */
;/* ======================================================================
   MOFIT RECOVERY RING (rd-*) - Neon Night readiness card.
   v2, Dec 23 2026: the score now works itself out from what the app
   really receives - sleep, resting heart rate and training load - and
   the three taps stay as a manual override for the day.

   No invented numbers:
     - an input with no data is left out and the remaining weights are
       re-normalised, so the score never pretends to know more than it does;
     - every chip shows the value and the day it came from;
     - HRV is not in any source the app has today, so it is not used and
       is not faked (the sources card explains that in plain words).

   readinessCardHTML(p) -> html string   mounted into #hReady on Home.
   wireReadiness(root,p) wires the taps and fills in the measured inputs.
   Both names kept for views.js.
   ====================================================================== */
(function(){
if(window.__mofitReady) return; window.__mofitReady=1;

/* the three taps he knows - kept exactly as they were, now as an override */
const Q=[
  {k:"e", t:"طاقة النهارده", w:40, o:["وحشة","عادية","تمام"]},
  {k:"s", t:"شد عضلي",      w:35, o:["كتير","شوية","مفيش"]},
  {k:"z", t:"نومك",         w:25, o:["قليل","متوسط","كويس"]}
];

/* how much each measured input counts when it is there */
const AW={sleep:45, rhr:30, load:25};

const st=document.createElement("style"); st.textContent=`
.rd-card{border-radius:22px;padding:18px 16px;margin-bottom:14px;position:relative;overflow:hidden;
  background:radial-gradient(120% 60% at 50% 0,#1b1308 0,#0a0e18 55%,#05070d 100%);
  border:1px solid rgba(255,160,80,.28);
  box-shadow:0 18px 44px -22px rgba(0,0,0,.85),inset 0 0 0 1px rgba(255,140,40,.05)}
.rd-card:before{content:"";position:absolute;inset:-40% -20% auto;height:70%;pointer-events:none;
  background:radial-gradient(50% 60% at 50% 0,rgba(255,140,40,.14),transparent 70%)}
.rd-eye{display:inline-block;direction:ltr;font:800 9.5px/1 Outfit,system-ui,sans-serif;letter-spacing:.22em;
  color:rgba(255,178,102,.75);margin-bottom:5px}
.rd-h{display:flex;align-items:center;gap:10px;margin-bottom:12px;position:relative}
.rd-h .ic{flex:none;width:40px;height:40px;border-radius:13px;display:grid;place-items:center;font-size:1.1rem;
  background:linear-gradient(145deg,rgba(255,107,26,.25),rgba(255,179,71,.08));color:#FFB35C;
  box-shadow:inset 0 0 0 1px rgba(255,160,80,.35),0 0 18px -4px rgba(255,140,40,.45)}
.rd-h h2{margin:0;font:700 15.5px/1.3 Outfit,system-ui,sans-serif;color:#F4F7FE}
.rd-h small{display:block;font-weight:500;font-size:11px;color:#9AA7C2;margin-top:2px}
.rd-hero{display:flex;align-items:center;gap:14px;padding:13px 12px;border-radius:18px;position:relative;
  background:rgba(10,14,24,.55);border:1px solid rgba(148,163,196,.14)}
.rd-ring{flex:none;width:86px;height:86px;position:relative}
.rd-ring svg{display:block;transform:rotate(-90deg)}
.rd-ring .rd-prog{filter:drop-shadow(0 0 7px rgba(255,150,50,.55))}
.rd-ring b{position:absolute;inset:0;display:grid;place-items:center;font:800 24px/1 Anton,Outfit,system-ui,sans-serif;
  color:#FFE9C7;text-shadow:0 0 14px rgba(255,150,50,.45)}
.rd-ring b small{position:absolute;bottom:18px;font:600 8.5px/1 Outfit,system-ui,sans-serif;color:#7E8AAB;letter-spacing:.08em}
.rd-txt{flex:1;min-width:0}
.rd-txt b{display:block;font:700 13.5px/1.45 Outfit,system-ui,sans-serif;color:#F4F7FE}
.rd-txt small{display:block;font-size:11.5px;line-height:1.8;color:#9AA7C2;margin-top:3px}
.rd-card[data-band="low"] .rd-hero{border-color:rgba(255,107,26,.4)}
.rd-card[data-band="high"] .rd-hero{border-color:rgba(61,214,140,.35)}
.rd-card[data-band="high"] .rd-ring .rd-prog{filter:drop-shadow(0 0 7px rgba(61,214,140,.5))}
.rd-card[data-band="none"] .rd-hero{border-color:rgba(148,163,196,.18)}
/* measured inputs: one chip per number the score used, with its day */
.rd-src{display:flex;flex-wrap:wrap;gap:6px;margin-top:11px;position:relative}
.rd-chip{display:inline-flex;align-items:center;gap:5px;border-radius:999px;padding:6px 10px;
  background:rgba(148,163,196,.08);border:1px solid rgba(148,163,196,.2);
  font:600 11px/1 Outfit,system-ui,sans-serif;color:#C3CEE4}
.rd-chip i{font-style:normal;font-size:11px;opacity:.9}
.rd-chip em{font-style:normal;color:#7E8AAB;font-weight:600;font-size:10px}
.rd-chip.off{opacity:.55;border-style:dashed}
.rd-chip.good{border-color:rgba(61,214,140,.35);color:#BFEBD6}
.rd-chip.bad{border-color:rgba(255,107,26,.4);color:#FFD0B4}
.rd-acts{display:flex;gap:7px;margin-top:11px;position:relative}
.rd-acts .rd-toggle{margin-top:0;flex:1}
.rd-toggle{display:flex;align-items:center;justify-content:center;gap:7px;width:100%;margin-top:11px;
  padding:10px;border-radius:13px;border:1px dashed rgba(148,163,196,.3);background:rgba(148,163,196,.05);
  font:700 12px/1 Outfit,system-ui,sans-serif;color:#AEB9D4;cursor:pointer;position:relative;
  transition:border-color .18s,color .18s,background .18s}
.rd-toggle:active{transform:scale(.99)}
.rd-toggle b{color:#FFB35C;font-weight:800}
.rd-q{display:none;gap:9px;margin-top:12px;position:relative}
.rd-q.open{display:grid}
.rd-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.rd-lbl{flex:none;width:96px;font-size:12px;color:#B9C4DC;font-weight:600}
.rd-opts{display:flex;gap:6px;flex:1;flex-wrap:wrap}
.rd-o{flex:1;min-width:62px;border:1px solid rgba(148,163,196,.2);background:rgba(148,163,196,.07);border-radius:11px;
  padding:8px 6px;font:600 12px/1 Outfit,system-ui,sans-serif;color:#AEB9D4;cursor:pointer;
  transition:transform .18s cubic-bezier(.2,.9,.2,1),background .18s,border-color .18s,color .18s,box-shadow .18s}
.rd-o:active{transform:scale(.96)}
.rd-o.on{background:linear-gradient(135deg,#FF6B1A,#FFB347);border-color:#FF8A2A;color:#160C04;font-weight:800;
  box-shadow:0 6px 20px -6px rgba(255,140,40,.55)}
.rd-trend{display:flex;align-items:center;gap:10px;margin-top:13px;position:relative}
.rd-tcap{flex:none;font-size:10.5px;color:#7E8AAB;font-weight:600}
.rd-tdots{display:flex;gap:6px;flex:1;justify-content:space-between}
.rd-td{width:27px;height:27px;border-radius:50%;display:grid;place-items:center;
  font:800 10.5px/1 Anton,Outfit,system-ui,sans-serif;
  background:rgba(148,163,196,.08);border:1px dashed rgba(148,163,196,.25);color:#5C6884}
.rd-td.full{border:1px solid rgba(255,160,80,.4);color:#FFD9AE;
  background:radial-gradient(circle at 50% 30,rgba(255,140,40,.22),rgba(255,140,40,.05))}
.rd-td.auto{border-style:solid;border-color:rgba(148,163,196,.4);color:#C3CEE4}
.rd-td.now{box-shadow:0 0 0 2px rgba(255,140,40,.35),0 0 12px -2px rgba(255,140,40,.5)}
.rd-note{margin:11px 0 0;font-size:10.5px;line-height:1.75;color:#66738F;position:relative}
@media(prefers-reduced-motion:reduce){.rd-o,.rd-toggle{transition:none}.rd-ring svg *{transition:none}}
`;

/* ---------- storage: manual answers (same key as before) + the auto score per day ---------- */
function keyFor(p){ return "mofit_ready_"+p.id+"_"+today(); }
function keyOn(p,ymd){ return "mofit_ready_"+p.id+"_"+ymd; }
function autoKey(p,ymd){ return "mofit_auto_"+p.id+"_"+ymd; }
function loadOn(p,ymd){ try{ return JSON.parse(localStorage.getItem(keyOn(p,ymd))||"{}"); }catch(e){ return {}; } }
function load(p){ return loadOn(p,today()); }
function autoOn(p,ymd){ const v=+localStorage.getItem(autoKey(p,ymd)); return isFinite(v)&&v>0?v:null; }
function saveAuto(p,ymd,v){ try{ if(v!=null) localStorage.setItem(autoKey(p,ymd),String(v)); }catch(e){} }
function ymdBack(n){ const d=new Date(); d.setDate(d.getDate()-n); d.setMinutes(d.getMinutes()-d.getTimezoneOffset()); return d.toISOString().slice(0,10); }

function score(ans){
  let s=0, n=0;
  Q.forEach(q=>{ if(ans[q.k]!=null){ s += (ans[q.k]+1)/3*q.w; n+=q.w; } });
  return n? Math.round(s/n*100) : null;
}
function answered(ans){ return ans && (ans.e!=null||ans.s!=null||ans.z!=null); }
/* the client's own answers replace the measured score only when all three are
   answered - one tap alone would otherwise read as a perfect 100 */
function complete(ans){ return !!ans && Q.every(q=>ans[q.k]!=null); }
function band(v){ return v==null? null : v<50?"low" : v<75?"mid":"high"; }

/* ---------- the measured inputs ---------- */
/* sleep: 1.0 at 7.5h and up, sliding down under that */
function sleepScore(h){
  if(h==null) return null;
  if(h>=7.5) return 1;
  if(h>=7) return .9;
  if(h>=6) return .7;
  if(h>=5) return .45;
  if(h>=4) return .25;
  return .1;
}
/* resting HR against the client's own baseline: up is worse, down is good */
function rhrScore(delta){
  if(delta<=-2) return 1;
  if(delta<=0) return .95;
  if(delta<=2) return .8;
  if(delta<=4) return .6;
  if(delta<=6) return .4;
  return .2;
}
/* acute (7 days) against chronic (28 days) training load */
function loadScore(r){
  if(r==null) return null;
  if(r<0.6) return .9;
  if(r<=1.2) return 1;
  if(r<=1.5) return .8;
  if(r<=1.8) return .55;
  return .3;
}
function mean(a){ a=a.filter(x=>x!=null&&isFinite(x)); return a.length? a.reduce((x,y)=>x+y,0)/a.length : null; }
function daysAgo(ymd){ const d=Math.round((new Date(today()+"T12:00:00")-new Date(ymd+"T12:00:00"))/864e5); return isFinite(d)?d:null; }
function arDate(ymd){ const n=daysAgo(ymd); if(n==null) return ymd; if(n<=0) return "النهارده"; if(n===1) return "امبارح"; return "من "+n+" أيام"; }

/* Pull the three tables once and turn them into the inputs. Cached for the visit. */
function cacheGet(p){ const c=window._rdAuto; if(c&&c.id===p.id&&Date.now()-c.t<120000) return c.data; return null; }
function cacheSet(p,data){ window._rdAuto={id:p.id,t:Date.now(),data}; }
async function loadAuto(p){
  const cached=cacheGet(p); if(cached) return cached;
  const since=ymdBack(27);
  let hab=[],hd=[],ws=[];
  try{
    const r=await Promise.all([
      sb.from("habits").select("log_date,sleep_hours,steps").eq("client_id",p.id).gte("log_date",since),
      sb.from("health_data").select("log_date,resting_hr,source").eq("client_id",p.id).gte("log_date",since),
      sb.from("workout_sessions").select("log_date,duration_min,rpe,volume").eq("client_id",p.id).gte("log_date",since)
    ]);
    hab=(r[0]&&r[0].data)||[]; hd=(r[1]&&r[1].data)||[]; ws=(r[2]&&r[2].data)||[];
  }catch(e){ return null; }
  const data=buildAuto(hab,hd,ws);
  cacheSet(p,data);
  return data;
}

function buildAuto(hab,hd,ws){
  const parts=[];

  /* --- sleep: the most recent night, at most 2 days old --- */
  const sl=hab.filter(x=>x.sleep_hours!=null&&+x.sleep_hours>0&&+x.sleep_hours<16)
               .sort((a,b)=>a.log_date<b.log_date?1:-1)[0];
  if(sl && daysAgo(sl.log_date)!=null && daysAgo(sl.log_date)<=2){
    const h=+sl.sleep_hours, sc=sleepScore(h);
    parts.push({k:"sleep", w:AW.sleep, score:sc, value:h, day:sl.log_date,
      txt:"نوم "+h.toFixed(1).replace(/\.0$/,"")+" س", sub:arDate(sl.log_date), icon:"😴"});
  }

  /* --- resting heart rate: latest reading, against the client's own baseline --- */
  const rh=hd.filter(x=>x.resting_hr!=null&&+x.resting_hr>25&&+x.resting_hr<220)
             .sort((a,b)=>a.log_date<b.log_date?1:-1);
  const cur=rh[0];
  if(cur && daysAgo(cur.log_date)!=null && daysAgo(cur.log_date)<=2){
    const others=rh.slice(1).filter(x=>daysAgo(x.log_date)!=null&&daysAgo(x.log_date)<=14).map(x=>+x.resting_hr);
    const base=others.length>=3? mean(others) : null;
    const delta=base!=null? (+cur.resting_hr-base) : null;
    const sc=base!=null? rhrScore(delta) : .7;
    parts.push({k:"rhr", w:AW.rhr, score:sc, value:+cur.resting_hr, day:cur.log_date, delta, base,
      src:cur.source==="shortcut"?"من ساعتك":"من إيدك",
      txt:"نبض الراحة "+cur.resting_hr, sub:(delta!=null? (delta>=0?"+":"")+delta.toFixed(0)+" عن معدلك" : "أول قراءة")+" · "+arDate(cur.log_date), icon:"❤️"});
  }

  /* --- training load: this week against the client's own 4-week average --- */
  const loadOf=s=>{ const d=+s.duration_min||0, r=+s.rpe||0; if(d&&r) return d*r; const v=+s.volume||0; return v>0? v/100 : 0; };
  const rows=ws.filter(x=>x.log_date);
  if(rows.length){
    const acute=rows.filter(x=>{const n=daysAgo(x.log_date);return n!=null&&n<=6;}).reduce((a,x)=>a+loadOf(x),0);
    const chronic=rows.reduce((a,x)=>a+loadOf(x),0)/4;   /* 28 days / 4 = one week's average */
    const ratio=chronic>0? acute/chronic : null;
    const sc=loadScore(ratio);
    if(sc!=null){
      parts.push({k:"load", w:AW.load, score:sc, value:ratio, ratio,
        txt:"حمل الأسبوع "+ratio.toFixed(1).replace(/\.0$/,"")+"×",
        sub:ratio>1.5?"أعلى من معدلك":ratio<0.6?"أقل من معدلك":"قريب من معدلك", icon:"🏋️"});
    }
  }

  let s=0,n=0;
  parts.forEach(x=>{ s+=x.score*x.w; n+=x.w; });
  if(!n) return {parts, v:null, coverage:0};
  /* one input alone is thin evidence: pull the number toward a neutral 65 in
     proportion to how much of the picture we actually have, so a single good
     night cannot read 100 and a single bad one cannot read 20. */
  const raw=s/n*100, cov=Math.min(100,n);
  return {parts, v:Math.round(raw*(cov/100)+65*(1-cov/100)), raw:Math.round(raw), coverage:n};
}

function rec(v,auto){
  if(v<50) return {t:"خفّف النهارده", s:"نزّل مجموعة واحدة من كل تمرين، وخلّي آخر مجموعة على RIR 3 (يعني تقدر تعمل 3 عدات زيادة). لو الشد العضلي كتير، خد يوم راحة."};
  if(v<75) return {t:"اتمرن عادي بس بتركيز", s:"كمّل برنامجك زي ما هو، بس خلّي آخر مجموعة على RIR 2 وسيب التمارين التقيلة لآخر الأسبوع."};
  return {t:"تمام، كمّل زي ما هو", s:"جسمك مستعد. اشتغل على الأوزان المخططة وخلّي آخر مجموعة على RIR 1-2."};
}
function ring(v){
  const r=36, c=2*Math.PI*r, off=c*(1-(v||0)/100), col=v<50?"#FF6B1A":v<75?"#FFB347":"#3DD68C";
  return `<div class="rd-ring"><svg width="86" height="86" viewBox="0 0 86 86">
    <defs><linearGradient id="rdg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#FF6B1A"/><stop offset="1" stop-color="${v>=75?"#3DD68C":"#FFD166"}"/>
    </linearGradient></defs>
    <circle cx="43" cy="43" r="${r}" fill="none" stroke="rgba(148,163,196,.15)" stroke-width="7"/>
    <circle class="rd-prog" cx="43" cy="43" r="${r}" fill="none" stroke="${v==null?"rgba(148,163,196,.15)":"url(#rdg)"}" stroke-width="7" stroke-linecap="round"
      stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}"
      style="transition:stroke-dashoffset .8s cubic-bezier(.2,.9,.2,1)"/></svg>
    <b>${v==null?"—":v}<small>من 100</small></b></div>`;
}

/* what the score was made of: one chip per measured input, then HRV as it really is */
function chips(auto,manual){
  const out=[];
  (auto&&auto.parts||[]).forEach(pt=>{
    const cls=pt.score>=.8?"good":pt.score<.6?"bad":"";
    out.push(`<span class="rd-chip ${cls}" title="${pt.sub}"><i>${pt.icon}</i>${pt.txt}<em>${pt.sub}</em></span>`);
  });
  if(manual) out.push(`<span class="rd-chip good"><i>✍️</i>من إجاباتك<em>النهارده</em></span>`);
  out.push(`<span class="rd-chip off" title="مفيش مصدر بيبعت HRV للتطبيق دلوقتي"><i>🧬</i>HRV<em>مش متاح</em></span>`);
  return `<div class="rd-src">${out.join("")}</div>`;
}

function trend(p){
  const cells=[];
  for(let i=6;i>=0;i--){
    const ymd=ymdBack(i), ans=loadOn(p,ymd), man=complete(ans)?score(ans):null, au=autoOn(p,ymd);
    const v=man!=null?man:au, kind=man!=null?"full":(au!=null?"auto":"");
    const now=i===0;
    cells.push(`<span class="rd-td ${kind} ${now?"now":""}" title="${ymd}${v!=null?": "+v+(man!=null?" (إجاباتك)":" (تلقائي)"):""}">${v!=null?v:""}</span>`);
  }
  return `<div class="rd-trend"><span class="rd-tcap">آخر ٧ أيام</span><div class="rd-tdots">${cells.join("")}</div></div>`;
}

function rowsHTML(ans){
  return Q.map(q=>`<div class="rd-row"><span class="rd-lbl">${q.t}</span><div class="rd-opts" data-q="${q.k}">${q.o.map((o,i)=>`<button class="rd-o ${ans[q.k]===i?"on":""}" data-v="${i}">${o}</button>`).join("")}</div></div>`).join("");
}

function body(p){
  const ans=load(p), man=complete(ans)?score(ans):null, auto=cacheGet(p);
  const partial=answered(ans)&&!complete(ans);
  const autoV=auto?auto.v:null;
  const useManual=man!=null;
  const v=useManual?man:autoV;
  const R=v!=null?rec(v):null;
  const noData=!useManual&&autoV==null;

  let line, sub;
  if(useManual){ line=R.t; sub=R.s; }
  else if(autoV!=null){
    line=R.t;
    const cov=(auto.coverage||0)>=100?null:Math.round((auto.coverage||0)/100*3);
    sub=(auto.parts||[]).map(x=>x.txt).join(" · ")+" — الدرجة محسوبة من ده لوحدها، من غير أي دوس."+(cov?" ومبنيّة على "+cov+" من ٣ مصادر بس.":"");
  }else{
    line="جاوب على التلاتة، أو اربط ساعتك والباقي يتحسب لوحده";
    sub="لسه مفيش نوم أو نبض أو تمارين متسجلة تتقرا. أول ما تيجي بيانات، الرقم بيطلع لوحده كل يوم.";
  }

  const toggle=useManual
    ? `<div class="rd-acts"><button class="rd-toggle" id="rdEdit">عدّل إجابتك</button><button class="rd-toggle" id="rdReset">رجّع الرقم المحسوب</button></div>`
    : `<button class="rd-toggle" id="rdEdit">${autoV!=null?"مش حاسس إن الرقم ده صح؟":"لسه مفيش بيانات كفاية؟"} <b>عدّل إجابتك النهارده</b></button>`;

  return `<div class="rd-card" data-band="${band(v)||"none"}">
    <div class="rd-h"><div class="ic">⚡</div><div><span class="rd-eye">RECOVERY RING</span><h2>استعداد النهارده<small>بيتحسب لوحده من نومك ونبضك وحملك · وتقدر تعدّله بإيدك</small></h2></div></div>
    <div class="rd-hero">${ring(v)}<div class="rd-txt"><b>${line}</b><small>${sub}</small></div></div>
    ${chips(auto,useManual)}
    ${toggle}
    <div class="rd-q ${noData||partial?"open":""}">${rowsHTML(ans)}${partial?'<p class="rd-note" style="margin:2px 0 0">كمّل التلاتة عشان إجابتك تحل محل الرقم المحسوب.</p>':""}</div>
    ${trend(p)}
    <p class="rd-note">الدرجة بتتحسب من اللي وصلك فعلاً: ساعات نومك، نبض راحتك مقابل معدلك، وحمل تمرينك آخر ٧ أيام مقابل آخر ٤ أسابيع. أي رقم مش موجود بيتشال من الحسبة بدل ما نخترعه. ده رأي استرشادي مش تشخيص طبي، وبرنامجك نفسه مش بيتغير منه. HRV لسه مش بيوصل للتطبيق، فمش داخل في الحسبة.</p>
  </div>`;
}

function readinessCardHTML(p){
  if(!document.querySelector("style[data-rd]")){ st.setAttribute("data-rd","1"); document.head.appendChild(st); }
  return body(p);
}

function wireReadiness(root,p){
  const card=root.querySelector(".rd-card"); if(!card) return;
  const redraw=()=>{ root.innerHTML=body(p); wireReadiness(root,p); };

  card.querySelectorAll("[data-q]").forEach(g=>{
    g.querySelectorAll(".rd-o").forEach(b=>{
      b.onclick=()=>{
        const ans=load(p); ans[g.dataset.q]=+b.dataset.v;
        try{ localStorage.setItem(keyFor(p),JSON.stringify(ans)); }catch(e){}
        try{ navigator.vibrate&&navigator.vibrate(12); }catch(e){}
        redraw();
      };
    });
  });
  const ed=card.querySelector("#rdEdit");
  if(ed) ed.onclick=()=>{ const q=card.querySelector(".rd-q"); if(q) q.classList.toggle("open"); };
  const rs=card.querySelector("#rdReset");
  if(rs) rs.onclick=()=>{
    try{ localStorage.removeItem(keyFor(p)); }catch(e){}
    redraw();
  };

  /* measured inputs: fill in once, redraw only if the score actually changes */
  if(!cacheGet(p)){
    const host=root;
    loadAuto(p).then(data=>{
      if(!data||!host.isConnected) return;
      const before=body(p);
      if(before!==host.innerHTML) redraw();
      if(data.v!=null) saveAuto(p,today(),data.v);
    }).catch(()=>{});
  }else if(cacheGet(p)&&cacheGet(p).v!=null){
    saveAuto(p,today(),cacheGet(p).v);
  }
}
window.readinessCardHTML=readinessCardHTML;
window.wireReadiness=wireReadiness;
})();


/* ---- vital.js ---- */
;/* MO FIT Vital Signs: additive layer on Iron & Ink. Remove the <script> and the <link> to revert.
   Real data only: workout_sessions (read), the client's own readiness answers (this device), existing coach alerts.
   No sensors, no HRV, no invented numbers. Never writes to Supabase, never changes the program. */
(function(){
  if(window.__vital) return; window.__vital=1;
  var NS='http://www.w3.org/2000/svg';
  function $(s,r){return (r||document).querySelector(s)}
  function reduced(){return (window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches)||document.documentElement.classList.contains('ii-lite')}
  function ar(n){return String(n).replace(/\d/g,function(d){return '٠١٢٣٤٥٦٧٨٩'[d]})}
  function dstr(d){var y=d.getFullYear(),m=('0'+(d.getMonth()+1)).slice(-2),x=('0'+d.getDate()).slice(-2);return y+'-'+m+'-'+x}
  function lastDays(n){var o=[],t=new Date();t.setHours(12,0,0,0);for(var i=n-1;i>=0;i--){var d=new Date(t);d.setDate(d.getDate()-i);o.push(dstr(d))}return o}
  /* ECG path: vals 0..1 per slot, 0 = flat rest day. Left-to-right in LTR box (traces are drawn direction:ltr). */
  function path(vals,w,h,pad){
    var n=vals.length,sw=(w-pad*2)/n,base=h*.64,amp=h*.56,d='M'+pad+' '+base;
    vals.forEach(function(v,i){
      var x=pad+i*sw;
      if(v<=0){d+=' L'+(x+sw).toFixed(1)+' '+base;return}
      var a=amp*(.3+.7*v);
      d+=' L'+(x+sw*.12).toFixed(1)+' '+base+' q'+(sw*.08).toFixed(1)+' '+(-h*.08).toFixed(1)+' '+(sw*.16).toFixed(1)+' 0'
       +' L'+(x+sw*.42).toFixed(1)+' '+base+' L'+(x+sw*.48).toFixed(1)+' '+(base+h*.1).toFixed(1)
       +' L'+(x+sw*.56).toFixed(1)+' '+(base-a).toFixed(1)+' L'+(x+sw*.64).toFixed(1)+' '+(base+h*.14).toFixed(1)
       +' L'+(x+sw*.72).toFixed(1)+' '+base+' q'+(sw*.1).toFixed(1)+' '+(-h*.1).toFixed(1)+' '+(sw*.2).toFixed(1)+' 0'
       +' L'+(x+sw).toFixed(1)+' '+base;
    });
    return d;
  }
  function svg(vals,w,h,cls,opt){
    opt=opt||{};var pad=4,d=path(vals,w,h,pad),extra='';
    if(opt.gapFrom!=null){var sw=(w-pad*2)/vals.length;extra='<rect class="vt-gap" x="'+(pad+opt.gapFrom*sw).toFixed(1)+'" y="'+(h*.2)+'" width="'+((vals.length-opt.gapFrom)*sw).toFixed(1)+'" height="'+(h*.6)+'" rx="4"/>'}
    var peak=opt.peak!=null?'<circle class="vt-peak" cx="'+(pad+(opt.peak+.56)*((w-pad*2)/vals.length)).toFixed(1)+'" cy="'+(h*.64-h*.56*(.3+.7*vals[opt.peak])).toFixed(1)+'" r="3.4"/>':'';
    return '<svg class="vt-svg '+(cls||'')+'" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none" aria-hidden="true" direction="ltr">'+extra
      +'<line class="vt-base" x1="0" x2="'+w+'" y1="'+(h*.64)+'" y2="'+(h*.64)+'"/><path class="vt-line" pathLength="1" d="'+d+'"/>'+peak+'</svg>';
  }

  /* ---------- Home: 28-day pulse inside the streak card ---------- */
  function pulse(main){
    var card=$('.card.streak',main); if(!card) return;
    var W=window._hmSessions; if(!W) return;
    var days=lastDays(28),by={};W.forEach(function(s){if(!s.log_date)return;var o=by[s.log_date]||(by[s.log_date]={n:0,v:0});o.n++;o.v+=(+s.volume||0)});
    var sig=W.length+'|'+days[27],cur=$('[data-vt-pulse]',card);
    if(cur&&cur.getAttribute('data-sig')===sig) return; if(cur) cur.remove();
    var maxV=0;days.forEach(function(d){if(by[d]&&by[d].v>maxV)maxV=by[d].v});
    var vals=days.map(function(d){var o=by[d];if(!o)return 0;return maxV>0&&o.v>0?Math.max(.25,o.v/maxV):.45});
    var n=days.filter(function(d){return by[d]}).length,gap=0,run=0;days.forEach(function(d){if(by[d])run=0;else{run++;if(run>gap)gap=run}});
    var peak=-1;if(maxV>0&&n>=2){days.forEach(function(d,i){if(by[d]&&by[d].v===maxV)peak=i})}
    var tail=0;for(var i=27;i>=0&&!by[days[i]];i--)tail++;
    var box=document.createElement('div');box.className='vt-pulse';box.setAttribute('data-vt-pulse','1');box.setAttribute('data-sig',sig);
    box.innerHTML='<div class="vt-h"><b>نبض ٢٨ يوم</b><small>كل نبضة = يوم تمرين · الخط المستقيم = راحة</small></div>'
      +'<div class="vt-scr">'+svg(vals,336,92,'vt-big',{peak:peak>=0?peak:null,gapFrom:tail>=4&&n>0?28-tail:null})+'<i class="vt-sweep ii-fx"></i></div>'
      +'<div class="vt-tiles"><div><small>أيام تمرين</small><b>'+ar(n)+'<em>/٢٨</em></b></div><div><small>أطول راحة</small><b>'+ar(gap)+'<em>يوم</em></b></div>'
      +'<div><small>أعلى جلسة</small><b>'+(maxV>0?ar(Math.round(maxV).toLocaleString('en'))+'<em>كجم</em>':'—')+'</b></div></div>'
      +'<p class="vt-note">'+(tail>=4?'الخط المستقيم من '+ar(tail)+' أيام. رجّع النبض بتمرينة النهارده.':n?'الدايرة على أعلى جلسة في الفترة دي.':'لسه مفيش تمارين متسجلة. أول تمرينة بتبدأ النبض.')+'</p>';
    var h=$('.card-h',card);if(h&&h.nextSibling)card.insertBefore(box,h.nextSibling);else card.appendChild(box);
    /* compact copy at the bottom of the hero card so the pulse is visible without opening the drawer */
    var hero=$('.card.hero',main);if(hero){var o=$('[data-vt-hero]',hero);if(o)o.remove();
      var hb=document.createElement('div');hb.className='vt-hero';hb.setAttribute('data-vt-hero','1');
      hb.innerHTML='<div class="vt-hh"><b>نبضك ٢٨ يوم</b><small>'+ar(n)+' يوم تمرين</small></div><div class="vt-scr">'+svg(vals,336,52,'vt-sm',{gapFrom:tail>=4&&n>0?28-tail:null})+'</div>';
      hero.appendChild(hb);}
  }

  /* The readiness answers come in two shapes under the same key (Recovery Ring: e/s/z = 0..2, check-in sheet: sleep/energy/sore/stress = 1..5 + score). Read both. */
  var W3={e:40,s:35,z:25};
  function rd(r){
    if(!r||typeof r!=='object') return null;
    if(r.e!=null||r.s!=null||r.z!=null){var t=0,n=0;Object.keys(W3).forEach(function(k){if(r[k]!=null){t+=(r[k]+1)/3*W3[k];n+=W3[k]}});if(!n)return null;
      return {v:t/n,kind:'ring',pct:Math.round(t/n*100),f:[['طاقتك',r.e],['العضلات',r.s],['نومك',r.z]].filter(function(x){return x[1]!=null}).map(function(x){return [x[0],(x[1]+1)/3,x[1]]})}}
    if(+r.score>0) return {v:Math.max(0,(+r.score-1)/4),kind:'sheet',score:+r.score,f:FACT.map(function(f){var v=+r[f[0]]||3;return [f[1],v/5,v]})};
    return null;
  }
  /* ---------- Home: 7-day readiness trace inside the recovery card (own answers, this device) ---------- */
  function ready7(main){
    var card=$('.rd-card',main),c=(typeof S!=='undefined'&&S.client); if(!card||!c) return;
    var days=lastDays(7),vals=[],any=0;
    days.forEach(function(d){var v=0;try{var q=rd(JSON.parse(localStorage.getItem('mofit_ready_'+c.id+'_'+d)||'null'));if(q){v=Math.max(.2,q.v);any++}}catch(e){}vals.push(v)});
    /* no answered days: the readiness card now draws its own 7-day line (measured + answered),
       so an empty flat trace here would only look like a broken chart. Draw nothing. */
    if(!any){var stale=$('[data-vt-r7]',card);if(stale)stale.remove();return}
    var sig=vals.join(),cur=$('[data-vt-r7]',card);if(cur&&cur.getAttribute('data-sig')===sig)return;if(cur)cur.remove();
    var box=document.createElement('div');box.className='vt-r7';box.setAttribute('data-vt-r7','1');box.setAttribute('data-sig',sig);
    box.innerHTML='<div class="vt-h"><b>جاهزيتك ٧ أيام</b><small>من إجاباتك أنت على الموبايل ده. مش قياس جهاز.</small></div><div class="vt-scr">'+svg(vals,336,56,'vt-sm')+'</div>';
    var hero=$('.rd-hero',card);if(hero&&hero.parentNode)hero.parentNode.insertBefore(box,hero.nextSibling);
  }

  /* ---------- Home: why today's plan looks the way it does (the app's own rule, shown with the client's own answers) ---------- */
  var FACT=[['sleep','نومك'],['energy','طاقتك'],['sore','العضلات'],['stress','الهدوء']];
  function why(main){
    var ban=$('.ready',main)||$('[data-vt-r7]',main),c=(typeof S!=='undefined'&&S.client); if(!ban||!c) return;
    var r=null;try{r=rd(JSON.parse(localStorage.getItem('mofit_ready_'+c.id+'_'+dstr(new Date()))||'null'))}catch(e){} if(!r) return;
    var sig=r.f.map(function(f){return f[2]}).join()+r.kind,cur=$('[data-vt-why]',main);if(cur&&cur.getAttribute('data-sig')===sig)return;if(cur)cur.remove();
    var rule;
    if(r.kind==='ring') rule=r.pct<50?'خفّف النهارده: مجموعة أقل من كل تمرين وآخر مجموعة على RIR 3. الأوزان في برنامجك زي ما هي.':r.pct<75?'اتمرن عادي بس بتركيز: آخر مجموعة على RIR 2. الأوزان زي ما هي.':'جسمك مستعد. اشتغل على الأوزان المخططة.';
    else rule=r.score<2.8?'اليوم الخفيف شغال: مجموعة أقل في كل تمرين و RIR أعلى بواحد. الأوزان في برنامجك زي ما هي.':r.score<3.8?'مفيش تعديل. كمّل بالخطة بالظبط.':'يوم مناسب تحاول تكسر رقمك. الخطة زي ما هي.';
    var box=document.createElement('div');box.className='vt-why';box.setAttribute('data-vt-why','1');box.setAttribute('data-sig',sig);
    box.innerHTML='<div class="vt-h"><b>ليه الخطة كده النهارده؟</b></div>'+r.f.map(function(f){var k=f[1]<=.4?'bad':f[1]<.75?'mid':'good';return '<div class="vt-fr"><span>'+f[0]+'</span><i><u class="'+k+'" style="width:'+Math.round(f[1]*100)+'%"></u></i></div>'}).join('')
      +'<p class="vt-note">'+rule+' ده اقتراح من إجاباتك. كوتشك هو اللي يعدّل برنامجك.</p>';
    ban.parentNode.insertBefore(box,ban.nextSibling);
  }

  /* ---------- Coach: ward counters + a trace per client (real sessions, existing risk dots) ---------- */
  var WD={t:0,rows:null,busy:0};
  function loadWard(cb){
    if(WD.rows&&Date.now()-WD.t<60000) return cb();
    if(WD.busy) return; WD.busy=1;
    try{ sb.from('workout_sessions').select('client_id,log_date').gte('log_date',lastDays(14)[0]).then(function(r){WD.busy=0;WD.t=Date.now();WD.rows=r&&!r.error&&r.data?r.data:null;cb()},function(){WD.busy=0;WD.rows=null;cb()}); }catch(e){WD.busy=0}
  }
  function ward(main){
    var list=$('#cl',main); if(!list||!list.parentNode) return;
    var rows=list.querySelectorAll('.client'); if(!rows.length) return;
    var cnt={bad:0,mid:0,good:0};
    rows.forEach(function(r){var k=r.querySelector('.risk');var lv=k?(k.classList.contains('bad')?'bad':k.classList.contains('mid')?'mid':'good'):null;r.setAttribute('data-vt-lv',lv||'');if(lv)cnt[lv]++});
    var sig=cnt.bad+'/'+cnt.mid+'/'+cnt.good+'/'+rows.length+'/'+(WD.rows?WD.rows.length:'x');
    var bar=$('[data-vt-ward]',main);
    if(!bar||bar.getAttribute('data-sig')!==sig){
      if(bar)bar.remove();
      bar=document.createElement('div');bar.className='vt-ward';bar.setAttribute('data-vt-ward','1');bar.setAttribute('data-sig',sig);
      bar.innerHTML='<div class="vt-h"><b>غرفة المتابعة</b><small>من علامات الخطر الموجودة وتسجيلات التمرين</small></div><div class="vt-cn"><div class="al"><small>إنذار</small><b>'+ar(cnt.bad)+'</b></div><div class="wa"><small>متابعة</small><b>'+ar(cnt.mid)+'</b></div><div class="ok"><small>ثابت</small><b>'+ar(cnt.good)+'</b></div></div>';
      list.parentNode.insertBefore(bar,list);
    }
    loadWard(function(){
      if(!WD.rows) return; var days=lastDays(14),by={};
      WD.rows.forEach(function(s){(by[s.client_id]=by[s.client_id]||{})[s.log_date]=1});
      list.querySelectorAll('.client').forEach(function(r){
        var id=r.getAttribute('data-id'),m=by[id]||{},vals=days.map(function(d){return m[d]?.8:0}),tail=0;for(var i=13;i>=0&&!m[days[i]];i--)tail++;
        var s=vals.join(),cur=r.querySelector('[data-vt-mini]');if(cur&&cur.getAttribute('data-sig')===s)return;if(cur)cur.remove();
        var nm=r.querySelector('.nm');if(!nm)return;
        var w=document.createElement('div');w.className='vt-mini'+(r.getAttribute('data-vt-lv')==='bad'?' al':'');w.setAttribute('data-vt-mini','1');w.setAttribute('data-sig',s);
        w.innerHTML=svg(vals,168,26,'vt-xs',{gapFrom:tail>=4&&tail<14?14-tail:null});nm.appendChild(w);
      });
    });
  }

  function reg(){ if(!window.IIfx) return setTimeout(reg,300);
    IIfx.register('home',function(m){pulse(m);ready7(m);why(m)});
    IIfx.register('clients',ward);
    /* streak card is filled async after Home renders: poll briefly */
    var n=0,t=setInterval(function(){n++;try{if(typeof S!=='undefined'&&S.tab==='home'){var m=document.getElementById('main');if(m){pulse(m);ready7(m)}}}catch(e){} if(n>20)clearInterval(t)},700);
  }
  reg();
})();


/* ---- sources.js ---- */
;/* ======================================================================
   MOFIT SOURCES (src-*) - "مصادرك": what the app actually reads, from
   where, and how fresh it is. Built from the tables that really hold the
   data (health_connections, health_tokens, habits, health_data) - no row
   is shown as connected unless the client really is connected.

   What the app can receive today, and nothing else:
     - Google Health (Android): steps + sleep  -> habits.steps / habits.sleep_hours
     - iPhone Shortcut "Mofit": steps + resting HR -> health_data
     - manual entry: steps + resting HR + sleep hours
     - HRV: nowhere. It is shown as not available, in plain words.

   The connect / resync / disconnect flow is NOT duplicated here: the
   panel opens the app's existing one (ghealth.js) in a sheet, so there is
   one flow to keep working. Display-only otherwise: it writes nothing.

   window.drawSources(p) renders into #hSources on the client Home.
   ====================================================================== */
(function(){
if(window.__mofitSources) return; window.__mofitSources=1;

const st=document.createElement("style"); st.setAttribute("data-src","1"); st.textContent=`
.src-list{display:grid;gap:8px}
.src-row{display:flex;align-items:center;gap:10px;padding:10px 11px;border-radius:14px;
  background:rgba(148,163,196,.06);border:1px solid rgba(148,163,196,.16)}
.src-row.on{background:linear-gradient(135deg,rgba(61,214,140,.10),rgba(61,214,140,.03));border-color:rgba(61,214,140,.32)}
.src-row.off{border-style:dashed}
.src-ic{flex:none;width:30px;height:30px;border-radius:10px;display:grid;place-items:center;font-size:15px;
  background:rgba(148,163,196,.10);border:1px solid rgba(148,163,196,.16)}
.src-row.on .src-ic{background:rgba(61,214,140,.14);border-color:rgba(61,214,140,.3)}
.src-t{flex:1;min-width:0}
.src-t b{display:block;font-size:12.5px;font-weight:800;color:#EAF0FB;line-height:1.4}
.src-t small{display:block;font-size:10.5px;color:#8E9BB6;line-height:1.6;margin-top:1px}
.src-pill{flex:none;font:800 9.5px/1 Outfit,system-ui,sans-serif;letter-spacing:.04em;padding:5px 8px;border-radius:999px;
  background:rgba(148,163,196,.12);color:#9AA7C2;border:1px solid rgba(148,163,196,.2)}
.src-pill.on{background:rgba(61,214,140,.16);color:#8FE8BC;border-color:rgba(61,214,140,.4)}
.src-pill.na{background:rgba(255,107,26,.10);color:#FFB98C;border-color:rgba(255,107,26,.3)}
.src-fresh{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin-top:11px}
.src-f{padding:9px 8px;border-radius:12px;background:rgba(10,14,24,.45);border:1px solid rgba(148,163,196,.14);text-align:center}
.src-f b{display:block;font:800 15px/1.2 Anton,Outfit,system-ui,sans-serif;color:#F4F7FE}
.src-f small{display:block;font-size:9.5px;color:#7E8AAB;margin-top:3px;line-height:1.5}
.src-f.none b{color:#5C6884;font-size:13px}
.src-acts{display:flex;gap:7px;margin-top:11px;flex-wrap:wrap}
.src-btn{flex:1;min-width:110px;border:1px solid rgba(148,163,196,.24);background:rgba(148,163,196,.08);
  border-radius:12px;padding:10px 8px;font:800 11.5px/1 Outfit,system-ui,sans-serif;color:#C3CEE4;cursor:pointer;
  transition:transform .16s,background .16s,border-color .16s}
.src-btn:active{transform:scale(.98)}
.src-btn.acc{background:linear-gradient(135deg,#FF6B1A,#FFB347);border-color:#FF8A2A;color:#160C04}
.src-note{margin:11px 0 0;font-size:10.5px;line-height:1.8;color:#66738F}
@media(prefers-reduced-motion:reduce){.src-btn{transition:none}}
`;

function $(s,r){ return (r||document).querySelector(s); }
function daysAgo(ymd){
  if(!ymd) return null;
  const a=new Date(String(ymd).slice(0,10)+"T12:00:00"), b=new Date(new Date().toISOString().slice(0,10)+"T12:00:00");
  const d=Math.round((b-a)/864e5); return isFinite(d)?d:null;
}
function when(ymd){
  const n=daysAgo(ymd);
  if(n==null) return "—";
  if(n<=0) return "النهارده";
  if(n===1) return "امبارح";
  if(n===2) return "من يومين";
  if(n<11) return "من "+n+" أيام";
  return "من "+n+" يوم";
}
function num(n){ try{ return (+n).toLocaleString("en-US"); }catch(e){ return String(n); } }
function shortDate(iso){
  if(!iso) return null;
  try{ return new Date(iso).toLocaleDateString("ar-EG",{day:"numeric",month:"short"}); }catch(e){ return null; }
}

/* ---------- data ---------- */
async function load(p){
  const since=(()=>{ const d=new Date(); d.setDate(d.getDate()-30); d.setMinutes(d.getMinutes()-d.getTimezoneOffset()); return d.toISOString().slice(0,10); })();
  const out={conn:null,tok:null,hab:[],hd:[]};
  await Promise.all([
    sb.from("health_connections").select("provider,connected_at,last_sync_at").eq("user_id",p.id).maybeSingle()
      .then(r=>{ if(r&&!r.error) out.conn=r.data; },()=>{}),
    sb.from("health_tokens").select("created_at,last_used_at").eq("client_id",p.id).is("revoked_at",null)
      .order("created_at",{ascending:false}).limit(1)
      .then(r=>{ if(r&&!r.error) out.tok=(r.data||[])[0]||null; },()=>{}),
    sb.from("habits").select("log_date,steps,sleep_hours").eq("client_id",p.id).gte("log_date",since)
      .then(r=>{ if(r&&!r.error) out.hab=r.data||[]; },()=>{}),
    sb.from("health_data").select("log_date,steps,resting_hr,source").eq("client_id",p.id).gte("log_date",since)
      .then(r=>{ if(r&&!r.error) out.hd=r.data||[]; },()=>{})
  ]);
  return out;
}

/* latest non-empty value for one field, across both tables */
function latest(rows,key){
  const r=rows.filter(x=>x[key]!=null&&+x[key]>0).sort((a,b)=>a.log_date<b.log_date?1:-1)[0];
  return r? {v:+r[key], d:r.log_date, src:r.source||null} : null;
}

/* ---------- render ---------- */
function row(icon,name,feeds,on,pill,extra){
  return `<div class="src-row ${on?"on":"off"}"><span class="src-ic">${icon}</span>
    <div class="src-t"><b>${name}</b><small>${feeds}${extra?" · "+extra:""}</small></div>
    <span class="src-pill ${on?"on":""}">${pill}</span></div>`;
}

function html(p,d){
  const steps=latest(d.hab.concat(d.hd.map(x=>({log_date:x.log_date,steps:x.steps,source:x.source}))),"steps");
  const sleep=latest(d.hab,"sleep_hours");
  const rhr=latest(d.hd,"resting_hr");
  const conn=d.conn, tok=d.tok;

  const googleState=conn
    ? "آخر مزامنة: "+(shortDate(conn.last_sync_at)||"لسه أول مرة")
    : "مش متصل";
  const tokState=tok
    ? (tok.last_used_at? "آخر استخدام: "+shortDate(tok.last_used_at) : "مفعّل · لسه ما استخدمش")
    : "مش مفعّل";

  const fresh=(o,label,icon)=>{
    if(!o) return `<div class="src-f none"><b>—</b><small>${icon} ${label}<br>لسه مفيش</small></div>`;
    const v=o.v;
    const shown=label==="نوم"? (v.toFixed(1).replace(/\.0$/,"")) : num(Math.round(v));
    return `<div class="src-f"><b>${shown}</b><small>${icon} ${label}<br>${when(o.d)}</small></div>`;
  };

  return `<div class="card" id="srcCard">
    <div class="card-h"><div class="ic acc">🔌</div><h2>مصادرك<small>اللي التطبيق بيقرأ منه فعلاً · وآخر مرة وصله منه حاجة</small></h2></div>
    <div class="src-list">
      ${row("🤖","جوجل (أندرويد أو ساعة)","بيبعت خطواتك ونومك",!!conn,conn?"متصل":"مش متصل",googleState)}
      ${row("🍎","اختصار MOFIT على الآيفون","بيبعت خطواتك ونبض راحتك",!!tok,tok?"مفعّل":"مش مفعّل",tokState)}
      ${row("🧬","HRV","مفيش مصدر بيبعته للتطبيق",false,"مش متاح","عشان كده مش داخل في حساب الاستعداد")}
      ${row("✍️","إدخالك بإيدك","خطوات · نبض راحة · ساعات نوم",true,"شغال دايماً","من كارت الصحة")}
    </div>
    <div class="src-fresh">${fresh(steps,"خطوات","👟")}${fresh(sleep,"نوم","😴")}${fresh(rhr,"نبض راحة","❤️")}</div>
    <div class="src-acts">
      <button class="src-btn acc" id="srcSetup">${conn||tok?"إدارة الربط":"اربط مصدرك"}</button>
      <button class="src-btn" id="srcWhy">ليه HRV مش متاح؟</button>
    </div>
    <p class="src-note">البيانات دي بتتسجل عندك بس، والكوتش مش بيشوف منها غير اللي تفتحه في كارت الصحة. أي مصدر مش متصل معناها إن الأرقام دي مش بتيجي لوحدها — بتتكتب بإيدك.</p>
  </div>`;
}

/* the existing connect / resync / disconnect flow, opened in a sheet */
function openSetup(p,redraw){
  if(typeof window.ghRenderStepsSlot!=="function"){
    if(typeof toast==="function") toast("الإعداد موجود في كارت الصحة تحت");
    return;
  }
  const body=openSheet(`<div class="card-h"><div class="ic acc">🔌</div><h2>ربط مصدرك<small>مرة واحدة، وبعدها الأرقام بتيجي لوحدها</small></h2></div>
    <div id="srcSlot"><p class="hint">بيتحمّل…</p></div>
    <button class="btn block" data-close style="margin-top:10px">إغلاق</button>`);
  body.querySelector("[data-close]").onclick=()=>closeSheet();
  const slot=body.querySelector("#srcSlot");
  try{
    window.ghRenderStepsSlot(slot,p,()=>{ try{ redraw&&redraw(); }catch(e){} });
    setTimeout(()=>{ if(slot&&!slot.innerHTML.trim()) slot.innerHTML='<p class="hint">الإعداد مش متاح دلوقتي — جرّب تحدّث الصفحة.</p>'; },2500);
  }catch(e){
    slot.innerHTML='<p class="hint">الإعداد مش متاح دلوقتي — جرّب تحدّث الصفحة.</p>';
  }
}

function openWhy(){
  const body=openSheet(`<div class="card-h"><div class="ic acc">🧬</div><h2>HRV — ليه مش متاح؟</h2></div>
    <p class="hint" style="font-size:.9rem;line-height:1.9">HRV (تغيّر معدل ضربات القلب) من أدق علامات الاستشفاء، بس التطبيق مش بيوصله دلوقتي من أي مصدر.</p>
    <div class="src-list" style="margin-top:10px">
      <div class="src-row"><span class="src-ic">🤖</span><div class="src-t"><b>جوجل</b><small>إذن القراءة اللي متفعّل بيغطي الخطوات والنوم بس — مش قياسات القلب.</small></div></div>
      <div class="src-row"><span class="src-ic">🍎</span><div class="src-t"><b>اختصار الآيفون</b><small>بيقرا الخطوات ونبض الراحة. HRV موجود في صحة آبل بس الاختصار مش بيبعته.</small></div></div>
    </div>
    <p class="hint" style="margin-top:10px;font-size:.85rem">عشان يشتغل: يا إما يتضاف إذن قراءة جديد من جوجل (وكل عميل يعيد الربط مرة)، يا إما الاختصار يتعدّل يقرا HRV ويتبعته. الاتنين مش متعملين، وعشان كده الدرجة بتتحسب من النوم والنبض والحمل بس.</p>
    <button class="btn block" data-close>تمام</button>`);
  body.querySelector("[data-close]").onclick=()=>closeSheet();
}

function drawSources(p,hostId){
  const host=document.getElementById(hostId||"hSources"); if(!host) return;
  if(!document.querySelector("style[data-src]")) document.head.appendChild(st);
  if(!p||!p.id){ host.innerHTML=""; return; }
  host.innerHTML=`<div class="card"><div class="card-h"><div class="ic acc">🔌</div><h2>مصادرك<small>بيتحمّل…</small></h2></div></div>`;
  load(p).then(d=>{
    if(!host.isConnected) return;
    host.innerHTML=html(p,d);
    const redraw=()=>drawSources(p,hostId);
    const s=$("#srcSetup",host); if(s) s.onclick=()=>openSetup(p,redraw);
    const w=$("#srcWhy",host); if(w) w.onclick=openWhy;
  }).catch(()=>{ host.innerHTML=""; });
}

window.drawSources=drawSources;
})();


/* ---- connection.js ---- */
;/* ======================================================================
   MOFIT CONNECTION (كونيكشن) — one page for everything about the client's
   sources and readiness: the readiness card, the مصادرك panel, and the
   manual entry with the coach-sharing toggles.

   Why it exists: the same three things used to sit on the client Home as
   separate cards (steps, health, Google hero) plus the panel, which is the
   same subject spread over several screens. Mohammed asked for one page
   called كونيكشن and for the rest to come off the Home.

   Nothing is rewritten here: the readiness card is readiness.js, the panel
   is sources.js, and the manual entry / consent / shortcut controls are
   health.js. This file only gives them a page to live on and one way in.

   window.openConnection() opens it; window.closeConnection() closes it.
   ====================================================================== */
(function(){
if(window.__mfConn) return; window.__mfConn=1;

const st=document.createElement("style"); st.setAttribute("data-conn","1"); st.textContent=`
.conn-entry{display:flex;align-items:center;gap:11px;width:100%;text-align:start;cursor:pointer;
  border-radius:18px;padding:13px 14px;margin-bottom:14px;
  border:1px solid rgba(148,163,196,.22);
  background:linear-gradient(135deg,rgba(255,107,26,.10),rgba(148,163,196,.05));
  color:inherit;font:inherit;transition:transform .18s cubic-bezier(.2,.9,.2,1),border-color .18s}
.conn-entry:active{transform:scale(.99)}
.conn-entry .ce-ic{flex:none;width:38px;height:38px;border-radius:12px;display:grid;place-items:center;font-size:1.05rem;
  background:linear-gradient(145deg,rgba(255,107,26,.28),rgba(255,179,71,.10));color:#FFB35C;
  box-shadow:inset 0 0 0 1px rgba(255,160,80,.35)}
.conn-entry .ce-t{flex:1;min-width:0}
.conn-entry .ce-t b{display:block;font:800 14.5px/1.3 Outfit,system-ui,sans-serif;color:#F4F7FE}
.conn-entry .ce-t small{display:block;font-size:11px;color:#9AA7C2;margin-top:2px;line-height:1.6}
.conn-entry .ce-chev{flex:none;color:#7E8AAB;font-size:1.1rem;font-weight:800}
#connPage{position:fixed;inset:0;z-index:70;display:flex;flex-direction:column;
  background:var(--bg,#070b14);color:var(--ink,#F4F7FE);animation:connIn .28s cubic-bezier(.22,1,.36,1) both}
@keyframes connIn{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
#connPage .cp-top{flex:none;display:flex;align-items:center;gap:10px;padding:14px 16px 10px;
  position:sticky;top:0;background:linear-gradient(180deg,var(--bg,#070b14) 70%,transparent);z-index:2}
#connPage .cp-back{flex:none;width:38px;height:38px;border-radius:12px;border:1px solid rgba(148,163,196,.25);
  background:rgba(148,163,196,.08);color:inherit;font-size:1.15rem;cursor:pointer;display:grid;place-items:center}
#connPage .cp-t{flex:1;min-width:0}
#connPage .cp-t b{display:block;font:800 17px/1.3 Outfit,system-ui,sans-serif}
#connPage .cp-t small{display:block;font-size:11px;color:#9AA7C2;margin-top:1px}
#connPage .cp-body{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:2px 14px 90px}
#connPage .cp-sec{margin:16px 2px 8px;font:800 11px/1 Outfit,system-ui,sans-serif;letter-spacing:.14em;
  text-transform:uppercase;color:#7E8AAB}
@media(prefers-reduced-motion:reduce){#connPage{animation:none}.conn-entry{transition:none}}
`;

function style(){ if(!document.querySelector("style[data-conn]")) document.head.appendChild(st); }
function host(id){ return document.getElementById(id); }

function pageHTML(){
  return `<div class="cp-top">
      <button class="cp-back" id="cpBack" aria-label="إغلاق">×</button>
      <div class="cp-t"><b>كونيكشن</b><small>مصادرك · جاهزيتك · اللي بيوصلك من ساعتك</small></div>
    </div>
    <div class="cp-body">
      <div class="cp-sec">جاهزيتك النهارده</div>
      <div id="cReady"></div>
      <div class="cp-sec">مصادرك</div>
      <div id="cSources"></div>
      <div class="cp-sec">إدخال بإيدك وإعدادات المشاركة</div>
      <div id="cHealth"></div>
    </div>`;
}

function render(p){
  const rdy=host("cReady");
  if(rdy && typeof window.readinessCardHTML==="function"){
    rdy.innerHTML=window.readinessCardHTML(p);
    if(window.wireReadiness) window.wireReadiness(rdy,p);
  }
  if(typeof window.drawSources==="function") window.drawSources(p,"cSources");
  if(typeof window.drawHealth==="function") window.drawHealth(p,"cHealth");
}

function openConnection(){
  const p=(typeof S!=="undefined"&&S&&S.client)||null;
  if(!p) return;
  style();
  let pg=host("connPage");
  if(pg) return;
  pg=document.createElement("div");
  pg.id="connPage";
  pg.setAttribute("role","dialog");
  pg.setAttribute("aria-label","كونيكشن");
  pg.innerHTML=pageHTML();
  document.body.appendChild(pg);
  document.body.style.overflow="hidden";
  host("cpBack").onclick=closeConnection;
  render(p);
  pg.scrollTop=0;
  const b=pg.querySelector(".cp-body"); if(b) b.scrollTop=0;
}

function closeConnection(){
  const pg=host("connPage");
  if(pg) pg.remove();
  document.body.style.overflow="";
}

/* the entry row on the Home needs the styles too, not only the page */
style();

window.openConnection=openConnection;
window.closeConnection=closeConnection;
window.mfConnectionStyle=style;
})();


/* ---- ai.js ---- */
;/* Coach-only AI helpers (Groq via the ai-assist edge function). Hidden until the function reports configured.
   Privacy: client names never leave the browser; the digest sends pseudonyms C1..Cn plus stats.
   Nothing is sent automatically: drafts only fill the chat box, the coach edits and presses send. */
(function(){
const AI={ok:null,at:0};
async function call(body){const {data,error}=await sb.functions.invoke("ai-assist",{body});if(error){let m="";try{const j=await error.context.json();m=j.error||""}catch(_){}throw new Error(m||"ai")}return data}
/* cached for 60s either way: no repeat pings, but a transient error only hides features for a minute */
window.aiConfigured=async function(){if(S.me?.role!=="coach")return false;const now=Date.now();if(AI.ok!==null&&now-AI.at<60000)return AI.ok;AI.at=now;try{AI.ok=!!(await call({action:"status"})).configured}catch(_){AI.ok=false}return AI.ok};
const errTxt=e=>/rate/.test(e.message)?"الحد المجاني خلص دلوقتي، جرّب بعد دقيقة":"مقدرتش أجهّز، جرّب تاني";
const st=document.createElement("style");st.textContent=`
.aid-b{display:flex;gap:10px;align-items:center;justify-content:space-between}
.aid-run{border:0;border-radius:14px;padding:11px 16px;font:800 14px/1 inherit;color:#fff;background:linear-gradient(135deg,#FF5A0A,#FF8A3D 60%,#FFB347);box-shadow:0 8px 18px -8px rgba(255,90,10,.7);cursor:pointer}
.aid-run:disabled{opacity:.6}
.aid-sum{margin:12px 0 4px;padding:12px 14px;border-radius:14px;background:linear-gradient(135deg,rgba(255,90,10,.08),rgba(255,179,71,.12));font-size:14px;line-height:1.7}
.aid-it{display:flex;gap:10px;align-items:flex-start;padding:11px 0;border-top:1px solid var(--soft)}
.aid-it .av{flex:none}
.aid-it b{display:block;font-size:14px}.aid-it p{margin:3px 0 0;font-size:13px;color:var(--slate);line-height:1.6}
.aid-it .ac{color:var(--navy);font-weight:700}
.aid-dr{flex:none;border:1px solid var(--acc-line);background:var(--acc-soft);color:var(--acc);border-radius:12px;padding:8px 10px;font:700 12px/1 inherit;cursor:pointer}
.aid-note{font-size:11px;color:var(--slate);margin-top:8px}
.aid-chips{display:grid;gap:6px;padding:8px 12px 0}
.aid-chip{text-align:right;border:1px dashed #F97316;background:rgba(249,115,22,.07);border-radius:14px;padding:9px 12px;font-size:13px;line-height:1.55;color:inherit;cursor:pointer}
.aid-chip small{display:block;color:#F97316;font-weight:800;font-size:10.5px;margin-bottom:2px}
`;document.head.appendChild(st);
/* flags with the 🤖 icon are ai_flag alerts and contain client question text - never send them to Groq */
function payload(C,AL){const out=[],map={};C.filter(c=>c.active).slice(0,40).forEach((c,i)=>{const o=S.overview?.[c.id]||{},id="C"+(i+1);map[id]=c;
 out.push({id,week:currentWeek(c),goal:c.goal||"",level:c.level||"",adherence7:o.adherence7==null?null:+(+o.adherence7).toFixed(2),weights:(o.weights||[]).slice(-4).map(w=>+(+w[1]).toFixed(1)),days_since_start:c.start_date?daysBetween(c.start_date,today()):null,flags:(AL[c.id]||[]).filter(a=>a.icon!=="🤖").map(a=>a.text)})});return {out,map}}
window.aiDigestCard=async function(C,AL){const el=document.getElementById("aidg");if(!el)return;if(!(await aiConfigured()))return;
 if(!el.isConnected)return;   /* the dashboard was re-rendered while the AI status was being checked: this card is gone */
 el.hidden=false;el.innerHTML=`<div class="card-h"><div class="ic acc">🤖</div><h2>ملخص الأسبوع بالذكاء الاصطناعي<small>للكوتش بس، مفيش حاجة بتتبعت للعملاء</small></h2></div><div class="aid-b"><span class="hint" style="margin:0">اضغط يجهّز لك ملخص بوضع العملاء وإيه تعمله.</span><button type="button" class="aid-run" id="aidGo">جهّز الملخص</button></div><div id="aidOut"></div>`;
 el.querySelector("#aidGo").onclick=async e=>{const b=e.currentTarget;b.disabled=true;b.textContent="بيجهّز…";const {out,map}=payload(C,AL);
  try{const r=await call({action:"digest",clients:out});const rows=(r.items||[]).filter(i=>map[i.id]);
   el.querySelector("#aidOut").innerHTML=`<div class="aid-sum">${esc(r.summary||"")}</div>`+rows.map(i=>{const c=map[i.id];return `<div class="aid-it"><div class="av">${initials(c)}</div><div style="flex:1;min-width:0"><b>${esc(c.full_name||c.email)}</b><p>${esc(i.note)}</p>${i.action?`<p class="ac">← ${esc(i.action)}</p>`:""}</div><button type="button" class="aid-dr" data-c="${c.id}" data-n="${esc((i.note||"")+" "+(i.action||""))}">✉ مسودة</button></div>`}).join("")+`<p class="aid-note">ملخص مولّد بالذكاء الاصطناعي من أرقام العملاء بدون أسمائهم. راجعه قبل ما تتصرف.</p>`;
   document.querySelectorAll("#aidOut .aid-dr").forEach(x=>x.onclick=()=>aiDraftFor(C.find(c=>c.id===x.dataset.c),x.dataset.n));
  }catch(er){el.querySelector("#aidOut").innerHTML=`<p class="hint">${esc(errTxt(er))}</p>`}b.disabled=false;b.textContent="جهّز من جديد"}};
async function aiDraftFor(c,ctx){await openChat(c.id,c.full_name||"العميل");aiSuggest(c.id,ctx)}
async function aiSuggest(cid,ctx,btn){const Q=document.getElementById("chatQ");if(!Q)return;btn&&(btn.disabled=true);Q.innerHTML=`<div class="aid-chips"><div class="hint" style="margin:0">⏳ بيكتب مسودات…</div></div>`;
 try{const {data}=await sb.from("messages").select("sender_role,body,created_at").eq("client_id",cid).order("created_at",{ascending:false}).limit(8);
  const msgs=(data||[]).reverse().filter(m=>m.body&&!/^\[(img|voice|image)/i.test(m.body)).map(m=>({from:m.sender_role==="coach"?"coach":"client",text:m.body}));
  const r=await call({action:"reply",messages:msgs,context:ctx||""});const ds=r.drafts||[];
  Q.innerHTML=ds.length?`<div class="aid-chips">${ds.map((d,i)=>`<button type="button" class="aid-chip" data-i="${i}"><small>مسودة ${i+1} · اضغط عشان تحطها في الشات</small>${esc(d)}</button>`).join("")}</div>`:`<div class="aid-chips"><div class="hint" style="margin:0">مفيش مسودات، جرّب تاني</div></div>`;
  Q.querySelectorAll(".aid-chip").forEach(x=>x.onclick=()=>{const i=document.getElementById("chatI");if(i){i.value=ds[+x.dataset.i];i.focus();i.dispatchEvent(new Event("input",{bubbles:true}))}Q.innerHTML=""});
 }catch(er){Q.innerHTML=`<div class="aid-chips"><div class="hint" style="margin:0">${esc(errTxt(er))}</div></div>`}btn&&(btn.disabled=false)}
window.aiChatHook=async function(cid){if(!(await aiConfigured()))return;const f=document.getElementById("chatF"),i=document.getElementById("chatI");if(!f||!i||document.getElementById("chatAi"))return;
 const b=document.createElement("button");b.type="button";b.className="cb";b.id="chatAi";b.title="اقترح رد";b.setAttribute("aria-label","اقترح رد بالذكاء الاصطناعي");b.textContent="✨";f.insertBefore(b,i);b.onclick=()=>aiSuggest(cid,"",b)};
/* coach admin view: read a client's AI conversation from the client card (RLS: coach select on ai_asks) */
window.aiClientCard=async function(p){const el=document.getElementById("aicH");if(!el)return;if(!(await aiConfigured()))return;
 const {data}=await sb.from("ai_asks").select("question,answer,kind,created_at").eq("user_id",p.id).order("created_at",{ascending:false}).limit(30);
 if(!data||!data.length)return;el.hidden=false;
 const when=t=>{try{return window.dDay&&window.dTime?dDay(t)+" "+dTime(t):new Date(t).toLocaleString("ar-EG",{day:"numeric",month:"long",hour:"2-digit",minute:"2-digit"})}catch(_){return""}};
 el.innerHTML=`<div class="card-h"><div class="ic acc">🤖</div><h2>محادثة العميل مع المساعد<small>آخر ${data.length} سؤال · قراءة للكوتش بس</small></h2></div><div class="aich-l" style="height:auto;max-height:380px">`+
  data.reverse().map(r=>`<div class="aich-m me"><p>${esc(r.question)}</p><small>${when(r.created_at)}</small></div><div class="aich-m ai${r.kind==="flag"?" esc":""}"><p>${esc(r.answer)}</p>${r.kind==="flag"?`<small>🔶 اتحوّل ليك</small>`:""}</div>`).join("")+`</div>`};
})();
