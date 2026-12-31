/* MOFIT screen bundle: boot (build 20261231-planrow4) */

/* ---- mf-v11.js ---- */
;/* ======================================================================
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


/* ---- pfx.js ---- */
;/* MOFIT pfx — one particle system for the whole site.
   1) living field behind every screen, 2) scroll passage streak between
   sections, 3) the ECG line that condenses into the current screen's shape.
   Budget: 1800 desktop / 900 phone, paused when hidden, off for reduced motion. */
(function(){
"use strict";
if(matchMedia("(prefers-reduced-motion: reduce)").matches) return;
var cv=document.createElement("canvas"); cv.id="pfx"; cv.setAttribute("aria-hidden","true");
document.documentElement.appendChild(cv);
var ctx=cv.getContext("2d"), W=0,H=0,DPR=Math.min(1.5,devicePixelRatio||1);
var PHONE=Math.min(innerWidth,innerHeight)<700;
var SHAPE_N=PHONE?320:900, FIELD_N=PHONE?240:700;
function size(){ W=innerWidth; H=innerHeight; cv.width=W*DPR; cv.height=H*DPR; ctx.setTransform(DPR,0,0,DPR,0,0); }
size(); addEventListener("resize",size,{passive:true});

var sprite=document.createElement("canvas"); sprite.width=sprite.height=24;
(function(){var g=sprite.getContext("2d"),r=g.createRadialGradient(12,12,0,12,12,12);
 r.addColorStop(0,"rgba(255,190,140,1)");r.addColorStop(.35,"rgba(255,120,40,.85)");r.addColorStop(1,"rgba(255,107,26,0)");
 g.fillStyle=r;g.fillRect(0,0,24,24);})();

var off=document.createElement("canvas"), octx=off.getContext("2d");
function sample(draw,n){
  off.width=Math.round(W); off.height=Math.round(H);
  octx.clearRect(0,0,off.width,off.height); octx.fillStyle="#fff"; octx.strokeStyle="#fff";
  try{ draw(octx,off.width,off.height); }catch(e){ return []; }
  var d=octx.getImageData(0,0,off.width,off.height).data, pts=[];
  function A(x,y){ return (x<0||y<0||x>=off.width||y>=off.height)?0:d[(y*off.width+x)*4+3]; }
  for(var y=0;y<off.height;y+=2) for(var x=0;x<off.width;x+=2){
    if(A(x,y)>128 && (A(x+4,y)<100||A(x-4,y)<100||A(x,y+4)<100||A(x,y-4)<100)) pts.push([x,y]);
  }
  var out=[]; if(!pts.length) return out;
  for(var i=0;i<n;i++){ var p=pts[(Math.random()*pts.length)|0]; out.push([p[0],p[1]]); }
  return out;
}
function dumbbell(g,w,h){ var cx=w/2,cy=h*.46,bar=w*.40,bh=h*.05;
  g.fillRect(cx-bar/2,cy-bh/2,bar,bh);
  [-1,1].forEach(function(s){
    g.beginPath(); g.ellipse(cx+s*(bar/2+w*.03),cy,w*.042,h*.15,0,0,7); g.fill();
    g.beginPath(); g.ellipse(cx+s*(bar/2+w*.072),cy,w*.028,h*.10,0,0,7); g.fill(); });
}
function body(g,w,h){ var cx=w/2,cy=h*.47;
  g.beginPath(); g.arc(cx,cy-h*.20,h*.05,0,7); g.fill();
  g.beginPath(); g.moveTo(cx-w*.05,cy-h*.14); g.lineTo(cx+w*.05,cy-h*.14);
  g.lineTo(cx+w*.08,cy+h*.02); g.lineTo(cx+w*.048,cy+h*.19); g.lineTo(cx-w*.048,cy+h*.19);
  g.lineTo(cx-w*.08,cy+h*.02); g.closePath(); g.fill();
  [-1,1].forEach(function(s){ g.beginPath(); g.moveTo(cx+s*w*.05,cy-h*.12); g.lineTo(cx+s*w*.12,cy+h*.05); g.lineWidth=w*.02; g.stroke(); });
}
function pulse(g,w,h){ var y=h*.5,x0=w*.1,x1=w*.9,n=200; g.lineWidth=h*.011; g.beginPath();
  for(var i=0;i<=n;i++){ var x=x0+(x1-x0)*i/n,k=(i/n)*8%1,yy=y;
    if(k>.42&&k<.58) yy=y-Math.sin((k-.42)/.16*Math.PI)*h*.1;
    i?g.lineTo(x,yy):g.moveTo(x,yy); }
  g.stroke();
}
function txt(t,px){ return function(g,w,h){ g.textAlign="center"; g.textBaseline="middle";
  g.font="800 "+px+"px Changa, sans-serif"; g.fillText(t,w/2,h*.47); }; }

var parts=[];
for(var i=0;i<SHAPE_N+FIELD_N;i++) parts.push({x:Math.random()*W,y:Math.random()*H,d:Math.random(),warm:Math.random(),s:1+Math.random()*1.5});

var cache={};
function T(key,draw){ var c=cache[key]; if(!c||c._w!==W||c._h!==H){ c=sample(draw,SHAPE_N); c._w=W; c._h=H; cache[key]=c; } return c; }

function currentShape(){
  if(document.getElementById("llScreen")) return ["dumbbell",dumbbell];
  var app=document.getElementById("appView");
  if(app && !app.classList.contains("hidden")){
    var tb=""; try{ tb=(typeof S!=="undefined"&&S&&S.tab)||""; }catch(e){}
    var m=window.PFXI&&PFXI.pick(tb); if(m) return m;
    var v=(document.querySelector(".view:not(.hidden)")||{}).id||"";
    if(/train/i.test(v)) return ["body",body];
    if(/nutrition|diet|food/i.test(v)) return ["num",txt("١٤٠",Math.round(H*.3))];
    return ["pulse",pulse];
  }
  return ["dumbbell",dumbbell];
}

var lastKey="", lastScroll=scrollY, streak=0, raf=0, running=true;
addEventListener("scroll",function(){ var y=scrollY; streak=Math.min(1,streak+Math.abs(y-lastScroll)/420); lastScroll=y; },{passive:true});
var fx=innerWidth/2, fy=innerHeight*.5, px=fx, py=fy;
addEventListener("pointermove",function(e){ fx=e.clientX; fy=e.clientY; },{passive:true});

var last=0;
function frame(t){
  raf=requestAnimationFrame(frame);
  if(!running) return;
  if(t-last<32) return;
  last=t;
  px+=(fx-px)*.08; py+=(fy-py)*.08;
  streak*=0.94;
  /* particles: login page guest only - plus one ~2.8s burst as the Phase loader opens over the app */
  var _app=document.getElementById('appView'), _in=_app&&!_app.classList.contains('hidden');
  var _ll=document.getElementById('llScreen'), _burst=false;
  if(_ll&&_in){ if(!window._pfxLlT) window._pfxLlT=performance.now(); _burst=(performance.now()-window._pfxLlT)<2800; }
  if(!_ll) window._pfxLlT=0;
  var _hide=_in&&!_burst;
  cv.classList.toggle('pfx-off',_hide);
  cv.style.zIndex=_burst?"10001":"";
  if(_hide) return;
  var sh=currentShape(); if(sh[0]!==lastKey){ lastKey=sh[0]; streak=1; } var cur=T(sh[0],sh[1]), st=streak;
  var inApp=!!(document.getElementById('appView')&&!document.getElementById('appView').classList.contains('hidden')), sc=sh[0]==='i-train'?.55:.7;
  ctx.clearRect(0,0,W,H);
  for(var j=SHAPE_N;j<parts.length;j++){
    var p=parts[j];
    p.x+=Math.cos(t*.00035+p.d*7)*.28; p.y+=Math.sin(t*.0003+p.d*9)*.28;
    if(p.x<0)p.x+=W; if(p.x>W)p.x-=W; if(p.y<0)p.y+=H; if(p.y>H)p.y-=H;
    var dx=p.x-px,dy=p.y-py,dd=dx*dx+dy*dy;
    if(dd<22000){ var f=(1-Math.sqrt(dd)/148)*2.4; p.x+=dx/(Math.sqrt(dd)+1)*f; p.y+=dy/(Math.sqrt(dd)+1)*f; }
    ctx.globalAlpha=.08+.20*p.warm;
    ctx.drawImage(sprite,p.x-3,p.y-3,6,6);
  }
  for(var s=0;s<SHAPE_N&&s<cur.length;s++){
    var q=parts[s], tg=cur[s], tx=tg[0], ty=tg[1];
    if(inApp){ tx=W*.5+(tx-W*.5)*sc; ty=H*.76+(ty-H*.5)*sc; }
    if(st>.02){ var lx=W*.5+(tg[0]-W*.5)*.15, ly=H*.5+(tg[1]-H*.5)*.10; tx=tx+(lx-tx)*st; ty=ty+(ly-ty)*st; }
    q.x+=(tx-q.x)*(.09+.06*q.d); q.y+=(ty-q.y)*(.09+.06*q.d);
    var ddx=q.x-px,ddy=q.y-py,dd2=ddx*ddx+ddy*ddy,ox=0,oy=0;
    if(dd2<18000){ var ff=(1-Math.sqrt(dd2)/134)*11; ox=ddx/(Math.sqrt(dd2)+1)*ff; oy=ddy/(Math.sqrt(dd2)+1)*ff; }
    ctx.globalAlpha=.30+.55*q.warm;
    ctx.drawImage(sprite,q.x+ox-4,q.y+oy-4,8+q.s,8+q.s);
  }
  ctx.globalAlpha=1;
}
raf=requestAnimationFrame(frame);
document.addEventListener("visibilitychange",function(){ running=!document.hidden; if(running) lastScroll=scrollY; });
})();


/* ---- salesbot.js ---- */
;/* MO FIT sales chat (مساعد المبيعات). Free: no AI provider, no server, no cost.
   Answers from facts the coach confirmed, shows live prices when the price table loads,
   qualifies the visitor (goal, days, level) and hands them to the coach on WhatsApp with a ready message.
   Only on the logged-out landing. Never promises results. Medical questions go to the coach. */
(function(){
"use strict";
var WA="201093047225";
var PRICE={b:[300,810,1530,2700],s:[500,1350,2550,4500],v:[1000,2700,5100,9000]};
var NAMES={b:"البرنامج",s:"المتابعة",v:"واحد لواحد VIP"};
var MONTHS=[1,3,6,12];
try{ if(window.sb&&sb.from){ sb.from("price_plans").select("*").eq("active",true).order("position").then(function(r){
  if(!r||!r.data||!r.data.length)return; var m={b:{},s:{},v:{}};
  r.data.forEach(function(p){var t=String(p.id).charAt(0); if(m[t]) m[t][p.months]=p.price;});
  ["b","s","v"].forEach(function(t){ if(MONTHS.every(function(x){return m[t][x];})) PRICE[t]=MONTHS.map(function(x){return m[t][x];}); });
}).catch(function(){}); } }catch(e){}
function fmt(n){return String(n).replace(/\B(?=(\d{3})+(?!\d))/g,",");}
function priceText(){
  return "الباقات (بالجنيه المصري):\n• "+NAMES.b+": "+fmt(PRICE.b[0])+" في الشهر. برنامج تمرين وأكل مخصوص ليك جوه التطبيق من غير متابعة.\n• "+NAMES.s+": "+fmt(PRICE.s[0])+" في الشهر. نفس البرنامج مع متابعة أسبوعية من الكوتش وشات مباشر.\n• "+NAMES.v+": "+fmt(PRICE.v[0])+" في الشهر. متابعة يومية، رد خلال 24 ساعة، مراجعة فيديوهات التمرين ومكالمة شهرية.\nالاشتراك الأطول أرخص: 3 شهور "+fmt(PRICE.s[1])+" و6 شهور "+fmt(PRICE.s[2])+" و12 شهر "+fmt(PRICE.s[3])+" في باقة المتابعة (مثال).";
}
var FAQ=[
 {k:["سعر","اسعار","أسعار","بكام","كام","تكلف","باقة","باقات","اشتراك","عروض","خصم","فلوس"],a:function(){return priceText();},chips:["ازاي ادفع؟","عايز اشترك"]},
 {k:["ادفع","دفع","انستا","instapay","فودافون","كاش"],a:function(){return "الدفع بـ Instapay قبل ما الكوتش يعمل البرنامج. الكوتش بيبعتلك التفاصيل على واتساب بعد ما تختار الباقة.";},chips:["البرنامج بيجهز امتى؟","عايز اشترك"]},
 {k:["امتى","يجهز","وقت","مدة التسليم","يتسلم","يخلص"],a:function(){return "البرنامج بيتسلم بعد حوالي يومين لـ 3 أيام من ما الدفع يتأكد.";},chips:["الأسعار","عايز اشترك"]},
 {k:["بنات","ست","سيدة","انسة","أنسة","حريمي","women","girl"],a:function(){return "أيوه، الكوتش بيدرب بنات كمان وليهم نظام مختلف يناسبهم.";},chips:["الأسعار","كلم الكوتش"]},
 {k:["معتمد","شهادة","شهاده","iasst","مؤهل","خبرة","خبره","مين الكوتش","محمد"],a:function(){return "الكوتش محمد علي مدرب لياقة معتمد (Certified Fitness Trainer) من IASST فيينا، أكتوبر 2026. هو لسه بادئ في التدريب أونلاين، وبيتابع كل عميل بنفسه. من غير وعود فاضية ولا نتايج متفبركة.";},chips:["الأسعار","كلم الكوتش"]},
 {k:["نتيجة","نتايج","نتائج","اضمن","ضمان","هنزل","هخس","هتخس","كيلو"],a:function(){return "مفيش حد صادق يضمنلك رقم أو نتيجة. النتيجة بتتوقف على التزامك بالتمرين والأكل. اللي الكوتش بيضمنه إن برنامجك يتبني على هدفك وإنه يتابعك ويعدّله على حسب تقدمك.";},chips:["الأسعار","استشارة مجانية"]},
 {k:["استشارة","استشاره","مجان","تجربة","جرب"],a:function(){return "تقدر تسأل الكوتش عن هدفك على واتساب قبل ما تشترك، من غير التزام.";},chips:["استشارة مجانية","الأسعار"]},
 {k:["علم","دراسة","مقال","مصدر"],a:function(){return "في صفحة «علم الجيم» مقالات بمصادرها العلمية، زي أجزاء عضلة الكتف وكمية البروتين.";},link:{t:"افتح علم الجيم",u:"gym-science.html"}},
 {k:["اصابة","إصابة","اصابه","مرض","سكر","ضغط","قلب","حامل","دكتور","الم","ألم","علاج","ركبة","ضهر","ظهر","مكمل","منشط","ستيرويد"],a:function(){return "السؤال ده محتاج الكوتش يراجعه معاك شخصياً، ومش هينفع أرد عليه هنا. وفي أي حالة طبية أو إصابة اسأل دكتورك الأول.";},chips:["كلم الكوتش"],hand:"medical"},
 {k:["تطبيق","اب","app","موبايل","ايفون","اندرويد"],a:function(){return "الاشتراك بيديك حساب في تطبيق MO FIT: برنامج التمرين، الأكل، تسجيل الخطوات والتقدم، والدوري. بيشتغل على الموبايل من المتصفح ومن غير تحميل من المتجر.";},chips:["الأسعار","عايز اشترك"]}
];
var st={goal:"",days:"",level:"",step:0,log:[]};
var el={};
function $(t,c,h){var e=document.createElement(t); if(c)e.className=c; if(h!=null)e.textContent=h; return e;}
function scroll(){el.body.scrollTop=el.body.scrollHeight;}
function say(txt,who){var m=$("div","mfsb-m "+(who||"bot")); txt.split("\n").forEach(function(l,i){if(i)m.appendChild(document.createElement("br")); m.appendChild(document.createTextNode(l));}); el.body.appendChild(m); scroll(); return m;}
function chips(list,fn){var w=$("div","mfsb-chips"); list.forEach(function(c){var b=$("button","mfsb-chip",c); b.type="button"; b.onclick=function(){w.remove(); (fn||route)(c);}; w.appendChild(b);}); el.body.appendChild(w); scroll();}
function link(t,u,ext){var a=$("a","mfsb-cta",t); a.href=u; if(ext){a.target="_blank"; a.rel="noopener";} var w=$("div","mfsb-chips"); w.appendChild(a); el.body.appendChild(w); scroll();}
function waUrl(extra){
  var msg="السلام عليكم كوتش 👋\nأنا جاي من شات موقع MO FIT.";
  if(st.goal)msg+="\n🎯 هدفي: "+st.goal; if(st.days)msg+="\n📅 أيام التمرين: "+st.days; if(st.level)msg+="\n💪 مستواي: "+st.level;
  if(extra)msg+="\n"+extra;
  return "https://wa.me/"+WA+"?text="+encodeURIComponent(msg);
}
function handoff(extra){ say("تمام. دوس هنا والكوتش هيرد عليك بنفسه على واتساب برسالتك الجاهزة."); link("💬 كلّم الكوتش على واتساب",waUrl(extra),true); }
function recommend(){
  var t="s", why="متابعة أسبوعية وتعديل للبرنامج على حسب تقدمك";
  if(st.level==="مبتدئ"){t="s"; why="لأنك لسه بتبدأ، المتابعة الأسبوعية بتصحح المسار بدري";}
  if(st.level==="متمرن بقالي فترة"){t="b"; why="ممكن تبدأ بباقة البرنامج لو بتتابع نفسك، أو المتابعة لو عايز كوتش وراك";}
  say("بناءً على إجاباتك، أقرب باقة ليك: «"+NAMES[t]+"» ("+fmt(PRICE[t][0])+" في الشهر). "+why+".\nده اقتراح عام والكوتش هو اللي بيأكد معاك الأنسب.");
  chips(["الأسعار كلها","كلم الكوتش"],function(c){route(c);});
}
function flow(c){
  if(st.step===1){st.goal=c; st.step=2; say("كام يوم في الأسبوع تقدر تتمرن؟"); chips(["3 أيام","4 أيام","5 أيام أو أكتر"],flow); return;}
  if(st.step===2){st.days=c; st.step=3; say("مستواك إيه دلوقتي؟"); chips(["مبتدئ","متمرن بقالي فترة"],flow); return;}
  if(st.step===3){st.level=c; st.step=0; recommend(); return;}
}
function route(q){
  q=String(q).trim(); if(!q)return;
  if(q.length>300)q=q.slice(0,300);
  say(q,"me");
  if(st.step){flow(q);return;}
  var s=q.toLowerCase();
  if(/^(عايز اشترك|اشترك|ابدأ|ابدا|ابدأ دلوقتي)$/.test(q)||s.indexOf("اشترك")>-1&&s.indexOf("ازاي")<0){
    st.step=1; say("حلو! 3 أسئلة سريعة عشان أرشحلك الباقة الأنسب. هدفك إيه؟"); chips(["تخسيس","بناء عضلات","لياقة عامة"],flow); return; }
  if(s.indexOf("كلم")>-1||s.indexOf("واتس")>-1||s.indexOf("استشارة مجانية")>-1){handoff(s.indexOf("استشارة")>-1?"عايز أحجز الاستشارة المجانية.":""); return;}
  if(s.indexOf("الأسعار")>-1&&s.indexOf("كلها")>-1){say(priceText()); chips(["عايز اشترك","كلم الكوتش"]); return;}
  var best=null,bs=0;
  FAQ.forEach(function(f){var n=0; f.k.forEach(function(k){if(s.indexOf(k.toLowerCase())>-1)n++;}); if(n>bs){bs=n;best=f;}});
  if(best){
    say(best.a());
    if(best.link)link(best.link.t,best.link.u,false);
    if(best.hand==="medical"){link("💬 اسأل الكوتش على واتساب",waUrl("عندي سؤال: "+q.slice(0,150)),true);}
    else if(best.chips)chips(best.chips);
    return;
  }
  say("مش متأكد إني فهمت سؤالك كويس، فمش هخمّن. أحسن حاجة تسأل الكوتش مباشرة.");
  link("💬 اسأل الكوتش على واتساب",waUrl("سؤالي: "+q.slice(0,150)),true);
  chips(["الأسعار","عايز اشترك"]);
}
function open(){ el.box.classList.add("on"); el.fab.classList.add("off"); if(!st.log.length){st.log.push(1);
  say("أهلاً بيك في MO FIT 👋\nأنا مساعد الموقع (رد آلي مش الكوتش نفسه). أقدر أرد على الأسعار والدفع والتسليم، وأوصلك بالكوتش على واتساب.");
  chips(["الأسعار","عايز اشترك","ازاي ادفع؟","استشارة مجانية"]);}
  setTimeout(function(){try{el.inp.focus();}catch(e){}},50);}
function close(){el.box.classList.remove("on"); el.fab.classList.remove("off");}
function build(){
  var css=document.createElement("style");
  css.textContent=".mfsb-fab{position:fixed;inset-inline-start:16px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:95;display:none;align-items:center;gap:8px;border:0;border-radius:999px;padding:12px 18px;background:linear-gradient(135deg,#FF6B1A,#FF9248);color:#fff;font:700 14px/1 'IBM Plex Sans Arabic','Changa',system-ui,sans-serif;box-shadow:0 10px 28px rgba(255,107,26,.45);cursor:pointer}.mfsb-fab.show{display:flex}body:has(#loginView:not(.hidden)) .mfsb-fab{bottom:calc(16px + env(safe-area-inset-bottom))}.mfsb-fab.off{display:none!important}.mfsb-box{position:fixed;inset-inline-start:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:96;width:min(370px,calc(100vw - 24px));height:min(560px,calc(100vh - 24px));display:none;flex-direction:column;border-radius:22px;overflow:hidden;background:#0F1730;border:1px solid rgba(255,255,255,.14);box-shadow:0 24px 60px rgba(0,0,0,.55);font-family:'IBM Plex Sans Arabic','Changa',system-ui,sans-serif;direction:rtl}.mfsb-box.on{display:flex}.mfsb-h{display:flex;align-items:center;justify-content:space-between;padding:12px 14px;background:linear-gradient(135deg,#FF6B1A,#FF9248);color:#fff}.mfsb-h b{font:400 18px/1 Anton,system-ui,sans-serif;letter-spacing:.12em;direction:ltr}.mfsb-h small{display:block;font:600 11px/1.3 inherit;opacity:.92}.mfsb-x{border:0;background:rgba(0,0,0,.2);color:#fff;width:30px;height:30px;border-radius:50%;font-size:18px;cursor:pointer}.mfsb-b{flex:1;overflow-y:auto;padding:14px 12px;display:flex;flex-direction:column;gap:8px}.mfsb-m{max-width:86%;padding:9px 12px;border-radius:16px;font-size:14px;line-height:1.75;color:#E6EBF5;white-space:normal}.mfsb-m.bot{align-self:flex-start;background:rgba(255,255,255,.08);border-end-start-radius:4px}.mfsb-m.me{align-self:flex-end;background:#FF6B1A;color:#fff;border-end-end-radius:4px}.mfsb-chips{display:flex;flex-wrap:wrap;gap:6px}.mfsb-chip,.mfsb-cta{border:1px solid rgba(255,176,112,.5);background:rgba(255,107,26,.12);color:#FFB070;border-radius:999px;padding:7px 13px;font:600 13px/1.3 inherit;cursor:pointer;text-decoration:none}.mfsb-cta{background:#25D366;border-color:#25D366;color:#06260f;font-weight:800}.mfsb-f{display:flex;gap:6px;padding:10px;border-top:1px solid rgba(255,255,255,.1)}.mfsb-f input{flex:1;min-width:0;border-radius:999px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.06);color:#fff;padding:10px 14px;font:400 14px inherit;outline:0}.mfsb-f button{border:0;border-radius:999px;background:#FF6B1A;color:#fff;padding:0 16px;font:700 14px inherit;cursor:pointer}.mfsb-note{font-size:10.5px;color:#8B96B3;text-align:center;padding:0 10px 8px}";
  document.head.appendChild(css);
  el.fab=$("button","mfsb-fab","💬 اسأل MO FIT"); el.fab.type="button"; el.fab.setAttribute("aria-label","فتح شات المساعد"); el.fab.onclick=open;
  el.box=$("div","mfsb-box"); el.box.setAttribute("role","dialog"); el.box.setAttribute("aria-label","مساعد MO FIT");
  var h=$("div","mfsb-h"); var t=$("div"); var b=$("b",null,"MO FIT"); var sm=$("small",null,"مساعد الموقع · رد آلي"); t.appendChild(b); t.appendChild(sm);
  var x=$("button","mfsb-x","×"); x.type="button"; x.setAttribute("aria-label","إغلاق"); x.onclick=close; h.appendChild(t); h.appendChild(x);
  el.body=$("div","mfsb-b");
  var f=$("form","mfsb-f"); el.inp=$("input"); el.inp.type="text"; el.inp.placeholder="اكتب سؤالك..."; el.inp.maxLength=300; el.inp.setAttribute("aria-label","سؤالك");
  var sb2=$("button",null,"إرسال"); sb2.type="submit"; f.appendChild(el.inp); f.appendChild(sb2);
  f.onsubmit=function(e){e.preventDefault(); var v=el.inp.value; el.inp.value=""; route(v);};
  el.box.appendChild(h); el.box.appendChild(el.body); el.box.appendChild(f); el.box.appendChild(Object.assign($("div","mfsb-note"),{textContent:"ردود آلية من معلومات الكوتش. مفيش نتائج مضمونة."}));
  document.body.appendChild(el.fab); document.body.appendChild(el.box);
}
function visible(){var v=document.getElementById("loginView"); return !!v && !v.classList.contains("hidden") && v.offsetParent!==null;}
function tick(){ if(!el.fab)return; var on=visible(); el.fab.classList.toggle("show",on); if(!on)el.box.classList.remove("on"); }
function init(){ build(); tick(); setInterval(tick,1200); }
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init); else init();
})();


/* ---- core.js ---- */
;const SUPABASE_URL = "https://bqxyyrmtufureewxneoe.supabase.co";
const SUPABASE_KEY = "sb_publishable_Z6LXvxb2BtSRhCzSkAoFfA_jtd9wiBh";
const MOFIT_TEMPLATE = [{"day_no": 1, "position": 0, "name": "CS DB LATERAL RAISE", "sets": 4}, {"day_no": 1, "position": 1, "name": "DUAL CABLE LATERAL RAISE H-WRIST", "sets": 4}, {"day_no": 1, "position": 2, "name": "PRONE DB REAR DELT ROW", "sets": 4}, {"day_no": 1, "position": 3, "name": "DUAL CABLE SHRUGS", "sets": 4}, {"day_no": 1, "position": 4, "name": "INCLINE DB CURL", "sets": 4}, {"day_no": 1, "position": 5, "name": "DB SKULL CRUSHER", "sets": 4}, {"day_no": 1, "position": 6, "name": "DEAD BUG", "sets": 4}, {"day_no": 2, "position": 0, "name": "INCLINE PRESS MACHINE", "sets": 4}, {"day_no": 2, "position": 1, "name": "FLAT DB PRESS", "sets": 4}, {"day_no": 2, "position": 2, "name": "PEC DECK FLY MACHINE", "sets": 4}, {"day_no": 2, "position": 3, "name": "UPPER BACK ROW MACHINE", "sets": 4}, {"day_no": 2, "position": 4, "name": "UPPER BACK PULLDOWN", "sets": 4}, {"day_no": 2, "position": 5, "name": "SA REVERSE LAT PULLDOWN MACHINE", "sets": 4}, {"day_no": 2, "position": 6, "name": "SA ISO LAT ROW MACHINE", "sets": 4}, {"day_no": 3, "position": 0, "name": "FACE-IN CABLE CURL", "sets": 4}, {"day_no": 3, "position": 1, "name": "FACE-AWAY CABLE CURL", "sets": 4}, {"day_no": 3, "position": 2, "name": "NG SHOULDER PRESS MACHINE", "sets": 4}, {"day_no": 3, "position": 3, "name": "REAR DELT ROW MACHINE", "sets": 4}, {"day_no": 3, "position": 4, "name": "SA CABLE LATERAL RAISE H-KNEE", "sets": 4}, {"day_no": 3, "position": 5, "name": "SA CROSS-BODY TRICEPS EXTENSION", "sets": 4}, {"day_no": 4, "position": 0, "name": "LEG CURL MACHINE", "sets": 4}, {"day_no": 4, "position": 1, "name": "HACK SQUAT MACHINE (QUADS)", "sets": 4}, {"day_no": 4, "position": 2, "name": "CONTRALATERAL LOADED SPLIT SQUAT", "sets": 4}, {"day_no": 4, "position": 3, "name": "LEG EXTENSION MACHINE (QUADS)", "sets": 4}, {"day_no": 4, "position": 4, "name": "45-DEGREE HIP EXTENSION (HAMS)", "sets": 4}, {"day_no": 4, "position": 5, "name": "SEATED CALF RAISE MACHINE", "sets": 4}, {"day_no": 4, "position": 6, "name": "HORIZONTAL CALF RAISE", "sets": 4}, {"day_no": 4, "position": 7, "name": "CABLE ROPE CRUNCH", "sets": 4}, {"day_no": 4, "position": 8, "name": "DEAD BUG", "sets": 4}, {"day_no": 5, "position": 0, "name": "30-DEGREE INCLINE SMITH MACHINE", "sets": 4}, {"day_no": 5, "position": 1, "name": "CHEST PRESS MACHINE", "sets": 4}, {"day_no": 5, "position": 2, "name": "FLAT DB PRESS", "sets": 4}, {"day_no": 5, "position": 3, "name": "COSTAL CABLE FLY", "sets": 4}, {"day_no": 5, "position": 4, "name": "UPPER BACK ROW MACHINE", "sets": 4}, {"day_no": 5, "position": 5, "name": "UPPER BACK PULLDOWN", "sets": 4}, {"day_no": 5, "position": 6, "name": "SA REVERSE LAT PULLDOWN MACHINE", "sets": 4}, {"day_no": 5, "position": 7, "name": "SA ISO LAT ROW MACHINE", "sets": 4}];
const sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

/* ---------- constants ---------- */
const ACTIVITY = [["خامل (بدون رياضة)",1.2],["نشاط خفيف (1-3 أيام/أسبوع)",1.375],["نشاط متوسط (3-5 أيام/أسبوع)",1.55],["نشاط عالي (6-7 أيام/أسبوع)",1.725],["نشاط عالي جداً (رياضي / عمل بدني)",1.9]];
const GOALS = [["تنشيف (خسارة دهون)",-0.2],["ثبات الوزن",0],["زيادة عضل",0.1]];
const SCORE = [[1,"😍","100%"],[0.75,"🙂","75%"],[0.5,"😐","50%"],[0.25,"😕","25%"],[0,"😞","0%"]];
const STRESS = ["مفيش توتر","توتر قليل","عادي","توتر عالي"];
const CYCLE = ["None","PMS","Period"];
const MEAL_ICONS = ["🍳","🍗","🥗","🍎","🥤","🍽","🥛","🍌"];
const COUNT_UNITS = u => !["جم","مل"].includes(u||"جم");

/* ---------- state ---------- */
const S = { me:null, client:null, tab:"home", week:1, day:1, date:today(), program:[], coachClients:[], templates:[], videos:{}, setupTab:"data" };

/* ---------- utils ---------- */
/* cacheGet/cacheSet also exist on the coach side (pro.js, coach.js). The client boot path uses
   them too, so they are defined here, where every role has them whatever screen is loaded. */
function cacheGet(k){ try{ return JSON.parse(localStorage.getItem("mofit_"+k)||"null"); }catch(e){ return null; } }
function cacheSet(k,v){ try{ localStorage.setItem("mofit_"+k, JSON.stringify(v)); }catch(e){} }
/* subStatus also lives on the coach side (pro.js, ctable.js); the client screens call it too
   (subscription line on the home, the locked page), so it is defined here for every role. */
function subStatus(p){
  if(!p.sub_end && !p.sub_start) return null;
  const left=p.sub_end?daysBetween(today(),p.sub_end):null;
  if(left!==null&&left<0) return {cls:"bad",icon:"⛔",text:"الاشتراك انتهى",left};
  if(p.sub_start&&!p.sub_paid) return {cls:"warn",icon:"💰",text:"غير مدفوع",left};
  if(left!==null&&left<=7) return {cls:"warn",icon:"💳",text:`بينتهي خلال ${left} يوم`,left};
  return {cls:"good",icon:"✅",text:left!==null?`باقي ${left} يوم`:"ساري",left};
}
const $ = s => document.querySelector(s);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const num = v => (v === "" || v === null || v === undefined || isNaN(+v)) ? null : +v;
const fmt = (v, d=0) => v === null || v === undefined || isNaN(v) ? "—" : (+v).toLocaleString("en-US",{maximumFractionDigits:d});
const pct = v => v === null || v === undefined || isNaN(v) ? "—" : Math.round(v*100)+"%";
function today(){ const d=new Date(); d.setMinutes(d.getMinutes()-d.getTimezoneOffset()); return d.toISOString().slice(0,10); }
function addDays(iso,n){ const d=new Date(iso+"T00:00:00Z"); d.setUTCDate(d.getUTCDate()+n); return d.toISOString().slice(0,10); }
function daysBetween(a,b){ return Math.round((new Date(b+"T00:00:00Z")-new Date(a+"T00:00:00Z"))/864e5); }
function niceDate(iso){ if(iso===today()) return "النهارده"; if(iso===addDays(today(),-1)) return "امبارح"; return window.dayjs?dayjs(iso+"T00:00:00").format("dddd D MMMM"):new Date(iso+"T00:00:00").toLocaleDateString("ar-EG",{weekday:"long",day:"numeric",month:"long"}); }
/* Home offline cache: the last successful read of the home cards is kept on the
   phone, so a client with no signal still sees their real numbers instead of
   skeletons. Scoped to the home view only. */
function homeCacheKey(cid,k){ return "mofit_home_"+cid+"_"+k; }
function homeCacheRead(cid,k){
  try{ const raw=localStorage.getItem(homeCacheKey(cid,k)); if(raw){ const o=JSON.parse(raw); if(o&&Array.isArray(o.d)) return {data:o.d,cachedAt:o.t}; } }catch(e){}
  return null;
}
/* Offline first: with no network the saved copy is the answer, at once and with no
   waiting at all. With a network the query still gets its ceiling, and a slow or
   failed answer falls back to the saved copy instead of holding the screen. */
async function homeQuery(cid,k,run,ms){
  const hit=homeCacheRead(cid,k);
  if(navigator.onLine===false) return hit?{data:hit.data,error:null,cachedAt:hit.cachedAt,offline:true}:{data:[],error:null,offline:true};
  let r=null,err=null;
  try{ r=await Promise.race([Promise.resolve(run()).then(x=>x,()=>null),new Promise(res=>setTimeout(()=>res(null),ms||3000))]); }catch(e){ err=e; }
  if(r && !r.error && Array.isArray(r.data)){
    try{ localStorage.setItem(homeCacheKey(cid,k), JSON.stringify({t:Date.now(),d:r.data})); }catch(e){}
    if(window.MFOFF) MFOFF.put(homeCacheKey(cid,k),r.data);
    return r;
  }
  if(hit) return {data:hit.data,error:null,cachedAt:hit.cachedAt,stale:true};
  return r||{data:[],error:err};
}
function homeCacheNewest(cid){
  let t=0;
  try{ ["meals","habits","body","sets"].forEach(k=>{ const raw=localStorage.getItem(homeCacheKey(cid,k)); if(raw){ const o=JSON.parse(raw); if(o&&+o.t>t) t=+o.t; } }); }catch(e){}
  return t||null;
}
function toast(msg){ document.querySelectorAll(".toast").forEach(t=>t.remove()); const t=document.createElement("div"); t.className="toast"; t.textContent=msg; document.body.appendChild(t); setTimeout(()=>t.remove(),2200); }
function avg(a){ const x=a.filter(v=>v!==null&&v!==undefined&&!isNaN(v)); return x.length? x.reduce((s,v)=>s+ +v,0)/x.length : null; }
function genPass(){ const c="ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789"; const a=new Uint32Array(10); crypto.getRandomValues(a); return [...a].map(x=>c[x%c.length]).join(""); }
function initials(p){ return esc(((p?.full_name||p?.email||"?").trim()[0]||"?").toUpperCase()); }
async function fnErr(error, data){ if(error){ try{ const j=await error.context.json(); return j.error||error.message; }catch{ return error.message; } } return data?.error||null; }
/* coach-admin edge function call that survives a stale session: refresh first, retry once on 401, then ask to log in again */
async function adminCall(opts){
  const call=()=>sb.functions.invoke("coach-admin",opts);
  const is401=r=>r&&r.error&&r.error.context&&r.error.context.status===401;
  try{ await sb.auth.refreshSession(); }catch(e){}
  let r=await call();
  if(is401(r)){ try{ await sb.auth.refreshSession(); }catch(e){} r=await call(); }
  if(is401(r)) return { data:null, error:{ message:"سجّل دخول تاني", context:{ json:async()=>({error:"سجّل دخول تاني"}) } } };
  return r;
}

/* ---------- calculations (same formulas as the Mofit sheet) ---------- */
/* Weeks are absolute from start_date (1, 2 … 13, 14 …) and are shown in blocks of 12.
   Program length follows the subscription end date (min 12 weeks); with no end date it keeps counting. */
const BLOCK=12, MAX_WEEKS=260;
/* Plan length in weeks: 1 month=4, 3=12, 6=26, 12=52 (other lengths ~4.33 weeks/month), taken from sub_start→sub_end.
   Bonus (gift) weeks from profiles.bonus_weeks (when that column exists) are added on top. No end date = no limit. */
function planBaseWeeks(p){ if(!(p?.sub_start&&p?.sub_end)) return null; const bonus=Math.max(0,Math.floor(+p.bonus_weeks||0))*7; const days=Math.max(1,daysBetween(p.sub_start,p.sub_end)+1-bonus); const m=Math.max(1,Math.round(days/30.44)); return m<=3?m*4:m===6?26:m===12?52:Math.round(m*52/12); }
function maxWeek(p){ const b=planBaseWeeks(p); if(b===null) return MAX_WEEKS; return Math.min(b+Math.max(0,Math.floor(+p.bonus_weeks||0)),MAX_WEEKS); }
/* Weeks the client's own plan runs for: the subscription length (1 month=4, 3=12, 6=26, 12=52) plus gift weeks.
   null = no subscription dates yet, so the app falls back to the current 12-week block. */
function planWeeks(p){ return planBaseWeeks(p)===null?null:maxWeek(p); }
/* Week picker list: every week of the plan, or the current block while the plan length is unknown. */
function planWeekList(p,sel){ const n=planWeeks(p); if(n) return [...Array(n)].map((_,i)=>i+1); const b=blockOf(sel||currentWeek(p)); return [...Array(BLOCK)].map((_,i)=>(b-1)*BLOCK+i+1); }
function currentWeek(p){ if(!p?.start_date) return 1; return Math.min(Math.max(Math.floor(daysBetween(p.start_date,today())/7)+1,1),maxWeek(p)); }
function weekOfDate(p,iso){ if(!p?.start_date) return null; const w=Math.floor(daysBetween(p.start_date,iso)/7)+1; return w>=1&&w<=MAX_WEEKS?w:null; }
const blockOf=w=>Math.ceil(Math.max(+w||1,1)/BLOCK), wInBlock=w=>((Math.max(+w||1,1)-1)%BLOCK)+1;

/* The block-end review alert. It lives here, beside the block helpers, because pro.js draws the
   coach dashboard and calls it while training.js (which used to define it) is still loading:
   that load order threw "blockAlert is not defined" on every client card and dropped the line. */
function blockAlert(c){
  if(!c||!c.active||!c.start_date) return null;
  const wk=currentWeek(c), b=blockOf(wk);
  if(wInBlock(wk)<11 || maxWeek(c)<=b*BLOCK || (+c.reviewed_block||0)>=b) return null;
  return {p:2, icon:"🔁", text:`البلوك ${b} بيخلص – راجع البرنامج`};
}
function blockWeeks(w,p){ const b=blockOf(w), mx=p?maxWeek(p):MAX_WEEKS; return [...Array(BLOCK)].map((_,i)=>(b-1)*BLOCK+i+1).filter(x=>x<=mx); }
/* keep the week chips where they were after a re-render (RTL scroller resets to the start otherwise); no saved spot = centre the selected chip */
function restoreWeekChips(root,saved){ const sc=[...(root||document).querySelectorAll(".scroller")].find(s=>s.querySelector("[data-w]")); if(!sc) return; if(saved!=null&&saved!==undefined){ sc.scrollLeft=saved; return; } const on=sc.querySelector(".chip.on"); if(on){ const dr=sc.getBoundingClientRect(), sr=on.getBoundingClientRect(); sc.scrollLeft=sc.scrollLeft+(sr.left-dr.left)-(sc.clientWidth-sr.width)/2; } }
function weekChipsX(root){ const sc=[...(root||document).querySelectorAll(".scroller")].find(s=>s.querySelector("[data-w]")); return sc?sc.scrollLeft:null; }
/* "‹ block N ›" switcher; buttons carry data-w so every existing [data-w] handler works. Hidden while the client is still in block 1. */
function blockNavHTML(sel,p){
  const now=currentWeek(p), b=blockOf(sel), n=planWeeks(p), last=n?Math.max(blockOf(n),b):Math.max(blockOf(now),b);
  if(last===1) return "";
  const go=x=> blockOf(now)===x? now : (x-1)*BLOCK+1, r=blockWeeks(sel,p);
  return `<div class="blocknav"><button class="chip" ${b>1?`data-w="${go(b-1)}"`:"disabled"}>→ السابق</button>
    <b>البلوك ${b}<small>أسابيع ${r[0]}–${r[r.length-1]}</small></b>
    <button class="chip" ${b<last?`data-w="${go(b+1)}"`:"disabled"}>التالي ←</button></div>`;
}
/* Macros typed by hand: protein and carbs are 4 kcal per gram, fat is 9.
   When the coach enters the three grams the calorie total is exactly their
   sum, so the plan's calories and its macros can never disagree. The grams are
   kept per day type, so يوم تمرين and يوم راحة can each carry their own. */
function macroKcal(P,C,F){ return Math.round((+P||0)*4+(+C||0)*4+(+F||0)*9); }
/* Each day type carries its own three grams: يوم تمرين in the plan-wide columns,
   يوم راحة in its own. A rest day that was never given numbers follows the
   training day, so a client who never split his days keeps the number he had. */
const MACRO_COLS={train:["manual_p_g","manual_c_g","manual_f_g"],rest:["manual_p_g_rest","manual_c_g_rest","manual_f_g_rest"]};
function macroGrams(p,dt){
  if(!p) return null;
  const any=g=>(+g.P>0)||(+g.C>0)||(+g.F>0);
  if(dt==="rest"){
    const g={P:p.manual_p_g_rest,C:p.manual_c_g_rest,F:p.manual_f_g_rest};
    if(any(g)) return {P:+g.P||0,C:+g.C||0,F:+g.F||0};
  }
  const g={P:p.manual_p_g,C:p.manual_c_g,F:p.manual_f_g};
  return any(g)?{P:+g.P||0,C:+g.C||0,F:+g.F||0}:null;
}
function hasManualMacros(p,dt){ return !!macroGrams(p,dt); }
function targets(p,dt){
  const r={bmr:null,tdee:null,kcal:null,P:null,C:null,F:null};
  if(p.sex&&p.age&&p.height_cm&&p.start_weight){
    r.bmr=10*p.start_weight+6.25*p.height_cm-5*p.age+(p.sex==="ذكر"?5:-161);
    r.tdee=r.bmr*(+p.activity_factor||1.2);
  }
  const g=macroGrams(p,dt);
  if(g){ r.P=g.P; r.C=g.C; r.F=g.F; r.kcal=macroKcal(g.P,g.C,g.F); return r; }
  r.kcal = p.manual_kcal ? +p.manual_kcal : (r.tdee? r.tdee*(1+(+p.goal_adj||0)) : null);
  if(r.kcal){
    r.F=r.kcal*(+p.f_pct||0)/9;
    if(p.protein_gpk && p.start_weight){ r.P=p.start_weight*p.protein_gpk; r.C=Math.max(r.kcal-r.P*4-r.F*9,0)/4; }
    else { r.P=r.kcal*(+p.p_pct||0)/4; r.C=r.kcal*(+p.c_pct||0)/4; }
  }
  return r;
}
/* RIR-adjusted Epley: estimated 1RM = weight × (1 + (reps + RIR) / 30) */
function e1rm(s){ if(!s.weight||!s.reps) return null; return s.weight*(1+((+s.reps)+(+s.rir||0))/30); }
function isFailure(s){ return s.failure || (s.rir!==null && s.rir!==undefined && +s.rir===0); }
function logged(s){ return s.reps!==null&&s.reps!==undefined || s.weight!==null&&s.weight!==undefined; }
function sumMacros(items){ return items.reduce((a,i)=>({kcal:a.kcal+(+i.kcal||0),P:a.P+(+i.protein||0),C:a.C+(+i.carbs||0),F:a.F+(+i.fat||0)}),{kcal:0,P:0,C:0,F:0}); }
/* A day total is only complete when every logged item carries the value.
   A missing value is unknown, never zero, so the sum is shown as a floor. */
function macroTotals(items){
  const miss={kcal:0,P:0,C:0,F:0}, has=v=>v!==null&&v!==undefined&&v!=="";
  const tot=(items||[]).reduce((a,i)=>{
    if(!has(i.kcal)) miss.kcal++;
    if(!has(i.protein)) miss.P++;
    if(!has(i.carbs)) miss.C++;
    if(!has(i.fat)) miss.F++;
    return {kcal:a.kcal+(+i.kcal||0),P:a.P+(+i.protein||0),C:a.C+(+i.carbs||0),F:a.F+(+i.fat||0)};
  },{kcal:0,P:0,C:0,F:0});
  return {tot, miss, part:miss.kcal>0||miss.P>0||miss.C>0||miss.F>0};
}
function partLabel(v,missing){ return fmt(v)+(missing>0?"+":""); }
/* Saturated fat and total sugars have no target, only a running number.
   Same rule as the macros: a missing value makes the number a floor. */
function microTotal(items, field){
  let sum=0, miss=0, any=false;
  (items||[]).forEach(i=>{ const v=i?i[field]:null;
    if(v===null||v===undefined||v==="") miss++; else { sum+=(+v||0); any=true; } });
  return {v:any?sum:null, miss};
}
function microRow(name, r, unit="جم"){
  const part=r.v!==null&&r.miss>0;
  const val=r.v===null?"—":fmt(r.v)+(part?"+":"");
  return `<div class="micro"><span class="micro-l">${name}${part?` <span class="part-chip" title="فيه صنف مسجّل من غير القيمة دي">ناقص</span>`:""}</span><b class="num">${val}</b> <span class="muted">${unit}</span></div>`;
}
function microStrip(items){
  return `<div class="micro-strip">${microRow("دهون مشبعة", microTotal(items,"sat_fat_g"))}${microRow("سكريات كلية", microTotal(items,"sugar_g"))}</div>`;
}
/* A day's targets after the carb cycle (carbcycle.js) has had its say.
   With no cycle saved this is exactly targets(p,dt), so nothing moves for anyone else. */
function dayTargets(p,dt,date){
  const t=targets(p,dt);
  try{ if(window.mfCycleApply) return window.mfCycleApply(p,t,date||(typeof S!=="undefined"&&S&&S.date)||today()); }catch(e){}
  return t;
}
/* ---------- rest day / workout day ---------- */
const DAY_TYPES=[["train","يوم تمرين"],["rest","يوم راحة"]];
function planType(i){ return (i&&i.day_type)==="rest"?"rest":"train"; }
function planTypeLabel(t){ return t==="rest"?"يوم راحة":"يوم تمرين"; }
/* Which plan a date asks for: a day the program trains on is a workout day. */
function planTypeForDate(p,date){
  const days=[...new Set((S.program||[]).map(e=>e.day_no))].sort((a,b)=>a-b);
  if(!days.length) return "train";
  const start=(p&&p.start_date)||today();
  const n=((daysBetween(start,date||today())%7)+7)%7+1;
  return days.includes(n)?"train":"rest";
}
/* Which day type the food screens are showing right now: the day the coach or the
   client picked on the diet tab, otherwise the type of the day being looked at. */
function shownDayType(p){
  const me=(typeof S!=="undefined"&&S&&S.me)||null;
  const onDiet=!!me&&(me.role==="coach"?(S.tab==="setup"&&S.setupTab==="diet"):S.tab==="food");
  const picked=onDiet?(me.role==="coach"?(S.planDayType||null):(S.clientDayType||null)):null;
  return picked||planTypeForDate(p,(typeof S!=="undefined"&&S&&S.date)||today());
}
function mealName(p,m){ return (p.meal_names&&p.meal_names[m-1]) || ["الفطار","الغدا","العشا","سناك 1","سناك 2","وجبة 6","وجبة 7","وجبة 8"][m-1]; }
function dayLabel(d){ const e=S.program.find(x=>x.day_no===d&&x.day_label); return e?e.day_label:""; }
function todayDayNo(){ const days=[...new Set(S.program.map(e=>e.day_no))].sort((a,b)=>a-b); if(!days.length) return null; const start=S.client?.start_date||today(); const n=((daysBetween(start,today())%7)+7)%7+1; return days.includes(n)?n:null; }

/* ---------- food units ---------- */
/* Gram and millilitre foods hold their values per 100. Count units (شريحة، بيضة، سكوب، كوب…)
   hold the value of one piece, so the quantity is the multiplier as it stands. */
function qtyFactor(unit,qty){ const q=+qty||0; return COUNT_UNITS(unit)?q:q/100; }
/* Stepper: small amounts move in small steps, and the minus never lands on zero
   from a positive amount. */
function qtyStep(unit,qty){ const q=+qty||0;
  if(COUNT_UNITS(unit)) return q<=1?0.5:1;
  return q<20?1:q<100?5:10; }
function qtyFloor(unit){ return COUNT_UNITS(unit)?0.5:1; }
function unitInfo(f){
  const cnt=COUNT_UNITS(f.unit);
  return { cnt, base: cnt? `1 ${f.unit}` : `100 ${f.unit}`, qtyLabel: cnt? `العدد (${f.unit})` : `الكمية (${f.unit})`,
    per:{kcal:f.kcal,P:f.protein,C:f.carbs,F:f.fat}, quick: cnt?[1,2,3,4]:[5,10,50,100,150,200], def: cnt?1:100 };
}
function foodCalc(f,qty){ const k=qtyFactor(f.unit,qty); return {kcal:+(f.kcal*k).toFixed(1),protein:+(f.protein*k).toFixed(1),carbs:+(f.carbs*k).toFixed(1),fat:+(f.fat*k).toFixed(1)}; }

/* ---------- visual helpers ---------- */
const ICON = {
  home:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
  train:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 7v10M18 7v10M3 9v6M21 9v6M6 12h12"/></svg>',
  food:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21c-4.4 0-8-3.6-8-8 0-3 2-5 4.5-5 1.3 0 2.4.6 3.5 1.4C13.1 8.6 14.2 8 15.5 8 18 8 20 10 20 13c0 4.4-3.6 8-8 8z"/><path d="M12 9c0-3 1.5-5 4-6"/></svg>',
  habits:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="17" rx="3"/><path d="M8 2v4M16 2v4M8 13l3 3 5-6"/></svg>',
  body:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20 20 4M7 17l2 2M10 14l2 2M13 11l2 2M16 8l2 2"/></svg>',
  form:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6M10 3v5.2L4.8 17.5A2.4 2.4 0 0 0 7 21h10a2.4 2.4 0 0 0 2.2-3.5L14 8.2V3"/><path d="M7.5 14h9"/></svg>',
  motion:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="13.5" cy="4.4" r="2.1"/><path d="M11.4 21l1.7-5-2.6-2.7 1.2-4.2 3.5 1.9 2.1 3"/><path d="M11.7 9.1 8.2 10.4l-1.9 3"/><path d="M2.8 19.6c1.5-1.5 3-2.2 4.4-2.2"/></svg>',
  setup:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/></svg>',
  clients:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5"/><circle cx="17.5" cy="9" r="2.5"/><path d="M17 14.5c2.3.2 4 1.8 4.5 4.5"/></svg>',
  videos:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3z"/></svg>',
  foods:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M4 12h16M4 17h10"/></svg>',
  supps:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8.5" width="18" height="7" rx="3.5" transform="rotate(-45 12 12)"/><path d="m9.5 9.5 5 5"/></svg>',
  play:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.7l-12-7.5A1 1 0 0 0 7 4.5z"/></svg>',
};
function ring(value, max, {size=120, stroke=12, color="#F97316", track="#E2E8F0", label="", sub="", textColor="#0F172A"}={}){
  const r=(size-stroke)/2, c=2*Math.PI*r, p=max?Math.min(value/max,1):0;
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="display:block">
    <circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${track}" stroke-width="${stroke}"/>
    <circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round"
      stroke-dasharray="${c}" stroke-dashoffset="${c*(1-p)}" transform="rotate(-90 ${size/2} ${size/2})" style="transition:stroke-dashoffset .8s"/>
    <text x="50%" y="${sub?"47%":"53%"}" text-anchor="middle" font-size="${size/5.2}" font-weight="800" fill="${textColor}" direction="ltr">${label}</text>
    ${sub?`<text x="50%" y="66%" text-anchor="middle" font-size="${size/11}" fill="${textColor==="#fff"?"#CBD5E1":"#64748B"}">${sub}</text>`:""}</svg>`;
}
function macroRow(name, v, goal, unit, cls="", missing=0){
  const r=goal?v/goal:0, part=missing>0;
  return `<div class="macro"><div class="between"><span>${name}${part?` <span class="part-chip" title="فيه صنف مسجّل من غير القيمة دي">ناقص</span>`:""}</span><span><b class="num">${partLabel(v,missing)}</b> <span class="muted">/ ${fmt(goal)} ${unit}</span></span></div>
    <div class="bar ${cls} ${r>1.08?"over":""}"><i style="width:${Math.min(r,1)*100}%"></i></div></div>`;
}
function lineChart(pts, unit, color="#0F172A"){
  pts=pts.filter(p=>p.y!==null&&!isNaN(p.y));
  if(pts.length<2) return `<p class="hint">المنحنى بيظهر بعد تسجيل قياسين أو أكتر.</p>`;
  const W=340,H=150,pl=34,pr=12,pt=14,pb=24, ys=pts.map(p=>p.y), xs=pts.map(p=>p.x);
  let y0=Math.min(...ys), y1=Math.max(...ys); if(y0===y1){y0-=1;y1+=1;} const pad=(y1-y0)*.2; y0-=pad; y1+=pad;
  const x0=Math.min(...xs), x1=Math.max(...xs);
  const X=x=>pl+(x-x0)/((x1-x0)||1)*(W-pl-pr), Y=y=>pt+(1-(y-y0)/(y1-y0))*(H-pt-pb);
  const d=pts.map((p,i)=>(i?"L":"M")+X(p.x).toFixed(1)+" "+Y(p.y).toFixed(1)).join(" ");
  const gid="g"+Math.random().toString(36).slice(2,7);
  const cj=`<div class="cj-w" style="display:none;position:relative;height:172px;direction:ltr"><canvas class="cj" data-pts="${esc(JSON.stringify(pts)).replace(/"/g,"&quot;")}" data-unit="${esc(unit)}" data-color="${esc(color)}"></canvas></div>`;
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;margin-top:6px" direction="ltr">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F97316" stop-opacity=".28"/><stop offset="1" stop-color="#F97316" stop-opacity="0"/></linearGradient></defs>
    ${[0,.5,1].map(t=>{const v=y0+(y1-y0)*(.15+.7*t);return `<line x1="${pl}" x2="${W-pr}" y1="${Y(v)}" y2="${Y(v)}" stroke="#E2E8F0" stroke-dasharray="3 4"/><text x="${pl-5}" y="${Y(v)+3}" font-size="9" fill="#64748B" text-anchor="end">${v.toFixed(1)}</text>`}).join("")}
    <path d="${d} L${X(pts[pts.length-1].x)} ${H-pb} L${X(pts[0].x)} ${H-pb}Z" fill="url(#${gid})"/>
    <path d="${d}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round"/>
    ${pts.map((p,i)=>`<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="${i===pts.length-1?5:3.5}" fill="${i===pts.length-1?"#F97316":"#fff"}" stroke="${i===pts.length-1?"#fff":color}" stroke-width="2"/><text x="${X(p.x)}" y="${H-7}" font-size="9" fill="#64748B" text-anchor="middle">${p.x===0?"Start":"W"+p.x}</text>`).join("")}
  </svg>${cj}<p class="hint" style="margin:0">${unit}</p>`;
}
function emptyBox(icon, text){ return `<div class="empty"><div class="big">${icon}</div>${text}</div>`; }

/* ---------- bottom sheet ---------- */
let _sheetOpener=null;
function openSheet(html){ _sheetOpener=document.activeElement; $("#sheetBody").innerHTML=html; $("#sheet").classList.remove("hidden"); document.body.style.overflow="hidden"; const f=$("#sheetBody").querySelector("input,select,textarea,button"); if(f) try{ f.focus({preventScroll:true}); }catch(e){} return $("#sheetBody"); }
function closeSheet(){ $("#sheet").classList.add("hidden"); $("#sheetBody").innerHTML=""; document.body.style.overflow=""; try{ _sheetOpener?.focus?.({preventScroll:true}); }catch(e){} _sheetOpener=null; }
document.addEventListener("keydown",e=>{ if(e.key==="Escape" && !$("#sheet").classList.contains("hidden") && !$("#sheet").dataset.lock) closeSheet(); });
document.addEventListener("click",e=>{ if(e.target.classList?.contains("sheet-bg") && !$("#sheet").dataset.lock) closeSheet(); });

/* ---------- exercise videos ---------- */
async function loadVideos(){ const { data, error } = await sb.from("exercise_videos").select("name,video_url,alternatives"); if(error) return; S.videos=Object.fromEntries((data||[]).filter(v=>v.video_url).map(v=>[v.name.toUpperCase(),v.video_url])); S.alts=Object.fromEntries((data||[]).filter(v=>v.alternatives?.length).map(v=>[v.name.toUpperCase(),v.alternatives])); }
function videoFor(ex){ return ex.video_url || S.videos[(ex.name||"").toUpperCase()] || null; }
function ytId(url){ const m=String(url).match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/); return m?m[1]:null; }
function openVideo(ex){
  const url=videoFor(ex); if(!url){ toast("مفيش فيديو للتمرين ده لسه"); return; }
  const id=ytId(url);
  openSheet(`<div class="between" style="margin-bottom:10px"><b>${esc(ex.name)}</b><button class="btn sm ghost" onclick="closeSheet()">✕</button></div>
    ${id?`<div class="video"><iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>`
        :`<p class="muted">الفيديو على موقع خارجي:</p>`}
    <a class="btn block" style="display:block;text-align:center;margin-top:10px;text-decoration:none" href="${esc(url)}" target="_blank" rel="noopener">فتح في ${id?"YouTube":"المتصفح"} ↗</a>
    ${ex.notes?`<p class="hint">📝 ${esc(ex.notes)}</p>`:""}`);
}

/* ---------- rest timer ---------- */
const T={end:0,total:0,iv:null,label:""};
let audioCtx=null;
function beep(){ try{ audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)(); [0,.25,.5].forEach(t=>{ const o=audioCtx.createOscillator(), g=audioCtx.createGain(); o.frequency.value=880; o.connect(g); g.connect(audioCtx.destination); g.gain.setValueAtTime(.25,audioCtx.currentTime+t); g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+t+.2); o.start(audioCtx.currentTime+t); o.stop(audioCtx.currentTime+t+.2); }); }catch{} navigator.vibrate?.([300,150,300]); }
const T_C=2*Math.PI*24; /* rest-timer ring circumference (r=24) */
function buildTimer(){
  const el=$("#timer");
  el.innerHTML=`<svg width="54" height="54" viewBox="0 0 54 54" style="display:block;flex:none">
    <circle cx="27" cy="27" r="24" fill="none" stroke="#334155" stroke-width="6"/>
    <circle class="t-fg" cx="27" cy="27" r="24" fill="none" stroke="#F97316" stroke-width="6" stroke-linecap="round" stroke-dasharray="${T_C}" stroke-dashoffset="0" transform="rotate(-90 27 27)" style="transition:stroke-dashoffset .25s linear"/>
    <text class="t-num" x="50%" y="52%" text-anchor="middle" dominant-baseline="middle" font-size="11" font-weight="800" fill="#fff" direction="ltr"></text></svg>
    <div class="t-info"><b><svg class="t-ic" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#FFB347" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2.5px;margin-inline-end:5px"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.6 2.6M9 2h6"/></svg><span class="t-lbl"></span></b><small></small></div>
    <button class="ibtn" data-t="-15" aria-label="نقّص 15 ثانية">-15</button><button class="ibtn" data-t="15" aria-label="زوّد 15 ثانية">+15</button><button class="ibtn" data-t="x" aria-label="إنهاء المؤقت">✕</button>`;
  el.querySelectorAll("[data-t]").forEach(b=>b.onclick=()=>{ const v=b.dataset.t; if(v==="x") return stopRest(); T.end+= (+v)*1000; T.total=Math.max(T.total+(+v),5); if(T.end<Date.now()) T.end=Date.now(); if(!T.iv){T.iv=setInterval(drawTimer,250);} drawTimer(); });
}
function startRest(sec,label){ sec=Math.max(5,+sec||90); T.total=sec; T.end=Date.now()+sec*1000; T.label=label||""; clearInterval(T.iv); T.iv=setInterval(drawTimer,250);
  const el=$("#timer"); el.classList.remove("t-in"); void el.offsetWidth; el.classList.add("t-in");
  drawTimer(); try{ audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)(); audioCtx.resume?.(); }catch{} }
function stopRest(){ clearInterval(T.iv); T.iv=null; const el=$("#timer"); el.classList.add("hidden"); el.classList.remove("hot","t-in"); }
function drawTimer(){
  const el=$("#timer");
  if(!el.dataset.built){ buildTimer(); el.dataset.built="1"; }
  const left=Math.max(0,Math.round((T.end-Date.now())/1000));
  el.classList.remove("hidden"); el.classList.toggle("done",left===0); el.classList.toggle("hot",left>0&&left<=10);
  const mm=String(Math.floor(left/60)).padStart(2,"0"), ss=String(left%60).padStart(2,"0");
  const frac=T.total?Math.min(left/T.total,1):0;
  el.querySelector(".t-fg").style.strokeDashoffset=(T_C*(1-frac)).toFixed(1);
  el.querySelector(".t-num").textContent=left?mm+":"+ss:"✓";
  const lbl=left?"وقت الراحة":"يلا المجموعة الجاية 💪", lblEl=el.querySelector(".t-lbl");
  if(lblEl.textContent!==lbl) lblEl.textContent=lbl;
  const smEl=el.querySelector(".t-info small"); if(smEl.textContent!==T.label) smEl.textContent=T.label;
  el.style.setProperty("--p",frac.toFixed(4));
  if(left===0 && T.iv){ clearInterval(T.iv); T.iv=null; beep(); setTimeout(()=>{ if(!T.iv) stopRest(); },8000); }
}
function tempoBlocks(t){
  const p=String(t||"").split(/[-–\/ ]+/).filter(Boolean); if(p.length!==4) return "";
  const L=["نزول","توقف تحت","طلوع","توقف فوق"];
  return `<div class="tempo">${p.map((v,i)=>`<div><b class="num">${esc(v)}</b>${L[i]}</div>`).join("")}</div>`;
}





/* ---- motion helpers (v4): confetti burst + tap ripple; both skip under reduced-motion ---- */
const _rm=()=>window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
function burst(){
  if(_rm()) return; const w=document.createElement("div"); w.className="burst"; const cols=["#FF6B1A","#FFB347","#5B6CFF","#14B8A6","#F43F8E","#fff"];
  for(let i=0;i<34;i++){ const p=document.createElement("i"), a=Math.random()*Math.PI*2, d=90+Math.random()*170;
    p.style.cssText=`--x:${Math.cos(a)*d}px;--y:${Math.sin(a)*d-80}px;--r:${Math.random()*720-360}deg;background:${cols[i%cols.length]};animation-delay:${Math.random()*.12}s;border-radius:${i%3?"2px":"50%"}`; w.appendChild(p); }
  document.body.appendChild(w); setTimeout(()=>w.remove(),1800); if(navigator.vibrate) navigator.vibrate(30);
}
document.addEventListener("pointerdown",e=>{
  if(_rm()) return; const t=e.target.closest&&e.target.closest(".btn,.chip,.nav button,.client,.daycard,.tick"); if(!t||t.closest(".scroller,.seg,.chat-q,.scrollx")) return;
  const r=t.getBoundingClientRect(), s=document.createElement("span"), d=Math.max(r.width,r.height)*1.6; s.className="rip";
  s.style.cssText=`width:${d}px;height:${d}px;left:${e.clientX-r.left-d/2}px;top:${e.clientY-r.top-d/2}px`;
  if(getComputedStyle(t).position==="static") t.style.position="relative"; t.style.overflow=t.style.overflow||"hidden"; t.appendChild(s); setTimeout(()=>s.remove(),600);
},{passive:true});

/* campaign tracking: ?src=instagram is remembered and sent with the signup */
try{ const _s=new URLSearchParams(location.search).get("src"); if(_s) localStorage.setItem("mofit_src",_s.slice(0,40)); }catch(e){}

/* v5.6: stagger index + number count-up on freshly rendered screens */
(function(){ const m=document.getElementById("main"); if(!m||!window.MutationObserver) return;
  const rm=()=>window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  new MutationObserver(recs=>{ if(rm()) return; if(recs.every(r=>[...r.addedNodes,...r.removedNodes].every(n=>n.nodeType!==1||n.classList.contains("rip")))) return;
    [...m.children].forEach((el,i)=>{ if(el.style&&!el.style.getPropertyValue("--i")) el.style.setProperty("--i",Math.min(i,8)); });
    m.querySelectorAll(".stat .v.num,.stat .v").forEach(el=>{ if(el.dataset.cu) return; el.dataset.cu=1; const t=el.textContent.trim(); if(!/^\d{1,6}(\.\d)?$/.test(t)) return;
      const end=parseFloat(t), dec=t.includes(".")?1:0, t0=performance.now()+300; el.textContent=dec?"0.0":"0";
      (function f(n){ const k=Math.max(0,Math.min(1,(n-t0)/800)), e=1-Math.pow(1-k,3); el.textContent=(end*e).toFixed(dec); if(k<1) requestAnimationFrame(f); })(performance.now()); });
  }).observe(m,{childList:true,subtree:true});
})();

/* v6.0: price count-up when the plan cards appear, confetti when the tour ends */
(function(){ const rm=()=>window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  const run=el=>{ if(el.dataset.pc||rm()) return; el.dataset.pc=1; const raw=el.textContent.replace(/[^\d.]/g,""), end=parseFloat(raw); if(!end) return; const txt=el.textContent, t0=performance.now()+350;
    el.textContent="0"; (function f(n){ const k=Math.max(0,Math.min(1,(n-t0)/1100)), e=1-Math.pow(1-k,4); el.textContent=k>=1?txt:Math.round(end*e).toLocaleString("en-US"); if(k<1) requestAnimationFrame(f); })(performance.now()); };
  new MutationObserver(()=>{ document.querySelectorAll(".plan-price b.num").forEach(run); }).observe(document.body,{childList:true,subtree:true});
  document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("#onbN"); if(b&&/يلا/.test(b.innerText)&&typeof burst==="function") burst(); },true);
})();

/* v7.5: pause decorative animations while scrolling so touch scrolling stays smooth */
(function(){var t,on=false;function s(){if(!on){document.body.classList.add("scrolling");on=true}clearTimeout(t);t=setTimeout(function(){document.body.classList.remove("scrolling");on=false},160)}
document.addEventListener("scroll",s,{passive:true,capture:true});document.addEventListener("touchmove",s,{passive:true,capture:true})})();

/* v7.8 glide: custom drag + inertia for every horizontal row (day cards, week chips, tabs, quick replies) */
(function(){
  var SEL=".scroller,.seg,.chat-q,.scrollx";
  function setup(el){
    if(el._gl) return; el._gl=1; el.classList.add("glide");
    var id=null,x0=0,last=0,lt=0,v=0,moved=false,raf=0;
    function stop(){ cancelAnimationFrame(raf); }
    el.addEventListener("pointerdown",function(e){
      if(e.pointerType==="mouse"&&e.button!==0) return;
      stop(); id=e.pointerId; x0=last=e.clientX; lt=e.timeStamp; v=0; moved=false;
    },{passive:true});
    el.addEventListener("pointermove",function(e){
      if(e.pointerId!==id) return;
      if(!moved){ if(Math.abs(e.clientX-x0)<6) return; moved=true; try{ el.setPointerCapture(id); }catch(_){} document.body.classList.add("scrolling"); last=e.clientX; lt=e.timeStamp; return; }
      var d=e.clientX-last, dt=Math.max(1,e.timeStamp-lt);
      el.scrollLeft-=d; v=0.6*(d/dt)+0.4*v; last=e.clientX; lt=e.timeStamp;
    },{passive:true});
    function end(e){
      if(e.pointerId!==id) return; id=null;
      if(!moved) return;
      el._sup=true; setTimeout(function(){ el._sup=false; },80);
      if(e.timeStamp-lt>90) v=0;
      var pos=el.scrollLeft, t0=performance.now();
      (function f(n){
        var dt=Math.min(32,n-t0); t0=n;
        pos-=v*dt; var before=el.scrollLeft; el.scrollLeft=pos;
        if(Math.abs(el.scrollLeft-pos)>1.5){ v=0; }
        v*=Math.exp(-dt/320);
        if(Math.abs(v)>0.015){ raf=requestAnimationFrame(f); } else { document.body.classList.remove("scrolling"); }
      })(t0);
      if(Math.abs(v)<=0.015) document.body.classList.remove("scrolling");
    }
    el.addEventListener("pointerup",end,{passive:true});
    el.addEventListener("pointercancel",end,{passive:true});
    el.addEventListener("click",function(e){ if(el._sup){ e.stopPropagation(); e.preventDefault(); el._sup=false; } },true);
    el.addEventListener("wheel",function(e){ if(Math.abs(e.deltaX)>Math.abs(e.deltaY)){ el.scrollLeft+=e.deltaX; e.preventDefault(); } },{passive:false});
  }
  function scan(root){ (root.querySelectorAll?root.querySelectorAll(SEL):[]).forEach(setup); if(root.matches&&root.matches(SEL)) setup(root); }
  function init(){ scan(document); new MutationObserver(function(recs){ for(var i=0;i<recs.length;i++){ var a=recs[i].addedNodes; for(var j=0;j<a.length;j++){ if(a[j].nodeType===1&&!(a[j].classList&&a[j].classList.contains("rip"))) scan(a[j]); } } }).observe(document.body,{childList:true,subtree:true}); }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",init); else init();
})();

/* v9 rest timer motion: bouncy entrance, live shimmering progress bar, hot last-5-seconds pulse, confetti when time is up */
(function(){
  const _d=drawTimer, _s=startRest;
  drawTimer=function(){ _d.apply(this,arguments); const el=$("#timer"); if(!el) return; const left=Math.max(0,Math.round((T.end-Date.now())/1000));
    el.style.setProperty("--p",(T.total?Math.max(0,Math.min(1,left/T.total)):0)); el.classList.toggle("hot",left>0&&left<=5);
    if(left===0){ if(!el._fin){ el._fin=1; try{ burst(); }catch(e){} } } else el._fin=0; };
  startRest=function(){ const r=_s.apply(this,arguments); const el=$("#timer"); if(el){ el._fin=0; el.classList.remove("t-in"); void el.offsetWidth; el.classList.add("t-in"); clearTimeout(el._tin); el._tin=setTimeout(()=>el.classList.remove("t-in"),1000); } return r; };
})();


/* ---------- activity ping: lets the coach see "last active". One tiny RPC at most every 3 minutes while a client has the app open; silent if the function is missing. ---------- */
(function(){ let last=0, busy=false;
  const ping=async()=>{ try{ if(busy||document.hidden||typeof S==="undefined"||!S.me||S.me.role!=="client"||Date.now()-last<18e4) return; busy=true; last=Date.now(); await sb.rpc("touch_active"); }catch(e){} busy=false; };
  document.addEventListener("visibilitychange",ping); window.addEventListener("focus",ping); window.addEventListener("pageshow",ping); window.addEventListener("online",ping); setInterval(ping,20000); setTimeout(ping,4000);
  /* right after a fresh login the session is not ready at 4s: retry every 2s until the first ping goes out */
  let en=0; const early=setInterval(()=>{ ping(); if(last||++en>45) clearInterval(early); },2000);
})();


/* pause the Flame hero's loops when it is scrolled out of view */
(function(){ let q=0; const upd=()=>{ q=0; const h=document.querySelector(".fl-hero"); if(!h) return; const r=h.getBoundingClientRect(); h.classList.toggle("fl-off", r.bottom<0||r.top>innerHeight); };
  window.addEventListener("scroll",()=>{ if(!q) q=requestAnimationFrame(upd); },{passive:true}); })();
/* ---------- stale-app check: an installed PWA resumes from memory and can keep running old code for days. When the app comes back to the foreground and the live site has a newer build, reload quietly, but ONLY when it is safe: never on the training tab, never with a sheet, chat, rest timer or focused field open, and never within 20s of the user's last touch. ---------- */
(function(){
  const cur=()=>{ const l=document.querySelector('link[href*="design.css"]'); const m=l&&l.getAttribute("href").match(/v=([0-9a-f]{8})/); return m&&m[1]; };
  let lastTouch=Date.now(), lastCheck=0, busy=false;
  ["touchstart","pointerdown","keydown","scroll"].forEach(e=>window.addEventListener(e,()=>{ lastTouch=Date.now(); },{passive:true,capture:true}));
  const safe=()=>{ if(typeof S==="undefined"||!S.me) return false; if(S.tab==="train") return false;
    const sh=document.getElementById("sheet"), tm=document.getElementById("timer"), ae=document.activeElement;
    if(sh&&!sh.classList.contains("hidden")) return false; if(tm&&!tm.classList.contains("hidden")) return false;
    if(ae&&/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) return false; if(Date.now()-lastTouch<20000) return false; return true; };
  window.__mofitSafe=safe;
  async function check(){ try{
    if(busy||document.hidden||Date.now()-lastCheck<10*6e4) return; busy=true; lastCheck=Date.now();
    const mine=cur(); if(!mine) { busy=false; return; }
    const r=await fetch(location.pathname+"?t="+Date.now(),{cache:"no-store"}); const t=await r.text(); const m=t.match(/design\.css\?v=([0-9a-f]{8})/);
    if(m&&m[1]!==mine&&sessionStorage.getItem("mofit_reloaded")!==m[1]){
      const go=()=>{ if(safe()){ sessionStorage.setItem("mofit_reloaded",m[1]); if(window.__mfNav) window.__mfNav(location.pathname+"?b="+m[1]); else location.reload(); return true; } return false; };
      if(!go()){ let n=0; const iv=setInterval(()=>{ if(go()||++n>30) clearInterval(iv); },10000); }
    }
  }catch(e){} busy=false; }
  document.addEventListener("visibilitychange",()=>{ if(!document.hidden) setTimeout(check,3000); }); window.addEventListener("pageshow",()=>setTimeout(check,3000)); setTimeout(check,30000);
})();

/* ======================================================================
   SW self-heal: an open app never re-fetches files, so when a new service
   worker activates under it the runtime can be a stale/mixed shell (the
   Nov-26 stuck-skeletons incident). Reload once per version onto the new
   consistent shell; the sessionStorage guard makes a loop impossible.
   Also nudge update+reload when the served sw.js is newer than this page.
   ====================================================================== */
(function(){
  if(!("serviceWorker" in navigator)) return;
  /* Dec 29: only a page that was ALREADY controlled may reload itself. On a first visit the
     worker installs and activates under a page it did not serve, and reloading there threw the
     phone into a fresh navigation at the worst moment — on a weak connection (the usual case
     when the link is opened from WhatsApp) that is Safari's own "يتعذّر فتح هذه الصفحة"
     instead of the app. */
  const wasControlled=!!navigator.serviceWorker.controller;
  const reloaded=v=>sessionStorage.getItem("mofit-reloaded-"+v);
  const mark=v=>sessionStorage.setItem("mofit-reloaded-"+v,"1");
  /* A new build must never throw a logged-in user back to the main menu mid-workout: wait until the same "safe" test as the stale-app check passes (not on the training tab, no sheet/chat/rest timer/focused field, 20s since last touch). Logged-out screens reload at once unless a field is focused. */
  const reloadWhenSafe=()=>{
    if(!wasControlled) return;
    const ok=()=>{ if(typeof S==="undefined"||!S.me){ const ae=document.activeElement; return !(ae&&/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)); } return typeof window.__mofitSafe==="function"?window.__mofitSafe():false; };
    const nav=()=>{ if(window.__mfNav) window.__mfNav(location.href); else location.reload(); };
    if(ok()){ nav(); return; }
    let n=0; const iv=setInterval(()=>{ if(ok()){ clearInterval(iv); nav(); } else if(++n>720) clearInterval(iv); },10000);
  };
  navigator.serviceWorker.addEventListener("message",e=>{
    const d=e.data||{}; if(d.type!=="mofit-sw-activated"||!d.V) return;
    if(reloaded(d.V)) return; mark(d.V); reloadWhenSafe();
  });
  try{
    /* Is this page already on the served build? Ask whether any script it loaded carries the
       same ?v= as sw.js's const V. Comparing a stray 8-hex run from an unrelated script (the
       old test) could never answer that, and reloading on our own guess fired before the new
       worker had installed, which then blocked the reload below for the rest of the session. */
    const onBuild=v=>[...document.scripts].some(s=>(s.src.match(/[?&]v=([^&"#]+)/)||[])[1]===v);
    fetch("sw.js?cb="+Date.now(),{cache:"no-store"}).then(r=>r.text()).then(t=>{
      const m=t.match(/const V="([^"]+)"/); if(!m||reloaded(m[1])||onBuild(m[1])) return;
      /* older build: only ask the browser for the new worker. The activation message above
         does the single guarded reload, once the new shell is really the active one. */
      navigator.serviceWorker.getRegistration().then(r=>(r?r.update():Promise.resolve())).catch(()=>{});
    }).catch(()=>{});
  }catch(_){}
})();

/* ======================================================================
   Arabic date field (datejump pattern from #200): keep the native date
   picker but show an Arabic long-date label instead of the browser's
   English mm/dd/yyyy. djField wraps an input; one delegated listener
   refreshes the label on change; djSync refreshes it after code sets a
   value programmatically.
   ====================================================================== */
function dAr(v){ return v?new Date(v+"T00:00:00").toLocaleDateString("ar-EG",{weekday:"long",day:"numeric",month:"long",year:"numeric"}):""; }
function djField(inputHTML,val){ return '<span class="datejump">'+inputHTML+'<span class="datejump-txt">📅 '+(dAr(val)||"اختار التاريخ")+'</span></span>'; }
function djSync(i){ const t=i&&i.parentElement&&i.parentElement.querySelector(".datejump-txt"); if(t) t.textContent="📅 "+(dAr(i.value)||"اختار التاريخ"); }
document.addEventListener("change",e=>{ const i=e.target; if(i&&i.matches&&i.matches('.datejump input[type="date"]')) djSync(i); });


/* ---- data.js ---- */
;/* ---------- training systems library ---------- */
/* [name, sets, reps, target RIR] */
const B = {
  FB_A:[["BACK SQUAT",3,"6-10","2"],["FLAT DB PRESS",3,"8-12","1-2"],["LAT PULLDOWN",3,"8-12","1-2"],["ROMANIAN DEADLIFT",3,"8-10","2"],["SEATED DB SHOULDER PRESS",2,"8-12","1-2"],["CABLE CURL",2,"10-15","1"],["CABLE TRICEPS PUSHDOWN",2,"10-15","1"]],
  FB_B:[["LEG PRESS",3,"10-15","1-2"],["INCLINE DB PRESS",3,"8-12","1-2"],["CHEST-SUPPORTED ROW",3,"8-12","1-2"],["LYING LEG CURL",3,"10-15","1"],["CABLE LATERAL RAISE",3,"12-20","1"],["OVERHEAD CABLE TRICEPS EXTENSION",2,"10-15","1"],["INCLINE DB CURL",2,"10-15","1"]],
  FB_C:[["HACK SQUAT MACHINE",3,"8-12","1-2"],["MACHINE CHEST PRESS",3,"8-12","1-2"],["SEATED CABLE ROW",3,"8-12","1-2"],["45-DEGREE HIP EXTENSION",3,"10-15","1-2"],["REAR DELT FLY MACHINE",3,"12-20","1"],["HAMMER CURL",2,"10-15","1"],["STANDING CALF RAISE",3,"10-15","1"]],
  UPPER_A:[["FLAT BB BENCH PRESS",3,"6-10","2"],["BENT-OVER BB ROW",3,"6-10","2"],["SEATED DB SHOULDER PRESS",3,"8-12","1-2"],["LAT PULLDOWN",3,"8-12","1-2"],["CABLE LATERAL RAISE",3,"12-20","1"],["EZ BAR CURL",2,"8-12","1"],["CABLE TRICEPS PUSHDOWN",2,"10-15","1"]],
  UPPER_B:[["INCLINE DB PRESS",3,"8-12","1-2"],["CHEST-SUPPORTED ROW",3,"8-12","1-2"],["MACHINE SHOULDER PRESS",3,"8-12","1-2"],["NEUTRAL-GRIP PULLDOWN",3,"8-12","1-2"],["PEC DECK FLY MACHINE",2,"12-15","1"],["REAR DELT FLY MACHINE",3,"12-20","1"],["INCLINE DB CURL",2,"10-15","1"],["OVERHEAD CABLE TRICEPS EXTENSION",2,"10-15","1"]],
  LOWER_A:[["BACK SQUAT",3,"6-10","2"],["ROMANIAN DEADLIFT",3,"8-10","2"],["LEG EXTENSION MACHINE",3,"10-15","1"],["SEATED LEG CURL",3,"10-15","1"],["STANDING CALF RAISE",3,"10-15","1"],["CABLE ROPE CRUNCH",3,"10-15","1"]],
  LOWER_B:[["HACK SQUAT MACHINE",3,"8-12","1-2"],["HIP THRUST",3,"8-12","1-2"],["BULGARIAN SPLIT SQUAT",2,"8-12","1-2"],["LYING LEG CURL",3,"10-15","1"],["SEATED CALF RAISE MACHINE",3,"10-15","1"],["HANGING KNEE RAISE",3,"10-15","1"]],
  TORSO_A:[["FLAT BB BENCH PRESS",3,"6-10","2"],["BENT-OVER BB ROW",3,"6-10","2"],["INCLINE DB PRESS",3,"8-12","1-2"],["LAT PULLDOWN",3,"8-12","1-2"],["PEC DECK FLY MACHINE",2,"12-15","1"],["SEATED CABLE ROW",2,"10-12","1"]],
  TORSO_B:[["MACHINE CHEST PRESS",3,"8-12","1-2"],["CHEST-SUPPORTED ROW",3,"8-12","1-2"],["FLAT DB PRESS",3,"8-12","1-2"],["NEUTRAL-GRIP PULLDOWN",3,"8-12","1-2"],["CABLE FLY",2,"12-15","1"],["STRAIGHT-ARM PULLDOWN",2,"12-15","1"]],
  LIMBS_A:[["BACK SQUAT",3,"6-10","2"],["ROMANIAN DEADLIFT",3,"8-10","2"],["LEG EXTENSION MACHINE",2,"10-15","1"],["SEATED DB SHOULDER PRESS",3,"8-12","1-2"],["CABLE LATERAL RAISE",3,"12-20","1"],["EZ BAR CURL",2,"8-12","1"],["CABLE TRICEPS PUSHDOWN",2,"10-15","1"],["STANDING CALF RAISE",3,"10-15","1"]],
  LIMBS_B:[["LEG PRESS",3,"10-15","1-2"],["LYING LEG CURL",3,"10-15","1"],["BULGARIAN SPLIT SQUAT",2,"8-12","1-2"],["MACHINE SHOULDER PRESS",3,"8-12","1-2"],["REAR DELT FLY MACHINE",3,"12-20","1"],["INCLINE DB CURL",2,"10-15","1"],["OVERHEAD CABLE TRICEPS EXTENSION",2,"10-15","1"],["SEATED CALF RAISE MACHINE",3,"10-15","1"]],
  PUSH:[["FLAT BB BENCH PRESS",3,"6-10","2"],["INCLINE DB PRESS",3,"8-12","1-2"],["SEATED DB SHOULDER PRESS",3,"8-12","1-2"],["CABLE LATERAL RAISE",3,"12-20","1"],["PEC DECK FLY MACHINE",2,"12-15","1"],["CABLE TRICEPS PUSHDOWN",3,"10-15","1"],["OVERHEAD CABLE TRICEPS EXTENSION",2,"10-15","1"]],
  PULL:[["LAT PULLDOWN",3,"8-12","1-2"],["CHEST-SUPPORTED ROW",3,"8-12","1-2"],["SEATED CABLE ROW",3,"10-12","1-2"],["STRAIGHT-ARM PULLDOWN",2,"12-15","1"],["REAR DELT FLY MACHINE",3,"12-20","1"],["EZ BAR CURL",3,"8-12","1"],["HAMMER CURL",2,"10-15","1"]],
  LEGS:[["BACK SQUAT",3,"6-10","2"],["ROMANIAN DEADLIFT",3,"8-10","2"],["LEG PRESS",3,"10-15","1-2"],["LEG EXTENSION MACHINE",3,"12-15","1"],["SEATED LEG CURL",3,"10-15","1"],["STANDING CALF RAISE",3,"10-15","1"],["CABLE ROPE CRUNCH",3,"10-15","1"]],
  PUSH_B:[["INCLINE BB BENCH PRESS",3,"6-10","2"],["MACHINE CHEST PRESS",3,"8-12","1-2"],["MACHINE SHOULDER PRESS",3,"8-12","1-2"],["DB LATERAL RAISE",3,"12-20","1"],["CABLE FLY",2,"12-15","1"],["DB SKULL CRUSHER",3,"8-12","1"],["SA CABLE TRICEPS EXTENSION",2,"12-15","1"]],
  PULL_B:[["PULL-UP (OR ASSISTED)",3,"6-10","2"],["BENT-OVER BB ROW",3,"6-10","2"],["SA ISO LAT ROW MACHINE",3,"8-12","1-2"],["NEUTRAL-GRIP PULLDOWN",2,"10-12","1"],["FACE PULL",3,"12-20","1"],["INCLINE DB CURL",3,"10-12","1"],["PREACHER CURL",2,"10-15","1"]],
  LEGS_B:[["HACK SQUAT MACHINE",3,"8-12","1-2"],["HIP THRUST",3,"8-12","1-2"],["BULGARIAN SPLIT SQUAT",2,"8-12","1-2"],["LYING LEG CURL",3,"10-15","1"],["LEG EXTENSION MACHINE",2,"15-20","1"],["SEATED CALF RAISE MACHINE",3,"10-15","1"],["HANGING KNEE RAISE",3,"10-15","1"]],
  ARN_CB:[["FLAT BB BENCH PRESS",3,"6-10","2"],["LAT PULLDOWN",3,"8-12","1-2"],["INCLINE DB PRESS",3,"8-12","1-2"],["BENT-OVER BB ROW",3,"6-10","2"],["CABLE FLY",2,"12-15","1"],["SEATED CABLE ROW",2,"10-12","1"],["STRAIGHT-ARM PULLDOWN",2,"12-15","1"]],
  ARN_SA:[["SEATED DB SHOULDER PRESS",3,"8-12","1-2"],["CABLE LATERAL RAISE",3,"12-20","1"],["REAR DELT FLY MACHINE",3,"12-20","1"],["EZ BAR CURL",3,"8-12","1"],["CLOSE-GRIP BENCH PRESS",3,"6-10","2"],["INCLINE DB CURL",2,"10-15","1"],["OVERHEAD CABLE TRICEPS EXTENSION",2,"10-15","1"]],
  ANT:[["BACK SQUAT",3,"6-10","2"],["FLAT DB PRESS",3,"8-12","1-2"],["LEG EXTENSION MACHINE",3,"12-15","1"],["MACHINE SHOULDER PRESS",3,"8-12","1-2"],["CABLE LATERAL RAISE",3,"12-20","1"],["EZ BAR CURL",2,"8-12","1"],["CABLE ROPE CRUNCH",3,"10-15","1"]],
  POST:[["ROMANIAN DEADLIFT",3,"8-10","2"],["LAT PULLDOWN",3,"8-12","1-2"],["SEATED LEG CURL",3,"10-15","1"],["CHEST-SUPPORTED ROW",3,"8-12","1-2"],["REAR DELT FLY MACHINE",3,"12-20","1"],["CABLE TRICEPS PUSHDOWN",2,"10-15","1"],["STANDING CALF RAISE",3,"10-15","1"]],
  PHAT_UP:[["BENT-OVER BB ROW",3,"3-5","1-2"],["WEIGHTED PULL-UP",2,"6-10","1-2"],["FLAT BB BENCH PRESS",3,"3-5","1-2"],["WEIGHTED DIP",2,"6-10","1-2"],["SEATED DB SHOULDER PRESS",3,"6-10","1-2"],["EZ BAR CURL",3,"6-10","1"],["SKULL CRUSHER",3,"6-10","1"]],
  PHAT_LP:[["BACK SQUAT",3,"3-5","1-2"],["HACK SQUAT MACHINE",2,"6-10","1-2"],["LEG EXTENSION MACHINE",2,"6-10","1"],["ROMANIAN DEADLIFT",3,"5-8","2"],["LYING LEG CURL",2,"6-10","1"],["STANDING CALF RAISE",3,"6-10","1"]],
  PHAT_BS:[["CHEST-SUPPORTED ROW",3,"8-12","1-2"],["LAT PULLDOWN",3,"8-12","1-2"],["SEATED CABLE ROW",2,"12-15","1"],["STRAIGHT-ARM PULLDOWN",2,"15-20","1"],["SEATED DB SHOULDER PRESS",3,"8-12","1-2"],["CABLE LATERAL RAISE",3,"12-20","1"],["REAR DELT FLY MACHINE",3,"15-20","1"]],
  PHAT_LH:[["HACK SQUAT MACHINE",3,"8-12","1-2"],["LEG PRESS",3,"12-15","1-2"],["LEG EXTENSION MACHINE",3,"15-20","1"],["ROMANIAN DEADLIFT",3,"8-12","2"],["SEATED LEG CURL",3,"12-15","1"],["SEATED CALF RAISE MACHINE",4,"10-15","1"]],
  PHAT_CA:[["INCLINE DB PRESS",3,"8-12","1-2"],["FLAT DB PRESS",3,"8-12","1-2"],["CABLE FLY",2,"12-15","1"],["PREACHER CURL",3,"8-12","1"],["INCLINE DB CURL",2,"12-15","1"],["OVERHEAD CABLE TRICEPS EXTENSION",3,"8-12","1"],["CABLE TRICEPS PUSHDOWN",2,"12-15","1"]],
  BRO_CH:[["FLAT BB BENCH PRESS",4,"6-10","2"],["INCLINE DB PRESS",3,"8-12","1-2"],["MACHINE CHEST PRESS",3,"10-12","1"],["CABLE FLY",3,"12-15","1"],["DIPS (CHEST)",2,"8-12","1"]],
  BRO_BK:[["LAT PULLDOWN",4,"8-12","1-2"],["BENT-OVER BB ROW",3,"6-10","2"],["SA ISO LAT ROW MACHINE",3,"8-12","1-2"],["SEATED CABLE ROW",3,"10-12","1"],["STRAIGHT-ARM PULLDOWN",2,"12-15","1"]],
  BRO_SH:[["SEATED DB SHOULDER PRESS",4,"8-12","1-2"],["CABLE LATERAL RAISE",4,"12-20","1"],["REAR DELT FLY MACHINE",3,"12-20","1"],["DUAL CABLE SHRUGS",3,"10-15","1"],["FACE PULL",2,"15-20","1"]],
  BRO_AR:[["EZ BAR CURL",3,"8-12","1"],["CLOSE-GRIP BENCH PRESS",3,"6-10","2"],["INCLINE DB CURL",3,"10-12","1"],["OVERHEAD CABLE TRICEPS EXTENSION",3,"10-12","1"],["HAMMER CURL",2,"10-15","1"],["CABLE TRICEPS PUSHDOWN",2,"12-15","1"]],
};
const D = (label, block) => ({ label, ex: B[block] });
const SYSTEMS = [
  {key:"fb2", days:2, rec:true, name:"فول بادي A / B", plan:[D("Full Body A","FB_A"),D("Full Body B","FB_B")]},
  {key:"ul2", days:2, name:"أبر / لوور", plan:[D("Upper","UPPER_A"),D("Lower","LOWER_A")]},
  {key:"tl2", days:2, name:"تورسو / ليمبز", plan:[D("Torso","TORSO_A"),D("Limbs","LIMBS_A")]},
  {key:"fbeod", days:3, rec:true, name:"فول بادي يوم ويوم (FBEOD)", plan:[D("Full Body A","FB_A"),D("Full Body B","FB_B"),D("Full Body C","FB_C")]},
  {key:"ppl3", days:3, name:"بوش / بول / ليجز", plan:[D("Push","PUSH"),D("Pull","PULL"),D("Legs","LEGS")]},
  {key:"ulf3", days:3, name:"أبر / لوور / فول بادي", plan:[D("Upper","UPPER_A"),D("Lower","LOWER_A"),D("Full Body","FB_C")]},
  {key:"arn3", days:3, name:"أرنولد سبليت", plan:[D("Chest & Back","ARN_CB"),D("Shoulders & Arms","ARN_SA"),D("Legs","LEGS")]},
  {key:"apf3", days:3, name:"أنتيريور / بوستيريور / فول", plan:[D("Anterior","ANT"),D("Posterior","POST"),D("Full Body","FB_B")]},
  {key:"ul4", days:4, rec:true, name:"أبر / لوور ×2", plan:[D("Upper A","UPPER_A"),D("Lower A","LOWER_A"),D("Upper B","UPPER_B"),D("Lower B","LOWER_B")]},
  {key:"tl4", days:4, name:"تورسو / ليمبز ×2", plan:[D("Torso A","TORSO_A"),D("Limbs A","LIMBS_A"),D("Torso B","TORSO_B"),D("Limbs B","LIMBS_B")]},
  {key:"ap4", days:4, name:"أنتيريور / بوستيريور ×2", plan:[D("Anterior A","ANT"),D("Posterior A","POST"),D("Anterior B","LIMBS_B"),D("Posterior B","PULL")]},
  {key:"fb4", days:4, name:"فول بادي ×4", plan:[D("Full Body A","FB_A"),D("Full Body B","FB_B"),D("Full Body C","FB_C"),D("Full Body A","FB_A")]},
  {key:"ulppl", days:5, rec:true, name:"أبر / لوور / بوش / بول / ليجز", plan:[D("Upper","UPPER_A"),D("Lower","LOWER_A"),D("Push","PUSH_B"),D("Pull","PULL_B"),D("Legs","LEGS")]},
  {key:"phat", days:5, name:"PHAT (باور + هايبرتروفي)", plan:[D("Upper Power","PHAT_UP"),D("Lower Power","PHAT_LP"),D("Back & Shoulders Hypertrophy","PHAT_BS"),D("Lower Hypertrophy","PHAT_LH"),D("Chest & Arms Hypertrophy","PHAT_CA")]},
  {key:"pplul", days:5, name:"بوش / بول / ليجز + أبر / لوور", plan:[D("Push","PUSH"),D("Pull","PULL"),D("Legs","LEGS"),D("Upper","UPPER_B"),D("Lower","LOWER_B")]},
  {key:"arnul", days:5, name:"أرنولد + أبر / لوور", plan:[D("Chest & Back","ARN_CB"),D("Shoulders & Arms","ARN_SA"),D("Legs","LEGS"),D("Upper","UPPER_B"),D("Lower","LOWER_B")]},
  {key:"bro5", days:5, name:"برو سبليت (عضلة كل يوم)", plan:[D("Chest","BRO_CH"),D("Back","BRO_BK"),D("Shoulders","BRO_SH"),D("Legs","LEGS"),D("Arms","BRO_AR")]},
  {key:"ppl6", days:6, rec:true, name:"بوش / بول / ليجز ×2", plan:[D("Push A","PUSH"),D("Pull A","PULL"),D("Legs A","LEGS"),D("Push B","PUSH_B"),D("Pull B","PULL_B"),D("Legs B","LEGS_B")]},
  {key:"arn6", days:6, name:"أرنولد سبليت ×2", plan:[D("Chest & Back A","ARN_CB"),D("Shoulders & Arms A","ARN_SA"),D("Legs A","LEGS"),D("Chest & Back B","TORSO_B"),D("Shoulders & Arms B","BRO_AR"),D("Legs B","LEGS_B")]},
  {key:"ul6", days:6, name:"أبر / لوور ×3", plan:[D("Upper A","UPPER_A"),D("Lower A","LOWER_A"),D("Upper B","UPPER_B"),D("Lower B","LOWER_B"),D("Upper C","TORSO_A"),D("Lower C","LEGS")]},
];
/* Hassan's Mofit sheet program (Day 1-5) */
const MOFIT_SYS = { key:"mofit", days:5, name:"برنامج Mofit (الشيت)", plan:[1,2,3,4,5].map(d=>({label:"Day "+d, ex:MOFIT_TEMPLATE.filter(e=>e.day_no===d).map(e=>[e.name,e.sets,null,null])})) };


/* ======================================================================
   v4 library — programs by goal.  Tuple: [name, sets, reps, rir, opts]
   opts: {fixed:true → level doesn't change sets, rest:sec, tempo, rir, note}
   ====================================================================== */
const F=(o)=>Object.assign({fixed:true},o);
Object.assign(B,{
  /* ---- strength ---- */
  W531_SQ:[["BACK SQUAT",3,"5/3/1+","1",F({rest:180,note:"5/3/1: أسبوع1 ‏65/75/85%×5 · أسبوع2 ‏70/80/90%×3 · أسبوع3 ‏75/85/95% (5-3-1) · أسبوع4 ديلود. النسب من 90% من أقصى وزنك. آخر مجموعة أقصى عدات بتكنيك نضيف"})],["BACK SQUAT – BBB",5,"10","3",F({rest:90,note:"Boring But Big: ‏5×10 بـ 50-60% من الأقصى"})],["LYING LEG CURL",3,"10-15","1"],["HANGING KNEE RAISE",3,"10-15","1"]],
  W531_BP:[["FLAT BB BENCH PRESS",3,"5/3/1+","1",F({rest:180,note:"نفس موجات 5/3/1 – آخر مجموعة AMRAP"})],["FLAT BB BENCH PRESS – BBB",5,"10","3",F({rest:90,note:"5×10 بـ 50-60%"})],["DB ROW",5,"10","2",F({rest:60})],["FACE PULL",3,"15-20","1"]],
  W531_DL:[["CONVENTIONAL DEADLIFT",3,"5/3/1+","1",F({rest:180,note:"نفس الموجات – ضهر مستقيم، البار لازق في الرجل"})],["CONVENTIONAL DEADLIFT – BBB",5,"10","3",F({rest:120,note:"5×10 بـ 50% – لو الضهر تعبان استبدلها بـ RDL"})],["WALKING LUNGE",3,"10/رجل","2"],["HANGING LEG RAISE",3,"8-12","1"]],
  W531_OHP:[["STANDING OVERHEAD PRESS",3,"5/3/1+","1",F({rest:180,note:"نفس الموجات – شد البطن والأرداف"})],["STANDING OVERHEAD PRESS – BBB",5,"10","3",F({rest:90,note:"5×10 بـ 50-60%"})],["CHIN-UP (OR ASSISTED)",5,"8-10","2",F({rest:75})],["DB CURL",3,"10-12","1"]],
  PHUL_UP:[["FLAT BB BENCH PRESS",4,"3-5","1-2",F({rest:180})],["BENT-OVER BB ROW",4,"3-5","1-2",F({rest:180})],["SEATED DB SHOULDER PRESS",3,"6-10","1-2"],["LAT PULLDOWN",3,"6-10","1-2"],["EZ BAR CURL",2,"6-10","1"],["SKULL CRUSHER",2,"6-10","1"]],
  PHUL_LP:[["BACK SQUAT",4,"3-5","1-2",F({rest:180})],["CONVENTIONAL DEADLIFT",3,"3-5","2",F({rest:180})],["LEG PRESS",3,"10-15","1-2"],["LYING LEG CURL",3,"6-10","1"],["STANDING CALF RAISE",4,"6-10","1"]],
  PHUL_UH:[["INCLINE DB PRESS",4,"8-12","1-2"],["CABLE FLY",3,"12-15","1"],["SEATED CABLE ROW",4,"8-12","1-2"],["SA DB ROW",3,"8-12","1-2"],["CABLE LATERAL RAISE",4,"12-20","1"],["INCLINE DB CURL",3,"10-15","1"],["OVERHEAD CABLE TRICEPS EXTENSION",3,"10-15","1"]],
  PHUL_LH:[["HACK SQUAT MACHINE",3,"8-12","1-2"],["WALKING LUNGE",3,"10/رجل","1-2"],["LEG EXTENSION MACHINE",3,"12-15","1"],["SEATED LEG CURL",3,"10-15","1"],["SEATED CALF RAISE MACHINE",4,"10-15","1"]],
  PB_AD:[["CABLE LATERAL RAISE",4,"12-20","1",F({rest:45,note:"ميو-ريبس في آخر مجموعة"})],["REAR DELT FLY MACHINE",3,"15-20","1"],["EZ BAR CURL",3,"8-12","1"],["CLOSE-GRIP BENCH PRESS",3,"6-10","2"],["INCLINE DB CURL",3,"10-15","1"],["CABLE TRICEPS PUSHDOWN",3,"12-15","1",F({note:"دروب سِت في آخر مجموعة"})]],
  LP_A:[["BACK SQUAT",3,"5","2",F({rest:180,note:"تطور خطي: زوّد 2.5 كجم كل جلسة طالما خلصت 3×5 بتكنيك نضيف. لو فشلت مرتين: نزّل 10% وابني تاني"})],["FLAT BB BENCH PRESS",3,"5","2",F({rest:180,note:"زوّد 1-2.5 كجم كل جلسة"})],["CONVENTIONAL DEADLIFT",1,"5","2",F({rest:180,note:"مجموعة شغل واحدة بعد إحماء تصاعدي"})],["LAT PULLDOWN",3,"8-10","2"]],
  LP_B:[["BACK SQUAT",3,"5","2",F({rest:180})],["STANDING OVERHEAD PRESS",3,"5","2",F({rest:150,note:"زوّد 1-2.5 كجم كل جلسة"})],["BENT-OVER BB ROW",3,"5","2",F({rest:150})],["CHIN-UP (OR ASSISTED)",3,"أقصى عدات","2"]],
  /* ---- advanced hypertrophy ---- */
  GVT_CB:[["FLAT DB PRESS",10,"10","2",F({rest:90,tempo:"4-0-2-0",note:"A1 – الحجم الألماني: 10×10 بنفس الوزن (~60% من الأقصى). سوبرسِت مع التمرين اللي بعده. زوّد الوزن بس لما تخلص الـ100 عدة"})],["CHEST-SUPPORTED ROW",10,"10","2",F({rest:90,tempo:"4-0-2-0",note:"A2 – بالتبادل مع الضغط"})],["CABLE FLY",3,"10-12","1",F({rest:60})],["SEATED CABLE ROW",3,"10-12","1",F({rest:60})]],
  GVT_LG:[["BACK SQUAT",10,"10","2",F({rest:90,tempo:"4-0-2-0",note:"A1 – 10×10 (~60%). لو حاسس بدوخة اقعد واشرب"})],["LYING LEG CURL",10,"10","2",F({rest:90,tempo:"4-0-2-0",note:"A2"})],["STANDING CALF RAISE",3,"15-20","1",F({rest:60})],["CABLE ROPE CRUNCH",3,"12-15","1",F({rest:60})]],
  GVT_AS:[["EZ BAR CURL",10,"10","2",F({rest:90,tempo:"3-0-2-0",note:"A1 – 10×10"})],["OVERHEAD CABLE TRICEPS EXTENSION",10,"10","2",F({rest:90,tempo:"3-0-2-0",note:"A2"})],["CABLE LATERAL RAISE",3,"12-15","1",F({rest:60})],["REAR DELT FLY MACHINE",3,"12-15","1",F({rest:60})]],
  HIT_SH:[["MACHINE SHOULDER PRESS",2,"6-10","0",F({rest:180,note:"مجموعة إحماء تصاعدية + مجموعة واحدة للفشل التام. لو في مساعد: 1-2 فورسد ريبس"})],["DB LATERAL RAISE",2,"10-12","0",F({rest:150})],["REAR DELT FLY MACHINE",2,"10-12","0",F({rest:150})],["CABLE TRICEPS PUSHDOWN",2,"8-12","0",F({rest:150})],["CLOSE-GRIP BENCH PRESS",2,"6-10","0",F({rest:180})]],
  HIT_BK:[["NEUTRAL-GRIP PULLDOWN",2,"6-10","0",F({rest:180,note:"مجموعة إحماء + مجموعة للفشل التام"})],["SA ISO LAT ROW MACHINE",2,"6-10","0",F({rest:180})],["BENT-OVER BB ROW",2,"6-10","0",F({rest:180})],["45-DEGREE HIP EXTENSION",2,"10-12","0",F({rest:150})]],
  HIT_CB:[["INCLINE BB BENCH PRESS",2,"6-10","0",F({rest:180,note:"مجموعة إحماء + مجموعة للفشل التام"})],["MACHINE CHEST PRESS",2,"6-10","0",F({rest:180})],["CABLE FLY",2,"10-12","0",F({rest:150})],["EZ BAR CURL",2,"6-10","0",F({rest:150})],["HAMMER CURL",2,"8-12","0",F({rest:150})]],
  HIT_LG:[["LEG EXTENSION MACHINE",2,"12-15","0",F({rest:150,note:"تمهيد للركبة قبل الأساسي"})],["LEG PRESS",2,"8-12","0",F({rest:180})],["HACK SQUAT MACHINE",2,"8-12","0",F({rest:180})],["LYING LEG CURL",2,"8-12","0",F({rest:150})],["STIFF-LEG DEADLIFT",2,"8-10","0",F({rest:180})],["STANDING CALF RAISE",2,"10-12","0",F({rest:120})]],
  SPEC_UA:[["FLAT BB BENCH PRESS",3,"6-10","2"],["LAT PULLDOWN",3,"8-12","1-2"],["CABLE LATERAL RAISE",4,"12-20","1",F({rest:45,note:"⭐ أولوية: أول تمرين عزل والطاقة عالية"})],["EZ BAR CURL",3,"8-12","1"],["OVERHEAD CABLE TRICEPS EXTENSION",3,"10-15","1"],["REAR DELT FLY MACHINE",3,"15-20","1"],["HAMMER CURL",2,"10-15","1"]],
  SPEC_UB:[["SEATED DB SHOULDER PRESS",4,"8-12","1-2",F({note:"⭐ أولوية الأكتاف"})],["CHEST-SUPPORTED ROW",3,"8-12","1-2"],["INCLINE DB PRESS",3,"8-12","1-2"],["DB LATERAL RAISE",4,"15-20","1",F({rest:45,note:"آخر مجموعة دروب سِت"})],["PREACHER CURL",3,"10-12","1"],["CABLE TRICEPS PUSHDOWN",3,"12-15","1"],["INCLINE DB CURL",2,"12-15","1"]],
  MYO_A:[["LEG PRESS",4,"15 + 5+5+5","1",F({rest:20,note:"ميو-ريبس: مجموعة تنشيط 12-20 لحد RIR 1، بعدها 5 أنفاس ومجموعات صغيرة 3-5 عدات لحد ما تقل العدات. المجموعة = جولة"})],["MACHINE CHEST PRESS",4,"15 + 5+5+5","1",F({rest:20})],["LAT PULLDOWN",4,"15 + 5+5+5","1",F({rest:20})],["SEATED LEG CURL",3,"15 + 5+5","1",F({rest:20})],["CABLE LATERAL RAISE",3,"20 + 5+5","1",F({rest:20})]],
  MYO_B:[["HACK SQUAT MACHINE",4,"15 + 5+5+5","1",F({rest:20,note:"ميو-ريبس – نفس الطريقة"})],["INCLINE DB PRESS",4,"15 + 5+5+5","1",F({rest:20})],["SEATED CABLE ROW",4,"15 + 5+5+5","1",F({rest:20})],["HIP THRUST",3,"15 + 5+5","1",F({rest:20})],["CABLE CURL",3,"15 + 5+5","1",F({rest:20})],["CABLE TRICEPS PUSHDOWN",3,"15 + 5+5","1",F({rest:20})]],
  /* ---- glutes ---- */
  GL_A:[["HIP THRUST",4,"8-12","1-2",F({rest:120,note:"⭐ وقفة ثانية فوق مع عصر الأرداف، الدقن لتحت"})],["ROMANIAN DEADLIFT",3,"8-10","2"],["CABLE GLUTE KICKBACK",3,"12-15","1"],["HIP ABDUCTION MACHINE",3,"15-20","1",F({note:"اميل لقدام شوية لتركيز أكبر على الجلوتس"})],["LYING LEG CURL",3,"10-15","1"]],
  GL_B:[["BULGARIAN SPLIT SQUAT",3,"8-12","1-2",F({note:"⭐ ميل للأمام شوية والخطوة أطول = تركيز على الجلوتس"})],["LEG PRESS (HIGH FEET)",3,"10-15","1-2",F({note:"الرجل فوق في البلاتفورم وواسعة"})],["45-DEGREE HIP EXTENSION",3,"12-15","1",F({note:"ظهر مدوّر شوية والرجل لبرّه = جلوتس"})],["CABLE PULL-THROUGH",3,"12-15","1"],["HIP ABDUCTION MACHINE",3,"20-25","1"],["CABLE ROPE CRUNCH",3,"12-15","1"]],
  GL_UP:[["LAT PULLDOWN",3,"8-12","1-2"],["SEATED DB SHOULDER PRESS",3,"8-12","1-2"],["SEATED CABLE ROW",3,"10-12","1-2"],["CABLE LATERAL RAISE",3,"12-20","1"],["CABLE TRICEPS PUSHDOWN",2,"10-15","1"],["CABLE CURL",2,"10-15","1"]],
  GL_FB:[["HIP THRUST",3,"10-12","1-2"],["GOBLET SQUAT",3,"10-12","2"],["INCLINE DB PRESS",3,"8-12","1-2"],["CHEST-SUPPORTED ROW",3,"8-12","1-2"],["CABLE GLUTE KICKBACK",2,"15-20","1"],["FACE PULL",2,"15-20","1"]],
  /* ---- fat loss (keep the strength!) ---- */
  SUP_A:[["LEG PRESS",3,"10-15","2",F({rest:15,note:"A1 – سوبرسِت: على طول للتمرين اللي بعده"})],["LAT PULLDOWN",3,"10-12","2",F({rest:75,note:"A2 – الراحة بعد الزوج"})],["DB ROMANIAN DEADLIFT",3,"10-12","2",F({rest:15,note:"B1"})],["FLAT DB PRESS",3,"10-12","2",F({rest:75,note:"B2"})],["CABLE LATERAL RAISE",3,"15-20","1",F({rest:15,note:"C1"})],["CABLE ROPE CRUNCH",3,"12-15","1",F({rest:60,note:"C2"})],["BIKE INTERVALS",1,"10 دقائق","—",F({rest:0,note:"فينيشر: 30ث سريع / 30ث بطيء"})]],
  SUP_B:[["GOBLET SQUAT",3,"10-12","2",F({rest:15,note:"A1"})],["SEATED CABLE ROW",3,"10-12","2",F({rest:75,note:"A2"})],["WALKING LUNGE",3,"10/رجل","2",F({rest:15,note:"B1"})],["SEATED DB SHOULDER PRESS",3,"10-12","2",F({rest:75,note:"B2"})],["CABLE CURL",3,"12-15","1",F({rest:15,note:"C1"})],["CABLE TRICEPS PUSHDOWN",3,"12-15","1",F({rest:60,note:"C2"})],["INCLINE TREADMILL WALK",1,"15 دقيقة","—",F({rest:0,note:"ميل 8-12% · سرعة 5-5.5 كم/س"})]],
  SUP_C:[["HACK SQUAT MACHINE",3,"10-12","2",F({rest:15,note:"A1"})],["CHEST-SUPPORTED ROW",3,"10-12","2",F({rest:75,note:"A2"})],["HIP THRUST",3,"10-12","2",F({rest:15,note:"B1"})],["INCLINE DB PRESS",3,"10-12","2",F({rest:75,note:"B2"})],["FACE PULL",3,"15-20","1",F({rest:15,note:"C1"})],["HANGING KNEE RAISE",3,"10-15","1",F({rest:60,note:"C2"})]],
  CIR_A:[["GOBLET SQUAT",4,"40 ث","2",F({rest:20,note:"دايرة: التمارين الخمسة ورا بعض (40ث شغل/20ث راحة)، وبعدين 90ث راحة. المجموعة = جولة"})],["PUSH-UP",4,"40 ث","2",F({rest:20})],["DB ROW",4,"40 ث","2",F({rest:20})],["KETTLEBELL SWING",4,"40 ث","2",F({rest:20})],["MOUNTAIN CLIMBER",4,"40 ث","—",F({rest:90})]],
  CIR_B:[["DB REVERSE LUNGE",4,"40 ث","2",F({rest:20,note:"دايرة – نفس الطريقة"})],["DB SHOULDER PRESS",4,"40 ث","2",F({rest:20})],["TRX / INVERTED ROW",4,"40 ث","2",F({rest:20})],["DB ROMANIAN DEADLIFT",4,"40 ث","2",F({rest:20})],["PLANK",4,"40 ث","—",F({rest:90})]],
  STR_U:[["FLAT BB BENCH PRESS",3,"5-8","2",F({rest:150,note:"يوم قوة: الهدف تحافظ على العضل والقوة وانت في عجز سعرات"})],["BENT-OVER BB ROW",3,"6-8","2",F({rest:150})],["SEATED DB SHOULDER PRESS",3,"8-10","2"],["LAT PULLDOWN",3,"8-10","2"],["EZ BAR CURL",2,"10-12","1"]],
  STR_L:[["BACK SQUAT",3,"5-8","2",F({rest:150,note:"يوم قوة"})],["ROMANIAN DEADLIFT",3,"6-8","2",F({rest:150})],["LEG PRESS",2,"10-12","2"],["SEATED LEG CURL",3,"10-12","1"],["STANDING CALF RAISE",3,"10-15","1"]],
  /* ---- home ---- */
  HDB_A:[["DB GOBLET SQUAT",3,"10-15","2",F({tempo:"3-1-1-0"})],["DB FLOOR PRESS",3,"8-12","1-2"],["ONE-ARM DB ROW",3,"8-12","1-2"],["DB ROMANIAN DEADLIFT",3,"10-12","2"],["DB LATERAL RAISE",3,"12-20","1"],["DB CURL",2,"10-15","1"]],
  HDB_B:[["DB BULGARIAN SPLIT SQUAT",3,"8-12","1-2"],["DB SHOULDER PRESS",3,"8-12","1-2"],["DB PULLOVER",3,"10-12","1-2"],["SINGLE-LEG HIP THRUST",3,"10-15","1"],["DB OVERHEAD TRICEPS EXTENSION",3,"10-15","1"],["DEAD BUG",3,"8/ناحية","—"]],
  HDB_C:[["DB STEP-UP",3,"10/رجل","2"],["PUSH-UP (DEFICIT ON DBS)",3,"أقصى -2","2",F({note:"لو عملت 20+ حط رجلك على كرسي"})],["DB CHEST-SUPPORTED ROW (ON CHAIR)",3,"10-12","1-2"],["DB SUMO DEADLIFT",3,"10-12","2"],["DB HAMMER CURL",2,"10-15","1"],["SIDE PLANK",3,"30 ث/ناحية","—"]],
  BW_A:[["PUSH-UP (PROGRESSION)",4,"أقصى -2","2",F({tempo:"3-1-1-0",note:"سلم التطور: ركبة ← عادي ← رجل على كرسي ← آرتشر. لو عديت 15 بسهولة اطلع درجة"})],["INVERTED ROW (TABLE / BAR)",4,"8-15","2",F({note:"كل ما الجسم يبقى أفقي أكتر بتصعب"})],["BODYWEIGHT SPLIT SQUAT",3,"12-20/رجل","2",F({tempo:"3-1-1-0"})],["SINGLE-LEG GLUTE BRIDGE",3,"12-15/رجل","1"],["PLANK",3,"30-60 ث","—"]],
  BW_B:[["PIKE PUSH-UP",4,"6-12","2",F({note:"لأكتاف – لو سهل ارفع رجلك على كرسي"})],["DOOR TOWEL ROW",4,"10-15","2",F({note:"فوطة حوالين أوكرة الباب (اتأكد إنه مقفول)"})],["BULGARIAN SPLIT SQUAT (CHAIR)",3,"10-15/رجل","2"],["NORDIC CURL (ASSISTED)",3,"4-8","2",F({note:"رجلك تحت كنبة – انزل ببطء قد ما تقدر"})],["CHAIR DIP",3,"10-15","2"],["HOLLOW BODY HOLD",3,"20-40 ث","—"]],
  BW_C:[["CHIN-UP (IF BAR) OR TOWEL ROW",4,"أقصى -1","2"],["DECLINE PUSH-UP",3,"أقصى -2","2"],["JUMP SQUAT",3,"10","—",F({rest:90,note:"نزول ناعم على أطراف الصوابع"})],["SKATER LUNGE",3,"10/رجل","2"],["SUPERMAN HOLD",3,"20-30 ث","—"],["BURPEE FINISHER",1,"5 دقائق EMOM ×5","—",F({rest:0,note:"أول كل دقيقة 5 بيربي والباقي راحة"})]],
  /* ---- short on time ---- */
  MIN_A:[["BACK SQUAT",3,"6-10","2",F({rest:15,note:"A1 – سوبرسِت عشان الوقت"})],["LAT PULLDOWN",3,"8-12","1-2",F({rest:90,note:"A2"})],["FLAT DB PRESS",3,"8-12","1-2",F({rest:15,note:"B1"})],["ROMANIAN DEADLIFT",3,"8-10","2",F({rest:90,note:"B2"})],["CABLE LATERAL RAISE",2,"12-20","1",F({rest:45})]],
  MIN_B:[["LEG PRESS",3,"10-15","1-2",F({rest:15,note:"A1"})],["CHEST-SUPPORTED ROW",3,"8-12","1-2",F({rest:90,note:"A2"})],["INCLINE DB PRESS",3,"8-12","1-2",F({rest:15,note:"B1"})],["LYING LEG CURL",3,"10-15","1",F({rest:90,note:"B2"})],["CABLE CURL",2,"10-15","1",F({rest:15,note:"C1"})],["CABLE TRICEPS PUSHDOWN",2,"10-15","1",F({rest:45,note:"C2"})]],
  EXP_U:[["INCLINE DB PRESS",3,"8-12","1-2",F({rest:15,note:"A1 – الجلسة كلها ≈30 دقيقة"})],["CHEST-SUPPORTED ROW",3,"8-12","1-2",F({rest:75,note:"A2"})],["SEATED DB SHOULDER PRESS",3,"8-12","1-2",F({rest:15,note:"B1"})],["LAT PULLDOWN",3,"8-12","1-2",F({rest:75,note:"B2"})]],
  EXP_L:[["HACK SQUAT MACHINE",3,"8-12","1-2",F({rest:15,note:"A1 – ≈30 دقيقة"})],["LYING LEG CURL",3,"10-15","1",F({rest:75,note:"A2"})],["HIP THRUST",3,"8-12","1-2",F({rest:15,note:"B1"})],["STANDING CALF RAISE",3,"10-15","1",F({rest:60,note:"B2"})]],
  EXP_U2:[["MACHINE CHEST PRESS",3,"8-12","1-2",F({rest:15,note:"A1"})],["SEATED CABLE ROW",3,"8-12","1-2",F({rest:75,note:"A2"})],["CABLE LATERAL RAISE",3,"12-20","1",F({rest:15,note:"B1"})],["EZ BAR CURL",2,"8-12","1",F({rest:15,note:"B2"})],["CABLE TRICEPS PUSHDOWN",2,"10-15","1",F({rest:60,note:"B3"})]],
  EXP_L2:[["LEG PRESS",3,"10-15","1-2",F({rest:15,note:"A1"})],["ROMANIAN DEADLIFT",3,"8-10","2",F({rest:90,note:"A2"})],["LEG EXTENSION MACHINE",2,"12-15","1",F({rest:15,note:"B1"})],["CABLE ROPE CRUNCH",3,"12-15","1",F({rest:60,note:"B2"})]],
  /* ---- Ramadan ---- */
  RAM_U:[["INCLINE DB PRESS",3,"8-12","2-3",F({rir:"2-3",note:"رمضان: الهدف الحفاظ على العضل – ماتوصلش للفشل"})],["LAT PULLDOWN",3,"8-12","2-3",F({rir:"2-3"})],["SEATED DB SHOULDER PRESS",2,"10-12","2-3",F({rir:"2-3"})],["SEATED CABLE ROW",2,"10-12","2-3",F({rir:"2-3"})],["CABLE CURL",2,"12-15","2",F({rir:"2"})]],
  RAM_L:[["LEG PRESS",3,"10-12","2-3",F({rir:"2-3",note:"رمضان – اشرب مية بين المجموعات"})],["ROMANIAN DEADLIFT",3,"8-10","2-3",F({rir:"2-3"})],["SEATED LEG CURL",2,"12-15","2",F({rir:"2"})],["STANDING CALF RAISE",2,"12-15","2",F({rir:"2"})]],
  RAM_U2:[["MACHINE CHEST PRESS",3,"8-12","2-3",F({rir:"2-3"})],["CHEST-SUPPORTED ROW",3,"8-12","2-3",F({rir:"2-3"})],["CABLE LATERAL RAISE",2,"12-20","2",F({rir:"2"})],["CABLE TRICEPS PUSHDOWN",2,"12-15","2",F({rir:"2"})]],
  RAM_L2:[["HACK SQUAT MACHINE",3,"8-12","2-3",F({rir:"2-3"})],["HIP THRUST",3,"10-12","2-3",F({rir:"2-3"})],["LEG EXTENSION MACHINE",2,"12-15","2",F({rir:"2"})],["CABLE ROPE CRUNCH",2,"12-15","2",F({rir:"2"})]],
  /* ---- athletic ---- */
  ATH_A:[["BOX JUMP",4,"3","—",F({rest:90,note:"انفجار لفوق ونزول هادي على الصندوق – مش إرهاق"})],["TRAP BAR DEADLIFT",4,"4-6","2",F({rest:180})],["DB BULGARIAN SPLIT SQUAT",3,"6-8/رجل","2"],["NORDIC CURL (ASSISTED)",3,"4-6","2"],["FARMER'S WALK",3,"30 م","—",F({rest:90})],["PALLOF PRESS",3,"10/ناحية","—"]],
  ATH_B:[["MED BALL CHEST PASS",4,"5","—",F({rest:60,note:"أقصى سرعة في كل رمية"})],["PUSH PRESS",4,"4-6","2",F({rest:150})],["PULL-UP (OR ASSISTED)",4,"6-8","2",F({rest:120})],["DB BENCH PRESS",3,"8-10","2"],["FACE PULL",3,"15","1"],["SIDE PLANK",3,"30 ث/ناحية","—"]],
  ATH_C:[["KETTLEBELL SWING",4,"10-15","2",F({rest:60,note:"القوة من الحوض مش من الكتف"})],["FRONT SQUAT",3,"5-8","2",F({rest:150})],["SA DB ROW",3,"8-12","1-2"],["LANDMINE PRESS",3,"8-10/ذراع","2"],["LATERAL LUNGE",3,"8/ناحية","2"],["BIKE SPRINT",6,"15 ث","—",F({rest:45,note:"أقصى جهد 15ث / راحة 45ث"})]],
  /* ---- special ---- */
  SAFE_A:[["MCGILL CURL-UP",3,"10 ث ×5","—",F({rest:30,note:"الثلاثي الذهبي لماك جيل – إحماء أساسي قبل أي تمرين"})],["SIDE PLANK",3,"10 ث ×5/ناحية","—",F({rest:30})],["BIRD DOG",3,"10 ث ×5/ناحية","—",F({rest:30})],["LEG PRESS",3,"10-15","2",F({note:"ماتنزلش لدرجة إن الحوض يتلف (Butt wink)"})],["MACHINE CHEST PRESS",3,"8-12","2"],["CHEST-SUPPORTED ROW",3,"8-12","2",F({note:"الصدر على المسند = صفر حمل على أسفل الضهر"})],["HIP THRUST",3,"10-12","2"]],
  SAFE_B:[["MCGILL CURL-UP",3,"10 ث ×5","—",F({rest:30,note:"الثلاثي الذهبي"})],["SIDE PLANK",3,"10 ث ×5/ناحية","—",F({rest:30})],["BIRD DOG",3,"10 ث ×5/ناحية","—",F({rest:30})],["DB SPLIT SQUAT",3,"8-12/رجل","2"],["LAT PULLDOWN",3,"8-12","2"],["MACHINE SHOULDER PRESS",3,"8-12","2"],["SEATED LEG CURL",3,"10-15","1"]],
  FND_A:[["LEG PRESS",3,"10-12","3",F({tempo:"3-1-1-0",rir:"3",note:"تأسيس: الهدف التكنيك والعادة مش الأوزان. خليك بعيد عن الفشل"})],["MACHINE CHEST PRESS",3,"10-12","3",F({tempo:"3-1-1-0",rir:"3"})],["LAT PULLDOWN",3,"10-12","3",F({tempo:"3-1-1-0",rir:"3"})],["SEATED LEG CURL",2,"12-15","3",F({rir:"3"})],["PLANK",3,"20-40 ث","—"]],
  FND_B:[["GOBLET SQUAT",3,"10-12","3",F({tempo:"3-1-1-0",rir:"3",note:"اتعلم السكوات بالدمبل قبل البار"})],["MACHINE SHOULDER PRESS",3,"10-12","3",F({rir:"3"})],["SEATED CABLE ROW",3,"10-12","3",F({tempo:"2-1-1-1",rir:"3"})],["45-DEGREE HIP EXTENSION",2,"12-15","3",F({rir:"3",note:"تعليم مفصلة الحوض (Hip hinge) قبل الديدلفت"})],["DEAD BUG",3,"8/ناحية","—"]],
});

/* categories + coach notes for every system */
const CATS={ hyp:"💪 تضخيم", str:"🏋 قوة", pb:"⚡ باوربيلدنج (قوة + تضخيم)", fat:"🔥 حرق دهون", glute:"🍑 جلوتس / سيدات", home:"🏠 البيت بدون جيم", time:"⏱ وقت قليل", ath:"🤸 رياضي / لياقة", special:"🌙 حالات خاصة" };
const LEVEL_RANK={"مبتدئ":0,"متوسط":1,"متقدم":2};
SYSTEMS.push(
  {key:"lp3", days:3, cat:"str", min:"مبتدئ", name:"قوة خطية للمبتدئين (A/B/A)", desc:"3×5 على الأساسيات وزيادة وزن كل جلسة. أسرع طريقة يبني بيها المبتدئ قوة في أول 3-6 شهور.", plan:[D("Workout A","LP_A"),D("Workout B","LP_B"),D("Workout A","LP_A")]},
  {key:"w531", days:4, cat:"str", min:"متوسط", name:"5/3/1 Boring But Big", desc:"موجات 4 أسابيع على السكوات والبنش والديدلفت والأوفرهيد + 5×10 حجم. ممتاز لما التطور الخطي يقف.", plan:[D("Squat Day","W531_SQ"),D("Bench Day","W531_BP"),D("Deadlift Day","W531_DL"),D("Press Day","W531_OHP")]},
  {key:"phul", days:4, cat:"pb", min:"متوسط", name:"PHUL (باور + تضخيم)", desc:"يومين قوة (3-5 عدات) ويومين تضخيم. لعميل عايز أرقام وشكل في نفس الوقت.", plan:[D("Upper Power","PHUL_UP"),D("Lower Power","PHUL_LP"),D("Upper Hypertrophy","PHUL_UH"),D("Lower Hypertrophy","PHUL_LH")]},
  {key:"pb5", days:5, cat:"pb", min:"متوسط", name:"باوربيلدنج 5 أيام (PHUL + أكتاف وذراعين)", desc:"PHUL كامل + يوم خامس للأكتاف والذراعين بتقنيات كثافة.", plan:[D("Upper Power","PHUL_UP"),D("Lower Power","PHUL_LP"),D("Upper Hypertrophy","PHUL_UH"),D("Lower Hypertrophy","PHUL_LH"),D("Arms & Delts","PB_AD")]},
  {key:"gvt", days:3, cat:"hyp", min:"متقدم", name:"الحجم الألماني GVT ‏(10×10)", desc:"صدمة حجم لمدة 4-6 أسابيع بس، وبعدها ارجع لنظام عادي. مش للمبتدئ. سعرات فائض ونوم كويس شرط.", plan:[D("Chest & Back","GVT_CB"),D("Legs & Abs","GVT_LG"),D("Arms & Shoulders","GVT_AS")]},
  {key:"hit4", days:4, cat:"hyp", min:"متقدم", name:"HIT – مجموعة واحدة للفشل (دوريان ييتس)", desc:"حجم قليل وشدة قصوى: مجموعة إحماء + مجموعة واحدة للفشل. للمتقدم اللي وقته قليل أو جسمه بيستجيب للشدة.", plan:[D("Shoulders & Triceps","HIT_SH"),D("Back","HIT_BK"),D("Chest & Biceps","HIT_CB"),D("Legs","HIT_LG")]},
  {key:"spec4", days:4, cat:"hyp", min:"متوسط", name:"تخصص نقاط الضعف: أكتاف + ذراعين", desc:"أبر/لوور مع أولوية للأكتاف والذراعين (حجم أعلى وتمارينهم بدري في الجلسة). 6-8 أسابيع وبعدين ارجع للتوازن.", plan:[D("Upper A ⭐","SPEC_UA"),D("Lower A","LOWER_A"),D("Upper B ⭐","SPEC_UB"),D("Lower B","LOWER_B")]},
  {key:"myo3", days:3, cat:"time", min:"متوسط", name:"ميو-ريبس (حجم عالي في وقت قليل)", desc:"كل تمرين = مجموعة تنشيط + مجموعات صغيرة براحة 5 أنفاس. نفس التحفيز في نص الوقت تقريباً.", plan:[D("Full Body A","MYO_A"),D("Full Body B","MYO_B"),D("Full Body A","MYO_A")]},
  {key:"gl3", days:3, cat:"glute", min:"مبتدئ", name:"جلوتس فوكس – 3 أيام", desc:"يومين أرداف وخلفية + يوم أبر. ملحوظة للعميلة: مفيش حاجة اسمها \"توننج\" – بنبني العضلة وبعدين الدهون بتنزل بالدايت.", plan:[D("Glutes & Hams","GL_A"),D("Upper","GL_UP"),D("Glutes & Quads","GL_B")]},
  {key:"gl4", days:4, cat:"glute", min:"مبتدئ", name:"جلوتس فوكس – 4 أيام", desc:"يومين أرداف + يوم أبر + يوم فول بادي. أنسب توزيع لعميلة هدفها الأرداف مع جسم متناسق.", plan:[D("Glutes & Hams","GL_A"),D("Upper","GL_UP"),D("Glutes & Quads","GL_B"),D("Full Body","GL_FB")]},
  {key:"sup3", days:3, cat:"fat", min:"مبتدئ", name:"سوبرسِتس حرق – 3 أيام", desc:"تمارين متضادة مع بعض وراحة قصيرة + فينيشر كارديو. الحرق الحقيقي من الدايت – التمرين وظيفته يحافظ على العضل.", plan:[D("Full Body A","SUP_A"),D("Full Body B","SUP_B"),D("Full Body C","SUP_C")]},
  {key:"cir4", days:4, cat:"fat", min:"متوسط", name:"سيركت + قوة – 4 أيام", desc:"يومين دواير ميتابوليك + يومين قوة تقيلة. أذكى من الكارديو بس: بيحرق وبيحافظ على القوة في العجز.", plan:[D("Circuit A","CIR_A"),D("Upper Strength","STR_U"),D("Circuit B","CIR_B"),D("Lower Strength","STR_L")]},
  {key:"hdb3", days:3, cat:"home", min:"مبتدئ", name:"البيت – دمبلز بس", desc:"زوج دمبل قابل للتعديل + كرسي. لعميل مش هيروح جيم أو مسافر.", plan:[D("Home A","HDB_A"),D("Home B","HDB_B"),D("Home C","HDB_C")]},
  {key:"bw3", days:3, cat:"home", min:"مبتدئ", name:"وزن الجسم (بدون أي أدوات)", desc:"تطور بالصعوبة مش بالوزن: كل تمرين ليه سلم مستويات. ينفع في البيت أو الفندق.", plan:[D("Bodyweight A","BW_A"),D("Bodyweight B","BW_B"),D("Bodyweight C","BW_C")]},
  {key:"min2", days:2, cat:"time", min:"مبتدئ", name:"مينيماليست – يومين × 45 دقيقة", desc:"أقل جرعة فعالة: سوبرسِتس للأساسيات. للعميل المشغول جداً – أحسن من صفر بكتير.", plan:[D("Full Body A","MIN_A"),D("Full Body B","MIN_B")]},
  {key:"exp4", days:4, cat:"time", min:"مبتدئ", name:"إكسبريس 30 دقيقة – 4 أيام", desc:"4 تمارين في سوبرسِتس كل يوم. للي بيتمرن قبل/بعد الشغل.", plan:[D("Upper A","EXP_U"),D("Lower A","EXP_L"),D("Upper B","EXP_U2"),D("Lower B","EXP_L2")]},
  {key:"ram4", days:4, cat:"special", min:"مبتدئ", name:"🌙 رمضان – 4 أيام", desc:"حجم أقل وRIR 2-3. أحسن وقت: بعد الفطار بساعة ونص أو قبل السحور. ماتتمرنش تقيل وانت صايم، واشرب 2.5-3 لتر بين الفطار والسحور.", plan:[D("Upper A","RAM_U"),D("Lower A","RAM_L"),D("Upper B","RAM_U2"),D("Lower B","RAM_L2")]},
  {key:"safe3", days:3, cat:"special", min:"مبتدئ", name:"ضهر آمن (لآلام أسفل الضهر)", desc:"بدون حمل على العمود الفقري + ثلاثي ماك جيل كإحماء. مش علاج: لو في تنميل أو ألم نازل للرجل لازم دكتور الأول.", plan:[D("Safe A","SAFE_A"),D("Safe B","SAFE_B"),D("Safe A","SAFE_A")]},
  {key:"fnd3", days:3, cat:"special", min:"مبتدئ", name:"تأسيس التكنيك (أول 4-6 أسابيع)", desc:"أجهزة وتمارين سهلة التعلم، تمبو بطيء وRIR 3. أحسن بداية لعميل عمره ما تمرن – بعدها انقله لفول بادي أو أبر/لوور.", plan:[D("Foundations A","FND_A"),D("Foundations B","FND_B"),D("Foundations A","FND_A")]},
  {key:"ath3", days:3, cat:"ath", min:"متوسط", name:"رياضي: قوة + انفجار", desc:"قفز ورمي وكاريز مع قوة أساسية. للاعب كورة أو أي رياضة أو لعميل عايز لياقة مش شكل بس.", plan:[D("Lower Power","ATH_A"),D("Upper Power","ATH_B"),D("Athletic Full","ATH_C")]},
);
/* default meta for the original library */
SYSTEMS.forEach(s=>{ if(!s.cat) s.cat = s.key==="phat"?"pb":"hyp"; if(!s.min) s.min = ["phat","bro5","ppl6","arn6","ul6"].includes(s.key)?"متوسط":"مبتدئ"; });
Object.assign(SYSTEMS.find(s=>s.key==="phat"),{desc:"باور + تضخيم في نفس الأسبوع (لايل نورتون). محتاج استشفاء كويس."});
Object.assign(SYSTEMS.find(s=>s.key==="bro5"),{desc:"عضلة كل يوم. تردد مرة واحدة للعضلة – للمتوسط اللي بيحب التركيز، مش الأفضل للمبتدئ."});
Object.assign(SYSTEMS.find(s=>s.key==="fbeod"),{desc:"أفضل نقطة بداية لمعظم العملاء: كل عضلة 3 مرات في الأسبوع بحجم معقول."});
Object.assign(SYSTEMS.find(s=>s.key==="ul4"),{desc:"الأكثر توازناً لـ 4 أيام: كل عضلة مرتين في الأسبوع."});
Object.assign(SYSTEMS.find(s=>s.key==="ppl6"),{desc:"تردد مرتين وحجم عالي. للمتوسط/المتقدم اللي يقدر يلتزم 6 أيام ونومه كويس."});

/* ---------- client level → program adjustments ---------- */
/* Coaching defaults; every value stays editable per client after applying. */
const LEVELS = {
  "مبتدئ": { icon:"🌱", desc:"مجموعات أقل · RIR 2-3 · تمبو بطيء للتكنيك · راحة أطول · 5 تمارين بحد أقصى",
    maxEx:5, setDelta:-1, minSets:2,
    rir:{c:"2-3", i:"2"}, tempo:{c:"3-1-1-0", i:"3-0-1-1"}, rest:{c:150, i:90}, lastToFailure:false },
  "متوسط": { icon:"💪", desc:"الحجم القياسي · RIR 1-2 · تمبو متحكم · راحة متوسطة",
    maxEx:8, setDelta:0, minSets:2,
    rir:{c:"1-2", i:"1"}, tempo:{c:"2-0-1-0", i:"2-1-1-0"}, rest:{c:120, i:75}, lastToFailure:false },
  "متقدم": { icon:"🔥", desc:"مجموعة إضافية للتمارين الأساسية · RIR 0-1 · نزول بطيء · آخر مجموعة عزل للفشل",
    maxEx:8, setDelta:0, compoundExtra:1, minSets:2,
    rir:{c:"1", i:"0-1"}, tempo:{c:"3-0-1-0", i:"3-1-1-0"}, rest:{c:180, i:90}, lastToFailure:true },
};
const COMPOUND_RE=/SQUAT|PRESS|ROW|DEADLIFT|PULLDOWN|PULL-UP|CHIN-UP|PUSH-UP|DIP|THRUST|SPLIT|LUNGE|HIP EXTENSION|STEP-UP|SWING|FARMER|PULL-THROUGH/i;
const isCompound=n=>COMPOUND_RE.test(n) && !/FLY|RAISE|CURL|EXTENSION MACHINE|PUSHDOWN|CRUNCH/i.test(n);
/* exercise tuple: [name, sets, reps, rir, rest, tempo, notes, video] */
function adaptPlan(plan, level){
  const L=LEVELS[level]||LEVELS["متوسط"];
  return plan.map(day=>({label:day.label, ex:day.ex.slice(0,L.maxEx).map(e=>{
    const c=isCompound(e[0]), o=(e[4]&&typeof e[4]==="object")?e[4]:{};
    let sets=e[1]||3;
    if(!o.fixed){ sets+=L.setDelta+(c&&L.compoundExtra?L.compoundExtra:0); sets=Math.max(L.minSets,Math.min(sets,6)); }
    const note=[o.note||(typeof e[6]==="string"?e[6]:null), (!o.fixed&&!c&&L.lastToFailure)?"آخر مجموعة للفشل 🔥":null].filter(Boolean).join(" · ")||null;
    const rir=o.rir || (o.fixed&&e[3]?e[3]:(c?L.rir.c:L.rir.i));
    const rest=o.rest!==undefined?o.rest:(c?L.rest.c:L.rest.i);
    return [e[0], sets, e[2]||(c?"6-10":"10-15"), rir, rest||null, o.tempo||(c?L.tempo.c:L.tempo.i), note, e[7]||null];
  })}));
}
/* where training days fall in the 7-day cycle (rest days spread between them) */
const DEFAULT_SLOTS={1:[1],2:[1,4],3:[1,3,5],4:[1,2,4,5],5:[1,2,3,5,6],6:[1,2,3,4,5,6],7:[1,2,3,4,5,6,7]};
function planRows(clientId, plan){
  const rows=[], slots=DEFAULT_SLOTS[plan.length]||plan.map((_,i)=>i+1);
  plan.forEach((day,i)=>day.ex.forEach((e,j)=>rows.push({client_id:clientId,day_no:slots[i],position:j,day_label:day.label,name:e[0],sets:e[1]||3,target_reps:e[2]||null,target_rir:e[3]||null,rest_sec:e[4]||null,tempo:e[5]||null,notes:e[6]||null,video_url:e[7]||null})));
  return rows;
}
/* coach-saved programs are applied as saved (no level adjustment) */
function resolvePlan(sys, level){ return sys.custom ? sys.plan : adaptPlan(sys.plan, level); }
async function applyProgram(client, sys, level){
  const plan=resolvePlan(sys, level);
  const { error:de } = await sb.from("program_exercises").delete().eq("client_id",client.id);
  if(de){ toast(de.message); return false; }
  const { error } = await sb.from("program_exercises").insert(planRows(client.id, plan));
  if(error){ toast(error.message); return false; }
  await sb.from("profiles").update({training_days:plan.length, split_key:sys.key, split_name:sys.name, level, program_started_at:new Date().toISOString(), deload_weeks:(typeof DELOAD_DEFAULT!=="undefined"?DELOAD_DEFAULT[level]:null)||[]}).eq("id",client.id);
  return true;
}
async function loadCoachTemplates(){
  const { data } = await sb.from("program_templates").select("*").order("created_at",{ascending:false});
  S.templates=(data||[]).map(t=>({key:"tpl:"+t.id, id:t.id, days:t.days, name:t.name, plan:t.plan, custom:true}));
}
function findSystem(key){ return SYSTEMS.find(s=>s.key===key) || (key==="mofit"?MOFIT_SYS:null) || (S.templates||[]).find(t=>t.key===key); }
function systemOptions(days, selected, cat){
  const ok=s=>s.days===days&&(!cat||s.cat===cat);
  const list=SYSTEMS.filter(ok), rec=SYSTEMS.find(s=>s.days===days&&s.rec);
  const coach=cat?[]:[...(S.templates||[]).filter(t=>t.days===days), ...(days===5?[MOFIT_SYS]:[])];
  if(!list.length&&!coach.length){ const av=[...new Set(SYSTEMS.filter(s=>s.cat===cat).map(s=>s.days))].sort(); return `<option value="">مفيش نظام بالهدف ده لـ ${days} أيام – متاح لـ: ${av.join("، ")} أيام</option>`; }
  const groups=Object.keys(CATS).map(c=>[c,list.filter(s=>s.cat===c)]).filter(([,l])=>l.length);
  return `${!cat&&rec?`<option value="${rec.key}">⭐ الموصى به (${esc(rec.name)})</option>`:""}
    ${coach.length?`<optgroup label="✍ برنامج الكوتش">${coach.map(t=>`<option value="${t.key}" ${selected===t.key?"selected":""}>✍ ${esc(t.name)}</option>`).join("")}</optgroup>`:""}
    ${groups.map(([c,l])=>`<optgroup label="${CATS[c]}">${l.map(s=>`<option value="${s.key}" ${selected===s.key?"selected":""}>${esc(s.name)}</option>`).join("")}</optgroup>`).join("")}`;
}
/* ---------- expert checks: weekly volume per muscle, session time, fit ---------- */
const MUSCLES=[  /* order matters: first match wins */
  ["أكتاف",/SHOULDER PRESS|OVERHEAD PRESS|PUSH PRESS|LANDMINE|LATERAL RAISE|REAR DELT|FACE PULL|PIKE|UPRIGHT/i],
  ["خلفية/أرداف",/DEADLIFT|HIP HINGE|LEG CURL|NORDIC|HIP THRUST|GLUTE|HIP EXTENSION|PULL-THROUGH|SWING|ABDUCTION|BRIDGE|SUPERMAN/i],
  ["تراي",/TRICEPS|PUSHDOWN|SKULL|CLOSE-GRIP|CHAIR DIP|KICKBACK/i],
  ["باي",/CURL(?!-UP)/i],
  ["صدر",/BENCH|CHEST PRESS|DB PRESS|FLOOR PRESS|FLY|PEC|DIPS \(CHEST|WEIGHTED DIP|PUSH-UP|CHEST PASS/i],
  ["ضهر",/ROW|PULLDOWN|PULL-UP|CHIN-UP|PULLOVER|STRAIGHT-ARM|SHRUG/i],
  ["سمانة",/CALF/i],
  ["أمامية",/SQUAT|SIT TO STAND|LEG PRESS|LEG EXTENSION|LUNGE|SPLIT|STEP-UP|JUMP/i],
  ["بطن",/90-90 BREATHING|CAT-CAMEL|PELVIC TILT|CRUNCH|RAISE|PLANK|DEAD BUG|BIRD DOG|PALLOF|HOLLOW|CURL-UP|ROLLOUT|CLIMBER/i],
];
const muscleOf=n=>(MUSCLES.find(([,re])=>re.test(n))||["أخرى"])[0];
function planStats(plan){
  const vol={}; let mins=[];
  plan.forEach(d=>{ let sec=0; d.ex.forEach(e=>{ const m=muscleOf(e[0]); vol[m]=(vol[m]||0)+(+e[1]||0); sec+=(+e[1]||0)*(45+(+e[4]||75)); }); mins.push(Math.round((sec+600)/60)); });
  return {vol, mins};
}
function systemChecks(sys, level, plan, cid){
  const W=[], st=planStats(plan), main=["صدر","ضهر","أكتاف","أمامية","خلفية/أرداف"];
  if(sys && !sys.custom && LEVEL_RANK[level]<LEVEL_RANK[sys.min||"مبتدئ"]) W.push(`⚠ النظام ده متصمم لمستوى <b>${esc(sys.min)}</b> – للمستوى ده هيبقى صعب على الاستشفاء والتكنيك.`);
  const h=cid&&S.health?.[cid];
  if(h?.answers?.joint) W.push(`🩺 العميل قال إن عنده إصابة/مشكلة مفاصل${h.details?": "+esc(h.details):""} – راجع التمارين أو استخدم "ضهر آمن".`);
  if(h?.flagged&&!h.cleared_at) W.push(`⚕ العميل محتاج تصريح طبي قبل التمرين التقيل.`);
  const maxM=Math.max(...st.mins); if(maxM>95) W.push(`⏱ أطول جلسة ≈ ${maxM} دقيقة – أكتر من 90 دقيقة بتقلل الالتزام. فكّر في سوبرسِتس أو تقليل تمرين.`);
  if(sys&&!["str","special","time","home","fat","ath"].includes(sys.cat)) main.forEach(m=>{ const v=st.vol[m]||0; if(v>0&&v<8) W.push(`📉 ${m}: ${v} مجموعات/أسبوع – أقل من الحد الأدنى للتضخيم (~10).`); if(v>24) W.push(`📈 ${m}: ${v} مجموعة/أسبوع – عالي جداً، خلي بالك من الاستشفاء.`); });
  const chips=Object.entries(st.vol).sort((a,b)=>b[1]-a[1]).map(([m,v])=>{ const cls=!main.includes(m)?"":v<8?"warn":v>24?"bad":"ok"; return `<span class="vchip ${cls}">${m} <b>${v}</b></span>`; }).join("");
  return `<div class="pv-meta">${sys?.desc?`<p class="pv-desc">💡 ${esc(sys.desc)}</p>`:""}
    <div class="pv-row"><span class="pill navy">⏱ الجلسة ≈ ${Math.min(...st.mins)===maxM?maxM:Math.min(...st.mins)+"–"+maxM} دقيقة</span><span class="pill">${Object.values(st.vol).reduce((a,b)=>a+b,0)} مجموعة/أسبوع</span>${sys?.min?`<span class="pill">من مستوى ${esc(sys.min)}</span>`:""}</div>
    <div class="muted" style="font-size:.72rem;margin:8px 0 4px;font-weight:700">مجموعات أسبوعية لكل عضلة (المدى المثالي للتضخيم 10-20)</div><div class="vchips">${chips}</div>
    ${W.length?`<div class="pv-warn">${W.map(w=>`<div>${w}</div>`).join("")}</div>`:`<div class="pv-ok">✅ البرنامج متوازن للمستوى ده</div>`}</div>`;
}
function systemPreview(sys, level, cid){
  if(!sys) return "";
  const plan=resolvePlan(sys, level);
  return systemChecks(sys, level, plan, cid)+plan.map((d,i)=>`<div class="pv-day"><div class="pv-h"><span class="pill navy">يوم ${i+1}</span><b>${esc(d.label)}</b><small>${d.ex.length} تمارين</small></div>
    ${d.ex.map(e=>`<div class="pv-ex"><span>${esc(e[0])}</span><em>${e[1]}×${esc(e[2]||"—")} · RIR ${esc(e[3]||"—")}${e[5]?" · "+esc(e[5]):""}${e[4]?" · "+e[4]+"ث":""}</em>${e[6]?`<small class="pv-note">${esc(e[6])}</small>`:""}</div>`).join("")}</div>`).join("");
}
function systemFields(days, level){
  return `<div class="grid2">
    <label class="f">📅 أيام التمرين<select data-sys-days>${[2,3,4,5,6].map(d=>`<option ${d===days?"selected":""}>${d}</option>`).join("")}</select></label>
    <label class="f">🎚 المستوى<select data-sys-level>${Object.keys(LEVELS).map(l=>`<option value="${l}" ${l===level?"selected":""}>${LEVELS[l].icon} ${l}</option>`).join("")}</select></label></div>
    <div class="grid2"><label class="f">🎯 الهدف<select data-sys-cat><option value="">كل الأهداف</option>${Object.entries(CATS).map(([k,v])=>`<option value="${k}">${v}</option>`).join("")}</select></label>
    <label class="f">🧭 نظام التمرين<select data-sys></select></label></div>
    <p class="hint" data-sys-ldesc></p><div data-sys-pv class="pv"></div>`;
}
function wireSystemPicker(root, currentKey, cid){
  const dSel=root.querySelector("[data-sys-days]"), lSel=root.querySelector("[data-sys-level]"), cSel=root.querySelector("[data-sys-cat]"), sSel=root.querySelector("[data-sys]"), pv=root.querySelector("[data-sys-pv]"), ld=root.querySelector("[data-sys-ldesc]");
  const cur=findSystem(currentKey); if(cur?.cat&&cSel&&!cur.custom) cSel.value="";
  const draw=()=>{ const sys=findSystem(sSel.value); ld.textContent=sys?.custom?"برنامج الكوتش بيتطبق زي ما اتحفظ (المستوى مش بيغيّره).":LEVELS[lSel.value].desc; pv.innerHTML=systemPreview(sys, lSel.value, cid); };
  const refresh=keep=>{ sSel.innerHTML=systemOptions(+dSel.value, keep, cSel?.value||""); draw(); };
  dSel.onchange=()=>refresh(null); sSel.onchange=draw; lSel.onchange=draw; if(cSel) cSel.onchange=()=>refresh(null);
  refresh(currentKey);
  return ()=>({ sys:findSystem(sSel.value), level:lSel.value });
}


/* ---- media.js ---- */
;/* Mofit media lifecycle (ml-*). Shared upload compression, storage purge, and coach media delete.
   Goal: coach delete = file wiped from storage + every reference (client sheet too), so the
   free 1GB storage never fills up. Starred transformation-archive photos keep their own copy
   (copy-on-star, archive bucket), so originals are always purgeable. */
(function(){
  const css=`
  .ml-cell{position:relative}
  .ml-del{position:absolute;top:4px;inset-inline-end:4px;z-index:2;width:26px;height:26px;border-radius:50%;border:0;background:rgba(15,23,42,.72);color:#FCA5A5;font-size:13px;line-height:1;cursor:pointer;display:grid;place-items:center;padding:0}
  .ml-del.ml-arm{background:#DC2626;color:#fff;width:auto;height:26px;padding:0 10px;border-radius:99px;font-size:11px;font-weight:700}
  .msg.media{position:relative}
  .ml-mdel{position:absolute;top:-7px;inset-inline-start:-7px;z-index:2;width:22px;height:22px;border-radius:50%;border:0;background:#0F172A;color:#FCA5A5;font-size:11px;line-height:1;cursor:pointer;display:grid;place-items:center;padding:0;box-shadow:0 1px 4px rgba(0,0,0,.4)}
  .ml-mdel.ml-arm{background:#DC2626;color:#fff;width:auto;padding:0 8px;border-radius:99px;font-weight:700}
  .ml-st .ml-bar{height:8px;border-radius:99px;background:rgba(148,163,184,.25);overflow:hidden;margin:10px 0 8px}
  .ml-st .ml-bar i{display:block;height:100%;border-radius:99px;background:#F97316}
  .ml-st .ml-bar.mid i{background:#EA580C}.ml-st .ml-bar.bad i{background:#DC2626}
  .ml-st .ml-big{font-weight:800;font-size:1.05rem}
  .ml-st .ml-rows{display:flex;flex-direction:column;gap:4px;font-size:.8rem;opacity:.8}
  .ml-st .ml-rows b{font-weight:700}
  @media(prefers-reduced-motion:reduce){.ml-del,.ml-mdel{transition:none}}`;
  const s=document.createElement("style"); s.textContent=css; document.head.appendChild(s);
})();

/* Compress a photo for upload: honor the phone's EXIF rotation, downscale to <=max px on the
   long edge, then step JPEG quality down from 0.82 until the blob is <=targetKB (floor 0.5).
   JPEG on purpose: Safari still cannot encode WebP from canvas, and clients are on iPhone. */
function mlCompressImage(file,max=1600,targetKB=450){
  const draw=(src,w0,h0)=>new Promise((res,rej)=>{
    const k=Math.min(1,max/(Math.max(w0,h0)||1));
    const c=document.createElement("canvas"); c.width=Math.max(1,Math.round(w0*k)); c.height=Math.max(1,Math.round(h0*k));
    c.getContext("2d").drawImage(src,0,0,c.width,c.height);
    let q=0.82; const step=()=>c.toBlob(b=>{ if(!b) return rej(new Error("image")); if(b.size<=targetKB*1024||q<=0.5) res(b); else { q=Math.max(0.5,+(q-0.08).toFixed(2)); step(); } },"image/jpeg",q); step(); });
  const fromImg=()=>new Promise((res,rej)=>{ const img=new Image(), url=URL.createObjectURL(file);
    img.onload=()=>draw(img,img.naturalWidth||img.width,img.naturalHeight||img.height)
      .then(b=>{ URL.revokeObjectURL(url); res(b); },e=>{ URL.revokeObjectURL(url); rej(e); });
    img.onerror=()=>{ URL.revokeObjectURL(url); rej(new Error("image")); }; img.src=url; });
  /* createImageBitmap applies EXIF orientation on every iOS our clients use; fall back to
     <img> when it is missing or rejects (some HEIC edge cases). */
  if(window.createImageBitmap) return createImageBitmap(file,{imageOrientation:"from-image"})
    .then(bmp=>draw(bmp,bmp.width,bmp.height).then(b=>{ try{ bmp.close&&bmp.close(); }catch(e){} return b; }))
    .catch(fromImg);
  return fromImg(); }

/* Remove storage objects. quiet=true for background cleanup (no toast). Returns true when clean. */
async function mlPurge(bucket,paths,quiet){ const list=(paths||[]).filter(Boolean); if(!list.length) return true;
  const { error } = await sb.storage.from(bucket).remove(list);
  if(error){ if(!quiet) toast("تعذر حذف الملف من التخزين"); return false; } return true; }

/* Two-tap confirm for small destructive buttons: first tap arms (3s window), second runs onGo. */
function mlTwoTap(btn,onGo){
  const reset=()=>{ if(!btn.isConnected) return; btn.disabled=false; btn.classList.remove("ml-arm"); btn.textContent=btn.dataset.ml0||"🗑"; };
  if(!btn.classList.contains("ml-arm")){ btn.dataset.ml0=btn.textContent; btn.classList.add("ml-arm"); btn.textContent="تأكيد؟";
    setTimeout(()=>{ if(btn.isConnected&&!btn.disabled) reset(); },3000); return; }
  btn.disabled=true; Promise.resolve(onGo()).catch(()=>reset());
}

/* Coach dashboard storage meter: static, calm. Missing bucket = 0 (empty buckets return no row). */
const ML_CAP_MB=1024, ML_BUCKETS=[["checkins","صور ومحادثات"],["posing","فيديوهات"],["archive","الأرشيف"]];
function mlFmt(b){ return `<bdi dir="ltr">${mlFmtRaw(b)}</bdi>`; }
function mlFmtRaw(b){ return b>=1048576? (b/1048576).toFixed(b>=104857600?0:1)+" MB" : Math.max(0,Math.round(b/1024))+" KB"; }
async function mlStorageMeter(host){
  if(!host) return;
  const { data, error } = await sb.rpc("storage_usage");
  if(error||!Array.isArray(data)){ host.remove(); return; }
  const by=Object.fromEntries(data.map(r=>[r.bucket_id,{f:+r.files||0,b:+r.bytes||0}]));
  const tot=ML_BUCKETS.reduce((s,[k])=>s+(by[k]?.b||0),0), pct=Math.min(100,tot/1048576/ML_CAP_MB*100), tone=pct>=90?"bad":pct>=70?"mid":"";
  host.classList.add("ml-st");
  host.innerHTML=`<div class="card-h"><div class="ic">💾</div><h2>مساحة التخزين<small>الحد المجاني <bdi dir="ltr">${ML_CAP_MB} MB</bdi></small></h2></div>
    <div class="ml-big">${mlFmt(tot)} <span class="muted" style="font-weight:600;font-size:.8rem">من <bdi dir="ltr">${ML_CAP_MB} MB</bdi> · <bdi dir="ltr">${pct<1&&tot?"<1":Math.round(pct)}%</bdi></span></div>
    <div class="ml-bar ${tone}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}"><i style="width:${pct}%"></i></div>
    <div class="ml-rows">${ML_BUCKETS.map(([k,l])=>`<span>${l}: <b>${mlFmt(by[k]?.b||0)}</b> · <bdi dir="ltr">${by[k]?.f||0}</bdi> ملف</span>`).join("")}</div>`;
}


/* ---- pro.js ---- */
;/* ======================================================================
   MOFIT PRO: check-ins, alerts, progression, deloads, diet templates,
   swaps, alternatives, subscriptions, offline queue, monthly report
   ====================================================================== */

/* ---------- 8) offline: cached reads + write queue ---------- */
/* The queue lives in offline.js (IndexedDB + localStorage mirror) so an entry
   survives the app closing or the phone dying, and so the same list can be read
   synchronously while a screen draws. Everything here keeps working offline:
   a write that cannot reach the server is queued, in order, and sent once the
   network is back. Nothing is ever dropped without the client seeing it. */
const OQ_KEY="mofit_queue";
function cacheSet(k,v){ try{ localStorage.setItem("mofit_"+k, JSON.stringify(v)); }catch{} }
function cacheGet(k){ try{ return JSON.parse(localStorage.getItem("mofit_"+k)||"null"); }catch{ return null; } }
function queue(){
  if(window.MFOFF){ const q=MFOFF.qLoad(); if(Array.isArray(q)) return q; }
  return cacheGet("queue")||[];
}
function saveQueue(l){ if(window.MFOFF) MFOFF.qSave(l); else cacheSet("queue",l); }
function deadQueue(){
  if(window.MFOFF){ const q=MFOFF.dqLoad(); if(Array.isArray(q)) return q; }
  return cacheGet("deadqueue")||[];
}
function saveDead(l){ if(window.MFOFF) MFOFF.dqSave(l); else cacheSet("deadqueue",l); }
/* rows that are still only on the phone (queued writes) so a screen can show them
   before the server has them: that is what makes an offline entry look saved */
function queuedRows(table,test){
  const out=[];
  try{ queue().forEach(j=>{ if(j.table!==table||!j.row) return; if(j.op!=="insert"&&j.op!=="upsert") return;
    try{ if(!test||test(j.row)) out.push(j.row); }catch(e){} }); }catch(e){}
  return out;
}
/* lay queued rows over what the server returned. key="id" appends what is missing;
   a composite key replaces the matching server row, because the queued value is newer. */
function mergeQueued(list,extra,key){
  const out=(list||[]).slice();
  if(!extra||!extra.length) return out;
  if(!key||key==="id"){ const have={}; out.forEach(x=>have[x.id]=1); extra.forEach(r=>{ if(r&&r.id&&!have[r.id]) out.push(r); }); return out; }
  const [a,b,c]=key.split("|");
  extra.forEach(r=>{ const i=out.findIndex(x=>String(x[a])===String(r[a])&&String(x[b])===String(r[b])&&(c?String(x[c])===String(r[c]):true));
    if(i>=0) out[i]=Object.assign({},out[i],r); else out.push(r); });
  return out;
}
function isNetErr(e){ const m=String(e?.message||e||""); return navigator.onLine===false || /fetch|network|Load failed|NetworkError|Failed to fetch|timeout|aborted/i.test(m); }
const fmtSet=r=>`${r.reps??"-"} × ${r.weight??"-"} كجم${r.rir!==null&&r.rir!==undefined&&r.rir!==""?" · RIR "+r.rir:""}${r.failure?" · 🔥":""}`;
/* A write made with no network that lands on a set the coach (or another phone)
   changed after it was saved here. Both versions are real, so the app keeps both:
   the server's row stays, ours is kept in the conflict list, and the client picks. */
/* the database writes updated_at in UTC with no zone marker: read it as UTC, not as phone time */
const dbTs=s=>{ if(!s) return 0; const x=String(s); return Date.parse(/[zZ]|[+-]\d\d:?\d\d$/.test(x)?x:x+"Z"); };
const sameSet=(a,b)=>!!a&&!!b&&(+a.reps||0)===(+b.reps||0)&&(+a.weight||0)===(+b.weight||0)
  &&String(a.rir??"")===String(b.rir??"")&&!!a.failure===!!b.failure;
async function conflictCheck(job){
  if(!(window.MFOFF&&job.offline&&job.table==="set_logs"&&job.op==="upsert"&&job.row)) return null;
  try{
    const q=sb.from("set_logs").select("id,reps,weight,rir,failure,updated_at")
      .eq("client_id",job.row.client_id).eq("exercise_id",job.row.exercise_id)
      .eq("week",job.row.week).eq("set_no",job.row.set_no).maybeSingle();
    const cur=await Promise.race([q,new Promise(r=>setTimeout(()=>r(null),6000))]);
    const row=cur&&cur.data;
    if(!row) return null;
    if(sameSet(row,job.row)) return null;                            /* already the same numbers: nothing to decide */
    /* What the phone knew when the client typed this value. If the server still matches it,
       nobody else touched the set and ours is simply the newer value. If it does not, the set
       was edited somewhere else after the client's copy was made: keep both, ask the client. */
    /* If the phone knows what the row was when the client typed this, a row that still matches
       means nobody else touched it and ours is just newer. Anything else (a row that changed,
       or a row we never had) cannot be proven newer, so both versions are kept and the client
       picks. Nothing is ever overwritten on a guess. */
    if(job.base && sameSet(job.base,row)) return null;   /* nobody else touched it: ours is the newer value */
    MFOFF.conflictSave({table:"set_logs",onConflict:"client_id,exercise_id,week,set_no",row:job.row,keepMine:true,
      label:"مجموعة "+(job.row.set_no||""), mine:fmtSet(job.row), theirs:fmtSet(row)});
    return row;
  }catch(e){ return null; }
}
/* job: {op:"upsert"|"insert"|"delete", table, row?, onConflict?, match?} */
async function execWrite(job){
  try{
    const cf=await conflictCheck(job);
    if(cf) return { data:cf, conflict:true };
    let q=sb.from(job.table);
    if(job.op==="upsert") q=q.upsert(job.row,{onConflict:job.onConflict}).select().single();
    else if(job.op==="insert") q=q.insert(job.row).select().single();
    else if(job.op==="update"){ q=q.update(job.row); for(const [k,v] of Object.entries(job.match||{})) q=q.eq(k,v); q=q.select().single(); }
    else { q=q.delete(); for(const [k,v] of Object.entries(job.match)) q=q.eq(k,v); }
    const { data, error } = await q;
    if(error){
      /* already there: a retry of a write the server did take before the connection
         dropped. The row id is made on the phone, so this is the same record. */
      if(error.code==="23505"||/duplicate key|already exists/i.test(error.message||"")) return { data:job.row||null, dup:true };
      return isNetErr(error)?{net:true}:{error};
    }
    return { data };
  }catch(e){ return isNetErr(e)?{net:true}:{error:{message:String(e.message||e)}}; }
}
/* Dedupe key for upserts: same table + same conflict-key values = same logical record,
   so a newer queued write replaces the older one (never sends stale values, never doubles). */
function jobKey(job){ if(job.op!=="upsert"||!job.onConflict||!job.row) return null;
  return job.table+"|"+job.onConflict.split(",").map(c=>String(job.row[c])).join("|"); }
async function dbWrite(job){
  if(navigator.onLine===false) return enqueue(job);
  const k=jobKey(job); /* a direct write supersedes a queued write of the same record (stale value must never win) */
  if(k){ const qd=queue(); const i=qd.findIndex(j=>jobKey(j)===k); if(i>=0){ qd.splice(i,1); saveQueue(qd); drawOffline(); } }
  /* older queued writes go first, and we wait for them: the order the client
     recorded things in is the order the server sees them */
  if(queue().length) await flushQueue();
  const r=await execWrite(job);
  drawOffline();
  return r.net? enqueue(job) : r;
}
function enqueue(job){
  const qd=queue(); const k=jobKey(job);
  /* deleting something that has not been sent yet just cancels the queued insert */
  if(job.op==="delete"&&job.match&&job.match.id){ const i=qd.findIndex(j=>j.op==="insert"&&j.table===job.table&&j.row&&j.row.id===job.match.id);
    if(i>=0){ qd.splice(i,1); saveQueue(qd); drawOffline(); return {data:null,queued:true,cancelled:true}; } }
  /* editing something that has not been sent yet edits the queued row itself */
  if(job.op==="update"&&job.match&&job.match.id){ const i=qd.findIndex(j=>j.op==="insert"&&j.table===job.table&&j.row&&j.row.id===job.match.id);
    if(i>=0){ qd[i]={...qd[i],row:{...qd[i].row,...job.row}}; saveQueue(qd); drawOffline(); return {data:qd[i].row,queued:true}; } }
  if(k){ const i=qd.findIndex(j=>jobKey(j)===k); if(i>=0){ qd[i]={...job,at:qd[i].at,offline:true}; saveQueue(qd); drawOffline();
    return { data:{...(job.row||{}), id:job.row?.id||("local-"+qd[i].at)}, queued:true }; } }
  const at=Date.now();
  qd.push({...job, at, offline:true});
  saveQueue(qd); drawOffline();
  return { data:{...(job.row||{}), id:job.row?.id||("local-"+at)}, queued:true };
}
let flushing=false;
async function flushQueue(manual){
  if(flushing) return drawOffline();
  if(navigator.onLine===false){ drawOffline(); if(manual) toast("لسه مفيش نت – هيتـرفع أول ما يرجع"); return; }
  const qd=queue(); if(!qd.length) return drawOffline();
  flushing=true; drawOffline();
  const left=[]; let sent=0, errd=0, stopped=false, conflicts=0;
  for(const job of qd){
    if(stopped){ left.push(job); continue; }         /* keep the order: stop at the first failure */
    const r=await execWrite(job);
    if(r.net){ stopped=true; left.push(job); }
    else if(r.conflict){ conflicts++; }              /* kept in the conflict list, not lost */
    else if(r.error){ errd++; const dl=deadQueue(); dl.push({...job, tries:(job.tries||0)+1, err:String(r.error.message||r.error)}); saveDead(dl); }
    else sent++;
  }
  saveQueue(left); flushing=false;
  if(sent) toast(`✓ اترفع ${sent} ${sent===1?"تسجيل":"تسجيل"} كان أوفلاين`);
  if(conflicts) toast(`⚠️ ${conflicts} مجموعة اتعدلت في مكان تاني – شوفها من شريط الأوفلاين`);
  if(errd) toast(`⚠️ ${errd} تسجيل السيرفر رفضه – اضغط على الشريط`);
  drawOffline();
}
function retryDead(){ const dl=deadQueue(); if(!dl.length) return; saveDead([]);
  const qd=queue(); saveQueue([...dl.map(({err,...j})=>j),...qd]); closeSheet(); flushQueue(true); }
function deadSheet(){ if(window.MFOFF) return MFOFF.sheet();
  const dl=deadQueue(); if(!dl.length) return;
  openSheet(`<div class="between" style="margin-bottom:10px"><b>⚠️ تسجيلات محتاجة مراجعة (${dl.length})</b><button class="btn sm ghost" onclick="closeSheet()">✕</button></div>
  <p class="hint" style="margin:0 0 10px">التسجيلات دي اتحفظت على موبايلك ومش ضايعة، بس السيرفر رفضها. جرّب تبعتها تاني، ولو نفس المشكلة كلّم الكوتش.</p>
  <button class="btn block" onclick="retryDead()">🔁 إعادة المحاولة</button>`); }
function drawOffline(){
  const n=queue().length, d=deadQueue().length, off=navigator.onLine===false;
  if(window.MFOFF) return MFOFF.bar(n,d,off);
  let el=document.getElementById("offbar");
  if(!off&&!n&&!d){ el?.remove(); return; }
  if(!el){ el=document.createElement("div"); el.id="offbar"; el.className="offbar"; document.body.appendChild(el); }
  el.textContent=off?"📴 أوفلاين – تسجيلك بيتحفظ على الموبايل ويتبعت لما النت يرجع":`⏳ بيرفع ${n} تسجيل…`;
}
window.addEventListener("online",()=>{ drawOffline(); flushQueue(); });
window.addEventListener("offline",()=>drawOffline());
window.addEventListener("DOMContentLoaded",()=>{ try{ drawOffline(); }catch(e){} });
if("serviceWorker" in navigator && location.protocol==="https:") navigator.serviceWorker.register("sw.js").catch(()=>{});

/* ---------- 4) deloads ---------- */
const DELOAD_DEFAULT={"مبتدئ":[], "متوسط":[6], "متقدم":[4,8]};
/* deload weeks are stored as week-in-block (1–12) and repeat in every 12-week block */
function isDeload(p,w){ return Array.isArray(p?.deload_weeks) && p.deload_weeks.includes(wInBlock(w)); }
function weekSets(ex,p,w){ return isDeload(p,w) ? Math.max(1,Math.ceil(ex.sets*0.6)) : ex.sets; }

/* ---------- 3) progression (double progression + RIR autoregulation) ---------- */
/* Rules: move up only when the top of the rep range is hit with reps left in reserve (RIR 2+).
   Reps hit while grinding (RIR 0-1 / failure) = hold one more session.
   Reps under the range at failure = back off ~5% and rebuild the reps.
   Lower-body compounds step +5 kg, upper-body compounds +2.5 kg, isolation adds reps first. */
function repRange(t){ const m=String(t||"").match(/(\d+)\s*[-–]\s*(\d+)/); if(m) return [+m[1],+m[2]]; const n=parseInt(t); return isNaN(n)?null:[n,n]; }
const LOWER_RE=/SQUAT|DEADLIFT|RDL|LEG PRESS|HACK|LUNGE|SPLIT|HIP THRUST|HIP EXTENSION|LEG CURL|LEG EXTENSION|CALF|STEP-UP|GLUTE|PULL-THROUGH/i;
function progressionHint(ex, prevSets, deload){
  const done=prevSets.filter(s=>s.reps!=null&&s.weight!=null&&s.weight>0); const rr=repRange(ex.target_reps);
  if(!done.length||!rr) return null;
  const top=Math.max(...done.map(s=>+s.weight)), atTop=done.filter(s=>+s.weight===top);
  const lower=LOWER_RE.test(ex.name||""), comp=isCompound(ex.name);
  if(deload) return {kind:"deload", w:Math.round(top*0.9/1.25)*1.25, text:`🔄 ديلود: ${fmt(Math.round(top*0.9/1.25)*1.25,2)} كجم تقريباً · مجموعات أقل · RIR 3-4`};
  const inc=comp?(lower?5:2.5):(top<15?1:1.25);
  const rirs=atTop.map(s=>s.rir).filter(r=>r!==null&&r!==undefined&&r!=="").map(Number).filter(r=>!isNaN(r));
  const grinding=atTop.some(s=>typeof isFailure==="function"&&isFailure(s))||(rirs.length>0&&Math.min(...rirs)<=0);
  const nearFail=rirs.length>0&&Math.min(...rirs)<=1;
  const hitTop=atTop.length>=Math.min(2,ex.sets)&&atTop.every(s=>+s.reps>=rr[1]);
  const missed=atTop.some(s=>+s.reps<rr[0]);
  if(hitTop&&grinding) return {kind:"hold", w:top, text:`⏸ وصلت آخر المدى بس على الفشل – ثبّت ${fmt(top,2)} كجم مجموعة كمان، وسيب عدّة في الاحتياط`};
  if(hitTop&&nearFail) return {kind:"hold", w:top, text:`⏸ آخر المدى وصلته وانت قريب من الفشل – كرر ${fmt(top,2)} كجم مرة كمان وبعدها اطلع`};
  if(hitTop) return {kind:"up", w:top+inc, text:`📈 وصلت لأعلى المدى (${rr[1]})${rirs.length?" وفاضل عدّة في الاحتياط":""} – جرّب ${fmt(top+inc,2)} كجم (+${inc})`};
  if(missed&&grinding){ const w=Math.max(1,Math.round(top*0.95/1.25)*1.25); return {kind:"hold", w, text:`🔽 العدات تحت المدى وانت للفشل – نزّل لـ${fmt(w,2)} كجم ورجّع العدات`}; }
  if(missed) return {kind:"hold", w:top, text:`⏸ ثبّت ${fmt(top,2)} كجم – العدات كانت تحت المدى (${rr[0]})`};
  return {kind:"reps", w:top, text:`➕ نفس الوزن ${fmt(top,2)} كجم – حاول تزود عدّة في كل مجموعة`};
}

/* ---------- 6) exercise alternatives ---------- */
const DEFAULT_ALTS={
  "BACK SQUAT":["HACK SQUAT MACHINE","LEG PRESS","SMITH MACHINE SQUAT","GOBLET SQUAT"],
  "HACK SQUAT MACHINE":["LEG PRESS","SMITH MACHINE SQUAT","BACK SQUAT"],
  "LEG PRESS":["HACK SQUAT MACHINE","SMITH MACHINE SQUAT","BULGARIAN SPLIT SQUAT"],
  "ROMANIAN DEADLIFT":["DB ROMANIAN DEADLIFT","45-DEGREE HIP EXTENSION","SEATED LEG CURL"],
  "FLAT BB BENCH PRESS":["FLAT DB PRESS","MACHINE CHEST PRESS","SMITH MACHINE BENCH PRESS"],
  "FLAT DB PRESS":["FLAT BB BENCH PRESS","MACHINE CHEST PRESS","PUSH-UP"],
  "INCLINE DB PRESS":["INCLINE BB BENCH PRESS","INCLINE PRESS MACHINE","30-DEGREE INCLINE SMITH MACHINE"],
  "INCLINE BB BENCH PRESS":["INCLINE DB PRESS","INCLINE PRESS MACHINE"],
  "MACHINE CHEST PRESS":["FLAT DB PRESS","CHEST PRESS MACHINE","PUSH-UP"],
  "PEC DECK FLY MACHINE":["CABLE FLY","DB FLY"], "CABLE FLY":["PEC DECK FLY MACHINE","DB FLY"],
  "LAT PULLDOWN":["NEUTRAL-GRIP PULLDOWN","PULL-UP (OR ASSISTED)","SA CABLE PULLDOWN"],
  "NEUTRAL-GRIP PULLDOWN":["LAT PULLDOWN","PULL-UP (OR ASSISTED)"],
  "BENT-OVER BB ROW":["CHEST-SUPPORTED ROW","SEATED CABLE ROW","SA DB ROW"],
  "CHEST-SUPPORTED ROW":["SEATED CABLE ROW","SA DB ROW","UPPER BACK ROW MACHINE"],
  "SEATED CABLE ROW":["CHEST-SUPPORTED ROW","SA DB ROW","UPPER BACK ROW MACHINE"],
  "SEATED DB SHOULDER PRESS":["MACHINE SHOULDER PRESS","SMITH MACHINE SHOULDER PRESS","STANDING BB OVERHEAD PRESS"],
  "MACHINE SHOULDER PRESS":["SEATED DB SHOULDER PRESS","SMITH MACHINE SHOULDER PRESS"],
  "CABLE LATERAL RAISE":["DB LATERAL RAISE","LATERAL RAISE MACHINE"], "DB LATERAL RAISE":["CABLE LATERAL RAISE","LATERAL RAISE MACHINE"],
  "REAR DELT FLY MACHINE":["FACE PULL","BENT-OVER DB REAR DELT FLY"],
  "EZ BAR CURL":["CABLE CURL","DB CURL","PREACHER CURL"], "INCLINE DB CURL":["CABLE CURL","DB CURL"],
  "CABLE TRICEPS PUSHDOWN":["DB SKULL CRUSHER","DIPS (TRICEPS)","OVERHEAD CABLE TRICEPS EXTENSION"],
  "OVERHEAD CABLE TRICEPS EXTENSION":["DB OVERHEAD TRICEPS EXTENSION","CABLE TRICEPS PUSHDOWN"],
  "LEG EXTENSION MACHINE":["SISSY SQUAT","GOBLET SQUAT"],
  "SEATED LEG CURL":["LYING LEG CURL","NORDIC CURL"], "LYING LEG CURL":["SEATED LEG CURL","NORDIC CURL"],
  "HIP THRUST":["GLUTE BRIDGE MACHINE","SMITH MACHINE HIP THRUST","CABLE PULL-THROUGH"],
  "STANDING CALF RAISE":["SEATED CALF RAISE MACHINE","LEG PRESS CALF RAISE"], "SEATED CALF RAISE MACHINE":["STANDING CALF RAISE","LEG PRESS CALF RAISE"],
};
function altsFor(name){ const n=(name||"").toUpperCase(); return (S.alts&&S.alts[n]&&S.alts[n].length)? S.alts[n] : (DEFAULT_ALTS[n]||[]); }
function altChoice(exId){ return (cacheGet("alt")||{})[exId]||null; }
function setAltChoice(exId,name){ const a=cacheGet("alt")||{}; if(name) a[exId]=name; else delete a[exId]; cacheSet("alt",a); }
function openAlts(ex, onChange){
  const list=altsFor(ex.name), cur=altChoice(ex.id);
  const body=openSheet(`<div class="between"><b>⇄ بدائل ${esc(ex.name)}</b><button class="btn sm ghost" data-close>✕</button></div>
    <p class="hint">لو الجهاز مشغول اختار بديل – هيتسجل في ملاحظات المجموعات، ونفس العدات والراحة.</p>
    ${cur?`<div class="item" style="background:var(--acc-soft);border-radius:12px"><div class="nm"><b>بتلعب دلوقتي: ${esc(cur)}</b></div><button class="btn sm" data-reset>رجوع للأساسي</button></div>`:""}
    ${list.length?list.map(a=>`<div class="item"><div class="nm"><b>${esc(a)}</b></div>${videoFor({name:a})?`<button class="btn sm" data-play="${esc(a)}">▶</button>`:""}<button class="btn sm primary" data-pick="${esc(a)}">اختار</button></div>`).join(""):emptyBox("🤷","مفيش بدائل للتمرين ده","الكوتش يقدر يضيف بدائل من لوحة التحكم.","","es-sm")}`);
  body.querySelector("[data-close]").onclick=closeSheet;
  body.querySelector("[data-reset]")&&(body.querySelector("[data-reset]").onclick=()=>{ setAltChoice(ex.id,null); closeSheet(); onChange(); });
  body.querySelectorAll("[data-pick]").forEach(b=>b.onclick=()=>{ setAltChoice(ex.id,b.dataset.pick); closeSheet(); toast("⇄ "+b.dataset.pick); onChange(); });
  body.querySelectorAll("[data-play]").forEach(b=>b.onclick=()=>openVideo({name:b.dataset.play}));
}

/* ---------- 7) subscriptions ---------- */
function subStatus(p){
  if(!p.sub_end && !p.sub_start) return null;
  const left=p.sub_end?daysBetween(today(),p.sub_end):null;
  if(left!==null&&left<0) return {cls:"bad",icon:"⛔",text:"الاشتراك انتهى",left};
  if(p.sub_start&&!p.sub_paid) return {cls:"warn",icon:"💰",text:"غير مدفوع",left};
  if(left!==null&&left<=7) return {cls:"warn",icon:"💳",text:`بينتهي خلال ${left} يوم`,left};
  return {cls:"good",icon:"✅",text:left!==null?`باقي ${left} يوم`:"ساري",left};
}

/* ---------- 2) coach alerts ---------- */
function clientAlerts(c, o){
  const out=[], wk=currentWeek(c), lastAct=[o?.last_set?.slice(0,10), o?.last_habit, o?.last_meal].filter(Boolean).sort().pop();
  const idle=lastAct?daysBetween(lastAct,today()):(c.start_date&&daysBetween(c.start_date,today())>2?daysBetween(c.start_date,today()):null);
  if(c.active && idle!==null && idle>=3) out.push({p:3,icon:"😴",text:`مفيش تسجيل من ${idle} يوم`});
  const sinceStart=c.start_date?daysBetween(c.start_date,today()):null, lastSet=o?.last_set?.slice(0,10), woIdle=lastSet?daysBetween(lastSet,today()):null;
  if(c.active && !lastSet && sinceStart!==null && sinceStart>=2) { for(let i=out.length-1;i>=0;i--) if(/مفيش تسجيل/.test(out[i].text)) out.splice(i,1); out.push({p:3,icon:"👋",text:`عميل جديد: لسه ما سجلش أي تمرين (${sinceStart} يوم)`}); }
  else if(c.active && woIdle!==null && woIdle>=3 && !out.some(x=>/مفيش تسجيل/.test(x.text))) out.push({p:2,icon:"🏋",text:`مفيش تمرين من ${woIdle} يوم`});
  if(o?.unreviewed) out.push({p:3,icon:"📝",text:`${o.unreviewed} متابعة مستنية ردك`});
  if(c.active && wk>1 && (o?.last_checkin_week||0) < wk-1) out.push({p:2,icon:"📸",text:`متابعة الأسبوع ${wk-1} ناقصة`});
  if(o?.adherence7!=null && +o.adherence7<0.7) out.push({p:2,icon:"📉",text:`الالتزام ${pct(o.adherence7)} آخر 7 أيام`});
  const W=o?.weights||[]; if(W.length>=3){ const last=W[W.length-1], prev=W[W.length-3], d=last[1]-prev[1];
    if(/تنشيف/.test(c.goal||"") && d>-0.2) out.push({p:2,icon:"⚖",text:`الوزن ثابت آخر أسبوعين (${d>0?"+":""}${fmt(d,1)})`});
    if(/زيادة/.test(c.goal||"") && d<0.1) out.push({p:2,icon:"⚖",text:`الوزن مش بيزيد آخر أسبوعين`}); }
  const s=subStatus(c); if(s&&s.cls!=="good") out.push({p:s.cls==="bad"?3:1,icon:s.icon,text:s.text});
  const br=blockAlert(c); if(br) out.push(br);
  return out.sort((a,b)=>b.p-a.p);
}

/* ---------- 1) weekly check-in ---------- */
const RATES=[["energy","⚡ الطاقة"],["hunger","🍽 الجوع"],["sleep","😴 النوم"],["stress","🤯 التوتر"],["adherence","🎯 التزامك بالخطة"]];
const POSES=[["front","أمامي"],["side","جانبي"],["back","خلفي"]];
const urlCache={};
async function photoUrl(path){ if(!path) return null; if(urlCache[path]) return urlCache[path];
  const { data } = await sb.storage.from("checkins").createSignedUrl(path, 3600); urlCache[path]=data?.signedUrl||null; return urlCache[path]; }
function resizeImage(file,max=1600){ return mlCompressImage(file,max); }
async function viewCheckin(el){
  const p=S.client, wkNow=currentWeek(p), coach=S.me.role==="coach";
  const { data:all } = await sb.from("checkins").select("*").eq("client_id",p.id).order("week");
  const C=all||[]; S.ciWeek=S.ciWeek||Math.max(1,wkNow);
  const cur=C.find(c=>c.week===S.ciWeek)||{}, rec={...cur}, first=C.find(c=>c.photo_front||c.photo_side||c.photo_back);
  el.innerHTML=`<div class="card"><div class="card-h"><div class="ic acc">📸</div><h2>المتابعة الأسبوعية<small>مرة في الأسبوع: وزن + صور + إحساسك</small></h2></div>
      ${blockNavHTML(S.ciWeek,p)}<div class="scroller">${planWeekList(p,S.ciWeek).map(w=>{ const c=C.find(x=>x.week===w); return `<button class="chip ${S.ciWeek===w?"on":""} ${wkNow===w?"cur":""}" data-w="${w}">${w}${c?(c.reviewed_at?" ✓✓":" ✓"):""}</button>`; }).join("")}</div>
      <p class="hint">✓ اتبعتت · ✓✓ الكوتش رد عليها</p></div>
    ${cur.coach_reply?`<div class="card dark"><div class="card-h"><div class="ic">💬</div><h2>رد الكوتش<small>الأسبوع ${S.ciWeek}</small></h2></div><p style="margin:0;white-space:pre-wrap">${esc(cur.coach_reply)}</p></div>`:""}
    <div class="card"><div class="card-h"><div class="ic dark">📝</div><h2>أسبوع ${S.ciWeek}<small>${cur.id?"اتبعتت "+esc(cur.checkin_date):"لسه ما اتبعتتش"}</small></h2></div>
      <label class="f">⚖ الوزن الصباحي (كجم)<input inputmode="decimal" data-k="weight" value="${esc(cur.weight??"")}"></label>
      ${RATES.map(([k,l])=>`<div style="margin-bottom:10px"><div class="muted" style="font-weight:700;margin-bottom:6px">${l}</div><div class="row" style="gap:6px" data-rate="${k}">${[1,2,3,4,5].map(v=>`<button class="chip ${+cur[k]===v?"on":""}" data-v="${v}">${v}</button>`).join("")}<span class="muted">${k==="hunger"||k==="stress"?"1 قليل · 5 عالي":"1 ضعيف · 5 ممتاز"}</span></div></div>`).join("")}
      <label class="f">🏆 إنجازات الأسبوع<textarea rows="2" data-k="wins">${esc(cur.wins??"")}</textarea></label>
      <label class="f">🧱 صعوبات واجهتك<textarea rows="2" data-k="struggles">${esc(cur.struggles??"")}</textarea></label>
      <label class="f">ملاحظات / أسئلة للكوتش<textarea rows="2" data-k="notes">${esc(cur.notes??"")}</textarea></label>
      <div class="muted" style="font-weight:700;margin:4px 0 6px">📷 الصور (نفس الإضاءة والمكان كل أسبوع)</div>
      <div class="grid3">${POSES.map(([k,l])=>`<div class="ml-cell"><label class="photo" data-pose="${k}"><input type="file" accept="image/*" capture="environment" hidden><div class="ph" data-img="${k}"><span>📷</span><small>${l}</small></div></label>${coach&&cur["photo_"+k]?`<button type="button" class="ml-del" data-mldel="${k}" aria-label="حذف الصورة نهائياً" title="حذف الصورة من كل مكان">🗑</button>`:""}</div>`).join("")}</div>
      <button class="btn primary block" id="ciSave" style="margin-top:12px">${cur.id?"تحديث المتابعة":"إرسال المتابعة للكوتش"}</button></div>
    ${coach?`<div class="card"><div class="card-h"><div class="ic acc">💬</div><h2>ردك على المتابعة</h2></div>
      <textarea rows="4" id="ciReply" placeholder="ملاحظاتك وتعديلات الأسبوع الجاي…">${esc(cur.coach_reply??"")}</textarea>
      <button class="btn navy block" id="ciReplySave" style="margin-top:8px" ${cur.id?"":"disabled"}>حفظ الرد ✓✓</button></div>`:""}
    ${first&&cur.id&&first.week!==cur.week?`<div class="card"><div class="card-h"><div class="ic">🔁</div><h2>قبل وبعد<small>أسبوع ${first.week} ← أسبوع ${cur.week}</small></h2></div><div id="cmp" class="ba-grid"></div></div>`:""}<div id="cArchive"></div>`;
  restoreWeekChips(el,window._wsX); window._wsX=null;
  el.querySelectorAll("[data-w]").forEach(b=>b.onclick=()=>{ window._wsX=weekChipsX(el); S.ciWeek=+b.dataset.w; viewCheckin(el); });
  el.querySelectorAll("[data-rate]").forEach(g=>g.querySelectorAll("[data-v]").forEach(b=>b.onclick=()=>{ g.querySelectorAll("[data-v]").forEach(x=>x.classList.remove("on")); b.classList.add("on"); rec[g.dataset.rate]=+b.dataset.v; }));
  const files={};
  for(const [k] of POSES){ const path=cur["photo_"+k]; if(path) photoUrl(path).then(u=>{ if(u) el.querySelector(`[data-img="${k}"]`).innerHTML=`<img src="${u}" alt="">`; }); }
  el.querySelectorAll("[data-pose]").forEach(l=>l.querySelector("input").onchange=e=>{ const f=e.target.files[0]; if(!f) return; files[l.dataset.pose]=f; l.querySelector(".ph").innerHTML=`<img src="${URL.createObjectURL(f)}" alt="">`; });
  el.querySelectorAll("[data-mldel]").forEach(b=>b.onclick=e=>{ e.preventDefault(); e.stopPropagation(); mlTwoTap(b,async()=>{
    const k=b.dataset.mldel, path=cur["photo_"+k]; if(!path) return;
    if(!await mlPurge("checkins",[path])){ b.disabled=false; b.classList.remove("ml-arm"); b.textContent="🗑"; return; }
    const { error } = await sb.from("checkins").update({["photo_"+k]:null}).eq("id",cur.id);
    if(error){ toast(error.message); b.disabled=false; b.classList.remove("ml-arm"); b.textContent="🗑"; return; }
    delete urlCache[path]; toast("✓ اتحذفت الصورة من كل مكان"); viewCheckin(el); }); });
  $("#ciSave").onclick=async()=>{
    const btn=$("#ciSave"); btn.disabled=true; btn.textContent="جارٍ الإرسال…";
    const v=k=>el.querySelector(`[data-k="${k}"]`).value;
    const row={client_id:p.id, week:S.ciWeek, checkin_date:today(), weight:num(v("weight")), wins:v("wins").trim()||null, struggles:v("struggles").trim()||null, notes:v("notes").trim()||null};
    const oldPh={}; for(const [k] of POSES) oldPh[k]=cur["photo_"+k]||null;
    RATES.forEach(([k])=>row[k]=rec[k]??null);
    for(const [k,f] of Object.entries(files)){
      try{ const blob=await resizeImage(f), path=`${p.id}/w${S.ciWeek}-${k}-${Date.now()}.jpg`;
        const { error } = await sb.storage.from("checkins").upload(path, blob, {contentType:"image/jpeg", upsert:true}); if(error) throw error; row["photo_"+k]=path;
      }catch(e){ toast("تعذر رفع صورة: "+(e.message||e)); btn.disabled=false; btn.textContent="إرسال"; return; }
    }
    if(!cur.reviewed_at) row.reviewed_at=null;
    const { error } = await sb.from("checkins").upsert(row,{onConflict:"client_id,week"});
    if(error){ toast(error.message); btn.disabled=false; return; }
    const stale=Object.keys(files).map(k=>oldPh[k]).filter(Boolean); if(stale.length) mlPurge("checkins",stale,true);
    if(row.weight){ const { data:bl } = await sb.from("body_logs").select("week,weight").eq("client_id",p.id).eq("week",S.ciWeek).limit(1);
      if(!bl?.[0]?.weight) await sb.from("body_logs").upsert({client_id:p.id,week:S.ciWeek,log_date:today(),weight:row.weight},{onConflict:"client_id,week"}); }
    toast("✓ اتبعتت المتابعة"); viewCheckin(el);
  };
  $("#ciReplySave")&&($("#ciReplySave").onclick=async()=>{ const { error } = await sb.from("checkins").update({coach_reply:$("#ciReply").value.trim()||null, reviewed_at:new Date().toISOString()}).eq("id",cur.id); if(error) return toast(error.message); toast("✓ اتحفظ الرد"); viewCheckin(el); });
  if($("#cmp")){ const box=$("#cmp"); for(const [k,l] of POSES){ const a=first["photo_"+k], b=cur["photo_"+k]; if(!a||!b) continue;
      const [ua,ub]=await Promise.all([photoUrl(a),photoUrl(b)]); box.insertAdjacentHTML("beforeend", baPair(ua,ub,l,first.week,cur.week)); }
    if(!box.innerHTML) box.outerHTML=`<p class="hint">الصور بتظهر جنب بعض لما تتسجل نفس الزاوية في الأسبوعين.</p>`; }
  if(window.fillPhotoArchive) fillPhotoArchive(el.querySelector("#cArchive"),p);
}

/* ---------- 5) diet templates ---------- */
async function loadDietTemplates(){ const { data } = await sb.from("diet_templates").select("*").order("created_at",{ascending:false}); S.dietTpl=data||[]; }
function roundQty(q,unit){ return COUNT_UNITS(unit)? Math.max(0.5,Math.round(q*2)/2) : Math.max(5,Math.round(q/5)*5); }
async function applyDietTemplate(p, tpl, scaleTo, dayType){
  const dt = dayType==="rest"?"rest":"train";
  const k = scaleTo&&tpl.kcal ? scaleTo/tpl.kcal : 1;
  const rows=tpl.items.map((i,idx)=>{ const q=k===1?+i.qty:roundQty(i.qty*k,i.unit), r=q/i.qty;
    return {client_id:p.id, meal_no:i.meal_no, day_type:dt, position:idx, food_id:i.food_id, food_name:i.food_name, unit:i.unit, qty:q,
      kcal:+(i.kcal*r).toFixed(1), protein:+(i.protein*r).toFixed(1), carbs:+(i.carbs*r).toFixed(1), fat:+(i.fat*r).toFixed(1), notes:i.notes||null}; });
  const { error:de } = await sb.from("diet_plan_items").delete().eq("client_id",p.id).eq("day_type",dt); if(de) return toast(de.message);
  if(rows.length){ const { error } = await sb.from("diet_plan_items").insert(rows); if(error) return toast(error.message); }
  const mpd=Math.max(...tpl.items.map(i=>i.meal_no),tpl.meals_per_day||0,1);
  if(mpd>(+p.meals_per_day||3)) await sb.from("profiles").update({meals_per_day:mpd}).eq("id",p.id);
  return true;
}

/* ---------- 9) monthly report (print → PDF) ---------- */
async function viewReport(el){
  const p=S.client, wkNow=currentWeek(p), t=targets(p);
  const R=S.rep||(S.rep={from:Math.max(1,Math.floor((wkNow-1)/4)*4+1), to:Math.floor((wkNow-1)/4)*4+4, summary:""});
  const bs=(blockOf(wkNow)-1)*BLOCK, whole=[1,Math.max(planWeeks(p)||0,wkNow,1)], RANGES=[[bs+1,bs+4],[bs+5,bs+8],[bs+9,bs+12],[bs+1,bs+12]].concat(bs?[[1,wkNow]]:[]).concat(whole[1]>wkNow?[whole]:[]);
  const dFrom=addDays(p.start_date||today(),(R.from-1)*7), dTo=addDays(p.start_date||today(),R.to*7-1);
  el.innerHTML=`<div class="card no-print"><div class="card-h"><div class="ic acc">📄</div><h2>التقرير الشهري<small>اختار الفترة واكتب ملخصك، وبعدين اطبع أو احفظ PDF</small></h2></div>
      <div class="scroller">${RANGES.map(([a,b])=>`<button class="chip ${R.from===a&&R.to===b?"on":""}" data-r="${a}-${b}">${a===1&&b===whole[1]?`البرنامج كله (${a}–${b})`:b-a===11?"البلوك "+blockOf(wkNow)+" كله":a===1&&b===wkNow?"من البداية لحد دلوقتي":"أسابيع "+a+"–"+b}</button>`).join("")}</div>
      <label class="f" style="margin-top:10px">ملخص الكوتش (بيظهر في التقرير)<textarea rows="4" id="repSum">${esc(R.summary)}</textarea></label>
      <label class="row" style="gap:8px;font-size:.85rem"><input type="checkbox" id="repPh" style="width:auto;min-height:0" ${R.photos!==false?"checked":""}> إظهار صور قبل/بعد (بموافقة العميل)</label>
      <button class="btn primary block" id="repPrint" style="margin-top:10px">🖨 طباعة / حفظ PDF</button></div>
    <div id="rep" class="report"><p class="muted">جارٍ تجهيز التقرير…</p></div>`;
  el.querySelectorAll("[data-r]").forEach(b=>b.onclick=()=>{ const [a,c]=b.dataset.r.split("-").map(Number); R.from=a; R.to=c; R.summary=$("#repSum").value; viewReport(el); });
  $("#repSum").oninput=e=>{ R.summary=e.target.value; const s=$("#repSumOut"); if(s) s.textContent=R.summary||"—"; };
  $("#repPh").onchange=e=>{ R.photos=e.target.checked; viewReport(el); };
  $("#repPrint").onclick=()=>window.print();
  const [body,hab,sets,meals,cis]=await Promise.all([
    sb.from("body_logs").select("*").eq("client_id",p.id).order("week"),
    sb.from("habits").select("*").eq("client_id",p.id).gte("log_date",dFrom).lte("log_date",dTo),
    sb.from("set_logs").select("exercise_id,week,reps,weight,rir,failure").eq("client_id",p.id).gte("week",R.from).lte("week",R.to),
    sb.from("meal_items").select("log_date,kcal,protein").eq("client_id",p.id).gte("log_date",dFrom).lte("log_date",dTo),
    sb.from("checkins").select("*").eq("client_id",p.id).gte("week",R.from).lte("week",R.to).order("week")]);
  const B=(body.data||[]).filter(b=>b.weight), inR=B.filter(b=>b.week>=Math.max(0,R.from-1)&&b.week<=R.to);
  const w0=inR[0], w1=inR[inR.length-1], wa0=(body.data||[]).filter(b=>b.waist&&b.week>=Math.max(0,R.from-1)&&b.week<=R.to);
  const H=hab.data||[], S2=(sets.data||[]).filter(logged), M=meals.data||[];
  const days=[...new Set(M.map(m=>m.log_date))], kcalAvg=days.length?M.reduce((s,m)=>s+(+m.kcal||0),0)/days.length:null, pAvg=days.length?M.reduce((s,m)=>s+(+m.protein||0),0)/days.length:null;
  const fail=S2.filter(isFailure).length;
  const lifts=S.program.filter(e=>isCompound(e.name)).map(ex=>{ const mine=S2.filter(s=>s.exercise_id===ex.id), ws=[...new Set(mine.map(s=>s.week))].sort((a,b)=>a-b); if(ws.length<2) return null;
    const best=w=>Math.max(...mine.filter(s=>s.week===w).map(s=>e1rm(s)||0)); const a=best(ws[0]), b=best(ws[ws.length-1]); return a&&b?{name:ex.name,a,b,d:(b-a)/a}:null; }).filter(Boolean).slice(0,6);
  const CI=cis.data||[], firstPh=CI.find(c=>c.photo_front||c.photo_side), lastPh=[...CI].reverse().find(c=>c.photo_front||c.photo_side);
  const delta=(a,b,u)=>a!=null&&b!=null?`<span class="num">${b-a>0?"+":""}${fmt(b-a,1)}</span> ${u}`:"—";
  $("#rep").innerHTML=`<div class="rep-head"><div><div class="logo" style="color:#0F172A">MO<b>FIT</b></div><small>تقرير متابعة</small></div><div style="text-align:end"><b>${esc(p.full_name||"")}</b><br><small>أسابيع ${R.from}–${R.to} · ${esc(dFrom)} → ${esc(dTo)}</small></div></div>
    <div class="card"><div class="grid4">
      <div class="stat dark"><div class="l">تغيّر الوزن</div><div class="v">${delta(w0?.weight,w1?.weight,"كجم")}</div><div class="s num">${fmt(w0?.weight,1)} → ${fmt(w1?.weight,1)}</div></div>
      <div class="stat"><div class="l">تغيّر الوسط</div><div class="v">${delta(wa0[0]?.waist,wa0[wa0.length-1]?.waist,"سم")}</div></div>
      <div class="stat acc"><div class="l">الالتزام بالعادات</div><div class="v">${pct(avg(H.map(dayScore)))}</div><div class="s">${H.length} يوم مسجّل</div></div>
      <div class="stat"><div class="l">مجموعات التمرين</div><div class="v">${S2.length}</div><div class="s">${S2.length?Math.round(fail/S2.length*100):0}% للفشل</div></div></div></div>
    <div class="card"><div class="card-h"><div class="ic acc">⚖</div><h2>منحنى الوزن</h2></div>${lineChart(B.map(b=>({x:b.week,y:+b.weight})),"كجم")}</div>
    <div class="card"><div class="card-h"><div class="ic">🍽</div><h2>التغذية<small>${days.length} يوم مسجّل</small></h2></div>
      <div class="grid2"><div class="stat"><div class="l">متوسط السعرات</div><div class="v num">${fmt(kcalAvg)}</div><div class="s">الهدف ${fmt(t.kcal)}</div></div><div class="stat"><div class="l">متوسط البروتين</div><div class="v num">${fmt(pAvg)}</div><div class="s">الهدف ${fmt(t.P)} جم</div></div></div></div>
    ${lifts.length?`<div class="card"><div class="card-h"><div class="ic dark">🏋️</div><h2>تطور القوة<small>أفضل 1RM تقديري – أول أسبوع مقابل آخر أسبوع</small></h2></div><table><tr><th style="text-align:start">التمرين</th><th>قبل</th><th>بعد</th><th>التغيّر</th></tr>${lifts.map(l=>`<tr><td style="text-align:start;font-size:.75rem">${esc(l.name)}</td><td class="num">${fmt(l.a,1)}</td><td class="num">${fmt(l.b,1)}</td><td><span class="pill ${l.d>=0?"good":"navy"}">${l.d>=0?"▲":"▼"} ${Math.abs(l.d*100).toFixed(1)}%</span></td></tr>`).join("")}</table></div>`:""}
    <div class="card"><div class="card-h"><div class="ic">🗓</div><h2>خريطة الالتزام</h2></div>${heatmap(p,H)}</div>
    ${R.photos!==false&&firstPh&&lastPh&&firstPh.week!==lastPh.week?`<div class="card"><div class="card-h"><div class="ic acc">📸</div><h2>قبل وبعد<small>أسبوع ${firstPh.week} ← أسبوع ${lastPh.week}</small></h2></div><div class="ba-grid" id="repPhotos"></div></div>`:""}
    <div class="card dark"><div class="card-h"><div class="ic">💬</div><h2>ملخص الكوتش</h2></div><p id="repSumOut" style="margin:0;white-space:pre-wrap">${esc(R.summary||"—")}</p></div>`;
  if($("#repPhotos")) for(const [pose,l] of POSES){ const a=firstPh["photo_"+pose], b=lastPh["photo_"+pose]; if(!a||!b) continue;
    const [ua,ub]=await Promise.all([photoUrl(a),photoUrl(b)]); $("#repPhotos").insertAdjacentHTML("beforeend", baPair(ua,ub,l,firstPh.week,lastPh.week)); }
}

/* ---------- 10) health screening (PAR-Q) + consent ---------- */
const PARQ=[
  ["heart","هل قالك دكتور قبل كده إن عندك مشكلة في القلب أو ضغط عالي؟"],
  ["chest","هل بتحس بألم في الصدر وانت مرتاح أو أثناء المجهود؟"],
  ["dizzy","هل حصل إنك فقدت توازنك من دوخة أو أغمى عليك خلال آخر 12 شهر؟"],
  ["chronic","هل عندك مرض مزمن متشخّص (سكر، ربو، غدة، كلى…) غير القلب والضغط؟"],
  ["meds","هل بتاخد أدوية بشكل منتظم لمرض مزمن؟"],
  ["joint","هل عندك إصابة أو مشكلة في عظمة/مفصل/غضروف ممكن تزيد مع التمرين؟"],
  ["doctor","هل قالك دكتور إنك لازم تتمرن تحت إشراف طبي بس؟"],
  ["preg","(للسيدات) هل في حمل حالياً أو ولادة خلال آخر 6 شهور؟"]
];
async function ensureHealth(){
  const { data, error } = await sb.from("health_screens").select("client_id").eq("client_id",S.me.id).maybeSingle();
  if(error || data) return;              // offline or already done → don't block
  /* one intake, filled once: if this client already sent the public intake form
     (/intake.html), the safety answers come from that submission and the sheet
     below is never shown. The RPC matches on phone/email and writes the row. */
  try{ const seeded = await sb.rpc("intake_seed_health"); if(!seeded.error && seeded.data === true) return; }catch(_){}
  return new Promise(res=>{
    const body=openSheet(`<div class="onb-step">خطوة ١ من ٢ · بتاخد دقيقة</div><b style="font-size:1.1rem">🩺 قبل ما نبدأ – استبيان الأمان</b>
      <p class="hint">مطلوب مرة واحدة. لو أي إجابة "أيوه" الكوتش هيطلب تصريح من دكتور قبل التمارين التقيلة – ده لسلامتك.</p>
      ${PARQ.map(([k,q])=>`<div class="item" style="padding:8px 0;display:block"><div style="margin-bottom:6px">${q}</div><div class="seg" data-q="${k}"><button data-v="0" class="on">لأ</button><button data-v="1">أيوه</button></div></div>`).join("")}
      <label class="f">لو في "أيوه" – اكتب التفاصيل<textarea id="hDet" rows="2"></textarea></label>
      <label class="row" style="gap:8px;align-items:flex-start;margin:10px 0"><input type="checkbox" id="hOk" style="width:auto;margin-top:4px"><span style="font-size:.85rem">أقر إن الإجابات صحيحة، وموافق إن الكوتش يحتفظ ببياناتي (القياسات، الصور، الأكل، التمرين) بشكل سري لمتابعة البرنامج فقط، وأقدر أطلب حذفها في أي وقت.</span></label>
      <p class="err" id="hErr"></p><button class="btn primary block" id="hSave">حفظ والمتابعة ✓</button><button class="btn block" type="button" id="hLater" style="margin-top:8px">لاحقاً</button><p class="hint" style="text-align:center">هنسألك تاني في المرة الجاية، والكوتش محتاج إجاباتك قبل التمارين التقيلة.</p>`);
    $("#sheet").dataset.lock="1";
    body.querySelectorAll(".seg[data-q]").forEach(s=>s.querySelectorAll("button").forEach(b=>b.onclick=()=>{ s.querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b)); }));
    $("#hLater").onclick=()=>{ delete $("#sheet").dataset.lock; closeSheet(); res(); };
    $("#hSave").onclick=async()=>{
      if(!$("#hOk").checked){ $("#hErr").textContent="لازم توافق على الإقرار"; return; }
      const answers=Object.fromEntries([...body.querySelectorAll(".seg[data-q]")].map(s=>[s.dataset.q,s.querySelector(".on").dataset.v==="1"]));
      const flagged=Object.values(answers).some(Boolean), details=$("#hDet").value.trim();
      if(flagged && !details){ $("#hErr").textContent="اكتب تفاصيل الإجابة اللي بـ أيوه"; return; }
      const { error } = await sb.from("health_screens").upsert({ client_id:S.me.id, answers, flagged, details, consent_at:new Date().toISOString() });
      if(error){ $("#hErr").textContent="تعذر الحفظ – تأكد من النت وحاول تاني"; return; }
      delete $("#sheet").dataset.lock; closeSheet(); if(flagged) toast("تم – الكوتش هيراجع حالتك قبل التمارين التقيلة"); res();
    };
  });
}
function healthAlert(c){ const h=S.health?.[c.id];
  if(!h) return c.active?{p:1,icon:"🩺",text:"لسه ما ملاش استبيان الصحة"}:null;
  if(h.flagged && !h.cleared_at) return {p:3,icon:"⚕",text:"محتاج تصريح طبي قبل التمرين التقيل"};
  return null; }
function healthCard(p){ const h=S.health?.[p.id];
  if(!h) return `<div class="card"><div class="card-h"><div class="ic">🩺</div><h2>استبيان الصحة<small>العميل لسه ما ملاهوش – هيظهرله أول ما يفتح التطبيق</small></h2></div></div>`;
  const yes=PARQ.filter(([k])=>h.answers?.[k]);
  return `<div class="card"><div class="card-h"><div class="ic ${h.flagged&&!h.cleared_at?"acc":""}">🩺</div><h2>استبيان الصحة<small>موافقة على البيانات: ${niceDate((h.consent_at||"").slice(0,10))}</small></h2></div>
    ${yes.length?yes.map(([,q])=>`<div class="pill acc" style="display:block;margin:4px 0;white-space:normal">⚠ ${q}</div>`).join("")+(h.details?`<p style="margin-top:8px"><b>التفاصيل:</b> ${esc(h.details)}</p>`:""):`<p class="hint">✅ كل الإجابات "لأ" – مفيش موانع معروفة.</p>`}
    ${h.flagged?(h.cleared_at?`<p class="hint">✅ تم استلام التصريح الطبي ${niceDate(h.cleared_at.slice(0,10))}</p>`:`<button class="btn navy block" id="hClear" style="margin-top:8px">استلمت التصريح الطبي ✓</button>`):""}</div>`; }
async function loadHealth(){ const { data } = await sb.from("health_screens").select("*"); S.health=Object.fromEntries((data||[]).map(h=>[h.client_id,h])); }

/* ---------- 11) full backup (coach) ---------- */
const BACKUP_TABLES=["profiles","program_exercises","set_logs","habits","meal_items","body_logs","checkins","diet_plan_items","diet_templates","program_templates","exercise_videos","health_screens","client_events","client_supplements","price_plans","workout_sessions","coach_private","foods"];
function backupAge(){ const t=localStorage.getItem("mofit_last_backup"); return t?daysBetween(t.slice(0,10),today()):null; }
async function exportBackup(btn){
  btn.disabled=true; const out={ app:"mofit", exported_at:new Date().toISOString(), tables:{} };
  try{
    for(const t of BACKUP_TABLES){ btn.textContent="⏳ "+t; let rows=[], from=0;
      while(true){ const { data, error } = await sb.from(t).select("*").range(from,from+999); if(error) throw new Error(t+": "+error.message); rows=rows.concat(data); if(data.length<1000) break; from+=1000; }
      out.tables[t]=rows; }
    const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([JSON.stringify(out)],{type:"application/json"}));
    a.download=`mofit-backup-${today()}.json`; document.body.appendChild(a); a.click(); a.remove();
    localStorage.setItem("mofit_last_backup",new Date().toISOString()); toast("✅ تم تنزيل النسخة الاحتياطية"); if(!S.client) setTimeout(render,50);
  }catch(e){ toast("تعذر عمل النسخة: "+e.message); }
  btn.disabled=false; btn.textContent="📦 نزّل نسخة احتياطية كاملة";
}

/* ---------- 12) real-life client problems ---------- */
/* readiness check → autoregulation */
const READY_Q=[["sleep","😴 نومك امبارح"],["energy","⚡ طاقتك دلوقتي"],["sore","🦵 الشد العضلي (1 = مكسّر · 5 = ولا حاجة)"],["stress","🧠 الضغط والتوتر (1 = عالي · 5 = هادي)"]];
const readyKey=()=>"mofit_ready_"+S.client.id+"_"+today();
function readinessToday(){ try{ return JSON.parse(localStorage.getItem(readyKey())||"null"); }catch(e){ return null; } }
function readinessBanner(r){
  if(!r) return `<button class="btn block ready-cta" id="rdyBtn">🔋 قبل ما تبدأ: إزيك النهارده؟ <small>(10 ثواني)</small></button>`;
  const z=r.score>=3.8?["good","🟢 جاهز – يوم مناسب تحاول تكسر رقمك"]:r.score>=2.8?["mid","🟡 عادي – التزم بالخطة بالظبط"]:["low","🔴 جسمك تعبان – فعّلنا اليوم الخفيف. الهدف الحركة مش الأرقام"];
  return `<div class="ready ${z[0]}"><div><b>${z[1]}</b><small>الجاهزية ${fmt(r.score,1)} / 5</small></div><button class="pill" id="rdyBtn" style="border:0;cursor:pointer">تعديل</button></div>`;
}
function openReadiness(onDone){
  const cur=readinessToday()||{};
  const body=openSheet(`<b style="font-size:1.05rem">🔋 جاهزيتك النهارده</b><p class="hint">بنظبط التمرين على حالتك الحقيقية – ده اللي بيفرق المدرب الشاطر.</p>
    ${READY_Q.map(([k,q])=>`<div style="margin:10px 0"><div style="font-weight:700;margin-bottom:6px">${q}</div><div class="seg" data-r="${k}">${[1,2,3,4,5].map(v=>`<button data-v="${v}" class="${(cur[k]||3)===v?"on":""}">${v}</button>`).join("")}</div></div>`).join("")}
    <button class="btn primary block" id="rdySave">تمام ✓</button>`);
  body.querySelectorAll(".seg[data-r]").forEach(s=>s.querySelectorAll("button").forEach(b=>b.onclick=()=>s.querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b))));
  $("#rdySave").onclick=async()=>{
    const r=Object.fromEntries([...body.querySelectorAll(".seg[data-r]")].map(s=>[s.dataset.r,+s.querySelector(".on").dataset.v]));
    r.score=Math.round(avg(Object.values(r))*10)/10;
    localStorage.setItem(readyKey(),JSON.stringify(r));
    if(r.score<2.8) setTrainMode("light");
    closeSheet(); onDone&&onDone();
    await dbWrite({op:"upsert",table:"client_events",row:{client_id:S.client.id,kind:"readiness",event_date:today(),ref:"",data:r},onConflict:"client_id,kind,event_date,ref"});
  };
}
/* short-on-time / light-day modes (reset automatically next day) */
function trainMode(){ return localStorage.getItem("mofit_mode_"+(S.client?.id||"")+"_"+today())||""; }
function setTrainMode(m){ localStorage.setItem("mofit_mode_"+(S.client?.id||"")+"_"+today(), m||""); }
const modeSets=n=>trainMode()?Math.max(2,n-1):n;
const modeRest=r=>trainMode()==="quick"?Math.max(30,Math.round(r*0.66/5)*5):r;
const modeRir=t=>trainMode()==="light"&&t?String(t).replace(/\d+/g,d=>+d+1):t;
function trainToolsHTML(){
  const m=trainMode();
  return readinessBanner(readinessToday())+`<div class="modes"><button class="mode ${m==="quick"?"on":""}" data-mode="quick">⏱ عندي وقت قليل</button><button class="mode ${m==="light"?"on":""}" data-mode="light">🪫 يوم خفيف</button></div>
    ${m?`<p class="hint" style="margin:6px 0 0">${m==="quick"?"⏱ أهم 4 تمارين · مجموعة أقل · راحة أقصر (≈35 دقيقة). الأهم إنك ماتفوّتش اليوم.":"🪫 مجموعة أقل وRIR زيادة 1. يوم خفيف أحسن بكتير من يوم ضايع."}</p>`:""}`;
}
/* warm-up ramp for the first big lift */
function warmupHTML(workW){
  const r=v=>Math.max(2.5,Math.round(v/2.5)*2.5);
  const steps=workW>=20?[[0.5,8],[0.7,5],[0.85,2]].map(([p,n])=>`<span class="pill">${fmt(r(workW*p),1)} كجم × ${n}</span>`).join("")
    :`<span class="pill">بار فاضي / وزن خفيف × 10</span><span class="pill">+ مجموعتين تصاعدي × 5 و 3</span>`;
  return `<div class="warm"><b>🔥 إحماء قبل وزن الشغل</b><div class="scroller">${steps}</div><small>5 دقايق حركة خفيفة الأول · راحة 60ث بين مجموعات الإحماء · مابتتحسبش في التسجيل</small></div>`;
}
/* pain / injury report */
const PAIN_AREAS=["كتف","كوع","رسغ","رقبة","أسفل الضهر","ركبة","حوض / فخد","كاحل","تاني"];
function openPain(ex, onAlt){
  const body=openSheet(`<b style="font-size:1.05rem">🤕 حاسس بألم في ${esc(ex.name)}؟</b>
    <div style="margin:10px 0"><div style="font-weight:700;margin-bottom:6px">فين؟</div><div class="chips" data-area>${PAIN_AREAS.map((a,i)=>`<button class="chip ${i===0?"on":""}" data-v="${a}">${a}</button>`).join("")}</div></div>
    <div style="margin:10px 0"><div style="font-weight:700;margin-bottom:6px">نوعه؟</div><div class="seg" data-type><button data-v="muscle" class="on">حرقان / تعب في العضلة</button><button data-v="joint">ألم حاد / في المفصل / وخز</button></div></div>
    <label class="f">الشدة (1 خفيف – 10 مش قادر)<select id="pLvl">${[...Array(10)].map((_,i)=>`<option ${i===2?"selected":""}>${i+1}</option>`).join("")}</select></label>
    <div id="pOut"></div><button class="btn primary block" id="pSave">قيّم وبلّغ الكوتش</button>`);
  const one=sel=>body.querySelectorAll(sel+" button").forEach(b=>b.onclick=()=>body.querySelectorAll(sel+" button").forEach(x=>x.classList.toggle("on",x===b)));
  one("[data-area]"); one("[data-type]");
  $("#pSave").onclick=async()=>{
    const area=body.querySelector("[data-area] .on").dataset.v, type=body.querySelector("[data-type] .on").dataset.v, level=+$("#pLvl").value;
    const serious=type==="joint"||level>=5;
    $("#pOut").innerHTML=serious
      ?`<div class="pv-warn"><b>⛔ وقّف التمرين ده النهارده.</b><div>جرّب بديل مايوجعش، ولو الألم استمر أكتر من 48 ساعة أو فيه تورم/تنميل لازم دكتور. الكوتش اتبلّغ.</div></div><button class="btn navy block" id="pAlt" style="margin-top:8px">⇄ اختار بديل دلوقتي</button>`
      :`<div class="pv-ok">💪 غالباً ده تعب عضلي طبيعي (DOMS / حرقان المجهود) – كمّل بنفس التكنيك، ولو اتحول لألم حاد وقّف.</div>`;
    $("#pSave").remove();
    $("#pAlt")&&($("#pAlt").onclick=()=>{ closeSheet(); onAlt&&onAlt(); });
    await dbWrite({op:"upsert",table:"client_events",row:{client_id:S.client.id,kind:"pain",event_date:today(),ref:ex.id+"-"+Date.now(),data:{exercise:ex.name,area,type,level,serious}},onConflict:"client_id,kind,event_date,ref"});
  };
}
/* PR celebration */
function celebratePR(name, now, before){
  const d=document.createElement("div"); d.className="pr-pop";
  d.innerHTML=`<div>🏆</div><b>رقم قياسي جديد!</b><small>${esc(name)}<br>1RM ≈ ${fmt(now,1)} كجم (+${fmt((now/before-1)*100,1)}%)</small>`;
  document.body.appendChild(d); burst(); setTimeout(()=>d.classList.add("out"),2200); setTimeout(()=>d.remove(),2700);
  if(navigator.vibrate) navigator.vibrate([60,40,60]);
}
/* missed yesterday's workout */
function missedCard(p, sets){
  const y=addDays(today(),-1), start=p.start_date; if(!start||daysBetween(start,y)<0) return "";
  const dn=((daysBetween(start,y)%7)+7)%7+1, exIds=S.program.filter(e=>e.day_no===dn).map(e=>e.id), wk=weekOfDate(p,y);
  if(!exIds.length||!wk) return "";
  if((sets||[]).some(s=>exIds.includes(s.exercise_id)&&s.week===wk&&(s.reps||s.weight))) return "";
  return `<div class="card miss"><div class="card-h"><div class="ic acc">⏰</div><h2>فاتك تمرين امبارح<small>يوم ${dn}${dayLabel(dn)?" · "+esc(dayLabel(dn)):""}</small></h2></div>
    <p class="hint" style="margin:0 0 10px">مفيش مشكلة – ده بيحصل لكل الناس. القاعدة: اعمله النهارده وكمّل الجدول بعده. ماتعملش تمرينين في يوم واحد، ولو فاتك أكتر من يومين كمّل من مكانك عادي. الاستمرارية أهم من الكمال.</p>
    <button class="btn primary block" id="doMissed" data-d="${dn}" data-w="${wk}">اعمل تمرين امبارح دلوقتي ←</button></div>`;
}
/* coach-side alerts from events + program age */
async function loadEvents(){ const { data } = await sb.from("client_events").select("*").gte("event_date",addDays(today(),-30)).order("event_date",{ascending:false}); S.events=data||[]; }
function eventAlerts(c){
  const A=[], E=(S.events||[]).filter(e=>e.client_id===c.id);
  const pain=E.filter(e=>e.kind==="pain"&&e.data?.serious&&!e.resolved_at&&daysBetween(e.event_date,today())<=10);
  if(pain.length){ const x=pain[0].data; A.push({p:3,icon:"🤕",text:`بلّغ عن ألم ${esc(x.area)} في ${esc(x.exercise)} (شدة ${esc(x.level??"")}/10)`}); }
  const low=E.filter(e=>e.kind==="readiness"&&daysBetween(e.event_date,today())<=7&&+e.data?.score<2.8);
  if(low.length>=3) A.push({p:2,icon:"🪫",text:`جاهزية منخفضة ${low.length} مرات الأسبوع ده – راجع النوم والسعرات أو ادّيله ديلود`});
  if(c.program_started_at&&c.split_key){ const w=Math.floor(daysBetween(c.program_started_at.slice(0,10),today())/7); if(w>=10) A.push({p:1,icon:"🔁",text:`البرنامج بقاله ${w} أسبوع – وقت تجديد التمارين أو النظام`}); }
  E.filter(e=>e.kind==="ai_flag"&&!e.resolved_at&&daysBetween(e.event_date,today())<=7).slice(0,2)
    .forEach(x=>A.push({p:3,icon:"🤖",text:`المساعد حوّل سؤال ليك: ${String(x.data?.q||"").slice(0,60)}`}));
  return A;
}
function painCard(p){
  const P=(S.events||[]).filter(e=>e.client_id===p.id&&e.kind==="pain");
  const F=(S.events||[]).filter(e=>e.client_id===p.id&&e.kind==="ai_flag"&&!e.resolved_at);
  if(!P.length&&!F.length) return "";
  return `<div class="card"><div class="card-h"><div class="ic acc">🤕</div><h2>تقارير الألم وتنبيهات المساعد<small>آخر 30 يوم</small></h2></div>
    ${F.map(e=>`<div class="pain-row serious"><div><b>🤖 سؤال محوّل من المساعد</b><small>${niceDate(e.event_date)} · ${esc(String(e.data?.q||"").slice(0,120))}</small></div><button class="btn sm" data-pres="${e.id}">تمت المتابعة ✓</button></div>`).join("")}
    ${P.map(e=>`<div class="pain-row ${e.data?.serious?"serious":""}"><div><b>${esc(e.data?.area||"")} · ${esc(e.data?.exercise||"")}</b><small>${niceDate(e.event_date)} · ${e.data?.type==="joint"?"ألم حاد/مفصل":"تعب عضلي"} · شدة ${esc(e.data?.level??"")}/10</small></div>
      ${e.resolved_at?`<span class="pill good">تمت المتابعة</span>`:`<button class="btn sm" data-pres="${e.id}">تمت المتابعة ✓</button>`}</div>`).join("")}
    <p class="hint">لو الألم في مفصل: بدّل التمرين من تبويب البرنامج، أو قلل المدى/الوزن، أو حوّله لنظام "ضهر آمن".</p></div>`;
}


/* ---- offline.js ---- */
;/* ======================================================================
   MOFIT OFFLINE (20261225-offline3)
   Real offline support for the client app, in four parts:
     1. a durable store (IndexedDB, mirrored in localStorage) for the last
        known data and for the queue of writes made with no network
     2. instant opens: every screen reads its last saved copy first and only
        waits for the network when there is a network to wait for
     3. an Arabic state line the client can always trust: offline, and how
        many things are still waiting to be sent
     4. conflicts kept, never overwritten silently
   Nothing here changes the look of a screen: the bar is one thin strip that
   only exists while the app is offline or has something waiting to send.
   ====================================================================== */
(function(){
"use strict";
if(window.MFOFF) return;

/* No network: there is nothing to load, so the opening screen and the stage loader
   have nothing to cover. They step aside and the app paints straight away. */
try{
  if(navigator.onLine===false){
    window.__mfFast=1;
    document.documentElement.classList.add("mf-fast");
    /* the opening screen is in index.html, which a phone may still be serving from an older
       cache: hide it from here too, so the rule travels with the code that knows it is offline */
    var fs=document.createElement("style"); fs.id="mf-fast-css";
    fs.textContent="html.mf-fast #boot{animation:none!important;opacity:0!important;visibility:hidden!important;pointer-events:none}";
    (document.head||document.documentElement).appendChild(fs);
  }
}catch(e){}

/* ---------- 1. durable store ---------- */
/* Two stores on purpose: localStorage is synchronous, so a screen can read its
   last copy without waiting for anything (that is what makes the open instant);
   IndexedDB is the durable copy, written on every change, and it is what puts
   the data back if the browser ever clears localStorage. iOS evicts both for a
   site that is not on the home screen; an installed app keeps them. */
const IDB_NAME="mofit-offline", IDB_VER=1, IDB_STORE="kv", LS="mofit_off_", KEYLIST="mofit_off_keys";
let _db=null,_dbp=null;
function db(){
  if(_db) return Promise.resolve(_db);
  if(_dbp) return _dbp;
  _dbp=new Promise(res=>{
    try{
      if(!window.indexedDB) return res(null);
      const r=indexedDB.open(IDB_NAME,IDB_VER);
      r.onupgradeneeded=()=>{ const d=r.result; if(!d.objectStoreNames.contains(IDB_STORE)) d.createObjectStore(IDB_STORE); };
      r.onsuccess=()=>{ _db=r.result; res(_db); };
      r.onerror=()=>res(null); r.onblocked=()=>res(null);
    }catch(e){ res(null); }
  });
  return _dbp;
}
function idbPut(k,v){ db().then(d=>{ if(!d) return; try{ const t=d.transaction(IDB_STORE,"readwrite"); t.objectStore(IDB_STORE).put(v,k); }catch(e){} }); }
function idbGet(k){ return db().then(d=>new Promise(res=>{ if(!d) return res(null);
  try{ const t=d.transaction(IDB_STORE,"readonly"), q=t.objectStore(IDB_STORE).get(k); q.onsuccess=()=>res(q.result||null); q.onerror=()=>res(null); }catch(e){ res(null); } })); }
function idbDel(k){ db().then(d=>{ if(!d) return; try{ const t=d.transaction(IDB_STORE,"readwrite"); t.objectStore(IDB_STORE).delete(k); }catch(e){} }); }
function lsRaw(k){ try{ return localStorage.getItem(LS+k); }catch(e){ return null; } }
function lsSet(k,v){ try{ localStorage.setItem(LS+k,v); }catch(e){} }
function lsDel(k){ try{ localStorage.removeItem(LS+k); }catch(e){} }
function keyList(){ try{ return JSON.parse(localStorage.getItem(KEYLIST)||"[]")||[]; }catch(e){ return []; } }
function keyAdd(k){ const l=keyList(); if(l.indexOf(k)<0){ l.push(k); try{ localStorage.setItem(KEYLIST,JSON.stringify(l.slice(-60))); }catch(e){} } }

/* put / get a cached value. Shape on the wire: {t:timestamp, d:data} */
function put(k,v){
  const rec={t:Date.now(),d:v};
  try{ lsSet(k,JSON.stringify(rec)); }catch(e){}
  idbPut(k,rec); keyAdd(k);
  return rec;
}
function get(k){
  const raw=lsRaw(k); if(raw){ try{ const o=JSON.parse(raw); if(o&&typeof o.t==="number") return o; }catch(e){} }
  return null;
}
function at(k){ const o=get(k); return o?o.t:0; }
/* newest save across everything cached (the "آخر تحديث" the client reads) */
function newest(){
  let t=0; keyList().forEach(k=>{ const x=at(k); if(x>t) t=x; }); return t||0;
}
/* On boot: put back anything the browser dropped from localStorage but IndexedDB still has. */
function hydrate(){
  return Promise.all(keyList().map(k=>lsRaw(k)?null:idbGet(k).then(o=>{ if(o&&typeof o.t==="number"){ try{ lsSet(k,JSON.stringify(o)); }catch(e){} } }))).catch(()=>{});
}
/* Ask the browser to keep this data. On Android it is granted silently; on iOS a
   home-screen app is already exempt from the 7-day eviction, a Safari tab is not. */
function persist(){
  try{ if(navigator.storage&&navigator.storage.persist&&!localStorage.getItem("mofit_off_persist")){ localStorage.setItem("mofit_off_persist","1"); navigator.storage.persist().catch(()=>{}); } }catch(e){}
}

/* ---------- 2. reads: cached first, network only when there is one ---------- */
const isOff=()=>{ try{ return navigator.onLine===false; }catch(e){ return false; } };
/* offQuery: the one way a screen reads data now.
   - offline: the last saved copy, immediately, no waiting at all
   - online: the network with a ceiling; a slow or failed answer falls back to
     the saved copy instead of holding the screen */
async function offQuery(key,run,ms){
  const hit=get(key);
  if(isOff()) return {data:hit?hit.d:[],error:null,cachedAt:hit?hit.t:0,offline:true};
  let r=null;
  try{
    r=await Promise.race([Promise.resolve(run()).then(x=>x,()=>null),new Promise(res=>setTimeout(()=>res(null),ms||6000))]);
  }catch(e){ r=null; }
  if(r&&!r.error&&r.data!==undefined&&r.data!==null){
    put(key,r.data);
    return r;
  }
  if(hit) return {data:hit.d,error:(r&&r.error)||null,cachedAt:hit.t,stale:true};
  return r||{data:[],error:null};
}

/* ---------- 3. the state line ---------- */
const CSS=`
#offbar{position:fixed;left:8px;right:8px;bottom:calc(88px + env(safe-area-inset-bottom));z-index:70;
  display:flex;align-items:center;gap:8px;padding:9px 12px;border-radius:16px;
  background:rgba(15,23,42,.94);color:#fff;font:700 .8rem/1.35 "IBM Plex Sans Arabic",system-ui,sans-serif;
  box-shadow:0 8px 24px rgba(15,23,42,.35);border:1px solid rgba(255,255,255,.10);
  -webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);text-align:start;cursor:pointer;
  animation:mfoin .22s ease both}
#offbar .mfo-dot{width:8px;height:8px;border-radius:50%;flex:none;background:#F97316;box-shadow:0 0 0 3px rgba(249,115,22,.22)}
#offbar .mfo-txt{flex:1;min-width:0}
#offbar .mfo-txt b{display:block;font-weight:800;font-size:.82rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#offbar .mfo-txt small{display:block;font-weight:600;font-size:.7rem;color:#94A3B8;margin-top:1px}
#offbar .mfo-n{flex:none;background:#F97316;color:#0F172A;border-radius:999px;padding:2px 8px;font-weight:900;font-size:.76rem}
#offbar.sending .mfo-dot{background:#38BDF8;box-shadow:0 0 0 3px rgba(56,189,248,.22);animation:mfop 1s infinite}
#offbar.warn{border-color:rgba(220,38,38,.5)}#offbar.warn .mfo-dot{background:#DC2626;box-shadow:0 0 0 3px rgba(220,38,38,.2)}
@keyframes mfoin{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@keyframes mfop{50%{opacity:.35}}
body.has-offbar .nav{bottom:calc(88px + 46px + env(safe-area-inset-bottom))}
body.has-offbar{padding-bottom:calc(88px + 46px)}
/* the app's sheets are glass on purpose. These two carry a list of numbers the client has
   to read and decide on, so they get a solid plate and sit above everything, banner included. */
html #sheet.mfo-sheet{z-index:10070}
html #sheet.mfo-sheet .sheet-bg{background:rgba(3,8,18,.86);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
html #sheet.mfo-sheet .sheet-card{top:auto;max-height:88vh;background:#101A2E!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;
  box-shadow:0 -24px 60px -12px rgba(0,0,0,.7)!important;border:1px solid rgba(255,255,255,.09)}
html #sheet.mfo-sheet small{color:#C3D0E2}
html #sheet.mfo-sheet .hint{color:#B9C6DA}
html #sheet.mfo-sheet .item{border-bottom:1px solid rgba(255,255,255,.08)}
html #sheet.mfo-sheet .item:last-child{border-bottom:0}
@media print{#offbar{display:none!important}}
`;
function styleOnce(){ if(document.getElementById("mfo-css")) return; const s=document.createElement("style"); s.id="mfo-css"; s.textContent=CSS; document.head.appendChild(s); }

const NUM=n=>String(n).replace(/\d/g,d=>"٠١٢٣٤٥٦٧٨٩"[d]);
function clockText(t){
  if(!t) return "";
  const d=new Date(t), h=d.getHours(), m=String(d.getMinutes()).padStart(2,"0");
  const hh=h%12===0?12:h%12;
  return `${hh}:${m} ${h<12?"ص":"م"}`;
}
/* the bar is redrawn from one place (drawOffline in pro.js) so every write path
   updates it without knowing anything about it */
function bar(n,d,off){
  styleOnce();
  let el=document.getElementById("offbar");
  if(!off&&!n&&!d){ if(el) el.remove(); document.body.classList.remove("has-offbar"); return; }
  if(!el){ el=document.createElement("div"); el.id="offbar"; document.body.appendChild(el); }
  document.body.classList.add("has-offbar");
  el.classList.toggle("sending",!off&&n>0);
  el.classList.toggle("warn",d>0&&off===false);
  const upd=clockText(newest());
  let title,sub;
  if(d>0&&!n&&!off){ title=`فيه ${NUM(d)} تسجيل محتاج مراجعة`; sub="اضغط تشوفه وتحاول تبعته تاني"; }
  else if(off&&n>0){ title=`مفيش نت · فيه ${NUM(n)} ${n===1?"حاجة مستنية":"حاجات مستنية"} تترفع`; sub=upd?`شغّال على آخر نسخة · آخر تحديث ${upd}`:"التسجيل بيتحفظ على الموبايل وهيتـرفع لوحده لما النت يرجع"; }
  else if(off){ title="مفيش نت · شغّال على آخر نسخة محفوظة"; sub=upd?`آخر تحديث ${upd} · التسجيل بيتحفظ على الموبايل`:"التسجيل بيتحفظ على الموبايل وهيتـرفع لوحده"; }
  else { title=`بيرفع ${NUM(n)} ${n===1?"حاجة":"حاجات"} مستنية…`; sub="سيبك منه، هيكمّل لوحده"; }
  el.innerHTML=`<span class="mfo-dot"></span><span class="mfo-txt"><b>${title}</b><small>${sub}</small></span>${n?`<span class="mfo-n">${NUM(n)}</span>`:""}`;
  el.onclick=()=>sheet();
}

/* the sheet behind the bar: what is waiting, in order, and what needs a decision */
function sheet(){
  if(typeof openSheet!=="function") return;
  styleOnce();
  const q=(typeof queue==="function"?queue():[]), dl=(typeof deadQueue==="function"?deadQueue():[]), cf=conflicts();
  const row=j=>{
    const label=jobLabel(j);
    return `<div class="item" style="padding:9px 0"><div class="nm"><b>${esc(label.title)}</b><small>${esc(label.sub)}</small></div>
      <span class="pill glass">${esc(clockText(j.at))}</span></div>`;
  };
  openSheet(`<div class="between" style="margin-bottom:8px"><b>${isOff()?"📴 مفيش نت":"⏳ بترفع"}</b><button class="btn sm ghost" onclick="closeSheet()">✕</button></div>
    ${isOff()?`<p class="hint" style="margin:0 0 10px">كل حاجة سجلتها محفوظة على الموبايل. أول ما النت يرجع هتترفع لوحدها، بالترتيب، ومن غير أي تكرار. متسجلش حاجة تاني.</p>`:""}
    ${q.length?`<div class="sub">مستنية تترفع (${q.length})</div>${q.map(row).join("")}`:`<p class="hint" style="margin:0">مفيش حاجة مستنية.</p>`}
    ${cf.length?`<div class="sub" style="margin-top:12px">اتعدلت في مكان تاني (${cf.length})</div>
      <p class="hint" style="margin:0 0 6px">نفس المجموعة اتسجلت من جهاز تاني. سجلك هنا محفوظ ومش هيتمسح، وانت تختار تحتفظ بإيه.</p>
      ${cf.map((c,i)=>`<div class="item" style="padding:9px 0"><div class="nm"><b>${esc(c.label||"تسجيل")}</b><small>نسختك: ${esc(c.mine)} · اللي في التطبيق: ${esc(c.theirs)}</small></div>
        <button class="btn sm" data-cfkeep="${i}">سيب نسختي</button></div>`).join("")}`:""}
    ${dl.length?`<div class="sub" style="margin-top:12px">السيرفر رفض (${dl.length})</div>
      <p class="hint" style="margin:0 0 6px">التسجيلات دي محفوظة على موبايلك ومش ضايعة. جرّب تبعتها تاني، ولو نفس المشكلة كلّم الكوتش.</p>
      ${dl.map(j=>`<div class="item" style="padding:9px 0"><div class="nm"><b>${esc(jobLabel(j).title)}</b><small>${esc(clockText(j.at))}</small></div></div>`).join("")}
      <button class="btn block" onclick="retryDead()" style="margin-top:8px">🔁 جرّب تبعتها تاني</button>`:""}
    ${!isOff()&&q.length?`<button class="btn primary block" style="margin-top:10px" onclick="flushQueue(true)">ارفع دلوقتي</button>`:""}`);
  /* paint the plate directly on the elements: the app's glass rules are all !important and
     this sheet has to be readable, whatever order the theme files landed in */
  const host=document.getElementById("sheet");
  if(host){
    host.classList.add("mfo-sheet");
    try{
      host.style.setProperty("z-index","10070","important");
      const bg=host.querySelector(".sheet-bg");
      if(bg) bg.style.setProperty("background","rgba(3,8,18,.9)","important");
      try{ const a=document.activeElement; if(a&&a.blur&&host.contains(a)) a.blur(); }catch(e){}
      const card=host.querySelector(".sheet-card");
      if(card){
        card.style.setProperty("background","#101A2E","important");
        card.style.setProperty("background-image","none","important");
        card.style.setProperty("backdrop-filter","none","important");
        card.style.setProperty("-webkit-backdrop-filter","none","important");
        card.style.setProperty("top","auto","important");
        card.style.setProperty("max-height","88vh","important");
        card.style.setProperty("color","#EAF0F8","important");
      }
    }catch(e){}
  }
  const closeBtn=host&&host.querySelector("[data-close],.sheet-card .btn.ghost");
  document.querySelectorAll("[data-cfkeep]").forEach(b=>b.onclick=()=>{ resolveConflict(+b.dataset.cfkeep); sheet(); });
}
function jobLabel(j){
  const t=j.table;
  if(t==="set_logs") return {title:"تمرين · مجموعة",sub:[j.row&&j.row.exercise_id?"":"", j.row&&j.row.weight!=null?`${j.row.reps||"-"} × ${j.row.weight} كجم`:""].filter(Boolean).join(" ")||"مجموعة"};
  if(t==="meal_items") return {title:"أكل · "+(j.row&&j.row.food_name?j.row.food_name:"صنف"),sub:j.row&&j.row.qty!=null?`${j.row.qty} ${j.row.unit||""}`:""};
  if(t==="habits") return {title:"عادات اليوم",sub:""};
  if(t==="body_logs") return {title:"قياسات",sub:""};
  if(t==="workout_sessions") return {title:"خلصت التمرين",sub:""};
  if(j.op==="delete") return {title:"حذف في "+t,sub:""};
  return {title:t,sub:j.op};
}

/* ---------- 4. conflicts: keep both, never overwrite in silence ---------- */
const CF_KEY="mofit_conflicts";
function conflicts(){ try{ return JSON.parse(localStorage.getItem(CF_KEY)||"[]")||[]; }catch(e){ return []; } }
function conflictSave(c){ const l=conflicts(); l.push(c); try{ localStorage.setItem(CF_KEY,JSON.stringify(l.slice(-30))); }catch(e){} idbPut("__conflicts",l); }
function resolveConflict(i){
  const l=conflicts(); const c=l[i]; if(!c) return;
  l.splice(i,1); try{ localStorage.setItem(CF_KEY,JSON.stringify(l)); }catch(e){} idbPut("__conflicts",l);
  if(c.keepMine&&typeof dbWrite==="function"){
    const job={op:"upsert",table:c.table,row:c.row,onConflict:c.onConflict};
    delete job.row.__conflict;
    dbWrite(job).then(()=>{ if(typeof drawOffline==="function") drawOffline(); });
    if(typeof toast==="function") toast("✓ اتحفظت نسختك");
  } else if(typeof toast==="function"){ toast("سيبنا نسخة التطبيق"); }
}

window.resolveConflict=resolveConflict;
/* the sheet element is shared: drop the solid plate when it closes */
document.addEventListener("click",e=>{ const t=e.target; if(!t||!t.closest) return;
  if(t.closest("#sheet [data-close]")||t.closest("#sheet .sheet-bg")||t.closest("#sheet .btn.ghost")){ const h=document.getElementById("sheet"); if(h) h.classList.remove("mfo-sheet"); } },true);

window.MFOFF={
  put,get,at,newest,hydrate,persist,idbGet,idbPut,idbDel,resolveConflict,
  offQuery,isOff,bar,sheet,clockText,NUM,conflicts,conflictSave,
  /* used by the queue in pro.js */
  qLoad(){ return get("queue")?get("queue").d:null; },
  qSave(list){ put("queue",list); },
  dqLoad(){ return get("deadqueue")?get("deadqueue").d:null; },
  dqSave(list){ put("deadqueue",list); }
};
/* one boot-time job: restore what the browser may have dropped, then repaint */
hydrate().then(()=>{ try{ persist(); if(typeof drawOffline==="function") drawOffline(); }catch(e){} });
})();


/* ---- pose-results.js ---- */
;/* MOFIT pose results panel (coach + client).
   Shows the summary of a finished whole-video scan: rep summary, joint angles,
   relative joint torque, gravity line stability and movement intensity.
   Pure math on the saved landmark frames: no model, no network, no DB.

   Input track: { fps, ar, frames: [{ t, lms: [[x,y,vis], ...33] }] }
   (the same object AN.auto.track holds in pose-annotate.js; track.series is not needed)

   API (window.MofitPoseResults):
     summarize(track)              -> plain summary object (testable)
     render(host, track, opts)     -> draws the panel inside host
     open(track, opts)             -> full-height sheet with a close button
     close()
   opts: { onSeek(t) } called when the user taps a rep row or the chart. */
(function () {
  "use strict";
  var CSS_ID = "mpr-css";

  /* ---------- math ---------- */
  var SEG = [[0.081, 7, 8], [0.497, "sh", "hp"], [0.028, 11, 13], [0.028, 12, 14], [0.022, 13, 15], [0.022, 14, 16],
    [0.1, 23, 25], [0.1, 24, 26], [0.0465, 25, 27], [0.0465, 26, 28], [0.0145, 27, 31], [0.0145, 28, 32]];
  var JOINTS = [["الركبة", 23, 25, 27, 24, 26, 28], ["الورك", 11, 23, 25, 12, 24, 26],
    ["الكوع", 11, 13, 15, 12, 14, 16], ["الكتف", 23, 11, 13, 24, 12, 14]];
  var SIDE = ["الشمال", "اليمين"];
  /* The primary joint is a fact about the exercise, not something to infer from the clip.
     Left to pick whichever joint happened to cycle, the counter measured a knee on a bench press
     and an elbow on a leg press: both numbers were coincidences, and a coincidence in front of a
     client is the failure this table removes. Whole library, most specific rule first, and an
     exercise that is not in the table is refused instead of guessed. */
  var EX_JOINT = [
    ["LEG CURL", "الركبة"], ["LEG EXTENSION", "الركبة"], ["LEG PRESS", "الركبة"], ["HACK SQUAT", "الركبة"],
    ["BULGARIAN", "الركبة"], ["LUNGE", "الركبة"], ["SQUAT", "الركبة"], ["STEP UP", "الركبة"],
    ["LEG RAISE", "الورك"], ["DEADLIFT", "الورك"], ["RDL", "الورك"], ["ROMANIAN", "الورك"],
    ["HIP THRUST", "الورك"], ["GOOD MORNING", "الورك"], ["SWING", "الورك"], ["HYPEREXTENSION", "الورك"],
    ["BENCH", "الكوع"], ["PUSH UP", "الكوع"], ["PUSHUP", "الكوع"], ["PRESS", "الكوع"],
    ["ROW", "الكوع"], ["PULLDOWN", "الكوع"], ["PULL UP", "الكوع"], ["PULLUP", "الكوع"],
    ["CHIN UP", "الكوع"], ["CURL", "الكوع"], ["DIP", "الكوع"], ["FLY", "الكوع"], ["RAISE", "الكوع"],
    ["EXTENSION", "الكوع"], ["TRICEP", "الكوع"], ["BICEP", "الكوع"], ["LAT ", "الكوع"],
    ["FACE PULL", "الكوع"], ["UPRIGHT ROW", "الكوع"],
    ["سكوات", "الركبة"], ["لانج", "الركبة"], ["رفعة ميتة", "الورك"], ["بنش", "الكوع"],
    ["سحب", "الكوع"], ["ضغط", "الكوع"], ["بايسبس", "الكوع"], ["ترايسبس", "الكوع"]
  ];
  function jointForExercise(name) {
    var s = String(name == null ? "" : name).toUpperCase()
      .replace(/[أإآ]/g, "ا").replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim();
    if (!s) return null;
    for (var i = 0; i < EX_JOINT.length; i++) if (s.indexOf(EX_JOINT[i][0]) >= 0) return EX_JOINT[i][1];
    return null;
  }
  var MINV = 0.4;
  /* below this the shoulders are too close together in the frame for the span to say anything about rotation */
  var TURN_MIN_SPAN = 0.06;
  /* House rule for every doubt check in this file: never let it silently delete measured output. When
     something looks wrong, degrade the specific span or mark it, and only fall back to a whole-clip
     verdict for the case the check was built for. Measured on real clips, in order: zeroing the whole
     count on a turning guess deleted five good reps on a side-on lat pulldown; doubting only the
     collapsed stretch then counted five phantom reps on a rotating selfie; a floor on the span plus the
     whole-clip verdict is the version that has been measured to get both right. */
  var TURN_RULE = "degrade the span, never the measured count";

  function pts(lms, ar) {
    var f = function (i) { var p = lms[i]; return p && (p[2] == null ? 1 : p[2]) >= MINV ? { x: p[0] * ar, y: p[1] } : null; };
    var mid = function (a, b) { return (a && b) ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : (a || b || null); };
    return { f: f, mid: mid };
  }
  function frameAnalyze(lms, ar) {
    var P = pts(lms, ar), f = P.f, mid = P.mid;
    var sh = mid(f(11), f(12)), hp = mid(f(23), f(24));
    if (!sh || !hp) return null;
    var trunk = Math.hypot(sh.x - hp.x, sh.y - hp.y);
    if (trunk < 0.02) return null;
    var pt = function (k) { return k === "sh" ? sh : k === "hp" ? hp : f(k); };
    var M = 0, cx = 0, cy = 0, segC = [];
    SEG.forEach(function (s) {
      var c = mid(pt(s[1]), pt(s[2])); segC.push(c);
      if (c) { M += s[0]; cx += s[0] * c.x; cy += s[0] * c.y; }
    });
    if (M < 0.5) return null;
    var com = { x: cx / M, y: cy / M };
    var feet = [27, 28, 29, 30, 31, 32].map(f).filter(Boolean);
    var bos = feet.length ? [Math.min.apply(0, feet.map(function (p) { return p.x; })), Math.max.apply(0, feet.map(function (p) { return p.x; }))] : null;
    var dist = function (idx) {
      var m = 0, x = 0;
      idx.forEach(function (i) { var c = segC[i]; if (c) { m += SEG[i][0]; x += SEG[i][0] * c.x; } });
      return m > 0 ? { m: m, x: x / m } : null;
    };
    var defs = [["الكوع", 13, dist([4])], ["الكوع", 14, dist([5])], ["الكتف", 11, dist([2, 4])], ["الكتف", 12, dist([3, 5])],
      ["الركبة", 25, dist([8, 10])], ["الركبة", 26, dist([9, 11])],
      ["الورك", 23, dist([1, 0, 2, 3, 4, 5])], ["الورك", 24, dist([1, 0, 2, 3, 4, 5])]];
    var torques = [];
    defs.forEach(function (d, i) {
      var J = f(d[1]); if (!J || !d[2]) return;
      torques.push({ name: d[0], side: i % 2, val: Math.abs(d[2].x - J.x) * d[2].m / trunk * 100 });
    });
    var off = null, inside = null;
    if (bos) { var c0 = (bos[0] + bos[1]) / 2; off = (com.x - c0) / trunk * 100; inside = com.x >= bos[0] && com.x <= bos[1]; }
    return { trunk: trunk, com: com, off: off, inside: inside, torques: torques, sh: sh, hp: hp };
  }
  function ang(lms, a, b, c) {
    var A = lms[a], B = lms[b], C = lms[c]; if (!A || !B || !C) return null;
    if (Math.min(A[2] == null ? 1 : A[2], B[2] == null ? 1 : B[2], C[2] == null ? 1 : C[2]) < MINV) return null;
    var d = Math.abs((Math.atan2(C[1] - B[1], C[0] - B[0]) - Math.atan2(A[1] - B[1], A[0] - B[0])) * 180 / Math.PI);
    return d > 180 ? 360 - d : d;
  }
  function stats(a) {
    if (!a.length) return null;
    var mn = Infinity, mx = -Infinity, s = 0;
    a.forEach(function (v) { if (v < mn) mn = v; if (v > mx) mx = v; s += v; });
    return { min: mn, max: mx, avg: s / a.length, n: a.length };
  }
  function smooth(a, k) { // moving average that skips nulls
    return a.map(function (_, i) {
      var s = 0, n = 0;
      for (var j = Math.max(0, i - k); j <= Math.min(a.length - 1, i + k); j++) if (a[j] != null) { s += a[j]; n++; }
      return n ? s / n : null;
    });
  }

  function summarize(track, opts) {
    var fr = (track && track.frames) || [], ar = (track && track.ar) || 0.5625;
    var out = { frames: fr.length, dur: 0, angles: [], torque: [], reps: null, gravity: null, intensity: null, primary: null };
    if (!fr.length) return out;
    /* which joint to measure comes from the exercise, never from the clip */
    var want = jointForExercise(opts && opts.exercise) || jointForExercise(opts && opts.exerciseAlt);
    out.joint = want || null;
    out.dur = fr[fr.length - 1].t - fr[0].t;

    /* Framing diagnostics only. Shot-break detection (a cut between shots = technique montage)
       was tried and pulled: on his own bench set it reported six false cuts and refused a
       nine-rep count that is right. Which references are montages is set by hand on the
       reference row (technique_only), not guessed from the frame box. */
    var vis = function (p) { return p ? (p[2] == null ? 1 : p[2]) : 0; };
    var torsoOK = fr.map(function (f) { return vis(f.lms[11]) >= MINV && vis(f.lms[12]) >= MINV && vis(f.lms[23]) >= MINV && vis(f.lms[24]) >= MINV; });
    var missing = torsoOK.filter(function (x) { return !x; }).length;
    out.framing = { torsoMissingPct: fr.length ? Math.round(missing / fr.length * 100) : 0 };

    /* angles per joint and side */
    var series = {}; // key -> [value per frame]
    JOINTS.forEach(function (j) {
      [[j[1], j[2], j[3], 0], [j[4], j[5], j[6], 1]].forEach(function (q) {
        series[j[0] + "|" + q[3]] = fr.map(function (f) { return ang(f.lms, q[0], q[1], q[2]); });
      });
    });
    JOINTS.forEach(function (j) {
      [0, 1].forEach(function (s) {
        var st = stats(series[j[0] + "|" + s].filter(function (v) { return v != null; }));
        if (st && st.n >= 3) out.angles.push({ name: j[0], side: s, min: st.min, max: st.max, avg: st.avg, rom: st.max - st.min, n: st.n });
      });
    });

    /* per-frame analysis */
    var an = fr.map(function (f) { return frameAnalyze(f.lms, ar); });

    /* torque: peak + average per joint+side */
    var tq = {};
    an.forEach(function (A, i) {
      if (!A) return;
      A.torques.forEach(function (q) {
        var k = q.name + "|" + q.side; (tq[k] = tq[k] || []).push({ v: q.val, t: fr[i].t });
      });
    });
    Object.keys(tq).forEach(function (k) {
      var arr = tq[k]; if (arr.length < 3) return;
      var pk = arr.reduce(function (m, x) { return x.v > m.v ? x : m; }, arr[0]);
      var avg = arr.reduce(function (s, x) { return s + x.v; }, 0) / arr.length;
      var p = k.split("|");
      out.torque.push({ name: p[0], side: +p[1], peak: pk.v, peakT: pk.t, avg: avg });
    });

    /* gravity line: COM versus base of support */
    var ins = 0, tot = 0, offs = [], worst = null;
    an.forEach(function (A, i) {
      if (!A || A.inside == null) return;
      tot++; if (A.inside) ins++;
      offs.push(Math.abs(A.off));
      if (!worst || Math.abs(A.off) > Math.abs(worst.off)) worst = { off: A.off, t: fr[i].t };
    });
    if (tot >= 3) {
      var pct = ins / tot * 100;
      out.gravity = { insidePct: pct, avgOff: offs.reduce(function (s, v) { return s + v; }, 0) / offs.length, worst: worst, frames: tot,
        label: pct >= 85 ? "ثابت" : pct >= 60 ? "متوسط" : "مايل", tone: pct >= 85 ? "ok" : pct >= 60 ? "mid" : "bad" };
    }

    /* intensity: mean limb speed in trunk-lengths per second */
    var sp = [];
    for (var i = 1; i < fr.length; i++) {
      var A = an[i], a = fr[i], p = fr[i - 1], v = null;
      if (A && a.t > p.t) {
        var s = 0, n = 0;
        [15, 16, 27, 28].forEach(function (k) {
          var u = a.lms[k], w = p.lms[k];
          if (u && w && (u[2] == null ? 1 : u[2]) > MINV && (w[2] == null ? 1 : w[2]) > MINV) {
            s += Math.hypot((u[0] - w[0]) * ar, u[1] - w[1]) / A.trunk / (a.t - p.t); n++;
          }
        });
        if (n) v = s / n;
      }
      sp.push(v);
    }
    var spv = sp.filter(function (v) { return v != null; });
    if (spv.length >= 3) {
      var sorted = spv.slice().sort(function (x, y) { return x - y; });
      var avgS = spv.reduce(function (s, v) { return s + v; }, 0) / spv.length;
      var p90 = sorted[Math.floor(sorted.length * 0.9)];
      out.intensity = { avg: avgS, peak: p90, level: avgS < 0.35 ? 0 : avgS < 0.9 ? 1 : avgS < 1.6 ? 2 : 3,
        label: ["خفيفة", "متوسطة", "عالية", "قصوى"][avgS < 0.35 ? 0 : avgS < 0.9 ? 1 : avgS < 1.6 ? 2 : 3] };
    }

    /* Which side to read. A mirror or a bad angle leaves one arm far less visible than the other, and
       averaging the two mixes a clean reading with a guess. The side is now locked for the whole clip
       by median visibility: flipping side inside one rep measures the left elbow against the right one
       between frames, and that by itself produces a 150 to 160 degree swing that is not a movement.
       The one exception is a sustained loss of the chosen side, never a single frame, and every switch
       is timestamped so a jump in the series can be traced to a switch instead of guessed at. */
    var JVI = { "الركبة": [[23, 25, 27], [24, 26, 28]], "الكوع": [[11, 13, 15], [12, 14, 16]], "الورك": [[11, 23, 25], [12, 24, 26]] };
    var lmsVis = function (lms, ix) { var m = 1; for (var k = 0; k < ix.length; k++) { var p = lms[ix[k]]; m = Math.min(m, p ? (p[2] == null ? 1 : p[2]) : 0); } return m; };
    var SIDE_MIN = 0.5;      /* below this the chosen side is not readable on that frame */
    var SIDE_LOW_SEC = 0.75; /* it has to stay unreadable this long before a switch is allowed */
    var medianOf = function (arr) {
      var v = arr.filter(function (x) { return x != null; }).sort(function (x, y) { return x - y; });
      return v.length ? v[Math.floor(v.length / 2)] : 0;
    };
    var cand = [];
    ["الركبة", "الكوع", "الورك"].forEach(function (nm) {
      var a0 = series[nm + "|0"], a1 = series[nm + "|1"];
      if (!a0) return;
      var ix = JVI[nm] || [];
      var vL = fr.map(function (f) { return ix.length ? lmsVis(f.lms, ix[0]) : 1; });
      var vR = fr.map(function (f) { return ix.length ? lmsVis(f.lms, ix[1]) : 1; });
      var cur = medianOf(vL) >= medianOf(vR);
      var sideOf = new Array(fr.length), switches = [], lowAt = -1;
      for (var i = 0; i < fr.length; i++) {
        var vc = cur ? vL[i] : vR[i];
        if (vc < SIDE_MIN) { if (lowAt < 0) lowAt = i; } else lowAt = -1;
        if (lowAt >= 0 && fr[i].t - fr[lowAt].t >= SIDE_LOW_SEC) {
          var vo = cur ? vR[i] : vL[i];
          if (vo >= SIDE_MIN) { cur = !cur; switches.push({ t: Math.round(fr[lowAt].t * 100) / 100, side: cur ? "شمال" : "يمين" }); lowAt = -1; }
        }
        sideOf[i] = cur;
      }
      var visSum = 0, visN = 0, leftN = 0, clearN = 0;
      var comb = a0.map(function (v, i) {
        var w = a1 ? a1[i] : null, L = sideOf[i];
        var pick = L ? v : w, vv = L ? vL[i] : vR[i];
        if (vv >= SIDE_MIN) clearN++;
        if (pick != null) { visSum += vv; visN++; if (L) leftN++; }
        return pick;
      });
      var sm = smooth(comb, 1), vals = sm.filter(function (v) { return v != null; });
      var st = stats(vals);
      if (st && st.n >= 6) cand.push({ name: nm, sm: sm, st: st, rom: st.max - st.min,
        side: leftN >= (visN - leftN) ? "شمال" : "يمين", vis: visN ? Math.round(visSum / visN * 100) / 100 : null,
        switches: switches,
        /* the joint is only countable while the side we picked is actually readable */
        readFrac: fr.length ? clearN / fr.length : 0,
        turning: fr.length ? (clearN / fr.length) < 0.6 : true });
    });
    if (want) cand = cand.filter(function (c) { return c.name === want; });
    /* Shoulder-span collapse still gets measured, but it is reported as bodyTurn instead of deleting a
       count. The check now judges the joint that is actually measured on the side that was actually
       picked: if the knee is readable at 0.66 to 0.94, the shoulder leaving frame says nothing about
       whether the knee is countable. A guard that refuses well-shot clips while the measured joint is
       plainly visible is not protecting anyone, it is deleting output. */
    var spans = [];
    fr.forEach(function (f, i) {
      var a = f.lms[11], b = f.lms[12];
      if (a && b && Math.min(a[2] == null ? 1 : a[2], b[2] == null ? 1 : b[2]) >= MINV) spans.push({ i: i, w: Math.abs(a[0] - b[0]) });
    });
    var bodyTurn = false;
    if (spans.length >= 6) {
      var ws = spans.map(function (x) { return x.w; }).sort(function (x, y) { return x - y; });
      var s10 = ws[Math.floor(ws.length * 0.1)], s90 = ws[Math.floor(ws.length * 0.9)];
      if (s90 >= TURN_MIN_SPAN && s90 > 0 && s10 / s90 < 0.45) bodyTurn = true;
    }
    /* Plausibility: a joint cannot travel further than its own anatomy. A rep whose travel is past that
       is a broken series, not a measurement, so it is refused instead of printed. Smoke alarm only. */
    var MAXTRAVEL = { "الركبة": 120, "الكوع": 160, "الورك": 130 };
    var repClear = function () { return true; };
    var JV = { "الركبة": [23, 25, 27], "الكوع": [11, 13, 15], "الورك": [11, 23, 25] };
    var repVis = function (name, i0, i1) {
      var ix = JV[name] || [], sum = 0, n = 0;
      for (var k = i0; k <= i1; k++) {
        var f = fr[k]; if (!f || !f.lms) continue;
        ix.forEach(function (j) { var q = f.lms[j]; if (q) { sum += (q[2] == null ? 1 : q[2]); n++; } });
      }
      return n ? sum / n : 1;
    };
    var cycles = function (c) {
      var reps = [];
      c.broken = false;
      if (c.rom < 25) return reps;
      var lo = c.st.min + c.rom * 0.35, hi = c.st.max - c.rom * 0.35;
      /* A rep starts at the top of the movement, not at whichever frame first happened to be high.
         Starting at the crossing let the setup and the unrack fold into the first descent: on a real
         48 second clip that produced a single 21 second "rep" followed by six true ones. The start is
         now the highest frame of the high stretch before the descent, so a plateau before the first
         rep belongs to no rep at all. */
      var state = null, startI = 0, hiMaxI = 0, hiMaxV = -Infinity, lastHiI = 0, minV = Infinity, minI = 0;
      c.sm.forEach(function (v, i) {
        if (v == null) return;
        if (state == null) {
          if (v >= hi) { state = "high"; hiMaxI = i; hiMaxV = v; lastHiI = i; }
          else if (v <= lo) { state = "low"; minV = v; minI = i; }
          return;
        }
        if (state === "high") {
          if (v > hiMaxV) { hiMaxV = v; hiMaxI = i; }
          /* The rep starts at the LAST frame still at the top, not the highest one. On a clip that
             holds the lockout for seconds the highest frame sits at the beginning of the hold, which
             made a 2.5 second rep look 6.7 seconds long and the length filter then deleted it. */
          if (v >= hi) lastHiI = i;
          if (v <= lo) { state = "low"; startI = lastHiI; minV = v; minI = i; }
        } else {
          if (v < minV) { minV = v; minI = i; }
          if (v >= hi) {
            reps.push({ t0: fr[startI].t, t1: fr[i].t, tBottom: fr[minI].t, bottom: minV, dur: fr[i].t - fr[startI].t, down: fr[minI].t - fr[startI].t, up: fr[i].t - fr[minI].t, i0: startI, i1: i });
            state = "high"; hiMaxI = i; hiMaxV = v; lastHiI = i; minV = v; minI = i;
          }
        }
      });
      /* A rep has to have a descent. When a clip opens with the joint already at the bottom the state
         machine used to emit a sub-second "rep" with down = 0 (start and bottom on the same frame):
         that fragment is why the same clip counted 7 on one scan and 8 on the next. */
      /* Every filter below is counted, not silent. Two of them had already been caught deleting
         real reps (the rotation guard and the length filter), so the pass now reports what it threw
         away instead of quietly shortening the set. */
      var drop = { flat: 0, short: 0, nodescent: 0, lowvis: 0, travel: 0 };
      var kept = reps.filter(function (r) {
        /* A bottom under 25 degrees on a knee or an elbow is not a position a human reaches: the
           series has collapsed at the deepest point. That is a fault in the reading, not proof the
           rep did not happen, so the rep stays and is flagged deep instead of being deleted. It is
           the third filter caught deleting real reps, on his own clip and on the bench reference. */
        if (r.bottom < 15) { drop.flat++; c.deepN = (c.deepN || 0) + 1; return false; }
        if (r.bottom < 25) { r.deep = true; c.deepN = (c.deepN || 0) + 1; }
        if (r.dur < 0.6) { drop.short++; return false; }
        if (r.down < 0.15) { drop.nodescent++; return false; }
        if (repVis(c.name, r.i0, r.i1) < 0.5) { drop.lowvis++; return false; }
        return true;
      });
      /* A rep far longer than the set's own rhythm is flagged, not deleted: the start is now taken
         from the last frame at the top, which is the honest re-derivation, and if it still looks long
         the count keeps it and says so. Only a set where every rep is long is refused as broken. */
      if (kept.length >= 3) {
        var ds = kept.map(function (r) { return r.dur; }).sort(function (a, b) { return a - b; });
        var med = ds[Math.floor(ds.length / 2)];
        kept.forEach(function (r) { if (r.dur > med * 2.5) { r.long = true; c.longN = (c.longN || 0) + 1; } });
        if (kept.every(function (r) { return r.long; })) { c.broken = true; return []; }
      }
      var maxT = MAXTRAVEL[c.name] || 160, found = kept.length, impl = 0;
      kept = kept.filter(function (r) {
        var mx = -Infinity, mn = Infinity;
        for (var k = r.i0; k <= r.i1; k++) { var v = c.sm[k]; if (v == null) continue; if (v > mx) mx = v; if (v < mn) mn = v; }
        r.travel = (mx > mn) ? Math.round(mx - mn) : 0;
        if (r.travel > maxT) { impl++; drop.travel++; return false; }
        return true;
      });
      c.dropped = drop; c.found = found; c.implausible = impl; c.maxTravel = maxT;
      /* A series that keeps landing on angles the joint cannot reach is not tracking that joint at
         all. Judged on the shape of the whole set, not one reading: when more than a third of the
         cycles bottom out at an impossible angle the count is refused and the reason names the joint.
         Measured on the bench reference (two of three cycles bottom under 25 degrees, range 170) and
         on his clip (one of nine, range 174, count verified by hand at nine). */
      if (reps.length && (c.deepN || 0) / reps.length > 0.34) { c.unusable = true; return []; }
      if (found && impl / found > 0.5) { c.broken = true; return []; }
      return kept;
    };
    var best = null;
    cand.forEach(function (c) {
      var rp = c.turning ? [] : cycles(c);
      if (!best || rp.length > best.reps.length || (rp.length === best.reps.length && c.rom > best.c.rom)) best = { c: c, reps: rp };
    });
    var P = best ? best.c : null;
    if (P) {
      out.primary = { name: P.name, rom: P.rom, sm: P.sm, t: fr.map(function (f) { return f.t; }) };
      var reps = best.reps;
      var res = { name: P.name, count: reps.length, list: reps, rom: P.rom, turning: P.turning, bodyTurn: bodyTurn,
        side: P.side, vis: P.vis, sideSwitches: P.switches, readFrac: Math.round(P.readFrac * 100) / 100,
        dropped: P.dropped || null, longReps: P.longN || 0, deepReps: P.deepN || 0 };
      if (!reps.length) {
        res.reason = P.unusable ? ("مفصل " + P.name + " مش متتبَّع في الفيديو ده — القراية بتوصل لزوايا مستحيلة، فالعدد مش موثوق. صوّر من الجانب والجسم كله في الكادر.")
          : P.broken ? ("سلسلة الزاوية على " + P.name + " بتتحرك أكتر من اللي المفصل يقدر عليه (أكتر من " + P.maxTravel + "°) — دي قراية مكسورة مش عدد.")
          : P.turning ? ("المفصل اللي بنقيسه (" + P.name + ") مش ظاهر كفاية في جزء كبير من الفيديو، فمقدرناش نأكد دورة كاملة.")
          : P.rom < 25 ? ("المفصل اللي بنقيسه (" + P.name + ") اتحرك " + n0(P.rom) + "° بس — أقل من اللازم لعدّ عدّة.")
          : "مفيش دورة كاملة (نزول وطلوع) واضحة على " + P.name + " في الفيديو ده.";
      }
      if (reps.length) {
        var bs = reps.map(function (r) { return r.bottom; });
        var bavg = bs.reduce(function (s, v) { return s + v; }, 0) / bs.length;
        var sd = Math.sqrt(bs.reduce(function (s, v) { return s + (v - bavg) * (v - bavg); }, 0) / bs.length);
        res.avgDur = reps.reduce(function (s, r) { return s + r.dur; }, 0) / reps.length;
        res.avgBottom = bavg;
        res.consistency = Math.max(0, Math.min(100, 100 - sd / Math.max(10, P.rom) * 100 * 2));
        res.avgDown = reps.reduce(function (s, r) { return s + r.down; }, 0) / reps.length;
        res.avgUp = reps.reduce(function (s, r) { return s + r.up; }, 0) / reps.length;
        /* A hole between two reps wider than the set's own rhythm is a question, not a rest: twice now
           a real rep has been found by eye inside one. Report the window instead of leaving it to be
           noticed. */
        if (reps.length >= 2) {
          var durs = reps.map(function (r) { return r.dur; }).sort(function (a2, b2) { return a2 - b2; });
          var medRep = durs[Math.floor(durs.length / 2)];
          res.gaps = [];
          for (var gi = 1; gi < reps.length; gi++) {
            var g = reps[gi].t0 - reps[gi - 1].t1;
            if (g > medRep * 1.5) res.gaps.push({ from: Math.round(reps[gi - 1].t1 * 100) / 100, to: Math.round(reps[gi].t0 * 100) / 100, sec: Math.round(g * 100) / 100 });
          }
        }
        if (P.implausible) res.note = "شيلنا " + P.implausible + " عدّة سلسلتها مكسورة (حركة أكتر من " + P.maxTravel + "°).";
      }
      out.reps = res;
    } else {
      out.reps = { name: want || null, count: 0, list: [], rom: null, turning: false, side: null, vis: null,
        reason: !want
          ? "التمرين مش متسجل على الفيديو، فمش هنخمّن المفصل المسؤول. سجّل اسم التمرين ونعدّ تاني."
          : ("مفيش قراية كفاية لمفصل " + want + " في الفيديو ده — العدد مش مؤكد، ومش بنخمّن.") };
    }
    return out;
  }

  /* ---------- view ---------- */
  var CSS = "" +
    ".mpr-sheet{position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;background:rgba(3,7,18,.82);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);animation:mprFade .35s ease}" +
    ".mpr-sheet>.mpr{margin-top:auto;max-height:92vh;overflow:auto;border-radius:26px 26px 0 0;animation:mprUp .55s cubic-bezier(.2,.9,.25,1)}" +
    "@media(min-width:900px){.mpr-sheet>.mpr{margin:auto;width:min(980px,94vw);border-radius:26px}}" +
    ".mpr{direction:rtl;font-family:system-ui,-apple-system,'Segoe UI',Tahoma,sans-serif;color:#E5EEF9;padding:18px 16px 28px;background:radial-gradient(120% 80% at 80% -10%,rgba(56,189,248,.20),transparent 60%),radial-gradient(90% 70% at 0% 110%,rgba(34,197,94,.16),transparent 60%),#070D1A;border:1px solid rgba(56,189,248,.28);box-shadow:0 0 60px rgba(56,189,248,.18),inset 0 0 0 1px rgba(255,255,255,.03);box-sizing:border-box}" +
    ".mpr *{box-sizing:border-box}" +
    ".mpr-top{display:flex;align-items:center;justify-content:space-between;margin-bottom:14px}" +
    ".mpr-title{font-size:19px;font-weight:900;letter-spacing:.2px;display:flex;align-items:center;gap:8px}" +
    ".mpr-title i{display:inline-block;width:10px;height:10px;border-radius:50%;background:#22C55E;box-shadow:0 0 12px #22C55E;animation:mprPulse 1.6s infinite}" +
    ".mpr-x{border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.06);color:#fff;border-radius:12px;padding:6px 12px;font-size:15px;cursor:pointer}" +
    ".mpr-hero{display:grid;grid-template-columns:1.2fr 1fr;gap:12px;margin-bottom:12px}" +
    "@media(max-width:560px){.mpr-hero{grid-template-columns:1fr}}" +
    ".mpr-card{position:relative;border-radius:20px;padding:14px;background:linear-gradient(160deg,rgba(255,255,255,.07),rgba(255,255,255,.02));border:1px solid rgba(255,255,255,.09);overflow:hidden;opacity:0;transform:translateY(14px);animation:mprIn .6s cubic-bezier(.2,.9,.25,1) forwards;animation-delay:var(--d,0s)}" +
    ".mpr-card:before{content:'';position:absolute;inset:-1px;border-radius:inherit;background:conic-gradient(from var(--a,0deg),transparent 0 70%,rgba(56,189,248,.55) 85%,transparent 100%);-webkit-mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);padding:1px;animation:mprSpin 6s linear infinite;pointer-events:none}" +
    "@property --a{syntax:'<angle>';inherits:false;initial-value:0deg}" +
    ".mpr-h{font-size:13px;font-weight:800;color:#93C5FD;margin-bottom:10px;display:flex;align-items:center;gap:6px}" +
    ".mpr-big{font-size:74px;line-height:1;font-weight:900;color:#fff;text-shadow:0 0 28px rgba(56,189,248,.8),0 0 60px rgba(56,189,248,.35)}" +
    ".mpr-bigl{font-size:15px;font-weight:700;color:#BAE6FD;margin-top:4px}" +
    ".mpr-kv{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}" +
    ".mpr-chip{background:rgba(56,189,248,.12);border:1px solid rgba(56,189,248,.3);border-radius:12px;padding:6px 10px;font-size:12.5px;font-weight:700}" +
    ".mpr-chip b{color:#fff;font-size:15px;margin-inline-start:4px}" +
    ".mpr-ring{display:flex;align-items:center;gap:14px}" +
    ".mpr-ring svg{width:112px;height:112px;flex:none;filter:drop-shadow(0 0 10px var(--c,#22C55E))}" +
    ".mpr-ring .tr{stroke:rgba(255,255,255,.1)}.mpr-ring .fg{stroke:var(--c,#22C55E);stroke-linecap:round;transition:stroke-dashoffset 1.4s cubic-bezier(.2,.9,.25,1)}" +
    ".mpr-ring .num{font-size:25px;font-weight:900;fill:#fff}" +
    ".mpr-lbl{font-size:22px;font-weight:900;color:var(--c,#22C55E);text-shadow:0 0 14px var(--c,#22C55E)}" +
    ".mpr-note{font-size:12px;color:#94A3B8;line-height:1.55;margin-top:6px}" +
    ".mpr-tone-ok{--c:#22C55E}.mpr-tone-mid{--c:#FACC15}.mpr-tone-bad{--c:#F43F5E}" +
    ".mpr-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}" +
    "@media(max-width:700px){.mpr-grid{grid-template-columns:1fr}}" +
    ".mpr-wide{grid-column:1/-1}" +
    ".mpr-row{display:grid;grid-template-columns:112px 1fr 84px;gap:8px;align-items:center;margin:7px 0;font-size:12.5px}" +
    ".mpr-row .nm{font-weight:800;color:#E2E8F0;white-space:nowrap}" +
    ".mpr-bar{position:relative;height:12px;border-radius:8px;background:rgba(255,255,255,.07);overflow:hidden}" +
    ".mpr-bar i{position:absolute;top:0;bottom:0;border-radius:8px;width:0;background:linear-gradient(90deg,#0EA5E9,#38BDF8,#A7F3D0);box-shadow:0 0 12px rgba(56,189,248,.7);transition:width 1.1s cubic-bezier(.2,.9,.25,1)}" +
    ".mpr-bar.t i{background:linear-gradient(90deg,#F59E0B,#F43F5E);box-shadow:0 0 12px rgba(244,63,94,.6)}" +
    ".mpr-row .vl{text-align:left;direction:ltr;font-weight:900;color:#fff;white-space:nowrap}" +
    ".mpr-sub{font-size:11px;color:#94A3B8;font-weight:600}" +
    ".mpr-reps{display:flex;flex-direction:column;gap:6px;margin-top:10px}" +
    ".mpr-rep{display:grid;grid-template-columns:38px 1fr auto auto;gap:10px;align-items:center;padding:8px 10px;border-radius:14px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.07);cursor:pointer;font-size:12.5px;transition:background .2s,transform .2s}" +
    ".mpr-rep:hover,.mpr-rep:active{background:rgba(56,189,248,.16);transform:scale(1.01)}" +
    ".mpr-rep .n{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-weight:900;background:#0EA5E9;color:#031322;box-shadow:0 0 12px rgba(14,165,233,.8)}" +
    ".mpr-rep b{color:#fff}" +
    ".mpr-spark{width:100%;height:96px;display:block}" +
    ".mpr-spark .ln{fill:none;stroke:#38BDF8;stroke-width:2.4;stroke-linejoin:round;stroke-linecap:round;filter:drop-shadow(0 0 5px #38BDF8);stroke-dasharray:var(--len,2000);stroke-dashoffset:var(--len,2000);animation:mprDraw 2s ease-out .4s forwards}" +
    ".mpr-spark .dot{fill:#22C55E;filter:drop-shadow(0 0 6px #22C55E)}" +
    ".mpr-gauge{display:flex;gap:6px;margin-top:10px}" +
    ".mpr-gauge span{flex:1;height:14px;border-radius:7px;background:rgba(255,255,255,.08);transition:background .5s,box-shadow .5s}" +
    ".mpr-gauge span.on{box-shadow:0 0 14px currentColor}" +
    ".mpr-empty{padding:22px;text-align:center;color:#94A3B8;font-weight:700}" +
    ".mpr-foot{margin-top:12px;font-size:11.5px;color:#64748B;line-height:1.6}" +
    "@keyframes mprIn{to{opacity:1;transform:none}}" +
    "@keyframes mprUp{from{transform:translateY(60px);opacity:0}to{transform:none;opacity:1}}" +
    "@keyframes mprFade{from{opacity:0}to{opacity:1}}" +
    "@keyframes mprPulse{50%{transform:scale(1.5);opacity:.55}}" +
    "@keyframes mprSpin{to{--a:360deg}}" +
    "@keyframes mprDraw{to{stroke-dashoffset:0}}";

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function n0(v) { return Math.round(v); }
  function n1(v) { return (Math.round(v * 10) / 10).toFixed(1); }
  function injectCss() {
    if (document.getElementById(CSS_ID)) return;
    var s = document.createElement("style"); s.id = CSS_ID; s.textContent = CSS; document.head.appendChild(s);
  }
  function ring(pct, tone, caption) {
    var r = 46, C = 2 * Math.PI * r;
    return '<svg viewBox="0 0 112 112"><circle class="tr" cx="56" cy="56" r="' + r + '" fill="none" stroke-width="10"/>' +
      '<circle class="fg" cx="56" cy="56" r="' + r + '" fill="none" stroke-width="10" transform="rotate(-90 56 56)" stroke-dasharray="' + C.toFixed(1) +
      '" stroke-dashoffset="' + C.toFixed(1) + '" data-to="' + (C * (1 - pct / 100)).toFixed(1) + '"/>' +
      '<text class="num" x="56" y="63" text-anchor="middle" data-count="' + n0(pct) + '" data-suf="٪">0٪</text></svg>';
  }
  function spark(P, reps) {
    var W = 320, H = 96, pad = 8, t = P.t, v = P.sm;
    var idx = []; v.forEach(function (x, i) { if (x != null) idx.push(i); });
    if (idx.length < 2) return "";
    var t0 = t[0], t1 = t[t.length - 1] || 1, vmin = Infinity, vmax = -Infinity;
    idx.forEach(function (i) { vmin = Math.min(vmin, v[i]); vmax = Math.max(vmax, v[i]); });
    var X = function (tt) { return pad + (tt - t0) / Math.max(0.001, t1 - t0) * (W - 2 * pad); };
    var Y = function (a) { return pad + (1 - (a - vmin) / Math.max(1, vmax - vmin)) * (H - 2 * pad); };
    var d = idx.map(function (i, k) { return (k ? "L" : "M") + X(t[i]).toFixed(1) + " " + Y(v[i]).toFixed(1); }).join(" ");
    var dots = (reps || []).map(function (r) { return '<circle class="dot" cx="' + X(r.tBottom).toFixed(1) + '" cy="' + Y(r.bottom).toFixed(1) + '" r="4.5"/>'; }).join("");
    return '<svg class="mpr-spark" viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="none" data-t0="' + t0 + '" data-t1="' + t1 + '"><path class="ln" d="' + d + '" style="--len:' + Math.ceil(W * 3) + '"/>' + dots + "</svg>";
  }

  function build(S) {
    var h = "", d = 0, delay = function () { d += 0.09; return "--d:" + d.toFixed(2) + "s"; };
    if (!S.frames || S.frames < 3) return '<div class="mpr-empty">مفيش نتيجة تحليل لسه. دوس 🤖 تحليل الأول</div>';
    var R = S.reps, G = S.gravity, I = S.intensity;
    /* hero */
    h += '<div class="mpr-hero">';
    h += '<div class="mpr-card" style="' + delay() + '"><div class="mpr-h">🔁 ملخص العدّات</div>';
    if (R && R.count) {
      h += '<div class="mpr-big" data-count="' + R.count + '">0</div><div class="mpr-bigl">عدّة (' + esc(R.name) + ')</div><div class="mpr-kv">' +
        '<span class="mpr-chip">متوسط العدّة<b>' + n1(R.avgDur) + 'ث</b></span>' +
        '<span class="mpr-chip">نزول<b>' + n1(R.avgDown) + 'ث</b></span><span class="mpr-chip">طلوع<b>' + n1(R.avgUp) + 'ث</b></span>' +
        '<span class="mpr-chip">أعمق زاوية<b>' + n0(R.avgBottom) + '°</b></span>' +
        '<span class="mpr-chip">ثبات العدّات<b>' + n0(R.consistency) + '٪</b></span></div>';
      var cnt = [];
      if (R.dropped) {
        if (R.dropped.nodescent) cnt.push(R.dropped.nodescent + " من غير نزول");
        if (R.dropped.short) cnt.push(R.dropped.short + " أقصر من ٠.٦ ث");
        if (R.dropped.lowvis) cnt.push(R.dropped.lowvis + " المفصل مش باين");
        if (R.dropped.flat) cnt.push(R.dropped.flat + " أعمق من ٢٥°");
        if (R.dropped.travel) cnt.push(R.dropped.travel + " حركة مستحيلة");
      }
      if (R.longReps) cnt.push(R.longReps + " عدّة طويلة بشكل غريب");
      if (R.deepReps) cnt.push(R.deepReps + " عدّة المفصل مش مقروء في أعمق نقطة");
      if (cnt.length) h += '<div class="mpr-note">الفحص استبعد: ' + cnt.join(" · ") + ".</div>";
      if (R.gaps && R.gaps.length) h += '<div class="mpr-note">ممكن يكون فيه عدّة ناقصة: المسافة بين ' + n1(R.gaps[0].from) + ' و ' + n1(R.gaps[0].to) + ' ث أطول من إيقاع المجموعة (' + n1(R.gaps[0].sec) + ' ث).</div>';
    } else {
      h += '<div class="mpr-big">0</div><div class="mpr-bigl">مفيش عدّات واضحة</div><div class="mpr-note">' + ((R && R.reason) ? R.reason + " الزوايا والعزم تحت لسه شغالين. شوف الخطوات اللي فوق قبل ما تصوّر تاني." : "الحركة في الفيديو صغيرة أو الجسم مش باين كفاية. جرّب فيديو من الجنب والجسم كله باين.") + '</div>';
    }
    h += "</div>";
    h += '<div class="mpr-card mpr-tone-' + (G ? G.tone : "mid") + '" style="' + delay() + '"><div class="mpr-h">⚖️ خط الجاذبية</div>';
    if (G) {
      h += '<div class="mpr-ring">' + ring(G.insidePct, G.tone) + '<div><div class="mpr-lbl">' + G.label + '</div><div class="mpr-sub">مركز الثقل جوه قاعدة الرجلين في ' + n0(G.insidePct) + '٪ من الفيديو</div></div></div>' +
        '<div class="mpr-note">أبعد ميل: ' + n0(Math.abs(G.worst.off)) + '٪ من طول الجذع ' + (G.worst.off > 0 ? "لقدّام" : "لورا") + ' عند ' + n1(G.worst.t) + 'ث.</div>';
    } else h += '<div class="mpr-note">الرجلين مش باينين كفاية لحساب خط الجاذبية.</div>';
    h += "</div></div>";

    /* grid */
    h += '<div class="mpr-grid">';
    /* intensity */
    h += '<div class="mpr-card" style="' + delay() + '"><div class="mpr-h">🔥 شدة الحركة</div>';
    if (I) {
      var cols = ["#38BDF8", "#22C55E", "#FACC15", "#F43F5E"];
      h += '<div class="mpr-lbl" style="--c:' + cols[I.level] + '">' + I.label + '</div><div class="mpr-gauge">' +
        cols.map(function (c, i) { return '<span style="color:' + c + '" data-on="' + (i <= I.level ? 1 : 0) + '" data-bg="' + c + '"></span>'; }).join("") + "</div>" +
        '<div class="mpr-kv"><span class="mpr-chip">المتوسط<b>' + n1(I.avg) + '</b></span><span class="mpr-chip">القمة<b>' + n1(I.peak) + '</b></span></div>' +
        '<div class="mpr-note">السرعة بوحدة «طول الجذع في الثانية» عشان تتقارن بين الفيديوهات حتى لو الكاميرا بعيدة أو قريبة.</div>';
    } else h += '<div class="mpr-note">مفيش بيانات كفاية لحساب الشدة.</div>';
    h += "</div>";
    /* rep chart */
    h += '<div class="mpr-card" style="' + delay() + '"><div class="mpr-h">📈 منحنى ' + esc(S.primary ? S.primary.name : "الزاوية") + ' والعدّات</div>' +
      (S.primary ? spark(S.primary, R && R.list) : '<div class="mpr-note">مفيش منحنى.</div>') +
      '<div class="mpr-note">النقط الخضرا هي أعمق نقطة في كل عدّة. دوس على المنحنى للانتقال في الفيديو.</div></div>';
    /* angles */
    h += '<div class="mpr-card" style="' + delay() + '"><div class="mpr-h">📐 الزوايا (أقل / متوسط / أكبر)</div>';
    if (S.angles.length) {
      S.angles.forEach(function (a) {
        h += '<div class="mpr-row"><div class="nm">' + a.name + " " + SIDE[a.side] + '</div><div class="mpr-bar"><i data-l="' + (a.min / 180 * 100).toFixed(1) + '" data-w="' + ((a.max - a.min) / 180 * 100).toFixed(1) + '"></i></div><div class="vl">' + n0(a.min) + "–" + n0(a.max) + "°</div></div>";
      });
      h += '<div class="mpr-note">الشريط بيبين مدى الحركة من 0° لـ 180°. المتوسط: ' + S.angles.slice(0, 4).map(function (a) { return a.name + " " + SIDE[a.side] + " " + n0(a.avg) + "°"; }).join("، ") + "</div>";
    } else h += '<div class="mpr-note">المفاصل مش باينة كفاية.</div>';
    h += "</div>";
    /* torque */
    h += '<div class="mpr-card" style="' + delay() + '"><div class="mpr-h">🏋️ العزم على المفاصل (نسبي)</div>';
    if (S.torque.length) {
      var tmax = Math.max.apply(0, S.torque.map(function (q) { return q.peak; }));
      S.torque.slice().sort(function (a, b) { return b.peak - a.peak; }).forEach(function (q) {
        h += '<div class="mpr-row"><div class="nm">' + q.name + " " + SIDE[q.side] + '</div><div class="mpr-bar t"><i data-l="0" data-w="' + (q.peak / tmax * 100).toFixed(1) + '"></i></div><div class="vl">' + n0(q.peak) + '٪</div></div>';
      });
      var top = S.torque.reduce(function (m, q) { return q.peak > m.peak ? q : m; }, S.torque[0]);
      h += '<div class="mpr-note">أعلى حمل على ' + top.name + " " + SIDE[top.side] + " عند " + n1(top.peakT) + 'ث. العزم نسبي (ذراع العزم × وزن الجزء ÷ طول الجذع)، مش نيوتن متر، لأن وزن الجسم والحديد مش معروفين.</div>';
    } else h += '<div class="mpr-note">مفيش بيانات كفاية.</div>';
    h += "</div>";
    /* rep list */
    if (R && R.list.length) {
      h += '<div class="mpr-card mpr-wide" style="' + delay() + '"><div class="mpr-h">📋 تفاصيل كل عدّة (دوس للانتقال)</div><div class="mpr-reps">';
      R.list.forEach(function (r, i) {
        h += '<div class="mpr-rep" data-seek="' + r.tBottom.toFixed(2) + '"><span class="n">' + (i + 1) + '</span><span>من ' + n1(r.t0) + "ث لـ " + n1(r.t1) + 'ث</span><span>أعمق زاوية <b>' + n0(r.bottom) + '°</b></span><span>المدة <b>' + n1(r.dur) + 'ث</b></span></div>';
      });
      h += "</div></div>";
    }
    h += "</div>";
    h += '<div class="mpr-foot">الأرقام تقديرية من تحليل الفيديو على الجهاز، ومش بديل لتقييم المدرب. أفضل نتيجة بتيجي من فيديو جنبي والجسم كله باين.</div>';
    return h;
  }

  function animate(host) {
    var cnt = host.querySelectorAll("[data-count]");
    cnt.forEach(function (el) {
      var to = +el.getAttribute("data-count"), suf = el.getAttribute("data-suf") || "", t0 = performance.now(), dur = 1200;
      (function tick(now) {
        var k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        el.textContent = Math.round(to * e) + suf;
        if (k < 1) requestAnimationFrame(tick); else el.textContent = to + suf;
      })(t0);
    });
    setTimeout(function () {
      host.querySelectorAll(".fg").forEach(function (c) { c.setAttribute("stroke-dashoffset", c.getAttribute("data-to")); });
      host.querySelectorAll(".mpr-bar i").forEach(function (i) { i.style.insetInlineStart = i.getAttribute("data-l") + "%"; i.style.width = Math.max(2, +i.getAttribute("data-w")) + "%"; });
      host.querySelectorAll(".mpr-gauge span").forEach(function (s, k) {
        setTimeout(function () { if (s.getAttribute("data-on") === "1") { s.classList.add("on"); s.style.background = s.getAttribute("data-bg"); } }, k * 160);
      });
    }, 350);
  }

  function render(host, track, opts) {
    injectCss(); opts = opts || {};
    var S = summarize(track, opts);
    host.classList.add("mpr");
    host.innerHTML = '<div class="mpr-top"><div class="mpr-title"><i></i>نتيجة التحليل</div>' + (opts.onClose ? '<button class="mpr-x" data-x>✕ قفل</button>' : "") + "</div>" + build(S);
    /* the automatic mistake marking sits above everything else: one fault, the one that repeats
       most in the set, with the frame it happens on. mistakes.js reads the same measured series
       this panel was built from, and prints the counter's refusal when the series is refused. */
    try {
      if (window.MofitMistakes && MofitMistakes.section) {
        var mh = MofitMistakes.section(MofitMistakes.analyze(track, { exercise: opts.exercise }));
        if (mh) { var hero = host.querySelector(".mpr-hero"); if (hero) hero.insertAdjacentHTML("beforebegin", mh); else host.insertAdjacentHTML("afterbegin", mh); }
      }
    } catch (e) {}
    host.querySelectorAll("[data-mseek]").forEach(function (el) { el.onclick = function () { if (opts.onSeek) opts.onSeek(+el.getAttribute("data-mseek")); }; });
    var x = host.querySelector("[data-x]"); if (x) x.onclick = opts.onClose;
    host.querySelectorAll("[data-seek]").forEach(function (el) { el.onclick = function () { if (opts.onSeek) opts.onSeek(+el.getAttribute("data-seek")); }; });
    var sp = host.querySelector(".mpr-spark");
    if (sp) sp.onpointerdown = function (e) {
      var r = sp.getBoundingClientRect(), k = (e.clientX - r.left) / r.width;
      if (opts.onSeek) opts.onSeek(+sp.getAttribute("data-t0") + (+sp.getAttribute("data-t1") - +sp.getAttribute("data-t0")) * Math.max(0, Math.min(1, k)));
    };
    animate(host);
    return S;
  }
  var sheet = null;
  function close() { if (sheet) { sheet.remove(); sheet = null; } }
  function open(track, opts) {
    close(); injectCss(); opts = opts || {};
    sheet = document.createElement("div"); sheet.className = "mpr-sheet";
    var box = document.createElement("div"); sheet.appendChild(box);
    sheet.addEventListener("click", function (e) { if (e.target === sheet) close(); });
    document.body.appendChild(sheet);
    render(box, track, { onSeek: opts.onSeek, onClose: close, exercise: opts.exercise, exerciseAlt: opts.exerciseAlt });
    return summarize(track, opts);
  }
  window.MofitPoseResults = { summarize: summarize, render: render, open: open, close: close };
})();


/* ---- mistakes.js ---- */
;/* MOFIT automatic mistake marking (coach video tool).
   Finds the one fault that repeats most in a set and marks the frame where it happens.

   Where the numbers come from: the same measured joint series the rep counter uses
   (MofitPoseResults.summarize on the saved landmark frames). Nothing here guesses. A check
   either fires on a reading taken off that series, or it is named as not measured. A clip whose
   series is refused by the counter prints the counter's refusal instead of a fault, and a set
   with fewer than three readable reps prints nothing at all: "most common" is not a claim you
   can make from one rep.

   Limits this module states out loud, on the card, every time: the reading is a camera-plane
   joint angle at 5 to 6 frames per second, so a single frame is plus or minus 7 degrees and the
   thresholds below sit well clear of that. Bar path, elbow flare, back rounding and knee valgus
   are not in the series at all, so they are listed as not measured rather than dropped silently.

   API (window.MofitMistakes):
     analyze(track, opts)                -> finding (pure, testable)
     draw(ctx, W, H, track, finding, t)  -> paints the marker on the studio overlay canvas
     card(finding, onSeek)               -> DOM element for the studio
     section(finding)                    -> HTML for the results sheet
   opts: { exercise }   the tagged exercise name, same string the rep counter takes. */
(function () {
  "use strict";

  var TRIPLE = {
    "الركبة": [[23, 25, 27], [24, 26, 28]],
    "الكوع": [[11, 13, 15], [12, 14, 16]],
    "الورك": [[11, 23, 25], [12, 24, 26]]
  };
  var FAM = { "الركبة": "knee", "الكوع": "elbow", "الورك": "hip" };

  /* Thresholds. Every one of them is a spread between reps of the same set, never a single frame,
     and every one sits far above the plus or minus 7 degree single-frame reading error. */
  var MIN_REPS = 3;
  var DEPTH_SPREAD = 20;   /* degrees between the deepest and the shallowest rep bottom */
  var TOP_SPREAD = 22;     /* degrees between the highest and the lowest rep top */
  var FAST_DOWN_SEC = 0.55;
  var FAST_DOWN_RATIO = 0.5;

  var NAME = {
    knee: { depth: "العمق مش ثابت", top: "الوقفة فوق مش ثابتة", tempo: "نزول سريع من غير تحكم" },
    elbow: { depth: "الرجوع مش كامل كل عدّة", top: "القفل فوق مش ثابت", tempo: "نزول سريع من غير تحكم" },
    hip: { depth: "مدى الحركة مش ثابت", top: "الوقوف مش ثابت", tempo: "نزول سريع من غير تحكم" }
  };
  var FIX = {
    knee: {
      depth: "انزل لنفس العمق كل عدّة: علّم على النقطة اللي وصلتها في أعمق عدّة، وكل عدّة تنزل لها.",
      top: "قف لنفس الطول كل عدّة، مش عدّة كاملة وعدّة ناقصة.",
      tempo: "انزل بتحكم في حوالي ثانيتين، من غير ما تسيب الوزن ينزل بسرعة."
    },
    elbow: {
      depth: "رجّع البار لنفس النقطة كل عدّة، مش عدّة لصدرك وعدّة نص الطريق.",
      top: "اقفل الكوع لنفس الطول كل عدّة قبل العدّة اللي بعدها.",
      tempo: "انزل بتحكم في حوالي ثانيتين، من غير ما تسيب الوزن ينزل بسرعة."
    },
    hip: {
      depth: "انزل لنفس النقطة كل عدّة، مش عدّة كاملة وعدّة نص.",
      top: "اقف كامل في آخر كل عدّة، مش نص وقفة.",
      tempo: "انزل بتحكم، من غير ما تسيب الوزن يشدّك لتحت."
    }
  };
  var BLIND = {
    knee: "مسار الركبة على الجنب، ثبات الكعب، تقويس الضهر",
    elbow: "مسار البار، فتح الكوع، تقويس الضهر",
    hip: "تقويس الضهر، البار بعيد عن الجسم، مسار الركبة"
  };

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function med(a) { var v = a.filter(function (x) { return x != null; }).sort(function (x, y) { return x - y; }); return v.length ? v[Math.floor(v.length / 2)] : 0; }
  function r0(v) { return Math.round(v); }
  function f1(v) { return (Math.round(v * 10) / 10).toFixed(1); }

  function frameNear(track, t) {
    var fr = (track && track.frames) || [];
    if (!fr.length) return null;
    var lo = 0, hi = fr.length - 1;
    while (lo < hi) { var mid = (lo + hi + 1) >> 1; if (fr[mid].t <= t) lo = mid; else hi = mid - 1; }
    return fr[lo];
  }

  /* ---------- the analysis ---------- */
  function analyze(track, opts) {
    opts = opts || {};
    var R = window.MofitPoseResults;
    if (!R || !R.summarize) return null;
    if (!track || !track.frames || !track.frames.length) return { ok: false, why: "مفيش تحليل للفيديو ده لسه." };
    var S = null;
    try { S = R.summarize(track, { exercise: opts.exercise || "" }); } catch (e) { S = null; }
    if (!S) return { ok: false, why: "التحليل مقدرش يقرا الفيديو ده." };
    var RR = S && S.reps;
    if (!RR || !RR.count) return { ok: false, why: (RR && RR.reason) || "مفيش عدّات مقروءة في الفيديو ده." };
    var list = RR.list || [];
    if (list.length < MIN_REPS)
      return { ok: false, why: "المجموعة فيها " + list.length + " عدّة مقروءة بس — مش هنقول \"غلطة متكررة\" من أقل من " + MIN_REPS + ".", count: list.length };

    var joint = RR.name || "";
    var fam = FAM[joint] || "elbow";
    var P = S.primary || null;
    var checks = [];
    var baseNote = "", bandNote = "", bSpread = 0, bottoms = [];
    /* A rep the counter flagged as deep (bottom under 25 degrees on a knee or an elbow) is a
       collapsed reading, not a position a human reached, so it is left out of the comparison and
       named. Including it printed "the deepest rep went to 16 degrees" on his own bench clip,
       which is exactly the undefendable number this tool must never show. */
    var clean = [];
    list.forEach(function (r, i) { if (!r.deep) clean.push(i); });

    /* top of every rep, read off the same smoothed series the counter used */
    var tops = list.map(function (r) {
      var mx = -Infinity, ti = r.i1;
      if (P && P.sm) for (var k = r.i0; k <= r.i1; k++) { var v = P.sm[k]; if (v != null && v > mx) { mx = v; ti = k; } }
      return { v: isFinite(mx) ? mx : null, t: (P && P.t) ? P.t[ti] : r.t1, i: ti };
    });

    /* How much the series moves between two samples at an extreme. The clip is sampled at 5 to 6
       frames per second, so the true bottom or top sits somewhere between two samples and the
       reading can miss it by about half a step. A difference between reps that is not clearly
       bigger than that step is measurement, not technique, and it must not become a fault: on a
       coach's own demo clip a hair-trigger fault costs more than a missed one. */
    var stepAt = function (idx) {
      if (!P || !P.sm) return 0;
      var v = P.sm[idx], a = P.sm[idx - 1], b = P.sm[idx + 1];
      if (v == null) return 0;
      var d = 0;
      if (a != null) d = Math.max(d, Math.abs(v - a));
      if (b != null) d = Math.max(d, Math.abs(v - b));
      return d;
    };
    var botIdx = list.map(function (r) { var bi = r.i0, bv = Infinity; if (P && P.sm) for (var k = r.i0; k <= r.i1; k++) { var v = P.sm[k]; if (v != null && v < bv) { bv = v; bi = k; } } return bi; });
    var cleanSteps = [];
    clean.forEach(function (i) { cleanSteps.push(stepAt(botIdx[i])); });
    var medStep = med(cleanSteps);

    /* The true turning point of a rep sits between two samples. A parabola through the three samples
       around the raw extreme estimates where the joint actually turned and how deep it got, which is
       finer resolution than the frame rate without inventing data. The fit is only used when its
       vertex lands between the samples and in a range a joint can reach; otherwise the raw reading
       stands and says so. `sharp` is how far the vertex sits below the raw minimum: a sharp turn is
       read closely, a flat bottom is not. */
    /* One rep's bottom, as the tracker reads it. A single frame is worth ±7, but the number that
     matters here is how far the bottom of the SAME depth lands rep to rep: resampling a coach's own
     bench set (six copies of his deepest rep, so the depth never changes) moved the reported bottom
     by ±10 to ±15 degrees. The card states this number, so it has to be the rep-level one. */
  var SIGMA = 12;
    /* Below this a difference is not called at all. The noise test on a coach's own bench set
       showed a set that never changed depth producing spreads of 23 to 43 degrees, so only a
       gross difference (a half rep, a collapsed lock) clears the tracker at this frame rate. */
    var GROSS = 40;
    var refine = function (idx, rep) {
      if (!P || !P.sm) return { v: null, sharp: 0, ok: false };
      /* both neighbours have to belong to this rep: at the very first or last sample of a rep the
         neighbour is the adjacent rep's top, and a parabola across that boundary invents a bottom */
      if (rep && (idx <= rep.i0 || idx >= rep.i1)) return { v: null, sharp: 0, ok: false };
      var y0 = P.sm[idx - 1], y1 = P.sm[idx], y2 = P.sm[idx + 1];
      if (y1 == null) return { v: null, sharp: 0, ok: false };
      if (y0 == null || y2 == null) return { v: y1, sharp: 0, ok: false };
      var a = (y0 + y2) / 2 - y1, b = (y2 - y0) / 2;
      if (Math.abs(a) < 1e-6) return { v: y1, sharp: 0, ok: false };
      var dx = -b / (2 * a);
      if (dx < -1 || dx > 1) return { v: y1, sharp: Math.abs(a), ok: false };
      var v = y1 - (b * b) / (4 * a);
      if (!isFinite(v) || v < 0 || v > 180) return { v: y1, sharp: Math.abs(a), ok: false };
      return { v: v, sharp: Math.abs(a), ok: true };
    };
    /* Uncertainty of each rep's bottom: a fitted vertex is worth about one frame reading, while an
       unfitted bottom is only good to half a step between samples. The guard is twice the larger of
       the two, so a difference has to be bigger than the measurement can explain. */
    var botU = list.map(function (r, i) {
      var f = refine(botIdx[i], list[i]);
      return f.ok ? SIGMA : Math.max(SIGMA, stepAt(botIdx[i]) / 2);
    });
    var botVal = list.map(function (r, i) {
      var f = refine(botIdx[i], list[i]);
      return f.v != null ? f.v : r.bottom;
    });
    var uMed = med(clean.map(function (i) { return botU[i]; }));
    var stepGuard = Math.max(14, uMed * 2);

    /* ---------- the band, measured on this clip instead of assumed ----------
       A fixed plus or minus 7 degrees was a guess about the tracker, and the test proved it: with
       that guard a set whose depth never changed still fired 3 times out of 8. So the clip is
       re-measured with its own landmark jitter put back (5-frame residual on the arms and hips,
       which is how much the tracker wanders between neighbouring samples), and a check only fires
       if the same spread shows up in most of the resamples. If it does not, the card says the
       difference is inside the reading's own wobble and names the band. */
    var NOISE = (function () {
      var idx = [11, 12, 13, 14, 15, 16, 23, 24], sx = [], sy = [];
      idx.forEach(function (j) {
        [0, 1].forEach(function (c) {
          var v = [], i, ok = true;
          for (i = 0; i < track.frames.length; i++) { var p = track.frames[i].lms && track.frames[i].lms[j]; if (!p) { ok = false; break; } v.push(p[c]); }
          if (!ok || v.length < 7) return;
          var res = [];
          for (i = 2; i < v.length - 2; i++) { var m = (v[i - 2] + v[i - 1] + v[i] + v[i + 1] + v[i + 2]) / 5; res.push(v[i] - m); }
          var sd = 0; res.forEach(function (d) { sd += d * d; }); sd = Math.sqrt(sd / Math.max(1, res.length));
          (c ? sy : sx).push(sd);
        });
      });
      return { x: med(sx) || 0, y: med(sy) || 0 };
    })();
    var seeded = function (a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
    var gaussOf = function (r) { var u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.283185307 * v); };
    var jittered = function (k, seed) {
      var r = seeded(seed), out = [];
      track.frames.forEach(function (f) {
        out.push({ t: f.t, lms: f.lms.map(function (p) { return [p[0] + k * gaussOf(r) * NOISE.x, p[1] + k * gaussOf(r) * NOISE.y, p[2]]; }) });
      });
      return { fps: track.fps, ar: track.ar, frames: out, errors: 0, series: [] };
    };
    /* the same two spreads read off any measured set, so a resample is compared like for like */
    var spreadOf = function (S2) {
      var R2 = S2 && S2.reps, L2 = (R2 && R2.list) || [], P2 = S2 && S2.primary;
      if (!P2 || !P2.sm || L2.length < MIN_REPS) return null;
      var c2 = [], i;
      for (i = 0; i < L2.length; i++) if (!L2[i].deep) c2.push(i);
      if (c2.length < MIN_REPS) return null;
      var botAt = function (r) { var k = r.i0, bv = Infinity; for (var j = r.i0; j <= r.i1; j++) { var v = P2.sm[j]; if (v != null && v < bv) { bv = v; k = j; } } return k; };
      var rf2 = function (k, r) {
        if (!r || k <= r.i0 || k >= r.i1) return { v: null, ok: false };
        var y0 = P2.sm[k - 1], y1 = P2.sm[k], y2 = P2.sm[k + 1];
        if (y1 == null || y0 == null || y2 == null) return { v: y1 == null ? null : y1, ok: false };
        var a = (y0 + y2) / 2 - y1, b = (y2 - y0) / 2;
        if (Math.abs(a) < 1e-6) return { v: y1, ok: false };
        var dx = -b / (2 * a);
        if (dx < -1 || dx > 1) return { v: y1, ok: false };
        var vv = y1 - (b * b) / (4 * a);
        if (!isFinite(vv) || vv < 0 || vv > 180) return { v: y1, ok: false };
        return { v: vv, ok: true };
      };
      var bv = c2.map(function (i) { var f = rf2(botAt(L2[i]), L2[i]); return f.v != null ? f.v : L2[i].bottom; });
      var tv2 = c2.map(function (i) { var r = L2[i], mx = -Infinity; for (var j = r.i0; j <= r.i1; j++) { var v = P2.sm[j]; if (v != null && v > mx) mx = v; } return isFinite(mx) ? mx : null; }).filter(function (v) { return v != null; });
      return { b: Math.max.apply(null, bv) - Math.min.apply(null, bv), t: tv2.length >= MIN_REPS ? Math.max.apply(null, tv2) - Math.min.apply(null, tv2) : 0 };
    };
    var K = 8, HOLD = 7;
    var gate = function (key, thr) {
      /* timing is a clock, not a landmark reading, so landmark jitter cannot move it */
      if (key === "tempo") return { ok: K, of: K, pass: true };
      var hit = 0;
      for (var s = 1; s <= K; s++) {
        var S2 = null;
        try { S2 = R.summarize(jittered(1, s * 7919), { exercise: opts.exercise || "" }); } catch (e) { S2 = null; }
        var sp = spreadOf(S2);
        if (!sp) continue;
        if (key === "depth" && sp.b >= thr) hit++;
        if (key === "top" && sp.t >= thr) hit++;
      }
      return { ok: hit, of: K, pass: hit >= HOLD };
    };
    var tStepG = 0;

    /* 1. the bottom of every rep is not the same depth.
       A rep the counter flagged as deep (bottom under 25 degrees on a knee or an elbow) is a
       collapsed reading, not a position a human reached, so it is left out of the comparison and
       named. Including it printed "the deepest rep went to 16 degrees" on his own bench clip,
       which is exactly the undefendable number this tool must never show. */
    var skipped = list.length - clean.length;
    if (skipped) baseNote = (baseNote ? baseNote + " " : "") + (skipped === 1 ? "عدّة واحدة" : skipped + " عدّات") + " قرايتها مش متتبَّعة (نزلت لزاوية مستحيلة) فمش داخلة في المقارنة.";
    var bottoms = clean.map(function (i) { return botVal[i]; });
    if (bottoms.length >= MIN_REPS) {
      var bMin = Math.min.apply(null, bottoms), bMax = Math.max.apply(null, bottoms);
      var bSpread = bMax - bMin, bMed = med(bottoms), rom = RR.rom || 0;
      if (bSpread >= Math.max(GROSS, DEPTH_SPREAD, stepGuard) && (!rom || bSpread / rom >= 0.15)) {
        var shallow = clean[0];
        clean.forEach(function (i) { if (botVal[i] > botVal[shallow]) shallow = i; });
        /* counted against the deepest rep, which is the coach's own best rep in that set, and only
           when the gap is bigger than the sampling step: "did not get as low as your deepest rep"
           is a statement about the set, while "differs from the median" would also count the
           deepest rep as the odd one out. */
        var dGuard = Math.max(12, uMed * 2);
        var hitD = clean.filter(function (i) { return botVal[i] - bMin > dGuard; });
        checks.push({
          key: "depth", n: hitD.length, label: NAME[fam].depth, fix: FIX[fam].depth, pri: 1,
          rep: shallow,
          detail: "أعمق عدّة نزلت لـ" + r0(bMin) + "°، والعدّة " + (shallow + 1) + " نزلت لـ" + r0(bMax) + "° بس (" + r0(bSpread) + "° فرق)."
        });
      } else if (bSpread > 0) {
        /* kept aside: it only belongs on the card when nothing else fired, otherwise it reads as a
           contradiction next to a named fault */
        bandNote = "العدّات نزلت لزوايا مختلفة بفرق " + r0(bSpread) + "°، وأقل من " + GROSS + "° مش مقاس بالدقة دي (قراية الكاميرا نفسها ±" + r0(uMed) + "°) — مش هنسمّيه غلطة.";
      }
    }

    /* 2. the top of every rep is not the same height */
    var tv = clean.map(function (i) { return tops[i].v; }).filter(function (v) { return v != null; });
    if (tv.length >= MIN_REPS) {
      var tMin = Math.min.apply(null, tv), tMax = Math.max.apply(null, tv), tSpread = tMax - tMin, tMed = med(tv);
      var tStep = med(clean.map(function (i) { return tops[i].v != null ? stepAt(tops[i].i) : 0; }));
      tStepG = tStep;
      if (tSpread >= Math.max(GROSS, TOP_SPREAD, tStep * 2)) {
        var lowTop = clean[0], lowV = Infinity;
        clean.forEach(function (i) { if (tops[i].v != null && tops[i].v < lowV) { lowV = tops[i].v; lowTop = i; } });
        var hitT = clean.filter(function (i) { return tops[i].v != null && Math.abs(tops[i].v - tMed) >= Math.max(10, tSpread * 0.25); });
        checks.push({
          key: "top", n: hitT.length, label: NAME[fam].top, fix: FIX[fam].top, pri: 2,
          rep: lowTop,
          detail: "أعلى قفل " + r0(tMax) + "°، والعدّة " + (lowTop + 1) + " وقفت عند " + r0(lowV) + "° (" + r0(tSpread) + "° فرق)."
        });
      }
    }

    /* 3. a rep dropped much faster than the rest of the set */
    var downs = list.map(function (r) { return r.down; });
    var dMed = med(downs);
    var fast = [];
    list.forEach(function (r, i) { if (r.down <= Math.max(0.3, dMed * FAST_DOWN_RATIO) && r.down < FAST_DOWN_SEC) fast.push(i); });
    if (fast.length >= 2 || (fast.length === 1 && list.length <= 4)) {
      var worst = fast.reduce(function (a, i) { return list[i].down < list[a].down ? i : a; }, fast[0]);
      checks.push({
        key: "tempo", n: fast.length, label: NAME[fam].tempo, fix: FIX[fam].tempo, pri: 3,
        rep: worst,
        detail: "العدّة " + (worst + 1) + " نزلت في " + f1(list[worst].down) + "ث، ومتوسط نزول المجموعة " + f1(dMed) + "ث."
      });
    }

    /* every check has to survive the clip's own noise before it is allowed to name a fault */
    var dropped = [];
    checks = checks.filter(function (c) {
      var thr = c.key === "depth" ? Math.max(GROSS, stepGuard) : c.key === "top" ? Math.max(GROSS, tStepG * 2) : 0;
      var g = gate(c.key, thr);
      c.gate = g;
      if (!g.pass) dropped.push(c);
      return g.pass;
    });
    if (!checks.length && bandNote) baseNote = (baseNote ? baseNote + " " : "") + bandNote;
    if (dropped.length) baseNote = (baseNote ? baseNote + " " : "") + "شفنا فرق في " + dropped.map(function (c) { return c.label; }).join(" و") + " بس ما ثبتش لما أعدنا القياس بنفس اهتزاز التراكينج — مش هنسمّيه غلطة.";

    var base = {
      ok: true, count: list.length, joint: joint, side: RR.side || "يمين", rom: rom,
      blind: BLIND[fam] + "، وأي حاجة برة مستوى الكاميرا",
      checked: "العمق، ثبات القفل، سرعة النزول — والفروق أقل من " + GROSS + "° مش مقاسة بالدقة دي (قراية الكاميرا ±" + r0(uMed) + "°)", version: 2
    };
    if (baseNote) base.note = baseNote;
    if (!checks.length) {
      base.mark = null;
      base.why = "مفيش غلطة متكررة في اللي بنقيسه: العمق فرقه " + (bottoms.length >= MIN_REPS ? r0(bSpread) + "°" : "مش مقاس") + "، والقفل " + (tv.length ? r0(Math.max.apply(null, tv) - Math.min.apply(null, tv)) + "°" : "—") + "، والنزول منتظم.";
      return base;
    }
    checks.sort(function (a, b) { return (b.n - a.n) || (a.pri - b.pri); });
    var win = checks[0], r = list[win.rep];
    base.finding = { key: win.key, label: win.label, fix: win.fix, detail: win.detail, n: win.n };
    base.others = checks.slice(1).map(function (c) { return { label: c.label, n: c.n, rep: c.rep + 1 }; });
    base.mark = {
      n: win.rep + 1, t0: r.t0, t1: r.t1, tBottom: r.tBottom,
      joint: joint, side: base.side, key: win.key, label: win.label
    };
    return base;
  }

  /* ---------- drawing on the overlay canvas ---------- */
  function draw(ctx, W, H, track, M, t) {
    var mk = M && M.mark;
    if (!mk || !track) return;
    if (t < mk.t0 - 0.25 || t > mk.t1 + 0.25) return;
    var f = frameNear(track, t);
    if (!f || !f.lms) return;
    var tri = (TRIPLE[mk.joint] || [])[mk.side === "شمال" ? 0 : 1];
    if (!tri) return;
    var P = function (i) { var p = f.lms[i]; if (!p) return null; var v = p[2] == null ? 1 : p[2]; return v >= 0.3 ? { x: p[0] * W, y: p[1] * H } : null; };
    var a = P(tri[0]), v = P(tri[1]), b = P(tri[2]);
    if (!v) return;
    var R = Math.max(22, W * 0.05);
    var RED = "#F43F5E", DARK = "rgba(10,16,32,.86)";
    ctx.save();
    ctx.lineCap = "round";
    /* the arc across the measured joint */
    if (a && b) {
      var a1 = Math.atan2(a.y - v.y, a.x - v.x), a2 = Math.atan2(b.y - v.y, b.x - v.x);
      var d = a2 - a1;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      ctx.strokeStyle = RED; ctx.lineWidth = Math.max(3, W * 0.007);
      ctx.shadowColor = "rgba(244,63,94,.75)"; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.arc(v.x, v.y, R, a1, a1 + d, d < 0); ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(244,63,94,.55)"; ctx.lineWidth = Math.max(1.5, W * 0.003);
      ctx.setLineDash([5, 6]);
      ctx.beginPath(); ctx.moveTo(v.x, v.y); ctx.lineTo(a.x, a.y); ctx.moveTo(v.x, v.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.setLineDash([]);
    }
    /* ring on the joint itself */
    ctx.fillStyle = RED; ctx.shadowColor = "rgba(244,63,94,.9)"; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.arc(v.x, v.y, Math.max(5, W * 0.009), 0, 7); ctx.fill();
    ctx.shadowBlur = 0;

    /* the callout: two short lines, sized to the frame, because the studio shows a portrait clip
       in a narrow column and a single long line ran off the edge of the canvas */
    var fs = Math.max(13, Math.round(W * 0.030));
    var FONT = function (z) { return "800 " + z + "px system-ui,-apple-system,'Segoe UI',Tahoma,sans-serif"; };
    ctx.direction = "rtl"; ctx.textAlign = "right"; ctx.textBaseline = "middle";
    ctx.font = FONT(fs);
    var maxW = W * 0.88;
    var L1 = "غلطة " + mk.n, L2 = mk.label;
    var w1 = ctx.measureText(L1).width, w2 = ctx.measureText(L2).width;
    while (fs > 11 && Math.max(w1, w2) + fs * 2 > maxW) { fs -= 1; ctx.font = FONT(fs); w1 = ctx.measureText(L1).width; w2 = ctx.measureText(L2).width; }
    var lines = [L1];
    if (w2 + fs * 2 <= maxW) lines.push(L2);
    var lh = fs * 1.32, padX = fs * 0.5, padY = fs * 0.36;
    var bw = Math.min(maxW, Math.max.apply(null, lines.map(function (t) { return ctx.measureText(t).width; })) + padX * 2);
    var bh = lh * lines.length + padY * 2;
    var bx = Math.min(W - bw - 4, Math.max(4, v.x - bw / 2));
    var by = v.y - R - bh - fs * 0.7;
    if (by < 4) by = Math.min(H - bh - 4, v.y + R + fs * 0.7);
    ctx.fillStyle = DARK;
    ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, Math.min(12, bh / 2)); ctx.fill();
    ctx.strokeStyle = "rgba(244,63,94,.85)"; ctx.lineWidth = Math.max(1.5, W * 0.0025); ctx.stroke();
    ctx.fillStyle = "#FEE2E2";
    lines.forEach(function (t, i) { ctx.fillText(t, bx + bw - padX, by + padY + lh * (i + 0.5)); });
    /* leader line from the box down to the joint */
    ctx.strokeStyle = "rgba(244,63,94,.8)"; ctx.lineWidth = Math.max(1.5, W * 0.0025);
    ctx.beginPath();
    var lx = Math.min(bx + bw - padX, Math.max(bx + padX, v.x));
    ctx.moveTo(lx, by + (by < v.y ? bh : 0));
    ctx.lineTo(v.x, v.y - Math.max(6, W * 0.009));
    ctx.stroke();
    ctx.restore();
  }

  /* ---------- studio card ---------- */
  var CSS_ID = "mm-css";
  function css() {
    if (document.getElementById(CSS_ID)) return;
    var s = document.createElement("style"); s.id = CSS_ID;
    s.textContent =
      ".mm-card{direction:rtl;font-family:system-ui,-apple-system,'Segoe UI',Tahoma,sans-serif;margin:8px 10px 2px;padding:12px 13px;border-radius:16px;background:linear-gradient(160deg,rgba(244,63,94,.13),rgba(255,255,255,.03));border:1px solid rgba(244,63,94,.38);color:#E5EEF9;text-align:right;box-shadow:0 0 24px rgba(244,63,94,.14)}" +
      ".mm-h{font-size:11.5px;font-weight:800;color:#FDA4AF;letter-spacing:.2px;display:flex;align-items:center;gap:6px;justify-content:flex-start;direction:rtl}" +
      ".mm-nm{font-size:16.5px;font-weight:900;color:#fff;margin:6px 0 3px;line-height:1.3}" +
      ".mm-dt{font-size:12.5px;color:#CBD5E1;line-height:1.6}" +
      ".mm-fx{font-size:12.5px;color:#FDE68A;line-height:1.6;margin-top:6px}" +
      ".mm-ot{font-size:11.5px;color:#94A3B8;margin-top:6px;line-height:1.55}" +
      ".mm-bl{font-size:11px;color:#64748B;margin-top:8px;line-height:1.55;border-top:1px dashed rgba(148,163,184,.25);padding-top:7px}" +
      ".mm-go{margin-top:9px;border:1px solid rgba(244,63,94,.5);background:rgba(244,63,94,.16);color:#fff;border-radius:11px;padding:7px 12px;font-size:12.5px;font-weight:800;font-family:inherit;cursor:pointer}" +
      ".mm-sec{direction:rtl;margin-bottom:12px;padding:14px;border-radius:20px;background:linear-gradient(160deg,rgba(244,63,94,.14),rgba(255,255,255,.02));border:1px solid rgba(244,63,94,.4);text-align:right;font-family:system-ui,-apple-system,'Segoe UI',Tahoma,sans-serif}" +
      ".mm-sec .mm-h{font-size:12px}" +
      ".mm-sec .mm-nm{font-size:20px}" +
      ".mm-sec .mm-dt,.mm-sec .mm-fx{font-size:13.5px}";
    document.head.appendChild(s);
  }

  function body(M) {
    if (!M) return "";
    if (!M.ok) return '<div class="mm-dt">' + esc(M.why) + "</div>";
    var h = "";
    if (!M.mark) {
      h += '<div class="mm-nm" style="color:#A7F3D0">مفيش غلطة متكررة</div>';
      h += '<div class="mm-dt">' + esc(M.why) + "</div>";
    } else {
      h += '<div class="mm-nm">' + esc(M.finding.label) + "</div>";
      h += '<div class="mm-dt">' + esc(M.finding.detail) + " · في " + M.finding.n + " من " + M.count + " عدّات.</div>";
      h += '<div class="mm-fx">اللي تعمله: ' + esc(M.finding.fix) + "</div>";
    }
    if (M.others && M.others.length) h += '<div class="mm-ot">وكان كمان: ' + M.others.map(function (o) { return esc(o.label) + " في " + o.n + " عدّة"; }).join(" · ") + "</div>";
    if (M.note) h += '<div class="mm-ot">' + esc(M.note) + "</div>";
    h += '<div class="mm-bl">اللي بنقيسه: ' + esc(M.checked) + " على مفصل " + esc(M.joint) + ". مش مقيس هنا: " + esc(M.blind) + ". القراية زاوية على مستوى الكاميرا، فالفريم الواحد فيها ±٧°.</div>";
    return h;
  }

  function card(M, onSeek) {
    css();
    var el = document.createElement("div");
    el.className = "mm-card";
    el.innerHTML = '<div class="mm-h">🎯 أشهر غلطة في المجموعة</div>' + body(M);
    if (M && M.ok && M.mark && onSeek) {
      var b = document.createElement("button");
      b.className = "mm-go";
      b.textContent = "شوف العدّة " + M.mark.n + " عند " + f1(M.mark.tBottom) + "ث";
      b.onclick = function () { onSeek(M.mark.tBottom); };
      el.appendChild(b);
    }
    return el;
  }

  function section(M) {
    if (!M) return "";
    return '<div class="mm-sec"><div class="mm-h">🎯 أشهر غلطة في المجموعة</div>' + body(M) +
      (M.ok && M.mark ? '<button class="mm-go" data-mseek="' + M.mark.tBottom + '">شوف العدّة ' + M.mark.n + " عند " + f1(M.mark.tBottom) + "ث</button>" : "") +
      "</div>";
  }

  /* analyze runs a noise resample, so the same track is not measured twice for the same view */
  var memo = typeof WeakMap === "function" ? new WeakMap() : null;
  var cached = function (track, opts) {
    var ex = (opts && opts.exercise) || "";
    if (!memo || !track || typeof track !== "object") return analyze(track, opts);
    var hit = memo.get(track);
    if (hit && hit.ex === ex) return hit.M;
    var M = analyze(track, opts);
    memo.set(track, { ex: ex, M: M });
    return M;
  };
  window.MofitMistakes = { analyze: cached, draw: draw, card: card, section: section, version: "miss5-20261210" };
})();


/* ---- supps.js ---- */
;/* ======================================================================
   Mofit — Supplements (المكملات)
   Coach picks supplements per client; the client sees only those, with
   doses computed from their latest logged body weight.

   Dosing rules (safety-first):
   - mode "kg":   dose = perKg × weight, rounded, clamped to [min, max].
                  Used only where the literature doses by body weight
                  (creatine, caffeine, HMB, whey, sodium bicarbonate).
   - mode "fixed": one adult dose regardless of weight. Used for vitamins,
                  minerals and amino acids whose evidence / ULs are per day,
                  not per kg (vit A, E, D, selenium, boron, zinc, Mg, NAC,
                  taurine, glycine, leucine…).
   - cap: hard ceiling for the SUPPLEMENT dose. For nutrients with a UL we
          use the stricter of IOM (US) and EFSA (EU). Food intake adds to
          the UL for A, selenium, zinc, boron, calcium, so a warning shows
          once the supplement alone passes 60% of the cap.
   Coach overrides are blocked above the cap.
   ====================================================================== */

const SUPP_CATS = [["perf","⚡ أداء وعضلات"],["amino","🧬 أحماض أمينية"],["vit","🍊 فيتامينات"],["min","🪨 معادن"],["other","🌿 أخرى"]];

/* unit: g | mg | µg.  ev: A = strong, B = moderate, C = weak/limited */
const SUPPS = [
  /* ---------- performance (weight-based where evidence supports) ---------- */
  {k:"creatine", cat:"perf", ar:"كرياتين مونوهيدرات", en:"Creatine monohydrate", mode:"kg", perKg:0.03, unit:"g", round:0.5, min:3, max:5, cap:10, ev:"A",
    when:"يومياً في أي وقت، مع وجبة", how:"اختياري: تحميل {load} جم/يوم مقسمة على 4 جرعات لمدة 5–7 أيام، بعدها الجرعة اليومية",
    load:0.3, caution:"ممنوع مع مرض كلى. ممكن يزود الوزن 1–2 كجم مية في العضل.", src:"ISSN 2017 · AIS"},
  {k:"caffeine", cat:"perf", ar:"كافيين", en:"Caffeine", mode:"kg", perKg:3, unit:"mg", round:25, min:100, max:400, cap:400, ev:"A",
    when:"قبل التمرين بـ 30–60 دقيقة", how:"ابدأ بنص الجرعة أول مرة. احسب القهوة والبري وركاوت ضمن الجرعة.",
    caution:"ممنوع مع ضغط/قلب/قلق/حمل. ماتاخدهوش بعد العصر عشان النوم. أقصى حاجة 400 مجم/يوم.", src:"ISSN 2021 · EFSA"},
  {k:"hmb", cat:"perf", ar:"HMB", en:"HMB", mode:"kg", perKg:0.038, unit:"g", round:0.5, min:1.5, max:3, cap:6, ev:"C",
    when:"مقسم على 2–3 جرعات مع الأكل", how:"مفيد أكتر للمبتدئين أو وقت التنشيف الشديد",
    caution:"", src:"ISSN 2013"},
  {k:"whey", cat:"perf", ar:"واي بروتين (سكوب)", en:"Whey protein", mode:"kg", perKg:0.4, unit:"g", round:5, min:20, max:40, cap:60, ev:"A",
    when:"بعد التمرين أو كوجبة بروتين", how:"الجرعة دي بروتين صافي للوجبة الواحدة – احسبها من ملصق العلبة. لازم تكون جوه السعرات اليومية.",
    caution:"لو عندك حساسية لاكتوز اختار Isolate.", src:"Schoenfeld & Aragon 2018"},
  {k:"bicarb", cat:"perf", ar:"بيكربونات الصوديوم", en:"Sodium bicarbonate", mode:"kg", perKg:0.3, unit:"g", round:1, min:10, max:30, cap:30, ev:"B",
    when:"قبل تمرين عالي الشدة بـ 60–180 دقيقة مع وجبة كارب", how:"جربه في يوم تمرين عادي الأول – مش قبل بطولة",
    caution:"بيعمل اضطراب معدة. ممنوع مع ضغط عالي أو نظام قليل الصوديوم أو مرض كلى.", src:"ISSN 2021 · AIS"},
  {k:"betaala", cat:"perf", ar:"بيتا ألانين", en:"Beta-alanine", mode:"fixed", dose:3.2, unit:"g", cap:6.4, ev:"A",
    when:"يومياً مقسمة جرعات 1.6 جم مع الأكل", how:"التأثير بيبان بعد 2–4 أسابيع استمرار",
    caution:"تنميل/وخز في الجلد طبيعي ومش خطر – قسّم الجرعة لو مضايقك.", src:"ISSN 2015"},
  {k:"citrulline", cat:"perf", ar:"سيترولين مالات", en:"Citrulline malate", mode:"fixed", dose:6, unit:"g", cap:10, ev:"C",
    when:"قبل التمرين بساعة", how:"", caution:"ممكن يقلل الضغط – حذر مع أدوية الضغط أو النترات.", src:"Gonzalez 2020"},
  /* ---------- amino acids ---------- */
  {k:"leucine", cat:"amino", ar:"ليوسين", en:"Leucine", mode:"fixed", dose:2.5, unit:"g", cap:5, ev:"C",
    when:"مع الوجبة اللي بروتينها قليل", how:"مش محتاجه لو كل وجبة فيها ~0.4 جم بروتين/كجم – الجرعة هنا لكل وجبة، مش أكتر من 3 مرات/يوم",
    caution:"", src:"Morton 2015 · Schoenfeld & Aragon 2018"},
  {k:"glycine", cat:"amino", ar:"جلايسين", en:"Glycine", mode:"fixed", dose:3, unit:"g", cap:10, ev:"C",
    when:"قبل النوم بـ 30–60 دقيقة", how:"لتحسين جودة النوم", caution:"ممنوع مع دواء كلوزابين.", src:"Yamadera 2007"},
  {k:"taurine", cat:"amino", ar:"تورين", en:"Taurine", mode:"fixed", dose:2, unit:"g", cap:3, ev:"C",
    when:"قبل التمرين أو مع الأكل", how:"", caution:"أقصى جرعة مأمونة مدروسة لفترات طويلة 3 جم/يوم. حذر مع أدوية الضغط والليثيوم.", src:"Shao & Hathcock 2008"},
  {k:"nac", cat:"amino", ar:"NAC (أسيتيل سيستين)", en:"N-acetylcysteine", mode:"fixed", dose:600, unit:"mg", cap:1200, ev:"C",
    when:"مرة أو مرتين يومياً بعيد عن التمرين", how:"ماتاخدهوش جنب التمرين على طول – ممكن يقلل تكيّف العضلة",
    caution:"حذر مع الربو، وممنوع مع النيتروجلسرين. ممكن يعمل غثيان.", src:"NIH · Clinical trials"},
  {k:"collagen", cat:"amino", ar:"كولاجين + فيتامين C", en:"Collagen peptides + vit C", mode:"fixed", dose:15, unit:"g", cap:20, ev:"C",
    when:"قبل التمرين بـ 30–60 دقيقة مع 50 مجم فيتامين C", how:"لدعم الأوتار والأربطة – مش بديل للبروتين", caution:"", src:"Shaw 2017"},
  /* ---------- vitamins (fixed adult doses, never weight-scaled) ---------- */
  {k:"vitd", cat:"vit", ar:"فيتامين D3", en:"Vitamin D3", mode:"fixed", dose:50, unit:"µg", cap:100, iu:40, ev:"B",
    when:"مع أكبر وجبة فيها دهون", how:"الأفضل تتحدد الجرعة بعد تحليل 25(OH)D وتتعاد كل 3 شهور",
    caution:"ممنوع مع ارتفاع الكالسيوم أو حصوات أو ساركويد.", src:"IOM/EFSA UL 100 µg"},
  {k:"vita", cat:"vit", ar:"فيتامين A", en:"Vitamin A (retinol)", mode:"fixed", dose:{"ذكر":900,"أنثى":700}, unit:"µg", cap:3000, warnAt:0.6, ev:"C",
    when:"مع وجبة فيها دهون", how:"الجرعة = الاحتياج اليومي كامل (RDA). أغلب الناس بياخدوه من الأكل ومش محتاجين مكمل",
    caution:"⚠ ممنوع للحامل أو اللي بتخطط للحمل (يسبب تشوهات أجنة). ممنوع مع أيزوتريتينوين (Roaccutane) أو مرض كبد. المدخنين: بيتا كاروتين ممنوع.", src:"IOM/EFSA UL 3000 µg"},
  {k:"vite", cat:"vit", ar:"فيتامين E", en:"Vitamin E (α-tocopherol)", mode:"fixed", dose:15, unit:"mg", cap:300, ev:"C",
    when:"مع وجبة فيها دهون", how:"15 مجم = الاحتياج اليومي. الجرعات العالية مالهاش فايدة مثبتة",
    caution:"الجرعات العالية بتزود خطر النزيف – ممنوع مع أدوية السيولة (وارفارين/أسبرين) أو قبل عملية.", src:"EFSA UL 300 mg"},
  {k:"vitc", cat:"vit", ar:"فيتامين C", en:"Vitamin C", mode:"fixed", dose:500, unit:"mg", cap:2000, ev:"C",
    when:"مع الأكل", how:"", caution:"الجرعات العالية ممكن تعمل إسهال أو حصوات كلى.", src:"IOM UL 2000 mg"},
  {k:"b12", cat:"vit", ar:"فيتامين B12", en:"Vitamin B12", mode:"fixed", dose:500, unit:"µg", cap:2000, ev:"B",
    when:"الصبح", how:"مهم للنباتيين ومستخدمي الميتفورمين", caution:"لو بتاخد B-Complex: B6 فيه مايزيدش عن 12 مجم/يوم (أعصاب).", src:"NIH ODS"},
  {k:"k2", cat:"vit", ar:"فيتامين K2 (MK-7)", en:"Vitamin K2 (MK-7)", mode:"fixed", dose:100, unit:"µg", cap:200, ev:"C",
    when:"مع فيتامين D ووجبة فيها دهون", how:"", caution:"⚠ ممنوع تماماً مع الوارفارين.", src:"NIH ODS"},
  /* ---------- minerals ---------- */
  {k:"mg", cat:"min", ar:"ماغنيسيوم (جلايسينات/سترات)", en:"Magnesium (elemental)", mode:"fixed", dose:200, unit:"mg", cap:250, ev:"B",
    when:"بالليل", how:"الجرعة = ماغنيسيوم عنصري (مكتوب على الملصق)، مش وزن الملح كله",
    caution:"ممنوع مع مرض كلى. الأكسيد بيعمل إسهال. بعّده ساعتين عن المضادات الحيوية والغدة.", src:"EFSA UL 250 mg (supplemental)"},
  {k:"zinc", cat:"min", ar:"زنك", en:"Zinc", mode:"fixed", dose:10, unit:"mg", cap:25, warnAt:0.6, ev:"C",
    when:"مع الأكل، بعيد عن الكالسيوم والحديد", how:"لو هتاخده أكتر من شهرين لازم نحط نحاس 1 مجم",
    caution:"الاستخدام الطويل بجرعات عالية بيعمل نقص نحاس وأنيميا.", src:"EFSA UL 25 mg"},
  {k:"selenium", cat:"min", ar:"سيلينيوم", en:"Selenium", mode:"fixed", dose:55, unit:"µg", cap:255, warnAt:0.6, ev:"C",
    when:"مع الأكل", how:"55 µg = الاحتياج اليومي. حبة جوز برازيلي واحدة فيها ~70–90 µg",
    caution:"هامش الأمان ضيق: الزيادة بتعمل تساقط شعر وتكسر ضوافر. جرعات 200 µg مرتبطة بخطر سكر.", src:"EFSA UL 255 µg"},
  {k:"boron", cat:"min", ar:"بورون", en:"Boron", mode:"fixed", dose:3, unit:"mg", cap:10, warnAt:0.6, ev:"C",
    when:"مع الأكل", how:"الأدلة على رفع التستوستيرون ضعيفة",
    caution:"ممنوع للحامل. الجرعات العالية سامة على الجهاز التناسلي.", src:"EFSA UL 10 mg"},
  {k:"calcium", cat:"min", ar:"كالسيوم", en:"Calcium", mode:"fixed", dose:500, unit:"mg", cap:1000, warnAt:0.6, ev:"B",
    when:"مع الأكل، 500 مجم بحد أقصى في المرة", how:"بس لو الأكل مش مكمل 1000 مجم (ألبان قليلة)",
    caution:"حذر مع حصوات الكلى. بعّده عن الحديد والزنك والغدة.", src:"IOM/EFSA UL 2500 mg (total)"},
  /* ---------- other ---------- */
  {k:"omega3", cat:"other", ar:"أوميجا 3 (EPA+DHA)", en:"Omega-3 (EPA+DHA)", mode:"fixed", dose:2, unit:"g", cap:5, ev:"B",
    when:"مع أكبر وجبة", how:"الجرعة = EPA+DHA مع بعض (مش وزن الكبسولة)",
    caution:"حذر مع أدوية السيولة أو قبل عملية.", src:"EFSA 5 g/day"},
  {k:"ashwa", cat:"other", ar:"أشواجاندا (KSM-66)", en:"Ashwagandha extract", mode:"fixed", dose:600, unit:"mg", cap:600, ev:"C",
    when:"بالليل", how:"8 أسابيع وبعدين بريك",
    caution:"⚠ ممنوع للحامل وأمراض الغدة والمناعة الذاتية. فيه تقارير إصابة كبد – وقفه لو حصل اصفرار.", src:"Clinical trials 2019–2021"},
];
const SUPP = Object.fromEntries(SUPPS.map(s=>[s.k,s]));

/* ---------- maths ---------- */
const unitAr = u => u==="g"?"جم":u==="mg"?"مجم":"µg";
function roundTo(v,step){ return Math.round(v/step)*step; }
function suppBaseDose(s, w, sex){
  if(s.mode==="kg"){ if(!w) return null; return Math.min(Math.max(roundTo(s.perKg*w, s.round), s.min), s.max); }
  return typeof s.dose==="object" ? (s.dose[sex] ?? Math.min(...Object.values(s.dose))) : s.dose;
}
/* final dose: coach override wins, but nothing ever exceeds the cap */
function suppDose(s, w, sex, override){
  const base = suppBaseDose(s, w, sex), v = (override!==null && override!==undefined && override!=="") ? +override : base;
  if(v===null || isNaN(v)) return {v:null};
  const capped = s.cap ? Math.min(v, s.cap) : v;
  return { v:capped, base, over:override!==null&&override!==undefined&&override!=="", warn: !!(s.cap && s.warnAt && capped >= s.warnAt*s.cap) };
}
function suppFmt(s, v){
  if(v===null) return "—";
  const d = s.unit==="g" ? (v%1?1:0) : 0;
  return `${fmt(v,d)} ${unitAr(s.unit)}${s.iu?` <small>(${fmt(v*s.iu)} IU)</small>`:""}`;
}
const EV = {A:["good","أدلة قوية"],B:["navy","أدلة متوسطة"],C:["","أدلة محدودة"]};

/* weight used for per-kg doses: latest logged body weight, else start weight */
async function suppWeight(p){
  const { data } = await sb.from("body_logs").select("week,weight").eq("client_id",p.id).not("weight","is",null).order("week",{ascending:false}).limit(1);
  const w = data?.[0]?.weight;
  return w ? {w:+w, src:`آخر وزن مسجّل (أسبوع ${data[0].week})`} : (p.start_weight ? {w:+p.start_weight, src:"وزن البداية"} : {w:null, src:""});
}
async function loadSupps(p){
  const { data, error } = await sb.from("client_supplements").select("*").eq("client_id",p.id).order("position");
  if(error){ S.supps = cacheGet("supps_"+p.id) || []; return S.supps; }
  S.supps = (data||[]).filter(r=>SUPP[r.supp_key]||r.custom_name); cacheSet("supps_"+p.id, S.supps); return S.supps;
}

/* ---------- coach-written (custom) supplements ----------
   supp_key "c_xxxxxxxx" + custom_name / custom_unit. No auto-calculation and no
   cap: the dose is exactly what the coach wrote (his responsibility). */
const isCustom = r => !!(r && r.custom_name && !SUPP[r.supp_key]);
function customKey(){ const c="abcdefghijkmnpqrstuvwxyz23456789", a=new Uint32Array(10); crypto.getRandomValues(a); return "c_"+[...a].map(x=>c[x%c.length]).join(""); }
function customCardHTML(r){
  const dose = r.dose!==null&&r.dose!==undefined ? `${fmt(r.dose,2)} ${esc(r.custom_unit||"")}` : `<small>حسب الكوتش</small>`;
  return `<div class="card supp">
    <div class="card-h"><div class="ic acc">💊</div><h2>${esc(r.custom_name)}<small>من اختيار الكوتش</small></h2>
      <div class="supp-dose num">${dose}</div></div>
    ${r.timing?`<div class="supp-meta"><span>🕒 ${esc(r.timing)}</span></div>`:""}
    ${r.note?`<p class="hint">📝 ${esc(r.note)}</p>`:""}
  </div>`;
}

/* ---------- client view ---------- */
async function viewSupps(el){
  const p=S.client; el.innerHTML=`<div class="card">${emptyBox("⏳","بيتحمل…","","","es-load es-sm")}</div>`;
  const [rows, W, H] = await Promise.all([loadSupps(p), suppWeight(p),
    S.health?.[p.id] ? null : sb.from("health_screens").select("client_id,flagged").eq("client_id",p.id).maybeSingle()]);
  if(H?.data){ S.health = S.health||{}; S.health[p.id] = H.data; }
  el.innerHTML = suppsClientHTML(p, rows, W);
}
function suppsClientHTML(p, rows, W){
  if(!rows.length) return `<div class="card">${emptyBox("💊","لسه مفيش مكملات","الكوتش لسه ما حددلكش مكملات – لو محتاج حاجة اسأله في الشات.")}</div>`;
  if(p.age && +p.age<18) return `<div class="card">${emptyBox("🔒","للبالغين فقط","المكملات دي مخصصة للبالغين – عندك سؤال؟ كلم الكوتش.")}</div>`;
  const flagged = S.health?.[p.id]?.flagged;
  const cards = rows.map(r=>{ if(isCustom(r)) return customCardHTML(r); const s=SUPP[r.supp_key], d=suppDose(s, W.w, p.sex, r.dose), ev=EV[s.ev];
    const how=(s.how||"").replace("{load}", W.w&&s.load? fmt(roundTo(s.load*W.w,1)) : "20");
    return `<div class="card supp">
      <div class="card-h"><div class="ic acc">💊</div><h2>${esc(s.ar)}<small dir="ltr" style="text-align:right">${esc(s.en)}</small></h2>
        <div class="supp-dose num">${d.v===null?`<small>سجّل وزنك</small>`:suppFmt(s,d.v)}</div></div>
      <div class="supp-meta"><span>🕒 ${esc(r.timing||s.when)}</span>${s.mode==="kg"&&!d.over?`<span class="pill navy">محسوبة على وزنك</span>`:""}<span class="pill ${ev[0]}">${ev[1]}</span></div>
      ${how?`<p class="hint">${esc(how)}</p>`:""}
      ${r.note?`<p class="hint">📝 ${esc(r.note)}</p>`:""}
      ${s.caution?`<p class="supp-warn">${esc(s.caution)}</p>`:""}
    </div>`; }).join("");
  return `<div class="card dark"><div class="card-h"><div class="ic">💊</div><h2>المكملات بتاعتك<small>${W.w?`الجرعات محسوبة على ${fmt(W.w,1)} كجم · ${esc(W.src)}`:"سجّل وزنك في تبويب التقدم عشان تتحسب الجرعات"}</small></h2></div>
      <p class="hint" style="margin:0">الجرعات دي يومية لشخص بالغ سليم. الفيتامينات والمعادن جرعتها ثابتة ومش بتزيد مع الوزن عشان أمانها.</p></div>
    ${flagged?`<div class="card tip"><b>🩺 عندك إجابة "أيوه" في الاستبيان الصحي</b><p class="hint" style="margin:4px 0 0">راجع الدكتور أو الصيدلي قبل ما تبدأ أي مكمل.</p></div>`:""}
    ${cards}
    <p class="hint" style="padding:0 6px">⚠ مش بديل عن استشارة طبية. لو حامل، بتاخدي أدوية مزمنة، أو عندك مرض كلى/كبد/قلب/غدة – بلّغ الكوتش وماتبدأش قبل استشارة الدكتور. وقّف أي مكمل لو حصل أعراض غريبة.</p>`;
}

/* ---------- coach editor (⚙️ التحكم → 💊 المكملات) ---------- */
async function setupSupps(el){
  const p=S.client; el.innerHTML=`<div class="card">${emptyBox("⏳","بيتحمل…","","","es-load es-sm")}</div>`;
  const [rows, W] = await Promise.all([loadSupps(p), suppWeight(p)]);
  const cur = Object.fromEntries(rows.map(r=>[r.supp_key,r]));
  el.innerHTML = `<div class="card"><div class="card-h"><div class="ic">💊</div><h2>مكملات ${esc(p.full_name||"العميل")}<small>${W.w?`الوزن المستخدم: ${fmt(W.w,1)} كجم (${esc(W.src)})`:"⚠ مفيش وزن مسجّل – الجرعات بالكيلو مش هتتحسب"}</small></h2></div>
      <p class="hint" style="margin:0">علّم المكملات اللي العميل هيشوفها. سيب خانة الجرعة فاضية عشان تتحسب تلقائياً، أو اكتب جرعة يومية بنفس الوحدة (مايتقبلش أكتر من الحد الأقصى).</p></div>
    ${SUPP_CATS.map(([c,l])=>`<div class="card"><div class="card-h"><h2>${l}</h2></div>
      ${SUPPS.filter(s=>s.cat===c).map(s=>{ const r=cur[s.k], d=suppDose(s,W.w,p.sex,r?.dose);
        return `<div class="supp-row ${r?"on":""}" data-k="${s.k}">
          <label class="row supp-top"><input type="checkbox" data-on ${r?"checked":""}><b>${esc(s.ar)}</b>
            <span class="muted supp-calc">${s.mode==="kg"?`${s.perKg} ${unitAr(s.unit)}/كجم → `:""}${suppFmt(s,suppBaseDose(s,W.w,p.sex))}${s.cap?` · حد أقصى ${fmt(s.cap,1)} ${unitAr(s.unit)}`:""}</span></label>
          <div class="grid3 supp-edit">
            <label class="f">جرعة مخصصة (${unitAr(s.unit)})<input type="number" inputmode="decimal" step="any" min="0" ${s.cap?`max="${s.cap}"`:""} data-dose value="${r?.dose??""}" placeholder="${suppBaseDose(s,W.w,p.sex)??""}"></label>
            <label class="f">التوقيت<input data-timing value="${esc(r?.timing??"")}" placeholder="${esc(s.when)}"></label>
            <label class="f">ملاحظة للعميل<input data-note value="${esc(r?.note??"")}"></label>
          </div>
          ${d.warn&&r?`<p class="supp-warn">الجرعة قريبة من الحد الأقصى – الأكل كمان بيضيف من نفس العنصر.</p>`:""}
        </div>`; }).join("")}</div>`).join("")}
    <div class="card"><div class="card-h"><div class="ic acc">✍️</div><h2>مكملات تكتبها بنفسك<small>أي مكمل أو منتج مش في القايمة – اكتب الاسم والجرعة والوحدة</small></h2></div>
      <div id="custList">${rows.filter(isCustom).map(customRowHTML).join("")}</div>
      <button class="btn block" id="custAdd" type="button">+ إضافة مكمل جديد</button>
      <p class="hint" style="margin:8px 0 0">الجرعة هنا بتظهر للعميل زي ما كتبتها بالظبط (مفيش حساب على الوزن ولا حد أقصى تلقائي) – راجعها كويس.</p></div>
    <button class="btn primary block" id="suppSave">💾 حفظ المكملات</button>
    <details class="card" style="margin-top:14px"><summary><b>👁 معاينة اللي العميل هيشوفه</b></summary><div id="suppPrev" style="margin-top:12px"></div></details>`;
  const preview=()=>{ $("#suppPrev").innerHTML = suppsClientHTML(p, collect(), W); };
  const wireCust=row=>{ row.querySelectorAll("input").forEach(i=>i.oninput=preview); row.querySelector("[data-cdel]").onclick=()=>{ row.remove(); preview(); }; };
  el.querySelectorAll(".cust-row").forEach(wireCust);
  $("#custAdd").onclick=()=>{ const box=$("#custList"); box.insertAdjacentHTML("beforeend", customRowHTML({supp_key:customKey()})); const row=box.lastElementChild; wireCust(row); row.querySelector("[data-cname]").focus(); };
  el.querySelectorAll(".supp-row [data-on]").forEach(cb=>cb.onchange=()=>{ cb.closest(".supp-row").classList.toggle("on",cb.checked); preview(); });
  el.querySelectorAll(".supp-row input:not([data-on])").forEach(i=>i.oninput=preview);
  function collect(){
    return [...el.querySelectorAll(".supp-row:not(.cust-row)")].filter(x=>x.querySelector("[data-on]").checked).map((x,i)=>({
      client_id:p.id, supp_key:x.dataset.k, position:i, dose:num(x.querySelector("[data-dose]").value),
      timing:x.querySelector("[data-timing]").value.trim()||null, note:x.querySelector("[data-note]").value.trim()||null, custom_name:null, custom_unit:null, updated_at:new Date().toISOString() }))
    .concat([...el.querySelectorAll(".cust-row")].filter(x=>x.querySelector("[data-cname]").value.trim()).map(x=>({
      client_id:p.id, supp_key:x.dataset.k, position:0, dose:num(x.querySelector("[data-cdose]").value),
      custom_name:x.querySelector("[data-cname]").value.trim().slice(0,80), custom_unit:x.querySelector("[data-cunit]").value.trim().slice(0,20)||null,
      timing:x.querySelector("[data-ctiming]").value.trim().slice(0,120)||null, note:x.querySelector("[data-cnote]").value.trim().slice(0,300)||null, updated_at:new Date().toISOString() })))
    .map((r,i)=>({...r, position:i}));
  }
  preview();
  $("#suppSave").onclick=async()=>{
    const out=collect();
    const badC=out.find(r=>isCustom(r) && r.dose!==null && (r.dose<0||r.dose>=100000)); if(badC) return toast(`جرعة ${badC.custom_name} مش صحيحة`);
    const bad=out.filter(r=>!isCustom(r)).find(r=>{ const s=SUPP[r.supp_key]; return r.dose!==null && (r.dose<0 || (s.cap && r.dose>s.cap)); });
    if(bad){ const s=SUPP[bad.supp_key]; return toast(`جرعة ${s.ar} أكبر من الحد الأقصى (${fmt(s.cap,1)} ${unitAr(s.unit)})`); }
    const keep=out.map(r=>r.supp_key);
    const del=rows.filter(r=>!keep.includes(r.supp_key)).map(r=>r.supp_key);
    if(del.length){ const { error } = await sb.from("client_supplements").delete().eq("client_id",p.id).in("supp_key",del); if(error) return toast(error.message); }
    if(out.length){ const { error } = await sb.from("client_supplements").upsert(out,{onConflict:"client_id,supp_key"}); if(error) return toast(error.message); }
    toast("✓ اتحفظت المكملات"); setupSupps(el);
  };
}

function customRowHTML(r){
  return `<div class="supp-row on cust-row" data-k="${esc(r.supp_key)}">
    <div class="row" style="gap:8px;align-items:flex-end">
      <label class="f" style="flex:1">اسم المكمل<input data-cname maxlength="80" value="${esc(r.custom_name??"")}" placeholder="مثلاً: أوميجا 3"></label>
      <button class="btn sm danger" type="button" data-cdel title="حذف" style="margin-bottom:10px">✕</button></div>
    <div class="grid3 supp-edit" style="display:grid">
      <label class="f">الجرعة اليومية<input type="number" inputmode="decimal" step="any" min="0" data-cdose value="${r.dose??""}"></label>
      <label class="f">الوحدة<input data-cunit maxlength="20" value="${esc(r.custom_unit??"")}" placeholder="جم / مجم / كبسولة"></label>
      <label class="f">التوقيت<input data-ctiming maxlength="120" value="${esc(r.timing??"")}" placeholder="مع الفطار"></label>
    </div>
    <label class="f">ملاحظة للعميل<input data-cnote maxlength="300" value="${esc(r.note??"")}"></label>
  </div>`;
}


/* ---- prices.js ---- */
;/* ======================================================================
   Mofit — Prices & offers (الأسعار والعروض)
   - Public: a "الأسعار" tab next to login (no account needed). Tapping an
     offer opens WhatsApp to the coach with that offer pre-written.
   - Coach: edits prices / months / free months / badges from the clients
     page (card "💰 الأسعار والعروض"). Stored in Supabase table price_plans
     (anyone can read active plans; only the coach can write).
   - Client: renewal button inside the app when the subscription is ending.
   ====================================================================== */
const COACH_WA = "201093047225";
/* الباقات: 3 مستويات × 4 مدد. الشهري 300/500/1000 ج.م وخصم الالتزام
   10% (3 شهور) · 15% (6 شهور) · 25% (12 شهر). old_price = سعر الشهري × المدة عشان يظهر "وفّر".
   المستوى بيتحدد من أول حرف في الـid (b/s/v) عشان يفضل شغال حتى بعد ما الكوتش يحفظ من التطبيق. */
const TIER_DEFS = {
  b:{name:"البرنامج",        tag:"برنامجك كامل جوه التطبيق، من غير متابعة", feats:["برنامج تمرين مخصوص ليك","نظام غذائي محسوب على هدفك","المساعد الذكي بيرد على أسئلتك فوراً","تسجيل الخطوات والتقدم في التطبيق","الدوري والتحديات"]},
  s:{name:"المتابعة",        tag:"برنامجك + متابعة الكوتش أسبوعياً",    feats:["كل اللي في باقة البرنامج","متابعة أسبوعية مع الكوتش","شات مباشر مع الكوتش جوه التطبيق","تعديل البرنامج على حسب نتيجتك"]},
  v:{name:"واحد لواحد VIP",  tag:"أعلى مستوى متابعة شخصية",            feats:["كل اللي في باقة المتابعة","متابعة يومية ورد بأولوية خلال ٢٤ ساعة","مراجعة فيديوهات تمارينك وتصحيح الأداء","مكالمة شهرية مع الكوتش"]},
};
const PLAN_DEFAULTS = [
  {id:"b1",  tier:"b", position:0,  months:1,  free_months:0, price:300,  old_price:null,  currency:"ج.م", badge:null,          note:null, active:true},
  {id:"b3",  tier:"b", position:1,  months:3,  free_months:0, price:810,  old_price:900,   currency:"ج.م", badge:null,          note:null, active:true},
  {id:"b6",  tier:"b", position:2,  months:6,  free_months:0, price:1530, old_price:1800,  currency:"ج.م", badge:null,          note:null, active:true},
  {id:"b12", tier:"b", position:3,  months:12, free_months:0, price:2700, old_price:3600,  currency:"ج.م", badge:null,          note:null, active:true},
  {id:"s1",  tier:"s", position:4,  months:1,  free_months:0, price:500,  old_price:null,  currency:"ج.م", badge:null,          note:null, active:true},
  {id:"s3",  tier:"s", position:5,  months:3,  free_months:0, price:1350, old_price:1500,  currency:"ج.م", badge:null,          note:null, active:true},
  {id:"s6",  tier:"s", position:6,  months:6,  free_months:0, price:2550, old_price:3000,  currency:"ج.م", badge:null,          note:null, active:true},
  {id:"s12", tier:"s", position:7,  months:12, free_months:0, price:4500, old_price:6000,  currency:"ج.م", badge:null,          note:null, active:true},
  {id:"v1",  tier:"v", position:8,  months:1,  free_months:0, price:1000, old_price:null,  currency:"ج.م", badge:null,          note:null, active:true},
  {id:"v3",  tier:"v", position:9,  months:3,  free_months:0, price:2700, old_price:3000,  currency:"ج.م", badge:null,          note:null, active:true},
  {id:"v6",  tier:"v", position:10, months:6,  free_months:0, price:5100, old_price:6000,  currency:"ج.م", badge:null,          note:null, active:true},
  {id:"v12", tier:"v", position:11, months:12, free_months:0, price:9000, old_price:12000, currency:"ج.م", badge:null,          note:null, active:true},
];

function waLink(text){ return `https://wa.me/${COACH_WA}?text=${encodeURIComponent(text)}`; }
function monthsAr(n){ n=+n; return n===1?"شهر":n===2?"شهرين":n<=10?`${n} شهور`:`${n} شهر`; }
function planTitle(p){ return `${monthsAr(p.months)}${p.free_months?` + ${monthsAr(p.free_months)} هدية`:""}`; }
function planPrice(p){ return p.price!==null&&p.price!==undefined&&p.price!==""; }
function planTier(p){ return TIER_DEFS[p.tier||""]||TIER_DEFS[(p.id||"")[0]]||null; }
function planMsg(p, who){
  const total=(+p.months)+(+p.free_months||0), t=planTier(p);
  return `السلام عليكم كوتش 👋\nعايز أشترك في ${t?`باقة ${t.name} – `:""}عرض Mofit:\n✅ ${planTitle(p)} (إجمالي ${monthsAr(total)})`
    + (planPrice(p)?`\n💰 السعر: ${fmt(p.price)} ${p.currency||"ج.م"}`:"")
    + (who?`\n👤 ${who}`:"")
    + `\n\nممكن تفاصيل الاشتراك وطريقة الدفع؟`;
}
async function loadPlans(all=false){
  let q=sb.from("price_plans").select("*").order("position"); if(!all) q=q.eq("active",true);
  const { data, error } = await q;
  if(error||!data?.length){ const c=cacheGet("plans"); return error ? (c||PLAN_DEFAULTS) : (data||[]); }
  cacheSet("plans",data); return data;
}

/* ---------- shared offer cards ---------- */
function plansHTML(plans, who){
  if(!plans.length) return `<p class="hint">العروض هتنزل قريب – كلم الكوتش على واتساب.</p>`;
  const perMonth=p=> planPrice(p) ? (+p.price)/((+p.months)+(+p.free_months||0)) : null;
  const card=(p,hot,hidden)=>{ const total=(+p.months)+(+p.free_months||0), pm=perMonth(p), pd=pm?pm/30:null, save=p.old_price&&planPrice(p)&&+p.old_price>+p.price?Math.round((1-(+p.price)/(+p.old_price))*100):0;
    /* a client renewing keeps the WhatsApp hand-off; the public gets the intake form */
    const href = who ? esc(waLink(planMsg(p,who))) : "/form?src=plan";
    return `<a class="plan ptier-card ${hot?"hot":""}${hidden?" hidden":""}" href="${href}"${who?' target="_blank" rel="noopener"':""}>
      ${save>0?`<span class="plan-save">وفّر ${save}%</span>`:""}
      <div class="plan-top"><b>${esc(monthsAr(p.months))}</b>${p.free_months?`<span class="plan-free">+ ${esc(monthsAr(p.free_months))} هدية 🎁</span>`:""}</div>
      <div class="plan-total">إجمالي ${esc(monthsAr(total))} ${planTier(p)===TIER_DEFS.b?"برنامج":"متابعة"}</div>
      <div class="plan-price">${planPrice(p)?`${p.old_price?`<s class="num">${fmt(p.old_price)}</s> `:""}<b class="num">${fmt(p.price)}</b> <small>${esc(p.currency||"ج.م")}</small>`:`<small>تواصل لمعرفة السعر</small>`}</div>
      ${pm?`<div class="plan-pm">يعني <span class="num">${fmt(pm)}</span> ${esc(p.currency||"ج.م")} في الشهر · <b class="num">${fmt(pd,1)}</b> في اليوم</div>`:""}
      ${p.note?`<div class="plan-note">${esc(p.note)}</div>`:""}
      <span class="plan-cta">${who?"اشترك عن طريق واتساب ›":"املا الاستمارة وابدأ ›"}</span></a>`; };
  if(!plans.every(planTier)) return `<div class="plans">${plans.map(p=>card(p,false,false)).join("")}</div>`;
  /* مدة واحدة فوق (بتغيّر كل الباقات) + 3 كروت: البرنامج · المتابعة (الأكثر طلباً) · VIP */
  const durs=[...new Set(plans.map(p=>+p.months))].sort((x,y)=>x-y), def=durs.includes(6)?6:durs[durs.length-1];
  const uid="pq"+Math.random().toString(36).slice(2,8); PQ[uid]={plans,who,durs};
  return `<div class="pq" id="${uid}">${pqInner(uid,def)}</div>`;
}
/* PQ_NEUTRAL=true بيبدّل كلام المبيعات (الأكثر طلباً / أماكن محدودة) بصياغة محايدة. سطر واحد. */
const PQ_NEUTRAL=true;
const PQ_WORDS=PQ_NEUTRAL
  ? {tag6:"اختيار الكوتش", flagS:"اختيار الكوتش", flagV:"متابعة فردية"}
  : {tag6:"الأكثر طلباً",   flagS:"الأكثر طلباً · متابعة الكوتش", flagV:"VIP · أماكن محدودة"};
const PQ={}, PQ_TAG={1:"تجربة",3:"بداية",6:PQ_WORDS.tag6,12:"أوفر سعر"};
function pqInner(uid,m){
  const { plans, who, durs } = PQ[uid];
  const pick=(k,mm)=>plans.find(p=>planTier(p)===TIER_DEFS[k]&&+p.months===mm);
  const saveOf=p=>p&&p.old_price&&planPrice(p)&&+p.old_price>+p.price?Math.round((1-(+p.price)/(+p.old_price))*100):0;
  const seg=`<div class="pq-seg" role="tablist">${durs.map(d=>`<button type="button" role="tab" class="pq-d${d===m?" on":""}${d===6?" rec":""}" data-uid="${uid}" data-m="${d}"><b>${esc(monthsAr(d))}</b><small>${PQ_TAG[d]||"&nbsp;"}</small></button>`).join("")}</div>`;
  const eyebrow={b:"باقة البرنامج",s:"متابعة مباشرة مع الكوتش",v:"أعلى مستوى متابعة"};
  const flag={b:"",s:PQ_WORDS.flagS,v:PQ_WORDS.flagV};
  const cta={b:"اختار البرنامج",s:"اختار المتابعة",v:"اختار VIP"};
  const cards=Object.keys(TIER_DEFS).map(k=>{ const t=TIER_DEFS[k], p=pick(k,m); if(!p) return "";
    const total=(+p.months)+(+p.free_months||0), pm=planPrice(p)?(+p.price)/total:null, sv=saveOf(p), cur=esc(p.currency||"ج.م");
    return `<div class="pq-card t-${k}" tabindex="0">
      ${(p.badge||flag[k])?`<span class="pq-flag">${esc(p.badge||flag[k])}</span>`:""}
      <small class="pq-k">${esc(eyebrow[k])}</small>
      <div class="pq-h"><b>${esc(t.name)}</b></div><p class="pq-tag">${esc(t.tag)}</p>
      <div class="pq-price">${planPrice(p)?`<span class="cur">${cur}</span><b class="num">${fmt(p.price)}</b><span class="per">/ ${esc(planTitle(p))}</span>`:`<span class="per">تواصل لمعرفة السعر</span>`}</div>
      <div class="pq-sub">${pm?`<span><b class="num">${fmt(pm)}</b> ${cur} في الشهر</span>`:""}${sv?`<s class="num">${fmt(p.old_price)}</s><i>وفّر <bdi dir="ltr">${sv}%</bdi></i>`:""}</div>
      ${pm?`<div class="pq-day">يعني <b class="num">${fmt(pm/30,1)}</b> ${cur} بس في اليوم</div>`:""}
      ${p.note?`<div class="pq-note">${esc(p.note)}</div>`:""}
      <ul class="pq-ul">${t.feats.map((f,i)=>`<li${(k==="v"&&i>=1)||(k==="s"&&i>=1&&i<=2)?` class="hl"`:""}>${esc(f)}</li>`).join("")}</ul>
      <a class="pq-cta" href="${esc(waLink(planMsg(p,who)))}" target="_blank" rel="noopener">${cta[k]} ←</a></div>`; }).join("");
  return seg+`<div class="pq-cards">${cards}</div><p class="pq-pay">💳 الدفع بإنستاباي · واشتراكك بيبدأ يوم استلام برنامجك مش يوم الدفع</p>`;
}
/* الأرقام بتعدّ لحد السعر الجديد (من غير حركة لو الجهاز مطفّي الحركة) */
function pqCount(w){ if(!w||!PQ[w.id]) return; const st=PQ[w.id].prev||(PQ[w.id].prev={}), still=matchMedia("(prefers-reduced-motion:reduce)").matches;
  w.querySelectorAll(".pq-card").forEach(card=>{ const el=card.querySelector(".pq-price b.num"); if(!el) return;
    const to=+String(el.textContent).replace(/,/g,""), k=card.className.match(/t-(\w)/)[1], from=st[k]!=null?st[k]:to*.6; st[k]=to;
    if(still||isNaN(to)||from===to) return; const t0=performance.now(), dur=650;
    (function step(t){ const x=Math.min(1,(t-t0)/dur), e=1-Math.pow(1-x,3); el.textContent=fmt(Math.round(from+(to-from)*e)); if(x<1) requestAnimationFrame(step); else el.textContent=fmt(to); })(t0); }); }
function pqCountAll(){ document.querySelectorAll(".pq").forEach(pqCount); }
document.addEventListener("click",e=>{ const c=e.target.closest(".pq-d"); if(!c||!PQ[c.dataset.uid]) return;
  const w=document.getElementById(c.dataset.uid); if(w){ w.innerHTML=pqInner(c.dataset.uid,+c.dataset.m); pqCount(w); } });

/* ---------- public: tab next to login ---------- */
function loginTab(t){
  /* nobody self-creates an account any more: the only way in is the public intake
     form, the coach reads it and opens the account from his side. */
  if(t==="signup"){ location.href="/form"; return; }
  document.querySelectorAll(".ltab").forEach(b=>b.classList.toggle("on",b.dataset.lt===t));
  $("#loginForm").classList.toggle("hidden",t!=="login"); $("#plansPane").classList.toggle("hidden",t!=="plans"); $("#signupPane").classList.toggle("hidden",t!=="signup");
  if(t==="plans") drawPublicPlans();
  if(t==="signup" && typeof drawSignup==="function") drawSignup();
}
async function drawPublicPlans(){
  const box=$("#plansBox"); if(!box.dataset.done) box.innerHTML=`<div class="sk-wrap" role="status" aria-label="بيتحمل"><i class="sk sk-b"></i><i class="sk sk-l m"></i><i class="sk sk-l s"></i></div>`;
  box.innerHTML=plansHTML(await loadPlans()); box.dataset.done=1; pqCountAll();
}
(function initLoginTabs(){
  document.querySelectorAll(".ltab").forEach(b=>b.onclick=()=>loginTab(b.dataset.lt));
  const fp=$("#forgotLink"); if(fp) fp.href=waLink("السلام عليكم كوتش، نسيت كلمة السر بتاعة Mofit 🙏\nالإيميل: ");
  const gen=$("#askLink"); if(gen) gen.href=waLink("السلام عليكم كوتش 👋 عندي استفسار عن الاشتراك في Mofit");
  // shareable links: #prices / ?prices opens the price list, #join / ?join=1 the signup form
  const urlTab=()=>{
    let t=null;
    if(/^#(prices|plans|offers)$/i.test(location.hash) || new URLSearchParams(location.search).has("prices")) t="plans";
    if(/^#(join|signup)$/i.test(location.hash) || new URLSearchParams(location.search).has("join")) t="signup";
    return t;
  };
  const applyUrlTab=()=>{ const t=urlTab(); if(t) loginTab(t); };
  applyUrlTab();
  // drawSignup lives in signup.js, which loads AFTER prices.js: at this point the
  // pane toggles open but stays empty. Re-apply once parsing is done so the signup
  // form actually renders on ?join=1 links (loginTab is idempotent).
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",applyUrlTab);
})();

/* ---------- client: renewal + contact coach ---------- */
async function openPlansSheet(){
  const who=S.client?.full_name||S.me?.full_name||"";
  const body=openSheet(`<div class="between" style="margin-bottom:6px"><b>💳 جدّد اشتراكك</b><button class="btn sm ghost" onclick="closeSheet()">✕</button></div>
    <p class="hint" style="margin-top:0">اختار العرض وهيتبعت للكوتش على واتساب.</p><div id="sheetPlans"><div class="sk-wrap" role="status" aria-label="بيتحمل"><i class="sk sk-b"></i><i class="sk sk-l m"></i><i class="sk sk-l s"></i></div></div>`);
  body.querySelector("#sheetPlans").innerHTML=plansHTML(await loadPlans(), who); pqCountAll();
}
function contactCoach(){ window.open(waLink(`السلام عليكم كوتش 👋\nأنا ${S.me?.full_name||""} من Mofit\n`),"_blank","noopener"); }

/* ---------- coach editor (clients page) ---------- */
async function coachPricesCard(host){
  const plans=await loadPlans(true), rows=plans.length?plans:PLAN_DEFAULTS;
  if(!host.isConnected) return;   /* the dashboard was re-rendered while the plans were loading: this card is gone */
  const fld=(p,k,label,attrs="")=>`<label class="f">${label}<input data-f="${k}" value="${esc(p[k]??"")}" ${attrs}></label>`;
  host.innerHTML=`<div class="card-h"><div class="ic acc">💰</div><h2>الأسعار والعروض<small>بتظهر في تبويب "الأسعار" جنب تسجيل الدخول</small></h2></div>
    <div id="prRows">${rows.map(p=>{ const t=planTier(p); return `<div class="pr-row" data-id="${esc(p.id)}">
      <label class="row pr-head"><input type="checkbox" data-f="active" ${p.active?"checked":""}><b>${t?esc(t.name)+" · ":""}${esc(planTitle(p))}</b><span class="muted">${p.active?"ظاهر":"مخفي"}</span></label>
      <div class="grid3">
        ${fld(p,"price","السعر","type=number inputmode=decimal min=0 step=any placeholder='اكتب السعر'")}
        ${fld(p,"old_price","السعر قبل الخصم (اختياري)","type=number inputmode=decimal min=0 step=any")}
        ${fld(p,"currency","العملة","maxlength=10")}
        ${fld(p,"months","عدد الشهور","type=number inputmode=numeric min=1 max=60")}
        ${fld(p,"free_months","شهور هدية","type=number inputmode=numeric min=0 max=60")}
        ${fld(p,"badge","شارة (اختياري)","maxlength=30 placeholder='الأكثر طلباً'")}
      </div>${fld(p,"note","ملاحظة تحت السعر (اختياري)","maxlength=120 placeholder='مثلاً: العرض لحد آخر الشهر'")}</div>`; }).join("")}</div>
    <div class="row" style="gap:8px"><button class="btn primary" style="flex:1" id="prSave">💾 حفظ الأسعار</button>
      <a class="btn" style="text-decoration:none;display:flex;align-items:center" href="./#prices" target="_blank" rel="noopener">👁 معاينة</a></div>
    <p class="hint">لينك صفحة الأسعار تقدر تحطه على صفحة الفيسبوك: <b dir="ltr">mofit-coaching.github.io/#prices</b></p>`;
  host.querySelectorAll('[data-f="active"]').forEach(c=>c.onchange=()=>{ c.parentElement.querySelector(".muted").textContent=c.checked?"ظاهر":"مخفي"; });
  host.querySelector("#prSave").onclick=async e=>{
    const out=[...host.querySelectorAll(".pr-row")].map((r,i)=>{ const v=k=>r.querySelector(`[data-f="${k}"]`); return {
      id:r.dataset.id, position:i+1, active:v("active").checked,
      price:num(v("price").value), old_price:num(v("old_price").value), currency:v("currency").value.trim()||"ج.م",
      months:parseInt(v("months").value)||0, free_months:parseInt(v("free_months").value)||0,
      badge:v("badge").value.trim()||null, note:v("note").value.trim()||null, updated_at:new Date().toISOString() }; });
    const bad=out.find(p=>p.months<1||p.months>60||p.free_months<0||p.free_months>60||(p.price!==null&&p.price<0)||(p.old_price!==null&&p.old_price<0));
    if(bad) return toast("راجع عدد الشهور والأسعار");
    e.currentTarget.disabled=true;
    const { error } = await sb.from("price_plans").upsert(out,{onConflict:"id"});
    e.currentTarget.disabled=false; if(error) return toast(error.message);
    cacheSet("plans",out.filter(p=>p.active)); toast("✓ اتحفظت الأسعار"); coachPricesCard(host);
  };
}

/* ---------- coach → client WhatsApp reminders ---------- */
function normPhone(v){ let d=String(v||"").replace(/[^0-9]/g,""); if(!d) return null; if(d.startsWith("00")) d=d.slice(2); if(/^01\d{9}$/.test(d)) d="2"+d; return d.length>=8&&d.length<=15?d:null; }
function remindBody(c,a){
  const app=location.origin+location.pathname, t=a?.text||"";
  return /لسه ما سجلش/.test(t) ? `شايف إنك لسه ما سجلت أول تمرين 💪 أول خطوة هي الأصعب – ابدأ بأي يوم النهارده ولو خفيف، ولو محتاج مساعدة قولي وأظبطلك أي حاجة.\n${app}`
    : /البلوك/.test(t) ? `خلّصنا بلوك كامل من البرنامج 🎉 بجهزلك البلوك الجاي – ابعتلي رأيك في البرنامج الحالي: إيه اللي حبيته وإيه اللي تعبك؟`
    : /اشتراك|مدفوع/.test(t) ? `اشتراكك في Mofit ${t}. تحب تجدد؟ العروض هنا 👇\n${app}#prices`
    : /متابعة/.test(t) ? `متنساش تبعت متابعة الأسبوع من التطبيق (الوزن + الصور + إحساسك) 📸\n${app}`
    : /استبيان/.test(t) ? `محتاجك تملا استبيان الصحة في التطبيق عشان نكمّل البرنامج بأمان 🩺\n${app}`
    : /الالتزام|سجّل|سجل|تسجيل|ما سجل|تمرين/.test(t) ? `وحشتنا تسجيلاتك 💪 يلا نرجع للالتزام النهارده – سجّل تمرينك وأكلك في التطبيق\n${app}`
    : `عايز أطمن عليك بخصوص آخر حاجة سجلتها في التطبيق – كلمني لما تفضى 🙏`;
}
function remindLink(c,a){
  const first=(c.full_name||"").split(" ")[0];
  return `https://wa.me/${normPhone(c.phone)}?text=${encodeURIComponent(`أهلاً ${first} 👋\n${remindBody(c,a)}`)}`;
}
async function nudgeClient(c,a,btn){
  const first=(c.full_name||"").split(" ")[0], body=`أهلاً ${first} 👋\n${remindBody(c,a)}`;
  if(!confirm(`نبعت لـ ${c.full_name||"العميل"} في الشات؟\n\n${body}`)) return;
  btn&&(btn.disabled=true);
  const { error } = await sb.from("messages").insert({client_id:c.id, sender_role:chatMine(), body});
  btn&&(btn.disabled=false);
  if(error) return toast("تعذر الإرسال، جرّب تاني");
  btn&&btn.classList.add("sent"); toast("✓ اتبعتت في الشات");
}






/* ===== MOFIT pulse stage (login / prices / sign-up): live ECG that reacts to touch, kinetic title, spark burst ===== */
(function(){
  const lv=document.getElementById("loginView"); if(!lv||lv.dataset.stageA) return; lv.dataset.stageA=1;
  const still=matchMedia("(prefers-reduced-motion:reduce)").matches;
  const art=lv.querySelector(".login-art"); if(!art) return;
  lv.classList.add("stageA");
  /* giant outlined title, one span per letter */
  const word=document.createElement("div"); word.className="st-word"; word.setAttribute("aria-hidden","true");
  "MOFIT".split("").forEach((ch,i)=>{ const s=document.createElement("span"); s.textContent=ch; s.style.setProperty("--i",i); if(i>1) s.className="f"; word.appendChild(s); });
  art.insertBefore(word,art.firstChild);
  const bpm=document.createElement("div"); bpm.className="st-bpm"; bpm.setAttribute("aria-hidden","true"); bpm.innerHTML='<i></i><b>72</b><span>BPM</span>';
  const bpmN={}; /* BPM readout removed */
  const cv=document.createElement("canvas"); cv.className="st-fx"; cv.setAttribute("aria-hidden","true"); lv.insertBefore(cv,lv.firstChild);
  const cv2=document.createElement("canvas"); cv2.className="st-fx st-top"; cv2.setAttribute("aria-hidden","true"); document.body.appendChild(cv2); const cx2=cv2.getContext("2d");
  const cx=cv.getContext("2d"); let W=0,H=0,dpr=1,N=0,buf=null,head=0;
  const STEP=3;
  function size(){ dpr=Math.min(2,devicePixelRatio||1); W=innerWidth; H=innerHeight; cv.width=W*dpr; cv.height=H*dpr; cx.setTransform(dpr,0,0,dpr,0,0); cv2.width=W*dpr; cv2.height=H*dpr; cx2.setTransform(dpr,0,0,dpr,0,0);
    const n=Math.ceil(W/STEP)+2; if(n!==N){ const old=buf; buf=new Float32Array(n); if(old) buf.set(old.subarray(0,Math.min(n,old.length))); N=n; head=Math.min(head,N-1); } }
  size(); addEventListener("resize",size);
  /* pointer state */
  let px=-1,py=-1,pv=0,lx=-1,ly=-1,rate=72,scrollY0=0;
  function move(e){ const t=e.touches?e.touches[0]:e; px=t.clientX; py=t.clientY;
    if(lx>=0){ const d=Math.hypot(px-lx,py-ly); pv=Math.min(1,pv+d/160);
      const col=Math.round(px/STEP); const amp=Math.min(.8,d/110)*(py<H*.5?1:-1)*(.5+.5*Math.abs(py/H-.5)*2);
      for(let k=-6;k<=6;k++){ const j=col+k; if(j>=0&&j<N&&Math.abs(j-head)>26) buf[j]+=amp*Math.cos(k/6*Math.PI/2)*(k%2?-.6:1); } }
    lx=px; ly=py; }
  addEventListener("pointermove",move,{passive:true}); addEventListener("touchmove",move,{passive:true});
  addEventListener("pointerleave",()=>{lx=-1;});
  /* heartbeat waveform, phase 0..1 */
  function beat(p){ if(p<.1) return Math.sin(p/.1*Math.PI)*.12; if(p<.16) return 0; if(p<.2) return -(p-.16)/.04*.18; if(p<.26) return -.18+(p-.2)/.06*1.28; if(p<.32) return 1.1-(p-.26)/.06*1.45; if(p<.36) return -.35+(p-.32)/.04*.35; if(p<.5) return 0; if(p<.66) return Math.sin((p-.5)/.16*Math.PI)*.2; return 0; }
  let phase=0,last=performance.now();
  /* sparks */
  const sp=[];
  function burst(x,y){ if(still) return; for(let i=0;i<46;i++){ const a=Math.random()*Math.PI*2,s=1.5+Math.random()*7; sp.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-1.5,l:1,d:.014+Math.random()*.02,r:1+Math.random()*2.4,h:18+Math.random()*30}); }
    for(let k=0;k<2;k++) sp.push({x,y,ring:1,rr:10,l:1,d:.035}); }
  document.addEventListener("pointerdown",e=>{ const b=e.target.closest&&e.target.closest("#loginView .btn.primary,#loginView .ltab,#loginView .pq-cta,#loginView .plan-cta,#loginView .pq-card a,#loginView .pq-card button"); if(!b) return; const r=b.getBoundingClientRect(); burst(e.clientX||r.left+r.width/2,e.clientY||r.top+r.height/2); rate=Math.min(150,rate+30); },true);
  window.__stageBurst=burst;
  function frame(now){
    requestAnimationFrame(frame);
    if(lv.classList.contains("hidden")) return;
    const dt=Math.min(50,now-last); last=now;
    pv*=.94; rate+=((72+pv*60)-rate)*.02; if(rate>72+pv*60) rate-=.4;
    bpmN.textContent=Math.round(rate);
    const per=60/rate*1000; phase=(phase+dt/per)%1;
    const adv=still?0:Math.max(1,Math.round(dt/16*2.4));
    for(let k=0;k<adv;k++){ head=(head+1)%N; buf[head]=beat(phase)+(Math.random()-.5)*.012; }
    for(let i=0;i<N;i++) if(i!==head&&Math.abs(buf[i])>1.5) buf[i]*=.97;
    const sy=Math.min(1,(scrollY||0)/500), base=H*.19-sy*60, A=Math.min(120,H*.11)*(1+sy*.2);
    const fd=Math.max(0,1-(scrollY||0)/(H*.7)); cv.style.opacity=fd.toFixed(3); cv.style.visibility=fd<=0?"hidden":"visible"; word.style.opacity=fd.toFixed(3); lv.style.setProperty("--stf",fd.toFixed(3));
    cx.clearRect(0,0,W,H);
    cx.lineJoin="round"; cx.lineCap="round";
    for(let pass=0;pass<2;pass++){
      cx.beginPath(); let started=false;
      for(let i=0;i<N;i++){ const d=(head-i+N)%N; if(d<20&&d>=0&&i!==head&&d<16) { started=false; continue; }
        const x=i*STEP, y=base-buf[i]*A; if(!started){cx.moveTo(x,y);started=true;} else cx.lineTo(x,y); }
      if(pass===0){ cx.strokeStyle="rgba(255,107,26,.35)"; cx.lineWidth=9; cx.shadowColor="#FF6B1A"; cx.shadowBlur=26; }
      else { const g=cx.createLinearGradient(0,0,W,0); g.addColorStop(0,"rgba(255,107,26,.15)"); g.addColorStop(.5,"#FFD08A"); g.addColorStop(1,"rgba(255,107,26,.15)"); cx.strokeStyle=g; cx.lineWidth=2.6; cx.shadowBlur=8; }
      cx.stroke(); }
    cx.shadowBlur=0;
    const hx=head*STEP, hy=base-buf[head]*A; const gr=cx.createRadialGradient(hx,hy,0,hx,hy,26); gr.addColorStop(0,"rgba(255,240,210,.95)"); gr.addColorStop(1,"rgba(255,107,26,0)"); cx.fillStyle=gr; cx.fillRect(hx-26,hy-26,52,52);
    if(px>=0&&!still&&pv>.02){ const g2=cx.createRadialGradient(px,py,0,px,py,90); g2.addColorStop(0,"rgba(255,140,60,"+(.16*Math.min(1,pv*2))+")"); g2.addColorStop(1,"rgba(255,107,26,0)"); cx.fillStyle=g2; cx.fillRect(px-90,py-90,180,180); }
    cx2.clearRect(0,0,W,H);
    for(let i=sp.length-1;i>=0;i--){ const p=sp[i]; p.l-=p.d; if(p.l<=0){sp.splice(i,1);continue;}
      if(p.ring){ p.rr+=9; cx2.strokeStyle="rgba(255,180,90,"+p.l*.8+")"; cx2.lineWidth=2; cx2.beginPath(); cx2.arc(p.x,p.y,p.rr*(p.ring===1?1:1),0,6.283); cx2.stroke(); continue; }
      p.x+=p.vx; p.y+=p.vy; p.vx*=.97; p.vy=p.vy*.97+.14; cx2.fillStyle="hsla("+p.h+",100%,"+(55+p.l*20)+"%,"+p.l+")"; cx2.shadowColor="#FF6B1A"; cx2.shadowBlur=10; cx2.beginPath(); cx2.arc(p.x,p.y,p.r*(.4+p.l),0,6.283); cx2.fill(); }
    cx2.shadowBlur=0;
    /* kinetic title: letters lean away from the pointer, drift with scroll */
    const sp2=word.children; const wr=word.getBoundingClientRect();
    for(let i=0;i<sp2.length;i++){ const s=sp2[i], r=s.getBoundingClientRect(); const cxm=r.left+r.width/2, cym=r.top+r.height/2;
      let dx=0,dy=0,rot=0,sc=1; if(px>=0&&!still){ const ddx=cxm-px, ddy=cym-py, d=Math.hypot(ddx,ddy), f=Math.max(0,1-d/380); dx=ddx/(d||1)*f*34; dy=ddy/(d||1)*f*26; rot=ddx/(d||1)*f*7; sc=1+f*.07; }
      const cur=s._t||(s._t=[0,0,0,1]); cur[0]+=(dx-cur[0])*.12; cur[1]+=(dy-cur[1])*.12; cur[2]+=(rot-cur[2])*.12; cur[3]+=(sc-cur[3])*.12;
      s.style.transform="translate("+cur[0].toFixed(1)+"px,"+(cur[1]+sy*(14+i*10)).toFixed(1)+"px) rotate("+cur[2].toFixed(2)+"deg) scale("+cur[3].toFixed(3)+")"; }
  }
  requestAnimationFrame(frame);
})();


/* ---- views.js ---- */
;/* ======================================================================
   AUTH / BOOT / NAV
   ====================================================================== */
$("#loginForm").addEventListener("submit", async e=>{
  e.preventDefault(); $("#loginErr").textContent="";
  const { error } = await sb.auth.signInWithPassword({ email:$("#loginEmail").value.trim(), password:$("#loginPass").value });
  if(error){
    /* Dec 10: one message for every failure hid the real cause (unconfirmed email, rate limit, offline).
       Map the common ones to their own Arabic line; the wrong-password line stays exactly as it was. */
    const m=((error.message||"")+" "+(error.code||"")).toLowerCase();
    const ar = /not confirmed/.test(m) ? "الإيميل لسه مش متأكد — افتح لينك التأكيد اللي بعتناه على إيميلك وجرب تاني"
      : (/rate limit|too many|429/.test(m) ? "محاولات دخول كتير في وقت قصير — استنى دقيقة وجرب تاني"
      : (/invalid login credentials|invalid_credentials/.test(m) ? "الإيميل أو كلمة السر غير صحيحة"
      : (/fetch|network|offline|failed to/.test(m) ? "في مشكلة في الاتصال — اتأكد من النت وجرب تاني"
      : "حصلت مشكلة في الدخول — جرب تاني، ولو كررت كلم الكوتش")));
    $("#loginErr").textContent=ar; return;
  }
  /* Dec 29: the form is live before the rest of the app's code is. Show the app's own
     skeleton at once so the tap lands somewhere, then boot — boot waits for whatever of
     the chain is still loading (see the guard at the top of boot()). */
  try{ enterAppShell(); const m=$("#main"); if(m&&!m.children.length) m.innerHTML=bootSkeleton(); }catch(_){}
  boot();
});
/* Dec 11: sign-out was one awaited signOut() then a reload. When that request fails (phone
   offline, the Supabase project paused, or a token the server no longer accepts) supabase-js
   keeps the local session in localStorage, so the reload drops you straight back into the app:
   خروج looked dead and the session stayed alive on the device. Clear the local session ourselves
   whatever the call returns, then reload. */
async function logout(){
  if(window.__moSignOut) return; window.__moSignOut=true;
  try{ await Promise.race([ sb.auth.signOut(), new Promise(function(r){ setTimeout(r,4000); }) ]); }catch(e){}
  try{ await sb.auth.signOut({ scope:"local" }); }catch(e){}
  try{
    var ref=((SUPABASE_URL||"").split("//")[1]||"").split(".")[0];
    Object.keys(localStorage).forEach(function(k){
      if((k.indexOf("sb-")===0&&k.indexOf("-auth-token")>-1)||(ref&&k==="sb-"+ref+"-auth-token")||k==="mofit_me") localStorage.removeItem(k);
    });
    Object.keys(sessionStorage).forEach(function(k){ if(k.indexOf("sb-")===0&&k.indexOf("-auth-token")>-1) sessionStorage.removeItem(k); });
  }catch(e){}
  location.reload();
}
/* Dec 10: with the phone keyboard open the login card can sit below the fold, so the دخول button is
   off screen and the tap goes nowhere. As soon as a login field is focused, bring the button into view. */
(function(){
  const lv=document.getElementById("loginView"); if(!lv) return;
  lv.addEventListener("focusin",function(e){
    const t=e.target; if(!t||(t.id!=="loginEmail"&&t.id!=="loginPass")) return;
    setTimeout(function(){
      const btn=lv.querySelector("#loginForm .btn.primary");
      if(!btn) return;
      const r=btn.getBoundingClientRect();
      if(r.top<0||r.bottom>window.innerHeight){ try{ btn.scrollIntoView({block:"end"}); }catch(_){ } }
    },350);
  },{passive:true});
})();

function skelCards(){ return [70,150,110].map(h=>`<div class="card"><div class="skel sk" style="height:20px;width:45%;margin-bottom:12px"></div><div class="skel sk" style="height:${h}px"></div></div>`).join(""); }
/* The loading card for the first profile query. It retries by itself, with a growing gap, so a
   cold start fills in without anyone tapping anything; the button is only a way to try sooner. */
function waitCard(host,retry,n=0){
  if(!host) return;
  host.innerHTML=bootSkeleton()+`<button class="btn block" id="wRetry">جرّب تاني</button>`;
  const b=$("#wRetry"); if(b) b.onclick=()=>{ b.disabled=true; retry(n); };
  setTimeout(()=>{ if(host.isConnected&&host.querySelector(".skel")) retry(n+1); },Math.min(8000,1500*(n+1)));
}
const PW={train:["🏋","خطة التمرين","الكوتش لسه بيجهّز برنامج التمرين بتاعك"],food:["🍽","الخطة الغذائية","الكوتش لسه بيجهّز نظامك الغذائي"]};
function planningInner(k){ const [ic,t,m]=PW[k]; return `<div class="pw-orb"><span class="pw-ring"></span><span class="pw-ring r2"></span><div class="pw-ic">${ic}</div></div><h2 class="pw-t">${m}</h2><p class="pw-s">${t} هتظهر هنا أول ما تجهز<span class="pw-dots"><i></i><i></i><i></i></span></p><p class="pw-s2">تقدر تبدأ تسجّل نومك ومياهك وخطواتك من تبويب العادات في الأثناء.</p>`; }
function planningCard(k){ return `<div class="card plan-wait">${planningInner(k)}</div>`; }
/* Dec 20: "الكوتش لسه بيجهّز" was drawn whenever the list was empty — a query that failed or missed its
   3s window looked exactly like a plan nobody had built, and the client had no way back but a reload.
   Now a plan that did not load gets its own card and one quiet retry; the preparing card needs a load
   that really came back empty, or the coach's own flag. */
const planUnknown=()=>S.me?.role!=="coach"&&!!S.progErr&&!(S.program||[]).length;
function planRetryCard(k){ const [ic,t]=PW[k]; return `<div class="card plan-wait"><div class="pw-orb"><span class="pw-ring"></span><span class="pw-ring r2"></span><div class="pw-ic">${ic}</div></div><h2 class="pw-t">بنحمّل ${t}</h2><p class="pw-s">النت قطع في النص. بياناتك زي ما هي — جرّب تاني.<span class="pw-dots"><i></i><i></i><i></i></span></p><button class="btn primary block" id="pwRetry" style="margin-top:10px">جرّب تاني</button></div>`; }
function wirePlanRetry(host){ const b=(host||document).querySelector("#pwRetry"); if(b&&!b.dataset.w){ b.dataset.w="1"; b.onclick=()=>{ b.disabled=true; b.textContent="بنحاول…"; reloadPlan(); }; } }
const progWait=()=>S.me?.role!=="coach"&&(S.progPending||(!S.progErr&&!(S.program||[]).length));
/* A phone with no usable signal leaves a fetch pending instead of failing it, so
   anything the first screen waits on gets a ceiling; past it we use what is stored. */
const raceMs=(p,ms)=>Promise.race([Promise.resolve(p).then(r=>r,()=>null),new Promise(r=>setTimeout(()=>r(null),ms))]);
function storedSession(){
  try{
    const ref=(SUPABASE_URL||"").split("//")[1]?.split(".")[0];
    const raw=localStorage.getItem("sb-"+ref+"-auth-token");
    if(!raw) return null;
    const o=JSON.parse(raw);
    const u=o&&(o.user||(o.currentSession&&o.currentSession.user));
    return u?{user:u}:null;
  }catch(e){ return null; }
}
/* deferred scripts all run before DOMContentLoaded, so nothing may draw the app before it:
   a dashboard drawn mid-load reached for a global (blockAlert) that a later script had not defined yet. */
const appReady=()=>document.readyState==="loading"?new Promise(r=>document.addEventListener("DOMContentLoaded",r,{once:true})):Promise.resolve();
/* The app's own shell while it boots: a device that already holds a session must never sit on
   the sales page, or on a blank page, waiting for the first query. */
function bootSkeleton(){
  return `<div class="card"><div class="skel sk" style="height:20px;width:45%;margin-bottom:12px"></div><div class="skel sk" style="height:90px"></div></div>
    <div class="card"><div class="skel sk" style="height:20px;width:35%;margin-bottom:12px"></div><div class="skel sk" style="height:120px"></div></div>
    <p class="muted" style="text-align:center;font-weight:700">بنحمّل بياناتك... لحظة</p>`;
}
function enterAppShell(){
  const lv=$("#loginView"), av=$("#appView"), st=document.getElementById("story");
  if(lv) lv.classList.add("hidden");
  if(st) st.classList.add("hidden");
  if(av) av.classList.remove("hidden");
  const m=$("#main"); if(m&&!m.children.length) m.innerHTML=bootSkeleton();
}
function showLogin(msg){
  try{ document.documentElement.classList.remove("mf-boot"); }catch(e){}
  const av=$("#appView"); if(av) av.classList.add("hidden");
  const st=document.getElementById("story"); if(st) st.classList.remove("hidden");
  const lv=$("#loginView"); if(lv) lv.classList.remove("hidden");
  if(msg) $("#loginErr").textContent=msg;
}
async function boot(){
  /* one boot at a time: a retry that lands while the first query is still in flight must not
     start a second copy of the whole bootstrap */
  if(window.__bootBusy){ window.__bootAgain=true; return; }
  window.__bootBusy=true;
  try{
    /* Dec 29: a sign-in can now arrive before common.js and the screen bundles have run
       (the login is revealed as soon as the boot bundle is in). Everything below reaches
       into them — openClient, render, ensureHealth, maybeOnboard — so wait for the loader's
       chain first. On the normal path the chain is already done and this is a no-op. */
    if(window.MF&&window.MF.chain){
      try{ await Promise.race([window.MF.chain,new Promise(r=>setTimeout(r,20000))]); }catch(_){}
    }
    const stored=storedSession();
    const sesP=raceMs(sb.auth.getSession(),2500);
    /* paint the app shell at once from what this device already has, before anything is awaited */
    if(stored){ if(!S.me){ const c=cacheGet("me"); if(c&&c.id===stored.user.id) S.me=c; } enterAppShell(); }
    const ses=await sesP;
    const session=(ses&&ses.data&&ses.data.session)||stored;
    if(!session){ S.me=null; showLogin(); return; }
    const cached=cacheGet("me"), cachedOk=!!(cached&&cached.id===session.user.id);
    if(cachedOk&&!S.me){ S.me=cached; enterAppShell(); }
    /* No network: there is nothing to wait for, so nothing is awaited. The session and the
       profile already on this phone are the truth until the network is back, and every screen
       draws from its saved copy. This is the whole reason an offline open is instant. */
    if(navigator.onLine===false){
      if(!cachedOk){ showLogin("محتاج نت أول مرة عشان تدخل. بعد كده التطبيق بيفتح من غير نت عادي."); return; }
      S.me=cached; enterAppShell();
      try{ document.documentElement.classList.add("mf-ready"); }catch(e){}
      window.__mfOfflineBoot=1;
      if(cached.role==="coach"){
        $("#main").innerHTML=`<div class="card" style="margin-top:14px;text-align:center;padding:26px 18px"><div style="font-size:2.2rem">📴</div>
          <h2 style="margin:8px 0 4px">لوحة الكوتش محتاجة نت</h2>
          <p class="hint" style="margin:0">شغّال أوفلاين على الموبايل. أول ما النت يرجع، حدّث الصفحة وهتلاقي كل حاجة زي ما هي.</p></div>`;
        try{ drawOffline(); }catch(e){}
        return;
      }
      try{ await openClient(cached); }catch(e){}
      render(); window.__bootN=0;
      try{ drawOffline(); }catch(e){}
      return;
    }
    const vidsP=loadVideos(); window._progPre={id:session.user.id,p:sb.from("program_exercises").select("*").eq("client_id",session.user.id).order("day_no").order("position").then(r=>r,()=>null)};
    /* A phone on mobile data, or a project waking from a cold start, can take far longer than 5s
       to answer the first query. Give the first attempt real room and grow it on each retry;
       the shell above stays up the whole time. */
    const n=window.__bootN||0;
    const meCeil=n===0?12000:Math.min(20000,9000+n*2000);
    let res=null; try{ res=await raceMs(sb.from("profiles").select("*").eq("id",session.user.id).single(),meCeil); }catch(e){ res=null; }
    let me=res&&res.data?res.data:null;
    const authErr=!!(res&&res.error&&(res.error.status===401||/jwt|expired|token/i.test((res.error.message||"")+" "+(res.error.code||""))));
    if(me){ cacheSet("me",me); }
    else if(authErr){
      /* the token on this device is no longer accepted: the login screen, not an endless retry */
      try{ await sb.auth.signOut({scope:"local"}); }catch(e){}
      showLogin("انتهت الجلسة – سجّل الدخول تاني"); return;
    }
    else if(cachedOk){ me=cached; }   /* a slow or failed query must not blank an app that worked a moment ago */
    else { window.__bootN=n+1; enterAppShell(); waitCard($("#main"),()=>boot(),n); return; }
    if(!me.active){ await sb.auth.signOut(); showLogin(me.signup_days?"طلبك قيد المراجعة – الكوتش هيفعّل حسابك بعد تأكيد الاشتراك":"الحساب غير مفعّل – تواصل مع الكوتش"); return; }
    S.me=me; enterAppShell(); try{ document.documentElement.classList.add("mf-ready"); }catch(e){}
    if(me.role==="assistant"){ S.assistant=true; window.__bootN=0; renderAssistantHome(); return; }
    if(!$("#main").children.length) $("#main").innerHTML=skelCards();
    /* videos are only needed when a client opens one: waiting up to 4s for them held the first screen back */
    vidsP.catch(()=>{}); try{ flushQueue(); }catch(e){}
    if(me.role==="coach"){
      S.tab="clients";
      if(window.MF){ try{ await MF.need("coach"); }catch(e){} }
      await appReady();
      try{ await loadClients(); }catch(e){}
      render(); window.__bootN=0;
      Promise.all([loadCoachTemplates(),loadDietTemplates()]).catch(()=>{});
      return;
    }
    try{ await openClient(me); }catch(e){}
    const qt=new URLSearchParams(location.search).get("tab"); if(qt==="supps"&&S.supps?.length){ S.tab="supps"; } else if(qt==="train"||qt==="food"){ S.tab=qt; if(qt==="food") S.date=today(); }
    await appReady();
    render(); window.__bootN=0;
    (async()=>{ if(me.role==="client"){ try{ await ensureHealth(); }catch(e){} } setTimeout(maybeOnboard,400); })();
  } finally {
    window.__bootBusy=false;
    if(window.__bootAgain){ window.__bootAgain=false; setTimeout(()=>boot(),800); }
  }
}
/* Assistants land here. They see ONLY the clients the coach assigned to them,
   read-only (profile summary, check-ins, messages). RLS enforces this server-side. */
function renderAssistantHome(){
  const nv=$("#nav"); if(nv) nv.classList.add("hidden");
  $("#top").innerHTML=`<div class="top-row"><div class="logo">MO<b>FIT</b></div><span class="pill glass">حساب مساعد</span><div class="sp"></div><button class="ibtn" onclick="logout()">خروج</button></div>`;
  assistantList();
}
async function assistantList(){
  $("#main").innerHTML=`<div class="card" style="text-align:center;padding:26px"><p class="hint">بيحمّل…</p></div>`;
  const { data:G } = await sb.from("assistant_assignments").select("client_id");
  const ids=(G||[]).map(g=>g.client_id);
  if(!ids.length){ $("#main").innerHTML=`<div class="card" style="text-align:center;padding:30px 20px;margin-top:18px"><div style="font-size:2.6rem;margin-bottom:8px">🤝</div>
    <h2 style="margin:0 0 6px">أهلاً ${esc((S.me.full_name||"").split(" ")[0])} 👋</h2>
    <p class="hint" style="margin:0">الكوتش لسه مخصّصش لك عملاء.<br>أول ما يضيفك لعميل هيظهر هنا.</p></div>`; return; }
  const { data:cs } = await sb.from("profiles").select("id,full_name,email,phone,sex,age,goal").in("id",ids);
  $("#main").innerHTML=`<div class="card" style="margin-top:14px"><div class="card-h"><div class="ic dark">👥</div><h2>العملاء المخصّصين لك (${(cs||[]).length})<small>قراءة بس</small></h2></div>
    ${(cs||[]).map(c=>`<div class="item" data-ac="${c.id}" style="padding:10px 0;cursor:pointer"><div class="av">${initials(c)}</div>
      <div class="nm"><b>${esc(c.full_name||c.email||"")}</b><small>${esc(c.phone||c.email||"")}</small></div><span class="hint">‹</span></div>`).join("")}</div>`;
  $("#main").querySelectorAll("[data-ac]").forEach(r=>r.onclick=()=>assistantClient(ids.find(i=>i===r.dataset.ac),(cs||[]).find(c=>c.id===r.dataset.ac)));
}
async function assistantClient(cid,c){
  $("#main").innerHTML=`<div class="card" style="text-align:center;padding:26px"><p class="hint">بيحمّل…</p></div>`;
  const [{ data:ci }, { data:ms }] = await Promise.all([
    sb.from("checkins").select("*").eq("client_id",cid).order("created_at",{ascending:false}).limit(10),
    sb.from("messages").select("*").eq("client_id",cid).order("created_at",{ascending:false}).limit(50) ]);
  $("#main").innerHTML=`<button class="btn sm ghost" id="acBack" style="margin:10px 0">← كل العملاء</button>
    <div class="card"><div class="card-h"><div class="ic dark">👤</div><h2>${esc(c.full_name||c.email||"")}<small>ملف العميل – قراءة بس</small></h2></div>
      <p class="hint" style="margin:0">${[c.sex,c.age?c.age+" سنة":"",c.goal].filter(Boolean).map(esc).join(" · ")||"—"}<br><span dir="ltr">${esc(c.phone||"")}</span></p></div>
    <div class="card"><div class="card-h"><div class="ic dark">✅</div><h2>آخر التشيك إن (${(ci||[]).length})</h2></div>
      ${(ci||[]).length?(ci||[]).map(x=>`<div class="item" style="padding:8px 0"><div class="nm"><b>${esc(x.date||x.log_date||(x.created_at||"").slice(0,10))}</b><small>${esc([x.weight?x.weight+" كجم":"",x.notes||x.coach_reply||""].filter(Boolean).join(" · "))}</small></div></div>`).join(""):'<p class="hint">مفيش تشيك إن لسه.</p>'}</div>
    <div class="card"><div class="card-h"><div class="ic dark">💬</div><h2>الرسايل (${(ms||[]).length})<small>قراءة بس</small></h2></div>
      ${(ms||[]).length?(ms||[]).reverse().map(m=>`<div class="msg ${m.sender_role==="coach"?"mine":""}" style="margin:6px 0"><small class="hint">${esc(m.sender_role||"")} · ${esc((m.created_at||"").slice(0,16).replace("T"," "))}</small><div>${esc(m.body||m.text||"")}</div></div>`).join(""):'<p class="hint">مفيش رسايل.</p>'}</div>`;
  $("#acBack").onclick=assistantList;
  window.scrollTo(0,0);
}
async function openClient(p){
  S.client=p; S.week=currentWeek(p); S.date=today(); S.bodyWeek=null;
  const pre=window._progPre; window._progPre=null;
  let data=null, error=null;
  if(navigator.onLine===false){
    /* offline: the saved program is the program. No query, no wait, no retry loop. */
    data=cacheGet("prog_"+p.id)||[];
    if(!data.length) error=new Error("offline");
  } else {
  try{
    const q=(pre&&pre.id===p.id&&pre.p)||sb.from("program_exercises").select("*").eq("client_id",p.id).order("day_no").order("position");
    const r=await raceMs(q,3000);
    if(r&&!r.error) data=r.data; else error=(r&&r.error)||new Error("timeout");
  }catch(e){ error=e; }
  }
  S.program=error? (cacheGet("prog_"+p.id)||[]) : (data||[]); if(!error) cacheSet("prog_"+p.id,S.program);
  S.progErr=!!error; S.dietRetry=0;
  /* the coach's "لسه متعملش" flag only hides a program that isn't there: once exercises exist the client
     sees them (Dec 20 — a client with a finished plan was reading "الكوتش لسه بيجهّز" because of it). */
  S.progPending=!!p.program_pending&&S.me?.role!=="coach"&&!(S.program||[]).length;
  if(S.progPending) S.program=[];
  S.dietPending=!!p.diet_pending&&S.me?.role!=="coach";
  /* a program that dropped retries itself once, in the background; the card also has a button */
  if(error) setTimeout(()=>{ if(S.client&&S.client.id===p.id&&S.progErr) reloadPlan(); },1500);
  /* the diet flag hides a diet that isn't built yet — one tiny query says whether items exist */
  sb.from("diet_plan_items").select("id").eq("client_id",p.id).limit(1).then(r=>{
    if(!r||r.error||!S.client||S.client.id!==p.id) return;
    if((r.data||[]).length){ S.dietPending=false; if(document.querySelector("#hN.plan-wait")) render(); }
  },()=>{});
  const days=[...new Set(S.program.map(e=>e.day_no))];
  S.day = todayDayNo() || days[0] || 1;
  /* supplements only decide whether one more tab exists: read them from the phone's cache now and
     let the fetch land in the background instead of holding the first screen for up to 3s */
  S.supps=cacheGet("supps_"+p.id)||[];
  if(S.me?.role!=="coach"){ const t0=Date.now(); loadSupps(p).then(()=>{ if(S.client&&S.client.id===p.id&&S.supps?.length&&S.tab==="home"&&Date.now()-t0<8000) render(); }).catch(()=>{}); }
}
/* One shared retry for the program list: the automatic retry and the card's button both land here. */
async function reloadPlan(){
  const p=S.client; if(!p) return;
  let r=null; try{ r=await raceMs(sb.from("program_exercises").select("*").eq("client_id",p.id).order("day_no").order("position"),15000); }catch(e){ r=null; }
  if(!S.client||S.client.id!==p.id) return;
  if(r&&!r.error){ S.program=r.data||[]; S.progErr=false; cacheSet("prog_"+p.id,S.program); render(); }
  else { const b=document.querySelector("#pwRetry"); if(b){ b.disabled=false; b.textContent="جرّب تاني"; } }
}
async function refreshClient(){ const { data } = await sb.from("profiles").select("*").eq("id",S.client.id).single(); const tab=S.tab, day=S.day, wk=S.week; await openClient(data); S.tab=tab; S.day=day; S.week=wk; }
/* every tab key in the app, so a nav button can never print the word "undefined"
   when a module adds a tab whose label (or icon) did not arrive with it. */
const NAV_LABEL={home:"الرئيسية",train:"التمرين",food:"التغذية",habits:"العادات",body:"التقدم",form:"الفورم",motion:"الحركة",supps:"المكملات",ai:"المساعد",setup:"التحكم",clients:"العملاء",refs:"المراجع",videos:"التمارين",foods:"الأطعمة",inbox:"الوارد",chats:"الرسايل",cockpit:"الرادار",desk:"مكتب المدرب",nutools:"أدوات التغذية",subs:"الاشتراكات",cal:"التقويم",intake:"الاستمارات",followup:"المتابعة",hub:"الملف",league:"الليج"};
function tabs(){
  if(S.me.role==="coach" && !S.client) return [["clients","العملاء"],["refs","المراجع"],["videos","التمارين"],["foods","الأطعمة"]];
  const t=[["home","الرئيسية"],["train","التمرين"],["food","التغذية"],["habits","العادات"],["body","التقدم"],["form","الفورم"],["motion","الحركة"]];
  if(S.me.role!=="coach" && S.supps?.length) t.push(["supps","المكملات"]);
  if(S.me.role==="coach") t.push(["setup","التحكم"]);
  if(S.me.role!=="coach" && S.aiOn) t.push(["ai","المساعد"]);
  return t;
}
function renderTop(){
  const c=S.client, coachHome=S.me.role==="coach"&&!c;
  if(coachHome){
    $("#top").innerHTML=`<div class="top-row"><div class="logo">MO<b>FIT</b></div><span class="pill glass">لوحة الكوتش</span><div class="sp"></div><button class="ibtn" onclick="logout()">خروج</button></div>
      <div class="hello"><div class="av">${initials(S.me)}</div><div><h1>أهلاً كوتش ${esc((S.me.full_name||"").split(" ")[0])} 👋</h1><p>${S.coachClients.length} عميل · ${S.coachClients.filter(x=>x.active).length} مفعّل</p></div></div>`;
    return;
  }
  /* the client sees the day's target (the coach's carb cycle already applied), never the
     plan's number beside it: one calorie figure on the header, the home ring and the food tab. */
  const wk=currentWeek(c), t=(S.me.role==="coach"?targets(c,shownDayType(c)):dayTargets(c,shownDayType(c),today()));
  $("#top").innerHTML=`<div class="top-row"><div class="logo">MO<b>FIT</b></div><div class="sp"></div>${S.me.role==="coach"?"":`<button class="ibtn" onclick="contactCoach()" title="كلّم الكوتش">💬 الكوتش</button><button class="ibtn" onclick="logout()">خروج</button>`}</div>
    <div class="hello"><div class="av">${initials(c)}</div><div><h1>${S.me.role==="coach"?esc(c.full_name||c.email):"أهلاً، "+esc((c.full_name||"").split(" ")[0])+" 👋"}</h1>
      <p>${esc(c.goal||"")}${c.level?" · "+LEVELS[c.level]?.icon+" "+esc(c.level):""}${t.kcal?" · "+fmt(t.kcal)+" kcal":""}</p></div>
      <div class="ringwrap">${(()=>{ const tot=planWeeks(c), v=tot?wk:wInBlock(wk), mx=tot||BLOCK, sb=tot?"من "+tot:"بلوك "+blockOf(wk); return ring(v,mx,{size:64,stroke:7,color:"#F97316",track:"rgba(255,255,255,.15)",label:v,sub:sb,textColor:"#fff"}); })()}</div></div>`;
}
function render(){
  /* Per-screen code: a tab whose files have not arrived yet loads them first, behind the
     same skeleton the app already shows, then draws. Nothing else about a screen changes. */
  try{
    if(window.MF&&S&&S.tab&&MF.screen&&MF.screen(S.tab)&&!MF.have(MF.screen(S.tab))){
      const host=$("#main"); if(host&&!host.querySelector(".skel")) host.innerHTML=skelCards();
      MF.need(MF.screen(S.tab)).then(()=>{ render(); },()=>{});
      return;
    }
  }catch(e){}
  renderTop();
  document.body.classList.toggle("tab-motion",S.tab==="motion");
  $("#nav").innerHTML=tabs().map(([k,l])=>`<button data-tab="${k}" class="${S.tab===k?"on":""}">${ICON[k]||ICON.home||""}<span>${l||NAV_LABEL[k]||k}</span></button>`).join("");
  $("#nav").querySelectorAll("button").forEach(b=>b.onclick=()=>{ S.tab=b.dataset.tab; if(S.tab==="motion") S.motionEx=null; render(); window.scrollTo(0,0); });
  const m=$("#main"); m.innerHTML="";
  if(S.me.role==="coach" && S.client){
    const bar=document.createElement("div"); bar.className="coachbar";
    bar.innerHTML=`<div class="av">${initials(S.client)}</div><b>وضع الكوتش<small>أي تعديل هنا بيتحفظ في بيانات ${esc(S.client.full_name||"العميل")}</small></b><button class="btn sm navy bk-btn"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg><span>العملاء</span></button>`;
    bar.querySelector("button").onclick=async()=>{ S.client=null; S.tab="clients"; stopRest(); if(window.MF){ try{ await MF.need("coach"); }catch(e){} } await loadClients(); render(); };
    m.appendChild(bar);
  }
  const host=document.createElement("div"); m.appendChild(host);
  try{ const r=({home:window.viewHome,train:window.viewTrain,food:window.viewFood,habits:window.viewHabits,body:window.viewBody,form:window.viewFormLab,motion:window.viewMotion,setup:window.viewSetup,supps:window.viewSupps,clients:window.viewClients,refs:window.viewRefs,videos:window.viewVideos,foods:window.viewFoods,ai:window.viewAiChat}[S.tab]||viewHome)(host); if(r&&r.catch) r.catch(e=>{ console.warn(e); waitCard(host,n=>{ window.__rn=n; render(); },window.__rn||0); }); }catch(e){ console.warn(e); waitCard(host,n=>{ window.__rn=n; render(); },window.__rn||0); }
}

/* ======================================================================
   HOME
   ====================================================================== */
/* weekly recap card (client Home): this week's sets, volume, new bests, weight change. Shows only once something is logged. */
function weekRecapHTML(all,bodyRows,wk){
  const cur=all.filter(x=>x.week===wk&&logged(x)); if(!cur.length) return "";
  const vol=cur.reduce((a,x)=>a+(+x.reps||0)*(+x.weight||0),0);
  const bestBy=(rows)=>{ const m={}; rows.forEach(x=>{ const v=e1rm(x)||0; if(v>(m[x.exercise_id]||0)) m[x.exercise_id]=v; }); return m; };
  const nowB=bestBy(cur), before=bestBy(all.filter(x=>x.week<wk&&logged(x)));
  const prs=Object.keys(nowB).filter(k=>before[k]>0&&nowB[k]>before[k]*1.005).length;
  const wts=(bodyRows||[]).filter(b=>b.weight!=null&&b.week<=wk).sort((x,y)=>x.week-y.week);
  let wd=""; if(wts.length>=2){ const d=+wts[wts.length-1].weight-+wts[wts.length-2].weight; wd=`<div style="background:var(--c30-tint,#EEF1F6);border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:2px"><small style="opacity:.75">الوزن</small><b class="num" style="font-size:1.5rem">${d>0?"+":""}${fmt(d,1)}</b><small style="opacity:.7">كجم عن آخر قياس</small></div>`; }
  return `<div class="card" id="recapCard"><div class="card-h"><div class="ic acc">📊</div><h2>ملخص أسبوعك<small>أسبوع ${wk} لحد دلوقتي</small></h2></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><div style="background:var(--c30-tint,#EEF1F6);border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:2px"><small style="opacity:.75">مجموعات</small><b class="num" style="font-size:1.5rem">${cur.length}</b><small style="opacity:.7">اتسجلت</small></div>
    <div style="background:var(--c30-tint,#EEF1F6);border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:2px"><small style="opacity:.75">حجم التمرين</small><b class="num" style="font-size:1.5rem">${fmt(Math.round(vol))}</b><small style="opacity:.7">كجم إجمالي</small></div>
    <div style="background:var(--c30-tint,#EEF1F6);border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:2px"><small style="opacity:.75">أرقام جديدة</small><b class="num" style="font-size:1.5rem">${prs}</b><small style="opacity:.7">تمرين اتحسّن</small></div>${wd}</div></div>`;
}
function wsRows(id){ const w=window._ws; if(!w||w.id!==id||Date.now()-w.t>2000) window._ws={id,t:Date.now(),p:sb.from("workout_sessions").select("log_date,week,duration_min,rpe,volume").eq("client_id",id).order("log_date").then(r=>r)}; return window._ws.p; }
async function viewHome(el){ window._ws=null;
  const p=S.client, t=dayTargets(p,shownDayType(p),today()), wk=currentWeek(p), dn=todayDayNo();
  const todayEx=S.program.filter(e=>e.day_no===dn);
  el.innerHTML=`${progWait()?planningCard("train"):planUnknown()?planRetryCard("train"):`<div class="card dark hero"><div class="card-h"><div class="ic">💪</div><h2>تمرين النهارده<small>${dn?"يوم "+dn+(dayLabel(dn)?" · "+esc(dayLabel(dn)):""):"يوم راحة واستشفاء"}</small></h2>${dn?`<span class="pill acc">${todayEx.length} تمارين</span>`:""}</div>
      ${dn?`<div class="hero-body">${anatomySVG(muscleVol(todayEx.map(e=>[e.name,e.sets])),{dark:true})}<div>${muscleLegend(muscleVol(todayEx.map(e=>[e.name,e.sets])),{dark:true})}<small class="hero-sub">${todayEx.length} تمارين · ${todayEx.reduce((a,e)=>a+(+e.sets||0),0)} مجموعة</small></div></div><button class="btn primary block" style="margin-top:10px" id="goTrain">ابدأ التمرين ←</button>`
          :`<p class="hint">😴 الراحة جزء من التطور. سجّل نومك ومياهك وخطواتك في العادات.</p>`}</div>`}
    <div id="hToday"></div><div id="hMiss"></div><div id="hFirst"></div>
    <div class="card" id="hN"><div class="card-h"><div class="ic acc">🍽</div><h2>تغذية النهارده<small>${niceDate(today())}</small></h2></div><p class="muted">جارٍ التحميل…</p></div>
    <button class="conn-entry" id="connEntry" type="button"><span class="ce-ic">🔗</span><span class="ce-t"><b>كونيكشن</b><small>مصادرك · جاهزيتك · الإدخال اليدوي</small></span><span class="ce-chev">‹</span></button>
    <div id="hCardio"></div>
    <div class="hsec"><span>تقدمك</span></div>
    <div id="hRecap"></div><div id="hFlame"></div><div id="hReady"></div><div id="hStreak"></div>
    <div class="card" id="hH"></div>
    <div class="card" id="hF"></div>
    <div class="hsec"><span>جسمك</span></div>
    <div class="card" id="hB"></div><div id="hGoal"></div><div id="hComp"></div><div id="hStr"></div><div id="hLoad"></div><div id="hHr"></div>
    <div class="hsec"><span>الكوتش والاشتراك</span></div>
    <div id="hCI"></div>
    ${tipCardHTML()}
    ${S.me.role==="client"?installCardHTML():""}`;
  wireInstall(); wirePlanRetry(el);
  $("#goTrain")&&($("#goTrain").onclick=()=>{ S.tab="train"; S.day=dn; S.week=wk; render(); });
  homeCheckinCard(p,wk);
  const id=p.id;
  const [meals,hab,body,sets]=await Promise.all([
    homeQuery(id,"meals",()=>sb.from("meal_items").select("kcal,protein,carbs,fat").eq("client_id",id).eq("log_date",today())),
    homeQuery(id,"habits",()=>sb.from("habits").select("*").eq("client_id",id).order("log_date")),
    homeQuery(id,"body",()=>sb.from("body_logs").select("*").eq("client_id",id).order("week")),
    homeQuery(id,"sets",()=>sb.from("set_logs").select("exercise_id,week,set_no,reps,weight,rir,failure").eq("client_id",id)),
  ]);
  if([meals,hab,body,sets].some(r=>r&&r.cachedAt)){
    const at=homeCacheNewest(id);
    if(at){
      const hd=$("#hToday"), line=document.createElement("div"), d=new Date(at), pad=n=>String(n).padStart(2,"0");
      line.id="homeStale"; line.className="hint"; line.style.cssText="margin:2px 2px 10px;font-size:.85rem;opacity:.75";
      line.textContent="آخر تحديث: "+d.toLocaleDateString("ar-EG",{day:"numeric",month:"long"})+" · "+pad(d.getHours())+":"+pad(d.getMinutes());
      if(hd&&hd.parentNode) hd.parentNode.insertBefore(line,hd); else el.insertBefore(line,el.firstChild);
    }
  }
  const mc=$("#hMiss"); if(mc){ mc.innerHTML=missedCard(p, sets.data); const b=$("#doMissed"); if(b) b.onclick=()=>{ S.tab="train"; S.day=+b.dataset.d; S.week=+b.dataset.w; render(); }; }
  try{ const rc=$("#hRecap"); if(rc) rc.innerHTML=weekRecapHTML(sets.data||[],body.data||[],wk); }catch(e){}
  const mt=macroTotals(meals.data||[]), tot=mt.tot;
  $("#hN").innerHTML=`<div class="card-h"><div class="ic acc">🍽</div><h2>تغذية النهارده<small>${niceDate(today())}</small></h2><button class="btn sm" id="goFood">سجّل أكلك</button></div>
    <div style="display:flex;gap:16px;align-items:center">${ring(tot.kcal,t.kcal||1,{size:118,label:partLabel(tot.kcal,mt.miss.kcal),sub:"من "+fmt(t.kcal)+" kcal"})}
    <div style="flex:1">${macroRow("بروتين",tot.P,t.P,"جم","",mt.miss.P)}${macroRow("كارب",tot.C,t.C,"جم","navy",mt.miss.C)}${macroRow("دهون",tot.F,t.F,"جم","navy",mt.miss.F)}</div></div>${microStrip(meals.data||[])}${mt.part?`<div class="part-note">علامة + معناها المجموع على الأقل: فيه صنف مسجّل من غير القيمة دي.</div>`:""}${window.egyScanOpen?`<button class="btn sm navy block" id="goScan" style="margin-top:10px">📸 صوّر أكلك — أكل مصري ≈</button>`:""}${window.NUTRI?`<button class="btn sm block" id="goNutri" style="margin-top:8px">📊 التغذية الذكية — حلقات وبلايليست وعزومة</button>`:""}`;
  $("#goFood").onclick=()=>{ S.tab="food"; S.date=today(); render(); };
  const goScan=$("#goScan"); if(goScan) goScan.onclick=()=>window.egyScanOpen();
  const goNutri=$("#goNutri"); if(goNutri) goNutri.onclick=()=>window.NUTRI.sheet("rings");
  if(S.dietPending){ const hn=$("#hN"); hn.className="card plan-wait"; hn.innerHTML=planningInner("food"); }
  $("#hF").innerHTML=`<div class="card-h"><div class="ic acc">🔥</div><h2>الفشل العضلي<small>الأسبوع ${wk}</small></h2></div>`+failureSummary((sets.data||[]).filter(s=>s.week===wk));
  const H=hab.data||[];
  $("#hCardio").innerHTML=cardioCardHTML(p,H,wk); wireCardioCard();
  loadCardHTML(p).then(h=>{ const x=$("#hLoad"); if(x) x.innerHTML=h; });
  if(typeof flameHeroHTML==="function") flameHeroHTML(p).then(h=>{ const x=$("#hFlame"); if(x){ x.innerHTML=h; if(window.flameAfter) flameAfter(x,p); } }).catch(()=>{});
  { const rdy=$("#hReady"); if(rdy&&typeof readinessCardHTML==="function"){ rdy.innerHTML=readinessCardHTML(p); wireReadiness(rdy,p); } }
  if(typeof firstWeekHTML==="function"&&S.me.role==="client") firstWeekHTML(p).then(h=>{ const x=$("#hFirst"); if(x){ x.innerHTML=h; if(window.firstWeekAfter) firstWeekAfter(x,p); } }).catch(()=>{});
  if(typeof streakCardHTML==="function") streakCardHTML(p).then(h=>{ const x=$("#hStreak"); if(x){ x.innerHTML=h; if(window.streakAfter&&S.me.role==="client") streakAfter(p); } }).catch(()=>{});
  $("#hH").innerHTML=`<div class="card-h"><div class="ic">✅</div><h2>الالتزام<small>${H.length} يوم مسجّل</small></h2></div>
    <div class="grid4"><div class="stat"><div class="l">🥗 الدايت</div><div class="v">${pct(avg(H.map(h=>h.diet)))}</div></div>
    <div class="stat"><div class="l">💪 التمرين</div><div class="v">${pct(avg(H.map(h=>h.training)))}</div></div>
    <div class="stat"><div class="l">🏃 الكارديو</div><div class="v">${pct(avg(H.map(h=>h.cardio)))}</div></div>
    <div class="stat"><div class="l">💤 النوم</div><div class="v num">${fmt(avg(H.map(h=>h.sleep_hours)),1)}</div><div class="s">ساعة</div></div></div>
    <div style="margin-top:12px">${heatmap(p,H)}</div>`;
  const B=(body.data||[]).filter(b=>b.weight), startW=(body.data||[]).find(b=>b.week===0)?.weight ?? p.start_weight, cur=B.length?+B[B.length-1].weight:null;
  const bmi=cur&&p.height_cm?cur/((p.height_cm/100)**2):null, ch=cur&&startW&&wOk(+cur)&&wOk(+startW)?cur-startW:null;
  $("#hB").innerHTML=`<div class="card-h"><div class="ic">⚖</div><h2>الجسم<small>الوزن والقياسات</small></h2></div>
    <div class="grid3"><div class="stat dark"><div class="l">الوزن الحالي</div><div class="v num">${fmt(cur,1)}</div><div class="s">كجم</div></div>
    <div class="stat ${ch!==null&&ch<0?"acc":""}"><div class="l">التغيّر</div><div class="v num">${ch===null?"—":(ch>0?"+":"")+fmt(ch,1)}</div><div class="s">كجم منذ البداية</div></div>
    <div class="stat"><div class="l">BMI</div><div class="v num">${fmt(bmi,1)}</div></div></div>${lineChart(B.map(b=>({x:b.week,y:+b.weight})),"الوزن (كجم)")}`;
  // v5: today's focus + science cards
  const exIds=new Set(todayEx.map(e=>e.id)), sDay=(sets.data||[]).filter(s=>s.week===wk&&exIds.has(s.exercise_id)).length;
  const ht=$("#hToday"); if(ht&&S.me.role==="client"){ ht.innerHTML=todayCardHTML(p,{dn,setsThisDay:sDay,meals:(meals.data||[]).length,habitToday:H.find(h=>h.log_date===today()),ready:readinessToday()}); wireToday(dn,wk); }
  const lastM=[...(body.data||[])].reverse().find(b=>b.waist||b.bodyfat)||{}, mW={...lastM, weight:lastM.weight||cur};
  $("#hGoal").innerHTML=goalCardHTML(p,body.data||[]);
  $("#hComp").innerHTML=cur?bodyCompCard(p,mW):"";
  $("#hStr").innerHTML=strengthCardHTML(p,sets.data||[],cur||p.start_weight);
  const drawHr=()=>{ $("#hHr").innerHTML=hrCardHTML(p); wireHr(p,drawHr); }; drawHr();
  const ce=$("#connEntry"); if(ce&&S.me.role==="client") ce.onclick=()=>window.openConnection&&window.openConnection();
}
function heatmap(p,H){
  const by=Object.fromEntries(H.map(h=>[h.log_date,dayScore(h)]));
  const start=p.start_date||today(), wk=currentWeek(p);
  let html=`<div class="heat"><span></span>${["1","2","3","4","5","6","7"].map(d=>`<span style="text-align:center">${d}</span>`).join("")}`;
  const b0=(blockOf(wk)-1)*BLOCK;
  for(let w=b0+1;w<=Math.max(wk,b0+4)&&w<=b0+BLOCK;w++){
    html+=`<span>أ${w}</span>`;
    for(let d=0;d<7;d++){ const iso=addDays(start,(w-1)*7+d), s=by[iso]; const lv=s===undefined||s===null?"":s>=.9?"l4":s>=.7?"l3":s>=.45?"l2":"l1"; html+=`<i class="${lv} ${iso===today()?"today":""}" style="--k:${(w-b0-1)+d}" title="${iso}"></i>`; }
  }
  return html+`</div><div class="legend"><span><i style="background:#FED7AA"></i>ضعيف</span><span><i style="background:#FB923C"></i>كويس</span><span><i style="background:#F97316"></i>ممتاز</span></div>`;
}
function failureSummary(sets){
  const done=sets.filter(logged);
  if(!done.length) return emptyBox("🏋️","لسه مفيش مجموعات الأسبوع ده","سجّل أول مجموعة في تمرينك وهتلاقي ملخص الفشل والـRIR هنا.","","es-sm");
  const fail=done.filter(isFailure).length, near=done.filter(s=>!isFailure(s)&&s.rir!==null&&+s.rir<=2).length, far=done.length-fail-near;
  const w=v=>(v/done.length*100).toFixed(1)+"%";
  return `<div class="grid4"><div class="stat"><div class="l">مجموعات</div><div class="v">${done.length}</div></div>
    <div class="stat acc"><div class="l">🔥 للفشل</div><div class="v">${fail}</div></div>
    <div class="stat"><div class="l">RIR 1-2</div><div class="v">${near}</div></div>
    <div class="stat"><div class="l">متوسط RIR</div><div class="v num">${fmt(avg(done.map(s=>s.rir)),1)}</div></div></div>
    <div class="stack"><i style="width:${w(fail)};background:#F97316"></i><i style="width:${w(near)};background:#0F172A"></i><i style="width:${w(far)};background:#CBD5E1"></i></div>
    <div class="legend"><span><i style="background:#F97316"></i>فشل (RIR 0)</span><span><i style="background:#0F172A"></i>قريبة RIR 1-2</span><span><i style="background:#CBD5E1"></i>RIR 3+</span></div>`;
}

/* ======================================================================
   TRAINING
   ====================================================================== */
/* الكارديو: البروتوكولات اللي الكوتش ظبّطها بتظهر في آخر قسم التمرين،
   وكل واحد ليه زرار «خلصته» بيسجّل client_events (kind=cardio). */
function mountCardioCard(list,p,el){
  try{
    if(!window.mofitCardio||!list) return;
    const isCoach=!!(S.me&&S.me.role==="coach");
    const html=window.mofitCardio.clientCardHTML(p,isCoach);
    if(!html||!html.trim()) return;
    const host=document.createElement("div"); host.innerHTML=html;
    const card=host.firstElementChild; if(!card) return;
    list.appendChild(card);
    window.mofitCardio.wireClient(card,p,()=>viewTrain(el));
  }catch(e){}
}
async function viewTrain(el){
  if(progWait()||planUnknown()){ el.innerHTML=progWait()?planningCard("train"):planRetryCard("train"); wirePlanRetry(el); const _pw=document.createElement("div"); el.appendChild(_pw); mountCardioCard(_pw,S.client,el); return; }
  const p=S.client, wkNow=currentWeek(p), tdn=todayDayNo();
  const days=[...new Set(S.program.map(e=>e.day_no))].sort((a,b)=>a-b);
  if(!days.length){ el.innerHTML=`<div class="card">${S.me.role==="coach"?emptyBox("📋","العميل ده لسه مالوش برنامج","حط برنامج التمرين من تبويب التحكم وهيظهرله هنا.",{label:"⚙️ روح للتحكم",go:"setup"}):emptyBox("📋","برنامجك بيتجهّز","الكوتش لسه ما حطش برنامج التمرين – هيظهر هنا أول ما يخلص.")}</div>`; const _cw=document.createElement("div"); el.appendChild(_cw); mountCardioCard(_cw,p,el); return; }
  const maxD=Math.max(...days);
  el.innerHTML=`<div class="card"><div class="card-h"><div class="ic dark">📅</div><h2>${esc(p.split_name||"برنامج التمرين")}<small>${p.level?LEVELS[p.level]?.icon+" "+esc(p.level)+" · ":""}${days.length} أيام في الأسبوع</small></h2></div>
      <div class="scroller" id="dayCards">${[...Array(7)].map((_,i)=>{ const d=i+1, has=days.includes(d); return `<button class="daycard ${S.day===d?"on":""} ${has?"":"rest"}" data-d="${d}">${d===tdn?'<span class="dot"></span>':""}<b>${has?"يوم "+d:"راحة"}</b><small>${has?esc(dayLabel(d)||S.program.filter(e=>e.day_no===d).length+" تمارين"):"😴 استشفاء"}</small>${has?`<span class="dmus">${Object.entries(muscleVol(S.program.filter(e=>e.day_no===d).map(e=>[e.name,e.sets]))).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([m])=>`<i style="background:${mColor(m)}" title="${m}"></i>`).join("")}</span>`:""}</button>`; }).join("")}</div>
      <div class="muted" style="margin:8px 0 6px;font-weight:700">الأسبوع</div>
      ${blockNavHTML(S.week,p)}<div class="scroller" id="wkChips">${planWeekList(p,S.week).map(w=>`<button class="chip ${S.week===w?"on":""} ${wkNow===w?"cur":""}" data-w="${w}">${w}${isDeload(p,w)?" 🔄":""}</button>`).join("")}</div></div>
    <div class="card tools hidden" id="tTools"></div><div id="tPrep"></div><div id="exList"></div><div class="card" id="failCard"></div>`;
  { const dc=$("#dayCards"), wc=$("#wkChips"), sel=dc&&dc.querySelector(".daycard.on");
    [dc,wc].forEach(r=>{ if(!r) return; let x0=0; r.addEventListener("pointerdown",e=>{x0=e.clientX;r._drag=false;},{passive:true}); r.addEventListener("pointermove",e=>{ if(Math.abs(e.clientX-x0)>8) r._drag=true; },{passive:true}); const end=()=>setTimeout(()=>{r._drag=false;},140); r.addEventListener("pointerup",end,{passive:true}); r.addEventListener("pointercancel",()=>{r._drag=true;end();},{passive:true}); r.addEventListener("click",e=>{ if(r._drag){ e.stopPropagation(); e.preventDefault(); } },true); });
    if(dc){ if(window._dcX!=null) dc.scrollLeft=window._dcX; else if(sel){ const dr=dc.getBoundingClientRect(), sr=sel.getBoundingClientRect(), t=dc.scrollLeft+(sr.left-dr.left)-(dc.clientWidth-sr.width)/2; if(sr.left<dr.left||sr.right>dr.right) dc.scrollLeft=t; } }
    if(wc){ if(window._wcX!=null) wc.scrollLeft=window._wcX; else restoreWeekChips(el); }
    window._dcX=null; window._wcX=null; }
  el.querySelectorAll("[data-d]").forEach(b=>b.onclick=()=>{ window._dcX=$("#dayCards")?.scrollLeft; S.day=+b.dataset.d; viewTrain(el);});
  el.querySelectorAll("[data-w]").forEach(b=>b.onclick=()=>{ window._wcX=$("#wkChips")?.scrollLeft; S.week=+b.dataset.w; viewTrain(el);});
  const allEx=S.program.filter(e=>e.day_no===S.day), exs=trainMode()==="quick"?allEx.slice(0,4):allEx, list=$("#exList");
  const tt=$("#tTools"); if(allEx.length&&S.me.role!=="coach"&&S.week===wkNow){ tt.classList.remove("hidden"); tt.innerHTML=trainToolsHTML();
    tt.querySelectorAll("[data-mode]").forEach(b=>b.onclick=()=>{ setTrainMode(trainMode()===b.dataset.mode?"":b.dataset.mode); viewTrain(el); });
    $("#rdyBtn").onclick=()=>openReadiness(()=>viewTrain(el)); }
  if(!exs.length){ list.innerHTML=`<div class="card">${emptyBox("😴","يوم راحة واستشفاء","الراحة جزء من التطور – سجّل نومك ومياهك وخطواتك النهارده.",{label:"✅ سجّل عاداتك",go:"habits"})}</div>`; $("#failCard").remove(); if(window.mofitLottie) mofitLottie.empty(list); mountCardioCard(list,p,el); return; }
  const ids=exs.map(e=>e.id);
  /* the sets of this week and the one before it: saved copy offline, network with a
     ceiling online. Sets still queued on the phone are laid on top so the rows the
     client just filled are filled in when the screen is redrawn. */
  const lk="logs_"+p.id+"_"+S.day+"_"+S.week, wks=[S.week,S.week-1].filter(w=>w>=1);
  const lr=window.MFOFF? await MFOFF.offQuery(lk,()=>sb.from("set_logs").select("*").in("exercise_id",ids).in("week",wks),6000)
    : await sb.from("set_logs").select("*").in("exercise_id",ids).in("week",wks);
  const le=lr&&lr.error, ck=lk;
  let logs=(lr&&!le)?(lr.data||[]):(cacheGet(ck)||[]);
  if(typeof queuedRows==="function") logs=mergeQueued(logs,queuedRows("set_logs",r=>ids.indexOf(r.exercise_id)>=0&&wks.indexOf(r.week)>=0),"exercise_id|week|set_no");
  const lastBy={}, bestPrev={}; try{ const { data:hist } = await sb.from("set_logs").select("exercise_id,week,set_no,reps,weight,rir,failure").in("exercise_id",ids).lt("week",S.week); (hist||[]).forEach(h=>{ if(logged(h)){ const k=h.exercise_id+"_"+h.set_no; if(!lastBy[k]||h.week>lastBy[k].week) lastBy[k]=h; } const x=e1rm(h)||0; if(x>(bestPrev[h.exercise_id]||0)) bestPrev[h.exercise_id]=x; }); }catch(e){}
  const firstC=exs.findIndex(e=>isCompound(e.name));
  const seenM=new Set(), firstOfM=exs.map(e=>{ const m=muscleOf(e.name); if(m==="أخرى"||seenM.has(m)) return false; seenM.add(m); return true; });
  const prevW=ex=>Math.max(0,...[...Array(ex.sets)].map((_,i)=>+(get(ex.id,S.week-1,i+1)?.weight)||0));
  const deload=isDeload(p,S.week);
  const tp=$("#tPrep"); if(tp&&!deload){ tp.innerHTML=warmupCardHTML(p,exs,S.day); wireWarmup(tp); }
  if(deload) list.insertAdjacentHTML("beforeend",`<div class="card dark"><div class="card-h"><div class="ic">🔄</div><h2>أسبوع ديلود (تخفيف)<small>مجموعات أقل بحوالي 40% · أوزان أخف ~10% · RIR 3-4 · الهدف استشفاء مش أرقام</small></h2></div></div>`);
  const get=(ex,w,n)=>logs.find(l=>l.exercise_id===ex&&l.week===w&&l.set_no===n);
  exs.forEach((ex,idx)=>{
    const box=document.createElement("div"); box.className="ex"; const vid=videoFor(ex);
    const nSets=modeSets(weekSets(ex,p,S.week)), restS=modeRest(ex.rest_sec||90), alt=altChoice(ex.id), hint=progressionHint(ex,[...Array(ex.sets)].map((_,i)=>get(ex.id,S.week-1,i+1)).filter(Boolean),deload);
    const mus=muscleOf(ex.name); box.style.setProperty("--mc",mColor(mus));
    box.innerHTML=`<div class="ex-h"><div class="ex-n">${idx+1}</div><div class="ex-t">${mus!=="أخرى"?mChip(mus):""}<b data-vid>${esc(alt||ex.name)}</b>${alt?`<small style="display:block;color:#FDBA74;font-size:.7rem">بديل لـ ${esc(ex.name)}</small>`:""}
        <div class="ex-tags"><span class="pill glass">🎯 ${nSets}×${esc(ex.target_reps||"—")}</span>${deload?`<span class="pill glass">RIR 3-4</span>`:ex.target_rir?`<span class="pill glass">RIR ${esc(modeRir(ex.target_rir))}</span>`:""}<button class="pill glass" data-alt style="border:0;cursor:pointer">⇄ بديل</button><button class="pill glass" data-hist style="border:0;cursor:pointer">📈 السجل</button><button class="pill glass" data-exdb style="border:0;cursor:pointer" title="صور وشرح الأداء">📸 الأداء</button><button class="pill glass" data-motion style="border:0;cursor:pointer" title="شوف الحركة على جسمك">🧭 الحركة</button><button class="pill glass" data-why style="border:0;cursor:pointer" title="ليه التمرين ده في برنامجك">📚 ليه؟</button><button class="pill glass" data-pain style="border:0;cursor:pointer" title="حاسس بألم؟">🤕</button>${ex.rest_sec?`<span class="pill glass">⏱ ${restS}ث</span>`:""}${ex.tempo?`<span class="pill glass">🕒 ${esc(ex.tempo)}</span>`:""}<span class="pill acc" data-best></span></div></div>
        ${vid?`<button class="play" data-vid title="شاهد الأداء الصحيح">${ICON.play}</button>`:""}</div>
      <div class="ex-b">${hint?`<div class="prog ${hint.kind}">${hint.text}</div>`:""}${ex.tempo?tempoBlocks(ex.tempo):""}${ex.notes?`<p class="hint" style="margin:0 0 8px">📝 ${esc(ex.notes)}</p>`:""}${deload?"":idx===firstC?warmupHTML(hint?.w||prevW(ex)):firstOfM[idx]?feederHTML(hint?.w||prevW(ex),mus):""}
        <div class="set-head"><span>#</span><span>العدات</span><span>الوزن كجم</span><span>RIR</span><span>فشل</span><span></span></div><div data-sets></div>
        <button class="btn sm restbtn" data-rest>⏱ ابدأ الراحة (${restS} ث)</button></div>`;
    box.querySelectorAll("[data-vid]").forEach(b=>b.onclick=()=>openVideo(alt?{...ex,name:alt,video_url:null}:ex));
    box.querySelector("[data-alt]").onclick=()=>openAlts(ex,()=>viewTrain(el));
    box.querySelector("[data-hist]").onclick=()=>openExHistory(ex);
    box.querySelector("[data-exdb]").onclick=()=>mofitExdb.open(alt||ex.name);
    box.querySelector("[data-motion]").onclick=()=>window.openMotion(alt||ex.name);
    box.querySelector("[data-why]").onclick=()=>mofitReceipts.open(alt||ex.name);
    box.querySelector("[data-rest]").onclick=()=>startRest(restS, ex.name);
    box.querySelector("[data-pain]").onclick=()=>openPain(ex,()=>openAlts(ex,()=>viewTrain(el)));
    const setsEl=box.querySelector("[data-sets]");
    const updBest=()=>{ const best=Math.max(0,...[...Array(nSets)].map((_,i)=>e1rm(get(ex.id,S.week,i+1)||{})||0)); box.querySelector("[data-best]").textContent=best?"1RM≈"+fmt(best,1):""; };
    for(let n=1;n<=nSets;n++){
      const cur=get(ex.id,S.week,n)||{}, prev0=get(ex.id,S.week-1,n), prev=(prev0&&logged(prev0))?prev0:(lastBy[ex.id+"_"+n]||prev0), prevOld=prev&&prev.week!==S.week-1;
      const row=document.createElement("div"); row.className="set"+(logged(cur)?" done":"");
      row.innerHTML=`<div class="no">${n}</div>
        <input inputmode="numeric" placeholder="${esc(ex.target_reps||"عدات")}" value="${esc(cur.reps??"")}" data-k="reps">
        <input inputmode="decimal" placeholder="${hint?.w?fmt(hint.w,2):(prev?.weight??"كجم")}" value="${esc(cur.weight??"")}" data-k="weight">
        <select data-k="rir"><option value="">—</option>${[0,1,2,3,4,5].map(v=>`<option value="${v}" ${cur.rir!==null&&cur.rir!==undefined&&+cur.rir===v?"selected":""}>${v}</option>`).join("")}</select>
        <button class="fail ${cur.failure?"on":""}" data-k="failure" title="وصلت للفشل">🔥</button>
        <button class="more" title="تمبو / راحة / ملاحظات">⋯</button>
        ${prev&&logged(prev)?`<div class="prev">${prevOld?"آخر مرة (أسبوع "+prev.week+")":"الأسبوع اللي فات"}: <b class="num">${fmt(prev.reps)}×${fmt(prev.weight,1)}</b>${prev.rir!==null?" · RIR "+prev.rir:""}${isFailure(prev)?" · 🔥":""}</div>`:""}
        <div class="set-x hidden"><input placeholder="تمبو ${esc(ex.tempo||"")}" value="${esc(cur.tempo??"")}" data-k="tempo"><input inputmode="numeric" placeholder="راحة ث" value="${esc(cur.rest_sec??"")}" data-k="rest_sec"><input placeholder="ملاحظات" value="${esc(cur.notes??"")}" data-k="notes"></div>`;
      row.querySelector(".more").onclick=()=>row.querySelector(".set-x").classList.toggle("hidden");
      const save=async(startTimer)=>{
        const v=k=>row.querySelector(`[data-k="${k}"]`);
        const rec={ client_id:p.id, exercise_id:ex.id, week:S.week, set_no:n, reps:num(v("reps").value), weight:num(v("weight").value), rir:num(v("rir").value),
          failure:v("failure").classList.contains("on"), tempo:v("tempo").value.trim()||null, rest_sec:num(v("rest_sec").value), notes:[alt?"بديل: "+alt:null, v("notes").value.trim()||null].filter(Boolean).join(" · ")||null };
        if(rec.rir===0){ rec.failure=true; v("failure").classList.add("on"); }
        const wasDone=row.classList.contains("done");
        /* base = the row the phone had when this value was typed, so a later sync can tell
           "the client changed their own set" from "someone else changed it too" */
        const base=cur&&cur.id?{reps:cur.reps,weight:cur.weight,rir:cur.rir,failure:cur.failure}:null;
        const { data:saved, error, queued } = await dbWrite({op:"upsert",table:"set_logs",row:rec,onConflict:"client_id,exercise_id,week,set_no",base});
        if(error){ toast("خطأ في الحفظ: "+error.message); return; }
        if(queued) toast("📴 اتحفظت على الموبايل");
        if(S.me.role!=="coach"&&S.week===wkNow) markWorkoutStart(p.id,S.day);
        const i=logs.findIndex(l=>l.exercise_id===ex.id&&l.week===S.week&&l.set_no===n); if(i>=0) logs[i]=saved; else logs.push(saved);
        row.classList.toggle("done",logged(saved)); updBest(); renderFailCard();
        try{ navigator.vibrate&&navigator.vibrate(25); }catch(e){}
        const pr=e1rm(saved)||0; if(bestPrev[ex.id]>0&&pr>bestPrev[ex.id]*1.005){ celebratePR(alt||ex.name,pr,bestPrev[ex.id]); bestPrev[ex.id]=pr; }
        cacheSet(ck,logs); if(startTimer && !wasDone && rec.reps!==null && n<nSets) startRest(rec.rest_sec||restS, `${ex.name} · بعد مجموعة ${n}`);
      };
      /* the +/- steppers fire a synthetic change event (isTrusted=false): adjusting a number must never open the rest timer. It starts only when the user types a value, or taps "ابدأ الراحة". */
      row.querySelectorAll("input,select").forEach(i=>i.addEventListener("change",ev=>save(ev.isTrusted!==false&&(i.dataset.k==="reps"||i.dataset.k==="weight"))));
      row.querySelector(".fail").onclick=e=>{ e.currentTarget.classList.toggle("on"); save(false); };
      setsEl.appendChild(row);
    }
    updBest(); list.appendChild(box);
  });
  if(S.week===wkNow){ const fin=document.createElement("div"); list.appendChild(fin);
    const drawFin=async()=>{ fin.innerHTML=await finishCardHTML(p,S.day,S.week); const b=fin.querySelector("#finBtn"); if(b) b.onclick=()=>openFinish(p,S.day,S.week,exs,logs,drawFin); };
    drawFin(); }
  mountCardioCard(list,p,el);
  const renderFailCard=async()=>{
    const fc=$("#failCard"); if(!fc) return;
    const { data:all } = await sb.from("set_logs").select("exercise_id,week,reps,weight,rir,failure").eq("client_id",p.id);
    const A=(all||[]).filter(s=>ids.includes(s.exercise_id));
    let html=`<div class="card-h"><div class="ic acc">🔥</div><h2>متتبع الفشل العضلي<small>يوم ${S.day} · الأسبوع ${S.week}</small></h2></div>`+failureSummary(A.filter(s=>s.week===S.week));
    html+=`<div class="scrollx" style="margin-top:12px"><table><tr><th style="text-align:start">التمرين</th><th>🔥</th><th>أفضل 1RM</th><th>التطور</th></tr>`;
    exs.forEach(ex=>{
      const mine=A.filter(s=>s.exercise_id===ex.id), wk=mine.filter(s=>s.week===S.week);
      const best=w=>Math.max(0,...mine.filter(s=>s.week===w).map(s=>e1rm(s)||0));
      const nowB=best(S.week), prevW=[...Array(S.week-1)].map((_,i)=>S.week-1-i).find(w=>best(w)>0), prevB=prevW?best(prevW):0, diff=nowB&&prevB?(nowB-prevB)/prevB:null;
      html+=`<tr><td style="text-align:start;font-size:.74rem">${esc(ex.name)}</td><td>${wk.filter(isFailure).length}/${wk.filter(logged).length}</td><td class="num">${nowB?fmt(nowB,1):"—"}</td>
        <td>${diff===null?"—":`<span class="pill ${diff>=0?"good":"navy"}">${diff>=0?"▲":"▼"} ${Math.abs(diff*100).toFixed(1)}%</span>`}</td></tr>`;
    });
    fc.innerHTML=html+`</table></div><p class="hint">1RM تقديري = الوزن × (1 + (العدات + RIR) ÷ 30) · التطور مقارنة بآخر أسبوع مسجّل.</p>`;
  };
  renderFailCard();
}

/* ======================================================================
   NUTRITION (day log + coach plan) — also used as the plan editor
   ====================================================================== */
function favFoods(){ try{ const v=JSON.parse(localStorage.getItem("mofitFavFoods")||"[]"); return Array.isArray(v)?v:[]; }catch(e){ return []; } }
function favFoodToggle(food){ const fv=favFoods(), i=fv.findIndex(x=>x.id===food.id); if(i>=0) fv.splice(i,1); else { fv.unshift(food); if(fv.length>20) fv.length=20; } try{ localStorage.setItem("mofitFavFoods",JSON.stringify(fv)); }catch(e){} return i<0; }
function openFoodPicker(title, onPick, opts={}){
  const body=openSheet(`<div class="between"><b>${esc(title)}</b><button class="btn sm ghost" data-close>✕</button></div>
    <input id="fpQ" class="mf-search" placeholder="دوّر على صنف — اكتب حرفين على الأقل…" style="margin-top:10px" autocomplete="off">
    <div class="scroller" id="fpBud" style="margin-top:8px"><button class="chip" data-bud="">الكل</button>${FB_TIERS.map(t=>`<button class="chip" data-bud="${t.i}" title="${t.ar} – حتى ${fbMoney(t.max)} لكل ١٠٠ سعرة">${t.ar}</button>`).join("")}</div>
    <div class="hint" id="fpBudNote" style="margin-top:4px;font-size:.72rem">💸 المستويات على تكلفة ١٠٠ سعرة من أسعار السوق المصري · ${FB_ASOF}</div>
    <div id="fpRes" style="margin-top:8px"></div>`);
  body.querySelector("[data-close]").onclick=closeSheet;
  const q=$("#fpQ"), res=$("#fpRes"); let timer; setTimeout(()=>q.focus(),100);
  /* With no network the food list cannot be searched, but the client can still log:
     favourites and the foods they log most are kept on the phone, and the quick
     calories form needs nothing from the server at all. */
  const offNow=navigator.onLine===false;
  const cid=(S.client&&S.client.id)||(S.me&&S.me.id)||null;
  if(offNow){ q.placeholder="مفيش نت – اختار من اللي تحت أو سجّل سعرات سريعة"; q.setAttribute("readonly","readonly"); }
  let bud="";
  const keep=x=>{ if(!bud) return true; const p=fbPrice(x); return !!p&&!!p.tier&&p.tier.i===bud; };
  const rowHTML=x=>{ const u=unitInfo(x), p=fbPrice(x); return `<div class="food-r" data-id="${x.id}"><div class="fi">${u.cnt?"🍞":"⚖"}</div><div class="nm">${esc(x.name)}<small>${u.base}: <b>${fmt(u.per.kcal)} kcal</b> · ب ${fmt(u.per.P,1)} · ك ${fmt(u.per.C,1)} · د ${fmt(u.per.F,1)}</small></div>${p&&p.tier?`<span class="pill ${p.tier.cls}" title="${esc(p.cat.ar)} · ${fbMoney(p.c100)} لكل ١٠٠ سعرة · ${esc(p.cat.src)}">${p.tier.ar}</span>`:""}<span class="pill">${esc(x.unit)}</span></div>`; };
  let recentRows=null;
  const cachedRecent=()=>{ try{ const c=window.MFOFF&&cid?MFOFF.get("recentfoods_"+cid):null; return c&&Array.isArray(c.d)?c.d:[]; }catch(e){ return []; } };
  const loadRecent=async()=>{ if(recentRows) return recentRows;
    if(offNow) return (recentRows=cachedRecent());
    try{ if(!cid) return (recentRows=[]);
      const { data:h }=await sb.from("meal_items").select("food_id,log_date").eq("client_id",cid).not("food_id","is",null).order("log_date",{ascending:false}).limit(300);
      const st={}; (h||[]).forEach((r,i)=>{ const o=st[r.food_id]||(st[r.food_id]={n:0,first:i}); o.n++; });
      const ids=Object.keys(st).sort((a,b)=>st[b].n-st[a].n||st[a].first-st[b].first).slice(0,14);
      if(!ids.length) return (recentRows=[]);
      const { data:fs }=await sb.from("foods").select("*").in("id",ids);
      const byId={}; (fs||[]).forEach(f=>byId[f.id]=f);
      recentRows=ids.map(i=>byId[i]).filter(Boolean);
      if(window.MFOFF&&recentRows.length) MFOFF.put("recentfoods_"+cid,recentRows);   /* kept for the next offline log */
    }catch(e){ recentRows=cachedRecent(); }
    return recentRows; };
  const paintBud=()=>body.querySelectorAll("[data-bud]").forEach(b=>{ const on=b.dataset.bud===bud;
    b.setAttribute("aria-pressed",on); b.style.fontWeight=on?"700":""; b.style.borderColor=on?"var(--acc)":""; });
  body.querySelectorAll("[data-bud]").forEach(b=>b.onclick=()=>{ bud=b.dataset.bud; paintBud(); if(q.value.trim().length>=2){ q.oninput(); } else showFavs(); });
  paintBud();
  const showFavs=async()=>{ const fv=favFoods(), favIds=new Set(fv.map(x=>x.id));
    const draw=rc=>{ if(q.value.trim().length>=2) return;
      const fv2=fv.filter(keep), rc2=rc.filter(keep);
      res.innerHTML=(offNow?`<div class="hint" style="margin:0 0 6px">📴 البحث في كل الأكل محتاج نت. اللي تحت محفوظ على موبايلك، و«سعرات سريعة» بتسجّل من غير نت خالص.</div>`:"")
        +(fv2.length?`<div class="sub" style="margin-top:4px">⭐ مفضلتك – دوس عليها تسجّل على طول</div>`+fv2.map(rowHTML).join(""):"")
        +(rc2.length?`<div class="sub" style="margin-top:8px">🕘 ${offNow?"اللي بتسجّله كتير (محفوظ عندك)":"الأكتر تسجيلاً عندك"}</div>`+rc2.map(rowHTML).join(""):"")
        +(bud&&!fv2.length&&!rc2.length?emptyBox("💸","مفيش أصناف في المستوى ده – جرّب مستوى تاني أو اكتب اسم الصنف."):"")
        +((offNow&&!fv2.length&&!rc2.length&&!bud)?emptyBox("📴","مفيش أصناف محفوظة على الموبايل. استخدم «سعرات سريعة» عشان تسجّل أكلك دلوقتي."):"");
      const all=[...fv2,...rc2];
      res.querySelectorAll("[data-id]").forEach(d=>d.onclick=()=>pickQty(all.find(x=>x.id==d.dataset.id))); };
    draw(recentRows?recentRows.filter(x=>!favIds.has(x.id)):[]);
    const rc=await loadRecent(); draw(rc.filter(x=>!favIds.has(x.id))); };
  showFavs();
  if(opts.quick){ q.insertAdjacentHTML("beforebegin",`<button class="btn sm block" id="fpQuick" style="margin-top:8px">⚡ سعرات سريعة (من غير صنف)</button>`);
    $("#fpQuick").onclick=()=>{ body.innerHTML=`<div class="between"><button class="btn sm ghost" data-back>→ رجوع</button><button class="btn sm ghost" data-close>✕</button></div>
      <b style="font-size:1.05rem">⚡ سعرات سريعة</b>
      <label class="f">الاسم (اختياري)</label><input id="qaName" placeholder="مثلاً: وجبة بره" maxlength="60">
      <label class="f">السعرات (kcal)</label><input id="qaK" inputmode="decimal" placeholder="0">
      <div class="g4" style="margin-top:8px"><div><label class="f">بروتين</label><input id="qaP" inputmode="decimal" placeholder="0"></div><div><label class="f">كارب</label><input id="qaC" inputmode="decimal" placeholder="0"></div><div><label class="f">دهون</label><input id="qaF" inputmode="decimal" placeholder="0"></div></div>
      <button class="btn primary block" id="qaAdd" style="margin-top:12px">إضافة</button>`;
      body.querySelector("[data-close]").onclick=closeSheet; body.querySelector("[data-back]").onclick=()=>openFoodPicker(title,onPick,opts);
      $("#qaAdd").onclick=async()=>{ const k=num($("#qaK").value)||0, P=num($("#qaP").value)||0, C=num($("#qaC").value)||0, F=num($("#qaF").value)||0;
        if(k<=0&&P+C+F<=0) return toast("اكتب السعرات");
        const kcal=k>0?k:Math.round(P*4+C*4+F*9);
        if(kcal>5000||P>500||C>1000||F>500) return toast("الرقم كبير، راجعه");
        const nm=($("#qaName").value||"").trim()||"إضافة سريعة";
        /* "حصة" is a counted unit: the numbers typed are for one serving, so they are not
           scaled per 100 g. Passing them ×100 logged 52,000 kcal for a 520 kcal meal. */
        await onPick({id:null,name:nm,unit:"حصة",kcal,protein:P,carbs:C,fat:F},1); closeSheet(); }; }; }
  q.oninput=()=>{ clearTimeout(timer); timer=setTimeout(async()=>{
    const term=q.value.trim(); if(term.length<2){ showFavs(); return; }
    if(navigator.onLine===false){ showFavs(); return; }
    const { data:f } = await sb.rpc("search_foods",{q:term});
    const fs=(f||[]).filter(keep), hid=(f||[]).length-fs.length;
    res.innerHTML=fs.length?fs.map(rowHTML).join("")+(bud&&hid?`<p class="hint">${hid} نتيجة تانية في مستوى تاني أو من غير سعر</p>`:"")
      :emptyBox("🔎",bud?"مفيش صنف في المستوى ده بالاسم دا – جرّب مستوى تاني.":("مفيش نتائج – اكتب الاسم بشكل تاني"+(S.me.role==="coach"?"، أو ضيفه من تبويب الأطعمة":"")+"."));
    res.querySelectorAll("[data-id]").forEach(d=>d.onclick=()=>pickQty(fs.find(x=>x.id==d.dataset.id)));
  },250); };
  if(opts.match) body.querySelector("#fpQ").insertAdjacentHTML("beforebegin",`<div class="prog reps" style="margin-top:8px">⇄ تبديل ${esc(opts.match.food_name)} (${fmt(opts.match.kcal)} kcal) – الكمية هتتحسب تلقائياً بنفس السعرات</div>`);
  function pickQty(food){
    const u=unitInfo(food);
    body.innerHTML=`<div class="between"><button class="btn sm ghost" data-back>→ رجوع</button><button class="btn sm ghost" data-close>✕</button></div>
      <div class="between"><b style="font-size:1.05rem">${esc(food.name)}</b><button class="btn sm ghost" id="fpStar" title="حفظ في المفضلة">${favFoods().some(x=>x.id===food.id)?"⭐":"☆"}</button></div>
      <div class="unitbox"><span class="u">${u.base}</span> <span style="color:#CBD5E1;font-size:.8rem">${u.cnt?"القيم لكل "+esc(food.unit)+" واحد":"القيم لكل 100 "+esc(food.unit)}</span>
        <div class="g4"><div><b class="num">${fmt(u.per.kcal)}</b><small>سعرات</small></div><div><b class="num">${fmt(u.per.P,1)}</b><small>بروتين</small></div><div><b class="num">${fmt(u.per.C,1)}</b><small>كارب</small></div><div><b class="num">${fmt(u.per.F,1)}</b><small>دهون</small></div></div></div>
      <div id="fpSrv"></div>
      <label class="f" id="fpQL">${u.qtyLabel}</label>
      <div class="stepper"><button data-s="-1">−</button><input id="fpQty" inputmode="decimal" value="${u.def}"><button data-s="1">+</button></div>
      <div class="scroller" id="fpChips" style="margin-top:8px">${u.quick.map(v=>`<button class="chip" data-q="${v}">${v} ${esc(food.unit)}</button>`).join("")}</div>
      <div class="card" style="background:var(--acc-soft);box-shadow:none;margin:10px 0" id="fpPrev"></div>
      <button class="btn primary block" id="fpAdd">إضافة</button>`;
    const qi=$("#fpQty"); let step=u.cnt?1:10, svG=1;
    /* serving sizes: foods.servings = [{name,grams}] (only for g/ml foods). Missing or invalid = old behaviour. */
    const sv=(Array.isArray(food.servings)?food.servings:[]).filter(x=>x&&typeof x.name==="string"&&x.name.trim()&&x.name.length<=40&&+x.grams>0&&+x.grams<=5000);
    const bindChips=()=>body.querySelectorAll("[data-q]").forEach(b=>b.onclick=()=>{ qi.value=b.dataset.q; prev(); });
    if(sv.length&&!u.cnt){
      $("#fpSrv").innerHTML=`<label class="f">الوحدة</label><select id="fpUnit" style="width:100%"><option value="g">${esc(food.unit)} (جرام)</option>${sv.map((x,i)=>`<option value="${i}">${esc(x.name.trim())} (${fmt(+x.grams,0)} ${esc(food.unit)})</option>`).join("")}</select>`;
      $("#fpUnit").onchange=e=>{ const v=e.target.value;
        if(v==="g"){ svG=1; step=10; qi.value=u.def; $("#fpQL").textContent=u.qtyLabel; $("#fpChips").innerHTML=u.quick.map(q=>`<button class="chip" data-q="${q}">${q} ${esc(food.unit)}</button>`).join(""); }
        else { const x=sv[+v]; svG=+x.grams; step=0.5; qi.value=1; $("#fpQL").textContent="العدد ("+x.name.trim()+")"; $("#fpChips").innerHTML=[0.5,1,1.5,2,3].map(q=>`<button class="chip" data-q="${q}">${q}</button>`).join(""); }
        bindChips(); prev(); }; }
    const starB=$("#fpStar"); if(starB) starB.onclick=()=>{ const on=favFoodToggle(food); starB.textContent=on?"⭐":"☆"; toast(on?"⭐ اتضاف للمفضلة":"اتشال من المفضلة"); };
    if(opts.match&&food.kcal>0) qi.value=roundQty(opts.match.kcal/(COUNT_UNITS(food.unit)?food.kcal:food.kcal/100),food.unit);
    const fbp=fbPrice(food);
    const prev=()=>{ const qv=(num(qi.value)||0)*svG, c=foodCalc(food, qv);
      const cost=fbp?fbp.perUnit*qv:null;
      $("#fpPrev").innerHTML=`<div class="between"><b>${fmt(qv,1)} ${esc(food.unit)}</b><b style="color:var(--acc)" class="num">${fmt(c.kcal)} kcal</b></div><div class="muted">بروتين ${fmt(c.protein,1)} · كارب ${fmt(c.carbs,1)} · دهون ${fmt(c.fat,1)} جم</div>${mineralLine(food,qv)}${cost!=null?`<div class="muted" style="margin-top:4px"><span class="pill ${fbp.tier.cls}">${fbp.tier.ar}</span> تقدير السعر: <b>${fbMoney(cost)}</b> · ${fbMoney(fbp.c100)} لكل ١٠٠ سعرة (${esc(fbp.cat.ar)})</div>`:""}`; };
    qi.oninput=prev; prev();
    body.querySelectorAll("[data-s]").forEach(b=>b.onclick=()=>{ const s=+b.dataset.s, cur=num(qi.value)||0;
      const st=svG===1?qtyStep(food.unit,cur):step, fl=svG===1?qtyFloor(food.unit):0.5;
      qi.value=Math.max(fl,+(cur+s*st).toFixed(2)); prev(); });
    bindChips();
    body.querySelector("[data-close]").onclick=closeSheet;
    body.querySelector("[data-back]").onclick=()=>openFoodPicker(title,onPick,opts);
    if(opts.match){ const m=opts.match; const cmp=()=>{ const c=foodCalc(food,num(qi.value)||0); $("#fpPrev").insertAdjacentHTML("beforeend",`<div class="muted" style="margin-top:4px">مقارنة بالأصلي: ب ${c.protein-m.protein>=0?"+":""}${fmt(c.protein-m.protein,1)} · ك ${c.carbs-m.carbs>=0?"+":""}${fmt(c.carbs-m.carbs,1)} · د ${c.fat-m.fat>=0?"+":""}${fmt(c.fat-m.fat,1)} جم</div>`); }; const op=qi.oninput; qi.oninput=()=>{op();cmp();}; cmp(); }
    $("#fpAdd").textContent=opts.match?"تبديل":"إضافة";
    $("#fpAdd").onclick=async()=>{ const n=num(qi.value); if(!n||n<=0) return toast("اكتب الكمية"); const qv=svG===1?n:+(n*svG).toFixed(1); await onPick(food,qv); closeSheet(); };
  }
}
function qtyText(i){ return `${fmt(i.qty,COUNT_UNITS(i.unit)?2:0)} ${esc(i.unit||"جم")}`; }

/* ---------- edit a quantity where it is shown (board rows) ---------- */
/* Same row, new number: macros and minerals move with the quantity, the
   food itself, its unit and the meal stay exactly where they are. */
function scaleQty(o,v){ const k=v/(+o.qty||v||1), upd={qty:v};
  ["kcal","protein","carbs","fat"].forEach(f=>{ upd[f]=+((+o[f]||0)*k).toFixed(1); });
  MIN_KEYS.forEach(([key])=>{ if(o[key]!=null) upd[key]=+(o[key]*k).toFixed(key==="iron_mg"||key==="zinc_mg"?2:1); });
  return upd; }
/* inline editor drawn in place of the row: stepper + number, live macros */
function qtyEditorHTML(q){
  return `<div class="item qedit" data-qk>
    <div class="qhead"><b>${esc(q.name)}</b>
      <span class="qact"><button type="button" class="btn sm primary" data-qsav>${q.label||"حفظ"}</button>
      <button type="button" class="btn sm ghost" data-qcan aria-label="إلغاء">✕</button></span></div>
    <div class="qrow"><button type="button" data-qs="-1" aria-label="أقل">−</button>
      <input data-qi inputmode="decimal" value="${q.val}" aria-label="الكمية">
      <button type="button" data-qs="1" aria-label="أكتر">+</button>
      <span class="qunit">${esc(q.unit||"جم")}</span></div>
    <small class="qprev"></small></div>`; }

async function renderFoodWeek(el){
  const p=S.client;
  /* every day of the week is measured against its own day type */
  const tOf=d=>dayTargets(p,planTypeForDate(p,d),d);
  const t=tOf(S.date);
  const dow=(new Date(S.date+"T00:00:00Z").getUTCDay()+1)%7; /* Saturday = 0 */
  const wkStart=addDays(S.date,-dow), wkEnd=addDays(wkStart,6);
  el.innerHTML=`<div class="card"><div class="between"><button class="btn sm" id="wPrev">→</button><div style="text-align:center"><b>الأسبوع</b><div class="muted num">${wkStart} ← ${wkEnd}</div></div><button class="btn sm" id="wNext">←</button></div>
    <button class="btn sm navy block" id="wDay" style="margin-top:8px">📅 رجوع ليوم ${niceDate(S.date)}</button></div>
  <div class="card dark" id="wTot"></div><div class="card" id="wBars"></div><div class="card" id="wDays"></div>`;
  $("#wPrev").onclick=()=>{ S.date=addDays(S.date,-7); renderFoodWeek(el); };
  $("#wNext").onclick=()=>{ S.date=addDays(S.date,7); renderFoodWeek(el); };
  $("#wDay").onclick=()=>renderMeals(el,{mode:"day"});
  const { data, error }=await sb.from("meal_items").select("log_date,kcal,protein,carbs,fat").eq("client_id",p.id).gte("log_date",wkStart).lte("log_date",wkEnd);
  if(!el.isConnected) return;
  if(error){ toast(error.message); return; }
  const byD={}; (data||[]).forEach(i=>{ (byD[i.log_date]=byD[i.log_date]||[]).push(i); });
  const days=Array.from({length:7},(_,i)=>{ const d=addDays(wkStart,i); return { d, s:sumMacros(byD[d]||[]), n:(byD[d]||[]).length, t:tOf(d) }; });
  const logged=days.filter(x=>x.n);
  const avg=k=>logged.length?logged.reduce((a,x)=>a+x.s[k],0)/logged.length:0;
  const avgT=k=>days.reduce((a,x)=>a+(+x.t[k]||0),0)/7;
  const tAvg={kcal:avgT("kcal"),P:avgT("P"),C:avgT("C"),F:avgT("F")};
  const tSet=[...new Set(days.map(x=>Math.round(+x.t.kcal||0)))].filter(Boolean);
  const maxK=Math.max(...days.map(x=>+x.t.kcal||0),...days.map(x=>x.s.kcal),1);
  const wk=sumMacros(data||[]);
  $("#wTot").innerHTML=`<div class="card-h"><div class="ic">🔥</div><h2>متوسط اليوم في الأسبوع<small>${logged.length} من 7 أيام متسجلة</small></h2></div>
    <div style="display:flex;gap:16px;align-items:center">${ring(avg("kcal"),tAvg.kcal||1,{size:104,track:"rgba(255,255,255,.15)",label:fmt(avg("kcal")),sub:"من "+(tAvg.kcal?fmt(tAvg.kcal):"—"),textColor:"#fff"})}
    <div style="flex:1;color:#fff">${macroRow("بروتين",avg("P"),tAvg.P,"جم")}${macroRow("كارب",avg("C"),tAvg.C,"جم")}${macroRow("دهون",avg("F"),tAvg.F,"جم")}</div></div>
    <p style="color:#CBD5E1;font-size:.75rem;margin:8px 0 0">المتوسط محسوب على الأيام المتسجلة بس · إجمالي الأسبوع ${fmt(wk.kcal)} kcal</p>`;
  $("#wBars").innerHTML=`<div class="card-h"><div class="ic">📊</div><h2>سعرات كل يوم<small>السبت للجمعة · الهدف ${tSet.length>1?fmt(Math.min(...tSet))+"–"+fmt(Math.max(...tSet))+" kcal حسب نوع اليوم":(tSet[0]?fmt(tSet[0])+" kcal":"—")}</small></h2></div>
    <div style="display:flex;align-items:flex-end;gap:6px;direction:ltr">${days.map(x=>{ const h=x.n?Math.max(6,Math.round(x.s.kcal/maxK*110)):6; const over=x.t.kcal&&x.n&&x.s.kcal>x.t.kcal*1.08; const dn=new Date(x.d+"T00:00:00").toLocaleDateString("ar-EG",{weekday:"short"});
      return `<div style="flex:1;text-align:center;min-width:0"><div class="wbar" style="height:4px;background:${x.n?(over?"#e0507a":"linear-gradient(180deg,var(--acc,#ff6a13),#c2410c)"):"rgba(128,128,150,.18)"};border-radius:8px 8px 3px 3px;transition:height .9s cubic-bezier(.34,1.56,.64,1)" data-h="${h}"></div><small class="muted">${dn}</small><div class="num" style="font-size:.66rem">${x.n?fmt(x.s.kcal):"—"}</div></div>`; }).join("")}</div>
    <p class="hint">الأيام الفاضية ملهاش تسجيل · الأحمر معناه عدّيت الهدف</p>`;
  requestAnimationFrame(()=>requestAnimationFrame(()=>document.querySelectorAll(".wbar").forEach(b=>b.style.height=b.dataset.h+"px")));
  $("#wDays").innerHTML=`<div class="card-h"><div class="ic">🗓</div><h2>يوم بيوم<small>دوس على يوم يفتحه</small></h2></div>`+days.slice().reverse().map(x=>`<div class="item" style="cursor:pointer" data-day="${x.d}"><div class="nm"><b>${niceDate(x.d)}</b><small class="muted num">${x.d}</small></div>${x.n?`<span class="kc num">${fmt(x.s.kcal)}</span><span class="muted" style="font-size:.72rem">ب ${fmt(x.s.P)} · ك ${fmt(x.s.C)} · د ${fmt(x.s.F)}</span>`:`<span class="muted">مفيش تسجيل</span>`}</div>`).join("");
  el.querySelectorAll("[data-day]").forEach(r=>r.onclick=()=>{ S.date=r.dataset.day; renderMeals(el,{mode:"day"}); });
}

async function viewFood(el){
  if(S.dietPending){
    el.innerHTML=planningCard("food");
    /* the flag only stands while the diet really is empty: one row is enough to know */
    const r=await sb.from("diet_plan_items").select("id").eq("client_id",S.client.id).limit(1).then(x=>x,()=>null);
    if(r&&!r.error&&(r.data||[]).length&&el.isConnected){ S.dietPending=false; return renderMeals(el,{mode:"day"}); }
    return;
  }
  return renderMeals(el,{mode:"day"});
}
async function renderMeals(el,{mode}){
  const p=S.client, meals=Math.max(1,Math.min(+p.meals_per_day||3,8)), planMode=mode==="plan";
  /* the day on screen decides the target: يوم تمرين and يوم راحة can carry different macros */
  let dt = planMode ? (S.planDayType==="rest"?"rest":"train") : (S.clientDayType||planTypeForDate(p,S.date));
  /* the day on screen, after the coach's carb cycle (carbcycle.js) */
  const t=dayTargets(p,dt,S.date);
  el.innerHTML=(planMode?"":`<div class="card"><div class="between"><button class="btn sm" id="dPrev">→</button><div style="text-align:center"><b>${niceDate(S.date)}</b><div class="muted num">${S.date}</div></div><button class="btn sm" id="dNext">←</button></div>
      ${typeof mfDateField==="function"?mfDateField("fDate",S.date,"اختار اليوم"):`<label class="datejump"><input type="date" id="fDate" value="${S.date}" aria-label="اختار اليوم"><span class="datejump-txt">📅 ${new Date(S.date+"T00:00:00").toLocaleDateString("ar-EG",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</span></label>`}<button class="btn sm navy block" id="cpY" style="margin-top:8px">📋 نسخ أكل إمبارح</button><button class="btn sm block" id="wkV" style="margin-top:8px">📊 ملخص الأسبوع</button></div>`)+`<div id="dtBar"></div><div class="card dark" id="fTot"></div><div id="meals"></div>`;
  if(!planMode){
    if(typeof mfWireDateField==="function") mfWireDateField(el,"fDate",{title:"يوم الأكل",fallback:()=>S.date,onPick:iso=>{S.date=iso; S.clientDayType=null; renderMeals(el,{mode});}});
    else $("#fDate").onchange=e=>{S.date=e.target.value; S.clientDayType=null; renderMeals(el,{mode});};
    $("#dPrev").onclick=()=>{S.date=addDays(S.date,-1); S.clientDayType=null; renderMeals(el,{mode});};
    $("#dNext").onclick=()=>{S.date=addDays(S.date,1); S.clientDayType=null; renderMeals(el,{mode});};
    $("#cpY").onclick=async()=>{ const b=$("#cpY"); b.disabled=true; b.textContent="⏳ بنسخ…";
      const yd=addDays(S.date,-1);
      const { data:ydItems, error:yErr }=await sb.from("meal_items").select("*").eq("client_id",p.id).eq("log_date",yd).order("created_at");
      if(yErr){ toast(yErr.message); b.disabled=false; b.textContent="📋 نسخ أكل إمبارح"; return; }
      if(!ydItems||!ydItems.length){ toast("مفيش أكل متسجل إمبارح"); b.disabled=false; b.textContent="📋 نسخ أكل إمبارح"; return; }
      const { data:todayItems }=await sb.from("meal_items").select("meal_no,day_type,food_id,qty").eq("client_id",p.id).eq("log_date",S.date);
      const key=i=>planType(i)+"|"+i.meal_no+"|"+i.food_id+"|"+(+i.qty);
      const have=new Set((todayItems||[]).map(key));
      const todo=ydItems.filter(i=>!have.has(key(i)));
      if(!todo.length){ toast("أكل إمبارح متسجل هنا بالفعل ✓"); b.disabled=false; b.textContent="📋 نسخ أكل إمبارح"; return; }
      let done=0;
      for(const i of todo){ const rec={id:crypto.randomUUID(),client_id:p.id,log_date:S.date,meal_no:i.meal_no,day_type:planType(i),food_id:i.food_id,food_name:i.food_name,unit:i.unit,qty:i.qty,kcal:i.kcal,protein:i.protein,carbs:i.carbs,fat:i.fat}; MIN_KEYS.forEach(([k])=>{ if(i[k]!==undefined) rec[k]=i[k]; });
        const { error:cErr }=await dbWrite({op:"insert",table:"meal_items",row:rec}); if(cErr){ toast(cErr.message); break; } done++; }
      if(done) toast(`✓ اتنسخ ${done} صنف من إمبارح`);
      renderMeals(el,{mode}); };
    $("#wkV").onclick=()=>renderFoodWeek(el);
  }
  /* the coach's plan and today's food: the saved copy when there is no network, the
     network with a ceiling when there is. Anything still queued on the phone is added
     on top, so a meal logged offline is on the screen the moment it is logged. */
  const planKey="plan_"+p.id, mealsKey="meals_"+p.id+"_"+S.date;
  const off=(k,run)=>window.MFOFF?MFOFF.offQuery(k,run,6000):run();
  const [pl,lg]=await Promise.all([
    off(planKey,()=>sb.from("diet_plan_items").select("*").eq("client_id",p.id).order("meal_no").order("position")),
    planMode?{data:[]}:off(mealsKey,()=>sb.from("meal_items").select("*").eq("client_id",p.id).eq("log_date",S.date).order("created_at"))]);
  if(!el.isConnected) return; /* user switched tab while loading */
  const plan=pl.data||[];
  let items=lg.data||[];
  if(!planMode&&typeof queuedRows==="function") items=mergeQueued(items,queuedRows("meal_items",r=>r.client_id===p.id&&r.log_date===S.date));
  if(plan.length) S.dietPending=false;
  if(!planMode&&S.me.role!=="coach"&&!plan.length){
    /* a diet that dropped is not a diet that isn't written: say so, and offer the way back */
    el.insertAdjacentHTML("afterbegin",(pl.error?planRetryCard("food"):planningCard("food")).replace("plan-wait","plan-wait slim"));
    const b=el.querySelector("#pwRetry");
    if(b) b.onclick=()=>{ b.disabled=true; b.textContent="بنحاول…"; renderMeals(el,{mode}); };
    if(pl.error&&!S.dietRetry){ S.dietRetry=1; setTimeout(()=>{ if(el.isConnected) renderMeals(el,{mode}); },1500); }
  } else if(!pl.error){ S.dietRetry=0; }
  /* يوم تمرين / يوم راحة: the coach edits both from here, the client picks the one
     that matches the day he is looking at. */
  const planNow=()=>plan.filter(i=>planType(i)===dt);
  const drawDayBar=()=>{ const host=$("#dtBar"); if(!host) return;
    const cnt=k=>plan.filter(i=>planType(i)===k).length;
    const todayType=planTypeForDate(p,S.date), isToday=S.date===today();
    host.innerHTML=`<div class="row" style="gap:8px;margin:0 2px 10px">${DAY_TYPES.map(([k,l])=>`<button type="button" class="chip ${dt===k?"on":""}" data-dt="${k}" style="flex:1;min-height:44px;line-height:1.25">${l}<br><small style="opacity:.75;font-weight:600">${cnt(k)?cnt(k)+" صنف":"فاضية"}${(!planMode&&isToday&&todayType===k)?" · النهارده":""}</small></button>`).join("")}</div>`;
    host.querySelectorAll("[data-dt]").forEach(b=>b.onclick=()=>{ dt=b.dataset.dt; if(planMode) S.planDayType=dt; else S.clientDayType=dt; if(window.macroCardSync) window.macroCardSync(); renderTop(); renderMeals(el,{mode}); });
    if(planMode){ host.insertAdjacentHTML("beforeend",`<p class="hint" style="margin:0 4px 10px">تعدّل اليومين من هنا – دوس على اليوم اللي عايز تشتغل عليه، والاتنين بيتحفظوا للعميل.</p>`); }
    else if(!planNow().length&&plan.length){
      host.insertAdjacentHTML("beforeend",`<div class="card" style="margin:0 0 10px"><p class="hint" style="margin:0">الكوتش لسه محددش خطة ${planTypeLabel(dt)} – سجّل اللي بتاكله عادي، أو دوس على ${planTypeLabel(dt==="rest"?"train":"rest")}.</p></div>`);
    }
  };
  drawDayBar();
  const drawTot=()=>{ const mt=macroTotals(planMode?planNow():items), tot=mt.tot;
    const remTxt=planMode?("إجمالي "+planTypeLabel(dt)+" · مقارنة بأهداف العميل"+(!planNow().length?" · لسه فاضية":"")):(t.kcal?((mt.miss.kcal>0?"المتبقي: ≤ ":"المتبقي: ")+fmt(t.kcal-tot.kcal)+" kcal"):"—");
    $("#fTot").innerHTML=`<div class="card-h"><div class="ic">${planMode?"📋":"🔥"}</div><h2>${planMode?("إجمالي "+planTypeLabel(dt)):"ملخص اليوم"}<small>${remTxt}</small></h2></div>
      <div style="display:flex;gap:16px;align-items:center">${ring(tot.kcal,t.kcal||1,{size:112,track:"rgba(255,255,255,.15)",label:partLabel(tot.kcal,mt.miss.kcal),sub:"من "+fmt(t.kcal),textColor:"#fff"})}
      <div style="flex:1;color:#fff">${macroRow("بروتين",tot.P,t.P,"جم","",mt.miss.P)}${macroRow("كارب",tot.C,t.C,"جم","",mt.miss.C)}${macroRow("دهون",tot.F,t.F,"جم","",mt.miss.F)}</div></div>${microStrip(planMode?planNow():items)}${mt.part?`<div class="part-note">علامة + معناها المجموع على الأقل: فيه صنف مسجّل من غير القيمة دي.</div>`:""}${planMode?mineralTotHTML(planNow(),planTypeLabel(dt),p,t.kcal):mineralTotHTML(items,"اللي اتاكل النهارده",p,t.kcal)}${(()=>{ const b=fbTotal(planMode?planNow():items); if(!b.known) return "";
        return `<div style="color:#fff;opacity:.9;margin-top:8px;font-size:.86rem">${planMode?"تقدير تكلفة الخطة في اليوم":"تقدير تكلفة اللي اتاكل"}: <b>${fbMoney(b.cost)}</b>${b.unknown?` <span style="opacity:.7">· ${b.unknown} صنف من غير سعر</span>`:""}</div>`; })()}`; };
  drawTot();
  const wrap=$("#meals");
  for(let m=1;m<=meals;m++){
    const box=document.createElement("div"); box.className="meal"; let edit=planMode, qEdit=null;
    const draw=()=>{
      const mp=plan.filter(i=>planType(i)===dt&&i.meal_no===m), ml=items.filter(i=>i.meal_no===m);
      const used=new Set(); const match=pi=>{ const x=ml.find(l=>!used.has(l.id)&&planType(l)===dt&&l.food_id===pi.food_id); if(x){used.add(x.id);} return x; };
      const planRows=mp.map(pi=>({pi, hit:planMode?null:match(pi)}));
      const extras=ml.filter(l=>!used.has(l.id));
      const sPlan=sumMacros(mp), sEat=sumMacros(ml);
      box.innerHTML=`<div class="meal-h"><div class="ic">${MEAL_ICONS[m-1]}</div><b>${esc(mealName(p,m))}<small>${planMode?`${fmt(sPlan.kcal)} kcal · ب ${fmt(sPlan.P)} · ك ${fmt(sPlan.C)} · د ${fmt(sPlan.F)}`:`أكلت ${fmt(sEat.kcal)} من ${fmt(sPlan.kcal)} kcal في الخطة`}</small></b>
          ${planMode?"":`<button class="btn sm ${edit?"navy":""}" data-edit>${edit?"تم":"✎ الخطة"}</button>`}</div>
        ${mp.length||edit?`<div class="sub">📋 خطة الكوتش</div>`:""}
        ${planRows.map(({pi,hit})=>{ const shown=hit||pi;
          if(qEdit&&qEdit.key==="p:"+pi.id) return qtyEditorHTML(qEdit);
          return `<div class="item plan">${planMode||edit?"":`<button class="tick ${hit?"on":""}" data-tick="${pi.id}" title="أكلتها">✓</button>`}
          <div class="nm">${esc(pi.food_name)}${fbBadge(pi)}<small><button type="button" class="qbtn" data-qp="${pi.id}" title="عدّل الكمية">${qtyText(shown)}</button>${hit&&+hit.qty!==+pi.qty?` · الخطة ${qtyText(pi)}`:""}${pi.notes?" · "+esc(pi.notes):""}</small></div><span class="kc num">${fmt(shown.kcal)}</span>${hit?"":`<button class="x" data-swap="${pi.id}" title="تبديل بصنف تاني">⇄</button>`}${edit?`<button class="x" data-pdel="${pi.id}">✕</button>`:""}</div>`; }).join("")}
        ${!planMode&&extras.length?`<div class="sub">🍽 أكلت كمان</div>`+extras.map(i=>qEdit&&qEdit.key==="l:"+i.id?qtyEditorHTML(qEdit):`<div class="item"><div class="nm">${esc(i.food_name)}<small><button type="button" class="qbtn" data-ql="${i.id}" title="عدّل الكمية">${qtyText(i)}</button> · ب ${fmt(i.protein,1)} · ك ${fmt(i.carbs,1)} · د ${fmt(i.fat,1)}</small></div><span class="kc num">${fmt(i.kcal)}</span><button class="x" data-ldel="${i.id}">✕</button></div>`).join(""):""}
        ${!mp.length&&!ml.length&&!edit?`<div class="item"><span class="muted">مفيش أصناف لسه</span></div>`:""}
        <div class="meal-f">${edit?`<button class="btn sm navy grow" data-padd>+ صنف للخطة</button>`:`${mp.length?`<button class="btn sm grow" data-all>✓ أكلت الوجبة كلها</button>`:""}<button class="btn sm primary grow" data-ladd>+ سجّل صنف</button>`}</div>`;
      box.querySelector("[data-edit]")&&(box.querySelector("[data-edit]").onclick=()=>{edit=!edit; draw();});
      const logOne=async pi=>{ const rec={id:crypto.randomUUID(),client_id:p.id,log_date:S.date,meal_no:m,day_type:planType(pi),food_id:pi.food_id,food_name:pi.food_name,unit:pi.unit,qty:pi.qty,kcal:pi.kcal,protein:pi.protein,carbs:pi.carbs,fat:pi.fat}; MIN_KEYS.forEach(([k])=>{ if(pi[k]!==undefined) rec[k]=pi[k]; });
        const { data:ins, error } = await dbWrite({op:"insert",table:"meal_items",row:rec}); if(error){ toast(error.message); return; } items.push(ins); };
      box.querySelectorAll("[data-swap]").forEach(b=>b.onclick=()=>{ const pi=plan.find(i=>i.id===b.dataset.swap);
        openFoodPicker("تبديل "+pi.food_name, async(food,qty)=>{ const upd={food_id:food.id,food_name:food.name,unit:food.unit,qty,...foodCalc(food,qty),...mineralCalc(food,qty)};
          const { error } = await sb.from("diet_plan_items").update(upd).eq("id",pi.id); if(error) return toast(error.message); Object.assign(pi,upd); draw(); drawTot(); toast("✓ اتبدّل"); }, {match:pi}); });
      box.querySelectorAll("[data-tick]").forEach(b=>b.onclick=async()=>{
        const pr=planRows.find(r=>r.pi.id===b.dataset.tick);
        if(pr.hit){ const { error } = await dbWrite({op:"delete",table:"meal_items",match:{id:pr.hit.id}}); if(error) return toast(error.message); items.splice(items.findIndex(i=>i.id===pr.hit.id),1); }
        else await logOne(pr.pi);
        draw(); drawTot(); });
      box.querySelector("[data-all]")&&(box.querySelector("[data-all]").onclick=async()=>{ for(const r of planRows) if(!r.hit) await logOne(r.pi); draw(); drawTot(); toast("✓ اتسجلت الوجبة"); });
      const qBox=box.querySelector("[data-qk]");
      if(qBox&&qEdit){ const q=qEdit, base=+q.qty||0;
        const inp=qBox.querySelector("[data-qi]"), prev=qBox.querySelector(".qprev");
        const paint=()=>{ const v=num(inp.value)||0, k=base?v/base:0;
          prev.innerHTML=`<b class="num">${fmt((+q.kcal||0)*k)} kcal</b> · ب ${fmt((+q.protein||0)*k,1)} · ك ${fmt((+q.carbs||0)*k,1)} · د ${fmt((+q.fat||0)*k,1)}`; };
        inp.oninput=paint; paint(); try{ inp.focus({preventScroll:true}); const n=String(inp.value).length; inp.setSelectionRange(n,n); }catch(_){}
        qBox.querySelectorAll("[data-qs]").forEach(x=>x.onclick=()=>{ const cur=num(inp.value)||0;
          inp.value=Math.max(qtyFloor(q.unit),+(cur+(+x.dataset.qs)*qtyStep(q.unit,cur)).toFixed(2)); paint(); });
        qBox.querySelector("[data-qcan]").onclick=()=>{ qEdit=null; draw(); };
        qBox.querySelector("[data-qsav]").onclick=async()=>{ const v=num(inp.value)||0; if(!(v>0)||v>10000) return toast("اكتب كمية صح");
          const b=qBox.querySelector("[data-qsav]"), lbl=b.textContent; b.disabled=true; b.textContent="…";
          const err=await q.save(v); b.disabled=false; b.textContent=lbl;
          if(err){ toast(err.message||"مقدرتش أحفظ"); return; }
          qEdit=null; draw(); drawTot(); toast(q.toast||"✓ اتعدّل"); };
      }
      const qOpen=(key,name,src,opts)=>{ qEdit=Object.assign({key,name,unit:src.unit||"جم",qty:+src.qty,val:+src.qty,kcal:src.kcal,protein:src.protein,carbs:src.carbs,fat:src.fat},opts); draw(); };
      /* a plan row: edit what was eaten if it is logged, otherwise the plan (coach) or the log itself (client) */
      box.querySelectorAll("[data-qp]").forEach(b=>b.onclick=()=>{ const pr=planRows.find(r=>r.pi.id===b.dataset.qp); if(!pr) return;
        const pi=pr.pi, hit=pr.hit, src=hit||pi, coach=S.me&&S.me.role==="coach";
        if(hit) return qOpen("p:"+pi.id,pi.food_name,src,{save:async v=>{ const upd=scaleQty(src,v); const {error}=await sb.from("meal_items").update(upd).eq("id",hit.id); if(error) return error; Object.assign(hit,upd); return null; }});
        if(planMode||edit||coach) return qOpen("p:"+pi.id,pi.food_name,src,{save:async v=>{ const upd=scaleQty(pi,v); const {error}=await sb.from("diet_plan_items").update(upd).eq("id",pi.id); if(error) return error; Object.assign(pi,upd); return null; }});
        qOpen("p:"+pi.id,pi.food_name,src,{label:"سجّل",toast:"✓ اتسجل بالكمية دي",save:async v=>{ const upd=scaleQty(pi,v);
          const rec=Object.assign({id:crypto.randomUUID(),client_id:p.id,log_date:S.date,meal_no:m,day_type:planType(pi),food_id:pi.food_id,food_name:pi.food_name,unit:pi.unit||"جم"},upd);
          const {data:ins,error}=await dbWrite({op:"insert",table:"meal_items",row:rec}); if(error) return error; items.push(ins||rec); return null; }}); });
      box.querySelectorAll("[data-ql]").forEach(b=>b.onclick=()=>{ const it=items.find(i=>i.id===b.dataset.ql); if(!it) return;
        qOpen("l:"+it.id,it.food_name,it,{save:async v=>{ const upd=scaleQty(it,v); const {error}=await dbWrite({op:"update",table:"meal_items",row:upd,match:{id:it.id}}); if(error) return error; Object.assign(it,upd); return null; }}); });
      box.querySelectorAll("[data-ldel]").forEach(b=>b.onclick=async()=>{ const { error, queued } = await dbWrite({op:"delete",table:"meal_items",match:{id:b.dataset.ldel}}); if(error) return toast(error.message); items.splice(items.findIndex(i=>i.id===b.dataset.ldel),1); draw(); drawTot(); if(queued) toast("📴 اتشال – هيتشال من السيرفر لما النت يرجع"); });
      box.querySelectorAll("[data-pdel]").forEach(b=>b.onclick=async()=>{ const { error } = await sb.from("diet_plan_items").delete().eq("id",b.dataset.pdel); if(error) return toast(error.message); plan.splice(plan.findIndex(i=>i.id===b.dataset.pdel),1); draw(); drawTot(); });
      box.querySelector("[data-ladd]")&&(box.querySelector("[data-ladd]").onclick=()=>openFoodPicker("سجّل في "+mealName(p,m), async(food,qty)=>{
        /* the row id is made here, so a retry after a dropped connection is the same
           record and can never land twice */
        const rec={id:crypto.randomUUID(),client_id:p.id,log_date:S.date,meal_no:m,day_type:dt,food_id:food.id||null,food_name:food.name,unit:food.unit,qty,...foodCalc(food,qty),...mineralCalc(food,qty)};
        const { data:ins, error, queued } = await dbWrite({op:"insert",table:"meal_items",row:rec});
        if(error) return toast(error.message);
        items.push(ins||rec); draw(); drawTot();
        toast(queued?"📴 اتسجل على الموبايل – هيتـرفع لما النت يرجع":"✓ اتسجل"); },{quick:true}));
      box.querySelector("[data-padd]")&&(box.querySelector("[data-padd]").onclick=()=>openFoodPicker("أضف لخطة "+mealName(p,m), async(food,qty)=>{
        const { data:ins, error } = await sb.from("diet_plan_items").insert({client_id:p.id,meal_no:m,day_type:dt,position:mp.length,food_id:food.id,food_name:food.name,unit:food.unit,qty,...foodCalc(food,qty),...mineralCalc(food,qty)}).select().single();
        if(error) return toast(error.message); plan.push(ins); draw(); drawTot(); toast("✓ اتضاف للخطة"); }));
    };
    draw(); wrap.appendChild(box);
  }
}

/* ======================================================================
   HABITS
   ====================================================================== */
function dayScore(h){ return avg([h.diet,h.training,h.cardio,h.sleep_quality].map(v=>v===undefined?null:v)); }

/* ======================================================================
   CYCLE (private: only the client + coach; never in league or shared views)
   ====================================================================== */
function cycleStarts(rows){ const per=new Set(rows.filter(r=>r.kind==="period").map(r=>r.log_date)); return [...per].filter(d=>!per.has(addDays(d,-1))).sort(); }
function cycleInfo(rows,date){
  const all=cycleStarts(rows), st=all.filter(d=>d<=date); if(!st.length) return null;
  const last=st[st.length-1], day=Math.round((new Date(date)-new Date(last))/864e5)+1;
  const gaps=all.slice(1).map((d,i)=>(new Date(d)-new Date(all[i]))/864e5).filter(g=>g>=18&&g<=45);
  const len=gaps.length?Math.round(gaps.reduce((a,b)=>a+b,0)/gaps.length):28, mid=Math.round(len/2);
  if(day>len+10) return {stale:true,last};
  return {day,len,last,phase:day<=5?"فترة الدورة":day<=mid-2?"بعد الدورة":day<=mid+1?"منتصف الدورة":"قبل الدورة"};
}
async function cycleCard(host,p,rerender){
  if(!host||!p) return;
  const coach=S.me&&S.me.role==="coach";
  if(p.sex!=="أنثى"){ host.innerHTML=""; return; }
  if(!coach&&localStorage.getItem("cyc_hide")==="1"){
    host.innerHTML=`<div class="muted" style="text-align:center;margin:4px 0 12px;font-size:.8rem">🌸 كارد الدورة مخفي · <a href="#" id="cycShow" style="color:var(--acc,#ff6a13);font-weight:700">إظهار</a></div>`;
    $("#cycShow").onclick=e=>{ e.preventDefault(); localStorage.removeItem("cyc_hide"); rerender&&rerender(); }; return;
  }
  const { data }=await sb.from("cycle_logs").select("log_date,kind").eq("client_id",p.id).gte("log_date",addDays(S.date,-120)).order("log_date");
  const rows=data||[], by={}; rows.forEach(r=>by[r.log_date]=r.kind);
  const info=cycleInfo(rows,S.date), cur=by[S.date];
  const K=[["period","🩸","فترة الدورة"],["pms","🌙","قبل الدورة"]];
  const strip=Array.from({length:28},(_,i)=>{ const d=addDays(S.date,i-27), k=by[d]; return `<i title="${d}" style="aspect-ratio:1/1;border-radius:6px;display:block;background:${k==="period"?"#e0507a":"rgba(128,128,150,.2)"};${k==="pms"?"box-shadow:inset 0 0 0 2px #f0a24b;":""}${d===S.date?"outline:2px solid var(--acc,#ff8a2b);outline-offset:1px;":""}"></i>`; }).join("");
  const line=info?(info.stale?`آخر دورة سجلتيها كانت ${niceDate(info.last)}`:`النهارده يوم ${info.day} من دورتك تقريباً · ${info.phase}`):(coach?"مفيش دورة متسجلة لسه":"سجّلي أول يوم دورة وهنحسبلك باقي الأيام");
  host.innerHTML=`<div class="card"><div class="card-h"><div class="ic" style="background:rgba(224,80,122,.18)">🌸</div><h2>دورتك<small>اختياري · ${coach?"للقراءة فقط":"خاص بيكي وبالكوتش بس"}</small></h2></div>
    ${coach?"":`<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px">${K.map(([k,e,t])=>`<button class="chip ${cur===k?"on":""}" data-ck="${k}" style="min-height:44px">${e} ${t}</button>`).join("")}</div>`}
    <div style="font-weight:700;margin-bottom:8px">${line}</div>
    <div style="display:grid;grid-template-columns:repeat(14,1fr);gap:4px;margin-bottom:10px" dir="ltr">${strip}</div>
    <div class="muted" style="font-size:.78rem;line-height:1.7">${coach?"تقدير تقريبي من الأيام المسجلة، بيساعدك تفسّر تغيّر الوزن وتظبط البرنامج بنفسك.":"الكوتش بيشوفها عشان يفهم تغيّر وزنك ويظبط برنامجك بنفسه. التطبيق مش بيغيّر حاجة لوحده ومش بيدّي نصايح طبية. مش هتظهر لأي حد تاني، ولا في الدوري."}${coach?"":` <a href="#" id="cycHide" style="color:var(--acc,#ff6a13);font-weight:700">إخفاء الكارد</a>`}</div></div>`;
  if(coach) return;
  host.querySelectorAll("[data-ck]").forEach(b=>b.onclick=async()=>{
    const k=b.dataset.ck; let r;
    if(cur===k) r=await sb.from("cycle_logs").delete().eq("client_id",p.id).eq("log_date",S.date);
    else r=await sb.from("cycle_logs").upsert({client_id:p.id,log_date:S.date,kind:k},{onConflict:"client_id,log_date"});
    if(r.error) return toast("مقدرتش أحفظ، جرّب تاني"); toast("✓ اتحفظ"); cycleCard(host,p,rerender);
  });
  const h=$("#cycHide"); if(h) h.onclick=e=>{ e.preventDefault(); localStorage.setItem("cyc_hide","1"); rerender&&rerender(); };
}
/* ======================================================================
   HABITS — "لوحة الحديد والطباشير"  (styles live in mofit-habits.css)
   Same table, same columns, same save path as before: one habits row per
   day (diet / training / cardio / sleep_quality on the 0-25-50-75-100
   scale, plus stress, sleep_hours, water_l, steps, cardio_min, notes).
   Only the presentation changed: the four identical score rows became
   four stations with their own mark (plate / barbell / pulse / moon), the
   day score became an iron plate, and the weekly averages became a chalk
   ledger. No new columns, no new writes.
   ====================================================================== */
const HB_STN=[
  {k:"diet",t:"الدايت",s:"الطبق والماكروز",g:"plate",
   p:`<circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="2.6"/>`},
  {k:"training",t:"التمرين",s:"الحديد اللي شلته",g:"bar",
   p:`<path d="M4.2 7.4v9.2M19.8 7.4v9.2M7.8 9.4v5.2M16.2 9.4v5.2M7.8 12h8.4"/>`},
  {k:"cardio",t:"الكارديو",s:"النفس والحركة",g:"pulse",
   p:`<path d="M2.6 12h3.5l2.1-5.3 3 10.6 2.6-7.5 1.6 2.2h6"/>`},
  {k:"sleep_quality",t:"جودة النوم",s:"الاستشفاء",g:"moon",
   p:`<path d="M20 14.4A8.1 8.1 0 019.6 4 8.1 8.1 0 1020 14.4z"/>`}
];
const HB_PIP={
  plate:`<circle cx="12" cy="12" r="8.4"/><circle cx="12" cy="12" r="2.8"/>`,
  bar:`<path d="M4.6 7.6v8.8M19.4 7.6v8.8M8.2 9.6v4.8M15.8 9.6v4.8M8.2 12h7.6"/>`,
  pulse:`<path d="M2.4 12h3.8l2-4.6 2.7 9.2 2.3-6.6 1.5 2h6.9"/>`,
  moon:`<path d="M18.6 15.2A7.4 7.4 0 019.4 5.6a7.7 7.7 0 109.2 9.6z"/>`
};
function hbVerdict(s){
  if(s===null||s===undefined) return "لسه ما سجلتش";
  if(s>=.95) return "يوم حديد كامل";
  if(s>=.75) return "يوم نضيف";
  if(s>=.5) return "ماشي على الصح";
  if(s>0) return "يوم بايظ شوية";
  return "يوم صفر";
}
function hbCount(node,from,to){
  const tn=node&&node.firstChild; if(!tn) return;
  if(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches){ tn.nodeValue=String(to); return; }
  const t0=performance.now(), dur=520;
  const step=t=>{ const k=Math.min(1,(t-t0)/dur), e=1-Math.pow(1-k,3); tn.nodeValue=String(Math.round(from+(to-from)*e)); if(k<1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function hbHeat(p,H){
  const by=Object.fromEntries(H.map(h=>[h.log_date,dayScore(h)]));
  const start=p.start_date||today(), wk=currentWeek(p);
  let html=`<div class="heat"><span></span>${["1","2","3","4","5","6","7"].map(d=>`<span style="text-align:center">${d}</span>`).join("")}`;
  const b0=(blockOf(wk)-1)*BLOCK;
  for(let w=b0+1;w<=Math.max(wk,b0+4)&&w<=b0+BLOCK;w++){
    html+=`<span>أ${w}</span>`;
    for(let d=0;d<7;d++){ const iso=addDays(start,(w-1)*7+d), s=by[iso]; const lv=s===undefined||s===null?"":s>=.9?"l4":s>=.7?"l3":s>=.45?"l2":"l1"; html+=`<i class="${lv} ${iso===today()?"today":""}" style="--k:${(w-b0-1)+d}" title="${iso}"></i>`; }
  }
  return html+`</div><div class="hb-key"><span><i style="background:rgba(244,241,234,.14)"></i>ضعيف</span><span><i style="background:rgba(244,241,234,.3)"></i>كويس</span><span><i style="background:rgba(255,179,71,.62)"></i>ممتاز</span><span><i style="background:var(--acc,#FF6B1A)"></i>يوم كامل</span><span><i style="background:rgba(255,255,255,.06);box-shadow:inset 0 0 0 1px rgba(255,255,255,.16)"></i>مفيش تسجيل</span></div>`;
}
async function viewHabits(el){
  const p=S.client;
  const { data:all } = await sb.from("habits").select("*").eq("client_id",p.id).order("log_date");
  const H=all||[], cur=H.find(h=>h.log_date===S.date)||{}, rec={...cur}, w=weekOfDate(p,S.date);
  const has=k=>cur[k]!==null&&cur[k]!==undefined;
  const sc=dayScore(cur), filled=HB_STN.filter(x=>has(x.k)).length;
  const goal=+p.steps_goal||0, cardioPlan=+(p.cardio_plan&&p.cardio_plan.minutes)||0;
  const stepsPct=goal&&cur.steps?Math.min(100,Math.round(cur.steps/goal*100)):0;
  const longDay=new Date(S.date+"T00:00:00").toLocaleDateString("ar-EG",{weekday:"long",day:"numeric",month:"long"});
  const strip=(()=>{
    if(!w||!p.start_date) return "";
    const d0=addDays(p.start_date,(w-1)*7), by={}; H.forEach(h=>{ by[h.log_date]=dayScore(h); });
    return `<div class="hb-week">${[0,1,2,3,4,5,6].map(i=>{
      const iso=addDays(d0,i), s=by[iso];
      const lv=s===undefined||s===null?"":s>=.9?"l4":s>=.7?"l3":s>=.45?"l2":"l1";
      return `<button class="hb-day ${lv} ${iso===S.date?"on":""} ${iso===today()?"now":""}" data-d="${iso}" aria-label="${iso}"><b>${new Date(iso+"T00:00:00").toLocaleDateString("ar-EG",{day:"numeric"})}</b><i></i></button>`;
    }).join("")}</div>`;
  })();
  const C=2*Math.PI*70, arc0=C*(1-(sc||0));
  el.innerHTML=`<div class="hb-rail">
      <button class="hb-nav" id="dPrev" aria-label="اليوم اللي فات">→</button>
      <div class="hb-date"><b>${niceDate(S.date)}</b><span>${w?"أسبوع "+w+" · ":""}${longDay}</span></div>
      <button class="hb-nav" id="dNext" aria-label="اليوم اللي بعده">←</button>
    </div>${strip}
    <div class="hb-hero hb-panel" style="--i:0">
      <div class="hb-hero-txt">
        <span class="hb-kicker">لوحة النهارده</span>
        <h2 id="hbVerdict">${hbVerdict(sc)}</h2>
        <p id="hbSub">${filled?filled+" من 4 متسجلين":"مفيش حاجة متسجلة لسه"}</p>
        <div class="hb-ticks" id="hbTicks">${HB_STN.map(x=>`<i class="${has(x.k)?"on":""}"></i>`).join("")}</div>
      </div>
      <div class="hb-plate">
        <svg class="hb-ring" viewBox="0 0 176 176" aria-hidden="true">
          <defs><linearGradient id="hbG" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#FF6B1A"/><stop offset="1" stop-color="#FFD08A"/></linearGradient></defs>
          <circle class="hb-knurl" cx="88" cy="88" r="82"/>
          <circle class="hb-track" cx="88" cy="88" r="70"/>
          <circle class="hb-arc" id="hbArc" cx="88" cy="88" r="70" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${arc0.toFixed(1)}"/>
          <circle class="hb-eng" cx="88" cy="88" r="57"/>
        </svg>
        <div class="hb-mid"><b class="hb-num" id="hbNum">${Math.round((sc||0)*100)}<span>%</span></b><small>التزام النهارده</small></div>
        <div class="hb-dust" id="hbDust"></div>
      </div>
    </div>
    <div class="hb-stns hb-panel" style="--i:1">
      <div class="hb-h"><b>الالتزام</b><small>اضغط على الدرجة اللي تعبّر عن يومك</small></div>
      ${HB_STN.map(st=>{
        const v=has(st.k)?+cur[st.k]:null;
        return `<div class="hb-stn ${v!==null?"on":""}" data-stn="${st.k}">
          <div class="hb-stn-h">
            <span class="hb-ic"><svg viewBox="0 0 24 24" aria-hidden="true">${st.p}</svg></span>
            <span class="hb-nm"><b>${st.t}</b><small>${st.s}</small></span>
            <b class="hb-val ${v===null?"off":""}" data-val="${st.k}">${v===null?"—":pct(v)}</b>
          </div>
          <div class="hb-scale" data-score="${st.k}">${SCORE.map(([sv],i)=>`<button class="hb-pip ${v!==null&&v===+sv?"on":""}" data-v="${sv}" style="--lv:${SCORE.length-1-i}" aria-label="${pct(sv)}" aria-pressed="${v!==null&&v===+sv}"><svg class="pp" viewBox="0 0 24 24" aria-hidden="true">${HB_PIP[st.g]}</svg></button>`).join("")}</div>
          <span class="hb-line"><i data-line="${st.k}" style="width:${v!==null?v*100:0}%"></i></span>
        </div>`;
      }).join("")}
    </div>
    <div class="hb-tray hb-panel" style="--i:2">
      <div class="hb-h"><b>دفتر النهارده</b><small>الأرقام اللي الكوتش بيشوفها</small></div>
      <div class="hb-g2">
        <label class="hb-fld"><span>المياه</span><div class="hb-in"><input inputmode="decimal" data-k="water_l" value="${esc(cur.water_l??"")}" placeholder="0"><i>لتر</i></div></label>
        <label class="hb-fld"><span>الخطوات${goal?` <small>· الهدف ${fmt(goal)}</small>`:""}</span><div class="hb-in"><input inputmode="numeric" data-k="steps" value="${esc(cur.steps??"")}" placeholder="0"><i>خطوة</i></div><span class="hb-bar"><i id="hbSteps" style="width:${stepsPct}%"></i></span></label>
        <label class="hb-fld"><span>ساعات النوم</span><div class="hb-in"><input inputmode="decimal" data-k="sleep_hours" value="${esc(cur.sleep_hours??"")}" placeholder="0"><i>ساعة</i></div></label>
        <label class="hb-fld"><span>دقايق الكارديو${cardioPlan?` <small>· المطلوب ${fmt(cardioPlan)}</small>`:""}</span><div class="hb-in"><input inputmode="numeric" data-k="cardio_min" value="${esc(cur.cardio_min??"")}" placeholder="0"><i>دقيقة</i></div></label>
      </div>
      <div class="hb-stress">
        <span class="hb-lab">التوتر</span>
        <select data-k="stress" class="hb-sr" aria-label="التوتر"><option value=""></option>${STRESS.map(s=>`<option ${cur.stress===s?"selected":""}>${s}</option>`).join("")}</select>
        <div class="hb-seg" data-seg="stress">${STRESS.map(s=>`<button type="button" data-sv="${esc(s)}" class="${cur.stress===s?"on":""}">${esc(s)}</button>`).join("")}</div>
      </div>
      <label class="hb-notes"><span class="hb-lab">ملاحظاتك</span><textarea rows="2" data-k="notes" placeholder="حاجة حصلت النهارده تحب تفتكرها؟">${esc(cur.notes??"")}</textarea></label>
      <button class="btn primary block hb-save" id="hSave">سجّل اليوم</button>
    </div>
    <div id="ghSlot"></div>
    <div id="cycSlot"></div>
    <div class="hb-hist hb-panel" style="--i:3">
      <div class="hb-h"><b>سجلك</b><small>كل مربع = يوم · اللون = درجة اليوم</small></div>
      ${hbHeat(p,H)}
      <div class="hb-ledger" id="hWeeks"></div>
    </div>`;
  $("#dPrev").onclick=()=>{S.date=addDays(S.date,-1); viewHabits(el);};
  $("#dNext").onclick=()=>{S.date=addDays(S.date,1); viewHabits(el);};
  el.querySelectorAll("[data-d]").forEach(b=>b.onclick=()=>{ S.date=b.dataset.d; viewHabits(el); });
  window.ghRenderStepsSlot&&window.ghRenderStepsSlot($("#ghSlot"),p,()=>viewHabits(el));
  cycleCard($("#cycSlot"),p,()=>viewHabits(el));

  /* ---- live paint: plate, verdict, ticks, station values ---- */
  const q=s=>el.querySelector(s), arc=q("#hbArc"), numEl=q("#hbNum");
  let shown=Math.round((sc||0)*100);
  const burst=()=>{ const d=q("#hbDust"); if(!d) return; d.innerHTML="";
    for(let i=0;i<9;i++){ const a=(Math.PI*2*i)/9+Math.random()*.6, dist=40+Math.random()*26, s=document.createElement("i");
      s.style.setProperty("--tx",(Math.cos(a)*dist).toFixed(1)+"px"); s.style.setProperty("--ty",(Math.sin(a)*dist).toFixed(1)+"px"); s.style.setProperty("--n",i); d.appendChild(s); }
    d.classList.remove("go"); void d.offsetWidth; d.classList.add("go"); };
  const paint=()=>{
    const s=dayScore(rec);
    if(arc) arc.style.strokeDashoffset=(C*(1-(s||0))).toFixed(1);
    if(numEl){ const to=Math.round((s||0)*100); hbCount(numEl,shown,to); shown=to; }
    const vd=q("#hbVerdict"); if(vd){ vd.textContent=hbVerdict(s); vd.classList.remove("hb-flip"); void vd.offsetWidth; vd.classList.add("hb-flip"); }
    const n=HB_STN.filter(x=>rec[x.k]!==null&&rec[x.k]!==undefined).length;
    const sub=q("#hbSub"); if(sub) sub.textContent=n?n+" من 4 متسجلين":"مفيش حاجة متسجلة لسه";
    el.querySelectorAll("#hbTicks i").forEach((t,i)=>t.classList.toggle("on",rec[HB_STN[i].k]!==null&&rec[HB_STN[i].k]!==undefined));
    HB_STN.forEach(st=>{ const v=rec[st.k], on=v!==null&&v!==undefined;
      const val=q(`[data-val="${st.k}"]`); if(val){ val.textContent=on?pct(v):"—"; val.classList.toggle("off",!on); }
      const line=q(`[data-line="${st.k}"]`); if(line) line.style.width=(on?v*100:0)+"%";
      const box=q(`[data-stn="${st.k}"]`); if(box) box.classList.toggle("on",on); });
  };
  el.querySelectorAll("[data-score]").forEach(g=>g.querySelectorAll("button").forEach(b=>b.onclick=()=>{
    g.querySelectorAll("button").forEach(x=>{ x.classList.remove("on"); x.setAttribute("aria-pressed","false"); });
    b.classList.add("on"); b.setAttribute("aria-pressed","true"); rec[g.dataset.score]=+b.dataset.v;
    burst(); paint(); }));

  /* ---- stress chips drive the same select the save reads ---- */
  const sel=q('[data-k="stress"]');
  el.querySelectorAll("[data-seg] button").forEach(b=>b.onclick=()=>{
    const same=b.classList.contains("on");
    el.querySelectorAll("[data-seg] button").forEach(x=>x.classList.remove("on"));
    if(same){ sel.value=""; } else { b.classList.add("on"); sel.value=b.dataset.sv; }
  });
  /* ---- steps bar follows the number as it is typed ---- */
  const st=q('[data-k="steps"]');
  if(st&&goal) st.addEventListener("input",()=>{ const v=num(st.value); q("#hbSteps").style.width=(v?Math.min(100,Math.round(v/goal*100)):0)+"%"; });

  $("#hSave").onclick=async()=>{
    const v=k=>el.querySelector(`[data-k="${k}"]`);
    const out={client_id:p.id,log_date:S.date,diet:rec.diet??null,training:rec.training??null,cardio:rec.cardio??null,sleep_quality:rec.sleep_quality??null,
      stress:v("stress").value||null,sleep_hours:num(v("sleep_hours").value),water_l:num(v("water_l").value),steps:num(v("steps").value),cardio_min:num(v("cardio_min").value),notes:v("notes").value.trim()||null,updated_at:new Date().toISOString()};
    const { error, queued } = await dbWrite({op:"upsert",table:"habits",row:out,onConflict:"client_id,log_date"}); if(error) return toast(error.message); toast(queued?"📴 اتحفظ على الموبايل":"✓ اتحفظ"); if(!queued) viewHabits(el);
  };
  /* ---- weekly ledger: same averages as the old table ---- */
  const wk=currentWeek(p), by={}; H.forEach(h=>{ const x=weekOfDate(p,h.log_date); if(x) (by[x]=by[x]||[]).push(h); });
  const col=[["a","دايت"],["b","تمرين"],["c","كارديو"],["d","نوم"]];
  $("#hWeeks").innerHTML=`<div class="hb-sub"><b>المتوسط الأسبوعي</b><small>نسبة الالتزام لكل أسبوع</small></div>
    <div class="hb-leg">
      <div class="hb-lh"><span>أسبوع</span><span>الالتزام</span><span>ساعات</span><span>خطوات</span><span>أيام</span></div>
      <div class="hb-lkey">${col.map(([c,l])=>`<i class="${c}"></i>${l}`).join("")}</div>
      ${planWeekList(p,wk).map(x=>{ const a=by[x]||[], c=x===wk?"cur":"";
        const vals=[avg(a.map(h=>h.diet)),avg(a.map(h=>h.training)),avg(a.map(h=>h.cardio)),avg(a.map(h=>h.sleep_quality))];
        return `<div class="hb-lr ${c}"><b class="num">${x}</b>
          <span class="hb-lb">${vals.map((v,i)=>`<i class="${"abcd"[i]}" style="height:${v===null?3:Math.max(3,Math.round(v*100))}%"></i>`).join("")}</span>
          <span class="num">${fmt(avg(a.map(h=>h.sleep_hours)),1)}</span>
          <span class="num">${fmt(avg(a.map(h=>h.steps)))}</span>
          <span class="num">${a.length||"—"}</span></div>`; }).join("")}
    </div>`;
}

/* ======================================================================
   BODY
   ====================================================================== */
/* the motion tab's icon: a standing figure, drawn like the rest of the set */
ICON.motion='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="4.4" r="2"/><path d="M12 6.6v5.4M12 12l-3.4 4.6M12 12l3.6 2.6 1.6 3.4M8.6 8.4l3.4 1.6 3.6-1.6"/></svg>';
/* MOTION LAB — the biomechanics tool, as its own screen. The engine owns
   everything inside the host; this only hands it the client's own body: the
   height on the profile and the newest recorded weight. Height null is fine —
   the tool asks for it itself rather than assuming one. */
async function viewMotion(el){
  const p=S.client||S.me||{};
  el.innerHTML=`<div id="mlHost"></div>`;
  const measured={ heightCm:null, weightKg:null };
  try{ const h=+(p&&p.height_cm); if(h>0) measured.heightCm=h; }catch(e){}
  try{
    if(p&&p.id){
      const { data }=await sb.from("body_logs").select("weight,log_date").eq("client_id",p.id).not("weight","is",null).order("log_date",{ascending:false}).limit(1);
      const r=data&&data[0]; if(r&&+r.weight>0) measured.weightKg=+r.weight;
    }
  }catch(e){}
  if(!window.MOFITMotion||typeof window.MOFITMotion.mount!=="function"){
    el.innerHTML=`<div class="card"><div class="card-h"><div class="ic acc">🧭</div><h2>مختبر الحركة<small>بيحمّل…</small></h2></div><p class="hint">لو مفتحش، اضغط على التاب تاني.</p></div>`;
    return;
  }
  window.MOFITMotion.mount(document.getElementById("mlHost"), { measured, exercise: S.motionEx || null });
}
/* Deep link from an exercise into the simulator: the same view, with that exercise
   already classified so the picker opens on it instead of on BACK SQUAT. */
window.openMotion=function(name){
  S.motionEx=name?String(name):null;
  S.tab="motion";
  try{ render(); }catch(e){ console.warn(e); }
  window.scrollTo(0,0);
};
async function viewBody(el){
  S.bodySeg=S.bodySeg||"m";
  el.innerHTML=`<div class="seg" style="margin-bottom:14px"><button data-bs="m" class="${S.bodySeg==="m"?"on":""}">📏 القياسات</button><button data-bs="c" class="${S.bodySeg==="c"?"on":""}">📸 المتابعة الأسبوعية</button><button data-bs="p" class="${S.bodySeg==="p"?"on":""}">🎬 بوزينج</button><button data-bs="k" class="${S.bodySeg==="k"?"on":""}">🏁 بيك ويك</button></div><div id="bodyHost"></div>`;
  el.querySelectorAll("[data-bs]").forEach(b=>b.onclick=()=>{ S.bodySeg=b.dataset.bs; viewBody(el); });
  if(S.bodySeg==="p") return viewPosing($("#bodyHost"));
  if(S.bodySeg==="k") return viewPeak($("#bodyHost"));
  return S.bodySeg==="c" ? viewCheckin($("#bodyHost")) : viewMeasures($("#bodyHost"));
}
function weightTrend(B,p){
  const W=B.filter(b=>b.weight&&b.week>=0).map(b=>({x:b.week,y:+b.weight})).sort((a,b)=>a.x-b.x);
  if(W.length<3) return null;
  const MA=W.map((pt,i)=>{ const w=W.slice(Math.max(0,i-2),i+1); return {x:pt.x,y:w.reduce((a,q)=>a+q.y,0)/w.length}; });
  const R=W.slice(-4), n=R.length, mx=R.reduce((a,q)=>a+q.x,0)/n, my=R.reduce((a,q)=>a+q.y,0)/n;
  const den=R.reduce((a,q)=>a+(q.x-mx)**2,0), rate=den?R.reduce((a,q)=>a+(q.x-mx)*(q.y-my),0)/den:0;
  const last=MA[MA.length-1].y, pctWk=rate/last*100, g=p.goal||"";
  let kind="ok", text="الاتجاه ماشي كويس";
  if(/تنشيف|خسارة|تخسيس/.test(g)){ if(rate>-0.1){ kind="warn"; text="الوزن واقف – وقت تعدّل السعرات أو الكارديو"; } else if(pctWk<-1){ kind="warn"; text="النزول سريع – خلي بالك على العضلات"; } else text="نزول مضبوط 👌"; }
  else if(/زيادة|تضخيم|بناء/.test(g)){ if(rate<0.05){ kind="warn"; text="الوزن مش بيزيد – وقت تزوّد السعرات"; } else if(pctWk>0.5){ kind="warn"; text="الزيادة سريعة – ممكن تبقى دهون زيادة"; } else text="زيادة مضبوطة 👌"; }
  else text=Math.abs(rate)<0.15?"الوزن ثابت":"الوزن بيتغير";
  return {MA,rate,kind,text,last};
}
function weightTrendCard(B,p){
  const t=weightTrend(B,p); if(!t) return `<div class="card"><div class="card-h"><div class="ic acc">📉</div><h2>اتجاه الوزن<small>بيظهر بعد 3 قياسات</small></h2></div></div>`;
  return `<div class="card wtrend ${t.kind}"><div class="card-h"><div class="ic acc">📉</div><h2>اتجاه الوزن<small>متوسط متحرك – مش وزن يوم واحد</small></h2></div>
    <div class="wt-row"><b class="num">${fmt(t.last,1)}</b><span>كجم (متوسط)</span><span class="pill ${t.kind==="warn"?"acc":"acc-soft"}">${t.rate>0?"▲":"▼"} ${fmt(Math.abs(t.rate),2)} كجم/أسبوع</span></div>
    <p class="wt-v">${t.kind==="warn"?"⚠ ":"✅ "}${t.text}</p>${lineChart(t.MA,"كجم","#F97316")}</div>`;
}
/* Every circumference the app records, in one list: the professional screen and the
   simple one write the same body_logs columns, so moving a client between the two
   modes keeps every number and the same history. Side-specific sites carry _r/_l. */
const MF_MEAS_FIELDS=[["weight","⚖ الوزن","كجم"],["neck","الرقبة","سم"],["shoulders","الأكتاف","سم"],["chest","الصدر","سم"],["waist","الوسط","سم"],["belly","البطن","سم"],["hips","الأرداف","سم"],["arm_r","الذراع يمين","سم"],["arm_l","الذراع شمال","سم"],["forearm_r","الساعد يمين","سم"],["forearm_l","الساعد شمال","سم"],["thigh_r","الفخذ يمين","سم"],["thigh_l","الفخذ شمال","سم"],["calf_r","السمانة يمين","سم"],["calf_l","السمانة شمال","سم"],["bodyfat","الدهون","%"]];
/* the estimate needs the neck and the waist (and the hips for women) plus height;
   it is shown as «تقدير» and is never stored as if it were a measurement. */
function mfBfEstimate(p,r){
  const h=+(p&&p.height_cm), neck=+(r&&r.neck), waist=+(r&&r.waist), hips=+(r&&r.hips), belly=+(r&&r.belly);
  if(!(h>100)||!(neck>0)) return null;
  const female=/أنثى|انثى|female/i.test((p&&p.sex)||"");
  let v=null;
  if(female){
    /* women: the natural waist, per the Navy protocol */
    if(!(waist>0)) return null;
    const d=waist+hips-neck; if(!(hips>0)||d<=0) return null; v=495/(1.29579-0.35004*Math.log10(d)+0.22100*Math.log10(h))-450;
  } else {
    /* men: the abdominal circumference at the navel, which is what البطن records;
       waist is only the fallback when no belly number was taken */
    const ab=belly>0?belly:waist;
    if(!(ab>0)) return null;
    const d=ab-neck; if(d<=0) return null; v=495/(1.0324-0.19077*Math.log10(d)+0.15456*Math.log10(h))-450;
  }
  if(!isFinite(v)||v<2||v>70) return null;
  return Math.round(v*10)/10;
}
/* which circumference the estimate used, for the line under it */
function mfBfSource(p,r){
  const female=/أنثى|انثى|female/i.test((p&&p.sex)||"");
  if(female) return "الرقبة والوسط والأرداف";
  return (+(r&&r.belly)>0) ? "الرقبة والبطن" : "الرقبة والوسط";
}
/* A client who recorded a single arm or thigh before today keeps that number on
   screen, as its own row marked as an old single measurement: data already
   recorded must never disappear from view because the screen changed shape. */
function mfLegacyRows(B){
  B=B||[];
  const any=k=>B.some(r=>r[k]!=null&&r[k]!=="");
  const side=(a,b)=>B.some(r=>(r[a]!=null&&r[a]!=="")||(r[b]!=null&&r[b]!==""));
  const out=[];
  if(any("arm")&&!side("arm_r","arm_l")) out.push(["arm","الذراع (قياس قديم)","سم"]);
  if(any("thigh")&&!side("thigh_r","thigh_l")) out.push(["thigh","الفخذ (قياس قديم)","سم"]);
  return out;
}
/* the same two numbers, as one line under the field grid on the professional screen */
function mfLegacyLine(B){
  const L=mfLegacyRows(B); if(!L.length) return "";
  const parts=L.map(([k,l,u])=>{ const rows=(B||[]).filter(r=>r[k]!=null&&r[k]!=="").sort((a,b)=>(+a.week||0)-(+b.week||0)); const last=rows[rows.length-1];
    return `${l}: <b class="num">${fmt(+last[k],1)}</b> ${u}${rows.length>1?` <small>(آخر قياس، ${rows.length} مرات)</small>`:""}`; });
  return `<p class="hint" style="margin:10px 2px 0">📏 ${parts.join(" · ")}</p>`;
}
/* shoulder-to-waist and waist-to-hip, worked out from the numbers already entered */
/* the ratios and the estimate come from one dated entry, not from "now" */
/* a chip shows the date its entry was taken on: day and month, short */
function mfChipDate(v){
  const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(v||""));
  if(!m) return "";
  const M=["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
  return (+m[3])+" "+(M[(+m[2])-1]||"");
}

/* a week chip: the week on one line, the date its entry was taken on under it.
   The tick rides on the week line, so it can never land on the date. */
function mfWeekChip(i,on,cur,cd,hasW){
  return `<button class="chip ${on?"on":""} ${cur?"cur":""}" data-w="${i}" style="display:inline-flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-height:50px;padding:7px 14px;line-height:1.12;text-align:center;white-space:nowrap">`
    + `<span style="display:inline-flex;align-items:center;gap:5px">${i?"أسبوع "+i:"البداية"}${hasW?" ✓":""}</span>`
    + (cd?`<small style="display:block;font-size:10.5px;line-height:1.2;opacity:1;color:#A7B3C6;margin-top:2px">${cd}</small>`:"")
    + `</button>`;
}

/* the week chips as a tab strip: one row under the card title, on the sheet.
   Moving the strip means moving the one mfWeekStrip(...) call in the template. */
function mfWeekStrip(inner){
  return `<div class="mf-wktabs"><div class="scroller">${inner}</div></div>`;
}
function mfMeasStamp(r){
  const v=r&&r.log_date; if(!v) return "محسوبة";
  let d=String(v); try{ if(typeof dAr==="function") d=dAr(v); }catch(e){}
  return "من قياس "+d;
}
function mfRatioStrip(p,r){
  r=r||{}; const g=k=>{ const v=+r[k]; return v>0?v:null; };
  const sh=g("shoulders"), wa=g("waist"), hi=g("hips"), bf=mfBfEstimate(p,r);
  const sw=(sh&&wa)?sh/wa:null, wh=(wa&&hi)?wa/hi:null;
  if(sw===null&&wh===null&&bf===null) return "";
  const female=/أنثى|انثى|female/i.test((p&&p.sex)||"");
  return `<div class="grid3 mf-ratio" style="margin-top:12px">
    <div class="stat"><div class="l">كتف ÷ وسط</div><div class="v num">${sw===null?"—":fmt(sw,2)}</div><div class="s">${mfMeasStamp(r)}</div></div>
    <div class="stat"><div class="l">وسط ÷ أرداف</div><div class="v num">${wh===null?"—":fmt(wh,2)}</div><div class="s">${mfMeasStamp(r)}</div></div>
    <div class="stat"><div class="l">الدهون <span class="pill">تقدير</span></div><div class="v num">${bf===null?"—":fmt(bf,1)+"%"}</div><div class="s">من ${mfBfSource(p,r)} · ${mfMeasStamp(r)}</div></div></div>`;
}
/* The date a week's entry belongs to: the program start for the starting point,
   then start + 7 days per week. Only used when that week has no saved entry, so a
   week tab opens on its own date instead of today and saves under it. */
function mfWeekDate(p,w){
  const st=p&&p.start_date; if(!st||typeof addDays!=="function") return today();
  return addDays(st,Math.max(0,(+w||0)-1)*7);
}
async function viewMeasures(el){
  const p=S.client, { data } = await sb.from("body_logs").select("*").eq("client_id",p.id).order("week");
  const B=data||[], wk=currentWeek(p), sel=S.bodyWeek ?? (B.find(b=>b.week===0)?wk:0);
  const cur=B.find(b=>b.week===sel)||{}, start=B.find(b=>b.week===0)||{};
  const F=MF_MEAS_FIELDS;
  /* the date each week's entry was actually taken on; a week with no date stays blank */
  const dateOf=w=>{ const r=B.find(b=>+b.week===+w); return r?mfChipDate(r.log_date):""; };
  el.innerHTML=`<div class="card mf-meas"><div class="card-h"><div class="ic dark">📏</div><h2>القياسات الأسبوعية<small>مرة في الأسبوع، نفس اليوم والتوقيت</small></h2></div>
      ${mfWeekStrip([0,...planWeekList(p,sel||wk||1)].map(i=>{ const cd=dateOf(i); return mfWeekChip(i, sel===i, !!(wk===i&&i), cd, !!B.find(b=>b.week===i&&b.weight)); }).join(""))}
      ${blockNavHTML(sel||1,p)}
      <div class="grid2" style="margin-top:12px"><label class="f">📅 التاريخ${typeof mfDateField==="function"?mfDateField("mDate",cur.log_date??mfWeekDate(p,sel),"تاريخ القياس",`data-k="log_date"`):djField(`<input type="date" data-k="log_date" value="${esc(cur.log_date??mfWeekDate(p,sel))}">`,cur.log_date??mfWeekDate(p,sel))}</label>
      ${F.map(([k,l,u])=>{ const d=sel&&start[k]&&cur[k]?cur[k]-start[k]:null; return `<label class="f">${l} (${u})<input inputmode="decimal" data-k="${k}" value="${esc(cur[k]??"")}">${d!==null?`<span class="pill ${d<0?"acc-soft":""}" style="margin-top:4px">${d>0?"▲":"▼"} ${fmt(Math.abs(d),1)} منذ البداية</span>`:""}</label>`; }).join("")}</div>
      ${mfLegacyLine(B)}
      ${mfRatioStrip(p,cur)}
      <label class="f">ملاحظات<textarea rows="2" data-k="notes">${esc(cur.notes??"")}</textarea></label>
      <button class="btn primary block" id="bSave">حفظ ${sel?"الأسبوع "+sel:"قياسات البداية"}</button></div>
    ${window.DigitalTwin?DigitalTwin.cardHTML(p,B):""}
    ${weightTrendCard(B,p)}
    <div class="card"><div class="card-h"><div class="ic acc">⚖</div><h2>منحنى الوزن</h2></div>${lineChart(B.filter(b=>b.weight).map(b=>({x:b.week,y:+b.weight})),"كجم")}</div>
    <div class="card"><div class="card-h"><div class="ic">📐</div><h2>منحنى الوسط</h2></div>${lineChart(B.filter(b=>b.waist).map(b=>({x:b.week,y:+b.waist})),"سم")}</div>`;
  restoreWeekChips(el,window._wsX); window._wsX=null;
  if(typeof mfWireDateField==="function") mfWireDateField(el,"mDate",{title:"تاريخ القياس"});
  if(window.DigitalTwin) DigitalTwin.hydrate(el,p);
  el.querySelectorAll("[data-w]").forEach(b=>b.onclick=()=>{ window._wsX=weekChipsX(el); S.bodyWeek=+b.dataset.w; viewMeasures(el);});
  $("#bSave").onclick=async()=>{
    const v=k=>el.querySelector(`[data-k="${k}"]`).value;
    const rec={client_id:p.id,week:sel,log_date:v("log_date")||null,notes:v("notes").trim()||null,updated_at:new Date().toISOString()};
    F.forEach(([k])=>rec[k]=num(v(k)));
    const { error, queued } = await dbWrite({op:"upsert",table:"body_logs",row:rec,onConflict:"client_id,week"}); if(error) return toast(error.message); toast(queued?"📴 اتحفظ على الموبايل":"✓ اتحفظ"); if(!queued) viewMeasures(el);
  };
}

async function homeCheckinCard(p,wk){
  const host=$("#hCI"); if(!host) return;
  const { data } = await sb.from("checkins").select("week,reviewed_at,coach_reply").eq("client_id",p.id).order("week",{ascending:false}).limit(3);
  if(!host.isConnected) return;
  const C=data||[], thisW=C.find(c=>c.week===wk), lastReply=C.find(c=>c.coach_reply), sub=S.me.role==="client"?subStatus(p):null;
  host.innerHTML=(sub?(sub.cls!=="good"?`<div class="card" style="border:1.5px solid var(--acc-line)"><div class="card-h"><div class="ic acc">${sub.icon}</div><h2>اشتراكك<small>${esc(sub.text)}</small></h2><button class="btn sm primary" onclick="openPlansSheet()">جدّد</button></div></div>`:`<div class="card"><div class="card-h"><div class="ic acc">${sub.icon}</div><h2>اشتراكك<small>${esc(sub.text)}</small></h2></div></div>`):"")+
    `<div class="card"><div class="card-h"><div class="ic acc">📸</div><h2>متابعة الأسبوع ${wk}<small>${thisW?(thisW.reviewed_at?"✓✓ الكوتش رد":"✓ اتبعتت – مستنية رد الكوتش"):"لسه ما اتبعتتش – وزن + صور + إحساسك"}</small></h2><button class="btn sm ${thisW?"":"primary"}" id="goCI">${thisW?"عرض":"ابعت"}</button></div>
     ${lastReply?`<p class="hint" style="white-space:pre-wrap">💬 آخر رد (أسبوع ${lastReply.week}): ${esc(lastReply.coach_reply.slice(0,160))}${lastReply.coach_reply.length>160?"…":""}</p>`:""}</div>`;
  $("#goCI").onclick=()=>{ S.tab="body"; S.bodySeg="c"; S.ciWeek=wk; render(); };
     }


/* ---- foodquality.js ---- */
;/* ======================================================================
   MOFIT Food Quality — whole / processed / ultra-processed, from the fields
   the food database already has (category, brand, barcode, additives).
   No new nutrition numbers are invented: fibre comes from the logged row,
   and anything missing prints «—» and marks the total partial, exactly the
   way the sugar and saturated-fat totals already do.

   Buckets (NOVA in plain words):
     كامل      = food as it grows/comes: no brand, no additives, whole category
     مصنّع     = cooked or preserved: bread, cheese, oils, home dishes, packaged whole foods
     فائق      = industrial: marker additives, or a snack/sweet/drink/supplement shelf
     غير معروف = no category and no signal at all

   Weekly summary: fibre total, the share of calories from ultra-processed
   food, and red meat servings (1 serving = 85 g, the 3 oz serving the
   nutrition literature uses and the weight the database itself stores for
   a meat serving).
   ====================================================================== */
(function(){
  if(window.__mofitFoodQuality) return; window.__mofitFoodQuality=1;

  const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const num=v=>{ if(v===null||v===undefined||v==="") return null; const x=+v; return isFinite(x)?x:null; };

  const WHOLE_CATS=["خضروات","خضار","فواكه","لحوم ودواجن","لحوم","أسماك ومأكولات بحرية","بيض وألبان","ألبان","بقوليات","مكسرات وبذور","مكسرات","نشويات"];
  const PROC_CATS=["أجبان","مخبوزات","مخبوزات وحبوب","صوصات وإضافات","صلصات وإضافات","زيوت وصوصات","دهون وزيوت","أكلات مصرية","أطباق رئيسية","فطار","سلطات","سندوتشات","أرز ومكرونة"];
  /* a shelf that is one kind of product through and through */
  const ULTRA_CATS=["حلويات","حلويات وبسكويت","سناكس","سناكس ومقليات","مكملات غذائية"];
  /* a shelf that holds both a plain food and a formulated one (a drink shelf holds water and cola).
     Without an ingredient marker these settle to غير معروف, never to فائق. */
  const MIXED_CATS=["مشروبات","منتجات سوبر ماركت متنوعة","منتجات نباتية","وجبات سريعة","بروتين"];
  /* additive classes that NOVA treats as markers of an industrial formula */
  const MARKER_CLASSES=["ملونات","محليات","معززات نكهة","مستحلبات","مثبتات","مواد تلميع","مضادات تكتل","محسنات دقيق","إنزيمات","مضادات رغوة","مرطبات"];

  const RED_MEAT=/لحم\s*بقر|بقري|بقرى|ضاني|ضأن|كندوز|ستيك|كبدة|كفته|كفتة|سجق|برجر|برغر|لانشون|بسطرمة|سلامي|مفروم|لحمة|لحم\s*مفروم/;
  const NOT_RED=/فراخ|دجاج|ديك|رومي|بط\b|سمك|تونة|جمبري|سلمون|بوري|بلطي|مكرونة|مكرونه/;
  const SERVING_G=85;   /* 3 oz, and the weight the database stores for a meat serving */

  const BUCKET={whole:"كامل",processed:"مصنّع",ultra:"فائق التصنيع",unknown:"غير معروف"};
  const SHORT={whole:"كامل",processed:"مصنّع",ultra:"فائق",unknown:"—"};

  const CSS=`
  .fq-card{margin-top:12px}
  .fq-chips{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0 0}
  .fq-chip{display:flex;align-items:center;gap:6px;padding:7px 11px;border-radius:12px;font-size:.82rem;font-weight:700;
    border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.04);color:inherit}
  .fq-chip b{font-variant-numeric:tabular-nums}
  .fq-chip.w{border-color:rgba(52,211,153,.45)}.fq-chip.w b{color:#34D399}
  .fq-chip.p{border-color:rgba(251,191,36,.45)}.fq-chip.p b{color:#FBBF24}
  .fq-chip.u{border-color:rgba(248,113,113,.5)}.fq-chip.u b{color:#F87171}
  .fq-row{display:flex;align-items:baseline;justify-content:space-between;gap:10px;padding:7px 0;border-bottom:1px solid rgba(255,255,255,.07);font-size:.86rem}
  .fq-row:last-child{border-bottom:0}
  .fq-row b{font-variant-numeric:tabular-nums}
  .fq-row .fq-k{opacity:.85}
  .fq-pill{display:inline-block;font-size:.68rem;font-weight:800;padding:1px 7px;border-radius:99px;margin-inline-start:6px;vertical-align:middle}
  .fq-pill.w{background:rgba(52,211,153,.16);color:#6EE7B7}
  .fq-pill.p{background:rgba(251,191,36,.16);color:#FCD34D}
  .fq-pill.u{background:rgba(248,113,113,.18);color:#FCA5A5}
  .fq-pill.x{background:rgba(255,255,255,.1);color:rgba(255,255,255,.7)}
  .fq-why{font-size:.74rem;opacity:.75;margin:8px 0 0;line-height:1.6}
  `;
  const st=document.createElement("style"); st.id="fqCss"; st.textContent=CSS; document.head.appendChild(st);

  /* ---------- classification ---------- */
  function classify(food, addClasses){
    const rules=[];
    if(!food) return {b:"unknown",rules:["الصنف مش موجود في قاعدة الأغذية، فمفيش بيانات تصنّفه."]};
    const cat=food.category||"";
    const branded=!!(food.brand||food.barcode||food.product_key);
    const adds=addClasses||[];
    const marker=adds.filter(c=>MARKER_CLASSES.indexOf(c)>=0);
    let b=null;

    if(ULTRA_CATS.indexOf(cat)>=0){ b="ultra"; rules.push(`فئة «${cat}» كلها منتجات مصنّعة بتتباع كده.`); }
    else if(MIXED_CATS.indexOf(cat)>=0){ b=null; rules.push(`فئة «${cat}» فيها الطبيعي والمصنّع مع بعض، فمش بنحكم من غير دليل من المكوّنات.`); }
    else if(WHOLE_CATS.indexOf(cat)>=0){ b="whole"; rules.push(`فئة «${cat}» أكل طبيعي مش منتج.`); }
    else if(PROC_CATS.indexOf(cat)>=0){ b="processed"; rules.push(`فئة «${cat}» أكل مطبوخ أو متحفّظ، مش منتج صناعي.`); }

    /* raw grains sit in the same database category as bread; they are not the same thing */
    const nm=String(food.name||"");
    if(b==="processed"&&cat==="مخبوزات وحبوب"&&/^\s*(أرز|ارز|شوفان|برغل|فريك|كسكس)/.test(nm)){ b="whole"; rules.push("حبة سايبة مش مخبوزة، فهي في أول سلم التصنيع."); }
    if(marker.length&&b!=="ultra"){ b="ultra"; rules.push("فيه إضافات من نوع اللي بيحدد المنتج الصناعي: "+marker.join("، ")+"."); }
    if(!b&&adds.length){ b="processed"; rules.push("فيه مواد حافظة أو منظمات حموضة بس، من غير إضافات تصنيع."); }
    if(!b){ b="unknown"; if(!rules.length) rules.push(cat?`فئة «${cat}» مش متصنّفة في القاعدة.`:"مفيش فئة للصنف ده."); }
    return {b:b,rules:rules};
  }

  function isRedMeat(food,itemName){
    const nm=String((food&&food.name)||itemName||"");
    if(NOT_RED.test(nm)) return false;
    return RED_MEAT.test(nm);
  }

  /* ---------- data ---------- */
  let ADD_MAP=null;
  async function addMap(){
    if(ADD_MAP) return ADD_MAP;
    const { data }=await sb.from("additives").select("e_number,class_ar");
    ADD_MAP={};
    (data||[]).forEach(a=>{ ADD_MAP[a.e_number]=a.class_ar||""; });
    return ADD_MAP;
  }

  async function enrich(items){
    const ids=[...new Set((items||[]).map(i=>i.food_id).filter(Boolean))];
    let foods={}, classes={};
    if(ids.length){
      const [fr,am]=await Promise.all([
        sb.from("foods").select("id,name,category,brand,barcode,product_key,fiber_g,kcal").in("id",ids),
        addMap()
      ]);
      (fr.data||[]).forEach(f=>{ foods[f.id]=f; });
      const { data:fa }=await sb.from("food_additives").select("food_id,e_number").in("food_id",ids);
      (fa||[]).forEach(r=>{ (classes[r.food_id]=classes[r.food_id]||[]).push(am[r.e_number]||""); });
    }
    return (items||[]).map(it=>{
      const f=it.food_id?foods[it.food_id]:null;
      const cl=classify(f,it.food_id?classes[it.food_id]:null);
      return Object.assign({},it,{__f:f,__bucket:cl.b,__rules:cl.rules,__red:isRedMeat(f,it.food_name)});
    });
  }

  function summarise(rows){
    const s={kcal:0,kcalClassified:0,kcalUltra:0,kcalProc:0,kcalWhole:0,
      n:rows.length,nUnknown:0,fiber:null,fiberMiss:0,redG:0,redItems:0,by:{whole:[],processed:[],ultra:[],unknown:[]}};
    rows.forEach(r=>{
      const k=num(r.kcal)||0;
      s.kcal+=k;
      if(r.__bucket==="unknown"){ s.nUnknown++; }
      else { s.kcalClassified+=k; s["kcal"+({whole:"Whole",processed:"Proc",ultra:"Ultra"}[r.__bucket])]+=k; }
      s.by[r.__bucket].push(r);
      const fb=num(r.fiber_g);
      if(fb==null) s.fiberMiss++; else s.fiber=(s.fiber||0)+fb;
      if(r.__red){ const g=num(r.qty)||0; s.redG+=g; if(g>0) s.redItems++; }
    });
    return s;
  }

  const pct=(a,b)=>b>0?Math.round(a/b*100):null;

  /* ---------- why sheet ---------- */
  function whySheet(rows,title){
    const order=["ultra","processed","whole","unknown"];
    const body=openSheet(`<div class="between"><b>${esc(title||"ليه الصنف كده؟")}</b><button class="btn sm ghost" onclick="closeSheet()">✕</button></div>
      <p class="hint" style="margin:6px 0 10px">التصنيف من بيانات الأكل نفسها: الفئة، الماركة، الباركود، والإضافات المسجلة. مفيش قيمة غذائية جديدة اتحسبت هنا.</p>
      ${order.map(b=>{
        const list=rows.filter(r=>r.__bucket===b); if(!list.length) return "";
        return `<div style="margin-bottom:12px"><div class="sub" style="font-weight:800;margin-bottom:4px">${BUCKET[b]} · ${list.length}</div>
          ${list.map(r=>`<div style="padding:7px 0;border-bottom:1px solid rgba(255,255,255,.07)">
            <div class="between"><span>${esc(r.food_name)}</span><b class="num">${num(r.kcal)!=null?fmt(r.kcal)+" kcal":"—"}</b></div>
            <div class="hint" style="margin:2px 0 0;font-size:.74rem">${esc(r.__rules.join(" "))}</div></div>`).join("")}</div>`;
      }).join("")}
      <p class="hint">القواعد: فئة المنتج بتحدد البداية، وبعدها ماركة أو باركود بترفع الأكل المتعبّأ لمصنّع، وأي إضافة من نوع الملونات أو المحليات أو معززات النكهة أو المستحلبات أو المثبتات بترفعه لفائق التصنيع.</p>`);
    return body;
  }

  /* ---------- the day card ---------- */
  function dayHTML(s,rows){
    const share=pct(s.kcalUltra,s.kcalClassified);
    const part=s.nUnknown>0;
    const top=rows.filter(r=>r.__bucket==="ultra").sort((a,b)=>(num(b.kcal)||0)-(num(a.kcal)||0))[0];
    const cover=pct(s.kcalClassified,s.kcal);
    return `<div class="card-h"><div class="ic acc">🥗</div><h2>جودة الأكل<small>تقديري · كامل / مصنّع / فائق التصنيع</small></h2></div>
      <div class="fq-chips">
        <span class="fq-chip w">كامل <b>${s.by.whole.length}</b></span>
        <span class="fq-chip p">مصنّع <b>${s.by.processed.length}</b></span>
        <span class="fq-chip u">فائق <b>${s.by.ultra.length}</b></span>
        ${part?`<span class="fq-chip">غير معروف <b>${s.by.unknown.length}</b></span>`:""}
      </div>
      <div class="fq-row"><span class="fq-k">سعرات من فائق التصنيع</span><b>${share==null?"—":share+"%"}${part?` <span class="part-chip">ناقص</span>`:""}<small style="opacity:.7;font-weight:600"> · غطّى ${cover==null?"—":cover+"%"} من السعرات</small></b></div>
      ${s.redG>0?`<div class="fq-row"><span class="fq-k">لحوم حمرا</span><b>${fmt(s.redG)} جم <span style="opacity:.7">≈ ${(s.redG/SERVING_G).toFixed(1)} وجبة</span></b></div>`:`<div class="fq-row"><span class="fq-k">لحوم حمرا</span><b>—</b></div>`}
      ${top?`<div class="fq-row"><span class="fq-k">أكبر حاجة فائقة النهاردة</span><b>${esc(top.food_name)}</b></div>`:""}
      <button class="btn sm navy block" id="fqWhy" style="margin-top:10px">ليه؟ اعرض كل صنف وقاعدته</button>
      <p class="fq-why">تقديري من فئة المنتج وإضافاته، مش تصنيف NOVA رسمي. ${part?`${s.nUnknown} صنف مش متصنّف، والنسبة محسوبة على ${fmt(s.kcalClassified)} من ${fmt(s.kcal)} kcal.`:`النسبة محسوبة على كل سعرات اليوم.`}</p>`;
  }

  async function mountDay(root){
    if(!root||!root.isConnected) return;
    const p=(typeof S!=="undefined")?S.client:null; if(!p) return;
    const host=root.querySelector("#fTot"); if(!host) return;
    let items=[];
    try{
      const r=await sb.from("meal_items").select("*").eq("client_id",p.id).eq("log_date",S.date).order("created_at");
      items=r.data||[];
    }catch(e){ return; }
    if(!items.length){ const old=root.querySelector("#fqDay"); if(old) old.remove(); return; }
    const rows=await enrich(items);
    if(!root.isConnected) return;
    const s=summarise(rows);
    let card=root.querySelector("#fqDay");
    if(!card){
      card=document.createElement("div"); card.className="card fq-card"; card.id="fqDay";
      host.insertAdjacentElement("afterend",card);
    }
    card.innerHTML=dayHTML(s,rows);
    const b=card.querySelector("#fqWhy");
    if(b) b.onclick=()=>whySheet(rows,"جودة أكل "+niceDate(S.date));
  }

  /* ---------- the week card ---------- */
  async function mountWeek(root){
    if(!root||!root.isConnected) return;
    const p=(typeof S!=="undefined")?S.client:null; if(!p) return;
    const dow=(new Date(S.date+"T00:00:00Z").getUTCDay()+1)%7;
    const wkStart=addDays(S.date,-dow), wkEnd=addDays(wkStart,6);
    let data=[];
    try{
      const r=await sb.from("meal_items").select("*").eq("client_id",p.id).gte("log_date",wkStart).lte("log_date",wkEnd);
      data=r.data||[];
    }catch(e){ return; }
    if(!root.isConnected) return;
    let card=root.querySelector("#fqWeek");
    if(!data.length){ if(card) card.remove(); return; }
    const rows=await enrich(data);
    if(!root.isConnected) return;
    const s=summarise(rows);
    const days=new Set(data.map(d=>d.log_date)).size;
    const share=pct(s.kcalUltra,s.kcalClassified);
    const shareP=pct(s.kcalProc,s.kcalClassified);
    const part=s.nUnknown>0;
    if(!card){
      card=document.createElement("div"); card.className="card fq-card"; card.id="fqWeek";
      const daysCard=root.querySelector("#wDays")||root.querySelector("#wBars");
      if(daysCard) daysCard.insertAdjacentElement("afterbegin",card); else root.appendChild(card);
    }
    const coverW=pct(s.kcalClassified,s.kcal);
    card.innerHTML=`<div class="card-h"><div class="ic acc">🥗</div><h2>جودة الأكل في الأسبوع<small>تقديري · ${days} من ٧ أيام فيها تسجيل</small></h2></div>
      <div class="fq-row"><span class="fq-k">ألياف</span><b>${s.fiber==null?"—":fmt(s.fiber)+" جم"}${s.fiberMiss>0?` <span class="part-chip">ناقص ${s.fiberMiss}</span>`:""}</b></div>
      <div class="fq-row"><span class="fq-k">سعرات من فائق التصنيع</span><b>${share==null?"—":share+"%"}${part?` <span class="part-chip">ناقص</span>`:""}<small style="opacity:.7;font-weight:600"> · غطّى ${coverW==null?"—":coverW+"%"} من السعرات</small></b></div>
      <div class="fq-row"><span class="fq-k">سعرات من مصنّع + فائق</span><b>${(shareP==null||share==null)?"—":(shareP+share)+"%"}${part?` <span class="part-chip">ناقص</span>`:""}</b></div>
      <div class="fq-row"><span class="fq-k">لحوم حمرا</span><b>${s.redG>0?`${fmt(s.redG)} جم ≈ ${(s.redG/SERVING_G).toFixed(1)} وجبة`:"—"}</b></div>
      <div class="fq-chips">
        <span class="fq-chip w">كامل <b>${s.by.whole.length}</b></span>
        <span class="fq-chip p">مصنّع <b>${s.by.processed.length}</b></span>
        <span class="fq-chip u">فائق <b>${s.by.ultra.length}</b></span>
        ${part?`<span class="fq-chip">غير معروف <b>${s.by.unknown.length}</b></span>`:""}
      </div>
      <button class="btn sm navy block" id="fqWkWhy" style="margin-top:10px">ليه؟ اعرض كل صنف وقاعدته</button>
      <p class="fq-why">تقديري من فئة المنتج وإضافاته، مش تصنيف NOVA رسمي. الوجبة لحوم = ${SERVING_G} جم. الألياف مجموع اللي متسجل، والصنف اللي من غير قيمة بيخلّي الرقم «ناقص» مش صفر.</p>`;
    const b=card.querySelector("#fqWkWhy");
    if(b) b.onclick=()=>whySheet(rows,"جودة أكل الأسبوع");
  }

  /* ---------- hooks ---------- */
  function hookMeals(){
    if(typeof renderMeals!=="function") return false;
    if(window.__fqMeals) return true;
    window.__fqMeals=1;
    const _rm=renderMeals;
    renderMeals=async function(el){ const r=await _rm.apply(this,arguments); try{ if(!(arguments[1]&&arguments[1].mode==="plan")) mountDay(el); }catch(e){ console.error(e); } return r; };
    return true;
  }
  function hookWeek(){
    if(typeof renderFoodWeek!=="function") return false;
    if(window.__fqWeek) return true;
    window.__fqWeek=1;
    const _rw=renderFoodWeek;
    renderFoodWeek=async function(el){ const r=await _rw.apply(this,arguments); try{ mountWeek(el); }catch(e){ console.error(e); } return r; };
    return true;
  }
  function boot(){
    const a=hookMeals(), b=hookWeek();
    return a&&b;
  }
  if(!boot()){ let k=0; const iv=setInterval(()=>{ if(boot()||++k>120) clearInterval(iv); },500); }

  window.mfFoodQuality={classify:classify,enrich:enrich,summarise:summarise,BUCKET:BUCKET,SERVING_G:SERVING_G,
    CATS:{WHOLE_CATS,PROC_CATS,ULTRA_CATS,MIXED_CATS,MARKER_CLASSES}};
})();


/* ---- qrcode.js ---- */
;var qrcode=function(){function i(t,r){function a(t,r){g=function(t){for(var r=new Array(t),e=0;e<t;e+=1){r[e]=new Array(t);for(var n=0;n<t;n+=1)r[e][n]=null}return r}(l=4*u+17),e(0,0),e(l-7,0),e(0,l-7),i(),o(),v(t,r),7<=u&&h(t),null==n&&(n=w(u,f,c)),d(n,r)}var u=t,f=y[r],g=null,l=0,n=null,c=[],s={},e=function(t,r){for(var e=-1;e<=7;e+=1)if(!(t+e<=-1||l<=t+e))for(var n=-1;n<=7;n+=1)r+n<=-1||l<=r+n||(g[t+e][r+n]=0<=e&&e<=6&&(0==n||6==n)||0<=n&&n<=6&&(0==e||6==e)||2<=e&&e<=4&&2<=n&&n<=4)},o=function(){for(var t=8;t<l-8;t+=1)null==g[t][6]&&(g[t][6]=t%2==0);for(var r=8;r<l-8;r+=1)null==g[6][r]&&(g[6][r]=r%2==0)},i=function(){for(var t=B.getPatternPosition(u),r=0;r<t.length;r+=1)for(var e=0;e<t.length;e+=1){var n=t[r],o=t[e];if(null==g[n][o])for(var i=-2;i<=2;i+=1)for(var a=-2;a<=2;a+=1)g[n+i][o+a]=-2==i||2==i||-2==a||2==a||0==i&&0==a}},h=function(t){for(var r=B.getBCHTypeNumber(u),e=0;e<18;e+=1){var n=!t&&1==(r>>e&1);g[Math.floor(e/3)][e%3+l-8-3]=n}for(e=0;e<18;e+=1){n=!t&&1==(r>>e&1);g[e%3+l-8-3][Math.floor(e/3)]=n}},v=function(t,r){for(var e=f<<3|r,n=B.getBCHTypeInfo(e),o=0;o<15;o+=1){var i=!t&&1==(n>>o&1);o<6?g[o][8]=i:o<8?g[o+1][8]=i:g[l-15+o][8]=i}for(o=0;o<15;o+=1){i=!t&&1==(n>>o&1);o<8?g[8][l-o-1]=i:o<9?g[8][15-o-1+1]=i:g[8][15-o-1]=i}g[l-8][8]=!t},d=function(t,r){for(var e=-1,n=l-1,o=7,i=0,a=B.getMaskFunction(r),u=l-1;0<u;u-=2)for(6==u&&(u-=1);;){for(var f=0;f<2;f+=1)if(null==g[n][u-f]){var c=!1;i<t.length&&(c=1==(t[i]>>>o&1)),a(n,u-f)&&(c=!c),g[n][u-f]=c,-1==(o-=1)&&(i+=1,o=7)}if((n+=e)<0||l<=n){n-=e,e=-e;break}}},w=function(t,r,e){for(var n=b.getRSBlocks(t,r),o=M(),i=0;i<e.length;i+=1){var a=e[i];o.put(a.getMode(),4),o.put(a.getLength(),B.getLengthInBits(a.getMode(),t)),a.write(o)}var u=0;for(i=0;i<n.length;i+=1)u+=n[i].dataCount;if(o.getLengthInBits()>8*u)throw"code length overflow. ("+o.getLengthInBits()+">"+8*u+")";for(o.getLengthInBits()+4<=8*u&&o.put(0,4);o.getLengthInBits()%8!=0;)o.putBit(!1);for(;!(o.getLengthInBits()>=8*u||(o.put(236,8),o.getLengthInBits()>=8*u));)o.put(17,8);return function(t,r){for(var e=0,n=0,o=0,i=new Array(r.length),a=new Array(r.length),u=0;u<r.length;u+=1){var f=r[u].dataCount,c=r[u].totalCount-f;n=Math.max(n,f),o=Math.max(o,c),i[u]=new Array(f);for(var g=0;g<i[u].length;g+=1)i[u][g]=255&t.getBuffer()[g+e];e+=f;var l=B.getErrorCorrectPolynomial(c),h=C(i[u],l.getLength()-1).mod(l);a[u]=new Array(l.getLength()-1);for(g=0;g<a[u].length;g+=1){var s=g+h.getLength()-a[u].length;a[u][g]=0<=s?h.getAt(s):0}}var v=0;for(g=0;g<r.length;g+=1)v+=r[g].totalCount;var d=new Array(v),w=0;for(g=0;g<n;g+=1)for(u=0;u<r.length;u+=1)g<i[u].length&&(d[w]=i[u][g],w+=1);for(g=0;g<o;g+=1)for(u=0;u<r.length;u+=1)g<a[u].length&&(d[w]=a[u][g],w+=1);return d}(o,n)};s.addData=function(t,r){var e=null;switch(r=r||"Byte"){case"Numeric":e=x(t);break;case"Alphanumeric":e=m(t);break;case"Byte":e=L(t);break;case"Kanji":e=D(t);break;default:throw"mode:"+r}c.push(e),n=null},s.isDark=function(t,r){if(t<0||l<=t||r<0||l<=r)throw t+","+r;return g[t][r]},s.getModuleCount=function(){return l},s.make=function(){if(u<1){for(var t=1;t<40;t++){for(var r=b.getRSBlocks(t,f),e=M(),n=0;n<c.length;n++){var o=c[n];e.put(o.getMode(),4),e.put(o.getLength(),B.getLengthInBits(o.getMode(),t)),o.write(e)}var i=0;for(n=0;n<r.length;n++)i+=r[n].dataCount;if(e.getLengthInBits()<=8*i)break}u=t}a(!1,function(){for(var t=0,r=0,e=0;e<8;e+=1){a(!0,e);var n=B.getLostPoint(s);(0==e||n<t)&&(t=n,r=e)}return r}())},s.createTableTag=function(t,r){t=t||2;var e="";e+='<table style="',e+=" border-width: 0px; border-style: none;",e+=" border-collapse: collapse;",e+=" padding: 0px; margin: "+(r=void 0===r?4*t:r)+"px;",e+='">',e+="<tbody>";for(var n=0;n<s.getModuleCount();n+=1){e+="<tr>";for(var o=0;o<s.getModuleCount();o+=1)e+='<td style="',e+=" border-width: 0px; border-style: none;",e+=" border-collapse: collapse;",e+=" padding: 0px; margin: 0px;",e+=" width: "+t+"px;",e+=" height: "+t+"px;",e+=" background-color: ",e+=s.isDark(n,o)?"#000000":"#ffffff",e+=";",e+='"/>';e+="</tr>"}return e+="</tbody>",e+="</table>"},s.createSvgTag=function(t,r,e,n){var o={};"object"==typeof t&&(t=(o=t).cellSize,r=o.margin,e=o.alt,n=o.title),t=t||2,r=void 0===r?4*t:r,(e="string"==typeof e?{text:e}:e||{}).text=e.text||null,e.id=e.text?e.id||"qrcode-description":null,(n="string"==typeof n?{text:n}:n||{}).text=n.text||null,n.id=n.text?n.id||"qrcode-title":null;var i,a,u,f,c=s.getModuleCount()*t+2*r,g="";for(f="l"+t+",0 0,"+t+" -"+t+",0 0,-"+t+"z ",g+='<svg version="1.1" xmlns="http://www.w3.org/2000/svg"',g+=o.scalable?"":' width="'+c+'px" height="'+c+'px"',g+=' viewBox="0 0 '+c+" "+c+'" ',g+=' preserveAspectRatio="xMinYMin meet"',g+=n.text||e.text?' role="img" aria-labelledby="'+p([n.id,e.id].join(" ").trim())+'"':"",g+=">",g+=n.text?'<title id="'+p(n.id)+'">'+p(n.text)+"</title>":"",g+=e.text?'<description id="'+p(e.id)+'">'+p(e.text)+"</description>":"",g+='<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>',g+='<path d="',a=0;a<s.getModuleCount();a+=1)for(u=a*t+r,i=0;i<s.getModuleCount();i+=1)s.isDark(a,i)&&(g+="M"+(i*t+r)+","+u+f);return g+='" stroke="transparent" fill="black"/>',g+="</svg>"},s.createDataURL=function(o,t){o=o||2,t=void 0===t?4*o:t;var r=s.getModuleCount()*o+2*t,i=t,a=r-t;return I(r,r,function(t,r){if(i<=t&&t<a&&i<=r&&r<a){var e=Math.floor((t-i)/o),n=Math.floor((r-i)/o);return s.isDark(n,e)?0:1}return 1})},s.createImgTag=function(t,r,e){t=t||2,r=void 0===r?4*t:r;var n=s.getModuleCount()*t+2*r,o="";return o+="<img",o+=' src="',o+=s.createDataURL(t,r),o+='"',o+=' width="',o+=n,o+='"',o+=' height="',o+=n,o+='"',e&&(o+=' alt="',o+=p(e),o+='"'),o+="/>"};var p=function(t){for(var r="",e=0;e<t.length;e+=1){var n=t.charAt(e);switch(n){case"<":r+="&lt;";break;case">":r+="&gt;";break;case"&":r+="&amp;";break;case'"':r+="&quot;";break;default:r+=n}}return r};return s.createASCII=function(t,r){if((t=t||1)<2)return function(t){t=void 0===t?2:t;var r,e,n,o,i,a=1*s.getModuleCount()+2*t,u=t,f=a-t,c={"██":"█","█ ":"▀"," █":"▄","  ":" "},g={"██":"▀","█ ":"▀"," █":" ","  ":" "},l="";for(r=0;r<a;r+=2){for(n=Math.floor((r-u)/1),o=Math.floor((r+1-u)/1),e=0;e<a;e+=1)i="█",u<=e&&e<f&&u<=r&&r<f&&s.isDark(n,Math.floor((e-u)/1))&&(i=" "),u<=e&&e<f&&u<=r+1&&r+1<f&&s.isDark(o,Math.floor((e-u)/1))?i+=" ":i+="█",l+=t<1&&f<=r+1?g[i]:c[i];l+="\n"}return a%2&&0<t?l.substring(0,l.length-a-1)+Array(1+a).join("▀"):l.substring(0,l.length-1)}(r);t-=1,r=void 0===r?2*t:r;var e,n,o,i,a=s.getModuleCount()*t+2*r,u=r,f=a-r,c=Array(t+1).join("██"),g=Array(t+1).join("  "),l="",h="";for(e=0;e<a;e+=1){for(o=Math.floor((e-u)/t),h="",n=0;n<a;n+=1)i=1,u<=n&&n<f&&u<=e&&e<f&&s.isDark(o,Math.floor((n-u)/t))&&(i=0),h+=i?c:g;for(o=0;o<t;o+=1)l+=h+"\n"}return l.substring(0,l.length-1)},s.renderTo2dContext=function(t,r){r=r||2;for(var e=s.getModuleCount(),n=0;n<e;n++)for(var o=0;o<e;o++)t.fillStyle=s.isDark(n,o)?"black":"white",t.fillRect(n*r,o*r,r,r)},s}i.stringToBytes=(i.stringToBytesFuncs={default:function(t){for(var r=[],e=0;e<t.length;e+=1){var n=t.charCodeAt(e);r.push(255&n)}return r}}).default,i.createStringToBytes=function(u,f){var i=function(){function t(){var t=r.read();if(-1==t)throw"eof";return t}for(var r=S(u),e=0,n={};;){var o=r.read();if(-1==o)break;var i=t(),a=t()<<8|t();n[String.fromCharCode(o<<8|i)]=a,e+=1}if(e!=f)throw e+" != "+f;return n}(),a="?".charCodeAt(0);return function(t){for(var r=[],e=0;e<t.length;e+=1){var n=t.charCodeAt(e);if(n<128)r.push(n);else{var o=i[t.charAt(e)];"number"==typeof o?(255&o)==o?r.push(o):(r.push(o>>>8),r.push(255&o)):r.push(a)}}return r}};var r,t,a=1,u=2,o=4,f=8,y={L:1,M:0,Q:3,H:2},e=0,n=1,c=2,g=3,l=4,h=5,s=6,v=7,B=(r=[[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50],[6,30,54],[6,32,58],[6,34,62],[6,26,46,66],[6,26,48,70],[6,26,50,74],[6,30,54,78],[6,30,56,82],[6,30,58,86],[6,34,62,90],[6,28,50,72,94],[6,26,50,74,98],[6,30,54,78,102],[6,28,54,80,106],[6,32,58,84,110],[6,30,58,86,114],[6,34,62,90,118],[6,26,50,74,98,122],[6,30,54,78,102,126],[6,26,52,78,104,130],[6,30,56,82,108,134],[6,34,60,86,112,138],[6,30,58,86,114,142],[6,34,62,90,118,146],[6,30,54,78,102,126,150],[6,24,50,76,102,128,154],[6,28,54,80,106,132,158],[6,32,58,84,110,136,162],[6,26,54,82,110,138,166],[6,30,58,86,114,142,170]],(t={}).getBCHTypeInfo=function(t){for(var r=t<<10;0<=d(r)-d(1335);)r^=1335<<d(r)-d(1335);return 21522^(t<<10|r)},t.getBCHTypeNumber=function(t){for(var r=t<<12;0<=d(r)-d(7973);)r^=7973<<d(r)-d(7973);return t<<12|r},t.getPatternPosition=function(t){return r[t-1]},t.getMaskFunction=function(t){switch(t){case e:return function(t,r){return(t+r)%2==0};case n:return function(t,r){return t%2==0};case c:return function(t,r){return r%3==0};case g:return function(t,r){return(t+r)%3==0};case l:return function(t,r){return(Math.floor(t/2)+Math.floor(r/3))%2==0};case h:return function(t,r){return t*r%2+t*r%3==0};case s:return function(t,r){return(t*r%2+t*r%3)%2==0};case v:return function(t,r){return(t*r%3+(t+r)%2)%2==0};default:throw"bad maskPattern:"+t}},t.getErrorCorrectPolynomial=function(t){for(var r=C([1],0),e=0;e<t;e+=1)r=r.multiply(C([1,w.gexp(e)],0));return r},t.getLengthInBits=function(t,r){if(1<=r&&r<10)switch(t){case a:return 10;case u:return 9;case o:case f:return 8;default:throw"mode:"+t}else if(r<27)switch(t){case a:return 12;case u:return 11;case o:return 16;case f:return 10;default:throw"mode:"+t}else{if(!(r<41))throw"type:"+r;switch(t){case a:return 14;case u:return 13;case o:return 16;case f:return 12;default:throw"mode:"+t}}},t.getLostPoint=function(t){for(var r=t.getModuleCount(),e=0,n=0;n<r;n+=1)for(var o=0;o<r;o+=1){for(var i=0,a=t.isDark(n,o),u=-1;u<=1;u+=1)if(!(n+u<0||r<=n+u))for(var f=-1;f<=1;f+=1)o+f<0||r<=o+f||0==u&&0==f||a==t.isDark(n+u,o+f)&&(i+=1);5<i&&(e+=3+i-5)}for(n=0;n<r-1;n+=1)for(o=0;o<r-1;o+=1){var c=0;t.isDark(n,o)&&(c+=1),t.isDark(n+1,o)&&(c+=1),t.isDark(n,o+1)&&(c+=1),t.isDark(n+1,o+1)&&(c+=1),0!=c&&4!=c||(e+=3)}for(n=0;n<r;n+=1)for(o=0;o<r-6;o+=1)t.isDark(n,o)&&!t.isDark(n,o+1)&&t.isDark(n,o+2)&&t.isDark(n,o+3)&&t.isDark(n,o+4)&&!t.isDark(n,o+5)&&t.isDark(n,o+6)&&(e+=40);for(o=0;o<r;o+=1)for(n=0;n<r-6;n+=1)t.isDark(n,o)&&!t.isDark(n+1,o)&&t.isDark(n+2,o)&&t.isDark(n+3,o)&&t.isDark(n+4,o)&&!t.isDark(n+5,o)&&t.isDark(n+6,o)&&(e+=40);var g=0;for(o=0;o<r;o+=1)for(n=0;n<r;n+=1)t.isDark(n,o)&&(g+=1);return e+=Math.abs(100*g/r/r-50)/5*10},t);function d(t){for(var r=0;0!=t;)r+=1,t>>>=1;return r}var w=function(){for(var r=new Array(256),e=new Array(256),t=0;t<8;t+=1)r[t]=1<<t;for(t=8;t<256;t+=1)r[t]=r[t-4]^r[t-5]^r[t-6]^r[t-8];for(t=0;t<255;t+=1)e[r[t]]=t;var n={glog:function(t){if(t<1)throw"glog("+t+")";return e[t]},gexp:function(t){for(;t<0;)t+=255;for(;256<=t;)t-=255;return r[t]}};return n}();function C(n,o){if(void 0===n.length)throw n.length+"/"+o;var r=function(){for(var t=0;t<n.length&&0==n[t];)t+=1;for(var r=new Array(n.length-t+o),e=0;e<n.length-t;e+=1)r[e]=n[e+t];return r}(),i={getAt:function(t){return r[t]},getLength:function(){return r.length},multiply:function(t){for(var r=new Array(i.getLength()+t.getLength()-1),e=0;e<i.getLength();e+=1)for(var n=0;n<t.getLength();n+=1)r[e+n]^=w.gexp(w.glog(i.getAt(e))+w.glog(t.getAt(n)));return C(r,0)},mod:function(t){if(i.getLength()-t.getLength()<0)return i;for(var r=w.glog(i.getAt(0))-w.glog(t.getAt(0)),e=new Array(i.getLength()),n=0;n<i.getLength();n+=1)e[n]=i.getAt(n);for(n=0;n<t.getLength();n+=1)e[n]^=w.gexp(w.glog(t.getAt(n))+r);return C(e,0).mod(t)}};return i}function p(){var e=[],o={writeByte:function(t){e.push(255&t)},writeShort:function(t){o.writeByte(t),o.writeByte(t>>>8)},writeBytes:function(t,r,e){r=r||0,e=e||t.length;for(var n=0;n<e;n+=1)o.writeByte(t[n+r])},writeString:function(t){for(var r=0;r<t.length;r+=1)o.writeByte(t.charCodeAt(r))},toByteArray:function(){return e},toString:function(){var t="";t+="[";for(var r=0;r<e.length;r+=1)0<r&&(t+=","),t+=e[r];return t+="]"}};return o}var k,A,b=(k=[[1,26,19],[1,26,16],[1,26,13],[1,26,9],[1,44,34],[1,44,28],[1,44,22],[1,44,16],[1,70,55],[1,70,44],[2,35,17],[2,35,13],[1,100,80],[2,50,32],[2,50,24],[4,25,9],[1,134,108],[2,67,43],[2,33,15,2,34,16],[2,33,11,2,34,12],[2,86,68],[4,43,27],[4,43,19],[4,43,15],[2,98,78],[4,49,31],[2,32,14,4,33,15],[4,39,13,1,40,14],[2,121,97],[2,60,38,2,61,39],[4,40,18,2,41,19],[4,40,14,2,41,15],[2,146,116],[3,58,36,2,59,37],[4,36,16,4,37,17],[4,36,12,4,37,13],[2,86,68,2,87,69],[4,69,43,1,70,44],[6,43,19,2,44,20],[6,43,15,2,44,16],[4,101,81],[1,80,50,4,81,51],[4,50,22,4,51,23],[3,36,12,8,37,13],[2,116,92,2,117,93],[6,58,36,2,59,37],[4,46,20,6,47,21],[7,42,14,4,43,15],[4,133,107],[8,59,37,1,60,38],[8,44,20,4,45,21],[12,33,11,4,34,12],[3,145,115,1,146,116],[4,64,40,5,65,41],[11,36,16,5,37,17],[11,36,12,5,37,13],[5,109,87,1,110,88],[5,65,41,5,66,42],[5,54,24,7,55,25],[11,36,12,7,37,13],[5,122,98,1,123,99],[7,73,45,3,74,46],[15,43,19,2,44,20],[3,45,15,13,46,16],[1,135,107,5,136,108],[10,74,46,1,75,47],[1,50,22,15,51,23],[2,42,14,17,43,15],[5,150,120,1,151,121],[9,69,43,4,70,44],[17,50,22,1,51,23],[2,42,14,19,43,15],[3,141,113,4,142,114],[3,70,44,11,71,45],[17,47,21,4,48,22],[9,39,13,16,40,14],[3,135,107,5,136,108],[3,67,41,13,68,42],[15,54,24,5,55,25],[15,43,15,10,44,16],[4,144,116,4,145,117],[17,68,42],[17,50,22,6,51,23],[19,46,16,6,47,17],[2,139,111,7,140,112],[17,74,46],[7,54,24,16,55,25],[34,37,13],[4,151,121,5,152,122],[4,75,47,14,76,48],[11,54,24,14,55,25],[16,45,15,14,46,16],[6,147,117,4,148,118],[6,73,45,14,74,46],[11,54,24,16,55,25],[30,46,16,2,47,17],[8,132,106,4,133,107],[8,75,47,13,76,48],[7,54,24,22,55,25],[22,45,15,13,46,16],[10,142,114,2,143,115],[19,74,46,4,75,47],[28,50,22,6,51,23],[33,46,16,4,47,17],[8,152,122,4,153,123],[22,73,45,3,74,46],[8,53,23,26,54,24],[12,45,15,28,46,16],[3,147,117,10,148,118],[3,73,45,23,74,46],[4,54,24,31,55,25],[11,45,15,31,46,16],[7,146,116,7,147,117],[21,73,45,7,74,46],[1,53,23,37,54,24],[19,45,15,26,46,16],[5,145,115,10,146,116],[19,75,47,10,76,48],[15,54,24,25,55,25],[23,45,15,25,46,16],[13,145,115,3,146,116],[2,74,46,29,75,47],[42,54,24,1,55,25],[23,45,15,28,46,16],[17,145,115],[10,74,46,23,75,47],[10,54,24,35,55,25],[19,45,15,35,46,16],[17,145,115,1,146,116],[14,74,46,21,75,47],[29,54,24,19,55,25],[11,45,15,46,46,16],[13,145,115,6,146,116],[14,74,46,23,75,47],[44,54,24,7,55,25],[59,46,16,1,47,17],[12,151,121,7,152,122],[12,75,47,26,76,48],[39,54,24,14,55,25],[22,45,15,41,46,16],[6,151,121,14,152,122],[6,75,47,34,76,48],[46,54,24,10,55,25],[2,45,15,64,46,16],[17,152,122,4,153,123],[29,74,46,14,75,47],[49,54,24,10,55,25],[24,45,15,46,46,16],[4,152,122,18,153,123],[13,74,46,32,75,47],[48,54,24,14,55,25],[42,45,15,32,46,16],[20,147,117,4,148,118],[40,75,47,7,76,48],[43,54,24,22,55,25],[10,45,15,67,46,16],[19,148,118,6,149,119],[18,75,47,31,76,48],[34,54,24,34,55,25],[20,45,15,61,46,16]],(A={}).getRSBlocks=function(t,r){var e=function(t,r){switch(r){case y.L:return k[4*(t-1)+0];case y.M:return k[4*(t-1)+1];case y.Q:return k[4*(t-1)+2];case y.H:return k[4*(t-1)+3];default:return}}(t,r);if(void 0===e)throw"bad rs block @ typeNumber:"+t+"/errorCorrectionLevel:"+r;for(var n,o,i=e.length/3,a=[],u=0;u<i;u+=1)for(var f=e[3*u+0],c=e[3*u+1],g=e[3*u+2],l=0;l<f;l+=1)a.push((n=g,o=void 0,(o={}).totalCount=c,o.dataCount=n,o));return a},A),M=function(){var e=[],n=0,o={getBuffer:function(){return e},getAt:function(t){var r=Math.floor(t/8);return 1==(e[r]>>>7-t%8&1)},put:function(t,r){for(var e=0;e<r;e+=1)o.putBit(1==(t>>>r-e-1&1))},getLengthInBits:function(){return n},putBit:function(t){var r=Math.floor(n/8);e.length<=r&&e.push(0),t&&(e[r]|=128>>>n%8),n+=1}};return o},x=function(t){var r=a,n=t,e={getMode:function(){return r},getLength:function(t){return n.length},write:function(t){for(var r=n,e=0;e+2<r.length;)t.put(o(r.substring(e,e+3)),10),e+=3;e<r.length&&(r.length-e==1?t.put(o(r.substring(e,e+1)),4):r.length-e==2&&t.put(o(r.substring(e,e+2)),7))}},o=function(t){for(var r=0,e=0;e<t.length;e+=1)r=10*r+i(t.charAt(e));return r},i=function(t){if("0"<=t&&t<="9")return t.charCodeAt(0)-"0".charCodeAt(0);throw"illegal char :"+t};return e},m=function(t){var r=u,n=t,e={getMode:function(){return r},getLength:function(t){return n.length},write:function(t){for(var r=n,e=0;e+1<r.length;)t.put(45*o(r.charAt(e))+o(r.charAt(e+1)),11),e+=2;e<r.length&&t.put(o(r.charAt(e)),6)}},o=function(t){if("0"<=t&&t<="9")return t.charCodeAt(0)-"0".charCodeAt(0);if("A"<=t&&t<="Z")return t.charCodeAt(0)-"A".charCodeAt(0)+10;switch(t){case" ":return 36;case"$":return 37;case"%":return 38;case"*":return 39;case"+":return 40;case"-":return 41;case".":return 42;case"/":return 43;case":":return 44;default:throw"illegal char :"+t}};return e},L=function(t){var r=o,e=i.stringToBytes(t),n={getMode:function(){return r},getLength:function(t){return e.length},write:function(t){for(var r=0;r<e.length;r+=1)t.put(e[r],8)}};return n},D=function(t){var r=f,e=i.stringToBytesFuncs.SJIS;if(!e)throw"sjis not supported.";!function(){var t=e("友");if(2!=t.length||38726!=(t[0]<<8|t[1]))throw"sjis not supported."}();var o=e(t),n={getMode:function(){return r},getLength:function(t){return~~(o.length/2)},write:function(t){for(var r=o,e=0;e+1<r.length;){var n=(255&r[e])<<8|255&r[e+1];if(33088<=n&&n<=40956)n-=33088;else{if(!(57408<=n&&n<=60351))throw"illegal char at "+(e+1)+"/"+n;n-=49472}n=192*(n>>>8&255)+(255&n),t.put(n,13),e+=2}if(e<r.length)throw"illegal char at "+(e+1)}};return n},S=function(t){var e=t,n=0,o=0,i=0,r={read:function(){for(;i<8;){if(n>=e.length){if(0==i)return-1;throw"unexpected end of file./"+i}var t=e.charAt(n);if(n+=1,"="==t)return i=0,-1;t.match(/^\s$/)||(o=o<<6|a(t.charCodeAt(0)),i+=6)}var r=o>>>i-8&255;return i-=8,r}},a=function(t){if(65<=t&&t<=90)return t-65;if(97<=t&&t<=122)return t-97+26;if(48<=t&&t<=57)return t-48+52;if(43==t)return 62;if(47==t)return 63;throw"c:"+t};return r},I=function(t,r,e){for(var n=function(t,r){var n=t,o=r,l=new Array(t*r),e={setPixel:function(t,r,e){l[r*n+t]=e},write:function(t){t.writeString("GIF87a"),t.writeShort(n),t.writeShort(o),t.writeByte(128),t.writeByte(0),t.writeByte(0),t.writeByte(0),t.writeByte(0),t.writeByte(0),t.writeByte(255),t.writeByte(255),t.writeByte(255),t.writeString(","),t.writeShort(0),t.writeShort(0),t.writeShort(n),t.writeShort(o),t.writeByte(0);var r=i(2);t.writeByte(2);for(var e=0;255<r.length-e;)t.writeByte(255),t.writeBytes(r,e,255),e+=255;t.writeByte(r.length-e),t.writeBytes(r,e,r.length-e),t.writeByte(0),t.writeString(";")}},i=function(t){for(var r=1<<t,e=1+(1<<t),n=t+1,o=h(),i=0;i<r;i+=1)o.add(String.fromCharCode(i));o.add(String.fromCharCode(r)),o.add(String.fromCharCode(e));var a=p(),u=function(t){var e=t,n=0,o=0,r={write:function(t,r){if(t>>>r!=0)throw"length over";for(;8<=n+r;)e.writeByte(255&(t<<n|o)),r-=8-n,t>>>=8-n,n=o=0;o|=t<<n,n+=r},flush:function(){0<n&&e.writeByte(o)}};return r}(a);u.write(r,n);var f=0,c=String.fromCharCode(l[f]);for(f+=1;f<l.length;){var g=String.fromCharCode(l[f]);f+=1,o.contains(c+g)?c+=g:(u.write(o.indexOf(c),n),o.size()<4095&&(o.size()==1<<n&&(n+=1),o.add(c+g)),c=g)}return u.write(o.indexOf(c),n),u.write(e,n),u.flush(),a.toByteArray()},h=function(){var r={},e=0,n={add:function(t){if(n.contains(t))throw"dup key:"+t;r[t]=e,e+=1},size:function(){return e},indexOf:function(t){return r[t]},contains:function(t){return void 0!==r[t]}};return n};return e}(t,r),o=0;o<r;o+=1)for(var i=0;i<t;i+=1)n.setPixel(i,o,e(i,o));var a=p();n.write(a);for(var u=function(){function e(t){a+=String.fromCharCode(r(63&t))}var n=0,o=0,i=0,a="",t={},r=function(t){if(t<0);else{if(t<26)return 65+t;if(t<52)return t-26+97;if(t<62)return t-52+48;if(62==t)return 43;if(63==t)return 47}throw"n:"+t};return t.writeByte=function(t){for(n=n<<8|255&t,o+=8,i+=1;6<=o;)e(n>>>o-6),o-=6},t.flush=function(){if(0<o&&(e(n<<6-o),o=n=0),i%3!=0)for(var t=3-i%3,r=0;r<t;r+=1)a+="="},t.toString=function(){return a},t}(),f=a.toByteArray(),c=0;c<f.length;c+=1)u.writeByte(f[c]);return u.flush(),"data:image/gif;base64,"+u};return i}();qrcode.stringToBytesFuncs["UTF-8"]=function(t){return function(t){for(var r=[],e=0;e<t.length;e++){var n=t.charCodeAt(e);n<128?r.push(n):n<2048?r.push(192|n>>6,128|63&n):n<55296||57344<=n?r.push(224|n>>12,128|n>>6&63,128|63&n):(e++,n=65536+((1023&n)<<10|1023&t.charCodeAt(e)),r.push(240|n>>18,128|n>>12&63,128|n>>6&63,128|63&n))}return r}(t)},function(t){"function"==typeof define&&define.amd?define([],t):"object"==typeof exports&&(module.exports=t())}(function(){return qrcode});


/* ---- chat.js ---- */
;/* ======================================================================
   Mofit — in-app chat between coach and client
   - Client: 💬 button opens the thread with the coach.
   - Coach: opens a client, taps the floating 💬 to chat; the clients page
     shows a card with unread messages.
   - Supabase table `messages` + realtime. Needs chat.sql run first.
   - Messages arrive live while the app is open (no push notifications yet).
   ====================================================================== */
const CHAT = { open:null, ch:null, unread:{}, started:false };

(function chatStyle(){
  const s=document.createElement("style");
  s.textContent=`
  .chat{display:flex;flex-direction:column;height:min(70vh,560px)}
  .chat-h{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:2px 2px 10px}
  .chat-h b{font-size:17px}
  .chat-l{flex:1;overflow-y:auto;display:flex;flex-direction:column;gap:8px;padding:6px 2px;overscroll-behavior:contain}
  .msg{max-width:82%;padding:9px 12px;border-radius:16px;line-height:1.55;font-size:15px;word-break:break-word}
  .msg p{margin:0;white-space:pre-wrap}
  .msg small{display:block;margin-top:3px;font-size:11px;opacity:.65}
  .msg.me{align-self:flex-start;background:#F97316;color:#fff;border-bottom-right-radius:4px}
  .msg.them{align-self:flex-end;background:rgba(148,163,184,.18);border-bottom-left-radius:4px}
  .chat-day{align-self:center;font-size:11px;opacity:.6;margin:4px 0}
  .chat-empty{margin:auto;text-align:center;opacity:.7;padding:20px}
  .chat-f{display:flex;gap:8px;padding-top:10px}
  .chat-f input{flex:1}
  .msg.media{padding:5px}.msg.media small{padding:0 6px 2px}
  .cimg{display:block;max-width:100%;width:230px;max-height:300px;object-fit:cover;border-radius:12px;background:rgba(0,0,0,.1);min-height:90px;cursor:zoom-in}
  .cvoice{display:flex;align-items:center;gap:8px;padding:4px 6px;min-width:190px}
  .cplay{width:34px;height:34px;border-radius:50%;border:0;background:rgba(255,255,255,.28);color:inherit;font-size:13px;cursor:pointer}
  .msg.them .cplay{background:#F97316;color:#fff}
  .cbars{display:flex;align-items:center;gap:3px;height:26px;flex:1}.cbars i{display:block;width:3px;border-radius:2px;background:currentColor;opacity:.7;height:30%}
  .cbars i:nth-child(2n){height:70%}.cbars i:nth-child(3n){height:100%}.cbars i:nth-child(5n){height:45%}
  .cvoice.on .cbars i{animation:cbar .7s ease-in-out infinite}.cvoice.on .cbars i:nth-child(2n){animation-delay:.15s}.cvoice.on .cbars i:nth-child(3n){animation-delay:.3s}
  @keyframes cbar{50%{transform:scaleY(.35)}}
  .cvoice em{font-style:normal;font-size:12px;opacity:.8}
  .tick2{margin-inline-start:6px;letter-spacing:-2px;font-weight:700}.tick2.seen{color:#7DD3FC;opacity:1}
  .chat-q{display:flex;gap:6px;overflow-x:auto;padding:8px 0 2px;scrollbar-width:none}.chat-q::-webkit-scrollbar{display:none}
  .qr{flex:none;border:1.5px solid rgba(249,115,22,.4);background:rgba(249,115,22,.08);color:inherit;border-radius:99px;padding:6px 12px;font-size:13px;font-weight:700;cursor:pointer;transition:transform .2s}.qr:active,.qr.pop{transform:scale(.92)}
  .chat-h a.btn{color:inherit;text-decoration:none}
  .cb{display:grid;place-items:center;flex:none;width:42px;height:42px;border-radius:14px;border:1.5px solid rgba(148,163,184,.4);background:transparent;font-size:18px;cursor:pointer}
  .chat-rec{display:flex;align-items:center;gap:8px;padding:8px 10px;margin-top:8px;border-radius:14px;background:rgba(239,68,68,.12)}.chat-rec.hidden{display:none}
  .recdot{width:10px;height:10px;border-radius:50%;background:#EF4444;animation:recp 1s ease-in-out infinite}@keyframes recp{50%{transform:scale(1.6);opacity:.4}}
  .recs{flex:1;font-size:12px;opacity:.75}
  .msg{animation:msgin .35s cubic-bezier(.2,1.4,.4,1) both}@keyframes msgin{from{opacity:0;transform:translateY(10px) scale(.92)}}
  @media(prefers-reduced-motion:reduce){.msg,.recdot,.cvoice.on .cbars i{animation:none}}
  #chatFab{position:fixed;right:14px;bottom:88px;z-index:40;width:52px;height:52px;border-radius:50%;border:0;background:#F97316;color:#fff;font-size:22px;box-shadow:0 6px 18px rgba(0,0,0,.35);cursor:pointer}
  #chatFab .bdg{position:absolute;top:-4px;left:-4px;min-width:20px;height:20px;padding:0 5px;border-radius:10px;background:#EF4444;color:#fff;font-size:12px;font-weight:700;line-height:20px}
  `;
  document.head.appendChild(s);
})();

const chatMine = () => S.me.role==="coach" ? "coach" : "client";
const chatTime = t => { try{ return window.dTime?dTime(t):new Date(t).toLocaleTimeString("ar-EG",{hour:"2-digit",minute:"2-digit"}); }catch(_){ return ""; } };
const chatDay = t => { try{ return window.dDay?dDay(t):new Date(t).toLocaleDateString("ar-EG",{weekday:"long",day:"numeric",month:"long"}); }catch(_){ return ""; } };

const CHAT_URLS={};
async function chatUrl(path){ if(CHAT_URLS[path]) return CHAT_URLS[path]; const { data } = await sb.storage.from("checkins").createSignedUrl(path,3600); CHAT_URLS[path]=data?.signedUrl||""; return CHAT_URLS[path]; }
function chatTick(d,m){ let t=d.querySelector(".tick2"); if(m.sender_role!==chatMine()) return; if(!t){ t=document.createElement("span"); t.className="tick2"; d.querySelector("small").append(t); } t.textContent=m.read_at?"✓✓":"✓"; t.classList.toggle("seen",!!m.read_at); }
function chatBubble(m){
  const d=document.createElement("div"); d.className="msg "+(m.sender_role===chatMine()?"me":"them")+(m.kind&&m.kind!=="text"?" media":""); d.dataset.id=m.id;
  const sm=document.createElement("small"); sm.textContent=chatTime(m.created_at);
  if(m.kind==="image"){
    const img=document.createElement("img"); img.className="cimg"; img.alt="صورة"; img.loading="lazy"; d.append(img);
    chatUrl(m.media_path).then(u=>{ if(u){ img.src=u; img.onclick=()=>window.open(u,"_blank"); } });
  } else if(m.kind==="voice"){
    const w=document.createElement("div"); w.className="cvoice"; const b=document.createElement("button"); b.type="button"; b.className="cplay"; b.textContent="▶";
    const bars=document.createElement("span"); bars.className="cbars"; bars.innerHTML="<i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>";
    const dur=document.createElement("em"); const sec=Math.max(1,Math.round((m.duration_ms||0)/1000)); dur.textContent=Math.floor(sec/60)+":"+String(sec%60).padStart(2,"0");
    w.append(b,bars,dur); d.append(w); let a=null;
    b.onclick=async()=>{ if(!a){ const u=await chatUrl(m.media_path); if(!u) return toast("تعذر تشغيل الصوت"); a=new Audio(u); a.onended=()=>{b.textContent="▶";w.classList.remove("on");}; a.onpause=()=>{b.textContent="▶";w.classList.remove("on");}; a.onplay=()=>{b.textContent="❚❚";w.classList.add("on");}; }
      if(a.paused){ document.querySelectorAll(".cvoice.on .cplay").forEach(x=>x!==b&&x.click()); a.play().catch(()=>toast("تعذر تشغيل الصوت")); } else a.pause(); };
  } else { const p=document.createElement("p"); p.textContent=m.body; d.append(p); }
  if(m.media_path && S.me?.role==="coach"){ const x=document.createElement("button"); x.type="button"; x.className="ml-mdel"; x.textContent="✕"; x.setAttribute("aria-label","حذف الملف نهائياً"); x.title="حذف الملف من كل مكان";
    x.onclick=()=>mlTwoTap(x,async()=>{
      const { error } = await sb.from("messages").delete().eq("id",m.id);
      if(error){ toast("تعذر الحذف"); x.disabled=false; x.classList.remove("ml-arm"); x.textContent="✕"; return; }
      await mlPurge("checkins",[m.media_path],true); delete CHAT_URLS[m.media_path]; d.remove(); });
    d.append(x); }
  d.append(sm); chatTick(d,m); return d;
}
function chatAppend(m){
  const L=document.getElementById("chatL"); if(!L || L.querySelector(`[data-id="${m.id}"]`)) return;
  L.querySelectorAll(".chat-empty,.empty").forEach(x=>x.remove());
  const day=chatDay(m.created_at); if(L.dataset.day!==day){ const h=document.createElement("div"); h.className="chat-day"; h.textContent=day; L.append(h); L.dataset.day=day; }
  const el=chatBubble(m), prev=L.lastElementChild;
  if(prev&&prev.classList.contains("msg")&&prev.classList.contains("me")===el.classList.contains("me")&&(new Date(m.created_at)-new Date(prev.dataset.t||0))<120000){ prev.classList.add("gnext"); el.classList.add("cont"); }
  el.dataset.t=m.created_at; L.append(el); if(!L.classList.contains("bulk")) L.scrollTop=L.scrollHeight;
}
async function chatMarkRead(cid){
  const { error } = await sb.from("messages").update({read_at:new Date().toISOString()}).eq("client_id",cid).neq("sender_role",chatMine()).is("read_at",null);
  if(!error){ delete CHAT.unread[cid]; chatBadge(); }
}
function chatBadge(){
  const fab=document.getElementById("chatFab"); if(!fab) return;
  const n = S.me.role==="coach" ? (S.client ? (CHAT.unread[S.client.id]||0) : 0) : (CHAT.unread[S.me.id]||0);
  fab.querySelector(".bdg")?.remove();
  if(n>0){ const b=document.createElement("span"); b.className="bdg"; b.textContent=n>9?"9+":n; fab.append(b); }
}
function chatFabUpdate(){
  let fab=document.getElementById("chatFab");
  const show = !!S.me && !document.getElementById("appView").classList.contains("hidden") && (S.me.role!=="coach" || !!S.client) && S.tab!=="ai";
  if(!show){ fab?.remove(); return; }
  if(!fab){ fab=document.createElement("button"); fab.id="chatFab"; fab.type="button"; fab.textContent="💬"; fab.setAttribute("aria-label","محادثة الكوتش");
    fab.onclick=()=> S.me.role==="coach" ? openChat(S.client.id, S.client.full_name||"العميل") : openChat(S.me.id,"الكوتش"); document.body.append(fab); }
  chatBadge();
}

async function openChat(clientId, title){
  chatStart(); CHAT.open=clientId;
  const wa = S.me.role!=="coach" && typeof waLink==="function" ? `<a class="btn" target="_blank" rel="noopener" href="${esc(waLink("السلام عليكم كوتش 👋"))}">واتساب</a>` : "";
  openSheet(`<div class="chat"><div class="chat-h"><button class="mback" type="button" id="chatX" aria-label="رجوع"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></button><div class="av mav">${initials({id:clientId,full_name:title})}</div><div class="mt"><b>${esc(title)}</b><small>${S.me.role==="coach"?"عميل":"الكوتش"}</small></div>${wa}</div>
    <div class="chat-l" id="chatL" aria-live="polite"><div class="chat-empty"><div class="sk-wrap" role="status" aria-label="بيتحمل"><i class="sk sk-b"></i><i class="sk sk-l m"></i><i class="sk sk-l s"></i></div></div></div>
    <div class="chat-q" id="chatQ"></div><div class="chat-rec hidden" id="chatRec"><span class="recdot"></span><b id="recT">0:00</b><span class="recs">بيسجّل… دوس ■ للإرسال</span><button class="btn" type="button" id="recX">إلغاء</button></div>
    <form class="chat-f" id="chatF" autocomplete="off"><button class="cb" type="button" id="chatCam" aria-label="صورة">📷</button><input type="file" id="chatFile" accept="image/*" hidden><input id="chatI" maxlength="2000" placeholder="اكتب رسالتك…" aria-label="رسالة"><button class="cb" type="button" id="chatMic" aria-label="تسجيل صوتي"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#F97316" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button><button class="btn primary" type="submit" id="chatSend">إرسال</button></form></div>`);
  $("#sheet").classList.add("msgr");   $("#chatX").onclick=closeSheet;
  const { data, error } = await sb.from("messages").select("*").eq("client_id",clientId).order("created_at",{ascending:false}).limit(100);
  const L=$("#chatL"); if(!L || CHAT.open!==clientId) return;
  L.innerHTML="";
  if(error){ L.innerHTML=`<div class="chat-empty">تعذر تحميل الرسايل</div>`; return; }
  if(!data.length) L.innerHTML=emptyBox("👋","ابدأ المحادثة",S.me.role==="coach"?"ابعت أول رسالة لعميلك – كلمة تشجيع في الأول بتفرق.":"الرسايل بتوصل للكوتش مباشرة – اسأل عن تمرينك أو أكلك في أي وقت.","","es-sm");
  if(data.length){
    L.classList.add("bulk"); data.reverse().forEach(chatAppend); L.classList.remove("bulk");
    /* entrance cascade: only the newest 10 bubbles animate, with a short stagger; the rest pop in instantly */
    const bb=[...L.querySelectorAll(".msg,.chat-day")], K=Math.max(0,bb.length-10);
    bb.forEach((b,i)=>{ if(i<K) b.classList.add("no-in"); else b.style.animationDelay=((i-K)*45)+"ms"; });
    L.scrollTop=L.scrollHeight;
  }
  chatMarkRead(clientId);
  const send=async(f)=>{ const { data:m, error:er } = await sb.from("messages").insert({client_id:clientId, sender_role:chatMine(), ...f}).select().single(); if(er){ toast("تعذر الإرسال، جرّب تاني"); return null; } chatAppend(m); return m; };
  $("#chatF").onsubmit=async e=>{
    e.preventDefault(); const i=$("#chatI"), body=i.value.trim(); if(!body) return;
    i.value=""; i.focus(); const m=await send({body}); if(!m) i.value=body;
  };
  const QR = S.me.role==="coach" ? ["برافو 🔥","كمّل كده 💪","ابعتلي فيديو التمرين","هراجع وأرد عليك"] : ["تمام 👍","هبعتلك صور النهارده 📸","عندي سؤال","مش هقدر أتمرن النهارده"];
  $("#chatQ").innerHTML=QR.map(q=>`<button type="button" class="qr">${esc(q)}</button>`).join("");
  $("#chatQ").querySelectorAll(".qr").forEach(b=>b.onclick=()=>{ b.classList.add("pop"); send({body:b.textContent}); });
  const upload=async(blob,ext,ct)=>{ const path=`${clientId}/chat/${Date.now()}.${ext}`; const { error } = await sb.storage.from("checkins").upload(path,blob,{contentType:ct,upsert:false}); if(error){ toast("تعذر رفع الملف"); return null; } return path; };
  $("#chatCam").onclick=()=>$("#chatFile").click();
  $("#chatFile").onchange=async e=>{ const f=e.target.files[0]; e.target.value=""; if(!f) return; toast("⏳ بيرفع الصورة…");
    try{ const blob=await mlCompressImage(f); const path=await upload(blob,"jpg","image/jpeg"); if(path) await send({kind:"image",media_path:path,body:"📷 صورة"}); }catch(_){ toast("الصورة دي مش مدعومة"); } };
  let rec=null, chunks=[], t0=0, tick=0, cancelled=false;
  const stopUi=()=>{ clearInterval(tick); $("#chatRec")?.classList.add("hidden"); $("#chatF")?.classList.remove("hide"); const mb=$("#chatMic"); if(mb) mb.innerHTML=`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#F97316" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>`; };
  $("#recX").onclick=()=>{ cancelled=true; try{rec.stop();}catch(_){} };
  $("#chatMic").onclick=async()=>{
    if(rec&&rec.state==="recording"){ rec.stop(); return; }
    if(!navigator.mediaDevices||!window.MediaRecorder) return toast("التسجيل الصوتي مش مدعوم هنا");
    try{ const st=await navigator.mediaDevices.getUserMedia({audio:true}); const mt=["audio/mp4","audio/webm;codecs=opus","audio/webm"].find(t=>MediaRecorder.isTypeSupported(t))||""; rec=new MediaRecorder(st,mt?{mimeType:mt,audioBitsPerSecond:32000}:{audioBitsPerSecond:32000}); chunks=[]; cancelled=false;
      rec.ondataavailable=e=>e.data.size&&chunks.push(e.data);
      rec.onstop=async()=>{ st.getTracks().forEach(t=>t.stop()); const dur=Date.now()-t0; stopUi(); if(cancelled||dur<700) return; const type=rec.mimeType||mt||"audio/mp4"; const blob=new Blob(chunks,{type}); const ext=/mp4/.test(type)?"m4a":"webm"; toast("⏳ بيبعت الصوت…"); const path=await upload(blob,ext,type.split(";")[0]); if(path) await send({kind:"voice",media_path:path,duration_ms:dur,body:"🎤 رسالة صوتية"}); };
      rec.start(); t0=Date.now(); $("#chatRec").classList.remove("hidden"); $("#chatMic").textContent="■"; $("#recT").textContent="0:00"; tick=setInterval(()=>{ const s=Math.floor((Date.now()-t0)/1000); $("#recT").textContent=Math.floor(s/60)+":"+String(s%60).padStart(2,"0"); },250);
    }catch(_){ toast("محتاج تسمح بالميكروفون"); } };
  setTimeout(()=>$("#chatI")?.focus(),50);
  if(typeof aiChatHook==="function") aiChatHook(clientId);
}

function chatIncoming(m){
  if(m.sender_role===chatMine()) return;                       // my own message, already shown
  if(CHAT.open===m.client_id && !$("#sheet").classList.contains("hidden")){ chatAppend(m); chatMarkRead(m.client_id); return; }
  CHAT.unread[m.client_id]=(CHAT.unread[m.client_id]||0)+1; chatBadge();
  toast("💬 رسالة جديدة"+(S.me.role==="coach"?"":" من الكوتش"));
  if(S.me.role==="coach" && S.tab==="clients" && !S.client) { try{ render(); }catch(_){} }
}

async function chatStart(){
  if(CHAT.started || !S.me) return; CHAT.started=true;
  const { data } = await sb.from("messages").select("client_id").is("read_at",null).neq("sender_role",chatMine()).limit(500);
  (data||[]).forEach(r=>{ CHAT.unread[r.client_id]=(CHAT.unread[r.client_id]||0)+1; });
  CHAT.ch = sb.channel("msgs-"+S.me.id).on("postgres_changes",{event:"INSERT",schema:"public",table:"messages"},p=>chatIncoming(p.new)).on("postgres_changes",{event:"UPDATE",schema:"public",table:"messages"},p=>{ const m=p.new, el=document.querySelector(`#chatL [data-id="${m.id}"]`); if(el) chatTick(el,m); }).subscribe();
  chatBadge();
}

/* client header button used to open WhatsApp: now opens the in-app chat */
contactCoach = function(){ openChat(S.me.id,"الكوتش"); };

/* keep state clean when the sheet closes */
const _closeSheetBase = closeSheet;
closeSheet = function(){ CHAT.open=null; _closeSheetBase(); };

/* show/hide the floating button after every render, and start the live feed */
const _renderBase = render;
render = function(){ _renderBase.apply(this,arguments); if(S.me){ chatStart(); chatFabUpdate(); } };

/* coach clients page: unread card */
/* the coach clients page lives in the coach bundle now, so take it from window and only wrap it
   when it is there: a client never loads that code and never needs this patch. */
const _viewClientsChat = window.viewClients;
viewClients = async function(el){
  if(_viewClientsChat) await _viewClientsChat(el);
  const ids=Object.keys(CHAT.unread).filter(k=>CHAT.unread[k]>0); if(!ids.length) return;
  const C=S.coachClients||[]; const host=document.createElement("div"); host.className="card"; host.id="chatUnread";
  host.innerHTML=`<div class="card-h"><div class="ic acc">💬</div><h2>رسائل جديدة</h2></div>`+ids.map(id=>{ const c=C.find(x=>x.id===id); return `<div class="item" style="padding:8px 0"><button type="button" class="btn block" data-cid="${esc(id)}">${esc(c?.full_name||c?.email||"عميل")} · ${esc(CHAT.unread[id])}</button></div>`; }).join("");
  host.onclick=e=>{ const b=e.target.closest("[data-cid]"); if(!b) return; const c=C.find(x=>x.id===b.dataset.cid); openChat(b.dataset.cid, c?.full_name||"العميل"); };
  const anchor=el.querySelector("#addBtn"); anchor?anchor.after(host):el.prepend(host);
};



/* ===== v8 Messenger look: full-screen thread + coach conversation list ===== */
(function(){ const st=document.createElement("style"); st.textContent=`
#sheet.msgr .sheet-bg{background:#fff;backdrop-filter:none}
#sheet.msgr .sheet-card{inset:0;top:0;bottom:0;max-height:none;height:100%;max-width:none;width:100%;border-radius:0;padding:0;overflow:hidden;display:flex;flex-direction:column;animation:msgrin .28s cubic-bezier(.2,.9,.2,1) both;background:#fff}
@keyframes msgrin{from{transform:translateX(-30px);opacity:0}}
#sheet.msgr .sheet-grab{display:none}
#sheet.msgr #sheetBody{flex:1;min-height:0;display:flex;flex-direction:column}
#sheet.msgr .chat{flex:1;height:auto;min-height:0;max-width:760px;width:100%;margin:0 auto}
#sheet.msgr .chat-h{justify-content:flex-start;gap:10px;padding:calc(10px + env(safe-area-inset-top)) 12px 10px;border-bottom:1px solid rgba(11,18,32,.08);background:#fff}
.mback{width:38px;height:38px;border-radius:50%;border:0;background:transparent;color:#F97316;display:grid;place-items:center;cursor:pointer;flex:none}.mback:active{background:rgba(249,115,22,.12)}
.mav{width:42px;height:42px;border-radius:50%!important;font-size:1.05rem;flex:none}
.chat-h .mt{flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.25}.chat-h .mt b{font-size:16px}.chat-h .mt small{font-size:12px;opacity:.6}
#sheet.msgr .chat-l{padding:12px 12px 6px;gap:8px;background:#fff}
#sheet.msgr .msg{border-radius:20px;padding:9px 14px;max-width:78%}
#sheet.msgr .msg.me{background:linear-gradient(135deg,#FF8A3D,#F97316 60%,#EA580C);color:#fff;border-bottom-right-radius:20px}
#sheet.msgr .msg.them{background:#F0F2F5;color:#0B1220;border-bottom-left-radius:20px}
#sheet.msgr .msg.cont{margin-top:-6px}
#sheet.msgr .msg.me.cont{border-top-right-radius:6px}#sheet.msgr .msg.me.gnext{border-bottom-right-radius:6px}
#sheet.msgr .msg.them.cont{border-top-left-radius:6px}#sheet.msgr .msg.them.gnext{border-bottom-left-radius:6px}
#sheet.msgr .msg small{font-size:10.5px;opacity:.6}
#sheet.msgr .chat-q{padding:8px 12px 0}
#sheet.msgr .chat-f{padding:8px 10px calc(10px + env(safe-area-inset-bottom));align-items:center;gap:6px;border-top:1px solid rgba(11,18,32,.06);background:#fff}
#sheet.msgr .chat-f input#chatI{background:#F0F2F5;border:0;border-radius:99px;padding:11px 16px;font-size:15px;min-width:0;outline:none}
#sheet.msgr .cb{border:0;background:transparent;border-radius:50%;width:40px;height:40px;color:#F97316}.cb:active{background:rgba(249,115,22,.12)}
#sheet.msgr #chatSend{width:42px;height:42px;padding:0;border-radius:50%;font-size:0;display:grid;place-items:center;flex:none;background:linear-gradient(135deg,#FF8A3D,#F97316);border:0;box-shadow:0 4px 12px -3px rgba(249,115,22,.6)}
#sheet.msgr #chatSend::before{content:"";width:18px;height:18px;background:#fff;-webkit-mask:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path d='M3 11.5L21 3l-6.5 18-3-7.5z'/></svg>") center/contain no-repeat;mask:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path d='M3 11.5L21 3l-6.5 18-3-7.5z'/></svg>") center/contain no-repeat;transform:scaleX(-1)}
.mlist{max-width:760px;margin:0 auto}
.msearch{position:sticky;top:0;z-index:2;padding:4px 0 10px;background:var(--bg,#F4F2EC)}
.msearch input{width:100%;background:#fff;border:0;border-radius:99px;padding:12px 18px;font-size:15px;box-shadow:0 1px 4px rgba(11,18,32,.08)}
.mrow{display:flex;align-items:center;gap:12px;width:100%;text-align:start;background:#fff;border:0;border-radius:18px;padding:11px 12px;margin-bottom:6px;cursor:pointer;font:inherit;color:inherit;-webkit-tap-highlight-color:transparent}
.mrow:active{background:#F0F2F5}
.mrow .mb{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}.mrow .mb b{font-size:15.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mrow .mb small{font-size:13.5px;opacity:.6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mrow.unread .mb b{font-weight:800}.mrow.unread .mb small{opacity:1;font-weight:700;color:#0B1220}
.mrow .mm{display:flex;flex-direction:column;align-items:flex-end;gap:5px;flex:none;font-size:11.5px}.mrow .mm em{font-style:normal;opacity:.55}
.mdot{min-width:22px;height:22px;padding:0 6px;border-radius:11px;background:#F97316;color:#fff;font-style:normal;font-weight:800;font-size:12px;display:grid;place-items:center}
.mrow.none .mb small{opacity:.4}
.nbdg{display:inline-block;min-width:16px;height:16px;padding:0 4px;margin-inline-start:4px;border-radius:8px;background:#F97316;color:#fff;font-size:10px;line-height:16px;font-style:normal}
@media(prefers-reduced-motion:reduce){#sheet.msgr .sheet-card{animation:none}}
`; document.head.appendChild(st); })();
ICON.chats='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>';
(function(){
  const _t=tabs; tabs=function(){ const t=_t(); if(S.me&&S.me.role==="coach"&&!S.client){ const n=Object.values(CHAT.unread).reduce((a,b)=>a+b,0); t.splice(0,0,["chats","الرسايل"+(n?`<i class="nbdg">${n>9?"9+":n}</i>`:"")]); } return t; };
  const _h=viewHome; viewHome=async function(el){ if(S.me.role==="coach"&&!S.client&&S.tab==="chats") return viewChats(el); return _h.apply(this,arguments); };
})();
function chatWhen(t){ try{ return window.dRel?dRel(t):new Date(t).toLocaleString("ar-EG"); }catch(_){ return ""; } }
async function viewChats(el){
  el.innerHTML=`<div class="mlist"><div class="msearch"><input id="mq" type="search" placeholder="ابحث في المحادثات" aria-label="بحث"></div><div id="mrows"><div class="chat-empty">⏳ بيتحمل…</div></div></div>`;
  const { data } = await sb.from("messages").select("client_id,sender_role,body,kind,created_at").order("created_at",{ascending:false}).limit(600);
  if(!$("#mrows")) return;
  const last={}; (data||[]).forEach(m=>{ if(!last[m.client_id]) last[m.client_id]=m; });
  const C=(S.coachClients||[]).slice().sort((a,b)=>{ const x=last[a.id],y=last[b.id]; if(x&&y) return new Date(y.created_at)-new Date(x.created_at); if(x) return -1; if(y) return 1; return String(a.full_name||"").localeCompare(String(b.full_name||""),"ar"); });
  const draw=()=>{ const q=($("#mq").value||"").trim().toLowerCase(); const R=C.filter(c=>!q||String(c.full_name||c.email||"").toLowerCase().includes(q));
    $("#mrows").innerHTML=R.length?R.map(c=>{ const m=last[c.id], un=CHAT.unread[c.id]||0; const pv=!m?"ابدأ محادثة":(m.sender_role==="coach"?"أنت: ":"")+(m.kind==="image"?"📷 صورة":m.kind==="voice"?"🎤 رسالة صوتية":(/^\s*https?:\/\/meet\.jit\.si\/\S*\s*$/.test(m.body||"")?"📹 مكالمة فيديو":m.body));
      return `<button type="button" class="mrow ${un?"unread":""} ${m?"":"none"}" data-id="${esc(c.id)}"><span class="av mav">${initials(c)}</span><span class="mb"><b>${esc(c.full_name||c.email||"عميل")}</b><small>${esc(pv)}</small></span><span class="mm">${m?`<em>${chatWhen(m.created_at)}</em>`:""}${un?`<i class="mdot">${un>9?"9+":un}</i>`:""}</span></button>`; }).join(""):emptyBox("🔎","مفيش نتايج","جرّب اسم تاني.","","es-sm"); };
  draw(); $("#mq").oninput=draw;
  $("#mrows").onclick=e=>{ const b=e.target.closest("[data-id]"); if(!b) return; const c=C.find(x=>x.id===b.dataset.id); openChat(b.dataset.id,c?.full_name||c?.email||"العميل"); };
}
(function(){ const _c=closeSheet; closeSheet=function(){ $("#sheet").classList.remove("msgr"); _c.apply(this,arguments); if(S.me?.role==="coach"&&!S.client&&S.tab==="chats"){ try{ render(); }catch(e){} } };
  const _i=chatIncoming; chatIncoming=function(m){ _i.apply(this,arguments); if(S.me?.role==="coach"&&!S.client&&S.tab==="chats"&&$("#sheet").classList.contains("hidden")){ try{ render(); }catch(e){} } }; })();


/* ---- ai.js ---- */
;/* Coach-only AI helpers (Groq via the ai-assist edge function). Hidden until the function reports configured.
   Privacy: client names never leave the browser; the digest sends pseudonyms C1..Cn plus stats.
   Nothing is sent automatically: drafts only fill the chat box, the coach edits and presses send. */
(function(){
const AI={ok:null,at:0};
async function call(body){const {data,error}=await sb.functions.invoke("ai-assist",{body});if(error){let m="";try{const j=await error.context.json();m=j.error||""}catch(_){}throw new Error(m||"ai")}return data}
/* cached for 60s either way: no repeat pings, but a transient error only hides features for a minute */
window.aiConfigured=async function(){if(S.me?.role!=="coach")return false;const now=Date.now();if(AI.ok!==null&&now-AI.at<60000)return AI.ok;AI.at=now;try{AI.ok=!!(await call({action:"status"})).configured}catch(_){AI.ok=false}return AI.ok};
const errTxt=e=>/rate/.test(e.message)?"الحد المجاني خلص دلوقتي، جرّب بعد دقيقة":"مقدرتش أجهّز، جرّب تاني";
const st=document.createElement("style");st.textContent=`
.aid-b{display:flex;gap:10px;align-items:center;justify-content:space-between}
.aid-run{border:0;border-radius:14px;padding:11px 16px;font:800 14px/1 inherit;color:#fff;background:linear-gradient(135deg,#FF5A0A,#FF8A3D 60%,#FFB347);box-shadow:0 8px 18px -8px rgba(255,90,10,.7);cursor:pointer}
.aid-run:disabled{opacity:.6}
.aid-sum{margin:12px 0 4px;padding:12px 14px;border-radius:14px;background:linear-gradient(135deg,rgba(255,90,10,.08),rgba(255,179,71,.12));font-size:14px;line-height:1.7}
.aid-it{display:flex;gap:10px;align-items:flex-start;padding:11px 0;border-top:1px solid var(--soft)}
.aid-it .av{flex:none}
.aid-it b{display:block;font-size:14px}.aid-it p{margin:3px 0 0;font-size:13px;color:var(--slate);line-height:1.6}
.aid-it .ac{color:var(--navy);font-weight:700}
.aid-dr{flex:none;border:1px solid var(--acc-line);background:var(--acc-soft);color:var(--acc);border-radius:12px;padding:8px 10px;font:700 12px/1 inherit;cursor:pointer}
.aid-note{font-size:11px;color:var(--slate);margin-top:8px}
.aid-chips{display:grid;gap:6px;padding:8px 12px 0}
.aid-chip{text-align:right;border:1px dashed #F97316;background:rgba(249,115,22,.07);border-radius:14px;padding:9px 12px;font-size:13px;line-height:1.55;color:inherit;cursor:pointer}
.aid-chip small{display:block;color:#F97316;font-weight:800;font-size:10.5px;margin-bottom:2px}
`;document.head.appendChild(st);
/* flags with the 🤖 icon are ai_flag alerts and contain client question text - never send them to Groq */
function payload(C,AL){const out=[],map={};C.filter(c=>c.active).slice(0,40).forEach((c,i)=>{const o=S.overview?.[c.id]||{},id="C"+(i+1);map[id]=c;
 out.push({id,week:currentWeek(c),goal:c.goal||"",level:c.level||"",adherence7:o.adherence7==null?null:+(+o.adherence7).toFixed(2),weights:(o.weights||[]).slice(-4).map(w=>+(+w[1]).toFixed(1)),days_since_start:c.start_date?daysBetween(c.start_date,today()):null,flags:(AL[c.id]||[]).filter(a=>a.icon!=="🤖").map(a=>a.text)})});return {out,map}}
window.aiDigestCard=async function(C,AL){const el=document.getElementById("aidg");if(!el)return;if(!(await aiConfigured()))return;
 if(!el.isConnected)return;   /* the dashboard was re-rendered while the AI status was being checked: this card is gone */
 el.hidden=false;el.innerHTML=`<div class="card-h"><div class="ic acc">🤖</div><h2>ملخص الأسبوع بالذكاء الاصطناعي<small>للكوتش بس، مفيش حاجة بتتبعت للعملاء</small></h2></div><div class="aid-b"><span class="hint" style="margin:0">اضغط يجهّز لك ملخص بوضع العملاء وإيه تعمله.</span><button type="button" class="aid-run" id="aidGo">جهّز الملخص</button></div><div id="aidOut"></div>`;
 el.querySelector("#aidGo").onclick=async e=>{const b=e.currentTarget;b.disabled=true;b.textContent="بيجهّز…";const {out,map}=payload(C,AL);
  try{const r=await call({action:"digest",clients:out});const rows=(r.items||[]).filter(i=>map[i.id]);
   el.querySelector("#aidOut").innerHTML=`<div class="aid-sum">${esc(r.summary||"")}</div>`+rows.map(i=>{const c=map[i.id];return `<div class="aid-it"><div class="av">${initials(c)}</div><div style="flex:1;min-width:0"><b>${esc(c.full_name||c.email)}</b><p>${esc(i.note)}</p>${i.action?`<p class="ac">← ${esc(i.action)}</p>`:""}</div><button type="button" class="aid-dr" data-c="${c.id}" data-n="${esc((i.note||"")+" "+(i.action||""))}">✉ مسودة</button></div>`}).join("")+`<p class="aid-note">ملخص مولّد بالذكاء الاصطناعي من أرقام العملاء بدون أسمائهم. راجعه قبل ما تتصرف.</p>`;
   document.querySelectorAll("#aidOut .aid-dr").forEach(x=>x.onclick=()=>aiDraftFor(C.find(c=>c.id===x.dataset.c),x.dataset.n));
  }catch(er){el.querySelector("#aidOut").innerHTML=`<p class="hint">${esc(errTxt(er))}</p>`}b.disabled=false;b.textContent="جهّز من جديد"}};
async function aiDraftFor(c,ctx){await openChat(c.id,c.full_name||"العميل");aiSuggest(c.id,ctx)}
async function aiSuggest(cid,ctx,btn){const Q=document.getElementById("chatQ");if(!Q)return;btn&&(btn.disabled=true);Q.innerHTML=`<div class="aid-chips"><div class="hint" style="margin:0">⏳ بيكتب مسودات…</div></div>`;
 try{const {data}=await sb.from("messages").select("sender_role,body,created_at").eq("client_id",cid).order("created_at",{ascending:false}).limit(8);
  const msgs=(data||[]).reverse().filter(m=>m.body&&!/^\[(img|voice|image)/i.test(m.body)).map(m=>({from:m.sender_role==="coach"?"coach":"client",text:m.body}));
  const r=await call({action:"reply",messages:msgs,context:ctx||""});const ds=r.drafts||[];
  Q.innerHTML=ds.length?`<div class="aid-chips">${ds.map((d,i)=>`<button type="button" class="aid-chip" data-i="${i}"><small>مسودة ${i+1} · اضغط عشان تحطها في الشات</small>${esc(d)}</button>`).join("")}</div>`:`<div class="aid-chips"><div class="hint" style="margin:0">مفيش مسودات، جرّب تاني</div></div>`;
  Q.querySelectorAll(".aid-chip").forEach(x=>x.onclick=()=>{const i=document.getElementById("chatI");if(i){i.value=ds[+x.dataset.i];i.focus();i.dispatchEvent(new Event("input",{bubbles:true}))}Q.innerHTML=""});
 }catch(er){Q.innerHTML=`<div class="aid-chips"><div class="hint" style="margin:0">${esc(errTxt(er))}</div></div>`}btn&&(btn.disabled=false)}
window.aiChatHook=async function(cid){if(!(await aiConfigured()))return;const f=document.getElementById("chatF"),i=document.getElementById("chatI");if(!f||!i||document.getElementById("chatAi"))return;
 const b=document.createElement("button");b.type="button";b.className="cb";b.id="chatAi";b.title="اقترح رد";b.setAttribute("aria-label","اقترح رد بالذكاء الاصطناعي");b.textContent="✨";f.insertBefore(b,i);b.onclick=()=>aiSuggest(cid,"",b)};
/* coach admin view: read a client's AI conversation from the client card (RLS: coach select on ai_asks) */
window.aiClientCard=async function(p){const el=document.getElementById("aicH");if(!el)return;if(!(await aiConfigured()))return;
 const {data}=await sb.from("ai_asks").select("question,answer,kind,created_at").eq("user_id",p.id).order("created_at",{ascending:false}).limit(30);
 if(!data||!data.length)return;el.hidden=false;
 const when=t=>{try{return window.dDay&&window.dTime?dDay(t)+" "+dTime(t):new Date(t).toLocaleString("ar-EG",{day:"numeric",month:"long",hour:"2-digit",minute:"2-digit"})}catch(_){return""}};
 el.innerHTML=`<div class="card-h"><div class="ic acc">🤖</div><h2>محادثة العميل مع المساعد<small>آخر ${data.length} سؤال · قراءة للكوتش بس</small></h2></div><div class="aich-l" style="height:auto;max-height:380px">`+
  data.reverse().map(r=>`<div class="aich-m me"><p>${esc(r.question)}</p><small>${when(r.created_at)}</small></div><div class="aich-m ai${r.kind==="flag"?" esc":""}"><p>${esc(r.answer)}</p>${r.kind==="flag"?`<small>🔶 اتحوّل ليك</small>`:""}</div>`).join("")+`</div>`};
})();


/* ---- readiness.js ---- */
;/* ======================================================================
   MOFIT RECOVERY RING (rd-*) - Neon Night readiness card.
   v2, Dec 23 2026: the score now works itself out from what the app
   really receives - sleep, resting heart rate and training load - and
   the three taps stay as a manual override for the day.

   No invented numbers:
     - an input with no data is left out and the remaining weights are
       re-normalised, so the score never pretends to know more than it does;
     - every chip shows the value and the day it came from;
     - HRV is not in any source the app has today, so it is not used and
       is not faked (the sources card explains that in plain words).

   readinessCardHTML(p) -> html string   mounted into #hReady on Home.
   wireReadiness(root,p) wires the taps and fills in the measured inputs.
   Both names kept for views.js.
   ====================================================================== */
(function(){
if(window.__mofitReady) return; window.__mofitReady=1;

/* the three taps he knows - kept exactly as they were, now as an override */
const Q=[
  {k:"e", t:"طاقة النهارده", w:40, o:["وحشة","عادية","تمام"]},
  {k:"s", t:"شد عضلي",      w:35, o:["كتير","شوية","مفيش"]},
  {k:"z", t:"نومك",         w:25, o:["قليل","متوسط","كويس"]}
];

/* how much each measured input counts when it is there */
const AW={sleep:45, rhr:30, load:25};

const st=document.createElement("style"); st.textContent=`
.rd-card{border-radius:22px;padding:18px 16px;margin-bottom:14px;position:relative;overflow:hidden;
  background:radial-gradient(120% 60% at 50% 0,#1b1308 0,#0a0e18 55%,#05070d 100%);
  border:1px solid rgba(255,160,80,.28);
  box-shadow:0 18px 44px -22px rgba(0,0,0,.85),inset 0 0 0 1px rgba(255,140,40,.05)}
.rd-card:before{content:"";position:absolute;inset:-40% -20% auto;height:70%;pointer-events:none;
  background:radial-gradient(50% 60% at 50% 0,rgba(255,140,40,.14),transparent 70%)}
.rd-eye{display:inline-block;direction:ltr;font:800 9.5px/1 Outfit,system-ui,sans-serif;letter-spacing:.22em;
  color:rgba(255,178,102,.75);margin-bottom:5px}
.rd-h{display:flex;align-items:center;gap:10px;margin-bottom:12px;position:relative}
.rd-h .ic{flex:none;width:40px;height:40px;border-radius:13px;display:grid;place-items:center;font-size:1.1rem;
  background:linear-gradient(145deg,rgba(255,107,26,.25),rgba(255,179,71,.08));color:#FFB35C;
  box-shadow:inset 0 0 0 1px rgba(255,160,80,.35),0 0 18px -4px rgba(255,140,40,.45)}
.rd-h h2{margin:0;font:700 15.5px/1.3 Outfit,system-ui,sans-serif;color:#F4F7FE}
.rd-h small{display:block;font-weight:500;font-size:11px;color:#9AA7C2;margin-top:2px}
.rd-hero{display:flex;align-items:center;gap:14px;padding:13px 12px;border-radius:18px;position:relative;
  background:rgba(10,14,24,.55);border:1px solid rgba(148,163,196,.14)}
.rd-ring{flex:none;width:86px;height:86px;position:relative}
.rd-ring svg{display:block;transform:rotate(-90deg)}
.rd-ring .rd-prog{filter:drop-shadow(0 0 7px rgba(255,150,50,.55))}
.rd-ring b{position:absolute;inset:0;display:grid;place-items:center;font:800 24px/1 Anton,Outfit,system-ui,sans-serif;
  color:#FFE9C7;text-shadow:0 0 14px rgba(255,150,50,.45)}
.rd-ring b small{position:absolute;bottom:18px;font:600 8.5px/1 Outfit,system-ui,sans-serif;color:#7E8AAB;letter-spacing:.08em}
.rd-txt{flex:1;min-width:0}
.rd-txt b{display:block;font:700 13.5px/1.45 Outfit,system-ui,sans-serif;color:#F4F7FE}
.rd-txt small{display:block;font-size:11.5px;line-height:1.8;color:#9AA7C2;margin-top:3px}
.rd-card[data-band="low"] .rd-hero{border-color:rgba(255,107,26,.4)}
.rd-card[data-band="high"] .rd-hero{border-color:rgba(61,214,140,.35)}
.rd-card[data-band="high"] .rd-ring .rd-prog{filter:drop-shadow(0 0 7px rgba(61,214,140,.5))}
.rd-card[data-band="none"] .rd-hero{border-color:rgba(148,163,196,.18)}
/* measured inputs: one chip per number the score used, with its day */
.rd-src{display:flex;flex-wrap:wrap;gap:6px;margin-top:11px;position:relative}
.rd-chip{display:inline-flex;align-items:center;gap:5px;border-radius:999px;padding:6px 10px;
  background:rgba(148,163,196,.08);border:1px solid rgba(148,163,196,.2);
  font:600 11px/1 Outfit,system-ui,sans-serif;color:#C3CEE4}
.rd-chip i{font-style:normal;font-size:11px;opacity:.9}
.rd-chip em{font-style:normal;color:#7E8AAB;font-weight:600;font-size:10px}
.rd-chip.off{opacity:.55;border-style:dashed}
.rd-chip.good{border-color:rgba(61,214,140,.35);color:#BFEBD6}
.rd-chip.bad{border-color:rgba(255,107,26,.4);color:#FFD0B4}
.rd-acts{display:flex;gap:7px;margin-top:11px;position:relative}
.rd-acts .rd-toggle{margin-top:0;flex:1}
.rd-toggle{display:flex;align-items:center;justify-content:center;gap:7px;width:100%;margin-top:11px;
  padding:10px;border-radius:13px;border:1px dashed rgba(148,163,196,.3);background:rgba(148,163,196,.05);
  font:700 12px/1 Outfit,system-ui,sans-serif;color:#AEB9D4;cursor:pointer;position:relative;
  transition:border-color .18s,color .18s,background .18s}
.rd-toggle:active{transform:scale(.99)}
.rd-toggle b{color:#FFB35C;font-weight:800}
.rd-q{display:none;gap:9px;margin-top:12px;position:relative}
.rd-q.open{display:grid}
.rd-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.rd-lbl{flex:none;width:96px;font-size:12px;color:#B9C4DC;font-weight:600}
.rd-opts{display:flex;gap:6px;flex:1;flex-wrap:wrap}
.rd-o{flex:1;min-width:62px;border:1px solid rgba(148,163,196,.2);background:rgba(148,163,196,.07);border-radius:11px;
  padding:8px 6px;font:600 12px/1 Outfit,system-ui,sans-serif;color:#AEB9D4;cursor:pointer;
  transition:transform .18s cubic-bezier(.2,.9,.2,1),background .18s,border-color .18s,color .18s,box-shadow .18s}
.rd-o:active{transform:scale(.96)}
.rd-o.on{background:linear-gradient(135deg,#FF6B1A,#FFB347);border-color:#FF8A2A;color:#160C04;font-weight:800;
  box-shadow:0 6px 20px -6px rgba(255,140,40,.55)}
.rd-trend{display:flex;align-items:center;gap:10px;margin-top:13px;position:relative}
.rd-tcap{flex:none;font-size:10.5px;color:#7E8AAB;font-weight:600}
.rd-tdots{display:flex;gap:6px;flex:1;justify-content:space-between}
.rd-td{width:27px;height:27px;border-radius:50%;display:grid;place-items:center;
  font:800 10.5px/1 Anton,Outfit,system-ui,sans-serif;
  background:rgba(148,163,196,.08);border:1px dashed rgba(148,163,196,.25);color:#5C6884}
.rd-td.full{border:1px solid rgba(255,160,80,.4);color:#FFD9AE;
  background:radial-gradient(circle at 50% 30,rgba(255,140,40,.22),rgba(255,140,40,.05))}
.rd-td.auto{border-style:solid;border-color:rgba(148,163,196,.4);color:#C3CEE4}
.rd-td.now{box-shadow:0 0 0 2px rgba(255,140,40,.35),0 0 12px -2px rgba(255,140,40,.5)}
.rd-note{margin:11px 0 0;font-size:10.5px;line-height:1.75;color:#66738F;position:relative}
@media(prefers-reduced-motion:reduce){.rd-o,.rd-toggle{transition:none}.rd-ring svg *{transition:none}}
`;

/* ---------- storage: manual answers (same key as before) + the auto score per day ---------- */
function keyFor(p){ return "mofit_ready_"+p.id+"_"+today(); }
function keyOn(p,ymd){ return "mofit_ready_"+p.id+"_"+ymd; }
function autoKey(p,ymd){ return "mofit_auto_"+p.id+"_"+ymd; }
function loadOn(p,ymd){ try{ return JSON.parse(localStorage.getItem(keyOn(p,ymd))||"{}"); }catch(e){ return {}; } }
function load(p){ return loadOn(p,today()); }
function autoOn(p,ymd){ const v=+localStorage.getItem(autoKey(p,ymd)); return isFinite(v)&&v>0?v:null; }
function saveAuto(p,ymd,v){ try{ if(v!=null) localStorage.setItem(autoKey(p,ymd),String(v)); }catch(e){} }
function ymdBack(n){ const d=new Date(); d.setDate(d.getDate()-n); d.setMinutes(d.getMinutes()-d.getTimezoneOffset()); return d.toISOString().slice(0,10); }

function score(ans){
  let s=0, n=0;
  Q.forEach(q=>{ if(ans[q.k]!=null){ s += (ans[q.k]+1)/3*q.w; n+=q.w; } });
  return n? Math.round(s/n*100) : null;
}
function answered(ans){ return ans && (ans.e!=null||ans.s!=null||ans.z!=null); }
/* the client's own answers replace the measured score only when all three are
   answered - one tap alone would otherwise read as a perfect 100 */
function complete(ans){ return !!ans && Q.every(q=>ans[q.k]!=null); }
function band(v){ return v==null? null : v<50?"low" : v<75?"mid":"high"; }

/* ---------- the measured inputs ---------- */
/* sleep: 1.0 at 7.5h and up, sliding down under that */
function sleepScore(h){
  if(h==null) return null;
  if(h>=7.5) return 1;
  if(h>=7) return .9;
  if(h>=6) return .7;
  if(h>=5) return .45;
  if(h>=4) return .25;
  return .1;
}
/* resting HR against the client's own baseline: up is worse, down is good */
function rhrScore(delta){
  if(delta<=-2) return 1;
  if(delta<=0) return .95;
  if(delta<=2) return .8;
  if(delta<=4) return .6;
  if(delta<=6) return .4;
  return .2;
}
/* acute (7 days) against chronic (28 days) training load */
function loadScore(r){
  if(r==null) return null;
  if(r<0.6) return .9;
  if(r<=1.2) return 1;
  if(r<=1.5) return .8;
  if(r<=1.8) return .55;
  return .3;
}
function mean(a){ a=a.filter(x=>x!=null&&isFinite(x)); return a.length? a.reduce((x,y)=>x+y,0)/a.length : null; }
function daysAgo(ymd){ const d=Math.round((new Date(today()+"T12:00:00")-new Date(ymd+"T12:00:00"))/864e5); return isFinite(d)?d:null; }
function arDate(ymd){ const n=daysAgo(ymd); if(n==null) return ymd; if(n<=0) return "النهارده"; if(n===1) return "امبارح"; return "من "+n+" أيام"; }

/* Pull the three tables once and turn them into the inputs. Cached for the visit. */
function cacheGet(p){ const c=window._rdAuto; if(c&&c.id===p.id&&Date.now()-c.t<120000) return c.data; return null; }
function cacheSet(p,data){ window._rdAuto={id:p.id,t:Date.now(),data}; }
async function loadAuto(p){
  const cached=cacheGet(p); if(cached) return cached;
  const since=ymdBack(27);
  let hab=[],hd=[],ws=[];
  try{
    const r=await Promise.all([
      sb.from("habits").select("log_date,sleep_hours,steps").eq("client_id",p.id).gte("log_date",since),
      sb.from("health_data").select("log_date,resting_hr,source").eq("client_id",p.id).gte("log_date",since),
      sb.from("workout_sessions").select("log_date,duration_min,rpe,volume").eq("client_id",p.id).gte("log_date",since)
    ]);
    hab=(r[0]&&r[0].data)||[]; hd=(r[1]&&r[1].data)||[]; ws=(r[2]&&r[2].data)||[];
  }catch(e){ return null; }
  const data=buildAuto(hab,hd,ws);
  cacheSet(p,data);
  return data;
}

function buildAuto(hab,hd,ws){
  const parts=[];

  /* --- sleep: the most recent night, at most 2 days old --- */
  const sl=hab.filter(x=>x.sleep_hours!=null&&+x.sleep_hours>0&&+x.sleep_hours<16)
               .sort((a,b)=>a.log_date<b.log_date?1:-1)[0];
  if(sl && daysAgo(sl.log_date)!=null && daysAgo(sl.log_date)<=2){
    const h=+sl.sleep_hours, sc=sleepScore(h);
    parts.push({k:"sleep", w:AW.sleep, score:sc, value:h, day:sl.log_date,
      txt:"نوم "+h.toFixed(1).replace(/\.0$/,"")+" س", sub:arDate(sl.log_date), icon:"😴"});
  }

  /* --- resting heart rate: latest reading, against the client's own baseline --- */
  const rh=hd.filter(x=>x.resting_hr!=null&&+x.resting_hr>25&&+x.resting_hr<220)
             .sort((a,b)=>a.log_date<b.log_date?1:-1);
  const cur=rh[0];
  if(cur && daysAgo(cur.log_date)!=null && daysAgo(cur.log_date)<=2){
    const others=rh.slice(1).filter(x=>daysAgo(x.log_date)!=null&&daysAgo(x.log_date)<=14).map(x=>+x.resting_hr);
    const base=others.length>=3? mean(others) : null;
    const delta=base!=null? (+cur.resting_hr-base) : null;
    const sc=base!=null? rhrScore(delta) : .7;
    parts.push({k:"rhr", w:AW.rhr, score:sc, value:+cur.resting_hr, day:cur.log_date, delta, base,
      src:cur.source==="shortcut"?"من ساعتك":"من إيدك",
      txt:"نبض الراحة "+cur.resting_hr, sub:(delta!=null? (delta>=0?"+":"")+delta.toFixed(0)+" عن معدلك" : "أول قراءة")+" · "+arDate(cur.log_date), icon:"❤️"});
  }

  /* --- training load: this week against the client's own 4-week average --- */
  const loadOf=s=>{ const d=+s.duration_min||0, r=+s.rpe||0; if(d&&r) return d*r; const v=+s.volume||0; return v>0? v/100 : 0; };
  const rows=ws.filter(x=>x.log_date);
  if(rows.length){
    const acute=rows.filter(x=>{const n=daysAgo(x.log_date);return n!=null&&n<=6;}).reduce((a,x)=>a+loadOf(x),0);
    const chronic=rows.reduce((a,x)=>a+loadOf(x),0)/4;   /* 28 days / 4 = one week's average */
    const ratio=chronic>0? acute/chronic : null;
    const sc=loadScore(ratio);
    if(sc!=null){
      parts.push({k:"load", w:AW.load, score:sc, value:ratio, ratio,
        txt:"حمل الأسبوع "+ratio.toFixed(1).replace(/\.0$/,"")+"×",
        sub:ratio>1.5?"أعلى من معدلك":ratio<0.6?"أقل من معدلك":"قريب من معدلك", icon:"🏋️"});
    }
  }

  let s=0,n=0;
  parts.forEach(x=>{ s+=x.score*x.w; n+=x.w; });
  if(!n) return {parts, v:null, coverage:0};
  /* one input alone is thin evidence: pull the number toward a neutral 65 in
     proportion to how much of the picture we actually have, so a single good
     night cannot read 100 and a single bad one cannot read 20. */
  const raw=s/n*100, cov=Math.min(100,n);
  return {parts, v:Math.round(raw*(cov/100)+65*(1-cov/100)), raw:Math.round(raw), coverage:n};
}

function rec(v,auto){
  if(v<50) return {t:"خفّف النهارده", s:"نزّل مجموعة واحدة من كل تمرين، وخلّي آخر مجموعة على RIR 3 (يعني تقدر تعمل 3 عدات زيادة). لو الشد العضلي كتير، خد يوم راحة."};
  if(v<75) return {t:"اتمرن عادي بس بتركيز", s:"كمّل برنامجك زي ما هو، بس خلّي آخر مجموعة على RIR 2 وسيب التمارين التقيلة لآخر الأسبوع."};
  return {t:"تمام، كمّل زي ما هو", s:"جسمك مستعد. اشتغل على الأوزان المخططة وخلّي آخر مجموعة على RIR 1-2."};
}
function ring(v){
  const r=36, c=2*Math.PI*r, off=c*(1-(v||0)/100), col=v<50?"#FF6B1A":v<75?"#FFB347":"#3DD68C";
  return `<div class="rd-ring"><svg width="86" height="86" viewBox="0 0 86 86">
    <defs><linearGradient id="rdg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#FF6B1A"/><stop offset="1" stop-color="${v>=75?"#3DD68C":"#FFD166"}"/>
    </linearGradient></defs>
    <circle cx="43" cy="43" r="${r}" fill="none" stroke="rgba(148,163,196,.15)" stroke-width="7"/>
    <circle class="rd-prog" cx="43" cy="43" r="${r}" fill="none" stroke="${v==null?"rgba(148,163,196,.15)":"url(#rdg)"}" stroke-width="7" stroke-linecap="round"
      stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}"
      style="transition:stroke-dashoffset .8s cubic-bezier(.2,.9,.2,1)"/></svg>
    <b>${v==null?"—":v}<small>من 100</small></b></div>`;
}

/* what the score was made of: one chip per measured input, then HRV as it really is */
function chips(auto,manual){
  const out=[];
  (auto&&auto.parts||[]).forEach(pt=>{
    const cls=pt.score>=.8?"good":pt.score<.6?"bad":"";
    out.push(`<span class="rd-chip ${cls}" title="${pt.sub}"><i>${pt.icon}</i>${pt.txt}<em>${pt.sub}</em></span>`);
  });
  if(manual) out.push(`<span class="rd-chip good"><i>✍️</i>من إجاباتك<em>النهارده</em></span>`);
  out.push(`<span class="rd-chip off" title="مفيش مصدر بيبعت HRV للتطبيق دلوقتي"><i>🧬</i>HRV<em>مش متاح</em></span>`);
  return `<div class="rd-src">${out.join("")}</div>`;
}

function trend(p){
  const cells=[];
  for(let i=6;i>=0;i--){
    const ymd=ymdBack(i), ans=loadOn(p,ymd), man=complete(ans)?score(ans):null, au=autoOn(p,ymd);
    const v=man!=null?man:au, kind=man!=null?"full":(au!=null?"auto":"");
    const now=i===0;
    cells.push(`<span class="rd-td ${kind} ${now?"now":""}" title="${ymd}${v!=null?": "+v+(man!=null?" (إجاباتك)":" (تلقائي)"):""}">${v!=null?v:""}</span>`);
  }
  return `<div class="rd-trend"><span class="rd-tcap">آخر ٧ أيام</span><div class="rd-tdots">${cells.join("")}</div></div>`;
}

function rowsHTML(ans){
  return Q.map(q=>`<div class="rd-row"><span class="rd-lbl">${q.t}</span><div class="rd-opts" data-q="${q.k}">${q.o.map((o,i)=>`<button class="rd-o ${ans[q.k]===i?"on":""}" data-v="${i}">${o}</button>`).join("")}</div></div>`).join("");
}

function body(p){
  const ans=load(p), man=complete(ans)?score(ans):null, auto=cacheGet(p);
  const partial=answered(ans)&&!complete(ans);
  const autoV=auto?auto.v:null;
  const useManual=man!=null;
  const v=useManual?man:autoV;
  const R=v!=null?rec(v):null;
  const noData=!useManual&&autoV==null;

  let line, sub;
  if(useManual){ line=R.t; sub=R.s; }
  else if(autoV!=null){
    line=R.t;
    const cov=(auto.coverage||0)>=100?null:Math.round((auto.coverage||0)/100*3);
    sub=(auto.parts||[]).map(x=>x.txt).join(" · ")+" — الدرجة محسوبة من ده لوحدها، من غير أي دوس."+(cov?" ومبنيّة على "+cov+" من ٣ مصادر بس.":"");
  }else{
    line="جاوب على التلاتة، أو اربط ساعتك والباقي يتحسب لوحده";
    sub="لسه مفيش نوم أو نبض أو تمارين متسجلة تتقرا. أول ما تيجي بيانات، الرقم بيطلع لوحده كل يوم.";
  }

  const toggle=useManual
    ? `<div class="rd-acts"><button class="rd-toggle" id="rdEdit">عدّل إجابتك</button><button class="rd-toggle" id="rdReset">رجّع الرقم المحسوب</button></div>`
    : `<button class="rd-toggle" id="rdEdit">${autoV!=null?"مش حاسس إن الرقم ده صح؟":"لسه مفيش بيانات كفاية؟"} <b>عدّل إجابتك النهارده</b></button>`;

  return `<div class="rd-card" data-band="${band(v)||"none"}">
    <div class="rd-h"><div class="ic">⚡</div><div><span class="rd-eye">RECOVERY RING</span><h2>استعداد النهارده<small>بيتحسب لوحده من نومك ونبضك وحملك · وتقدر تعدّله بإيدك</small></h2></div></div>
    <div class="rd-hero">${ring(v)}<div class="rd-txt"><b>${line}</b><small>${sub}</small></div></div>
    ${chips(auto,useManual)}
    ${toggle}
    <div class="rd-q ${noData||partial?"open":""}">${rowsHTML(ans)}${partial?'<p class="rd-note" style="margin:2px 0 0">كمّل التلاتة عشان إجابتك تحل محل الرقم المحسوب.</p>':""}</div>
    ${trend(p)}
    <p class="rd-note">الدرجة بتتحسب من اللي وصلك فعلاً: ساعات نومك، نبض راحتك مقابل معدلك، وحمل تمرينك آخر ٧ أيام مقابل آخر ٤ أسابيع. أي رقم مش موجود بيتشال من الحسبة بدل ما نخترعه. ده رأي استرشادي مش تشخيص طبي، وبرنامجك نفسه مش بيتغير منه. HRV لسه مش بيوصل للتطبيق، فمش داخل في الحسبة.</p>
  </div>`;
}

function readinessCardHTML(p){
  if(!document.querySelector("style[data-rd]")){ st.setAttribute("data-rd","1"); document.head.appendChild(st); }
  return body(p);
}

function wireReadiness(root,p){
  const card=root.querySelector(".rd-card"); if(!card) return;
  const redraw=()=>{ root.innerHTML=body(p); wireReadiness(root,p); };

  card.querySelectorAll("[data-q]").forEach(g=>{
    g.querySelectorAll(".rd-o").forEach(b=>{
      b.onclick=()=>{
        const ans=load(p); ans[g.dataset.q]=+b.dataset.v;
        try{ localStorage.setItem(keyFor(p),JSON.stringify(ans)); }catch(e){}
        try{ navigator.vibrate&&navigator.vibrate(12); }catch(e){}
        redraw();
      };
    });
  });
  const ed=card.querySelector("#rdEdit");
  if(ed) ed.onclick=()=>{ const q=card.querySelector(".rd-q"); if(q) q.classList.toggle("open"); };
  const rs=card.querySelector("#rdReset");
  if(rs) rs.onclick=()=>{
    try{ localStorage.removeItem(keyFor(p)); }catch(e){}
    redraw();
  };

  /* measured inputs: fill in once, redraw only if the score actually changes */
  if(!cacheGet(p)){
    const host=root;
    loadAuto(p).then(data=>{
      if(!data||!host.isConnected) return;
      const before=body(p);
      if(before!==host.innerHTML) redraw();
      if(data.v!=null) saveAuto(p,today(),data.v);
    }).catch(()=>{});
  }else if(cacheGet(p)&&cacheGet(p).v!=null){
    saveAuto(p,today(),cacheGet(p).v);
  }
}
window.readinessCardHTML=readinessCardHTML;
window.wireReadiness=wireReadiness;
})();


/* ---- sources.js ---- */
;/* ======================================================================
   MOFIT SOURCES (src-*) - "مصادرك": what the app actually reads, from
   where, and how fresh it is. Built from the tables that really hold the
   data (health_connections, health_tokens, habits, health_data) - no row
   is shown as connected unless the client really is connected.

   What the app can receive today, and nothing else:
     - Google Health (Android): steps + sleep  -> habits.steps / habits.sleep_hours
     - iPhone Shortcut "Mofit": steps + resting HR -> health_data
     - manual entry: steps + resting HR + sleep hours
     - HRV: nowhere. It is shown as not available, in plain words.

   The connect / resync / disconnect flow is NOT duplicated here: the
   panel opens the app's existing one (ghealth.js) in a sheet, so there is
   one flow to keep working. Display-only otherwise: it writes nothing.

   window.drawSources(p) renders into #hSources on the client Home.
   ====================================================================== */
(function(){
if(window.__mofitSources) return; window.__mofitSources=1;

const st=document.createElement("style"); st.setAttribute("data-src","1"); st.textContent=`
.src-list{display:grid;gap:8px}
.src-row{display:flex;align-items:center;gap:10px;padding:10px 11px;border-radius:14px;
  background:rgba(148,163,196,.06);border:1px solid rgba(148,163,196,.16)}
.src-row.on{background:linear-gradient(135deg,rgba(61,214,140,.10),rgba(61,214,140,.03));border-color:rgba(61,214,140,.32)}
.src-row.off{border-style:dashed}
.src-ic{flex:none;width:30px;height:30px;border-radius:10px;display:grid;place-items:center;font-size:15px;
  background:rgba(148,163,196,.10);border:1px solid rgba(148,163,196,.16)}
.src-row.on .src-ic{background:rgba(61,214,140,.14);border-color:rgba(61,214,140,.3)}
.src-t{flex:1;min-width:0}
.src-t b{display:block;font-size:12.5px;font-weight:800;color:#EAF0FB;line-height:1.4}
.src-t small{display:block;font-size:10.5px;color:#8E9BB6;line-height:1.6;margin-top:1px}
.src-pill{flex:none;font:800 9.5px/1 Outfit,system-ui,sans-serif;letter-spacing:.04em;padding:5px 8px;border-radius:999px;
  background:rgba(148,163,196,.12);color:#9AA7C2;border:1px solid rgba(148,163,196,.2)}
.src-pill.on{background:rgba(61,214,140,.16);color:#8FE8BC;border-color:rgba(61,214,140,.4)}
.src-pill.na{background:rgba(255,107,26,.10);color:#FFB98C;border-color:rgba(255,107,26,.3)}
.src-fresh{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin-top:11px}
.src-f{padding:9px 8px;border-radius:12px;background:rgba(10,14,24,.45);border:1px solid rgba(148,163,196,.14);text-align:center}
.src-f b{display:block;font:800 15px/1.2 Anton,Outfit,system-ui,sans-serif;color:#F4F7FE}
.src-f small{display:block;font-size:9.5px;color:#7E8AAB;margin-top:3px;line-height:1.5}
.src-f.none b{color:#5C6884;font-size:13px}
.src-acts{display:flex;gap:7px;margin-top:11px;flex-wrap:wrap}
.src-btn{flex:1;min-width:110px;border:1px solid rgba(148,163,196,.24);background:rgba(148,163,196,.08);
  border-radius:12px;padding:10px 8px;font:800 11.5px/1 Outfit,system-ui,sans-serif;color:#C3CEE4;cursor:pointer;
  transition:transform .16s,background .16s,border-color .16s}
.src-btn:active{transform:scale(.98)}
.src-btn.acc{background:linear-gradient(135deg,#FF6B1A,#FFB347);border-color:#FF8A2A;color:#160C04}
.src-note{margin:11px 0 0;font-size:10.5px;line-height:1.8;color:#66738F}
@media(prefers-reduced-motion:reduce){.src-btn{transition:none}}
`;

function $(s,r){ return (r||document).querySelector(s); }
function daysAgo(ymd){
  if(!ymd) return null;
  const a=new Date(String(ymd).slice(0,10)+"T12:00:00"), b=new Date(new Date().toISOString().slice(0,10)+"T12:00:00");
  const d=Math.round((b-a)/864e5); return isFinite(d)?d:null;
}
function when(ymd){
  const n=daysAgo(ymd);
  if(n==null) return "—";
  if(n<=0) return "النهارده";
  if(n===1) return "امبارح";
  if(n===2) return "من يومين";
  if(n<11) return "من "+n+" أيام";
  return "من "+n+" يوم";
}
function num(n){ try{ return (+n).toLocaleString("en-US"); }catch(e){ return String(n); } }
function shortDate(iso){
  if(!iso) return null;
  try{ return new Date(iso).toLocaleDateString("ar-EG",{day:"numeric",month:"short"}); }catch(e){ return null; }
}

/* ---------- data ---------- */
async function load(p){
  const since=(()=>{ const d=new Date(); d.setDate(d.getDate()-30); d.setMinutes(d.getMinutes()-d.getTimezoneOffset()); return d.toISOString().slice(0,10); })();
  const out={conn:null,tok:null,hab:[],hd:[]};
  await Promise.all([
    sb.from("health_connections").select("provider,connected_at,last_sync_at").eq("user_id",p.id).maybeSingle()
      .then(r=>{ if(r&&!r.error) out.conn=r.data; },()=>{}),
    sb.from("health_tokens").select("created_at,last_used_at").eq("client_id",p.id).is("revoked_at",null)
      .order("created_at",{ascending:false}).limit(1)
      .then(r=>{ if(r&&!r.error) out.tok=(r.data||[])[0]||null; },()=>{}),
    sb.from("habits").select("log_date,steps,sleep_hours").eq("client_id",p.id).gte("log_date",since)
      .then(r=>{ if(r&&!r.error) out.hab=r.data||[]; },()=>{}),
    sb.from("health_data").select("log_date,steps,resting_hr,source").eq("client_id",p.id).gte("log_date",since)
      .then(r=>{ if(r&&!r.error) out.hd=r.data||[]; },()=>{})
  ]);
  return out;
}

/* latest non-empty value for one field, across both tables */
function latest(rows,key){
  const r=rows.filter(x=>x[key]!=null&&+x[key]>0).sort((a,b)=>a.log_date<b.log_date?1:-1)[0];
  return r? {v:+r[key], d:r.log_date, src:r.source||null} : null;
}

/* ---------- render ---------- */
function row(icon,name,feeds,on,pill,extra){
  return `<div class="src-row ${on?"on":"off"}"><span class="src-ic">${icon}</span>
    <div class="src-t"><b>${name}</b><small>${feeds}${extra?" · "+extra:""}</small></div>
    <span class="src-pill ${on?"on":""}">${pill}</span></div>`;
}

function html(p,d){
  const steps=latest(d.hab.concat(d.hd.map(x=>({log_date:x.log_date,steps:x.steps,source:x.source}))),"steps");
  const sleep=latest(d.hab,"sleep_hours");
  const rhr=latest(d.hd,"resting_hr");
  const conn=d.conn, tok=d.tok;

  const googleState=conn
    ? "آخر مزامنة: "+(shortDate(conn.last_sync_at)||"لسه أول مرة")
    : "مش متصل";
  const tokState=tok
    ? (tok.last_used_at? "آخر استخدام: "+shortDate(tok.last_used_at) : "مفعّل · لسه ما استخدمش")
    : "مش مفعّل";

  const fresh=(o,label,icon)=>{
    if(!o) return `<div class="src-f none"><b>—</b><small>${icon} ${label}<br>لسه مفيش</small></div>`;
    const v=o.v;
    const shown=label==="نوم"? (v.toFixed(1).replace(/\.0$/,"")) : num(Math.round(v));
    return `<div class="src-f"><b>${shown}</b><small>${icon} ${label}<br>${when(o.d)}</small></div>`;
  };

  return `<div class="card" id="srcCard">
    <div class="card-h"><div class="ic acc">🔌</div><h2>مصادرك<small>اللي التطبيق بيقرأ منه فعلاً · وآخر مرة وصله منه حاجة</small></h2></div>
    <div class="src-list">
      ${row("🤖","جوجل (أندرويد أو ساعة)","بيبعت خطواتك ونومك",!!conn,conn?"متصل":"مش متصل",googleState)}
      ${row("🍎","اختصار MOFIT على الآيفون","بيبعت خطواتك ونبض راحتك",!!tok,tok?"مفعّل":"مش مفعّل",tokState)}
      ${row("🧬","HRV","مفيش مصدر بيبعته للتطبيق",false,"مش متاح","عشان كده مش داخل في حساب الاستعداد")}
      ${row("✍️","إدخالك بإيدك","خطوات · نبض راحة · ساعات نوم",true,"شغال دايماً","من كارت الصحة")}
    </div>
    <div class="src-fresh">${fresh(steps,"خطوات","👟")}${fresh(sleep,"نوم","😴")}${fresh(rhr,"نبض راحة","❤️")}</div>
    <div class="src-acts">
      <button class="src-btn acc" id="srcSetup">${conn||tok?"إدارة الربط":"اربط مصدرك"}</button>
      <button class="src-btn" id="srcWhy">ليه HRV مش متاح؟</button>
    </div>
    <p class="src-note">البيانات دي بتتسجل عندك بس، والكوتش مش بيشوف منها غير اللي تفتحه في كارت الصحة. أي مصدر مش متصل معناها إن الأرقام دي مش بتيجي لوحدها — بتتكتب بإيدك.</p>
  </div>`;
}

/* the existing connect / resync / disconnect flow, opened in a sheet */
function openSetup(p,redraw){
  if(typeof window.ghRenderStepsSlot!=="function"){
    if(typeof toast==="function") toast("الإعداد موجود في كارت الصحة تحت");
    return;
  }
  const body=openSheet(`<div class="card-h"><div class="ic acc">🔌</div><h2>ربط مصدرك<small>مرة واحدة، وبعدها الأرقام بتيجي لوحدها</small></h2></div>
    <div id="srcSlot"><p class="hint">بيتحمّل…</p></div>
    <button class="btn block" data-close style="margin-top:10px">إغلاق</button>`);
  body.querySelector("[data-close]").onclick=()=>closeSheet();
  const slot=body.querySelector("#srcSlot");
  try{
    window.ghRenderStepsSlot(slot,p,()=>{ try{ redraw&&redraw(); }catch(e){} });
    setTimeout(()=>{ if(slot&&!slot.innerHTML.trim()) slot.innerHTML='<p class="hint">الإعداد مش متاح دلوقتي — جرّب تحدّث الصفحة.</p>'; },2500);
  }catch(e){
    slot.innerHTML='<p class="hint">الإعداد مش متاح دلوقتي — جرّب تحدّث الصفحة.</p>';
  }
}

function openWhy(){
  const body=openSheet(`<div class="card-h"><div class="ic acc">🧬</div><h2>HRV — ليه مش متاح؟</h2></div>
    <p class="hint" style="font-size:.9rem;line-height:1.9">HRV (تغيّر معدل ضربات القلب) من أدق علامات الاستشفاء، بس التطبيق مش بيوصله دلوقتي من أي مصدر.</p>
    <div class="src-list" style="margin-top:10px">
      <div class="src-row"><span class="src-ic">🤖</span><div class="src-t"><b>جوجل</b><small>إذن القراءة اللي متفعّل بيغطي الخطوات والنوم بس — مش قياسات القلب.</small></div></div>
      <div class="src-row"><span class="src-ic">🍎</span><div class="src-t"><b>اختصار الآيفون</b><small>بيقرا الخطوات ونبض الراحة. HRV موجود في صحة آبل بس الاختصار مش بيبعته.</small></div></div>
    </div>
    <p class="hint" style="margin-top:10px;font-size:.85rem">عشان يشتغل: يا إما يتضاف إذن قراءة جديد من جوجل (وكل عميل يعيد الربط مرة)، يا إما الاختصار يتعدّل يقرا HRV ويتبعته. الاتنين مش متعملين، وعشان كده الدرجة بتتحسب من النوم والنبض والحمل بس.</p>
    <button class="btn block" data-close>تمام</button>`);
  body.querySelector("[data-close]").onclick=()=>closeSheet();
}

function drawSources(p,hostId){
  const host=document.getElementById(hostId||"hSources"); if(!host) return;
  if(!document.querySelector("style[data-src]")) document.head.appendChild(st);
  if(!p||!p.id){ host.innerHTML=""; return; }
  host.innerHTML=`<div class="card"><div class="card-h"><div class="ic acc">🔌</div><h2>مصادرك<small>بيتحمّل…</small></h2></div></div>`;
  load(p).then(d=>{
    if(!host.isConnected) return;
    host.innerHTML=html(p,d);
    const redraw=()=>drawSources(p,hostId);
    const s=$("#srcSetup",host); if(s) s.onclick=()=>openSetup(p,redraw);
    const w=$("#srcWhy",host); if(w) w.onclick=openWhy;
  }).catch(()=>{ host.innerHTML=""; });
}

window.drawSources=drawSources;
})();


/* ---- connection.js ---- */
;/* ======================================================================
   MOFIT CONNECTION (كونيكشن) — one page for everything about the client's
   sources and readiness: the readiness card, the مصادرك panel, and the
   manual entry with the coach-sharing toggles.

   Why it exists: the same three things used to sit on the client Home as
   separate cards (steps, health, Google hero) plus the panel, which is the
   same subject spread over several screens. Mohammed asked for one page
   called كونيكشن and for the rest to come off the Home.

   Nothing is rewritten here: the readiness card is readiness.js, the panel
   is sources.js, and the manual entry / consent / shortcut controls are
   health.js. This file only gives them a page to live on and one way in.

   window.openConnection() opens it; window.closeConnection() closes it.
   ====================================================================== */
(function(){
if(window.__mfConn) return; window.__mfConn=1;

const st=document.createElement("style"); st.setAttribute("data-conn","1"); st.textContent=`
.conn-entry{display:flex;align-items:center;gap:11px;width:100%;text-align:start;cursor:pointer;
  border-radius:18px;padding:13px 14px;margin-bottom:14px;
  border:1px solid rgba(148,163,196,.22);
  background:linear-gradient(135deg,rgba(255,107,26,.10),rgba(148,163,196,.05));
  color:inherit;font:inherit;transition:transform .18s cubic-bezier(.2,.9,.2,1),border-color .18s}
.conn-entry:active{transform:scale(.99)}
.conn-entry .ce-ic{flex:none;width:38px;height:38px;border-radius:12px;display:grid;place-items:center;font-size:1.05rem;
  background:linear-gradient(145deg,rgba(255,107,26,.28),rgba(255,179,71,.10));color:#FFB35C;
  box-shadow:inset 0 0 0 1px rgba(255,160,80,.35)}
.conn-entry .ce-t{flex:1;min-width:0}
.conn-entry .ce-t b{display:block;font:800 14.5px/1.3 Outfit,system-ui,sans-serif;color:#F4F7FE}
.conn-entry .ce-t small{display:block;font-size:11px;color:#9AA7C2;margin-top:2px;line-height:1.6}
.conn-entry .ce-chev{flex:none;color:#7E8AAB;font-size:1.1rem;font-weight:800}
#connPage{position:fixed;inset:0;z-index:70;display:flex;flex-direction:column;
  background:var(--bg,#070b14);color:var(--ink,#F4F7FE);animation:connIn .28s cubic-bezier(.22,1,.36,1) both}
@keyframes connIn{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
#connPage .cp-top{flex:none;display:flex;align-items:center;gap:10px;padding:14px 16px 10px;
  position:sticky;top:0;background:linear-gradient(180deg,var(--bg,#070b14) 70%,transparent);z-index:2}
#connPage .cp-back{flex:none;width:38px;height:38px;border-radius:12px;border:1px solid rgba(148,163,196,.25);
  background:rgba(148,163,196,.08);color:inherit;font-size:1.15rem;cursor:pointer;display:grid;place-items:center}
#connPage .cp-t{flex:1;min-width:0}
#connPage .cp-t b{display:block;font:800 17px/1.3 Outfit,system-ui,sans-serif}
#connPage .cp-t small{display:block;font-size:11px;color:#9AA7C2;margin-top:1px}
#connPage .cp-body{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:2px 14px 90px}
#connPage .cp-sec{margin:16px 2px 8px;font:800 11px/1 Outfit,system-ui,sans-serif;letter-spacing:.14em;
  text-transform:uppercase;color:#7E8AAB}
@media(prefers-reduced-motion:reduce){#connPage{animation:none}.conn-entry{transition:none}}
`;

function style(){ if(!document.querySelector("style[data-conn]")) document.head.appendChild(st); }
function host(id){ return document.getElementById(id); }

function pageHTML(){
  return `<div class="cp-top">
      <button class="cp-back" id="cpBack" aria-label="إغلاق">×</button>
      <div class="cp-t"><b>كونيكشن</b><small>مصادرك · جاهزيتك · اللي بيوصلك من ساعتك</small></div>
    </div>
    <div class="cp-body">
      <div class="cp-sec">جاهزيتك النهارده</div>
      <div id="cReady"></div>
      <div class="cp-sec">مصادرك</div>
      <div id="cSources"></div>
      <div class="cp-sec">إدخال بإيدك وإعدادات المشاركة</div>
      <div id="cHealth"></div>
    </div>`;
}

function render(p){
  const rdy=host("cReady");
  if(rdy && typeof window.readinessCardHTML==="function"){
    rdy.innerHTML=window.readinessCardHTML(p);
    if(window.wireReadiness) window.wireReadiness(rdy,p);
  }
  if(typeof window.drawSources==="function") window.drawSources(p,"cSources");
  if(typeof window.drawHealth==="function") window.drawHealth(p,"cHealth");
}

function openConnection(){
  const p=(typeof S!=="undefined"&&S&&S.client)||null;
  if(!p) return;
  style();
  let pg=host("connPage");
  if(pg) return;
  pg=document.createElement("div");
  pg.id="connPage";
  pg.setAttribute("role","dialog");
  pg.setAttribute("aria-label","كونيكشن");
  pg.innerHTML=pageHTML();
  document.body.appendChild(pg);
  document.body.style.overflow="hidden";
  host("cpBack").onclick=closeConnection;
  render(p);
  pg.scrollTop=0;
  const b=pg.querySelector(".cp-body"); if(b) b.scrollTop=0;
}

function closeConnection(){
  const pg=host("connPage");
  if(pg) pg.remove();
  document.body.style.overflow="";
}

/* the entry row on the Home needs the styles too, not only the page */
style();

window.openConnection=openConnection;
window.closeConnection=closeConnection;
window.mfConnectionStyle=style;
})();


/* ---- bodyblueprint.js ---- */
;/* ======================================================================
   MOFIT BODY BLUEPRINT (bb-*) - Neon Night schematic of the client's body
   drawn ONLY from real logged measurements (body_logs). Front wireframe
   on dark navy with glowing dimension callouts: chest / waist / hips /
   arm / thigh, each with change since the baseline log. Weight and body
   fat shown when logged. No invented numbers: with no measurements the
   card says so and hides. Read-only (one body_logs select, like twin.js
   reads set_logs). Self-mounts on the client Home after the Ask the
   Study card; views.js untouched.
   ====================================================================== */
(function(){
if(window.__mofitBodyBlueprint) return; window.__mofitBodyBlueprint=1;

const st=document.createElement("style"); st.setAttribute("data-bb","1"); st.textContent=`
.bb-card{border-radius:22px;padding:18px 16px;margin-bottom:14px;position:relative;overflow:hidden;
  background:radial-gradient(120% 60% at 50% 0,#0a1420 0,#070c16 55%,#05070d 100%);
  border:1px solid rgba(96,200,255,.25);
  box-shadow:0 18px 44px -22px rgba(0,0,0,.85),inset 0 0 0 1px rgba(96,200,255,.05)}
.bb-card:before{content:"";position:absolute;inset:0;pointer-events:none;opacity:.5;
  background-image:linear-gradient(rgba(96,200,255,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(96,200,255,.06) 1px,transparent 1px);
  background-size:22px 22px}
.bb-eye{display:inline-block;direction:ltr;font:800 9.5px/1 Outfit,system-ui,sans-serif;letter-spacing:.22em;color:rgba(125,211,252,.75);margin-bottom:5px}
.bb-h{display:flex;align-items:center;gap:10px;margin-bottom:10px;position:relative}
.bb-h .ic{flex:none;width:40px;height:40px;border-radius:13px;display:grid;place-items:center;font-size:1.1rem;
  background:linear-gradient(145deg,rgba(56,189,248,.25),rgba(125,211,252,.08));color:#7DD3FC;
  box-shadow:inset 0 0 0 1px rgba(96,200,255,.35),0 0 18px -4px rgba(56,189,248,.45)}
.bb-h h2{margin:0;font:700 15.5px/1.3 Outfit,system-ui,sans-serif;color:#F4F7FE}
.bb-h small{display:block;font-weight:500;font-size:11px;color:#9AA7C2;margin-top:2px}
.bb-grid{display:grid;grid-template-columns:150px 1fr;gap:10px;align-items:center;position:relative}
.bb-fig{width:150px;margin-inline:auto;display:block}
.bb-dims{display:flex;flex-direction:column;gap:6px}
.bb-dim{display:flex;align-items:baseline;justify-content:space-between;gap:8px;background:rgba(56,189,248,.06);
  border:1px solid rgba(96,200,255,.18);border-radius:11px;padding:7px 11px}
.bb-dim .l{font:600 11.5px/1 Outfit,system-ui,sans-serif;color:#AEB9D4}
.bb-dim .v{font:800 13px/1 Outfit,system-ui,sans-serif;color:#EAF6FF;direction:ltr}
.bb-dim .v small{font-weight:500;font-size:9.5px;color:#7DD3FC}
.bb-delta{font:700 10px/1 Outfit,system-ui,sans-serif;padding:3px 7px;border-radius:999px;direction:ltr;flex:none}
.bb-delta.down{background:rgba(6,78,59,.4);color:#6EE7B7;border:1px solid rgba(52,211,153,.35)}
.bb-delta.up{background:rgba(69,26,3,.5);color:#FDBA74;border:1px solid rgba(255,140,40,.35)}
.bb-meta{display:flex;gap:14px;justify-content:center;margin-top:11px;position:relative}
.bb-meta .m{text-align:center}
.bb-meta .m b{font:800 17px/1 Outfit,system-ui,sans-serif;color:#EAF6FF;direction:ltr;display:block}
.bb-meta .m small{font-size:10px;color:#9AA7C2}
.bb-note{margin:11px 0 0;font-size:10.5px;line-height:1.75;color:#66738F;position:relative}
.bb-wire{fill:none;stroke:#38BDF8;stroke-width:1.6;stroke-linejoin:round;filter:drop-shadow(0 0 5px rgba(56,189,248,.55))}
.bb-dimline{stroke:rgba(125,211,252,.5);stroke-width:.7;stroke-dasharray:3 3}
.bb-dimtxt{fill:#7DD3FC;font:600 8px Outfit,system-ui,sans-serif}
.bb-hot{fill:rgba(255,140,40,.35);stroke:#FF8A2A;stroke-width:1}
`;
if(!document.querySelector("style[data-bb]")) document.head.appendChild(st);

const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const fmt=(n,d)=>{ const x=+n; if(!isFinite(x)) return "-"; return x.toFixed(d==null?1:d).replace(/\.0$/,""); };
const REF={neck:38,chest:100,waist:85,hips:98,arm:33,thigh:55};
const clampS=v=>Math.min(1.3,Math.max(.78,v));

function figureSVG(cur,vol){
  const g=k=>clampS((+cur[k]||REF[k])/REF[k]);
  const nC=g("chest"),nW=g("waist"),nH=g("hips"),nA=g("arm"),nT=g("thigh");
  const cx=75;
  const chestW=36*nC,waistW=27*nW,hipW=36*nH,armW=6.5*nA,thighW=8.5*nT;
  const hot=m=>vol&&vol[m]?"hot":"";
  return `<svg viewBox="0 0 150 230" class="bb-fig" role="img" aria-label="مخطط جسمك من قياساتك">
    <circle class="bb-wire" cx="${cx}" cy="18" r="11"/>
    <path class="bb-wire" d="M ${cx-7} 30 L ${cx+7} 30 L ${cx+9} 40 L ${cx-9} 40 Z"/>
    <path class="bb-wire ${hot("صدر")}" d="M ${cx-chestW} 46 Q ${cx} 40 ${cx+chestW} 46 L ${cx+waistW} 84 Q ${cx+waistW+2} 94 ${cx+hipW} 102 L ${cx+hipW} 110 L ${cx-hipW} 110 L ${cx-hipW} 102 Q ${cx-waistW-2} 94 ${cx-waistW} 84 Z"/>
    <path class="bb-wire ${hot("باي")}" d="M ${cx-chestW-3} 48 q ${-armW} 4 ${-armW-2} 18 l 1 30 q 0 6 ${armW*.8} 6 q ${armW*.7} 0 ${armW*.7-1.5} -7 l -1.5-29 q .6-14 ${armW+4} -18 Z"/>
    <path class="bb-wire ${hot("تراي")}" d="M ${cx+chestW+3} 48 q ${armW} 4 ${armW+2} 18 l -1 30 q 0 6 ${-armW*.8} 6 q ${-armW*.7} 0 ${-armW*.7+1.5} -7 l 1.5-29 q -.6-14 ${-armW-4} -18 Z"/>
    <path class="bb-wire ${hot("أمامية")}" d="M ${cx-hipW+3} 110 L ${cx-5} 110 L ${cx-6} 176 q 0 6 ${-thighW*.8} 6 q ${-thighW*.75} 0 ${-thighW*.75} -7 L ${cx-thighW-4} 116 Z"/>
    <path class="bb-wire" d="M ${cx+hipW-3} 110 L ${cx+5} 110 L ${cx+6} 176 q 0 6 ${thighW*.8} 6 q ${thighW*.75} 0 ${thighW*.75} -7 L ${cx+thighW+4} 116 Z"/>
    <path class="bb-wire" d="M ${cx-thighW-1} 190 l -2 30 h 8 l 1-30 Z"/>
    <path class="bb-wire" d="M ${cx+thighW+1} 190 l 2 30 h -8 l -1-30 Z"/>
    <line class="bb-dimline" x1="${cx-chestW-14}" y1="46" x2="${cx-chestW-4}" y2="46"/><text class="bb-dimtxt" x="${cx-chestW-16}" y="49" text-anchor="end">صدر</text>
    <line class="bb-dimline" x1="${cx+waistW+4}" y1="84" x2="${cx+waistW+16}" y2="84"/><text class="bb-dimtxt" x="${cx+waistW+18}" y="87">وسط</text>
    <line class="bb-dimline" x1="${cx-hipW-14}" y1="106" x2="${cx-hipW-4}" y2="106"/><text class="bb-dimtxt" x="${cx-hipW-16}" y="109" text-anchor="end">أرداف</text>
    <line class="bb-dimline" x1="${cx+thighW+8}" y1="150" x2="${cx+thighW+20}" y2="150"/><text class="bb-dimtxt" x="${cx+thighW+22}" y="153">فخذ</text>
  </svg>`;
}

function dimRow(label,val,unit,delta){
  if(!val) return "";
  let d="";
  if(delta){ const down=delta<0;
    d=`<span class="bb-delta ${down?"down":"up"}">${delta>0?"+":"-"}${fmt(Math.abs(delta))}</span>`; }
  return `<div class="bb-dim"><span class="l">${esc(label)}</span><span class="v">${fmt(val)} <small>${unit}</small></span>${d}</div>`;
}

async function loadLogs(){
  if(typeof sb==="undefined"||typeof S==="undefined"||!S||!S.client) return [];
  try{
    const {data}=await sb.from("body_logs").select("*").eq("client_id",S.client.id).order("week",{ascending:true});
    return data||[];
  }catch(e){ return []; }
}

function render(host,rows){
  const logs=rows.filter(r=>r&&(r.weight||r.chest||r.waist||r.arm||r.thigh||r.hips));
  if(!logs.length){ host.style.display="none"; return; }
  host.style.display="";
  const base=logs.find(r=>r.week===0)||logs[0];
  const cur=logs[logs.length-1];
  const dd=k=>(base&&cur&&base[k]&&cur[k]&&base!==cur)?(+cur[k]-+base[k]):0;
  host.innerHTML=`<div class="bb-card">
    <div class="bb-h"><div class="ic">📐</div><div><span class="bb-eye">BODY BLUEPRINT</span><h2>مخطط جسمك<small>بيترسم من قياساتك المسجلة بس${cur.log_date?" · آخر قياس "+"<bdi dir=\"ltr\">"+esc(cur.log_date)+"</bdi>":""}</small></h2></div></div>
    <div class="bb-grid">
      ${figureSVG(cur)}
      <div class="bb-dims">
        ${dimRow("الصدر",cur.chest,"سم",dd("chest"))}
        ${dimRow("الوسط",cur.waist,"سم",dd("waist"))}
        ${dimRow("الأرداف",cur.hips,"سم",dd("hips"))}
        ${dimRow("الذراع",cur.arm,"سم",dd("arm"))}
        ${dimRow("الفخذ",cur.thigh,"سم",dd("thigh"))}
      </div>
    </div>
    ${(cur.weight||cur.bodyfat)?`<div class="bb-meta">
      ${cur.weight?`<div class="m"><b>${fmt(cur.weight)}</b><small>كجم وزن</small></div>`:""}
      ${cur.bodyfat?`<div class="m"><b>${fmt(cur.bodyfat)}%</b><small>دهون</small></div>`:""}
    </div>`:""}
    <p class="bb-note">الشكل رسم توضيحي بمقياس من قياساتك الحقيقية، مش صورة لجسمك. سجّل قياساتك كل أسبوع والمخطط هيتحدّث معاها.</p>
  </div>`;
}

let booted=false;
async function mount(){
  if(typeof S==="undefined"||!S||S.me?.role!=="client") return;
  const anchor=document.getElementById("hAskStudy")||document.getElementById("hMuscleMap")||document.getElementById("hReady");
  if(!anchor||!anchor.isConnected) return;
  let host=document.getElementById("hBlueprint");
  if(!host){ host=document.createElement("div"); host.id="hBlueprint"; anchor.insertAdjacentElement("afterend",host); }
  if(host.dataset.loaded) return;
  host.dataset.loaded="1";
  const rows=await loadLogs();
  render(host,rows);
}
let mo=null;
function arm(){
  const rdy=document.getElementById("hReady");
  if(!rdy) return;
  mount();
  if(mo) mo.disconnect();
  mo=new MutationObserver(()=>{ const h=document.getElementById("hBlueprint"); if(h&&!h.dataset.loaded) mount(); else if(!h) mount(); });
  mo.observe(rdy,{childList:true});
}
window.bodyBlueprintMount=arm;
if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",arm); else arm();
let tries=0; const iv=setInterval(()=>{ if(document.getElementById("hReady")||++tries>40){ arm(); if(document.getElementById("hReady")) clearInterval(iv); } },1000);
})();


/* ---- fx-avatars.js ---- */
;/* MOFIT client avatars: two-letter Latin initials in a filled disc, wrapped by a thin arc that
   counts the subscription down - orange for the weeks still left, a dim track for the weeks used,
   and the number of weeks left on a small tag at the disc's corner. One treatment everywhere a
   client name appears up top (coach list, clients screen, inbox, chat, subscriptions, client home).
   Each client keeps the same colour every time - it comes from the person's own id, never from
   their position in a list - and every fill clears AA against white text (4.60:1 at worst). Latin
   capitals only: Arabic names are transliterated letter by letter, so "محمد علي" reads MA.
   A client with no plan on file shows the empty track and no number: the badge never invents a
   countdown. Display only, nothing is written. */
(function(){
  if(window.__fxAv||typeof window.initials!=="function") return; window.__fxAv=1;

  /* the site palette, taken dark enough that white initials clear AA on every one */
  const PAL=["#C25100","#6B58FF","#028377","#E60350","#046DF9","#913CB5","#098738","#B3261E"];

  /* Arabic letter -> Latin, for the first letter of a name word */
  const AR={"ا":"A","أ":"A","إ":"A","آ":"A","ٱ":"A","ب":"B","ت":"T","ث":"T","ج":"J","ح":"H","خ":"K",
    "د":"D","ذ":"D","ر":"R","ز":"Z","س":"S","ش":"S","ص":"S","ض":"D","ط":"T","ظ":"Z","ع":"A","غ":"G",
    "ف":"F","ق":"Q","ك":"K","ل":"L","م":"M","ن":"N","ه":"H","و":"W","ي":"Y","ى":"Y","ة":"H","ئ":"E",
    "ؤ":"O","ء":""};
  const DIAC=/[\u064B-\u0652\u0670\u0640]/g;

  function letter(w){                       /* first letter of a word, in Latin capitals */
    for(const ch of Array.from((w||"").replace(DIAC,""))){
      if(/[A-Za-z]/.test(ch)) return ch.toUpperCase();
      if(AR[ch]) return AR[ch];
    }
    return "";
  }
  function firstTwo(w){                     /* a single word -> its first two letters */
    let out="";
    for(const ch of Array.from((w||"").replace(DIAC,""))){
      if(/[A-Za-z]/.test(ch)) out+=ch.toUpperCase();
      else if(AR[ch]) out+=AR[ch];
      if(out.length>=2) break;
    }
    return out;
  }
  /* role labels are not names: a chat with the coach shows the coach, not "AL" */
  const LABEL={"الكوتش":"K","كوتش":"K","العميل":"C","عميل":"C","coach":"K","client":"C"};

  function makeInitials(p){
    const name=((p&&p.full_name)||"").trim();
    if(LABEL[name]) return LABEL[name];
    const mail=((p&&p.email)||"").trim();
    const words=(name||mail.split("@")[0]||"?").split(/[\s._\-]+/).filter(Boolean);
    let txt=words.length>=2 ? letter(words[0])+letter(words[1]) : firstTwo(words[0]);
    if(txt.length<2){                       /* last resort: the mailbox */
      const local=(mail.split("@")[0]||"").replace(/[^A-Za-z]/g,"").toUpperCase();
      txt=(txt+local+"?").slice(0,2);
    }
    return txt.slice(0,2);
  }

  /* ---- the plan, read off the client record; a lookup by id covers the partial objects
         (chat header, chat rows) that carry only a name and an id ---- */
  function planOf(p){
    let c=p||{};
    try{
      const list=(typeof S!=="undefined"&&S&&S.coachClients)||[];
      const hit=p&&p.id?list.find(x=>x&&x.id===p.id):null;
      if(hit) c=Object.assign({},p,hit);
    }catch(e){}
    let tot=0,cur=0;
    try{ if(typeof planWeeks==="function") tot=planWeeks(c)||0; }catch(e){}
    try{ if(typeof currentWeek==="function") cur=currentWeek(c)||0; }catch(e){}
    if(!tot && c.sub_start && c.sub_end){
      const a=new Date(c.sub_start), b=new Date(c.sub_end);
      if(!isNaN(a)&&!isNaN(b)){
        tot=Math.max(1,Math.round((b-a)/6048e5));
        cur=Math.min(tot,Math.max(0,Math.round((Date.now()-a)/6048e5)));
      }
    }
    if(!tot||!isFinite(tot)) return null;               /* no plan on file: empty track, no number */
    const left=Math.max(0,tot-cur);
    return {tot:tot,left:left,pct:Math.round(left/tot*1000)/10};
  }

  const CSS=`@property --fxp{syntax:"<percentage>";inherits:false;initial-value:0%}
.av{position:relative;background:transparent!important;background-image:none!important;box-shadow:none!important;border:0;border-radius:50%!important}
.av>.avr{position:absolute;inset:0;border-radius:50%;--fxp:var(--p,0%);
background:conic-gradient(from -90deg,#FF7A1A 0 var(--fxp),rgba(244,241,234,.17) var(--fxp) 100%);
-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 2px),#000 calc(100% - 2px));
mask:radial-gradient(farthest-side,transparent calc(100% - 2px),#000 calc(100% - 2px));
animation:fxArc 1s cubic-bezier(.3,.9,.2,1) both}
.av>.avi{position:absolute;inset:3px;border-radius:50%;display:grid;place-items:center;color:#fff;font-weight:800;letter-spacing:.02em;line-height:1;font-style:normal;background:var(--a1,#C25100);box-shadow:inset 0 1px 0 rgba(255,255,255,.14);overflow:hidden}
.av>.avi.two{font-size:.96em}
.av>.avi:not(.two){font-size:1.04em}
.av>.avn{position:absolute;right:-4px;bottom:-3px;min-width:15px;height:15px;padding:0 3px;border-radius:8px;background:#0A0D13;border:1px solid rgba(255,122,26,.55);color:#FF7A1A;font:800 9px/1 system-ui,sans-serif;font-variant-numeric:tabular-nums;display:grid;place-items:center;letter-spacing:.02em}
@keyframes fxArc{from{--fxp:0%}}
@keyframes fxAvIn{from{scale:.6;opacity:0}to{scale:1;opacity:1}}
.av>.avi{animation:fxAvIn .55s var(--spring,cubic-bezier(.34,1.56,.64,1)) both}
@media(prefers-reduced-motion:reduce){.av>.avi,.av>.avr{animation:none}}`;
  const st=document.createElement("style"); st.textContent=CSS; document.head.appendChild(st);

  function hash(s){ let h=2166136261; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); } return h>>>0; }

  window.initials=function(p){
    const txt=makeInitials(p);
    const col=PAL[hash(String((p&&(p.id||p.email))||txt))%PAL.length];
    const safe=typeof window.esc==="function"?window.esc(txt):txt.replace(/[&<>"']/g,"");
    const pl=planOf(p);
    const pct=pl?pl.pct:0;
    const tag=pl?`<i class="avn" title="باقي ${pl.left} أسبوع من الاشتراك">${pl.left}</i>`:"";
    return `<i class="avr" style="--p:${pct}%"></i><i class="avi${txt.length>1?" two":""}" style="--a1:${col}">${safe}</i>${tag}`;
  };
})();


/* ---- barcode.js ---- */
;/* ======================================================================
   Mofit — barcode food scanner (bc-*): scan a barcode, look it up in the
   coach foods table first (barcode is kept in foods.notes as "باركود <digits>"),
   then online in Open Food Facts and USDA FoodData Central, save the result
   (kcal, macros, minerals, per-row source) and log it. ZXing vendored in ./vendor.
   Only the barcode number leaves the device.

   Open Food Facts data is under ODbL 1.0 — attribution is shown on every
   scanned product card with links (required by the license).
   ======================================================================
   Fallbacks: no camera / permission denied / offline → manual barcode
   entry stays available inside the scanner sheet.
   ====================================================================== */
(function(){
  if(window.__mofitBarcode) return; window.__mofitBarcode=1;
  const SELF=(document.currentScript&&document.currentScript.src)||(document.querySelector('script[src*="barcode.js"]')||{}).src||"barcode.js";
  const V=SELF.replace(/barcode\.js(\?.*)?$/,"")+"vendor/";

  const CSS=`
  .bc-row{margin-top:10px}
  .bc-scanbtn{width:100%;display:flex;align-items:center;justify-content:center;gap:9px;padding:13px;border-radius:16px;border:1.5px dashed var(--acc-line,#FED7AA);background:var(--acc-soft,#FFF7ED);color:var(--acc,#F97316);font-weight:800;font-size:.95rem;cursor:pointer;transition:transform .15s,box-shadow .2s}
  .bc-scanbtn:active{transform:scale(.97)}
  .bc-scanbtn svg{width:22px;height:22px}
  /* scanner overlay */
  .bc-ov{position:fixed;inset:0;z-index:9999;background:#0B1220;display:flex;flex-direction:column;color:#fff}
  .bc-hd{display:flex;align-items:center;justify-content:space-between;padding:calc(12px + env(safe-area-inset-top)) 16px 10px}
  .bc-hd b{font-size:1.05rem}
  .bc-x{width:38px;height:38px;border-radius:12px;background:rgba(255,255,255,.1);border:none;color:#fff;font-size:1.1rem;cursor:pointer}
  .bc-stage{position:relative;flex:1;overflow:hidden;margin:0 16px;border-radius:22px;background:#000;max-height:56vh}
  .bc-stage video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
  .bc-frame{position:absolute;inset:0;display:grid;place-items:center;pointer-events:none}
  .bc-corner{position:relative;width:min(70%,300px);aspect-ratio:1.5}
  .bc-corner i{position:absolute;width:34px;height:34px;border:4px solid #F97316;filter:drop-shadow(0 0 8px rgba(249,115,22,.8))}
  .bc-corner i:nth-child(1){top:0;right:0;border-left:none;border-bottom:none;border-radius:0 14px 0 0}
  .bc-corner i:nth-child(2){top:0;left:0;border-right:none;border-bottom:none;border-radius:14px 0 0 0}
  .bc-corner i:nth-child(3){bottom:0;right:0;border-left:none;border-top:none;border-radius:0 0 14px 0}
  .bc-corner i:nth-child(4){bottom:0;left:0;border-right:none;border-top:none;border-radius:0 0 0 14px}
  .bc-laser{position:absolute;right:6%;left:6%;height:3px;border-radius:3px;background:linear-gradient(90deg,transparent,#FF6B1A 20%,#FFB25E 50%,#FF6B1A 80%,transparent);box-shadow:0 0 14px rgba(249,115,22,.9);animation:bcLaser 2.2s ease-in-out infinite}
  @keyframes bcLaser{0%,100%{top:14%}50%{top:82%}}
  .bc-status{margin:14px 16px 0;text-align:center;font-size:.88rem;color:#CBD5E1;min-height:1.4em}
  .bc-status b{color:#FFA24D}
  .bc-manual{margin:12px 16px 0;display:none;gap:8px}
  .bc-manual.open{display:flex}
  .bc-manual input{flex:1;background:rgba(255,255,255,.08);border:1.5px solid rgba(255,255,255,.16);border-radius:14px;padding:12px 14px;color:#fff;font-size:1rem;direction:ltr;text-align:center;letter-spacing:2px}
  .bc-manual input::placeholder{color:#8591A8;letter-spacing:0}
  .bc-manual button{border:none;border-radius:14px;padding:0 18px;background:linear-gradient(135deg,#FF5A0A,#FFA24D);color:#fff;font-weight:800;cursor:pointer}
  .bc-actions{display:flex;gap:8px;margin:14px 16px 0}
  .bc-tgl{flex:1;padding:11px;border-radius:14px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);color:#E6EBF5;font-weight:700;font-size:.85rem;cursor:pointer;text-align:center}
  .bc-tgl.on{background:rgba(249,115,22,.2);border-color:#F97316;color:#FFA24D}
  .bc-note{margin:auto 16px calc(16px + env(safe-area-inset-bottom));text-align:center;font-size:.68rem;color:#8591A8;line-height:1.7}
  .bc-note a{color:#FFA24D;text-decoration:none}
  .bc-spin{display:inline-block;width:15px;height:15px;border:2.5px solid rgba(255,255,255,.25);border-top-color:#F97316;border-radius:50%;animation:bcSp .8s linear infinite;vertical-align:-3px}
  @keyframes bcSp{to{transform:rotate(360deg)}}
  @media(prefers-reduced-motion:reduce){.bc-laser{animation:none;top:48%}.bc-spin{animation:none}}
  /* result card */
  .bc-offbadge{display:inline-flex;align-items:center;gap:6px;margin-top:6px;padding:4px 10px;border-radius:99px;background:rgba(249,115,22,.12);color:var(--acc,#F97316);font-size:.72rem;font-weight:800}
  .bc-attr{margin-top:10px;font-size:.68rem;color:var(--slate,#64748B);line-height:1.8;text-align:center}
  .bc-attr a{color:var(--acc,#F97316);font-weight:700;text-decoration:none}
  `;
  const st=document.createElement("style"); st.textContent=CSS; document.head.appendChild(st);

  function loadScript(src){ return new Promise((res,rej)=>{ const s=document.createElement("script"); s.src=src; s.onload=res; s.onerror=rej; document.head.appendChild(s); }); }
  let zxingP=null;
  function zxing(){ if(window.ZXing) return Promise.resolve(window.ZXing); if(!zxingP) zxingP=loadScript(V+"zxing.min.js").then(()=>window.ZXing); return zxingP; }

  const SCAN_SVG=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 8v8M11 8v8M15 8v8M18 8v8" stroke-width="1.8"/></svg>`;
  const OFF_ATTR=`القيم الغذائية من <a href="https://world.openfoodfacts.org" target="_blank" rel="noopener">Open Food Facts</a> — بيانات مفتوحة تحت رخصة <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener">ODbL</a>`;

  /* ---------- local cache of scanned products (barcode -> foods row) ---------- */
  function cacheGet(c){ try{ const m=JSON.parse(localStorage.getItem("offCacheV1")||"{}"); return m[c]||null; }catch(_){ return null; } }
  function cacheSet(c,row){ try{ const m=JSON.parse(localStorage.getItem("offCacheV1")||"{}"); const ks=Object.keys(m); if(ks.length>80) delete m[ks[0]]; m[c]=row; localStorage.setItem("offCacheV1",JSON.stringify(m)); }catch(_){ } }

  /* ---------- Open Food Facts lookup ---------- */
  async function offLookup(code){
    const url="https://world.openfoodfacts.org/api/v2/product/"+encodeURIComponent(code)+".json?fields=code,product_name,product_name_ar,product_name_en,brands,quantity,serving_size,serving_quantity,nutriments";
    const ctl=new AbortController(); const to=setTimeout(()=>ctl.abort(),9000);
    let j; try{ const r=await fetch(url,{signal:ctl.signal,headers:{accept:"application/json"}}); j=await r.json(); }
    finally{ clearTimeout(to); }
    if(!j||j.status!==1||!j.product) return null;
    const p=j.product, n=p.nutriments||{};
    const kcal=n["energy-kcal_100g"]!=null?+n["energy-kcal_100g"]:(n.energy_100g!=null?+(+n.energy_100g/4.184).toFixed(0):null);
    if(kcal==null) return null;
    const name=(p.product_name_ar||p.product_name||p.product_name_en||"").trim();
    if(!name) return null;
    const r2=v=>v==null?null:Math.round(+v*10)/10;
    return {
      code:String(code), name, brand:(p.brands||"").split(",")[0].trim(),
      packQty:(p.quantity||"").trim(), serving:(p.serving_size||"").trim(), servingQty:num(p.serving_quantity),
      kcal:r2(kcal), protein:r2(n.proteins_100g), carbs:r2(n.carbohydrates_100g), fat:r2(n.fat_100g),
      fiber_g:r2(n.fiber_100g), sodium_mg:gToMg(n.sodium_100g),
      potassium_mg:gToMg(n.potassium_100g), calcium_mg:gToMg(n.calcium_100g), magnesium_mg:gToMg(n.magnesium_100g),
      iron_mg:gToMg(n.iron_100g,2), zinc_mg:gToMg(n.zinc_100g,2),
      src:"Open Food Facts", srcKey:"Open Food Facts "+code, srcUrl:"https://world.openfoodfacts.org/product/"+encodeURIComponent(code)
    };
  }


  /* ---------- helpers: units, barcode variants ---------- */
  function gToMg(v,d){ if(v==null||v==="") return null; const x=+v; if(!isFinite(x)||x<0) return null; return +(x*1000).toFixed(d==null?0:d); }
  function codeVariants(c){
    c=String(c); const out=new Set([c]); const nz=c.replace(/^0+/,"");
    if(nz.length>=8){ out.add(nz); [12,13].forEach(n=>{ if(nz.length<=n) out.add(nz.padStart(n,"0")); }); }
    return [...out];
  }
  const MINCOLS=["fiber_g","sodium_mg","potassium_mg","calcium_mg","magnesium_mg","iron_mg","zinc_mg"];

  /* ---------- 1) the user's own foods table first (barcode lives in notes as "باركود <digits>") ---------- */
  async function dbLookup(code){
    const vs=codeVariants(code);
    try{ /* indexed foods.barcode column first; falls through to the old notes search on a miss or if the column is missing */
      const { data:bc, error:be } = await sb.from("foods").select("*").in("barcode",vs).limit(1);
      if(!be&&bc&&bc.length) return bc[0];
    }catch(_){ }
    try{
      const { data } = await sb.from("foods").select("*").or(vs.map(v=>"notes.ilike.%"+v+"%").join(",")).limit(10);
      if(!data) return null;
      const hit=data.find(r=>{ const m=String(r.notes||"").match(/\d{8,14}/g)||[]; return m.some(x=>vs.includes(x)); });
      return hit||null;
    }catch(_){ return null; }
  }
  function rowToProd(r,code){
    return { code:String(code), name:r.name, brand:r.brand||"", packQty:"", serving:"", servingQty:null,
      kcal:r.kcal, protein:r.protein, carbs:r.carbs, fat:r.fat, fiber_g:r.fiber_g, sodium_mg:r.sodium_mg,
      potassium_mg:r.potassium_mg, calcium_mg:r.calcium_mg, magnesium_mg:r.magnesium_mg, iron_mg:r.iron_mg, zinc_mg:r.zinc_mg,
      fromDb:true, row:r, src:r.source||"قاعدة بياناتك", srcKey:r.mineral_source||null };
  }

  /* ---------- 2) USDA FoodData Central (branded products, searched by GTIN) ---------- */
  const USDA_KEY="DEMO_KEY";
  async function usdaLookup(code){
    for(const v of codeVariants(code).slice(0,3)){
      const ctl=new AbortController(); const to=setTimeout(()=>ctl.abort(),9000);
      try{
        const r=await fetch("https://api.nal.usda.gov/fdc/v1/foods/search?api_key="+USDA_KEY+"&dataType=Branded&pageSize=5&query="+encodeURIComponent(v),{signal:ctl.signal});
        if(!r.ok) continue; const j=await r.json();
        const f=(j.foods||[]).find(x=>String(x.gtinUpc||"").replace(/^0+/,"")===v.replace(/^0+/,""));
        if(!f) continue;
        const N={}; (f.foodNutrients||[]).forEach(n=>{ N[n.nutrientNumber]=n.value; });
        const kcal=N["208"]; if(kcal==null) continue;
        const r2=x=>x==null?null:Math.round(+x*10)/10;
        return { code:String(code), name:(f.description||"").trim(), brand:(f.brandOwner||f.brandName||"").trim(), packQty:f.packageWeight||"", serving:"", servingQty:(f.servingSizeUnit||"").toLowerCase()==="g"?num(f.servingSize):null,
          kcal:r2(kcal), protein:r2(N["203"]), carbs:r2(N["205"]), fat:r2(N["204"]), fiber_g:r2(N["291"]), sodium_mg:r2(N["307"]),
          potassium_mg:r2(N["306"]), calcium_mg:r2(N["301"]), magnesium_mg:r2(N["304"]), iron_mg:r2(N["303"]), zinc_mg:r2(N["309"]),
          src:"USDA FoodData Central", srcKey:"USDA FoodData Central "+f.fdcId, srcUrl:"https://fdc.nal.usda.gov/fdc-app.html#/food-details/"+f.fdcId+"/nutrients" };
      }catch(_){ } finally{ clearTimeout(to); }
    }
    return null;
  }
  /* try every source in order; the first with calories wins, missing minerals are topped up from the next one */
  async function findProduct(code){
    const row=await dbLookup(code);
    if(row){ const p=rowToProd(row,code);
      if(!MINCOLS.some(k=>p[k]!=null)){ /* own row has no minerals yet: fetch them online (NULL-only) */
        let o=null; try{ o=await offLookup(code); }catch(_){ } if(!o) o=await usdaLookup(code);
        if(o){ p.mineralPatch=o; MINCOLS.forEach(k=>{ if(p[k]==null&&o[k]!=null) p[k]=o[k]; }); p.mineralFrom=o.srcKey; }
      }
      return p; }
    let o=null; try{ o=await offLookup(code); }catch(_){ }
    if(!o){ try{ o=await usdaLookup(code); }catch(_){ } }
    else if(!MINCOLS.some(k=>o[k]!=null)){ const u=await usdaLookup(code).catch(()=>null); if(u&&u.kcal!=null&&Math.abs(u.kcal-o.kcal)<=Math.max(30,o.kcal*0.25)){ MINCOLS.forEach(k=>{ if(o[k]==null&&u[k]!=null) o[k]=u[k]; }); o.srcKey+=" + "+u.srcKey; } }
    return o;
  }

  /* ---------- keep the scanned product in the shared foods table when possible ----------
     Coach accounts can insert; if policies block the insert we still log the item
     with its full macro snapshot, just without a foods row (food_id is omitted). */
  function mineralRec(prod){ const r={}; MINCOLS.forEach(k=>{ if(prod[k]!=null) r[k]=prod[k]; }); return r; }
  async function ensureFoodRow(prod){
    if(prod.fromDb){
      const row=prod.row;
      if(prod.mineralPatch){ /* fill only columns that are NULL in the row, never overwrite */
        const patch={}; MINCOLS.forEach(k=>{ if(row[k]==null&&prod[k]!=null) patch[k]=prod[k]; });
        if(Object.keys(patch).length){ patch.mineral_source=prod.mineralFrom;
          try{ const { data, error }=await sb.from("foods").update(patch).eq("id",row.id).select().single(); if(!error&&data){ cacheSet(prod.code,data); return data; } }catch(_){ } }
        return {...row,...patch};
      }
      cacheSet(prod.code,row); return row;
    }
    const cached=cacheGet(prod.code); if(cached&&cached.kcal!=null) return cached;
    const base={name:prod.brand&&!prod.name.includes(prod.brand)?prod.name+" ("+prod.brand+")":prod.name,
      unit:"جم", kcal:prod.kcal??0, protein:prod.protein??0, carbs:prod.carbs??0, fat:prod.fat??0};
    const mins=mineralRec(prod);
    try{
      const found=await dbLookup(prod.code);
      if(found){ cacheSet(prod.code,found); return found; }
    }catch(_){ }
    try{
      const rec={...base, ...mins, source:prod.src||"Open Food Facts", brand:prod.brand||null, category:"منتجات بالباركود", notes:"باركود "+prod.code, barcode:String(prod.code)};
      if(Object.keys(mins).length) rec.mineral_source=prod.srcKey||prod.src;
      const { data:ins, error } = await sb.from("foods").insert(rec).select().single();
      if(!error&&ins){ cacheSet(prod.code,ins); return ins; }
    }catch(_){ }
    return {...base, ...mins};
  }

  /* ---------- scanner overlay ---------- */
  function openScanner(onCode){
    const ov=document.createElement("div"); ov.className="bc-ov";
    ov.innerHTML=`<div class="bc-hd"><b>امسح باركود المنتج</b><button class="bc-x" aria-label="إغلاق">✕</button></div>
      <div class="bc-stage"><video muted playsinline></video>
        <div class="bc-frame"><div class="bc-corner"><i></i><i></i><i></i><i></i></div><div class="bc-laser"></div></div>
      </div>
      <div class="bc-status">وجّه الكاميرا ناحية الباركود…</div>
      <div class="bc-manual"><input id="bcCode" inputmode="numeric" pattern="[0-9]*" maxlength="14" placeholder="اكتب رقم الباركود"><button id="bcGo">ابحث</button></div>
      <div class="bc-actions"><button class="bc-tgl" id="bcTorch" style="display:none">🔦 فلاش</button><button class="bc-tgl" id="bcMan">⌨️ كتابة الرقم يدوياً</button></div>
      <div class="bc-note">${OFF_ATTR}<br>رقم الباركود بس هو اللي بيتبعت، ومفيش صور بتتحفظ.</div>`;
    document.body.appendChild(ov);
    const video=ov.querySelector("video"), status=ov.querySelector(".bc-status");
    let reader=null, stream=null, closed=false;
    function close(){ closed=true; try{ reader&&reader.reset(); }catch(_){ } try{ stream&&stream.getTracks().forEach(t=>t.stop()); }catch(_){ } ov.remove(); }
    ov.querySelector(".bc-x").onclick=close;
    const manBtn=ov.querySelector("#bcMan"), manBox=ov.querySelector(".bc-manual");
    manBtn.onclick=()=>{ manBox.classList.toggle("open"); manBtn.classList.toggle("on"); if(manBox.classList.contains("open")) ov.querySelector("#bcCode").focus(); };
    function submitManual(){
      const v=(ov.querySelector("#bcCode").value||"").replace(/[^0-9]/g,"");
      if(v.length<8||v.length>14) { status.innerHTML="رقم الباركود بيكون من ٨ لـ ١٤ رقم"; return; }
      close(); onCode(v);
    }
    ov.querySelector("#bcGo").onclick=submitManual;
    ov.querySelector("#bcCode").addEventListener("keydown",e=>{ if(e.key==="Enter") submitManual(); });

    (async()=>{
      if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){ status.innerHTML="الكاميرا مش متاحة في المتصفح ده — <b>اكتب الرقم يدوياً</b> تحت 👇"; manBox.classList.add("open"); manBtn.classList.add("on"); return; }
      let ZX; try{ ZX=await zxing(); }catch(_){ status.innerHTML="الماسح محتاج نت أول مرة — جرّب تاني أو اكتب الرقم يدوياً 👇"; manBox.classList.add("open"); manBtn.classList.add("on"); return; }
      if(closed) return;
      try{
        const hints=new Map();
        hints.set(ZX.DecodeHintType.POSSIBLE_FORMATS,[ZX.BarcodeFormat.EAN_13,ZX.BarcodeFormat.EAN_8,ZX.BarcodeFormat.UPC_A,ZX.BarcodeFormat.UPC_E,ZX.BarcodeFormat.CODE_128]);
        hints.set(ZX.DecodeHintType.TRY_HARDER,true);
        reader=new ZX.BrowserMultiFormatReader(hints,400);
        await reader.decodeFromConstraints({video:{facingMode:{ideal:"environment"},width:{ideal:1280},height:{ideal:720}}},video,(res,err)=>{
          if(closed||!res) return;
          const code=res.getText(); if(!/^[0-9]{8,14}$/.test(code)) return;
          try{ navigator.vibrate&&navigator.vibrate(80); }catch(_){ }
          const c=code; close(); onCode(c);
        });
        stream=video.srcObject;
        const track=stream&&stream.getVideoTracks&&stream.getVideoTracks()[0];
        if(track&&track.getCapabilities&&track.getCapabilities().torch){
          const tb=ov.querySelector("#bcTorch"); tb.style.display="";
          tb.onclick=async()=>{ const on=!tb.classList.contains("on"); try{ await track.applyConstraints({advanced:[{torch:on}]}); tb.classList.toggle("on",on); }catch(_){ } };
        }
      }catch(e){
        const denied=e&&(e.name==="NotAllowedError"||e.name==="SecurityError");
        status.innerHTML=denied?"الكاميرا محتاجة إذن — اسمح لها من إعدادات المتصفح، أو <b>اكتب الرقم يدوياً</b> 👇":"الكاميرا مش راضية تفتح — <b>اكتب الرقم يدوياً</b> 👇";
        manBox.classList.add("open"); manBtn.classList.add("on");
      }
    })();
    return close;
  }

  /* ---------- product result card inside the picker sheet ---------- */
  function showProduct(body, prod, foodRowP, onPick, goBack){
    const quick=[50,100,150,200];
    const servChip=prod.servingQty&&prod.servingQty>0?[Math.round(prod.servingQty)]:[];
    body.innerHTML=`<div class="between"><button class="btn sm ghost" data-back>→ رجوع</button><button class="btn sm ghost" data-close>✕</button></div>
      <b style="font-size:1.05rem">${esc(prod.name)}</b>
      ${prod.brand?`<div class="muted" style="margin-top:2px">${esc(prod.brand)}${prod.packQty?" · "+esc(prod.packQty):""}</div>`:""}
      <span class="bc-offbadge">${prod.fromDb?"📚 من قاعدة بياناتك":"🌍 اتعرّف بالباركود · "+esc(prod.src||"")}</span>
      <div class="unitbox"><span class="u">100 جم</span> <span style="color:#CBD5E1;font-size:.8rem">القيم الغذائية لكل 100 جم</span>
        <div class="g4"><div><b class="num">${fmt(prod.kcal)}</b><small>سعرات</small></div><div><b class="num">${fmt(prod.protein,1)}</b><small>بروتين</small></div><div><b class="num">${fmt(prod.carbs,1)}</b><small>كارب</small></div><div><b class="num">${fmt(prod.fat,1)}</b><small>دهون</small></div></div></div>
      ${MINCOLS.some(k=>prod[k]!=null)?`<div class="muted" style="font-size:.78rem;margin:6px 0">${[["fiber_g","ألياف","جم"],["sodium_mg","صوديوم","مجم"],["potassium_mg","بوتاسيوم","مجم"],["calcium_mg","كالسيوم","مجم"],["magnesium_mg","ماغنيسيوم","مجم"],["iron_mg","حديد","مجم"],["zinc_mg","زنك","مجم"]].filter(x=>prod[x[0]]!=null).map(x=>x[1]+" "+fmt(prod[x[0]],1)+" "+x[2]).join(" · ")} <small>(لكل 100 جم)</small></div>`:`<div class="muted" style="font-size:.78rem;margin:6px 0">الأملاح مش متسجلة للمنتج ده لسه</div>`}
      <label class="f">الكمية (جم)</label>
      <div class="stepper"><button data-s="-1">−</button><input id="bcQty" inputmode="decimal" value="${prod.servingQty&&prod.servingQty>0?Math.round(prod.servingQty):100}"><button data-s="1">+</button></div>
      <div class="scroller" style="margin-top:8px">${servChip.length?`<button class="chip" data-q="${servChip[0]}">حصة ${servChip[0]} جم</button>`:""}${quick.map(v=>`<button class="chip" data-q="${v}">${v} جم</button>`).join("")}</div>
      <div class="card" style="background:var(--acc-soft);box-shadow:none;margin:10px 0" id="bcPrev"></div>
      <button class="btn primary block" id="bcAdd">إضافة</button>
      <div class="bc-attr">${prod.src==="USDA FoodData Central"?`القيم من <a href="${esc(prod.srcUrl)}" target="_blank" rel="noopener">USDA FoodData Central</a> (بيانات مفتوحة)`:OFF_ATTR}<br><a href="${esc(prod.srcUrl||("https://world.openfoodfacts.org/product/"+prod.code))}" target="_blank" rel="noopener">صفحة المنتج ↗</a></div>`;
    const qi=body.querySelector("#bcQty");
    const prev=()=>{ const qv=num(qi.value)||0, k=qv/100;
      body.querySelector("#bcPrev").innerHTML=`<div class="between"><b>${fmt(qv,1)} جم</b><b style="color:var(--acc)" class="num">${fmt((prod.kcal||0)*k)} kcal</b></div><div class="muted">بروتين ${fmt((prod.protein||0)*k,1)} · كارب ${fmt((prod.carbs||0)*k,1)} · دهون ${fmt((prod.fat||0)*k,1)} جم</div>`; };
    qi.oninput=prev; prev();
    body.querySelectorAll("[data-s]").forEach(b=>b.onclick=()=>{ qi.value=Math.max(0,(num(qi.value)||0)+(+b.dataset.s)*10); prev(); });
    body.querySelectorAll("[data-q]").forEach(b=>b.onclick=()=>{ qi.value=b.dataset.q; prev(); });
    body.querySelector("[data-close]").onclick=closeSheet;
    body.querySelector("[data-back]").onclick=goBack;
    const addBtn=body.querySelector("#bcAdd");
    addBtn.onclick=async()=>{
      const qv=num(qi.value); if(!qv||qv<=0) return toast("اكتب الكمية");
      addBtn.disabled=true; addBtn.textContent="بيتسجّل…";
      const food=await foodRowP;
      await onPick(food,qv);
      closeSheet();
    };
  }

  /* ---------- hook the food picker ---------- */
  function wrap(){
    if(typeof window.openFoodPicker!=="function") return false;
    const orig=window.openFoodPicker;
    window.openFoodPicker=function(title,onPick,opts={}){
      const body=orig.call(this,title,onPick,opts)||document.querySelector("#sheetBody");
      const host=(body&&body.querySelector("#fpQ"))||(document.querySelector("#sheetBody #fpQ"));
      if(!host) return body;
      const sheet=host.closest("#sheetBody")||host.parentElement;
      if(sheet.querySelector(".bc-row")) return body;
      const row=document.createElement("div"); row.className="bc-row";
      row.innerHTML=`<button type="button" class="bc-scanbtn">${SCAN_SVG} امسح باركود المنتج</button>`;
      host.insertAdjacentElement("beforebegin",row);
      row.querySelector("button").onclick=()=>{
        openScanner(async(code)=>{
          const sb2=document.querySelector("#sheetBody"); if(!sb2) return;
          sb2.innerHTML=`<div style="text-align:center;padding:40px 0"><span class="bc-spin"></span><div class="muted" style="margin-top:10px">بندور في قاعدتك وعلى الإنترنت على <b class="num">${esc(code)}</b>…</div></div>`;
          let prod=null;
          try{ prod=await findProduct(code); }catch(_){ }
          if(!prod){
            sb2.innerHTML=`<div class="between"><button class="btn sm ghost" data-back>→ رجوع</button><button class="btn sm ghost" data-close>✕</button></div>
              ${emptyBox("🛒","المنتج ده <b class=\"num\">"+esc(code)+"</b> مش موجود في قاعدتك ولا في Open Food Facts ولا USDA<br><small class=\"muted\">ضيفه مرة واحدة وهيتعرّف تلقائي في المرات الجاية.</small>")}
              <label class="f">اسم المنتج</label><input id="bcNm" placeholder="الاسم">
              <div class="g4" style="margin-top:8px"><div><label class="f">سعرات/100جم</label><input id="bcK" inputmode="decimal"></div><div><label class="f">بروتين</label><input id="bcP" inputmode="decimal"></div><div><label class="f">كارب</label><input id="bcC" inputmode="decimal"></div><div><label class="f">دهون</label><input id="bcF" inputmode="decimal"></div></div>
              <button class="btn primary block" id="bcSave" style="margin-top:10px">حفظ واستخدام</button>
              <div class="bc-attr">${OFF_ATTR}</div>`;
            sb2.querySelector("[data-close]").onclick=closeSheet;
            sb2.querySelector("[data-back]").onclick=()=>window.openFoodPicker(title,onPick,opts);
            sb2.querySelector("#bcSave").onclick=()=>{
              const nm=(sb2.querySelector("#bcNm").value||"").trim(), k=num(sb2.querySelector("#bcK").value);
              if(!nm||k==null||k<0) return toast("اكتب الاسم والسعرات");
              const man={code:String(code),name:nm,brand:"",packQty:"",serving:"",servingQty:null,kcal:k,protein:num(sb2.querySelector("#bcP").value)||0,carbs:num(sb2.querySelector("#bcC").value)||0,fat:num(sb2.querySelector("#bcF").value)||0,src:"إدخال يدوي",srcKey:null};
              showProduct(sb2,man,ensureFoodRow(man),onPick,()=>window.openFoodPicker(title,onPick,opts));
            };
            return;
          }
          const foodRowP=ensureFoodRow(prod);
          showProduct(sb2,prod,foodRowP,onPick,()=>window.openFoodPicker(title,onPick,opts));
        });
      };
      return body;
    };
    return true;
  }
  if(!wrap()){
    let tries=0; const iv=setInterval(()=>{ if(wrap()||++tries>40) clearInterval(iv); },250);
  }
})();



/* ---- plyrwrap.js ---- */
;/* ======================================================================
   MOFIT — Plyr player for exercise / correct-form videos (mp-*).

   Replaces the plain YouTube iframe inside the exercise video sheet with
   a branded Plyr player: big play button, MOFIT orange progress bar,
   playback speeds 0.25x–2x (slow-mo for form checks), fullscreen, and
   Arabic tooltips.

   - Plyr (MIT) is lazy-loaded from jsDelivr with SRI the first time a
     video is opened; the rest of the app pays nothing.
   - If the CDN or the YouTube API fails, the sheet falls back to the
     exact original iframe embed — the video always opens.
   - Non-YouTube links keep the old behaviour (external open button).
   ====================================================================== */
(function(){
  const PLYR_JS="https://cdn.jsdelivr.net/npm/plyr@3.7.8/dist/plyr.min.js";
  const PLYR_JS_SRI="sha384-1r2GCX3Eml88xgbJb7kOe51vEASmv6hbqDRcK55GxMiwWy/5xX1xFlC6z7saa8Ct";
  const PLYR_CSS="https://cdn.jsdelivr.net/npm/plyr@3.7.8/dist/plyr.css";
  const PLYR_CSS_SRI="sha384-FDFJN4eDoTbFzL8KHLAOmtAicPaFc44D0JrdAwgO91ZDgGmAHrcpMWLCwTxBSVI7";

  const css=`
  .mp-wrap{--plyr-color-main:#F97316;--plyr-color-main-hover:#EA580C;--plyr-font-family:"Cairo",system-ui,sans-serif;
    --plyr-border-radius:16px;--plyr-video-background:#000;--plyr-control-icon-size:18px;
    --plyr-range-thumb-height:14px;--plyr-range-track-height:6px}
  .mp-wrap .plyr{border-radius:16px;overflow:hidden;box-shadow:0 16px 36px -16px rgba(15,23,42,.55)}
  .mp-wrap .plyr__control--overlaid{background:linear-gradient(135deg,#F97316,#FFB347);box-shadow:0 10px 26px -8px rgba(249,115,22,.8)}
  .mp-wrap .plyr__menu{background:#0F172A;color:#F1F5F9;border-radius:14px}
  .mp-wrap .plyr__menu [role=menuitemradio]:hover{background:rgba(249,115,22,.25)}
  .mp-wrap .plyr--youtube .plyr__poster{filter:saturate(1.05)}
  .mp-meta{display:flex;align-items:center;gap:8px;margin:10px 2px 0;font-size:.78rem;font-weight:700;color:var(--slate,#64748B)}
  .mp-meta b{color:var(--acc,#F97316)}
  .mp-skel{aspect-ratio:16/9;border-radius:16px;background:linear-gradient(110deg,#0F172A 30%,#1E293B 45%,#0F172A 60%);
    background-size:200% 100%;animation:mpSh 1.2s linear infinite;display:grid;place-items:center}
  .mp-skel .ring{width:44px;height:44px;animation:mpSpin .9s linear infinite}
  @keyframes mpSh{to{background-position:-200% 0}}
  @keyframes mpSpin{to{transform:rotate(360deg)}}
  @media(prefers-reduced-motion:reduce){.mp-skel,.mp-skel .ring{animation:none}}`;
  const st=document.createElement("style"); st.textContent=css; document.head.appendChild(st);

  let loading=null, player=null;
  function loadPlyr(){
    if(window.Plyr) return Promise.resolve(true);
    if(loading) return loading;
    loading=new Promise((res,rej)=>{
      const l=document.createElement("link");
      l.rel="stylesheet"; l.href=PLYR_CSS; l.integrity=PLYR_CSS_SRI; l.crossOrigin="anonymous";
      document.head.appendChild(l);
      const s=document.createElement("script");
      s.src=PLYR_JS; s.integrity=PLYR_JS_SRI; s.crossOrigin="anonymous";
      s.onload=()=>res(true); s.onerror=()=>{ loading=null; rej(new Error("plyr-cdn")); };
      document.head.appendChild(s);
    });
    return loading;
  }

  function destroy(){
    try{ player&&player.destroy(); }catch(_){}
    player=null;
  }
  /* wipe the player whenever the sheet closes, however it closes */
  const _close=window.closeSheet;
  window.closeSheet=function(){ destroy(); return _close.apply(this,arguments); };

  const I18N={play:"تشغيل",pause:"إيقاف",restart:"من الأول",rewind:"رجوع {seektime} ثانية",fastForward:"تقديم {seektime} ثانية",
    seek:"تقديم",seekLabel:"{currentTime} من {duration}",played:"اتشاف",buffered:"اتحمّل",currentTime:"الوقت الحالي",
    duration:"المدة",volume:"الصوت",mute:"كتم",unmute:"تشغيل الصوت",enterFullscreen:"ملء الشاشة",exitFullscreen:"خروج من ملء الشاشة",
    frameTitle:"مشغل فيديو {title}",captions:"الترجمة",settings:"الإعدادات",menuVideo:"الفيديو",menuAudio:"الصوت",
    speed:"السرعة",normal:"عادية",quality:"الجودة",loop:"تكرار",start:"البداية",end:"النهاية",all:"الكل",reset:"إعادة",
    disabled:"مقفول",enabled:"شغال",download:"تحميل"};

  const _origOpenVideo=window.openVideo;
  window.openVideo=function(ex){
    const url=(typeof videoFor==="function")?videoFor(ex):(ex&&ex.video_url);
    if(!url){ toast("مفيش فيديو للتمرين ده لسه"); return; }
    const id=(typeof ytId==="function")?ytId(url):null;
    if(!id){ _origOpenVideo(ex); return; }           /* not YouTube: keep old sheet */
    loadPlyr().then(()=>openPlyr(ex,url,id)).catch(()=>_origOpenVideo(ex));  /* CDN down → old embed */
  };

  function openPlyr(ex,url,id){
    destroy();
    const body=openSheet(`<div class="between" style="margin-bottom:10px"><b>${esc(ex.name)}</b><button class="btn sm ghost" onclick="closeSheet()">✕</button></div>
      <div class="mp-wrap" dir="ltr">
        <div class="mp-skel"><span class="ring"><svg viewBox="0 0 64 64" width="44" height="44" fill="none"><rect x="6" y="22" width="8" height="20" rx="2" fill="#FF6B1A"/><rect x="14" y="16" width="8" height="32" rx="2" fill="#FF6B1A"/><rect x="22" y="29" width="20" height="6" rx="2" fill="#fff"/><rect x="42" y="16" width="8" height="32" rx="2" fill="#FF6B1A"/><rect x="50" y="22" width="8" height="20" rx="2" fill="#FF6B1A"/></svg></span></div>
        <div class="mp-host" data-plyr-provider="youtube" data-plyr-embed-id="${esc(id)}" hidden></div>
      </div>
      <div class="mp-meta" dir="rtl"><b>🎬</b><span>اسحب على التايم لاين، وبطّئ الفيديو لحد 0.25x من ⚙ عشان تراجع الأداء</span></div>
      <a class="btn block" style="display:block;text-align:center;margin-top:10px;text-decoration:none" href="${esc(url)}" target="_blank" rel="noopener">فتح في YouTube ↗</a>
      ${ex.notes?`<p class="hint">📝 ${esc(ex.notes)}</p>`:""}`);
    const host=body.querySelector(".mp-host");
    try{
      player=new Plyr(host,{
        controls:["play-large","play","progress","current-time","duration","mute","volume","settings","fullscreen"],
        settings:["speed","loop"],
        speed:{selected:1,options:[.25,.5,.75,1,1.25,1.5,1.75,2]},
        i18n:I18N, invertTime:false, ratio:"16:9", playsinline:true,
        keyboard:{focused:true,global:false},
        youtube:{rel:0,showinfo:0,iv_load_policy:3,modestbranding:1,playsinline:1,origin:location.origin}
      });
      player.on("ready",()=>{ const sk=body.querySelector(".mp-skel"); sk&&sk.remove(); host.hidden=false; });
      player.on("error",()=>{ destroy(); _origOpenVideo(ex); });
      setTimeout(()=>{ const sk=body.querySelector(".mp-skel"); if(sk){ sk.remove(); host.hidden=false; } },6000); /* never trap on the loader */
    }catch(e){ _origOpenVideo(ex); }
  }
})();


/* ---- brand.js ---- */
;/* ======================================================================
   MOFIT Living Brand (brand-*) — البراند الحي
   The app's accent mood follows the client's real day (see brand.css):
     fight    — today is a scheduled training day (todayDayNo from the
                client's own program; rest of the app uses the same helper)
     recovery — a rest day
     pr       — a logged e1RM record was broken this week, same rule as the
                existing "ملخص أسبوعك" card (best weekly e1RM per exercise,
                > 0.5% over the previous best). Real logs only, nothing
                invented; no PR found = no gold.
   Applied as body[data-mood] plus a small pill in the header. Client views
   only: the coach's own home (no client open) keeps the default orange.
   Also owns the shared, per-client data cache (moLoad*) that the MO Method
   card (momethod.js) reads, and calls window.moAfterRender after each
   render so feature cards can mount without touching views.js.
   Scoped: window.moLoadSets/moLoadSessions/moLoadScans + moAfterRender hook
   + lb* only. No DB writes.
   ====================================================================== */
(function () {
  "use strict";

  const LB_MOODS = {
    fight:    { label: "يوم قتال 🔥",      sub: "النهارده يوم تمرين – يلا نكسرها" },
    recovery: { label: "يوم استشفاء 😴",    sub: "الراحة جزء من التطور" },
    pr:       { label: "أسبوع الأرقام 🏆",  sub: "واحد أو أكتر من تمارينك كسر رقمه الأسبوع ده" },
  };

  let lbPR = false;          // a record was broken this week (from real set_logs)
  let lbPRcid = null;        // which client that PR state belongs to
  let lbPRCheckedFor = null; // client id the PR check already ran for

  /* ---------- shared per-client data cache (used by momethod.js too) ---------- */
  const lbCache = { cid: null, sets: null, sessions: null, scans: null };
  function lbCacheFor(cid) {
    if (lbCache.cid !== cid) { lbCache.cid = cid; lbCache.sets = lbCache.sessions = lbCache.scans = null; }
    return lbCache;
  }
  window.moLoadSets = function (cid) {
    const c = lbCacheFor(cid);
    if (!c.sets) c.sets = sb.from("set_logs").select("exercise_id,week,reps,weight,rir")
      .eq("client_id", cid).then(r => r.data || []).catch(() => []);
    return c.sets;
  };
  window.moLoadSessions = function (cid) {
    const c = lbCacheFor(cid);
    if (!c.sessions) c.sessions = sb.from("workout_sessions").select("log_date,day_no")
      .eq("client_id", cid).gte("log_date", addDays(today(), -27))
      .then(r => r.data || []).catch(() => []);
    return c.sessions;
  };
  window.moLoadScans = function (cid) {
    const c = lbCacheFor(cid);
    if (!c.scans) c.scans = sb.from("form_scans").select("lift,score,created_at")
      .eq("client_id", cid).eq("is_ghost", false).order("created_at", { ascending: false }).limit(60)
      .then(r => r.data || []).catch(() => []);
    return c.scans;
  };

  /* ---------- mood ---------- */
  function lbBaseMood() {
    try {
      if (!S.client || !S.me) return null;            // coach home with no client open
      if (S.me.role === "assistant") return null;
      const dn = typeof todayDayNo === "function" ? todayDayNo() : null;
      return dn ? "fight" : "recovery";
    } catch (e) { return null; }
  }

  /* same PR rule as views.js weekRecapHTML: this week's best e1RM per exercise
     beats the previous all-time best by more than 0.5% */
  function lbHasPR(sets, wk) {
    const cur = sets.filter(x => x.week === wk && logged(x));
    if (!cur.length) return false;
    const bestBy = rows => { const m = {}; rows.forEach(x => { const v = e1rm(x) || 0; if (v > (m[x.exercise_id] || 0)) m[x.exercise_id] = v; }); return m; };
    const nowB = bestBy(cur), before = bestBy(sets.filter(x => x.week < wk && logged(x)));
    return Object.keys(nowB).some(k => before[k] > 0 && nowB[k] > before[k] * 1.005);
  }

  async function lbCheckPR() {
    try {
      const c = S.client;
      if (!c || lbPRCheckedFor === c.id) return;
      lbPRCheckedFor = c.id;
      const wk = currentWeek(c);
      const sets = await window.moLoadSets(c.id);
      if (lbHasPR(sets, wk)) { lbPR = true; lbPRcid = c.id; if (S.client && S.client.id === c.id) lbApply(); }
    } catch (e) { /* mood stays at the base state */ }
  }

  function lbApply() {
    const base = lbBaseMood();
    if (!base) { document.body.removeAttribute("data-mood"); return; }
    const mood = (lbPR && S.client && lbPRcid === S.client.id) ? "pr" : base;
    document.body.dataset.mood = mood;
    lbPill(mood);
  }

  function lbPill(mood) {
    const row = document.querySelector("#top .top-row");
    if (!row) return;
    let pill = row.querySelector(".brand-mood");
    if (!pill) {
      pill = document.createElement("span");
      pill.className = "pill brand-mood";
      pill.setAttribute("dir", "rtl");
      row.insertBefore(pill, row.querySelector(".sp") || null);
    }
    pill.textContent = LB_MOODS[mood].label;
    pill.title = LB_MOODS[mood].sub;
  }

  /* ---------- hook into the app render cycle without touching views.js ---------- */
  if (typeof window.render === "function") {
    const lbRender = window.render;
    window.render = function () {
      const r = lbRender.apply(this, arguments);
      try { lbApply(); lbCheckPR(); } catch (e) { }
      try { if (window.moAfterRender) window.moAfterRender(); } catch (e) { }
      return r;
    };
  }
  /* the first render usually lands before this file runs — catch up */
  if (document.querySelector("#top .top-row")) { lbApply(); lbCheckPR(); }
  if (window.moAfterRender) { try { window.moAfterRender(); } catch (e) { } }
})();


/* ---- ptr.js ---- */
;/* ======================================================================
   MOFIT pull-to-refresh (home-screen iPhone web apps have no native one).
   Pull down at the very top of the page -> soft refresh of the current
   screen (re-fetch data + re-render, no full reload).
   Works for client, coach and assistant views. Branded dumbbell indicator.
   Never starts inside: modals / fixed overlays, inputs, video, horizontal
   scrollers (chips), inner scrolled lists, or a drag-sort in progress.
   ====================================================================== */
(function(){
  if(window.__mofitPtr) return; window.__mofitPtr=true;
  var TRIGGER=74, MAXPULL=118, SLOP=9;
  var reduce=false; try{ reduce=matchMedia("(prefers-reduced-motion: reduce)").matches; }catch(e){}

  var W=132,H=46;
  /* one heartbeat across the pill (P, QRS spike, T wave) */
  var BEAT="M6 23 H32 q3 -7 6 0 H44 l3 4 l5 -26 l6 38 l4 -16 H80 q5 -11 11 0 H126";
  /* seamless monitor strip: a beat every 60px, 4 periods */
  var LOOP="M0 23"; for(var i=0;i<5;i++){ LOOP+=" H"+(i*60+8)+" q2 -5 4 0 H"+(i*60+22)+" l3 3 l4 -19 l5 28 l3 -12 H"+(i*60+48)+" q3 -6 6 0"; } LOOP+=" H300";
  var css=document.createElement("style");
  css.textContent=
  "#ptr{position:fixed;left:50%;top:0;z-index:70;width:"+W+"px;height:"+H+"px;margin-left:-"+(W/2)+"px;border-radius:23px;overflow:hidden;"+
  "background:linear-gradient(180deg,#14213D,#0B1426);box-shadow:0 8px 22px rgba(0,0,0,.38),0 0 0 1px rgba(255,107,26,.35);"+
  "pointer-events:none;opacity:0;transform:translate3d(0,-60px,0) scale(.7);will-change:transform,opacity}"+
  "#ptr.snap{transition:transform .42s cubic-bezier(.2,1.25,.4,1),opacity .25s}"+
  "#ptr svg{position:absolute;inset:0;width:100%;height:100%;overflow:hidden}"+
  "#ptr .hb-grid{stroke:rgba(255,255,255,.07);stroke-width:1}"+
  "#ptr .hb{fill:none;stroke:#FF6B1A;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round;transition:stroke .15s;filter:drop-shadow(0 0 3px rgba(255,107,26,.8))}"+
  "#ptr .hb-dot{fill:#FFD28A;filter:drop-shadow(0 0 4px #FF6B1A)}"+
  "#ptr .hb-loop,#ptr .hb-flat{display:none}"+
  "#ptr.ready{box-shadow:0 8px 26px rgba(255,107,26,.5),0 0 0 1px rgba(255,179,71,.9);animation:ptrThump .55s ease-out}"+
  "#ptr.ready .hb{stroke:#FFB347}"+
  "#ptr.load .hb-pull,#ptr.load .hb-dot{display:none}"+
  "#ptr.load .hb-loop{display:block;stroke:#FF8A3D;animation:ptrScroll 1.3s linear infinite}"+
  "#ptr.load{animation:ptrThump 1.3s ease-in-out infinite}"+
  "#ptr.settle .hb-pull,#ptr.settle .hb-dot,#ptr.settle .hb-loop{display:none}"+
  "#ptr.settle .hb-flat{display:block;stroke:#FFB347;stroke-dasharray:none}"+
  "#ptr.done .hb-pull,#ptr.done .hb-dot,#ptr.done .hb-loop,#ptr.done .hb-flat{display:none}"+
  "#ptr.done .hb-fin{display:block;stroke:#FFB347;stroke-dasharray:100;stroke-dashoffset:100;animation:ptrDraw .55s ease-out forwards}"+
  "#ptr .hb-fin{display:none}"+
  "#ptr.done{box-shadow:0 8px 28px rgba(255,179,71,.6),0 0 0 1px rgba(255,210,138,.95);animation:ptrThump .55s ease-out}"+
  "@keyframes ptrScroll{to{transform:translateX(-120px)}}"+
  "@keyframes ptrDraw{0%{stroke-dashoffset:100;opacity:0}4%{opacity:1}100%{stroke-dashoffset:0;opacity:1}}"+
  "@keyframes ptrThump{0%{scale:1}22%{scale:1.14}44%{scale:1}62%{scale:1.07}100%{scale:1}}"+
  "@media (prefers-reduced-motion:reduce){#ptr.load,#ptr.ready,#ptr.done{animation:none}}";
  document.head.appendChild(css);

  var el=document.createElement("div"); el.id="ptr"; el.setAttribute("aria-hidden","true");
  var grid=""; for(var gx=12;gx<W;gx+=12) grid+='<line class="hb-grid" x1="'+gx+'" y1="0" x2="'+gx+'" y2="'+H+'"/>';
  el.innerHTML='<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none">'+grid+
    '<line class="hb-grid" x1="0" y1="23" x2="'+W+'" y2="23"/>'+
    '<g class="hb-g"><path class="hb hb-pull" pathLength="100" stroke-dasharray="0 100" d="'+BEAT+'"/></g>'+
    '<circle class="hb-dot" r="3" cx="6" cy="23"/>'+
    '<path class="hb hb-loop" d="'+LOOP+'"/>'+
    '<path class="hb hb-flat" d="M6 23 H126"/>'+
    '<path class="hb hb-fin" pathLength="100" d="'+BEAT+'"/></svg>';
  var pull=el.querySelector(".hb-pull"), dot=el.querySelector(".hb-dot"), grp=el.querySelector(".hb-g");
  var BLEN=0; function blen(){ if(!BLEN){ try{ BLEN=pull.getTotalLength(); }catch(e){ BLEN=200; } } return BLEN; }
  function mount(){ if(!el.parentNode) document.body.appendChild(el); }
  if(document.body) mount(); else document.addEventListener("DOMContentLoaded",mount);

  var st={on:false,track:false,x0:0,y0:0,dy:0,ready:false,busy:false,locked:false};

  function top(){ return (window.pageYOffset||document.documentElement.scrollTop||document.body.scrollTop||0)<=0; }
  function appVisible(){ var a=document.getElementById("appView"); return a&&!a.classList.contains("hidden"); }
  function sheetOpen(){ var s=document.getElementById("sheet"); return s&&!s.classList.contains("hidden"); }

  /* true when the touch started somewhere a pull must not hijack */
  function blocked(t){
    if(!t||t.nodeType!==1) t=t&&t.parentElement; if(!t) return true;
    if(t.closest("input,textarea,select,video,canvas,iframe,[contenteditable],[data-noptr],.sortable-chosen,.sortable-ghost,.plyr")) return true;
    var ae=document.activeElement; if(ae&&/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) return true;
    for(var n=t;n&&n!==document.body&&n!==document.documentElement;n=n.parentElement){
      var cs=getComputedStyle(n);
      if(cs.position==="fixed"&&n.id!=="top") return true;            /* modal, lightbox, timer, chat sheet... */
      if((cs.overflowX==="auto"||cs.overflowX==="scroll")&&n.scrollWidth>n.clientWidth+2) return true;   /* chip rows, swipers */
      if((cs.overflowY==="auto"||cs.overflowY==="scroll")&&n.scrollHeight>n.clientHeight+2) return true; /* inner lists */
    }
    return false;
  }

  function place(d,snap){
    el.classList.toggle("snap",!!snap);
    var y=Math.max(-60,d-52+ (env()));
    var p=Math.min(1,d/TRIGGER);
    el.style.opacity=d>6?String(Math.min(1,p*1.4)):"0";
    el.style.transform="translate3d(0,"+y+"px,0) scale("+(0.6+0.4*Math.min(1,p))+")";
    if(!el.classList.contains("load")&&!el.classList.contains("done")&&!el.classList.contains("settle")){
      var q=Math.min(1,d/TRIGGER), amp=0.3+0.7*q;
      pull.setAttribute("stroke-dasharray",(q*100).toFixed(1)+" 100");
      grp.setAttribute("transform","translate(0 23) scale(1 "+amp.toFixed(2)+") translate(0 -23)");
      try{ var L=blen(), pt=pull.getPointAtLength(q*L); dot.setAttribute("cx",pt.x.toFixed(1)); dot.setAttribute("cy",(23+(pt.y-23)*amp).toFixed(1)); dot.style.opacity=q>0.02?"1":"0"; }catch(e){}
    }
  }
  var _env=null;
  function env(){ if(_env===null){ var d=document.createElement("div"); d.style.cssText="position:fixed;top:0;height:env(safe-area-inset-top,0px);visibility:hidden"; document.body.appendChild(d); _env=d.getBoundingClientRect().height||0; d.remove(); } return _env; }

  function buzz(ms){ try{ if(navigator.vibrate) navigator.vibrate(ms); }catch(e){} }

  function reset(){
    el.classList.remove("ready","load","done","settle"); st.ready=false;
    place(0,true);
  }

  async function run(){
    st.busy=true;
    el.classList.remove("ready"); el.classList.add("load","snap");
    el.style.opacity="1"; el.style.transform="translate3d(0,"+(TRIGGER*0.62+env()-4)+"px,0) scale(1)";
    var t0=Date.now(), ok=true;
    try{ await softRefresh(); }catch(e){ ok=false; try{ console.warn("ptr",e); }catch(_){} }
    var wait=Math.max(0,750-(Date.now()-t0)); if(wait) await new Promise(function(r){ setTimeout(r,wait); });
    el.classList.remove("load");
    if(ok){ el.classList.add("settle"); await new Promise(function(r){ setTimeout(r,320); }); el.classList.remove("settle"); el.classList.add("done"); buzz(12); await new Promise(function(r){ setTimeout(r,720); }); }
    else{ if(typeof toast==="function") toast("مفيش نت دلوقتي – جرّب تاني"); await new Promise(function(r){ setTimeout(r,60); }); }
    reset(); st.busy=false;
  }

  /* re-fetch the current screen's data and re-render it (no page reload) */
  async function softRefresh(){
    if(typeof S==="undefined"||!S.me) return;
    if(S.me.role==="assistant"){ if(typeof renderAssistantHome==="function") renderAssistantHome(); return; }
    var y=window.pageYOffset||0;
    if(S.client&&typeof refreshClient==="function") await refreshClient();
    else if(S.me.role==="coach"&&typeof loadClients==="function") await loadClients();
    if(typeof render==="function") render();
    window.scrollTo(0,y);
  }
  window.mofitSoftRefresh=function(){ if(st.busy) return Promise.resolve(); return run(); };

  document.addEventListener("touchstart",function(e){
    st.track=false; st.on=false;
    if(st.busy||e.touches.length!==1||!appVisible()||sheetOpen()||!top()) return;
    if(blocked(e.target)) return;
    var t=e.touches[0]; st.x0=t.clientX; st.y0=t.clientY; st.dy=0; st.locked=false; st.ready=false; st.track=true;
  },{passive:true});

  document.addEventListener("touchmove",function(e){
    if(!st.track) return;
    var t=e.touches[0], dx=t.clientX-st.x0, dy=t.clientY-st.y0;
    if(!st.on){
      if(!st.locked){
        if(Math.abs(dy)<SLOP&&Math.abs(dx)<SLOP) return;
        st.locked=true;
        if(dy<=0||Math.abs(dx)>Math.abs(dy)*0.9||!top()){ st.track=false; return; }  /* scrolling up / sideways: not ours */
      }
      st.on=true; mount(); st.y0=t.clientY-SLOP; dy=SLOP; el.classList.remove("load","done","settle");
    }
    if(!top()&&dy<=0){ st.track=false; st.on=false; reset(); return; }
    if(e.cancelable) e.preventDefault();
    /* rubber band: strong resistance the further you pull */
    var d=MAXPULL*(1-Math.exp(-Math.max(0,dy)/(MAXPULL*1.25)));
    st.dy=d; place(d,false);
    var r=d>=TRIGGER*0.8;
    if(r!==st.ready){ st.ready=r; el.classList.toggle("ready",r); buzz(r?9:0); if(r&&!reduce){ el.style.transform+=" "; } }
  },{passive:false});

  function end(){
    if(!st.on){ st.track=false; return; }
    st.on=false; st.track=false;
    if(st.ready) run(); else reset();
  }
  document.addEventListener("touchend",end,{passive:true});
  document.addEventListener("touchcancel",function(){ if(st.on){ st.on=false; st.track=false; reset(); } },{passive:true});
})();


/* ---- skeleton.js ---- */
;/* MOFIT Skeleton Scroll: a glowing skeleton on the landing page that moves through lifts as you scroll.
   Pure SVG + scroll progress, no images. Poses are interpolated between keyframes, and the whole thing
   switches off for reduced-motion users or when the landing page is not on screen. */
(function(){
if(window.__mofitSkeleton) return; window.__mofitSkeleton=1;

/* joint angles in degrees. 0 = limb pointing down. Positive = forward (screen right is forward here). */
const POSES=[
  {n:"وقوف",   sh:0,  el:8,  hip:0,   kn:0,   bar:0,  barY:0,  lean:0},
  {n:"سكوات",  sh:-64, el:74, hip:-34, kn:64,  bar:0,  barY:-46, lean:16},
  {n:"سحب",    sh:6,  el:6,  hip:-56, kn:22,  bar:0,  barY:52, lean:42},
  {n:"ضغط فوق",sh:-158,el:-16,hip:0,  kn:4,   bar:0,  barY:-96, lean:0},
  {n:"وقوف",   sh:0,  el:8,  hip:0,   kn:0,   bar:0,  barY:0,  lean:0}
];
const lerp=(a,b,t)=>a+(b-a)*t;
const ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;

function poseAt(p){
  const n=POSES.length-1, x=Math.max(0,Math.min(.9999,p))*n, i=Math.floor(x), t=ease(x-i);
  const a=POSES[i], b=POSES[i+1];
  const o={}; ["sh","el","hip","kn","barY","lean"].forEach(k=>o[k]=lerp(a[k],b[k],t));
  o.name=t<.5?a.n:b.n;
  return o;
}
const BONE=(x1,y1,x2,y2,w)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="url(#skG)" stroke-width="${w}" stroke-linecap="round"/>`;
/* two bones per limb: upper and lower, positioned by setLimb() */
const LIMB=(x,y,w)=>`${BONE(x,y,x,y,w)}${BONE(x,y,x,y,w)}`;

function build(){
  const host=document.createElement("div");
  host.id="skelScroll";
  host.setAttribute("aria-hidden","true");
  host.innerHTML=`<svg viewBox="0 0 200 420" class="skel-svg">
  <defs>
    <linearGradient id="skG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFD9A8"/><stop offset="1" stop-color="#FF6B1A"/></linearGradient>
    <filter id="skGlow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="3.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  </defs>
  <g class="skel-all" filter="url(#skGlow)">
    <g class="sk-torso">
      <circle class="sk-head" cx="100" cy="52" r="21" fill="none" stroke="url(#skG)" stroke-width="4"/>
      <path class="sk-jaw" d="M88 62 q12 10 24 0" fill="none" stroke="url(#skG)" stroke-width="3" stroke-linecap="round"/>
      <path class="sk-spine" d="M100 74 V196" stroke="url(#skG)" stroke-width="4" stroke-linecap="round"/>
      <path class="sk-ribs" d="M84 96 q16 -6 32 0 M82 112 q18 -6 36 0 M84 128 q16 -6 32 0 M88 144 q12 -5 24 0" fill="none" stroke="url(#skG)" stroke-width="3" stroke-linecap="round" opacity=".85"/>
      <path class="sk-pelvis" d="M84 196 q16 12 32 0" fill="none" stroke="url(#skG)" stroke-width="4" stroke-linecap="round"/>
    </g>
    <g class="sk-armL">${LIMB(96,100,4)}</g>
    <g class="sk-armR">${LIMB(104,100,4)}</g>
    <g class="sk-legL">${LIMB(94,196,5)}</g>
    <g class="sk-legR">${LIMB(106,196,5)}</g>
    <g class="sk-bar"><line x1="42" y1="0" x2="158" y2="0" stroke="#FFB347" stroke-width="5" stroke-linecap="round"/><circle cx="42" cy="0" r="9" fill="none" stroke="#FF6B1A" stroke-width="4"/><circle cx="158" cy="0" r="9" fill="none" stroke="#FF6B1A" stroke-width="4"/></g>
  </g>
  <text class="sk-label" x="100" y="414" text-anchor="middle">وقوف</text>
  </svg>`;
  return host;
}

/* limb maths: each limb is two bones, drawn from its joint with rotation applied to the group */
function setLimb(g, x, y, len, a1, a2){
  const [b1,b2]=g.querySelectorAll("line");
  const r=a1*Math.PI/180, r2=(a1+a2)*Math.PI/180;
  const x1=x+Math.sin(r)*len, y1=y+Math.cos(r)*len;
  const x2=x1+Math.sin(r2)*len*0.92, y2=y1+Math.cos(r2)*len*0.92;
  b1.setAttribute("x1",x); b1.setAttribute("y1",y); b1.setAttribute("x2",x1); b1.setAttribute("y2",y1);
  b2.setAttribute("x1",x1); b2.setAttribute("y1",y1); b2.setAttribute("x2",x2); b2.setAttribute("y2",y2);
}

function render(host, p){
  const s=poseAt(p);
  const svg=host.querySelector(".skel-svg");
  const torso=host.querySelector(".sk-torso");
  torso.setAttribute("transform",`rotate(${s.lean} 100 196)`);
  setLimb(host.querySelector(".sk-armL"), 96, 100, 46, s.sh, s.el);
  setLimb(host.querySelector(".sk-armR"), 104, 100, 46, s.sh+6, s.el);
  setLimb(host.querySelector(".sk-legL"), 94, 196, 54, s.hip, s.kn);
  setLimb(host.querySelector(".sk-legR"), 106, 196, 54, s.hip+4, s.kn);
  const bar=host.querySelector(".sk-bar");
  bar.setAttribute("transform",`translate(0 ${100+s.barY})`);
  const lab=host.querySelector(".sk-label");
  if(lab) lab.textContent=s.name;
  svg.dataset.pose=s.name;
}

function start(){
  const landing=document.getElementById("loginView");
  if(!landing) return;
  if(matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let host=document.getElementById("skelScroll");
  if(!host){ host=build(); document.body.appendChild(host); }
  let raf=0;
  const tick=()=>{
    raf=0;
    const max=Math.max(1,document.documentElement.scrollHeight-innerHeight);
    const p=Math.min(1,Math.max(0,scrollY/max));
    render(host,p*1.0);
    host.classList.toggle("skel-on", p>0.02);
  };
  const onScroll=()=>{ if(!raf) raf=requestAnimationFrame(tick); };
  addEventListener("scroll",onScroll,{passive:true});
  addEventListener("resize",onScroll,{passive:true});
  tick();
  /* keep it only while the landing page is the visible screen */
  const sync=()=>{ const app=document.getElementById("appView"); const on=!(app&&!app.classList.contains("hidden")); host.style.display=on?"":"none"; };
  sync(); setInterval(sync,1200);
}
if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",start); else start();
window.mofitSkeleton={start,poseAt};
})();


/* ---- nutrition-pack.js ---- */
;/* ======================================================================
   NUTRITION PACK (حزمة التغذية) — client-facing, Egyptian Arabic.
   Five additive screens opened from one card on the food page:
     G  حلقات الماكروز      three rings (protein / carbs / fat) + what is left
     H  بلايليست الأكل      repeat meals as playlists, one tap logs the set
     I  وصفات بتتفتح        recipes unlock with streaks, locked cards show progress
     J  حاسبة العزومة       pick a feast + servings, see what to trim to fit
     K  زعيم السكر          added sugar as a boss with HP, hits from real items
   Nothing existing is moved or rewritten: one card is appended to the food
   page and the screens open as a sheet. Numbers come from NUTRI.data()
   (meal_items + plan targets); a missing value shows "—", never invented.
   ====================================================================== */
const NUTRI=(function(){
  const AR=(n)=>String(Math.round(Number(n)||0)); /* Latin digits, same as the rest of the app */
  const pct=(a,b)=>b>0?Math.min(100,Math.round(100*a/b)):0;
  const esc=(s)=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

  async function data(){
    const out={targets:{kcal:0,P:0,C:0,F:0,sugar:25},today:{kcal:0,P:0,C:0,F:0,sugar:0},meals:[]};
    try{
      if(typeof S==="undefined"||!S.me) return out;
      const p=S.plan||S.program||{};
      out.targets={kcal:+p.kcal||0,P:+p.protein||0,C:+p.carbs||0,F:+p.fat||0,sugar:+p.sugar||25};
      if(typeof sb!=="undefined"&&S.me.id){
        const day=(typeof today==="function")?today():new Date().toISOString().slice(0,10);
        const r=await sb.from("meal_items").select("food_name,kcal,protein,carbs,fat,sugar,log_date").eq("client_id",S.me.id).eq("log_date",day);
        out.meals=(r&&r.data)||[];
      }
    }catch(_){}
    out.today=out.meals.reduce((a,m)=>({kcal:a.kcal+(+m.kcal||0),P:a.P+(+m.protein||0),C:a.C+(+m.carbs||0),F:a.F+(+m.fat||0),sugar:a.sugar+(+m.sugar||0)}),{kcal:0,P:0,C:0,F:0,sugar:0});
    return out;
  }

  function rings(d){
    const t=d.targets,o=d.today;
    const ring=(r,val,max,color)=>`<circle cx="90" cy="90" r="${r}" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="13"/>
      <circle cx="90" cy="90" r="${r}" fill="none" stroke="${color}" stroke-width="13" stroke-linecap="round"
        stroke-dasharray="${(2*Math.PI*r).toFixed(1)}" stroke-dashoffset="${(2*Math.PI*r*(1-pct(val,max)/100)).toFixed(1)}"
        transform="rotate(-90 90 90)" style="filter:drop-shadow(0 0 6px ${color}66)"/>`;
    return `<div class="np-ringwrap">
      <svg viewBox="0 0 180 180" width="236" height="236">
        ${ring(72,o.P,t.P,"#4FC3F7")}${ring(55,o.C,t.C,"#FFB347")}${ring(38,o.F,t.F,"#F4556B")}
      </svg>
      <div class="np-ringc"><b>${AR(Math.max(0,t.kcal-o.kcal))}</b><small>فاضل سعرة</small></div>
    </div>
    <div class="np-legend">
      <div><i style="background:#4FC3F7"></i><span>بروتين</span><b dir="ltr">${AR(o.P)} / ${AR(t.P)}</b></div>
      <div><i style="background:#FFB347"></i><span>كارب</span><b dir="ltr">${AR(o.C)} / ${AR(t.C)}</b></div>
      <div><i style="background:#F4556B"></i><span>دهون</span><b dir="ltr">${AR(o.F)} / ${AR(t.F)}</b></div>
    </div>
    <div class="np-tip">${o.P<t.P*0.6?`البروتين لسه ناقص ${AR(t.P-o.P)} جم — علبة زبادي وعلبة تونة يقفلوه.`:"البروتين ماشي تمام، كمّل زي ما إنت."}</div>
    <div class="np-card" style="margin-top:12px">
      <div class="np-n">فاضل لك النهارده</div>
      ${[["بروتين",o.P,t.P,"#4FC3F7"],["كارب",o.C,t.C,"#FFB347"],["دهون",o.F,t.F,"#F4556B"]].map(([n,v,m,c])=>`
        <div style="margin-top:9px">
          <div style="display:flex;justify-content:space-between;font-size:.76rem"><span>${n}</span><b dir="ltr">${AR(Math.max(0,m-v))} جم</b></div>
          <div class="np-bar"><i style="width:${pct(v,m)}%;background:${c}"></i></div>
        </div>`).join("")}
      <div class="np-s" style="margin-top:10px">محسوبة من سجل أكلك النهارده ومن هدف الخطة — لو ناقص رقم، يظهر «—».</div>
    </div>`;
  }

  const PL=[{n:"بلايليست الفطار",k:520,p:38,items:["فول بزيت الزيتون","بيضتين مسلوقتين","عيش بلدي"]},
            {n:"بلايليست الغدا",k:760,p:52,items:["نص كشري","فرخة مشوية","سلطة خضرا"]},
            {n:"بلايليست العشا",k:430,p:34,items:["جبنة قريش","خيار وطماطم","توست سن"]}];
  function playlists(){
    return PL.map(p=>`<div class="np-card">
      <div class="np-pl-h"><div><div class="np-n">${esc(p.n)}</div><div class="np-s">${p.items.length} أكلات · ${AR(p.k)} سعرة · ${AR(p.p)} بروتين</div></div>
      <button class="np-btn p">شغّلها</button></div>
      <div class="np-tr">${p.items.map((x,i)=>`<div class="np-tr-i"><span class="np-num">${i+1}</span><span>${esc(x)}</span><span class="np-eq">✓</span></div>`).join("")}</div>
    </div>`).join("");
  }

  const RC=[{n:"كشري بيتي بالفراخ",lock:0,prog:100,note:"مفتوحة — سجّلتها ٤ مرات",k:620,p:44},
            {n:"فته باللحمة",lock:1,prog:60,note:"هتفتح بعد يومين بروتين كامل",k:780,p:52},
            {n:"مندي فراخ",lock:1,prog:25,note:"هتفتح بعد ٥ أيام تسجيل",k:690,p:48},
            {n:"بامية بالبصل",lock:1,prog:0,note:"هتفتح لما تسجل ٣ أطباق خضار",k:210,p:6}];
  function recipes(){
    return `<div class="np-card" style="margin-bottom:10px"><div class="np-n">وصفاتك</div><div class="np-s">بتتفتح مع التزامك، مش بالفلوس</div></div>`+
      RC.map(r=>`<div class="np-card np-rc ${r.lock?"locked":""}">
        <div class="np-rc-h"><div class="np-n">${r.lock?"🔒 ":""}${esc(r.n)}</div><div class="np-s">${AR(r.k)} سعرة · ${AR(r.p)} بروتين</div></div>
        <div class="np-bar"><i style="width:${r.prog}%;background:${r.lock?"#8C97A8":"#37D39B"}"></i></div>
        <div class="np-s" style="margin-top:5px">${esc(r.note)}</div>
      </div>`).join("");
  }

  const FEAST={"كشري":{k:780,p:32,c:104,f:25},"فته":{k:920,p:48,c:88,f:38},"محشي":{k:640,p:18,c:96,f:22},"مندي":{k:850,p:56,c:78,f:30},"بيتزا":{k:1100,p:40,c:130,f:44}};
  function feast(sel,serv){
    sel=sel||"كشري"; serv=serv||1;
    const f=FEAST[sel]||FEAST["كشري"],k=Math.round(f.k*serv),p=Math.round(f.p*serv);
    return `<div class="np-card">
      <div class="np-n">حاسبة العزومة</div><div class="np-s">اختار الأكلة والكمية، وإحنا نظبط باقي يومك</div>
      <div class="np-chips">${Object.keys(FEAST).map(n=>`<button class="np-chip ${n===sel?"on":""}" data-f="${n}">${n}</button>`).join("")}</div>
      <div class="np-serv"><button class="np-st" data-s="-1">−</button><b>${AR(serv)} حصة</b><button class="np-st" data-s="1">+</button></div>
      <div class="np-big">${AR(k)}<small> سعرة</small></div>
      <div class="np-s" style="text-align:center">بروتين ${AR(p)} · كارب ${AR(Math.round(f.c*serv))} · دهون ${AR(Math.round(f.f*serv))}</div>
      <div class="np-tip">${k>700?`عشان تدخل في هدفك: فطار خفيف (${AR(Math.round(k*0.25))} سعرة) وعشا بروتين من غير كارب.`:"الكمية دي بتدخل في يومك عادي، بس خلي العشا بروتين."}</div>
    </div>`;
  }

  function boss(d){
    const cap=d.targets.sugar||25,hit=d.today.sugar||0,hp=Math.max(0,100-Math.round(100*hit/cap));
    return `<div class="np-card np-boss">
      <div class="np-n">زعيم السكر</div><div class="np-s">الحد ${AR(cap)} جم سكر مضاف في اليوم</div>
      <div class="np-hp"><i style="width:${hp}%"></i></div>
      <div class="np-s" style="margin-top:6px">HP ${hp}% — ${hp>60?"الزعيم لسه واقف":"الزعيم بقى ضعيف"}</div>
      <div class="np-s" style="margin-top:8px">${hit?`${AR(hit)} جم دخلوا النهارده — باقي ${AR(Math.max(0,cap-hit))} جم`:"مفيش سكر مضاف النهارده، الزعيم نايم."}</div>
      <div class="np-hits"><span>بيبسي ٣٣٠ مل = ٣٥ جم</span><span>حلاوة طحينية = ١٨ جم</span><span>عصير مانجا = ٢٨ جم</span></div>
    </div>`;
  }

  function render(el,view,opt){
    opt=opt||{};
    const d=opt.data||{targets:{kcal:2200,P:160,C:220,F:70,sugar:25},today:{kcal:1780,P:122,C:190,F:58,sugar:14},meals:[]};
    const v=view||"rings";
    const segs=[["rings","ماكروز"],["playlists","بلايليست"],["recipes","وصفات"],["feast","عزومة"],["boss","سكر"]];
    if(window.CLIENTPACK) segs.push(["tools","يومي"]);
    const body={rings:()=>rings(d),playlists:()=>playlists(),recipes:()=>recipes(),feast:()=>feast(opt.feast,opt.serv),boss:()=>boss(d),tools:()=>""}[v]();
    el.innerHTML=`<div class="np-wrap">
      <div class="np-seg">
        ${segs.map(([k,n])=>`<button data-v="${k}" class="${k===v?"on":""}">${n}</button>`).join("")}
      </div>
      <div class="np-body">${body}</div>
    </div>`;
    el.querySelectorAll(".np-seg button").forEach(b=>b.onclick=()=>render(el,b.dataset.v,opt));
    if(v==="tools"&&window.CLIENTPACK){
      const tb=el.querySelector(".np-body");
      if(tb) window.CLIENTPACK.data().then(dd=>window.CLIENTPACK.render(tb,"rec",dd)).catch(()=>{});
    }
    el.querySelectorAll("[data-f]").forEach(b=>b.onclick=()=>render(el,"feast",{...opt,feast:b.dataset.f}));
    el.querySelectorAll("[data-s]").forEach(b=>b.onclick=()=>render(el,"feast",{...opt,serv:Math.max(1,(opt.serv||1)+ +b.dataset.s)}));
  }
  function sheet(view){
    const old=document.getElementById("npSheet"); if(old) old.remove();
    const w=document.createElement("div"); w.id="npSheet";
    w.style.cssText="position:fixed;inset:0;z-index:9999;background:#0E1319;color:#E8EEF6;overflow:auto;padding:14px 16px 40px;direction:rtl";
    w.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><b style="font-size:1rem">التغذية</b><button id="npClose" style="border:0;background:transparent;color:inherit;font-size:1.4rem">×</button></div><div id="npHost"></div>';
    document.body.appendChild(w);
    w.querySelector("#npClose").onclick=()=>w.remove();
    const host=w.querySelector("#npHost");
    render(host,view||"rings");
    return data().then(d=>render(host,view||"rings",{data:d}));
  }
  return {data,render,rings,playlists,recipes,feast,boss,sheet};
})();

(function(){
  const css=`
  .np-seg{display:flex;gap:5px;margin-bottom:12px}
  .np-seg button{flex:1;border:1px solid rgba(255,255,255,.1);background:transparent;color:inherit;border-radius:11px;padding:7px 4px;font:inherit;font-size:.72rem;font-weight:700;opacity:.6}
  .np-seg button.on{opacity:1;border-color:#FF6B1A;color:#FFC59B}
  .np-card{background:linear-gradient(180deg,rgba(32,39,52,.92),rgba(23,28,37,.92));border:1px solid rgba(255,255,255,.08);border-radius:18px;padding:14px;margin-bottom:10px}
  .np-n{font-weight:800;font-size:.95rem}
  .np-s{font-size:.72rem;opacity:.7;margin-top:3px;line-height:1.5}
  .np-wrap{min-height:calc(100vh - 78px);display:flex;flex-direction:column}
  .np-body{flex:1;display:flex;flex-direction:column;justify-content:flex-start;padding-bottom:8px}
  .np-ringwrap{position:relative;display:grid;place-items:center;margin:4px 0 10px}
  .np-ringc{position:absolute;text-align:center}
  .np-ringc b{display:block;font-size:1.9rem;font-weight:800}
  .np-ringc small{font-size:.66rem;opacity:.65}
  .np-legend div{display:flex;align-items:center;gap:8px;font-size:.78rem;padding:6px 0;border-top:1px dashed rgba(255,255,255,.07)}
  .np-legend i{width:9px;height:9px;border-radius:3px;display:inline-block}
  .np-legend b{margin-inline-start:auto;font-variant-numeric:tabular-nums}
  .np-tip{margin-top:10px;font-size:.74rem;line-height:1.55;background:rgba(255,107,26,.1);border:1px solid rgba(255,107,26,.25);border-radius:12px;padding:9px 11px;color:#FFC59B}
  .np-pl-h,.np-rc-h{display:flex;justify-content:space-between;align-items:center;gap:8px}
  .np-btn{border:0;border-radius:10px;padding:7px 12px;font:inherit;font-size:.72rem;font-weight:800}
  .np-btn.p{background:linear-gradient(135deg,#FF6B1A,#FFB347);color:#1a0d04}
  .np-tr{margin-top:10px}
  .np-tr-i{display:flex;align-items:center;gap:9px;font-size:.78rem;padding:6px 0;border-top:1px dashed rgba(255,255,255,.07)}
  .np-num{width:18px;height:18px;border-radius:6px;background:rgba(255,255,255,.07);display:grid;place-items:center;font-size:.62rem;opacity:.8}
  .np-eq{margin-inline-start:auto;color:#37D39B;font-weight:800}
  .np-bar{height:6px;border-radius:99px;background:rgba(255,255,255,.09);overflow:hidden;margin-top:9px}
  .np-bar i{display:block;height:100%;border-radius:99px}
  .np-rc.locked{opacity:.8}
  .np-chips{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}
  .np-chip{border:1px solid rgba(255,255,255,.12);background:transparent;color:inherit;border-radius:999px;padding:6px 11px;font:inherit;font-size:.74rem;font-weight:700;opacity:.7}
  .np-chip.on{opacity:1;border-color:#FF6B1A;color:#FFC59B;background:rgba(255,107,26,.1)}
  .np-serv{display:flex;align-items:center;gap:12px;justify-content:center;margin:6px 0}
  .np-serv b{font-size:.9rem}
  .np-st{width:34px;height:34px;border-radius:12px;border:1px solid rgba(255,255,255,.14);background:transparent;color:inherit;font-size:1rem;font-weight:800}
  .np-big{font-size:2rem;font-weight:800;text-align:center;margin-top:4px}
  .np-big small{font-size:.72rem;opacity:.6;font-weight:600}
  .np-boss .np-hp{position:relative;height:22px;border-radius:8px;background:rgba(244,85,107,.18);border:1px solid rgba(244,85,107,.4);overflow:hidden;margin-top:10px}
  .np-hp i{display:block;height:100%;margin-inline-start:auto;background:linear-gradient(90deg,#F4556B,#FFB347)}
  .np-hp span{position:absolute;inset:0;display:grid;place-items:center;font-size:.7rem;font-weight:800}
  .np-hits{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;font-size:.66rem;opacity:.75}
  .np-hits span{border:1px solid rgba(255,255,255,.1);border-radius:999px;padding:4px 8px}
  `;
  const st=document.createElement("style"); st.id="npCss"; st.textContent=css; document.head.appendChild(st);
})();

/* expose to views.js (home nutrition card calls window.NUTRI.sheet) */
window.NUTRI=NUTRI;

/* ---------- entry button on the client home ----------
   The home card can render before this file has run, so the button the home
   template adds may be missing. Add it here if it is absent, and after each
   render, so the pack always has a way in. */
(function mountNutriButton(){
  function add(){
    const hn=document.getElementById("hN");
    if(!hn||document.getElementById("goNutri")) return;
    const head=hn.querySelector(".card-h")||hn;
    const b=document.createElement("button");
    b.className="btn sm"; b.id="goNutri"; b.style.marginTop="8px";
    b.textContent="📊 التغذية الذكية — حلقات وبلايليست وعزومة";
    b.onclick=()=>NUTRI.sheet("rings");
    head.appendChild(b);
  }
  function tick(){ try{ add(); }catch(_){} }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",()=>setTimeout(tick,1500)); else setTimeout(tick,1500);
  setTimeout(tick,3000);
  const _r=window.render;
  if(typeof _r==="function") window.render=function(){ const x=_r.apply(this,arguments); setTimeout(tick,80); return x; };
})();


/* ---- client-pack.js ---- */
;/* ======================================================================
   CLIENT NUTRITION TOOLS — N6 flight recorder, N7 reroute, N8 gates.
   Additive module beside nutrition-pack.js: one more button on the food
   card opens a sheet with three tabs. Egyptian Arabic, client-facing.
     N6 مسجّل الزلات   three taps after a slip, then it names the trigger
     N7 غيّر المسار    restaurant / wedding / travel: the least-damaging order
     N8 البوابات       progress unlocks by criteria, not by the calendar
   Everything reads the client's own rows. A missing value shows "—".
   Slip taps are kept on the device only; nothing is sent anywhere.
   ====================================================================== */
const CLIENTPACK=(function(){
  const AR=n=>String(Math.round(Number(n)||0));
  const pct=(a,b)=>b>0?Math.min(100,Math.round(100*a/b)):0;
  const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const LS="mofit_slips";
  const day=864e5;
  const todayStr=()=>(typeof today==="function")?today():new Date().toISOString().slice(0,10);

  function slips(){ try{return JSON.parse(localStorage.getItem(LS)||"[]");}catch(_){return [];} }
  function saveSlips(v){ try{localStorage.setItem(LS,JSON.stringify(v.slice(-120)));}catch(_){} }

  /* ---------- data ---------- */
  async function data(){
    const out={targets:{kcal:0,P:0,C:0,F:0},today:{kcal:0,P:0,C:0,F:0},days:{},mealsPerDay:3,weights:null};
    try{
      const p=(typeof S!=="undefined"&&(S.plan||S.program))||{};
      out.targets={kcal:+p.kcal||0,P:+p.protein||0,C:+p.carbs||0,F:+p.fat||0};
      out.mealsPerDay=+p.meals||3;
      if(typeof sb!=="undefined"&&typeof S!=="undefined"&&S.me&&S.me.id){
        const from=new Date(Date.now()-20*day).toISOString().slice(0,10);
        const r=await sb.from("meal_items").select("log_date,kcal,protein").eq("client_id",S.me.id).gte("log_date",from);
        (r&&r.data||[]).forEach(m=>{
          const d=m.log_date||""; if(!d) return;
          const x=out.days[d]||(out.days[d]={n:0,kcal:0,P:0});
          x.n++; x.kcal+=+m.kcal||0; x.P+=+m.protein||0;
        });
        const t=out.days[todayStr()]; if(t) out.today={kcal:t.kcal,P:t.P,C:0,F:0};
      }
    }catch(_){}
    return out;
  }

  /* ---------- N6 flight recorder ---------- */
  const TRIG=[["جوع","جوع"],["تعب","تعب"],["برّه البيت","برّه البيت"],["ملل","ملل"],["ضغط","ضغط"],["سهر","سهر"]];
  function recorder(el){
    const list=slips();
    const week=list.filter(s=>Date.now()-new Date(s.at).getTime()<=7*day);
    const counts={}; week.forEach(s=>(s.tags||[]).forEach(t=>counts[t]=(counts[t]||0)+1));
    const top=Object.entries(counts).sort((a,b)=>b[1]-a[1]);
    const topName=top.length?top[0][0]:null;
    el.innerHTML=`<div class="cp-wrap">
      <div class="cp-h"><h2>مسجّل الزلات</h2><small>٣ لمسات بعد أي زلة، وبعد أسبوعين بيقولك السبب الحقيقي</small></div>
      <div class="cp-card">
        <div class="cp-n">إيه اللي حصل؟</div>
        <div class="cp-chips">${TRIG.map(([k])=>`<button class="cp-chip" data-t="${esc(k)}">${esc(k)}</button>`).join("")}</div>
        <div class="cp-note">دوس على اللي حسّيت بيه وقتها. مفيش حكم، مفيش عدّاد ذنب.</div>
      </div>
      ${top.length?`<div class="cp-card" style="border-color:rgba(255,107,26,.45)">
        <div class="cp-n">السبب اللي بيتكرر</div>
        <div class="cp-big">${esc(topName)}</div>
        <div class="cp-note">${AR(top[0][1])} من ${AR(week.length)} زلات في آخر ٧ أيام.${top.length>1?` بعده: ${esc(top[1][0])} (${AR(top[1][1])}).`:""}</div>
        <div class="cp-tip">${tipFor(topName)}</div>
      </div>`:`<div class="cp-card"><div class="cp-n">لسه مفيش زلات مسجلة</div><div class="cp-note">أول ما تحس إن اليوم خرج عن الخطة، سجّلها هنا في ثانيتين.</div></div>`}
      <div class="cp-card">
        <div class="cp-n">آخر ٧ أيام (${AR(week.length)})</div>
        ${week.slice(-8).reverse().map(s=>`<div class="cp-row"><span>${new Date(s.at).toLocaleDateString("ar-EG",{weekday:"short",day:"numeric"})}</span><b>${esc((s.tags||[]).join(" · "))}</b></div>`).join("")||'<div class="cp-note">فاضي.</div>'}
      </div>
      <div class="cp-note">السجل ده على جهازك بس — مش بيتبعت للمدرب ولا بيتحفظ على السيرفر.</div>
    </div>`;
    el.querySelectorAll("[data-t]").forEach(b=>b.onclick=()=>{
      const v=slips(); v.push({at:new Date().toISOString(),tags:[b.dataset.t]}); saveSlips(v); recorder(el);
    });
  }
  function tipFor(t){
    return {
      "جوع":"الجوع مش إرادة ضعيفة — زوّد بروتين الفطار وسيب سناك جاهز في الشنطة.",
      "تعب":"التعب بيخلي الجسم يطلب سريع. لو نايم أقل من ٧ ساعات، النوم أهم من أي دايت.",
      "برّه البيت":"حدّد طلبك قبل ما تدخل — أول حاجة بتتقال هي اللي بتتاكل.",
      "ملل":"الملل بيتقري جوع. اشرب مية وامشي ٥ دقايق قبل ما تفتح التلاجة.",
      "ضغط":"الضغط بيطلب سكر. اكتب اللي مضايقك بدل ما تاكله.",
      "سهر":"السهر بيفتح الأكل. اقفل المطبخ بعد العشا بساعتين."
    }[t]||"سجّل تاني المرة الجاية، والنمط هيبان لوحده.";
  }

  /* ---------- N7 reroute ---------- */
  const ROUTES={
    "مطعم":[{n:"فراخ مشوية + رز",k:620,p:48,f:18,s:"أقل ضرر: بروتين مشوي ورز بدل مكرونة"},
             {n:"كشري (نص)",k:520,p:18,f:12,s:"نص طبق + سلطة، والصوص على الجنب"},
             {n:"مشويات مشكلة",k:780,p:60,f:40,s:"اطلب مشوي من غير عيش، وسيب الطحينة"},
             {n:"بيتزا (٢ قطعة)",k:560,p:22,f:24,s:"قطعتين + سلطة، مفيش مشروب سكري"}],
    "فرح":[{n:"فراخ + سلطات",k:520,p:42,f:16,s:"املا نص الطبق سلطة، وخد البروتين الأول"},
            {n:"لحمة + رز",k:700,p:45,f:28,s:"سيب الحلويات، وده اللي بيوفر ٤٠٠ سعرة"},
            {n:"مكرونة بالبشاميل",k:650,p:22,f:32,s:"نص الكمية، وباقي اليوم بروتين خفيف"}],
    "سفر":[{n:"تونة + عيش",k:380,p:32,f:10,s:"علبة تونة معاك أحسن من أي محطة"},
            {n:"شاورما فراخ",k:600,p:38,f:22,s:"من غير بطاطس ومن غير صوص زيادة"},
            {n:"فول + بيض",k:430,p:26,f:16,s:"فطار مصري كامل وأرخص حاجة في الطريق"}]
  };
  function reroute(el,d,opt){
    opt=opt||{};
    const where=opt.where||"مطعم";
    const list=ROUTES[where];
    const left=Math.max(0,(d.targets.kcal||0)-(d.today.kcal||0));
    const scored=list.map(x=>({...x,fit:left?Math.max(0,left-x.k):0}));
    scored.sort((a,b)=>a.k-b.k);
    const best=scored[0];
    el.innerHTML=`<div class="cp-wrap">
      <div class="cp-h"><h2>غيّر المسار</h2><small>إنت مش لازم تلغي اليوم — نظبطه على اللي قدامك</small></div>
      <div class="cp-chips">${Object.keys(ROUTES).map(k=>`<button class="cp-chip ${k===where?"on":""}" data-w="${esc(k)}">${esc(k)}</button>`).join("")}</div>
      <div class="cp-card" style="border-color:rgba(55,211,155,.45)">
        <div class="cp-n">أقل ضرر النهارده</div>
        <div class="cp-big">${esc(best.n)}</div>
        <div class="cp-note">${AR(best.k)} سعرة · ${AR(best.p)} بروتين — ${esc(best.s)}</div>
        <div class="cp-tip">${d.targets.kcal?`فاضل لك ${AR(left)} سعرة قبل الأكل ده، وبعده ${left-best.k>0?AR(left-best.k)+" سعرة":"مفيش فاضي"} — والعشا يبقى بروتين خفيف.`:"هدفك مش محدد، فالأرقام دي تقديرية."}</div>
      </div>
      <div class="cp-card">
        <div class="cp-n">باقي الاختيارات</div>
        ${scored.slice(1).map(x=>`<div class="cp-row"><span>${esc(x.n)}</span><b>${AR(x.k)} سعرة</b></div>`).join("")}
      </div>
      <div class="cp-note">الأرقام تقديرات للأطباق المصرية الشائعة، مش أرقام المطعم نفسه.</div>
    </div>`;
    el.querySelectorAll("[data-w]").forEach(b=>b.onclick=()=>reroute(el,d,{where:b.dataset.w}));
  }

  /* ---------- N8 gates ---------- */
  function gates(el,d){
    const days=Object.entries(d.days||{});
    const good=days.filter(([,v])=>v.n>=Math.max(1,Math.round(d.mealsPerDay*0.85))).length;
    const proteinDays=days.filter(([,v])=>d.targets.P? v.P>=d.targets.P*0.9 : false).length;
    const G=[
      {t:"٥ أيام تسجيل فوق ٨٥٪",need:5,got:good,unlock:"خطوة السعرات الأولى",why:"التسجيل أول شرط — من غيره أي تعديل بيبقى تخمين."},
      {t:"٧ أيام بروتين قريب من الهدف",need:7,got:proteinDays,unlock:"وجبة حرة في الأسبوع",why:"البروتين هو اللي بيحفظ العضلة وإنت بتنزل."},
      {t:"١٠ أيام وزن متسجل",need:10,got:null,unlock:"تعديل الخطة",why:"من غير وزن مش هنعرف إذا كانت الخطة شغالة."}
    ];
    el.innerHTML=`<div class="cp-wrap">
      <div class="cp-h"><h2>البوابات</h2><small>التقدم بيتفتح بالشروط، مش بالتقويم — عشان تعرف خطوتك الجاية دايمًا</small></div>
      ${G.map((g,i)=>{
        const p=g.got==null?null:pct(g.got,g.need);
        const open=p!=null&&p>=100;
        return `<div class="cp-card" style="border-color:${open?"rgba(55,211,155,.5)":"rgba(255,255,255,.09)"}">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <div class="cp-n">${esc(g.t)}</div>
            <div style="font-size:.72rem;font-weight:800;color:${open?"#37D39B":"rgba(255,255,255,.6)"}">${g.got==null?"—":AR(g.got)+"/"+AR(g.need)}</div>
          </div>
          <div class="cp-bar"><i style="width:${p||0}%;background:${open?"#37D39B":"#FF6B1A"}"></i></div>
          <div class="cp-note">${esc(g.why)}</div>
          <div class="cp-tip" style="margin-top:8px">${open?"اتفتحت — الجاي: "+esc(g.unlock):"لسه مقفولة — بتفتح لما الشرط يكمل"}</div>
        </div>`;
      }).join("")}
      <div class="cp-note">محسوبة من سجل تسجيلك الحقيقي في آخر ٢٠ يوم. البوابة الثالثة محتاجة سجل الوزن، ولو مش موجود بتفضل «—».</div>
    </div>`;
  }

  /* ---------- sheet ---------- */
  const TABS={rec:["الزلات",recorder],route:["المسار",null],gates:["البوابات",null]};
  function render(el,view,d){
    const v=view||"rec";
    el.innerHTML=`<div class="cp-wrap"><div class="cp-seg">
      <button data-v="rec" class="${v==="rec"?"on":""}">الزلات</button>
      <button data-v="route" class="${v==="route"?"on":""}">المسار</button>
      <button data-v="gates" class="${v==="gates"?"on":""}">البوابات</button>
    </div><div id="cpBody"></div></div>`;
    const body=el.querySelector("#cpBody");
    if(v==="rec") recorder(body); else if(v==="route") reroute(body,d||{}); else gates(body,d||{});
    el.querySelectorAll("[data-v]").forEach(b=>b.onclick=()=>render(el,b.dataset.v,d));
  }
  function sheet(view){
    const old=document.getElementById("cpSheet"); if(old) old.remove();
    const w=document.createElement("div"); w.id="cpSheet";
    w.style.cssText="position:fixed;inset:0;z-index:9999;background:#0E1319;color:#E8EEF6;overflow:auto;padding:14px 16px 40px;direction:rtl";
    w.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><b style="font-size:1rem">يومي</b><button id="cpClose" style="border:0;background:transparent;color:inherit;font-size:1.4rem">×</button></div><div id="cpHost"></div>';
    document.body.appendChild(w);
    w.querySelector("#cpClose").onclick=()=>w.remove();
    const host=w.querySelector("#cpHost");
    render(host,view||"rec",{targets:{kcal:0,P:0},today:{kcal:0,P:0},days:{},mealsPerDay:3});
    return data().then(d=>render(host,view||"rec",d));
  }
  return {data,render,recorder,reroute,gates,sheet,slips};
})();

(function(){
  const css=`
  .cp-wrap{padding-bottom:16px}
  .cp-h h2{margin:0 0 4px;font-size:1.05rem}
  .cp-h small{font-size:.72rem;opacity:.7;display:block;margin-bottom:10px}
  .cp-seg{display:flex;gap:6px;margin:0 0 12px}
  .cp-seg button{flex:1;border:1px solid rgba(255,255,255,.12);background:transparent;color:inherit;border-radius:12px;padding:8px 6px;font:inherit;font-size:.78rem;font-weight:700;opacity:.65}
  .cp-seg button.on{opacity:1;border-color:#FF6B1A;color:#FFC59B;background:rgba(255,107,26,.1)}
  .cp-card{background:linear-gradient(180deg,rgba(32,39,52,.92),rgba(23,28,37,.92));border:1px solid rgba(255,255,255,.08);border-radius:18px;padding:14px;margin-bottom:10px}
  .cp-n{font-weight:800;font-size:.95rem}
  .cp-note{font-size:.72rem;opacity:.7;margin-top:6px;line-height:1.55}
  .cp-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
  .cp-chip{border:1px solid rgba(255,255,255,.12);background:transparent;color:inherit;border-radius:999px;padding:7px 12px;font:inherit;font-size:.76rem;font-weight:700;opacity:.8}
  .cp-chip.on{border-color:#FF6B1A;color:#FFC59B;background:rgba(255,107,26,.12);opacity:1}
  .cp-big{font-size:1.6rem;font-weight:800;margin-top:6px}
  .cp-tip{margin-top:10px;font-size:.74rem;line-height:1.55;background:rgba(255,107,26,.1);border:1px solid rgba(255,107,26,.25);border-radius:12px;padding:9px 11px;color:#FFC59B}
  .cp-row{display:flex;justify-content:space-between;gap:10px;font-size:.78rem;padding:7px 0;border-top:1px dashed rgba(255,255,255,.07)}
  .cp-row b{font-variant-numeric:tabular-nums}
  .cp-bar{height:7px;border-radius:99px;background:rgba(255,255,255,.09);overflow:hidden;margin-top:9px}
  .cp-bar i{display:block;height:100%;border-radius:99px}
  `;
  const st=document.createElement("style"); st.id="cpCss"; st.textContent=css; document.head.appendChild(st);
})();

/* expose for the client tools entry point */
window.CLIENTPACK=CLIENTPACK;


/* ---- ironink.js ---- */
;/* MO FIT Iron & Ink: hand-drawn icons + effects switch. Remove the <script> to revert. */
(function(){
  var d=document.documentElement; d.classList.add('ii');
  /* theme: localStorage ii-theme = dark (default) | light | auto (follow phone) */
  function applyTheme(){var pref=localStorage.getItem('ii-theme')||'dark',mq=window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches;var dark=pref==='dark'||(pref==='auto'&&mq);d.classList.toggle('ii-dark',dark);d.classList.toggle('ii-light',!dark);var b=document.getElementById('ii-darkbase');if(b)b.media=dark?'all':'not all';}
  window.iiTheme=function(v){localStorage.setItem('ii-theme',v);applyTheme();};applyTheme();
  if(window.matchMedia)matchMedia('(prefers-color-scheme: dark)').addEventListener('change',applyTheme);
  if((navigator.deviceMemory&&navigator.deviceMemory<=2)||(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=2)||localStorage.getItem('ii-lite')==='1') d.classList.add('ii-lite');
  var f=document.createElement('div');f.style.cssText='position:absolute;width:0;height:0;overflow:hidden';
  f.innerHTML='<svg width="0" height="0"><defs><filter id="iiRough"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="7"/><feDisplacementMap in="SourceGraphic" scale="1.3"/></filter></defs></svg>';
  (document.body||d).appendChild(f);
  var P={home:'M3.5 11.2L12 3.6l8.6 7.8M5.6 10v9.8h4.6v-5.6h3.6v5.6h4.6V10',
  train:'M2.5 9.5v5M5.5 6.5v11M18.5 6.5v11M21.5 9.5v5M5.5 12h13',
  food:'M7 3v7.5c0 1.7 3.6 1.7 3.6 0V3M8.8 10.6V21M16.5 21V3c-2.6 1.6-3.6 5-3.6 8.2h3.6',
  habits:'M12 3.2a8.8 8.8 0 10.1 0M7.8 12.4l2.9 2.9 5.4-6',
  body:'M3 20.5h18M6.5 16.5l4-5 3 2.8 5-7M17 7.3h3.2v3.2',
  form:'M12 7.2a2.4 2.4 0 100-4.8 2.4 2.4 0 000 4.8M12 8v6.2M6.5 11l5.5-3 5.5 3M9 21l3-6.8 3 6.8',
  clients:'M9 11a3.2 3.2 0 100-6.4A3.2 3.2 0 009 11M3 20c0-3.4 2.7-6 6-6s6 2.6 6 6M16.5 4.8a3 3 0 010 5.8M21 20c0-2.5-1.3-4.5-3.3-5.4',
  videos:'M4 6.5h16a1 1 0 011 1v9a1 1 0 01-1 1H4a1 1 0 01-1-1v-9a1 1 0 011-1M10 9.6v4.8l4.4-2.4z',
  setup:'M12 15a3 3 0 100-6 3 3 0 000 6M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1',
  supps:'M8 4h8l-1 4H9zM7 8h10v12H7zM7 13h10'};
  function mk(dd){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path class="ii-a" pathLength="1" d="'+dd+'"/><path class="ii-b" pathLength="1" d="'+dd+'"/></svg>';}
  try{ if(typeof ICON==='object') for(var k in P) ICON[k]=mk(P[k]); }catch(e){}

  /* hook API for per-screen signature moments: IIfx.register('home', function(main){ if(main.querySelector('[data-ii=home]'))return; ... }) ; fns must be idempotent */
  var IIfx=window.IIfx={h:{},register:function(tab,fn){(IIfx.h[tab]=IIfx.h[tab]||[]).push(fn);IIfx.run();},
    run:function(){var m=document.getElementById('main');if(!m||typeof S==='undefined')return;var l=(IIfx.h[S.tab]||[]).concat(IIfx.h['*']||[]);l.forEach(function(fn){try{fn(m)}catch(e){console.warn('ii',e)}});},
    count:function(el,to,ms){ms=ms||1300;var t0=performance.now();(function f(){var p=Math.min(1,(performance.now()-t0)/ms),v=Math.round(to*(1-Math.pow(1-p,3)));el.textContent=to>=1000?v.toLocaleString('en'):v;if(p<1)requestAnimationFrame(f)})()}};
  function watch(){var m=document.getElementById('main');if(!m){return setTimeout(watch,400)}new MutationObserver(function(){clearTimeout(IIfx._t);IIfx._t=setTimeout(IIfx.run,80)}).observe(m,{childList:true,subtree:true});IIfx.run();}
  watch();
})();
/* Iron & Ink — AI chat: "signal" stage inside the chat card. Two wires run into a live core;
   while the assistant is typing (the app's own dots indicator) the stage speeds up and بيفكر… appears.
   Idempotent (data-ii-ai). Decorative only; wrapped so reduced-motion/ii-lite still it. */
(function(){
  if(!window.IIfx) return;
  var SPARK="M170 20l2.6 7 7 2.6-7 2.6-2.6 7-2.6-7-7-2.6 7-2.6z";
  function stage(){
    return '<div class="ii-ai-stage" data-ii-ai><svg viewBox="0 0 340 64" role="img" aria-label="المساعد الذكي">'
      +'<path class="ii-ai-wire" d="M6 32h128"/>'
      +'<path class="ii-ai-pulse" d="M6 32h128"/>'
      +'<path class="ii-ai-wire" d="M334 32H206"/>'
      +'<path class="ii-ai-pulse" style="animation-delay:1.3s" d="M334 32H206"/>'
      +'<circle class="ii-ai-shock" cx="170" cy="32" r="16"/>'
      +'<circle class="ii-ai-core" cx="170" cy="32" r="15"/>'
      +'<g class="ii-ai-orbit"><circle cx="170" cy="10" r="2.6"/><circle cx="170" cy="54" r="2.2" opacity=".8"/></g>'
      +'<path class="ii-ai-spark" d="'+SPARK+'"/>'
      +'<text class="ii-ai-think" x="170" y="62" text-anchor="middle">بيفكر…</text>'
      +'</svg></div>';
  }
  IIfx.register("ai",function(main){
    var card=main.querySelector(".aich-card"); if(!card||card.hasAttribute("data-ii-ai")) return;
    var head=card.querySelector(".card-h"); if(!head) return;
    card.setAttribute("data-ii-ai","1");
    var t=document.createElement("template"); t.innerHTML=stage();
    var st=t.content.firstChild; head.insertAdjacentElement("afterend",st);
    var L=card.querySelector("#aichL");
    if(L) new MutationObserver(function(){
      st.classList.toggle("live",!!L.querySelector(".aich-dots"));
    }).observe(L,{childList:true,subtree:true});
  });
})();

;/* MO FIT Iron & Ink: body scanner overlay on the Digital Twin figure. Decorative, reads nothing. */
(function(){
  if(!window.IIfx) return;
  /* landmark heights as % of the 200x300 twin figure: neck, chest, waist, hips, thigh */
  var L=[[19,.0],[27,.4],[40,.8],[51,1.2],[63,1.6]];
  IIfx.register('body',function(main){
    var svg=main.querySelector('.twin-svg'); if(!svg) return;
    var host=svg.parentElement; if(!host||host.querySelector('[data-ii-body]')) return;
    host.classList.add('ii-scanhost');
    var h='<div class="ii-scan" data-ii-body="1" aria-hidden="true"><i class="ii-br a"></i><i class="ii-br b"></i><i class="ii-br c"></i><i class="ii-br d"></i>'+
      '<i class="ii-grid ii-fx"></i><i class="ii-laser ii-fx"></i>';
    L.forEach(function(p,i){var side=i%2?'left:20%':'left:80%';h+='<i class="ii-pt ii-fx" style="top:'+p[0]*0.99+'%;'+side+';--w:'+(p[1]*.6+.2).toFixed(2)+'s"></i>';});
    h+='</div>';
    host.insertAdjacentHTML('beforeend',h);
  });
})();

;/* MO FIT Iron & Ink: Food "macro plate". Three rings (protein, carbs, fat) on a plate + kcal left. Reads DOM + targets() only. */
(function(){
  if(!window.IIfx) return;
  function n(s){return parseFloat(String(s||'').replace(/,/g,'').replace(/[^\d.\-]/g,''))||0}
  var C={P:['#FF6B1A','#FFC878'],C:['#5b6cff','#9fb0ff'],F:['#e8edf5','#8C97A8']};
  function arc(r,p,id,c){var L=2*Math.PI*r;p=Math.max(0,Math.min(1,p));
    return '<circle cx="75" cy="75" r="'+r+'" fill="none" class="iif-trk" stroke-width="8"/><circle class="iif-arc" cx="75" cy="75" r="'+r+'" fill="none" stroke="url(#'+id+')" stroke-width="8" stroke-linecap="round" stroke-dasharray="'+L.toFixed(1)+'" stroke-dashoffset="'+L.toFixed(1)+'" transform="rotate(-90 75 75)" style="--k:'+(L*(1-p)).toFixed(1)+'"/>';}
  IIfx.register('food',function(main){
    var card=main.querySelector('#fTot'); if(!card) return;
    var rows=card.querySelectorAll('.macro'); if(rows.length<3) return;
    var v=[],t=[]; rows.forEach(function(r,i){ var sp=r.querySelectorAll('.between>span'); var b=r.querySelector('b.num'); v[i]=n(b&&b.textContent); t[i]=n(r.querySelector('.muted')&&r.querySelector('.muted').textContent); });
    var kt=0; try{ kt=Math.round(targets(S.client,typeof shownDayType==="function"?shownDayType(S.client):undefined).kcal||0); }catch(e){}
    var sm=card.querySelector('h2 small'), smTxt=sm?(sm.textContent||''):'', hasLeft=/[0-9٠-٩]/.test(smTxt), left=hasLeft?n(smTxt):0;
    var sig=[v.join(','),t.join(','),left].join('|'), cur=card.querySelector('[data-ii-food]');
    if(cur&&cur.getAttribute('data-sig')===sig) return;
    if(cur) cur.remove();
    var pc=t.map(function(x,i){return x>0?v[i]/x:0});
    var uid='f'+Math.floor(Math.random()*1e5);
    var s='<svg viewBox="0 0 150 150" aria-hidden="true" focusable="false"><defs>'+['P','C','F'].map(function(k,i){return '<linearGradient id="iif'+k+uid+'" x1="0" x2="1"><stop offset="0" stop-color="'+C[k][0]+'"/><stop offset="1" stop-color="'+C[k][1]+'"/></linearGradient>'}).join('')+'</defs>'
      +'<circle class="iif-dish" cx="75" cy="75" r="72"/><circle class="iif-rim ii-fx" cx="75" cy="75" r="68" fill="none" stroke="rgba(255,180,90,.28)" stroke-dasharray="2 6"/>'
      +arc(58,pc[0],'iifP'+uid)+arc(45,pc[1],'iifC'+uid)+arc(32,pc[2],'iifF'+uid)+'</svg>';
    var box=document.createElement('div'); box.className='ii-food'; box.setAttribute('data-ii-food','1'); box.setAttribute('data-sig',sig);
    var names=['بروتين','كارب','دهون'], cols=['#FF6B1A','#5b6cff','#e8edf5'];
    box.innerHTML='<div class="iif-plate">'+s+'<div class="iif-mid">'+(hasLeft?'<b class="cnt">0</b><small>kcal باقي</small>':'<b class="cnt">—</b><small>مفيش هدف</small>')+'</div></div><div class="iif-leg">'+names.map(function(nm,i){return '<div><i style="background:'+cols[i]+'"></i>'+nm+'<em>'+Math.round(pc[i]*100)+'%</em></div>'}).join('')+'</div>';
    var h=card.querySelector('.card-h'); if(h&&h.nextSibling) card.insertBefore(box,h.nextSibling); else card.appendChild(box);
    card.classList.add('ii-has');
    var el=box.querySelector('.cnt'); if(el&&hasLeft){ var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches; if(reduce||document.documentElement.classList.contains('ii-lite')) el.textContent=left.toLocaleString('en'); else IIfx.count(el,left); }
  });
})();

;/* MO FIT Iron & Ink: Form Lab gauge. Latest score is read from the rendered scan list. No writes. */
(function(){
  if(!window.IIfx) return;
  var ARC=157; /* length of the half circle r=50 */
  function latest(main){
    var s=main.querySelector('#flScans .fl-row .fl-score'); if(!s) return null;
    var t=(s.textContent||'').replace(/[٠-٩]/g,function(d){return '٠١٢٣٤٥٦٧٨٩'.indexOf(d)}).replace(/[^0-9]/g,'');
    var n=parseInt(t,10); return isNaN(n)?null:Math.max(0,Math.min(100,n));
  }
  function build(n){
    var has=n!==null, p=has?n/100:0, rot=-90+180*p;
    var ticks=''; for(var i=0;i<=10;i++){var a=Math.PI*(1-i/10), c=Math.cos(a), s=Math.sin(a); ticks+='<line class="ii-tick" x1="'+(70+c*60).toFixed(1)+'" y1="'+(76-s*60).toFixed(1)+'" x2="'+(70+c*64).toFixed(1)+'" y2="'+(76-s*64).toFixed(1)+'"/>';}
    var g='<div class="ii-g"><svg viewBox="0 0 140 112" aria-hidden="true"><defs><linearGradient id="iiGg" x1="0" x2="1"><stop offset="0" stop-color="#f43f5e"/><stop offset=".5" stop-color="#FFB347"/><stop offset="1" stop-color="#3ddc84"/></linearGradient></defs>'+
      '<path class="ii-trk" d="M20 76a50 50 0 01100 0" pathLength="1"/><path class="ii-arc" d="M20 76a50 50 0 01100 0" pathLength="1" style="--iik:'+(1-p).toFixed(3)+'"/>'+ticks+
      '<g class="ii-nd" style="--iir:'+rot.toFixed(1)+'deg"><path d="M70 76L70 34" style="stroke:var(--iix,#F4F1EA)" stroke-width="3" stroke-linecap="round"/></g><circle cx="70" cy="76" r="6" fill="#FF6B1A"/>'+
      '<text class="ii-num" x="70" y="108" text-anchor="middle">'+(has?'0':'--')+'</text></svg><div class="ii-cap">'+(has?'آخر سكور فورم من 100':'لسه مفيش تحليل. صوّر أول مجموعة')+'</div></div>';
    var a='<div class="ii-a"><svg viewBox="0 0 140 110" aria-hidden="true"><g class="ii-bodyg ii-fx"><path class="ii-bar" d="M34 24h72"/>'+
      '<circle class="ii-body" cx="70" cy="14" r="7"/><path class="ii-body" d="M70 21V52L48 70L56 100M70 52L90 68L82 100"/></g>'+
      '<path class="ii-ang" d="M62 58a14 14 0 00-8 8"/><path class="ii-ang" d="M70 30V50" stroke-dasharray="2 4"/>'+
      '<circle class="ii-jt ii-fx" cx="48" cy="70" r="3.6"/><circle class="ii-jt ii-fx" cx="70" cy="52" r="3.6" style="animation-delay:.3s"/><circle class="ii-jt ii-fx" cx="90" cy="68" r="3.6" style="animation-delay:.6s"/></svg>'+
      '<div class="ii-cap">زوايا ركبة · ورك · ضهر</div></div>';
    return g+a;
  }
  function paint(box,n){
    var sc=box.querySelector('.ii-num'); if(!sc||n===null) return;
    if(sc.getAttribute('data-done')==='1') return;
    sc.setAttribute('data-done','1');
    /* IIfx.count writes textContent on the element: works on SVG text */
    IIfx.count(sc,n,1300);
  }
  IIfx.register('form',function(main){
    var hero=main.querySelector('#flModeBody .card.hero'); if(!hero) return;
    var n=latest(main), key=n===null?'none':String(n);
    var old=hero.querySelector('[data-ii-form]');
    if(old&&old.getAttribute('data-k')===key) return;
    if(old) old.remove();
    var box=document.createElement('div'); box.className='ii-fgauge on'; box.setAttribute('data-ii-form','1'); box.setAttribute('data-k',key);
    box.innerHTML=build(n); hero.appendChild(box); paint(box,n);
  });
  /* score sheet (opened outside #main): glow the existing ring number, nothing moved */
  new MutationObserver(function(){
    var r=document.querySelector('.fl-hero-score svg'); if(r&&!r.classList.contains('ii-sc')) r.classList.add('ii-sc');
  }).observe(document.body,{childList:true,subtree:true});
})();

;/* MO FIT Iron & Ink: Habits streak flame. Reads only the rendered heat grid. No writes. */
(function(){
  if(!window.IIfx) return;
  function streakOf(root){
    var cells=[].slice.call(root.querySelectorAll('.heat i'));
    if(!cells.length) return null;
    var lg=function(c){return /\bl[1-4]\b/.test(c.className)};
    var ti=cells.findIndex(function(c){return c.classList.contains('today')});
    var last=ti>=0?ti:cells.length-1;
    var run=0,best=0,i;
    for(i=0;i<=last;i++){ if(lg(cells[i])){run++;best=Math.max(best,run)}else run=0; }
    var cur=0; i=last;
    if(!lg(cells[i])) i--;            /* today not logged yet: streak still alive from yesterday */
    for(;i>=0&&lg(cells[i]);i--) cur++;
    return {cur:cur,best:best,todayDone:lg(cells[last])};
  }
  var SVG='<svg viewBox="0 0 54 64" aria-hidden="true"><defs><linearGradient id="iiFg" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#E5500A"/><stop offset=".6" stop-color="#FF8A2A"/><stop offset="1" stop-color="#FFD58A"/></linearGradient></defs>'+
   '<g class="ii-fl-body"><path d="M27 3c2 14 20 19 20 38a20 20 0 01-40 0c0-9 4-14 8-18 1 7 4 10 8 11-2-11-1-19 4-31z" fill="url(#iiFg)" style="stroke:var(--iix,#F4F1EA)" stroke-opacity=".55" stroke-width="1.2" stroke-linejoin="round"/>'+
   '<path class="ii-fl-in" d="M27 30c1 8 11 11 11 21a11 11 0 01-22 0c0-5 2-8 5-10 1 4 2 6 4 6-1-6 0-11 2-17z" fill="#FFE9B8" opacity=".88"/></g></svg>';
  IIfx.register('habits',function(main){
    var hero=main.querySelector('.hb-hero .hb-hero-txt'), heat=main.querySelector('.heat');
    if(!hero||!heat) return;
    var s=streakOf(main); if(!s) return;
    var old=hero.querySelector('[data-ii-habits]');
    var key=s.cur+'/'+s.best+'/'+s.todayDone;
    if(old&&old.getAttribute('data-k')===key) return;
    if(old) old.remove();
    var on=s.cur>0, el=document.createElement('div');
    el.setAttribute('data-ii-habits','1'); el.setAttribute('data-k',key);
    el.className='ii-streak '+(on?'on':'off');
    var em=''; if(on) for(var i=0;i<5;i++) em+='<i class="ii-em ii-fx" style="--x:'+(-10+i*5)+'px;--d:'+(2+i*.4).toFixed(1)+'s;--w:'+(i*.45).toFixed(2)+'s;margin-left:'+(-8+i*4)+'px"></i>';
    var lab=on?(s.cur===1?'يوم التزام':s.cur===2?'يومين التزام':s.cur<11?'أيام التزام':'يوم التزام')+' ورا بعض':'الشعلة مطفية';
    var sub=on?(s.todayDone?'النهارده اتسجّل، وأطول سلسلة ليك '+s.best:'سجّل النهارده عشان الشعلة تفضل '+(s.cur>=s.best?'وتكسر رقمك':'مولّعة')):'سجّل النهارده وابدأ سلسلة جديدة';
    el.innerHTML='<div class="ii-flame">'+SVG+em+'</div><div class="ii-fl-t"><div class="ii-fl-n"><b>'+s.cur+'</b><span>'+lab+'</span></div><small>'+sub+'</small></div>';
    hero.appendChild(el);
    if(on) IIfx.count(el.querySelector('.ii-fl-n b'),s.cur,900);
  });
})();

;/* MO FIT Iron & Ink: Home "barbell of the day". Loads one plate pair per daily goal (workout, food, steps). Reads DOM only. */
(function(){
  if(!window.IIfx) return;
  var NS='http://www.w3.org/2000/svg';
  function num(s){return +(String(s||'').replace(/[^\d.]/g,''))||0}
  function read(main){
    var hero=main.querySelector('.card.hero');
    var train=!!(hero&&hero.querySelector('.hero-body'));
    var hasTrain=train;
    var tdone=false;
    var td=main.querySelector('#hToday'); if(td&&td.textContent.trim().length>0) tdone=true;
    var food=0,hn=main.querySelector('#hN svg');
    if(hn){var m=(hn.textContent||'').replace(/,/g,'').match(/(\d+)\D+?(\d+)/); if(m&&+m[2]>0) food=+m[1]/+m[2];}
    var steps=0,sn=main.querySelector('.stp-n');
    if(sn){var nums=(sn.textContent||'').replace(/,/g,'').match(/\d+/g)||[]; if(nums.length>=2&&+nums[1]>0) steps=+nums[0]/+nums[1];}
    return {hasTrain:hasTrain,t:hasTrain?(tdone?1:0):1,f:food,s:steps};
  }
  function plate(x,h,w,cls,sx,d,cx){return '<g class="iih-pl '+cls+'" style="animation-delay:'+d+'s;--sx:'+sx+'px"><rect x="'+x+'" y="'+(35-h/2)+'" width="'+w+'" height="'+h+'" rx="4" fill="none" stroke="rgba(255,255,255,.4)"/></g>';}
  function build(st){
    var hs=[58,46,34], states=[st.t>=1,st.f>=.9,st.s>=.9], g='';
    for(var i=0;i<3;i++){
      var c=states[i]?'on':'off', xl=34+i*17, xr=340-34-i*17-12;
      g+=plate(xl,hs[i],12,c,-60,.3+i*.25)+plate(xr,hs[i],12,c,60,.3+i*.25);
    }
    return '<svg viewBox="0 0 340 70" aria-hidden="true" focusable="false"><defs><linearGradient id="iihSt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8edf5"/><stop offset=".5" stop-color="#7d8798"/><stop offset="1" stop-color="#3a4252"/></linearGradient><linearGradient id="iihOp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFC878"/><stop offset="1" stop-color="#E5500A"/></linearGradient></defs>'
      +'<rect class="iih-bar" x="6" y="32" width="328" height="6" rx="3"/>'
      +'<g class="ii-fx"><path class="iih-pulse" d="M6 35H100l8-20 12 42 10-22H334" fill="none" stroke="#FFB347" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" pathLength="400"/>'
      +'<circle class="iih-shock" cx="52" cy="35" r="20"/><circle class="iih-shock" style="animation-delay:2.2s" cx="288" cy="35" r="20"/></g>'+g+'</svg>';
  }
  IIfx.register('home',function(main){
    var hero=main.querySelector('.card.hero'); if(!hero) return;
    var st=read(main), sig=[st.t>=1,st.f>=.9,st.s>=.9].join(), cur=hero.querySelector('[data-ii-home]');
    if(cur&&cur.getAttribute('data-sig')===sig) return;
    if(cur) cur.remove();
    var box=document.createElement('div'); box.className='ii-home'; box.setAttribute('data-ii-home','1'); box.setAttribute('data-sig',sig);
    var n=[st.t>=1,st.f>=.9,st.s>=.9].filter(Boolean).length;
    var names=[st.hasTrain?'تمرين':'راحة','أكل','خطوات'];
    box.innerHTML=build(st)+'<div class="iih-leg">'+[st.t>=1,st.f>=.9,st.s>=.9].map(function(o,i){return '<span class="'+(o?'on':'')+'"><i></i>'+names[i]+'</span>'}).join('')+'</div><p class="iih-cap">رفعة النهارده: <b>'+n+'</b> من <b>3</b> طبقات</p>';
    var h=hero.querySelector('.card-h'); if(h&&h.nextSibling) hero.insertBefore(box,h.nextSibling); else hero.appendChild(box);
  });
})();

;/* Iron & Ink — public Prices: spinning weight-plate medallion per tier card (b=10, s=20, v=25 KG)
   + forged corner notch. Additive, idempotent (data-ii-price). Watches the pre-login pane itself
   (it lives outside #main, so the shared IIfx watcher does not see it). */
(function(){
  var KG={"t-b":10,"t-s":20,"t-v":25};
  var GRAD={"t-b":["#e8edf5","#7d8798","#3a4252"],"t-s":["#FFC878","#E5500A","#7a2a04"],"t-v":["#FFE9A8","#E5A93B","#6b4a08"]};
  function plate(tier,uid){
    var kg=KG[tier]||10, g=GRAD[tier]||GRAD["t-b"], id="iiPl"+uid;
    return '<span class="ii-plate" aria-hidden="true"><svg viewBox="0 0 100 100">'
      +'<defs><radialGradient id="'+id+'" cx=".35" cy=".3" r="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/>'
      +'<stop offset=".4" stop-color="'+g[1]+'"/><stop offset="1" stop-color="'+g[2]+'"/></radialGradient></defs>'
      +'<g class="ii-plate-disk"><circle cx="50" cy="50" r="46" fill="url(#'+id+')" stroke="rgba(255,255,255,.4)"/>'
      +'<circle cx="50" cy="50" r="36" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="2"/>'
      +'<circle cx="50" cy="50" r="9" fill="#0d0f14" stroke="rgba(255,255,255,.4)"/>'
      +'<text x="50" y="31" text-anchor="middle" font-size="14" fill="rgba(0,0,0,.65)">'+kg+'</text>'
      +'<text x="50" y="82" text-anchor="middle" font-size="12" fill="rgba(0,0,0,.65)" transform="rotate(180 50 50)">KG</text>'
      +'</g></svg></span>';
  }
  var n=0;
  function deco(){
    document.querySelectorAll("#plansPane .pq-card").forEach(function(card){
      if(card.hasAttribute("data-ii-price")) return;
      card.setAttribute("data-ii-price","1");
      var tier=(card.className.match(/t-(\w)/)||[])[0], h=card.querySelector(".pq-h");
      if(h&&tier){ var t=document.createElement("template"); t.innerHTML=plate(tier,(++n).toString(36)); h.insertBefore(t.content.firstChild,h.firstChild); }
      var notch=document.createElement("i"); notch.className="ii-notch"; notch.setAttribute("aria-hidden","true");
      card.appendChild(notch);
    });
  }
  function boot(){
    var lv=document.getElementById("loginView"); if(!lv) return setTimeout(boot,400);
    new MutationObserver(function(){ deco(); }).observe(lv,{subtree:true,childList:true});
    deco();
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",boot); else boot();
})();

;/* Iron & Ink — Coach Radar: live radar stage inside the cockpit card.
   Data: ckpRows() (cockpit.js) buckets -> blips; top 3 urgent rows -> side list.
   Idempotent via data-ii-radar; decorative motion wrapped so ii-lite/reduced-motion kill it. */
(function(){
  if(!window.IIfx) return;
  function hash(s){ s=String(s||""); var h=0; for(var i=0;i<s.length;i++){ h=(h*31+s.charCodeAt(i))>>>0; } return h; }
  function clip(t,n){ t=String(t||""); return t.length>n?t.slice(0,n-1)+"…":t; }
  function svg(rows){
    var blips="",i,r,h,ang,rad,x,y;
    for(i=0;i<rows.length&&i<14;i++){
      r=rows[i]; h=hash(r.c&&r.c.id||i); ang=(h%360)*Math.PI/180; rad=24+(h%56);
      x=(100+rad*Math.cos(ang)).toFixed(1); y=(102+rad*Math.sin(ang)).toFixed(1);
      blips+='<circle class="ii-radar-blip ii-b-'+(r.bucket||"green")+(r.bucket==="red"?" hot":r.bucket==="new"?" new":"")+'" cx="'+x+'" cy="'+y+'" r="'+(r.bucket==="red"?5:4.2)+'"/>';
    }
    var urgent=rows.filter(function(r){return r.bucket==="red"||r.bucket==="new";}).slice(0,3);
    var list="";
    if(urgent.length){
      list+='<text class="ii-radar-h" x="330" y="34" text-anchor="end">مين محتاجك دلوقتي</text>';
      urgent.forEach(function(r,i){
        var yy=62+i*30, nm=clip((r.c&&(r.c.full_name||r.c.email)||"").split(" ")[0],12),
            al=clip(r.a&&r.a[0]?r.a[0].text:"",24);
        list+='<circle class="ii-b-'+r.bucket+'" cx="330" cy="'+(yy-4)+'" r="3.6"/>'
             +'<text class="ii-radar-txt" x="318" y="'+yy+'" text-anchor="end">'+nm+'</text>'
             +'<text class="ii-radar-dim" x="330" y="'+(yy+14)+'" text-anchor="end">'+al+'</text>';
      });
    } else if(rows.length){
      list+='<text class="ii-radar-h" x="330" y="34" text-anchor="end">الرادار نضيف</text>'
           +'<text class="ii-radar-dim" x="330" y="58" text-anchor="end">كل العملاء على المسار ✅</text>';
    }
    var empty=rows.length?"":'<text class="ii-radar-empty" x="100" y="106" text-anchor="middle">مفيش إشارات لسه</text>';
    return '<div class="ii-radar-stage" data-ii-radar><svg viewBox="0 0 340 210" role="img" aria-label="رادار الكوتش">'
      +'<defs><linearGradient id="iiSw" x1="0" x2="1"><stop class="ii-sweep-stop" offset="0" stop-opacity="0"/><stop class="ii-sweep-stop" offset="1" stop-opacity=".55"/></linearGradient></defs>'
      +'<circle class="ii-radar-face" cx="100" cy="102" r="90"/>'
      +'<circle class="ii-radar-ring" cx="100" cy="102" r="60"/><circle class="ii-radar-ring" cx="100" cy="102" r="30"/>'
      +'<path class="ii-radar-cross" d="M10 102h180M100 12v180"/>'
      +'<g class="ii-radar-sweep"><path d="M100 102L100 12A90 90 0 0 1 190 102z" fill="url(#iiSw)"/></g>'
      +blips+empty+list+'</svg></div>';
  }
  IIfx.register("cockpit",function(main){
    var card=main.querySelector(".card"); if(!card||card.hasAttribute("data-ii-radar")) return;
    var head=card.querySelector(".card-h"); if(!head) return;
    card.setAttribute("data-ii-radar","1");
    var rows=[]; try{ rows=(typeof ckpRows==="function"?ckpRows():[])||[]; }catch(e){}
    var tmp=document.createElement("div"); tmp.innerHTML=svg(rows);
    head.insertAdjacentElement("afterend",tmp.firstChild);
    /* count-up on the summary stats */
    card.parentElement&&main.querySelectorAll(".ckp-sum .v.num:not([data-ii-count])").forEach(function(el){
      var to=parseInt(String(el.textContent).replace(/[^\d]/g,""),10);
      el.setAttribute("data-ii-count","1");
      if(!isNaN(to)&&to>0) IIfx.count(el,to);
    });
  });
})();

;/* Iron & Ink — public Sign-up: a barbell at the top of the form; each completed
   section slams a plate onto the bar (name, WhatsApp, email+password, training days).
   Pure DOM reads, no submits touched. Idempotent (data-ii-signup); watches #loginView. */
(function(){
  var SLOT_X=[46,65,84,103]; /* plates stack on one end of the bar, like the concept */
  function stage(){
    var plates=SLOT_X.map(function(x,i){
      return '<rect class="ii-su-plate" data-ii-plate="'+i+'" x="'+x+'" y="7" width="12" height="34" rx="3"/>';
    }).join("");
    return '<div class="ii-su-stage" data-ii-signup><svg viewBox="0 0 340 48" role="img" aria-label="تقدم ملء البيانات">'
      +'<defs><linearGradient id="iiSuSt" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#e8edf5"/><stop offset=".5" stop-color="#7d8798"/><stop offset="1" stop-color="#3a4252"/></linearGradient>'
      +'<linearGradient id="iiSuOp" x1="0" x2="0" y1="0" y2="1"><stop class="ii-su-platestop2" offset="0"/><stop class="ii-su-platestop" offset="1"/></linearGradient></defs>'
      +'<rect class="ii-su-bar" x="10" y="21" width="320" height="6" rx="3"/>'
      +plates+'</svg><div class="ii-su-cap">كمّل بياناتك — <b>البار بيتحمّل</b> 🏋️</div></div>';
  }
  function val(p,sel){ var el=p.querySelector(sel); return el?String(el.value||"").trim():""; }
  function check(pane){
    var st=pane.querySelector("[data-ii-signup]"); if(!st) return;
    var done=pane.querySelector("#suDone:not(.hidden)");
    var ok=[
      val(pane,"#suName").length>=2,
      val(pane,"#suPhone").replace(/\D/g,"").length>=10,
      /@.+\./.test(val(pane,"#suEmail"))&&val(pane,"#suPass").length>=8,
      pane.querySelectorAll("#suDays .chip.on").length>0
    ];
    st.querySelectorAll("[data-ii-plate]").forEach(function(r,i){
      r.classList.toggle("on",!!done||!!ok[i]);
    });
  }
  function deco(){
    var pane=document.getElementById("signupPane");
    if(!pane||pane.hasAttribute("data-ii-su")||!pane.querySelector("#suForm")) return;
    pane.setAttribute("data-ii-su","1");
    var t=document.createElement("template"); t.innerHTML=stage();
    pane.insertBefore(t.content.firstChild,pane.firstChild);
    pane.addEventListener("input",function(){ check(pane); });
    pane.addEventListener("click",function(){ setTimeout(function(){ check(pane); },0); });
    check(pane);
  }
  function boot(){
    var lv=document.getElementById("loginView"); if(!lv) return setTimeout(boot,400);
    new MutationObserver(function(){ deco(); var p=document.getElementById("signupPane"); if(p) check(p); })
      .observe(lv,{subtree:true,childList:true,attributes:true,attributeFilter:["class"]});
    deco();
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",boot); else boot();
})();

;/* Theme switch: small button top-left of the header. Cycles Dark > Light > Follow phone. */
(function(){
  if(!window.IIfx) return;
  var ICO={dark:'<path d="M20 14.5A8.5 8.5 0 019.5 4 8.5 8.5 0 1020 14.5z"/>',light:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.2 5.2L7 7M17 17l1.8 1.8M5.2 18.8L7 17M17 7l1.8-1.8"/>',auto:'<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17" /><path d="M12 3.5a8.5 8.5 0 010 17z" fill="currentColor"/>'};
  var NM={dark:'داكن',light:'فاتح',auto:'زي موبايلك'};
  function cur(){return localStorage.getItem('ii-theme')||'dark'}
  function paint(b){var v=cur();b.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+ICO[v]+'</svg>';b.title=b.setAttribute('aria-label','الثيم: '+NM[v])||''}
  function mk(){
    var t=document.getElementById('top'); if(!t) return;
    if(t.querySelector('.ii-theme-btn')) return;
    var top=t.querySelector('.top-row')||t.querySelector('.top')||t; var b=document.createElement('button'); b.type='button'; b.className='ii-theme-btn'; paint(b);
    b.onclick=function(){var n={dark:'light',light:'auto',auto:'dark'}[cur()];window.iiTheme(n);paint(b);toast(n)};
    top.appendChild(b);
  }
  function toast(n){var o=document.querySelector('.ii-theme-toast');if(o)o.remove();var e=document.createElement('div');e.className='ii-theme-toast';e.textContent='الثيم: '+NM[n];document.body.appendChild(e);setTimeout(function(){e.classList.add('out')},1400);setTimeout(function(){e.remove()},1900)}
  IIfx.register('*',function(){mk()});
  new MutationObserver(function(){mk()}).observe(document.body,{childList:true,subtree:true});
})();

;/* MO FIT Iron & Ink: Train "plate loader". For barbell lifts, draws the plates for the weight typed in the sets. Reads DOM only. */
(function(){
  if(!window.IIfx) return;
  var BAR=20, PL=[[25,58,13,'#E5500A'],[20,52,12,'#FF6B1A'],[15,46,11,'#FF8A2A'],[10,40,10,'#FFA24A'],[5,32,8,'#FFC878'],[2.5,26,7,'#e8edf5'],[1.25,22,6,'#aeb4bf']];
  function isBarbell(n){ n=n||''; if(/dumbbell|\bDB\b|machine|smith|cable|assisted|push-up|dip|pull-up|pulldown|\bSa\b/i.test(n)) return false; return /barbell|\bBB\b|bench press|back squat|front squat|deadlift|overhead press|\bOHP\b|hip thrust|\bRDL\b|romanian/i.test(n); }
  function split(w){ var side=(w-BAR)/2, out=[]; if(side<=0) return out; PL.forEach(function(p){ while(side>=p[0]-1e-9&&out.length<8){ out.push(p); side-=p[0]; } }); return out; }
  function wOf(ex){ var v=0; ex.querySelectorAll('input[data-k="weight"]').forEach(function(i){ var x=parseFloat(String(i.value).replace(',','.')); if(x>0) v=x; }); return v; }
  function fmt(x){return (Math.round(x*100)/100).toString()}
  function svg(pls,uid){
    var g='',n=pls.length, x=0, mid=170;
    // bar 340 wide; collar block at each end of the loadable sleeve
    var body='<rect class="iit-bar" x="4" y="32" width="332" height="6" rx="3" fill="url(#iitSt'+uid+')"/><rect x="'+(mid-24)+'" y="26" width="48" height="18" rx="3" style="fill:var(--ii-plate,#2a3142)" stroke="#8C97A8" opacity=".85"/>';
    var off=0;
    pls.forEach(function(p,i){
      var w=p[2], xl=mid-30-off-w, xr=mid+30+off;
      var d=(.15+i*.14).toFixed(2);
      g+='<g class="iit-pl" style="animation-delay:'+d+'s;--sx:-60px"><rect x="'+xl+'" y="'+(35-p[1]/2)+'" width="'+w+'" height="'+p[1]+'" rx="3" fill="'+p[3]+'"/></g>';
      g+='<g class="iit-pl" style="animation-delay:'+d+'s;--sx:60px"><rect x="'+xr+'" y="'+(35-p[1]/2)+'" width="'+w+'" height="'+p[1]+'" rx="3" fill="'+p[3]+'"/></g>';
      off+=w+3;
    });
    var fx=n?'<g class="ii-fx"><circle class="iit-shock" cx="'+(mid-40)+'" cy="35" r="22"/><circle class="iit-shock" style="animation-delay:1.1s" cx="'+(mid+40)+'" cy="35" r="22"/></g>':'';
    return '<svg viewBox="0 0 340 70" aria-hidden="true" focusable="false"><defs><linearGradient id="iitSt'+uid+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8edf5"/><stop offset=".5" stop-color="#7d8798"/><stop offset="1" stop-color="#3a4252"/></linearGradient></defs>'+body+g+fx+'</svg>';
  }
  function cap(w,pls){
    if(!w) return 'اكتب الوزن وهتشوف الأطباق · البار فاضي <bdi>'+BAR+' kg</bdi>';
    if(w<=BAR) return 'البار فاضي · <bdi>'+BAR+' kg</bdi>';
    var cnt={}; pls.forEach(function(p){cnt[p[0]]=(cnt[p[0]]||0)+1});
    var parts=Object.keys(cnt).sort(function(a,b){return b-a}).map(function(k){return (cnt[k]>1?cnt[k]+'×':'')+k});
    var side=pls.reduce(function(a,p){return a+p[0]},0), tot=BAR+2*side;
    return '<bdi>'+BAR+' + 2×('+parts.join(' + ')+') = '+fmt(tot)+' kg</bdi>'+(Math.abs(tot-w)>.01?'<small>أقرب تحميل للوزن <bdi>'+fmt(w)+' kg</bdi> بأطباق الجيم العادية</small>':'');
  }
  var uidN=0;
  function upd(ex){
    var box=ex.querySelector('[data-ii-train]'); var w=wOf(ex), sig=String(w);
    if(box&&box.getAttribute('data-sig')===sig) return;
    var pls=split(w); if(box) box.remove();
    box=document.createElement('div'); box.className='ii-train'; box.setAttribute('data-ii-train','1'); box.setAttribute('data-sig',sig);
    box.innerHTML=svg(pls,++uidN)+'<p class="iit-cap">'+cap(w,pls)+'</p>';
    var b=ex.querySelector('.ex-b'); if(!b) return;
    var sh=b.querySelector('.set-head'); if(sh) b.insertBefore(box,sh); else b.insertBefore(box,b.firstChild);
  }
  IIfx.register('train',function(main){
    main.querySelectorAll('.ex').forEach(function(ex){
      var nm=(ex.querySelector('.ex-t b')||{}).textContent;
      if(isBarbell(nm)) upd(ex);
    });
    if(!main.__iitEv){ main.__iitEv=1;
      var h=function(e){ var ex=e.target.closest&&e.target.closest('.ex'); if(ex) setTimeout(function(){ if(ex.querySelector('[data-ii-train]')) upd(ex); },60); };
      ['input','change','click'].forEach(function(t){ main.addEventListener(t,h,true); });
    }
  });
})();

;


/* ---- vital.js ---- */
;/* MO FIT Vital Signs: additive layer on Iron & Ink. Remove the <script> and the <link> to revert.
   Real data only: workout_sessions (read), the client's own readiness answers (this device), existing coach alerts.
   No sensors, no HRV, no invented numbers. Never writes to Supabase, never changes the program. */
(function(){
  if(window.__vital) return; window.__vital=1;
  var NS='http://www.w3.org/2000/svg';
  function $(s,r){return (r||document).querySelector(s)}
  function reduced(){return (window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches)||document.documentElement.classList.contains('ii-lite')}
  function ar(n){return String(n).replace(/\d/g,function(d){return '٠١٢٣٤٥٦٧٨٩'[d]})}
  function dstr(d){var y=d.getFullYear(),m=('0'+(d.getMonth()+1)).slice(-2),x=('0'+d.getDate()).slice(-2);return y+'-'+m+'-'+x}
  function lastDays(n){var o=[],t=new Date();t.setHours(12,0,0,0);for(var i=n-1;i>=0;i--){var d=new Date(t);d.setDate(d.getDate()-i);o.push(dstr(d))}return o}
  /* ECG path: vals 0..1 per slot, 0 = flat rest day. Left-to-right in LTR box (traces are drawn direction:ltr). */
  function path(vals,w,h,pad){
    var n=vals.length,sw=(w-pad*2)/n,base=h*.64,amp=h*.56,d='M'+pad+' '+base;
    vals.forEach(function(v,i){
      var x=pad+i*sw;
      if(v<=0){d+=' L'+(x+sw).toFixed(1)+' '+base;return}
      var a=amp*(.3+.7*v);
      d+=' L'+(x+sw*.12).toFixed(1)+' '+base+' q'+(sw*.08).toFixed(1)+' '+(-h*.08).toFixed(1)+' '+(sw*.16).toFixed(1)+' 0'
       +' L'+(x+sw*.42).toFixed(1)+' '+base+' L'+(x+sw*.48).toFixed(1)+' '+(base+h*.1).toFixed(1)
       +' L'+(x+sw*.56).toFixed(1)+' '+(base-a).toFixed(1)+' L'+(x+sw*.64).toFixed(1)+' '+(base+h*.14).toFixed(1)
       +' L'+(x+sw*.72).toFixed(1)+' '+base+' q'+(sw*.1).toFixed(1)+' '+(-h*.1).toFixed(1)+' '+(sw*.2).toFixed(1)+' 0'
       +' L'+(x+sw).toFixed(1)+' '+base;
    });
    return d;
  }
  function svg(vals,w,h,cls,opt){
    opt=opt||{};var pad=4,d=path(vals,w,h,pad),extra='';
    if(opt.gapFrom!=null){var sw=(w-pad*2)/vals.length;extra='<rect class="vt-gap" x="'+(pad+opt.gapFrom*sw).toFixed(1)+'" y="'+(h*.2)+'" width="'+((vals.length-opt.gapFrom)*sw).toFixed(1)+'" height="'+(h*.6)+'" rx="4"/>'}
    var peak=opt.peak!=null?'<circle class="vt-peak" cx="'+(pad+(opt.peak+.56)*((w-pad*2)/vals.length)).toFixed(1)+'" cy="'+(h*.64-h*.56*(.3+.7*vals[opt.peak])).toFixed(1)+'" r="3.4"/>':'';
    return '<svg class="vt-svg '+(cls||'')+'" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none" aria-hidden="true" direction="ltr">'+extra
      +'<line class="vt-base" x1="0" x2="'+w+'" y1="'+(h*.64)+'" y2="'+(h*.64)+'"/><path class="vt-line" pathLength="1" d="'+d+'"/>'+peak+'</svg>';
  }

  /* ---------- Home: 28-day pulse inside the streak card ---------- */
  function pulse(main){
    var card=$('.card.streak',main); if(!card) return;
    var W=window._hmSessions; if(!W) return;
    var days=lastDays(28),by={};W.forEach(function(s){if(!s.log_date)return;var o=by[s.log_date]||(by[s.log_date]={n:0,v:0});o.n++;o.v+=(+s.volume||0)});
    var sig=W.length+'|'+days[27],cur=$('[data-vt-pulse]',card);
    if(cur&&cur.getAttribute('data-sig')===sig) return; if(cur) cur.remove();
    var maxV=0;days.forEach(function(d){if(by[d]&&by[d].v>maxV)maxV=by[d].v});
    var vals=days.map(function(d){var o=by[d];if(!o)return 0;return maxV>0&&o.v>0?Math.max(.25,o.v/maxV):.45});
    var n=days.filter(function(d){return by[d]}).length,gap=0,run=0;days.forEach(function(d){if(by[d])run=0;else{run++;if(run>gap)gap=run}});
    var peak=-1;if(maxV>0&&n>=2){days.forEach(function(d,i){if(by[d]&&by[d].v===maxV)peak=i})}
    var tail=0;for(var i=27;i>=0&&!by[days[i]];i--)tail++;
    var box=document.createElement('div');box.className='vt-pulse';box.setAttribute('data-vt-pulse','1');box.setAttribute('data-sig',sig);
    box.innerHTML='<div class="vt-h"><b>نبض ٢٨ يوم</b><small>كل نبضة = يوم تمرين · الخط المستقيم = راحة</small></div>'
      +'<div class="vt-scr">'+svg(vals,336,92,'vt-big',{peak:peak>=0?peak:null,gapFrom:tail>=4&&n>0?28-tail:null})+'<i class="vt-sweep ii-fx"></i></div>'
      +'<div class="vt-tiles"><div><small>أيام تمرين</small><b>'+ar(n)+'<em>/٢٨</em></b></div><div><small>أطول راحة</small><b>'+ar(gap)+'<em>يوم</em></b></div>'
      +'<div><small>أعلى جلسة</small><b>'+(maxV>0?ar(Math.round(maxV).toLocaleString('en'))+'<em>كجم</em>':'—')+'</b></div></div>'
      +'<p class="vt-note">'+(tail>=4?'الخط المستقيم من '+ar(tail)+' أيام. رجّع النبض بتمرينة النهارده.':n?'الدايرة على أعلى جلسة في الفترة دي.':'لسه مفيش تمارين متسجلة. أول تمرينة بتبدأ النبض.')+'</p>';
    var h=$('.card-h',card);if(h&&h.nextSibling)card.insertBefore(box,h.nextSibling);else card.appendChild(box);
    /* compact copy at the bottom of the hero card so the pulse is visible without opening the drawer */
    var hero=$('.card.hero',main);if(hero){var o=$('[data-vt-hero]',hero);if(o)o.remove();
      var hb=document.createElement('div');hb.className='vt-hero';hb.setAttribute('data-vt-hero','1');
      hb.innerHTML='<div class="vt-hh"><b>نبضك ٢٨ يوم</b><small>'+ar(n)+' يوم تمرين</small></div><div class="vt-scr">'+svg(vals,336,52,'vt-sm',{gapFrom:tail>=4&&n>0?28-tail:null})+'</div>';
      hero.appendChild(hb);}
  }

  /* The readiness answers come in two shapes under the same key (Recovery Ring: e/s/z = 0..2, check-in sheet: sleep/energy/sore/stress = 1..5 + score). Read both. */
  var W3={e:40,s:35,z:25};
  function rd(r){
    if(!r||typeof r!=='object') return null;
    if(r.e!=null||r.s!=null||r.z!=null){var t=0,n=0;Object.keys(W3).forEach(function(k){if(r[k]!=null){t+=(r[k]+1)/3*W3[k];n+=W3[k]}});if(!n)return null;
      return {v:t/n,kind:'ring',pct:Math.round(t/n*100),f:[['طاقتك',r.e],['العضلات',r.s],['نومك',r.z]].filter(function(x){return x[1]!=null}).map(function(x){return [x[0],(x[1]+1)/3,x[1]]})}}
    if(+r.score>0) return {v:Math.max(0,(+r.score-1)/4),kind:'sheet',score:+r.score,f:FACT.map(function(f){var v=+r[f[0]]||3;return [f[1],v/5,v]})};
    return null;
  }
  /* ---------- Home: 7-day readiness trace inside the recovery card (own answers, this device) ---------- */
  function ready7(main){
    var card=$('.rd-card',main),c=(typeof S!=='undefined'&&S.client); if(!card||!c) return;
    var days=lastDays(7),vals=[],any=0;
    days.forEach(function(d){var v=0;try{var q=rd(JSON.parse(localStorage.getItem('mofit_ready_'+c.id+'_'+d)||'null'));if(q){v=Math.max(.2,q.v);any++}}catch(e){}vals.push(v)});
    /* no answered days: the readiness card now draws its own 7-day line (measured + answered),
       so an empty flat trace here would only look like a broken chart. Draw nothing. */
    if(!any){var stale=$('[data-vt-r7]',card);if(stale)stale.remove();return}
    var sig=vals.join(),cur=$('[data-vt-r7]',card);if(cur&&cur.getAttribute('data-sig')===sig)return;if(cur)cur.remove();
    var box=document.createElement('div');box.className='vt-r7';box.setAttribute('data-vt-r7','1');box.setAttribute('data-sig',sig);
    box.innerHTML='<div class="vt-h"><b>جاهزيتك ٧ أيام</b><small>من إجاباتك أنت على الموبايل ده. مش قياس جهاز.</small></div><div class="vt-scr">'+svg(vals,336,56,'vt-sm')+'</div>';
    var hero=$('.rd-hero',card);if(hero&&hero.parentNode)hero.parentNode.insertBefore(box,hero.nextSibling);
  }

  /* ---------- Home: why today's plan looks the way it does (the app's own rule, shown with the client's own answers) ---------- */
  var FACT=[['sleep','نومك'],['energy','طاقتك'],['sore','العضلات'],['stress','الهدوء']];
  function why(main){
    var ban=$('.ready',main)||$('[data-vt-r7]',main),c=(typeof S!=='undefined'&&S.client); if(!ban||!c) return;
    var r=null;try{r=rd(JSON.parse(localStorage.getItem('mofit_ready_'+c.id+'_'+dstr(new Date()))||'null'))}catch(e){} if(!r) return;
    var sig=r.f.map(function(f){return f[2]}).join()+r.kind,cur=$('[data-vt-why]',main);if(cur&&cur.getAttribute('data-sig')===sig)return;if(cur)cur.remove();
    var rule;
    if(r.kind==='ring') rule=r.pct<50?'خفّف النهارده: مجموعة أقل من كل تمرين وآخر مجموعة على RIR 3. الأوزان في برنامجك زي ما هي.':r.pct<75?'اتمرن عادي بس بتركيز: آخر مجموعة على RIR 2. الأوزان زي ما هي.':'جسمك مستعد. اشتغل على الأوزان المخططة.';
    else rule=r.score<2.8?'اليوم الخفيف شغال: مجموعة أقل في كل تمرين و RIR أعلى بواحد. الأوزان في برنامجك زي ما هي.':r.score<3.8?'مفيش تعديل. كمّل بالخطة بالظبط.':'يوم مناسب تحاول تكسر رقمك. الخطة زي ما هي.';
    var box=document.createElement('div');box.className='vt-why';box.setAttribute('data-vt-why','1');box.setAttribute('data-sig',sig);
    box.innerHTML='<div class="vt-h"><b>ليه الخطة كده النهارده؟</b></div>'+r.f.map(function(f){var k=f[1]<=.4?'bad':f[1]<.75?'mid':'good';return '<div class="vt-fr"><span>'+f[0]+'</span><i><u class="'+k+'" style="width:'+Math.round(f[1]*100)+'%"></u></i></div>'}).join('')
      +'<p class="vt-note">'+rule+' ده اقتراح من إجاباتك. كوتشك هو اللي يعدّل برنامجك.</p>';
    ban.parentNode.insertBefore(box,ban.nextSibling);
  }

  /* ---------- Coach: ward counters + a trace per client (real sessions, existing risk dots) ---------- */
  var WD={t:0,rows:null,busy:0};
  function loadWard(cb){
    if(WD.rows&&Date.now()-WD.t<60000) return cb();
    if(WD.busy) return; WD.busy=1;
    try{ sb.from('workout_sessions').select('client_id,log_date').gte('log_date',lastDays(14)[0]).then(function(r){WD.busy=0;WD.t=Date.now();WD.rows=r&&!r.error&&r.data?r.data:null;cb()},function(){WD.busy=0;WD.rows=null;cb()}); }catch(e){WD.busy=0}
  }
  function ward(main){
    var list=$('#cl',main); if(!list||!list.parentNode) return;
    var rows=list.querySelectorAll('.client'); if(!rows.length) return;
    var cnt={bad:0,mid:0,good:0};
    rows.forEach(function(r){var k=r.querySelector('.risk');var lv=k?(k.classList.contains('bad')?'bad':k.classList.contains('mid')?'mid':'good'):null;r.setAttribute('data-vt-lv',lv||'');if(lv)cnt[lv]++});
    var sig=cnt.bad+'/'+cnt.mid+'/'+cnt.good+'/'+rows.length+'/'+(WD.rows?WD.rows.length:'x');
    var bar=$('[data-vt-ward]',main);
    if(!bar||bar.getAttribute('data-sig')!==sig){
      if(bar)bar.remove();
      bar=document.createElement('div');bar.className='vt-ward';bar.setAttribute('data-vt-ward','1');bar.setAttribute('data-sig',sig);
      bar.innerHTML='<div class="vt-h"><b>غرفة المتابعة</b><small>من علامات الخطر الموجودة وتسجيلات التمرين</small></div><div class="vt-cn"><div class="al"><small>إنذار</small><b>'+ar(cnt.bad)+'</b></div><div class="wa"><small>متابعة</small><b>'+ar(cnt.mid)+'</b></div><div class="ok"><small>ثابت</small><b>'+ar(cnt.good)+'</b></div></div>';
      list.parentNode.insertBefore(bar,list);
    }
    loadWard(function(){
      if(!WD.rows) return; var days=lastDays(14),by={};
      WD.rows.forEach(function(s){(by[s.client_id]=by[s.client_id]||{})[s.log_date]=1});
      list.querySelectorAll('.client').forEach(function(r){
        var id=r.getAttribute('data-id'),m=by[id]||{},vals=days.map(function(d){return m[d]?.8:0}),tail=0;for(var i=13;i>=0&&!m[days[i]];i--)tail++;
        var s=vals.join(),cur=r.querySelector('[data-vt-mini]');if(cur&&cur.getAttribute('data-sig')===s)return;if(cur)cur.remove();
        var nm=r.querySelector('.nm');if(!nm)return;
        var w=document.createElement('div');w.className='vt-mini'+(r.getAttribute('data-vt-lv')==='bad'?' al':'');w.setAttribute('data-vt-mini','1');w.setAttribute('data-sig',s);
        w.innerHTML=svg(vals,168,26,'vt-xs',{gapFrom:tail>=4&&tail<14?14-tail:null});nm.appendChild(w);
      });
    });
  }

  function reg(){ if(!window.IIfx) return setTimeout(reg,300);
    IIfx.register('home',function(m){pulse(m);ready7(m);why(m)});
    IIfx.register('clients',ward);
    /* streak card is filled async after Home renders: poll briefly */
    var n=0,t=setInterval(function(){n++;try{if(typeof S!=='undefined'&&S.tab==='home'){var m=document.getElementById('main');if(m){pulse(m);ready7(m)}}}catch(e){} if(n>20)clearInterval(t)},700);
  }
  reg();
})();


/* ---- mf-glass.js ---- */
;/* =====================================================================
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
