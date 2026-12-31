/* MO FIT cinematic scroll-story: drives --p (0..1 scene progress), --o (reveal)
   and --lb (letterbox) per scene from scroll position.
   Passive listeners, rAF-throttled, reduced-motion safe. */
(function(){
if(matchMedia("(prefers-reduced-motion:reduce)").matches) return;
const root=document.getElementById("story"); if(!root) return;
/* the story is public landing content: it follows the login view's visibility */
const lv=document.getElementById("loginView");
function sync(){ root.classList.toggle("hidden", !!lv && lv.classList.contains("hidden")); }
if(lv) new MutationObserver(sync).observe(lv,{attributes:true,attributeFilter:["class"]});
sync();
root.classList.add("armed");
const scenes=[...root.querySelectorAll(".sc")];
let tick=false;
function upd(){
 tick=false;
 const vh=innerHeight;
  for(const sc of scenes){
  const r=sc.getBoundingClientRect();
  const total=r.height-vh;
  const p=total>0? Math.min(1,Math.max(0,-r.top/total)) : 1;
  /* reveal: driven by the PIN's entrance (not container progress) so text
     is already visible before the pin covers the viewport center; never
     fades out - the next scene's opaque pin slides over it */
  const pin=sc.querySelector(".sc-pin");
  const e=Math.min(1,Math.max(0,1-pin.getBoundingClientRect().top/vh));
  const o=Math.min(1,Math.max(0,(e-0.22)/0.33));
  if(e>0.3) pin.classList.add("in");
  pin.style.setProperty("--p",p.toFixed(4));
  sc.querySelector(".sc-in").style.setProperty("--o",o.toFixed(3));
 }
}
addEventListener("scroll",()=>{ if(!tick){ tick=true; requestAnimationFrame(upd); } },{passive:true});
addEventListener("resize",upd,{passive:true});
upd();
})();
