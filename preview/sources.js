/* ======================================================================
   MOFIT SOURCES (src-*) - "مصادرك": what the app actually reads, from
   where, and how fresh it is. Built from the tables that really hold the
   data (health_connections, health_tokens, habits, health_data) - no row
   is shown as connected unless the client really is connected.

   What the app can receive today, and nothing else:
     - Google Health (Android): steps + sleep  -> habits.steps / habits.sleep_hours
     - iPhone Shortcut "Mofit": steps + resting HR -> health_data
     - manual entry: steps + resting HR + sleep hours
     - HRV: nowhere. It is shown as not available, in plain words.

   The connect / resync / disconnect flow is NOT duplicated here: the
   panel opens the app's existing one (ghealth.js) in a sheet, so there is
   one flow to keep working. Display-only otherwise: it writes nothing.

   window.drawSources(p) renders into #hSources on the client Home.
   ====================================================================== */
(function(){
if(window.__mofitSources) return; window.__mofitSources=1;

const st=document.createElement("style"); st.setAttribute("data-src","1"); st.textContent=`
.src-list{display:grid;gap:8px}
.src-row{display:flex;align-items:center;gap:10px;padding:10px 11px;border-radius:14px;
  background:rgba(148,163,196,.06);border:1px solid rgba(148,163,196,.16)}
.src-row.on{background:linear-gradient(135deg,rgba(61,214,140,.10),rgba(61,214,140,.03));border-color:rgba(61,214,140,.32)}
.src-row.off{border-style:dashed}
.src-ic{flex:none;width:30px;height:30px;border-radius:10px;display:grid;place-items:center;font-size:15px;
  background:rgba(148,163,196,.10);border:1px solid rgba(148,163,196,.16)}
.src-row.on .src-ic{background:rgba(61,214,140,.14);border-color:rgba(61,214,140,.3)}
.src-t{flex:1;min-width:0}
.src-t b{display:block;font-size:12.5px;font-weight:800;color:#EAF0FB;line-height:1.4}
.src-t small{display:block;font-size:10.5px;color:#8E9BB6;line-height:1.6;margin-top:1px}
.src-pill{flex:none;font:800 9.5px/1 Outfit,system-ui,sans-serif;letter-spacing:.04em;padding:5px 8px;border-radius:999px;
  background:rgba(148,163,196,.12);color:#9AA7C2;border:1px solid rgba(148,163,196,.2)}
.src-pill.on{background:rgba(61,214,140,.16);color:#8FE8BC;border-color:rgba(61,214,140,.4)}
.src-pill.na{background:rgba(255,107,26,.10);color:#FFB98C;border-color:rgba(255,107,26,.3)}
.src-fresh{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin-top:11px}
.src-f{padding:9px 8px;border-radius:12px;background:rgba(10,14,24,.45);border:1px solid rgba(148,163,196,.14);text-align:center}
.src-f b{display:block;font:800 15px/1.2 Anton,Outfit,system-ui,sans-serif;color:#F4F7FE}
.src-f small{display:block;font-size:9.5px;color:#7E8AAB;margin-top:3px;line-height:1.5}
.src-f.none b{color:#5C6884;font-size:13px}
.src-acts{display:flex;gap:7px;margin-top:11px;flex-wrap:wrap}
.src-btn{flex:1;min-width:110px;border:1px solid rgba(148,163,196,.24);background:rgba(148,163,196,.08);
  border-radius:12px;padding:10px 8px;font:800 11.5px/1 Outfit,system-ui,sans-serif;color:#C3CEE4;cursor:pointer;
  transition:transform .16s,background .16s,border-color .16s}
.src-btn:active{transform:scale(.98)}
.src-btn.acc{background:linear-gradient(135deg,#FF6B1A,#FFB347);border-color:#FF8A2A;color:#160C04}
.src-note{margin:11px 0 0;font-size:10.5px;line-height:1.8;color:#66738F}
@media(prefers-reduced-motion:reduce){.src-btn{transition:none}}
`;

function $(s,r){ return (r||document).querySelector(s); }
function daysAgo(ymd){
  if(!ymd) return null;
  const a=new Date(String(ymd).slice(0,10)+"T12:00:00"), b=new Date(new Date().toISOString().slice(0,10)+"T12:00:00");
  const d=Math.round((b-a)/864e5); return isFinite(d)?d:null;
}
function when(ymd){
  const n=daysAgo(ymd);
  if(n==null) return "—";
  if(n<=0) return "النهارده";
  if(n===1) return "امبارح";
  if(n===2) return "من يومين";
  if(n<11) return "من "+n+" أيام";
  return "من "+n+" يوم";
}
function num(n){ try{ return (+n).toLocaleString("en-US"); }catch(e){ return String(n); } }
function shortDate(iso){
  if(!iso) return null;
  try{ return new Date(iso).toLocaleDateString("ar-EG",{day:"numeric",month:"short"}); }catch(e){ return null; }
}

/* ---------- data ---------- */
async function load(p){
  const since=(()=>{ const d=new Date(); d.setDate(d.getDate()-30); d.setMinutes(d.getMinutes()-d.getTimezoneOffset()); return d.toISOString().slice(0,10); })();
  const out={conn:null,tok:null,hab:[],hd:[]};
  await Promise.all([
    sb.from("health_connections").select("provider,connected_at,last_sync_at").eq("user_id",p.id).maybeSingle()
      .then(r=>{ if(r&&!r.error) out.conn=r.data; },()=>{}),
    sb.from("health_tokens").select("created_at,last_used_at").eq("client_id",p.id).is("revoked_at",null)
      .order("created_at",{ascending:false}).limit(1)
      .then(r=>{ if(r&&!r.error) out.tok=(r.data||[])[0]||null; },()=>{}),
    sb.from("habits").select("log_date,steps,sleep_hours").eq("client_id",p.id).gte("log_date",since)
      .then(r=>{ if(r&&!r.error) out.hab=r.data||[]; },()=>{}),
    sb.from("health_data").select("log_date,steps,resting_hr,source").eq("client_id",p.id).gte("log_date",since)
      .then(r=>{ if(r&&!r.error) out.hd=r.data||[]; },()=>{})
  ]);
  return out;
}

/* latest non-empty value for one field, across both tables */
function latest(rows,key){
  const r=rows.filter(x=>x[key]!=null&&+x[key]>0).sort((a,b)=>a.log_date<b.log_date?1:-1)[0];
  return r? {v:+r[key], d:r.log_date, src:r.source||null} : null;
}

/* ---------- render ---------- */
function row(icon,name,feeds,on,pill,extra){
  return `<div class="src-row ${on?"on":"off"}"><span class="src-ic">${icon}</span>
    <div class="src-t"><b>${name}</b><small>${feeds}${extra?" · "+extra:""}</small></div>
    <span class="src-pill ${on?"on":""}">${pill}</span></div>`;
}

function html(p,d){
  const steps=latest(d.hab.concat(d.hd.map(x=>({log_date:x.log_date,steps:x.steps,source:x.source}))),"steps");
  const sleep=latest(d.hab,"sleep_hours");
  const rhr=latest(d.hd,"resting_hr");
  const conn=d.conn, tok=d.tok;

  const googleState=conn
    ? "آخر مزامنة: "+(shortDate(conn.last_sync_at)||"لسه أول مرة")
    : "مش متصل";
  const tokState=tok
    ? (tok.last_used_at? "آخر استخدام: "+shortDate(tok.last_used_at) : "مفعّل · لسه ما استخدمش")
    : "مش مفعّل";

  const fresh=(o,label,icon)=>{
    if(!o) return `<div class="src-f none"><b>—</b><small>${icon} ${label}<br>لسه مفيش</small></div>`;
    const v=o.v;
    const shown=label==="نوم"? (v.toFixed(1).replace(/\.0$/,"")) : num(Math.round(v));
    return `<div class="src-f"><b>${shown}</b><small>${icon} ${label}<br>${when(o.d)}</small></div>`;
  };

  return `<div class="card" id="srcCard">
    <div class="card-h"><div class="ic acc">🔌</div><h2>مصادرك<small>اللي التطبيق بيقرأ منه فعلاً · وآخر مرة وصله منه حاجة</small></h2></div>
    <div class="src-list">
      ${row("🤖","جوجل (أندرويد أو ساعة)","بيبعت خطواتك ونومك",!!conn,conn?"متصل":"مش متصل",googleState)}
      ${row("🍎","اختصار MOFIT على الآيفون","بيبعت خطواتك ونبض راحتك",!!tok,tok?"مفعّل":"مش مفعّل",tokState)}
      ${row("🧬","HRV","مفيش مصدر بيبعته للتطبيق",false,"مش متاح","عشان كده مش داخل في حساب الاستعداد")}
      ${row("✍️","إدخالك بإيدك","خطوات · نبض راحة · ساعات نوم",true,"شغال دايماً","من كارت الصحة")}
    </div>
    <div class="src-fresh">${fresh(steps,"خطوات","👟")}${fresh(sleep,"نوم","😴")}${fresh(rhr,"نبض راحة","❤️")}</div>
    <div class="src-acts">
      <button class="src-btn acc" id="srcSetup">${conn||tok?"إدارة الربط":"اربط مصدرك"}</button>
      <button class="src-btn" id="srcWhy">ليه HRV مش متاح؟</button>
    </div>
    <p class="src-note">البيانات دي بتتسجل عندك بس، والكوتش مش بيشوف منها غير اللي تفتحه في كارت الصحة. أي مصدر مش متصل معناها إن الأرقام دي مش بتيجي لوحدها — بتتكتب بإيدك.</p>
  </div>`;
}

/* the existing connect / resync / disconnect flow, opened in a sheet */
function openSetup(p,redraw){
  if(typeof window.ghRenderStepsSlot!=="function"){
    if(typeof toast==="function") toast("الإعداد موجود في كارت الصحة تحت");
    return;
  }
  const body=openSheet(`<div class="card-h"><div class="ic acc">🔌</div><h2>ربط مصدرك<small>مرة واحدة، وبعدها الأرقام بتيجي لوحدها</small></h2></div>
    <div id="srcSlot"><p class="hint">بيتحمّل…</p></div>
    <button class="btn block" data-close style="margin-top:10px">إغلاق</button>`);
  body.querySelector("[data-close]").onclick=()=>closeSheet();
  const slot=body.querySelector("#srcSlot");
  try{
    window.ghRenderStepsSlot(slot,p,()=>{ try{ redraw&&redraw(); }catch(e){} });
    setTimeout(()=>{ if(slot&&!slot.innerHTML.trim()) slot.innerHTML='<p class="hint">الإعداد مش متاح دلوقتي — جرّب تحدّث الصفحة.</p>'; },2500);
  }catch(e){
    slot.innerHTML='<p class="hint">الإعداد مش متاح دلوقتي — جرّب تحدّث الصفحة.</p>';
  }
}

function openWhy(){
  const body=openSheet(`<div class="card-h"><div class="ic acc">🧬</div><h2>HRV — ليه مش متاح؟</h2></div>
    <p class="hint" style="font-size:.9rem;line-height:1.9">HRV (تغيّر معدل ضربات القلب) من أدق علامات الاستشفاء، بس التطبيق مش بيوصله دلوقتي من أي مصدر.</p>
    <div class="src-list" style="margin-top:10px">
      <div class="src-row"><span class="src-ic">🤖</span><div class="src-t"><b>جوجل</b><small>إذن القراءة اللي متفعّل بيغطي الخطوات والنوم بس — مش قياسات القلب.</small></div></div>
      <div class="src-row"><span class="src-ic">🍎</span><div class="src-t"><b>اختصار الآيفون</b><small>بيقرا الخطوات ونبض الراحة. HRV موجود في صحة آبل بس الاختصار مش بيبعته.</small></div></div>
    </div>
    <p class="hint" style="margin-top:10px;font-size:.85rem">عشان يشتغل: يا إما يتضاف إذن قراءة جديد من جوجل (وكل عميل يعيد الربط مرة)، يا إما الاختصار يتعدّل يقرا HRV ويتبعته. الاتنين مش متعملين، وعشان كده الدرجة بتتحسب من النوم والنبض والحمل بس.</p>
    <button class="btn block" data-close>تمام</button>`);
  body.querySelector("[data-close]").onclick=()=>closeSheet();
}

function drawSources(p,hostId){
  const host=document.getElementById(hostId||"hSources"); if(!host) return;
  if(!document.querySelector("style[data-src]")) document.head.appendChild(st);
  if(!p||!p.id){ host.innerHTML=""; return; }
  host.innerHTML=`<div class="card"><div class="card-h"><div class="ic acc">🔌</div><h2>مصادرك<small>بيتحمّل…</small></h2></div></div>`;
  load(p).then(d=>{
    if(!host.isConnected) return;
    host.innerHTML=html(p,d);
    const redraw=()=>drawSources(p,hostId);
    const s=$("#srcSetup",host); if(s) s.onclick=()=>openSetup(p,redraw);
    const w=$("#srcWhy",host); if(w) w.onclick=openWhy;
  }).catch(()=>{ host.innerHTML=""; });
}

window.drawSources=drawSources;
})();
