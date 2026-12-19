/* ======================================================================
   MOFIT Meals X — saved meals + copy any day.
   Additive on top of views.js renderMeals. No schema change: saved meals
   live in localStorage per client on this device, copy-day reads the
   client's own meal_items rows and re-inserts them.
   ====================================================================== */
(function(){
  if(window.__mofitMealsX) return; window.__mofitMealsX=1;

  const CID=()=> (S.client&&S.client.id)||(S.me&&S.me.id)||null;
  const KEY=()=>"mofitSavedMeals:"+CID();
  const load=()=>{ try{ const v=JSON.parse(localStorage.getItem(KEY())||"[]"); return Array.isArray(v)?v:[]; }catch(_){ return []; } };
  const store=l=>{ try{ localStorage.setItem(KEY(),JSON.stringify(l.slice(0,40))); }catch(_){} };
  const FIELDS=["food_id","food_name","unit","qty","kcal","protein","carbs","fat","sat_fat_g","sugar_g","day_type"];
  const slim=r=>{ const o={}; FIELDS.forEach(k=>{ if(r[k]!=null) o[k]=r[k]; }); return o; };
  const kcalOf=items=>items.reduce((a,x)=>a+(+x.kcal||0),0);
  const uid=()=> (crypto&&crypto.randomUUID)?crypto.randomUUID():("sm-"+Date.now()+"-"+Math.random().toString(36).slice(2));

  async function dayRows(cid,date,mealNo){
    let q=sb.from("meal_items").select("*").eq("client_id",cid).eq("log_date",date);
    if(mealNo) q=q.eq("meal_no",mealNo);
    const { data, error }=await q.order("created_at");
    if(error) throw error;
    return data||[];
  }
  async function insertRows(rows){
    let done=0;
    for(const it of rows){
      const rec=Object.assign({id:uid(),client_id:CID()},it);
      const { error }=await dbWrite({op:"insert",table:"meal_items",row:rec});
      if(error) return {done,error};
      done++;
    }
    return {done};
  }
  const same=(a,b)=> String(a.food_id||"")===String(b.food_id||"") && (+a.qty||0)===(+b.qty||0) && (+a.meal_no||0)===(+b.meal_no||0) && (a.day_type||"train")===(b.day_type||"train");

  /* ---------- save the meal that is logged right now ---------- */
  function sheetSave(mealNo){
    const p=S.client||S.me, date=S.date||today();
    openSheet(`<div class="between"><b>⭐ احفظ الوجبة</b><button class="btn sm ghost" data-close>✕</button></div>
      <p class="hint" style="margin:6px 0 0">بتحفظ اللي متسجل في ${esc(mealName(p,mealNo))} يوم ${niceDate(date)}، وتقدر تسجله تاني في أي يوم بضغطة.</p>
      <label class="f">اسم الوجبة</label><input id="smName" maxlength="40" value="${esc(mealName(p,mealNo))}">
      <div id="smPrev" class="card" style="background:var(--acc-soft);box-shadow:none;margin:10px 0"></div>
      <button class="btn primary block" id="smGo">احفظ</button>`);
    $("#sheetBody").querySelector("[data-close]").onclick=closeSheet;
    let items=[];
    const paint=()=>{ $("#smPrev").innerHTML=items.length
      ? `<div class="between"><b>${items.length} صنف</b><b class="num">${fmt(kcalOf(items))} kcal</b></div><div class="muted" style="margin-top:4px">${items.slice(0,6).map(x=>esc(x.food_name)).join(" · ")}${items.length>6?" …":""}</div>`
      : `<div class="muted">مفيش حاجة متسجلة في الوجبة دي النهاردة</div>`; };
    paint();
    dayRows(CID(),date,mealNo).then(rs=>{ items=rs.map(slim); paint(); }).catch(()=>{});
    $("#smGo").onclick=()=>{
      const nm=($("#smName").value||"").trim()||mealName(p,mealNo);
      if(!items.length) return toast("مفيش أصناف متسجلة في الوجبة دي");
      const list=load().filter(x=>x.name!==nm);
      list.unshift({id:uid(),name:nm,items,at:Date.now(),date});
      store(list); closeSheet(); toast("⭐ اتحفظت: "+nm); paintCard();
    };
  }

  /* ---------- log a saved meal ---------- */
  function sheetUse(m){
    const p=S.client||S.me, meals=Math.max(1,Math.min(+p.meals_per_day||3,8));
    const opts=Array.from({length:meals},(_,i)=>`<option value="${i+1}">${esc(mealName(p,i+1))}</option>`).join("");
    openSheet(`<div class="between"><b>${esc(m.name)}</b><button class="btn sm ghost" data-close>✕</button></div>
      <p class="hint" style="margin:6px 0 0">${m.items.length} صنف · ${fmt(kcalOf(m.items))} kcal${m.date?" · محفوظة من "+esc(niceDate(m.date)):""}</p>
      <label class="f">تسجلها في أنهي وجبة</label><select id="smSlot">${opts}</select>
      <label class="f">أنهي يوم</label>${typeof mfDateField==="function"?mfDateField("smDate",S.date||today(),"يوم تسجيل الوجبة"):`<input type="date" id="smDate" value="${S.date||today()}">`}
      <div class="row" style="gap:8px;margin-top:12px"><button class="btn primary grow" id="smLog">سجّل الوجبة</button><button class="btn ghost" id="smDel" title="امسحها">🗑</button></div>`);
    $("#sheetBody").querySelector("[data-close]").onclick=closeSheet;
    if(window.mfWireDateField) mfWireDateField($("#sheetBody"),"smDate",{title:"يوم تسجيل الوجبة"});
    $("#smDel").onclick=()=>{ store(load().filter(x=>x.id!==m.id)); closeSheet(); paintCard(); toast("اتمسحت"); };
    $("#smLog").onclick=async()=>{
      const b=$("#smLog"); b.disabled=true; b.textContent="⏳ بسجّل…";
      const mealNo=+$("#smSlot").value, date=$("#smDate").value||S.date||today();
      try{
        const have=await dayRows(CID(),date,mealNo);
        const todo=m.items.map(slim).map(x=>Object.assign({log_date:date,meal_no:mealNo},x)).filter(r=>!have.some(h=>same(h,r)));
        if(!todo.length){ toast("الوجبة دي متسجلة بالفعل في اليوم ده"); b.disabled=false; b.textContent="سجّل الوجبة"; return; }
        const r=await insertRows(todo);
        if(r.error) toast(r.error.message); else toast(`✓ اتسجل ${r.done} صنف`);
        closeSheet(); if(date===S.date) render();
      }catch(e){ toast(String(e.message||e)); b.disabled=false; b.textContent="سجّل الوجبة"; }
    };
  }

  /* ---------- copy a whole day from any date ---------- */
  function sheetCopyDay(){
    const yd=addDays(S.date||today(),-1);
    openSheet(`<div class="between"><b>📋 انسخ يوم</b><button class="btn sm ghost" data-close>✕</button></div>
      <p class="hint" style="margin:6px 0 0">هينسخ كل اللي متسجل في اليوم اللي تختاره، في نفس الوجبات، على ${niceDate(S.date||today())}.</p>
      <label class="f">انسخ من يوم</label>${typeof mfDateField==="function"?mfDateField("cdFrom",yd,"انسخ من يوم"):`<input type="date" id="cdFrom" value="${yd}">`}
      <div id="cdPrev" class="card" style="background:var(--acc-soft);box-shadow:none;margin:10px 0"><div class="muted">بجيب بيانات اليوم…</div></div>
      <button class="btn primary block" id="cdGo">انسخ اليوم كله</button>`);
    $("#sheetBody").querySelector("[data-close]").onclick=closeSheet;
    const src=$("#cdFrom"); let rows=[];
    const paint=()=>{ const k=kcalOf(rows);
      $("#cdPrev").innerHTML=rows.length?`<div class="between"><b>${rows.length} صنف في ${new Set(rows.map(r=>r.meal_no)).size} وجبة</b><b class="num">${fmt(k)} kcal</b></div>`
        :`<div class="muted">مفيش حاجة متسجلة في اليوم ده</div>`; };
    const fetchSrc=()=>dayRows(CID(),src.value).then(rs=>{ rows=rs; paint(); }).catch(()=>{ rows=[]; paint(); });
    if(window.mfWireDateField) mfWireDateField($("#sheetBody"),"cdFrom",{title:"انسخ من يوم",onPick:()=>fetchSrc()}); else src.onchange=fetchSrc;
    fetchSrc();
    $("#cdGo").onclick=async()=>{
      if(!rows.length) return toast("مفيش حاجة تتنسخ من اليوم ده");
      const b=$("#cdGo"); b.disabled=true; b.textContent="⏳ بنسخ…";
      try{
        const have=await dayRows(CID(),S.date);
        const todo=rows.map(r=>Object.assign(slim(r),{log_date:S.date,meal_no:r.meal_no})).filter(r=>!have.some(h=>same(h,r)));
        if(!todo.length){ toast("اليوم ده فيه نفس الأكل بالفعل ✓"); b.disabled=false; b.textContent="انسخ اليوم كله"; return; }
        const r=await insertRows(todo);
        if(r.error) toast(r.error.message); else toast(`✓ اتنسخ ${r.done} صنف`);
        closeSheet(); render();
      }catch(e){ toast(String(e.message||e)); b.disabled=false; b.textContent="انسخ اليوم كله"; }
    };
  }

  /* ---------- the saved-meals card ---------- */
  function paintCard(){
    const host=document.getElementById("smCard"); if(!host) return;
    const list=load();
    host.innerHTML=`<div class="card-h"><div class="ic acc">⭐</div><h2>وجبات محفوظة<small>دوس على وجبة تسجّلها في يوم</small></h2></div>
      ${list.length?`<div class="scroller" style="display:flex;gap:8px;overflow-x:auto;padding-bottom:2px">${list.map(m=>`<button class="btn sm" data-sm="${m.id}" style="white-space:nowrap">${esc(m.name)} · ${fmt(kcalOf(m.items))}</button>`).join("")}</div>`
        :`<p class="hint" style="margin:0">لسه مفيش وجبات محفوظة. سجّل وجبة، وبعدين دوس ⭐ جنبها فوق.</p>`}
      <p class="hint" style="margin:8px 0 0">محفوظة على الجهاز ده.</p>`;
    host.querySelectorAll("[data-sm]").forEach(b=>b.onclick=()=>{ const m=load().find(x=>x.id===b.dataset.sm); if(m) sheetUse(m); });
  }

  /* ---------- inject into the day view ---------- */
  function enhance(el){
    if(!el||!el.isConnected) return;
    const mealsWrap=el.querySelector("#meals"); if(!mealsWrap) return; /* plan mode or not the food view */
    const p=S.client||S.me;
    /* copy-any-day button next to the existing one */
    const cp=el.querySelector("#cpY");
    if(cp&&!el.querySelector("#cpAny")){
      const b=document.createElement("button");
      b.className="btn sm block"; b.id="cpAny"; b.style.marginTop="6px"; b.textContent="📋 انسخ يوم تاني";
      b.onclick=sheetCopyDay;
      cp.insertAdjacentElement("afterend",b);
    }
    /* saved meals card above the meal boxes */
    if(!el.querySelector("#smCard")){
      const card=document.createElement("div");
      card.className="card"; card.id="smCard";
      mealsWrap.insertAdjacentElement("beforebegin",card);
      paintCard();
    }
    /* a save button in each meal header */
    const addSave=box=>{
      if(!box||box.querySelector("[data-sm-save]")) return;
      const head=box.querySelector(".meal-h"); if(!head) return;
      const b=document.createElement("button");
      b.className="btn sm"; b.dataset.smSave="1"; b.title="احفظ الوجبة"; b.textContent="⭐";
      b.onclick=()=>{ const idx=Array.prototype.indexOf.call(mealsWrap.querySelectorAll(".meal"),box); sheetSave(idx+1); };
      head.appendChild(b);
    };
    mealsWrap.querySelectorAll(".meal").forEach(box=>{
      addSave(box);
      if(!box.__smObs){
        box.__smObs=new MutationObserver(()=>addSave(box));
        box.__smObs.observe(box,{childList:true});
      }
    });
  }

  if(typeof renderMeals==="function"){
    const _rm=renderMeals;
    renderMeals=async function(el,opts){ const r=await _rm.apply(this,arguments); try{ if(!(opts&&opts.mode==="plan")) enhance(el); }catch(_){ } return r; };
  }
})();
