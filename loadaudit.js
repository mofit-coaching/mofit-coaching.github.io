/* ======================================================================
   MOFIT LOAD AUDIT (la-*) — coach-side view of a client's training load.

   1) Weekly sets per muscle against volume landmarks (MEV / MAV / MRV),
      colour-coded, planned from the program and logged from set_logs.
   2) Movement-pattern coverage of the program (squat, hinge, horizontal
      push, vertical push, horizontal pull, vertical pull, carry/core).
   3) Per-exercise progression across weeks (sets, reps, RIR) and a deload
      check after 6-8 weeks of logged hard training.

   Read-only: nothing here writes to a program, a log or a profile, and the
   client's program is never changed. No number is estimated — a figure with
   no data shows «—» and the screen says which data is missing.
   Mounted as a tab in the coach client panel (S.setupTab === "load").
   ====================================================================== */
(function(){
if(window.__mofitLoadAudit) return; window.__mofitLoadAudit=1;

/* ---------- 1. volume landmarks ---------- */
/* MEV / MAV / MRV are the RP volume landmarks (Israetel & Hoffmann): a
   practitioner framework, not a trial result. The peer-reviewed anchors that
   bracket the bands are in the sheet behind «الأرقام دي جاية منين؟», and each
   muscle's row there names the source it comes from. */
const LM={
  "صدر":        {mv:4, mev:6,  mav:[12,20], mrv:22, rp:"صدر",        baz:true,  merged:""},
  "ضهر":        {mv:8, mev:10, mav:[14,22], mrv:25, rp:"ضهر",        baz:false, merged:""},
  "أكتاف":      {mv:0, mev:8,  mav:[16,22], mrv:26, rp:"سايد + خلفي دلت", baz:false, merged:"الأمامي بياخد شغله من البريس، فالحساب هنا على السايد والخلفي زي ما RP بيعدّهم"},
  "باي":        {mv:5, mev:8,  mav:[14,20], mrv:26, rp:"باي",        baz:true,  merged:""},
  "تراي":       {mv:4, mev:6,  mav:[10,14], mrv:18, rp:"تراي",       baz:true,  merged:""},
  "أمامية":     {mv:6, mev:8,  mav:[12,18], mrv:20, rp:"أمامية (كواد)", baz:true, merged:""},
  "خلفية/أرداف":{mv:4, mev:6,  mav:[10,16], mrv:20, rp:"هامسترنج (والأرداف لوحدها 4–12)", baz:false, merged:"التطبيق بيعدّ الهامسترنج والأرداف في خانة واحدة، فخدنا أرقام الهامسترنج (الأعلى)"},
  "سمانة":      {mv:6, mev:8,  mav:[12,16], mrv:20, rp:"سمانة",      baz:false, merged:""},
  "بطن":        {mv:0, mev:0,  mav:[16,20], mrv:25, rp:"بطن",        baz:false, merged:"RP بيحط MEV للبطن = 0 لأنه بياخد شغل غير مباشر من التمارين المركبة"},
};
const MUSCLE_ORDER=["صدر","ضهر","أكتاف","باي","تراي","أمامية","خلفية/أرداف","سمانة","بطن"];

/* ---------- 2. movement patterns ---------- */
/* First match wins. Names that match nothing are listed by name instead of
   being forced into a pattern, so a zero here always means a real zero. */
const PATTERNS=[
  ["core",    "Carry / Core · كور",       /CRUNCH|PLANK|DEAD BUG|BIRD DOG|PALLOF|HOLLOW|ROLLOUT|LEG RAISE|KNEE RAISE|CARRY|FARMER|SIDE BEND|CAT-?CAMEL|BREATHING|PELVIC TILT|MOUNTAIN CLIMBER|AB WHEEL|SIT-?UP|CURL-?UP|HANGING|SUPERMAN/i],
  ["hinge",   "Hinge · دفع الحوض",        /DEADLIFT|RDL|ROMANIAN|HIP THRUST|GLUTE BRIDGE|HIP EXTENSION|PULL-?THROUGH|GOOD MORNING|NORDIC|BACK EXTENSION|HYPEREXTENSION|SWING/i],
  ["squat",   "Squat · قرفصاء",           /SQUAT|HACK|LEG PRESS|LUNGE|SPLIT|STEP-?UP|SIT TO STAND|WALL SIT/i],
  ["vpull",   "Vertical pull · سحب لتحت", /PULLDOWN|PULL-?UP|CHIN-?UP|PULLOVER/i],
  ["vpush",   "Vertical push · دفع لفوق", /SHOULDER PRESS|OVERHEAD PRESS|MILITARY|ARNOLD|PIKE|PUSH PRESS|HANDSTAND|LANDMINE/i],
  ["hpush",   "Horizontal push · دفع",    /BENCH|CHEST PRESS|PEC|FLY|DIP|PUSH-?UP|FLOOR PRESS|SMITH MACHINE|PRESS MACHINE|DB PRESS|BB PRESS|INCLINE PRESS|DECLINE PRESS/i],
  ["hpull",   "Horizontal pull · سحب",    /ROW/i],
];
/* isolation that would otherwise be caught by a pattern word (a lateral raise is
   not a vertical push, a rear-delt fly is not a chest press): left out on purpose. */
const PATTERN_SKIP=/REAR DELT FLY|FACE PULL|TRICEPS EXTENSION|PUSHDOWN|SKULL|LATERAL RAISE|SHRUG|CALF|KICKBACK|ABDUCTION|CHEST PASS/i;
/* names the app's own muscle map does not classify yet, so a chest press is not
   counted as «أخرى». Only these two; the screen names them where they appear. */
const MUSCLE_FIX={"30-DEGREE INCLINE SMITH MACHINE":"صدر","INCLINE PRESS MACHINE":"صدر"};

/* ---------- styles (scoped to la-) ---------- */
(function(){
  if(document.querySelector("style[data-loadaudit]")) return;
  const st=document.createElement("style");
  st.setAttribute("data-loadaudit","1");
  st.textContent=`
.la-wrap{max-width:760px}
.la-row{display:grid;grid-template-columns:84px 1fr 62px;gap:9px;align-items:center;padding:9px 0;border-top:1px solid rgba(244,241,234,.09)}
.la-row:first-of-type{border-top:0}
.la-m{font-weight:700;font-size:.76rem;color:#F4F1EA;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.la-bar{position:relative;height:13px;direction:ltr}
.la-track{position:absolute;inset:0;border-radius:7px;overflow:hidden;display:flex;background:rgba(244,241,234,.06);box-shadow:inset 0 0 0 1px rgba(244,241,234,.08)}
.la-z{height:100%;display:block;flex:none}
.la-mk{display:block;position:absolute;top:50%;transform:translate(-50%,-50%);pointer-events:none;z-index:2}
.la-mk.lg{width:12px;height:12px;border-radius:50%;background:#FF6B1A;box-shadow:0 0 0 2px #0E1116,0 0 10px -1px rgba(255,107,26,.95)}
.la-mk.pl{width:3px;height:19px;border-radius:2px;background:#F4F1EA;box-shadow:0 0 0 1.5px rgba(14,17,22,.75)}
.la-num{font:800 .9rem/1 'Anton',Outfit,system-ui,sans-serif;color:#F4F1EA;white-space:nowrap;text-align:end}
.la-num small{display:block;font:600 .62rem/1.5 'IBM Plex Sans Arabic',system-ui,sans-serif;color:#9AA7C2;margin-top:3px}
.la-legend{display:flex;flex-wrap:wrap;gap:9px;margin:4px 0 8px;font-size:.62rem;color:#9AA7C2}
.la-legend span{display:inline-flex;align-items:center;gap:4px}
.la-legend i{display:inline-block;width:9px;height:9px;border-radius:50%}
.la-legend i.pl{width:3px;height:12px;border-radius:2px;background:#F4F1EA}
.la-pat{padding:9px 0;border-top:1px solid rgba(244,241,234,.09)}
.la-pat:first-of-type{border-top:0}
.la-pat.zero{background:rgba(248,113,113,.10);border-radius:11px;padding:9px 9px;margin-top:2px}
.la-path{display:flex;align-items:baseline;gap:8px}
.la-pat b{font-size:.76rem;color:#F4F1EA;font-weight:700;direction:ltr;text-align:start}
.la-pat span{font-size:.64rem;color:#9AA7C2;margin-inline-start:8px;text-align:end}
.la-pat .n{font:800 .95rem/1 'Anton',Outfit,system-ui,sans-serif;color:#F4F1EA;min-width:22px;text-align:start}
.la-mini{height:4px;border-radius:2px;background:rgba(244,241,234,.09);margin-top:6px;overflow:hidden;max-width:260px}
.la-mini i{display:block;height:100%;background:#34D399;border-radius:2px}
.la-exd{border-top:1px solid rgba(244,241,234,.09)}
.la-exd:first-of-type{border-top:0}
.la-exs{list-style:none;display:flex;align-items:center;gap:9px;padding:10px 0;cursor:pointer}
.la-exs::-webkit-details-marker{display:none}
.la-exs b{font-size:.7rem;color:#F4F1EA;direction:ltr;text-align:start;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:700;flex:0 1 auto;max-width:58%}
.la-exs[aria-disabled="true"]{cursor:default}
.la-spark{display:flex;gap:2px;align-items:flex-end;height:20px;direction:ltr;flex:none;width:64px}
.la-spark i{display:block;flex:1;min-width:3px;border-radius:2px;background:rgba(52,211,153,.55)}
.la-spark i.last{background:#FF6B1A}
.la-spark i.none{background:rgba(244,241,234,.12);height:20%!important}
.la-chg{font-size:.62rem;font-weight:700;white-space:nowrap;text-align:end;margin-inline-start:auto;flex:none}
.la-stripwrap{padding:0 0 10px}
.la-strip{display:flex;gap:5px;overflow-x:auto;direction:ltr;padding-bottom:3px;scrollbar-width:thin}
.la-wk{flex:none;min-width:62px;border-radius:9px;background:rgba(244,241,234,.05);border:1px solid rgba(244,241,234,.1);padding:5px 6px;text-align:center}
.la-wk i{display:block;font:700 .56rem/1.4 'IBM Plex Sans Arabic',system-ui,sans-serif;color:#9AA7C2;font-style:normal}
.la-wk b{display:block;font:400 .8rem/1.2 'Anton',Outfit,system-ui,sans-serif;color:#F4F1EA}
.la-wk em{display:block;font:600 .54rem/1.5 'IBM Plex Sans Arabic',system-ui,sans-serif;color:#9AA7C2;font-style:normal}
.la-wk.none{border-style:dashed;background:transparent}
.la-wk.none b{color:#5C6879}
.la-note{font-size:.63rem;line-height:1.9;color:#9AA7C2;margin:8px 0 0}
.la-note b{color:#E9E4D9}
.la-state{border-radius:13px;padding:11px 12px;border:1px solid;font-size:.75rem;line-height:1.95;color:#F4F1EA}
.la-state b{display:block;font-size:.85rem;margin-bottom:4px}
.la-kv{display:flex;flex-wrap:wrap;gap:6px;margin-top:9px}
.la-kv span{font-size:.62rem;color:#E9E4D9;background:rgba(244,241,234,.07);border:1px solid rgba(244,241,234,.13);border-radius:99px;padding:3px 8px}
.la-sum{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}
.la-sum span{font-size:.64rem;color:#E9E4D9;background:rgba(244,241,234,.07);border:1px solid rgba(244,241,234,.13);border-radius:99px;padding:4px 9px}
`;
  document.head.appendChild(st);
})();

/* ---------- helpers ---------- */
const C={low:"#7DD3FC", zero:"#94A3B8", ok:"#34D399", high:"#FBBF24", over:"#F87171"};
function bandOf(m,v){
  const L=LM[m]; if(!L) return null;
  if(v===null||v===undefined) return {k:"na",t:"مفيش بيانات",c:C.zero};
  if(v===0) return {k:"zero",t:"مفيش مجموعات",c:C.zero};
  if(v<L.mev) return {k:"low",t:"تحت MEV",c:C.low};
  if(v<=L.mav[1]) return {k:"ok",t:"MEV–MAV",c:C.ok};
  if(v<=L.mrv) return {k:"high",t:"فوق MAV",c:C.high};
  return {k:"over",t:"فوق MRV",c:C.over};
}
function patternOf(name){
  const n=String(name||"").toUpperCase();
  if(PATTERN_SKIP.test(n)) return null;
  const p=PATTERNS.find(([, ,re])=>re.test(n));
  return p?p[0]:null;
}
function muscleOfName(name){
  const k=String(name||"").toUpperCase();
  return MUSCLE_FIX[k]||(typeof muscleOf==="function"?muscleOf(name):"أخرى");
}
function pLabel(key){ const p=PATTERNS.find(x=>x[0]===key); return p?p[1]:key; }
function nf(v){ return v===null||v===undefined||isNaN(v)?"—":String(Math.round(v*10)/10); }
function setCount(ex,p,w){ return typeof weekSets==="function"?weekSets(ex,p,w):(+ex.sets||0); }
function plannedFor(program,p,w){ return (program||[]).reduce((a,e)=>a+setCount(e,p,w),0); }

/* ---------- the screen ---------- */
async function viewLoadAudit(el){
  const p=(typeof S!=="undefined")?S.client:null;
  if(!p){ el.innerHTML=emptyBox("🤷","مفيش عميل مفتوح"); return; }
  const program=(S.program||[]).slice().sort((a,b)=>a.day_no-b.day_no||a.position-b.position);
  const wk=currentWeek(p);
  el.innerHTML=`<div class="card"><div class="card-h"><div class="ic acc">📊</div><h2>الحجم الأسبوعي<small>بيقرا البرنامج والتسجيل — ومش بيغيّر فيهم حاجة</small></h2></div><p class="hint">بيحسب…</p></div>`;
  let logs=[];
  try{
    const r=await sb.from("set_logs").select("exercise_id,week,set_no,reps,weight,rir,failure").eq("client_id",p.id).range(0,9999);
    logs=(r&&r.data)||[];
  }catch(e){ logs=[]; }
  logs=(logs||[]).filter(s=>s&&logged(s));

  if(!program.length){
    el.innerHTML=`<div class="card"><div class="card-h"><div class="ic acc">📊</div><h2>الحجم الأسبوعي<small>الأسبوع ${wk}</small></h2></div>
      ${emptyBox("🏋️","مفيش برنامج للعميل لسه","مفيش تمارين في برنامج العميل، فمفيش مجموعات تتحسب. اعمله من تاب «التمرين» وبعدها الشاشة دي هتتعبّى لوحدها.")}
    </div>`;
    return;
  }

  /* ---- 1. muscle volume ---- */
  const nameById={}; program.forEach(e=>nameById[e.id]=e.name);
  const plannedBy={}, loggedBy={};
  program.forEach(e=>{ const m=muscleOfName(e.name); if(m==="أخرى") return; plannedBy[m]=(plannedBy[m]||0)+setCount(e,p,wk); });
  logs.filter(s=>s.week===wk).forEach(s=>{ const nm=nameById[s.exercise_id]; if(!nm) return; const m=muscleOfName(nm); if(m==="أخرى") return; loggedBy[m]=(loggedBy[m]||0)+1; });
  const hasWeekLogs=logs.some(s=>s.week===wk);
  const trained=MUSCLE_ORDER.filter(m=>plannedBy[m]||loggedBy[m]);
  const untrained=MUSCLE_ORDER.filter(m=>!plannedBy[m]&&!loggedBy[m]);
  const unknown=[...new Set(program.filter(e=>muscleOfName(e.name)==="أخرى").map(e=>e.name))];
  const fixed=[...new Set(program.filter(e=>MUSCLE_FIX[String(e.name||"").toUpperCase()]).map(e=>e.name))];
  const totalPlanned=Object.values(plannedBy).reduce((a,b)=>a+b,0);
  const totalLogged=Object.values(loggedBy).reduce((a,b)=>a+b,0);
  const outside=trained.filter(m=>{ const b=bandOf(m,hasWeekLogs?loggedBy[m]||0:plannedBy[m]||0); return b&&(b.k==="low"||b.k==="over"||b.k==="zero"); });

  const volRows=trained.map(m=>{
    const L=LM[m], pl=plannedBy[m]||0, lg=loggedBy[m]||0;
    const v=hasWeekLogs?lg:pl;
    const b=bandOf(m,v);
    const max=Math.max(L.mrv*1.15,v*1.08,pl*1.08,1);
    const z0=L.mev/max*100, z1=Math.max(0,(L.mav[1]-L.mev)/max*100), z2=Math.max(0,(L.mrv-L.mav[1])/max*100), z3=Math.max(0,100-z0-z1-z2);
    return `<div class="la-row">
      <div class="la-m" title="${esc(m)}">${esc(m)}</div>
      <div class="la-bar" role="img" aria-label="${esc(m)}: ${lg} مسجّل من ${pl} مخطط، ${b.t}">
        <div class="la-track"><span class="la-z" style="width:${z0}%;background:${C.low}73"></span><span class="la-z" style="width:${z1}%;background:${C.ok}8c"></span><span class="la-z" style="width:${z2}%;background:${C.high}73"></span><span class="la-z" style="width:${z3}%;background:${C.over}73"></span></div>
        <span class="la-mk pl" style="left:${Math.min(98,pl/max*100)}%"></span>
        ${hasWeekLogs?`<span class="la-mk lg" style="left:${Math.min(98,lg/max*100)}%"></span>`:""}
      </div>
      <div class="la-num" style="color:${b.c}">${hasWeekLogs?lg:pl}<small>${hasWeekLogs?`من ${pl} مخطط`:"مخطط · مفيش تسجيل"}</small></div>
    </div>`;
  }).join("");

  /* ---- 2. movement patterns ---- */
  const patPlan={},patLog={};
  program.forEach(e=>{ const k=patternOf(e.name); if(!k) return; patPlan[k]=(patPlan[k]||0)+setCount(e,p,wk); });
  logs.filter(s=>s.week===wk).forEach(s=>{ const k=patternOf(nameById[s.exercise_id]); if(!k) return; patLog[k]=(patLog[k]||0)+1; });
  const zeroPats=PATTERNS.filter(([k])=>!patPlan[k]).map(([,l])=>l);
  const patRows=PATTERNS.map(([k,l])=>{
    const pl=patPlan[k]||0, lg=patLog[k]||0, pctv=pl?Math.min(100,lg/pl*100):0;
    return `<div class="la-pat ${pl?"":"zero"}">
      <div class="la-path"><span class="n" style="color:${pl?C.ok:C.over}">${pl}</span><b>${esc(l)}</b><span>${pl?(hasWeekLogs?`${lg} مسجّل · ${pl} مخطط`:`${pl} مخطط`):"صفر مجموعات في البرنامج"}</span></div>
      ${hasWeekLogs?`<div class="la-mini"><i style="width:${pctv}%;background:${pl?C.ok:C.over}"></i></div>`:""}
    </div>`;
  }).join("");
  const noPattern=[...new Set(program.filter(e=>!patternOf(e.name)).map(e=>e.name))];

  /* ---- 3. progression ---- */
  const byEx={};
  logs.forEach(s=>{ if(s.week>wk) return; (byEx[s.exercise_id]=byEx[s.exercise_id]||{})[s.week]=(byEx[s.exercise_id]?.[s.week]||[]).concat(s); });
  const weeksLogged=[...new Set(logs.filter(s=>s.week<=wk).map(s=>s.week))].sort((a,b)=>a-b);
  const progRows=program.map(ex=>{
    const W=byEx[ex.id]; const ws=W?Object.keys(W).map(Number).sort((a,b)=>a-b):[];
    const cells=ws.map(w=>{
      const rows=W[w];
      const best=rows.reduce((a,s)=>((e1rm(s)||0)>(e1rm(a)||0)?s:a),rows[0]);
      const rir=rows.map(s=>s.rir).filter(v=>v!==null&&v!==undefined);
      const avgRir=rir.length?rir.reduce((a,b)=>a+ +b,0)/rir.length:null;
      return `<div class="la-wk"><i>أ${w}</i><b>${fmt(best.weight,1)}×${fmt(best.reps)}</b><em>${rows.length} سِت · R ${avgRir===null?"—":nf(avgRir)}</em></div>`;
    }).join("");
    const e1=ws.map(w=>Math.max(0,...(W[w]||[]).map(s=>e1rm(s)||0)));
    const mn=Math.min(...e1), mx=Math.max(...e1);
    const norm=v=>mx>mn?18+(v-mn)/(mx-mn)*82:(v>0?60:18);
    const spark=ws.length?`<span class="la-spark" aria-hidden="true">${e1.map((v,i)=>`<i class="${i===e1.length-1?"last":""}" style="height:${Math.round(norm(v))}%"></i>`).join("")}</span>`:`<span class="la-spark"><i class="none"></i></span>`;
    const first=ws[0], last=ws[ws.length-1];
    const f1=first?Math.max(0,...(W[first]||[]).map(s=>e1rm(s)||0)):0;
    const l1=last?Math.max(0,...(W[last]||[]).map(s=>e1rm(s)||0)):0;
    const ch=(ws.length>1&&f1>0)?(l1-f1)/f1:null;
    const chHTML=ch===null?`<span class="la-chg" style="color:#9AA7C2">${ws.length?"أسبوع واحد":"مفيش تسجيل"}</span>`
      :`<span class="la-chg" style="color:${ch>0.02?C.ok:ch<0?C.over:"#E9E4D9"}">${ch>=0?"▲":"▼"} ${Math.abs(ch*100).toFixed(1)}%</span>`;
    return `<details class="la-exd"><summary class="la-exs"><b title="${esc(ex.name)}">${esc(ex.name)}</b>${spark}${chHTML}</summary>
      <div class="la-stripwrap">${cells?`<div class="la-strip">${cells}</div>`:`<p class="la-note" style="margin:0">مفيش ولا مجموعة مسجّلة للتمرين ده.</p>`}</div></details>`;
  }).join("");

  /* ---- 4. deload ---- */
  const d=deloadState(p,program,logs,wk);

  el.innerHTML=`
  <div class="card"><div class="card-h"><div class="ic acc">📊</div><h2>المجموعات لكل عضلة<small>الأسبوع ${wk} · المخطط من البرنامج والمسجّل من تسجيل العميل</small></h2></div>
    <div class="la-sum"><span>🏋️ ${program.length} تمرين</span><span>📋 ${totalPlanned} مجموعة مخططة</span><span>✅ ${hasWeekLogs?totalLogged+" مجموعة مسجّلة":"لسه مفيش تسجيل"}</span>${outside.length?`<span style="color:${C.high}">⚠ ${outside.length} عضلة برّه المدى</span>`:""}</div>
    <div class="la-legend"><span><i style="background:${C.low}"></i>تحت MEV</span><span><i style="background:${C.ok}"></i>MEV–MAV</span><span><i style="background:${C.high}"></i>فوق MAV</span><span><i style="background:${C.over}"></i>فوق MRV</span><span><i style="background:#FF6B1A"></i>المسجّل</span><span><i class="pl"></i>المخطط</span></div>
    <div class="la-wrap">${volRows}</div>${volRows?"":emptyBox("🤷","مفيش تمارين متصنّفة","البرنامج كله تمارين مش داخلة في مجموعات العضلات المعروفة.")}
    ${hasWeekLogs?"":`<p class="la-note">⚠ لسه مفيش تسجيل للأسبوع ده، فالمؤشر واقف على <b>المخطط</b> (اللي البرنامج بيطلبه) — والمسجّل بيظهر «—».</p>`}
    ${untrained.length?`<p class="la-note">مفيش لهم شغل في البرنامج: <b>${untrained.map(esc).join(" · ")}</b></p>`:""}
    ${fixed.length?`<p class="la-note">تصنيف التطبيق مبيعرفهمش فحسبناهم هنا: <b>${fixed.map(esc).join(" · ")}</b> → صدر.</p>`:""}
    ${unknown.length?`<p class="la-note">مش داخلة في جدول العضلات (مفيش لها عضلة أساسية في التصنيف): <b>${unknown.map(esc).join(" · ")}</b></p>`:""}
    <p class="la-note">كل تمرين بيتحسب على عضلته الأساسية بس (نفس قاعدة خريطة العضلات)، فالشغل غير المباشر مش محسوب — يعني الأرقام دي أرضية مش سقف.</p>
    <button class="btn navy block" id="laSrc" style="margin-top:10px">📚 الأرقام دي جاية منين؟</button>
  </div>

  <div class="card"><div class="card-h"><div class="ic">🧭</div><h2>تغطية الأنماط الحركية<small>كل نمط لازم ياخد مجموعات كل أسبوع — الصفر هنا معناه صفر فعلاً</small></h2></div>
    <div class="la-wrap">${patRows}</div>
    ${zeroPats.length?`<p class="la-note" style="color:#FCA5A5">⚠ ناقص: <b>${zeroPats.map(esc).join(" · ")}</b></p>`:`<p class="la-note" style="color:#86EFAC">✓ السبعة كلهم مغطّيين في البرنامج</p>`}
    ${noPattern.length?`<p class="la-note">تمارين مش داخلة في السبعة (عزل أو مش معروفة): <b>${noPattern.map(esc).join(" · ")}</b></p>`:""}
  </div>

  <div class="card"><div class="card-h"><div class="ic">📈</div><h2>تطور كل تمرين<small>${weeksLogged.length?`${weeksLogged.length} أسبوع فيه تسجيل · دوس على التمرين تشوف أسابيعه`:"مفيش تسجيل"}</small></h2></div>
    ${weeksLogged.length?`<div class="la-wrap">${progRows}</div>
      <p class="la-note">الشريط الصغير = شكل الأرقام أسبوع بأسبوع (آخر أسبوع بالبرتقالي). جوّه التمرين: كل خانة الوزن×العدات · عدد المجموعات · متوسط RIR. التطور محسوب من أول أسبوع مسجّل لآخر أسبوع مسجّل بالـ 1RM التقديري (Epley معدّل بـ RIR). التمرين اللي مالوش تسجيل بيظهر «مفيش ولا مجموعة مسجّلة» مش «صفر».</p>`
    :emptyBox("📝","مفيش تسجيلات","العميل لسه مسجلش ولا مجموعة، فمفيش تطور يتحسب.")}
  </div>

  <div class="card"><div class="card-h"><div class="ic">🔄</div><h2>الديلود<small>٦–٨ أسابيع شغل جدّي متواصل من غير تخفيف</small></h2></div>
    <div class="la-state" style="border-color:${d.tone}66;background:${d.tone}14"><b style="color:${d.tone}">${esc(d.head)}</b>${d.body}
      <div class="la-kv">${d.kv.map(x=>`<span>${esc(x)}</span>`).join("")}</div></div>
    ${d.missing.length?`<p class="la-note">ناقص: ${d.missing.map(esc).join(" · ")}</p>`:""}
    <p class="la-note">الشاشة دي بتقرا بس. لو قررت ديلود، حدد الأسابيع من تاب <b>التمرين</b> (أسابيع الديلود) — العميل بيشوف مجموعات أقل ~40% وRIR 3–4.</p>
  </div>`;

  const b=$("#laSrc"); if(b) b.onclick=()=>openSheet(sourcesSheet());
  el.querySelectorAll(".la-strip").forEach(s=>{ s.scrollLeft=s.scrollWidth; });
}

/* ---------- deload check ---------- */
function deloadState(p,program,logs,wk){
  if(!logs.length) return {head:"مفيش تسجيل لسه",body:"مفيش ولا مجموعة مسجّلة، فمش ممكن نحكم على الإجهاد ولا على مدة الشغل الجدّي.",tone:C.zero,kv:[],missing:["تسجيل المجموعات"]};
  const W={};
  logs.forEach(s=>{ if(s.week>wk) return; const o=W[s.week]||(W[s.week]={sets:0,hard:0,rirSum:0,rirN:0}); o.sets++; if(s.failure||(s.rir!==null&&s.rir!==undefined&&+s.rir<=1)) o.hard++; if(s.rir!==null&&s.rir!==undefined){o.rirN++;o.rirSum+=+s.rir;} });
  const stat=w=>{ const o=W[w]; if(!o) return null; const pl=plannedFor(program,p,w);
    return {w,sets:o.sets,pl,hardShare:o.sets?o.hard/o.sets:null,avgRir:o.rirN?o.rirSum/o.rirN:null,rirN:o.rirN,done:pl?o.sets/pl:null,deload:typeof isDeload==="function"?isDeload(p,w):false}; };
  let end=wk; while(end>=1 && !W[end]) end--;
  const streak=[]; let w=end, noRirWeeks=0;
  while(w>=1){
    const s=stat(w); if(!s||s.deload) break;
    const effort=s.rirN?((s.hardShare!==null&&s.hardShare>=0.5)||(s.avgRir!==null&&s.avgRir<=1.5))
                        :(s.done!==null&&s.done>=0.8);
    if(!s.rirN) noRirWeeks++;
    const hardEnough=(s.sets>=8)&&(s.done===null||s.done>=0.5)&&effort;
    if(!hardEnough) break;
    streak.push(s); w--;
  }
  const lastDeload=(()=>{ for(let x=wk;x>=1;x--){ if(typeof isDeload==="function"&&isDeload(p,x)) return x; } return null; })();
  const rirLogged=logs.filter(s=>s.rir!==null&&s.rir!==undefined).length;
  const rirMissing=logs.length?Math.round((1-rirLogged/logs.length)*100):0;
  const kv=[];
  if(streak.length){ const s0=streak[streak.length-1].w; kv.push(`${streak.length} أسبوع جدّي متتالي`); kv.push(`من أسبوع ${s0} لأسبوع ${end}`);
    const withRir=streak.filter(x=>x.avgRir!==null);
    if(withRir.length) kv.push(`متوسط RIR ${nf(withRir.reduce((a,x)=>a+x.avgRir,0)/withRir.length)}`); }
  if(lastDeload) kv.push(`آخر ديلود: أسبوع ${lastDeload}`);
  const missing=[];
  if(rirMissing>0) missing.push(`${rirMissing}% من المجموعات من غير RIR`);
  if(noRirWeeks) missing.push(`${noRirWeeks} أسبوع اتحسب على إكمال البرنامج بس (مفيش RIR فيه)`);
  if(end<wk) missing.push(`مفيش تسجيل في أسبوع ${wk}`);
  if(typeof isDeload==="function"&&isDeload(p,wk)) return {head:"الأسبوع ده ديلود أصلاً",body:"العميل في أسبوع تخفيف دلوقتي — مفيش داعي لديلود تاني.",tone:C.ok,kv,missing};
  if(streak.length>=6){
    const tone=streak.length>=8?C.over:C.high;
    return {head:streak.length>=8?"ديلود متأخر":"وقت الديلود",body:`${streak.length} أسابيع شغل جدّي ورا بعض من غير تخفيف، وده المدى اللي الديلود بيبقى فيه مطلوب (٦–٨ أسابيع). خفّف أسبوع: مجموعات أقل ~40% وRIR 3–4، وبعدها ارجع لنفس الأوزان.`,tone,kv,missing};
  }
  return {head:"لسه بدري على الديلود",body:`عندك ${streak.length} أسابيع شغل جدّي متتالية. الديلود بيبدأ يبقى مطلوب بعد ٦ أسابيع، فكمّل لحد ما توصلها.`,tone:C.ok,kv,missing};
}

/* ---------- sources sheet ---------- */
function sourcesSheet(){
  const rows=MUSCLE_ORDER.map(m=>{ const L=LM[m];
    return `<tr><td style="text-align:start;font-weight:700">${esc(m)}</td><td>${L.mev}</td><td>${L.mav[0]}–${L.mav[1]}</td><td>${L.mrv}</td><td style="text-align:start;font-size:.6rem;color:#9AA7C2">${esc(L.rp)}${L.baz?" · Baz-Valle 2022":""}</td></tr>`;
  }).join("");
  return `<div class="between" style="margin-bottom:10px"><b>مصدر كل رقم</b><button class="btn sm ghost" onclick="closeSheet()">✕</button></div>
  <p class="hint" style="margin-top:0">MEV (أقل حجم بيجيب نتيجة) · MAV (المدى الأمثل) · MRV (أقصى حجم الجسم بيستشفى منه). الأرقام بعدد المجموعات الأسبوعية لكل عضلة.</p>
  <div class="scrollx"><table class="la-tbl" style="width:100%;border-collapse:collapse;font-size:.7rem"><thead><tr><th>العضلة</th><th>MEV</th><th>MAV</th><th>MRV</th><th>المصدر</th></tr></thead><tbody>${rows}</tbody></table></div>
  <p class="la-note"><b>الباندات نفسها:</b> RP volume landmarks — Israetel &amp; Hoffmann. إطار شغل معروف ومستخدم على نطاق واسع، بس مش نتيجة تجربة محكّمة، وأرقامه مقدّرة لكل عضلة.</p>
  <p class="la-note"><b>اللي بيدعمها من الأبحاث المحكّمة:</b><br>
  1. Schoenfeld, Ogborn &amp; Krieger 2017 — <i>J Sports Sci</i> 35(11):1073–1082 · doi:10.1080/02640414.2016.1210197 — كل مجموعة زيادة ≈ +0.37% نمو، و10+ مجموعات أحسن من أقل من 5.<br>
  2. Schoenfeld وآخرين 2019 — <i>Med Sci Sports Exerc</i> 51(1):94–103 · doi:10.1249/MSS.0000000000001764 — رجال متدربين، 6/9 مقابل 18/27 مقابل 30/45 مجموعة: الضخامة زادت مع الحجم، القوة مفيش فرق.<br>
  3. Baz-Valle وآخرين 2022 — <i>J Hum Kinet</i> 81:199–210 · doi:10.2478/hukin-2022-0017 — 12–20 مجموعة/أسبوع أنسب مدى للمتدربين، والتراي استفاد أكتر فوق 20.<br>
  4. Pelland وآخرين 2025 — <i>Sports Med</i> 56:481–505 · doi:10.1007/s40279-025-02344-w — 67 دراسة: النمو بيزيد مع الحجم مع مردود متناقص.</p>
  <p class="la-note">${MUSCLE_ORDER.filter(m=>LM[m].merged).map(m=>`<b>${esc(m)}:</b> ${esc(LM[m].merged)}.`).join("<br>")}</p>
  <p class="la-note">العدّ: كل تمرين على عضلته الأساسية بس (زي خريطة العضلات في التطبيق) — فمش بيحسب الشغل غير المباشر، وده بيخلي الأرقام أرضية.</p>`;
}

window.viewLoadAudit=viewLoadAudit;
window.mofitLoadAudit={LM,PATTERNS,bandOf,patternOf,muscleOfName,deloadState};
})();
