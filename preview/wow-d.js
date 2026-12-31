/* ===== MOFIT wow-d: live proof band — odometer counters that roll when scrolled into view.
   Numbers are sample placeholders (marked أرقام توضيحية) until real figures are set.
   Follows the login view's visibility like #story does. No-JS fallback: plain numbers stay. */
(function(){
if(window.__wowD) return; window.__wowD=1;
const root=document.getElementById("proofBand"); if(!root) return;
const lv=document.getElementById("loginView");
function sync(){ root.classList.toggle("hidden", !!lv && lv.classList.contains("hidden")); }
if(lv) new MutationObserver(sync).observe(lv,{attributes:true,attributeFilter:["class"]});
sync();
if(matchMedia("(prefers-reduced-motion:reduce)").matches) return; /* keep static numbers */

const CYCLES=2;
function buildOdo(el){
  const ROW=el.clientHeight||64;
  const n=el.dataset.n||""; el.textContent="";
  [...n].forEach((ch,ci)=>{
    if(!/[0-9]/.test(ch)){
      const sep=document.createElement("span"); sep.className="pb-sep"; sep.textContent=ch;
      el.appendChild(sep); return;
    }
    const d=+ch, col=document.createElement("div"); col.className="pb-dig";
    const stop=CYCLES*10+d;
    for(let i=0;i<=stop;i++){ const s=document.createElement("span"); s.textContent=i%10; col.appendChild(s); }
    col.dataset.stop=stop;
    col.dataset.ty=(-stop*ROW)+"px";
    el.appendChild(col);
  });
}
/* orientation/resizes can change the CSS row height: re-align rolled columns */
let rolled=false;
addEventListener("resize",()=>{
  if(!rolled) return;
  root.querySelectorAll(".pb-odo").forEach(el=>{
    const ROW=el.clientHeight||64;
    el.querySelectorAll(".pb-dig").forEach(col=>{ col.style.transform="translateY("+(-col.dataset.stop*ROW)+"px)"; });
  });
},{passive:true});
const odos=[...root.querySelectorAll(".pb-odo")];
odos.forEach(buildOdo);
function roll(){
  rolled=true;
  root.querySelectorAll(".pb-dig").forEach((col,i)=>{
    col.style.transitionDelay=(i*90)+"ms";
    col.style.transform="translateY("+col.dataset.ty+")";
  });
}
if("IntersectionObserver" in window){
  const io=new IntersectionObserver(es=>{
    if(es.some(e=>e.isIntersecting)){ io.disconnect(); roll(); }
  },{threshold:.35});
  io.observe(root.querySelector(".pb-stats")||root);
  /* hide the fixed landing skeleton while the band is on screen */
  new IntersectionObserver(es=>{
    es.forEach(e=>document.body.classList.toggle("pb-view",e.isIntersecting));
  },{threshold:.12}).observe(root);
}else{
  roll();
}
})();
