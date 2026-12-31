/* MOFIT screen bundle: motion (build 20261231-homefold1) */

/* ---- motionlab.js ---- */
;/* ======================================================================
   MOFIT MOTION LAB (ml-*) — a still, 2D model of any barbell movement.

   One engine, many movement patterns. A pattern is a way of posing the same
   sagittal skeleton (ankle, knee, hip, shoulder, elbow, hand) against a
   support and a load. Every exercise in the library is mapped onto a pattern
   by its name, so a new exercise needs no new code.

   What the numbers are, and are not:
   - Segment lengths and masses: Winter 2009 (Table 4.1) fractions of stature
     and body mass, overridable per person.
   - Joint moments: quasi-static inverse dynamics. Every external force is
     vertical (gravity, and a floor or bar reaction), so the moment at a joint
     is the sum of those forces distal to it times their horizontal distance
     from it. No inertia, no horizontal ground reaction.
   - McLaughlin 1978: a static model is within ~10% of a dynamic one for a
     parallel squat. Nothing here is a measurement and nothing is a diagnosis.

   Public surface: MOFITMotion.{PATTERNS, classify, geom, pose, diagnose, mount}
   ====================================================================== */
(function(){
if(window.MOFITMotion) return;

var D=Math.PI/180, G=9.80665;
function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
function n0(v){ return Math.round(v); }
function n1(v){ return Math.round(v*10)/10; }

/* ---- Winter 2009, Table 4.1: fractions of stature -------------------- */
var SEG={
  footLen:0.152, ankleH:0.039, kneeH:0.285, hipH:0.530, shoulderH:0.818,
  headH:0.130, femur:0.245, tibia:0.246, torso:0.288,
  upperArm:0.186, foreArm:0.146, hand:0.108,
  hipHalf:0.0955, shoulderHalf:0.115
};
/* ---- Winter 2009: segment mass fractions (both sides where bilateral) - */
var MASS={
  foot:0.029, shank:0.093, thigh:0.200,
  pelvis:0.142, abdomen:0.139, thorax:0.216, head:0.081, arms:0.100
};
var CTHIGH=0.433, CSHANK=0.433;

/* ======================================================================
   1. BODY
   ====================================================================== */
function geom(c){
  var H=+c.heightCm||175;
  var r={ foot:c.footR||SEG.footLen, tibia:c.tibiaR||SEG.tibia,
          femur:c.femurR||SEG.femur, torso:c.torsoR||SEG.torso };
  var g={
    H:H, weightKg:+c.weightKg||80,
    footLen:r.foot*H, tibia:r.tibia*H, femur:r.femur*H, torso:r.torso*H,
    ankleH:SEG.ankleH*H, headH:SEG.headH*H, kneeH:SEG.kneeH*H,
    hipHalf:SEG.hipHalf*H, shoulderHalf:SEG.shoulderHalf*H,
    upperArm:SEG.upperArm*H, foreArm:SEG.foreArm*H, hand:SEG.hand*H
  };
  g.arm=g.upperArm+g.foreArm+g.hand;      /* shoulder to hand, straight */
  g.standHip=g.ankleH+g.tibia+g.femur;
  return g;
}

/* ======================================================================
   2. SKELETON: joint positions for a pose, plus where the body is supported
      and where the load sits. Everything downstream is pattern-agnostic.
      Points are {x,y} in cm, x forward, y up, origin on the floor.
   ====================================================================== */
function skeleton(o){
  /* o: {ankle, knee, hip, shoulder, elbow, hand, head, toe, heel} */
  var s={};
  for(var k in o) s[k]=o[k];
  return s;
}
/* a point at distance len from a, at angle deg from vertical, forward positive */
function ray(a,len,deg){
  var r=deg*D;
  return {x:a.x+len*Math.sin(r), y:a.y+len*Math.cos(r)};
}
function mid(a,b){ return {x:(a.x+b.x)/2,y:(a.y+b.y)/2}; }
function lerpPt(a,b,t){ return {x:a.x+(b.x-a.x)*t, y:a.y+(b.y-a.y)*t}; }

/* the body's centre of mass for a skeleton, in cm and kg */
function comOf(g,s,barKg,barPt){
  var W=g.weightKg, tot=W+barKg;
  var footC=mid(s.heel,s.toe);
  var shankC=lerpPt(s.ankle,s.knee,CSHANK);
  var thighC=lerpPt(s.hip,s.knee,CTHIGH);
  var pel=lerpPt(s.hip,s.shoulder,0.05);
  var abd=lerpPt(s.hip,s.shoulder,0.35);
  var thx=lerpPt(s.hip,s.shoulder,0.72);
  var headC=lerpPt(s.shoulder,s.head,0.55);
  var armC=lerpPt(s.shoulder,s.hand,0.45);
  var m={foot:MASS.foot*W,shank:MASS.shank*W,thigh:MASS.thigh*W,pelvis:MASS.pelvis*W,
         abdomen:MASS.abdomen*W,thorax:MASS.thorax*W,head:MASS.head*W,arms:MASS.arms*W};
  var x=(m.foot*footC.x+m.shank*shankC.x+m.thigh*thighC.x+m.pelvis*pel.x+
         m.abdomen*abd.x+m.thorax*thx.x+m.head*headC.x+m.arms*armC.x+barKg*barPt.x)/tot;
  var y=(m.foot*footC.y+m.shank*shankC.y+m.thigh*thighC.y+m.pelvis*pel.y+
         m.abdomen*abd.y+m.thorax*thx.y+m.head*headC.y+m.arms*armC.y+barKg*barPt.y)/tot;
  return {x:x,y:y,tot:tot,
    parts:{foot:footC,shank:shankC,thigh:thighC,pelvis:pel,abdomen:abd,thorax:thx,head:headC,arms:armC},
    mass:m};
}

/* moment about joint J of every vertical force distal to it.
   distal: array of segment keys; contacts: array of {x,share} already in N. */
function momentAt(g,cm,J,distal,contacts,loadN,loadX){
  var m=cm.mass, sum=0;
  distal.forEach(function(k){ sum += m[k]*G*(cm.parts[k].x-J.x); });
  (contacts||[]).forEach(function(c){ sum += c.F*(c.x-J.x); });
  if(loadN) sum += loadN*(loadX-J.x);
  return sum/100;                                   /* N·m */
}
/* ======================================================================
   3. PATTERNS
   Each pattern turns the inputs into a skeleton, a support and a load.
   Everything after that (centre of mass, moments, balance, diagnosis) is
   shared, so a new pattern needs no new maths and a new exercise needs no
   new pattern.
   ====================================================================== */
function footBase(g,w,heelX){
  var hx=heelX||0;
  var heelLift=g.footLen*Math.sin(w);
  var toeX=hx+g.footLen*Math.cos(w);
  var ax=hx+0.25*g.footLen*Math.cos(w)+g.ankleH*Math.sin(w);
  var ay=heelLift-0.25*g.footLen*Math.sin(w)+g.ankleH*Math.cos(w);
  return {heel:{x:hx,y:heelLift}, toe:{x:toeX,y:0}, ankle:{x:ax,y:ay}, w:w, heelLift:heelLift};
}
/* the point on the sole the mass belongs over: ~4 cm in front of the ankle */
function balancePoint(g,fb){ return clamp(fb.ankle.x+0.15*g.footLen,0.18*g.footLen,0.82*g.footLen); }

/* torso lean that puts a given reference point (COM or the bar) on the target */
function leanFor(g,fb,yh,s,target,ref,barKg){
  var K={x:fb.ankle.x+g.tibia*Math.sin(s), y:fb.ankle.y+g.tibia*Math.cos(s)};
  var tf=Math.acos(clamp((yh-K.y)/g.femur,-1,1));
  var hip={x:K.x-g.femur*Math.sin(tf), y:K.y+g.femur*Math.cos(tf)};
  function build(t){
    var sh={x:hip.x+g.torso*Math.sin(t), y:hip.y+g.torso*Math.cos(t)};
    var hand={x:sh.x, y:sh.y-g.arm*0.35};
    var sk={ankle:fb.ankle,knee:K,hip:hip,shoulder:sh,elbow:mid(sh,hand),hand:hand,
            head:{x:sh.x+g.headH*0.55*Math.sin(t), y:sh.y+g.headH*0.55*Math.cos(t)},
            heel:fb.heel,toe:fb.toe};
    return {sk:sk,tf:tf,t:t};
  }
  var lo=-20*D, hi=70*D, best=build(0), ok=true;
  function refX(b){ return ref==="bar" ? b.sk.shoulder.x : comOf(g,b.sk,barKg,b.sk.shoulder).x; }
  var bLo=build(lo), bHi=build(hi);
  if(refX(bHi)<target){ best=bHi; ok=false; }
  else if(refX(bLo)>target){ best=bLo; ok=false; }
  else{
    for(var i=0;i<20;i++){
      var t=(lo+hi)/2, b=build(t);
      if(refX(b)<target) lo=t; else hi=t;
    }
    best=build(t);
  }
  best.ok=ok;
  return best;
}

var PATTERNS={};

/* ---------------- SQUAT ---------------- */
PATTERNS.squat={
  id:"squat", label:"قرفصاء", family:"squat",
  param:{key:"depth", label:"العمق", min:0, max:100, def:60},
  uses:["bar","wedge","ankleLimit","stance","loadDist","kneePastToe"],
  loadWhere:"shoulder",
  solve:function(g,o){
    var fb=footBase(g,(o.wedge||0)*D);
    var target=balancePoint(g,fb);
    var depth=clamp(o.depth/100,0,1);
    var yh=g.standHip-(g.standHip-SEG.kneeH*g.H)*depth;
    var sAnkle=(o.ankleLimit||40)*D+fb.w;
    var sKin=Math.acos(clamp((yh-fb.ankle.y-g.femur)/g.tibia,-1,1));
    var sMax=Math.min(sAnkle,sKin), clamped=false;
    if(o.kneePastToe){
      var sToe=Math.asin(clamp((fb.toe.x-fb.ankle.x)/g.tibia,-1,1));
      if(sToe<sMax){ sMax=Math.max(sToe,0); clamped=true; }
    }
    /* the shin angle a body picks: the one that needs least knee+hip moment */
    var best=null;
    for(var i=0;i<=14;i++){
      var ss=sMax*i/14, b=leanFor(g,fb,yh,ss,target,"com",o.bar||0);
      if(!b.ok) continue;
      var cm=comOf(g,b.sk,o.bar||0,b.sk.shoulder);
      var knee=momentAt(g,cm,b.sk.knee,["foot","shank"],[{x:cm.x,F:cm.tot*G}],0,0);
      var hip=momentAt(g,cm,b.sk.hip,["foot","shank","thigh"],[{x:cm.x,F:cm.tot*G}],0,0);
      var cost=knee*knee+hip*hip;
      if(!best||cost<best.cost) best={s:ss,cost:cost};
    }
    var sOpt=best?best.s:sMax*0.6;
    var bias=clamp(o.loadDist||0,-100,100)/100;
    var s=bias>=0?sOpt+(sMax-sOpt)*bias:sOpt*(1+bias);
    var b=leanFor(g,fb,yh,clamp(s,0,sMax),target,"com",o.bar||0);
    return {sk:b.sk, contacts:[{pt:fb.heel},{pt:fb.toe}], loadKg:o.bar||0,
      loadPt:b.sk.shoulder, barPt:b.sk.shoulder,
      meta:{ok:b.ok, sOpt:sOpt/D, sAnkle:sAnkle/D, clamped:clamped,
            depth:depth, target:target, foot:fb, s:s/D, tf:b.tf/D, lean:b.t/D}};
  },
  angles:function(p){ return [
    ["كاحل",n0(p.dorsi)+"°"],["ركبة",n0(p.kneeFlex)+"°"],["ورك",n0(p.hipFlex)+"°"],
    ["ميل الجذع",n0(p.lean)+"°"],["الساق عن العمودي",n0(p.shin)+"°"],
    ["الورك عن الأرض",n0(p.hipHeight/p.g.H*100)+"%"]]; },
  joints:function(){ return [
    ["كاحل",{d:["foot"],c:"foot"}],["ركبة",{d:["foot","shank"],c:"foot"}],
    ["ورك",{d:["foot","shank","thigh"],c:"foot"}]]; }
};

/* ---------------- HINGE ---------------- */
PATTERNS.hinge={
  id:"hinge", label:"سحب من الأرض", family:"hinge",
  param:{key:"lean", label:"الهينج (ميل الجذع)", min:0, max:85, def:55},
  uses:["bar","wedge","ankleLimit","stance","loadDist"],
  loadWhere:"hand",
  solve:function(g,o){
    var fb=footBase(g,(o.wedge||0)*D);
    var target=balancePoint(g,fb);
    var t=clamp(o.lean,0,85)*D;
    var s=(o.loadDist||0)>=0?0.10+0.12*Math.sin(t):0.05;
    s=clamp(s+((o.ankleLimit||40)<30?0.03:0),0,0.7);
    var K={x:fb.ankle.x+g.tibia*Math.sin(s), y:fb.ankle.y+g.tibia*Math.cos(s)};
    /* the bar hangs from the hands, so the shoulder sits over the balance point */
    var hipX=target-g.torso*Math.sin(t);
    var tf=Math.asin(clamp((K.x-hipX)/g.femur,-1,1));
    var hip={x:K.x-g.femur*Math.sin(tf), y:K.y+g.femur*Math.cos(tf)};
    var sh={x:hip.x+g.torso*Math.sin(t), y:hip.y+g.torso*Math.cos(t)};
    var hand={x:sh.x+0.02*g.H, y:sh.y-g.arm*0.92};
    var sk={ankle:fb.ankle,knee:K,hip:hip,shoulder:sh,elbow:mid(sh,hand),hand:hand,
            head:{x:sh.x+g.headH*0.55*Math.sin(t),y:sh.y+g.headH*0.55*Math.cos(t)},
            heel:fb.heel,toe:fb.toe};
    return {sk:sk, contacts:[{pt:fb.heel},{pt:fb.toe}], loadKg:o.bar||0, loadPt:hand, barPt:hand,
      meta:{ok:true, target:target, foot:fb, s:s/D, tf:tf/D, lean:t/D, barH:hand.y}};
  },
  angles:function(p){ return [
    ["كاحل",n0(p.dorsi)+"°"],["ركبة",n0(p.kneeFlex)+"°"],["ورك",n0(p.hipFlex)+"°"],
    ["ميل الجذع",n0(p.lean)+"°"],["الساق عن العمودي",n0(p.shin)+"°"],
    ["البار عن الأرض",n0(p.barH)+" سم"]]; },
  joints:function(){ return [
    ["كاحل",{d:["foot"],c:"foot"}],["ركبة",{d:["foot","shank"],c:"foot"}],
    ["ورك",{d:["foot","shank","thigh"],c:"foot"}]]; }
};

/* ---------------- LUNGE / SPLIT ---------------- */
PATTERNS.lunge={
  id:"lunge", label:"طعن / سبليت", family:"lunge",
  param:{key:"depth", label:"النزول", min:0, max:100, def:60},
  uses:["bar","stance","ankleLimit","loadDist"],
  loadWhere:"shoulder",
  solve:function(g,o){
    var fb=footBase(g,0,0);
    var target=balancePoint(g,fb);
    var d=clamp(o.depth/100,0,1);
    var yh=g.standHip-(g.standHip-SEG.kneeH*g.H*1.02)*d;
    var sAnkle=(o.ankleLimit||40)*D;
    var sKin=Math.acos(clamp((yh-fb.ankle.y-g.femur)/g.tibia,-1,1));
    var sMax=Math.min(sAnkle,sKin)*0.72;
    var b=leanFor(g,fb,yh,sMax*0.8,target,"com",o.bar||0);
    /* the back leg trails: knee behind and below the hip, toe on the floor */
    var bk={x:b.sk.hip.x-g.femur*0.82, y:Math.max(0.04*g.H,b.sk.hip.y-g.femur*0.55)};
    var btoe={x:bk.x-g.tibia*0.80, y:0};
    b.sk.backKnee=bk; b.sk.backToe=btoe;
    return {sk:b.sk, contacts:[{pt:fb.heel},{pt:fb.toe},{pt:btoe,share:0.28}],
      loadKg:o.bar||0, loadPt:b.sk.shoulder, barPt:b.sk.shoulder,
      meta:{ok:b.ok,target:target,foot:fb,s:sMax/D,tf:b.tf/D,lean:b.t/D,depth:d}};
  },
  angles:function(p){ return [
    ["ركبة أمامية",n0(p.kneeFlex)+"°"],["ورك أمامي",n0(p.hipFlex)+"°"],
    ["ميل الجذع",n0(p.lean)+"°"],["كاحل أمامي",n0(p.dorsi)+"°"],
    ["الساق الأمامية",n0(p.shin)+"°"],["ركبة خلفية",n0(180-p.kneeFlex*0.9)+"°"]]; },
  joints:function(){ return [
    ["ركبة أمامية",{d:["foot","shank"],c:"front"}],
    ["ورك أمامي",{d:["foot","shank","thigh"],c:"front"}]]; }
};

/* ---------------- PUSH ---------------- */
PATTERNS.push={
  id:"push", label:"دفع", family:"push",
  param:{key:"press", label:"مسار الدفع", min:0, max:100, def:20},
  uses:["bar","press","tuck","incline"],
  loadWhere:"hand",
  solve:function(g,o){
    var kind=o.pushKind||"bench";         /* bench | overhead | pushup */
    var tuck=clamp((o.tuck==null?35:+o.tuck),5,80)*D;   /* elbow flare / humerus angle */
    var t=clamp(o.press/100,0,1);         /* 0 = bottom, 1 = lockout */
    var sk, contacts, barPt, meta={ok:true,kind:kind};

    if(kind==="pushup"){
      var fb=footBase(g,0,0);
      var toe={x:fb.toe.x,y:0};
      var handY=0.06*g.H;
      var hipH=0.30*g.H;
      var hip={x:toe.x-0.52*g.H, y:hipH};
      var sh={x:hip.x-0.30*g.H, y:hipH+0.02*g.H};
      var hand={x:sh.x+0.30*g.H*Math.cos(tuck), y:handY};
      var el=lerpPt(sh,hand,0.5);
      sk={ankle:fb.ankle,knee:mid(hip,toe),hip:hip,shoulder:sh,elbow:el,hand:hand,
          head:{x:sh.x-0.06*g.H,y:sh.y+0.05*g.H},heel:fb.heel,toe:toe,handC:hand};
      contacts=[{pt:toe,share:0.30},{pt:hand,share:0.70,hand:true}];
      meta.hipH=hipH;
      return {sk:sk,contacts:contacts,loadKg:0,loadPt:hand,barPt:hand,meta:meta};
    }

    /* standing or bench: shoulder at a height, arm chain to the bar */
    var bench = kind==="bench";
    var shY = bench? 0.33*g.H : 0.82*g.H;
    var shX = 0.10*g.H;
    var sh={x:shX,y:shY};
    var arm=g.arm*(bench?1:1);
    var reach=bench? (0.18+0.42*t) : (0.72+0.20*t);
    var ang=(bench? 12 : 8)*D;
    var hand={x:shX+Math.sin(ang)*arm*reach*0.55, y:shY+Math.cos(ang)*arm*reach*0.55};
    var el={x:shX-Math.cos(tuck)*g.upperArm*0.9, y:shY+Math.sin(tuck)*g.upperArm*0.55};
    var fb=footBase(g,0,-0.18*g.H);
    sk={ankle:fb.ankle,knee:{x:fb.ankle.x+0.06*g.H,y:0.28*g.H},hip:{x:shX-0.16*g.H,y:bench?shY-0.04*g.H:shY-0.30*g.H},
        shoulder:sh,elbow:el,hand:hand,head:{x:shX-0.10*g.H,y:shY+0.05*g.H},heel:fb.heel,toe:fb.toe};
    contacts= bench ? [{pt:sh,share:0.72,noForce:true},{pt:fb.toe,share:0.28}]
                    : [{pt:fb.heel},{pt:fb.toe}];
    meta.ok=true;
    return {sk:sk,contacts:contacts,loadKg:o.bar||0,loadPt:hand,barPt:hand,meta:meta};
  },
  angles:function(p){ return [
    ["كوع",n0(p.elbowAngle)+"°"],["كتف",n0(p.shoulderAngle)+"°"],
    ["مسافة البار عن الكتف",n0(p.barArm)+" سم"],["الجذع",n0(p.lean)+"°"],
    ["ورك",n0(p.hipFlex)+"°"],["ركبة",n0(p.kneeFlex)+"°"]]; },
  joints:function(){ return [
    ["كوع",{d:["arms"],c:"none"}],["كتف",{d:["arms"],c:"none"}]]; }
};

/* ---------------- PULL ---------------- */
PATTERNS.pull={
  id:"pull", label:"سحب", family:"pull",
  param:{key:"pull", label:"السحب", min:0, max:100, def:30},
  uses:["bar","pull","tuck"],
  loadWhere:"hand",
  solve:function(g,o){
    var kind=o.pullKind||"row";          /* row | hang */
    var t=clamp(o.pull/100,0,1);
    var tuck=clamp((o.tuck==null?40:+o.tuck),5,80)*D;
    var sk, contacts, meta={ok:true,kind:kind};
    if(kind==="hang"){
      var barY=g.standHip+g.torso+0.10*g.H;
      var sh={x:0.10*g.H, y:barY-g.arm*(0.98-0.30*t)};
      var hand={x:sh.x+0.03*g.H, y:barY};
      var el={x:sh.x-0.04*g.H, y:sh.y+g.upperArm*0.55};
      var hip={x:sh.x-0.02*g.H, y:sh.y-g.torso};
      sk={ankle:{x:hip.x-0.03*g.H,y:hip.y-0.80*g.H},knee:{x:hip.x-0.02*g.H,y:hip.y-0.42*g.H},
          hip:hip,shoulder:sh,elbow:el,hand:hand,head:{x:sh.x,y:sh.y+0.10*g.H},
          heel:{x:hip.x-0.05*g.H,y:0},toe:{x:hip.x+0.01*g.H,y:0}};
      contacts=[{pt:hand,share:1,hand:true}];
      return {sk:sk,contacts:contacts,loadKg:0,loadPt:hand,barPt:hand,meta:meta};
    }
    /* bent-over row / pulldown: torso hinged, load at the hands */
    var fb=footBase(g,0,0);
    var lean=(o.lean==null?55:+o.lean)*D;
    var K={x:fb.ankle.x+0.10*g.tibia, y:fb.ankle.y+g.tibia*0.99};
    var hip={x:K.x-g.femur*Math.sin(0.5), y:K.y+g.femur*Math.cos(0.5)};
    var sh={x:hip.x+g.torso*Math.sin(lean), y:hip.y+g.torso*Math.cos(lean)};
    var hand={x:sh.x+0.06*g.H+0.10*g.H*t, y:sh.y-g.arm*(0.75-0.45*t)};
    var el={x:sh.x-0.05*g.H, y:sh.y-g.upperArm*0.6};
    sk={ankle:fb.ankle,knee:K,hip:hip,shoulder:sh,elbow:el,hand:hand,
        head:{x:sh.x+g.headH*0.5*Math.sin(lean),y:sh.y+g.headH*0.5*Math.cos(lean)},
        heel:fb.heel,toe:fb.toe};
    contacts=[{pt:fb.heel},{pt:fb.toe}];
    return {sk:sk,contacts:contacts,loadKg:o.bar||0,loadPt:hand,barPt:hand,meta:meta};
  },
  angles:function(p){ return [
    ["كوع",n0(p.elbowAngle)+"°"],["كتف",n0(p.shoulderAngle)+"°"],
    ["مسافة البار عن الكتف",n0(p.barArm)+" سم"],["ميل الجذع",n0(p.lean)+"°"],
    ["ورك",n0(p.hipFlex)+"°"],["ركبة",n0(p.kneeFlex)+"°"]]; },
  joints:function(){ return [
    ["كوع",{d:["arms"],c:"none"}],["كتف",{d:["arms"],c:"none"}]]; }
};

/* ---------------- CALF RAISE ---------------- */
PATTERNS.calf={
  id:"calf", label:"رفع السمانة", family:"calf",
  param:{key:"depth", label:"الرفع", min:0, max:100, def:0},
  uses:["bar"],
  loadWhere:"shoulder",
  solve:function(g,o){
    var a=clamp(o.depth/100,0,1)*38*D;
    var ball={x:0.75*g.footLen, y:0};
    var ankle={x:0.25*g.footLen, y:g.ankleH+0.5*g.footLen*Math.sin(a)};
    var heel={x:0, y:g.footLen*Math.sin(a)};
    var knee={x:ankle.x, y:ankle.y+g.tibia};
    var hip={x:ball.x, y:ankle.y+g.standHip-g.ankleH};
    var sh={x:hip.x, y:hip.y+g.torso};
    var hand={x:sh.x, y:sh.y-0.35*g.arm};
    var sk={ankle:ankle,knee:knee,hip:hip,shoulder:sh,elbow:mid(sh,hand),hand:hand,
            head:{x:sh.x,y:sh.y+g.headH*0.55},heel:heel,toe:ball};
    return {sk:sk,contacts:[{pt:ball}],loadKg:o.bar||0,loadPt:sh,barPt:sh,
      meta:{ok:true,heelRaise:a/D}};
  },
  angles:function(p){ return [
    ["كاحل",n0(p.dorsi)+"°"],["رفع الكعب",n0(p.meta.heelRaise||0)+"°"],
    ["ذراع العزم",n0(Math.abs(p.sk.toe.x-p.sk.ankle.x))+" سم"],["الجذع",n0(p.lean)+"°"]]; },
  joints:function(){ return [["كاحل",{d:["foot"],c:"foot"}]]; }
};

/* ---------------- ISOLATION (open chain, one joint) ---------------- */
PATTERNS.isolation={
  id:"isolation", label:"مفصل واحد", family:"isolation",
  param:{key:"joint", label:"زاوية المفصل", min:0, max:160, def:90},
  uses:["bar","joint"],
  loadWhere:"hand",
  solve:function(g,o){
    var a=clamp(o.joint,0,160)*D;
    var sh={x:0, y:0.80*g.H};
    var el={x:sh.x, y:sh.y-g.upperArm};
    var hand={x:el.x+g.foreArm*Math.sin(a), y:el.y-g.foreArm*Math.cos(a)};
    var sk={ankle:{x:0,y:g.ankleH},knee:{x:0,y:g.ankleH+g.tibia},hip:{x:0,y:g.standHip},
            shoulder:sh,elbow:el,hand:hand,head:{x:0,y:sh.y+0.12*g.H},
            heel:{x:-0.25*g.footLen,y:0},toe:{x:0.75*g.footLen,y:0}};
    return {sk:sk,contacts:[{pt:sk.heel},{pt:sk.toe}],loadKg:o.bar||0,loadPt:hand,barPt:hand,
      meta:{ok:true,open:true}};
  },
  angles:function(p){ return [
    ["زاوية المفصل",n0(p.jointAngle)+"°"],["ذراع العزم",n0(p.armArm)+" سم"],
    ["عزم المفصل",n0(p.isoM)+" N·m"],["الجذع",n0(p.lean)+"°"]]; },
  joints:function(){ return [["المفصل",{d:["arms"],c:"none"}]]; }
};
/* ======================================================================
   4. SOLVE: skeleton + support + load -> centre of mass, contact forces,
      joint angles and joint moments. Shared by every pattern.
   ====================================================================== */
function angDeg(a,b,c){
  var v1={x:a.x-b.x,y:a.y-b.y}, v2={x:c.x-b.x,y:c.y-b.y};
  var d=(v1.x*v2.x+v1.y*v2.y)/(Math.hypot(v1.x,v1.y)*Math.hypot(v2.x,v2.y)||1);
  return Math.acos(clamp(d,-1,1))/D;
}
function dist(a,b){ return Math.hypot(a.x-b.x,a.y-b.y); }

function solve(patternKey,o){
  var P=PATTERNS[patternKey]||PATTERNS.squat;
  var g=geom(o);
  var raw=P.solve(g,o);
  var sk=raw.sk, m=raw.meta||{};
  var loadKg=Math.max(0,+raw.loadKg||0);
  var cm=comOf(g,sk,loadKg,raw.loadPt||sk.shoulder);

  /* contact forces: the total weight, split across the contacts by the lever rule */
  var W=cm.tot*G;
  var pts=raw.contacts.map(function(c){ return {x:c.pt.x, c:c}; }).sort(function(a,b){ return a.x-b.x; });
  var forces=pts.map(function(){ return 0; });
  if(pts.length===1){ forces[0]=W; }
  else{
    /* find the two contacts that bracket the centre of pressure */
    var x=cm.x, i=0;
    for(i=0;i<pts.length-1;i++){ if(x>=pts[i].x&&x<=pts[i+1].x) break; }
    if(i>=pts.length-1) i=pts.length-2;
    var a=pts[i], b=pts[i+1], span=(b.x-a.x)||1;
    var fa=W*(b.x-x)/span, fb=W*(x-a.x)/span;
    forces[i]=clamp(fa,-W*2,W*2); forces[i+1]=clamp(fb,-W*2,W*2);
  }
  var contacts=pts.map(function(p,idx){ return {x:p.x, F:forces[idx], hand:!!p.c.hand, pt:p.c.pt}; });
  var handF=contacts.filter(function(c){ return c.hand; }).reduce(function(a,c){ return a+c.F; },0);
  var footF=contacts.filter(function(c){ return !c.hand; }).reduce(function(a,c){ return a+c.F; },0);

  /* the support span, and where the mass sits inside it */
  var xs=contacts.map(function(c){ return c.x; });
  var lo=Math.min.apply(null,xs), hi=Math.max.apply(null,xs);
  var balanced=(cm.x>=lo-0.5&&cm.x<=hi+0.5);

  /* joint angles */
  var kneeFlex=180-angDeg(sk.hip,sk.knee,sk.ankle);
  var hipFlex=angDeg(sk.knee,sk.hip,sk.shoulder);
  var elbowAngle=180-angDeg(sk.shoulder,sk.elbow,sk.hand);
  var shoulderAngle=angDeg(sk.hip,sk.shoulder,sk.elbow);
  var lean=Math.atan2(sk.shoulder.x-sk.hip.x, sk.shoulder.y-sk.hip.y)/D;
  var shin=Math.atan2(sk.knee.x-sk.ankle.x, sk.knee.y-sk.ankle.y)/D;
  var torsoLen=dist(sk.hip,sk.shoulder);
  var dorsi=shin-((m.foot?m.foot.w/D:0));

  var p={
    g:g, pattern:P, sk:sk, cm:cm, contacts:contacts, loadKg:loadKg,
    loadN:loadKg*G, loadPt:raw.loadPt, barPt:raw.barPt,
    balanced:balanced, support:[lo,hi], footF:footF, handF:handF,
    kneeFlex:kneeFlex, hipFlex:hipFlex, elbowAngle:elbowAngle, shoulderAngle:shoulderAngle,
    lean:lean, shin:shin, dorsi:dorsi, hipHeight:sk.hip.y,
    barArm:Math.abs(sk.hand.x-sk.shoulder.x),
    jointAngle:(m.open?angDeg(sk.shoulder,sk.elbow,sk.hand):0),
    meta:m
  };
  p.barH=raw.loadPt?raw.loadPt.y:0;

  /* moments: every pattern declares which joints to report and what is distal */
  p.moments=[];
  P.joints().forEach(function(row){
    var name=row[0], spec=row[1], J=null;
    if(name.indexOf("كاحل")===0) J=sk.ankle;
    else if(name.indexOf("ركبة")===0) J=sk.knee;
    else if(name.indexOf("ورك")===0) J=sk.hip;
    else if(name.indexOf("كتف")===0) J=sk.shoulder;
    else if(name.indexOf("كوع")===0) J=sk.elbow;
    else J=sk.elbow;
    var cs=[];
    if(spec.c==="foot") cs=contacts.filter(function(c){ return !c.hand; });
    else if(spec.c==="front") cs=contacts.filter(function(c){ return !c.hand; }).slice(0,2);
    else if(spec.c==="hand") cs=contacts.filter(function(c){ return c.hand; });
    var loadDistal=(name.indexOf("كتف")===0||name.indexOf("كوع")===0||name.indexOf("المفصل")===0);
    var M=momentAt(g,cm,J,spec.d,cs,loadDistal?p.loadN:0,raw.loadPt?raw.loadPt.x:0);
    p.moments.push({name:name, M:M, J:J});
  });
  p.Mkne=(p.moments.find(function(x){return x.name.indexOf("ركبة")===0;})||{}).M||0;
  p.Mhip=(p.moments.find(function(x){return x.name.indexOf("ورك")===0;})||{}).M||0;
  p.Mank=(p.moments.find(function(x){return x.name.indexOf("كاحل")===0;})||{}).M||0;
  p.isoM=Math.abs(p.loadN*(sk.hand.x-sk.elbow.x)/100);
  p.armArm=Math.abs(sk.hand.x-sk.elbow.x);
  p.mAbd=(W/2)*(g.hipHalf-(o.stance||26)/2)/100;
  p.lever=g.hipHalf-(o.stance||26)/2;
  return p;
}

/* ======================================================================
   5. DIAGNOSIS
   ====================================================================== */
function diagnose(p,o){
  var g=p.g, out=[], m=p.meta;
  var kneeD=p.Mkne>Math.abs(p.Mhip)*1.15, hipD=Math.abs(p.Mhip)>Math.abs(p.Mkne)*1.15;

  if(!p.balanced){
    out.push({k:"bad",t:"مركز الثقل خارج قاعدة الاتزان",
      w:"مركز ثقلك على "+n0(p.cm.x)+" سم من الأرض، وسندك بين "+n0(p.support[0])+" و"+n0(p.support[1])+" سم. الوضع ده مش ثابت.",
      f:"عدّل الوضع أو الحمل لحد ما مركز الثقل يرجع جوه السند."});
  }
  if(p.pattern.id==="squat"&&m.clamped&&!m.ok){
    out.push({k:"bad",t:"قيد «الركبة متعديش الصوابع» مش مسموح لجسمك",
      w:"مع القيد ده مفيش وضع متوازن بأطوال جسمك، حتى بأقصى ميل جذع ("+n0(p.lean)+"°).",
      f:"شيل القيد، أو حط ميل كعب، أو وسّع الوقفة."});
  }
  if(p.pattern.id==="squat"&&m.sAnkle&&p.shin>=m.sAnkle-0.6&&p.lean>38){
    out.push({k:"warn",t:"الكاحل ماسك القرفصاء",
      w:"الساق وصلت أقصى ميل يسمح بيه كاحلك ("+n0(m.sAnkle)+"°)، والجذع لازم يميل "+n0(p.lean)+"° عشان مركز الثقل يفضل فوق قدمك. اللي بيحصل ساعتها إن الكعب يرفع أو الضهر ياخد الحمل.",
      f:"ميل كعب ٥–١٠°، أو وقفة أوسع، أو مرونة كاحل أكتر قبل ما تزوّد العمق."});
  }
  var femurR=g.femur/g.H;
  if(p.pattern.id==="squat"||p.pattern.id==="lunge"){
    if(femurR>0.252) out.push({k:"info",t:"فخذك طويل نسبيًا",
      w:"فخذك "+n1(femurR*100)+"% من طولك (المتوسط ٢٤.٥%)، فالورك بيرجع لورا أكتر والجذع بيميل أكتر ("+n0(p.lean)+"°) عشان التوازن.",
      f:"ده تشريح مش عيب: ميل كعب بسيط أو وقفة أوسع شوية بيقللوا الميل من غير ما تخسر العمق."});
    if(p.lever>1.5) out.push({k:"warn",t:"الوقفة أضيق من وركك",
      w:"نص عرض وقفتك "+n0((o.stance||26)/2)+" سم ونص عرض وركك "+n0(g.hipHalf)+" سم — الأرض بتدفع لجوه من مفصل الورك، والفخذ بيلف لجوه ("+n0(Math.abs(p.mAbd))+" N·m على كل ورك). ده ميكانيزم ميل الركبة للداخل.",
      f:"وسّع الوقفة لحد نص عرض "+n0(g.hipHalf)+" سم، ولف الصوابع لبره ١٥–٣٠°."});
  }
  if((p.pattern.id==="squat"||p.pattern.id==="hinge"||p.pattern.id==="lunge")&&kneeD)
    out.push({k:"info",t:"الحمل على الركبة أكتر من الورك",
      w:"عزم الركبة "+n0(Math.abs(p.Mkne))+" N·m مقابل "+n0(Math.abs(p.Mhip))+" N·m للورك — نمط «كوادس».",
      f:"لو الركبة بتشتكي، قلّل ميل الساق شوية وحط ميل كعب عشان متخسرش العمق."});
  if((p.pattern.id==="squat"||p.pattern.id==="hinge"||p.pattern.id==="lunge")&&hipD)
    out.push({k:"info",t:"الحمل على الورك والضهر أكتر",
      w:"عزم الورك "+n0(Math.abs(p.Mhip))+" N·m مقابل "+n0(Math.abs(p.Mkne))+" N·m للركبة، وميل الجذع "+n0(p.lean)+"°.",
      f:"لو حسّيت الحمل في أسفل الظهر، خلّي الركبة تسبق لقدام شوية أو حط ميل كعب."});
  if(p.lean>50) out.push({k:"warn",t:"ميل الجذع كبير",
    w:"جذعك مايل "+n0(p.lean)+"° عن العمودي. كل درجة زيادة بتحوّل شغل لباسطات الظهر.",
    f:"ميل كعب ٥° أو وقفة أوسع بيقللوا الميل من غير ما تخسر المدى."});
  if(p.pattern.id==="push"||p.pattern.id==="pull"){
    var Msh=Math.abs((p.moments.find(function(x){return x.name.indexOf("كتف")===0;})||{}).M||0);
    var Mel=Math.abs((p.moments.find(function(x){return x.name.indexOf("كوع")===0;})||{}).M||0);
    out.push({k:"info",t:"ذراع العزم هو اللي بيحدد الحمل",
      w:"البار بعيد عن الكتف "+n0(p.barArm)+" سم وعن الكوع "+n0(p.armArm)+" سم — فالعزم على الكتف "+n0(Msh)+" N·m وعلى الكوع "+n0(Mel)+" N·m. لما البار يبقى فوق المفصل بالظبط، العزم بيقرب من الصفر مهما كان الوزن.",
      f:"قرّب مسار البار من المفصل اللي عايز تخفف عنه، أو غيّر زاوية الكوع."});
  }
  if(p.pattern.id==="isolation")
    out.push({k:"info",t:"منحنى القوة",
      w:"ذراع العزم "+n0(p.armArm)+" سم عند زاوية "+n0(p.jointAngle)+"°، فالعزم "+n0(p.isoM)+" N·m. أطول ذراع عزم بتبقى عند ٩٠° تقريبًا، وأقصى حمل بتشيله عند أقصر ذراع.",
      f:"استخدم الزاوية اللي فيها العزم أعلى كأصعب نقطة في التمرين."});
  if(p.pattern.id==="push"&&m.kind==="pushup")
    out.push({k:"info",t:"إيديك شايلة أكتر من نص وزنك",
      w:"رد فعل الأرض عند إيديك "+n0(Math.abs(p.handF))+" N من إجمالي "+n0(p.cm.tot*G)+" N — أي "+n0(Math.abs(p.handF)/(p.cm.tot*G)*100)+"% من وزنك، والباقي على صوابع رجلك.",
      f:"ارفع رجلك على مستوى أعلى عشان تزوّد النسبة على إيديك."});
  return out;
}

/* ======================================================================
   6. CLASSIFY: an exercise name -> the pattern that describes it.
   Keyword rules, so a new exercise works without new code.
   ====================================================================== */
var NOT_MODELLED=[
  {re:/PLANK|DEAD BUG|HOLLOW|BIRD DOG|SUPERMAN|LEG RAISE|KNEE RAISE|CRUNCH|SIT-?UP|NORDIC|MOUNTAIN CLIMBER/,
   why:"مفيش حمل خارجي على مفصل واحد: الحمل هو وزن الجسم موزّع، وحساب العزم على العمود الفقري محتاج نموذج فقرات مش ذراعين ورجلين."},
  {re:/LATERAL RAISE|SIDE RAISE|ABDUCTION|ADDUCTION|PALLOF|WOODCHOP|SIDE PLANK|LATERAL LUNGE|SKATER|GLUTE KICKBACK|REAR DELT FLY|FACE PULL|FARMER|CARRY|SUITCASE HOLD|SHRUG/,
   why:"الحركة في المستوى الأمامي أو المستعرض، والنموذج الجانبي مش شايفها أصلًا."},
  {re:/CLEAN|SNATCH|JERK|THRUSTER|SWING|BOX JUMP|BURPEE|MED BALL|PLYO|JUMP SQUAT|SPRINT/,
   why:"الحركات الانفجارية مسار البار فيها هو الحكاية، والنموذج الثابت مش بيمسك السرعة ولا القصور الذاتي."},
  {re:/RUN|TREADMILL|JOG|BIKE|CYCLE|ROWING ERG|ELLIPTICAL|STAIR|JUMP ROPE|SKIPPING/,
   why:"الجري والمشي والكارديو حركة ديناميكية بسند واحد متبدّل: مفيش لحظة ثابتة تتحسب، ومحتاجة قصور ذاتي ورد فعل أفقي مش موجود في النموذج."}
];
var MACHINE=/LEG PRESS|HACK SQUAT|SMITH|PEC DECK|LEG EXTENSION|LEG CURL|MACHINE|PULLDOWN|CABLE|ISO LAT|HYPEREXTENSION/;
var PATTERN_RULES=[
  {re:/SPLIT SQUAT|LUNGE|STEP-?UP/, p:"lunge", v:{}},
  {re:/DEADLIFT|RDL|ROMANIAN|GOOD MORNING|HIP HINGE|TRAP BAR|PULL-?THROUGH/, p:"hinge", v:{}},
  {re:/SQUAT|GOBLET|PISTOL/, p:"squat", v:{}},
  {re:/PUSH-?UP|DIP/, p:"push", v:{pushKind:"pushup"}},
  {re:/BENCH|FLOOR PRESS|CHEST PRESS|INCLINE .*PRESS|FLAT .*PRESS/, p:"push", v:{pushKind:"bench"}},
  {re:/OVERHEAD PRESS|SHOULDER PRESS|MILITARY|OHP|PUSH PRESS|ARNOLD|LANDMINE/, p:"push", v:{pushKind:"overhead"}},
  {re:/PULL-?UP|CHIN-?UP/, p:"pull", v:{pullKind:"hang"}},
  {re:/ROW|PULLDOWN|PULL-?OVER/, p:"pull", v:{pullKind:"row"}},
  {re:/CALF RAISE/, p:"calf", v:{}},
  {re:/CURL|EXTENSION|SKULL|PRESSDOWN|PUSHDOWN|KICKBACK/, p:"isolation", v:{}},
  {re:/RAISE|FLY|FLYES/, p:"isolation", v:{}}
];
function classify(name){
  var n=String(name||"").toUpperCase().trim();
  if(!n) return {pattern:null, modelled:false, why:"مفيش اسم تمرين."};
  for(var i=0;i<NOT_MODELLED.length;i++){
    if(NOT_MODELLED[i].re.test(n)) return {pattern:null, modelled:false, why:NOT_MODELLED[i].why, name:n};
  }
  for(var j=0;j<PATTERN_RULES.length;j++){
    var r=PATTERN_RULES[j];
    if(r.re.test(n)){
      var mm=n.match(r.re);
      return {pattern:r.p, variant:r.v, modelled:true, name:n, hint:mm?mm[0]:"",
              machine:MACHINE.test(n)};
    }
  }
  return {pattern:null, modelled:false, why:"مش عارف أوصّف الاسم ده لنمط حركة. الأسماء اللي فيها SQUAT أو DEADLIFT أو PRESS أو ROW أو CURL أو LUNGE بتتصنّف لوحدها.", name:n};
}
/* ======================================================================
   7. UI — the reel's shape: controls on one side, the body in the middle,
      the numbers on the other. On a phone the body comes first and the
      other two stack under it.
   ====================================================================== */
var DEF={
  weightKg:80, heightCm:175, bar:40, wedge:0, ankleLimit:40, stance:26,
  loadDist:0, kneePastToe:0, depth:60, lean:55, press:20, pull:30,
  tuck:35, joint:90, femurR:SEG.femur, tibiaR:SEG.tibia, torsoR:SEG.torso, footR:SEG.footLen
};
function esc(s){ return String(s==null?"":s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];}); }

