/* ======================================================================
   MOFIT RECOVERY RING (rd-*) - Neon Night upgrade of the readiness card.
   Same three taps, same score, same recommendation, same storage keys as
   the original readiness card. Everything still comes from the client's
   own answers today (device only, resets each day). Nothing is measured,
   no invented data, and it never changes the program itself.
   readinessCardHTML(p) -> html string   mounted into #hReady on Home.
   wireReadiness(root,p) wires the taps.  Both names kept for views.js.
   ====================================================================== */
(function(){
if(window.__mofitReady) return; window.__mofitReady=1;

const Q=[
  {k:"e", t:"طاقة النهارده", w:40, o:["وحشة","عادية","تمام"]},
  {k:"s", t:"شد عضلي",      w:35, o:["كتير","شوية","مفيش"]},
  {k:"z", t:"نومك",         w:25, o:["قليل","متوسط","كويس"]}
];
const st=document.createElement("style"); st.textContent=`
.rd-card{border-radius:22px;padding:18px 16px;margin-bottom:14px;position:relative;overflow:hidden;
  background:radial-gradient(120% 60% at 50% 0,#1b1308 0,#0a0e18 55%,#05070d 100%);
  border:1px solid rgba(255,160,80,.28);
  box-shadow:0 18px 44px -22px rgba(0,0,0,.85),inset 0 0 0 1px rgba(255,140,40,.05)}
.rd-card:before{content:"";position:absolute;inset:-40% -20% auto;height:70%;pointer-events:none;
  background:radial-gradient(50% 60% at 50% 0,rgba(255,140,40,.14),transparent 70%)}
.rd-eye{display:inline-block;direction:ltr;font:800 9.5px/1 Outfit,system-ui,sans-serif;letter-spacing:.22em;
  color:rgba(255,178,102,.75);margin-bottom:5px}
.rd-h{display:flex;align-items:center;gap:10px;margin-bottom:12px;position:relative}
.rd-h .ic{flex:none;width:40px;height:40px;border-radius:13px;display:grid;place-items:center;font-size:1.1rem;
  background:linear-gradient(145deg,rgba(255,107,26,.25),rgba(255,179,71,.08));color:#FFB35C;
  box-shadow:inset 0 0 0 1px rgba(255,160,80,.35),0 0 18px -4px rgba(255,140,40,.45)}
.rd-h h2{margin:0;font:700 15.5px/1.3 Outfit,system-ui,sans-serif;color:#F4F7FE}
.rd-h small{display:block;font-weight:500;font-size:11px;color:#9AA7C2;margin-top:2px}
.rd-hero{display:flex;align-items:center;gap:14px;padding:13px 12px;border-radius:18px;position:relative;
  background:rgba(10,14,24,.55);border:1px solid rgba(148,163,196,.14)}
.rd-ring{flex:none;width:86px;height:86px;position:relative}
.rd-ring svg{display:block;transform:rotate(-90deg)}
.rd-ring .rd-prog{filter:drop-shadow(0 0 7px rgba(255,150,50,.55))}
.rd-ring b{position:absolute;inset:0;display:grid;place-items:center;font:800 24px/1 Anton,Outfit,system-ui,sans-serif;
  color:#FFE9C7;text-shadow:0 0 14px rgba(255,150,50,.45)}
.rd-ring b small{position:absolute;bottom:18px;font:600 8.5px/1 Outfit,system-ui,sans-serif;color:#7E8AAB;letter-spacing:.08em}
.rd-txt{flex:1;min-width:0}
.rd-txt b{display:block;font:700 13.5px/1.45 Outfit,system-ui,sans-serif;color:#F4F7FE}
.rd-txt small{display:block;font-size:11.5px;line-height:1.8;color:#9AA7C2;margin-top:3px}
.rd-card[data-band="low"] .rd-hero{border-color:rgba(255,107,26,.4)}
.rd-card[data-band="high"] .rd-hero{border-color:rgba(61,214,140,.35)}
.rd-card[data-band="high"] .rd-ring .rd-prog{filter:drop-shadow(0 0 7px rgba(61,214,140,.5))}
.rd-q{display:grid;gap:9px;margin-top:12px;position:relative}
.rd-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.rd-lbl{flex:none;width:96px;font-size:12px;color:#B9C4DC;font-weight:600}
.rd-opts{display:flex;gap:6px;flex:1;flex-wrap:wrap}
.rd-o{flex:1;min-width:62px;border:1px solid rgba(148,163,196,.2);background:rgba(148,163,196,.07);border-radius:11px;
  padding:8px 6px;font:600 12px/1 Outfit,system-ui,sans-serif;color:#AEB9D4;cursor:pointer;
  transition:transform .18s cubic-bezier(.2,.9,.2,1),background .18s,border-color .18s,color .18s,box-shadow .18s}
.rd-o:active{transform:scale(.96)}
.rd-o.on{background:linear-gradient(135deg,#FF6B1A,#FFB347);border-color:#FF8A2A;color:#160C04;font-weight:800;
  box-shadow:0 6px 20px -6px rgba(255,140,40,.55)}
.rd-trend{display:flex;align-items:center;gap:10px;margin-top:13px;position:relative}
.rd-tcap{flex:none;font-size:10.5px;color:#7E8AAB;font-weight:600}
.rd-tdots{display:flex;gap:6px;flex:1;justify-content:space-between}
.rd-td{width:27px;height:27px;border-radius:50%;display:grid;place-items:center;
  font:800 10.5px/1 Anton,Outfit,system-ui,sans-serif;
  background:rgba(148,163,196,.08);border:1px dashed rgba(148,163,196,.25);color:#5C6884}
.rd-td.full{border:1px solid rgba(255,160,80,.4);color:#FFD9AE;
  background:radial-gradient(circle at 50% 30,rgba(255,140,40,.22),rgba(255,140,40,.05))}
.rd-td.now{box-shadow:0 0 0 2px rgba(255,140,40,.35),0 0 12px -2px rgba(255,140,40,.5)}
.rd-note{margin:11px 0 0;font-size:10.5px;line-height:1.75;color:#66738F;position:relative}
@media(prefers-reduced-motion:reduce){.rd-o{transition:none}.rd-ring svg *{transition:none}}
`;

function keyFor(p){ return "mofit_ready_"+p.id+"_"+today(); }
function keyOn(p,ymd){ return "mofit_ready_"+p.id+"_"+ymd; }
function loadOn(p,ymd){ try{ return JSON.parse(localStorage.getItem(keyOn(p,ymd))||"{}"); }catch(e){ return {}; } }
function load(p){ return loadOn(p,today()); }
function ymdBack(n){ const d=new Date(); d.setDate(d.getDate()-n); d.setMinutes(d.getMinutes()-d.getTimezoneOffset()); return d.toISOString().slice(0,10); }
function score(ans){
  let s=0, n=0;
  Q.forEach(q=>{ if(ans[q.k]!=null){ s += (ans[q.k]+1)/3*q.w; n+=q.w; } });
  return n? Math.round(s/n*100) : null;
}
function band(v){ return v==null? null : v<50?"low" : v<75?"mid":"high"; }
function rec(v){
  if(v<50) return {t:"خفّف النهارده", s:"نزّل مجموعة واحدة من كل تمرين، وخلّي آخر مجموعة على RIR 3 (يعني تقدر تعمل 3 عدات زيادة). لو الشد العضلي كتير، خد يوم راحة."};
  if(v<75) return {t:"اتمرن عادي بس بتركيز", s:"كمّل برنامجك زي ما هو، بس خلّي آخر مجموعة على RIR 2 وسيب التمارين التقيلة لآخر الأسبوع."};
  return {t:"تمام، كمّل زي ما هو", s:"جسمك مستعد. اشتغل على الأوزان المخططة وخلّي آخر مجموعة على RIR 1-2."};
}
function ring(v){
  const r=36, c=2*Math.PI*r, off=c*(1-(v||0)/100), col=v<50?"#FF6B1A":v<75?"#FFB347":"#3DD68C";
  return `<div class="rd-ring"><svg width="86" height="86" viewBox="0 0 86 86">
    <defs><linearGradient id="rdg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#FF6B1A"/><stop offset="1" stop-color="${v>=75?"#3DD68C":"#FFD166"}"/>
    </linearGradient></defs>
    <circle cx="43" cy="43" r="${r}" fill="none" stroke="rgba(148,163,196,.15)" stroke-width="7"/>
    <circle class="rd-prog" cx="43" cy="43" r="${r}" fill="none" stroke="${v==null?"rgba(148,163,196,.15)":"url(#rdg)"}" stroke-width="7" stroke-linecap="round"
      stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}"
      style="transition:stroke-dashoffset .8s cubic-bezier(.2,.9,.2,1)"/></svg>
    <b>${v==null?"—":v}<small>من 100</small></b></div>`;
}
function trend(p){
  const cells=[];
  for(let i=6;i>=0;i--){
    const ymd=ymdBack(i), ans=loadOn(p,ymd), v=score(ans);
    const now=i===0;
    cells.push(`<span class="rd-td ${v!=null?"full":""} ${now?"now":""}" title="${ymd}${v!=null?": "+v:""}">${v!=null?v:""}</span>`);
  }
  return `<div class="rd-trend"><span class="rd-tcap">آخر ٧ أيام</span><div class="rd-tdots">${cells.join("")}</div></div>`;
}
function body(p){
  const ans=load(p), v=score(ans);
  const rows=Q.map(q=>`<div class="rd-row"><span class="rd-lbl">${q.t}</span><div class="rd-opts" data-q="${q.k}">${q.o.map((o,i)=>`<button class="rd-o ${ans[q.k]===i?"on":""}" data-v="${i}">${o}</button>`).join("")}</div></div>`).join("");
  const R=v!=null?rec(v):null;
  return `<div class="rd-card" data-band="${band(v)||"none"}">
    <div class="rd-h"><div class="ic">⚡</div><div><span class="rd-eye">RECOVERY RING</span><h2>استعداد النهارده<small>٣ دوسات قبل التمرين، وبعدها قرار واحد</small></h2></div></div>
    <div class="rd-hero">${ring(v)}<div class="rd-txt"><b>${R?R.t:"جاوب على التلاتة عشان يطلع قرارك"}</b><small>${R?R.s:"الدرجة بتتحسب من إجاباتك أنت بس: طاقة 40%، شد عضلي 35%، نوم 25%."}</small></div></div>
    <div class="rd-q">${rows}</div>
    ${trend(p)}
    <p class="rd-note">ده رأي استرشادي مبني على إحساسك النهارده، مش تشخيص طبي، وبيتصفّر كل يوم. برنامجك نفسه مش بيتغير. الأيام اللي فاتت بتتعرض من إجاباتك المسجلة على الجهاز ده بس.</p>
  </div>`;
}
function readinessCardHTML(p){
  if(!document.querySelector("style[data-rd]")){ st.setAttribute("data-rd","1"); document.head.appendChild(st); }
  return body(p);
}
function wireReadiness(root,p){
  const card=root.querySelector(".rd-card"); if(!card) return;
  card.querySelectorAll("[data-q]").forEach(g=>{
    g.querySelectorAll(".rd-o").forEach(b=>{
      b.onclick=()=>{
        const ans=load(p); ans[g.dataset.q]=+b.dataset.v;
        try{ localStorage.setItem(keyFor(p),JSON.stringify(ans)); }catch(e){}
        try{ navigator.vibrate&&navigator.vibrate(12); }catch(e){}
        root.innerHTML=body(p);
        wireReadiness(root,p);
      };
    });
  });
}
window.readinessCardHTML=readinessCardHTML;
window.wireReadiness=wireReadiness;
})();
