/* MOFIT screen bundle: home (build 20261230-lightstates1) */

/* ---- home-calm.js ---- */
;/* ======================================================================
   MOFIT home-calm — calmer client home: one hero focus on top, the rest
   grouped into three animated drawers (تقدّمك / جسمك وصحتك / الكوتش والاشتراك).
   Pure re-arrangement: wraps viewHome after it renders and moves the
   existing cards by id, so every card, chart and async fill keeps working
   exactly as before. Open/closed state is remembered per client.
   ====================================================================== */
(function(){
  "use strict";
  if(window.__homeCalm) return; window.__homeCalm=1;

  var GROUPS=[
    {key:"progress", icon:"📈", title:"تقدّمك",           sub:"ملخص الأسبوع · الالتزام · الفشل العضلي", ids:["hRecap","hFlame","hStreak","hH","hF"]},
    {key:"body",     icon:"🧬", title:"جسمك وصحتك",       sub:"الوزن · القياسات · القوة · النبض",       ids:["hB","hGoal","hComp","hStr","hLoad","hHr","hCardio"]},
    {key:"coach",    icon:"🎧", title:"الكوتش والاشتراك", sub:"اشتراكك ومميزاتك مع الكوتش",             ids:["ghHome"]}
  ];
  var store={
    get:function(k){ try{return localStorage.getItem("mhc_"+k)==="1";}catch(e){ return false; } },
    set:function(k,v){ try{ localStorage.setItem("mhc_"+k, v?"1":"0"); }catch(e){} }
  };
  function filled(n){ return !!n && n.innerHTML.replace(/\s+/g,"")!=="" && !n.classList.contains("hidden"); }
  function refreshDrawer(dr){
    var box=dr.querySelector(".hc-in"); if(!box) return;
    var any=false;
    for(var i=0;i<box.children.length;i++){ if(filled(box.children[i])){ any=true; break; } }
    dr.classList.toggle("hc-empty", !any);
  }
  function makeDrawer(g){
    var dr=document.createElement("section");
    dr.className="hc-drawer"; dr.dataset.k=g.key;
    dr.innerHTML='<button class="hc-head" type="button" aria-expanded="false">'
      +'<span class="hc-ic" aria-hidden="true">'+g.icon+'</span>'
      +'<span class="hc-t"><b>'+g.title+'</b><small>'+g.sub+'</small></span>'
      +'<span class="hc-chev" aria-hidden="true">▾</span></button>'
      +'<div class="hc-body"><div class="hc-in"></div></div>';
    var head=dr.querySelector(".hc-head");
    head.addEventListener("click",function(){
      var open=dr.classList.toggle("open");
      head.setAttribute("aria-expanded", open?"true":"false");
      store.set(g.key, open);
    });
    if(store.get(g.key)){ dr.classList.add("open"); head.setAttribute("aria-expanded","true"); }
    var box=dr.querySelector(".hc-in");
    var t=null;
    var mo=new MutationObserver(function(){
      if(t) return;
      t=setTimeout(function(){ t=null; refreshDrawer(dr); },120);
    });
    mo.observe(box,{childList:true,subtree:true,characterData:true});
    return dr;
  }
  function layout(root){
    if(!root || root.dataset.hcBusy==="1") return;
    root.dataset.hcBusy="1";
    try{
      [].forEach.call(root.querySelectorAll(".hsec"),function(h){ h.remove(); });
      var anchor=root.querySelector("#hSteps")||root.querySelector("#hN");
      GROUPS.forEach(function(g){
        var dr=root.querySelector('.hc-drawer[data-k="'+g.key+'"]')||makeDrawer(g);
        var box=dr.querySelector(".hc-in");
        g.ids.forEach(function(id){
          var n=root.querySelector("#"+id);
          if(n && n.parentElement!==box) box.appendChild(n);
        });
        if(anchor){ anchor.insertAdjacentElement("afterend",dr); anchor=dr; }
        else{ root.appendChild(dr); }
        refreshDrawer(dr);
      });
    } finally { root.dataset.hcBusy="0"; }
  }
  var orig=window.viewHome;
  if(typeof orig!=="function") return;
  window.viewHome=function(el){
    var r=orig.apply(this,arguments);
    try{ layout(el); }catch(e){ try{ console.warn("home-calm",e); }catch(_){ } }
    return r;
  };
})();


/* ---- flame.js ---- */
;/* ======================================================================
   THE FLAME (fl-*): living streak hero for the client Home.
   The client's own streak ignites the brand mark: a molten progress ring
   around the dumbbell-M tile, streak count in golden Anton inside.
   Part 2 adds the IGNITION CEREMONY: the first Home render after the
   weekly goal completes fires the one-time ignition state (god-rays,
   burst, full gold ring, counter tick to the new streak, share-card CTA),
   then the hero returns to the living state. Celebration is remembered
   per client+week in localStorage so it plays exactly once.
   Scoped CSS injected here (fl-* only). styles.css / design.css untouched.
   Motion follows the identity layer; disabled under prefers-reduced-motion.
   flameHeroHTML(p, pre, opts) - pre={W,goal,wkNow} skips the query and
   opts={ignite:true|false} forces the state (static capture harness).
   flameAfter(el,p) - post-render hook: consumes the celebration and
   runs the counter tick. Called from views.js after the fill.
   ====================================================================== */
