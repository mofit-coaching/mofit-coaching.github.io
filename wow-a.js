/* MOFIT wow-a: spotlight first visit.
   A flashlight the visitor drags across the dark login screen: the MO FIT
   wordmark, a deadlift figure and the CTA only exist inside the beam.
   Shows once per session, only while the landing/login view is on screen. */
(function(){
"use strict";
if(matchMedia("(prefers-reduced-motion: reduce)").matches) return;
var KEY="mofitSpotA20261129", flag=false;
try{ flag=!!sessionStorage.getItem(KEY); }catch(e){}
if(flag) return;

var login=document.getElementById("loginView");
if(!login) return;

function visible(){ return login && !login.classList.contains("hidden")
  && !(document.getElementById("appView") && !document.getElementById("appView").classList.contains("hidden")); }

var ov=null, raf=0, tx=0, ty=0, cx=0, cy=0, last=0, idle=true;

function dismiss(go){
  if(!ov) return;
  try{ sessionStorage.setItem(KEY,"1"); }catch(e){}
  cancelAnimationFrame(raf);
  removeEventListener("pointermove",onMove);
  removeEventListener("keydown",onKey);
  ov.classList.add("spota-out");
  var el=ov; ov=null;
  setTimeout(function(){ if(el.parentNode) el.parentNode.removeChild(el); },650);
  document.documentElement.classList.remove("spota-lock");
  if(go==="start"){ try{ if(window.loginTab) loginTab("signup"); }catch(e){} }
}
function onMove(e){ tx=e.clientX; ty=e.clientY; idle=false; last=performance.now(); }
function onKey(e){ if(e.key==="Escape") dismiss(); }
function loop(t){
  if(!ov) return;
  if(idle||t-last>2400){
    var a=t/1400;
    tx=innerWidth/2+Math.cos(a)*innerWidth*0.30;
    ty=innerHeight*0.44+Math.sin(a*1.35)*innerHeight*0.22;
  }
  cx+=(tx-cx)*.085; cy+=(ty-cy)*.085;
  ov.style.setProperty("--x",cx+"px");
  ov.style.setProperty("--y",cy+"px");
  ov.style.setProperty("--r",(240+Math.sin(t/700)*14)+"px");
  raf=requestAnimationFrame(loop);
}

var ECG='<svg class="sa-ecg" viewBox="0 0 800 70" preserveAspectRatio="none" aria-hidden="true"><path d="M0,35 L180,35 L205,35 L215,12 L228,58 L240,20 L252,35 L430,35 L455,35 L465,12 L478,58 L490,20 L502,35 L800,35"/></svg>';
function layer(cls){
  return '<div class="sa-layer '+cls+'" '+(cls==="sa-lit"?'aria-hidden="true"':'')+'>'
    +'<div class="sa-fig"></div>'
    +'<div class="sa-wm">MO<i>FIT</i></div>'
    +'<h1>قوّتك مخبّاها <b>الضلمة</b></h1>'
    +'<p>درّب الضوء بنفسك… وشوف اللي جوّاك</p>'
    +(cls==="sa-base"?'<button type="button" class="sa-cta">ابدأ رحلتك</button>':'<span class="sa-cta" style="pointer-events:none">ابدأ رحلتك</span>')
    +'</div>';
}

function show(){
  if(ov||!visible()) return;
  try{
    ov=document.createElement("div");
    ov.id="spotA"; ov.setAttribute("role","dialog"); ov.setAttribute("aria-label","ترحيب مو فيت");
    ov.innerHTML=layer("sa-base")+layer("sa-lit")+'<div class="sa-vig"></div>'+ECG
      +'<div class="sa-hint">حرّك صباعك أو الماوس — الكشاف بيتبعك</div>'
      +'<button type="button" class="sa-skip">تخطي</button>';
    document.body.appendChild(ov);
    document.documentElement.classList.add("spota-lock");
    tx=cx=innerWidth/2; ty=cy=innerHeight*0.42;
    addEventListener("pointermove",onMove,{passive:true});
    addEventListener("keydown",onKey);
    ov.querySelector(".sa-base .sa-cta").addEventListener("click",function(){ dismiss("start"); });
    ov.querySelector(".sa-skip").addEventListener("click",function(){ dismiss(); });
    raf=requestAnimationFrame(loop);
  }catch(e){ if(ov){ ov.parentNode&&ov.parentNode.removeChild(ov); ov=null; } }
}

/* wait until the landing view is actually shown (guest), up to ~10s */
var tries=0, iv=setInterval(function(){
  tries++;
  if(visible()){ clearInterval(iv); show(); }
  else if(tries>40) clearInterval(iv);
},250);
})();
