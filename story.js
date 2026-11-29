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
const scenes=[...root.querySelectorAll(".sc")];
let tick=false;
function upd(){
 tick=false;
 const vh=innerHeight;
 const lastSc=scenes[scenes.length-1];
 for(const sc of scenes){
  const r=sc.getBoundingClientRect();
  const total=r.height-vh;
  const p=total>0? Math.min(1,Math.max(0,-r.top/total)) : 1;
  /* reveal: fade in over the first 35% of the scene, out after 92% (last scene stays lit) */
  const fadeOut=p>.92&&sc!==lastSc?Math.max(0,(1-p)/.08):1;
  const o=Math.min(1,p/.35)*fadeOut;
  const pin=sc.querySelector(".sc-pin");
  pin.style.setProperty("--p",p.toFixed(4));
  pin.style.setProperty("--lb",Math.min(1,p/.3).toFixed(3));
  sc.querySelector(".sc-in").style.setProperty("--o",o.toFixed(3));
 }
}
addEventListener("scroll",()=>{ if(!tick){ tick=true; requestAnimationFrame(upd); } },{passive:true});
addEventListener("resize",upd,{passive:true});
upd();
})();
