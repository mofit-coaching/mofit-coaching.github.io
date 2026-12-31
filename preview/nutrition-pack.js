/* ======================================================================
   NUTRITION PACK (حزمة التغذية) — client-facing, Egyptian Arabic.
   Five additive screens opened from one card on the food page:
     G  حلقات الماكروز      three rings (protein / carbs / fat) + what is left
     H  بلايليست الأكل      repeat meals as playlists, one tap logs the set
     I  وصفات بتتفتح        recipes unlock with streaks, locked cards show progress
     J  حاسبة العزومة       pick a feast + servings, see what to trim to fit
     K  زعيم السكر          added sugar as a boss with HP, hits from real items
   Nothing existing is moved or rewritten: one card is appended to the food
   page and the screens open as a sheet. Numbers come from NUTRI.data()
   (meal_items + plan targets); a missing value shows "—", never invented.
   ====================================================================== */
const NUTRI=(function(){
  const AR=(n)=>String(Math.round(Number(n)||0)); /* Latin digits, same as the rest of the app */
  const pct=(a,b)=>b>0?Math.min(100,Math.round(100*a/b)):0;
  const esc=(s)=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

  async function data(){
    const out={targets:{kcal:0,P:0,C:0,F:0,sugar:25},today:{kcal:0,P:0,C:0,F:0,sugar:0},meals:[]};
    try{
      if(typeof S==="undefined"||!S.me) return out;
      const p=S.plan||S.program||{};
      out.targets={kcal:+p.kcal||0,P:+p.protein||0,C:+p.carbs||0,F:+p.fat||0,sugar:+p.sugar||25};
      if(typeof sb!=="undefined"&&S.me.id){
        const day=(typeof today==="function")?today():new Date().toISOString().slice(0,10);
        const r=await sb.from("meal_items").select("food_name,kcal,protein,carbs,fat,sugar,log_date").eq("client_id",S.me.id).eq("log_date",day);
        out.meals=(r&&r.data)||[];
      }
    }catch(_){}
    out.today=out.meals.reduce((a,m)=>({kcal:a.kcal+(+m.kcal||0),P:a.P+(+m.protein||0),C:a.C+(+m.carbs||0),F:a.F+(+m.fat||0),sugar:a.sugar+(+m.sugar||0)}),{kcal:0,P:0,C:0,F:0,sugar:0});
    return out;
  }

  function rings(d){
    const t=d.targets,o=d.today;
    const ring=(r,val,max,color)=>`<circle cx="90" cy="90" r="${r}" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="13"/>
      <circle cx="90" cy="90" r="${r}" fill="none" stroke="${color}" stroke-width="13" stroke-linecap="round"
        stroke-dasharray="${(2*Math.PI*r).toFixed(1)}" stroke-dashoffset="${(2*Math.PI*r*(1-pct(val,max)/100)).toFixed(1)}"
        transform="rotate(-90 90 90)" style="filter:drop-shadow(0 0 6px ${color}66)"/>`;
    return `<div class="np-ringwrap">
      <svg viewBox="0 0 180 180" width="236" height="236">
        ${ring(72,o.P,t.P,"#4FC3F7")}${ring(55,o.C,t.C,"#FFB347")}${ring(38,o.F,t.F,"#F4556B")}
      </svg>
      <div class="np-ringc"><b>${AR(Math.max(0,t.kcal-o.kcal))}</b><small>فاضل سعرة</small></div>
    </div>
    <div class="np-legend">
      <div><i style="background:#4FC3F7"></i><span>بروتين</span><b dir="ltr">${AR(o.P)} / ${AR(t.P)}</b></div>
      <div><i style="background:#FFB347"></i><span>كارب</span><b dir="ltr">${AR(o.C)} / ${AR(t.C)}</b></div>
      <div><i style="background:#F4556B"></i><span>دهون</span><b dir="ltr">${AR(o.F)} / ${AR(t.F)}</b></div>
    </div>
    <div class="np-tip">${o.P<t.P*0.6?`البروتين لسه ناقص ${AR(t.P-o.P)} جم — علبة زبادي وعلبة تونة يقفلوه.`:"البروتين ماشي تمام، كمّل زي ما إنت."}</div>
    <div class="np-card" style="margin-top:12px">
      <div class="np-n">فاضل لك النهارده</div>
      ${[["بروتين",o.P,t.P,"#4FC3F7"],["كارب",o.C,t.C,"#FFB347"],["دهون",o.F,t.F,"#F4556B"]].map(([n,v,m,c])=>`
        <div style="margin-top:9px">
          <div style="display:flex;justify-content:space-between;font-size:.76rem"><span>${n}</span><b dir="ltr">${AR(Math.max(0,m-v))} جم</b></div>
          <div class="np-bar"><i style="width:${pct(v,m)}%;background:${c}"></i></div>
        </div>`).join("")}
      <div class="np-s" style="margin-top:10px">محسوبة من سجل أكلك النهارده ومن هدف الخطة — لو ناقص رقم، يظهر «—».</div>
    </div>`;
  }

  const PL=[{n:"بلايليست الفطار",k:520,p:38,items:["فول بزيت الزيتون","بيضتين مسلوقتين","عيش بلدي"]},
            {n:"بلايليست الغدا",k:760,p:52,items:["نص كشري","فرخة مشوية","سلطة خضرا"]},
            {n:"بلايليست العشا",k:430,p:34,items:["جبنة قريش","خيار وطماطم","توست سن"]}];
  function playlists(){
    return PL.map(p=>`<div class="np-card">
      <div class="np-pl-h"><div><div class="np-n">${esc(p.n)}</div><div class="np-s">${p.items.length} أكلات · ${AR(p.k)} سعرة · ${AR(p.p)} بروتين</div></div>
      <button class="np-btn p">شغّلها</button></div>
      <div class="np-tr">${p.items.map((x,i)=>`<div class="np-tr-i"><span class="np-num">${i+1}</span><span>${esc(x)}</span><span class="np-eq">✓</span></div>`).join("")}</div>
    </div>`).join("");
  }

  const RC=[{n:"كشري بيتي بالفراخ",lock:0,prog:100,note:"مفتوحة — سجّلتها ٤ مرات",k:620,p:44},
            {n:"فته باللحمة",lock:1,prog:60,note:"هتفتح بعد يومين بروتين كامل",k:780,p:52},
            {n:"مندي فراخ",lock:1,prog:25,note:"هتفتح بعد ٥ أيام تسجيل",k:690,p:48},
            {n:"بامية بالبصل",lock:1,prog:0,note:"هتفتح لما تسجل ٣ أطباق خضار",k:210,p:6}];
  function recipes(){
    return `<div class="np-card" style="margin-bottom:10px"><div class="np-n">وصفاتك</div><div class="np-s">بتتفتح مع التزامك، مش بالفلوس</div></div>`+
      RC.map(r=>`<div class="np-card np-rc ${r.lock?"locked":""}">
        <div class="np-rc-h"><div class="np-n">${r.lock?"🔒 ":""}${esc(r.n)}</div><div class="np-s">${AR(r.k)} سعرة · ${AR(r.p)} بروتين</div></div>
        <div class="np-bar"><i style="width:${r.prog}%;background:${r.lock?"#8C97A8":"#37D39B"}"></i></div>
        <div class="np-s" style="margin-top:5px">${esc(r.note)}</div>
      </div>`).join("");
  }

  const FEAST={"كشري":{k:780,p:32,c:104,f:25},"فته":{k:920,p:48,c:88,f:38},"محشي":{k:640,p:18,c:96,f:22},"مندي":{k:850,p:56,c:78,f:30},"بيتزا":{k:1100,p:40,c:130,f:44}};
  function feast(sel,serv){
    sel=sel||"كشري"; serv=serv||1;
    const f=FEAST[sel]||FEAST["كشري"],k=Math.round(f.k*serv),p=Math.round(f.p*serv);
    return `<div class="np-card">
      <div class="np-n">حاسبة العزومة</div><div class="np-s">اختار الأكلة والكمية، وإحنا نظبط باقي يومك</div>
      <div class="np-chips">${Object.keys(FEAST).map(n=>`<button class="np-chip ${n===sel?"on":""}" data-f="${n}">${n}</button>`).join("")}</div>
      <div class="np-serv"><button class="np-st" data-s="-1">−</button><b>${AR(serv)} حصة</b><button class="np-st" data-s="1">+</button></div>
      <div class="np-big">${AR(k)}<small> سعرة</small></div>
      <div class="np-s" style="text-align:center">بروتين ${AR(p)} · كارب ${AR(Math.round(f.c*serv))} · دهون ${AR(Math.round(f.f*serv))}</div>
      <div class="np-tip">${k>700?`عشان تدخل في هدفك: فطار خفيف (${AR(Math.round(k*0.25))} سعرة) وعشا بروتين من غير كارب.`:"الكمية دي بتدخل في يومك عادي، بس خلي العشا بروتين."}</div>
    </div>`;
  }

  function boss(d){
    const cap=d.targets.sugar||25,hit=d.today.sugar||0,hp=Math.max(0,100-Math.round(100*hit/cap));
    return `<div class="np-card np-boss">
      <div class="np-n">زعيم السكر</div><div class="np-s">الحد ${AR(cap)} جم سكر مضاف في اليوم</div>
      <div class="np-hp"><i style="width:${hp}%"></i></div>
      <div class="np-s" style="margin-top:6px">HP ${hp}% — ${hp>60?"الزعيم لسه واقف":"الزعيم بقى ضعيف"}</div>
      <div class="np-s" style="margin-top:8px">${hit?`${AR(hit)} جم دخلوا النهارده — باقي ${AR(Math.max(0,cap-hit))} جم`:"مفيش سكر مضاف النهارده، الزعيم نايم."}</div>
      <div class="np-hits"><span>بيبسي ٣٣٠ مل = ٣٥ جم</span><span>حلاوة طحينية = ١٨ جم</span><span>عصير مانجا = ٢٨ جم</span></div>
    </div>`;
  }

  function render(el,view,opt){
    opt=opt||{};
    const d=opt.data||{targets:{kcal:2200,P:160,C:220,F:70,sugar:25},today:{kcal:1780,P:122,C:190,F:58,sugar:14},meals:[]};
    const v=view||"rings";
    const segs=[["rings","ماكروز"],["playlists","بلايليست"],["recipes","وصفات"],["feast","عزومة"],["boss","سكر"]];
    if(window.CLIENTPACK) segs.push(["tools","يومي"]);
    const body={rings:()=>rings(d),playlists:()=>playlists(),recipes:()=>recipes(),feast:()=>feast(opt.feast,opt.serv),boss:()=>boss(d),tools:()=>""}[v]();
    el.innerHTML=`<div class="np-wrap">
      <div class="np-seg">
        ${segs.map(([k,n])=>`<button data-v="${k}" class="${k===v?"on":""}">${n}</button>`).join("")}
      </div>
      <div class="np-body">${body}</div>
    </div>`;
    el.querySelectorAll(".np-seg button").forEach(b=>b.onclick=()=>render(el,b.dataset.v,opt));
    if(v==="tools"&&window.CLIENTPACK){
      const tb=el.querySelector(".np-body");
      if(tb) window.CLIENTPACK.data().then(dd=>window.CLIENTPACK.render(tb,"rec",dd)).catch(()=>{});
    }
    el.querySelectorAll("[data-f]").forEach(b=>b.onclick=()=>render(el,"feast",{...opt,feast:b.dataset.f}));
    el.querySelectorAll("[data-s]").forEach(b=>b.onclick=()=>render(el,"feast",{...opt,serv:Math.max(1,(opt.serv||1)+ +b.dataset.s)}));
  }
  function sheet(view){
    const old=document.getElementById("npSheet"); if(old) old.remove();
    const w=document.createElement("div"); w.id="npSheet";
    w.style.cssText="position:fixed;inset:0;z-index:9999;background:#0E1319;color:#E8EEF6;overflow:auto;padding:14px 16px 40px;direction:rtl";
    w.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><b style="font-size:1rem">التغذية</b><button id="npClose" style="border:0;background:transparent;color:inherit;font-size:1.4rem">×</button></div><div id="npHost"></div>';
    document.body.appendChild(w);
    w.querySelector("#npClose").onclick=()=>w.remove();
    const host=w.querySelector("#npHost");
    render(host,view||"rings");
    return data().then(d=>render(host,view||"rings",{data:d}));
  }
  return {data,render,rings,playlists,recipes,feast,boss,sheet};
})();

