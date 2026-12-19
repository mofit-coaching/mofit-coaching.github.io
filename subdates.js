/* ======================================================================
   MOFIT — coach subscription dates (sStart / sEnd) + Arabic date picker
   (mfp- prefixes; field markup uses the existing .datejump look)

   Why this file exists
   --------------------
   The old "من / إلى" fields were a native <input type="date"> made fully
   transparent under the Arabic label, so nothing on screen said they could
   be tapped. On a phone a stray tap opened the system wheel and moved the
   date without the coach noticing, and the "الباقة / الإجمالي" line under
   the card was computed from the saved profile, not from the fields, so it
   kept saying 26 weeks while the field showed another date.

   Now:
   - Tapping a field opens a real in-app picker sheet (Arabic, RTL, same
     design system: card, soft borders, orange accent).
   - The end date follows the package: start + duration + gift weeks − 1 day
     (last day of the package). Calendar months are added without the old
     toISOString()/UTC shift that lost a day in Cairo.
   - Changing the start, the duration chips or the gift weeks recomputes the
     end. Picking the end date by hand overrides it until the next recompute.
   - The weeks line follows the fields, not the saved profile.
   ====================================================================== */
(function(){
const CSS=`
.mfp-wrap{position:fixed;inset:0;z-index:80}
.mfp-bg{position:absolute;inset:0;background:rgba(11,18,32,.42);backdrop-filter:blur(3px)}
.mfp-wrap .sheet-card{z-index:1}
.mfp-field .datejump-txt{cursor:pointer;transition:border-color .15s,box-shadow .15s}
.mfp-field .datejump-txt:focus-visible{outline:none;border-color:var(--acc);box-shadow:var(--ring)}
.mfp-field:active .datejump-txt{border-color:var(--acc-line)}
.mfp{padding:2px 2px 4px;color:var(--navy)}
.mfp-h{display:flex;align-items:center;gap:10px;margin:2px 0 10px}
.mfp-h b{flex:1;font-size:1.02rem}
.mfp-x{width:34px;height:34px;border-radius:12px;border:1.5px solid var(--soft);background:var(--card);color:inherit;font-size:.9rem;cursor:pointer;display:grid;place-items:center}
.mfp-x:focus,.mfp-x:focus-visible{outline:none;box-shadow:none;border-color:var(--acc-line)}
.mfp-d:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.mfp-nav{display:flex;align-items:center;gap:6px;margin-bottom:10px}
.mfp-nav b{flex:1;text-align:center;font-size:1rem;font-weight:800}
.mfp-ar{width:38px;height:38px;border-radius:12px;border:1.5px solid var(--soft);background:var(--card);color:inherit;cursor:pointer;display:grid;place-items:center;transition:transform .16s,background .16s}
.mfp-ar svg{width:18px;height:18px;stroke:currentColor;fill:none;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
.mfp-ar:active{transform:scale(.92)}
.mfp-dow{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin-bottom:4px}
.mfp-dow span{text-align:center;font-size:.66rem;font-weight:800;color:var(--slate);padding:3px 0}
.mfp-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}
.mfp-d{min-height:42px;border:1.5px solid transparent;border-radius:12px;background:var(--soft2);color:inherit;font:800 .9rem/1 "IBM Plex Sans Arabic",system-ui,sans-serif;cursor:pointer;display:grid;place-items:center;font-variant-numeric:tabular-nums;transition:transform .14s,background .14s}
.mfp-d:active{transform:scale(.92)}
.mfp-d.off{background:transparent;color:var(--slate);opacity:.5}
.mfp-d.dis{opacity:.28;cursor:default}
.mfp-d.now{border-color:var(--acc-line);background:var(--acc-soft);color:#C2410C}
.mfp-d.sel{background:var(--acc);border-color:var(--acc);color:#fff;box-shadow:0 8px 18px -8px rgba(249,115,22,.75)}
.mfp-f{display:flex;gap:8px;margin-top:12px}
.mfp-f .mfp-b{flex:1;min-height:44px;border-radius:14px;font:800 .9rem/1 "IBM Plex Sans Arabic",system-ui,sans-serif;cursor:pointer;display:grid;place-items:center;transition:transform .16s}
.mfp-f .mfp-b:active{transform:scale(.97)}
.mfp-today{border:1.5px solid var(--soft);background:var(--card);color:inherit}
.mfp-ok{border:1.5px solid var(--acc);background:var(--acc);color:#fff;box-shadow:0 8px 18px -10px rgba(249,115,22,.8)}
.mfp-note{margin:10px 0 0;font-size:.76rem;color:var(--slate);text-align:center;line-height:1.7}
@media (prefers-color-scheme: dark){
  .mfp{color:inherit}
  .mfp-x,.mfp-ar{background:rgba(255,255,255,.06);border-color:rgba(255,255,255,.14)}
  .mfp-d{background:rgba(255,255,255,.06)}
  .mfp-d.off{background:transparent}
  .mfp-d.now{background:rgba(249,115,22,.16);border-color:rgba(249,115,22,.5);color:#FFB35C}
}
@media (prefers-reduced-motion: reduce){.mfp-ar,.mfp-d{transition:none!important}}
`;
if(!document.getElementById("mfpCSS")){ const st=document.createElement("style"); st.id="mfpCSS"; st.textContent=CSS; document.head.appendChild(st); }

const p2=n=>String(n).padStart(2,"0");
/* local calendar date -> "YYYY-MM-DD" (never goes through UTC) */
function isoLocal(d){ return d.getFullYear()+"-"+p2(d.getMonth()+1)+"-"+p2(d.getDate()); }
/* add whole calendar months, clamping 31 Jan + 1 month to the last day of February */
function addMonthsClamped(iso,months){
  const [y,m,d]=iso.split("-").map(Number);
  const first=new Date(y,m-1+months,1);
  const lastDay=new Date(first.getFullYear(),first.getMonth()+1,0).getDate();
  return isoLocal(new Date(first.getFullYear(),first.getMonth(),Math.min(d,lastDay)));
}
function monthLabel(y,m){ try{ return new Date(y,m,1).toLocaleDateString("ar-EG",{month:"long",year:"numeric"}); }catch(e){ return y+"-"+p2(m+1); } }
const DOW=["سبت","أحد","اتنين","تلات","أربع","خميس","جمعة"];
/* arrows are SVG so RTL never mirrors them: previous points right, next points left */
const CHEVR='<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>';
const CHEVL='<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>';
const CHEV2R='<svg viewBox="0 0 24 24"><path d="M5 5l7 7-7 7M13 5l7 7-7 7"/></svg>';
const CHEV2L='<svg viewBox="0 0 24 24"><path d="M19 5l-7 7 7 7M11 5l-7 7 7 7"/></svg>';

/* ---------- the field itself (same look as djField, but a real button) ---------- */
window.mfDateField=function(id,value,aria,attrs){
  const v=(value||"").trim();
  const extra=attrs?(" "+attrs):"";            /* e.g. data-p="start_date" or data-k="log_date" */
  return `<span class="datejump mfp-field" data-mfp="${esc(id)}"><input type="hidden" id="${esc(id)}"${extra} value="${esc(v)}"><span class="datejump-txt" role="button" tabindex="0" aria-haspopup="dialog" aria-label="${esc(aria||"اختار التاريخ")}">📅 ${v?dAr(v):"اختار التاريخ"}</span></span>`;
};

/* ---------- the picker itself ----------
   It lives in its own overlay (not the shared #sheet) so it also opens on top of
   another open sheet, e.g. the new-client form or a saved-meal sheet. */
window.mfOpenDatePicker=function(opts){
  opts=opts||{};
  const cur=/^\d{4}-\d{2}-\d{2}$/.test(opts.value||"")?opts.value:today();
  const min=(typeof opts.min==="function"?opts.min():opts.min)||"";
  const max=(typeof opts.max==="function"?opts.max():opts.max)||"";
  let sel=cur, ym=cur.slice(0,7);
  const opener=document.activeElement;
  const wrap=document.createElement("div");
  wrap.className="mfp-wrap";
  wrap.setAttribute("role","dialog"); wrap.setAttribute("aria-modal","true"); wrap.setAttribute("aria-label",opts.title||"اختار التاريخ");
  wrap.innerHTML=`<div class="mfp-bg"></div><div class="sheet-card"><div class="mfp">
    <div class="mfp-h"><b>${esc(opts.title||"اختار التاريخ")}</b><button type="button" class="mfp-x" data-close aria-label="إغلاق النافذة">✕</button></div>
    <div class="mfp-nav">
      <button type="button" class="mfp-ar" data-nav="-12" aria-label="السنة اللي فاتت">${CHEV2R}</button>
      <button type="button" class="mfp-ar" data-nav="-1" aria-label="الشهر اللي فات">${CHEVR}</button>
      <b id="mfpT"></b>
      <button type="button" class="mfp-ar" data-nav="1" aria-label="الشهر الجاي">${CHEVL}</button>
      <button type="button" class="mfp-ar" data-nav="12" aria-label="السنة الجاية">${CHEV2L}</button>
    </div>
    <div class="mfp-dow">${DOW.map(d=>`<span>${d}</span>`).join("")}</div>
    <div class="mfp-grid" id="mfpG"></div>
    <div class="mfp-f"><button type="button" class="mfp-b mfp-today" id="mfpToday">النهاردة</button><button type="button" class="mfp-b mfp-ok" id="mfpDone">تم</button></div>
    ${opts.note?`<p class="mfp-note">${esc(opts.note)}</p>`:""}
  </div></div>`;
  const prevOverflow=document.body.style.overflow;
  document.body.style.overflow="hidden";
  document.body.appendChild(wrap);
  const body=wrap.querySelector(".mfp"), g=body.querySelector("#mfpG"), t=body.querySelector("#mfpT");
  const outOfRange=iso=>(min&&iso<min)||(max&&iso>max);
  const paint=()=>{
    const [y,m]=ym.split("-").map(Number);
    t.textContent=monthLabel(y,m-1);
    const first=new Date(y,m-1,1);
    const off=(first.getDay()+1)%7;                 /* Saturday first, like the coach calendar */
    const daysIn=new Date(y,m,0).getDate();
    const cells=Math.ceil((off+daysIn)/7)*7;
    const now=today(), out=[];
    for(let i=0;i<cells;i++){
      const dt=new Date(y,m-1,1-off+i), iso=isoLocal(dt);
      const dis=outOfRange(iso);
      const cls="mfp-d"+(iso.slice(0,7)!==ym?" off":"")+(iso===sel?" sel":"")+(iso===now?" now":"")+(dis?" dis":"");
      out.push(`<button type="button" class="${cls}" data-d="${iso}" aria-pressed="${iso===sel}"${dis?" disabled":""}>${dt.getDate()}</button>`);
    }
    g.innerHTML=out.join("");
    g.querySelectorAll("[data-d]").forEach(b=>b.onclick=()=>{ if(b.disabled) return; sel=b.dataset.d; ym=sel.slice(0,7); pick(); });
  };
  const onKey=e=>{ if(e.key==="Escape"){ e.stopPropagation(); e.preventDefault(); close(); } };
  const close=()=>{
    wrap.remove(); document.body.style.overflow=prevOverflow;
    document.removeEventListener("keydown",onKey,true);
    try{ opener&&opener.focus&&opener.focus({preventScroll:true}); }catch(e){}
  };
  const pick=()=>{ close(); try{ opts.onPick&&opts.onPick(sel); }catch(e){} };
  document.addEventListener("keydown",onKey,true);
  wrap.querySelector(".mfp-bg").onclick=close;
  body.querySelector("[data-close]").onclick=close;
  body.querySelector("#mfpDone").onclick=pick;
  body.querySelector("#mfpToday").onclick=()=>{ const t2=today(); if(outOfRange(t2)) return; sel=t2; ym=sel.slice(0,7); paint(); };
  body.querySelectorAll("[data-nav]").forEach(b=>b.onclick=()=>{
    const [y,m]=ym.split("-").map(Number);
    const d=new Date(y,m-1+(+b.dataset.nav),1);
    ym=isoLocal(d).slice(0,7); paint();
  });
  paint();
  const selBtn=g.querySelector(".mfp-d.sel"); if(selBtn) try{ selBtn.focus({preventScroll:true}); }catch(e){}
  return wrap;
};

/* ---------- one field, wired: tap opens the picker, label follows the value ---------- */
window.mfWireDateField=function(root,id,opts){
  opts=opts||{};
  const f=root&&root.querySelector('[data-mfp="'+id+'"]'); if(!f) return null;
  const input=f.querySelector("input");
  const paint=()=>{ const t=f.querySelector(".datejump-txt"); if(t) t.textContent="📅 "+(input.value?dAr(input.value):"اختار التاريخ"); };
  const open=()=>mfOpenDatePicker({
    value:input.value||(typeof opts.fallback==="function"?opts.fallback():opts.fallback)||today(),
    title:opts.title, note:opts.note, min:opts.min, max:opts.max,
    onPick:iso=>{ input.value=iso; paint(); try{ opts.onPick&&opts.onPick(iso); }catch(e){} }
  });
  f.addEventListener("click",e=>{ e.preventDefault(); open(); });
  f.addEventListener("keydown",e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); open(); } });
  paint();
  return {input,paint,open};
};

