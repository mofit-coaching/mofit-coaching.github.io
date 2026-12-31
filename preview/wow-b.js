/* ===== MOFIT wow-b: particle dumbbell that assembles while you scroll.
   three.js (vendored, r128) lazy-loads only when the section nears the viewport.
   Fallbacks: no JS / no WebGL / no three / reduced-motion -> static stacked panels.
   Follows the login view's visibility like #story and #proofBand do. */
(function(){
if(window.__wowB) return; window.__wowB=1;
const root=document.getElementById("iron"); if(!root) return;
const lv=document.getElementById("loginView");
function sync(){ root.classList.toggle("hidden", !!lv && lv.classList.contains("hidden")); }
if(lv) new MutationObserver(sync).observe(lv,{attributes:true,attributeFilter:["class"]});
sync();
if(matchMedia("(prefers-reduced-motion:reduce)").matches) return; /* static panels */

const panels=[...root.querySelectorAll(".ir-panel")];
const bar=root.querySelector(".ir-bar i");
let inited=false, running=false, loading=false;

function loadThree(){
  if(window.THREE) return Promise.resolve();
  if(loading) return loading;
  loading=new Promise((res,rej)=>{
    const s=document.createElement("script");
    s.src="vendor/three.r128.min.js";
    s.onload=()=>res(); s.onerror=()=>rej(new Error("three failed"));
    document.head.appendChild(s);
  }).catch(e=>{ loading=null; throw e; });
  return loading;
}

function progress(){
  const r=root.getBoundingClientRect(), vh=innerHeight;
  const total=root.offsetHeight-vh;
  return total>0? Math.min(1,Math.max(0,-r.top/total)) : 1;
}

function init(){
  if(inited) return; inited=true;
  let renderer;
  try{
    const canvas=root.querySelector(".ir-c");
    renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});
  }catch(e){ inited=false; return; } /* no WebGL: stay static */
  root.classList.add("armed");
  const stage=root.querySelector(".ir-stage");
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  const scene=new THREE.Scene();
  const cam=new THREE.PerspectiveCamera(38,1,.1,100);
  const targets=[],colors=[];
  function cylPts(cx,r,len,n,colFn){
    for(let i=0;i<n;i++){
      const th=Math.random()*Math.PI*2, rr=r*Math.sqrt(Math.random());
      let x,y,z; const pick=Math.random();
      if(pick<.42){ x=cx+len/2; y=Math.cos(th)*rr; z=Math.sin(th)*rr; }
      else if(pick<.6){ x=cx-len/2; y=Math.cos(th)*rr; z=Math.sin(th)*rr; }
      else { x=cx+(Math.random()-.5)*len; y=Math.cos(th)*r; z=Math.sin(th)*r; }
      targets.push(x,y,z); colors.push(...colFn(x,y,z));
    }
  }
  const iron=()=>[0.75+Math.random()*.25, 0.82+Math.random()*.18, 1.0];
  const fire=()=>[1.0, 0.42+Math.random()*.2, 0.1];
  cylPts(0,.16,3.4,900,fire);
  [[1.15,.95,.22],[1.42,.75,.18],[1.62,.55,.16]].forEach(([x,r,t])=>{
    cylPts(x,r,t,1500,iron); cylPts(-x,r,t,1500,iron);
  });
  for(let s of [-1,1]) for(let i=0;i<420;i++){const th=i/420*Math.PI*2;targets.push(s*1.71,Math.cos(th)*.42,Math.sin(th)*.42);colors.push(1,.45,.1)}
  const N=targets.length/3;
  const start=new Float32Array(N*3);
  for(let i=0;i<N;i++){
    const th=Math.random()*Math.PI*2, ph=Math.acos(2*Math.random()-1), R=2.6+Math.random()*2.4;
    start[i*3]=R*Math.sin(ph)*Math.cos(th); start[i*3+1]=R*Math.sin(ph)*Math.sin(th); start[i*3+2]=R*Math.cos(ph);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.BufferAttribute(new Float32Array(targets),3));
  geo.setAttribute("color",new THREE.BufferAttribute(new Float32Array(colors),3));
  const tgt=new Float32Array(targets);
  const pts=new THREE.Points(geo,new THREE.PointsMaterial({size:.028,vertexColors:true,transparent:true,opacity:.95,blending:THREE.AdditiveBlending,depthWrite:false}));
  scene.add(pts);
  const halo=new THREE.PointLight(0xff6b1a,1.6,30); halo.position.set(0,1,3); scene.add(halo);
  function size(){
    const w=stage.clientWidth||innerWidth, h=stage.clientHeight||innerHeight;
    renderer.setSize(w,h); cam.aspect=w/h; cam.updateProjectionMatrix();
  }
  size(); addEventListener("resize",size,{passive:true});
  let raf=0;
  function frame(t){
    if(!running) return;
    const p=progress();
    if(bar) bar.style.width=(p*100)+"%";
    const a=Math.min(1,p/0.3);
    const e=1-Math.pow(1-a,3);
    const pos=geo.attributes.position.array;
    const jit=0.012*(1-e);
    for(let i=0;i<N;i++){
      pos[i*3]=start[i*3]+(tgt[i*3]-start[i*3])*e+(Math.random()-.5)*jit;
      pos[i*3+1]=start[i*3+1]+(tgt[i*3+1]-start[i*3+1])*e+(Math.random()-.5)*jit;
      pos[i*3+2]=start[i*3+2]+(tgt[i*3+2]-start[i*3+2])*e+(Math.random()-.5)*jit;
    }
    geo.attributes.position.needsUpdate=true;
    pts.rotation.y=p*Math.PI*2.4+t/12000;
    pts.rotation.x=Math.sin(t/2800)*.10;
    pts.position.y=Math.sin(t/1900)*.07;
    const rad=5.6-Math.sin(p*Math.PI)*1.2;
    cam.position.set(Math.sin(p*1.6)*1.2,.4+Math.sin(p*Math.PI)*.8,rad);
    cam.lookAt(0,0,0);
    halo.intensity=1.3+Math.sin(t/300)*.5;
    const seg=Math.min(panels.length-1,Math.floor(p*panels.length));
    panels.forEach((el,i)=>el.classList.toggle("on",i===seg));
    renderer.render(scene,cam);
    raf=requestAnimationFrame(frame);
  }
  const io=new IntersectionObserver(es=>{
    es.forEach(en=>{
      const on=en.isIntersecting&&!root.classList.contains("hidden");
      if(on&&!running){ running=true; size(); raf=requestAnimationFrame(frame); }
      else if(!on&&running){ running=false; cancelAnimationFrame(raf); }
    });
  },{rootMargin:"15% 0px"});
  io.observe(root);
}

if("IntersectionObserver" in window){
  const pre=new IntersectionObserver(es=>{
    if(es.some(e=>e.isIntersecting)){
      pre.disconnect();
      loadThree().then(init).catch(()=>{});
    }
  },{rootMargin:"200% 0px"});
  pre.observe(root);
}else{
  loadThree().then(init).catch(()=>{});
}
})();

/* hide the fixed landing skeleton while the iron section is on screen */
(function(){
  var root=document.getElementById("iron");
  if(!root||!("IntersectionObserver" in window)) return;
  new IntersectionObserver(function(es){
    es.forEach(function(e){ document.body.classList.toggle("iron-view",e.isIntersecting); });
  },{threshold:.12}).observe(root);
})();
