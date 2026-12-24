/* ======================================================================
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