function mount(host,opts){
  opts=opts||{};
  var S={}, k;
  for(k in DEF) S[k]=DEF[k];
  if(opts.measured){
    if(opts.measured.heightCm) S.heightCm=+opts.measured.heightCm;
    if(opts.measured.weightKg) S.weightKg=+opts.measured.weightKg;
  }
  if(opts.state) for(k in opts.state){ if(opts.state[k]!=null&&k in S) S[k]=+opts.state[k]; }
  var P="squat", variant={}, cls={pattern:"squat",modelled:true,name:"BACK SQUAT"}, p=null, diag=[], ui={};

  host.innerHTML=shell();
  ui.svg=host.querySelector("#mlSvg");
  buildSvg();
  wire();
  render();
  /* no saved height: ask for it before anything else, because the height is what
     sets the femur, tibia and torso lengths every number downstream depends on */
  if(!(opts.measured&&opts.measured.heightCm)){
    var nd=host.querySelector("#mlNeed");
    nd.innerHTML='<div class="ml-need"><b>محتاج طولك الأول</b>'+
      '<span>مفيش طول محفوظ في مخطط جسمك، والطول هو اللي بيحدد أطوال الفخذ والساق والجذع.</span>'+
      '<label>الطول <input id="mlNeedH" type="number" inputmode="numeric" min="140" max="215" step="1" value="'+S.heightCm+'"> سم</label></div>';
    nd.querySelector("#mlNeedH").addEventListener("input",function(e){
      var v=+e.target.value; if(v>=140&&v<=215){ S.heightCm=v; render(); }
    });
  }

  function shell(){
    return '<div class="ml-wrap">'+
      '<div class="ml-top">'+
        '<div class="ml-brand"><span class="ml-eyebrow">MOTION LAB · مختبر الحركة</span>'+
          '<h1>جسمك إيه اللي بيعمله في التمرين</h1></div>'+
        '<div class="ml-pick">'+
          '<input id="mlEx" class="ml-exinp" type="search" autocomplete="off" spellcheck="false" placeholder="اكتب اسم التمرين… BACK SQUAT">'+
          '<div id="mlExOut" class="ml-exout"></div>'+
        '</div>'+
      '</div>'+
      '<div id="mlNeed"></div>'+
      '<div class="ml-grid">'+
        '<aside class="ml-pane ml-ctl">'+
          '<div class="ml-phead">التحكم</div>'+
          '<div id="mlPatterns" class="ml-chips"></div>'+
          '<div id="mlInputs" class="ml-inputs"></div>'+
          '<div id="mlNote" class="ml-note"></div>'+
        '</aside>'+
        '<main class="ml-pane ml-stage">'+
          '<div class="ml-phead"><span>منظر جانبي</span><span id="mlPat"></span></div>'+
          '<div class="ml-svgbox"><svg id="mlSvg" viewBox="0 0 100 100" preserveAspectRatio="xMidYMax meet"></svg></div>'+
          '<div class="ml-scrub"><button id="mlPlay" class="ml-play" type="button">▶</button>'+
            '<input id="mlParam" class="ml-range" type="range" min="0" max="100" step="1" value="60">'+
            '<output id="mlParamOut">60</output></div>'+
          '<div class="ml-legend"><span><i class="d1"></i>مركز الثقل</span><span><i class="d2"></i>ذراع العزم</span><span><i class="d3"></i>نقطة السند</span></div>'+
        '</main>'+
        '<aside class="ml-pane ml-num">'+
          '<div class="ml-phead">الزوايا</div>'+
          '<div id="mlAngles" class="ml-angle"></div>'+
          '<div class="ml-phead">العزم على المفصل</div>'+
          '<div id="mlMom" class="ml-mom"></div>'+
          '<div id="mlDiag" class="ml-diag"></div>'+
        '</aside>'+
      '</div>'+
      '<p class="ml-fine">نموذج هندسي ثابت (٢D): أطوال الأجزاء من Winter 2009، والعزم بحساب ثابت على طريقة Fry 2003. مش قياس ومش تشخيص طبي.</p>'+
    '</div>';
  }

  /* ---------- controls ---------- */
  function field(k,label,unit,min,max,step,val,fmt){
    return '<label class="ml-f"><span>'+label+(unit?' <i>'+unit+'</i>':'')+'</span>'+
      '<input class="ml-range" type="range" data-k="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+val+'">'+
      '<output data-v="'+k+'">'+val+'</output></label>';
  }
  function buildInputs(){
    var P_=PATTERNS[P], box=host.querySelector("#mlInputs"), h="";
    var uses=P_.uses||[];
    function has(x){ return uses.indexOf(x)>=0; }
    h+=field("weightKg","وزن الجسم","كجم",40,170,1,S.weightKg);
    h+=field("heightCm","الطول","سم",140,215,1,S.heightCm);
    h+=field("femurR","طول الفخذ","سم",0.205,0.285,0.001,n1(S.femurR*S.heightCm));
    h+=field("tibiaR","طول الساق","سم",0.205,0.285,0.001,n1(S.tibiaR*S.heightCm));
    h+=field("torsoR","طول الجذع","سم",0.245,0.335,0.001,n1(S.torsoR*S.heightCm));
    h+=field("footR","طول القدم","سم",0.125,0.185,0.001,n1(S.footR*S.heightCm));
    if(has("bar")) h+=field("bar","البار / الوزن","كجم",0,220,2.5,S.bar);
    if(has("loadDist")) h+=field("loadDist","توزيع الحمل (ورك↔ركبة)","",-100,100,5,S.loadDist);
    if(has("wedge")) h+=field("wedge","ميل الكعب","°",0,20,1,S.wedge);
    if(has("ankleLimit")) h+=field("ankleLimit","حد الكاحل","°",20,55,1,S.ankleLimit);
    if(has("stance")) h+=field("stance","عرض الوقفة","سم",10,60,1,S.stance);
    if(has("tuck")) h+=field("tuck","زاوية الكوع الجانبية","°",5,80,1,S.tuck);
    box.innerHTML=h;
    box.querySelectorAll(".ml-range").forEach(function(inp){
      inp.addEventListener("input",function(){ S[inp.dataset.k]=+inp.value; render(); });
    });
    var kt=host.querySelector("#mlKPT");
    if(has("kneePastToe")){
      var lab=document.createElement("label");
      lab.className="ml-check";
      lab.innerHTML='<input type="checkbox" id="mlKPT" '+(S.kneePastToe?"checked":"")+'> امنع الركبة تعدي صوابعك';
      box.appendChild(lab);
      lab.querySelector("input").addEventListener("change",function(e){ S.kneePastToe=e.target.checked?1:0; render(); });
    }
  }
  function buildPatterns(){
    host.querySelector("#mlPatterns").innerHTML=Object.keys(PATTERNS).map(function(id){
      return '<button type="button" class="ml-chip '+(id===P?"on":"")+'" data-p="'+id+'">'+PATTERNS[id].label+'</button>';
    }).join("");
    host.querySelectorAll("[data-p]").forEach(function(b){
      b.onclick=function(){ P=b.dataset.p; variant={}; cls={pattern:P,modelled:true,name:PATTERNS[P].label}; S.depth=PATTERNS[P].param.def; render(); };
    });
  }
  function wire(){
    buildPatterns();
    host.querySelector("#mlEx").addEventListener("input",function(e){
      var v=e.target.value;
      var c=classify(v);
      var out=host.querySelector("#mlExOut");
      if(!v.trim()){ out.innerHTML=""; return; }
      if(c.modelled){
        out.innerHTML='<span class="ml-ok">✓ '+esc(c.pattern)+'</span> <span class="ml-hint">اتعرف من «'+esc(c.hint||"")+'»'+(c.machine?' · ماكينة':'')+'</span>';
        P=c.pattern; variant=c.variant||{}; cls=c;
        S.depth=PATTERNS[P].param.def;
        render();
      }else{
        out.innerHTML='<span class="ml-no">مش متغطّى</span> <span class="ml-hint">'+esc(c.why)+'</span>';
        cls=c; P=null; render();
      }
    });
    host.querySelector("#mlParam").addEventListener("input",function(e){
      var P_=PATTERNS[P]; if(!P_) return;
      if(P_.param.key==="lean") S.lean=+e.target.value;
      else if(P_.param.key==="press") S.press=+e.target.value;
      else if(P_.param.key==="pull") S.pull=+e.target.value;
      else if(P_.param.key==="joint") S.joint=+e.target.value;
      else S.depth=+e.target.value;
      render();
    });
    host.querySelector("#mlPlay").addEventListener("click",play);
  }

  /* ---------- render ---------- */
  function render(){
    buildPatterns(); buildInputs();
    var P_=PATTERNS[P];
    host.querySelector("#mlPat").textContent=P_?P_.label:"—";
    if(!P_){
      p=null; diag=[];
      ui.svg.innerHTML="";
      host.querySelector("#mlAngles").innerHTML="";
      host.querySelector("#mlMom").innerHTML="";
      host.querySelector("#mlDiag").innerHTML='<div class="ml-d bad"><b>التمرين ده مش متغطّى</b><p>'+esc(cls.why||"")+'</p><p class="ml-fix">النموذج بيغطي الحركات اللي بتتحسب في مستوى واحد بسند وحمل واضحين.</p></div>';
      host.querySelector("#mlNote").textContent="";
      return;
    }
    var o={}; for(k in S) o[k]=S[k];
    for(k in variant) o[k]=variant[k];
    p=solve(P,o);
    diag=diagnose(p,o);
    var prm=P_.param;
    host.querySelector("#mlParam").value=(prm.key==="lean")?S.lean:(prm.key==="press")?S.press:(prm.key==="pull")?S.pull:(prm.key==="joint")?S.joint:S.depth;
    host.querySelector("#mlParam").min=prm.min; host.querySelector("#mlParam").max=prm.max;
    host.querySelector("#mlParamOut").textContent=(prm.key==="joint"||prm.key==="lean")?(host.querySelector("#mlParam").value+"°"):(host.querySelector("#mlParam").value+"%");
    host.querySelector("#mlNote").innerHTML=(cls.machine?'<b>ماكينة:</b> المسار محدد بالماكينة، فالأرقام للعزم على المفصل مش للتوازن. ':'')+
      (cls.hint?('اتصنّف من «'+esc(cls.hint)+'». '):'');
    paintSvg(); paintAngles(); paintMoments(); paintDiag(); paintVals();
  }
  function paintVals(){
    host.querySelectorAll("[data-v]").forEach(function(o){
      var k=o.dataset.v;
      if(k==="femurR"||k==="tibiaR"||k==="torsoR"||k==="footR") o.textContent=n1(S[k]*S.heightCm);
      else if(k==="loadDist") o.textContent=S[k]>0?("+"+S[k]+" ركبة"):(S[k]<0?(S[k]+" ورك"):"موزّع");
      else o.textContent=S[k];
    });
    host.querySelectorAll('input[type=range][data-k]').forEach(function(inp){
      if(document.activeElement!==inp&&Math.abs(+inp.value-S[inp.dataset.k])>1e-9) inp.value=S[inp.dataset.k];
    });
  }
  function paintAngles(){
    var rows=PATTERNS[P].angles(p);
    host.querySelector("#mlAngles").innerHTML=rows.map(function(r){
      return '<div class="ml-a"><span>'+r[0]+'</span><b>'+r[1]+'</b></div>';
    }).join("");
  }
  function paintMoments(){
    var rows=p.moments.map(function(m){ return [m.name,Math.abs(m.M)]; });
    var max=Math.max(200,Math.max.apply(null,rows.map(function(r){return r[1];})));
    host.querySelector("#mlMom").innerHTML=rows.map(function(r){
      return '<div class="ml-mrow"><span>'+r[0]+'</span><span class="ml-bar"><i style="width:'+
        (clamp(r[1]/max,0,1)*100).toFixed(0)+'%"></i></span><b>'+n0(r[1])+'<i>N·m</i></b></div>';
    }).join("")+'<div class="ml-tot">وزن كلي '+n0(p.cm.tot)+' كجم · رد الأرض '+n0(Math.abs(p.footF)+Math.abs(p.handF))+' N</div>';
  }
  function paintDiag(){
    host.querySelector("#mlDiag").innerHTML=diag.map(function(d){
      return '<div class="ml-d '+d.k+'"><b>'+d.t+'</b><p>'+d.w+'</p><p class="ml-fix">'+d.f+'</p></div>';
    }).join("");
  }

  /* ---------- the figure ---------- */
  function buildSvg(){
    ui.svg.innerHTML='<defs>'+
      '<linearGradient id="mlLimb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2C384C"/><stop offset="1" stop-color="#1A2231"/></linearGradient>'+
      '<linearGradient id="mlBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#35425A"/><stop offset="1" stop-color="#1D2534"/></linearGradient>'+
      '<radialGradient id="mlPlate" cx="0.4" cy="0.35" r="0.8"><stop offset="0" stop-color="#3C4859"/><stop offset="1" stop-color="#161C27"/></radialGradient>'+
      '<filter id="mlGlow" x="-70%" y="-70%" width="240%" height="240%"><feGaussianBlur stdDeviation="0.8" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>'+
      '<line id="mlGround" stroke="#2B3548" stroke-width="0.45"/>'+
      '<line id="mlSpan" stroke="rgba(125,211,252,.5)" stroke-width="1.6" stroke-linecap="round"/>'+
      '<ellipse id="mlShadow" fill="rgba(0,0,0,.4)"/>'+
      '<polygon id="mlShank" fill="url(#mlLimb)"/>'+
      '<polygon id="mlThigh" fill="url(#mlLimb)"/>'+
      '<polygon id="mlTorso" fill="url(#mlBody)"/>'+
      '<polygon id="mlFoot" fill="#243044" stroke="#3A4860" stroke-width="0.25"/>'+
      '<line id="mlArm" stroke="#22303F" stroke-linecap="round"/>'+
      '<circle id="mlHead" fill="#26313F" stroke="#3A4860" stroke-width="0.25"/>'+
      '<circle id="mlPlate" fill="url(#mlPlate)" stroke="#4A5768" stroke-width="0.3"/>'+
      '<circle id="mlHub" fill="#FF6B1A"/>'+
      '<line id="mlPlumb" stroke="#7DD3FC" stroke-width="0.3" stroke-dasharray="1 1" opacity=".85"/>'+
      '<line id="mlMA1" stroke="#FFB347" stroke-width="0.26" stroke-dasharray="0.6 0.5"/>'+
      '<line id="mlMA2" stroke="#FFB347" stroke-width="0.26" stroke-dasharray="0.6 0.5"/>'+
      '<line id="mlMA3" stroke="#FFB347" stroke-width="0.26" stroke-dasharray="0.6 0.5"/>'+
      '<circle id="mlCom" fill="#FF6B1A" filter="url(#mlGlow)"/>'+
      '<circle id="mlComRing" fill="none" stroke="#FF6B1A" stroke-width="0.25" opacity=".5"/>'+
      '<circle id="mlJ1" fill="#0A1020" stroke="#7DD3FC" stroke-width="0.4"/>'+
      '<circle id="mlJ2" fill="#0A1020" stroke="#7DD3FC" stroke-width="0.4"/>'+
      '<circle id="mlJ3" fill="#0A1020" stroke="#7DD3FC" stroke-width="0.4"/>'+
      '<text id="mlT1" class="ml-svgtxt" fill="#FFB347"></text>'+
      '<text id="mlT2" class="ml-svgtxt" fill="#FFB347"></text>'+
      '<text id="mlT3" class="ml-svgtxt" fill="#FFB347"></text>';
  }
  function quad(a,b,wa,wb,X,Y){
    var dx=b.x-a.x, dy=b.y-a.y, L=Math.hypot(dx,dy)||1;
    var nx=-dy/L, ny=dx/L;
    return [[a.x+nx*wa/2,a.y+ny*wa/2],[b.x+nx*wb/2,b.y+ny*wb/2],
            [b.x-nx*wb/2,b.y-ny*wb/2],[a.x-nx*wa/2,a.y-ny*wa/2]]
      .map(function(q){ return X(q[0]).toFixed(2)+","+Y(q[1]).toFixed(2); }).join(" ");
  }
  function paintSvg(){
    var g=p.g, sk=p.sk;
    var x0=-0.34*g.H, x1=0.36*g.H, yTop=1.00*g.H, yBot=-0.04*g.H;
    var vbW=x1-x0, vbH=yTop-yBot;
    function X(x){ return x-x0; }
    function Y(y){ return yTop-y; }
    ui.svg.setAttribute("viewBox","0 0 "+vbW.toFixed(1)+" "+vbH.toFixed(1));
    function set(id,a){ var e=ui.svg.querySelector("#"+id); if(e) for(var kk in a) e.setAttribute(kk,a[kk]); }
    set("mlGround",{x1:X(x0),y1:Y(0),x2:X(x1),y2:Y(0)});
    set("mlSpan",{x1:X(p.support[0]),y1:Y(0.5),x2:X(p.support[1]),y2:Y(0.5)});
    set("mlShadow",{cx:X((p.support[0]+p.support[1])/2),cy:Y(0.06),rx:(p.support[1]-p.support[0])/2+2,ry:0.8});
    set("mlShank",{points:quad(sk.knee,sk.ankle,0.085*g.H,0.055*g.H,X,Y)});
    set("mlThigh",{points:quad(sk.hip,sk.knee,0.125*g.H,0.088*g.H,X,Y)});
    set("mlTorso",{points:quad(sk.hip,sk.shoulder,0.15*g.H,0.165*g.H,X,Y)});
    /* foot: heel -> toe, with the shoe profile */
    var hb=sk.heel, tb=sk.toe, up=0.05*g.H;
    var fp=[[hb.x,hb.y],[hb.x+0.01*g.H,hb.y+up],[tb.x-0.09*g.footLen,0.035*g.H],[tb.x,tb.y]];
    set("mlFoot",{points:fp.map(function(q){ return X(q[0]).toFixed(2)+","+Y(q[1]).toFixed(2); }).join(" ")});
    set("mlArm",{x1:X(sk.shoulder.x),y1:Y(sk.shoulder.y),x2:X(sk.elbow.x),y2:Y(sk.elbow.y),"stroke-width":0.045*g.H});
    var bp=p.loadPt||sk.shoulder;
    set("mlPlate",{cx:X(bp.x),cy:Y(bp.y),r:0.075*g.H});
    set("mlHub",{cx:X(bp.x),cy:Y(bp.y),r:0.018*g.H});
    set("mlHead",{cx:X(sk.head.x),cy:Y(sk.head.y),r:g.headH*0.40});
    set("mlPlumb",{x1:X(p.cm.x),y1:Y(p.cm.y),x2:X(p.cm.x),y2:Y(0)});
    set("mlCom",{cx:X(p.cm.x),cy:Y(p.cm.y),r:0.026*g.H});
    set("mlComRing",{cx:X(p.cm.x),cy:Y(p.cm.y),r:0.062*g.H});
    var joints=[sk.ankle,sk.knee,sk.hip];
    [["mlJ1",sk.ankle],["mlJ2",sk.knee],["mlJ3",sk.hip]].forEach(function(q){
      set(q[0],{cx:X(q[1].x),cy:Y(q[1].y),r:0.024*g.H});
    });
    /* moment arms for the first three reported joints */
    for(var i=0;i<3;i++){
      var el=ui.svg.querySelector("#mlMA"+(i+1)), tx=ui.svg.querySelector("#mlT"+(i+1));
      var m=p.moments[i];
      if(!m){ el.setAttribute("opacity",0); tx.textContent=""; continue; }
      el.setAttribute("opacity",1);
      el.setAttribute("x1",X(m.J.x)); el.setAttribute("y1",Y(m.J.y));
      el.setAttribute("x2",X(p.cm.x)); el.setAttribute("y2",Y(m.J.y));
      tx.setAttribute("x",X((m.J.x+p.cm.x)/2)); tx.setAttribute("y",Y(m.J.y)-0.8);
      tx.setAttribute("text-anchor","middle");
      tx.setAttribute("paint-order","stroke"); tx.setAttribute("stroke","#0A121F"); tx.setAttribute("stroke-width",0.85);
      tx.setAttribute("font-size",(0.019*g.H).toFixed(2));
      tx.textContent=n0(Math.abs(m.M))+" N·m";
    }
  }
  /* ---------- one rep ---------- */
  var playing=false;
  function play(){
    if(playing||!PATTERNS[P]) return; playing=true;
    var btn=host.querySelector("#mlPlay"); btn.textContent="❚❚";
    var prm=PATTERNS[P].param, from=+host.querySelector("#mlParam").value;
    var mid=prm.key==="lean"?Math.max(from,70):(prm.key==="joint"?90:Math.min(100,Math.max(from,70)));
    var seq=[prm.min,mid,from], dur=[800,900,600], idx=0, t0=null, cur=from;
    function step(ts){
      if(!t0) t0=ts;
      var kk=Math.min(1,(ts-t0)/dur[idx]), a=idx===0?from:seq[idx-1], b=seq[idx];
      var v=a+(b-a)*(kk<0.5?2*kk*kk:1-Math.pow(-2*kk+2,2)/2);
      if(prm.key==="lean") S.lean=v; else if(prm.key==="press") S.press=v;
      else if(prm.key==="pull") S.pull=v; else if(prm.key==="joint") S.joint=v; else S.depth=v;
      render();
      if(kk<1) requestAnimationFrame(step);
      else{ idx++; t0=null; if(idx<seq.length) requestAnimationFrame(step); else{ playing=false; btn.textContent="▶"; } }
    }
    requestAnimationFrame(step);
  }
  if(opts.autoplay!==false) setTimeout(play,400);

  return {get state(){return S;},get pose(){return p;},setPattern:function(id,v){ P=id; variant=v||{}; render(); }};
}

window.MOFITMotion={PATTERNS:PATTERNS,classify:classify,geom:geom,solve:solve,diagnose:diagnose,mount:mount,SEG:SEG};
})();
