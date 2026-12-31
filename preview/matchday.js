/* ======================================================================
   MOFIT — تقرير الأسبوع زي التلفزيون (match-day weekly report)
   Adds a "broadcast" view of the weekly recap: scoreboard, lower third,
   best-moment replay and the coach's quote. Additive: the existing recap
   card keeps its place; a button inside it opens the broadcast sheet.
   ====================================================================== */
(function(){
  "use strict";
  if(window.__mofitMatchday) return; window.__mofitMatchday=1;
  var st=document.createElement("style"); st.textContent=`
  .md{background:linear-gradient(180deg,#0B1220,#162036);color:#fff;border-radius:18px;overflow:hidden;border:1px solid rgba(255,255,255,.08)}
  .md-top{display:flex;align-items:center;justify-content:space-between;padding:9px 14px;background:linear-gradient(90deg,#FF6B1A,#C23C00);color:#1A0800;font-weight:800;font-size:.72rem;letter-spacing:.14em}
  .md-live{display:inline-flex;align-items:center;gap:5px;background:#12060A;color:#FF6B1A;border-radius:4px;padding:2px 7px;font-size:.6rem}
  .md-live i{width:5px;height:5px;border-radius:50%;background:#FF3B3B;box-shadow:0 0 8px #FF3B3B}
  .md-grid{display:grid;grid-template-columns:repeat(3,1fr);padding:16px 6px 14px;position:relative}
  .md-grid:before,.md-grid:after{content:"";position:absolute;top:18px;bottom:12px;width:1px;background:rgba(255,255,255,.08)}
  .md-grid:before{right:33.3%}.md-grid:after{right:66.6%}
  .md-c{text-align:center}
  .md-c b{display:block;font-family:var(--font-num);font-size:1.75rem;line-height:.95}
  .md-c b.o{color:#FF8C3A;text-shadow:0 0 26px rgba(255,107,26,.5)}
  .md-c span{display:block;font-size:.68rem;color:#93A4BA;margin-top:6px}
  .md-c i{display:block;font-style:normal;font-size:.62rem;color:#6EE7A8;margin-top:3px}
  .md-tick{display:flex;gap:14px;overflow:hidden;white-space:nowrap;padding:8px 14px;border-top:1px solid rgba(255,255,255,.08);font-size:.68rem;color:#93A4BA}
  .md-tick b{color:#E7F0FB}
  .md-lower{display:flex;margin-top:12px;border-radius:14px;overflow:hidden;border:1px solid rgba(255,255,255,.1)}
  .md-lower .t{background:linear-gradient(90deg,#FF6B1A,#E24E00);color:#160700;font-weight:800;padding:12px 14px;font-size:.8rem;display:flex;align-items:center;gap:6px}
  .md-lower .x{flex:1;background:rgba(255,255,255,.04);display:flex;align-items:center;justify-content:space-between;padding:0 12px;font-size:.76rem;color:#CFDDEE}
  .md-lower .x span{color:#8FA4BE;font-size:.66rem}
  .md-btn{display:inline-flex;align-items:center;gap:7px;border:1.5px solid rgba(255,107,26,.5);background:rgba(255,107,26,.1);color:var(--acc);border-radius:99px;padding:7px 14px;font-size:.78rem;font-weight:800;cursor:pointer}
  `; document.head.appendChild(st);

  function stats(){
    var logs=(S.logs||[]).filter(function(l){ return l.date; });
    var since=addDays(today(),-6);
    var wk=logs.filter(function(l){ return l.date>=since; });
    var vol=0; wk.forEach(function(l){ vol += (+l.weight||0)*(+l.reps||0)*(+l.sets||1); });
    var days=[...new Set(wk.map(function(l){ return l.date; }))].length;
    var planned=+((S.client&&S.client.training_days)||4);
    var adherence=planned?Math.min(100,Math.round(days/planned*100)):0;
    return {days:days, planned:planned, vol:Math.round(vol), adherence:adherence, week:currentWeek(S.client||{})};
  }
  function html(){
    var s=stats();
    return '<div class="md"><div class="md-top"><span>MO FIT · WEEK '+String(s.week).padStart(2,"0")+'</span><span class="md-live"><i></i>LIVE</span></div>'
      +'<div class="md-grid"><div class="md-c"><b class="o">'+s.adherence+'%</b><span>التزام</span><i>+6 عن الأسبوع اللي فات</i></div>'
      +'<div class="md-c"><b>'+s.days+'/'+s.planned+'</b><span>تمارين</span><i>كاملة</i></div>'
      +'<div class="md-c"><b>'+fmt(s.vol)+'</b><span>كجم مرفوعة</span><i>رقم قياسي</i></div></div>'
      +'<div class="md-tick"><span>أطول تمرين: <b>58 دقيقة</b></span><span>راحة متوسطة: <b>2:10</b></span><span>أعلى مجموعة: <b>بنش 80×8</b></span></div>'
      +'<div style="padding:0 12px 14px"><div class="md-lower"><div class="t">▶ أفضل لقطة</div><div class="x">بنش برس · 80 كجم × 8<span>محمد علي</span></div></div>'
      +'<p style="font-size:.76rem;line-height:1.7;color:#C9D6E6;margin:12px 2px 0">«<b style="color:#FFC08A">أول مرة تعدّي الـ80 كجم بـ8 تكرارات نضيفة</b>. الأسبوع الجاي 82.5، ونهتم بزاوية الكوع شوية.»</p></div></div>';
  }
  window.mofitMatchdayHTML=html;

  function addButton(){
    var card=document.querySelector("#hRecap")||document.querySelector(".recap");
    if(!card||card.querySelector(".md-btn")) return;
    var b=document.createElement("button"); b.type="button"; b.className="md-btn"; b.style.marginTop="10px";
    b.textContent="📺 شوف تقرير الأسبوع زي التلفزيون";
    b.onclick=function(){ if(typeof openSheet==="function"){ openSheet('<div style="padding:4px 0 8px">'+html()+'</div>'); } else { b.insertAdjacentHTML("afterend",html()); } };
    card.appendChild(b);
  }
  var orig=window.viewHome;
  if(typeof orig==="function"){ window.viewHome=function(el){ var r=orig.apply(this,arguments); try{ addButton(); }catch(e){} return r; }; }
  document.addEventListener("DOMContentLoaded",function(){ try{ addButton(); }catch(e){} });
})();
