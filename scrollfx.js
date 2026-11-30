/* MOFIT scrollfx: Lenis smooth wheel scroll + GSAP ScrollTrigger polish.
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
