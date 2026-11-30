/* MOFIT logo "alive" effects layer (see logolife.css). Light: ~20 small elements, paused off-screen or in a hidden tab. */
(function(){
if(matchMedia("(prefers-reduced-motion:reduce)").matches) return;
function mount(e){
  if(e.querySelector(":scope > .mf-fx")) return;
  var art=getComputedStyle(e).backgroundImage; if(!art||art==="none") return;
  var f=document.createElement("span"); f.className="mf-fx"; f.setAttribute("aria-hidden","true"); f.style.setProperty("--mf-art",art);
  var h='<span class="mf-heat"><i></i></span><span class="mf-glint"><i></i></span>';
  [[10,70,5,4.2,.2],[24,50,-7,3.8,1.4],[38,35,8,4.6,2.6],[47,60,-5,4,.8],[58,40,7,4.4,3.1],[70,55,-8,3.9,1.9],[82,38,6,4.5,.5],[92,65,-6,4.1,2.3]]
    .forEach(function(a){h+='<i class="mf-em" style="left:'+a[0]+'%;top:'+a[1]+'%;--sx:'+a[2]+'px;--d:'+a[3]+'s;--l:'+a[4]+'s"></i>';});
  [[16.8,72,0],[32.2,83,1.7],[56.2,90,3.1],[81.2,91,.9],[86.3,80,2.4]]
    .forEach(function(a){h+='<i class="mf-dr" style="left:'+a[0]+'%;top:'+a[1]+'%;--l:'+a[2]+'s"></i>';});
  f.innerHTML=h; e.appendChild(f);
  /* lock the beat to the hero ECG line's clock */
  try{var p=document.querySelector(".hs-pulse"), pa=p&&p.getAnimations()[0];
    if(pa) e.getAnimations().forEach(function(a){ if(a.animationName==="mfBeat"||a.animationName==="mfAuraBeat") a.startTime=pa.startTime; });
    var au=e.querySelector(".mf-aura"); if(pa&&au) au.getAnimations().forEach(function(a){a.startTime=pa.startTime;});}catch(x){}
  if("IntersectionObserver" in window) new IntersectionObserver(function(en){f.classList.toggle("mf-off",!en[0].isIntersecting);}).observe(e);
}
function go(){document.querySelectorAll(".login-art .logo-big").forEach(function(e){
  mount(e); new MutationObserver(function(){mount(e);}).observe(e,{childList:true});});}
document.addEventListener("visibilitychange",function(){document.documentElement.classList.toggle("mf-hid",document.hidden);});
if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",go); else go();
})();
