/* MOFIT Arabic install popup (pwa-install web component by khmyznikov, MIT, pinned v0.7.0 from jsDelivr with SRI hash).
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
