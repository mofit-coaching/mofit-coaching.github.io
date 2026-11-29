/* ======================================================================
   Mofit — body scan intro for new clients (first step of "حساب جديد")
   The client taps the muscles that bother them on a front/back figure.
   The picks become the goal that rides with the sign-up request: they go
   into the WhatsApp message, into the coach's "طلبات جديدة" card, and onto
   the profile (bodyscan.sql adds signup_focus / signup_goal).
   Nothing here is required — "تخطي" goes straight to the form.
   Needs anatomy.js (window.anatomyScan) loaded first.
   ====================================================================== */
(function(){
  const q=s=>document.querySelector(s);
  const escB=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

  /* id = what the client picks, n = label, g = short goal phrase,
     keys = the muscle labels anatomy.js draws for that pick, side = where it shows */
  const GROUPS=[
    {id:"أكتاف",       n:"أكتاف",        g:"أكتاف أقوى",     keys:["أكتاف"],                 side:"front"},
    {id:"صدر",         n:"صدر",          g:"صدر أقوى",       keys:["صدر"],                   side:"front"},
    {id:"باي",         n:"باي",          g:"باي أقوى",       keys:["باي"],                   side:"front"},
    {id:"بطن",         n:"بطن",          g:"بطن مشدود",      keys:["بطن"],                   side:"front"},
    {id:"فخذ أمامي",   n:"فخذ أمامي",    g:"فخذ أقوى",       keys:["أمامية"],                side:"front"},
    {id:"ضهر",         n:"ضهر",          g:"ضهر من غير وجع", keys:["ضهر"],                   side:"back"},
    {id:"تراي",        n:"تراي",         g:"تراي أقوى",      keys:["تراي"],                  side:"back"},
    {id:"أرداف وخلفية",n:"أرداف وخلفية", g:"أرداف وخلفية",   keys:["خلفية/أرداف"],           side:"back"},
    {id:"سمانة",       n:"سمانة",        g:"سمانة",          keys:["سمانة"],                 side:"back"}
  ];
  const BY={}; GROUPS.forEach(g=>BY[g.id]=g);
  const GID={}; GROUPS.forEach(g=>g.keys.forEach(k=>GID[k]=g.id));
  const ST={sel:new Set(),side:"front"};

  function markup(){
    return `<section class="bs" id="bsScan" aria-label="مسح سريع للجسم">
      <div class="bs-top">
        <span class="bs-kicker">مسح سريع · ٣٠ ثانية</span>
        <div class="bs-side" role="group" aria-label="أمام الجسم ولا خلفه">
          <button type="button" class="bs-side-b on" data-side="front">من قدام</button>
          <button type="button" class="bs-side-b" data-side="back">من ورا</button>
        </div>
      </div>
      <h2 class="bs-title">دوس على اللي بيوجعك</h2>
      <p class="bs-sub">اختار العضلات اللي بتوجعك أو نفسك تشتغل عليها — وبرنامجك هيتظبط على أساسها.</p>
      <div class="bs-stage">
        <div class="bs-body">
          <div class="bs-fig" id="bsFig"></div>
          <div class="bs-list" id="bsChips">${GROUPS.map(a=>`<button type="button" class="bs-pick" data-k="${escB(a.id)}" aria-pressed="false"><i></i>${escB(a.n)}</button>`).join("")}</div>
        </div>
      </div>
      <p class="bs-goal" id="bsGoal" aria-live="polite"></p>
      <div class="bs-actions">
        <button type="button" class="btn primary grow" id="bsNext">التالي ←</button>
        <button type="button" class="btn ghost" id="bsSkip">تخطي</button>
      </div>
    </section>`;
  }

  function paint(){
    const fig=q("#bsFig");
    if(fig){
      if(!fig.dataset.side){ fig.dataset.side=ST.side; }
      if(fig.dataset.side!==ST.side){ fig.dataset.side=ST.side; fig.innerHTML=window.anatomyScan(ST.sel,{side:ST.side}); }
      fig.querySelectorAll("[data-m]").forEach(g=>g.classList.toggle("bs-on",ST.sel.has(GID[g.dataset.m]||g.dataset.m)));
    }
    document.querySelectorAll("#bsChips .bs-pick").forEach(b=>{ const on=ST.sel.has(b.dataset.k); b.classList.toggle("on",on); b.setAttribute("aria-pressed",on); });
    document.querySelectorAll(".bs-side-b").forEach(b=>{
      b.classList.toggle("on",b.dataset.side===ST.side);
      const other=[...ST.sel].some(k=>((BY[k]||{}).side||"front")!==b.dataset.side);
      b.classList.toggle("has-picks",other);
    });
    const n=ST.sel.size, goal=q("#bsGoal");
    if(goal) goal.innerHTML=n
      ? `<span class="bs-goal-k">🎯 هدفك (${n})</span> ${[...ST.sel].map(k=>(BY[k]||{g:k}).g).join(" · ")}`
      : `لسه مختارتش حاجة — تقدر تتخطى وتكمل عادي.`;
  }

  function toggle(id){
    const g=BY[id]||BY[GID[id]];
    if(!g) return;
    if(ST.sel.has(g.id)) ST.sel.delete(g.id);
    else { ST.sel.add(g.id); if(g.side!==ST.side) ST.side=g.side; }
    try{ navigator.vibrate && navigator.vibrate(10); }catch(_){}
    paint();
  }

  function mount(root){
    const box=(root||document).querySelector("#bsScan"); if(!box) return;
    const fig=box.querySelector("#bsFig");
    if(fig && window.anatomyScan){ fig.dataset.side=ST.side; fig.innerHTML=window.anatomyScan(ST.sel,{side:ST.side}); }
    paint();
    box.addEventListener("click",e=>{
      const side=e.target.closest(".bs-side-b");
      if(side){ ST.side=side.dataset.side; paint(); return; }
      const chip=e.target.closest("#bsChips .bs-pick");
      if(chip){ toggle(chip.dataset.k); return; }
      const m=e.target.closest("[data-m]");
      if(m && box.contains(m)){ toggle(m.dataset.m); return; }
      if(e.target.closest("#bsNext")) return finish(true);
      if(e.target.closest("#bsSkip")) return finish(false);
    });
  }

  function finish(next){
    const scan=q("#bsScan"), form=q("#suForm"), goalBox=q("#suGoal");
    if(goalBox){
      if(ST.sel.size){
        goalBox.classList.remove("hidden");
        goalBox.innerHTML=`<span class="bs-myg-k">🎯 برنامجك هيركز على</span>
          <b>${[...ST.sel].map(k=>(BY[k]||{n:k}).n).join(" · ")}</b>
          <button type="button" class="bs-myg-e" data-bs-edit>تعديل</button>`;
      } else { goalBox.classList.add("hidden"); goalBox.innerHTML=""; }
    }
    if(scan) scan.classList.add("hidden");
    if(form) form.classList.remove("hidden");
    const card=document.querySelector(".login-card");
    if(card) card.scrollTo({top:0,behavior:"smooth"});
  }

  /* back to the scan from the "تعديل" link in the form */
  document.addEventListener("click",e=>{
    if(!e.target.closest("[data-bs-edit]")) return;
    const scan=q("#bsScan"), form=q("#suForm");
    if(form) form.classList.add("hidden");
    if(scan) scan.classList.remove("hidden");
    paint();
    const card=document.querySelector(".login-card"); if(card) card.scrollTo({top:0,behavior:"smooth"});
  });

  window.bodyScanHTML=markup;
  window.bsMount=mount;
  window.bsFocus=()=>[...ST.sel].map(k=>(BY[k]||{n:k}).n).join("، ");
  window.bsReset=()=>{ ST.sel.clear(); ST.side="front"; };
})();
