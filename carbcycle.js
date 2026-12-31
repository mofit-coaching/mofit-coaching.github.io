/* ======================================================================
   MOFIT Carb Cycle — high / medium / low carb days, tied to the training week.
   Coach side: a week strip in the client's diet tab. Each day carries one of
   three tiers, and the three tier amounts are grams the coach owns. The
   starting numbers come from the carb calculator that already exists
   (cardio.js: carbBand, Thomas 2016 / Slater & Phillips 2011 /
   Ruiz-Castellano 2021), not from a second formula.
   Client side: only today's target, in the food tracker. No week view.
   Storage: profiles.carb_cycle (jsonb, additive, null = feature off).
   ====================================================================== */
(function(){
  if(window.__mofitCarbCycle) return; window.__mofitCarbCycle=1;

  const TIERS=[["high","عالي"],["med","متوسط"],["low","منخفض"]];
  const LABEL={high:"عالي",med:"متوسط",low:"منخفض"};
  const NEXT={high:"med",med:"low",low:"high"};
  /* the app's week starts on Saturday; keys are JS getDay() values */
  const ORDER=[6,0,1,2,3,4,5];
  const DOW={0:"الأحد",1:"الاتنين",2:"الثلاثاء",3:"الأربعاء",4:"الخميس",5:"الجمعة",6:"السبت"};

  const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const num=v=>{ if(v===null||v===undefined||v==="") return null; const x=+v; return isFinite(x)?x:null; };
  const rnd5=v=>v==null?null:Math.round(v/5)*5;
  const kcalOf=(P,C,F)=>Math.round((+P||0)*4+(+C||0)*4+(+F||0)*9);
  const dowOf=iso=>{ const d=new Date((iso||today())+"T12:00:00"); return isNaN(d)?new Date().getDay():d.getDay(); };

  const CSS=`
  .cc-week{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin:4px 0 12px}
  .cc-day{display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 2px;border-radius:14px;
    border:1px solid var(--mf-line,rgba(255,255,255,.12));background:transparent;cursor:pointer;min-height:64px;
    color:var(--mf-chalk,#F4F1EA);font:inherit;line-height:1.15}
  .cc-day b{font-size:.72rem;font-weight:700;opacity:.8}
  .cc-day span{font-size:.74rem;font-weight:800}
  .cc-day small{font-size:.66rem;opacity:.75}
  .cc-day.t-high span{color:#FF9A4D}
  .cc-day.t-med span{color:var(--mf-chalk,#F4F1EA)}
  .cc-day.t-low span{color:#9FB3D9}
  .cc-day.t-high{border-color:rgba(255,107,26,.55);background:rgba(255,107,26,.10)}
  .cc-day.t-med{border-color:rgba(244,241,234,.30);background:rgba(244,241,234,.05)}
  .cc-day.t-low{border-color:rgba(159,179,217,.45);background:rgba(159,179,217,.08)}
  .cc-tiers{display:flex;flex-direction:column;gap:8px}
  .cc-tier{display:flex;align-items:center;gap:10px}
  .cc-tier .cc-k{flex:0 0 62px;font-weight:800;font-size:.86rem}
  .cc-tier .cc-k.t-high{color:#FF9A4D}.cc-tier .cc-k.t-med{color:var(--mf-chalk,#F4F1EA)}.cc-tier .cc-k.t-low{color:#9FB3D9}
  .cc-tier input{flex:1 1 auto;min-width:0;min-height:40px;text-align:center;font-weight:800}
  .cc-tier .cc-kc{flex:0 0 auto;font-size:.8rem;opacity:.9;font-variant-numeric:tabular-nums}
  .cc-sum{margin-top:12px;padding:10px 14px;border-radius:14px;background:rgba(255,107,26,.10);
    border:1px solid rgba(255,107,26,.38);font-size:.9rem;line-height:1.7}
  .cc-today{display:flex;align-items:flex-start;gap:8px;flex-wrap:wrap;margin:10px 0 0;padding:9px 12px;border-radius:12px;
    background:rgba(255,107,26,.12);border:1px solid rgba(255,107,26,.40);color:inherit;font-size:.86rem;font-weight:700}
  .cc-today .cc-pill{font-size:.74rem;padding:2px 9px;border-radius:99px;background:rgba(255,107,26,.22);border:1px solid rgba(255,107,26,.5)}
  .cc-today .cc-plan{font-weight:600;opacity:.85}
  /* the one line under the week average that names the plan's own calorie target */
  .cc-vs{margin-top:4px;font-size:.86rem;font-weight:600}
  .cc-off{opacity:.6}
  /* seven cells do not fit a phone: below 430px the strip scrolls sideways instead of squeezing */
  @media (max-width:430px){
    .cc-week{display:flex;overflow-x:auto;gap:6px;padding-bottom:2px;-webkit-overflow-scrolling:touch}
    .cc-day{flex:0 0 auto;min-width:62px}
  }
  `;
  const st=document.createElement("style"); st.id="ccCss"; st.textContent=CSS; document.head.appendChild(st);

  /* ---------- read / write ---------- */
  function cycleOf(p){ const c=p&&p.carb_cycle; return (c&&typeof c==="object")?c:null; }
  function tierGrams(cy,tier){ const t=cy&&cy.tiers&&cy.tiers[tier]; return t?num(t.g):null; }

  /* the existing calculator's band, exposed by cardio.js; null when it is absent */
  function bandFor(p){
    const w=num(p&&p.start_weight);
    if(!w) return null;
    if(!(window.mofitCardio&&typeof window.mofitCardio.carbBand==="function")) return null;
    const calc=(p&&p.cardio_plan&&p.cardio_plan.calc)||{};
    const b=window.mofitCardio.carbBand({goal:p.goal,days:num(p.training_days),len:num(calc.len)||60});
    if(!b||b.lo==null||b.hi==null) return null;
    const mid=(b.lo+b.hi)/2;
    return {w:w,lo:b.lo,hi:b.hi,label:b.label||"",src:b.src||"",
      g:{high:rnd5(w*b.hi),med:rnd5(w*mid),low:rnd5(w*b.lo)}};
  }

  /* ---------- the day's target (client + coach food screens) ---------- */
  function apply(p,t,date){
    const cy=cycleOf(p); if(!cy||!cy.on||!t) return t;
    const k=String(dowOf(date||(typeof S!=="undefined"&&S&&S.date)||today()));
    const tier=(cy.week||{})[k]; if(!tier) return t;
    const g=tierGrams(cy,tier); if(!(g>0)) return t;
    const P=+t.P||0, F=+t.F||0;
    const out=Object.assign({},t);
    out.C=g; out.kcal=kcalOf(P,g,F);
    out.cycle={key:tier,label:LABEL[tier]||"",g:g};
    return out;
  }
  window.mfCycleApply=apply;
  window.mfCycleInfo=p=>{
    const cy=cycleOf(p);
    if(!cy||!cy.on) return null;
    const k=String(dowOf((typeof S!=="undefined"&&S&&S.date)||today()));
    const tier=(cy.week||{})[k]; if(!tier) return null;
    return {key:tier,label:LABEL[tier]||"",g:tierGrams(cy,tier)};
  };

  /* ======================================================================
     COACH
     ====================================================================== */
  const draft={};  /* per client id, so a re-render does not lose taps */

  function base(p){
    const cy=cycleOf(p)||{};
    if(!draft[p.id]){
      const w=(cy.week&&typeof cy.week==="object")?cy.week:null;
      /* a coach building a week for the first time wants it on; an existing setting keeps its state */
      draft[p.id]={on:(cy&&typeof cy.on==="boolean")?cy.on:true, week:Object.assign({},w||{}), tiers:{}, touched:!!w};
      TIERS.forEach(([k])=>{
        const g=tierGrams(cy,k);
        draft[p.id].tiers[k]=(g!=null)?g:"";
      });
    }
    return draft[p.id];
  }

  function suggestWeek(p,d){
    const band=bandFor(p);
    if(band&&!d.touched){
      TIERS.forEach(([k])=>{ if(d.tiers[k]===""||d.tiers[k]==null) d.tiers[k]=band.g[k]; });
    }
    if(!d.touched){
      /* a real program decides which days are training days. Without one, no day is
         guessed as a training day: every day starts متوسط and the coach taps. */
      const prog=(typeof S!=="undefined"&&S&&S.program)||[];
      const hasProgram=[...new Set(prog.map(e=>e.day_no))].length>0;
      for(let i=0;i<7;i++){
        const iso=addDays(today(),i), k=String(dowOf(iso));
        if(d.week[k]) continue;
        d.week[k]=!hasProgram?"med":(planTypeForDate(p,iso)==="train"?"high":"low");
      }
    }
    return band;
  }

  /* the calorie target the coach already set on the diet plan, for the day type the
     week is built on (يوم تمرين). The app only compares against it; nothing writes to it. */
  function planTarget(p,dt){
    if(typeof targets!=="function") return null;
    const t=targets(p,dt||"train");
    if(!t||!(+t.kcal>0)) return null;
    return {kcal:Math.round(+t.kcal),C:(t.C!=null?Math.round(+t.C):null)};
  }

  /* the average line plus its comparison with the plan. Both the first paint and every
     tap go through here, so the line is never stale. */
  function sumHTML(p,avg){
    if(!avg) return `لسه مفيش أيام محددة`;
    const head=`متوسط الأسبوع: <b>${fmt(avg.kcal)} kcal</b> في اليوم · كارب <b>${fmt(avg.C)} جم</b> · ${fmt(avg.n)} من ٧ أيام محددة`;
    const pt=planTarget(p,"train");
    if(!pt) return `${head}<div class="cc-vs">هدف الخطة مش متسجل، فمفيش مقارنة.</div>`;
    const d=avg.kcal-pt.kcal;
    const ownRest=(typeof hasManualMacros==="function")?hasManualMacros(p,"rest"):false;
    const lbl=ownRest?"هدف يوم التمرين في الخطة":"هدف الخطة";
    const line=Math.abs(d)<=25
      ? `مطابق ل${lbl} (<b>${fmt(pt.kcal)}</b> kcal)`
      : `${lbl} <b>${fmt(pt.kcal)}</b> kcal · المتوسط <b>${d>0?"أعلى":"أقل"} بـ ${fmt(Math.abs(d))}</b> kcal`;
    return `${head}<div class="cc-vs">${line}</div>`;
  }

  function weekAvg(p,d){
    const t=(typeof targets==="function")?targets(p,"train"):{P:null,F:null};
    let kc=0, cg=0, cnt=0;
    ORDER.forEach(k=>{
      const tier=d.week[String(k)]; const g=num(d.tiers[tier]);
      if(!tier||!(g>0)) return;
      kc+=kcalOf(t.P,g,t.F); cg+=g; cnt++;
    });
    return cnt?{kcal:Math.round(kc/cnt),C:Math.round(cg/cnt),n:cnt}:null;
  }

  function cardHTML(p){
    const d=base(p), band=suggestWeek(p,d), avg=weekAvg(p,d);
    const t=(typeof targets==="function")?targets(p,"train"):{P:null,F:null};
    const tiers=TIERS.map(([k,l])=>{
      const g=num(d.tiers[k]);
      const kc=(g!=null&&g>0)?kcalOf(t.P,g,t.F):null;
      return `<div class="cc-tier"><span class="cc-k t-${k}">${l}</span>
        <input id="ccG-${k}" inputmode="numeric" value="${d.tiers[k]===""?"":esc(d.tiers[k])}" placeholder="${band?band.g[k]:"جم"}" aria-label="كارب ${l} بالجرام">
        <span class="cc-kc">${kc?fmt(kc)+" kcal":"—"}</span></div>`;
    }).join("");
    const days=ORDER.map(k=>{
      const tier=d.week[String(k)]||"low", g=num(d.tiers[tier]);
      return `<button type="button" class="cc-day t-${tier}" data-d="${k}" aria-label="${DOW[k]} ${LABEL[tier]}"><b>${DOW[k]}</b><span>${LABEL[tier]}</span><small>${g?fmt(g)+" جم":"—"}</small></button>`;
    }).join("");
    const why=band
      ? `الأرقام الافتراضية من حاسبة الكارب: ${band.lo}-${band.hi} جم/كجم للوزن ${fmt(band.w)} كجم («${esc(band.label)}» · ${esc(band.src)})، على أساس ٦٠ دقيقة للتمرين. عدّلها لو الحمل مختلف.`
      : `وزن العميل مش متسجل، فمفيش رقم افتراضي. اكتب جرامات الكارب بنفسك أو سجّل وزنه في بيانات العميل.`;
    return `<div class="card" id="ccCard">
      <div class="card-h"><div class="ic acc">🍚</div><h2>كارب سايكلنج<small>عالي / متوسط / منخفض مربوطة بأيام التمرين · العميل بيشوف هدف يومه بس</small></h2></div>
      <div class="cc-week" role="group" aria-label="أيام الأسبوع">${days}</div>
      <div class="cc-tiers">${tiers}</div>
      <div class="cc-sum" id="ccSum">${sumHTML(p,avg)}</div>
      <div class="row" style="margin-top:10px"><button class="btn primary grow" id="ccSave">حفظ الأسبوع</button><button class="btn grow ${d.on?"":"cc-off"}" id="ccToggle">${d.on?"إقفال":"تشغيل"}</button></div>
      <p class="hint" style="margin:8px 2px 0">${why}</p>
      ${(typeof S!=="undefined"&&S&&S.program&&[...new Set(S.program.map(e=>e.day_no))].length)?"":`<p class="hint" style="margin:6px 2px 0">العميل ملوش برنامج تمرين مسجّل، فكل الأيام بادئة «متوسط» ومفيش يوم تمرين بيتحدد لوحده.</p>`}
      <p class="hint" style="margin:6px 2px 0">دوس على اليوم يبدّل بين عالي / متوسط / منخفض. البروتين والدهون زي ما هما في الخطة، والكارب هو اللي بيتحرك، فالسعرات بتتحرك معاه.</p>
    </div>`;
  }

  function mount(el){
    const p=(typeof S!=="undefined")?S.client:null;
    if(!p||!el||!el.isConnected) return;
    const host=el.querySelector("#mpCard")||el.querySelector(".card");
    if(!host||el.querySelector("#ccCard")) return;
    const wrap=document.createElement("div");
    wrap.innerHTML=cardHTML(p);
    const card=wrap.firstElementChild;
    host.insertAdjacentElement("afterend",card);
    wire(p,card,el);
  }

  function wire(p,card,el){
    const d=base(p);
    const paintSum=()=>{
      const avg=weekAvg(p,d);
      const host=card.querySelector("#ccSum"); if(!host) return;
      host.innerHTML=sumHTML(p,avg);
    };
    card.querySelectorAll("[data-d]").forEach(b=>b.onclick=()=>{
      const k=b.dataset.d;
      const cur=d.week[k]||"low", nxt=NEXT[cur];
      d.week[k]=nxt; d.touched=true;
      const g=num(d.tiers[nxt]);
      b.className="cc-day t-"+nxt;
      b.querySelector("span").textContent=LABEL[nxt];
      b.querySelector("small").textContent=g?fmt(g)+" جم":"—";
      paintSum();
    });
    TIERS.forEach(([k])=>{
      const inp=card.querySelector("#ccG-"+k); if(!inp) return;
      const sync=()=>{
        d.tiers[k]=inp.value===""?"":num(inp.value);
        card.querySelectorAll("[data-d]").forEach(b=>{
          if(d.week[b.dataset.d]===k){ const g=num(d.tiers[k]); b.querySelector("small").textContent=g?fmt(g)+" جم":"—"; }
        });
        paintSum();
      };
      inp.oninput=sync; inp.onchange=sync;
    });
    const tg=card.querySelector("#ccToggle");
    if(tg) tg.onclick=()=>{ d.on=!d.on; tg.classList.toggle("cc-off",!d.on); tg.textContent=d.on?"إقفال":"تشغيل"; };
    const sv=card.querySelector("#ccSave");
    if(sv) sv.onclick=async()=>{
      const band=bandFor(p);
      const week={}, tiers={};
      ORDER.forEach(k=>{ week[String(k)]=d.week[String(k)]||"low"; });
      TIERS.forEach(([k])=>{ const g=num(d.tiers[k]); if(g>0) tiers[k]={g:g}; });
      if(!Object.keys(tiers).length) return toast("اكتب جرامات الكارب الأول");
      const payload={on:!!d.on, week:week, tiers:tiers,
        band:band?{lo:band.lo,hi:band.hi,w:band.w,label:band.label,src:band.src}:null,
        at:new Date().toISOString()};
      sv.disabled=true;
      const r=await sb.from("profiles").update({carb_cycle:payload}).eq("id",p.id);
      sv.disabled=false;
      if(r.error) return toast(r.error.message);
      p.carb_cycle=payload;
      toast("✓ اتحفظ الأسبوع"+(payload.on?"":" · الكارب سايكلنج مقفول"));
      if(typeof refreshClient==="function"){ try{ await refreshClient(); }catch(e){} }
      if(typeof setupDiet==="function"&&el) setupDiet(el);
    };
  }

  function hookCoach(){
    if(typeof setupDiet!=="function") return false;
    if(window.__mfCcHooked) return true;
    window.__mfCcHooked=1;
    const _sd=setupDiet;
    setupDiet=function(el){ const r=_sd.apply(this,arguments); try{ mount(el); }catch(e){ console.error(e); } return r; };
    setTimeout(()=>{ try{ const host=document.querySelector("#mpCard"); if(host) mount(host.parentElement); }catch(e){} },1200);
    return true;
  }
  if(!hookCoach()){ let k2=0; const iv=setInterval(()=>{ if(hookCoach()||++k2>120) clearInterval(iv); },500); }

  /* ======================================================================
     CLIENT — today's target only
     ====================================================================== */
  function decorate(root){
    if(!root||!root.isConnected) return;
    const p=(typeof S!=="undefined")?S.client:null;
    const info=window.mfCycleInfo(p);
    const host=root.querySelector("#fTot");
    if(!host) return;
    const old=host.querySelector(".cc-today"); if(old) old.remove();
    if(!info||!(info.g>0)) return;
    /* one calorie number for the day: the plan's protein and fat plus the tier's carbs.
       The plan's own target is named beside it, so the two numbers never compete unlabelled. */
    const t=(typeof targets==="function")?targets(p,(typeof shownDayType==="function")?shownDayType(p):"train"):null;
    const dayKcal=t?kcalOf(t.P,info.g,t.F):null;
    const planKc=(t&&t.kcal)?Math.round(+t.kcal):null;
    const bits=[`هدف النهاردة <b class="num">${fmt(dayKcal||info.g)}</b> ${dayKcal?"kcal":"جم كارب"}`];
    if(dayKcal) bits.push(`كارب ${fmt(info.g)} جم`);
    const line=document.createElement("div");
    line.className="cc-today";
    line.innerHTML=`<span class="cc-pill">كارب ${esc(info.label)}</span><span>${bits.join(" · ")}</span>`;
    const h=host.querySelector(".card-h");
    if(h&&h.nextSibling) h.insertAdjacentElement("afterend",line); else host.appendChild(line);
    /* The plan's own target goes on its own line, and only when it really differs.
       Squeezed into the same line it wrapped onto a second row that overlapped the
       macro bars under it, and two calorie numbers side by side read as a
       contradiction rather than a comparison. */
    const oldVs=host.querySelector(".cc-vs-plan"); if(oldVs) oldVs.remove();
    if(planKc&&dayKcal&&Math.abs(planKc-dayKcal)>=25){
      const vs=document.createElement("div");
      vs.className="cc-vs cc-vs-plan";
      vs.innerHTML=`هدف الخطة ${fmt(planKc)} kcal <span class="cc-off">· الفرق ${planKc>dayKcal?"+":"−"}${fmt(Math.abs(planKc-dayKcal))} kcal عن هدف النهاردة</span>`;
      line.insertAdjacentElement("afterend",vs);
    }
  }

  function hookViews(){
    if(typeof renderMeals!=="function") return false;
    if(window.__mfCcViews) return true;
    window.__mfCcViews=1;
    const _rm=renderMeals;
    renderMeals=async function(el){ const r=await _rm.apply(this,arguments); try{ if(!(arguments[1]&&arguments[1].mode==="plan")) decorate(el); }catch(e){} return r; };
    return true;
  }
  if(!hookViews()){ let k3=0; const iv=setInterval(()=>{ if(hookViews()||++k3>120) clearInterval(iv); },500); }
})();
