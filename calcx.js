/* ======================================================================
   MOFIT Calc X — coach energy/macro calculator.
   Adds a calculator card to the coach's client "بيانات" tab and a sheet
   with the full working: Mifflin-St Jeor, Katch-McArdle when body fat is
   known, TDEE from the activity factor, a measured TDEE from the client's
   own logged weights and intake, macros in g/kg, salt and micronutrients
   against the daily requirement. Every number prints its own formula.
   Read-only unless the coach taps "احفظ في بيانات العميل".
   ====================================================================== */
(function(){
  if(window.__mofitCalcX) return; window.__mofitCalcX=1;

  /* ---------- constants (one place, so the maths stays inspectable) ---------- */
  const KCAL_PER_KG = 7700;             /* energy in 1 kg of body mass */
  const ACT = [["قاعدي (شغل مكتبي)",1.2],["نشاط خفيف (1-3 أيام رياضة)",1.375],["نشاط متوسط (3-5 أيام)",1.55],["نشاط عالي (6-7 أيام)",1.725],["نشاط عالي جداً (شغل بدني)",1.9]];
  const GOALS = [["تنشيف",0.80],["ثبات",1.00],["تضخيم",1.10]];
  const PROTEIN_GPK = {"تنشيف":2.2,"ثبات":1.8,"تضخيم":1.8};
  const FAT_GPK     = {"تنشيف":0.8,"ثبات":0.9,"تضخيم":1.0};
  const PROTEIN_LBM = {"تنشيف":2.6,"ثبات":2.2,"تضخيم":2.2}; /* g per kg of lean mass */
  const PROTEIN_CAP = 200;              /* absolute grams, so a 120 kg client is not handed 264 g */
  const SALT_G = 5;                      /* WHO upper limit */
  const SODIUM_MG = 2000;                /* 5 g salt / 2.5 */
  const MICROS = [
    /* key, label, unit, man, woman */
    ["iron","حديد","مجم",8,18],
    ["calcium","كالسيوم","مجم",1000,1000],
    ["magnesium","ماغنسيوم","مجم",400,310],
    ["potassium","بوتاسيوم","مجم",3500,3500],
    ["zinc","زنك","مجم",11,8]
  ];

  const n=v=>{ if(v===null||v===undefined||v==="") return null; const x=+v; return isFinite(x)?x:null; };
  const r0=v=>v==null?"—":Math.round(v).toLocaleString("en-US");
  const r1=v=>v==null?"—":(Math.round(v*10)/10).toFixed(1);
  const isMale=sex=>String(sex||"").trim()==="ذكر";

  /* ---------- the maths ---------- */
  function compute(i){
    const o={};
    const male=isMale(i.sex);
    o.male=male;
    if(i.weight&&i.height&&i.age){
      o.bmr=10*i.weight+6.25*i.height-5*i.age+(male?5:-161);
      o.bmrF=`10×${r1(i.weight)} + 6.25×${r1(i.height)} − 5×${r1(i.age)} ${male?"+ 5":"− 161"} = ${r0(o.bmr)}`;
    }
    if(i.weight&&i.bf){
      o.lbm=i.weight*(1-i.bf/100);
      o.bmrK=370+21.6*o.lbm;
      o.bmrKF=`LBM = ${r1(i.weight)} × (1 − ${r1(i.bf)}%) = ${r1(o.lbm)} كجم · BMR = 370 + 21.6 × ${r1(o.lbm)} = ${r0(o.bmrK)}`;
    }
    const base = o.bmrK||o.bmr;
    o.baseName = o.bmrK?"Katch-McArdle":"Mifflin-St Jeor";
    if(base&&i.act){
      o.tdee=base*i.act;
      o.tdeeF=`${r0(base)} × ${i.act} = ${r0(o.tdee)}`;
    }
    if(o.tdee&&i.goalF){
      o.kcal=o.tdee*i.goalF;
      o.kcalF=`${r0(o.tdee)} × ${i.goalF} = ${r0(o.kcal)} (${i.goal==="تنشيف"?"−20%":i.goal==="تضخيم"?"+10%":"ثبات"})`;
    }
    if(o.kcal&&i.weight){
      const fk=FAT_GPK[i.goal]||0.9;
      if(o.lbm){
        const lk=PROTEIN_LBM[i.goal]||2.2, raw=o.lbm*lk;
        o.pG=Math.min(raw,PROTEIN_CAP);
        o.pF=`${lk} × ${r1(o.lbm)} كجم كتلة خالية من الدهون = ${r0(raw)} جم`+(raw>PROTEIN_CAP?` · محدود بسقف ${PROTEIN_CAP} جم`:` · (${r0(o.pG*4)} kcal)`);
      } else {
        const pk=PROTEIN_GPK[i.goal]||1.8, raw=i.weight*pk;
        o.pG=Math.min(raw,PROTEIN_CAP);
        o.pF=`${pk} × ${r1(i.weight)} = ${r0(raw)} جم`+(raw>PROTEIN_CAP?` · محدود بسقف ${PROTEIN_CAP} جم`:` · (${r0(o.pG*4)} kcal)`);
      }
      o.fG=i.weight*fk; o.fF=`${fk} × ${r1(i.weight)} = ${r0(o.fG)} جم (${r0(o.fG*9)} kcal)`;
      const left=o.kcal-o.pG*4-o.fG*9;
      o.cG=Math.max(left,0)/4;
      o.cF=`(${r0(o.kcal)} − ${r0(o.pG*4)} − ${r0(o.fG*9)}) ÷ 4 = ${r0(o.cG)} جم`;
      o.fiber=14*(o.kcal/1000);
      o.fiberF=`14 × ${r1(o.kcal/1000)} = ${r0(o.fiber)} جم (14 جم لكل 1000 kcal)`;
    }
    o.salt=`${SALT_G} جم ملح = ${SODIUM_MG} مجم صوديوم`;
    o.saltF=`الملح = الصوديوم × 2.5 · ${SODIUM_MG} × 2.5 = ${SALT_G*1000} مجم = ${SALT_G} جم`;
    o.micros=MICROS.map(([k,label,unit,m,w])=>({k,label,unit,val:male?m:w,src:`${male?"رجل":"ست"} ${unit}`}));
    return o;
  }

  /* ---------- read the client's current numbers ---------- */
  function fromProfile(p){
    return {
      sex:p.sex||"", age:n(p.age), height:n(p.height_cm),
      weight:n(p.start_weight), bf:(n(p.body_fat_pct)>0?n(p.body_fat_pct):null),
      act:n(p.activity_factor)||1.2,
      goal:(GOALS.find(g=>g[0]===p.goal)||GOALS[1])[0],
      goalF:(GOALS.find(g=>g[0]===p.goal)||GOALS[1])[1]
    };
  }

  /* ---------- measured TDEE from the client's own data ---------- */
  async function measuredTDEE(cid){
    const days=21, from=new Date(Date.now()-days*864e5).toISOString().slice(0,10);
    const [{ data:rows }, { data:ov }] = await Promise.all([
      sb.from("meal_items").select("log_date,kcal").eq("client_id",cid).gte("log_date",from),
      sb.rpc("coach_overview")
    ]);
    const byDay={};
    (rows||[]).forEach(x=>{ byDay[x.log_date]=(byDay[x.log_date]||0)+(+x.kcal||0); });
    const dayVals=Object.values(byDay).filter(v=>v>0);
    const avg=dayVals.length?dayVals.reduce((a,b)=>a+b,0)/dayVals.length:null;
    const W=((ov||[]).find(o=>o.client_id===cid)||{}).weights||[];
    let delta=null, wdays=null;
    if(W.length>=2){
      const first=W[0], last=W[W.length-1];
      delta=(+last[1])-(+first[1]);
      wdays=Math.max(1,Math.round((new Date(last[0])-new Date(first[0]))/864e5));
    }
    const tdee=(avg!=null&&delta!=null&&wdays)? avg - (delta*KCAL_PER_KG/wdays) : null;
    return {days, logged:dayVals.length, avg, delta, wdays, tdee};
  }

  /* ---------- sheet ---------- */
  function openCalc(p){
    const base=fromProfile(p);
    const body=openSheet(`<div class="between" style="margin-bottom:10px">
        <b>🧮 حاسبة السعرات والماكروز</b>
        <button class="btn sm ghost" onclick="closeSheet()">✕</button></div>
      <div class="grid2">
        <label class="f">النوع<select id="cxSex"><option value=""></option>${["ذكر","أنثى"].map(s=>`<option ${base.sex===s?"selected":""}>${s}</option>`).join("")}</select></label>
        <label class="f">العمر<input id="cxAge" inputmode="numeric" value="${base.age??""}"></label>
        <label class="f">الوزن (كجم)<input id="cxW" inputmode="decimal" value="${base.weight??""}"></label>
        <label class="f">الطول (سم)<input id="cxH" inputmode="decimal" value="${base.height??""}"></label>
        <label class="f">دهون الجسم % (اختياري)<input id="cxBF" inputmode="decimal" value="${base.bf??""}" placeholder="لو متسجلة"></label>
        <label class="f">النشاط<select id="cxAct">${ACT.map(([l,v])=>`<option value="${v}" ${(+base.act)===v?"selected":""}>${l}</option>`).join("")}</select></label>
        <label class="f">الهدف<select id="cxGoal">${GOALS.map(([l])=>`<option ${base.goal===l?"selected":""}>${l}</option>`).join("")}</select></label>
      </div>
      <div id="cxOut" style="margin-top:12px"></div>
      <div id="cxMeas" style="margin-top:10px"></div>
      <button class="btn navy block" id="cxSave" style="margin-top:12px">احفظ في بيانات العميل</button>`);

    const read=()=>({
      sex:body.querySelector("#cxSex").value, age:n(body.querySelector("#cxAge").value),
      weight:n(body.querySelector("#cxW").value), height:n(body.querySelector("#cxH").value),
      bf:n(body.querySelector("#cxBF").value), act:n(body.querySelector("#cxAct").value)||1.2,
      goal:body.querySelector("#cxGoal").value,
      goalF:(GOALS.find(g=>g[0]===body.querySelector("#cxGoal").value)||GOALS[1])[1]
    });
    const row=(l,v,f)=>`<div style="padding:7px 0;border-bottom:1px solid rgba(255,255,255,.07)">
        <div class="between"><span>${l}</span><b class="num">${v}</b></div>
        <div class="hint" style="margin:2px 0 0;font-size:11px;opacity:.75" dir="ltr">${esc(f||"")}</div></div>`;
    const paint=()=>{
      const i=read(), o=compute(i);
      body.querySelector("#cxOut").innerHTML=`
        ${o.bmr?row("BMR · Mifflin-St Jeor", r0(o.bmr)+" kcal", o.bmrF):""}
        ${o.bmrK?row("BMR · Katch-McArdle (بالدهون)", r0(o.bmrK)+" kcal", o.bmrKF):""}
        ${o.tdee?row("TDEE · "+o.baseName, r0(o.tdee)+" kcal", o.tdeeF):""}
        ${o.kcal?row("السعرات المستهدفة", r0(o.kcal)+" kcal", o.kcalF):""}
        ${o.pG?row("بروتين", r0(o.pG)+" جم", o.pF):""}
        ${o.fG?row("دهون", r0(o.fG)+" جم", o.fF):""}
        ${o.cG!=null?row("كارب", r0(o.cG)+" جم", o.cF):""}
        ${o.fiber?row("ألياف", r0(o.fiber)+" جم", o.fiberF):""}
        ${row("ملح", "≤ "+SALT_G+" جم", o.saltF)}
        ${o.micros.map(m=>row(m.label, m.val+" "+m.unit, "المرجع اليومي · "+m.src)).join("")}
        <p class="hint" style="margin:8px 0 0">كل رقم جنبه المعادلة اللي طلّعته. أي خانة فاضية = «—»، مش صفر.</p>`;
    };
    ["#cxSex","#cxAge","#cxW","#cxH","#cxBF","#cxAct","#cxGoal"].forEach(s=>{
      const el=body.querySelector(s); el.oninput=paint; el.onchange=paint;
    });
    paint();

    body.querySelector("#cxMeas").innerHTML=`<button class="btn sm block" id="cxMeasGo">📊 احسب TDEE من بياناته المسجلة (21 يوم)</button><div id="cxMeasOut"></div>`;
    body.querySelector("#cxMeasGo").onclick=async()=>{
      const out=body.querySelector("#cxMeasOut"); out.innerHTML=`<p class="hint">بيجيب…</p>`;
      try{
        const m=await measuredTDEE(p.id);
        out.innerHTML=`
          ${row("متوسط السعرات المسجلة", m.avg==null?"—":r0(m.avg)+" kcal", `من ${m.logged} يوم فيه تسجيل`)}
          ${row("تغيّر الوزن", m.delta==null?"—":r1(m.delta)+" كجم", m.wdays?`على ${m.wdays} يوم`: "")}
          ${row("TDEE المقاس", m.tdee==null?"—":r0(m.tdee)+" kcal", m.tdee==null?"محتاج تسجيل سعرات ووزنين على الأقل":"متوسط السعرات − (فرق الوزن × 7700 ÷ الأيام)")}
          ${m.tdee==null?`<p class="hint">مفيش رقم هنا لأنه ناقص بيانات، مش لأنه صفر.</p>`:`<p class="hint">قارنه بـ TDEE المحسوب فوق: الفرق بينهم هو اللي بيتظبط بيه الكوتش.</p>`}`;
      }catch(e){ out.innerHTML=`<p class="hint">تعذر الحساب: ${esc(String(e.message||e))}</p>`; }
    };

    body.querySelector("#cxSave").onclick=async()=>{
      const i=read();
      const patch={sex:i.sex||null,age:i.age,height_cm:i.height,start_weight:i.weight,activity_factor:i.act,goal:i.goal,body_fat_pct:i.bf};
      const { error } = await sb.from("profiles").update(patch).eq("id",p.id);
      if(error){ toast("تعذر الحفظ: "+(error.message||"")); return; }
      Object.assign(p,patch); toast("✓ اتحفظ في بيانات العميل"); closeSheet();
      if(typeof setupData==="function"&&S.client) setupData(document.querySelector("#sub")||document.body);
    };
  }

  /* ---------- card in the coach's client view ---------- */
  function cardHTML(p){
    const o=compute(fromProfile(p));
    const cell=(l,v,s)=>`<div class="stat dark" style="background:rgba(255,255,255,.08)"><div class="l">${l}</div><div class="v num">${v}</div><div class="s">${s||""}</div></div>`;
    return `<div class="card-h"><div class="ic">🧮</div><h2>حاسبة السعرات والماكروز<small>Mifflin-St Jeor · Katch-McArdle · TDEE مقاس · جم/كجم</small></h2></div>
      <div class="grid3">
        ${cell("BMR", r0(o.bmr), o.baseName)}
        ${cell("TDEE", r0(o.tdee), o.tdee?"× "+fromProfile(p).act:"")}
        ${cell("سعرات الهدف", r0(o.kcal), fromProfile(p).goal)}
        ${cell("بروتين", o.pG?r0(o.pG)+" جم":"—", o.pG?r1(o.pG/fromProfile(p).weight)+" جم/كجم":"")}
        ${cell("كارب", o.cG!=null?r0(o.cG)+" جم":"—", "")}
        ${cell("دهون", o.fG?r0(o.fG)+" جم":"—", o.fG?r1(o.fG/fromProfile(p).weight)+" جم/كجم":"")}
      </div>
      <p class="hint" style="margin:8px 0 0">ملح ≤ ${SALT_G} جم · صوديوم ${SODIUM_MG} مجم · حديد ${isMale(p.sex)?8:18} مجم · كالسيوم 1000 · ماغنسيوم ${isMale(p.sex)?400:310} · بوتاسيوم 3500 · زنك ${isMale(p.sex)?11:8}</p>
      <button class="btn primary block" id="cxOpen" style="margin-top:8px">افتح الحاسبة بالمعادلات</button>`;
  }

  function enhance(el){
    if(!el||!el.isConnected) return;
    if(!S.client) return;
    const cards=[].slice.call(el.querySelectorAll(".card"));
    const host=cards.find(c=>/الأهداف المحسوبة/.test(c.innerText||""));
    if(!host) return;
    if(el.querySelector("#cxCard")) return;
    const card=document.createElement("div");
    card.className="card dark"; card.id="cxCard";
    card.innerHTML=cardHTML(S.client);
    host.insertAdjacentElement("beforebegin",card);
    host.style.display="none"; /* replaced by the calculator card above */
    card.querySelector("#cxOpen").onclick=()=>openCalc(S.client);
  }

  /* calcx.js loads before coach.js, so setupData does not exist yet at this point: hook it as soon as it appears. */
  function hook(){
    if(typeof setupData!=="function") return false;
    if(window.__mofitCalcHooked) return true;
    window.__mofitCalcHooked=1;
    const _sd=setupData;
    setupData=function(el){ const r=_sd.apply(this,arguments); try{ enhance(el); }catch(_){ } return r; };
    /* the coach may already be sitting on the tab that was rendered before we hooked */
    setTimeout(function(){
      try{
        const host=[].slice.call(document.querySelectorAll(".card")).filter(function(c){return /الأهداف المحسوبة/.test(c.innerText||"");})[0];
        if(host&&host.parentElement) enhance(host.parentElement);
      }catch(_){ }
    },1200);
    return true;
  }
  if(!hook()){
    let tries=0;
    const t=setInterval(function(){ if(hook()||++tries>60) clearInterval(t); },500);
  }
})();
