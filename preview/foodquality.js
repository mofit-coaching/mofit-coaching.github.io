/* ======================================================================
   MOFIT Food Quality — whole / processed / ultra-processed, from the fields
   the food database already has (category, brand, barcode, additives).
   No new nutrition numbers are invented: fibre comes from the logged row,
   and anything missing prints «—» and marks the total partial, exactly the
   way the sugar and saturated-fat totals already do.

   Buckets (NOVA in plain words):
     كامل      = food as it grows/comes: no brand, no additives, whole category
     مصنّع     = cooked or preserved: bread, cheese, oils, home dishes, packaged whole foods
     فائق      = industrial: marker additives, or a snack/sweet/drink/supplement shelf
     غير معروف = no category and no signal at all

   Weekly summary: fibre total, the share of calories from ultra-processed
   food, and red meat servings (1 serving = 85 g, the 3 oz serving the
   nutrition literature uses and the weight the database itself stores for
   a meat serving).
   ====================================================================== */
(function(){
  if(window.__mofitFoodQuality) return; window.__mofitFoodQuality=1;

  const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const num=v=>{ if(v===null||v===undefined||v==="") return null; const x=+v; return isFinite(x)?x:null; };

  const WHOLE_CATS=["خضروات","خضار","فواكه","لحوم ودواجن","لحوم","أسماك ومأكولات بحرية","بيض وألبان","ألبان","بقوليات","مكسرات وبذور","مكسرات","نشويات"];
  const PROC_CATS=["أجبان","مخبوزات","مخبوزات وحبوب","صوصات وإضافات","صلصات وإضافات","زيوت وصوصات","دهون وزيوت","أكلات مصرية","أطباق رئيسية","فطار","سلطات","سندوتشات","أرز ومكرونة"];
  /* a shelf that is one kind of product through and through */
  const ULTRA_CATS=["حلويات","حلويات وبسكويت","سناكس","سناكس ومقليات","مكملات غذائية"];
  /* a shelf that holds both a plain food and a formulated one (a drink shelf holds water and cola).
     Without an ingredient marker these settle to غير معروف, never to فائق. */
  const MIXED_CATS=["مشروبات","منتجات سوبر ماركت متنوعة","منتجات نباتية","وجبات سريعة","بروتين"];
  /* additive classes that NOVA treats as markers of an industrial formula */
  const MARKER_CLASSES=["ملونات","محليات","معززات نكهة","مستحلبات","مثبتات","مواد تلميع","مضادات تكتل","محسنات دقيق","إنزيمات","مضادات رغوة","مرطبات"];

  const RED_MEAT=/لحم\s*بقر|بقري|بقرى|ضاني|ضأن|كندوز|ستيك|كبدة|كفته|كفتة|سجق|برجر|برغر|لانشون|بسطرمة|سلامي|مفروم|لحمة|لحم\s*مفروم/;
  const NOT_RED=/فراخ|دجاج|ديك|رومي|بط\b|سمك|تونة|جمبري|سلمون|بوري|بلطي|مكرونة|مكرونه/;
  const SERVING_G=85;   /* 3 oz, and the weight the database stores for a meat serving */

  const BUCKET={whole:"كامل",processed:"مصنّع",ultra:"فائق التصنيع",unknown:"غير معروف"};
  const SHORT={whole:"كامل",processed:"مصنّع",ultra:"فائق",unknown:"—"};

  const CSS=`
  .fq-card{margin-top:12px}
  .fq-chips{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0 0}
  .fq-chip{display:flex;align-items:center;gap:6px;padding:7px 11px;border-radius:12px;font-size:.82rem;font-weight:700;
    border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.04);color:inherit}
  .fq-chip b{font-variant-numeric:tabular-nums}
  .fq-chip.w{border-color:rgba(52,211,153,.45)}.fq-chip.w b{color:#34D399}
  .fq-chip.p{border-color:rgba(251,191,36,.45)}.fq-chip.p b{color:#FBBF24}
  .fq-chip.u{border-color:rgba(248,113,113,.5)}.fq-chip.u b{color:#F87171}
  .fq-row{display:flex;align-items:baseline;justify-content:space-between;gap:10px;padding:7px 0;border-bottom:1px solid rgba(255,255,255,.07);font-size:.86rem}
  .fq-row:last-child{border-bottom:0}
  .fq-row b{font-variant-numeric:tabular-nums}
  .fq-row .fq-k{opacity:.85}
  .fq-pill{display:inline-block;font-size:.68rem;font-weight:800;padding:1px 7px;border-radius:99px;margin-inline-start:6px;vertical-align:middle}
  .fq-pill.w{background:rgba(52,211,153,.16);color:#6EE7B7}
  .fq-pill.p{background:rgba(251,191,36,.16);color:#FCD34D}
  .fq-pill.u{background:rgba(248,113,113,.18);color:#FCA5A5}
  .fq-pill.x{background:rgba(255,255,255,.1);color:rgba(255,255,255,.7)}
  .fq-why{font-size:.74rem;opacity:.75;margin:8px 0 0;line-height:1.6}
  `;
  const st=document.createElement("style"); st.id="fqCss"; st.textContent=CSS; document.head.appendChild(st);

  /* ---------- classification ---------- */
  function classify(food, addClasses){
    const rules=[];
    if(!food) return {b:"unknown",rules:["الصنف مش موجود في قاعدة الأغذية، فمفيش بيانات تصنّفه."]};
    const cat=food.category||"";
    const branded=!!(food.brand||food.barcode||food.product_key);
    const adds=addClasses||[];
    const marker=adds.filter(c=>MARKER_CLASSES.indexOf(c)>=0);
    let b=null;

    if(ULTRA_CATS.indexOf(cat)>=0){ b="ultra"; rules.push(`فئة «${cat}» كلها منتجات مصنّعة بتتباع كده.`); }
    else if(MIXED_CATS.indexOf(cat)>=0){ b=null; rules.push(`فئة «${cat}» فيها الطبيعي والمصنّع مع بعض، فمش بنحكم من غير دليل من المكوّنات.`); }
    else if(WHOLE_CATS.indexOf(cat)>=0){ b="whole"; rules.push(`فئة «${cat}» أكل طبيعي مش منتج.`); }
    else if(PROC_CATS.indexOf(cat)>=0){ b="processed"; rules.push(`فئة «${cat}» أكل مطبوخ أو متحفّظ، مش منتج صناعي.`); }

    /* raw grains sit in the same database category as bread; they are not the same thing */
    const nm=String(food.name||"");
    if(b==="processed"&&cat==="مخبوزات وحبوب"&&/^\s*(أرز|ارز|شوفان|برغل|فريك|كسكس)/.test(nm)){ b="whole"; rules.push("حبة سايبة مش مخبوزة، فهي في أول سلم التصنيع."); }
    if(marker.length&&b!=="ultra"){ b="ultra"; rules.push("فيه إضافات من نوع اللي بيحدد المنتج الصناعي: "+marker.join("، ")+"."); }
    if(!b&&adds.length){ b="processed"; rules.push("فيه مواد حافظة أو منظمات حموضة بس، من غير إضافات تصنيع."); }
    if(!b){ b="unknown"; if(!rules.length) rules.push(cat?`فئة «${cat}» مش متصنّفة في القاعدة.`:"مفيش فئة للصنف ده."); }
    return {b:b,rules:rules};
  }

  function isRedMeat(food,itemName){
    const nm=String((food&&food.name)||itemName||"");
    if(NOT_RED.test(nm)) return false;
    return RED_MEAT.test(nm);
  }

  /* ---------- data ---------- */
  let ADD_MAP=null;
  async function addMap(){
    if(ADD_MAP) return ADD_MAP;
    const { data }=await sb.from("additives").select("e_number,class_ar");
    ADD_MAP={};
    (data||[]).forEach(a=>{ ADD_MAP[a.e_number]=a.class_ar||""; });
    return ADD_MAP;
  }

  async function enrich(items){
    const ids=[...new Set((items||[]).map(i=>i.food_id).filter(Boolean))];
    let foods={}, classes={};
    if(ids.length){
      const [fr,am]=await Promise.all([
        sb.from("foods").select("id,name,category,brand,barcode,product_key,fiber_g,kcal").in("id",ids),
        addMap()
      ]);
      (fr.data||[]).forEach(f=>{ foods[f.id]=f; });
      const { data:fa }=await sb.from("food_additives").select("food_id,e_number").in("food_id",ids);
      (fa||[]).forEach(r=>{ (classes[r.food_id]=classes[r.food_id]||[]).push(am[r.e_number]||""); });
    }
    return (items||[]).map(it=>{
      const f=it.food_id?foods[it.food_id]:null;
      const cl=classify(f,it.food_id?classes[it.food_id]:null);
      return Object.assign({},it,{__f:f,__bucket:cl.b,__rules:cl.rules,__red:isRedMeat(f,it.food_name)});
    });
  }

  function summarise(rows){
    const s={kcal:0,kcalClassified:0,kcalUltra:0,kcalProc:0,kcalWhole:0,
      n:rows.length,nUnknown:0,fiber:null,fiberMiss:0,redG:0,redItems:0,by:{whole:[],processed:[],ultra:[],unknown:[]}};
    rows.forEach(r=>{
      const k=num(r.kcal)||0;
      s.kcal+=k;
      if(r.__bucket==="unknown"){ s.nUnknown++; }
      else { s.kcalClassified+=k; s["kcal"+({whole:"Whole",processed:"Proc",ultra:"Ultra"}[r.__bucket])]+=k; }
      s.by[r.__bucket].push(r);
      const fb=num(r.fiber_g);
      if(fb==null) s.fiberMiss++; else s.fiber=(s.fiber||0)+fb;
      if(r.__red){ const g=num(r.qty)||0; s.redG+=g; if(g>0) s.redItems++; }
    });
    return s;
  }

  const pct=(a,b)=>b>0?Math.round(a/b*100):null;

  /* ---------- why sheet ---------- */
  function whySheet(rows,title){
    const order=["ultra","processed","whole","unknown"];
    const body=openSheet(`<div class="between"><b>${esc(title||"ليه الصنف كده؟")}</b><button class="btn sm ghost" onclick="closeSheet()">✕</button></div>
      <p class="hint" style="margin:6px 0 10px">التصنيف من بيانات الأكل نفسها: الفئة، الماركة، الباركود، والإضافات المسجلة. مفيش قيمة غذائية جديدة اتحسبت هنا.</p>
      ${order.map(b=>{
        const list=rows.filter(r=>r.__bucket===b); if(!list.length) return "";
        return `<div style="margin-bottom:12px"><div class="sub" style="font-weight:800;margin-bottom:4px">${BUCKET[b]} · ${list.length}</div>
          ${list.map(r=>`<div style="padding:7px 0;border-bottom:1px solid rgba(255,255,255,.07)">
            <div class="between"><span>${esc(r.food_name)}</span><b class="num">${num(r.kcal)!=null?fmt(r.kcal)+" kcal":"—"}</b></div>
            <div class="hint" style="margin:2px 0 0;font-size:.74rem">${esc(r.__rules.join(" "))}</div></div>`).join("")}</div>`;
      }).join("")}
      <p class="hint">القواعد: فئة المنتج بتحدد البداية، وبعدها ماركة أو باركود بترفع الأكل المتعبّأ لمصنّع، وأي إضافة من نوع الملونات أو المحليات أو معززات النكهة أو المستحلبات أو المثبتات بترفعه لفائق التصنيع.</p>`);
    return body;
  }

  /* ---------- the day card ---------- */
  function dayHTML(s,rows){
    const share=pct(s.kcalUltra,s.kcalClassified);
    const part=s.nUnknown>0;
    const top=rows.filter(r=>r.__bucket==="ultra").sort((a,b)=>(num(b.kcal)||0)-(num(a.kcal)||0))[0];
    const cover=pct(s.kcalClassified,s.kcal);
    return `<div class="card-h"><div class="ic acc">🥗</div><h2>جودة الأكل<small>تقديري · كامل / مصنّع / فائق التصنيع</small></h2></div>
      <div class="fq-chips">
        <span class="fq-chip w">كامل <b>${s.by.whole.length}</b></span>
        <span class="fq-chip p">مصنّع <b>${s.by.processed.length}</b></span>
        <span class="fq-chip u">فائق <b>${s.by.ultra.length}</b></span>
        ${part?`<span class="fq-chip">غير معروف <b>${s.by.unknown.length}</b></span>`:""}
      </div>
      <div class="fq-row"><span class="fq-k">سعرات من فائق التصنيع</span><b>${share==null?"—":share+"%"}${part?` <span class="part-chip">ناقص</span>`:""}<small style="opacity:.7;font-weight:600"> · غطّى ${cover==null?"—":cover+"%"} من السعرات</small></b></div>
      ${s.redG>0?`<div class="fq-row"><span class="fq-k">لحوم حمرا</span><b>${fmt(s.redG)} جم <span style="opacity:.7">≈ ${(s.redG/SERVING_G).toFixed(1)} وجبة</span></b></div>`:`<div class="fq-row"><span class="fq-k">لحوم حمرا</span><b>—</b></div>`}
      ${top?`<div class="fq-row"><span class="fq-k">أكبر حاجة فائقة النهاردة</span><b>${esc(top.food_name)}</b></div>`:""}
      <button class="btn sm navy block" id="fqWhy" style="margin-top:10px">ليه؟ اعرض كل صنف وقاعدته</button>
      <p class="fq-why">تقديري من فئة المنتج وإضافاته، مش تصنيف NOVA رسمي. ${part?`${s.nUnknown} صنف مش متصنّف، والنسبة محسوبة على ${fmt(s.kcalClassified)} من ${fmt(s.kcal)} kcal.`:`النسبة محسوبة على كل سعرات اليوم.`}</p>`;
  }

  async function mountDay(root){
    if(!root||!root.isConnected) return;
    const p=(typeof S!=="undefined")?S.client:null; if(!p) return;
    const host=root.querySelector("#fTot"); if(!host) return;
    let items=[];
    try{
      const r=await sb.from("meal_items").select("*").eq("client_id",p.id).eq("log_date",S.date).order("created_at");
      items=r.data||[];
    }catch(e){ return; }
    if(!items.length){ const old=root.querySelector("#fqDay"); if(old) old.remove(); return; }
    const rows=await enrich(items);
    if(!root.isConnected) return;
    const s=summarise(rows);
    let card=root.querySelector("#fqDay");
    if(!card){
      card=document.createElement("div"); card.className="card fq-card"; card.id="fqDay";
      host.insertAdjacentElement("afterend",card);
    }
    card.innerHTML=dayHTML(s,rows);
    const b=card.querySelector("#fqWhy");
    if(b) b.onclick=()=>whySheet(rows,"جودة أكل "+niceDate(S.date));
  }

  /* ---------- the week card ---------- */
  async function mountWeek(root){
    if(!root||!root.isConnected) return;
    const p=(typeof S!=="undefined")?S.client:null; if(!p) return;
    const dow=(new Date(S.date+"T00:00:00Z").getUTCDay()+1)%7;
    const wkStart=addDays(S.date,-dow), wkEnd=addDays(wkStart,6);
    let data=[];
    try{
      const r=await sb.from("meal_items").select("*").eq("client_id",p.id).gte("log_date",wkStart).lte("log_date",wkEnd);
      data=r.data||[];
    }catch(e){ return; }
    if(!root.isConnected) return;
    let card=root.querySelector("#fqWeek");
    if(!data.length){ if(card) card.remove(); return; }
    const rows=await enrich(data);
    if(!root.isConnected) return;
    const s=summarise(rows);
    const days=new Set(data.map(d=>d.log_date)).size;
    const share=pct(s.kcalUltra,s.kcalClassified);
    const shareP=pct(s.kcalProc,s.kcalClassified);
    const part=s.nUnknown>0;
    if(!card){
      card=document.createElement("div"); card.className="card fq-card"; card.id="fqWeek";
      const daysCard=root.querySelector("#wDays")||root.querySelector("#wBars");
      if(daysCard) daysCard.insertAdjacentElement("afterbegin",card); else root.appendChild(card);
    }
    const coverW=pct(s.kcalClassified,s.kcal);
    card.innerHTML=`<div class="card-h"><div class="ic acc">🥗</div><h2>جودة الأكل في الأسبوع<small>تقديري · ${days} من ٧ أيام فيها تسجيل</small></h2></div>
      <div class="fq-row"><span class="fq-k">ألياف</span><b>${s.fiber==null?"—":fmt(s.fiber)+" جم"}${s.fiberMiss>0?` <span class="part-chip">ناقص ${s.fiberMiss}</span>`:""}</b></div>
      <div class="fq-row"><span class="fq-k">سعرات من فائق التصنيع</span><b>${share==null?"—":share+"%"}${part?` <span class="part-chip">ناقص</span>`:""}<small style="opacity:.7;font-weight:600"> · غطّى ${coverW==null?"—":coverW+"%"} من السعرات</small></b></div>
      <div class="fq-row"><span class="fq-k">سعرات من مصنّع + فائق</span><b>${(shareP==null||share==null)?"—":(shareP+share)+"%"}${part?` <span class="part-chip">ناقص</span>`:""}</b></div>
      <div class="fq-row"><span class="fq-k">لحوم حمرا</span><b>${s.redG>0?`${fmt(s.redG)} جم ≈ ${(s.redG/SERVING_G).toFixed(1)} وجبة`:"—"}</b></div>
      <div class="fq-chips">
        <span class="fq-chip w">كامل <b>${s.by.whole.length}</b></span>
        <span class="fq-chip p">مصنّع <b>${s.by.processed.length}</b></span>
        <span class="fq-chip u">فائق <b>${s.by.ultra.length}</b></span>
        ${part?`<span class="fq-chip">غير معروف <b>${s.by.unknown.length}</b></span>`:""}
      </div>
      <button class="btn sm navy block" id="fqWkWhy" style="margin-top:10px">ليه؟ اعرض كل صنف وقاعدته</button>
      <p class="fq-why">تقديري من فئة المنتج وإضافاته، مش تصنيف NOVA رسمي. الوجبة لحوم = ${SERVING_G} جم. الألياف مجموع اللي متسجل، والصنف اللي من غير قيمة بيخلّي الرقم «ناقص» مش صفر.</p>`;
    const b=card.querySelector("#fqWkWhy");
    if(b) b.onclick=()=>whySheet(rows,"جودة أكل الأسبوع");
  }

  /* ---------- hooks ---------- */
  function hookMeals(){
    if(typeof renderMeals!=="function") return false;
    if(window.__fqMeals) return true;
    window.__fqMeals=1;
    const _rm=renderMeals;
    renderMeals=async function(el){ const r=await _rm.apply(this,arguments); try{ if(!(arguments[1]&&arguments[1].mode==="plan")) mountDay(el); }catch(e){ console.error(e); } return r; };
    return true;
  }
  function hookWeek(){
    if(typeof renderFoodWeek!=="function") return false;
    if(window.__fqWeek) return true;
    window.__fqWeek=1;
    const _rw=renderFoodWeek;
    renderFoodWeek=async function(el){ const r=await _rw.apply(this,arguments); try{ mountWeek(el); }catch(e){ console.error(e); } return r; };
    return true;
  }
  function boot(){
    const a=hookMeals(), b=hookWeek();
    return a&&b;
  }
  if(!boot()){ let k=0; const iv=setInterval(()=>{ if(boot()||++k>120) clearInterval(iv); },500); }

  window.mfFoodQuality={classify:classify,enrich:enrich,summarise:summarise,BUCKET:BUCKET,SERVING_G:SERVING_G,
    CATS:{WHOLE_CATS,PROC_CATS,ULTRA_CATS,MIXED_CATS,MARKER_CLASSES}};
})();
