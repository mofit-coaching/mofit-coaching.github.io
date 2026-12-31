/* MOFIT wow-e: signature moment on a successful signup.
   Watches #suDone (signup.js reveals it when the request goes through) and
   writes the wordmark in light once, then gets out of the way. */
(function(){
"use strict";
if(matchMedia("(prefers-reduced-motion: reduce)").matches) return;
var played=false, ov=null, raf=0;

function end(){
  if(!ov) return;
  var el=ov; ov=null;
  cancelAnimationFrame(raf);
  removeEventListener("keydown",onKey);
  el.classList.add("sige-out");
  setTimeout(function(){ if(el.parentNode) el.parentNode.removeChild(el); },600);
}
function onKey(e){ if(e.key==="Escape") end(); }

function play(){
  if(ov||played) return;
  played=true;
  var WORD='<span class="sge-ghost">مو فيت</span><span class="sge-ink">مو فيت</span><span class="sge-edge">مو فيت</span><span class="sge-pen"></span>';
  ov=document.createElement("div");
  ov.id="sigE"; ov.setAttribute("role","dialog"); ov.setAttribute("aria-label","تم إرسال طلبك");
  ov.innerHTML='<button type="button" class="sge-skip">تخطي</button>'
    +'<div class="sge-stage"><div class="sge-word">'+WORD+'</div>'
    +'<div class="sge-sub">اسمك بيتكتب… وحكايتك بتبدأ</div>'
    +'<svg class="sge-ecg" viewBox="0 0 420 40" aria-hidden="true"><path d="M0,20 L120,20 L138,20 L150,4 L164,36 L176,10 L188,20 L300,20 L314,4 L328,36 L340,10 L352,20 L420,20"/></svg></div>';
  document.body.appendChild(ov);
  var pen=ov.querySelector(".sge-pen"), word=ov.querySelector(".sge-word");
  var sub=ov.querySelector(".sge-sub"), ecg=ov.querySelector(".sge-ecg");
  var D=1700, t0=performance.now();
  ov.querySelector(".sge-skip").addEventListener("click",end);
  ov.addEventListener("click",function(e){ if(e.target===ov) end(); });
  addEventListener("keydown",onKey);
  function frame(t){
    if(!ov) return;
    var k=Math.min(1,(t-t0)/D);
    var e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;
    ov.style.setProperty("--pm",(e*100).toFixed(2)+"%");
    var w=word.offsetWidth;
    pen.style.right=(e*w*0.94)+"px";
    pen.style.top=(34+Math.sin(e*Math.PI*3)*16)+"%";
    pen.style.opacity=k>=1?0:1;
    if(k>=1){
      sub.classList.add("on"); ecg.classList.add("on");
      setTimeout(end,1400);
      return;
    }
    raf=requestAnimationFrame(frame);
  }
  raf=requestAnimationFrame(frame);
}

var mo=new MutationObserver(function(){
  var d=document.getElementById("suDone");
  if(d && !d.classList.contains("hidden") && !played){ mo.disconnect(); play(); }
});
mo.observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:["class"]});
})();
