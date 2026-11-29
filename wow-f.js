/* ===== MOFIT wow-f: magnetic UI + ember field (logged-out landing only) ===== */
(function(){
"use strict";
if(matchMedia("(prefers-reduced-motion: reduce)").matches) return;
const finePointer=matchMedia("(pointer: fine)").matches;
const lv=document.getElementById("loginView");
if(!lv) return;
const isActive=()=>!lv.classList.contains("hidden");

/* ---------- ember canvas ---------- */
const cv=document.createElement("canvas");
cv.id="emberField"; cv.setAttribute("aria-hidden","true");
document.body.appendChild(cv);
const ctx=cv.getContext("2d");
let W=0,H=0;
function size(){W=innerWidth;H=innerHeight;cv.width=W*devicePixelRatio;cv.height=H*devicePixelRatio;ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0)}
size(); addEventListener("resize",size);
const P=Array.from({length:34},()=>({x:Math.random()*innerWidth,y:Math.random()*innerHeight,r:.8+Math.random()*2.2,s:.25+Math.random()*.85,w:Math.random()*7,vx:0,vy:0}));
let mx=-9999,my=-9999;
addEventListener("pointermove",e=>{mx=e.clientX;my=e.clientY},{passive:true});

/* ---------- magnetic ---------- */
const MAG_SEL="#loginForm .btn.primary, .ltab, #askLink, #story .cta, .login-links a";
const mags=new Map(); // el -> state
function scanMags(){
  document.querySelectorAll(MAG_SEL).forEach(el=>{
    if(!mags.has(el)) mags.set(el,{x:0,y:0,vx:0,vy:0,tx:0,ty:0});
  });
}
scanMags();
new MutationObserver(scanMags).observe(lv,{subtree:true,childList:true});
let running=false, raf=0;
function loop(t){
  if(!running) return;
  // embers
  ctx.clearRect(0,0,W,H);
  for(const p of P){
    p.y-=p.s; p.w+=.02;
    let px=p.x+Math.sin(p.w)*14;
    const dx=px-mx, dy=p.y-my, d=Math.hypot(dx,dy);
    if(d<130&&d>0){p.vx+=dx/d*.45;p.vy+=dy/d*.45}
    p.vx*=.94;p.vy*=.94; px+=p.vx; p.y+=p.vy;
    if(p.y<-24){p.y=H+24;p.x=Math.random()*W;p.vx=p.vy=0}
    const a=.22+Math.abs(Math.sin(t/520+p.w))*.42;
    ctx.beginPath(); ctx.arc(px,p.y,p.r,0,7);
    ctx.fillStyle=`rgba(255,${120+((60*Math.sin(p.w))|0)},40,${a})`;
    ctx.shadowColor="rgba(255,107,26,.8)"; ctx.shadowBlur=7; ctx.fill(); ctx.shadowBlur=0;
  }
  // magnetic
  if(finePointer){
    for(const [el,m] of mags){
      if(!el.isConnected){mags.delete(el);continue}
      const r=el.getBoundingClientRect();
      if(r.width===0){continue}
      const cx=r.left+r.width/2-m.x, cy=r.top+r.height/2-m.y;
      const dx=mx-cx, dy=my-cy, d=Math.hypot(dx,dy);
      if(d<110){m.tx=dx*.38;m.ty=dy*.38}else{m.tx=0;m.ty=0}
      m.vx+=(m.tx-m.x)*.14; m.vy+=(m.ty-m.y)*.14; m.vx*=.78; m.vy*=.78; m.x+=m.vx; m.y+=m.vy;
      if(Math.abs(m.x)>.1||Math.abs(m.y)>.1) el.style.transform=`translate(${m.x.toFixed(1)}px,${m.y.toFixed(1)}px)`;
      else if(el.style.transform) el.style.transform="";
    }
  }
  raf=requestAnimationFrame(loop);
}
function sync(){
  const on=isActive()&&!document.hidden;
  if(on&&!running){running=true;raf=requestAnimationFrame(loop)}
  else if(!on&&running){running=false;cancelAnimationFrame(raf);ctx.clearRect(0,0,W,H);
    for(const [el,m] of mags){el.style.transform="";m.x=m.y=m.vx=m.vy=0}}
}
new MutationObserver(sync).observe(lv,{attributes:true,attributeFilter:["class"]});
document.addEventListener("visibilitychange",sync);
sync();
})();
