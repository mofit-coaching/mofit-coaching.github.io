/* MOFIT pfx — one particle system for the whole site.
   1) living field behind every screen, 2) scroll passage streak between
   sections, 3) the ECG line that condenses into the current screen's shape.
   Budget: 1800 desktop / 900 phone, paused when hidden, off for reduced motion. */
(function(){
"use strict";
if(matchMedia("(prefers-reduced-motion: reduce)").matches) return;
var cv=document.createElement("canvas"); cv.id="pfx"; cv.setAttribute("aria-hidden","true");
document.documentElement.appendChild(cv);
var ctx=cv.getContext("2d"), W=0,H=0,DPR=Math.min(1.5,devicePixelRatio||1);
var PHONE=Math.min(innerWidth,innerHeight)<700;
var SHAPE_N=PHONE?320:900, FIELD_N=PHONE?240:700;
function size(){ W=innerWidth; H=innerHeight; cv.width=W*DPR; cv.height=H*DPR; ctx.setTransform(DPR,0,0,DPR,0,0); }
size(); addEventListener("resize",size,{passive:true});

var sprite=document.createElement("canvas"); sprite.width=sprite.height=24;
(function(){var g=sprite.getContext("2d"),r=g.createRadialGradient(12,12,0,12,12,12);
 r.addColorStop(0,"rgba(255,190,140,1)");r.addColorStop(.35,"rgba(255,120,40,.85)");r.addColorStop(1,"rgba(255,107,26,0)");
 g.fillStyle=r;g.fillRect(0,0,24,24);})();

var off=document.createElement("canvas"), octx=off.getContext("2d");
function sample(draw,n){
  off.width=Math.round(W); off.height=Math.round(H);
  octx.clearRect(0,0,off.width,off.height); octx.fillStyle="#fff"; octx.strokeStyle="#fff";
  try{ draw(octx,off.width,off.height); }catch(e){ return []; }
  var d=octx.getImageData(0,0,off.width,off.height).data, pts=[];
  function A(x,y){ return (x<0||y<0||x>=off.width||y>=off.height)?0:d[(y*off.width+x)*4+3]; }
  for(var y=0;y<off.height;y+=2) for(var x=0;x<off.width;x+=2){
    if(A(x,y)>128 && (A(x+4,y)<100||A(x-4,y)<100||A(x,y+4)<100||A(x,y-4)<100)) pts.push([x,y]);
  }
  var out=[]; if(!pts.length) return out;
  for(var i=0;i<n;i++){ var p=pts[(Math.random()*pts.length)|0]; out.push([p[0],p[1]]); }
  return out;
}
function dumbbell(g,w,h){ var cx=w/2,cy=h*.46,bar=w*.40,bh=h*.05;
  g.fillRect(cx-bar/2,cy-bh/2,bar,bh);
  [-1,1].forEach(function(s){
    g.beginPath(); g.ellipse(cx+s*(bar/2+w*.03),cy,w*.042,h*.15,0,0,7); g.fill();
    g.beginPath(); g.ellipse(cx+s*(bar/2+w*.072),cy,w*.028,h*.10,0,0,7); g.fill(); });
}
function body(g,w,h){ var cx=w/2,cy=h*.47;
  g.beginPath(); g.arc(cx,cy-h*.20,h*.05,0,7); g.fill();
  g.beginPath(); g.moveTo(cx-w*.05,cy-h*.14); g.lineTo(cx+w*.05,cy-h*.14);
  g.lineTo(cx+w*.08,cy+h*.02); g.lineTo(cx+w*.048,cy+h*.19); g.lineTo(cx-w*.048,cy+h*.19);
  g.lineTo(cx-w*.08,cy+h*.02); g.closePath(); g.fill();
  [-1,1].forEach(function(s){ g.beginPath(); g.moveTo(cx+s*w*.05,cy-h*.12); g.lineTo(cx+s*w*.12,cy+h*.05); g.lineWidth=w*.02; g.stroke(); });
}
function pulse(g,w,h){ var y=h*.5,x0=w*.1,x1=w*.9,n=200; g.lineWidth=h*.011; g.beginPath();
  for(var i=0;i<=n;i++){ var x=x0+(x1-x0)*i/n,k=(i/n)*8%1,yy=y;
    if(k>.42&&k<.58) yy=y-Math.sin((k-.42)/.16*Math.PI)*h*.1;
    i?g.lineTo(x,yy):g.moveTo(x,yy); }
  g.stroke();
}
function txt(t,px){ return function(g,w,h){ g.textAlign="center"; g.textBaseline="middle";
  g.font="800 "+px+"px Changa, sans-serif"; g.fillText(t,w/2,h*.47); }; }

var parts=[];
for(var i=0;i<SHAPE_N+FIELD_N;i++) parts.push({x:Math.random()*W,y:Math.random()*H,d:Math.random(),warm:Math.random(),s:1+Math.random()*1.5});

var cache={};
function T(key,draw){ var c=cache[key]; if(!c||c._w!==W||c._h!==H){ c=sample(draw,SHAPE_N); c._w=W; c._h=H; cache[key]=c; } return c; }

function currentShape(){
  if(document.getElementById("llScreen")) return ["dumbbell",dumbbell];
  var app=document.getElementById("appView");
  if(app && !app.classList.contains("hidden")){
    var tb=""; try{ tb=(typeof S!=="undefined"&&S&&S.tab)||""; }catch(e){}
    var m=window.PFXI&&PFXI.pick(tb); if(m) return m;
    var v=(document.querySelector(".view:not(.hidden)")||{}).id||"";
    if(/train/i.test(v)) return ["body",body];
    if(/nutrition|diet|food/i.test(v)) return ["num",txt("١٤٠",Math.round(H*.3))];
    return ["pulse",pulse];
  }
  return ["dumbbell",dumbbell];
}

var lastKey="", lastScroll=scrollY, streak=0, raf=0, running=true;
addEventListener("scroll",function(){ var y=scrollY; streak=Math.min(1,streak+Math.abs(y-lastScroll)/420); lastScroll=y; },{passive:true});
var fx=innerWidth/2, fy=innerHeight*.5, px=fx, py=fy;
addEventListener("pointermove",function(e){ fx=e.clientX; fy=e.clientY; },{passive:true});

var last=0;
function frame(t){
  raf=requestAnimationFrame(frame);
  if(!running) return;
  if(t-last<32) return;
  last=t;
  px+=(fx-px)*.08; py+=(fy-py)*.08;
  streak*=0.94;
  /* particles: login page guest only - plus one ~2.8s burst as the Phase loader opens over the app */
  var _app=document.getElementById('appView'), _in=_app&&!_app.classList.contains('hidden');
  var _ll=document.getElementById('llScreen'), _burst=false;
  if(_ll&&_in){ if(!window._pfxLlT) window._pfxLlT=performance.now(); _burst=(performance.now()-window._pfxLlT)<2800; }
  if(!_ll) window._pfxLlT=0;
  var _hide=_in&&!_burst;
  cv.classList.toggle('pfx-off',_hide);
  cv.style.zIndex=_burst?"10001":"";
  if(_hide) return;
  var sh=currentShape(); if(sh[0]!==lastKey){ lastKey=sh[0]; streak=1; } var cur=T(sh[0],sh[1]), st=streak;
  var inApp=!!(document.getElementById('appView')&&!document.getElementById('appView').classList.contains('hidden')), sc=sh[0]==='i-train'?.55:.7;
  ctx.clearRect(0,0,W,H);
  for(var j=SHAPE_N;j<parts.length;j++){
    var p=parts[j];
    p.x+=Math.cos(t*.00035+p.d*7)*.28; p.y+=Math.sin(t*.0003+p.d*9)*.28;
    if(p.x<0)p.x+=W; if(p.x>W)p.x-=W; if(p.y<0)p.y+=H; if(p.y>H)p.y-=H;
    var dx=p.x-px,dy=p.y-py,dd=dx*dx+dy*dy;
    if(dd<22000){ var f=(1-Math.sqrt(dd)/148)*2.4; p.x+=dx/(Math.sqrt(dd)+1)*f; p.y+=dy/(Math.sqrt(dd)+1)*f; }
    ctx.globalAlpha=.08+.20*p.warm;
    ctx.drawImage(sprite,p.x-3,p.y-3,6,6);
  }
  for(var s=0;s<SHAPE_N&&s<cur.length;s++){
    var q=parts[s], tg=cur[s], tx=tg[0], ty=tg[1];
    if(inApp){ tx=W*.5+(tx-W*.5)*sc; ty=H*.76+(ty-H*.5)*sc; }
    if(st>.02){ var lx=W*.5+(tg[0]-W*.5)*.15, ly=H*.5+(tg[1]-H*.5)*.10; tx=tx+(lx-tx)*st; ty=ty+(ly-ty)*st; }
    q.x+=(tx-q.x)*(.09+.06*q.d); q.y+=(ty-q.y)*(.09+.06*q.d);
    var ddx=q.x-px,ddy=q.y-py,dd2=ddx*ddx+ddy*ddy,ox=0,oy=0;
    if(dd2<18000){ var ff=(1-Math.sqrt(dd2)/134)*11; ox=ddx/(Math.sqrt(dd2)+1)*ff; oy=ddy/(Math.sqrt(dd2)+1)*ff; }
    ctx.globalAlpha=.30+.55*q.warm;
    ctx.drawImage(sprite,q.x+ox-4,q.y+oy-4,8+q.s,8+q.s);
  }
  ctx.globalAlpha=1;
}
raf=requestAnimationFrame(frame);
document.addEventListener("visibilitychange",function(){ running=!document.hidden; if(running) lastScroll=scrollY; });
})();
