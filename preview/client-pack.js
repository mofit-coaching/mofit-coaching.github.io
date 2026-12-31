/* ======================================================================
   CLIENT NUTRITION TOOLS — N6 flight recorder, N7 reroute, N8 gates.
   Additive module beside nutrition-pack.js: one more button on the food
   card opens a sheet with three tabs. Egyptian Arabic, client-facing.
     N6 مسجّل الزلات   three taps after a slip, then it names the trigger
     N7 غيّر المسار    restaurant / wedding / travel: the least-damaging order
     N8 البوابات       progress unlocks by criteria, not by the calendar
   Everything reads the client's own rows. A missing value shows "—".
   Slip taps are kept on the device only; nothing is sent anywhere.
   ====================================================================== */
const CLIENTPACK=(function(){
  const AR=n=>String(Math.round(Number(n)||0));
  const pct=(a,b)=>b>0?Math.min(100,Math.round(100*a/b)):0;
  const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const LS="mofit_slips";
  const day=864e5;
  const todayStr=()=>(typeof today==="function")?today():new Date().toISOString().slice(0,10);

  function slips(){ try{return JSON.parse(localStorage.getItem(LS)||"[]");}catch(_){return [];} }
  function saveSlips(v){ try{localStorage.setItem(LS,JSON.stringify(v.slice(-120)));}catch(_){} }

  /* ---------- data ---------- */
  async function data(){
    const out={targets:{kcal:0,P:0,C:0,F:0},today:{kcal:0,P:0,C:0,F:0},days:{},mealsPerDay:3,weights:null};
    try{
      const p=(typeof S!=="undefined"&&(S.plan||S.program))||{};
      out.targets={kcal:+p.kcal||0,P:+p.protein||0,C:+p.carbs||0,F:+p.fat||0};
      out.mealsPerDay=+p.meals||3;
      if(typeof sb!=="undefined"&&typeof S!=="undefined"&&S.me&&S.me.id){
        const from=new Date(Date.now()-20*day).toISOString().slice(0,10);
        const r=await sb.from("meal_items").select("log_date,kcal,protein").eq("client_id",S.me.id).gte("log_date",from);
        (r&&r.data||[]).forEach(m=>{
          const d=m.log_date||""; if(!d) return;
          const x=out.days[d]||(out.days[d]={n:0,kcal:0,P:0});
          x.n++; x.kcal+=+m.kcal||0; x.P+=+m.protein||0;
        });
        const t=out.days[todayStr()]; if(t) out.today={kcal:t.kcal,P:t.P,C:0,F:0};
      }
    }catch(_){}
    return out;
  }

  /* ---------- N6 flight recorder ---------- */
  const TRIG=[["جوع","جوع"],["تعب","تعب"],["برّه البيت","برّه البيت"],["ملل","ملل"],["ضغط","ضغط"],["سهر","سهر"]];
  function recorder(el){
    const list=slips();
    const week=list.filter(s=>Date.now()-new Date(s.at).getTime()<=7*day);
    const counts={}; week.forEach(s=>(s.tags||[]).forEach(t=>counts[t]=(counts[t]||0)+1));
    const top=Object.entries(counts).sort((a,b)=>b[1]-a[1]);
    const topName=top.length?top[0][0]:null;
    el.innerHTML=`<div class="cp-wrap">
      <div class="cp-h"><h2>مسجّل الزلات</h2><small>٣ لمسات بعد أي زلة، وبعد أسبوعين بيقولك السبب الحقيقي</small></div>
      <div class="cp-card">
        <div class="cp-n">إيه اللي حصل؟</div>
        <div class="cp-chips">${TRIG.map(([k])=>`<button class="cp-chip" data-t="${esc(k)}">${esc(k)}</button>`).join("")}</div>
        <div class="cp-note">دوس على اللي حسّيت بيه وقتها. مفيش حكم، مفيش عدّاد ذنب.</div>
      </div>
      ${top.length?`<div class="cp-card" style="border-color:rgba(255,107,26,.45)">
        <div class="cp-n">السبب اللي بيتكرر</div>
        <div class="cp-big">${esc(topName)}</div>
        <div class="cp-note">${AR(top[0][1])} من ${AR(week.length)} زلات في آخر ٧ أيام.${top.length>1?` بعده: ${esc(top[1][0])} (${AR(top[1][1])}).`:""}</div>
        <div class="cp-tip">${tipFor(topName)}</div>
      </div>`:`<div class="cp-card"><div class="cp-n">لسه مفيش زلات مسجلة</div><div class="cp-note">أول ما تحس إن اليوم خرج عن الخطة، سجّلها هنا في ثانيتين.</div></div>`}
      <div class="cp-card">
        <div class="cp-n">آخر ٧ أيام (${AR(week.length)})</div>
        ${week.slice(-8).reverse().map(s=>`<div class="cp-row"><span>${new Date(s.at).toLocaleDateString("ar-EG",{weekday:"short",day:"numeric"})}</span><b>${esc((s.tags||[]).join(" · "))}</b></div>`).join("")||'<div class="cp-note">فاضي.</div>'}
      </div>
      <div class="cp-note">السجل ده على جهازك بس — مش بيتبعت للمدرب ولا بيتحفظ على السيرفر.</div>
    </div>`;
    el.querySelectorAll("[data-t]").forEach(b=>b.onclick=()=>{
      const v=slips(); v.push({at:new Date().toISOString(),tags:[b.dataset.t]}); saveSlips(v); recorder(el);
    });
  }
  function tipFor(t){
    return {
      "جوع":"الجوع مش إرادة ضعيفة — زوّد بروتين الفطار وسيب سناك جاهز في الشنطة.",
      "تعب":"التعب بيخلي الجسم يطلب سريع. لو نايم أقل من ٧ ساعات، النوم أهم من أي دايت.",
      "برّه البيت":"حدّد طلبك قبل ما تدخل — أول حاجة بتتقال هي اللي بتتاكل.",
      "ملل":"الملل بيتقري جوع. اشرب مية وامشي ٥ دقايق قبل ما تفتح التلاجة.",
      "ضغط":"الضغط بيطلب سكر. اكتب اللي مضايقك بدل ما تاكله.",
      "سهر":"السهر بيفتح الأكل. اقفل المطبخ بعد العشا بساعتين."
    }[t]||"سجّل تاني المرة الجاية، والنمط هيبان لوحده.";
  }

  /* ---------- N7 reroute ---------- */
  const ROUTES={
    "مطعم":[{n:"فراخ مشوية + رز",k:620,p:48,f:18,s:"أقل ضرر: بروتين مشوي ورز بدل مكرونة"},
             {n:"كشري (نص)",k:520,p:18,f:12,s:"نص طبق + سلطة، والصوص على الجنب"},
             {n:"مشويات مشكلة",k:780,p:60,f:40,s:"اطلب مشوي من غير عيش، وسيب الطحينة"},
             {n:"بيتزا (٢ قطعة)",k:560,p:22,f:24,s:"قطعتين + سلطة، مفيش مشروب سكري"}],
    "فرح":[{n:"فراخ + سلطات",k:520,p:42,f:16,s:"املا نص الطبق سلطة، وخد البروتين الأول"},
            {n:"لحمة + رز",k:700,p:45,f:28,s:"سيب الحلويات، وده اللي بيوفر ٤٠٠ سعرة"},
            {n:"مكرونة بالبشاميل",k:650,p:22,f:32,s:"نص الكمية، وباقي اليوم بروتين خفيف"}],
    "سفر":[{n:"تونة + عيش",k:380,p:32,f:10,s:"علبة تونة معاك أحسن من أي محطة"},
            {n:"شاورما فراخ",k:600,p:38,f:22,s:"من غير بطاطس ومن غير صوص زيادة"},
            {n:"فول + بيض",k:430,p:26,f:16,s:"فطار مصري كامل وأرخص حاجة في الطريق"}]
  };
  function reroute(el,d,opt){
    opt=opt||{};
    const where=opt.where||"مطعم";
    const list=ROUTES[where];
    const left=Math.max(0,(d.targets.kcal||0)-(d.today.kcal||0));
    const scored=list.map(x=>({...x,fit:left?Math.max(0,left-x.k):0}));
    scored.sort((a,b)=>a.k-b.k);
    const best=scored[0];
    el.innerHTML=`<div class="cp-wrap">
      <div class="cp-h"><h2>غيّر المسار</h2><small>إنت مش لازم تلغي اليوم — نظبطه على اللي قدامك</small></div>
      <div class="cp-chips">${Object.keys(ROUTES).map(k=>`<button class="cp-chip ${k===where?"on":""}" data-w="${esc(k)}">${esc(k)}</button>`).join("")}</div>
      <div class="cp-card" style="border-color:rgba(55,211,155,.45)">
        <div class="cp-n">أقل ضرر النهارده</div>
        <div class="cp-big">${esc(best.n)}</div>
        <div class="cp-note">${AR(best.k)} سعرة · ${AR(best.p)} بروتين — ${esc(best.s)}</div>
        <div class="cp-tip">${d.targets.kcal?`فاضل لك ${AR(left)} سعرة قبل الأكل ده، وبعده ${left-best.k>0?AR(left-best.k)+" سعرة":"مفيش فاضي"} — والعشا يبقى بروتين خفيف.`:"هدفك مش محدد، فالأرقام دي تقديرية."}</div>
      </div>
      <div class="cp-card">
        <div class="cp-n">باقي الاختيارات</div>
        ${scored.slice(1).map(x=>`<div class="cp-row"><span>${esc(x.n)}</span><b>${AR(x.k)} سعرة</b></div>`).join("")}
      </div>
      <div class="cp-note">الأرقام تقديرات للأطباق المصرية الشائعة، مش أرقام المطعم نفسه.</div>
    </div>`;
    el.querySelectorAll("[data-w]").forEach(b=>b.onclick=()=>reroute(el,d,{where:b.dataset.w}));
  }

  /* ---------- N8 gates ---------- */
  function gates(el,d){
    const days=Object.entries(d.days||{});
    const good=days.filter(([,v])=>v.n>=Math.max(1,Math.round(d.mealsPerDay*0.85))).length;
    const proteinDays=days.filter(([,v])=>d.targets.P? v.P>=d.targets.P*0.9 : false).length;
    const G=[
      {t:"٥ أيام تسجيل فوق ٨٥٪",need:5,got:good,unlock:"خطوة السعرات الأولى",why:"التسجيل أول شرط — من غيره أي تعديل بيبقى تخمين."},
      {t:"٧ أيام بروتين قريب من الهدف",need:7,got:proteinDays,unlock:"وجبة حرة في الأسبوع",why:"البروتين هو اللي بيحفظ العضلة وإنت بتنزل."},
      {t:"١٠ أيام وزن متسجل",need:10,got:null,unlock:"تعديل الخطة",why:"من غير وزن مش هنعرف إذا كانت الخطة شغالة."}
    ];
    el.innerHTML=`<div class="cp-wrap">
      <div class="cp-h"><h2>البوابات</h2><small>التقدم بيتفتح بالشروط، مش بالتقويم — عشان تعرف خطوتك الجاية دايمًا</small></div>
      ${G.map((g,i)=>{
        const p=g.got==null?null:pct(g.got,g.need);
        const open=p!=null&&p>=100;
        return `<div class="cp-card" style="border-color:${open?"rgba(55,211,155,.5)":"rgba(255,255,255,.09)"}">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <div class="cp-n">${esc(g.t)}</div>
            <div style="font-size:.72rem;font-weight:800;color:${open?"#37D39B":"rgba(255,255,255,.6)"}">${g.got==null?"—":AR(g.got)+"/"+AR(g.need)}</div>
          </div>
          <div class="cp-bar"><i style="width:${p||0}%;background:${open?"#37D39B":"#FF6B1A"}"></i></div>
          <div class="cp-note">${esc(g.why)}</div>
          <div class="cp-tip" style="margin-top:8px">${open?"اتفتحت — الجاي: "+esc(g.unlock):"لسه مقفولة — بتفتح لما الشرط يكمل"}</div>
        </div>`;
      }).join("")}
      <div class="cp-note">محسوبة من سجل تسجيلك الحقيقي في آخر ٢٠ يوم. البوابة الثالثة محتاجة سجل الوزن، ولو مش موجود بتفضل «—».</div>
    </div>`;
  }

  /* ---------- sheet ---------- */
  const TABS={rec:["الزلات",recorder],route:["المسار",null],gates:["البوابات",null]};
  function render(el,view,d){
    const v=view||"rec";
    el.innerHTML=`<div class="cp-wrap"><div class="cp-seg">
      <button data-v="rec" class="${v==="rec"?"on":""}">الزلات</button>
      <button data-v="route" class="${v==="route"?"on":""}">المسار</button>
      <button data-v="gates" class="${v==="gates"?"on":""}">البوابات</button>
    </div><div id="cpBody"></div></div>`;
    const body=el.querySelector("#cpBody");
    if(v==="rec") recorder(body); else if(v==="route") reroute(body,d||{}); else gates(body,d||{});
    el.querySelectorAll("[data-v]").forEach(b=>b.onclick=()=>render(el,b.dataset.v,d));
  }
  function sheet(view){
    const old=document.getElementById("cpSheet"); if(old) old.remove();
    const w=document.createElement("div"); w.id="cpSheet";
    w.style.cssText="position:fixed;inset:0;z-index:9999;background:#0E1319;color:#E8EEF6;overflow:auto;padding:14px 16px 40px;direction:rtl";
    w.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><b style="font-size:1rem">يومي</b><button id="cpClose" style="border:0;background:transparent;color:inherit;font-size:1.4rem">×</button></div><div id="cpHost"></div>';
    document.body.appendChild(w);
    w.querySelector("#cpClose").onclick=()=>w.remove();
    const host=w.querySelector("#cpHost");
    render(host,view||"rec",{targets:{kcal:0,P:0},today:{kcal:0,P:0},days:{},mealsPerDay:3});
    return data().then(d=>render(host,view||"rec",d));
  }
  return {data,render,recorder,reroute,gates,sheet,slips};
})();

