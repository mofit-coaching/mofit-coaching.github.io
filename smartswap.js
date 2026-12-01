/* ======================================================================
   MO FIT Smart Swap (Neon Night). Upgrades the existing "⇄ بديل" sheet.
   - Same data as before: the coach's alternatives list (altsFor), same
     choice storage (setAltChoice), same sets/reps/rest. The program itself
     is never edited: a swap is only today's choice on this device.
   - New: pick WHY you are swapping (shoulder pain, no barbell, busy gym,
     no equipment) and the list is filtered and ranked by simple name rules.
   - The rules are plain keyword rules on exercise names, not medical advice.
   ====================================================================== */
(function(){
  if(typeof openAlts!=="function"||typeof altsFor!=="function") return;
  const css=`
  .ss{border-radius:20px;padding:16px 14px 14px;margin:2px 0 4px;color:#fff;direction:rtl;
    background:radial-gradient(120% 60% at 50% 0,#1b1308 0,#0a0e18 55%,#05070d 100%);border:1px solid rgba(255,160,80,.28);
    box-shadow:0 18px 50px -20px rgba(255,100,20,.45)}
  .ss h3{margin:0;font:800 1.15rem/1.3 Changa,"IBM Plex Sans Arabic",sans-serif}
  .ss .sub{font-size:.76rem;color:#d5dcea;opacity:1;line-height:1.7;margin:4px 0 12px}
  .ss .why{display:flex;flex-wrap:wrap;gap:7px;margin:0 0 12px}
  .ss .why button{border:1px solid rgba(255,160,80,.35);background:transparent;color:#fff;border-radius:99px;padding:7px 12px;font:inherit;font-size:.78rem;cursor:pointer}
  .ss .why button.on{background:linear-gradient(135deg,#FF7A1A,#FFC46B);color:#1a0d02;font-weight:800;border-color:transparent}
  .ss .alt{background:linear-gradient(160deg,rgba(255,255,255,.09),rgba(255,255,255,.025));border:1px solid rgba(255,160,80,.22);border-radius:16px;padding:11px 13px;margin:0 0 9px}
  .ss .alt.best{border-color:rgba(255,196,107,.7);box-shadow:0 0 24px -8px rgba(255,122,26,.7)}
  .ss .alt .r{display:flex;justify-content:space-between;align-items:center;gap:8px}
  .ss .alt b{font:800 .95rem/1.3 Changa,"IBM Plex Sans Arabic",sans-serif;direction:ltr;unicode-bidi:isolate;text-align:left}
  .ss .alt .tag{font-size:.66rem;padding:2px 8px;border-radius:99px;background:rgba(255,196,107,.18);color:#FFC46B;white-space:nowrap}
  .ss .alt p{margin:6px 0 8px;font-size:.76rem;line-height:1.7;opacity:.88}
  .ss .alt .a{display:flex;gap:8px}
  .ss .alt button{border-radius:12px;padding:8px 12px;font:inherit;font-size:.78rem;cursor:pointer;border:1px solid rgba(255,255,255,.3);background:transparent;color:#fff}
  .ss .alt button.go{flex:1;border:0;font-weight:800;color:#1a0d02;background:linear-gradient(135deg,#FF7A1A,#FFC46B);box-shadow:0 8px 22px -10px rgba(255,100,20,.8)}
  .ss .note{font-size:.7rem;opacity:.7;line-height:1.7;margin-top:6px;text-align:center}
  .ss .cur{border:1px solid rgba(255,196,107,.5);border-radius:14px;padding:10px 12px;margin:0 0 10px;font-size:.8rem;display:flex;justify-content:space-between;align-items:center;gap:8px}
  .ss .cur button{border-radius:10px;padding:6px 10px;font:inherit;font-size:.75rem;border:1px solid rgba(255,255,255,.3);background:transparent;color:#fff;cursor:pointer}
  .ss .miss{font-size:.76rem;padding:9px 11px;border-radius:12px;background:rgba(255,122,26,.14);border:1px solid rgba(255,160,80,.4);margin:0 0 10px;line-height:1.7}`;
  const st=document.createElement("style"); st.id="ssCss"; st.textContent=css; document.head.appendChild(st);

  const U=n=>String(n||"").toUpperCase();
  /* simple keyword rules on the exercise name */
  const barbell=n=>/\b(BB|BARBELL|BACK SQUAT|DEADLIFT)\b/.test(U(n))&&!/\bDB\b/.test(U(n))&&!/SMITH|MACHINE/.test(U(n));
  const machineOrCable=n=>/MACHINE|CABLE|SMITH|PULLDOWN|LEG PRESS|PEC DECK/.test(U(n));
  const noGear=n=>/PUSH-UP|BODYWEIGHT|GOBLET|SISSY|NORDIC|PULL-UP|DIPS|BRIDGE|BULGARIAN/.test(U(n));
  const shoulderHard=n=>/OVERHEAD|DIPS|STANDING BB|FLAT BB BENCH|BEHIND|UPRIGHT|INCLINE BB/.test(U(n))&&!/TRICEPS EXTENSION/.test(U(n));
  const shoulderKind=n=>/NEUTRAL|MACHINE|CABLE|SMITH|LANDMINE|CHEST-SUPPORTED|PUSH-UP|FACE PULL/.test(U(n));
  const R={
    all:{l:"الكل",ok:()=>true,why:()=>"من اللي الكوتش سمح بيه لنفس التمرين."},
    shoulder:{l:"كتفي بيوجعني",ok:a=>!shoulderHard(a),sc:a=>shoulderKind(a)?2:1,why:a=>shoulderKind(a)?"مسار أو قبضة بتخفف الضغط على الكتف، لسه نفس العضلة.":"مش من أكتر التمارين ضغطاً على الكتف."},
    nobar:{l:"مفيش بار",ok:a=>!barbell(a),sc:a=>/DB|DUMBBELL/.test(U(a))?2:1,why:a=>/DB|DUMBBELL/.test(U(a))?"بدامبل بدل البار.":"من غير بار حر."},
    busy:{l:"الجهاز مشغول",ok:()=>true,sc:a=>machineOrCable(a)?1:2,why:a=>machineOrCable(a)?"جهاز تاني، لو الجيم زحمة تبدل بينهم.":"بوزن حر، مش محتاج تستنى جهاز."},
    home:{l:"من غير معدات",ok:a=>noGear(a),sc:()=>1,why:()=>"بوزن الجسم أو بأقل معدات."}
  };
  const origOpen=openAlts;
  openAlts=function(ex,onChange){
    const list=altsFor(ex.name)||[];
    if(!list.length) return origOpen.apply(this,arguments);
    let key="all"; const cur=altChoice(ex.id);
    const body=openSheet(`<div class="ss"><div style="display:flex;justify-content:space-between;align-items:center"><h3>⇄ بدّل التمرين</h3><button class="btn sm ghost" data-close style="color:#fff">✕</button></div>
      <div class="sub" style="direction:ltr;text-align:right">${esc(ex.name)}</div><div class="sub">اختار ليه عايز تبدّل. نفس العضلة ونفس العدات والراحة، من اللي الكوتش حدده.</div>
      <div class="why" data-why>${Object.entries(R).map(([k,v])=>`<button data-k="${k}" class="${k===key?"on":""}">${v.l}</button>`).join("")}</div>
      ${cur?`<div class="cur"><span>بتلعب دلوقتي: <b style="direction:ltr;unicode-bidi:isolate">${esc(cur)}</b></span><button data-reset>رجوع للأساسي</button></div>`:""}
      <div data-list></div><div class="note">البديل بيتسجل في يومك بس. برنامجك الأصلي ما بيتغيّرش. الترتيب بيعتمد على اسم التمرين، مش نصيحة طبية. لو في ألم، استخدم "حاسس بألم" وبلّغ الكوتش.</div></div>`);
    const draw=()=>{
      const r=R[key]; let arr=list.filter(r.ok), miss="";
      if(!arr.length){ arr=list.slice(); miss=`<div class="miss">مفيش بديل في قائمة الكوتش بيناسب "${r.l}". دي كل البدائل المتاحة، اختار اللي يريحك أو كلّم الكوتش.</div>`; }
      if(r.sc) arr=arr.map(a=>[a,r.sc(a)]).sort((x,y)=>y[1]-x[1]).map(x=>x[0]);
      body.querySelector("[data-list]").innerHTML=miss+arr.map((a,i)=>`<div class="alt ${i===0&&key!=="all"&&!miss?"best":""}"><div class="r"><b>${esc(a)}</b>${i===0&&key!=="all"&&!miss?`<span class="tag">الأنسب</span>`:""}</div><p>${esc(miss?R.all.why(a):r.why(a))}</p>
        <div class="a">${videoFor({name:a})?`<button data-play="${esc(a)}">▶ شاهد</button>`:""}<button class="go" data-pick="${esc(a)}">اختار البديل</button></div></div>`).join("");
      body.querySelectorAll("[data-pick]").forEach(b=>b.onclick=()=>{ setAltChoice(ex.id,b.dataset.pick); closeSheet(); toast("⇄ "+b.dataset.pick); onChange&&onChange(); });
      body.querySelectorAll("[data-play]").forEach(b=>b.onclick=()=>openVideo({name:b.dataset.play}));
    };
    body.querySelector("[data-close]").onclick=closeSheet;
    body.querySelectorAll("[data-why] button").forEach(b=>b.onclick=()=>{ key=b.dataset.k; body.querySelectorAll("[data-why] button").forEach(x=>x.classList.toggle("on",x===b)); draw(); });
    const rs=body.querySelector("[data-reset]"); if(rs) rs.onclick=()=>{ setAltChoice(ex.id,null); closeSheet(); onChange&&onChange(); };
    draw();
  };
})();
