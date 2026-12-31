/* MOFIT intro "ignite" (see cine.css). Runs once when wow-a builds #spotA and the stage loader (#llScreen) has finished (or did not show). Skipped for reduced motion. */
(function(){
if(matchMedia("(prefers-reduced-motion:reduce)").matches) return;
var mo;
function go(s){
  if(s.classList.contains("mfCine")) return;
  var wm=s.querySelector(".sa-wm"), ecg=s.querySelector(".sa-ecg"), d=[2.85,3.15,3.45];
  s.querySelectorAll("h1").forEach(function(h){
    var n=[].slice.call(h.childNodes), i=0; h.textContent="";
    function w(x){var e=document.createElement("span");e.className="w";e.style.setProperty("--wd",d[Math.min(i++,2)]+"s");e.appendChild(x);h.appendChild(e);h.appendChild(document.createTextNode(" "));}
    n.forEach(function(x){ if(x.nodeType===3) x.textContent.split(/\s+/).filter(Boolean).forEach(function(t){w(document.createTextNode(t));}); else w(x); });
  });
  var L=[];
  function mk(c,h){var e=document.createElement("div");e.className="mfA "+c;e.innerHTML=h||"";s.appendChild(e);L.push(e);return e;}
  mk("mfVeil"); mk("mfStreak","<i></i>");
  var f=mk("mfFlash","<i></i>"), dot=mk("mfDot","<i></i>"), sp=mk("mfSparks","");
  var r=wm?wm.getBoundingClientRect():null, cx=innerWidth/2, cy=innerHeight*.42;
  if(r&&r.width){cx=r.left+r.width/2; cy=r.top+r.height/2;}
  f.firstChild.style.setProperty("--fx",cx+"px"); f.firstChild.style.setProperty("--fy",cy+"px");
  if(ecg){var q=ecg.getBoundingClientRect(); dot.firstChild.style.top=(q.top+q.height/2)+"px";}
  for(var k=0;k<10;k++){var p=document.createElement("i"),z=2+Math.random()*3;
    p.style.cssText="left:"+(8+Math.random()*84)+"%;width:"+z+"px;height:"+z+"px;--dx:"+(-40+Math.random()*80)+"px;animation-duration:"+(4+Math.random()*3)+"s;animation-delay:"+(.3+Math.random()*3.5)+"s";
    sp.appendChild(p);}
  /* spotlight ignites at the logo: aim the existing follow loop at it, hold until the sequence ends, then it wanders/follows as before */
  function aim(){dispatchEvent(new PointerEvent("pointermove",{clientX:cx,clientY:cy}));}
  aim(); setTimeout(aim,1800); setTimeout(aim,3600);
  s.classList.add("mfCine");
  setTimeout(function(){L.forEach(function(e){e.remove();});},8500);
}
var seen=0,t0=Date.now();
function chk(){var s=document.getElementById("spotA"); if(!s) return;
  var ll=document.getElementById("llScreen"); if(ll) seen=1;
  if(ll||(!seen&&Date.now()-t0<3500)) return;
  go(s); if(mo) mo.disconnect(); clearInterval(iv); return true;}
var iv=setInterval(chk,150); mo=new MutationObserver(chk); mo.observe(document.body,{childList:true});
setTimeout(function(){clearInterval(iv); if(mo) mo.disconnect();},15000);
})();
