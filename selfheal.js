/* Self-healing update + build stamp.
   BUILD is this file's own build id. build.json always holds the newest id.
   If they differ, this copy is stale: drop the service worker and caches
   (never localStorage, so logins and data stay), then reload once. */
(function(){
  var BUILD="20261202-recoveryring";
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
      var tried=""; try{ tried=sessionStorage.getItem("mfHealTried")||""; }catch(_){}
      if(tried===latest) return;           /* only once per target build, no loops */
      try{ sessionStorage.setItem("mfHealTried",latest); }catch(_){}
      if(navigator.serviceWorker){
        var regs=await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map(function(g){ return g.unregister(); }));
      }
      if(window.caches){
        var ks=await caches.keys();
        await Promise.all(ks.map(function(k){ return caches.delete(k); }));
      }
      location.replace(location.pathname+"?b="+latest);
    }catch(_){}
  }
  setTimeout(check,1200);
  document.addEventListener("visibilitychange",function(){ if(!document.hidden) check(); });
})();
