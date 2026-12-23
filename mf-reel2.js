/* =====================================================================
   MO FIT — reel pass 2: the lift  (mf-reel2.js)
   The reel's cards come up 5px under the cursor (its own code:
   whileHover={{y:-5}}). The glass pass already drifts some plates on the
   `translate` property, and an animation beats a plain CSS value, so on
   those plates the lift is added on top of the drift instead of replacing
   it: one additive animation, no fight, the drift keeps running.

   Rules it keeps:
     - it never touches `transform`, so the theme's entrance lifts
       (iiLift, statin, csPop) keep playing;
     - nothing is cancelled: the drift animation stays alive and the lift
       is composed with it;
     - plates that are not being drifted get their lift from the CSS
       :hover rule, so this file only has to do work where it is needed;
     - it does nothing for prefers-reduced-motion, for html.ii-lite, or on
       a touch-only device (there the CSS press rule is the whole effect).
   Remove the <script> to revert; nothing else depends on it.
   ===================================================================== */
(function(){
  var d=document.documentElement;
  if(!d.classList.contains('mf-boot')&&!d.classList.contains('mf-glass')) return;
  if(d.classList.contains('ii-lite')||d.classList.contains('mf-glass-lite')) return;
  try{ if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches) return; }catch(e){}
  if(!window.matchMedia||!matchMedia('(hover:hover) and (pointer:fine)').matches) return;
  if(!Element.prototype.animate) return;

  var SEL='.card,.stat,.dsk-card,.np-card,.mpr-card,.pq-card,.rd-card,.bb-card,.ask-card,.mmap2-card,.lg-card,.rfx-hero,.whycard,.lnk';
  var EASE='cubic-bezier(.22,1.28,.36,1)';
  var LIFT=5;

  function isDrifting(el){
    var list;
    try{ list=el.getAnimations?el.getAnimations():[]; }catch(e){ return false; }
    for(var i=0;i<list.length;i++){
      var a=list[i];
      if(!a.effect||!a.effect.getKeyframes) continue;
      var kf;
      try{ kf=a.effect.getKeyframes(); }catch(e){ continue; }
      for(var k=0;k<kf.length;k++){
        if('translate' in kf[k]&&kf[k].translate&&kf[k].translate!=='none') return true;
      }
    }
    return false;
  }

  function up(el){
    if(el._r2lift) return;
    if(!isDrifting(el)) return;               /* CSS :hover does it */
    el._r2lift=el.animate(
      [{translate:'0px 0px'},{translate:'0px -'+LIFT+'px'}],
      {duration:320,easing:EASE,fill:'both',composite:'add'}
    );
  }
  function down(el){
    var a=el._r2lift;
    if(!a) return;
    el._r2lift=null;
    var back=el.animate(
      [{translate:'0px -'+LIFT+'px'},{translate:'0px 0px'}],
      {duration:260,easing:'ease-out',fill:'both',composite:'add'}
    );
    try{ a.cancel(); }catch(e){}
    back.finished.then(function(){ try{ back.cancel(); }catch(e){} },function(){});
  }

  var cur=null;
  document.addEventListener('pointerover',function(e){
    var el=e.target&&e.target.closest?e.target.closest(SEL):null;
    if(el===cur) return;
    if(cur) down(cur);
    cur=el;
    if(el) up(el);
  },{passive:true});
  document.addEventListener('pointerout',function(e){
    if(!cur) return;
    var to=e.relatedTarget;
    if(to&&cur.contains(to)) return;
    down(cur); cur=null;
  },{passive:true});
  window.addEventListener('scroll',function(){ if(cur){ down(cur); cur=null; } },{passive:true});
})();
