/* ======================================================================
   MOFIT MUSCLE MAP (mmap2-*) - Neon Night weekly muscle map for the
   client Home. Pure wrapper: the volume comes from the client's OWN
   planned program (muscleVol over S.program, same math the day cards
   use), drawn with the app's existing anatomySVG figure. Nothing is
   measured and the program is never touched. Self-mounts after #hReady;
   views.js is not edited.
   ====================================================================== */
(function(){
if(window.__mofitMuscleMap) return; window.__mofitMuscleMap=1;

const st=document.createElement("style"); st.setAttribute("data-mmap2","1"); st.textContent=`
.mmap2-card{border-radius:22px;padding:18px 16px;margin-bottom:14px;position:relative;overflow:hidden;
  background:radial-gradient(120% 60% at 50% 0,#1b1308 0,#0a0e18 55%,#05070d 100%);
  border:1px solid rgba(255,160,80,.28);
  box-shadow:0 18px 44px -22px rgba(0,0,0,.85),inset 0 0 0 1px rgba(255,140,40,.05)}
.mmap2-card:before{content:"";position:absolute;inset:-40% -20% auto;height:70%;pointer-events:none;
  background:radial-gradient(50% 60% at 50% 0,rgba(255,140,40,.14),transparent 70%)}
.mmap2-eye{display:inline-block;direction:ltr;font:800 9.5px/1 Outfit,system-ui,sans-serif;letter-spacing:.22em;
  color:rgba(255,178,102,.75);margin-bottom:5px}
.mmap2-h{display:flex;align-items:center;gap:10px;margin-bottom:10px;position:relative}
.mmap2-h .ic{flex:none;width:40px;height:40px;border-radius:13px;display:grid;place-items:center;font-size:1.1rem;
  background:linear-gradient(145deg,rgba(255,107,26,.25),rgba(255,179,71,.08));color:#FFB35C;
  box-shadow:inset 0 0 0 1px rgba(255,160,80,.35),0 0 18px -4px rgba(255,140,40,.45)}
.mmap2-h h2{margin:0;font:700 15.5px/1.3 Outfit,system-ui,sans-serif;color:#F4F7FE}
.mmap2-h small{display:block;font-weight:500;font-size:11px;color:#9AA7C2;margin-top:2px}
.mmap2-body{display:flex;gap:12px;align-items:center;position:relative}
.mmap2-fig{flex:none;width:52%;max-width:210px}
.mmap2-fig svg{width:100%;height:auto;display:block}
.mmap2-side{flex:1;min-width:0;display:grid;gap:7px}
.mmap2-row{display:flex;align-items:center;gap:8px;padding:7px 10px;border-radius:12px;
  background:rgba(10,14,24,.55);border:1px solid rgba(148,163,196,.14)}
.mmap2-row i{flex:none;width:9px;height:9px;border-radius:50%;box-shadow:0 0 8px 0 currentColor}
.mmap2-row span{flex:1;font-size:12px;font-weight:600;color:#B9C4DC}
.mmap2-row b{font:800 13px/1 Anton,Outfit,system-ui,sans-serif;color:#FFE9C7;text-shadow:0 0 10px rgba(255,150,50,.35)}
.mmap2-total{margin-top:10px;font-size:11.5px;color:#9AA7C2;position:relative}
.mmap2-total b{color:#FFD9AE}
.mmap2-note{margin:9px 0 0;font-size:10.5px;line-height:1.75;color:#66738F;position:relative}
`;
if(!document.querySelector("style[data-mmap2]")) document.head.appendChild(st);

function volWeek(){
  const prog=(typeof S!=="undefined"&&S&&S.program)||[];
  if(!prog.length||typeof muscleVol!=="function") return null;
  const v=muscleVol(prog.map(e=>[e.name,e.sets]));
  return Object.keys(v).length? v : null;
}
function cardHTML(){
  const vol=volWeek(); if(!vol||!window.anatomySVG) return "";
  const prog=S.program||[];
  const totSets=prog.reduce((a,e)=>a+(+e.sets||0),0);
  const rows=Object.entries(vol).sort((a,b)=>b[1]-a[1]).slice(0,5)
    .map(([m,v])=>`<div class="mmap2-row"><i style="background:${mColor(m)};color:${mColor(m)}"></i><span>${m}</span><b>${v}</b></div>`).join("");
  return `<div class="mmap2-card">
    <div class="mmap2-h"><div class="ic">🗺️</div><div><span class="mmap2-eye">MUSCLE MAP</span><h2>خريطة عضلات الأسبوع<small>برنامجك المخطط بيستهدف إيه، على جسمك</small></h2></div></div>
    <div class="mmap2-body">
      <div class="mmap2-fig">${anatomySVG(vol,{dark:true})}</div>
      <div class="mmap2-side">${rows}</div>
    </div>
    <p class="mmap2-total">الأسبوع ده: <b>${prog.length} تمرين</b> · <b>${totSets} مجموعة</b> موزعة على ${Object.keys(vol).length} مجموعات عضلية.</p>
    <p class="mmap2-note">الخريطة محسوبة من تمارين ومجموعات برنامجك المخطط من الكوتش، مش قياس لمجهودك الفعلي، وبتتحدث أول ما البرنامج يتغير.</p>
  </div>`;
}
function mount(){
  const rdy=document.getElementById("hReady"); if(!rdy||!rdy.isConnected) return;
  if(typeof S==="undefined"||!S||S.me?.role!=="client") return;
  const html=cardHTML();
  let host=document.getElementById("hMuscleMap");
  if(!html){ if(host) host.remove(); return; }
  if(!host){ host=document.createElement("div"); host.id="hMuscleMap"; rdy.insertAdjacentElement("afterend",host); }
  if(host.innerHTML!==html) host.innerHTML=html;
}
/* re-mount whenever the home re-renders the readiness card */
let mo=null;
function arm(){
  const rdy=document.getElementById("hReady");
  if(!rdy) return;
  mount();
  if(mo) mo.disconnect();
  mo=new MutationObserver(()=>mount());
  mo.observe(rdy,{childList:true});
}
window.muscleMapMount=arm;
if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",arm); else arm();
/* the app renders Home after login/data load, long after script parse */
let tries=0; const iv=setInterval(()=>{ if(document.getElementById("hReady")||++tries>40){ arm(); if(document.getElementById("hReady")) clearInterval(iv); } },1000);
})();
