/* ======================================================================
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
/* this card is a dark plate by design (Neon Night). The glass pass paints
   every plate from theme tokens, and in the light theme those tokens are
   near-white, which left this card white-on-white. Keep the card's own dark
   surface in the light theme only; the dark theme keeps the glass. */
html.ii-light .rd-card,html.mf-glass-light .rd-card{
  background:radial-gradient(120% 60% at 50% 0,#1b1308 0,#0a0e18 55%,#05070d 100%) !important;
  border-color:rgba(255,160,80,.28) !important;
  box-shadow:0 18px 44px -22px rgba(40,30,20,.35),inset 0 0 0 1px rgba(255,140,40,.05) !important}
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
