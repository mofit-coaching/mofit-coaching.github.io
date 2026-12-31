/* ===== MOFIT wow-c: metal tilt + glare on pricing plan cards ===== */
(function(){
"use strict";
if(matchMedia("(prefers-reduced-motion: reduce)").matches) return;
if(!matchMedia("(pointer: fine)").matches) return;

function enhance(card){
  if(card.dataset.metal) return;
  card.dataset.metal="1";
  const cs=getComputedStyle(card);
  if(cs.position==="static") card.style.position="relative";
  card.style.transformStyle="preserve-3d";
  card.style.willChange="transform";
  const glare=document.createElement("i");
  glare.className="plan-glare"; glare.setAttribute("aria-hidden","true");
  card.appendChild(glare);
  let raf=0;
  card.addEventListener("pointermove",e=>{
    const r=card.getBoundingClientRect();
    const px=(e.clientX-r.left)/r.width, py=(e.clientY-r.top)/r.height;
    cancelAnimationFrame(raf);
    raf=requestAnimationFrame(()=>{
      card.style.transform=`perspective(900px) rotateY(${(px-.5)*-14}deg) rotateX(${(py-.5)*10}deg) translateZ(8px)`;
      glare.style.setProperty("--gx",(px*100)+"%");
      glare.style.setProperty("--gy",(py*100)+"%");
      glare.style.opacity="1";
    });
  });
  card.addEventListener("pointerleave",()=>{
    cancelAnimationFrame(raf);
    card.style.transition="transform .65s cubic-bezier(.2,1.5,.35,1)";
    card.style.transform="";
    glare.style.opacity="0";
    setTimeout(()=>{card.style.transition=""},650);
  });
}
function scan(){document.querySelectorAll("#plansBox .pq-card, #sheetPlans .pq-card, #plansBox a.plan").forEach(enhance)}
scan();
new MutationObserver(scan).observe(document.body,{childList:true,subtree:true});
})();