/* ---------- months implied by the picker chips or by the typed package name ---------- */
function monthsFromUI(root){
  const chip=root.querySelector("#spDurs .chip.on");
  if(chip&&+chip.dataset.smth) return +chip.dataset.smth;
  const plan=((root.querySelector("#sPlan")||{}).value||"");
  let total=0;
  const m=plan.match(/(\d+)\s*(?:شهر|شهور)/); if(m) total=+m[1];
  const g=plan.match(/\+\s*(\d+)\s*(?:شهر|شهور)\s*هدية/); if(g) total+=+g[1];
  return total;
}
function bonusOf(root){ const b=root.querySelector("#sBonus"); return Math.max(0,Math.floor(+(b?b.value:0)||0)); }

/* ---------- wiring for the coach subscription card ---------- */
window.mfWireSubDates=function(root){
  const start=root.querySelector("#sStart"), end=root.querySelector("#sEnd");
  if(!start||!end) return;
  const hint=root.querySelector("#sWeeks");
  const paint=()=>{
    root.querySelectorAll(".mfp-field").forEach(f=>{
      const i=f.querySelector("input"), t=f.querySelector(".datejump-txt");
      if(i&&t) t.textContent="📅 "+(i.value?dAr(i.value):"اختار التاريخ");
    });
    if(hint){
      const b=bonusOf(root);
      const base=planBaseWeeks({sub_start:start.value,sub_end:end.value,bonus_weeks:b});
      hint.textContent=base===null
        ? "الأسابيع الظاهرة للعميل: مفتوحة (حدد التواريخ)"
        : (root.querySelector("#sBonus")
            ? `الباقة: ${base} أسبوع · الإجمالي للعميل: ${Math.min(base+b,260)} أسبوع`
            : `الأسابيع الظاهرة للعميل: ${base} أسبوع`);
    }
  };
  const recalc=()=>{
    if(!start.value) return false;
    const months=monthsFromUI(root), b=bonusOf(root);
    if(!months&&!b) return false;
    let iso=months?addMonthsClamped(start.value,months):start.value;
    iso=addDays(iso,b*7-1);                      /* last day of the package + gift weeks */
    end.value=iso;
    paint();
    return true;
  };
  mfWireDateField(root,"sStart",{title:"تاريخ بداية الاشتراك",onPick:()=>recalc()});
  mfWireDateField(root,"sEnd",{title:"تاريخ نهاية الاشتراك",note:"لو غيّرت البداية أو المدة، النهاية بتتحسب من جديد.",onPick:()=>paint()});
  const bonus=root.querySelector("#sBonus");
  if(bonus){ bonus.addEventListener("input",recalc); bonus.addEventListener("change",recalc); }
  window.__mfSubDates={root,start,end,recalc,paint};
  paint();
};

/* called from the package chips in sublock.js after they set the plan name */
window.mfSubRecalcEnd=function(){ try{ return !!(window.__mfSubDates&&window.__mfSubDates.recalc()); }catch(e){ return false; } };
})();
