/* ======================================================================
   MOFIT OFFLINE (20261225-offline3)
   Real offline support for the client app, in four parts:
     1. a durable store (IndexedDB, mirrored in localStorage) for the last
        known data and for the queue of writes made with no network
     2. instant opens: every screen reads its last saved copy first and only
        waits for the network when there is a network to wait for
     3. an Arabic state line the client can always trust: offline, and how
        many things are still waiting to be sent
     4. conflicts kept, never overwritten silently
   Nothing here changes the look of a screen: the bar is one thin strip that
   only exists while the app is offline or has something waiting to send.
   ====================================================================== */
(function(){
"use strict";
if(window.MFOFF) return;

/* No network: there is nothing to load, so the opening screen and the stage loader
   have nothing to cover. They step aside and the app paints straight away. */
try{
  if(navigator.onLine===false){
    window.__mfFast=1;
    document.documentElement.classList.add("mf-fast");
    /* the opening screen is in index.html, which a phone may still be serving from an older
       cache: hide it from here too, so the rule travels with the code that knows it is offline */
    var fs=document.createElement("style"); fs.id="mf-fast-css";
    fs.textContent="html.mf-fast #boot{animation:none!important;opacity:0!important;visibility:hidden!important;pointer-events:none}";
    (document.head||document.documentElement).appendChild(fs);
  }
}catch(e){}

/* ---------- 1. durable store ---------- */
/* Two stores on purpose: localStorage is synchronous, so a screen can read its
   last copy without waiting for anything (that is what makes the open instant);
   IndexedDB is the durable copy, written on every change, and it is what puts
   the data back if the browser ever clears localStorage. iOS evicts both for a
   site that is not on the home screen; an installed app keeps them. */
const IDB_NAME="mofit-offline", IDB_VER=1, IDB_STORE="kv", LS="mofit_off_", KEYLIST="mofit_off_keys";
let _db=null,_dbp=null;
function db(){
  if(_db) return Promise.resolve(_db);
  if(_dbp) return _dbp;
  _dbp=new Promise(res=>{
    try{
      if(!window.indexedDB) return res(null);
      const r=indexedDB.open(IDB_NAME,IDB_VER);
      r.onupgradeneeded=()=>{ const d=r.result; if(!d.objectStoreNames.contains(IDB_STORE)) d.createObjectStore(IDB_STORE); };
      r.onsuccess=()=>{ _db=r.result; res(_db); };
      r.onerror=()=>res(null); r.onblocked=()=>res(null);
    }catch(e){ res(null); }
  });
  return _dbp;
}
function idbPut(k,v){ db().then(d=>{ if(!d) return; try{ const t=d.transaction(IDB_STORE,"readwrite"); t.objectStore(IDB_STORE).put(v,k); }catch(e){} }); }
function idbGet(k){ return db().then(d=>new Promise(res=>{ if(!d) return res(null);
  try{ const t=d.transaction(IDB_STORE,"readonly"), q=t.objectStore(IDB_STORE).get(k); q.onsuccess=()=>res(q.result||null); q.onerror=()=>res(null); }catch(e){ res(null); } })); }
function idbDel(k){ db().then(d=>{ if(!d) return; try{ const t=d.transaction(IDB_STORE,"readwrite"); t.objectStore(IDB_STORE).delete(k); }catch(e){} }); }
function lsRaw(k){ try{ return localStorage.getItem(LS+k); }catch(e){ return null; } }
function lsSet(k,v){ try{ localStorage.setItem(LS+k,v); }catch(e){} }
function lsDel(k){ try{ localStorage.removeItem(LS+k); }catch(e){} }
function keyList(){ try{ return JSON.parse(localStorage.getItem(KEYLIST)||"[]")||[]; }catch(e){ return []; } }
function keyAdd(k){ const l=keyList(); if(l.indexOf(k)<0){ l.push(k); try{ localStorage.setItem(KEYLIST,JSON.stringify(l.slice(-60))); }catch(e){} } }

/* put / get a cached value. Shape on the wire: {t:timestamp, d:data} */
function put(k,v){
  const rec={t:Date.now(),d:v};
  try{ lsSet(k,JSON.stringify(rec)); }catch(e){}
  idbPut(k,rec); keyAdd(k);
  return rec;
}
function get(k){
  const raw=lsRaw(k); if(raw){ try{ const o=JSON.parse(raw); if(o&&typeof o.t==="number") return o; }catch(e){} }
  return null;
}
function at(k){ const o=get(k); return o?o.t:0; }
/* newest save across everything cached (the "آخر تحديث" the client reads) */
function newest(){
  let t=0; keyList().forEach(k=>{ const x=at(k); if(x>t) t=x; }); return t||0;
}
/* On boot: put back anything the browser dropped from localStorage but IndexedDB still has. */
function hydrate(){
  return Promise.all(keyList().map(k=>lsRaw(k)?null:idbGet(k).then(o=>{ if(o&&typeof o.t==="number"){ try{ lsSet(k,JSON.stringify(o)); }catch(e){} } }))).catch(()=>{});
}
/* Ask the browser to keep this data. On Android it is granted silently; on iOS a
   home-screen app is already exempt from the 7-day eviction, a Safari tab is not. */
function persist(){
  try{ if(navigator.storage&&navigator.storage.persist&&!localStorage.getItem("mofit_off_persist")){ localStorage.setItem("mofit_off_persist","1"); navigator.storage.persist().catch(()=>{}); } }catch(e){}
}

/* ---------- 2. reads: cached first, network only when there is one ---------- */
const isOff=()=>{ try{ return navigator.onLine===false; }catch(e){ return false; } };
/* offQuery: the one way a screen reads data now.
   - offline: the last saved copy, immediately, no waiting at all
   - online: the network with a ceiling; a slow or failed answer falls back to
     the saved copy instead of holding the screen */
async function offQuery(key,run,ms){
  const hit=get(key);
  /* Jan 2: an empty answer and a failed answer are two different things. Before this, a read that
     went offline or missed its window came back as {data:[],error:null}, and the screens drew
     «الكوتش لسه بيجهّز» over a plan that was live all along. Now the miss carries a reason, so a
     screen can say "no connection, try again" instead of inventing a state. */
  const miss=(why)=>({data:(hit&&hit.d)||[],error:{message:why==="offline"?"مفيش نت":"الاتصال بطيء",code:why},
    failed:true,offline:why==="offline",cachedAt:hit?hit.t:0,stale:!!hit});
  if(isOff()) return miss("offline");
  let r=null;
  try{
    r=await Promise.race([Promise.resolve(run()).then(x=>x,()=>null),new Promise(res=>setTimeout(()=>res(null),ms||6000))]);
  }catch(e){ r=null; }
  if(r&&!r.error&&r.data!==undefined&&r.data!==null){
    put(key,r.data);
    return r;
  }
  if(hit) return {data:hit.d,error:(r&&r.error)||{message:"الاتصال بطيء",code:"timeout"},cachedAt:hit.t,stale:true,failed:true};
  if(r&&r.error) return {data:[],error:r.error,failed:true,cachedAt:0};
  return miss("timeout");
}

/* ---------- 3. the state line ---------- */
const CSS=`
#offbar{position:fixed;left:8px;right:8px;bottom:calc(88px + env(safe-area-inset-bottom));z-index:70;
  display:flex;align-items:center;gap:8px;padding:9px 12px;border-radius:16px;
  background:rgba(15,23,42,.94);color:#fff;font:700 .8rem/1.35 "IBM Plex Sans Arabic",system-ui,sans-serif;
  box-shadow:0 8px 24px rgba(15,23,42,.35);border:1px solid rgba(255,255,255,.10);
  -webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);text-align:start;cursor:pointer;
  animation:mfoin .22s ease both}
#offbar .mfo-dot{width:8px;height:8px;border-radius:50%;flex:none;background:#F97316;box-shadow:0 0 0 3px rgba(249,115,22,.22)}
#offbar .mfo-txt{flex:1;min-width:0}
#offbar .mfo-txt b{display:block;font-weight:800;font-size:.82rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#offbar .mfo-txt small{display:block;font-weight:600;font-size:.7rem;color:#94A3B8;margin-top:1px}
#offbar .mfo-n{flex:none;background:#F97316;color:#0F172A;border-radius:999px;padding:2px 8px;font-weight:900;font-size:.76rem}
#offbar.sending .mfo-dot{background:#38BDF8;box-shadow:0 0 0 3px rgba(56,189,248,.22);animation:mfop 1s infinite}
#offbar.warn{border-color:rgba(220,38,38,.5)}#offbar.warn .mfo-dot{background:#DC2626;box-shadow:0 0 0 3px rgba(220,38,38,.2)}
@keyframes mfoin{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@keyframes mfop{50%{opacity:.35}}
body.has-offbar .nav{bottom:calc(88px + 46px + env(safe-area-inset-bottom))}
body.has-offbar{padding-bottom:calc(88px + 46px)}
/* the app's sheets are glass on purpose. These two carry a list of numbers the client has
   to read and decide on, so they get a solid plate and sit above everything, banner included. */
html #sheet.mfo-sheet{z-index:10070}
html #sheet.mfo-sheet .sheet-bg{background:rgba(3,8,18,.86);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
html #sheet.mfo-sheet .sheet-card{top:auto;max-height:88vh;background:#101A2E!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;
  box-shadow:0 -24px 60px -12px rgba(0,0,0,.7)!important;border:1px solid rgba(255,255,255,.09)}
html #sheet.mfo-sheet small{color:#C3D0E2}
html #sheet.mfo-sheet .hint{color:#B9C6DA}
html #sheet.mfo-sheet .item{border-bottom:1px solid rgba(255,255,255,.08)}
html #sheet.mfo-sheet .item:last-child{border-bottom:0}
@media print{#offbar{display:none!important}}
`;
function styleOnce(){ if(document.getElementById("mfo-css")) return; const s=document.createElement("style"); s.id="mfo-css"; s.textContent=CSS; document.head.appendChild(s); }

const NUM=n=>String(n).replace(/\d/g,d=>"٠١٢٣٤٥٦٧٨٩"[d]);
function clockText(t){
  if(!t) return "";
  const d=new Date(t), h=d.getHours(), m=String(d.getMinutes()).padStart(2,"0");
  const hh=h%12===0?12:h%12;
  return `${hh}:${m} ${h<12?"ص":"م"}`;
}
/* the bar is redrawn from one place (drawOffline in pro.js) so every write path
   updates it without knowing anything about it */
function bar(n,d,off){
  styleOnce();
  let el=document.getElementById("offbar");
  if(!off&&!n&&!d){ if(el) el.remove(); document.body.classList.remove("has-offbar"); return; }
  if(!el){ el=document.createElement("div"); el.id="offbar"; document.body.appendChild(el); }
  document.body.classList.add("has-offbar");
  el.classList.toggle("sending",!off&&n>0);
  el.classList.toggle("warn",d>0&&off===false);
  const upd=clockText(newest());
  let title,sub;
  if(d>0&&!n&&!off){ title=`فيه ${NUM(d)} تسجيل محتاج مراجعة`; sub="اضغط تشوفه وتحاول تبعته تاني"; }
  else if(off&&n>0){ title=`مفيش نت · فيه ${NUM(n)} ${n===1?"حاجة مستنية":"حاجات مستنية"} تترفع`; sub=upd?`شغّال على آخر نسخة · آخر تحديث ${upd}`:"التسجيل بيتحفظ على الموبايل وهيتـرفع لوحده لما النت يرجع"; }
  else if(off){ title="مفيش نت · شغّال على آخر نسخة محفوظة"; sub=upd?`آخر تحديث ${upd} · التسجيل بيتحفظ على الموبايل`:"التسجيل بيتحفظ على الموبايل وهيتـرفع لوحده"; }
  else { title=`بيرفع ${NUM(n)} ${n===1?"حاجة":"حاجات"} مستنية…`; sub="سيبك منه، هيكمّل لوحده"; }
  el.innerHTML=`<span class="mfo-dot"></span><span class="mfo-txt"><b>${title}</b><small>${sub}</small></span>${n?`<span class="mfo-n">${NUM(n)}</span>`:""}`;
  el.onclick=()=>sheet();
}

/* the sheet behind the bar: what is waiting, in order, and what needs a decision */
function sheet(){
  if(typeof openSheet!=="function") return;
  styleOnce();
  const q=(typeof queue==="function"?queue():[]), dl=(typeof deadQueue==="function"?deadQueue():[]), cf=conflicts();
  const row=j=>{
    const label=jobLabel(j);
    return `<div class="item" style="padding:9px 0"><div class="nm"><b>${esc(label.title)}</b><small>${esc(label.sub)}</small></div>
      <span class="pill glass">${esc(clockText(j.at))}</span></div>`;
  };
  openSheet(`<div class="between" style="margin-bottom:8px"><b>${isOff()?"📴 مفيش نت":"⏳ بترفع"}</b><button class="btn sm ghost" onclick="closeSheet()">✕</button></div>
    ${isOff()?`<p class="hint" style="margin:0 0 10px">كل حاجة سجلتها محفوظة على الموبايل. أول ما النت يرجع هتترفع لوحدها، بالترتيب، ومن غير أي تكرار. متسجلش حاجة تاني.</p>`:""}
    ${q.length?`<div class="sub">مستنية تترفع (${q.length})</div>${q.map(row).join("")}`:`<p class="hint" style="margin:0">مفيش حاجة مستنية.</p>`}
    ${cf.length?`<div class="sub" style="margin-top:12px">اتعدلت في مكان تاني (${cf.length})</div>
      <p class="hint" style="margin:0 0 6px">نفس المجموعة اتسجلت من جهاز تاني. سجلك هنا محفوظ ومش هيتمسح، وانت تختار تحتفظ بإيه.</p>
      ${cf.map((c,i)=>`<div class="item" style="padding:9px 0"><div class="nm"><b>${esc(c.label||"تسجيل")}</b><small>نسختك: ${esc(c.mine)} · اللي في التطبيق: ${esc(c.theirs)}</small></div>
        <button class="btn sm" data-cfkeep="${i}">سيب نسختي</button></div>`).join("")}`:""}
    ${dl.length?`<div class="sub" style="margin-top:12px">السيرفر رفض (${dl.length})</div>
      <p class="hint" style="margin:0 0 6px">التسجيلات دي محفوظة على موبايلك ومش ضايعة. جرّب تبعتها تاني، ولو نفس المشكلة كلّم الكوتش.</p>
      ${dl.map(j=>`<div class="item" style="padding:9px 0"><div class="nm"><b>${esc(jobLabel(j).title)}</b><small>${esc(clockText(j.at))}</small></div></div>`).join("")}
      <button class="btn block" onclick="retryDead()" style="margin-top:8px">🔁 جرّب تبعتها تاني</button>`:""}
    ${!isOff()&&q.length?`<button class="btn primary block" style="margin-top:10px" onclick="flushQueue(true)">ارفع دلوقتي</button>`:""}`);
  /* paint the plate directly on the elements: the app's glass rules are all !important and
     this sheet has to be readable, whatever order the theme files landed in */
  const host=document.getElementById("sheet");
  if(host){
    host.classList.add("mfo-sheet");
    try{
      host.style.setProperty("z-index","10070","important");
      const bg=host.querySelector(".sheet-bg");
      if(bg) bg.style.setProperty("background","rgba(3,8,18,.9)","important");
      try{ const a=document.activeElement; if(a&&a.blur&&host.contains(a)) a.blur(); }catch(e){}
      const card=host.querySelector(".sheet-card");
      if(card){
        card.style.setProperty("background","#101A2E","important");
        card.style.setProperty("background-image","none","important");
        card.style.setProperty("backdrop-filter","none","important");
        card.style.setProperty("-webkit-backdrop-filter","none","important");
        card.style.setProperty("top","auto","important");
        card.style.setProperty("max-height","88vh","important");
        card.style.setProperty("color","#EAF0F8","important");
      }
    }catch(e){}
  }
  const closeBtn=host&&host.querySelector("[data-close],.sheet-card .btn.ghost");
  document.querySelectorAll("[data-cfkeep]").forEach(b=>b.onclick=()=>{ resolveConflict(+b.dataset.cfkeep); sheet(); });
}
function jobLabel(j){
  const t=j.table;
  if(t==="set_logs") return {title:"تمرين · مجموعة",sub:[j.row&&j.row.exercise_id?"":"", j.row&&j.row.weight!=null?`${j.row.reps||"-"} × ${j.row.weight} كجم`:""].filter(Boolean).join(" ")||"مجموعة"};
  if(t==="meal_items") return {title:"أكل · "+(j.row&&j.row.food_name?j.row.food_name:"صنف"),sub:j.row&&j.row.qty!=null?`${j.row.qty} ${j.row.unit||""}`:""};
  if(t==="habits") return {title:"عادات اليوم",sub:""};
  if(t==="body_logs") return {title:"قياسات",sub:""};
  if(t==="workout_sessions") return {title:"خلصت التمرين",sub:""};
  if(j.op==="delete") return {title:"حذف في "+t,sub:""};
  return {title:t,sub:j.op};
}

/* ---------- 4. conflicts: keep both, never overwrite in silence ---------- */
const CF_KEY="mofit_conflicts";
function conflicts(){ try{ return JSON.parse(localStorage.getItem(CF_KEY)||"[]")||[]; }catch(e){ return []; } }
function conflictSave(c){ const l=conflicts(); l.push(c); try{ localStorage.setItem(CF_KEY,JSON.stringify(l.slice(-30))); }catch(e){} idbPut("__conflicts",l); }
function resolveConflict(i){
  const l=conflicts(); const c=l[i]; if(!c) return;
  l.splice(i,1); try{ localStorage.setItem(CF_KEY,JSON.stringify(l)); }catch(e){} idbPut("__conflicts",l);
  if(c.keepMine&&typeof dbWrite==="function"){
    const job={op:"upsert",table:c.table,row:c.row,onConflict:c.onConflict};
    delete job.row.__conflict;
    dbWrite(job).then(()=>{ if(typeof drawOffline==="function") drawOffline(); });
    if(typeof toast==="function") toast("✓ اتحفظت نسختك");
  } else if(typeof toast==="function"){ toast("سيبنا نسخة التطبيق"); }
}

window.resolveConflict=resolveConflict;
/* the sheet element is shared: drop the solid plate when it closes */
document.addEventListener("click",e=>{ const t=e.target; if(!t||!t.closest) return;
  if(t.closest("#sheet [data-close]")||t.closest("#sheet .sheet-bg")||t.closest("#sheet .btn.ghost")){ const h=document.getElementById("sheet"); if(h) h.classList.remove("mfo-sheet"); } },true);

window.MFOFF={
  put,get,at,newest,hydrate,persist,idbGet,idbPut,idbDel,resolveConflict,
  offQuery,isOff,bar,sheet,clockText,NUM,conflicts,conflictSave,
  /* used by the queue in pro.js */
  qLoad(){ return get("queue")?get("queue").d:null; },
  qSave(list){ put("queue",list); },
  dqLoad(){ return get("deadqueue")?get("deadqueue").d:null; },
  dqSave(list){ put("deadqueue",list); }
};
/* one boot-time job: restore what the browser may have dropped, then repaint */
hydrate().then(()=>{ try{ persist(); if(typeof drawOffline==="function") drawOffline(); }catch(e){} });
/* Jan 2: the connection coming back is a state change, not something the client should have to
   notice. Any screen showing a "no connection / try again" card repaints itself right here. */
try{
  window.addEventListener("online",function(){
    try{ if(typeof window.__mfOnOnline==="function") window.__mfOnOnline(); }catch(e){}
    try{ if(typeof drawOffline==="function") drawOffline(); }catch(e){}
  });
}catch(e){}
})();
