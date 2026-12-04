/* ======================================================================
   MOFIT BODY BLUEPRINT (bb-*) - Neon Night schematic of the client's body
   drawn ONLY from real logged measurements (body_logs). Front wireframe
   on dark navy with glowing dimension callouts: chest / waist / hips /
   arm / thigh, each with change since the baseline log. Weight and body
   fat shown when logged. No invented numbers: with no measurements the
   card says so and hides. Read-only (one body_logs select, like twin.js
   reads set_logs). Self-mounts on the client Home after the Ask the
   Study card; views.js untouched.
   ====================================================================== */
(function(){
if(window.__mofitBodyBlueprint) return; window.__mofitBodyBlueprint=1;

const st=document.createElement("style"); st.setAttribute("data-bb","1"); st.textContent=`
.bb-card{border-radius:22px;padding:18px 16px;margin-bottom:14px;position:relative;overflow:hidden;
  background:radial-gradient(120% 60% at 50% 0,#0a1420 0,#070c16 55%,#05070d 100%);
  border:1px solid rgba(96,200,255,.25);
  box-shadow:0 18px 44px -22px rgba(0,0,0,.85),inset 0 0 0 1px rgba(96,200,255,.05)}
.bb-card:before{content:"";position:absolute;inset:0;pointer-events:none;opacity:.5;
  background-image:linear-gradient(rgba(96,200,255,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(96,200,255,.06) 1px,transparent 1px);
  background-size:22px 22px}
.bb-eye{display:inline-block;direction:ltr;font:800 9.5px/1 Outfit,system-ui,sans-serif;letter-spacing:.22em;color:rgba(125,211,252,.75);margin-bottom:5px}
.bb-h{display:flex;align-items:center;gap:10px;margin-bottom:10px;position:relative}
.bb-h .ic{flex:none;width:40px;height:40px;border-radius:13px;display:grid;place-items:center;font-size:1.1rem;
  background:linear-gradient(145deg,rgba(56,189,248,.25),rgba(125,211,252,.08));color:#7DD3FC;
  box-shadow:inset 0 0 0 1px rgba(96,200,255,.35),0 0 18px -4px rgba(56,189,248,.45)}
.bb-h h2{margin:0;font:700 15.5px/1.3 Outfit,system-ui,sans-serif;color:#F4F7FE}
.bb-h small{display:block;font-weight:500;font-size:11px;color:#9AA7C2;margin-top:2px}
.bb-grid{display:grid;grid-template-columns:150px 1fr;gap:10px;align-items:center;position:relative}
.bb-fig{width:150px;margin-inline:auto;display:block}
.bb-dims{display:flex;flex-direction:column;gap:6px}
.bb-dim{display:flex;align-items:baseline;justify-content:space-between;gap:8px;background:rgba(56,189,248,.06);
  border:1px solid rgba(96,200,255,.18);border-radius:11px;padding:7px 11px}
.bb-dim .l{font:600 11.5px/1 Outfit,system-ui,sans-serif;color:#AEB9D4}
.bb-dim .v{font:800 13px/1 Outfit,system-ui,sans-serif;color:#EAF6FF;direction:ltr}
.bb-dim .v small{font-weight:500;font-size:9.5px;color:#7DD3FC}
.bb-delta{font:700 10px/1 Outfit,system-ui,sans-serif;padding:3px 7px;border-radius:999px;direction:ltr;flex:none}
.bb-delta.down{background:rgba(6,78,59,.4);color:#6EE7B7;border:1px solid rgba(52,211,153,.35)}
.bb-delta.up{background:rgba(69,26,3,.5);color:#FDBA74;border:1px solid rgba(255,140,40,.35)}
.bb-meta{display:flex;gap:14px;justify-content:center;margin-top:11px;position:relative}
.bb-meta .m{text-align:center}
.bb-meta .m b{font:800 17px/1 Outfit,system-ui,sans-serif;color:#EAF6FF;direction:ltr;display:block}
.bb-meta .m small{font-size:10px;color:#9AA7C2}
.bb-note{margin:11px 0 0;font-size:10.5px;line-height:1.75;color:#66738F;position:relative}
.bb-wire{fill:none;stroke:#38BDF8;stroke-width:1.6;stroke-linejoin:round;filter:drop-shadow(0 0 5px rgba(56,189,248,.55))}
.bb-dimline{stroke:rgba(125,211,252,.5);stroke-width:.7;stroke-dasharray:3 3}
.bb-dimtxt{fill:#7DD3FC;font:600 8px Outfit,system-ui,sans-serif}
.bb-hot{fill:rgba(255,140,40,.35);stroke:#FF8A2A;stroke-width:1}
`;
if(!document.querySelector("style[data-bb]")) document.head.appendChild(st);

const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const fmt=(n,d)=>{ const x=+n; if(!isFinite(x)) return "-"; return x.toFixed(d==null?1:d).replace(/\.0$/,""); };
const REF={neck:38,chest:100,waist:85,hips:98,arm:33,thigh:55};
const clampS=v=>Math.min(1.3,Math.max(.78,v));

function figureSVG(cur,vol){
  const g=k=>clampS((+cur[k]||REF[k])/REF[k]);
  const nC=g("chest"),nW=g("waist"),nH=g("hips"),nA=g("arm"),nT=g("thigh");
  const cx=75;
  const chestW=36*nC,waistW=27*nW,hipW=36*nH,armW=6.5*nA,thighW=8.5*nT;
  const hot=m=>vol&&vol[m]?"hot":"";
  return `<svg viewBox="0 0 150 230" class="bb-fig" role="img" aria-label="مخطط جسمك من قياساتك">
    <circle class="bb-wire" cx="${cx}" cy="18" r="11"/>
    <path class="bb-wire" d="M ${cx-7} 30 L ${cx+7} 30 L ${cx+9} 40 L ${cx-9} 40 Z"/>
    <path class="bb-wire ${hot("صدر")}" d="M ${cx-chestW} 46 Q ${cx} 40 ${cx+chestW} 46 L ${cx+waistW} 84 Q ${cx+waistW+2} 94 ${cx+hipW} 102 L ${cx+hipW} 110 L ${cx-hipW} 110 L ${cx-hipW} 102 Q ${cx-waistW-2} 94 ${cx-waistW} 84 Z"/>
    <path class="bb-wire ${hot("باي")}" d="M ${cx-chestW-3} 48 q ${-armW} 4 ${-armW-2} 18 l 1 30 q 0 6 ${armW*.8} 6 q ${armW*.7} 0 ${armW*.7-1.5} -7 l -1.5-29 q .6-14 ${armW+4} -18 Z"/>
    <path class="bb-wire ${hot("تراي")}" d="M ${cx+chestW+3} 48 q ${armW} 4 ${armW+2} 18 l -1 30 q 0 6 ${-armW*.8} 6 q ${-armW*.7} 0 ${-armW*.7+1.5} -7 l 1.5-29 q -.6-14 ${-armW-4} -18 Z"/>
    <path class="bb-wire ${hot("أمامية")}" d="M ${cx-hipW+3} 110 L ${cx-5} 110 L ${cx-6} 176 q 0 6 ${-thighW*.8} 6 q ${-thighW*.75} 0 ${-thighW*.75} -7 L ${cx-thighW-4} 116 Z"/>
    <path class="bb-wire" d="M ${cx+hipW-3} 110 L ${cx+5} 110 L ${cx+6} 176 q 0 6 ${thighW*.8} 6 q ${thighW*.75} 0 ${thighW*.75} -7 L ${cx+thighW+4} 116 Z"/>
    <path class="bb-wire" d="M ${cx-thighW-1} 190 l -2 30 h 8 l 1-30 Z"/>
    <path class="bb-wire" d="M ${cx+thighW+1} 190 l 2 30 h -8 l -1-30 Z"/>
    <line class="bb-dimline" x1="${cx-chestW-14}" y1="46" x2="${cx-chestW-4}" y2="46"/><text class="bb-dimtxt" x="${cx-chestW-16}" y="49" text-anchor="end">صدر</text>
    <line class="bb-dimline" x1="${cx+waistW+4}" y1="84" x2="${cx+waistW+16}" y2="84"/><text class="bb-dimtxt" x="${cx+waistW+18}" y="87">وسط</text>
    <line class="bb-dimline" x1="${cx-hipW-14}" y1="106" x2="${cx-hipW-4}" y2="106"/><text class="bb-dimtxt" x="${cx-hipW-16}" y="109" text-anchor="end">أرداف</text>
    <line class="bb-dimline" x1="${cx+thighW+8}" y1="150" x2="${cx+thighW+20}" y2="150"/><text class="bb-dimtxt" x="${cx+thighW+22}" y="153">فخذ</text>
  </svg>`;
}

function dimRow(label,val,unit,delta){
  if(!val) return "";
  let d="";
  if(delta){ const down=delta<0;
    d=`<span class="bb-delta ${down?"down":"up"}">${delta>0?"+":"-"}${fmt(Math.abs(delta))}</span>`; }
  return `<div class="bb-dim"><span class="l">${esc(label)}</span><span class="v">${fmt(val)} <small>${unit}</small></span>${d}</div>`;
}

async function loadLogs(){
  if(typeof sb==="undefined"||typeof S==="undefined"||!S||!S.client) return [];
  try{
    const {data}=await sb.from("body_logs").select("*").eq("client_id",S.client.id).order("week",{ascending:true});
    return data||[];
  }catch(e){ return []; }
}

function render(host,rows){
  const logs=rows.filter(r=>r&&(r.weight||r.chest||r.waist||r.arm||r.thigh||r.hips));
  if(!logs.length){ host.style.display="none"; return; }
  host.style.display="";
  const base=logs.find(r=>r.week===0)||logs[0];
  const cur=logs[logs.length-1];
  const dd=k=>(base&&cur&&base[k]&&cur[k]&&base!==cur)?(+cur[k]-+base[k]):0;
  host.innerHTML=`<div class="bb-card">
    <div class="bb-h"><div class="ic">📐</div><div><span class="bb-eye">BODY BLUEPRINT</span><h2>مخطط جسمك<small>بيترسم من قياساتك المسجلة بس${cur.log_date?" · آخر قياس "+"<bdi dir=\"ltr\">"+esc(cur.log_date)+"</bdi>":""}</small></h2></div></div>
    <div class="bb-grid">
      ${figureSVG(cur)}
      <div class="bb-dims">
        ${dimRow("الصدر",cur.chest,"سم",dd("chest"))}
        ${dimRow("الوسط",cur.waist,"سم",dd("waist"))}
        ${dimRow("الأرداف",cur.hips,"سم",dd("hips"))}
        ${dimRow("الذراع",cur.arm,"سم",dd("arm"))}
        ${dimRow("الفخذ",cur.thigh,"سم",dd("thigh"))}
      </div>
    </div>
    ${(cur.weight||cur.bodyfat)?`<div class="bb-meta">
      ${cur.weight?`<div class="m"><b>${fmt(cur.weight)}</b><small>كجم وزن</small></div>`:""}
      ${cur.bodyfat?`<div class="m"><b>${fmt(cur.bodyfat)}%</b><small>دهون</small></div>`:""}
    </div>`:""}
    <p class="bb-note">الشكل رسم توضيحي بمقياس من قياساتك الحقيقية، مش صورة لجسمك. سجّل قياساتك كل أسبوع والمخطط هيتحدّث معاها.</p>
  </div>`;
}

let booted=false;
async function mount(){
  if(typeof S==="undefined"||!S||S.me?.role!=="client") return;
  const anchor=document.getElementById("hAskStudy")||document.getElementById("hMuscleMap")||document.getElementById("hReady");
  if(!anchor||!anchor.isConnected) return;
  let host=document.getElementById("hBlueprint");
  if(!host){ host=document.createElement("div"); host.id="hBlueprint"; anchor.insertAdjacentElement("afterend",host); }
  if(host.dataset.loaded) return;
  host.dataset.loaded="1";
  const rows=await loadLogs();
  render(host,rows);
}
let mo=null;
function arm(){
  const rdy=document.getElementById("hReady");
  if(!rdy) return;
  mount();
  if(mo) mo.disconnect();
  mo=new MutationObserver(()=>{ const h=document.getElementById("hBlueprint"); if(h&&!h.dataset.loaded) mount(); else if(!h) mount(); });
  mo.observe(rdy,{childList:true});
}
window.bodyBlueprintMount=arm;
if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",arm); else arm();
let tries=0; const iv=setInterval(()=>{ if(document.getElementById("hReady")||++tries>40){ arm(); if(document.getElementById("hReady")) clearInterval(iv); } },1000);
})();
