/* mf-2080.js — direction "2080". Adds depth planes, one distinct entrance per
   section, device tilt, and the heart-line through-line. Nothing here touches
   the login screen: it only runs once the app has booted (html.ii.mf-boot) or on
   a standalone page (.wrap). */
(function(){
  var FX=['assemble','wire','sweep','depth','draw','shatter','orbit'];
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;

  function booted(){
    var c=document.documentElement.classList;
    return c.contains('mf-boot')||c.contains('mf-ready');
  }
  function ready(){
    var root=document.documentElement;
    if(!(root.classList.contains('ii')&&booted())&&!document.querySelector('.wrap')) return false;
    if(document.querySelector('.login-card')&&!booted()) return false;
    return true;
  }

  function el(tag,cls){var e=document.createElement(tag);if(cls)e.className=cls;return e;}

  function build(){
    var root=document.documentElement;
    root.classList.add('mf80');

    /* environment planes */
    var env=el('div','mf80-env');
    env.innerHTML='<div class="mf80-sky"></div><div class="mf80-grid"></div><div class="mf80-haze"></div>';
    document.body.appendChild(env);

    var host=document.querySelector('#main')||document.querySelector('.wrap');
    if(!host) return;
    var secs=[].filter.call(host.children,function(c){
      return !/^(SCRIPT|STYLE|LINK|SVG)$/.test(c.tagName)&&c.getBoundingClientRect().height>40;
    });
    if(!secs.length) return;

    secs.forEach(function(sec,i){
      var fx=FX[i%FX.length];
      sec.setAttribute('data-mf80',fx);
      sec.style.setProperty('--dir',(i%2?-1:1));
      var kids=[].filter.call(sec.children,function(c){return !/^(SCRIPT|STYLE)$/.test(c.tagName);});

      if(fx==='assemble'&&!reduce){
        var parts=el('div','mf80-parts');
        for(var n=0;n<26;n++){
          var p=el('i');
          var a=Math.random()*Math.PI*2,r=90+Math.random()*180;
          p.style.setProperty('--dx',(Math.cos(a)*r).toFixed(0)+'px');
          p.style.setProperty('--dy',(Math.sin(a)*r*0.6).toFixed(0)+'px');
          p.style.setProperty('--px',(10+Math.random()*80).toFixed(0)+'%');
          p.style.setProperty('--py',(10+Math.random()*80).toFixed(0)+'%');
          p.style.setProperty('--d',(Math.random()*0.35).toFixed(2)+'s');
          parts.appendChild(p);
        }
        sec.insertBefore(parts,sec.firstChild);
      }
      if(fx==='sweep'&&!reduce){sec.appendChild(el('span','mf80-band'));}
      if(fx==='wire'&&!reduce){
        kids.forEach(function(k){if(!k.querySelector(':scope > .mf80-wire'))k.appendChild(el('span','mf80-wire'));});
      }
      if(fx==='draw'&&!reduce){
        var ink=el('div','mf80-ink');
        ink.innerHTML='<svg viewBox="0 0 320 34" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="mf80g" x1="0" x2="1"><stop offset="0" stop-color="#FF6B1A"/><stop offset=".55" stop-color="#FFB347"/><stop offset="1" stop-color="#FF6B1A"/></linearGradient></defs><path d="M0 26 H90 L104 6 L122 32 L138 12 L150 26 H320"/></svg>';
        sec.insertBefore(ink,sec.firstChild);
        var path=ink.querySelector('path');
        try{path.style.setProperty('--len',Math.round(path.getTotalLength()));}catch(e){}
      }
      kids.forEach(function(k,j){k.style.setProperty('--d',(0.06*j).toFixed(2)+'s');});
      if(fx==='depth'){
        [].forEach.call(sec.querySelectorAll('.card'),function(c){
          if(!c.querySelector(':scope > .mf80-spec'))c.appendChild(el('span','mf80-spec'));
        });
      }
    });

    /* one heart line only, at the top of the page; no stacked dividers */
    if(!reduce){
      var d=el('div','mf80-pulse');
      d.innerHTML='<svg viewBox="0 0 320 44" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="mf80p" x1="0" x2="1"><stop offset="0" stop-color="#FF6B1A"/><stop offset=".5" stop-color="#FFD9B0"/><stop offset="1" stop-color="#FF6B1A"/></linearGradient></defs><path d="M0 30 H60 L74 10 L92 40 L108 16 L120 30 H320"/></svg>';
      var first=secs[0];
      first.parentNode.insertBefore(d,first.nextSibling);
      var p2=d.querySelector('path');
      try{p2.style.setProperty('--len',Math.round(p2.getTotalLength()));}catch(e){}
      secs.splice(1,0,d);
    }

    /* a specular on the slabs, capped: every layer costs a phone frames */
    var slabs=[].slice.call(document.querySelectorAll('.pq-card,.card,.stat,.step,.pq,.whycard,.lnk'));
    slabs.slice(0,6).forEach(function(c){
      if(!c.querySelector(':scope > .mf80-spec'))c.appendChild(el('span','mf80-spec'));
    });

    /* entrances: only hide what JS has promised to reveal */
    root.classList.add('mf80-js');
    if('IntersectionObserver' in window&&!reduce){
      var io=new IntersectionObserver(function(entries){
        entries.forEach(function(en){
          if(!en.isIntersecting) return;
          var t=en.target;
          t.classList.add('mf80-in');
          [].forEach.call(t.querySelectorAll('.mf80-spec'),function(s){s.classList.add('mf80-go');});
          if(t.getAttribute('data-mf80')==='depth'){setTimeout(function(){t.classList.add('mf80-tilt');},900);}
          io.unobserve(t);
        });
      },{rootMargin:'0px 0px -12% 0px',threshold:.08});
      secs.forEach(function(s){io.observe(s);});
    }else{
      secs.forEach(function(s){s.classList.add('mf80-in');});
    }
    function reveal(){
      secs.forEach(function(sec){
        if(sec.classList.contains('mf80-in'))return;
        var r=sec.getBoundingClientRect();
        if(r.top<innerHeight*1.05&&r.bottom>0)sec.classList.add('mf80-in');
      });
    }
    setTimeout(reveal,700);setTimeout(reveal,1800);
    addEventListener('load',function(){setTimeout(reveal,300);});

    /* one rAF: the environment follows the scroll */
    var s=0,ticking=false;
    function paint(){root.style.setProperty('--s',s);ticking=false;}
    addEventListener('scroll',function(){
      s=window.scrollY||window.pageYOffset||0;
      if(!ticking){ticking=true;requestAnimationFrame(paint);}
    },{passive:true});
    paint();

    /* device tilt on the depth sections */
    if(!reduce&&window.DeviceOrientationEvent){
      var last=0;
      addEventListener('deviceorientation',function(e){
        var now=Date.now();if(now-last<60)return;last=now;
        var ty=Math.max(-7,Math.min(7,((e.gamma||0)/3)));
        var tx=Math.max(-7,Math.min(7,((e.beta||0)-45)/5));
        [].forEach.call(document.querySelectorAll('[data-mf80="depth"]'),function(sec){
          sec.style.setProperty('--ty',ty.toFixed(2));
          sec.style.setProperty('--tx',tx.toFixed(2));
        });
      },{passive:true});
    }
  }

  var tries=0;
  var t=setInterval(function(){
    tries++;
    if(ready()){clearInterval(t);build();}
    else if(tries>120){clearInterval(t);}
  },250);
})();
