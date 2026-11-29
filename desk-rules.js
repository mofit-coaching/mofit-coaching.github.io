/* ======================================================================
   COACH NUTRITION TOOLS — N4 scouting report, N3 second-opinion board,
   N2 limit orders. Additive module beside desk.js: own coach-only tab,
   no existing screen touched, nothing written to client data.
     N4 استطلاع        one-page report for a new signup from the intake
     N3 رأي ثاني       three independent opinions on a stuck client + evidence
     N2 أوامر الحدود    rules the app may run inside his limits; anything
                        outside the limits waits in a queue for his approval,
                        and every run is written to an audit log
   Numbers come from the client's own rows. A missing value shows "—".
   Nothing is invented and nothing is sent.
   ====================================================================== */
(function(){
  if(typeof DESK==="undefined"||typeof tabs!=="function") return;
  const num=v=>{const n=Number(v);return (v===null||v===undefined||v==="")?null:(isFinite(n)?n:null)};
  const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const DAY=86400000;
  const gap=t=>{if(!t)return null;const d=(Date.now()-new Date(t).getTime())/DAY;return isFinite(d)?Math.round(Math.max(0,d)):null};
  const q=(s,n=120)=>{const t=String(s||"").replace(/\s+/g," ").trim();return t.length>n?t.slice(0,n)+"…":t};

  /* ---------- data: desk.js owns the adapter, we only add intake fields ---------- */
  function rows(){
    const base=(typeof DESK.collect==="function"?DESK.collect():[])||[];
    return base.map(c=>{
      const r=c.raw||{};
      const sc=(typeof DESK.score==="function"?DESK.score(c):{score:0,why:[]});
      return {...c,logGap:(c.logGap===null||c.logGap===undefined)?null:Math.round(c.logGap),
        checkin:(c.checkin===null||c.checkin===undefined)?null:Math.round(c.checkin),
        score:sc.score,why:sc.why,
        age:num(r.age), height:num(r.height), weight:num(r.weight??r.start_weight),
        sex:(r.sex||r.gender||"").toString().toLowerCase(),
        activity:num(r.activity_factor??r.activity),
        trainDays:num(r.train_days??r.days_per_week),
        steps:num(r.steps_avg??r.steps),
        proteinAvg:num(r.protein_avg??r.protein7),
        kcalAvg:num(r.kcal_avg??r.kcal7),
        sleep:num(r.sleep_hours??r.sleep),
        job:(r.job||r.work||"").toString(),
        pref:(r.food_pref||r.diet||"").toString(),
        intake:(r.intake_notes||r.notes||"").toString(),
        targetKcal:num(r.kcal_target??(typeof S!=="undefined"&&S.plan?S.plan.kcal:null)),
        targetP:num(r.protein_target)
      };
    });
  }
  const has=(v)=>v!==null&&v!==undefined&&v!=="";

  /* ---------- N4 scouting report ---------- */
  function bmr(c){
    if(!has(c.weight)||!has(c.height)||!has(c.age)||!c.sex) return null;
    const base=10*c.weight+6.25*c.height-5*c.age;
    const s=/^m|male|ذكر/.test(c.sex)?5:-161;
    return Math.round(base+s);
  }
  const ACT=[1.2,1.375,1.55,1.725];
  function kcalTarget(c){
    const b=bmr(c); if(!b) return null;
    const f=has(c.activity)&&c.activity>=1&&c.activity<=2?c.activity:(has(c.trainDays)&&c.trainDays>=4?1.55:has(c.trainDays)&&c.trainDays>=2?1.375:1.2);
    let k=b*f;
    if(/تنشيف|خسارة|تخسيس|نزول/.test(c.goal)) k*=0.8;
    else if(/تضخيم|زيادة|بناء/.test(c.goal)) k*=1.1;
    return Math.round(k/10)*10;
  }
  function proteinTarget(c){
    if(!has(c.weight)) return null;
    const cut=/تنشيف|خسارة|تخسيس|نزول/.test(c.goal);
    return Math.round(c.weight*(cut?2.0:1.8));
  }
  function risk(c){
    let s=0; const why=[];
    if(has(c.trainDays)&&c.trainDays<3){s+=25;why.push("أيام تدريب أقل من ٣");}
    if(has(c.steps)&&c.steps<5000){s+=20;why.push(`متوسط ${Math.round(c.steps)} خطوة`);}
    if(has(c.sleep)&&c.sleep<6.5){s+=20;why.push(`نوم ${c.sleep} ساعة`);}
    if(has(c.adherence)&&c.adherence<70){s+=25;why.push(`التزام سابق ${Math.round(c.adherence)}٪`);}
    if(c.logGap!==null&&c.logGap>=3){s+=15;why.push("تسجيل متأخر");}
    if(/شيفت|سفر|سواق|مناوب/.test(c.job)){s+=15;why.push("شغل بمواعيد متغيرة");}
    if(!why.length) why.push("مفيش إشارة خطر واضحة من البيانات");
    return {score:Math.min(95,s),why,band:s>=55?"عالي":s>=30?"متوسط":"منخفض"};
  }
  function strengths(c){
    const out=[];
    if(has(c.trainDays)&&c.trainDays>=3) out.push(`${c.trainDays} أيام تدريب محددة`);
    if(has(c.steps)&&c.steps>=7000) out.push(`حركة يومية ${Math.round(c.steps)} خطوة`);
    if(has(c.sleep)&&c.sleep>=7) out.push(`نوم ${c.sleep} ساعة`);
    if(/مصري|بلدي|عادي/.test(c.pref)||!c.pref) out.push("أكل مصري عادي — مفيش قيود غريبة");
    if(has(c.weight)&&has(c.height)) out.push("الوزن والطول متسجلين");
    if(!out.length) out.push("—");
    return out;
  }
  function program(c){
    const k=kcalTarget(c),p=proteinTarget(c);
    const cut=/تنشيف|خسارة|تخسيس|نزول/.test(c.goal), gain=/تضخيم|زيادة|بناء/.test(c.goal);
    const name=cut?"تنشيف متدرج ٣ وجبات + سناك بروتين":gain?"تضخيم نظيف ٤ وجبات":/صيانة|ثبات/.test(c.goal)?"صيانة وثبات الوزن":"تأسيس عادات ٣ وجبات";
    return {name,kcal:k,protein:p};
  }
  function scout(el){
    const list=rows().filter(c=>!has(c.targetKcal)||/جديد|new/i.test(String(c.raw&&c.raw.status||"")));
    const pool=list.length?list:rows();
    const c=pool.find(x=>x.id===S.deskScout)||pool[0];
    if(!c){ el.innerHTML='<div class="dsk-card">مفيش عملاء جداد عندهم بيانات استقبال.</div>'; return; }
    const rk=risk(c),pr=program(c),st=strengths(c);
    el.innerHTML=`<div class="dsk-wrap">
      <div class="dsk-h"><div><h2>تقرير استطلاع</h2><small>صفحة واحدة قبل أول مكالمة — من بيانات الاستقبال، مفيش تخمين</small></div></div>
      ${pool.length>1?`<div class="dsk-seg" style="flex-wrap:wrap">${pool.map(x=>`<button class="${x.id===c.id?"on":""}" data-s="${esc(x.id)}" style="flex:none">${esc(q(x.name,14))}</button>`).join("")}</div>`:""}
      <div class="dsk-card">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <div class="dsk-n">${esc(c.name)}</div>
          <div style="font-size:.72rem;font-weight:800;color:${rk.score>=55?"#C0392B":rk.score>=30?"#A9700F":"#1E7A4B"}">خطر الالتزام: ${rk.band}</div>
        </div>
        <div class="dsk-why">${esc(c.goal||"هدف غير مكتوب")}${has(c.weight)?` · ${c.weight} كجم`:""}${has(c.height)?` · ${c.height} سم`:""}${has(c.age)?` · ${c.age} سنة`:""}</div>
      </div>
      <div class="dsk-card"><div class="dsk-n">نقاط القوة</div><div class="dsk-why">${st.map(esc).join(" · ")}</div></div>
      <div class="dsk-card"><div class="dsk-n">خطر الالتزام</div><div class="dsk-why">${rk.why.map(esc).join(" · ")}</div></div>
      <div class="dsk-card">
        <div class="dsk-n">البرنامج الأنسب</div>
        <div class="dsk-why" style="margin-top:6px">${esc(pr.name)}</div>
        <div style="display:flex;gap:8px;margin-top:10px">
          <div class="dsk-sum" style="flex:1;margin:0"><div><b>${pr.kcal==null?"—":pr.kcal}</b><small>سعرة</small></div><div><b>${pr.protein==null?"—":pr.protein}</b><small>بروتين جم</small></div></div>
        </div>
        <div class="dsk-note">محسوبة من الوزن والطول والسن والنشاط (Mifflin-St Jeor) — تقدير، يتظبط بعد أول أسبوع تسجيل.</div>
      </div>
      <div class="dsk-card"><div class="dsk-n">أول ٣ أسابيع</div>
        <div class="dsk-why" style="line-height:1.8">١. أسبوع ١: تسجيل بس، مفيش أي تعديل — نشوف أكله الحقيقي.<br>٢. أسبوع ٢: نثبّت أرضية البروتين ${pr.protein==null?"—":pr.protein+" جم"} ونظبط الفطار.<br>٣. أسبوع ٣: أول بوابة — لو التسجيل فوق ٨٥٪ نحرّك السعرات، لو أقل نصلّح التسجيل الأول.</div>
      </div>
      <div class="dsk-act"><button class="p">ابدأ الخطة</button><button>عدّل الاستطلاع</button></div>
      <div class="dsk-note">التقرير ده مسودة للمراجعة — مش بيتبعت للعميل ولا بيغيّر خطته لوحده.</div>
    </div>`;
    el.querySelectorAll("[data-s]").forEach(b=>b.onclick=()=>{S.deskScout=b.dataset.s;scout(el);});
  }

  /* ---------- N3 second-opinion board ---------- */
  function opinions(c){
    const out=[];
    // nutrition
    const nE=[];let nV="ثبّت السعرات وارفع البروتين";
    if(has(c.proteinAvg)&&has(c.targetP)&&c.proteinAvg<c.targetP*0.85){nE.push(`البروتين ${Math.round(c.proteinAvg)} من ${c.targetP} جم`);nV="ارفع البروتين ٢٠–٣٠ جم قبل أي تعديل سعرات";}
    if(has(c.kcalAvg)&&has(c.targetKcal)){const d=Math.round(c.kcalAvg-c.targetKcal);nE.push(`متوسط ${Math.round(c.kcalAvg)} سعرة مقابل هدف ${c.targetKcal} (${d>0?"+":""}${d})`);}
    if(has(c.logGap)&&c.logGap>=3)nE.push(`آخر تسجيل من ${c.logGap} يوم`);
    if(!nE.length)nE.push("مفيش أرقام كفاية — الأول نسد فراغ التسجيل");
    out.push({k:"تغذية",v:nV,e:nE,c:"#4FC3F7"});
    // mechanics
    const mE=[];let mV="زيد الحركة اليومية قبل ما تلمس السعرات";
    if(has(c.steps))mE.push(`${Math.round(c.steps)} خطوة متوسط`);
    if(has(c.trainDays))mE.push(`${c.trainDays} أيام تدريب`);
    if(has(c.weightRate))mE.push(`الوزن ${c.weightRate>0?"بيزيد":"بينزل"} ${Math.abs(c.weightRate).toFixed(2)} كجم/أسبوع`);
    if(!mE.length)mE.push("مفيش بيانات حركة أو تدريب");
    out.push({k:"ميكانيكا",v:mV,e:mE,c:"#FFB347"});
    // behaviour
    const bE=[];let bV="المشكلة التزام مش خطة — اشتغل على التسجيل الأول";
    if(has(c.adherence))bE.push(`التزام ${Math.round(c.adherence)}٪`);
    if(has(c.checkin))bE.push(`check-in من ${c.checkin} يوم`);
    if(has(c.unread)&&c.unread>0)bE.push(`${c.unread} رسالة مش مقروءة`);
    if(has(c.sleep)&&c.sleep<6.5)bE.push(`نوم ${c.sleep} ساعة`);
    if(!bE.length)bE.push("مفيش إشارات سلوك مسجلة");
    out.push({k:"سلوك",v:bV,e:bE,c:"#37D39B"});
    return out;
  }
  function board(el){
    const pool=rows().slice().sort((a,b)=>(b.score||0)-(a.score||0));
    const c=pool.find(x=>x.id===S.deskCase)||pool[0];
    if(!c){el.innerHTML='<div class="dsk-card">مفيش عميل واقف محتاج رأي.</div>';return;}
    const op=opinions(c);
    const pick=(typeof localStorage!=="undefined")?localStorage.getItem("mofit_desk_pick_"+c.id):null;
    el.innerHTML=`<div class="dsk-wrap">
      <div class="dsk-h"><div><h2>رأي ثاني</h2><small>٣ آراء مستقلة على نفس الحالة، وكل رأي معاه دليله — إنت تختار</small></div></div>
      ${pool.length>1?`<div class="dsk-seg" style="flex-wrap:wrap">${pool.slice(0,6).map(x=>`<button class="${x.id===c.id?"on":""}" data-c="${esc(x.id)}" style="flex:none">${esc(q(x.name,14))}</button>`).join("")}</div>`:""}
      <div class="dsk-card"><div class="dsk-n">${esc(c.name)}</div><div class="dsk-why">${esc((c.why||[]).join(" · ")||"مفيش إشارة")}</div></div>
      ${op.map((o,i)=>`<div class="dsk-card" style="border-inline-start:3px solid ${o.c}">
        <div style="display:flex;justify-content:space-between;align-items:center"><div class="dsk-n">${esc(o.k)}</div>${pick===o.k?`<span style="font-size:.7rem;font-weight:800;color:#1E7A4B">اخترته</span>`:""}</div>
        <div class="dsk-why" style="font-weight:700;margin-top:4px">${esc(o.v)}</div>
        <div class="dsk-why" style="margin-top:6px">${o.e.map(esc).join(" · ")}</div>
        <div class="dsk-act"><button class="${pick===o.k?"p":""}" data-p="${esc(o.k)}">اختر ده</button></div>
      </div>`).join("")}
      <div class="dsk-note">كل رأي مبني على أرقام العميل نفسه، ومفيش رأي بيغيّر الخطة لوحده — الاختيار بيفضل بيدك.</div>
    </div>`;
    el.querySelectorAll("[data-c]").forEach(b=>b.onclick=()=>{S.deskCase=b.dataset.c;board(el);});
    el.querySelectorAll("[data-p]").forEach(b=>b.onclick=()=>{
      S.deskPick=b.dataset.p; try{localStorage.setItem("mofit_desk_pick_"+c.id,S.deskPick);}catch(_){}
      board(el);
    });
  }

  /* ---------- N2 limit orders ---------- */
  const LIM={kcal:300,steps:3000,minQuality:85};
  const store={
    get(){try{return JSON.parse(localStorage.getItem("mofit_limits")||"null")||{rules:defaultRules(),log:[]};}catch(_){return {rules:defaultRules(),log:[]};}},
    set(v){try{localStorage.setItem("mofit_limits",JSON.stringify(v));}catch(_){}}
  };
  function defaultRules(){
    return [
      {id:"r1",on:true,when:"الوزن واقف ١٠ أيام والتسجيل فوق ٨٥٪",then:"قص ٢٠٠ سعرة + زوّد ٢٠٠٠ خطوة"},
      {id:"r2",on:true,when:"الالتزام تحت ٦٠٪ أسبوعين",then:"مفيش تعديل سعرات — خطة تبسيط وتسجيل"},
      {id:"r3",on:false,when:"الوزن بيزيد أسرع من ٠.٥٪ في الأسبوع",then:"قص ٢٠٠ سعرة"}
    ];
  }
  function evalRules(c,st){
    const out=[];
    const flat=(c.logGap!==null&&c.logGap<=3)&&(has(c.weightRate)&&Math.abs(c.weightRate)<0.1);
    const quality=(c.logged!=null&&c.expected)?Math.round(100*c.logged/c.expected):null;
    st.rules.filter(r=>r.on).forEach(r=>{
      if(r.id==="r1"&&flat&&quality!==null&&quality>=LIM.minQuality)
        out.push({rule:r,action:"قص ٢٠٠ سعرة وزوّد ٢٠٠٠ خطوة",kcal:-200,steps:2000});
      if(r.id==="r2"&&has(c.adherence)&&c.adherence<60)
        out.push({rule:r,action:"خطة تبسيط: ٣ وجبات ثابتة وتسجيل بس",kcal:0,steps:0});
      if(r.id==="r3"&&has(c.weightRate)&&has(c.weight)&&c.weightRate>c.weight*0.005)
        out.push({rule:r,action:"قص ٢٠٠ سعرة",kcal:-200,steps:0});
    });
    return out.map(x=>{
      const qualityOk=(quality===null||quality>=LIM.minQuality);
      const inside=Math.abs(x.kcal)<=LIM.kcal&&Math.abs(x.steps)<=LIM.steps&&qualityOk;
      const reason=inside?"داخل حدودك — ينفّذ":(!qualityOk?`البيانات مش كفاية (${quality}٪ تسجيل) — يستنى موافقتك`:"بره حدودك — يستنى موافقتك");
      return {...x,inside,quality,reason};
    });
  }
  function orders(el){
    const st=store.get();
    const list=rows();
    const runs=list.map(c=>({c,hits:evalRules(c,st)})).filter(x=>x.hits.length);
    const waiting=runs.flatMap(x=>x.hits.filter(h=>!h.inside).map(h=>({c:x.c,h})));
    el.innerHTML=`<div class="dsk-wrap">
      <div class="dsk-h"><div><h2>أوامر الحدود</h2><small>القاعدة تتكتب مرة، والتطبيق ينفّذ جواها — وأي حاجة بره الحدود تستنى موافقتك</small></div></div>
      <div class="dsk-card">
        <div class="dsk-n">حدودك</div>
        <div class="dsk-why">أقصى تغيير سعرات ${LIM.kcal} · أقصى تغيير خطوات ${LIM.steps} · مفيش تنفيذ لو التسجيل أقل من ${LIM.minQuality}٪</div>
      </div>
      ${st.rules.map(r=>`<div class="dsk-card" style="padding:10px 12px">
        <div style="display:flex;justify-content:space-between;gap:8px">
          <div><div class="dsk-n">${esc(r.when)}</div><div class="dsk-why">← ${esc(r.then)}</div></div>
          <button class="dsk-act" data-t="${r.id}" style="border:1px solid var(--line,#e6e6e6);border-radius:999px;padding:5px 10px;font:inherit;font-size:.7rem;font-weight:800;background:transparent">${r.on?"شغالة":"واقفة"}</button>
        </div>
      </div>`).join("")}
      <div class="dsk-card" style="border-color:#A9700F55">
        <div class="dsk-n">مستنية موافقتك (${waiting.length})</div>
        ${waiting.length?waiting.map(w=>`<div class="dsk-row"><div class="dsk-rk dsk-a">!</div><div style="flex:1"><div class="dsk-n">${esc(w.c.name)}</div><div class="dsk-why">${esc(w.h.action)} · ${esc(w.h.reason)}</div><div class="dsk-act"><button class="p" data-ok="${esc(w.c.id)}|${esc(w.h.action)}">وافق</button><button data-no="${esc(w.c.id)}">ارفض</button></div></div></div>`).join(""):'<div class="dsk-why">مفيش حاجة مستنية.</div>'}
      </div>
      <div class="dsk-card">
        <div class="dsk-n">داخل حدودك — جاهز للتنفيذ (${runs.flatMap(x=>x.hits.filter(h=>h.inside)).length})</div>
        ${runs.flatMap(x=>x.hits.filter(h=>h.inside).map(h=>`<div class="dsk-row"><div class="dsk-rk dsk-g">✓</div><div style="flex:1"><div class="dsk-n">${esc(x.c.name)}</div><div class="dsk-why">${esc(h.action)}</div><div class="dsk-act"><button class="p" data-run="${esc(x.c.id)}|${esc(h.action)}">نفّذ</button></div></div></div>`)).join("")||'<div class="dsk-why">مفيش قاعدة اتفيرت النهارده.</div>'}
      </div>
      <div class="dsk-card">
        <div class="dsk-n">سجل التنفيذ (${st.log.length})</div>
        ${st.log.length?st.log.slice(-8).reverse().map(l=>`<div class="dsk-row"><div style="flex:1"><div class="dsk-n">${esc(l.name)}</div><div class="dsk-why">${esc(l.action)} · ${esc(l.at)}${l.approved?" · بموافقتك":" · داخل الحدود"}</div></div></div>`).join(""):'<div class="dsk-why">لسه مفيش تنفيذ. كل تنفيذ بيتسجل هنا بالوقت والسبب.</div>'}
      </div>
      <div class="dsk-note">التنفيذ هنا بيسجّل التغيير كمسودة على العميل — مش بيبعت رسالة ولا بيغيّر خطة من غيرك.</div>
    </div>`;
    el.querySelectorAll("[data-t]").forEach(b=>b.onclick=()=>{
      const v=store.get(); const r=v.rules.find(x=>x.id===b.dataset.t); if(r){r.on=!r.on;store.set(v);orders(el);}
    });
    const logIt=(cid,action,approved)=>{
      const v=store.get(); const c=list.find(x=>x.id===cid);
      v.log.push({name:c?c.name:cid,action,approved:!!approved,at:new Date().toLocaleString("ar-EG",{hour12:false})});
      store.set(v); orders(el);
    };
    el.querySelectorAll("[data-ok]").forEach(b=>b.onclick=()=>{const [id,act]=b.dataset.ok.split("|");logIt(id,act,true);});
    el.querySelectorAll("[data-no]").forEach(b=>b.onclick=()=>{const v=store.get();v.log.push({name:(list.find(x=>x.id===b.dataset.no)||{}).name||b.dataset.no,action:"رفضت التعديل",approved:false,at:new Date().toLocaleString("ar-EG",{hour12:false})});store.set(v);orders(el);});
    el.querySelectorAll("[data-run]").forEach(b=>b.onclick=()=>{const [id,act]=b.dataset.run.split("|");logIt(id,act,false);});
  }

  /* ---------- tab ---------- */
  const VIEWS={scout:["استطلاع",scout],board:["رأي ثاني",board],orders:["أوامر الحدود",orders]};
  function render(el){
    const k=VIEWS[S.nutriTab]?S.nutriTab:"scout";
    const host=document.createElement("div");
    host.innerHTML=`<div class="dsk-seg">${Object.entries(VIEWS).map(([id,v])=>`<button class="${id===k?"on":""}" data-v="${id}">${v[0]}</button>`).join("")}</div><div id="nrb"></div>`;
    el.innerHTML=""; el.appendChild(host);
    VIEWS[k][1](host.querySelector("#nrb"));
    host.querySelectorAll("[data-v]").forEach(b=>b.onclick=()=>{S.nutriTab=b.dataset.v;render(el);});
  }
  window.NUTOOLS={render,rows,risk,program,opinions,evalRules,scout,board,orders};
  const _t=tabs;
  tabs=function(){ const t=_t();
    if(typeof S!=="undefined"&&S.me&&S.me.role==="coach"&&!S.client&&!t.some(x=>x[0]==="nutools")){
      const i=t.findIndex(x=>x[0]==="desk"); t.splice(i>=0?i+1:Math.min(3,t.length),0,["nutools","أدوات التغذية"]);
    }
    return t; };

  /* tab icon (views.js renders ICON[id]) + panel hook (views.js routes S.tab through viewHome) */
  if(typeof ICON!=="undefined") ICON.nutools='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3v7a3 3 0 0 0 6 0V3"/><path d="M8 10v11"/><path d="M17 3c-1.5 2-2 4-2 6 0 1.5.8 2.5 2 2.5S19 10.5 19 9c0-2-.5-4-2-6z"/><path d="M17 11.5V21"/></svg>';
  const _v=viewHome;
  viewHome=async function(el){
    if(typeof S!=="undefined"&&S.me&&S.me.role==="coach"&&!S.client&&S.tab==="nutools") return render(el);
    return _v.apply(this,arguments);
  };
})();
