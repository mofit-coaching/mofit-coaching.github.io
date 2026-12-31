const SUPABASE_URL = "https://bqxyyrmtufureewxneoe.supabase.co";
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
