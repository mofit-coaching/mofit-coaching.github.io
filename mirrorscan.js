/* ======================================================================
   MOFIT MIRROR SCAN (ms-*) - Neon Night before/after progress scanner.
   Picks the client's EARLIEST and LATEST archived progress photo of the
   same pose (progress_photos + private "archive" bucket, signed URLs,
   same read pattern as photos.js) and puts them in the app's own
   .pp-cmp compare slider inside a Neon scanner frame, with the days
   between and the weight change between first and latest body log.
   Read-only. Uses the app's global bindCmp (photos.js) for the drag +
   intro wobble, and ba-slider.js glides it. Hides with no photos; one
   photo shows a single view with an honest hint. Self-mounts on the
   client Home after the Body Blueprint card; views.js untouched.
   ====================================================================== */
(function(){
if(window.__mofitMirrorScan) return; window.__mofitMirrorScan=1;

const st=document.createElement("style"); st.setAttribute("data-ms","1"); st.textContent=`
.ms-card{border-radius:22px;padding:18px 16px;margin-bottom:14px;position:relative;overflow:hidden;
  background:radial-gradient(120% 60% at 50% 0,#160f08 0,#0a0e18 55%,#05070d 100%);
  border:1px solid rgba(255,160,80,.28);
  box-shadow:0 18px 44px -22px rgba(0,0,0,.85),inset 0 0 0 1px rgba(255,140,40,.05)}
.ms-eye{display:inline-block;direction:ltr;font:800 9.5px/1 Outfit,system-ui,sans-serif;letter-spacing:.22em;color:rgba(255,178,102,.75);margin-bottom:5px}
.ms-h{display:flex;align-items:center;gap:10px;margin-bottom:12px;position:relative}
.ms-h .ic{flex:none;width:40px;height:40px;border-radius:13px;display:grid;place-items:center;font-size:1.1rem;
  background:linear-gradient(145deg,rgba(255,107,26,.25),rgba(255,179,71,.08));color:#FFB35C;
  box-shadow:inset 0 0 0 1px rgba(255,160,80,.35),0 0 18px -4px rgba(255,140,40,.45)}
.ms-h h2{margin:0;font:700 15.5px/1.3 Outfit,system-ui,sans-serif;color:#F4F7FE}
.ms-h small{display:block;font-weight:500;font-size:11px;color:#9AA7C2;margin-top:2px}
.ms-frame{position:relative;border-radius:18px;padding:8px;background:rgba(10,14,24,.6);
  border:1px solid rgba(255,160,80,.3);overflow:hidden}
.ms-frame:before,.ms-frame:after{content:"";position:absolute;width:22px;height:22px;pointer-events:none;z-index:3;
  border:2.5px solid #FF8A2A;filter:drop-shadow(0 0 6px rgba(255,140,40,.7))}
.ms-frame:before{top:12px;inset-inline-start:12px;border-bottom:none;border-inline-end:none;border-start-start-radius:8px}
.ms-frame:after{bottom:12px;inset-inline-end:12px;border-top:none;border-inline-start:none;border-end-end-radius:8px}
.ms-scan{position:absolute;inset-inline:8px;height:38px;top:-40px;z-index:2;pointer-events:none;
  background:linear-gradient(180deg,transparent,rgba(56,189,248,.18) 55%,rgba(125,211,252,.5));
  border-bottom:2px solid rgba(125,211,252,.8);filter:drop-shadow(0 2px 8px rgba(56,189,248,.6));
  animation:ms-sweep 3.8s ease-in-out infinite}
@keyframes ms-sweep{0%,15%{top:-44px}55%,70%{top:calc(100% - 2px)}100%{top:-44px}}
@media (prefers-reduced-motion:reduce){.ms-scan{animation:none;display:none}}
.ms-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin-top:11px;position:relative}
.ms-stat{background:rgba(148,163,196,.07);border:1px solid rgba(148,163,196,.16);border-radius:13px;
  padding:9px 6px;text-align:center}
.ms-stat b{display:block;font:800 15px/1.15 Outfit,system-ui,sans-serif;color:#F4F7FE;direction:ltr}
.ms-stat small{font-size:10px;color:#9AA7C2}
.ms-hint2{margin:9px 0 0;font-size:11px;color:#9AA7C2;text-align:center;position:relative}
.ms-note{margin:11px 0 0;font-size:10.5px;line-height:1.75;color:#66738F;position:relative}
`;
if(!document.querySelector("style[data-ms]")) document.head.appendChild(st);

const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const fmtD=d=>{ try{ return (typeof dayAr!=="undefined")?dayAr(d):d; }catch(e){ return d; } };
const poseL=p=>((typeof POSE_L!=="undefined"&&POSE_L[p])||"صورة");
const dragSvg='<svg viewBox="0 0 24 24"><path d="M8 7l-5 5 5 5M16 7l5 5-5 5"/></svg>';
const days=(a,b)=>Math.round((new Date(b)-new Date(a))/864e5);

async function loadPhotos(){
  if(typeof sb==="undefined"||typeof S==="undefined"||!S||!S.client) return [];
  try{
    const {data}=await sb.from("progress_photos").select("*").eq("client_id",S.client.id).order("taken_on");
    const rows=data||[];
    await Promise.all(rows.map(async r=>{
      try{ const {data:u}=await sb.storage.from("archive").createSignedUrl(r.archive_path,3600); r.img=u?.signedUrl||""; }catch(e){ r.img=""; }
    }));
    return rows.filter(r=>r.img);
  }catch(e){ return []; }
}
async function weightDelta(){
  try{
    const {data}=await sb.from("body_logs").select("week,weight").eq("client_id",S.client.id).order("week",{ascending:true});
    const w=(data||[]).filter(r=>r.weight);
    if(w.length<2) return null;
    return +(+w[w.length-1].weight-+w[0].weight).toFixed(1);
  }catch(e){ return null; }
}

function pickPair(rows){
  const byPose={};
  rows.forEach(r=>{ (byPose[r.pose]=byPose[r.pose]||[]).push(r); });
  let best=null;
  Object.values(byPose).forEach(list=>{
    if(list.length<2) return;
    const a=list[0], b=list[list.length-1], spread=days(a.taken_on,b.taken_on);
    if(spread>0&&(!best||spread>best.spread)) best={a,b,spread};
  });
  return best;
}

function render(host,rows,wd){
  if(!rows.length){ host.style.display="none"; return; }
  host.style.display="";
  const pair=pickPair(rows);
  let inner="",stats="";
  if(pair){
    inner=`<div class="pp-cmp ms-cmp" tabindex="-1">
      <div class="lay bef"><img src="${esc(pair.a.img)}" alt="قبل"></div>
      <div class="lay aft"><img src="${esc(pair.b.img)}" alt="بعد"></div>
      <span class="tag b">قبل · ${esc(poseL(pair.a.pose))}</span><span class="tag a">بعد · ${esc(poseL(pair.b.pose))}</span>
      <div class="hd" role="slider" tabindex="0" aria-label="قارن قبل وبعد" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50"><i>${dragSvg}</i></div>
    </div>`;
    stats=`<div class="ms-stats">
      <div class="ms-stat"><b>${pair.spread}</b><small>يوم بين الصورتين</small></div>
      <div class="ms-stat"><b>${rows.length}</b><small>صورة في الأرشيف</small></div>
      <div class="ms-stat"><b>${wd==null?"—":(wd>0?"+":"")+wd}</b><small>كجم فرق الوزن${wd==null?" (غير مسجل)":""}</small></div>
    </div>
    <p class="ms-hint2">اسحب الخط يمين وشمال وقارن ${esc(fmtD(pair.a.taken_on))} ← ${esc(fmtD(pair.b.taken_on))}</p>`;
  }else{
    const r=rows[rows.length-1];
    inner=`<div class="pp-cmp ms-cmp"><div class="lay bef"><img src="${esc(r.img)}" alt="صورة التقدم"></div>
      <span class="tag b">${esc(poseL(r.pose))} · ${esc(fmtD(r.taken_on))}</span></div>`;
    stats=`<p class="ms-hint2">ضيف صورة تانية بنفس الوضعية بعد فترة والميرور سكان هيقارنهم جنب بعض 💪</p>`;
  }
  host.innerHTML=`<div class="ms-card">
    <div class="ms-h"><div class="ic">🪞</div><div><span class="ms-eye">MIRROR SCAN</span><h2>ميرور سكان<small>أول صورة وآخر صورة بنفس الوضعية</small></h2></div></div>
    <div class="ms-frame"><div class="ms-scan"></div>${inner}</div>
    ${stats}
    <p class="ms-note">صورك خاصة بيك وبتتعرض من حسابك بس. المقارنة الأصدق بتبقى بنفس الوضعية والإضاءة والوقت من اليوم.</p>
  </div>`;
  const cmp=host.querySelector(".pp-cmp .hd")?host.querySelector(".pp-cmp"):null;
  if(cmp&&typeof bindCmp==="function") try{ bindCmp(cmp); }catch(e){}
}

async function mount(){
  if(typeof S==="undefined"||!S||S.me?.role!=="client") return;
  const anchor=document.getElementById("hBlueprint")||document.getElementById("hAskStudy")||document.getElementById("hMuscleMap")||document.getElementById("hReady");
  if(!anchor||!anchor.isConnected) return;
  let host=document.getElementById("hMirrorScan");
  if(!host){ host=document.createElement("div"); host.id="hMirrorScan"; anchor.insertAdjacentElement("afterend",host); }
  if(host.dataset.loaded) return;
  host.dataset.loaded="1";
  const [rows,wd]=await Promise.all([loadPhotos(),weightDelta()]);
  render(host,rows,wd);
}
let mo=null;
function arm(){
  const rdy=document.getElementById("hReady");
  if(!rdy) return;
  mount();
  if(mo) mo.disconnect();
  mo=new MutationObserver(()=>{ const h=document.getElementById("hMirrorScan"); if(!h||!h.dataset.loaded) mount(); });
  mo.observe(rdy,{childList:true});
}
window.mirrorScanMount=arm;
if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",arm); else arm();
let tries=0; const iv=setInterval(()=>{ if(document.getElementById("hReady")||++tries>40){ arm(); if(document.getElementById("hReady")) clearInterval(iv); } },1000);
})();
