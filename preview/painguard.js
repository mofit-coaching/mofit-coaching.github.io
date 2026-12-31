/* ======================================================================
   MOFIT PAIN GUARD (pg-*) - Neon Night upgrade of the pain check sheet.
   Wraps the app's openPain (pro.js): same questions, same client_events
   payload (kind "pain", data {exercise, area, type, level, serious}) so
   the coach side (painCard, eventAlerts) keeps working unchanged. Adds:
   red-flag checklist (swelling, numbness/tingling, rest or night pain,
   sudden injury) which also marks the report serious, a 1-10 Neon
   severity row instead of a dropdown, and the required wording: this is
   not a diagnosis - persistent pain, swelling or numbness means a doctor.
   pro.js and views.js are NOT edited: this file loads after pro.js and
   replaces the global openPain; the caller (views.js) picks it up.
   ====================================================================== */
(function(){
if(window.__mofitPainGuard) return; window.__mofitPainGuard=1;

const st=document.createElement("style"); st.setAttribute("data-pg","1"); st.textContent=`
.pg-eye{display:inline-block;direction:ltr;font:800 9.5px/1 Outfit,system-ui,sans-serif;letter-spacing:.22em;color:rgba(255,178,102,.75);margin-bottom:4px}
.pg-title{font:700 16px/1.35 Outfit,system-ui,sans-serif;color:#F4F7FE;margin-bottom:2px}
.pg-sub{font-size:11.5px;color:#9AA7C2;margin-bottom:12px;line-height:1.7}
.pg-lbl{font:700 12px/1 Outfit,system-ui,sans-serif;color:#C7D0E4;margin:14px 0 8px}
.pg-chips{display:flex;flex-wrap:wrap;gap:7px}
.pg-chip{border:1px solid rgba(148,163,196,.22);background:rgba(148,163,196,.07);border-radius:999px;padding:8px 13px;font:600 12px/1 Outfit,system-ui,sans-serif;color:#AEB9D4;cursor:pointer;transition:background .15s,border-color .15s,color .15s,box-shadow .15s}
.pg-chip:active{transform:scale(.96)}
.pg-chip.on{background:linear-gradient(135deg,#FF6B1A,#FFB347);border-color:#FF8A2A;color:#160C04;font-weight:800;box-shadow:0 6px 18px -6px rgba(255,140,40,.55)}
.pg-sev{display:grid;grid-template-columns:repeat(10,1fr);gap:5px}
.pg-sev button{aspect-ratio:1;border-radius:10px;border:1px solid rgba(148,163,196,.22);background:rgba(148,163,196,.07);color:#AEB9D4;font:700 12.5px/1 Outfit,system-ui,sans-serif;cursor:pointer;transition:background .15s,color .15s,border-color .15s}
.pg-sev button.on{background:linear-gradient(135deg,#FF6B1A,#FFB347);border-color:#FF8A2A;color:#160C04;box-shadow:0 4px 14px -4px rgba(255,140,40,.55)}
.pg-sev-hint{display:flex;justify-content:space-between;font-size:10px;color:#66738F;margin-top:5px}
.pg-flag{display:flex;align-items:center;gap:9px;background:rgba(148,163,196,.06);border:1px solid rgba(148,163,196,.16);border-radius:12px;padding:9px 11px;font-size:12px;color:#C7D0E4;cursor:pointer;margin-bottom:7px}
.pg-flag.on{border-color:rgba(248,113,113,.55);background:rgba(127,29,29,.25);color:#FCA5A5}
.pg-flag .bx{flex:none;width:18px;height:18px;border-radius:6px;border:1.5px solid rgba(148,163,196,.4);display:grid;place-items:center;font-size:11px;color:transparent}
.pg-flag.on .bx{background:#DC2626;border-color:#F87171;color:#fff}
.pg-btn{display:block;width:100%;margin-top:14px;border:none;border-radius:14px;padding:13px;font:800 14px/1 Outfit,system-ui,sans-serif;cursor:pointer;background:linear-gradient(135deg,#FF6B1A,#FFB347);color:#160C04;box-shadow:0 10px 26px -8px rgba(255,140,40,.6)}
.pg-btn.navy{background:rgba(148,163,196,.12);border:1px solid rgba(148,163,196,.25);color:#DCE3F2;box-shadow:none}
.pg-warn{margin-top:12px;background:rgba(127,29,29,.3);border:1px solid rgba(248,113,113,.5);border-inline-start:4px solid #EF4444;border-radius:14px;padding:12px 13px;display:grid;gap:7px}
.pg-warn b{color:#FCA5A5;font-size:13.5px}
.pg-warn div{color:#E7C9C9;font-size:12.5px;line-height:1.8}
.pg-ok{margin-top:12px;background:rgba(6,78,59,.3);border:1px solid rgba(52,211,153,.4);border-inline-start:4px solid #10B981;border-radius:14px;padding:12px 13px;color:#B7E4D2;font-size:12.5px;line-height:1.8}
.pg-note{margin-top:12px;font-size:10.5px;line-height:1.75;color:#66738F}
`;
if(!document.querySelector("style[data-pg]")) document.head.appendChild(st);

const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const FLAGS=[
 ["swelling","فيه تورم أو احمرار"],
 ["numb","تنميل أو خدر أو وخز بينزل للرجل/الدراع"],
 ["rest","الألم موجود وقت الراحة أو بيوقظك بالليل"],
 ["trauma","بدأ فجأة بعد حركة غلط أو إصابة"]
];

window.openPain=function(ex,onAlt){
  const AREAS=(typeof PAIN_AREAS!=="undefined"&&PAIN_AREAS)||["كتف","كوع","رسغ","رقبة","أسفل الضهر","ركبة","حوض / فخد","كاحل","تاني"];
  const body=openSheet(`
    <span class="pg-eye">PAIN GUARD</span>
    <div class="pg-title">🛡️ حاسس بألم في ${esc(ex.name)}؟</div>
    <div class="pg-sub">دقيقة واحدة ونعرف نتصرّف صح. إجاباتك بتتبعت للكوتش.</div>
    <div class="pg-lbl">فين الألم؟</div>
    <div class="pg-chips" data-area>${AREAS.map((a,i)=>`<button class="pg-chip ${i===0?"on":""}" data-v="${esc(a)}">${esc(a)}</button>`).join("")}</div>
    <div class="pg-lbl">نوعه؟</div>
    <div class="pg-chips" data-type>
      <button class="pg-chip on" data-v="muscle">حرقان / تعب في العضلة</button>
      <button class="pg-chip" data-v="joint">ألم حاد / في المفصل / وخز</button>
    </div>
    <div class="pg-lbl">الشدة؟</div>
    <div class="pg-sev" data-sev>${[...Array(10)].map((_,i)=>`<button data-v="${i+1}" class="${i===2?"on":""}">${i+1}</button>`).join("")}</div>
    <div class="pg-sev-hint"><span>1 خفيف</span><span>10 مش قادر</span></div>
    <div class="pg-lbl">علامات خطر - اختار اللي ينطبق لو فيه:</div>
    <div data-flags>${FLAGS.map(f=>`<div class="pg-flag" data-v="${f[0]}"><span class="bx">✓</span>${esc(f[1])}</div>`).join("")}</div>
    <div id="pgOut"></div>
    <button class="pg-btn" id="pgSave">قيّم وبلّغ الكوتش</button>
    <p class="pg-note">التقييم ده إرشاد عام ومش تشخيص طبي. أي ألم مستمر أو تورم أو تنميل لازم دكتور.</p>`);

  const one=sel=>body.querySelectorAll(sel+" [data-v]").forEach(b=>b.onclick=()=>{
    body.querySelectorAll(sel+" [data-v]").forEach(x=>x.classList.toggle("on",x===b));
    try{ navigator.vibrate&&navigator.vibrate(8); }catch(e){}
  });
  one("[data-area]"); one("[data-type]"); one("[data-sev]");
  body.querySelectorAll(".pg-flag").forEach(f=>f.onclick=()=>{ f.classList.toggle("on"); try{ navigator.vibrate&&navigator.vibrate(8); }catch(e){} });

  body.querySelector("#pgSave").onclick=async()=>{
    const area=body.querySelector("[data-area] .on")?.dataset.v||"";
    const type=body.querySelector("[data-type] .on")?.dataset.v||"muscle";
    const level=+(body.querySelector("[data-sev] .on")?.dataset.v||3);
    const flags=[...body.querySelectorAll(".pg-flag.on")].map(f=>f.dataset.v);
    const serious=type==="joint"||level>=5||flags.length>0;
    const out=body.querySelector("#pgOut");
    out.innerHTML=serious
      ?`<div class="pg-warn"><b>⛔ وقّف التمرين ده النهارده.</b>
        <div>جرّب بديل مايوجعش. ${flags.length?"العلامة اللي اخترتها محتاجة انتباه - ":""}لو الألم استمر أكتر من 48 ساعة، أو فيه تورم أو تنميل، لازم دكتور. ده مش تشخيص طبي. الكوتش اتبلّغ.</div></div>
        <button class="pg-btn navy" id="pgAlt">⇄ اختار بديل دلوقتي</button>`
      :`<div class="pg-ok">💪 غالباً ده تعب عضلي طبيعي (حرقان المجهود / DOMS) - كمّل بنفس التكنيك وراقبه. لو اتحوّل لألم حاد أو ظهر فيه تورم أو تنميل، وقّف فوراً. ده مش تشخيص طبي.</div>`;
    body.querySelector("#pgSave").remove();
    const alt=body.querySelector("#pgAlt");
    if(alt) alt.onclick=()=>{ closeSheet(); onAlt&&onAlt(); };
    try{
      await dbWrite({op:"upsert",table:"client_events",row:{client_id:S.client.id,kind:"pain",event_date:today(),ref:ex.id+"-"+Date.now(),data:{exercise:ex.name,area,type,level,flags,serious}},onConflict:"client_id,kind,event_date,ref"});
    }catch(e){}
  };
};
})();
