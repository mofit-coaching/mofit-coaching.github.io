/* ======================================================================
   MOFIT — شاشة تحميل "المرحلة" + إشعار إنجاز (game-style loading)
   Replaces the plain spinner while the app loads with a barbell whose
   plates fill as loading progresses, then a gold toast for streaks.
   Additive: creates its own overlay and removes it after load.
   ====================================================================== */
(function(){
  "use strict";
  if(window.__mofitLevelLoading) return; window.__mofitLevelLoading=1;
  var st=document.createElement("style"); st.textContent=`
  .ll{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;background:radial-gradient(90% 55% at 50% 38%,#14263f,#080e18 55%,#04070c);color:#fff;transition:opacity .45s}
  .ll.out{opacity:0;pointer-events:none}
  .ll-in{text-align:center;width:100%;max-width:380px;padding:0 22px}
  .ll-brand{font-family:var(--font-num);letter-spacing:.42em;font-size:.8rem;color:#7E93AE;margin-bottom:26px}
  .ll-brand b{color:var(--acc)}
  .ll-k{font-size:.68rem;letter-spacing:.3em;color:#FFB020;font-family:var(--font-num)}
  .ll-h{font-family:var(--disp);font-size:2.6rem;line-height:1.1;margin-top:6px}
  .ll-s{font-size:.8rem;color:#93A4BA;margin-top:8px}
  .ll-bar{position:relative;height:86px;margin:26px 0 4px;display:flex;align-items:center;justify-content:center}
  .ll-rod{position:absolute;left:0;right:0;height:4px;border-radius:3px;background:linear-gradient(90deg,rgba(120,160,210,.2),rgba(120,160,210,.45),rgba(120,160,210,.2))}
  .ll-rod i{position:absolute;inset:0;width:0;border-radius:3px;background:linear-gradient(90deg,var(--acc),#FFB020);box-shadow:0 0 22px rgba(255,140,40,.7);transition:width .35s}
  .ll-p{position:absolute;top:50%;transform:translateY(-50%);border-radius:6px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);transition:.3s}
  .ll-p.on{border-color:rgba(255,150,60,.75);background:linear-gradient(180deg,rgba(255,150,60,.95),rgba(190,70,0,.95));box-shadow:0 0 22px rgba(255,120,30,.6)}
  .ll-pc{text-align:center;font-family:var(--font-num);font-size:1.5rem}
  .ll-pc span{font-size:.7rem;color:#8FA4BE}
  .ll-toast{position:fixed;bottom:22px;left:16px;right:16px;z-index:10000;display:flex;align-items:center;gap:12px;padding:13px 15px;border-radius:16px;
    background:linear-gradient(120deg,rgba(255,190,60,.22),rgba(30,22,6,.94));border:1px solid rgba(255,190,60,.45);color:#fff;
    box-shadow:0 24px 50px -18px rgba(0,0,0,.8);animation:llup .5s ease both}
  .ll-toast .m{width:42px;height:42px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#FFE9A8,#FFB020 55%,#B47300);display:grid;place-items:center;font-family:var(--font-num);color:#3A2400;flex:none}
  .ll-toast b{display:block;font-size:.86rem}
  .ll-toast small{color:#C9B98E;font-size:.7rem}
  @keyframes llup{from{transform:translateY(20px);opacity:0}}
  `; document.head.appendChild(st);

  function bar(){
    var p=[[74,86],[56,64],[42,46]], h='<div class="ll-bar"><div class="ll-rod"><i id="llFill"></i></div>';
    p.forEach(function(x,i){ h+='<div class="ll-p" style="width:14px;height:'+x[1]+'px;right:'+x[0]+'px"></div>'; });
    p.forEach(function(x,i){ h+='<div class="ll-p" style="width:14px;height:'+x[1]+'px;left:'+x[0]+'px"></div>'; });
    return h+'</div>';
  }
  function show(){
    if(document.getElementById("llScreen")) return;
    var wk=(typeof currentWeek==="function")?currentWeek(S.client||{}):1;
    var days=(S.client&&S.client.training_days)||4;
    var d=document.createElement("div"); d.id="llScreen"; d.className="ll";
    d.innerHTML='<div class="ll-in"><div class="ll-brand">MO <b>FIT</b></div>'
      +'<div class="ll-k">MO FIT · PROGRAM</div><div class="ll-h">المرحلة '+wk+'</div>'
      +'<div class="ll-s">'+days+' أيام في الأسبوع · بنجهّز تمرين النهاردة</div>'
      +bar()+'<div class="ll-pc"><b id="llPct">0</b>% <span>بنجهّز</span></div></div>';
    document.body.appendChild(d);
    var p=0, fill=d.querySelector("#llFill"), pct=d.querySelector("#llPct");
    var t=setInterval(function(){
      p=Math.min(100,p+Math.max(5,Math.round((100-p)*.2)));
      fill.style.width=p+"%"; pct.textContent=p;
      d.querySelectorAll(".ll-p").forEach(function(el,i){ el.classList.toggle("on", p > (i+1)*15); });
      if(p>=100){ clearInterval(t); setTimeout(hide,600); }
    },180);
    return d;
  }
  function hide(){ var d=document.getElementById("llScreen"); if(!d) return; d.classList.add("out"); setTimeout(function(){ d.remove(); },500); }
  function toastAchievement(days){
    if(document.querySelector(".ll-toast")) return;
    var t=document.createElement("div"); t.className="ll-toast";
    t.innerHTML='<div class="m">'+days+'</div><div><b>إنجاز جديد — '+days+' يوم متواصل</b><small>فتحت شارة الالتزام الذهبية</small></div>';
    document.body.appendChild(t); setTimeout(function(){ t.remove(); },5200);
  }
  window.mofitLevelLoading=show; window.mofitAchievement=toastAchievement;
  /* Guests (no saved Supabase session) go from the splash straight to login. This stage
     loader only covers the signed-in app boot, and on the guest path it appeared after
     the login screen was already usable and swallowed taps for ~2s, so skip it there. */
  function signedIn(){
    try{
      for(var i=0;i<localStorage.length;i++){
        var k=localStorage.key(i)||"";
        if(/^sb-.*-auth-token(\.\d+)?$/.test(k)){ var v=localStorage.getItem(k); if(v&&v!=="null") return true; }
      }
    }catch(e){}
    return false;
  }
  if(document.readyState==="loading"){ document.addEventListener("DOMContentLoaded",function(){ if(signedIn()) setTimeout(show,60); }); }
})();
