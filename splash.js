/* MO FIT opening screen (pairs with splash.css). Lives on the app's own #boot layer.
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
