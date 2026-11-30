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
  if("IntersectionObserver" in window) new IntersectionObserver(function(en){f.classList.toggle("mf-off",!en[0].isIntersecting);}).observe(e);
}
function go(){document.querySelectorAll(".login-art .logo-big").forEach(function(e){
  mount(e); new MutationObserver(function(){mount(e);}).observe(e,{childList:true});});}
document.addEventListener("visibilitychange",function(){document.documentElement.classList.toggle("mf-hid",document.hidden);});
if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",go); else go();
})();

(function(){var seen=new WeakSet(),io="IntersectionObserver" in window?new IntersectionObserver(function(en){en.forEach(function(x){x.target.classList.toggle("mf-off",!x.isIntersecting);});}):null;
function sc(){document.querySelectorAll("#top .logo:not(.logo-big)").forEach(function(e){if(!seen.has(e)){seen.add(e);if(io)io.observe(e);}});}
function st(){var t=document.getElementById("top");if(!t)return;sc();new MutationObserver(sc).observe(t,{childList:true,subtree:true});}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",st);else st();})();
