/* ======================================================================
   MOFIT — توقعات الجسم (body weather forecast)
   A 7-day "weather" card for the client home. Reads the data the app
   already has (training logs, check-ins, steps) and turns it into a
   daily readiness forecast: صحو / غيوم / عاصفة (rest).
   Additive only: it appends one card at the end of the client home and
   never moves or re-orders existing cards.
   ====================================================================== */
(function(){
  "use strict";
  if(window.__mofitForecast) return; window.__mofitForecast=1;

  var st=document.createElement("style"); st.textContent=`
  .fcw{position:relative;overflow:hidden;background:linear-gradient(155deg,#0B1220,#162036 70%,#0B1220);color:#fff;border:0}
  .fcw:before{content:"";position:absolute;top:-70px;inset-inline-start:-40px;width:240px;height:240px;border-radius:50%;background:radial-gradient(circle,rgba(255,168,60,.42),transparent 66%);pointer-events:none}
  .fcw-h{display:flex;align-items:center;justify-content:space-between;position:relative}
  .fcw-h h3{font-size:.98rem;margin:0}
  .fcw-h span{font-size:.7rem;color:#93A4BA}
  .fcw-hero{display:flex;align-items:center;gap:14px;margin-top:12px;position:relative}
  .fcw-ic{width:74px;height:74px;border-radius:50%;flex:none;display:grid;place-items:center;background:radial-gradient(circle at 35% 30%,#FFE0A8,#FF8A1E 62%,#C44400);box-shadow:0 0 44px rgba(255,150,40,.55)}
  .fcw-ic i{display:block;width:30px;height:30px;border-radius:50%;background:rgba(255,255,255,.85);box-shadow:0 0 18px rgba(255,255,255,.9)}
  .fcw-cond{font-family:var(--disp);font-size:1.5rem;line-height:1.1}
  .fcw-sub{font-size:.76rem;color:#9FB0C6;margin-top:4px;line-height:1.5}
  .fcw-pct{margin-inline-start:auto;text-align:center}
  .fcw-pct b{font-family:var(--font-num);font-size:1.9rem;line-height:1;display:block}
  .fcw-pct span{font-size:.66rem;color:#93A4BA}
  .fcw-week{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin-top:14px}
  .fcw-d{border-radius:12px;padding:8px 2px 7px;text-align:center;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.03)}
  .fcw-d.now{border-color:rgba(255,143,60,.6);background:linear-gradient(180deg,rgba(255,120,40,.2),rgba(255,255,255,.03));box-shadow:0 0 22px -6px rgba(255,110,30,.6)}
  .fcw-d.rest{background:linear-gradient(180deg,rgba(120,40,60,.34),rgba(255,255,255,.03));border-color:rgba(255,90,90,.28)}
  .fcw-d b{display:block;font-size:.62rem;color:#93A4BA;font-weight:600}
  .fcw-d .e{font-size:1rem;line-height:1.5}
  .fcw-d .v{font-family:var(--font-num);font-size:.86rem}
  .fcw-why{margin-top:12px;border-top:1px solid rgba(255,255,255,.1);padding-top:10px}
  .fcw-r{display:flex;align-items:center;justify-content:space-between;padding:6px 0;font-size:.8rem;color:#C9D6E6}
  .fcw-r b{color:#fff;font-weight:700}
  .fcw-r b.g{color:#6EE7A8}
  .fcw-tip{margin-top:10px;font-size:.78rem;line-height:1.6;color:#FFD3B0;background:rgba(255,107,26,.12);border:1px solid rgba(255,143,60,.3);border-radius:12px;padding:10px 12px}
  `; document.head.appendChild(st);

  function days(){ return ["ح","ن","ث","ر","خ","ج","س"]; }

  /* readiness 0-100 for a given day offset, from real app data when present */
  function score(off){
    var logs=(S.logs||[]).filter(function(l){ return l.date; });
    var since=addDays(today(),off-6);
    var load=logs.filter(function(l){ return l.date>=since && l.date<=addDays(today(),off); }).length;
    var checks=(S.checks||[]).filter(function(c){ return c.date; });
    var last=checks.filter(function(c){ return c.date<=addDays(today(),off); }).sort(function(a,b){ return b.date<a.date?-1:1; })[0];
    var near=logs.filter(function(l){ return l.date>=addDays(today(),off-3) && l.date<addDays(today(),off); }).length;
    var base=90 - near*13 - load*2;
    if(last){
      if(last.sleep_hours) base += Math.min(6,Math.max(-8,(+last.sleep_hours-7)*5));
      if(last.stress) base -= (+last.stress)*3;
    }
    if(off>0) base -= off*1.5;
    return Math.max(28,Math.min(97,Math.round(base)));
  }
  function icon(v){
    if(v>=80) return '<svg viewBox="0 0 24 24" width="20" height="20"><circle cx="12" cy="12" r="5" fill="#FFB020"/><g stroke="#FFB020" stroke-width="1.8" stroke-linecap="round"><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"/></g></svg>';
    if(v>=62) return '<svg viewBox="0 0 24 24" width="20" height="20"><circle cx="9" cy="9" r="4" fill="#FFB020"/><path d="M6 19h11a4 4 0 0 0 .6-8 5.6 5.6 0 0 0-10.4 1.4A3.8 3.8 0 0 0 6 19z" fill="#A9BBD0"/></svg>';
    if(v>=48) return '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M6 19h11a4 4 0 0 0 .6-8 5.6 5.6 0 0 0-10.4 1.4A3.8 3.8 0 0 0 6 19z" fill="#93A4BA"/></svg>';
    return '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M6 15h11a4 4 0 0 0 .6-8 5.6 5.6 0 0 0-10.4 1.4A3.8 3.8 0 0 0 6 15z" fill="#8B9CB2"/><path d="M13 14l-3 5h3l-1 4 5-7h-3l1-2z" fill="#FF8C6A"/></svg>';
  }
  function kind(v){ return v>=80?{t:"صحو"}:v>=62?{t:"غيوم"}:v>=48?{t:"مغيم"}:{t:"عاصفة"}; }

  function html(){
    var now=score(0), k=kind(now), cells="";
    days().forEach(function(d,i){
      var v=score(i), kk=kind(v), isRest=v<48;
      cells+='<div class="fcw-d'+(i===0?" now":"")+(isRest?" rest":"")+'"><b>'+(i===0?"اليوم":d)+'</b><span class="e">'+icon(v)+'</span><div class="v">'+v+'</div></div>';
    });
    var rest=score(0)<48;
    return '<div class="card fcw" id="fcwCard"><div class="fcw-h"><h3>🌤️ توقعات الجسم</h3><span>أسبوع '+currentWeek(S.client||{})+'</span></div>'
      +'<div class="fcw-hero"><div class="fcw-ic">'+icon(now).replace('width="20" height="20"','width="34" height="34"')+'</div><div><div class="fcw-cond">'+k.t+'</div><div class="fcw-sub">'+(rest?"جسمك بيطلب راحة النهاردة":"يوم كويس للتمرين — كمّل على برنامجك")+'</div></div>'
      +'<div class="fcw-pct"><b>'+now+'%</b><span>جاهزية</span></div></div>'
      +'<div class="fcw-week">'+cells+'</div>'
      +'<div class="fcw-why"><div class="fcw-r"><span>آخر ٧ أيام تمرين</span><b>'+((S.logs||[]).filter(function(l){return l.date>=addDays(today(),-6);}).length)+'</b></div>'
      +'<div class="fcw-r"><span>آخر تسجيل وزن/نوم</span><b class="g">'+((S.checks||[]).length?"متسجل":"مش متسجل")+'</b></div>'
      +'<div class="fcw-r"><span>الأسبوع في البرنامج</span><b>'+currentWeek(S.client||{})+'</b></div></div>'
      +'<div class="fcw-tip">العاصفة مش ضعف — دي إشارة راحة. لو حاولت تمرّن يوم عاصفة، التطبيق هينصحك تأجّله.</div></div>';
  }

  function mount(){
    var root=document.getElementById("app")||document.getElementById("home")||document.querySelector("main");
    if(!root||document.getElementById("fcwCard")) return;
    var d=document.createElement("div"); d.innerHTML=html();
    root.appendChild(d.firstChild);
  }

  var orig=window.viewHome;
  if(typeof orig==="function"){
    window.viewHome=function(el){ var r=orig.apply(this,arguments); try{ var d=document.createElement("div"); d.innerHTML=html(); el.appendChild(d.firstChild); }catch(e){} return r; };
  }
})();
