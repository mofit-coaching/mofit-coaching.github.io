/* MO FIT reactive hero: muscles light up under the visitor's finger or mouse on the landing/login.
   No libraries. GPU-cheap: one rAF per pointer move, 14 nodes. Fades out on scroll so it never covers text. */
(function(){
"use strict";
var login=document.getElementById("loginView");
if(!login) return;
var FIG='<svg id="rxFig" viewBox="0 0 220 320" aria-hidden="true">'
+'<ellipse class="m" cx="110" cy="30" rx="16" ry="18"/>'
+'<path class="m" d="M88 54 Q110 45 132 54 L126 70 Q110 62 94 70 Z"/>'
+'<path class="m" d="M82 68 Q106 60 109 73 L109 100 Q89 100 81 89 Q77 77 82 68 Z"/>'
+'<path class="m" d="M138 68 Q114 60 111 73 L111 100 Q131 100 139 89 Q143 77 138 68 Z"/>'
+'<path class="m" d="M79 70 Q62 72 58 88 Q55 102 64 108 L76 100 Q72 84 79 70 Z"/>'
+'<path class="m" d="M141 70 Q158 72 162 88 Q165 102 156 108 L144 100 Q148 84 141 70 Z"/>'
+'<path class="m" d="M56 108 Q50 126 55 142 Q59 152 67 150 Q73 148 72 134 L71 114 Q64 102 56 108 Z"/>'
+'<path class="m" d="M164 108 Q170 126 165 142 Q161 152 153 150 Q147 148 148 134 L149 114 Q156 102 164 108 Z"/>'
+'<path class="m" d="M94 106 H126 L122 160 Q110 168 98 160 Z"/>'
+'<path class="m" d="M55 148 Q51 168 57 184 L69 182 Q67 164 69 150 Z"/>'
+'<path class="m" d="M165 148 Q169 168 163 184 L151 182 Q153 164 151 150 Z"/>'
+'<path class="m" d="M92 170 Q86 212 89 246 L107 246 Q111 210 108 170 Z"/>'
+'<path class="m" d="M128 170 Q134 212 131 246 L113 246 Q109 210 112 170 Z"/>'
+'<path class="m" d="M89 254 Q86 280 91 302 L105 302 Q109 278 106 254 Z"/>'
+'<path class="m" d="M131 254 Q134 280 129 302 L115 302 Q111 278 114 254 Z"/>'
+'</svg>';
var layer=document.createElement("div");
layer.id="rxLayer"; layer.setAttribute("aria-hidden","true");
layer.innerHTML='<div id="rxSpot"></div>'+FIG;
login.insertBefore(layer,login.firstChild);
var spot=document.getElementById("rxSpot");
var muscles=[].slice.call(layer.querySelectorAll(".m"));
var reduced=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
var px=-999,py=-999,raf=null,lastMove=0,t0=Date.now();
function schedule(){if(!raf)raf=requestAnimationFrame(update);}
function update(){
  raf=null;
  if(login.classList.contains("hidden")){layer.classList.add("rx-off");return;}
  layer.classList.remove("rx-off");
  var fade=Math.min(1,(window.scrollY||0)/(window.innerHeight*0.55));
  layer.style.opacity=String(1-fade);
  var idle=Date.now()-Math.max(lastMove,t0);
  var x=px,y=py;
  if(!reduced&&idle>2500){ /* alive on its own: a slow wander so the hero breathes before anyone touches it */
    var t=(Date.now()-t0)/1000;
    x=window.innerWidth/2+Math.cos(t*0.5)*window.innerWidth*0.16;
    y=window.innerHeight*0.42+Math.sin(t*0.8)*window.innerHeight*0.14;
  }
  spot.style.left=x+"px";spot.style.top=y+"px";
  for(var i=0;i<muscles.length;i++){
    var m=muscles[i],b=m.getBoundingClientRect();
    var d=Math.hypot(b.left+b.width/2-x,b.top+b.height/2-y);
    m.classList.toggle("lit",d<95);
  }
  if(!reduced&&idle>2500) schedule();
}
window.addEventListener("pointermove",function(e){lastMove=Date.now();px=e.clientX;py=e.clientY;schedule();},{passive:true});
window.addEventListener("touchmove",function(e){var t=e.touches&&e.touches[0];if(t){lastMove=Date.now();px=t.clientX;py=t.clientY;schedule();}},{passive:true});
window.addEventListener("scroll",schedule,{passive:true});
window.addEventListener("resize",schedule,{passive:true});
schedule();
})();