(function(){
  const css=`
  .cp-wrap{padding-bottom:16px}
  .cp-h h2{margin:0 0 4px;font-size:1.05rem}
  .cp-h small{font-size:.72rem;opacity:.7;display:block;margin-bottom:10px}
  .cp-seg{display:flex;gap:6px;margin:0 0 12px}
  .cp-seg button{flex:1;border:1px solid rgba(255,255,255,.12);background:transparent;color:inherit;border-radius:12px;padding:8px 6px;font:inherit;font-size:.78rem;font-weight:700;opacity:.65}
  .cp-seg button.on{opacity:1;border-color:#FF6B1A;color:#FFC59B;background:rgba(255,107,26,.1)}
  .cp-card{background:linear-gradient(180deg,rgba(32,39,52,.92),rgba(23,28,37,.92));border:1px solid rgba(255,255,255,.08);border-radius:18px;padding:14px;margin-bottom:10px}
  .cp-n{font-weight:800;font-size:.95rem}
  .cp-note{font-size:.72rem;opacity:.7;margin-top:6px;line-height:1.55}
  .cp-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
  .cp-chip{border:1px solid rgba(255,255,255,.12);background:transparent;color:inherit;border-radius:999px;padding:7px 12px;font:inherit;font-size:.76rem;font-weight:700;opacity:.8}
  .cp-chip.on{border-color:#FF6B1A;color:#FFC59B;background:rgba(255,107,26,.12);opacity:1}
  .cp-big{font-size:1.6rem;font-weight:800;margin-top:6px}
  .cp-tip{margin-top:10px;font-size:.74rem;line-height:1.55;background:rgba(255,107,26,.1);border:1px solid rgba(255,107,26,.25);border-radius:12px;padding:9px 11px;color:#FFC59B}
  .cp-row{display:flex;justify-content:space-between;gap:10px;font-size:.78rem;padding:7px 0;border-top:1px dashed rgba(255,255,255,.07)}
  .cp-row b{font-variant-numeric:tabular-nums}
  .cp-bar{height:7px;border-radius:99px;background:rgba(255,255,255,.09);overflow:hidden;margin-top:9px}
  .cp-bar i{display:block;height:100%;border-radius:99px}
  `;
  const st=document.createElement("style"); st.id="cpCss"; st.textContent=css; document.head.appendChild(st);
})();

/* expose for the client tools entry point */
window.CLIENTPACK=CLIENTPACK;
