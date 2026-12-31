/* ======================================================================
   MOFIT ASK THE STUDY (ask-*) - Neon Night Q&A card for the client Home.
   Curated questions, every answer tied to a real peer-reviewed source.
   Sources: the verified set in receipts-data.js, plus the Kabiri Naeini
   2025 creatine/kidney meta-analysis (full text re-checked 2026-12-02:
   PMC12590749 - small transient serum-creatinine rise, no GFR change).
   Display-only: no program data, nothing measured, coach instructions
   stay the base. Self-mounts after #hMuscleMap or #hReady; views.js is
   not edited.
   ====================================================================== */
(function(){
if(window.__mofitAskStudy) return; window.__mofitAskStudy=1;

const QA=[
 {q:"هل الكرياتين بيضر الكلى؟",
  a:"في الناس الأصحاء، التحليل الشامل الأحدث (21 دراسة) لقى إن الكرياتين بيرفع الكرياتينين في الدم ارتفاع بسيط ومؤقت، وده غالباً من التمثيل الغذائي للكرياتين نفسه مش ضرر في الكلى - والأهم: مفيش أي تغيير في معدل ترشيح الكلى (GFR). خد بالك: أغلب الدراسات فتراتها قصيرة لمتوسطة، ولو عندك أي مرض كلى، الكلام لدكتورك الأول.",
  src:[["تأثير الكرياتين على وظيفة الكلى: مراجعة منهجية وتحليل شامل - Kabiri Naeini 2025 (BMC Nephrology)","https://pmc.ncbi.nlm.nih.gov/articles/PMC12590749/"]]},
 {q:"أوزان تقيلة ولا خفيفة للتضخيم؟",
  a:"الاتنين بيضخّموا تقريباً نفس المقدار طالما وصلت قريب من الفشل في المجموعة. التقيلة أحسن للقوة القصوى، والخفيفة أريح للمفاصل في تمارين العزل. عشان كده برنامجك مزيج من الاتنين.",
  src:[["أحمال تقيلة مقابل خفيفة: القوة والتضخيم - تحليل شامل، Schoenfeld 2017","https://pubmed.ncbi.nlm.nih.gov/28834797/"]]},
 {q:"كام مجموعة في الأسبوع للعضلة؟",
  a:"العلاقة طردية لحد معين: كل ما الحجم الأسبوعي يزيد، النمو يزيد، وبعدها العائد يقل. التحليل الشامل بيربط الحجم الأعلى (10+ مجموعات للعضلة في الأسبوع) بنمو أكبر من الأحجام القليلة - والكوتش بيوزّع ده على أيامك حسب مستواك.",
  src:[["العلاقة بين الحجم الأسبوعي ونمو العضلة - تحليل شامل، Schoenfeld 2017","https://pubmed.ncbi.nlm.nih.gov/27433992/"]]},
 {q:"أدرّب العضلة كام مرة في الأسبوع؟",
  a:"تدريب العضلة أكتر من مرة في الأسبوع بيدي نمو أحسن من مرة واحدة، طالما الحجم الكلي ثابت. عشان كده برنامجك بيوزّع كل عضلة على أكتر من يوم.",
  src:[["كم مرة ندرّب العضلة في الأسبوع - تحليل شامل، Schoenfeld 2019","https://pubmed.ncbi.nlm.nih.gov/30558493/"]]},
 {q:"ليه التمارين المركّبة قبل العزل؟",
  a:"المركّبة (سكوات، ديدليفت، بنش) بتحرّك أكتر من مفصل وعضلة في نفس الوقت، وبتحقق أعلى تكيفات في القوة والكتلة لكل دقيقة تدريب. العزل بيكمّلها بيستهدف نقاط محددة. الترتيب ده مقصود.",
  src:[["التمارين متعددة المفاصل مقابل مفردة المفصل - مراجعة 2016","https://pubmed.ncbi.nlm.nih.gov/27677913/"]]},
 {q:"هل السكوات بيضر الركبة؟",
  a:"بالتكنيك السليم والعمق المناسب ليك، الأدلة بتقول إن الحمل على الركبة والعمود الفقري في السكوات ضمن الحدود الآمنة، بل التدريج بيقوّي المفاصل والأنسجة. الوجع معناه وقفة ومراجعة فورمة - مش إن السكوات عدوك.",
  src:[["الحمل على الركبة والعمود الفقري مع عمق السكوات - Hartmann 2013 (Sports Med)","https://pubmed.ncbi.nlm.nih.gov/23821469/"]]}
];

const st=document.createElement("style"); st.setAttribute("data-ask","1"); st.textContent=`
.ask-card{border-radius:22px;padding:18px 16px;margin-bottom:14px;position:relative;overflow:hidden;
  background:radial-gradient(120% 60% at 50% 0,#1b1308 0,#0a0e18 55%,#05070d 100%);
  border:1px solid rgba(255,160,80,.28);
  box-shadow:0 18px 44px -22px rgba(0,0,0,.85),inset 0 0 0 1px rgba(255,140,40,.05)}
.ask-card:before{content:"";position:absolute;inset:-40% -20% auto;height:70%;pointer-events:none;
  background:radial-gradient(50% 60% at 50% 0,rgba(255,140,40,.14),transparent 70%)}
.ask-eye{display:inline-block;direction:ltr;font:800 9.5px/1 Outfit,system-ui,sans-serif;letter-spacing:.22em;
  color:rgba(255,178,102,.75);margin-bottom:5px}
.ask-h{display:flex;align-items:center;gap:10px;margin-bottom:12px;position:relative}
.ask-h .ic{flex:none;width:40px;height:40px;border-radius:13px;display:grid;place-items:center;font-size:1.1rem;
  background:linear-gradient(145deg,rgba(255,107,26,.25),rgba(255,179,71,.08));color:#FFB35C;
  box-shadow:inset 0 0 0 1px rgba(255,160,80,.35),0 0 18px -4px rgba(255,140,40,.45)}
.ask-h h2{margin:0;font:700 15.5px/1.3 Outfit,system-ui,sans-serif;color:#F4F7FE}
.ask-h small{display:block;font-weight:500;font-size:11px;color:#9AA7C2;margin-top:2px}
.ask-qs{display:flex;flex-wrap:wrap;gap:7px;position:relative}
.ask-q{border:1px solid rgba(148,163,196,.22);background:rgba(148,163,196,.07);border-radius:999px;
  padding:8px 13px;font:600 12px/1 Outfit,system-ui,sans-serif;color:#AEB9D4;cursor:pointer;
  transition:background .18s,border-color .18s,color .18s,box-shadow .18s}
.ask-q:active{transform:scale(.97)}
.ask-q.on{background:linear-gradient(135deg,#FF6B1A,#FFB347);border-color:#FF8A2A;color:#160C04;font-weight:800;
  box-shadow:0 6px 20px -6px rgba(255,140,40,.55)}
.ask-a{display:none;margin-top:12px;padding:13px 12px;border-radius:16px;position:relative;
  background:rgba(10,14,24,.55);border:1px solid rgba(255,160,80,.3)}
.ask-a.show{display:block}
.ask-a p{margin:0;font-size:12.5px;line-height:1.9;color:#DCE3F2}
.ask-src{display:flex;flex-direction:column;gap:7px;margin:10px 0 0;padding:0;list-style:none}
.ask-src a{display:flex;gap:9px;align-items:flex-start;background:rgba(148,163,196,.06);
  border:1px solid rgba(148,163,196,.16);border-radius:11px;padding:9px 11px;
  font-size:11.5px;line-height:1.7;color:#B9C4DC;text-decoration:none}
.ask-src a span{text-decoration:underline;text-decoration-color:rgba(255,140,40,.45);text-underline-offset:3px}
.ask-note{margin:11px 0 0;font-size:10.5px;line-height:1.75;color:#66738F;position:relative}
`;
if(!document.querySelector("style[data-ask]")) document.head.appendChild(st);

const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function cardHTML(){
  return `<div class="ask-card">
    <div class="ask-h"><div class="ic">🔬</div><div><span class="ask-eye">ASK THE STUDY</span><h2>اسأل الدراسة<small>أسئلة شائعة، إجابات من دراسات حقيقية</small></h2></div></div>
    <div class="ask-qs">${QA.map((x,i)=>`<button class="ask-q" data-i="${i}">${esc(x.q)}</button>`).join("")}</div>
    ${QA.map((x,i)=>`<div class="ask-a" data-a="${i}"><p>${esc(x.a)}</p><ul class="ask-src">${x.src.map(s=>`<li><a href="${esc(s[1])}" target="_blank" rel="noopener noreferrer"><b>🔗</b><span>${esc(s[0])}</span></a></li>`).join("")}</ul></div>`).join("")}
    <p class="ask-note">إجابات تثقيفية من دراسات محكّمة منشورة، مش نصيحة طبية شخصية، وتعليمات كابتن محمد في برنامجك هي الأساس دايماً.</p>
  </div>`;
}
function wire(card){
  card.querySelectorAll(".ask-q").forEach(b=>{
    b.onclick=()=>{
      const i=b.dataset.i, on=b.classList.contains("on");
      card.querySelectorAll(".ask-q").forEach(x=>x.classList.remove("on"));
      card.querySelectorAll(".ask-a").forEach(x=>x.classList.remove("show"));
      if(!on){ b.classList.add("on"); card.querySelector(`[data-a="${i}"]`).classList.add("show"); }
      try{ navigator.vibrate&&navigator.vibrate(10); }catch(e){}
    };
  });
}
function mount(){
  const anchor=document.getElementById("hMuscleMap")||document.getElementById("hReady");
  if(!anchor||!anchor.isConnected) return;
  if(typeof S==="undefined"||!S||S.me?.role!=="client") return;
  let host=document.getElementById("hAskStudy");
  if(!host){ host=document.createElement("div"); host.id="hAskStudy"; anchor.insertAdjacentElement("afterend",host); }
  if(!host.querySelector(".ask-card")){ host.innerHTML=cardHTML(); wire(host); }
}
let mo=null;
function arm(){
  const rdy=document.getElementById("hReady");
  if(!rdy) return;
  mount();
  if(mo) mo.disconnect();
  mo=new MutationObserver(()=>mount());
  mo.observe(rdy,{childList:true});
}
window.askStudyMount=arm;
if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",arm); else arm();
let tries=0; const iv=setInterval(()=>{ if(document.getElementById("hReady")||++tries>40){ arm(); if(document.getElementById("hReady")) clearInterval(iv); } },1000);
})();