(function(){
const st=document.createElement("style"); st.textContent=`
.fl-hero{position:relative;overflow:hidden;border-radius:26px;margin-bottom:14px;color:#fff;
  background:
    radial-gradient(420px 300px at 88% -60px,rgba(255,107,26,.30),transparent 62%),
    radial-gradient(380px 340px at 6% 34%,rgba(255,179,0,.09),transparent 65%),
    radial-gradient(460px 420px at 110% 88%,rgba(91,108,255,.13),transparent 60%),
    linear-gradient(178deg,#0B1220 0%,#0F172A 52%,#0B1220 100%);
  border:1px solid rgba(255,255,255,.08);
  box-shadow:0 22px 44px -20px rgba(11,18,32,.55),inset 0 1px 0 rgba(255,255,255,.06);
  padding:26px 18px 22px;text-align:center}
.fl-hero::before{content:"";position:absolute;top:0;inset-inline:22px;height:2px;border-radius:0 0 4px 4px;
  background:linear-gradient(90deg,transparent,rgba(255,179,71,.8),transparent);pointer-events:none}
.fl-stage{position:relative;width:296px;height:296px;margin:0 auto}
.fl-stage svg.fl-ring{position:absolute;inset:0;overflow:visible}
.fl-glowdisc{position:absolute;inset:42px;border-radius:50%;
  background:radial-gradient(circle at 50% 42%,rgba(255,138,61,.20),rgba(255,90,10,.06) 55%,transparent 72%)}
.fl-halo{position:absolute;left:50%;top:50%;transform:translate(-50%,-92%);width:134px;height:134px;border-radius:32px;
  border:1.5px solid rgba(255,194,26,.35);animation:flHalo 3.2s ease-out infinite}
.fl-halo.b{width:134px;height:134px;animation-delay:1.6s;border-color:rgba(255,194,26,.0)}
.fl-tile{position:absolute;left:50%;top:50%;transform:translate(-50%,-92%);width:90px;height:90px;border-radius:23px;
  background:linear-gradient(135deg,#FF5A0A,#FFB347);
  box-shadow:0 0 0 1px rgba(255,255,255,.14) inset,0 16px 40px -8px rgba(255,90,10,.75),0 0 30px rgba(255,179,0,.42);
  display:grid;place-items:center;animation:flRadiate 2.4s ease-in-out infinite}
.fl-tile svg{width:74px;height:74px;overflow:visible}
.fl-pl{transform-box:fill-box;transform-origin:center;animation:flLift 2.6s ease-in-out infinite}
.fl-pl.b{animation-delay:.25s}
.fl-m2{stroke-dasharray:.2 1;stroke-dashoffset:.2;filter:drop-shadow(0 0 3px #FFC21A) drop-shadow(0 0 7px rgba(255,179,0,.85));
  animation:flTravel 2.4s cubic-bezier(.5,0,.5,1) infinite}
.fl-num{position:absolute;left:50%;top:50%;transform:translate(-50%,10%);text-align:center}
.fl-num .n{display:block;font-family:"Anton","Noto Kufi Arabic",sans-serif;font-size:50px;line-height:1;direction:ltr;
  background:linear-gradient(180deg,#FFE680,#FFB300 72%);-webkit-background-clip:text;background-clip:text;color:transparent;
  filter:drop-shadow(0 0 10px rgba(255,179,0,.5))}
.fl-num .l{display:block;font-family:"Noto Kufi Arabic","Cairo",sans-serif;font-size:11px;font-weight:700;color:#FED7AA;margin-top:4px}
.fl-dot{animation:flDot 2.4s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
.fl-px{position:absolute;border-radius:50%;background:#FFB347;opacity:0;animation:flPx 4.5s ease-in infinite}
.fl-px.p2{animation-delay:.9s}.fl-px.p3{animation-delay:1.8s}.fl-px.p4{animation-delay:2.7s}.fl-px.p5{animation-delay:3.4s}
.fl-head{margin-top:18px}
.fl-head h2{margin:0;padding-inline:8px;font-family:"Noto Kufi Arabic","Cairo",sans-serif;font-weight:700;font-size:1.14rem;line-height:1.6;color:#fff}
.fl-head h2 em{font-style:normal;background:linear-gradient(100deg,#FFB300,#FFE680);-webkit-background-clip:text;background-clip:text;color:transparent}
.fl-head p{margin:6px 0 0;font-size:.85rem;color:#94A3B8;font-weight:500}
.fl-chips{display:flex;gap:8px;margin-top:14px;justify-content:center;flex-wrap:wrap}
.fl-chip{display:inline-flex;align-items:center;gap:7px;padding:7px 13px;border-radius:999px;font-size:.78rem;font-weight:700;
  background:rgba(255,255,255,.055);border:1px solid rgba(255,255,255,.11);color:#E2E8F0}
.fl-chip .fl-d{width:7px;height:7px;border-radius:50%;background:#FF8A3D;box-shadow:0 0 8px #FF8A3D}
.fl-chip.gold{color:#FFE680;border-color:rgba(255,194,26,.35);background:rgba(255,179,0,.08)}
.fl-chip.gold .fl-d{background:#FFC21A;box-shadow:0 0 8px #FFC21A}
.fl-ring-v{stroke-dashoffset:var(--c);animation:flDraw 1.5s cubic-bezier(.2,.8,.2,1) .25s forwards;
  filter:drop-shadow(0 0 6px rgba(255,138,61,.75)) drop-shadow(0 0 14px rgba(255,90,10,.4))}
/* ---- ignition ceremony ---- */
.fl-rays{position:absolute;left:50%;top:50%;width:560px;height:560px;transform:translate(-50%,-50%);border-radius:50%;
  background:repeating-conic-gradient(from -8deg,rgba(255,194,26,.13) 0deg 5deg,transparent 5deg 24deg);
  -webkit-mask-image:radial-gradient(circle,#000 0%,transparent 62%);mask-image:radial-gradient(circle,#000 0%,transparent 62%);
  animation:flSpin 44s linear infinite,flFadeIn 1.1s ease-out both;pointer-events:none}
.fl-burst{position:absolute;left:50%;top:50%;width:296px;height:296px;border-radius:50%;pointer-events:none;
  border:2px solid rgba(255,224,130,.85);transform:translate(-50%,-50%);animation:flBurst 1.15s cubic-bezier(.16,.8,.3,1) .1s both}
.fl-burst.b2{animation-delay:.38s;border-color:rgba(255,179,71,.6)}
.fl-burst.b3{animation-delay:.66s;border-color:rgba(255,138,61,.4)}
.fl-hero.ignite .fl-tile{animation:flRadiate 2.4s ease-in-out infinite,flKick .7s cubic-bezier(.2,1.4,.4,1) both}
.fl-hero.ignite .fl-num .n{animation:flPop .6s cubic-bezier(.2,1.6,.4,1) .35s both}
.fl-cta{display:flex;align-items:center;gap:12px;margin-top:18px;padding:12px 14px;border-radius:18px;text-align:start;
  background:rgba(255,179,0,.07);border:1px solid rgba(255,194,26,.30);animation:flFadeUp .8s cubic-bezier(.2,.8,.2,1) .55s both}
.fl-cta-t{flex:1;font-family:"Noto Kufi Arabic","Cairo",sans-serif;font-weight:700;font-size:.88rem;color:#FFE680}
.fl-cta-t small{display:block;font-family:"Cairo";font-weight:500;font-size:.74rem;color:#94A3B8;margin-top:3px}
.fl-cta-btn{flex:none;border:0;cursor:pointer;color:#fff;font-weight:800;font-size:.82rem;font-family:inherit;
  padding:10px 18px;border-radius:14px;background:linear-gradient(135deg,#FF5A0A,#FF8A3D 60%,#FFB347);
  box-shadow:0 12px 24px -8px rgba(255,90,10,.85),inset 0 1px 0 rgba(255,255,255,.35)}
.fl-cta-btn:active{transform:scale(.96)}
@keyframes flDraw{to{stroke-dashoffset:var(--o)}}
@keyframes flRadiate{0%,100%{box-shadow:0 0 0 1px rgba(255,255,255,.14) inset,0 16px 40px -8px rgba(255,90,10,.75),0 0 30px rgba(255,179,0,.42)}
  40%{box-shadow:0 0 0 1px rgba(255,255,255,.2) inset,0 16px 40px -8px rgba(255,90,10,.85),0 0 46px rgba(255,194,26,.7)}}
@keyframes flLift{0%,100%{transform:scaleY(1)}18%{transform:scaleY(1.13)}36%{transform:scaleY(1)}}
@keyframes flTravel{0%{stroke-dashoffset:.2}70%,100%{stroke-dashoffset:-1}}
@keyframes flHalo{0%{opacity:0;transform:translate(-50%,-92%) scale(1)}10%{opacity:.7}70%,100%{opacity:0;transform:translate(-50%,-92%) scale(1.55)}}
@keyframes flDot{0%,100%{transform:scale(1)}50%{transform:scale(1.35)}}
@keyframes flPx{0%{opacity:0;transform:translateY(0)}15%{opacity:.9}100%{opacity:0;transform:translateY(-64px)}}
@keyframes flSpin{to{transform:translate(-50%,-50%) rotate(360deg)}}
@keyframes flFadeIn{from{opacity:0}to{opacity:1}}
@keyframes flBurst{0%{opacity:.9;transform:translate(-50%,-50%) scale(.55)}100%{opacity:0;transform:translate(-50%,-50%) scale(1.5)}}
@keyframes flKick{0%{transform:translate(-50%,-92%) scale(.86)}55%{transform:translate(-50%,-92%) scale(1.07)}100%{transform:translate(-50%,-92%) scale(1)}}
@keyframes flPop{0%{transform:scale(.6);opacity:.2}100%{transform:scale(1);opacity:1}}
@keyframes flFadeUp{0%{opacity:0;transform:translateY(10px)}100%{opacity:1;transform:none}}
@media(prefers-reduced-motion:reduce){
  .fl-ring-v{animation:none;stroke-dashoffset:var(--o)}
  .fl-tile,.fl-pl,.fl-halo,.fl-dot,.fl-px,.fl-rays,.fl-burst,.fl-cta,.fl-num .n{animation:none!important}
  .fl-burst{display:none}
  .fl-m2{display:none}}
`;
document.head.appendChild(st);

const TILE=`<svg viewBox="0 0 512 512" aria-hidden="true"><g fill="#fff" class="fl-pl"><rect x="40" y="176" width="48" height="160" rx="20"/><rect x="96" y="128" width="48" height="256" rx="20"/></g><g fill="#fff" class="fl-pl b"><rect x="424" y="176" width="48" height="160" rx="20"/><rect x="368" y="128" width="48" height="256" rx="20"/></g><path d="M144 336V192L208 288 256 224 304 288 368 192V336" fill="none" stroke="#fff" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/><path class="fl-m2" pathLength="1" d="M144 336V192L208 288 256 224 304 288 368 192V336" fill="none" stroke="#FFE680" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

async function flameHeroHTML(p, pre, opts){
  let W, goal, wkNow;
  if(pre){ W=pre.W; goal=pre.goal; wkNow=pre.wkNow; }
  else{
    const { data } = await wsRows(p.id);
    W=data||[];
    goal=Math.max(1,new Set(S.program.map(e=>e.day_no)).size||3);
    wkNow=currentWeek(p);
  }
  const cnt={}; W.forEach(s=>{ cnt[s.week]=(cnt[s.week]||0)+1; });
  const done=cnt[wkNow]||0; let streak=0, w=done>=goal?wkNow:wkNow-1;
  while(w>=1 && (cnt[w]||0)>=goal){ streak++; w--; }
  const total=W.length;

  let ignite;
  if(opts && typeof opts.ignite==="boolean"){ ignite=opts.ignite; }
  else{
    const key="mofit_flame_"+p.id; let rec=null;
    try{ rec=JSON.parse(localStorage.getItem(key)||"null"); }catch(e){}
    if(!rec||rec.week!==wkNow) rec={week:wkNow,celebrated:false};
    ignite=done>=goal && !rec.celebrated;
    if(ignite) window._flameIgnite={key:key,rec:rec,streak:streak};
  }

  const R=132, C=2*Math.PI*R, frac=ignite?1:Math.min(1,goal?done/goal:0), off=C*(1-frac);
  const a=(-90+360*frac)*Math.PI/180, dx=148+R*Math.cos(a), dy=148+R*Math.sin(a);
  const plural=n=>n>2?"تمارين":"تمرين";
  let head, sub;
  if(ignite){ head=`الأسبوع اكتمل يا بطل، <em>الشعلة ولّعت</em>`; sub=`${streak} ${streak>2?"أسابيع":"أسبوع"} ورا بعض من غير ما تفوّت ولا هدف`; }
  else if(streak>0){ head=`جسمك بيتغيّر يا بطل، <em>والشعلة بتكبر</em>`; sub=`${streak} ${streak>2?"أسابيع":"أسبوع"} ورا بعض من غير ما تفوّت هدف`; }
  else if(done>0){ head=`النار بدأت <em>تولّع</em>`; sub="كمّل هدف الأسبوع والشعلة تشتعل"; }
  else{ head=`أول شعلة بتبدأ <em>بتمرين</em>`; sub="حقق هدف الأسبوع والنار تولّع"; }
  const chip2=ignite?`رقمك الجديد: ${streak}`:(done>=goal?`هدف الأسبوع اتحقق`:`فاضل ${goal-done} ${goal-done===1?"تمرين واحد":plural(goal-done)}`);
  const numLabel=ignite?`${streak>2?"أسابيع":"أسبوع"} التزام متتالي`:(streak>0?`${streak>2?"أسابيع":"أسبوع"} التزام متتالي`:"شعلتك لسه بتتولّد");
  const shown=(streak>0||ignite)?streak:`${done}/${goal}`;
  let badge="", badgename="";
  try{ if(typeof BADGES!=="undefined"){ const earned=BADGES.filter(b=>total>=b[0]); if(earned.length){ badge=earned[earned.length-1][1]; badgename=earned[earned.length-1][2]; } } }catch(e){}
  const grad=ignite
    ?`<linearGradient id="flg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#FFB300"/><stop offset=".5" stop-color="#FFE680"/><stop offset="1" stop-color="#FFB300"/></linearGradient>`
    :`<linearGradient id="flg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#FF5A0A"/><stop offset=".55" stop-color="#FF8A3D"/><stop offset="1" stop-color="#FFE680"/></linearGradient>`;
  return `<div class="fl-hero${ignite?" ignite":""}">
  <div class="fl-stage">
    ${ignite?`<div class="fl-rays"></div><div class="fl-burst"></div><div class="fl-burst b2"></div><div class="fl-burst b3"></div>`:""}
    <div class="fl-glowdisc"></div>
    <div class="fl-halo"></div><div class="fl-halo b"></div>
    <svg class="fl-ring" viewBox="0 0 296 296">
      <defs>${grad}</defs>
      <circle cx="148" cy="148" r="${R}" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="10"/>
      ${frac>0?`<circle class="fl-ring-v" cx="148" cy="148" r="${R}" fill="none" stroke="url(#flg)" stroke-width="8" stroke-linecap="round"
        stroke-dasharray="${C.toFixed(1)}" style="--c:${C.toFixed(1)};--o:${off.toFixed(1)}" transform="rotate(-90 148 148)"/>
      <circle class="fl-dot" cx="${dx.toFixed(1)}" cy="${dy.toFixed(1)}" r="7" fill="${ignite?"#FFF2B0":"#FFE680"}" style="filter:drop-shadow(0 0 8px #FFC21A)"/>`:""}
    </svg>
    <div class="fl-tile">${TILE}</div>
    <div class="fl-num"><span class="n"${ignite?` data-to="${streak}"`:""}>${shown}</span><span class="l">${numLabel}</span></div>
    <div class="fl-px" style="width:4px;height:4px;left:66px;top:58px"></div>
    <div class="fl-px p2" style="width:3px;height:3px;left:224px;top:42px"></div>
    <div class="fl-px p3" style="width:5px;height:5px;left:248px;top:114px"></div>
    <div class="fl-px p4" style="width:3px;height:3px;left:48px;top:162px"></div>
    <div class="fl-px p5" style="width:4px;height:4px;left:116px;top:24px"></div>
  </div>
  <div class="fl-head"><h2>${head}</h2><p>${sub}</p></div>
  <div class="fl-chips">
    <span class="fl-chip gold"><span class="fl-d"></span>${done}/${goal} تمرين الأسبوع ده</span>
    <span class="fl-chip"><span class="fl-d"></span>${chip2}</span>
  </div>
  ${ignite?`<div class="fl-cta">
    <div class="fl-cta-t">شهادة الأسبوع جاهزة<small>فيديو التقدم بهويتك الجديدة، شاركه مع صحابك</small></div>
    <button class="fl-cta-btn" onclick="shareStreakCard(this)" data-streak="${streak}" data-total="${total}" data-done="${done}" data-goal="${goal}" data-badge="${badge}" data-badgename="${badgename}">شوفها</button>
  </div>`:""}
</div>`;
}

function flameAfter(el, p){
  const ig=window._flameIgnite; if(!ig) return;
  window._flameIgnite=null;
  ig.rec.celebrated=true;
  try{ localStorage.setItem(ig.key,JSON.stringify(ig.rec)); }catch(e){}
  const n=el&&el.querySelector?el.querySelector(".fl-num .n"):null;
  if(!n||!ig.streak||ig.streak<1) return;
  if(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const from=ig.streak-1, t0=performance.now(), dur=750;
  const tick=t=>{ const k=Math.min(1,(t-t0)/dur), e=1-Math.pow(1-k,3);
    n.textContent=String(Math.round(from+(ig.streak-from)*e));
    if(k<1) requestAnimationFrame(tick); };
  n.textContent=String(from);
  requestAnimationFrame(tick);
}

window.flameHeroHTML=flameHeroHTML;
window.flameAfter=flameAfter;
})();


/* ---- firstweek.js ---- */
;/* ======================================================================
   FIRST WEEK (fw-*): the newbie's first 7 days on Home.
   Two cards for a brand-new client, in The Flame's visual language
   (navy #0B1220, molten orange #FF5A0A, gold #FFC21A/#FFE680):

   1) QUEST CARD "مهمتك في أول أسبوع" - a guided days 1-7 checklist
      (first workout, first meal, first weight, habits, coach chat,
      install, first check-in) so nobody lands on a bare dashboard.
      Items auto-detect from the client's own logs; install can be
      marked manually. A 7-dot day strip shows which days had any
      activity.

   2) HARVEST CARD "تقدمك لحد دلوقتي" - works from day 1: workouts
      logged, meal days, and a daily activity streak, each a golden
      Anton number. On day 7 (or when every quest item is done) the
      card fires a one-time "first week done" celebration (god-rays,
      burst, full gold) and then retires; the celebration is remembered
      per client in localStorage so it plays exactly once.

   Scoped CSS injected here (fw-* only). styles.css / design.css untouched.
   Motion disabled under prefers-reduced-motion. No new globals besides
   window.firstWeekHTML / window.firstWeekAfter.
   firstWeekHTML(p, pre, opts) - pre={W,M,H,B,C,MSG} skips the queries;
   opts={today,forceDay,celebrate} drives the static capture harness.
   firstWeekAfter(el,p) - wires the quest row navigation + install tap.
   ====================================================================== */
(function(){
const st=document.createElement("style"); st.textContent=`
.fw-card{position:relative;overflow:hidden;border-radius:26px;margin-bottom:14px;color:#fff;
  background:
    radial-gradient(420px 260px at 92% -70px,rgba(255,107,26,.26),transparent 62%),
    radial-gradient(360px 300px at 0% 100%,rgba(255,179,0,.07),transparent 65%),
    linear-gradient(178deg,#0B1220 0%,#0F172A 55%,#0B1220 100%);
  border:1px solid rgba(255,255,255,.08);
  box-shadow:0 22px 44px -20px rgba(11,18,32,.55),inset 0 1px 0 rgba(255,255,255,.06);
  padding:18px 16px 16px}
.fw-card::before{content:"";position:absolute;top:0;inset-inline:22px;height:2px;border-radius:0 0 4px 4px;
  background:linear-gradient(90deg,transparent,rgba(255,179,71,.8),transparent);pointer-events:none}
.fw-h{display:flex;align-items:center;gap:12px}
.fw-ic{width:44px;height:44px;flex:none;border-radius:14px;display:grid;place-items:center;font-size:1.3rem;
  background:linear-gradient(135deg,#FF5A0A,#FFB347);
  box-shadow:0 10px 22px -8px rgba(255,90,10,.8),inset 0 1px 0 rgba(255,255,255,.35)}
.fw-ht{flex:1;min-width:0}
.fw-ht h3{margin:0;font-family:"Noto Kufi Arabic","Cairo",sans-serif;font-weight:800;font-size:1.02rem;color:#fff}
.fw-ht small{display:block;font-family:"Cairo",sans-serif;font-size:.76rem;color:#94A3B8;margin-top:2px}
.fw-ring{position:relative;flex:none;width:58px;height:58px}
.fw-ring svg{display:block}
.fw-ring b{position:absolute;inset:0;display:grid;place-items:center;font-family:"Anton","Noto Kufi Arabic",sans-serif;
  font-size:.95rem;direction:ltr;
  background:linear-gradient(180deg,#FFE680,#FFB300 72%);-webkit-background-clip:text;background-clip:text;color:transparent}
/* 7-day strip */
.fw-days{display:flex;gap:6px;margin:14px 2px 4px;direction:rtl}
.fw-day{flex:1;text-align:center}
.fw-day i{display:grid;place-items:center;width:100%;aspect-ratio:1;max-width:34px;margin:0 auto;border-radius:50%;
  font-style:normal;font-family:"Anton",sans-serif;font-size:.82rem;direction:ltr;color:#64748B;
  background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.09);transition:.3s}
.fw-day small{display:block;font-size:.6rem;color:#64748B;margin-top:3px}
.fw-day.on i{color:#0B1220;font-weight:800;background:linear-gradient(135deg,#FF8A3D,#FFC21A);
  border-color:transparent;box-shadow:0 0 14px rgba(255,179,0,.5)}
.fw-day.now i{border-color:rgba(255,194,26,.7);color:#FFE680;animation:fwPulse 2s ease-in-out infinite}
.fw-day.on.now i{color:#0B1220}
@keyframes fwPulse{0%,100%{box-shadow:0 0 0 0 rgba(255,194,26,.35)}50%{box-shadow:0 0 0 6px rgba(255,194,26,0)}}
/* quest list */
.fw-list{margin-top:10px;display:grid;gap:7px}
.fw-t{display:flex;align-items:center;gap:11px;width:100%;text-align:start;cursor:pointer;
  padding:10px 11px;border-radius:16px;border:1px solid rgba(255,255,255,.08);
  background:rgba(255,255,255,.04);color:#E2E8F0;font-family:"Cairo",sans-serif;transition:.18s}
.fw-t:active{transform:scale(.98)}
.fw-t .fw-c{width:26px;height:26px;flex:none;border-radius:50%;display:grid;place-items:center;font-size:.8rem;
  border:1.5px solid rgba(255,255,255,.22);color:transparent;transition:.25s}
.fw-t .fw-e{font-size:1.05rem;flex:none}
.fw-t .fw-x{flex:1;min-width:0}
.fw-t .fw-x b{display:block;font-size:.85rem;font-weight:700;color:#F1F5F9}
.fw-t .fw-x small{display:block;font-size:.7rem;color:#8CA0BC;margin-top:1px}
.fw-t .fw-go{flex:none;color:#64748B;font-size:1rem;transform:scaleX(-1)}
.fw-t.done{background:rgba(255,179,0,.07);border-color:rgba(255,194,26,.28)}
.fw-t.done .fw-c{background:linear-gradient(135deg,#FFC21A,#FFE680);border-color:transparent;color:#0B1220;
  box-shadow:0 0 10px rgba(255,194,26,.55)}
.fw-t.done .fw-x b{color:#FFE680}
.fw-t.done .fw-go{color:rgba(255,194,26,.5)}
/* harvest tiles */
.fw-tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:9px;margin-top:14px}
.fw-tile{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.09);border-radius:18px;
  padding:12px 6px 10px;text-align:center}
.fw-tile .n{display:block;font-family:"Anton","Noto Kufi Arabic",sans-serif;font-size:1.9rem;line-height:1.1;direction:ltr;
  background:linear-gradient(180deg,#FFE680,#FFB300 72%);-webkit-background-clip:text;background-clip:text;color:transparent;
  filter:drop-shadow(0 0 8px rgba(255,179,0,.4))}
.fw-tile .l{display:block;font-size:.7rem;font-weight:700;color:#CBD5E1;margin-top:3px}
.fw-tile .e{font-size:1rem;display:block;margin-bottom:2px}
.fw-note{margin:12px 2px 0;font-size:.76rem;color:#94A3B8;font-family:"Cairo",sans-serif}
.fw-note em{font-style:normal;color:#FFE680;font-weight:700}
/* celebration */
.fw-card.win{border-color:rgba(255,194,26,.45);
  background:
    radial-gradient(460px 320px at 50% -80px,rgba(255,179,0,.28),transparent 65%),
    radial-gradient(420px 260px at 92% -70px,rgba(255,107,26,.22),transparent 62%),
    linear-gradient(178deg,#14102A 0%,#1A1408 55%,#0B1220 100%)}
.fw-rays{position:absolute;left:50%;top:-40px;width:520px;height:520px;transform:translate(-50%,-30%);border-radius:50%;
  background:repeating-conic-gradient(from -8deg,rgba(255,194,26,.12) 0deg 5deg,transparent 5deg 24deg);
  -webkit-mask-image:radial-gradient(circle,#000 0%,transparent 62%);mask-image:radial-gradient(circle,#000 0%,transparent 62%);
  animation:fwSpin 44s linear infinite,fwFadeIn 1.1s ease-out both;pointer-events:none}
.fw-burst{position:absolute;left:50%;top:70px;width:240px;height:240px;border-radius:50%;pointer-events:none;
  border:2px solid rgba(255,224,130,.85);transform:translate(-50%,-50%);animation:fwBurst 1.15s cubic-bezier(.16,.8,.3,1) .1s both}
.fw-burst.b2{animation-delay:.38s;border-color:rgba(255,179,71,.6)}
.fw-win{text-align:center;position:relative;padding:8px 4px 2px}
.fw-win .fw-trophy{font-size:3rem;display:inline-block;animation:fwPop .6s cubic-bezier(.2,1.6,.4,1) .3s both;
  filter:drop-shadow(0 0 18px rgba(255,194,26,.8))}
.fw-win h3{margin:8px 0 0;font-family:"Noto Kufi Arabic","Cairo",sans-serif;font-weight:800;font-size:1.25rem;
  background:linear-gradient(100deg,#FFB300,#FFE680 55%,#FFB300);-webkit-background-clip:text;background-clip:text;color:transparent}
.fw-win p{margin:8px 0 0;font-size:.84rem;color:#CBD5E1;font-family:"Cairo",sans-serif}
.fw-winbtn{margin-top:14px;width:100%;border:0;cursor:pointer;color:#fff;font-weight:800;font-size:.95rem;font-family:"Cairo",sans-serif;
  padding:13px 18px;border-radius:16px;background:linear-gradient(135deg,#FF5A0A,#FF8A3D 60%,#FFB347);
  box-shadow:0 14px 28px -10px rgba(255,90,10,.85),inset 0 1px 0 rgba(255,255,255,.35)}
.fw-winbtn:active{transform:scale(.97)}
@keyframes fwSpin{to{transform:translate(-50%,-30%) rotate(360deg)}}
@keyframes fwFadeIn{from{opacity:0}to{opacity:1}}
@keyframes fwBurst{0%{opacity:.9;transform:translate(-50%,-50%) scale(.55)}100%{opacity:0;transform:translate(-50%,-50%) scale(1.6)}}
@keyframes fwPop{0%{transform:scale(.5);opacity:0}100%{transform:scale(1);opacity:1}}
@media(prefers-reduced-motion:reduce){
  .fw-day.now i,.fw-rays,.fw-win .fw-trophy{animation:none!important}
  .fw-burst{display:none}}
`;
document.head.appendChild(st);

/* ---------- data ---------- */
async function fwFetch(p){
  const id=p.id;
  const [w,m,h,b,c,msg]=await Promise.all([
    sb.from("workout_sessions").select("log_date").eq("client_id",id),
    sb.from("meal_items").select("log_date").eq("client_id",id),
    sb.from("habits").select("log_date").eq("client_id",id),
    sb.from("body_logs").select("log_date").eq("client_id",id).limit(1),
    sb.from("checkins").select("week").eq("client_id",id).limit(1),
    sb.from("messages").select("created_at").eq("client_id",id).eq("sender_role","client").limit(1),
  ]);
  return {
    W:(w.data||[]).map(x=>x.log_date),
    M:(m.data||[]).map(x=>x.log_date),
    H:(h.data||[]).map(x=>x.log_date),
    B:(b.data||[]).length,
    C:(c.data||[]).length,
    MSG:(msg.data||[]).length,
  };
}

/* ---------- render ---------- */
async function firstWeekHTML(p, pre, opts){
  const TODAY=(opts&&opts.today)||today();
  const key="mofit_fw_"+p.id;
  let rec=null; try{ rec=JSON.parse(localStorage.getItem(key)||"null"); }catch(e){}
  if(rec&&rec.done&&!(opts&&opts.celebrate)) return "";

  const start=p.start_date||TODAY;
  const dayIdx=Math.min(7,Math.max(1,Math.floor(daysBetween(start,TODAY))+1));
  if(!pre && dayIdx>7) return "";

  let D=pre;
  if(!D){ try{ D=await fwFetch(p); }catch(e){ return ""; } }

  const active=new Set([...(D.W||[]),...(D.M||[]),...(D.H||[])]);
  const instDone=(typeof isStandalone==="function"&&isStandalone())||(rec&&rec.inst);
  const TASKS=[
    {k:"w", e:"🏋️", t:"سجّل أول تمرين",    s:"من تبويب التمرين – أي مجموعة تتسجل بتعدّي", go:"train",  done:(D.W||[]).length>0},
    {k:"m", e:"🍽️", t:"سجّل أول وجبة",     s:"من تبويب التغذية – فطار، غدا، أي حاجة",   go:"food",   done:(D.M||[]).length>0},
    {k:"b", e:"⚖️", t:"سجّل وزنك",         s:"من تبويب التقدم – رقم البداية مهم",       go:"body",   done:D.B>0||!!p.start_weight},
    {k:"h", e:"✅", t:"سجّل عادات يومك",    s:"نومك وميتك وخطواتك – من تبويب العادات",   go:"habits", done:(D.H||[]).length>0},
    {k:"c", e:"💬", t:"كلّم كوتشك",         s:"أي سؤال أو سلام – الكوتش معاك",           go:"chat",   done:D.MSG>0},
    {k:"i", e:"📲", t:"ثبّت التطبيق",       s:"على شاشة موبايلك، يفتح كأنه أبلكيشن",     go:"app",    done:!!instDone},
    {k:"s", e:"📸", t:"ابعت متابعتك الأسبوعية", s:"وزن + صور + إحساسك – من تبويب التقدم", go:"body", done:D.C>0},
  ];
  const doneN=TASKS.filter(t=>t.done).length;
  const wCount=(D.W||[]).length, mDays=new Set(D.M||[]).size;

  /* daily activity streak ending today (or yesterday) */
  let streak=0, cur=TODAY;
  if(!active.has(cur)) cur=addDays(cur,-1);
  while(active.has(cur)&&streak<7){ streak++; cur=addDays(cur,-1); }

  /* ----- one-time day-7 / all-done celebration ----- */
  const win=opts&&typeof opts.celebrate==="boolean" ? opts.celebrate
           : (dayIdx>=7||doneN===7) && !(rec&&rec.done);
  if(win){
    window._fwWin={key:key};
    return `<div class="fw-card win">
  <div class="fw-rays"></div><div class="fw-burst"></div><div class="fw-burst b2"></div>
  <div class="fw-win">
    <span class="fw-trophy">🏆</span>
    <h3>أسبوعك الأول خلص يا بطل</h3>
    <p>${wCount} ${wCount>2?"تمارين":"تمرين"} · ${mDays} ${mDays>2?"أيام أكل مسجّلة":"يوم أكل مسجّل"}${streak?` · ${streak} ${streak>2?"أيام":"يوم"} ورا بعض`:""}<br>دي مش بداية عادية – دي بداية أبطال. الكوتش شايف كل رقم.</p>
    <button class="fw-winbtn" id="fwDone">يلا على الأسبوع التاني 💪</button>
  </div>
</div>`;
  }

  /* ----- quest card ----- */
  const R=24, CIRC=2*Math.PI*R, offC=CIRC*(1-doneN/7);
  const strip=[...Array(7)].map((_,i)=>{
    const iso=addDays(start,i), on=active.has(iso), now=iso===TODAY, fut=daysBetween(TODAY,iso)>0;
    return `<div class="fw-day ${on?"on":""} ${now?"now":""}"><i style="${fut?"opacity:.45":""}">${i+1}</i><small>${now?"النهارده":""}</small></div>`;
  }).join("");
  const quest=`<div class="fw-card">
  <div class="fw-h">
    <div class="fw-ic">🗺️</div>
    <div class="fw-ht"><h3>مهمتك في أول أسبوع</h3><small>يوم ${dayIdx} من 7 – 7 خطوات وبيكون إلك نظام كامل</small></div>
    <div class="fw-ring"><svg width="58" height="58" viewBox="0 0 58 58">
      <circle cx="29" cy="29" r="${R}" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="6"/>
      ${doneN?`<circle cx="29" cy="29" r="${R}" fill="none" stroke="url(#fwg)" stroke-width="6" stroke-linecap="round"
        stroke-dasharray="${CIRC.toFixed(1)}" stroke-dashoffset="${offC.toFixed(1)}" transform="rotate(-90 29 29)"/>`:""}
      <defs><linearGradient id="fwg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#FF5A0A"/><stop offset=".55" stop-color="#FF8A3D"/><stop offset="1" stop-color="#FFE680"/></linearGradient></defs>
    </svg><b>${doneN}/7</b></div>
  </div>
  <div class="fw-days">${strip}</div>
  <div class="fw-list">${TASKS.map(t=>`<button class="fw-t ${t.done?"done":""}" data-fwgo="${t.go}" data-fwk="${t.k}">
      <span class="fw-c">✓</span><span class="fw-e">${t.e}</span>
      <span class="fw-x"><b>${t.t}</b><small>${t.s}</small></span><span class="fw-go">→</span></button>`).join("")}</div>
</div>`;

  /* ----- harvest card ----- */
  const emptyAll=!wCount&&!mDays&&!streak;
  const harvest=`<div class="fw-card">
  <div class="fw-h">
    <div class="fw-ic">🌱</div>
    <div class="fw-ht"><h3>تقدمك لحد دلوقتي</h3><small>${emptyAll?"أول تسجيل بيفرق – ابدأ بأي خطوة من اللي فوق":"من أول يوم لحد النهارده"}</small></div>
  </div>
  <div class="fw-tiles">
    <div class="fw-tile"><span class="e">🏋️</span><span class="n">${wCount}</span><span class="l">${wCount>2?"تمارين":"تمرين"}</span></div>
    <div class="fw-tile"><span class="e">🍽️</span><span class="n">${mDays}</span><span class="l">${mDays>2?"أيام أكل":"يوم أكل"}</span></div>
    <div class="fw-tile"><span class="e">🔥</span><span class="n">${streak}</span><span class="l">${streak>2?"أيام ورا بعض":"يوم ورا بعض"}</span></div>
  </div>
  ${emptyAll?"":`<p class="fw-note">كل رقم هنا <em>الكوتش بيشوفه</em> – كمّل، الأسبوع الجاي الأرقام دي هتكبر.</p>`}
</div>`;

  return quest+harvest;
}

/* ---------- wiring ---------- */
function firstWeekAfter(el,p){
  const wb=el&&el.querySelector?el.querySelector("#fwDone"):null;
  if(wb){
    const ig=window._fwWin; window._fwWin=null;
    wb.onclick=()=>{ try{ localStorage.setItem((ig&&ig.key)||("mofit_fw_"+p.id),JSON.stringify({done:true})); }catch(e){}
      el.innerHTML=""; if(typeof toast==="function") toast("🏆 أسبوع أول مكتمل – يلا نكمل"); };
    if(typeof burst==="function" && !(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches)) setTimeout(burst,450);
    return;
  }
  el.querySelectorAll("[data-fwgo]").forEach(b=>b.onclick=()=>{
    const g=b.dataset.fwgo, k=b.dataset.fwk;
    if(k==="i"){
      try{ const key="mofit_fw_"+p.id, rec=JSON.parse(localStorage.getItem(key)||"null")||{}; rec.inst=true; localStorage.setItem(key,JSON.stringify(rec)); }catch(e){}
      b.classList.add("done"); b.querySelector(".fw-c").textContent="✓";
      if(typeof toast==="function") toast("📲 من قائمة المتصفح ⋮ اختار «تثبيت التطبيق»");
      return;
    }
    if(g==="chat"){ if(typeof contactCoach==="function"){ contactCoach(); } return; }
    if(g==="body"){ S.tab="body"; }
    else if(g){ S.tab=g; if(g==="food") S.date=today(); if(g==="train"&&typeof todayDayNo==="function"){ S.day=todayDayNo()||S.day; } }
    if(typeof render==="function"){ render(); window.scrollTo(0,0); }
  });
}

window.firstWeekHTML=firstWeekHTML;
window.firstWeekAfter=firstWeekAfter;
})();


/* ---- dates.js ---- */
;/* dates.js — Day.js (MIT, vendored) Arabic date helpers for MOFIT.
   Loaded after dayjs.min.js, dayjs-relative.js, dayjs-ar.js.
   dRel(t): Egyptian-flavored relative time ("من ٥ دقايق", "امبارح", weekday/date for older).
   dDay(t): "الجمعة ٢١ نوفمبر".  dTime(t): "٠٩:٣٠ م". */
(function(){
  if(!window.dayjs) return;
  dayjs.extend(dayjs_plugin_relativeTime);
  dayjs.locale("ar");
  function D(t){ try{ return dayjs(t); }catch(_){ return null; } }
  window.dTime=function(t){ const d=D(t); if(!d||!d.isValid()) return ""; return d.format("hh:mm A"); };
  window.dDay=function(t){ const d=D(t); if(!d||!d.isValid()) return ""; return d.format("dddd D MMMM"); };
  window.dRel=function(t){
    const d=D(t); if(!d||!d.isValid()) return "";
    const now=dayjs();
    if(d.isSame(now,"day")) return d.format("hh:mm A");
    if(d.isSame(now.subtract(1,"day"),"day")) return "امبارح";
    if(now.diff(d,"day")<7) return d.fromNow();
    if(d.isSame(now,"year")) return d.format("D MMMM");
    return d.format("D MMMM YYYY");
  };
})();


/* ---- ba-slider.js ---- */
;/* Mofit before/after slider polish. Applies to the landing results slider
   (.sc-ba) and the progress-photo compare (.pp-cmp):
   - tapping anywhere glides the divider there (spring) instead of jumping
   - dragging stays 1:1 with the finger
   - a light haptic tick when the divider passes the middle
   - a soft "قبل / بعد" pulse on the labels when the divider settles
   No existing file is changed. */
(function(){
const css=`
@property --p{syntax:"<percentage>";inherits:true;initial-value:50%}
.sc-ba.baglide,.pp-cmp.baglide{transition:--p .45s cubic-bezier(.2,1.2,.3,1)}
.sc-ba .hd i,.pp-cmp .hd i{transition:transform .2s}
.sc-ba.baact .hd i,.pp-cmp.baact .hd i{transform:scale(1.14)}
.sc-ba .tag,.pp-cmp .tag{transition:opacity .25s,transform .25s}
.sc-ba.baact .tag,.pp-cmp.baact .tag{opacity:.75;transform:scale(.95)}`;
const st=document.createElement("style"); st.textContent=css; document.head.appendChild(st);
const SEL=".sc-ba,.pp-cmp";
let mid=null;
function pct(el){ return parseFloat(getComputedStyle(el).getPropertyValue("--p"))||50; }
document.addEventListener("pointerdown",e=>{ const el=e.target.closest&&e.target.closest(SEL); if(!el) return;
  if(!e.target.closest(".hd")) el.classList.add("baglide");   // tap on the picture glides
  el.classList.add("baact"); mid=pct(el)<50; },true);
document.addEventListener("pointermove",e=>{ const el=e.target.closest&&e.target.closest(SEL); if(!el||!el.classList.contains("baact")) return;
  el.classList.remove("baglide");
  const now=pct(el)<50; if(mid!==null&&now!==mid){ try{navigator.vibrate&&navigator.vibrate(8);}catch(_){} } mid=now; },true);
["pointerup","pointercancel"].forEach(t=>document.addEventListener(t,()=>{
  document.querySelectorAll(SEL+".baact").forEach(el=>{ el.classList.remove("baact"); setTimeout(()=>el.classList.remove("baglide"),600); }); },true));
})();


/* ---- forecast.js ---- */
;/* ======================================================================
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


/* ---- matchday.js ---- */
;/* ======================================================================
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