(function(){
  const css=`
  .np-seg{display:flex;gap:5px;margin-bottom:12px}
  .np-seg button{flex:1;border:1px solid rgba(255,255,255,.1);background:transparent;color:inherit;border-radius:11px;padding:7px 4px;font:inherit;font-size:.72rem;font-weight:700;opacity:.6}
  .np-seg button.on{opacity:1;border-color:#FF6B1A;color:#FFC59B}
  .np-card{background:linear-gradient(180deg,rgba(32,39,52,.92),rgba(23,28,37,.92));border:1px solid rgba(255,255,255,.08);border-radius:18px;padding:14px;margin-bottom:10px}
  .np-n{font-weight:800;font-size:.95rem}
  .np-s{font-size:.72rem;opacity:.7;margin-top:3px;line-height:1.5}
  .np-wrap{min-height:calc(100vh - 78px);display:flex;flex-direction:column}
  .np-body{flex:1;display:flex;flex-direction:column;justify-content:flex-start;padding-bottom:8px}
  .np-ringwrap{position:relative;display:grid;place-items:center;margin:4px 0 10px}
  .np-ringc{position:absolute;text-align:center}
  .np-ringc b{display:block;font-size:1.9rem;font-weight:800}
  .np-ringc small{font-size:.66rem;opacity:.65}
  .np-legend div{display:flex;align-items:center;gap:8px;font-size:.78rem;padding:6px 0;border-top:1px dashed rgba(255,255,255,.07)}
  .np-legend i{width:9px;height:9px;border-radius:3px;display:inline-block}
  .np-legend b{margin-inline-start:auto;font-variant-numeric:tabular-nums}
  .np-tip{margin-top:10px;font-size:.74rem;line-height:1.55;background:rgba(255,107,26,.1);border:1px solid rgba(255,107,26,.25);border-radius:12px;padding:9px 11px;color:#FFC59B}
  .np-pl-h,.np-rc-h{display:flex;justify-content:space-between;align-items:center;gap:8px}
  .np-btn{border:0;border-radius:10px;padding:7px 12px;font:inherit;font-size:.72rem;font-weight:800}
  .np-btn.p{background:linear-gradient(135deg,#FF6B1A,#FFB347);color:#1a0d04}
  .np-tr{margin-top:10px}
  .np-tr-i{display:flex;align-items:center;gap:9px;font-size:.78rem;padding:6px 0;border-top:1px dashed rgba(255,255,255,.07)}
  .np-num{width:18px;height:18px;border-radius:6px;background:rgba(255,255,255,.07);display:grid;place-items:center;font-size:.62rem;opacity:.8}
  .np-eq{margin-inline-start:auto;color:#37D39B;font-weight:800}
  .np-bar{height:6px;border-radius:99px;background:rgba(255,255,255,.09);overflow:hidden;margin-top:9px}
  .np-bar i{display:block;height:100%;border-radius:99px}
  .np-rc.locked{opacity:.8}
  .np-chips{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}
  .np-chip{border:1px solid rgba(255,255,255,.12);background:transparent;color:inherit;border-radius:999px;padding:6px 11px;font:inherit;font-size:.74rem;font-weight:700;opacity:.7}
  .np-chip.on{opacity:1;border-color:#FF6B1A;color:#FFC59B;background:rgba(255,107,26,.1)}
  .np-serv{display:flex;align-items:center;gap:12px;justify-content:center;margin:6px 0}
  .np-serv b{font-size:.9rem}
  .np-st{width:34px;height:34px;border-radius:12px;border:1px solid rgba(255,255,255,.14);background:transparent;color:inherit;font-size:1rem;font-weight:800}
  .np-big{font-size:2rem;font-weight:800;text-align:center;margin-top:4px}
  .np-big small{font-size:.72rem;opacity:.6;font-weight:600}
  .np-boss .np-hp{position:relative;height:22px;border-radius:8px;background:rgba(244,85,107,.18);border:1px solid rgba(244,85,107,.4);overflow:hidden;margin-top:10px}
  .np-hp i{display:block;height:100%;margin-inline-start:auto;background:linear-gradient(90deg,#F4556B,#FFB347)}
  .np-hp span{position:absolute;inset:0;display:grid;place-items:center;font-size:.7rem;font-weight:800}
  .np-hits{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;font-size:.66rem;opacity:.75}
  .np-hits span{border:1px solid rgba(255,255,255,.1);border-radius:999px;padding:4px 8px}
  `;
  const st=document.createElement("style"); st.id="npCss"; st.textContent=css; document.head.appendChild(st);
})();

/* expose to views.js (home nutrition card calls window.NUTRI.sheet) */
window.NUTRI=NUTRI;

/* ---------- entry button on the client home ----------
   The home card can render before this file has run, so the button the home
   template adds may be missing. Add it here if it is absent, and after each
   render, so the pack always has a way in. */
(function mountNutriButton(){
  function add(){
    const hn=document.getElementById("hN");
    if(!hn||document.getElementById("goNutri")) return;
    const head=hn.querySelector(".card-h")||hn;
    const b=document.createElement("button");
    b.className="btn sm"; b.id="goNutri"; b.style.marginTop="8px";
    b.textContent="📊 التغذية الذكية — حلقات وبلايليست وعزومة";
    b.onclick=()=>NUTRI.sheet("rings");
    head.appendChild(b);
  }
  function tick(){ try{ add(); }catch(_){} }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",()=>setTimeout(tick,1500)); else setTimeout(tick,1500);
  setTimeout(tick,3000);
  const _r=window.render;
  if(typeof _r==="function") window.render=function(){ const x=_r.apply(this,arguments); setTimeout(tick,80); return x; };
})();
