/* ======================================================================
   MF-2082 — the reel language inside the client's own app.
   Client role only: the coach dashboard, the assistant view and the
   marketing pages are never touched (mf-2081 owns the site).
   Nothing here reads the network: every number comes from what the home
   already loaded (the page's own home cache), so the disc costs zero
   requests and cannot delay the session.
   ====================================================================== */
(function(){
if(window.__mf82) return; window.__mf82=1;
/* ?mf82=off is the measurement switch: the page exactly as it was before this module */
if(/[?&]mf82=off/.test(location.search)) return;

var RM   = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
var CONN = navigator.connection || navigator.mozConnection || {};
var SLOW = CONN.saveData===true || /(^|-)2g$/.test(String(CONN.effectiveType||""));
var CAMKEY = "mf82cam";
/* The plate is held back while it is rebuilt: the entrance and the numbers on the
   client's own pages stay, the disc does not go in front of a paying client until
   he has seen the new one. Flip this to true to bring it back. */
var DISC = false;
var root = document.documentElement;

function ST(){ try{ return (typeof S!=="undefined"&&S)||null; }catch(e){ return null; } }
function role(){ var s=ST(); try{ return (s&&s.me&&s.me.role)||null; }catch(e){ return null; } }
function clientId(){ var s=ST(); try{ return (s&&((s.client&&s.client.id)||(s.me&&s.me.id)))||null; }catch(e){ return null; } }
function hasSession(){
  if(root.classList.contains("mf-boot")||root.classList.contains("mf-ready")) return true;
  try{ for(var i=0;i<localStorage.length;i++){ var k=localStorage.key(i); if(k&&/^sb-.*-auth-token$/.test(k)) return true; } }catch(e){}
  return false;
}
function seen(){ try{ return sessionStorage.getItem(CAMKEY)==="1"; }catch(e){ return true; } }
function markSeen(){ try{ sessionStorage.setItem(CAMKEY,"1"); }catch(e){} }

/* ---------------------------------------------------------------- camera
   The device floats in the void, the camera flies into its screen, and the
   page is what it lands on. It starts as the app boots, so it covers the
   wait instead of adding to it; it never runs twice in a session, and it
   leaves at once if the signed-in person turns out not to be a client. */
var camEl=null;
function camStart(){
  if(RM||SLOW||seen()||!hasSession()) return;
  if(document.getElementById("mf82cam")) return;
  markSeen();
  var d=document.createElement("div");
  d.id="mf82cam"; d.className="mf82-cam"; d.setAttribute("aria-hidden","true");
  d.style.cssText="position:fixed;inset:0;z-index:10070;pointer-events:none;overflow:hidden;display:grid;place-items:center;"+
    "background:radial-gradient(80% 55% at 50% 42%,#151009 0,#0a0d16 46%,#05070c 100%)";
  d.innerHTML='<div class="bloom"></div><div class="floor"></div><div class="dev"><i class="notch"></i></div>';
  document.body.appendChild(d);
  camEl=d;
  var b=document.getElementById('boot'); if(b) b.classList.add('gone');
  setTimeout(camStop, 1560);
}
function camStop(){
  if(!camEl) return;
  var d=camEl; camEl=null;
  d.style.animation="none"; d.style.transition="opacity .2s ease"; d.style.opacity="0";
  setTimeout(function(){ if(d&&d.parentNode) d.parentNode.removeChild(d); }, 240);
}
function camGuard(){
  if(!camEl) return;
  var r=role();
  if(r && r!=="client") camStop();
}

/* ----------------------------------------------------------------- data
   Reads only what the home already fetched. A cold cache gets one more
   look (the page's own queries land in between) and then settles. */
function ls(k){ try{ var raw=localStorage.getItem(k); if(!raw) return null; var o=JSON.parse(raw); return (o&&Array.isArray(o.d))?o.d:null; }catch(e){ return null; } }
function num(v){ return (v===""||v==null||isNaN(+v))?null:+v; }
function avgOf(a){ var x=a.filter(function(v){ return v!=null&&!isNaN(v); }); return x.length? x.reduce(function(s,v){return s+ +v;},0)/x.length : null; }

function gather(){
  var id=clientId(); if(!id) return null;
  var habits=ls("mofit_home_"+id+"_habits")||[];
  var body  =ls("mofit_home_"+id+"_body")||[];
  var sets  =ls("mofit_home_"+id+"_sets")||[];
  var s=ST();
  var out={adherence:null,diet:null,train:null,cardio:null,weeks:[],weekSets:0,streak:0,weights:[],delta:null,program:[],week:null};
  out.diet  =avgOf(habits.map(function(h){ return h.diet; }));
  out.train =avgOf(habits.map(function(h){ return h.training; }));
  out.cardio=avgOf(habits.map(function(h){ return h.cardio; }));
  var ds=[out.diet,out.train,out.cardio].filter(function(v){ return v!=null; });
  out.adherence=ds.length? ds.reduce(function(s,v){return s+v;},0)/ds.length : null;
  /* streak: consecutive logged days ending today or yesterday */
  try{
    var have={}; habits.forEach(function(h){ if(h.log_date) have[h.log_date]=1; });
    var iso=function(dt){ dt.setMinutes(dt.getMinutes()-dt.getTimezoneOffset()); return dt.toISOString().slice(0,10); };
    var d=new Date(); var k=0;
    if(!have[iso(new Date(d))]) d.setDate(d.getDate()-1);
    for(var i=0;i<400;i++){ if(have[iso(d)]){ k++; d.setDate(d.getDate()-1); } else break; }
    out.streak=k;
  }catch(e){}
  /* sets per week, newest four weeks */
  try{
    var wk=(typeof currentWeek==="function"&&s&&s.client)?currentWeek(s.client):null;
    out.week=wk;
    var byW={}; sets.forEach(function(x){ var w=+x.week; if(w) byW[w]=(byW[w]||0)+1; });
    if(wk){ for(var j=3;j>=0;j--) out.weeks.push(byW[wk-j]||0); out.weekSets=byW[wk]||0; }
    else out.weeks=[];
  }catch(e){}
  /* weight line */
  var w=body.filter(function(b){ return b&&b.weight!=null; }).sort(function(a,b){ return (+a.week||0)-(+b.week||0); });
  out.weights=w.map(function(b){ return +b.weight; });
  if(out.weights.length>1) out.delta=out.weights[out.weights.length-1]-out.weights[0];
  try{ out.program=(s&&s.program)||[]; }catch(e){}
  return out;
}

/* ------------------------------------------------------------- geometry */
function sparkPath(vals){
  if(!vals||vals.length<2) return {d:"",len:0};
  var lo=Math.min.apply(null,vals), hi=Math.max.apply(null,vals);
  if(hi-lo<.001) hi=lo+1;
  var W=104,H=30,P=3;
  var pts=vals.map(function(v,i){
    var x=P+(W-2*P)*(i/(vals.length-1));
    var y=P+(H-2*P)*(1-(v-lo)/(hi-lo));
    return [Math.round(x*10)/10,Math.round(y*10)/10];
  });
  var d="M"+pts[0].join(" ");
  for(var i=1;i<pts.length;i++) d+="L"+pts[i].join(" ");
  var len=0; for(var j=1;j<pts.length;j++) len+=Math.hypot(pts[j][0]-pts[j-1][0],pts[j][1]-pts[j-1][1]);
  return {d:d,len:Math.round(len)+6};
}
function fig(vol){
  try{ if(typeof anatomySVG==="function") return anatomySVG(vol||{},{dark:true}); }catch(e){}
  return "";
}
function volWeek(prog){
  try{
    if(!prog||!prog.length||typeof muscleVol!=="function") return {};
    return muscleVol(prog.map(function(e){ return [e.name,e.sets]; }))||{};
  }catch(e){ return {}; }
}

function html(d){
  var C=2*Math.PI*22;
  var adh=d.adherence==null?0:d.adherence;
  var off=Math.round(C*(1-adh));
  var mx=Math.max.apply(null,d.weeks.concat([1]));
  var bars=d.weeks.map(function(v,i){
    var h=Math.max(.1,Math.min(1,v/mx));
    return '<s style="--i:'+i+';--h:'+h.toFixed(2)+'"></s>';
  }).join("");
  var sp=sparkPath(d.weights);
  var deltaTxt=d.delta==null? "—" : (d.delta>0?"+":"")+d.delta.toFixed(1);
  return ''+
  '<div class="mf82-stage">'+
    '<div class="mf82-plate"><div class="mf82-glow"></div>'+
      '<div class="mf82-disc">'+
        '<img class="terr" src="mf82-terrain.webp" alt="" width="384" height="384" decoding="async">'+
        '<div class="fig">'+fig(volWeek(d.program))+'</div>'+
        '<i class="tint"></i><i class="sweep"></i><i class="rim"></i>'+
      '</div>'+
    '</div>'+
    '<div class="mf82-glass mf82-g1">'+
      '<span class="k">التزامك</span>'+
      '<div class="mf82-ring" style="--c:'+Math.round(C)+';--off:'+off+'">'+
        '<svg viewBox="0 0 52 52" aria-hidden="true"><circle class="tk" cx="26" cy="26" r="22"></circle>'+
        '<circle class="pr" cx="26" cy="26" r="22"></circle></svg>'+
        '<b data-roll="'+Math.round(adh*100)+'">0</b>'+
      '</div>'+
    '</div>'+
    '<div class="mf82-glass mf82-g2">'+
      '<span class="k">مجموعات الأسبوع</span>'+
      '<div class="v"><b data-roll="'+d.weekSets+'">0</b><i>مجموعة</i></div>'+
      '<div class="mf82-bars">'+bars+'</div>'+
    '</div>'+
    '<div class="mf82-glass mf82-g3">'+
      '<span class="k">الوزن</span>'+
      '<div class="v"><b data-roll="'+(d.delta==null?0:Math.abs(d.delta))+'">0</b><i>كجم '+(d.delta==null?"":(d.delta>0?"+":"-"))+'</i></div>'+
      '<svg class="mf82-spark" viewBox="0 0 104 34" aria-hidden="true"><path d="'+sp.d+'" style="--len:'+sp.len+'"></path></svg>'+
    '</div>'+
    '<div class="mf82-cap">'+(d.streak?('سلسلة '+d.streak+' يوم · '):'')+'خريطة جسمك'+(d.week?(' · أسبوع '+d.week):'')+'</div>'+
  '</div>';
}

function roll(el){
  var to=+el.getAttribute("data-roll")||0; if(!to){ el.textContent="0"; return; }
  var t0=0, dur=900;
  function step(ts){ if(!t0) t0=ts; var p=Math.min(1,(ts-t0)/dur);
    el.textContent=String(Math.round(to*(1-Math.pow(1-p,3))));
    if(p<1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

var parallaxBound=false, ticking=false, worldEl=null;
function parallax(){
  if(!worldEl||!worldEl.isConnected) return;
  var r=worldEl.getBoundingClientRect();
  var vh=window.innerHeight||800;
  if(r.bottom<-40||r.top>vh+40){ worldEl.style.setProperty("--dy","0px"); return; }
  var mid=(r.top+r.height/2)-vh/2;
  var dy=Math.max(-15,Math.min(15,-mid*0.05));
  worldEl.style.setProperty("--dy",dy.toFixed(1)+"px");
}
function bindParallax(){
  if(parallaxBound||RM) return; parallaxBound=true;
  var onScroll=function(){ if(ticking) return; ticking=true;
    requestAnimationFrame(function(){ ticking=false; parallax(); }); };
  window.addEventListener("scroll",onScroll,{passive:true});
  window.addEventListener("resize",onScroll,{passive:true});
}

var io=null;
function observe(el){
  if(RM||!("IntersectionObserver" in window)){ el.classList.add("mf82-in"); return; }
  io=io||new IntersectionObserver(function(es){
    es.forEach(function(e){
      if(!e.isIntersecting) return;
      e.target.classList.add("mf82-in");
      var n=e.target.querySelectorAll("[data-roll]");
      for(var i=0;i<n.length;i++) roll(n[i]);
      io.unobserve(e.target);
    });
  },{threshold:.22});
  io.observe(el);
}

var mountTries=0;
function mount(){
  if(!DISC) return;
  if(role()!=="client") return;
  var main=document.getElementById("main"); if(!main) return;
  if(main.querySelector(".mf82-world")) return;
  if(!main.querySelector(".card")) return;
  var d=gather(); if(!d) return;
  /* the world waits for the home's own numbers: no empty ring, no re-render
     after the client has already seen it */
  var readyNow = d.adherence!=null && (d.weekSets>0 || d.weeks.reduce(function(a,b){return a+b;},0)>0) && d.weights.length>1;
  if(!readyNow && mountTries<26){ mountTries++; setTimeout(mount,350); return; }
  mountTries=0;
  var sec=document.createElement("section");
  sec.className="mf82-world mf82-enter"; sec.id="mf82world";
  sec.innerHTML=html(d);
  main.insertBefore(sec, main.firstChild);
  worldEl=sec;
  observe(sec);
  bindParallax();
  parallax();
  if(!d.weights.length||d.adherence==null||!d.weeks.length){
    setTimeout(function(){
      if(!sec.isConnected) return;
      var d2=gather(); if(!d2) return;
      if(d2.weights.length||d2.adherence!=null){ sec.innerHTML=html(d2); if(sec.classList.contains("mf82-in")){ var n=sec.querySelectorAll("[data-roll]"); for(var i=0;i<n.length;i++) roll(n[i]); } }
    },1500);
  }
}

function boot(){
  if(role()!=="client") return;
  mount();
  var main=document.getElementById("main");
  if(!main) return;
  var t=null;
  new MutationObserver(function(){
    clearTimeout(t); t=setTimeout(function(){ mount(); },90);
  }).observe(main,{childList:true,subtree:false});
}
camStart();
var n=0, iv=setInterval(function(){
  n++;
  camGuard();
  if(role()){ clearInterval(iv); boot(); }
  else if(n>80){ clearInterval(iv); }
},200);
document.addEventListener("visibilitychange",function(){ if(document.hidden) camStop(); });
})();
