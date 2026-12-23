/* mf-2081.js — the film language, built on top of 2080.
   Camera move on first load, a disc the page turns around, and data that
   builds itself as a section enters. Nothing here touches the login screen:
   it waits for the app to boot or for a standalone .wrap page. */
(function(){
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;

  function el(tag,cls){var e=document.createElement(tag);if(cls)e.className=cls;return e;}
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

  /* ---- the opening: one object in a void, the camera flies into it -------- */
  function stage(){
    if(reduce) return;
    /* the stage is inlined in the page so it paints with the first frame, not
       a moment after it; here we only own its lifetime and the once-a-session flag */
    var st=document.getElementById('mf81-stage');
    if(!st){
      try{ if(sessionStorage.getItem('mf81cam')) return; }catch(e){}
      st=el('div','mf81-stage'); st.id='mf81-stage';
      var dev=el('div','mf81-dev'), scr=el('div','mf81-screen');
      for(var i=0;i<7;i++) scr.appendChild(el('i'));
      dev.appendChild(scr); st.appendChild(dev);
      document.body.appendChild(st);
    }
    try{ sessionStorage.setItem('mf81cam','1'); }catch(e){}
    setTimeout(function(){ if(st.parentNode) st.parentNode.removeChild(st); },3000);
  }

  /* ---- the disc, and the glass that hovers over it ------------------------ */
  function world(){
    var sec=el('section','mf81-world');
    var disc=el('div','mf81-disc');
    var hover=el('div','mf81-hover');

    var c1=el('div','mf81-glass');
    c1.innerHTML='<b>جاهزيتك النهاردة</b><small>من نومك وتمرينك وآخر وجبة</small>'+
      '<div class="mf81-ring"><svg viewBox="0 0 104 104" width="104" height="104" aria-hidden="true">'+
      '<defs><linearGradient id="mf81r" x1="0" y1="0" x2="1" y2="1">'+
      '<stop offset="0" stop-color="#FFB347"/><stop offset="1" stop-color="#FF6B1A"/></linearGradient></defs>'+
      '<circle class="trk" cx="52" cy="52" r="46"/><circle class="val" cx="52" cy="52" r="46"/></svg>'+
      '<em>82</em></div>';

    var c2=el('div','mf81-glass');
    var bars='';
    var h=[42,64,38,86,58,72,30];
    for(var b=0;b<h.length;b++) bars+='<i style="height:'+h[b]+'%;animation-delay:'+(0.08*b)+'s"></i>';
    c2.innerHTML='<b>التمرين</b><small>٤ من ٥ أيام خلصوا</small><div class="mf81-bars">'+bars+'</div>';

    var c3=el('div','mf81-glass');
    c3.innerHTML='<b>وزنك</b><small>آخر ٣٠ يوم</small>'+
      '<div class="mf81-num" data-to="-2.4"><u> كجم</u></div>'+
      '<svg class="mf81-spark" viewBox="0 0 160 64" preserveAspectRatio="none" aria-hidden="true">'+
      '<defs><linearGradient id="mf81s" x1="0" y1="0" x2="1" y2="0">'+
      '<stop offset="0" stop-color="#FFB347"/><stop offset="1" stop-color="#FF6B1A"/></linearGradient>'+
      '<linearGradient id="mf81a" x1="0" y1="0" x2="0" y2="1">'+
      '<stop offset="0" stop-color="rgba(255,107,26,.42)"/><stop offset="1" stop-color="rgba(255,107,26,0)"/></linearGradient></defs>'+
      '<path class="ar" d="M2 46 C22 40 34 48 50 36 S82 26 98 22 S134 14 158 6 L158 64 L2 64 Z"/>'+
      '<path class="ln" d="M2 46 C22 40 34 48 50 36 S82 26 98 22 S134 14 158 6"/></svg>';

    hover.appendChild(c1); hover.appendChild(c2); hover.appendChild(c3);
    sec.appendChild(disc); sec.appendChild(hover);
    return sec;
  }

  /* ---- numbers that roll up to their value ------------------------------- */
  function roll(node,to,dec,ms){
    var t0=null;
    function step(ts){
      if(t0===null)t0=ts;
      var k=Math.min(1,(ts-t0)/ms);
      var e=1-Math.pow(1-k,3);
      var v=to*e;
      node.nodeValue=(dec?v.toFixed(1):Math.round(v).toLocaleString('en-US'));
      if(k<1) requestAnimationFrame(step);
      else node.nodeValue=(dec?to.toFixed(1):to.toLocaleString('en-US'));
    }
    requestAnimationFrame(step);
  }
  function buildNumbers(scope){
    [].forEach.call(scope.querySelectorAll('.mkcal'),function(mk){
      var tn=null;
      for(var i=0;i<mk.childNodes.length;i++){if(mk.childNodes[i].nodeType===3&&/\d/.test(mk.childNodes[i].nodeValue)){tn=mk.childNodes[i];break;}}
      if(!tn) return;
      var to=parseInt(tn.nodeValue.replace(/[^\d]/g,''),10);
      if(!to||mk.getAttribute('data-mf81')) return;
      mk.setAttribute('data-mf81','1');
      tn.nodeValue='0';
      roll(tn,to,false,900);
    });
    [].forEach.call(scope.querySelectorAll('.mf81-num[data-to]'),function(n){
      if(n.getAttribute('data-mf81')) return;
      n.setAttribute('data-mf81','1');
      var to=parseFloat(n.getAttribute('data-to'));
      var u=n.querySelector('u');
      var holder=document.createElement('span');
      holder.setAttribute('dir','ltr');
      var txt=document.createTextNode('0');
      holder.appendChild(txt);
      n.insertBefore(holder,u);
      roll(txt,to,true,1100);
    });
  }

  function build(){
    var root=document.documentElement;
    root.classList.add('mf81');
    /* The signed-in app has its own module (mf-2082) that knows the client's
       role, so the app never gets this page-level opening twice. Marketing
       pages (.wrap, the prices page) are unchanged. */
    var inApp=!!document.querySelector('#main');
    if(!inApp) stage();

    var wrap=document.querySelector('.wrap');
    if(wrap&&!wrap.querySelector('.mf81-world')){
      var anchor=wrap.querySelector('.heroline')||wrap.querySelector('header')||wrap.firstElementChild;
      var sec=world();
      if(anchor&&anchor.parentNode) anchor.parentNode.insertBefore(sec,anchor.nextSibling);
      else wrap.insertBefore(sec,wrap.firstChild);
    }


    /* entry: the world and the data panels build themselves once */
    var targets=[].slice.call(document.querySelectorAll('.mf81-world,.duo,.steps,.pq'));
    if('IntersectionObserver' in window&&!reduce){
      var io=new IntersectionObserver(function(es){
        es.forEach(function(en){
          if(!en.isIntersecting) return;
          en.target.classList.add('mf81-in');
          buildNumbers(en.target);
          io.unobserve(en.target);
        });
      },{rootMargin:'0px 0px -10% 0px',threshold:.06});
      targets.forEach(function(t){io.observe(t);});
    }else{
      targets.forEach(function(t){t.classList.add('mf81-in');buildNumbers(t);});
    }
    /* anything already on screen builds immediately */
    setTimeout(function(){
      targets.forEach(function(t){
        if(t.classList.contains('mf81-in')) return;
        var r=t.getBoundingClientRect();
        if(r.top<innerHeight*1.1&&r.bottom>0){t.classList.add('mf81-in');buildNumbers(t);}
      });
    },600);
  }

  var tries=0;
  var t=setInterval(function(){
    tries++;
    if(ready()){clearInterval(t);build();}
    else if(tries>120){clearInterval(t);}
  },250);
})();
