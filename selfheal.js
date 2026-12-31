/* Self-healing update + build stamp.
   BUILD is this file's own build id. build.json always holds the newest id.
   If they differ, this copy of the file is an old cached one. The repair is to
   ask the service worker for the newer build and reload ONCE into it.
   It never unregisters the worker and never deletes a cache: wiping the offline
   shell is worse than showing a stale page, and a blank screen after a theme
   change is the worst possible moment for it. */
(function(){
  var BUILD="20261231-navguard1";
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
      /* one reload into the newer build, and only through the gate in index.html: a page that no
         worker is controlling does not navigate itself, because a navigation with nothing behind
         it is the browser's own error page when the connection drops on the way. */
      var went=window.__mfNav?window.__mfNav(location.pathname+"?b="+latest):(location.replace(location.pathname+"?b="+latest),true);
      if(!went){ try{ sessionStorage.removeItem("mfHealTried"); }catch(_){} }
    }catch(_){}
  }
  setTimeout(check,1200);
  document.addEventListener("visibilitychange",function(){ if(!document.hidden) check(); });
})();
