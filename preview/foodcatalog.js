/* ======================================================================
   MOFIT — دليل المنتجات (product catalogue)
   Every Egyptian packaged product in the shared foods table, browsable by
   Arabic name or barcode. The product page shows the full per-100 g panel,
   the additive E-numbers with their Arabic names, and the source of the data.
   Uses the app's existing sheet + card styles; adds no new theme.
   ====================================================================== */
(function(){
  if(window.__mofitCatalog) return; window.__mofitCatalog=1;
  if(typeof sb==="undefined") return;

  const CSS=`
  .pc-wrap{display:flex;flex-direction:column;gap:10px}
  .pc-bar{display:flex;gap:8px}
  .pc-bar input{flex:1}
  .pc-chips{display:flex;gap:6px;overflow-x:auto;padding-bottom:2px;-webkit-overflow-scrolling:touch}
  .pc-chips .chip{white-space:nowrap}
  .pc-row{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:14px;background:var(--card2,#111a2b);border:1px solid var(--line,#22304a);cursor:pointer}
  .pc-row:active{transform:scale(.995)}
  .pc-row .pc-ic{width:34px;height:34px;border-radius:10px;display:grid;place-items:center;background:var(--acc-soft,#2a1c0e);color:var(--acc,#FF6B1A);font-size:1rem;flex:none}
  .pc-row .pc-nm{flex:1;min-width:0}
  .pc-row .pc-nm b{display:block;font-size:.9rem;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .pc-row .pc-nm small{display:block;font-size:.72rem;color:var(--muted,#94a3b8);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .pc-row .pc-k{font-size:.78rem;font-weight:800;color:var(--acc,#FF6B1A);flex:none}
  .pc-head{display:flex;align-items:flex-start;gap:10px}
  .pc-head h3{margin:0;font-size:1.05rem;line-height:1.5}
  .pc-tags{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
  .pc-tbl{width:100%;border-collapse:collapse;margin-top:6px;font-size:.84rem}
  .pc-tbl td{padding:7px 6px;border-bottom:1px solid var(--line,#22304a)}
  .pc-tbl td:last-child{text-align:end;font-weight:800;font-variant-numeric:tabular-nums}
  .pc-tbl tr.na td:last-child{color:var(--muted,#94a3b8);font-weight:600}
  .pc-add{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
  .pc-add .e{display:flex;flex-direction:column;gap:1px;padding:6px 10px;border-radius:12px;background:var(--acc-soft,#2a1c0e);border:1px solid var(--acc-line,#3b2a17)}
  .pc-add .e b{font-size:.74rem;color:var(--acc,#FF6B1A)}
  .pc-add .e span{font-size:.72rem}
  .pc-src{margin-top:10px;font-size:.7rem;color:var(--muted,#94a3b8);line-height:1.8}
  .pc-src a{color:var(--acc,#FF6B1A);font-weight:700;text-decoration:none}
  .pc-more{width:100%;margin-top:8px}
  `;
  const st=document.createElement("style"); st.textContent=CSS; document.head.appendChild(st);

  const CATS=["الكل","بيض وألبان","أجبان","مشروبات","سناكس","حلويات","مخبوزات وحبوب","صوصات وإضافات","لحوم ودواجن","أسماك ومأكولات بحرية","بقوليات","مكسرات وبذور","دهون وزيوت","مكملات غذائية","بروتين","منتجات سوبر ماركت متنوعة"];
  const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const f1=v=>v==null?"—":(Math.round(v*10)/10).toLocaleString("ar-EG");
  const nf=typeof fmt==="function"?fmt:f1;

  const PANEL=[["kcal","الطاقة (kcal)"],["protein","البروتين (جم)"],["carbs","الكربوهيدرات (جم)"],["sugar_g","السكريات الكلية (جم)"],["added_sugar_g","السكر المضاف (جم)"],["fat","الدهون الكلية (جم)"],["sat_fat_g","الدهون المشبعة (جم)"],["trans_fat_g","الدهون المتحولة (جم)"],["fiber_g","الألياف (جم)"],["sodium_mg","الصوديوم (ملجم)"],["salt_g","الملح (جم)"],["calcium_mg","الكالسيوم (ملجم)"],["potassium_mg","البوتاسيوم (ملجم)"],["magnesium_mg","المغنيسيوم (ملجم)"],["iron_mg","الحديد (ملجم)"],["zinc_mg","الزنك (ملجم)"],["cholesterol_mg","الكوليسترول (ملجم)"]];

  function openSheetSafe(html){
    if(typeof openSheet==="function") return openSheet(html);
    const d=document.createElement("div"); d.className="sheet"; d.innerHTML=`<div class="sheetBody">${html}</div>`; document.body.appendChild(d); return d.querySelector(".sheetBody");
  }
  const close=()=>{ if(typeof closeSheet==="function") closeSheet(); };

  async function product(food){
    const body=openSheetSafe(`<div class="between"><b>بطاقة المنتج</b><button class="btn sm ghost" data-close>✕</button></div><div id="pcP" style="margin-top:10px"><div class="hint">بيتحمّل…</div></div>`);
    body.querySelector("[data-close]").onclick=close;
    let adds=[];
    try{ const r=await sb.from("food_additives").select("e_number,additives(name_ar,class_ar)").eq("food_id",food.id); adds=r.data||[]; }catch(e){}
    const rows=PANEL.map(([k,label])=>{ const v=food[k]; const na=(v==null); return `<tr class="${na?"na":""}"><td>${label}</td><td>${na?"—":nf(v)}</td></tr>`; }).join("");
    const addHTML=adds.length
      ? adds.sort((a,b)=>a.e_number.localeCompare(b.e_number)).map(a=>`<div class="e"><b>${esc(a.e_number)}</b><span>${esc((a.additives&&a.additives.name_ar)||"")}</span></div>`).join("")
      : `<div class="hint" style="font-size:.76rem">مفيش مضافات مسجّلة للمنتج ده.</div>`;
    const per=(food.unit==="مل")?"لكل ١٠٠ مل":"لكل ١٠٠ جم";
    document.getElementById("pcP").innerHTML=`
      <div class="pc-head"><div class="pc-ic" style="width:44px;height:44px;font-size:1.3rem">📦</div>
        <div style="flex:1"><h3>${esc(food.name)}</h3>
          <div class="pc-tags">
            ${food.brand?`<span class="pill">${esc(food.brand)}</span>`:""}
            ${food.category?`<span class="pill">${esc(food.category)}</span>`:""}
            ${food.barcode?`<span class="pill" dir="ltr">${esc(food.barcode)}</span>`:""}
            ${food.package_g?`<span class="pill">${nf(food.package_g)} ${esc(food.unit||"جم")}</span>`:""}
          </div></div></div>
      <div class="sub" style="margin-top:12px">القيم الغذائية ${per}</div>
      <table class="pc-tbl">${rows}</table>
      <div class="sub" style="margin-top:14px">المضافات (${adds.length})</div>
      <div class="pc-add">${addHTML}</div>
      <div class="pc-src">${food.source_url?`المصدر: <a href="${esc(food.source_url)}" target="_blank" rel="noopener">${esc(food.panel_source||food.source||"")}</a>`:`المصدر: ${esc(food.source||"—")}`}
        ${food.barcode?`<br>باركود: <span dir="ltr">${esc(food.barcode)}</span>`:""}</div>`;
  }

  async function browse(){
    const body=openSheetSafe(`
      <div class="between"><b>📦 دليل المنتجات</b><button class="btn sm ghost" data-close>✕</button></div>
      <div class="pc-wrap" style="margin-top:10px">
        <div class="pc-bar"><input id="pcQ" class="mf-search" placeholder="دوّر على منتج — اكتب الاسم أو الباركود…" inputmode="search" autocomplete="off"></div>
        <div class="pc-chips" id="pcCats">${CATS.map((c,i)=>`<button class="chip" data-cat="${esc(c)}" aria-pressed="${i===0}">${esc(c)}</button>`).join("")}</div>
        <div class="hint" id="pcCount" style="font-size:.72rem"></div>
        <div id="pcList" class="pc-wrap"></div>
      </div>`);
    body.querySelector("[data-close]").onclick=close;
    const q=document.getElementById("pcQ"), list=document.getElementById("pcList"), cnt=document.getElementById("pcCount");
    let cat="الكل", page=0, busy=false, done=false;
    const PAGE=40;

    const rowHTML=f=>`<div class="pc-row" data-id="${f.id}">
        <div class="pc-ic">${f.brand?"🏷":"📦"}</div>
        <div class="pc-nm"><b>${esc(f.name)}</b><small>${esc(f.brand||"")}${f.barcode?" · "+esc(f.barcode):""}</small></div>
        <div class="pc-k">${f.kcal==null?"—":nf(f.kcal)+" kcal"}</div></div>`;

    async function load(reset){
      if(busy||done&&!reset) return; busy=true;
      if(reset){ page=0; done=false; list.innerHTML=""; }
      const from=page*PAGE;
      let sel=sb.from("foods").select("id,name,brand,category,barcode,kcal,unit").not("brand","is",null);
      const term=(q.value||"").trim();
      if(term){
        const safe=term.replace(/[%,()]/g," ");
        if(/^\d{6,14}$/.test(safe)) sel=sel.eq("barcode",safe);
        else sel=sel.ilike("name","%"+safe+"%");
      }
      if(cat!=="الكل") sel=sel.eq("category",cat);
      const { data, error }=await sel.order("brand",{ascending:true}).range(from,from+PAGE-1);
      if(error){ list.insertAdjacentHTML("beforeend",`<div class="hint">مشكلة في التحميل: ${esc(error.message)}</div>`); busy=false; return; }
      const rows=data||[];
      list.insertAdjacentHTML("beforeend", rows.map(rowHTML).join(""));
      list.querySelectorAll(".pc-row").forEach(el=>{
        if(el._wired) return; el._wired=1;
        el.onclick=async()=>{
          const { data:f }=await sb.from("foods").select("*").eq("id",el.dataset.id).single();
          if(f) product(f);
        };
      });
      if(rows.length<PAGE) done=true;
      page++;
      cnt.textContent=done?`${page*PAGE-(PAGE-rows.length)} منتج`:`${page*PAGE}+ منتج · اسحب لتحميل المزيد`;
      busy=false;
    }

    const more=document.createElement("button"); more.className="btn sm ghost pc-more"; more.textContent="تحميل المزيد";
    more.onclick=()=>load(false);
    list.parentNode.appendChild(more);

    let t; q.oninput=()=>{ clearTimeout(t); t=setTimeout(()=>load(true),320); };
    document.querySelectorAll("#pcCats .chip").forEach(b=>b.onclick=()=>{
      cat=b.dataset.cat;
      document.querySelectorAll("#pcCats .chip").forEach(x=>x.setAttribute("aria-pressed", x===b?"true":"false"));
      load(true);
    });
    load(true);
  }

  window.openProductCatalog=browse;

  /* a way in: a button above the food-search box, and a global one the coach screens can call */
  function inject(){
    document.querySelectorAll("#fpQ").forEach(inp=>{
      if(inp.dataset.pc||inp.previousElementSibling&&inp.previousElementSibling.id==="pcOpen") return;
      inp.dataset.pc="1";
      /* the field is the way you search, so it carries the search treatment
         (mf-food.css): real height, magnifier on the leading edge */
      inp.classList.add("mf-search");
      if(/^\s*🔍/.test(inp.placeholder||"")) inp.placeholder=inp.placeholder.replace(/^\s*🔍\s*/,"");
      const b=document.createElement("button");
      b.id="pcOpen"; b.type="button"; b.className="btn sm block mf-cat-open"; b.style.marginTop="8px";
      b.innerHTML="📦 دليل المنتجات — السعرات والمضافات";
      b.onclick=()=>{ close(); browse(); };
      /* voice.js wraps the input in a .vc-row flex line with the mic. A block
         button put inside that line takes the width and the input (flex:1)
         collapses to a sliver — which is how the search bar came out tiny.
         The button goes above the line instead; order is unchanged. */
      const row=inp.closest(".vc-row");
      (row||inp).insertAdjacentElement("beforebegin", b);
    });
  }
  new MutationObserver(()=>inject()).observe(document.body,{childList:true,subtree:true});
  if(document.readyState!=="loading") setTimeout(inject,500); else document.addEventListener("DOMContentLoaded",()=>setTimeout(inject,500));
})();
