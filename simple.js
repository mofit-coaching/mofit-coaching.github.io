/* ======================================================================
   MOFIT — simplified client interface (واجهة مبسطة)

   One switch per client, stored on the client record: profiles.ui_mode
   ('simple' | 'pro'). The coach flips it from the client's card in the
   dashboard. Existing clients default to 'pro', so nothing changes for
   anyone until the coach chooses it for that client.

   Same app, same components, same design tokens, same animations. In
   simple mode there are fewer screens, bigger type, one plain idea per
   screen and one clear action; the advanced widgets (charts, drawers,
   trackers, league, exports) are hidden rather than removed, so flipping
   the switch back restores the full app instantly.
   ====================================================================== */
(function(){
if(window.__mfSimple) return; window.__mfSimple=1;

/* the four screens a beginner actually needs, in plain Egyptian Arabic */
const SIMPLE_TABS=[["home","النهارده"],["train","تمريني"],["food","أكلي"],["habits","يومي"],["body","قياساتي"],["motion","الحركة"]];

/* what simple mode hides, per screen. Everything else stays exactly where it is. */
const HIDE={
  home:["#hSteps","#hReady",".hc-drawer",".card.tip","#fcwCard"],
  train:["#tTools","#tPrep","#failCard"],
  food:["#dtBar","#smCard",".dp-btn"],
  habits:[".hb-week",".hb-hist","#ghSlot","#cycSlot"]
};

const CSS=`
html.mf-simple{font-size:17.6px}
html.mf-simple #main .card{border-radius:22px}
html.mf-simple #main .muted,html.mf-simple #main small{font-size:max(12.5px,1em)}
html.mf-simple #main .hint{font-size:14px;line-height:1.8}
html.mf-simple #nav button span{font-size:12px;font-weight:800}
html.mf-simple #nav button{min-height:60px}
/* the one action per screen */
.mf-hero{position:relative;overflow:hidden;border-radius:26px;padding:20px 18px 18px;margin:0 0 14px;
  background:linear-gradient(160deg,rgba(255,107,26,.20),rgba(255,107,26,.05) 55%,rgba(255,255,255,.03));
  border:1px solid rgba(255,146,72,.34);box-shadow:0 20px 44px -26px rgba(255,107,26,.85);
  animation:mfHeroIn .5s cubic-bezier(.22,1,.36,1) both}
@keyframes mfHeroIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
.mf-hero:before{content:"";position:absolute;inset:-40% -10% auto;height:120px;
  background:radial-gradient(60% 100% at 50% 0%,rgba(255,146,72,.30),transparent 70%);pointer-events:none}
.mf-hero .mf-k{display:flex;align-items:center;gap:8px;font:800 11.5px/1 var(--font-num,system-ui);
  letter-spacing:.16em;color:#FFB070;text-transform:uppercase;margin-bottom:10px}
.mf-hero .mf-k i{width:6px;height:6px;border-radius:50%;background:#FF6B1A;box-shadow:0 0 0 4px rgba(255,107,26,.18);animation:mfDot 2.4s ease-in-out infinite}
@keyframes mfDot{0%,100%{box-shadow:0 0 0 3px rgba(255,107,26,.16)}50%{box-shadow:0 0 0 8px rgba(255,107,26,.05)}}
.mf-hero h2{margin:0 0 6px;font:800 23px/1.3 var(--disp);color:#fff}
.mf-hero p{margin:0 0 16px;font-size:15px;line-height:1.75;color:#C9D3E3}
.mf-hero .mf-go{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;min-height:58px;
  border:0;border-radius:18px;font:800 18px/1.2 var(--disp);color:#fff;cursor:pointer;
  background:linear-gradient(135deg,#FF5A0A,#FFA24D);box-shadow:0 14px 30px -12px rgba(255,107,26,.9),inset 0 1px 0 rgba(255,255,255,.35);
  position:relative;overflow:hidden;transition:transform .18s cubic-bezier(.22,1,.36,1)}
.mf-hero .mf-go:active{transform:scale(.985)}
.mf-hero .mf-go:after{content:"";position:absolute;top:0;bottom:0;left:-70px;width:60px;
  background:linear-gradient(100deg,transparent,rgba(255,255,255,.5),transparent);transform:skewX(-20deg);
  animation:mfShine 4.2s ease-in-out infinite}
@keyframes mfShine{0%,60%{left:-70px}100%{left:115%}}
@media(prefers-reduced-motion:reduce){.mf-hero,.mf-hero .mf-go:after,.mf-hero .mf-k i{animation:none}.mf-hero .mf-go:after{display:none}}
.mf-more{display:block;width:100%;margin:12px 0 0;padding:12px;border-radius:14px;border:1px dashed rgba(255,255,255,.22);
  background:transparent;color:#C9D3E3;font:700 13.5px/1.2 var(--disp);cursor:pointer}
`;

function injectCSS(){
  if(document.getElementById("mfSimpleCSS")) return;
  const s=document.createElement("style"); s.id="mfSimpleCSS"; s.textContent=CSS;
  document.head.appendChild(s);
}

/* which mode is this screen in? a coach looking at a client sees that client's mode */
function mode(){
  try{
    if(typeof S==="undefined"||!S||!S.me) return null;
    if(S.me.role==="coach") return S.client?(S.client.ui_mode||"pro"):null;
    return S.me.ui_mode||"pro";
  }catch(e){ return null; }
}
function simpleOn(){ return mode()==="simple"; }

/* ---- one plain idea + one action, per screen ---- */
function heroFor(tab){
  if(window.mfPlanFuture&&window.mfPlanFuture()&&(tab==="home"||tab==="train")) return null;
  const hero=document.querySelector("#main .card.hero");
  const rest=!!(hero&&/راحة/.test(hero.innerText||""));
  if(tab==="home") return rest
    ? {k:"النهارده",t:"يوم راحة",p:"مش محتاج تمرين النهارده.",b:"سجّل أكلك النهارده",go:()=>{S.tab="food";render();}}
    : {k:"النهارده",t:"تمرينك مستنيك",p:"افتح تمرينك وسجّل كل مجموعة.",b:"افتح التمرين",go:()=>{S.tab="train";render();}};
  if(tab==="train") return {k:"تمريني",t:"تمرينك",p:"التمارين تحت. سجّل الوزن والتكرار بعد كل مجموعة.",b:"روح لأول تمرين",go:()=>{const el=document.getElementById("exList")||document.querySelector("#main .card");el&&el.scrollIntoView({behavior:"smooth",block:"start"});}};
  if(tab==="food") return {k:"أكلي",t:"سجّل اللي أكلته",p:"كل صنف بيتحسب لوحده.",b:"سجّل صنف",go:()=>{
      const b=[...document.querySelectorAll("#meals button")].find(x=>/سجّل صنف/.test(x.innerText||""));
      if(b) return b.click();
      const m=document.getElementById("meals"); m&&m.scrollIntoView({behavior:"smooth",block:"start"});
    }};
  if(tab==="habits") return {k:"يومي",t:"سجّل يومك",p:"نومك ومياهك وحالتك.",b:"افتح دفتر النهارده",go:()=>{
      const t=document.querySelector(".hb-tray"); t&&t.scrollIntoView({behavior:"smooth",block:"center"});
    }};
  return null;
}

function paint(){
  const on=simpleOn();
  const html=document.documentElement;
  html.classList.toggle("mf-simple",on);
  if(!on){
    document.querySelectorAll(".mf-hero").forEach(n=>n.remove());
    document.querySelectorAll('#main [data-mf-hidden="1"]').forEach(n=>{ n.style.display=""; delete n.dataset.mfHidden; });
    return;
  }
  injectCSS();
  const tab=(typeof S!=="undefined"&&S&&S.tab)||"home";
  (HIDE[tab]||[]).forEach(sel=>{ document.querySelectorAll("#main "+sel).forEach(n=>{ if(n.dataset.mfHidden!=="1"){ n.dataset.mfHidden="1"; n.style.display="none"; } }); });
  const main=document.getElementById("main"); if(!main) return;
  const host=main.lastElementChild; if(!host||!host.children.length) return;
  const old=main.querySelector(".mf-hero");
  if(old&&old.dataset.tab===tab){ if(tab==="home") foldHome(host,old); return; }
  const h=heroFor(tab); if(!h) return;
  if(old) old.remove();
  const d=document.createElement("div");
  d.className="mf-hero"; d.dataset.tab=tab;
  d.innerHTML=`<div class="mf-k"><i></i>${h.k}</div><h2>${h.t}</h2><p>${h.p}</p><button type="button" class="mf-go">${h.b}</button>`;
  d.querySelector(".mf-go").onclick=e=>{ e.preventDefault(); try{ h.go(); }catch(_){} };
  host.insertBefore(d,host.firstChild);
  /* one thing to do: on Home everything else waits behind one tap */
  if(tab==="home") foldHome(host,d);
}

/* The Home fold. It has to land at the same place whether the home cards were
   already on the page when paint() ran (a tab round-trip, cached data) or arrived
   a moment later (right after sign-in, the async queries still in flight). Before
   this, the fold hid only what existed at that instant, so a fresh sign-in kept
   the late cards and the next visit hid everything - the same account saw two
   different homes. So: fold now, and keep folding as late children land, until
   the user taps through. */
function foldHome(host,d){
  if(!host||!d||host.dataset.mfExpanded==="1") return;
  const keep=[d];
  [...host.children].forEach(el=>{ if(keep.indexOf(el)<0&&(el.dataset.mfFold!=="1"||el.style.display!=="none")){ el.dataset.mfFold="1"; el.style.display="none"; } });
  let more=d.querySelector(".mf-more");
  if(!more){
    more=document.createElement("button");
    more.type="button"; more.className="mf-more"; more.textContent="شوف باقي يومك";
    more.onclick=()=>{
      host.dataset.mfExpanded="1";
      if(host._mfFoldObs){ host._mfFoldObs.disconnect(); host._mfFoldObs=null; }
      host.querySelectorAll('[data-mf-fold="1"]').forEach(el=>{ el.style.display=""; delete el.dataset.mfFold; });
      more.remove();
    };
    d.appendChild(more);
  }
  /* keep folding for as long as cards are still landing, so a cold sign-in and a
     warm tab round-trip end on the same screen */
  if(!host._mfFoldObs){
    host._mfFoldObs=new MutationObserver(()=>{
      if(!document.body.contains(host)||host.dataset.mfExpanded==="1"){
        if(host._mfFoldObs){ host._mfFoldObs.disconnect(); host._mfFoldObs=null; }
        return;
      }
      foldHome(host,d);
    });
    host._mfFoldObs.observe(host,{childList:true,subtree:true,attributes:true,attributeFilter:["style"]});
  }
}

/* ======================================================================
   MEASUREMENTS (القياسات)
   One store, not two: this screen reads and writes the same body_logs row the
   professional screen uses (client_id + week), so a client moved between the
   two modes keeps every number he already entered and the same history.
   ====================================================================== */
const MF_MEAS_ONE=[["weight","الوزن","كجم"],["neck","الرقبة","سم"],["shoulders","الأكتاف","سم"],["chest","الصدر","سم"],["waist","الوسط","سم"],["belly","البطن","سم"],["hips","الأرداف","سم"]];
const MF_MEAS_SIDE=[["arm","الدراع"],["forearm","الساعد"],["thigh","الفخد"],["calf","السمانة"]];
const MF_MEAS_ROWS=MF_MEAS_ONE.map(x=>[x[0],x[1],x[2]]).concat(MF_MEAS_SIDE.reduce((a,s)=>a.concat([[s[0]+"_r",s[1]+" يمين","سم"],[s[0]+"_l",s[1]+" شمال","سم"]]),[]));
const MF_MEAS_KEYS=MF_MEAS_ROWS.map(x=>x[0]);

const MEAS_CSS=`
.mfs-pair{display:grid;grid-template-columns:1fr 1fr;gap:10px;align-items:end;margin:0 0 10px;padding:11px 13px;border-radius:18px;background:var(--c30-tint);border:1px solid var(--line)}
.mfs-pair .mfs-pl{grid-column:1/-1;font:800 15px/1.2 var(--disp);color:inherit}
.mfs-pair label.f{margin:0}
.mfs-r{display:grid;grid-template-columns:1fr auto auto auto;gap:8px;align-items:center;padding:10px 2px;border-bottom:1px solid var(--line)}
.mfs-r:last-child{border-bottom:0}
.mfs-r .mfs-n{font-size:14.5px;color:inherit}
.mfs-r b{font-size:16.5px;color:inherit}
.mfs-r b small{font-size:11px;opacity:.6;margin-inline-start:3px}
.mfs-d{font:700 13px/1 var(--font-num,system-ui);color:var(--acc);min-width:58px;text-align:end}
.mfs-sp{display:inline-flex;align-items:flex-end;gap:3px;height:24px;min-width:34px;justify-content:flex-end}
.mfs-sp i{display:block;width:5px;border-radius:3px;background:linear-gradient(180deg,var(--acc2,#FF8A3D),var(--acc))}
.mfs-empty{display:flex;gap:12px;align-items:flex-start;padding:14px;border-radius:18px;background:var(--acc-soft);border:1px dashed var(--acc-line);margin-bottom:14px}
.mfs-empty b{font:800 15px/1.45 var(--disp);color:inherit}
.mfs-empty p{margin:3px 0 0;font-size:13.5px;line-height:1.7;color:inherit;opacity:.82}
.mfs-note{margin:10px 2px 0;font-size:12.5px;line-height:1.7;opacity:.7}
/* the header of this card is a title AND a subtitle: the display line-height
   the typo pass gives card titles (.9) is for one line, so the two lines sat on
   top of each other. Give this card's header room and step the subtitle down. */
.card:has(.mfs-r) .card-h h2{line-height:1.18!important}
.card:has(.mfs-r) .card-h h2 small{font-size:12.5px!important;line-height:1.5!important;margin-top:4px!important;display:block!important}
/* a value and its unit are two pieces of type, not one run: the unit used to
   inherit the number's size and land on the digits */
.mfs-r b{display:inline-flex!important;align-items:baseline!important;gap:7px!important;white-space:nowrap!important}
.mfs-r b small{font-size:11.5px!important;line-height:1!important;margin:0!important;vertical-align:baseline!important;opacity:.58!important}

`;
function measCSS(){ if(document.getElementById("mfSimpleMeasCSS")) return; const s=document.createElement("style"); s.id="mfSimpleMeasCSS"; s.textContent=MEAS_CSS; document.head.appendChild(s); }
function measSeries(B,k){ return (B||[]).map(r=>({w:r.week,y:r[k]==null?null:+r[k]})).filter(p=>p.y>0); }
function measSpark(pts){
  if(!pts||pts.length<2) return "";
  const v=pts.slice(-8).map(p=>p.y), mx=Math.max.apply(null,v), mn=Math.min.apply(null,v), span=(mx-mn)||1;
  return `<span class="mfs-sp">${v.map(y=>`<i style="height:${Math.round(5+(y-mn)/span*19)}px"></i>`).join("")}</span>`;
}
/* the comparison is between two dated entries, so it says which two */
const MF_AR_MON=["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
function measD(v,withYear){
  if(!v) return "";
  const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(v));
  if(!m) return String(v);
  const d=(+m[3])+" "+MF_AR_MON[(+m[2])-1];
  return withYear?d+" "+m[1]:d;
}
function measDates(B){
  const rows=(B||[]).filter(r=>MF_MEAS_KEYS.some(k=>r[k]!=null&&r[k]!=="")).slice()
    .sort((a,b)=>String(a.log_date||"").localeCompare(String(b.log_date||""))||((+a.week||0)-(+b.week||0)));
  const f=rows[0], l=rows[rows.length-1];
  return { first:f, last:l, count:rows.length };
}
function measSpanLabel(B){
  const d=measDates(B);
  if(!d.count) return "";
  const y1=(String((d.first||{}).log_date||"")).slice(0,4), y2=(String((d.last||{}).log_date||"")).slice(0,4);
  const withYear=!!(y1&&y2&&y1!==y2);
  const a=measD((d.first||{}).log_date,withYear), b=measD((d.last||{}).log_date,withYear);
  if(!a&&!b) return "";
  if(!b||a===b) return a?("قياس "+a):"";
  return "من "+a+" إلى "+b;
}
function measTrendHTML(B){
  /* an arm or thigh recorded before today, as a single number, keeps its own row:
     nothing he already recorded disappears because the screen changed shape */
  const rows=MF_MEAS_ROWS.concat(typeof mfLegacyRows==="function"?mfLegacyRows(B):[]);
  return rows.map(([k,l,u])=>{ const S2=measSeries(B,k); if(!S2.length) return "";
    const last=S2[S2.length-1].y, first=S2[0].y, d=S2.length>1?last-first:null;
    return `<div class="mfs-r"><span class="mfs-n">${l}</span><b class="num">${fmt(last,1)}<small>${u}</small></b>${d===null?`<span class="mfs-d"></span>`:`<span class="mfs-d">${d>0?"▲":"▼"} ${fmt(Math.abs(d),1)}</span>`}${measSpark(S2)}</div>`; }).join("");
}
/* a week already has numbers in it: never replace them without saying so */
function mfAskUpdate(prevDate){
  return new Promise(function(res){
    if(typeof openSheet!=="function"){ res(confirm("فيه قياس محفوظ الأسبوع ده. تحب تحدّثه بالأرقام الجديدة؟")); return; }
    try{
      openSheet(`<div class="onb"><h3>فيه قياس محفوظ الأسبوع ده</h3><p>آخر قياس محفوظ بتاريخ ${esc(typeof dAr==="function"?dAr(prevDate):(prevDate||""))}. لو حفظت دلوقتي، الأرقام الجديدة هتاخد مكانه.</p>
        <button class="btn primary block" id="mfMeYes">حدّث القياس المحفوظ</button>
        <button class="btn ghost block" id="mfMeNo" style="margin-top:6px">رجوع من غير حفظ</button></div>`);
    }catch(e){ res(confirm("فيه قياس محفوظ الأسبوع ده. تحب تحدّثه بالأرقام الجديدة؟")); return; }
    var y=document.getElementById("mfMeYes"), n=document.getElementById("mfMeNo");
    if(y) y.onclick=function(){ try{closeSheet();}catch(e){} res(true); };
    if(n) n.onclick=function(){ try{closeSheet();}catch(e){} res(false); };
  });
}
let MF_MEAS_DATE=null;   /* the date the measurement form is open on */
async function mfSimpleMeasures(el){
  measCSS();
  const p=S.client; if(!p||!el) return;
  const wk=currentWeek(p);
  const { data } = await sb.from("body_logs").select("*").eq("client_id",p.id).order("week");
  if(!el.isConnected) return;
  const B=(data||[]).slice().sort((a,b)=>(+a.week||0)-(+b.week||0));
  /* the form is for a DATE. It opens on the date being edited, or today. A date
     that has its own entry shows that entry; a date with none shows the newest
     entry recorded before it, and says which date those numbers came from, so
     no number ever appears under a date it was not measured on. */
  const dated=B.filter(r=>MF_MEAS_KEYS.some(k=>r[k]!=null&&r[k]!==""));
  const selDate=MF_MEAS_DATE||today();
  const exact=B.find(r=>String(r.log_date||"").slice(0,10)===selDate)||null;
  const prevDated=dated.filter(r=>String(r.log_date||"").slice(0,10)<selDate).slice(-1)[0]||null;
  const cur=exact||prevDated||{};
  const prefilledFrom=(!exact&&prevDated)?prevDated.log_date:null;
  const any=B.some(r=>MF_MEAS_KEYS.some(k=>r[k]!=null));
  const inp=k=>`<input inputmode="decimal" data-m="${k}" value="${cur[k]==null?"":esc(cur[k])}" placeholder="—">`;
  el.innerHTML=`
    ${any?"":`<div class="mfs-empty"><span style="font-size:22px">📏</span><div><b>لسه مفيش قياسات محفوظة</b><p>قيس نفسك بالشريط من غير ما تشدّه، واملا اللي تقدر عليه. سيب أي خانة فاضية لو مش عارفها.</p></div></div>`}
    <div class="card"><div class="card-h"><div class="ic dark">📏</div><h2>قياساتك<small>مرة في الأسبوع، نفس اليوم ونفس الوقت</small></h2></div>
      <div class="grid2"><label class="f">📅 التاريخ${typeof mfDateField==="function"?mfDateField("smDate",selDate,"تاريخ القياس",`data-m="log_date"`):djField(`<input type="date" data-m="log_date" value="${esc(selDate)}">`,cur.log_date??today())}</label>
      ${MF_MEAS_ONE.map(([k,l,u])=>`<label class="f">${l} (${u})${inp(k)}</label>`).join("")}</div>
      <div style="margin-top:14px">${MF_MEAS_SIDE.map(([k,l])=>`<div class="mfs-pair"><span class="mfs-pl">${l}</span><label class="f">يمين (سم)${inp(k+"_r")}</label><label class="f">شمال (سم)${inp(k+"_l")}</label></div>`).join("")}</div>
      ${typeof mfRatioStrip==="function"?mfRatioStrip(p,cur):""}
      ${prefilledFrom?`<p class="mfs-note" style="color:var(--acc);opacity:1">الأرقام دي من قياس ${measD(prefilledFrom,true)}. عدّلها لو اتغيّرت، وهتتحفظ بتاريخ ${measD(selDate,true)}.</p>`:""}
      ${(!exact&&!prefilledFrom&&dated.length)?`<p class="mfs-note">مفيش قياس محفوظ في التاريخ ده. املا اللي تقدر عليه.</p>`:""}
      <button class="btn primary block" id="smSave" style="margin-top:14px">حفظ القياسات</button>
      <p class="mfs-note">بيتحفظ مع تاريخه على حسابك، والكوتش بيشوف نفس الأرقام.</p></div>
    ${any?`<div class="card"><div class="card-h"><div class="ic acc">📈</div><h2>الفرق من أول قياس<small>${measSpanLabel(B)}</small></h2></div>${measTrendHTML(B)}</div>`:""}`;
  if(typeof mfWireDateField==="function") mfWireDateField(el,"smDate",{title:"تاريخ القياس"});
  /* changing the date loads that date: the entry it holds, or a labelled
     starting point from the newest entry before it */
  const dInp=el.querySelector('[data-m="log_date"]');
  if(dInp) dInp.addEventListener("change",()=>{ MF_MEAS_DATE=dInp.value||today(); mfSimpleMeasures(el); });
  const save=$("#smSave");
  if(save) save.onclick=async()=>{
    const v=k=>{ const n=el.querySelector(`[data-m="${k}"]`); return n?num(n.value):null; };
    const dval=String((el.querySelector('[data-m="log_date"]')||{}).value||today());
    const wkSave=(typeof weekOfDate==="function"&&weekOfDate(p,dval))||wk;
    const sameWeek=B.find(r=>+r.week===+wkSave)||null;
    const rec={client_id:p.id,week:wkSave,log_date:dval,updated_at:new Date().toISOString()};
    MF_MEAS_KEYS.forEach(k=>rec[k]=v(k));
    /* the row keeps its week key, so the coach side reads exactly what it reads
       today. A date that already has an entry updates that entry behind the
       confirm sheet; a different date in the same week asks before it takes the
       week's row, so nothing is overwritten silently and nothing is duplicated. */
    if(sameWeek && sameWeek.week!=null && MF_MEAS_KEYS.some(k=>sameWeek[k]!=null&&sameWeek[k]!=="")){
      const ok=await mfAskUpdate(sameWeek.log_date);
      if(!ok) return;
    }
    save.disabled=true;
    const { error, queued } = await dbWrite({op:"upsert",table:"body_logs",row:rec,onConflict:"client_id,week"});
    save.disabled=false;
    if(error) return toast(error.message);
    toast(queued?"📴 اتحفظ على الموبايل":"✓ اتحفظ");
    MF_MEAS_DATE=dval;
    if(!queued) mfSimpleMeasures(el);
  };
}

/* ---- fewer screens: the same nav, filtered and renamed in plain Arabic ---- */
try{
  const _tabs=tabs;
  tabs=function(){
    const t=_tabs.apply(this,arguments);
    if(!simpleOn()) return t;
    return t.filter(x=>SIMPLE_TABS.some(s=>s[0]===x[0])).map(x=>{ const s=SIMPLE_TABS.find(y=>y[0]===x[0]); return [x[0],s[1]]; });
  };
}catch(e){}

/* ---- re-apply after every render ---- */
try{
  const _render=render;
  render=function(){ const r=_render.apply(this,arguments); try{ paint(); }catch(e){} return r; };
}catch(e){}
/* the body tab in simple mode is this screen, not the professional one */
try{
  const _viewBody=viewBody;
  viewBody=function(el){ if(simpleOn()) return mfSimpleMeasures(el); return _viewBody.apply(this,arguments); };
}catch(e){}

try{
  const _openClient=openClient;
  openClient=async function(){ const r=await _openClient.apply(this,arguments); try{ paint(); }catch(e){} return r; };
}catch(e){}

/* a safety net for renders that do not go through the wrapped functions */
function watch(){
  const main=document.getElementById("main");
  if(!main||main.__mfWatch) return;
  main.__mfWatch=1;
  let t=0;
  new MutationObserver(()=>{ clearTimeout(t); t=setTimeout(()=>{ try{ paint(); }catch(e){} },60); })
    .observe(main,{childList:true,subtree:false});
}
if(document.readyState!=="loading"){ watch(); setTimeout(()=>{try{paint();}catch(e){}},800); }
else document.addEventListener("DOMContentLoaded",()=>{ watch(); setTimeout(()=>{try{paint();}catch(e){}},800); });

/* the coach flips the switch in the dashboard: this applies it without a reload */
window.mfSimpleRefresh=function(){ try{ paint(); }catch(e){} };
})();
