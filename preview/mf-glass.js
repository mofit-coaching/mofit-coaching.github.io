/* =====================================================================
   MO FIT — glass pass: the float  (mf-glass.js)
   The plates in mf-glass.css sit still; this makes the ones you can see
   drift a couple of pixels, slowly, out of step with each other — the
   "floating" half of the reel he sent on Dec 22, 2026.

   Rules it keeps:
     - it animates the independent `translate` / `rotate` properties,
       never `transform`, so the app's own entrance lifts (iiLift, statin,
       csPop) and every transform animation already on a card keep
       running untouched;
     - it never touches an element that is already running an infinite
       animation, or that is fixed/sticky (sheets, overlays, the nav);
     - only what is on screen is animated, capped at MAX layers, so a long
       list does not turn into forty moving surfaces on a mid-range phone;
     - it stops for prefers-reduced-motion, for html.ii-lite (the theme's
       own low-power switch) and when the page is neither Iron & Ink nor
       one of the standalone pages marked html.mf-glass.
   Remove the <script> to revert; nothing else depends on it.
   ===================================================================== */
(function(){
  var d=document.documentElement;
  var standalone=d.classList.contains('mf-glass');
  if(!d.classList.contains('ii')&&!standalone) return;
  if(d.classList.contains('ii-lite')||d.classList.contains('mf-glass-lite')) return;
  try{ if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches) return; }catch(e){}
  if(!window.IntersectionObserver||!Element.prototype.animate) return;

  var SEL=standalone
    ? '.pq,.pq-card,.whycard,.faq,.lnk'
    : '.card,.stat,.sheet-card,.dsk-card,.np-card,.mpr-card,.pq-card,.rd-card,.bb-card,.ask-card,.mmap2-card,.lg-card,.rfx-hero,.wu-hero,.unitbox,.ex-h';
  var MAX=14;
  var live=new Map(), seen=new WeakSet(), idx=0;

  function ok(el){
    var cs=window.getComputedStyle(el);
    if(cs.position==='fixed'||cs.position==='sticky') return false;
    if(cs.display==='none'||cs.visibility==='hidden') return false;
    if(parseFloat(cs.opacity||'1')<0.9) return false;
    /* an infinite animation already owns this element: leave it alone */
    if(cs.animationName&&cs.animationName!=='none'&&/infinite/.test(cs.animationIterationCount)) return false;
    return true;
  }

  function start(el){
    if(live.has(el)||live.size>=MAX) return;
    if(!ok(el)) return;
    var i=el._mfi||0;
    var amp=(i%3===0)?3.2:(i%3===1)?2.4:1.8;      /* px */
    var dur=8200+(i%5)*900;                        /* 8.2s – 11.8s */
    var rot=(i%2)?0.14:-0.12;                      /* deg */
    var a=el.animate(
      [{translate:'0px 0px',rotate:'0deg'},
       {translate:'0px -'+amp+'px',rotate:rot+'deg'},
       {translate:'0px 0px',rotate:'0deg'}],
      {duration:dur,delay:-(i*1370%dur),iterations:Infinity,easing:'ease-in-out'}
    );
    live.set(el,a);
  }

  function stop(el){
    var a=live.get(el);
    if(a){ try{a.cancel();}catch(e){} live.delete(el); }
  }

  var io=new IntersectionObserver(function(entries){
    for(var k=0;k<entries.length;k++){
      var e=entries[k];
      if(e.isIntersecting) start(e.target); else stop(e.target);
    }
  },{rootMargin:'120px 0px'});

  function scan(){
    var nodes;
    try{ nodes=document.querySelectorAll(SEL); }catch(e){ return; }
    for(var i=0;i<nodes.length;i++){
      var el=nodes[i];
      if(seen.has(el)) continue;
      seen.add(el);
      el._mfi=idx++;
      io.observe(el);
    }
  }

  function boot(){
    scan();
    var root=document.getElementById('main')||document.body;
    if(!root||!window.MutationObserver) return;
    var t=null;
    new MutationObserver(function(){
      clearTimeout(t);
      t=setTimeout(scan,220);
    }).observe(root,{childList:true,subtree:true});
  }

  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot,{once:true});
  else boot();
  setTimeout(boot,1500);   /* the shell draws after the first paint */
})();
