/* MOFIT screen bundle: body (build 20270102-planstate1) */

/* ---- posing.js ---- */
;/* Posing check-ins (private video bucket) + Peak week (coach-typed 7-day protocol, independent of diet plan/supplements). */
const POSE_MAX=50*1024*1024;
const PW_FIELDS=[["carbs","🍚 كارب","جم"],["water","💧 مياه","لتر"],["sodium","🧂 صوديوم","مجم"],["potassium","🍌 بوتاسيوم","مجم"],["magnesium","🥬 ماغنيسيوم","مجم"],["calcium","🥛 كالسيوم","مجم"],["zinc","🔩 زنك","مجم"]];
const PW_DAYS=["قبل العرض بـ 7 أيام","قبل بـ 6","قبل بـ 5","قبل بـ 4","قبل بـ 3","قبل بـ 2","قبل يوم (آخر يوم)"];
const poseUrls={};
async function poseUrl(path){ if(poseUrls[path]) return poseUrls[path]; const { data } = await sb.storage.from("posing").createSignedUrl(path,3600); poseUrls[path]=data?.signedUrl||""; return poseUrls[path]; }
const isCoachMe=()=>S.me?.role==="coach";

/* ---------------- posing ---------------- */
async function viewPosing(el){
  const p=S.client, coach=isCoachMe();
  el.innerHTML=emptyBox("⏳","جاري التحميل…","","","es-load es-sm");
  const { data, error } = await sb.from("posing_checkins").select("*").eq("client_id",p.id).order("created_at",{ascending:false});
  if(error){ el.innerHTML=emptyBox("⚠️","تعذر التحميل","جرّب تاني بعد شوية.","","es-sm"); return; }
  const rows=data||[];
  let annMap={};
  if(rows.length){ const { data:anns, error:ae } = await sb.from("posing_annotations").select("checkin_id,moments").in("checkin_id",rows.map(r=>r.id)); if(!ae) (anns||[]).forEach(a=>{ annMap[a.checkin_id]=a.moments||[]; }); }
  el.innerHTML=`${coach?`<div class="card"><div class="card-h"><div class="ic acc">📚</div><h2>مكتبة المرجع<small>فيديو واحد لكل تمرين، بيتحلل مرة واحدة (تكرارات، إيقاع، زوايا المفاصل) وبيتستخدم مع كل عميل وفي المقارنة جنب بعض</small></h2></div><button class="btn block" id="poRef">افتح مكتبة المرجع</button></div>`:""}
    <div class="card"><div class="card-h"><div class="ic acc">🎬</div><h2>${coach?"ارفع فيديو العميل":"فيديو بوزينج جديد"}<small>${coach?"فيديو من جهازك (اللي وصلك على واتساب مثلاً) بيدخل ملف العميل، وتعلّم عليه بالرسم وهو يشوفه هنا · بيتصغّر تلقائياً · أقصى حجم 50 ميجا · mp4 / mov / webm":"خاص بينك وبين الكوتش بس · بيتصغّر تلقائياً قبل الرفع · أقصى حجم 50 ميجا · mp4 / mov / webm"}</small></h2></div>
      ${coach?`<label class="f">التمرين (بيفتح المقارنة بمرجع مطابق)<input id="poEx" list="poExList" placeholder="مثلاً: BACK SQUAT" translate="no" maxlength="40"><datalist id="poExList"></datalist></label>`:""}
      <label class="f">ملاحظة (اختياري)<input id="poN" placeholder="${coach?"مثلاً: فورم سكوات وصلك على واتساب":"مثلاً: البوزات الإلزامية، إضاءة الجيم"}"></label>
      <input type="file" id="poF" accept="video/mp4,video/quicktime,video/webm" style="margin:8px 0">
      <div class="prog" id="poP" style="display:none"><i style="width:0%"></i></div>
      <button class="btn primary block" id="poGo">${coach?"ارفع وعلّق عليه":"رفع للكوتش"}</button></div>
    <div style="margin:12px 0 14px;padding:12px 14px;border:1px solid #1f2a3d;border-radius:14px;background:#0f172a">
      <div style="color:#F97316;font-weight:700;margin-bottom:8px">قبل ما تصوّر</div>
      <div style="color:#cbd5e1;font-size:13.5px;line-height:1.9">
        <div>حطّ الموبايل على حاجة ثابتة جنبك على بعد خطوتين تقريباً، ومتصوّرش من إيدك.</div>
        <div>خلّي جسمك كله في الكادر، من الكتف لحد الرجل.</div>
        <div>خليك جانبي للكاميرا طول المجموعة. لو جسمك لفّ بعيد عنها، التحليل مش بيلاقي العدّات.</div>
        <div>فيديو واحد = مجموعة واحدة، من أول عدّة لآخر عدّة.</div>
      </div>
      <div style="color:#94a3b8;font-size:12.5px;margin-top:8px">ده اللي بيخلّي التحليل يعدّ العدّات بدل ما يقول مفيش عدّات واضحة.</div>
    </div>
    <div id="poL">${rows.length?rows.map(r=>poseCard(r,coach,annMap[r.id])).join(""):emptyBox("🎬","لسه مفيش فيديوهات",coach?"مفيش فيديوهات للعميل ده لسه — ارفع واحد من فوق أو استنى هو يرفع.":"صوّر البوزات وارفعها من فوق عشان الكوتش يراجع وقفتك.")}</div>`;
  { const rb=$("#poRef"); if(rb) rb.onclick=async()=>{ rb.disabled=true; rb.textContent="⏳ بيفتح…";
      try{ if(!window.openRefLib) await new Promise((ok,no)=>{ const sc=document.createElement("script"); sc.src="refLib.js?v=lic2-20261209"; sc.onload=ok; sc.onerror=no; document.head.appendChild(sc); }); window.openRefLib(); }
      catch(e){ toast("تعذر فتح المكتبة، اتأكد من النت"); }
      rb.disabled=false; rb.textContent="افتح مكتبة المرجع"; }; }
  /* Suggestions only, nothing pre-selected: the client's own program exercises first (the clip is
     usually one of them), then the reference library. A clip is not tied to one program exercise,
     so nothing is guessed or filled in. */
  { const dl=$("#poExList");
    if(dl) Promise.all([
      sb.from("program_exercises").select("name").eq("client_id",p.id),
      sb.from("form_references").select("exercise").order("exercise")
    ]).then(([prog,refs])=>{
      const seen=new Set(), names=[];
      const add=n=>{ n=String(n||"").trim(); const k=n.toUpperCase(); if(n && !seen.has(k)){ seen.add(k); names.push(n); } };
      (prog.data||[]).forEach(r=>add(r.name));
      (refs.data||[]).forEach(r=>add(r.exercise));
      dl.innerHTML=names.map(n=>`<option value="${esc(n)}"></option>`).join("");
    }).catch(()=>{});
  }
  el.querySelectorAll("[data-pv]").forEach(async v=>{ const u=await poseUrl(v.dataset.pv); if(u){ v.src=u; } else v.replaceWith(Object.assign(document.createElement("p"),{className:"hint",textContent:"الفيديو مش متاح"})); });
  {
    const goLabel=coach?"ارفع وعلّق عليه":"رفع للكوتش";
    $("#poGo").onclick=async()=>{
      const f0=$("#poF").files[0]; if(!f0) return toast("اختار فيديو الأول");
      let f=f0;
      if(!/^video\//.test(f.type||"") && !/\.(mp4|mov|webm|m4v)$/i.test(f.name||"")) return toast("النوع ده مش مدعوم (mp4 / mov / webm)");
      const btn=$("#poGo"); btn.disabled=true; $("#poP").style.display="";
      if(f.size>6*1024*1024){
        btn.textContent="جاري تصغير الفيديو… سيب الشاشة مفتوحة"; const bar=$("#poP i");
        try{ if(!window.mlShrinkVideo) await new Promise((ok,no)=>{ const s=document.createElement("script"); s.src="videoshrink.js?v=1"; s.onload=ok; s.onerror=no; document.head.appendChild(s); }); }catch(e){}
        if(window.mlShrinkVideo) f=await mlShrinkVideo(f,x=>{ if(bar) bar.style.width=Math.round(x*100)+"%"; });
        if(bar) bar.style.width="0%";
      }
      if(f.size>POSE_MAX){ btn.disabled=false; btn.textContent=goLabel; $("#poP").style.display="none"; return toast("الفيديو أكبر من 50 ميجا"); }
      const ext=(f.name.split(".").pop()||"mp4").toLowerCase().replace(/[^a-z0-9]/g,"").slice(0,5)||"mp4";
      const ct=f.type||(ext==="mov"?"video/quicktime":"video/mp4");
      if(!/^video\/(mp4|quicktime|webm)$/.test(ct)){ btn.disabled=false; btn.textContent=goLabel; $("#poP").style.display="none"; return toast("النوع ده مش مدعوم (mp4 / mov / webm)"); }
      btn.textContent="جاري الرفع…";
      const path=`${p.id}/${coach?"coach-":""}${Date.now()}.${ext}`;
      const { error:ue } = await sb.storage.from("posing").upload(path,f,{contentType:ct,upsert:false});
      if(ue){ btn.disabled=false; btn.textContent=goLabel; $("#poP").style.display="none"; return toast("تعذر الرفع"); }
      const exTag=(coach && $("#poEx") && $("#poEx").value.trim()) || null;
      const { error:ie } = await sb.from("posing_checkins").insert({client_id:p.id,note:$("#poN").value.trim()||(coach?"فيديو من الكوتش":null),video_path:path,exercise:exTag});
      if(ie){ await sb.storage.from("posing").remove([path]); btn.disabled=false; btn.textContent=goLabel; $("#poP").style.display="none"; return toast("تعذر الحفظ"); }
      toast(coach?"✓ اترفع — افتح «تحليل» وعلّق عليه":"✓ اترفع للكوتش"); viewPosing(el);
    };
  }
  el.querySelectorAll("[data-pdel]").forEach(b=>b.onclick=async()=>{
    if(!confirm("حذف الفيديو نهائياً؟")) return; const r=rows.find(x=>x.id===b.dataset.pdel);
    if(r.video_path) await sb.storage.from("posing").remove([r.video_path]);
    const { error } = await sb.from("posing_checkins").delete().eq("id",r.id); if(error) return toast("تعذر الحذف"); toast("✓ اتحذف"); viewPosing(el); });
  el.querySelectorAll("[data-pfb]").forEach(b=>b.onclick=async()=>{
    const t=el.querySelector(`[data-pft="${b.dataset.pfb}"]`).value.trim();
    const { error } = await sb.from("posing_checkins").update({coach_feedback:t||null,reviewed_at:new Date().toISOString()}).eq("id",b.dataset.pfb); if(error) return toast("تعذر الحفظ"); toast("✓ اتبعت للعميل"); viewPosing(el); });
  el.querySelectorAll("[data-pan]").forEach(b=>b.onclick=async()=>{
    const r=rows.find(x=>String(x.id)===b.dataset.pan); if(!r||!r.video_path) return;
    const u=await poseUrl(r.video_path); if(!u) return toast("الفيديو مش متاح");
    openAnnotateStudio(r,u,annMap[r.id]||[],()=>viewPosing(el));
  });
  el.querySelectorAll("[data-pav]").forEach(b=>b.onclick=async()=>{
    const r=rows.find(x=>String(x.id)===b.dataset.pav); if(!r||!r.video_path) return;
    const u=await poseUrl(r.video_path); if(!u) return toast("الفيديو مش متاح");
    openAnnotateViewer(r,u,annMap[r.id]||[]);
  });
}
function poseCard(r,coach,ann){
  const d=new Date(r.created_at).toLocaleDateString("ar-EG",{day:"numeric",month:"long"});
  const hasAnn=ann&&ann.length;
  const isForm=/^مراجعة فورم/.test(r.note||"");
  return `<div class="card"><div class="card-h"><div class="ic">${isForm?"🏋️":"🎬"}</div><h2>${d}<small>${r.reviewed_at?"✅ الكوتش راجع":"⏳ مستني مراجعة الكوتش"}</small></h2>${coach?`<button class="btn sm" data-pan="${r.id}" title="ارسم وعلّق على الفيديو">🎯 تحليل${hasAnn?" ✓":""}</button>`:""}<button class="btn sm danger" data-pdel="${r.id}" title="حذف الفيديو من كل مكان">حذف</button></div>
    ${r.video_path?`<video data-pv="${esc(r.video_path)}" controls playsinline preload="metadata" style="width:100%;border-radius:14px;background:#000;max-height:60vh"></video>`:""}
    ${r.exercise?`<p class="hint">🏋️ <span translate="no">${esc(r.exercise)}</span></p>`:""}
    ${r.note?`<p class="hint">📝 ${esc(r.note)}</p>`:""}
    ${!coach&&hasAnn?`<button class="btn primary block" data-pav="${r.id}" style="margin:8px 0">🎯 شوف تحليل الكوتش بالرسم</button>`:""}
    ${coach?`<label class="f">ملاحظاتك للعميل<textarea data-pft="${r.id}" rows="3" placeholder="رأيك في البوزات، التحسينات…">${esc(r.coach_feedback||"")}</textarea></label><button class="btn primary block" data-pfb="${r.id}">حفظ وإرسال للعميل</button>`
      :(r.coach_feedback?`<div class="card" style="margin-top:8px;background:var(--acc-soft)"><b>رأي الكوتش</b><p style="margin:6px 0 0;white-space:pre-wrap">${esc(r.coach_feedback)}</p></div>`:"")}</div>`;
}

/* ---------------- peak week ---------------- */
async function viewPeak(el){
  const p=S.client, coach=isCoachMe();
  el.innerHTML=emptyBox("⏳","جاري التحميل…","","","es-load es-sm");
  const { data, error } = await sb.from("peak_week_plans").select("*").eq("client_id",p.id).maybeSingle();
  if(error){ el.innerHTML=emptyBox("⚠️","تعذر التحميل","جرّب تاني بعد شوية.","","es-sm"); return; }
  const days=Array.from({length:7},(_,i)=>({label:PW_DAYS[i],...((data?.days||[])[i]||{})}));
  if(!coach){
    if(!data) { el.innerHTML=emptyBox("🏁","خطة البيك ويك لسه","الكوتش لسه ما كتبش الخطة – هتظهر هنا أول ما تجهز."); return; }
    el.innerHTML=`<div class="card dark"><div class="card-h"><div class="ic acc">🏁</div><h2>بيك ويك${data.show_date?`<small>العرض: ${esc(data.show_date)}</small>`:""}</h2></div><p class="hint">الخطة دي من الكوتش بس. التزم بيها زي ما هي.</p></div>`+days.map(dayView).join("");
    return;
  }
  el.innerHTML=`<div class="card"><div class="card-h"><div class="ic acc">🏁</div><h2>بيك ويك<small>انت بتكتب الأرقام بنفسك · مستقلة عن الدايت والمكملات · العميل بيشوفها للقراءة بس</small></h2></div>
    <label class="f">تاريخ العرض${typeof mfDateField==="function"?mfDateField("pwD",data?.show_date||"","تاريخ العرض"):`<input type="date" id="pwD" value="${esc(data?.show_date||"")}">`}</label></div>
    ${days.map((d,i)=>`<div class="card" data-pwd="${i}"><div class="card-h"><div class="ic">${i+1}</div><h2><input data-k="label" value="${esc(d.label||"")}" style="font-weight:700"></h2></div>
      <div class="grid3">${PW_FIELDS.map(([k,l,u])=>`<label class="f">${l} <small class="muted">${u}</small><input data-k="${k}" value="${esc(d[k]||"")}" inputmode="decimal"></label>`).join("")}</div>
      <label class="f">🏋️ التمرين<input data-k="training" value="${esc(d.training||"")}"></label>
      <label class="f">📝 ملاحظات<textarea data-k="notes" rows="2">${esc(d.notes||"")}</textarea></label></div>`).join("")}
    <button class="btn primary block" id="pwSave">حفظ الخطة</button>`;
  if(window.mfWireDateField) mfWireDateField(el,"pwD",{title:"تاريخ العرض"});
  $("#pwSave").onclick=async()=>{
    const out=[...el.querySelectorAll("[data-pwd]")].map(c=>{ const o={}; c.querySelectorAll("[data-k]").forEach(i=>{ const v=i.value.trim(); if(v) o[i.dataset.k]=v; }); return o; });
    const { error } = await sb.from("peak_week_plans").upsert({client_id:p.id,show_date:$("#pwD").value||null,days:out,updated_at:new Date().toISOString()},{onConflict:"client_id"});
    if(error) return toast("تعذر الحفظ"); toast("✓ اتحفظت الخطة");
  };
}
function dayView(d){
  const vals=PW_FIELDS.filter(([k])=>d[k]);
  return `<div class="card"><div class="card-h"><div class="ic">🗓</div><h2>${esc(d.label||"")}</h2></div>
    ${vals.length?`<div class="grid3">${vals.map(([k,l,u])=>`<div class="zone"><b>${l}</b><span class="num">${esc(d[k])} ${u}</span></div>`).join("")}</div>`:""}
    ${d.training?`<p style="margin:8px 0 0">🏋️ ${esc(d.training)}</p>`:""}${d.notes?`<p class="hint" style="white-space:pre-wrap">📝 ${esc(d.notes)}</p>`:""}</div>`;
}



/* ---- gallery.js ---- */
;/* ======================================================================
   Mofit — progress photo gallery (gl-*): Instagram-style lightbox for the
   transformation archive. PhotoSwipe 5 (MIT), self-hosted in ./vendor,
   lazy-loaded on first tap. Pinch zoom, swipe between photos, captions.
   PRIVACY: shows only the photos already rendered in this view for this
   viewer (the client's own archive, or the client's archive the coach is
   already looking at). No uploads, no third parties, nothing new shared.
   ====================================================================== */
(function(){
const SELF=(document.currentScript&&document.currentScript.src)||(document.querySelector('script[src*="gallery.js"]')||{}).src||"gallery.js";
const V=SELF.replace(/gallery\.js(\?.*)?$/,"")+"vendor/";
const CSS=`
.pswp{cursor:zoom-out}
.gl-cap{position:absolute;bottom:calc(14px + env(safe-area-inset-bottom));left:0;right:0;text-align:center;color:#fff;font-size:13px;font-weight:700;text-shadow:0 1px 6px rgba(0,0,0,.6);pointer-events:none;padding:0 16px}
.gl-cap small{display:block;font-weight:500;opacity:.75;font-size:11px;margin-top:2px}
.pp-grid .pp-ph{cursor:zoom-in}
`;
const st=document.createElement("style");st.textContent=CSS;document.head.appendChild(st);

let lib=null, libP=null;
function loadScript(src){ return new Promise((res,rej)=>{ const s=document.createElement("script"); s.src=src; s.onload=res; s.onerror=rej; document.head.appendChild(s); }); }
function ensureLib(){
  if(lib) return Promise.resolve(lib);
  if(libP) return libP;
  libP=(async()=>{
    try{
      if(!document.querySelector('link[href*="photoswipe"]')){ const l=document.createElement("link"); l.rel="stylesheet"; l.href=V+"photoswipe.css"; document.head.appendChild(l); }
      if(!window.PhotoSwipe) await loadScript(V+"photoswipe.umd.min.js");
      if(!window.PhotoSwipeLightbox) await loadScript(V+"photoswipe-lightbox.umd.min.js");
      lib={PhotoSwipe:window.PhotoSwipe,Lightbox:window.PhotoSwipeLightbox};
    }catch(e){ libP=null; }
    return lib;
  })();
  return libP;
}

async function openGallery(figs,index){
  const L=await ensureLib(); if(!L) return;
  const items=figs.map(f=>{ const img=f.querySelector("img");
    return { src:img.currentSrc||img.src, w:img.naturalWidth||900, h:img.naturalHeight||1200,
      cap:img.alt||"", sub:(f.querySelector(".pp-pose-tag")||{}).textContent||"" }; });
  const lb=new L.Lightbox({
    dataSource:items, pswpModule:L.PhotoSwipe, index,
    bgOpacity:.96, loop:figs.length>2, wheelToZoom:false,
    imageClickAction:"zoom", tapAction:"toggle-controls", doubleTapAction:"zoom",
    padding:{top:24,bottom:56,left:0,right:0},
    showHideAnimationType:"zoom", zoomAnimationDuration:matchMedia("(prefers-reduced-motion:reduce)").matches?0:333,
  });
  lb.on("uiRegister",()=>{
    lb.pswp.ui.registerElement({ name:"gl-caption", order:9, isButton:false, appendTo:"root", html:"",
      onInit:(el,pswp)=>{ el.className="gl-cap";
        const draw=()=>{ const it=items[pswp.currIndex]||{}; el.innerHTML=`<div>${it.cap.replace(/[<>&"]/g,"")}</div>${it.sub?`<small>${it.sub.replace(/[<>&"]/g,"")}</small>`:""}`; };
        pswp.on("change",draw); draw(); } });
  });
  lb.init(); lb.loadAndOpen(index);
}

function enhance(el){
  if(!el||el._gl) return; el._gl=1;
  el.addEventListener("click",e=>{
    if(e.target.closest(".pp-star,.pp-del,[data-pick],[data-pull],button")) return;
    const fig=e.target.closest(".pp-grid .pp-ph"); if(!fig||!el.contains(fig)) return;
    const figs=[...el.querySelectorAll(".pp-grid .pp-ph")];
    const i=figs.indexOf(fig); if(i<0) return;
    openGallery(figs,i);
  });
}

/* wrap the archive renderer (same pattern as push.js wraps viewHome) */
function wrap(){
  if(typeof window.fillPhotoArchive!=="function"||window.fillPhotoArchive._gl) return;
  const _f=window.fillPhotoArchive;
  window.fillPhotoArchive=async function(el,p,pre,prePull){ const r=await _f.apply(this,arguments); enhance(el); return r; };
  window.fillPhotoArchive._gl=1;
}
wrap();
/* photos.js may load after us in some orderings; retry a couple of times */
let n=0; const iv=setInterval(()=>{ wrap(); if(window.fillPhotoArchive&&window.fillPhotoArchive._gl||++n>20) clearInterval(iv); },300);

window.glOpen=openGallery; /* test/demo API */
})();


/* ---- photos.js ---- */
;/* Mofit progress photo archive (pp-*). Monthly photo timeline + drag-compare slider + starred curation.
   Cloud-backed: progress_photos table + private "archive" bucket (schema: client_id, taken_on, pose, week, archive_path, starred, consent_to_showcase, caption).
   ppLoadCloud/ppAddCloud/ppStarCloud/ppDelCloud/ppPullCheckin are the storage boundary.
   API: fillPhotoArchive(el, p, pre, prePull) — pre/prePull inject data for demos/tests, skipping the cloud. */
(function(){
const css=`
.pp-card{overflow:hidden}
.pp-eyebrow{display:flex;align-items:center;gap:8px;font:800 10px/1 var(--font-num,system-ui);letter-spacing:.22em;color:#C2410C;text-transform:uppercase;margin-bottom:4px}
.pp-eyebrow:before{content:"";height:1px;flex:0 0 22px;background:linear-gradient(90deg,transparent,rgba(249,115,22,.75))}
.pp-eyebrow:after{content:"";height:1px;flex:1;background:linear-gradient(90deg,rgba(249,115,22,.75),transparent)}
/* compare slider — showcase feel, Flame handle */
.pp-cmp{position:relative;border-radius:20px;overflow:hidden;aspect-ratio:3/4;direction:ltr;touch-action:pan-y;user-select:none;-webkit-user-select:none;background:#0B1220;border:1px solid rgba(15,23,42,.14);box-shadow:0 22px 44px -22px rgba(15,23,42,.55);--p:50%}
.pp-cmp .lay{position:absolute;inset:0}
.pp-cmp .lay img{width:100%;height:100%;object-fit:cover;display:block;pointer-events:none}
.pp-cmp .aft{clip-path:inset(0 calc(100% - var(--p)) 0 0)}
.pp-cmp .tag{position:absolute;top:10px;padding:5px 11px 6px;border-radius:99px;font:800 11.5px/1 var(--disp);background:rgba(11,18,32,.72);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);color:#fff;border:1px solid rgba(255,255,255,.18)}
.pp-cmp .tag.b{right:10px}
.pp-cmp .tag.a{left:10px;background:linear-gradient(135deg,#FF5A0A,#FFB347);border-color:transparent}
.pp-cmp .hd{position:absolute;top:0;bottom:0;left:var(--p);width:46px;margin-left:-23px;cursor:ew-resize;display:grid;place-items:center;touch-action:none}
.pp-cmp .hd:before{content:"";position:absolute;top:0;bottom:0;left:50%;width:2px;margin-left:-1px;background:linear-gradient(180deg,rgba(255,255,255,.15),#fff,rgba(255,255,255,.15));box-shadow:0 0 16px rgba(255,146,72,.9)}
.pp-cmp .hd i{position:relative;width:42px;height:42px;border-radius:50%;background:linear-gradient(135deg,#FF5A0A,#FFB347);display:grid;place-items:center;box-shadow:0 8px 20px rgba(255,90,10,.55),0 0 0 4px rgba(255,255,255,.2);font-style:normal}
.pp-cmp .hd svg{width:20px;height:20px;stroke:#fff;stroke-width:2.6;fill:none;stroke-linecap:round;stroke-linejoin:round}
.pp-cmp .hd:focus-visible i{outline:3px solid #fff;outline-offset:2px}
.pp-cmp-hint{text-align:center;font-size:11.5px;color:var(--slate);margin:7px 0 0}
/* pair picker rails */
.pp-railrow{display:flex;align-items:center;gap:8px;margin-top:10px}
.pp-railrow>span{flex:0 0 auto;font-size:11.5px;font-weight:800;color:var(--navy)}
.pp-rail{display:flex;gap:6px;overflow-x:auto;padding:2px;scrollbar-width:none;-webkit-overflow-scrolling:touch}
.pp-rail::-webkit-scrollbar{display:none}
.pp-chip{flex:0 0 auto;padding:7px 11px;border-radius:99px;border:1.5px solid #E4E9F1;background:#fff;font-size:11.5px;font-weight:800;color:var(--slate);cursor:pointer;transition:.2s}
.pp-chip.on{border-color:#F97316;background:linear-gradient(135deg,#FFF3E8,#FFE4C7);color:#C2410C;box-shadow:0 4px 10px -4px rgba(249,115,22,.5)}
/* add row */
.pp-add{display:flex;align-items:center;gap:8px;margin-top:14px;flex-wrap:wrap}
.pp-pose{display:flex;gap:6px}
.pp-add .btn{flex:1;min-width:150px}
/* pull-from-checkins */
.pp-pull{margin-top:14px}
.pp-pull-btn{width:100%;display:flex;align-items:center;justify-content:center;gap:8px;padding:11px 14px;border-radius:14px;border:1.5px dashed rgba(249,115,22,.5);background:linear-gradient(135deg,#FFF9F0,#FFF3E2);color:#C2410C;font-size:13px;font-weight:800;cursor:pointer;transition:.2s}
.pp-pull-btn:active{transform:scale(.985)}
.pp-pull-btn .n{display:inline-grid;place-items:center;min-width:22px;height:22px;padding:0 6px;border-radius:99px;background:linear-gradient(135deg,#FF5A0A,#FFB347);color:#fff;font-size:11.5px}
.pp-pull-list{display:grid;gap:8px;margin-top:10px}
.pp-pull-item{display:flex;align-items:center;gap:10px;padding:8px;border-radius:14px;background:#fff;border:1px solid rgba(15,23,42,.08)}
.pp-pull-item img{width:44px;height:58px;object-fit:cover;border-radius:9px;background:var(--soft2)}
.pp-pull-item .mi{flex:1;min-width:0}
.pp-pull-item .mi b{display:block;font-size:12.5px;color:var(--navy)}
.pp-pull-item .mi span{font-size:11px;color:var(--slate)}
.pp-pull-item button{flex:0 0 auto;padding:8px 13px;border-radius:99px;border:none;background:linear-gradient(135deg,#FF5A0A,#FFB347);color:#fff;font-size:12px;font-weight:800;cursor:pointer;box-shadow:0 5px 12px -4px rgba(255,90,10,.5)}
.pp-pull-item button:disabled{opacity:.5;box-shadow:none}
.pp-pull-item.done button{background:#E7F6EC;color:#15803D;box-shadow:none}
/* timeline */
.pp-month{margin-top:16px}
.pp-month-h{display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:800;color:var(--navy);margin-bottom:8px}
.pp-month-h i{flex:1;height:1px;background:linear-gradient(90deg,rgba(249,115,22,.4),transparent);font-style:normal}
.pp-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:9px}
.pp-ph{position:relative;margin:0;border-radius:14px;overflow:hidden;aspect-ratio:3/4;background:var(--soft2);border:1px solid rgba(15,23,42,.08)}
.pp-ph img{width:100%;height:100%;object-fit:cover;display:block}
.pp-ph.starred{border:2px solid #FFB300;box-shadow:0 0 0 2px rgba(255,194,26,.35),0 10px 22px -12px rgba(255,179,0,.55)}
.pp-pose-tag{position:absolute;bottom:6px;inset-inline-start:6px;padding:2px 8px 3px;border-radius:99px;font-size:10.5px;font-weight:800;color:#fff;background:rgba(11,18,32,.72);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px)}
.pp-star{position:absolute;top:6px;inset-inline-start:6px;width:30px;height:30px;border-radius:50%;border:1.5px solid rgba(255,255,255,.85);background:rgba(11,18,32,.55);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);display:grid;place-items:center;cursor:pointer;padding:0;transition:.2s}
.pp-star svg{width:15px;height:15px;fill:none;stroke:#fff;stroke-width:1.8;stroke-linejoin:round}
.pp-ph.starred .pp-star{background:linear-gradient(135deg,#FFB300,#FFE680);border-color:#fff;box-shadow:0 4px 12px rgba(255,179,0,.6)}
.pp-ph.starred .pp-star svg{fill:#7A4A00;stroke:#7A4A00}
.pp-del{position:absolute;top:6px;inset-inline-end:6px;width:26px;height:26px;border-radius:50%;border:1.5px solid rgba(255,255,255,.7);background:rgba(11,18,32,.5);color:#fff;font-size:12px;font-weight:800;display:grid;place-items:center;cursor:pointer;padding:0;backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);transition:.2s}
.pp-del.arm{background:#DC2626;border-color:#fff;width:auto;padding:0 9px;border-radius:99px;font-size:10.5px}
.pp-note{margin:14px 2px 0;font-size:11.5px;line-height:1.7;color:var(--slate);background:linear-gradient(135deg,#FFF9EC,#FFF3D6);border:1px dashed rgba(255,179,0,.55);border-radius:12px;padding:9px 12px}
.pp-note b{color:#8A5A00}
/* empty + loading */
.pp-empty{text-align:center;padding:26px 10px 8px}
.pp-art{width:74px;height:74px;margin:0 auto 12px;border-radius:24px;display:grid;place-items:center;background:linear-gradient(150deg,#0F172A,#1E293B);box-shadow:0 14px 30px -12px rgba(15,23,42,.6),inset 0 1px 0 rgba(255,255,255,.12)}
.pp-art svg{width:38px;height:38px}
.pp-empty h3{margin:0 0 4px;font-size:15px;color:var(--navy)}
.pp-empty p{margin:0 0 14px;font-size:12.5px;color:var(--slate);line-height:1.7}
.pp-load{display:grid;place-items:center;padding:34px 0;color:var(--slate);font-size:12.5px;gap:10px}
.pp-spin{width:26px;height:26px;border-radius:50%;border:3px solid #FFE0C2;border-top-color:#FF5A0A;animation:ppspin .8s linear infinite}
@keyframes ppspin{to{transform:rotate(360deg)}}
.pp-ic-flame{width:22px;height:22px;display:block}
@media(prefers-reduced-motion:reduce){.pp-cmp .hd i,.pp-chip,.pp-star{transition:none}.pp-spin{animation:none}}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);

const BUCKET="archive";
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const POSE_L={front:"أمامي",side:"جانبي",back:"خلفي"};
const monthAr=d=>new Date(d.slice(0,7)+"-02T00:00:00").toLocaleDateString("ar-EG",{month:"long",year:"numeric"});
const dayAr=d=>new Date(d+"T00:00:00").toLocaleDateString("ar-EG",{day:"numeric",month:"short"});
const dayNum=d=>new Date(d+"T00:00:00").toLocaleDateString("ar-EG",{day:"numeric"});
const starSvg='<svg viewBox="0 0 24 24"><path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.6 9.7l5.8-.8z"/></svg>';
const flameSvg=(cls)=>`<svg class="${cls||""}" viewBox="0 0 24 24" fill="none"><defs><linearGradient id="ppfg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFB347"/><stop offset="1" stop-color="#FF5A0A"/></linearGradient></defs><path d="M12 22c4.4 0 7.5-3 7.5-7.2 0-3.1-1.8-5.5-3.4-7.3-.4 1.2-1.1 2.2-2.1 2.8.3-2.9-1-6.3-4.2-8.3.2 2.5-.7 4.3-2.1 5.9C6.3 9.5 4.5 11.6 4.5 14.8 4.5 19 7.6 22 12 22Z" fill="url(#ppfg)"/><path d="M12 22c2.2 0 3.9-1.6 3.9-3.8 0-1.9-1.1-3.1-2-4.1-.5.6-1 1-1.7 1.2.2-1.5-.5-3-2-3.9.1 1.4-.4 2.4-1.2 3.3-.9 1-1.9 2-1.9 3.5C7.1 20.4 9.8 22 12 22Z" fill="#FFE680" opacity=".9"/></svg>`;
const dragSvg='<svg viewBox="0 0 24 24"><path d="M9 6.5 3.5 12 9 17.5"/><path d="m15 6.5 5.5 5.5-5.5 5.5"/></svg>';

function resizeBlob(file,max=900){ if(typeof mlCompressImage==="function") return mlCompressImage(file,max);
  return new Promise((res,rej)=>{ const img=new Image();
  img.onload=()=>{ const k=Math.min(1,max/Math.max(img.width,img.height)); const c=document.createElement("canvas");
    c.width=Math.round(img.width*k); c.height=Math.round(img.height*k);
    c.getContext("2d").drawImage(img,0,0,c.width,c.height);
    c.toBlob(b=>{ URL.revokeObjectURL(img.src); b?res(b):rej(new Error("image")); },"image/jpeg",.82); };
  img.onerror=rej; img.src=URL.createObjectURL(file); }); }

/* ---------- cloud boundary ---------- */
async function signedUrl(path){ if(!path) return "";
  const { data } = await sb.storage.from(BUCKET).createSignedUrl(path,3600); return data?.signedUrl||""; }

async function ppLoadCloud(clientId){
  const { data, error } = await sb.from("progress_photos").select("*").eq("client_id",clientId).order("taken_on");
  if(error) throw error;
  const rows=data||[];
  await Promise.all(rows.map(async r=>{ r.img=await signedUrl(r.archive_path); }));
  return rows.map(r=>({ id:r.id, date:r.taken_on, pose:r.pose, week:r.week, img:r.img,
    starred:!!r.starred, path:r.archive_path, caption:r.caption||"" })); }

async function ppAddCloud(p,file,pose){
  const blob=await resizeBlob(file);
  const path=`${p.id}/${Date.now()}.jpg`;
  const { error:up } = await sb.storage.from(BUCKET).upload(path,blob,{contentType:"image/jpeg"});
  if(up) throw up;
  const { error:ins } = await sb.from("progress_photos").insert({ client_id:p.id, taken_on:today(), pose, week:currentWeek(p), archive_path:path, starred:false });
  if(ins) throw ins; }

async function ppStarCloud(id,starred){ const { error } = await sb.from("progress_photos").update({starred}).eq("id",id); if(error) throw error; }

async function ppDelCloud(row){ const { error } = await sb.from("progress_photos").delete().eq("id",row.id); if(error) throw error;
  if(row.path) await sb.storage.from(BUCKET).remove([row.path]); }

/* checkin photos (front/side/back per week in the "checkins" bucket) not yet in the archive.
   Dedup key: same week + pose already archived. */
async function ppCheckinUnarchived(p,photos){
  const { data, error } = await sb.from("checkins").select("week,checkin_date,photo_front,photo_side,photo_back").eq("client_id",p.id).order("week");
  if(error) throw error;
  const have=new Set(photos.map(x=>x.week+"|"+x.pose));
  const out=[];
  for(const c of (data||[])) for(const [k] of Object.entries(POSE_L)){
    const path=c["photo_"+k]; if(!path||have.has(c.week+"|"+k)) continue;
    out.push({ week:c.week, date:c.checkin_date, pose:k, path });
  }
  return out; }

/* copy one checkin photo into the archive bucket + insert the row.
   Server-side copy via copyToArchive(srcPath) RPC when deployed; client-side fetch+upload fallback otherwise. */
async function ppPullCheckin(p,item){
  let path=null;
  try{ const { data, error } = await sb.rpc("copyToArchive",{srcPath:item.path});
    if(!error&&data) path=typeof data==="string"?data:(data.archive_path||data.path||null);
  }catch(_){}
  if(!path){
    const { data:u } = await sb.storage.from("checkins").createSignedUrl(item.path,300);
    if(!u?.signedUrl) throw new Error("sign");
    const blob=await (await fetch(u.signedUrl)).blob();
    path=`${p.id}/w${item.week}-${item.pose}-${Date.now()}.jpg`;
    const { error:up } = await sb.storage.from(BUCKET).upload(path,blob,{contentType:blob.type||"image/jpeg"});
    if(up) throw up;
  }
  const { error:ins } = await sb.from("progress_photos").insert({ client_id:p.id, taken_on:item.date||today(), pose:item.pose, week:item.week, archive_path:path, starred:false });
  if(ins) throw ins; }

/* drag-compare slider (showcase mechanics, pp-* scoped) */
function bindCmp(el){ const hd=el.querySelector(".hd"); let drag=false;
  const set=p=>{ p=Math.max(4,Math.min(96,p)); el.style.setProperty("--p",p+"%"); hd.setAttribute("aria-valuenow",Math.round(p)); };
  const at=e=>{ const r=el.getBoundingClientRect(); set((e.clientX-r.left)/r.width*100); };
  el.addEventListener("pointerdown",e=>{ drag=true; try{el.setPointerCapture(e.pointerId)}catch(_){} at(e); e.preventDefault(); });
  el.addEventListener("pointermove",e=>{ if(drag) at(e); });
  ["pointerup","pointercancel"].forEach(t=>el.addEventListener(t,()=>{ drag=false; }));
  hd.addEventListener("keydown",e=>{ const v=+hd.getAttribute("aria-valuenow");
    if(e.key==="ArrowLeft"){ set(v-5); e.preventDefault(); } if(e.key==="ArrowRight"){ set(v+5); e.preventDefault(); } });
  if(!matchMedia("(prefers-reduced-motion:reduce)").matches && !el._h){ el._h=1;
    const t0=performance.now(), f=t=>{ const k=(t-t0)/1500;
      if(k>=1||drag){ if(!drag) set(50); return; }
      set(50+Math.sin(k*Math.PI*2)*20*(1-k)); requestAnimationFrame(f); };
    setTimeout(()=>requestAnimationFrame(f),400); } }

window.fillPhotoArchive=async function(el,p,pre,prePull){
  if(!el) return;
  const ro=S.me&&S.me.role==="coach";
  window.S&&(S.ppPose=S.ppPose||"front");
  const sel=S.ppSel||(S.ppSel={});

  let photos, pullItems=[];
  if(pre){ photos=pre.slice().sort((a,b)=>a.date<b.date?-1:1); pullItems=prePull||[]; }
  else{
    el.innerHTML=`<div class="card pp-card"><div class="card-h"><div class="ic acc">${flameSvg("pp-ic-flame")}</div><h2>أرشيف التحوّل<small>صورك الشهرية · قارن قبل وبعد بنفسك</small></h2></div>
      <div class="pp-load"><div class="pp-spin"></div>بنجهّز أرشيفك…</div></div>`;
    try{ photos=await ppLoadCloud(p.id); if(!ro) pullItems=await ppCheckinUnarchived(p,photos).catch(()=>[]); }
    catch(e){ el.innerHTML=`<div class="card pp-card"><div class="card-h"><div class="ic acc">${flameSvg("pp-ic-flame")}</div><h2>أرشيف التحوّل<small>صورك الشهرية</small></h2></div>
      <div class="pp-empty"><div class="pp-art">${flameSvg()}</div><h3>الأرشيف مش متاح دلوقتي</h3><p>اتأكد من النت وجرّب تاني.</p>
      <button type="button" class="btn primary" onclick="fillPhotoArchive(this.closest('.pp-card').parentElement?document.getElementById('cArchive'):null,S.client)">حاول تاني</button></div></div>`; return; }
  }

  /* default pair: same pose if possible, oldest vs newest */
  const pick=(fromEnd)=>{ const by={}; photos.forEach(x=>(by[x.pose]=by[x.pose]||[]).push(x));
    const poses=Object.keys(by).sort((a,b)=>by[b].length-by[a].length);
    if(!poses.length) return null; const arr=by[poses[0]];
    return fromEnd?arr[arr.length-1]:arr[0]; };
  const A=photos.find(x=>x.id===sel.a)||pick(false), B=photos.find(x=>x.id===sel.b)||pick(true);
  if(A) sel.a=A.id; if(B) sel.b=B.id;

  let inner="";
  if(!photos.length){
    inner=`<div class="pp-empty"><div class="pp-art">${flameSvg()}</div><h3>لسه مفيش صور في الأرشيف</h3>
      <p>ضيف صورة كل شهر بنفس الزاوية والإضاءة،<br>وشوف تحوّلك قدام عينك.</p></div>`;
  }else{
    const chip=x=>`<button type="button" class="pp-chip" data-pick="${x.id}">${POSE_L[x.pose]||"صورة"} ${dayAr(x.date)}</button>`;
    const cmpHtml=(A&&B&&A.id!==B.id)?`<div class="pp-cmp" tabindex="-1">
        <div class="lay bef"><img src="${A.img}" alt="قبل"></div>
        <div class="lay aft"><img src="${B.img}" alt="بعد"></div>
        <span class="tag b">قبل · ${POSE_L[A.pose]||""}</span><span class="tag a">بعد · ${POSE_L[B.pose]||""}</span>
        <div class="hd" role="slider" tabindex="0" aria-label="قارن قبل وبعد" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50"><i>${dragSvg}</i></div>
      </div><p class="pp-cmp-hint">اسحب الخط يمين وشمال وقارن ${dayAr(A.date)} ← ${dayAr(B.date)}</p>`
      :(photos.length===1?`<div class="pp-cmp"><div class="lay bef"><img src="${photos[0].img}" alt="صورة التقدم"></div>
        <span class="tag b">${POSE_L[photos[0].pose]||""} · ${dayAr(photos[0].date)}</span></div>
        <p class="pp-cmp-hint">ضيف صورة تانية الشهر الجاي عشان تقارن قبل وبعد 💪</p>`:"");
    inner=`${cmpHtml}
      <div class="pp-railrow"><span>من</span><div class="pp-rail" data-rail="a">${photos.map(x=>chip(x).replace('class="pp-chip"',`class="pp-chip${sel.a===x.id?" on":""}"`)).join("")}</div></div>
      <div class="pp-railrow"><span>إلى</span><div class="pp-rail" data-rail="b">${photos.map(x=>chip(x).replace('class="pp-chip"',`class="pp-chip${sel.b===x.id?" on":""}"`)).join("")}</div></div>`;
    /* month-grouped timeline, newest month first */
    const months={}; photos.forEach(x=>{ const m=x.date.slice(0,7); (months[m]=months[m]||[]).push(x); });
    inner+=Object.keys(months).sort().reverse().map(m=>`<div class="pp-month"><div class="pp-month-h">${monthAr(m)}<i></i></div>
      <div class="pp-grid">${months[m].slice().sort((a,b)=>a.date<b.date?1:-1).map(x=>`<figure class="pp-ph${x.starred?" starred":""}">
        <img src="${x.img}" alt="${POSE_L[x.pose]||"صورة"} ${dayAr(x.date)}" loading="lazy">
        ${ro?"":`<button type="button" class="pp-star" data-star="${x.id}" aria-pressed="${x.starred?1:0}" title="${x.starred?"من أفضل صورك — اضغط للإلغاء":"علّمها كواحدة من أفضل صورك"}">${starSvg}</button>
        <button type="button" class="pp-del" data-del="${x.id}" aria-label="امسح الصورة">✕</button>`}
        <span class="pp-pose-tag">${POSE_L[x.pose]||"صورة"} · ${dayNum(x.date)}</span>
      </figure>`).join("")}</div></div>`).join("");
    inner+=`<div class="pp-note">⭐ <b>النجمة = من أفضل صورك</b> عشان ترجعلها بسرعة. 🔒 أرشيفك خاص بيك: لو الكوتش حابب يعرض تحوّلك في معرض النتايج هيسألك صراحة الأول، ومفيش حاجة بتتنشر غير بموافقتك.</div>`;
  }
  const pullHtml=(!ro&&pullItems.length)?`<div class="pp-pull">
      <button type="button" class="pp-pull-btn" id="ppPull">📥 اسحب صور من متابعاتك الأسبوعية <span class="n">${pullItems.length}</span></button>
      <div class="pp-pull-list" id="ppPullList" hidden>${pullItems.map((it,i)=>`<div class="pp-pull-item" data-item="${i}">
        <img data-pullimg="${i}" alt="">
        <div class="mi"><b>${POSE_L[it.pose]||"صورة"} · أسبوع ${it.week}</b><span>${it.date?dayAr(it.date):""}</span></div>
        <button type="button" data-pull="${i}">＋ أرشيف</button>
      </div>`).join("")}</div></div>`:"";

  el.innerHTML=`<div class="card pp-card"><div class="card-h"><div class="ic acc">${flameSvg("pp-ic-flame")}</div><h2>أرشيف التحوّل<small>${ro?"أرشيف العميل":"صورك الشهرية · قارن قبل وبعد بنفسك"}</small></h2></div>
    <div class="pp-eyebrow">PROGRESS ARCHIVE</div>
    ${pullHtml}
    ${inner}
    ${ro?"":`<div class="pp-add"><div class="pp-pose">${Object.entries(POSE_L).map(([k,l])=>`<button type="button" class="pp-chip${S.ppPose===k?" on":""}" data-pose="${k}">${l}</button>`).join("")}</div>
      <button type="button" class="btn primary" id="ppAdd">＋ ضيف صورة${photos.length?"":" الأولى"}</button>
      <input type="file" accept="image/*" capture="environment" id="ppFile" hidden></div>`}</div>`;

  const rerender=()=>window.fillPhotoArchive(el,p,pre,prePull);
  const cmp=el.querySelector(".pp-cmp"); if(cmp&&cmp.querySelector(".hd")) bindCmp(cmp);
  el.querySelectorAll(".pp-rail .pp-chip.on").forEach(c=>{ try{ c.scrollIntoView({inline:"center",block:"nearest",behavior:"auto"}); }catch(_){}});

  /* pull-from-checkins: lazy thumbnails via signed checkins URLs (cloud) or injected URLs (pre) */
  if(pullItems.length){
    pullItems.forEach(async (it,i)=>{ const im=el.querySelector(`[data-pullimg="${i}"]`); if(!im) return;
      if(it.img){ im.src=it.img; return; }
      try{ const { data:u } = await sb.storage.from("checkins").createSignedUrl(it.path,3600); if(u?.signedUrl) im.src=u.signedUrl; }catch(_){}
    });
    const pb=el.querySelector("#ppPull"), pl=el.querySelector("#ppPullList");
    if(pb&&pl) pb.onclick=()=>{ pl.hidden=!pl.hidden; };
    el.querySelectorAll("[data-pull]").forEach(b=>b.onclick=async()=>{
      const it=pullItems[+b.dataset.pull]; b.disabled=true; b.textContent="…";
      try{ if(pre){ /* demo: no-op */ } else await ppPullCheckin(p,it);
        b.closest(".pp-pull-item").classList.add("done"); b.textContent="✓ في الأرشيف";
        window.toast&&toast("✓ اتضافت لأرشيفك");
        if(!pre) setTimeout(rerender,600);
      }catch(e){ b.disabled=false; b.textContent="＋ أرشيف"; window.toast&&toast("تعذر سحب الصورة"); }
    });
  }

  el.querySelectorAll("[data-pose]").forEach(b=>b.onclick=()=>{ S.ppPose=b.dataset.pose; el.querySelectorAll("[data-pose]").forEach(x=>x.classList.toggle("on",x===b)); });
  el.querySelectorAll("[data-pick]").forEach(b=>b.onclick=()=>{ sel[b.closest("[data-rail]").dataset.rail]=b.dataset.pick;
    if(sel.a===sel.b) sel[b.closest("[data-rail]").dataset.rail==="a"?"b":"a"]=null; rerender(); });
  el.querySelectorAll("[data-star]").forEach(b=>b.onclick=async()=>{ const x=photos.find(v=>String(v.id)===String(b.dataset.star)); if(!x) return;
    x.starred=!x.starred; window.toast&&toast(x.starred?"⭐ اتعلّمت من أفضل صورك":"اتشالت من المميزة");
    if(!pre){ try{ await ppStarCloud(x.id,x.starred); }catch(e){ x.starred=!x.starred; window.toast&&toast("مفيش نت — جرب تاني"); } }
    rerender(); });
  el.querySelectorAll("[data-del]").forEach(b=>b.onclick=async()=>{ if(!b.classList.contains("arm")){ b.classList.add("arm"); b.textContent="تأكيد؟"; setTimeout(()=>{ b.classList.remove("arm"); b.textContent="✕"; },2600); return; }
    const x=photos.find(v=>String(v.id)===String(b.dataset.del)); if(!x) return;
    if(pre){ photos.splice(photos.indexOf(x),1); window.toast&&toast("اتمسحت الصورة"); rerender(); return; }
    try{ await ppDelCloud(x); window.toast&&toast("اتمسحت الصورة"); rerender(); }
    catch(e){ window.toast&&toast("تعذر مسح الصورة"); } });
  const file=el.querySelector("#ppFile"), addBtn=el.querySelector("#ppAdd");
  if(addBtn){ addBtn.onclick=()=>file.click();
    file.onchange=async e=>{ const f=e.target.files[0]; if(!f) return;
      addBtn.disabled=true; addBtn.textContent="جارٍ الرفع…";
      try{ if(pre){ window.toast&&toast("وضع العرض"); } else { await ppAddCloud(p,f,S.ppPose||"front"); window.toast&&toast("✓ اتضافت الصورة لأرشيفك"); }
        if(!pre){ rerender(); return; } }
      catch(_){ window.toast&&toast("تعذر رفع الصورة"); }
      addBtn.disabled=false; addBtn.textContent="＋ ضيف صورة"; };
  }
};
})();


/* ---- bodyblueprint.js ---- */
;/* ======================================================================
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
