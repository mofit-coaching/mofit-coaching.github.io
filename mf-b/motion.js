/* MOFIT screen bundle: motion (build 20270102-planstate1) */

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
var MUS_REG={
  quads:{l:"thigh",t0:0.10,t1:0.94,off: 0.026,w:0.030},
  hams:{l:"thigh",t0:0.12,t1:0.88,off:-0.028,w:0.026},
  adductors:{l:"thigh",t0:0.10,t1:0.60,off:-0.006,w:0.016},
  abductors:{l:"thigh",t0:0.00,t1:0.24,off: 0.030,w:0.018},
  calves:{l:"shank",t0:0.14,t1:0.64,off:-0.016,w:0.022},
  glutes:{l:"torso",t0:-0.03,t1:0.16,off:-0.055,w:0.052},
  abs:{l:"torso",t0:0.06,t1:0.50,off: 0.050,w:0.028},
  obliques:{l:"torso",t0:0.10,t1:0.46,off: 0.066,w:0.014},
  erectors:{l:"torso",t0:0.04,t1:0.60,off:-0.048,w:0.024},
  lats:{l:"torso",t0:0.48,t1:0.90,off:-0.052,w:0.034},
  chest:{l:"torso",t0:0.64,t1:0.96,off: 0.048,w:0.038},
  traps:{l:"torso",t0:0.88,t1:1.04,off:-0.022,w:0.028},
  rhomboids:{l:"torso",t0:0.76,t1:0.96,off:-0.040,w:0.020},
  delts:{l:"up",t0:0.00,t1:0.32,off: 0.000,w:0.030},
  "rear delts":{l:"up",t0:0.00,t1:0.26,off:-0.018,w:0.020},
  biceps:{l:"up",t0:0.18,t1:0.78,off: 0.016,w:0.018},
  triceps:{l:"up",t0:0.18,t1:0.80,off:-0.016,w:0.018},
  forearms:{l:"fore",t0:0.10,t1:0.88,off:0.000,w:0.014}
  };
var MUS_CLIP={thigh:"mlClThigh",shank:"mlClShank",torso:"mlClTorso",up:"mlClUp",fore:"mlClFore"};

var EQUIP={
  back_squat:"bb", front_squat:"bb", goblet_squat:"db", hack_squat:"machine", pistol:"db",
  deadlift:"bb", sumo_deadlift:"bb", rdl:"bb", trapbar:"bb", pullthrough:"handle", hyper45:"pad",
  hip_thrust:"bb", split_squat:"db", bulgarian:"db", step_up:"db",
  bench_press:"bb", incline_press:"bb", overhead_press:"bb", overhead_seated:"db", pushup:"none",
  dip:"bars", landmine:"bb",
  row_bent:"bb", row_seated:"handle", row_supported:"db", pulldown:"handle", pullup:"bar",
  inverted_row:"bar", straight_arm:"handle",
  curl:"db", preacher:"db", pushdown:"handle", skull:"db", overhead_ext:"db",
  leg_ext:"machine", leg_curl:"machine", leg_curl_seated:"machine", fly:"db",
  calf_standing:"bb", calf_seated:"machine",
  lateral_raise:"db", shrug:"db", hip_abduction:"machine", side_plank:"none",
  lateral_lunge:"db", single_leg:"none", leg_press:"machine"
  };

var MUS_NAME={quads:"QUADS",hams:"HAMSTRINGS",glutes:"GLUTES",calves:"CALVES",chest:"CHEST (PECS)",
  delts:"DELTS",lats:"LATS",biceps:"BICEPS",triceps:"TRICEPS",erectors:"LOWER BACK",abs:"ABS",
  obliques:"OBLIQUES",abductors:"ABDUCTORS",adductors:"ADDUCTORS",traps:"TRAPS",
  rhomboids:"RHOMBOIDS","rear delts":"REAR DELTS",forearms:"FOREARMS"};
function musName(k){ return MUS_NAME[k]||MUS_NAME[String(k).toLowerCase()]||String(k).toUpperCase(); }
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

/* ======================================================================
   6h. THE BODY — a silhouette with mass on every bone, muscles drawn inside
   the limb they belong to, and the equipment being moved.
   ====================================================================== */
function ptsPath(pts){
  return "M"+pts.map(function(q){ return q[0].toFixed(2)+" "+q[1].toFixed(2); }).join(" L")+" Z";
}
function limbPath(a,b,w0,w1,bulge,X,Y){
  var dx=b.x-a.x, dy=b.y-a.y, L=Math.sqrt(dx*dx+dy*dy)||1;
  var px=-dy/L, py=dx/L, left=[], right=[], N=9;
  for(var i=0;i<=N;i++){
    var t=i/N, w=(w0+(w1-w0)*t)+bulge*Math.sin(Math.PI*t);
    var cx=a.x+dx*t, cy=a.y+dy*t;
    left.push([X(cx+px*w),Y(cy+py*w)]);
    right.push([X(cx-px*w),Y(cy-py*w)]);
  }
  return ptsPath(left.concat(right.reverse()));
}
function torsoPath(hip,sh,g,X,Y){
  var H=g.H, dx=sh.x-hip.x, dy=sh.y-hip.y, L=Math.sqrt(dx*dx+dy*dy)||1;
  var ux=dx/L, uy=dy/L, px=-uy, py=ux;
  var prof=[[0.00,0.062,0.000],[0.16,0.055,0.006],[0.34,0.050,0.010],[0.55,0.060,0.014],
            [0.74,0.069,0.016],[0.88,0.073,0.012],[1.00,0.066,0.002]];
  var front=[], back=[];
  prof.forEach(function(r){
    var t=r[0], w=r[1]*H, o=r[2]*H;
    var cx=hip.x+dx*t, cy=hip.y+dy*t;
    front.push([X(cx+px*w+ux*o),Y(cy+py*w+uy*o)]);
    back.push([X(cx-px*w+ux*o),Y(cy-py*w+uy*o)]);
  });
  return ptsPath(front.concat(back.reverse()));
}
function footPath(sk,g,X,Y){
  var hb=sk.heel, tb=sk.toe, H=g.H;
  var dx=tb.x-hb.x, dy=tb.y-hb.y, L=Math.sqrt(dx*dx+dy*dy)||1;
  var ux=dx/L, uy=dy/L, px=-uy, py=ux;
  var up=0.042*H;
  var pts=[
    [hb.x-px*0.010*H, hb.y-py*0.010*H],
    [tb.x-px*0.012*H, tb.y-py*0.012*H],
    [tb.x+px*0.012*H, tb.y+py*0.012*H],
    [hb.x+ux*0.16*L+px*up*0.55, hb.y+uy*0.16*L+py*up*0.55],
    [hb.x+px*0.026*H, hb.y+py*0.026*H]
  ];
  return ptsPath(pts.map(function(q){ return [X(q[0]),Y(q[1])]; }));
}

/* a seated body: hip on the seat, thigh forward and level, shin down, foot flat */
function seatBase(g,seatH){
  var seatY=(seatH==null?0.265:seatH)*g.H;
  var hip={x:0,y:seatY};
  var knee={x:hip.x+g.femur,y:seatY};
  var ankle={x:knee.x,y:g.ankleH};
  return {hip:hip,knee:knee,ankle:ankle,seatY:seatY,
    seat:{x:hip.x-0.03*g.H,y:seatY},
    heel:{x:knee.x-0.035*g.H,y:0},toe:{x:knee.x+0.105*g.H,y:0}};
}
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
  id:"squat", label:"SQUAT", family:"squat", defBar:40,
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
  id:"hinge", label:"HINGE", family:"hinge", defBar:60,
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
  id:"lunge", label:"LUNGE", family:"lunge", defBar:20,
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
  id:"push", label:"PUSH", family:"push", defBar:40,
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
    if(bench){
      /* lying on the bench: the torso runs back along the bench, the feet reach the floor,
         and the bar travels straight up from the shoulder */
      var hipB={x:shX-g.torso, y:shY};
      var kneeB={x:hipB.x-g.femur*0.94, y:shY+0.015*g.H};
      var ankB={x:kneeB.x-0.09*g.H, y:g.ankleH};
      hand={x:shX+0.015*g.H, y:shY+g.arm*(0.30+0.55*t)};
      el={x:shX-0.02*g.H-Math.cos(tuck)*0.10*g.H, y:(shY+hand.y)/2};
      sk={ankle:ankB,knee:kneeB,hip:hipB,shoulder:sh,elbow:el,hand:hand,
          head:{x:shX+0.07*g.H,y:shY+0.02*g.H},
          heel:{x:ankB.x-0.25*g.footLen,y:0},toe:{x:ankB.x+0.75*g.footLen,y:0}};
      contacts=[{pt:{x:hipB.x+0.06*g.H,y:shY},share:0.62,bench:true},
                {pt:sh,share:0.10,bench:true},
                {pt:{x:ankB.x+0.75*g.footLen,y:0},share:0.28}];
      meta.ok=true;
      return {sk:sk,contacts:contacts,loadKg:o.bar||0,loadPt:hand,barPt:hand,meta:meta};
    }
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
  id:"pull", label:"PULL", family:"pull", defBar:40,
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
  id:"calf", label:"CALF RAISE", family:"calf", defBar:40,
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
  id:"isolation", label:"ISOLATION", family:"isolation", defBar:15,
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
  var P=poseEngine(patternKey);
  if(P.plane==="frontal") return solveFrontal(P,o);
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
  var contacts=pts.map(function(p,idx){ return {x:p.x, F:forces[idx], hand:!!p.c.hand, bench:!!p.c.bench, pt:p.c.pt}; });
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
    var loadDistal=(spec.load||name.indexOf("كتف")===0||name.indexOf("كوع")===0||name.indexOf("المفصل")===0);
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
   6b. FRONTAL PLANE
   The same static idea, seen from the front: every force is still vertical,
   so a joint moment is a force times its LATERAL distance from the joint.
   A frontal pattern returns two legs and two arms, because the whole point
   of this plane is what the two sides do to each other.
   ====================================================================== */
function fMom(list,J){
  var s=0;
  list.forEach(function(f){ s+=f.F*(f.x-J.x); });
  return s/100;                                  /* N·m */
}
/* lateral distances used by the frontal patterns, all fractions of stature */
var FW={hipHalf:0.0955, shoulderHalf:0.115, footHalf:0.085, ankleH:0.039};

function baseFront(g){
  var hipY=0.53*g.H, shY=0.82*g.H, ankY=g.ankleH;
  return {hipY:hipY, shY:shY, ankY:ankY,
    hipL:{x:-g.hipHalf,y:hipY}, hipR:{x:g.hipHalf,y:hipY},
    shL:{x:-g.shoulderHalf,y:shY}, shR:{x:g.shoulderHalf,y:shY},
    head:{x:0,y:shY+g.headH*0.55}};
}
/* the ground reaction on each foot: the total weight, split by the lever rule */
function splitFeet(g,cmX,feet){
  var W=cm_scale;                                 /* set by the caller */
  return feet.map(function(){ return 0; });
}
var cm_scale=1;

/* ---- the pattern each frontal exercise lands in ---- */
PATTERNS.raise={
  id:"raise", label:"LATERAL RAISE", family:"raise", defBar:10, plane:"frontal",
  param:{key:"joint", label:"زاوية الذراع", min:0, max:120, def:90},
  uses:["bar"],
  solve:function(g,o){
    var a=clamp(o.joint,0,120)*D, kind=o.raiseKind||"lateral";
    var b=baseFront(g);
    var side=1;                                   /* the loaded side */
    var armLen=g.upperArm+g.foreArm;
    var sh={x:b.shR.x,y:b.shY};
    var hand= kind==="shrug"
      ? {x:sh.x,y:sh.y-0.06*g.H}
      : {x:sh.x+Math.sin(a)*armLen, y:sh.y-Math.cos(a)*armLen};
    var el={x:(sh.x+hand.x)/2, y:(sh.y+hand.y)/2};
    return {
      sk:{hip:{x:0,y:b.hipY}, shoulder:{x:0,y:b.shY}, head:{x:0,y:b.shY+g.headH*0.55},
          legs:[{hip:b.hipL,ankle:{x:b.hipL.x,y:b.ankY},knee:{x:b.hipL.x,y:(b.hipY+b.ankY)/2}},
                {hip:b.hipR,ankle:{x:b.hipR.x,y:b.ankY},knee:{x:b.hipR.x,y:(b.hipY+b.ankY)/2}}],
          arms:[{sh:b.shL,hand:{x:b.shL.x,y:b.shL.y-armLen}},{sh:sh,hand:hand}],
          hand:hand, elbow:el},
      feet:[{x:b.hipL.x},{x:b.hipR.x}],
      loadKg:o.bar||0, loadPt:hand,
      meta:{ok:true, armAngle:a/D, kind:kind, shoulderHalf:g.shoulderHalf, shR:sh}
    };
  },
  angles:function(p){ return [
    ["زاوية الذراع",n0(p.meta.armAngle)+"°"],
    ["ذراع العزم الأفقي",n0(Math.abs(p.loadPt.x-p.sk.shoulder.x))+" سم"],
    ["الكتف عن المحور",n0(p.meta.shR?p.meta.shR.x:p.sk.shoulder.x)+" سم"],
    ["عرض الكتفين",n0(p.meta.shoulderHalf*2)+" سم"]]; },
  moments:function(g,sk,loadKg,meta){
    var W=g.weightKg, J=(meta&&meta.shR)?meta.shR:sk.shoulder;
    var armW=MASS.arms*W*G/2;                     /* one arm */
    var armX=(J.x+sk.hand.x)/2;
    return [["كتف (مبعدات)",fMom([{x:armX,F:armW},{x:sk.hand.x,F:loadKg*G}],J)],
            ["الجذع (عزم جانبي)",fMom([{x:sk.hand.x,F:loadKg*G}],{x:0,y:0})]];
  }
};

PATTERNS.abduct={
  id:"abduct", label:"HIP ABDUCTION", family:"abduct", defBar:10, plane:"frontal",
  param:{key:"joint", label:"زاوية الإبعاد", min:0, max:50, def:30},
  uses:["bar"],
  solve:function(g,o){
    var a=clamp(o.joint,0,50)*D, b=baseFront(g);
    var legLen=g.femur+g.tibia;
    var stance=b.hipL;                            /* stands on the left leg */
    var hip={x:stance.x,y:b.hipY};
    var knee={x:stance.x,y:b.hipY-g.femur};
    var ank={x:stance.x,y:b.ankY};
    var mh={x:b.hipR.x,y:b.hipY};
    var mk={x:mh.x+Math.sin(a)*g.femur, y:mh.y-Math.cos(a)*g.femur};
    var ma={x:mk.x+Math.sin(a)*g.tibia, y:mk.y-Math.cos(a)*g.tibia};
    return {
      sk:{hip:hip, shoulder:{x:stance.x,y:b.shY}, head:{x:stance.x,y:b.shY+g.headH*0.55},
          legs:[{hip:hip,knee:knee,ankle:ank},{hip:mh,knee:mk,ankle:ma}],
          arms:[{sh:{x:b.shL.x,y:b.shY},hand:{x:b.shL.x,y:b.shY-g.arm}},
                {sh:{x:b.shR.x,y:b.shY},hand:{x:b.shR.x,y:b.shY-g.arm}}],
          hand:{x:ma.x,y:ma.y}, elbow:{x:mk.x,y:mk.y}},
      feet:[{x:stance.x}],
      loadKg:o.bar||0, loadPt:{x:ma.x,y:ma.y},
      meta:{ok:true, armAngle:a/D, stanceX:stance.x}
    };
  },
  angles:function(p){ return [
    ["زاوية الإبعاد",n0(p.meta.armAngle)+"°"],
    ["الرجل الحرة عن المحور",n0(Math.abs(p.loadPt.x-p.sk.hip.x))+" سم"],
    ["إزاحة الحوض عن الكتف",n0(Math.abs(p.sk.hip.x-p.sk.shoulder.x))+" سم"],
    ["الجذع",n0(p.lean)+"°"]]; },
  moments:function(g,sk,loadKg){
    var W=g.weightKg;
    var legW=MASS.thigh*W*G+MASS.shank*W*G;
    var legX=(sk.legs[1].hip.x+sk.legs[1].ankle.x)/2;
    return [["ورك (مبعدات)",fMom([{x:legX,F:legW},{x:sk.legs[1].ankle.x,F:loadKg*G}],sk.legs[1].hip)],
            ["جذع (انحناء)",fMom([{x:sk.legs[1].hip.x,F:legW*0.5},{x:sk.legs[1].ankle.x,F:loadKg*G}],{x:0,y:0})]];
  }
};

PATTERNS.sideplank={
  id:"sideplank", label:"SIDE PLANK", family:"sideplank", defBar:0, plane:"frontal",
  param:{key:"depth", label:"سقوط الحوض", min:0, max:100, def:0},
  uses:[],
  solve:function(g,o){
    var sag=clamp(o.depth/100,0,1)*12*D;          /* how far the hips sag */
    var fore={x:0,y:0.10*g.H};                    /* the elbow on the floor */
    var sh={x:fore.x+0.30*g.H,y:0.10*g.H};
    var hip={x:sh.x+0.42*g.H, y:0.10*g.H-Math.sin(sag)*0.42*g.H};
    var ank={x:hip.x+0.55*g.H, y:0.10*g.H-Math.sin(sag)*0.97*g.H};
    return {
      sk:{hip:hip, shoulder:sh, head:{x:sh.x-0.10*g.H,y:0.16*g.H},
          legs:[{hip:hip,knee:{x:(hip.x+ank.x)/2,y:(hip.y+ank.y)/2},ankle:ank},
                {hip:hip,knee:{x:(hip.x+ank.x)/2,y:(hip.y+ank.y)/2},ankle:ank}],
          arms:[{sh:sh,hand:fore},{sh:sh,hand:fore}],
          hand:fore, elbow:fore},
      feet:[{x:fore.x},{x:ank.x}],
      loadKg:0, loadPt:{x:hip.x,y:hip.y},
      meta:{ok:true, sag:sag/D}
    };
  },
  angles:function(p){ return [
    ["سقوط الحوض",n0(p.meta.sag)+"°"],
    ["طول الجسم",n0(Math.abs(p.sk.legs[0].ankle.x-p.sk.shoulder.x))+" سم"],
    ["ارتفاع الكتف",n0(p.sk.shoulder.y)+" سم"],
    ["الذراع المسنودة",n0(p.sk.shoulder.x)+" سم"]]; },
  moments:function(g,sk){
    var W=g.weightKg, comX=(sk.shoulder.x+sk.legs[0].ankle.x)/2;
    return [["كتف (مسنود)",fMom([{x:comX,F:W*G*0.55}],sk.shoulder)],
            ["ورك (مبعدات)",fMom([{x:comX,F:W*G*0.35}],sk.hip)]];
  }
};

PATTERNS.laterallunge={
  id:"laterallunge", label:"LATERAL LUNGE", family:"laterallunge", defBar:10, plane:"frontal",
  param:{key:"depth", label:"النزول", min:0, max:100, def:55},
  uses:["bar","stance"],
  solve:function(g,o){
    var d=clamp(o.depth/100,0,1), b=baseFront(g);
    var stanceW=(+o.stance||40);
    var load={x:0,y:b.hipY};                      /* the loaded leg is the right one */
    var hipY=b.hipY-(b.hipY-SEG.kneeH*g.H*0.9)*d;
    var ankR={x:stanceW/2,y:b.ankY}, ankL={x:-stanceW/2,y:b.ankY};
    var hip={x:0,y:hipY};
    var kneeR={x:(hip.x+ankR.x)/2+0.06*g.H,y:(hip.y+ankR.y)/2};
    var kneeL={x:(hip.x+ankL.x)/2,y:(hip.y+ankL.y)/2};
    return {
      sk:{hip:hip, shoulder:{x:0,y:hipY+g.torso}, head:{x:0,y:hipY+g.torso+g.headH*0.55},
          legs:[{hip:hip,knee:kneeL,ankle:ankL},{hip:hip,knee:kneeR,ankle:ankR}],
          arms:[{sh:{x:-g.shoulderHalf,y:hipY+g.torso},hand:{x:-g.shoulderHalf,y:hipY+g.torso-g.arm}},
                {sh:{x:g.shoulderHalf,y:hipY+g.torso},hand:{x:g.shoulderHalf,y:hipY+g.torso-g.arm}}],
          hand:{x:0,y:hipY+g.torso}, elbow:{x:0,y:hipY}},
      feet:[ankL,ankR],
      loadKg:o.bar||0, loadPt:{x:0,y:hipY+g.torso},
      meta:{ok:true, stanceW:stanceW}
    };
  },
  angles:function(p){ return [
    ["عرض الوقفة",n0(p.meta.stanceW)+" سم"],
    ["إزاحة الحوض عن الكتف",n0(Math.abs(p.sk.hip.x-p.sk.shoulder.x))+" سم"],
    ["الرجل المحمّلة عن الحوض",n0(Math.abs(p.sk.legs[1].ankle.x-p.sk.hip.x))+" سم"],
    ["الرجل الحرة عن الحوض",n0(Math.abs(p.sk.legs[0].ankle.x-p.sk.hip.x))+" سم"]]; },
  moments:function(g,sk,loadKg){
    var W=g.weightKg+loadKg;
    return [["ركبة (الرجل المحمّلة)",fMom([{x:sk.hip.x,F:W*G*0.7}],sk.legs[1].knee)],
            ["ورك",fMom([{x:sk.legs[1].ankle.x,F:W*G*0.7}],sk.hip)]];
  }
};

/* single-leg stance, step-down and the knee-cave mechanism */
PATTERNS.stance={
  id:"stance", label:"SINGLE LEG", family:"stance", defBar:0, plane:"frontal",
  param:{key:"depth", label:"سقوط الحوض", min:0, max:100, def:30},
  uses:["bar"],
  solve:function(g,o){
    var drop=clamp(o.depth/100,0,1)*0.055*g.H;    /* pelvis drops on the free side */
    var b=baseFront(g);
    var stance={x:0,y:b.ankY};
    var hipS={x:0,y:b.hipY};
    var hipF={x:g.hipHalf*2,y:b.hipY-drop};       /* the free side drops */
    var kneeS={x:0,y:(b.hipY+b.ankY)/2};
    var kneeF={x:g.hipHalf*1.5,y:b.hipY-drop-g.femur*0.55};
    var ankF={x:g.hipHalf*1.9,y:ankF_y(g,drop)};
    var sh={x:(hipS.x+hipF.x)/2,y:b.shY-drop/2};
    return {
      sk:{hip:hipS, shoulder:sh, head:{x:sh.x,y:sh.y+g.headH*0.55},
          legs:[{hip:hipS,knee:kneeS,ankle:stance},{hip:hipF,knee:kneeF,ankle:ankF}],
          arms:[{sh:{x:sh.x-g.shoulderHalf,y:sh.y},hand:{x:sh.x-g.shoulderHalf,y:sh.y-g.arm}},
                {sh:{x:sh.x+g.shoulderHalf,y:sh.y},hand:{x:sh.x+g.shoulderHalf,y:sh.y-g.arm}}],
          hand:{x:sh.x,y:sh.y}, elbow:{x:sh.x,y:hipS.y}},
      feet:[stance],
      loadKg:o.bar||0, loadPt:{x:sh.x,y:sh.y},
      meta:{ok:true, drop:drop, hipHalf:g.hipHalf}
    };
  },
  angles:function(p){ return [
    ["سقوط الحوض",n0(p.meta.drop)+" سم"],
    ["الحوض عن المحور",n0(Math.abs(p.sk.hip.x-p.sk.legs[1].hip.x))+" سم"],
    ["نص عرض الحوض",n0(p.meta.hipHalf)+" سم"],
    ["الجذع",n0(p.lean)+"°"]]; },
  moments:function(g,sk,loadKg){
    var W=g.weightKg+loadKg;
    var comX=(sk.hip.x+sk.legs[1].hip.x)/2;
    return [["ورك (مبعدات)",fMom([{x:comX,F:W*G}],sk.hip)],
            ["ركبة (الرجل المسنودة)",fMom([{x:comX,F:W*G*0.85}],sk.legs[0].knee)]];
  }
};
function ankF_y(g,drop){ return Math.max(0,g.ankleH-drop*0.2); }

/* ======================================================================
   6c. solveFrontal: the frontal counterpart of solve(). Same output shape,
      so the readouts and the diagnosis do not need to know the difference.
   ====================================================================== */
function solveFrontal(P,o){
  var g=geom(o);
  var raw=P.solve(g,o), sk=raw.sk;
  var loadKg=Math.max(0,+raw.loadKg||0);
  var W=g.weightKg, tot=W+loadKg;

  /* centre of mass: the same segment masses, placed on the two-sided skeleton */
  var mLeg=MASS.thigh+MASS.shank+MASS.foot, mTrunk=MASS.pelvis+MASS.abdomen+MASS.thorax;
  var legsX=(sk.legs[0].hip.x+sk.legs[0].ankle.x+sk.legs[1].hip.x+sk.legs[1].ankle.x)/4;
  var trunkX=(sk.hip.x+sk.shoulder.x)/2;
  var armsX=(sk.arms[0].hand.x+sk.arms[1].hand.x)/2;
  var comX=(mLeg*W*legsX+mTrunk*W*trunkX+MASS.head*W*sk.head.x+MASS.arms*W*armsX+loadKg*raw.loadPt.x)/tot;
  var comY=(sk.hip.y+sk.shoulder.y)/2;

  var feet=raw.feet.map(function(f){ return {x:f.x}; });
  var forces;
  if(feet.length===1) forces=[tot*G];
  else{
    var a=feet[0].x,b=feet[1].x, span=(b-a)||1;
    forces=[clamp(tot*G*(b-comX)/span,-tot*G*2,tot*G*2), clamp(tot*G*(comX-a)/span,-tot*G*2,tot*G*2)];
  }
  var contacts=feet.map(function(f,i){ return {x:f.x,F:forces[i],hand:false,pt:f}; });
  var lo=Math.min.apply(null,feet.map(function(f){return f.x;})),
      hi=Math.max.apply(null,feet.map(function(f){return f.x;}));

  var rows=P.moments(g,sk,loadKg,raw.meta);
  var p={
    g:g, pattern:P, plane:"frontal", sk:sk, loadKg:loadKg, loadN:loadKg*G,
    loadPt:raw.loadPt, barPt:raw.loadPt, meta:raw.meta||{},
    contacts:contacts, support:[lo,hi],
    footF:contacts.reduce(function(s,c){return s+c.F;},0), handF:0,
    balanced:(comX>=lo-1&&comX<=hi+1),
    cm:{x:comX,y:comY,tot:tot,mass:null},
    lean:0, hipHeight:sk.hip.y, barArm:0, armArm:0, isoM:0, jointAngle:raw.meta?(raw.meta.armAngle||0):0,
    shin:0, dorsi:0, kneeFlex:0, hipFlex:0, elbowAngle:0, shoulderAngle:0,
    kneeValgus:(sk.legs&&sk.legs.length>1)?(sk.legs[0].knee.x-sk.legs[0].ankle.x):0
  };
  p.moments=rows.map(function(r){ return {name:r[0], M:r[1], J:sk.hip}; });
  p.Mkne=0; p.Mhip=0; p.Mank=0;
  return p;
}

/* ======================================================================
   6d. BRIDGE (hip thrust family) and SLED (leg press / smith)
   ====================================================================== */
PATTERNS.bridge={
  id:"bridge", label:"HIP THRUST", family:"bridge", defBar:60,
  param:{key:"depth", label:"فرد الورك", min:0, max:100, def:100},
  uses:["bar"],
  loadWhere:"hip",
  solve:function(g,o){
    var ext=clamp(o.depth/100,0,1);
    var benchY=0.30*g.H, benchX=-0.42*g.H;
    var footX=0.10*g.H, ankleY=g.ankleH;
    var hipDown=0.16*g.H;
    var hip={x:-0.02*g.H, y:hipDown+(benchY-hipDown)*ext};
    var sh={x:benchX, y:benchY};
    var knee={x:footX-0.02*g.H, y:(hip.y+ankleY)/2};
    var ankle={x:footX,y:ankleY};
    var hand={x:hip.x+0.05*g.H, y:hip.y+0.03*g.H};   /* the bar across the hips */
    return {
      sk:{ankle:ankle,knee:knee,hip:hip,shoulder:sh,elbow:{x:sh.x+0.1*g.H,y:sh.y-0.1*g.H},
          hand:hand, head:{x:sh.x-0.10*g.H,y:sh.y+0.02*g.H},
          heel:{x:footX-0.25*g.footLen,y:0}, toe:{x:footX+0.75*g.footLen,y:0}},
      contacts:[{pt:{x:sh.x,y:benchY},share:0.45,bench:true},
                {pt:{x:footX-0.25*g.footLen,y:0}},{pt:{x:footX+0.75*g.footLen,y:0}}],
      loadKg:o.bar||0, loadPt:hand, barPt:hand,
      meta:{ok:true, ext:ext, benchY:benchY}
    };
  },
  angles:function(p){ return [
    ["فرد الورك",n0(p.hipFlex)+"°"],["ركبة",n0(p.kneeFlex)+"°"],
    ["الورك عن الأرض",n0(p.hipHeight/p.g.H*100)+"%"],
    ["ميل الجذع",n0(p.lean)+"°"],["البار عن الأرض",n0(p.barH)+" سم"],["الكاحل",n0(p.dorsi)+"°"]]; },
  joints:function(){ return [
    ["ركبة",{d:["foot","shank"],c:"foot"}],
    ["ورك",{d:["foot","shank","thigh"],c:"foot"}]]; }
};

/* sled: the load runs along the machine's axis, not straight down */
PATTERNS.sled={
  id:"sled", label:"LEG PRESS", family:"sled", defBar:100,
  param:{key:"depth", label:"النزول", min:0, max:100, def:55},
  uses:["bar","sledAngle"],
  loadWhere:"foot",
  solve:function(g,o){
    var ang=(o.sledAngle==null?45:+o.sledAngle)*D;
    var d=clamp(o.depth/100,0,1);
    var hip={x:-0.30*g.H, y:0.16*g.H};
    var knee={x:hip.x+g.femur*Math.cos(0.9-0.5*d), y:hip.y+g.femur*Math.sin(0.9-0.5*d)};
    var ankle={x:knee.x+g.tibia*Math.cos(0.25), y:knee.y+g.tibia*Math.sin(0.25)};
    return {
      sk:{ankle:ankle,knee:knee,hip:hip,shoulder:{x:hip.x-0.25*g.H,y:hip.y+0.10*g.H},
          elbow:{x:hip.x-0.2*g.H,y:hip.y}, hand:{x:ankle.x,y:ankle.y},
          head:{x:hip.x-0.34*g.H,y:hip.y+0.12*g.H},
          heel:{x:ankle.x-0.25*g.footLen,y:ankle.y-0.04*g.H},
          toe:{x:ankle.x+0.75*g.footLen,y:ankle.y-0.04*g.H}},
      contacts:[{pt:hip,share:1,bench:true}],
      loadKg:o.bar||0, loadPt:ankle, barPt:ankle,
      meta:{ok:true, sledAngle:ang/D}
    };
  },
  angles:function(p){ return [
    ["ركبة",n0(p.kneeFlex)+"°"],["ورك",n0(p.hipFlex)+"°"],
    ["زاوية الماكينة",n0(p.meta.sledAngle)+"°"],["الكاحل",n0(p.dorsi)+"°"],
    ["الجذع",n0(p.lean)+"°"],["الورك عن الأرض",n0(p.hipHeight/p.g.H*100)+"%"]]; },
  joints:function(){ return [
    ["ركبة",{d:["foot","shank"],c:"none",load:true}],
    ["ورك",{d:["foot","shank","thigh"],c:"none",load:true}]]; }
};

/* ======================================================================
   6e. NAME OVERRIDES — exact library names that the keyword rules get wrong
   or cannot see. Data, not code: a new exercise still needs no code.
   ====================================================================== */
var OVERRIDES={
  "45-DEGREE HIP EXTENSION":{pattern:"hinge"},
  "45-DEGREE HIP EXTENSION (HAMS)":{pattern:"hinge"},
  "CABLE GLUTE KICKBACK":{pattern:null, why:"فرد ورك مفتوح السلسلة بكابل: الحمل على الورك بس، ومفيش نمط مفتوح للورك في النموذج. اللي بيتقاس هنا قوة الأرداف مش العزم."},
  "PALLOF PRESS":{pattern:null, why:"مقاومة دوران في المستوى المستعرض: العزم حول محور رأسي، ومنظر جانبي أو أمامي هيوريه انحناء جانبي وهو مش كده."},
  "DB REAR DELT FLY (BENT-OVER)":{pattern:null, why:"رفرفة خلفية في المستوى المستعرض (فتح الذراع للخلف)، مش في المستوى الأمامي."},
  "REAR DELT FLY MACHINE":{pattern:null, why:"نفس السبب: حركة مستعرضة، مش أمامية."},
  "FACE PULL":{pattern:null, why:"سحب في المستوى المستعرض مع دوران خارجي للكتف — محتاج نموذج دوران."},
  "FARMER'S WALK":{pattern:null, why:"الحمل في الإيد على الجانبين: اللي بيحددها القبضة والاتزان الجانبي، والعزم على العمود الفقري مش هو القصة."},
  "HIP ABDUCTION MACHINE":{pattern:"abduct"},
  "CABLE LATERAL RAISE":{pattern:"raise"},
  "CS DB LATERAL RAISE":{pattern:"raise"},
  "DB LATERAL RAISE":{pattern:"raise"},
  "DUAL CABLE LATERAL RAISE H-WRIST":{pattern:"raise"},
  "SA CABLE LATERAL RAISE H-KNEE":{pattern:"raise"},
  "DB SHRUG":{pattern:"raise", variant:{raiseKind:"shrug"}},
  "DUAL CABLE SHRUGS":{pattern:"raise", variant:{raiseKind:"shrug"}},
  "SIDE PLANK":{pattern:"sideplank"},
  "LATERAL LUNGE":{pattern:"laterallunge"},
  "SKATER LUNGE":{pattern:"laterallunge"},
  "HIP THRUST":{pattern:"bridge"},
  "DB HIP THRUST (BACK ON SOFA)":{pattern:"bridge"},
  "SINGLE-LEG HIP THRUST":{pattern:"bridge"},
  "SINGLE-LEG GLUTE BRIDGE":{pattern:"bridge"},
  "LEG PRESS":{pattern:"sled"},
  "LEG PRESS (HIGH FEET)":{pattern:"sled"},
  "30-DEGREE INCLINE SMITH MACHINE":{pattern:"push", variant:{pushKind:"bench"}, machine:true},
  "SEATED CALF RAISE MACHINE":{pattern:"calf"},
  "STANDING CALF RAISE":{pattern:"calf"},
  "SINGLE-LEG CALF RAISE (STEP)":{pattern:"calf"},
  "DB CALF RAISE":{pattern:"calf"},
  "HORIZONTAL CALF RAISE":{pattern:"calf"}
};
var LIB_NAMES=["30-DEGREE INCLINE SMITH MACHINE", "45-DEGREE HIP EXTENSION", "45-DEGREE HIP EXTENSION (HAMS)", "BACK SQUAT", "BACK SQUAT – BBB", "BENT-OVER BB ROW", "BIKE INTERVALS", "BIKE SPRINT", "BIRD DOG", "BODYWEIGHT SPLIT SQUAT", "BOX JUMP", "BULGARIAN SPLIT SQUAT", "BULGARIAN SPLIT SQUAT (CHAIR)", "BURPEE FINISHER", "CABLE CURL", "CABLE FLY", "CABLE GLUTE KICKBACK", "CABLE LATERAL RAISE", "CABLE PULL-THROUGH", "CABLE ROPE CRUNCH", "CABLE TRICEPS PUSHDOWN", "CHAIR DIP", "CHEST PRESS MACHINE", "CHEST-SUPPORTED ROW", "CHIN-UP (IF BAR) OR TOWEL ROW", "CHIN-UP (OR ASSISTED)", "CLOSE-GRIP (DIAMOND) PUSH-UP", "CLOSE-GRIP BENCH PRESS", "CONTRALATERAL LOADED SPLIT SQUAT", "CONVENTIONAL DEADLIFT", "CONVENTIONAL DEADLIFT – BBB", "COSTAL CABLE FLY", "CS DB LATERAL RAISE", "DB ARNOLD SHOULDER PRESS", "DB BENCH PRESS", "DB BULGARIAN SPLIT SQUAT", "DB CALF RAISE", "DB CHEST-SUPPORTED ROW (ON CHAIR)", "DB CURL", "DB FLOOR PRESS", "DB GOBLET SQUAT", "DB HAMMER CURL", "DB HIP THRUST (BACK ON SOFA)", "DB LATERAL RAISE", "DB OVERHEAD TRICEPS EXTENSION", "DB PULLOVER", "DB REAR DELT FLY (BENT-OVER)", "DB REVERSE LUNGE", "DB ROMANIAN DEADLIFT", "DB ROW", "DB SHOULDER PRESS", "DB SHRUG", "DB SKULL CRUSHER", "DB SKULL CRUSHER (FLOOR)", "DB SPLIT SQUAT", "DB STEP-UP", "DB SUMO DEADLIFT", "DEAD BUG", "DECLINE PUSH-UP", "DIPS (CHEST)", "DOOR TOWEL ROW", "DUAL CABLE LATERAL RAISE H-WRIST", "DUAL CABLE SHRUGS", "EZ BAR CURL", "FACE PULL", "FACE-AWAY CABLE CURL", "FACE-IN CABLE CURL", "FARMER'S WALK", "FEET-ELEVATED PUSH-UP", "FLAT BB BENCH PRESS", "FLAT BB BENCH PRESS – BBB", "FLAT DB PRESS", "FRONT SQUAT", "GOBLET SQUAT", "HACK SQUAT MACHINE", "HACK SQUAT MACHINE (QUADS)", "HAMMER CURL", "HANGING KNEE RAISE", "HANGING LEG RAISE", "HIP ABDUCTION MACHINE", "HIP THRUST", "HOLLOW BODY HOLD", "HORIZONTAL CALF RAISE", "INCLINE BB BENCH PRESS", "INCLINE DB CURL", "INCLINE DB PRESS", "INCLINE PRESS MACHINE", "INCLINE TREADMILL WALK", "INVERTED ROW (TABLE / BAR)", "JUMP SQUAT", "KETTLEBELL SWING", "LANDMINE PRESS", "LAT PULLDOWN", "LATERAL LUNGE", "LEG CURL MACHINE", "LEG EXTENSION MACHINE", "LEG EXTENSION MACHINE (QUADS)", "LEG PRESS", "LEG PRESS (HIGH FEET)", "LYING LEG CURL", "MACHINE CHEST PRESS", "MACHINE SHOULDER PRESS", "MCGILL CURL-UP", "MED BALL CHEST PASS", "MOUNTAIN CLIMBER", "NEUTRAL-GRIP PULLDOWN", "NG SHOULDER PRESS MACHINE", "NORDIC CURL (ASSISTED)", "ONE-ARM DB ROW", "OVERHEAD CABLE TRICEPS EXTENSION", "PALLOF PRESS", "PEC DECK FLY MACHINE", "PIKE PUSH-UP", "PISTOL SQUAT (TO CHAIR)", "PLANK", "PREACHER CURL", "PRONE DB REAR DELT ROW", "PULL-UP (OR ASSISTED)", "PUSH PRESS", "PUSH-UP", "PUSH-UP (DEFICIT ON DBS)", "PUSH-UP (PROGRESSION)", "REAR DELT FLY MACHINE", "REAR DELT ROW MACHINE", "ROMANIAN DEADLIFT", "SA CABLE LATERAL RAISE H-KNEE", "SA CABLE TRICEPS EXTENSION", "SA CROSS-BODY TRICEPS EXTENSION", "SA DB ROW", "SA ISO LAT ROW MACHINE", "SA REVERSE LAT PULLDOWN MACHINE", "SEATED CABLE ROW", "SEATED CALF RAISE MACHINE", "SEATED DB SHOULDER PRESS", "SEATED LEG CURL", "SIDE PLANK", "SINGLE-LEG CALF RAISE (STEP)", "SINGLE-LEG GLUTE BRIDGE", "SINGLE-LEG HIP THRUST", "SINGLE-LEG ROMANIAN DEADLIFT (BODYWEIGHT)", "SKATER LUNGE", "SKULL CRUSHER", "STANDING CALF RAISE", "STANDING OVERHEAD PRESS", "STANDING OVERHEAD PRESS – BBB", "STIFF-LEG DEADLIFT", "STRAIGHT-ARM PULLDOWN", "SUPERMAN HOLD", "TOWEL CURL (SELF-RESISTANCE)", "TRAP BAR DEADLIFT", "TRX / INVERTED ROW", "UPPER BACK PULLDOWN", "UPPER BACK ROW MACHINE", "WALKING LUNGE", "WEIGHTED DIP", "WEIGHTED PULL-UP"];
var FRONTAL_RULES=[
  {re:/SIDE PLANK/, p:"sideplank"},
  {re:/LATERAL LUNGE|SKATER LUNGE/, p:"laterallunge"},
  {re:/ABDUCTION/, p:"abduct"},
  {re:/LATERAL RAISE|SHRUG/, p:"raise"}
];
function classify(name){
  var n=String(name||"").toUpperCase().trim();
  if(!n) return {pattern:null, modelled:false, why:"مفيش اسم تمرين."};
  if(OVERRIDES[n]){
    var ov=OVERRIDES[n];
    if(!ov.pattern) return {pattern:null, modelled:false, why:ov.why, name:n};
    return {pattern:ov.pattern, variant:ov.variant||{}, modelled:true, name:n,
            hint:"قايمة الأسماء", machine:!!ov.machine};
  }
  for(var i=0;i<NOT_MODELLED.length;i++){
    if(NOT_MODELLED[i].re.test(n)) return {pattern:null, modelled:false, why:NOT_MODELLED[i].why, name:n};
  }
  for(var f=0;f<FRONTAL_RULES.length;f++){
    if(FRONTAL_RULES[f].re.test(n)){
      var fm=n.match(FRONTAL_RULES[f].re);
      return {pattern:FRONTAL_RULES[f].p, variant:{}, modelled:true, name:n, hint:fm?fm[0]:"", machine:MACHINE.test(n)};
    }
  }
  for(var j=0;j<PATTERN_RULES.length;j++){
    var r=PATTERN_RULES[j];
    if(r.re.test(n)){
      var mm=n.match(r.re);
      return {pattern:r.p, variant:r.v, modelled:true, name:n, hint:mm?mm[0]:"", machine:MACHINE.test(n)};
    }
  }
  return {pattern:null, modelled:false, why:"مش عارف أوصّف الاسم ده لنمط حركة. الأسماء اللي فيها SQUAT أو DEADLIFT أو PRESS أو ROW أو CURL أو LUNGE بتتصنّف لوحدها.", name:n};
}

/* ======================================================================
   6f. POSES — one per movement, not one per family.
   A family is the maths (which joint leads, what supports the body); a pose
   is the movement itself. Two exercises share a pose only when they really
   move the same way. Every pose here returns the same shape the families do
   ({sk, contacts, loadKg, loadPt, meta}), so the solver, the readouts and
   the diagnosis never need to know which pose is on screen.
   ====================================================================== */
function hipAt(g,fb,yh,s){
  var K={x:fb.ankle.x+g.tibia*Math.sin(s), y:fb.ankle.y+g.tibia*Math.cos(s)};
  var tf=Math.acos(clamp((yh-K.y)/g.femur,-1,1));
  return {K:K, hip:{x:K.x-g.femur*Math.sin(tf), y:K.y+g.femur*Math.cos(tf)}, tf:tf};
}
/* solve the torso lean that puts a reference point on the balance target */
function leanTo(g,fb,yh,s,target,ref,barKg,barFwd){
  var h=hipAt(g,fb,yh,s), hip=h.hip, K=h.K;
  function build(t){
    var sh={x:hip.x+g.torso*Math.sin(t), y:hip.y+g.torso*Math.cos(t)};
    var bp={x:sh.x+(barFwd||0)*g.H*Math.sin(t+Math.PI/2), y:sh.y};
    if(barFwd){ bp={x:sh.x+barFwd*g.H, y:sh.y-0.02*g.H}; }
    var hand={x:sh.x,y:sh.y-0.2*g.H};
    var sk={ankle:fb.ankle,knee:K,hip:hip,shoulder:sh,elbow:{x:sh.x,y:sh.y-0.1*g.H},hand:hand,
            head:{x:sh.x+g.headH*0.5*Math.sin(t),y:sh.y+g.headH*0.5*Math.cos(t)},
            heel:fb.heel,toe:fb.toe, barPt:bp};
    return {sk:sk,tf:h.tf,t:t};
  }
  var lo=-20*D, hi=70*D, best=build(0), ok=true;
  function refX(b){ return ref==="bar" ? b.sk.barPt.x : comOf(g,b.sk,barKg,b.sk.barPt).x; }
  var bLo=build(lo), bHi=build(hi);
  if(refX(bHi)<target){ best=bHi; ok=false; }
  else if(refX(bLo)>target){ best=bLo; ok=false; }
  else{
    for(var i=0;i<20;i++){ var t=(lo+hi)/2, b=build(t); if(refX(b)<target) lo=t; else hi=t; }
    best=build(t);
  }
  best.ok=ok;
  return best;
}

/* ---------------- squat family ---------------- */
function mkSquat(cfg){
  cfg=cfg||{};
  return {
    id:"squat", family:"squat", plane:"side", label:cfg.label,
    angles:function(p){ return (cfg.angles||function(q){ return [
      ["كاحل",n0(q.dorsi)+"°"],["ركبة",n0(q.kneeFlex)+"°"],["ورك",n0(q.hipFlex)+"°"],
      ["ميل الجذع",n0(q.lean)+"°"],["الساق عن العمودي",n0(q.shin)+"°"],
      ["الورك عن الأرض",n0(q.hipHeight)+" سم"]]; })(p); },
    joints:function(){ return (cfg.joints||[
      ["كاحل",{d:["foot"],c:"foot"}],["ركبة",{d:["foot","shank"],c:"foot"}],
      ["ورك",{d:["foot","shank","thigh"],c:"foot"}]]); },
    param:{key:"depth", label:"العمق", min:0, max:100, def:cfg.def||60},
    uses:["bar","wedge","ankleLimit","stance","loadDist","kneePastToe"],
    defBar:cfg.defBar==null?40:cfg.defBar,
    solve:function(g,o){
      var fb=footBase(g,(o.wedge||0)*D);
      var target=balancePoint(g,fb);
      var depth=clamp(o.depth/100,0,1);
      var yh=g.standHip-(g.standHip-SEG.kneeH*g.H)*depth;
      var sAnkle=(o.ankleLimit||40)*D+fb.w;
      var sKin=Math.acos(clamp((yh-fb.ankle.y-g.femur)/g.tibia,-1,1));
      var sMax=Math.min(sAnkle,sKin)*(cfg.kneeLead||1);
      var clamped=false;
      if(o.kneePastToe){
        var sToe=Math.asin(clamp((fb.toe.x-fb.ankle.x)/g.tibia,-1,1));
        if(sToe<sMax){ sMax=Math.max(sToe,0); clamped=true; }
      }
      var barFwd=cfg.bar==="front"?0.05:(cfg.bar==="chest"?0.10:0);
      var best=null;
      for(var i=0;i<=14;i++){
        var ss=sMax*i/14, b=leanTo(g,fb,yh,ss,target,"com",o.bar||0,barFwd);
        if(!b.ok) continue;
        var cm=comOf(g,b.sk,o.bar||0,b.sk.barPt);
        var knee=momentAt(g,cm,b.sk.knee,["foot","shank"],[{x:cm.x,F:cm.tot*G}],0,0);
        var hip=momentAt(g,cm,b.sk.hip,["foot","shank","thigh"],[{x:cm.x,F:cm.tot*G}],0,0);
        var cost=knee*knee+hip*hip;
        if(!best||cost<best.cost) best={s:ss,cost:cost};
      }
      var sOpt=best?best.s:sMax*0.6;
      var bias=clamp(o.loadDist||0,-100,100)/100;
      var s=bias>=0?sOpt+(sMax-sOpt)*bias:sOpt*(1+bias);
      var b=leanTo(g,fb,yh,clamp(s,0,sMax),target,"com",o.bar||0,barFwd);
      if(cfg.torso){ b=leanTo(g,fb,yh,clamp(s,0,sMax),target,"bar",o.bar||0,barFwd); }
      var loadPt=cfg.bar==="back"?b.sk.shoulder:b.sk.barPt;
      return {sk:b.sk, contacts:[{pt:fb.heel},{pt:fb.toe}], loadKg:o.bar||0, loadPt:loadPt, barPt:loadPt,
        meta:{ok:b.ok,sOpt:sOpt/D,sAnkle:sAnkle/D,clamped:clamped,depth:depth,target:target,
              foot:fb,s:s/D,tf:b.tf/D,lean:b.t/D,bar:cfg.bar||"back"}};
    }
  };
}

/* ---------------- hinge family ---------------- */
function mkHinge(cfg){
  cfg=cfg||{};
  return {
    id:"hinge", family:"hinge", plane:"side", label:cfg.label,
    angles:function(p){ return (cfg.angles||function(q){ return [
      ["ورك",n0(q.hipFlex)+"°"],["ركبة",n0(q.kneeFlex)+"°"],["ميل الجذع",n0(q.lean)+"°"],
      ["الساق عن العمودي",n0(q.shin)+"°"],["البار عن الأرض",n0(q.barH)+" سم"]]; })(p); },
    joints:function(){ return (cfg.joints||[
      ["كاحل",{d:["foot"],c:"foot"}],["ركبة",{d:["foot","shank"],c:"foot"}],
      ["ورك",{d:["foot","shank","thigh"],c:"foot"}]]); },
    param:{key:"lean", label:"الهينج (ميل الجذع)", min:0, max:85, def:cfg.def||55},
    uses:["bar","wedge","ankleLimit","stance","loadDist"],
    defBar:cfg.defBar==null?60:cfg.defBar,
    solve:function(g,o){
      var fb=footBase(g,(o.wedge||0)*D);
      var target=balancePoint(g,fb);
      var t=clamp(o.lean,0,85)*D;
      var kneeF=(cfg.kneeFlex||55)*D;              /* how much the knee is bent */
      /* shin angle from the knee flexion and the thigh angle, kept small */
      var s=Math.max(0,Math.min(kneeF*0.45,0.75));
      var h=hipAt(g,fb,g.standHip-0.0,s);
      var K=h.K;
      var hipX=target-g.torso*Math.sin(t)-(cfg.barFwd||0)*g.H;
      var tf=Math.asin(clamp((K.x-hipX)/g.femur,-1,1));
      var hip={x:K.x-g.femur*Math.sin(tf), y:K.y+g.femur*Math.cos(tf)};
      var sh={x:hip.x+g.torso*Math.sin(t), y:hip.y+g.torso*Math.cos(t)};
      var barX=cfg.handsAtHip?hip.x:sh.x+0.01*g.H;
      var barY=cfg.handsAtHip?hip.y-0.02*g.H:(cfg.barHigh?sh.y-g.arm*0.45:sh.y-g.arm*0.92);
      var hand={x:barX,y:barY};
      var sk={ankle:fb.ankle,knee:K,hip:hip,shoulder:sh,elbow:mid(sh,hand),hand:hand,
              head:{x:sh.x+g.headH*0.55*Math.sin(t),y:sh.y+g.headH*0.55*Math.cos(t)},
              heel:fb.heel,toe:fb.toe};
      var contacts=[{pt:fb.heel},{pt:fb.toe}];
      if(cfg.pad) contacts=[{pt:{x:hip.x-0.05*g.H,y:hip.y},share:0.5,bench:true},{pt:fb.heel},{pt:fb.toe}];
      return {sk:sk, contacts:contacts, loadKg:o.bar||0, loadPt:hand, barPt:hand,
        meta:{ok:true,target:target,foot:fb,s:s/D,tf:tf/D,lean:t/D,barH:hand.y}};
    }
  };
}

/* ---------------- push family ---------------- */
function mkPush(cfg){
  cfg=cfg||{};
  return {
    id:"push", family:"push", plane:"side", label:cfg.label,
    angles:function(p){ return (cfg.angles||function(q){ return [
      ["كوع",n0(q.elbowAngle)+"°"],["كتف",n0(q.shoulderAngle)+"°"],
      ["البار عن الكتف",n0(q.barArm)+" سم"],["ميل الجذع",n0(q.lean)+"°"],
      ["ركبة",n0(q.kneeFlex)+"°"],["ورك",n0(q.hipFlex)+"°"]]; })(p); },
    joints:function(){ return (cfg.joints||[
      ["كوع",{d:["arms"],c:"none"}],["كتف",{d:["arms"],c:"none"}]]); },
    param:{key:"press", label:"مسار الدفع", min:0, max:100, def:cfg.def||20},
    uses:["bar","tuck"],
    defBar:cfg.defBar==null?40:cfg.defBar,
    solve:function(g,o){
      var t=clamp(o.press/100,0,1), tuck=clamp(o.tuck==null?35:+o.tuck,5,80)*D;
      var kind=cfg.kind||"bench", meta={ok:true,kind:kind};
      var sk,contacts,hand,sh;
      if(kind==="pushup"){
        var fb=footBase(g,0,0);
        var toe={x:fb.toe.x,y:0};
        var hipH=(cfg.feetUp?0.42:0.30)*g.H;
        var hip={x:toe.x-0.52*g.H,y:hipH};
        sh={x:hip.x-0.30*g.H,y:hipH+0.02*g.H};
        hand={x:sh.x+0.28*g.H,y:0.06*g.H};
        sk={ankle:fb.ankle,knee:mid(hip,toe),hip:hip,shoulder:sh,elbow:lerpPt(sh,hand,0.5),hand:hand,
            head:{x:sh.x-0.06*g.H,y:sh.y+0.05*g.H},heel:fb.heel,toe:toe};
        contacts=[{pt:toe,share:0.30},{pt:hand,share:0.70,hand:true}];
        return {sk:sk,contacts:contacts,loadKg:0,loadPt:hand,barPt:hand,meta:meta};
      }
      if(kind==="dip"){
        /* hands on the bars at hip height, shoulders driven down toward them,
           the body hangs between the bars and the shins swing back */
        var barH=0.58*g.H;
        hand={x:0.04*g.H,y:barH};
        var armLen=g.upperArm+g.foreArm;
        sh={x:0.0,y:barH+armLen*(0.62+0.34*t)};
        var el={x:sh.x-0.02*g.H,y:barH+armLen*0.34};
        var hip2={x:sh.x-0.02*g.H,y:sh.y-g.torso};
        var knee2={x:hip2.x-0.10*g.H,y:hip2.y-g.femur*0.42};
        var ank2={x:knee2.x-0.12*g.H,y:knee2.y-g.tibia*0.72};
        sk={ankle:ank2,knee:knee2,hip:hip2,shoulder:sh,elbow:el,hand:hand,
            head:{x:sh.x+0.02*g.H,y:sh.y+g.headH*0.5},
            heel:{x:ank2.x-0.05*g.H,y:ank2.y},toe:{x:ank2.x+0.02*g.H,y:ank2.y-0.04*g.H}};
        contacts=[{pt:hand,share:1,hand:true}];
        return {sk:sk,contacts:contacts,loadKg:o.bar||0,loadPt:hand,barPt:hand,meta:meta};
      }
      if(kind==="overhead"||kind==="seated"){
        var seated=kind==="seated";
        if(seated){
          var sb=seatBase(g);
          sh={x:sb.hip.x+0.02*g.H,y:sb.hip.y+g.torso};
          hand={x:sh.x+0.01*g.H,y:sh.y+g.arm*(0.35+0.62*t)};
          sk={ankle:sb.ankle,knee:sb.knee,hip:sb.hip,shoulder:sh,
              elbow:{x:sh.x-0.04*g.H,y:(sh.y+hand.y)/2},hand:hand,
              head:{x:sh.x+0.02*g.H,y:sh.y+g.headH*0.5},heel:sb.heel,toe:sb.toe};
          contacts=[{pt:sb.seat,share:0.55,bench:true},{pt:sb.toe,share:0.45}];
          return {sk:sk,contacts:contacts,loadKg:o.bar||0,loadPt:hand,barPt:hand,meta:meta};
        }
        var fb3=footBase(g,0,-0.06*g.H);
        var hip3={x:0,y:0.53*g.H};
        sh={x:0.02*g.H,y:hip3.y+g.torso};
        hand={x:sh.x+0.01*g.H,y:sh.y+g.arm*(0.35+0.62*t)};
        sk={ankle:fb3.ankle,knee:{x:fb3.ankle.x+0.04*g.H,y:0.28*g.H},hip:hip3,shoulder:sh,
            elbow:{x:sh.x-0.05*g.H,y:(sh.y+hand.y)/2},hand:hand,
            head:{x:sh.x+0.02*g.H,y:sh.y+g.headH*0.5},heel:fb3.heel,toe:fb3.toe};
        contacts=[{pt:fb3.heel},{pt:fb3.toe}];
        return {sk:sk,contacts:contacts,loadKg:o.bar||0,loadPt:hand,barPt:hand,meta:meta};
      }
      if(kind==="landmine"){
        var fb4=footBase(g,0,-0.05*g.H);
        var hip4={x:0,y:0.52*g.H};
        sh={x:0.04*g.H,y:0.80*g.H};
        var ang=(cfg.angle||40)*D;
        hand={x:sh.x+g.arm*0.55*Math.sin(ang), y:sh.y-g.arm*0.25*Math.cos(ang)+0.10*g.H*t};
        sk={ankle:fb4.ankle,knee:{x:fb4.ankle.x+0.05*g.H,y:0.28*g.H},hip:hip4,shoulder:sh,
            elbow:{x:sh.x-0.06*g.H,y:sh.y-0.16*g.H},hand:hand,
            head:{x:sh.x+0.02*g.H,y:sh.y+g.headH*0.5},heel:fb4.heel,toe:fb4.toe};
        return {sk:sk,contacts:[{pt:fb4.heel},{pt:fb4.toe}],loadKg:o.bar||0,loadPt:hand,barPt:hand,meta:meta};
      }
      /* bench / incline: lying on a bench at 0 or `angle` degrees */
      var inc=(cfg.angle||0)*D;
      var shY=0.33*g.H;
      sh={x:0.06*g.H,y:shY};
      var hipB={x:sh.x-g.torso*Math.cos(inc), y:shY-g.torso*Math.sin(inc)*0.9};
      var kneeB={x:hipB.x-g.femur*0.94, y:Math.max(g.ankleH+0.02*g.H,hipB.y-0.01*g.H)};
      var ankB={x:kneeB.x-0.09*g.H,y:g.ankleH};
      hand={x:sh.x+0.015*g.H+Math.sin(inc)*0.05*g.H, y:sh.y+g.arm*(0.30+0.55*t)};
      sk={ankle:ankB,knee:kneeB,hip:hipB,shoulder:sh,
          elbow:{x:sh.x-0.03*g.H,y:(sh.y+hand.y)/2},hand:hand,
          head:{x:sh.x+0.07*g.H*Math.cos(inc),y:shY+0.02*g.H+0.05*g.H*Math.sin(inc)},
          heel:{x:ankB.x-0.25*g.footLen,y:0},toe:{x:ankB.x+0.75*g.footLen,y:0}};
      contacts=[{pt:{x:hipB.x+0.06*g.H,y:hipB.y},share:0.62,bench:true},
                {pt:sh,share:0.10,bench:true},
                {pt:{x:ankB.x+0.75*g.footLen,y:0},share:0.28}];
      return {sk:sk,contacts:contacts,loadKg:o.bar||0,loadPt:hand,barPt:hand,meta:meta};
    }
  };
}

/* ---------------- pull family ---------------- */
function mkPull(cfg){
  cfg=cfg||{};
  return {
    id:"pull", family:"pull", plane:"side", label:cfg.label,
    angles:function(p){ return (cfg.angles||function(q){ return [
      ["كوع",n0(q.elbowAngle)+"°"],["كتف",n0(q.shoulderAngle)+"°"],
      ["البار عن الكتف",n0(q.barArm)+" سم"],["ميل الجذع",n0(q.lean)+"°"],
      ["ورك",n0(q.hipFlex)+"°"],["ركبة",n0(q.kneeFlex)+"°"]]; })(p); },
    joints:function(){ return (cfg.joints||[
      ["كوع",{d:["arms"],c:"none"}],["كتف",{d:["arms"],c:"none"}]]); },
    param:{key:"pull", label:"السحب", min:0, max:100, def:cfg.def||30},
    uses:["bar","tuck"],
    defBar:cfg.defBar==null?50:cfg.defBar,
    solve:function(g,o){
      var t=clamp(o.pull/100,0,1), kind=cfg.kind||"row_bent", meta={ok:true,kind:kind};
      var sk,contacts,hand;
      if(kind==="pullup"){
        /* the bar is the fixed point: the body hangs under it, the knees tuck back */
        var armLen=g.upperArm+g.foreArm;
        var barY=g.standHip+g.torso+0.34*g.H;
        hand={x:0.06*g.H,y:barY};
        var sh={x:0.02*g.H,y:barY-armLen*(0.98-0.52*t)};
        var hip={x:sh.x-0.03*g.H,y:sh.y-g.torso};
        var knee={x:hip.x+0.07*g.H,y:hip.y-g.femur*0.86};
        var ank={x:knee.x-0.14*g.H,y:knee.y-g.tibia*0.62};
        sk={ankle:ank,knee:knee,hip:hip,shoulder:sh,
            elbow:{x:sh.x-0.05*g.H,y:(sh.y+barY)/2},hand:hand,
            head:{x:sh.x+0.01*g.H,y:sh.y+g.headH*0.5},
            heel:{x:ank.x-0.04*g.H,y:ank.y-0.03*g.H},toe:{x:ank.x+0.09*g.H,y:ank.y-0.05*g.H}};
        return {sk:sk,contacts:[{pt:hand,share:1,hand:true}],loadKg:0,loadPt:hand,barPt:hand,
          meta:{ok:true,kind:kind,barY:barY}};
      }
      if(kind==="inverted"){
        var fb=footBase(g,0,-0.05*g.H);
        var hipI={x:0,y:0.42*g.H};
        var shI={x:hipI.x+0.30*g.H,y:0.46*g.H};
        hand={x:shI.x+0.12*g.H,y:0.50*g.H-0.12*g.H*t};
        sk={ankle:{x:hipI.x-0.34*g.H,y:0.10*g.H},knee:{x:hipI.x-0.18*g.H,y:0.24*g.H},hip:hipI,
            shoulder:shI,elbow:{x:shI.x+0.06*g.H,y:0.40*g.H},hand:hand,
            head:{x:shI.x-0.02*g.H,y:0.48*g.H},heel:{x:hipI.x-0.40*g.H,y:0},toe:{x:hipI.x-0.30*g.H,y:0}};
        contacts=[{pt:{x:hipI.x-0.40*g.H,y:0},share:0.35},{pt:{x:hipI.x-0.30*g.H,y:0},share:0.15},
                  {pt:hand,share:0.5,hand:true}];
        return {sk:sk,contacts:contacts,loadKg:0,loadPt:hand,barPt:hand,meta:meta};
      }
      if(kind==="pulldown"){
        var sb=seatBase(g);
        var shP={x:sb.hip.x+0.03*g.H,y:sb.hip.y+g.torso};
        var barY2=shP.y+g.arm*0.99;
        hand={x:shP.x+0.04*g.H,y:barY2-0.52*g.arm*t};
        sk={ankle:sb.ankle,knee:sb.knee,hip:sb.hip,shoulder:shP,
            elbow:{x:shP.x-0.03*g.H,y:(shP.y+hand.y)/2+0.03*g.H},hand:hand,
            head:{x:shP.x+0.01*g.H,y:shP.y+g.headH*0.5},heel:sb.heel,toe:sb.toe};
        contacts=[{pt:sb.seat,share:0.55,bench:true},{pt:sb.toe,share:0.45}];
        return {sk:sk,contacts:contacts,loadKg:o.bar||0,loadPt:hand,barPt:hand,meta:meta};
      }
      if(kind==="straight_arm"){
        var fb3=footBase(g,0,-0.05*g.H);
        var hipS={x:0,y:0.52*g.H};
        var shS={x:0.05*g.H,y:0.80*g.H};
        hand={x:shS.x+0.34*g.H,y:shS.y-0.10*g.H-0.30*g.H*t};
        sk={ankle:fb3.ankle,knee:{x:fb3.ankle.x+0.04*g.H,y:0.28*g.H},hip:hipS,shoulder:shS,
            elbow:{x:(shS.x+hand.x)/2,y:(shS.y+hand.y)/2},hand:hand,
            head:{x:shS.x,y:shS.y+g.headH*0.5},heel:fb3.heel,toe:fb3.toe};
        return {sk:sk,contacts:[{pt:fb3.heel},{pt:fb3.toe}],loadKg:o.bar||0,loadPt:hand,barPt:hand,meta:meta};
      }
      if(kind==="row_supported"){
        var fb4=footBase(g,0,-0.20*g.H);
        var inc=30*D;
        var hipR={x:-0.10*g.H,y:0.30*g.H};
        var shR={x:hipR.x+g.torso*Math.cos(inc),y:hipR.y+g.torso*Math.sin(inc)*0.55};
        hand={x:shR.x+0.02*g.H,y:shR.y-g.arm*(0.62-0.34*t)};
        sk={ankle:fb4.ankle,knee:{x:fb4.ankle.x+0.03*g.H,y:0.26*g.H},hip:hipR,shoulder:shR,
            elbow:{x:shR.x-0.05*g.H,y:shR.y-0.10*g.H},hand:hand,
            head:{x:shR.x+0.06*g.H,y:shR.y+0.04*g.H},heel:fb4.heel,toe:fb4.toe};
        contacts=[{pt:{x:hipR.x,y:hipR.y},share:0.5,bench:true},{pt:fb4.toe,share:0.5}];
        return {sk:sk,contacts:contacts,loadKg:o.bar||0,loadPt:hand,barPt:hand,meta:meta};
      }
      /* bent-over row: torso hinged, load at the hands, bar to the belly */
      if(kind==="row_seated"){
        /* seated on the bench, shins braced, handle pulled to the belly */
        var sb2=seatBase(g);
        var shR={x:sb2.hip.x+0.02*g.H,y:sb2.hip.y+g.torso};
        hand={x:shR.x+g.foreArm*0.62+0.11*g.H*t,y:shR.y-0.17*g.H-0.06*g.H*t};
        sk={ankle:sb2.ankle,knee:sb2.knee,hip:sb2.hip,shoulder:shR,
            elbow:{x:shR.x-0.02*g.H,y:shR.y-0.15*g.H},hand:hand,
            head:{x:shR.x+0.01*g.H,y:shR.y+g.headH*0.5},heel:sb2.heel,toe:sb2.toe};
        contacts=[{pt:sb2.seat,share:0.5,bench:true},{pt:sb2.toe,share:0.5}];
        return {sk:sk,contacts:contacts,loadKg:o.bar||0,loadPt:hand,barPt:hand,meta:meta};
      }
      var fb5=footBase(g,0,0);
      var lean=52*D;
      var K5={x:fb5.ankle.x+0.09*g.tibia,y:fb5.ankle.y+g.tibia*0.99};
      var hip5={x:K5.x-g.femur*Math.sin(0.5),y:K5.y+g.femur*Math.cos(0.5)};
      var sh5={x:hip5.x+g.torso*Math.sin(lean),y:hip5.y+g.torso*Math.cos(lean)};
      hand={x:sh5.x+0.05*g.H+0.09*g.H*t,y:sh5.y-g.arm*(0.72-0.42*t)};
      sk={ankle:fb5.ankle,knee:K5,hip:hip5,shoulder:sh5,
          elbow:{x:sh5.x-0.04*g.H,y:sh5.y-0.16*g.H},hand:hand,
          head:{x:sh5.x+g.headH*0.5*Math.sin(lean),y:sh5.y+g.headH*0.5*Math.cos(lean)},
          heel:fb5.heel,toe:fb5.toe};
      contacts=[{pt:fb5.heel},{pt:fb5.toe}];
      return {sk:sk,contacts:contacts,loadKg:o.bar||0,loadPt:hand,barPt:hand,meta:meta};
    }
  };
}

/* ---------------- isolation family ---------------- */
function mkIso(cfg){
  cfg=cfg||{};
  return {
    id:"isolation", family:"isolation", plane:"side", label:cfg.label,
    angles:function(p){ return (cfg.angles||function(q){ return [
      ["زاوية المفصل",n0(q.jointAngle)+"°"],["ذراع العزم",n0(q.armArm)+" سم"],
      ["عزم المفصل",n0(q.isoM)+" N·m"],["ميل الجذع",n0(q.lean)+"°"]]; })(p); },
    joints:function(){ return (cfg.joints||[
      [cfg.jointName||"كوع",{d:cfg.jointD||["arms"],c:"none",load:(cfg.jointName||"")==="ركبة"}]]); },
    param:{key:"joint", label:"زاوية المفصل", min:0, max:160, def:cfg.def||90},
    uses:["bar"],
    defBar:cfg.defBar==null?15:cfg.defBar,
    solve:function(g,o){
      var a=clamp(o.joint,0,160)*D, kind=cfg.kind||"curl";
      var sk,hand,contacts,meta={ok:true,kind:kind};
      if(kind==="knee_ext"){
        /* seated on the machine: thigh level, shin from hanging down to straight out */
        var sb3=seatBase(g);
        var flex=clamp(o.joint,0,150)*D;
        var ankle={x:sb3.knee.x+g.tibia*Math.sin(flex), y:sb3.knee.y-g.tibia*Math.cos(flex)};
        var shE3={x:sb3.hip.x-0.02*g.H,y:sb3.hip.y+g.torso*0.94};
        hand={x:sb3.hip.x+0.10*g.H,y:sb3.hip.y+0.02*g.H};
        sk={ankle:ankle,knee:sb3.knee,hip:sb3.hip,shoulder:shE3,
            elbow:{x:sb3.hip.x,y:sb3.hip.y+0.06*g.H},hand:hand,
            head:{x:shE3.x+0.01*g.H,y:shE3.y+g.headH*0.5},
            heel:{x:ankle.x-0.03*g.H,y:ankle.y-0.02*g.H},toe:{x:ankle.x+0.10*g.H,y:ankle.y-0.04*g.H}};
        contacts=[{pt:sb3.seat,share:0.7,bench:true},{pt:{x:sb3.toe.x,y:0},share:0.3}];
        return {sk:sk,contacts:contacts,loadKg:o.bar||0,loadPt:ankle,barPt:ankle,meta:meta};
      }
      if(kind==="knee_curl_seated"){
        var sb5=seatBase(g);
        var flexS=clamp(o.joint,0,150)*D;
        var ankS={x:sb5.knee.x-g.tibia*Math.sin(flexS)*0.92, y:sb5.knee.y-g.tibia*Math.cos(flexS)};
        var shS5={x:sb5.hip.x-0.02*g.H,y:sb5.hip.y+g.torso*0.94};
        hand={x:sb5.hip.x+0.12*g.H,y:sb5.hip.y+0.02*g.H};
        sk={ankle:ankS,knee:sb5.knee,hip:sb5.hip,shoulder:shS5,
            elbow:{x:sb5.hip.x+0.04*g.H,y:sb5.hip.y+0.10*g.H},hand:hand,
            head:{x:shS5.x+0.01*g.H,y:shS5.y+g.headH*0.5},
            heel:{x:ankS.x-0.03*g.H,y:ankS.y-0.02*g.H},toe:{x:ankS.x+0.03*g.H,y:ankS.y-0.05*g.H}};
        contacts=[{pt:sb5.seat,share:0.7,bench:true},{pt:{x:sb5.toe.x,y:0},share:0.3}];
        return {sk:sk,contacts:contacts,loadKg:o.bar||0,loadPt:ankS,barPt:ankS,meta:meta};
      }
      if(kind==="knee_curl"){
        /* lying prone on the machine: hips and chest on the bench, the shin curls up behind */
        var bY=0.30*g.H;
        var hip={x:0,y:bY};
        var shC={x:hip.x+g.torso*0.96,y:bY+0.01*g.H};
        var knee={x:hip.x-g.femur*0.92,y:bY-0.01*g.H};
        var fl=clamp(o.joint,0,150)*D;
        var ankC={x:knee.x-g.tibia*Math.cos(fl), y:knee.y+g.tibia*Math.sin(fl)};
        hand={x:shC.x-0.16*g.H,y:bY-0.02*g.H};
        sk={ankle:ankC,knee:knee,hip:hip,shoulder:shC,
            elbow:{x:shC.x-0.04*g.H,y:bY-0.02*g.H},hand:hand,
            head:{x:shC.x+0.09*g.H,y:bY+0.02*g.H},
            heel:{x:ankC.x-0.03*g.H,y:ankC.y},toe:{x:ankC.x+0.04*g.H,y:ankC.y-0.04*g.H}};
        contacts=[{pt:{x:hip.x-0.02*g.H,y:bY},share:0.55,bench:true},
                  {pt:{x:shC.x-0.10*g.H,y:bY},share:0.45,bench:true}];
        return {sk:sk,contacts:contacts,loadKg:o.bar||0,loadPt:ankC,barPt:ankC,meta:meta};
      }
      if(kind==="fly"){
        var hipF={x:0,y:0.32*g.H};
        var shF={x:0.30*g.H,y:0.34*g.H};
        hand={x:shF.x-0.02*g.H,y:shF.y+g.arm*(0.30+0.55*Math.sin(a))};
        sk={ankle:{x:-0.35*g.H,y:g.ankleH},knee:{x:-0.20*g.H,y:0.30*g.H},hip:hipF,shoulder:shF,
            elbow:{x:shF.x-0.02*g.H,y:shF.y+0.12*g.H},hand:hand,
            head:{x:shF.x+0.08*g.H,y:0.34*g.H},heel:{x:-0.40*g.H,y:0},toe:{x:-0.30*g.H,y:0}};
        return {sk:sk,contacts:[{pt:{x:-0.20*g.H,y:0.30*g.H},share:0.7,bench:true},
                                {pt:{x:-0.30*g.H,y:0},share:0.3}],loadKg:o.bar||0,loadPt:hand,barPt:hand,meta:meta};
      }
      /* elbow work: standing curl, preacher, pushdown, skull, overhead extension */
      var standing=(kind==="curl"||kind==="pushdown");
      var hipE={x:0,y:standing?0.52*g.H:0.34*g.H};
      var shE={x:0.02*g.H,y:standing?0.80*g.H:(kind==="skull"?0.38*g.H:0.62*g.H)};
      var el={x:shE.x+0.02*g.H,y:shE.y-g.upperArm};
      if(kind==="pushdown") el={x:shE.x,y:shE.y-g.upperArm*0.9};
      if(kind==="skull") el={x:shE.x+0.02*g.H,y:shE.y-0.02*g.H};
      if(kind==="overhead") el={x:shE.x,y:shE.y+g.upperArm*0.8};
      var dir=(kind==="pushdown"||kind==="skull")?-1:1;
      hand={x:el.x+g.foreArm*Math.sin(dir*a), y:el.y+g.foreArm*Math.cos(dir*a)};
      var legA={x:standing?0:-0.40*g.H,y:standing?g.ankleH:0.10*g.H};
      sk={ankle:{x:legA.x,y:g.ankleH},knee:{x:legA.x,y:standing?0.28*g.H:0.22*g.H},hip:hipE,
          shoulder:shE,elbow:el,hand:hand,
          head:{x:shE.x,y:shE.y+0.10*g.H},
          heel:{x:legA.x-0.06*g.H,y:0},toe:{x:legA.x+0.02*g.H,y:0}};
      contacts=standing?[{pt:sk.heel},{pt:sk.toe}]:[{pt:{x:hipE.x,y:hipE.y},share:0.7,bench:true},
                                                     {pt:sk.toe,share:0.3}];
      return {sk:sk,contacts:contacts,loadKg:o.bar||0,loadPt:hand,barPt:hand,meta:meta};
    }
  };
}

/* ---------------- lunge family ---------------- */
function mkLunge(cfg){
  cfg=cfg||{};
  return {
    id:"lunge", family:"lunge", plane:"side", label:cfg.label,
    angles:function(p){ return (cfg.angles||function(q){ return [
      ["ركبة أمامية",n0(q.kneeFlex)+"°"],["ورك أمامي",n0(q.hipFlex)+"°"],
      ["ميل الجذع",n0(q.lean)+"°"],["كاحل أمامي",n0(q.dorsi)+"°"],
      ["الساق الأمامية",n0(q.shin)+"°"],["ورك خلفي",n0(q.hipHeight)+" سم"]]; })(p); },
    joints:function(){ return (cfg.joints||[
      ["ركبة أمامية",{d:["foot","shank"],c:"front"}],
      ["ورك أمامي",{d:["foot","shank","thigh"],c:"front"}]]); },
    param:{key:"depth", label:"النزول", min:0, max:100, def:cfg.def||60},
    uses:["bar","ankleLimit","stance"],
    defBar:cfg.defBar==null?20:cfg.defBar,
    solve:function(g,o){
      var fb=footBase(g,0,0);
      var target=balancePoint(g,fb);
      var d=clamp(o.depth/100,0,1);
      var yh=g.standHip-(g.standHip-SEG.kneeH*g.H*1.02)*d;
      var sAnkle=(o.ankleLimit||40)*D;
      var sKin=Math.acos(clamp((yh-fb.ankle.y-g.femur)/g.tibia,-1,1));
      var sMax=Math.min(sAnkle,sKin)*0.72;
      var b=leanTo(g,fb,yh,sMax*0.8,target,"com",o.bar||0,0);
      var bk,btoe,contacts;
      if(cfg.back==="elevated"){
        var boxY=0.16*g.H;
        bk={x:b.sk.hip.x-g.femur*0.85,y:boxY+0.05*g.H};
        btoe={x:bk.x-g.tibia*0.55,y:boxY};
        contacts=[{pt:fb.heel},{pt:fb.toe},{pt:btoe,share:0.22}];
      }else if(cfg.back==="box"){
        var bY=0.22*g.H;
        bk={x:b.sk.hip.x-0.10*g.H,y:bY};
        btoe={x:bk.x-0.02*g.H,y:bY};
        contacts=[{pt:fb.heel},{pt:fb.toe},{pt:btoe,share:0.15}];
      }else{
        bk={x:b.sk.hip.x-g.femur*0.82,y:Math.max(0.04*g.H,b.sk.hip.y-g.femur*0.55)};
        btoe={x:bk.x-g.tibia*0.80,y:0};
        contacts=[{pt:fb.heel},{pt:fb.toe},{pt:btoe,share:0.28}];
      }
      b.sk.backKnee=bk; b.sk.backToe=btoe;
      return {sk:b.sk,contacts:contacts,loadKg:o.bar||0,loadPt:b.sk.shoulder,barPt:b.sk.shoulder,
        meta:{ok:b.ok,target:target,foot:fb,s:sMax/D,tf:b.tf/D,lean:b.t/D,depth:d}};
    }
  };
}

/* ---------------- calf family ---------------- */
function mkCalf(cfg){
  cfg=cfg||{};
  return {
    id:"calf", family:"calf", plane:"side", label:cfg.label,
    angles:function(p){ return (cfg.angles||function(q){ return [
      ["كاحل",n0(q.dorsi)+"°"],["رفع الكعب",n0((q.meta&&q.meta.heelRaise)||0)+"°"],
      ["ذراع العزم",n0(Math.abs(q.sk.toe.x-q.sk.ankle.x))+" سم"],["الجذع",n0(q.lean)+"°"]]; })(p); },
    joints:function(){ return (cfg.joints||[["كاحل",{d:["foot"],c:"foot"}]]); },
    param:{key:"depth", label:"الرفع", min:0, max:100, def:0},
    uses:["bar"],
    defBar:cfg.defBar==null?40:cfg.defBar,
    solve:function(g,o){
      var a=clamp(o.depth/100,0,1)*38*D;
      var ball={x:0.75*g.footLen,y:0};
      var ankle={x:0.25*g.footLen,y:g.ankleH+0.5*g.footLen*Math.sin(a)};
      var heel={x:0,y:g.footLen*Math.sin(a)};
      var knee={x:ankle.x,y:ankle.y+g.tibia};
      var hip={x:ball.x,y:ankle.y+g.standHip-g.ankleH};
      if(cfg.knee==="bent"){
        /* seated: the pad sits on the knees, the heel lifts under the ball of the foot */
        var sb4=seatBase(g,0.30);
        var ballS={x:sb4.knee.x+0.075*g.H,y:0};
        var ankS={x:ballS.x-0.055*g.H,y:g.ankleH+0.5*g.footLen*Math.sin(a)};
        var heelS={x:ankS.x-0.09*g.H,y:g.footLen*Math.sin(a)};
        var kneeS={x:ankS.x,y:sb4.knee.y};
        var shS={x:sb4.hip.x-0.02*g.H,y:sb4.hip.y+g.torso*0.94};
        var handS={x:shS.x+g.foreArm*0.5,y:shS.y-0.16*g.H};
        var skS={ankle:ankS,knee:kneeS,hip:sb4.hip,shoulder:shS,
                 elbow:{x:shS.x,y:shS.y-0.14*g.H},hand:handS,
                 head:{x:shS.x+0.01*g.H,y:shS.y+g.headH*0.5},heel:heelS,toe:ballS};
        return {sk:skS,contacts:[{pt:sb4.seat,share:0.45,bench:true},{pt:ballS,share:0.55}],
          loadKg:o.bar||0,loadPt:kneeS,barPt:kneeS,meta:{ok:true,heelRaise:a/D}};
      }
      var sh={x:hip.x,y:hip.y+g.torso};
      var hand={x:sh.x,y:sh.y-0.35*g.arm};
      var sk={ankle:ankle,knee:knee,hip:hip,shoulder:sh,elbow:mid(sh,hand),hand:hand,
              head:{x:sh.x,y:sh.y+g.headH*0.55},heel:heel,toe:ball};
      return {sk:sk,contacts:[{pt:ball}],loadKg:o.bar||0,loadPt:sh,barPt:sh,
        meta:{ok:true,heelRaise:a/D}};
    }
  };
}

/* ======================================================================
   6g. THE POSES, and the muscles each one trains.
   muscles.p = primary movers (lit bright), muscles.s = assisting (lit dim).
   Muscle names are English, like the exercise names.
   ====================================================================== */
var POSE_LIST={
  back_squat:{mk:function(){return mkSquat({label:"BACK SQUAT",bar:"back",defBar:60});},
    muscles:{p:["quads","glutes"],s:["hams","erectors","abs","adductors"]}},
  front_squat:{mk:function(){return mkSquat({label:"FRONT SQUAT",bar:"front",kneeLead:1.15,defBar:50});},
    muscles:{p:["quads"],s:["glutes","erectors","abs"]}},
  goblet_squat:{mk:function(){return mkSquat({label:"GOBLET SQUAT",bar:"chest",kneeLead:1.1,defBar:24});},
    muscles:{p:["quads","glutes"],s:["abs","erectors"]}},
  hack_squat:{mk:function(){return mkSquat({label:"HACK SQUAT",bar:"back",kneeLead:1.2,defBar:80});},
    muscles:{p:["quads"],s:["glutes"]}},
  pistol:{mk:function(){return mkSquat({label:"PISTOL SQUAT",bar:"chest",kneeLead:1.1,defBar:0});},
    muscles:{p:["quads","glutes"],s:["hams","abs","abductors"]}},

  deadlift:{mk:function(){return mkHinge({label:"DEADLIFT",kneeFlex:62,defBar:100});},
    muscles:{p:["glutes","hams","erectors"],s:["quads","lats","forearms","traps"]}},
  sumo_deadlift:{mk:function(){return mkHinge({label:"SUMO DEADLIFT",kneeFlex:72,defBar:100});},
    muscles:{p:["glutes","adductors","quads"],s:["erectors","hams"]}},
  rdl:{mk:function(){return mkHinge({label:"ROMANIAN DEADLIFT",kneeFlex:16,defBar:80});},
    muscles:{p:["hams","glutes"],s:["erectors","lats","forearms"]}},
  trapbar:{mk:function(){return mkHinge({label:"TRAP BAR DEADLIFT",kneeFlex:58,handsAtHip:true,defBar:110});},
    muscles:{p:["quads","glutes"],s:["erectors","traps","forearms"]}},
  pullthrough:{mk:function(){return mkHinge({label:"CABLE PULL-THROUGH",kneeFlex:40,handsAtHip:true,defBar:40});},
    muscles:{p:["glutes","hams"],s:["erectors"]}},
  hyper45:{mk:function(){return mkHinge({label:"45-DEGREE HIP EXTENSION",kneeFlex:12,pad:true,defBar:0});},
    muscles:{p:["erectors","glutes"],s:["hams"]}},

  hip_thrust:{mk:function(){return PATTERNS.bridge;},
    muscles:{p:["glutes"],s:["hams","quads"]}},

  split_squat:{mk:function(){return mkLunge({label:"SPLIT SQUAT",defBar:20});},
    muscles:{p:["quads","glutes"],s:["hams","abs"]}},
  bulgarian:{mk:function(){return mkLunge({label:"BULGARIAN SPLIT SQUAT",back:"elevated",defBar:16});},
    muscles:{p:["quads","glutes"],s:["hams","abs"]}},
  step_up:{mk:function(){return mkLunge({label:"STEP-UP",back:"box",defBar:16});},
    muscles:{p:["quads","glutes"],s:["hams","calves"]}},

  bench_press:{mk:function(){return mkPush({label:"BENCH PRESS",kind:"bench",defBar:70});},
    muscles:{p:["chest","triceps"],s:["delts"]}},
  incline_press:{mk:function(){return mkPush({label:"INCLINE PRESS",kind:"bench",angle:30,defBar:60});},
    muscles:{p:["chest","delts"],s:["triceps"]}},
  overhead_press:{mk:function(){return mkPush({label:"OVERHEAD PRESS",kind:"overhead",defBar:45});},
    muscles:{p:["delts","triceps"],s:["traps","abs"]}},
  overhead_seated:{mk:function(){return mkPush({label:"SEATED SHOULDER PRESS",kind:"seated",defBar:30});},
    muscles:{p:["delts","triceps"],s:["traps"]}},
  pushup:{mk:function(){return mkPush({label:"PUSH-UP",kind:"pushup",defBar:0});},
    muscles:{p:["chest","triceps"],s:["delts","abs"]}},
  dip:{mk:function(){return mkPush({label:"DIP",kind:"dip",defBar:0});},
    muscles:{p:["chest","triceps"],s:["delts"]}},
  landmine:{mk:function(){return mkPush({label:"LANDMINE PRESS",kind:"landmine",defBar:25});},
    muscles:{p:["delts","chest"],s:["triceps","abs"]}},

  row_bent:{mk:function(){return mkPull({label:"BENT-OVER ROW",kind:"row_bent",defBar:60});},
    muscles:{p:["lats","rhomboids"],s:["biceps","rear delts","erectors"]}},
  row_seated:{mk:function(){return mkPull({label:"SEATED ROW",kind:"row_seated",defBar:50});},
    muscles:{p:["lats","rhomboids"],s:["biceps","rear delts"]}},
  row_supported:{mk:function(){return mkPull({label:"CHEST-SUPPORTED ROW",kind:"row_supported",defBar:40});},
    muscles:{p:["lats","rhomboids"],s:["biceps"]}},
  pulldown:{mk:function(){return mkPull({label:"LAT PULLDOWN",kind:"pulldown",defBar:50});},
    muscles:{p:["lats"],s:["biceps","rear delts"]}},
  pullup:{mk:function(){return mkPull({label:"PULL-UP",kind:"pullup",defBar:0});},
    muscles:{p:["lats"],s:["biceps","forearms","abs"]}},
  inverted_row:{mk:function(){return mkPull({label:"INVERTED ROW",kind:"inverted",defBar:0});},
    muscles:{p:["lats","rhomboids"],s:["biceps","abs"]}},
  straight_arm:{mk:function(){return mkPull({label:"STRAIGHT-ARM PULLDOWN",kind:"straight_arm",defBar:25});},
    muscles:{p:["lats"],s:["triceps"]}},

  curl:{mk:function(){return mkIso({label:"CURL",kind:"curl",defBar:12});},
    muscles:{p:["biceps"],s:["forearms"]}},
  preacher:{mk:function(){return mkIso({label:"PREACHER CURL",kind:"preacher",defBar:12});},
    muscles:{p:["biceps"],s:["forearms"]}},
  pushdown:{mk:function(){return mkIso({label:"TRICEPS PUSHDOWN",kind:"pushdown",defBar:25});},
    muscles:{p:["triceps"],s:["forearms"]}},
  skull:{mk:function(){return mkIso({label:"SKULL CRUSHER",kind:"skull",defBar:20});},
    muscles:{p:["triceps"],s:["forearms"]}},
  overhead_ext:{mk:function(){return mkIso({label:"OVERHEAD TRICEPS EXTENSION",kind:"overhead",defBar:18});},
    muscles:{p:["triceps"],s:["forearms"]}},
  leg_ext:{mk:function(){return mkIso({label:"LEG EXTENSION",kind:"knee_ext",defBar:40});},
    muscles:{p:["quads"],s:[]}},
  leg_curl:{mk:function(){return mkIso({label:"LEG CURL",kind:"knee_curl",defBar:35});},
    muscles:{p:["hams"],s:["calves"]}},
  leg_curl_seated:{mk:function(){return mkIso({label:"SEATED LEG CURL",kind:"knee_curl_seated",defBar:35});},
    muscles:{p:["hams"],s:["calves"]}},
  fly:{mk:function(){return mkIso({label:"FLY",kind:"fly",defBar:12});},
    muscles:{p:["chest"],s:["delts"]}},

  calf_standing:{mk:function(){return mkCalf({label:"STANDING CALF RAISE",knee:"straight",defBar:60});},
    muscles:{p:["calves"],s:[]}},
  calf_seated:{mk:function(){return mkCalf({label:"SEATED CALF RAISE",knee:"bent",defBar:40});},
    muscles:{p:["calves"],s:[]}},

  lateral_raise:{mk:function(){return PATTERNS.raise;},
    muscles:{p:["delts"],s:["traps"]}},
  shrug:{mk:function(){return PATTERNS.raise;},
    muscles:{p:["traps"],s:["rear delts"]}},
  hip_abduction:{mk:function(){return PATTERNS.abduct;},
    muscles:{p:["abductors"],s:["glutes"]}},
  side_plank:{mk:function(){return PATTERNS.sideplank;},
    muscles:{p:["obliques","abductors"],s:["abs","delts"]}},
  lateral_lunge:{mk:function(){return PATTERNS.laterallunge;},
    muscles:{p:["quads","glutes","adductors"],s:["hams"]}},
  single_leg:{mk:function(){return PATTERNS.stance;},
    muscles:{p:["abductors","glutes"],s:["quads"]}},
  leg_press:{mk:function(){return PATTERNS.sled;},
    muscles:{p:["quads","glutes"],s:["hams","calves"]}}
};

/* which pose each exercise in the library gets */
var EX_POSE={
  back_squat:["BACK SQUAT","BACK SQUAT – BBB"],
  front_squat:["FRONT SQUAT"],
  goblet_squat:["GOBLET SQUAT","DB GOBLET SQUAT"],
  hack_squat:["HACK SQUAT MACHINE","HACK SQUAT MACHINE (QUADS)"],
  pistol:["PISTOL SQUAT (TO CHAIR)"],
  deadlift:["CONVENTIONAL DEADLIFT","CONVENTIONAL DEADLIFT – BBB"],
  sumo_deadlift:["DB SUMO DEADLIFT"],
  rdl:["ROMANIAN DEADLIFT","DB ROMANIAN DEADLIFT","STIFF-LEG DEADLIFT","SINGLE-LEG ROMANIAN DEADLIFT (BODYWEIGHT)"],
  trapbar:["TRAP BAR DEADLIFT"],
  pullthrough:["CABLE PULL-THROUGH"],
  hyper45:["45-DEGREE HIP EXTENSION","45-DEGREE HIP EXTENSION (HAMS)"],
  hip_thrust:["HIP THRUST","DB HIP THRUST (BACK ON SOFA)","SINGLE-LEG HIP THRUST","SINGLE-LEG GLUTE BRIDGE"],
  split_squat:["BODYWEIGHT SPLIT SQUAT","DB SPLIT SQUAT","CONTRALATERAL LOADED SPLIT SQUAT","DB REVERSE LUNGE","WALKING LUNGE"],
  bulgarian:["BULGARIAN SPLIT SQUAT","BULGARIAN SPLIT SQUAT (CHAIR)","DB BULGARIAN SPLIT SQUAT"],
  step_up:["DB STEP-UP"],
  bench_press:["FLAT BB BENCH PRESS","FLAT BB BENCH PRESS – BBB","DB BENCH PRESS","FLAT DB PRESS","DB FLOOR PRESS","CLOSE-GRIP BENCH PRESS","MACHINE CHEST PRESS","CHEST PRESS MACHINE"],
  incline_press:["INCLINE BB BENCH PRESS","INCLINE DB PRESS","INCLINE PRESS MACHINE","30-DEGREE INCLINE SMITH MACHINE"],
  overhead_press:["STANDING OVERHEAD PRESS","STANDING OVERHEAD PRESS – BBB","PUSH PRESS","DB SHOULDER PRESS"],
  overhead_seated:["SEATED DB SHOULDER PRESS","MACHINE SHOULDER PRESS","NG SHOULDER PRESS MACHINE","DB ARNOLD SHOULDER PRESS"],
  pushup:["PUSH-UP","PUSH-UP (DEFICIT ON DBS)","PUSH-UP (PROGRESSION)","CLOSE-GRIP (DIAMOND) PUSH-UP","DECLINE PUSH-UP","FEET-ELEVATED PUSH-UP","PIKE PUSH-UP"],
  dip:["DIPS (CHEST)","WEIGHTED DIP","CHAIR DIP"],
  landmine:["LANDMINE PRESS"],
  row_bent:["BENT-OVER BB ROW","DB ROW","ONE-ARM DB ROW","SA DB ROW","PRONE DB REAR DELT ROW"],
  row_seated:["SEATED CABLE ROW","REAR DELT ROW MACHINE","UPPER BACK ROW MACHINE","SA ISO LAT ROW MACHINE"],
  row_supported:["CHEST-SUPPORTED ROW","DB CHEST-SUPPORTED ROW (ON CHAIR)"],
  pulldown:["LAT PULLDOWN","NEUTRAL-GRIP PULLDOWN","UPPER BACK PULLDOWN","SA REVERSE LAT PULLDOWN MACHINE"],
  pullup:["PULL-UP (OR ASSISTED)","CHIN-UP (OR ASSISTED)","WEIGHTED PULL-UP","DOOR TOWEL ROW","CHIN-UP (IF BAR) OR TOWEL ROW"],
  inverted_row:["INVERTED ROW (TABLE / BAR)","TRX / INVERTED ROW"],
  straight_arm:["STRAIGHT-ARM PULLDOWN"],
  curl:["CABLE CURL","DB CURL","EZ BAR CURL","HAMMER CURL","DB HAMMER CURL","FACE-IN CABLE CURL","FACE-AWAY CABLE CURL","TOWEL CURL (SELF-RESISTANCE)"],
  preacher:["PREACHER CURL","INCLINE DB CURL"],
  pushdown:["CABLE TRICEPS PUSHDOWN","SA CABLE TRICEPS EXTENSION","SA CROSS-BODY TRICEPS EXTENSION"],
  skull:["SKULL CRUSHER","DB SKULL CRUSHER","DB SKULL CRUSHER (FLOOR)"],
  overhead_ext:["DB OVERHEAD TRICEPS EXTENSION","OVERHEAD CABLE TRICEPS EXTENSION"],
  leg_ext:["LEG EXTENSION MACHINE","LEG EXTENSION MACHINE (QUADS)"],
  leg_curl:["LEG CURL MACHINE","LYING LEG CURL"],
  leg_curl_seated:["SEATED LEG CURL"],
  fly:["CABLE FLY","COSTAL CABLE FLY","PEC DECK FLY MACHINE"],
  calf_standing:["STANDING CALF RAISE","DB CALF RAISE","SINGLE-LEG CALF RAISE (STEP)","HORIZONTAL CALF RAISE"],
  calf_seated:["SEATED CALF RAISE MACHINE"],
  lateral_raise:["CABLE LATERAL RAISE","CS DB LATERAL RAISE","DB LATERAL RAISE","DUAL CABLE LATERAL RAISE H-WRIST","SA CABLE LATERAL RAISE H-KNEE"],
  shrug:["DB SHRUG","DUAL CABLE SHRUGS"],
  hip_abduction:["HIP ABDUCTION MACHINE"],
  side_plank:["SIDE PLANK"],
  lateral_lunge:["LATERAL LUNGE","SKATER LUNGE"],
  single_leg:[],
  leg_press:["LEG PRESS","LEG PRESS (HIGH FEET)"]
};
/* name -> pose, built once */
var NAME2POSE={};
Object.keys(EX_POSE).forEach(function(pose){
  EX_POSE[pose].forEach(function(n){ NAME2POSE[n]=pose; });
});
/* everything the tool refuses, with the reason it gives */
var REFUSED={
  "PLANK":"مفيش حمل خارجي على مفصل واحد: الحمل هو وزن الجسم موزّع، وعزم العمود الفقري محتاج نموذج فقرات.",
  "SIDE PLANK2":"", "DEAD BUG":"الوضع ثابت على الأرض ومفيش حمل خارجي على مفصل — مش نافع كنموذج عزوم.",
  "BIRD DOG":"الوضع ثابت على الأرض ومفيش حمل خارجي على مفصل.",
  "HOLLOW BODY HOLD":"ثبات بوزن الجسم، مفيش حمل خارجي على مفصل.",
  "SUPERMAN HOLD":"ثبات بوزن الجسم، مفيش حمل خارجي على مفصل.",
  "HANGING KNEE RAISE":"سحب بطن على عقلة: الحمل على الوسط مش عزوم مفاصل.",
  "HANGING LEG RAISE":"سحب بطن على عقلة: الحمل على الوسط مش عزوم مفاصل.",
  "CABLE ROPE CRUNCH":"ثني جذع بمقاومة: عزم على العمود الفقري محتاج نموذج فقرات.",
  "MCGILL CURL-UP":"ثبات/ثني جذع بوزن الجسم.",
  "MOUNTAIN CLIMBER":"حركة ديناميكية سريعة، مفيش لحظة ثابتة.",
  "NORDIC CURL (ASSISTED)":"فرد ركبة لا مركزي بحمل وزن الجسم على وتر الركبة — محتاج نموذج لا مركزي.",
  "KETTLEBELL SWING":"انفجاري: مسار الكيتل بيل والسرعة هما الحكاية.",
  "JUMP SQUAT":"انفجاري: مفيش لحظة ثابتة تحسب.",
  "BOX JUMP":"انفجاري: قفز وامتصاص، مش وضع ثابت.",
  "BURPEE FINISHER":"حركة مركبة سريعة، مش وضع ثابت.",
  "MED BALL CHEST PASS":"رمي انفجاري.",
  "BIKE SPRINT":"كارديو ديناميكي.",
  "BIKE INTERVALS":"كارديو ديناميكي.",
  "INCLINE TREADMILL WALK":"مشي ديناميكي بسند واحد متبدّل.",
  "PALLOF PRESS":"مقاومة دوران في المستوى المستعرض — العزم حول محور رأسي.",
  "FACE PULL":"سحب مع دوران خارجي للكتف، مستوى مستعرض.",
  "DB REAR DELT FLY (BENT-OVER)":"فتح ذراع للخلف في المستوى المستعرض.",
  "REAR DELT FLY MACHINE":"فتح ذراع للخلف في المستوى المستعرض.",
  "FARMER'S WALK":"الحمل في الإيد على الجانبين: القبضة والاتزان الجانبي، مش عزم مفصل.",
  "CABLE GLUTE KICKBACK":"فرد ورك مفتوح السلسلة بكابل — الحمل على الورك بدون ذراع عزم مفيد."
};
function classify(name){
  var n=String(name||"").toUpperCase().trim();
  if(!n) return {pose:null, modelled:false, why:"مفيش اسم تمرين."};
  if(NAME2POSE[n]){
    var pose=NAME2POSE[n];
    return {pose:pose, family:POSE_LIST[pose].mk().family, modelled:true, name:n, hint:"قايمة التمارين"};
  }
  if(REFUSED[n]) return {pose:null, modelled:false, why:REFUSED[n], name:n};
  for(var i=0;i<NOT_MODELLED.length;i++){
    if(NOT_MODELLED[i].re.test(n)) return {pose:null, modelled:false, why:NOT_MODELLED[i].why, name:n};
  }
  for(var f=0;f<FRONTAL_RULES.length;f++){
    if(FRONTAL_RULES[f].re.test(n)){
      var fm=n.match(FRONTAL_RULES[f].re);
      return {pose:FRONTAL_RULES[f].p, family:"frontal", modelled:true, name:n, hint:fm?fm[0]:"", machine:MACHINE.test(n)};
    }
  }
  for(var j=0;j<PATTERN_RULES.length;j++){
    var r=PATTERN_RULES[j];
    if(r.re.test(n)){
      var mm=n.match(r.re);
      return {pose:r.p, family:r.p, modelled:true, name:n, hint:mm?mm[0]:"", machine:MACHINE.test(n)};
    }
  }
  return {pose:null, modelled:false, name:n,
    why:"مش عارف أوصّف الاسم ده لنمط حركة. الأسماء اللي فيها SQUAT أو DEADLIFT أو PRESS أو ROW أو CURL أو LUNGE بتتصنّف لوحدها."};
}
/* resolve a pose id to the engine that draws it */
function poseEngine(id){
  if(POSE_LIST[id]){
    if(!POSE_LIST[id].eng) POSE_LIST[id].eng=POSE_LIST[id].mk();
    return POSE_LIST[id].eng;
  }
  return PATTERNS[id]||PATTERNS.squat;
}
function poseMuscles(id){
  if(POSE_LIST[id]&&POSE_LIST[id].muscles) return POSE_LIST[id].muscles;
  var d={squat:{p:["quads","glutes"],s:["hams","erectors"]},
         hinge:{p:["glutes","hams"],s:["erectors"]},
         push:{p:["chest","triceps"],s:["delts"]},
         pull:{p:["lats"],s:["biceps"]},
         lunge:{p:["quads","glutes"],s:["hams"]},
         isolation:{p:["biceps"],s:["forearms"]},
         calf:{p:["calves"],s:[]},
         raise:{p:["delts"],s:["traps"]},
         abduct:{p:["abductors"],s:[]},
         sideplank:{p:["obliques"],s:["abductors"]},
         laterallunge:{p:["quads","adductors"],s:["glutes"]},
         stance:{p:["abductors","glutes"],s:["quads"]},
         bridge:{p:["glutes"],s:["hams"]},
         sled:{p:["quads"],s:["glutes"]}};
  return d[id]||{p:[],s:[]};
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
  var P="back_squat", variant={}, cls={pose:"back_squat",modelled:true,name:"BACK SQUAT"}, p=null, diag=[], ui={};
  var mus={p:[],s:[]};
  var TXTSC=1;
  var barTouched=false;
  var FAMILIES=[["back_squat","SQUAT"],["deadlift","HINGE"],["hip_thrust","HIP THRUST"],["split_squat","LUNGE"],
    ["bench_press","BENCH"],["overhead_press","OVERHEAD"],["pushup","PUSH-UP"],["row_bent","ROW"],
    ["pulldown","PULLDOWN"],["pullup","PULL-UP"],["curl","CURL"],["pushdown","TRICEPS"],
    ["calf_standing","CALF"],["lateral_raise","LATERAL RAISE"],["hip_abduction","HIP ABDUCTION"],
    ["side_plank","SIDE PLANK"],["lateral_lunge","LATERAL LUNGE"],["leg_press","LEG PRESS"]];

  host.innerHTML=shell();
  ui.svg=host.querySelector("#mlSvg");
  buildSvg();
  wire();
  render();
  /* opened from an exercise row: the app hands the name over so the tool opens on that
     movement instead of on the default squat. */
  if(opts.exercise){
    try{
      var _ex=String(opts.exercise), _c=classify(_ex), _inp=host.querySelector("#mlEx"), _out=host.querySelector("#mlExOut");
      if(_inp) _inp.value=_ex;
      if(_c&&_c.modelled){
        if(_out) _out.innerHTML='<span class="ml-ok">✓ '+esc(poseEngine(_c.pose).label||_c.pose)+'</span> <span class="ml-hint">اتعرف من «'+esc(_c.hint||"")+'»'+(_c.machine?' · ماكينة':'')+'</span>';
        switchTo(_c.pose,_c.variant||{},_c);
      }else if(_c){
        if(_out) _out.innerHTML='<span class="ml-no">مش متغطّى</span> <span class="ml-hint">'+esc(_c.why||"")+'</span>';
        cls=_c; P=null; render();
      }
    }catch(e){}
  }
  /* the app's surface pass flattens every block under #main onto the page surface with
     !important, which turns this panel cream in the light theme and leaves its ink behind.
     The tool is an instrument: it keeps its own dark surface, set inline so no stylesheet
     pass can take it away. */
  try{
    var _w=host.querySelector(".ml-wrap");
    if(_w){
      _w.style.setProperty("background","radial-gradient(120% 70% at 50% 0,#0D1626 0,#080D18 60%,#05080F 100%)","important");
      _w.style.setProperty("border","0","important");
      _w.style.setProperty("border-radius","16px","important");
      _w.style.setProperty("box-shadow","none","important");
      _w.style.setProperty("color","var(--c-ink)","important");
    }
  }catch(e){}
  if(!opts.exercise){
    try{
      var _i0=host.querySelector("#mlEx"), _p0=poseEngine(P);
      if(_i0&&_p0&&!_i0.value) _i0.value=_p0.label||"";
    }catch(e){}
  }
  if(!host.__mlFit){ host.__mlFit=1;
    var _mlFit=function(){ try{ fitStage(); }catch(e){} };
    window.addEventListener("resize",_mlFit);
    window.addEventListener("orientationchange",_mlFit);
    if(window.visualViewport) window.visualViewport.addEventListener("resize",_mlFit);
  }
  /* no saved height: ask for it before anything else, because the height is what
     sets the femur, tibia and torso lengths every number downstream depends on */
  if(!(opts.measured&&opts.measured.heightCm)){
    var nd=host.querySelector("#mlNeed");
    nd.innerHTML='<div class="ml-need"><b>الطول '+S.heightCm+' سم</b>'+
      '<span>مش مسجّل في مخطط جسمك، فبنبدأ بـ '+S.heightCm+' سم — حرّك سلايدر الطول لو طولك غير كده.</span></div>';
    nd.querySelector(".ml-need").addEventListener("click",function(){ nd.innerHTML=""; });
  }

  function shell(){
    return '<div class="ml-wrap">'+
      '<div class="ml-top">'+
        '<div class="ml-brand"><span class="ml-eyebrow">MOTION LAB · مختبر الحركة</span>'+
          /* a div, not an h1: the app's typography pass promotes the biggest h1 on the
             screen to its display size, and it was blowing this title up to three lines
             on a phone and a giant heading in the desktop column. */
          '<div class="ml-title" role="heading" aria-level="2">جسمك إيه اللي بيعمله في التمرين</div></div>'+
        '<div class="ml-pick">'+
          '<input id="mlEx" class="ml-exinp" type="search" autocomplete="off" spellcheck="false" list="mlExList" placeholder="EXERCISE NAME — BACK SQUAT">'+
          '<datalist id="mlExList">'+LIB_NAMES.map(function(n){return '<option value="'+n+'"></option>';}).join("")+'</datalist>'+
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
        '<section class="ml-pane ml-stage">'+
          '<div class="ml-phead"><span id="mlView">منظر جانبي</span><span id="mlPat" dir="ltr"></span></div>'+
          '<div class="ml-svgbox"><svg id="mlSvg" viewBox="0 0 100 100" preserveAspectRatio="xMidYMax meet"></svg></div>'+
          '<div class="ml-scrub"><button id="mlPlay" class="ml-play" type="button" aria-label="تشغيل"><svg class="pp" viewBox="0 0 24 24" aria-hidden="true"><path class="i-play" d="M8.2 5.4v13.2L19 12z"/><g class="i-pause"><rect x="7.6" y="5.6" width="3.5" height="12.8" rx="1.3"/><rect x="12.9" y="5.6" width="3.5" height="12.8" rx="1.3"/></g></svg></button>'+
            '<input id="mlParam" class="ml-range" type="range" min="0" max="100" step="1" value="60">'+
            '<output id="mlParamOut">60</output></div>'+
          '<div class="ml-legend"><span><i class="d1"></i>مركز الثقل</span><span><i class="d2"></i>ذراع العزم</span><span><i class="d3"></i>نقطة السند</span></div>'+
          '<div id="mlMusl" class="ml-musl"></div>'+
        '</section>'+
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
    var P_=poseEngine(P), box=host.querySelector("#mlInputs"), h="";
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
      inp.addEventListener("input",function(){ S[inp.dataset.k]=+inp.value; if(inp.dataset.k==="bar") barTouched=true; render(); });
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
  function switchTo(id,v,clsIn){
    P=id; variant=v||{};
    cls=clsIn||{pose:id,modelled:true,name:(poseEngine(id).label||id)};
    var eng=poseEngine(id);
    S.depth=eng.param.def;
    if(!barTouched&&eng.defBar!=null) S.bar=eng.defBar;
    LAST={pose:id,name:(clsIn&&clsIn.name)||"",variant:variant};
    render();
  }
  function buildPatterns(){
    host.querySelector("#mlPatterns").innerHTML=FAMILIES.map(function(f){
      return '<button type="button" class="ml-chip '+(f[0]===P?"on":"")+'" data-p="'+f[0]+'">'+f[1]+'</button>';
    }).join("");
    host.querySelectorAll("[data-p]").forEach(function(b){
      b.onclick=function(){
        var id=b.dataset.p; switchTo(id,{},null);
        var pe=poseEngine(id), i2=host.querySelector("#mlEx"), o2=host.querySelector("#mlExOut");
        if(i2) i2.value=(pe&&pe.label)||id;
        if(o2) o2.innerHTML="";
      };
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
        out.innerHTML='<span class="ml-ok">✓ '+esc(poseEngine(c.pose).label||c.pose)+'</span> <span class="ml-hint">اتعرف من «'+esc(c.hint||"")+'»'+(c.machine?' · ماكينة':'')+'</span>';
        switchTo(c.pose,c.variant||{},c);
      }else{
        out.innerHTML='<span class="ml-no">مش متغطّى</span> <span class="ml-hint">'+esc(c.why)+'</span>';
        cls=c; P=null; render();
      }
    });
    host.querySelector("#mlParam").addEventListener("input",function(e){
      var P_=poseEngine(P); if(!P_) return;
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
  /* the stage gets the height the screen actually has. Inside the app the tool sits under
     the app header and above a fixed tab bar, so a stage taller than that room showed the
     head and cut the feet off under the bar. It shrinks to fit the room, never past its own
     natural size, and the moment labels grow back a little so the numbers stay readable. */
  function fitStage(){
    var box=host.querySelector(".ml-svgbox"); if(!box||!ui.svg) return;
    var vb=(ui.svg.getAttribute("viewBox")||"").split(/\s+/);
    var vbW=+vb[2], vbH=+vb[3];
    if(!(vbW>0&&vbH>0)) return;
    var w=box.clientWidth||0; if(!w) return;
    var natural=w*(vbH/vbW);
    var vh=(window.visualViewport&&window.visualViewport.height)||window.innerHeight||0;
    if(!vh) return;
    var navH=0;
    try{
      var nav=document.querySelector("#nav.nav, nav.nav");
      if(nav){ var cs=getComputedStyle(nav);
        if(cs.position==="fixed") navH=nav.getBoundingClientRect().height+(parseFloat(cs.bottom)||0); }
    }catch(e){}
    var wr0=host.querySelector(".ml-wrap");
    if(wr0) wr0.classList.toggle("ml-app",navH>0);
    var ex0=host.querySelector("#mlEx");
    if(ex0) ex0.placeholder=(navH>0&&window.innerWidth<700)?"EXERCISE NAME":"EXERCISE NAME — BACK SQUAT";
    var below=0;
    [".ml-scrub",".ml-legend","#mlMusl"].forEach(function(sel){
      var e=host.querySelector(sel); if(e){ var b=e.getBoundingClientRect(); if(b.height) below+=b.height+9; }
    });
    var wrap=host.querySelector(".ml-wrap");
    if(wrap){
      var par=wrap.parentElement;
      var ww=(par&&par.clientWidth?par.clientWidth:0)||wrap.clientWidth||0;
      wrap.classList.toggle("ml-w2",ww>=700);
      wrap.classList.toggle("ml-w3",ww>=1080);
      wrap.classList.toggle("ml-w4",ww>=1400);
    }
    var wt=wrap?wrap.getBoundingClientRect().top:0;
    var above=box.getBoundingClientRect().top-wt;
    var room=vh-Math.max(0,wt)-navH-8;
    if(window.innerWidth>=700) room=Math.min(room,vh*0.56+above+below);
    var cap=room-above-below-14;
    var h=Math.max(150,Math.min(natural,cap));
    box.style.height=h.toFixed(0)+"px";
    /* one growth pass: whatever the tool's own bottom leaves unused above the tab bar goes
       back into the stage, so a short list of muscles does not leave the figure small. */
    if(h<natural-1){
      try{
        var btm=wrap?wrap.getBoundingClientRect().bottom:0;
        var slack=vh-navH-8-btm;
        if(slack>4&&btm>0){ h=Math.min(natural,h+slack-2); box.style.height=h.toFixed(0)+"px"; }
      }catch(e){}
    }
    ui.svg.style.height="100%"; ui.svg.style.width="100%";
    TXTSC=(h<natural-1)?Math.min(1.7,Math.pow(natural/h,0.6)):1;
    /* a stage this small cannot carry readable moment labels: the numbers stay in the
       panel beside them, so the drawing keeps only the arms and the joints. */
    /* how big a moment label really lands on screen: its own font size is in model
       units, so it scales with the box against the viewBox, not with the box alone. */
    ui.svg.querySelectorAll("text").forEach(function(t){
      if(!/N·m/.test(t.textContent)) return;
      var fs=+(t.getAttribute("font-size")||0);
      var px=fs>0?(fs/vbH*h):0;
      t.style.display=(px<8)?"none":"";
    });
  }
  function render(){
    buildPatterns(); buildInputs();
    var P_=poseEngine(P);
    host.querySelector("#mlPat").textContent=P_?P_.label:"—";
    host.querySelector("#mlView").textContent=(P_&&P_.plane==="frontal")?"منظر أمامي":"منظر جانبي";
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
    mus=poseMuscles(P);
    try{
      var prm0=P_.param, o0={}, o1={};
      for(k in o){ o0[k]=o[k]; o1[k]=o[k]; }
      if(prm0.key==="joint"){ o0.joint=prm0.min; o1.joint=prm0.max; }
      else if(prm0.key==="lean"){ o0.lean=prm0.min; o1.lean=prm0.max; }
      else if(prm0.key==="press"){ o0.press=prm0.min; o1.press=prm0.max; }
      else if(prm0.key==="pull"){ o0.pull=prm0.min; o1.pull=prm0.max; }
      else { o0.depth=prm0.min; o1.depth=prm0.max; }
      ui.ext=[solve(P,o0),solve(P,o1),p];
    }catch(e){ ui.ext=[p]; }
    diag=diagnose(p,o);
    var prm=P_.param;
    host.querySelector("#mlParam").value=(prm.key==="lean")?S.lean:(prm.key==="press")?S.press:(prm.key==="pull")?S.pull:(prm.key==="joint")?S.joint:S.depth;
    host.querySelector("#mlParam").min=prm.min; host.querySelector("#mlParam").max=prm.max;
    host.querySelector("#mlParamOut").textContent=(prm.key==="joint"||prm.key==="lean")?(host.querySelector("#mlParam").value+"°"):(host.querySelector("#mlParam").value+"%");
    host.querySelector("#mlNote").innerHTML=(cls.machine?'<b>ماكينة:</b> المسار محدد بالماكينة، فالأرقام للعزم على المفصل مش للتوازن. ':'')+
      (cls.hint?('اتصنّف من «'+esc(cls.hint)+'». '):'');
    if(p.plane==="frontal"){ ui.svg.innerHTML=frontalSvg(); }
    else { buildSvg(); paintSvg(); }
    paintMuscles();
    paintAngles(); paintMoments(); paintDiag(); paintVals();
    fitStage();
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
    var rows=poseEngine(P).angles(p);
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
    }).join("")+'<div class="ml-tot">وزن كلي <bdi dir="ltr">'+n0(p.cm.tot)+'</bdi> كجم · رد الأرض <bdi dir="ltr">'+n0(Math.abs(p.footF)+Math.abs(p.handF))+'</bdi> N</div>';
  }
  function paintDiag(){
    host.querySelector("#mlDiag").innerHTML=diag.map(function(d){
      return '<div class="ml-d '+d.k+'"><b>'+d.t+'</b><p>'+d.w+'</p><p class="ml-fix">'+d.f+'</p></div>';
    }).join("");
  }

  /* ---------- the figure ---------- */
  function buildSvg(){
    ui.svg.innerHTML='<defs>'+
      '<linearGradient id="mlLimb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#334054"/><stop offset="1" stop-color="#1D2634"/></linearGradient>'+
      '<linearGradient id="mlBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3B4A62"/><stop offset="1" stop-color="#202A3A"/></linearGradient>'+
      '<radialGradient id="mlPlate" cx="0.4" cy="0.35" r="0.8"><stop offset="0" stop-color="#3C4859"/><stop offset="1" stop-color="#161C27"/></radialGradient>'+
      '<filter id="mlGlow" x="-70%" y="-70%" width="240%" height="240%"><feGaussianBlur stdDeviation="0.8" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>'+
      '<clipPath id="mlClThigh"><path id="mlClThighP"/></clipPath>'+
      '<clipPath id="mlClShank"><path id="mlClShankP"/></clipPath>'+
      '<clipPath id="mlClTorso"><path id="mlClTorsoP"/></clipPath>'+
      '<clipPath id="mlClUp"><path id="mlClUpP"/></clipPath>'+
      '<clipPath id="mlClFore"><path id="mlClForeP"/></clipPath>'+
      '</defs>'+
      '<rect id="mlProp" fill="#1B2536" stroke="#2E3B52" stroke-width="0.25" rx="0.6" opacity="0"/>'+
      '<g id="mlFrame" opacity="0"></g>'+
      '<line id="mlBarX" stroke="#54627A" stroke-width="1.1" stroke-linecap="round" opacity="0"/>'+
      '<line id="mlGround" stroke="#2B3548" stroke-width="0.45"/>'+
      '<line id="mlSpan" stroke="rgba(125,211,252,.5)" stroke-width="1.6" stroke-linecap="round"/>'+
      '<ellipse id="mlShadow" fill="rgba(0,0,0,.4)"/>'+
      '<path id="mlThigh2" fill="#1A2331" stroke="#28313F" stroke-width="0.18" opacity="0"/>'+
      '<path id="mlShank2" fill="#1A2331" stroke="#28313F" stroke-width="0.18" opacity="0"/>'+
      '<path id="mlFoot2" fill="#1A2331" stroke="#28313F" stroke-width="0.18" opacity="0"/>'+
      '<path id="mlShank" fill="url(#mlLimb)" stroke="#3A4761" stroke-width="0.22" stroke-linejoin="round"/>'+
      '<path id="mlThigh" fill="url(#mlLimb)" stroke="#3A4761" stroke-width="0.22" stroke-linejoin="round"/>'+
      '<path id="mlFoot" fill="#26313F" stroke="#3A4860" stroke-width="0.22" stroke-linejoin="round"/>'+
      '<path id="mlTorso" fill="url(#mlBody)" stroke="#3E4C64" stroke-width="0.24" stroke-linejoin="round"/>'+
      '<path id="mlArmU" fill="#2A3546" stroke="#3A4761" stroke-width="0.2" stroke-linejoin="round"/>'+
      '<path id="mlArmF" fill="#2A3546" stroke="#3A4761" stroke-width="0.2" stroke-linejoin="round"/>'+
      '<g id="mlMusG" filter="url(#mlGlow)"></g>'+
      '<g id="mlEquip"></g>'+
      '<path id="mlNeck" fill="#2B3648" stroke="none"/>'+
      '<ellipse id="mlHead" fill="#2E3949" stroke="#3E4C64" stroke-width="0.24"/>'+
      '<line id="mlPlumb" stroke="#7DD3FC" stroke-width="0.3" stroke-dasharray="1 1" opacity=".85"/>'+
      '<line id="mlMA1" stroke="#FFB347" stroke-width="0.26" stroke-dasharray="0.6 0.5"/>'+
      '<line id="mlMA2" stroke="#FFB347" stroke-width="0.26" stroke-dasharray="0.6 0.5"/>'+
      '<line id="mlMA3" stroke="#FFB347" stroke-width="0.26" stroke-dasharray="0.6 0.5"/>'+
      '<circle id="mlCom" fill="#FF6B1A" filter="url(#mlGlow)"/>'+
      '<circle id="mlComRing" fill="none" stroke="#FF6B1A" stroke-width="0.25" opacity=".5"/>'+
      '<circle id="mlJ1" fill="#0A1020" stroke="#7DD3FC" stroke-width="0.4"/>'+
      '<circle id="mlJ2" fill="#0A1020" stroke="#7DD3FC" stroke-width="0.4"/>'+
      '<circle id="mlJ3" fill="#0A1020" stroke="#7DD3FC" stroke-width="0.4"/>'+
      '<text id="mlT1" class="ml-svgtxt" direction="ltr" unicode-bidi="isolate" fill="#FFB347"></text>'+
      '<text id="mlT2" class="ml-svgtxt" direction="ltr" unicode-bidi="isolate" fill="#FFB347"></text>'+
      '<text id="mlT3" class="ml-svgtxt" direction="ltr" unicode-bidi="isolate" fill="#FFB347"></text>';
  }


  function frontalSvg(){
    var g=p.g, sk=p.sk;
    var xs=[], ys=[0];
    function push(pt){ if(!pt) return; xs.push(pt.x); ys.push(pt.y); }
    (sk.legs||[]).forEach(function(l){ push(l.hip); push(l.knee); push(l.ankle); });
    (sk.arms||[]).forEach(function(a){ push(a.sh); push(a.hand); });
    push(sk.head); push(sk.hip); push(sk.shoulder); push(p.cm);
    var x0=Math.min.apply(null,xs)-0.10*g.H, x1=Math.max.apply(null,xs)+0.10*g.H;
    var yTop=Math.max.apply(null,ys)+0.10*g.H, yBot=-0.04*g.H;
    var vbW=Math.max(x1-x0,0.5*g.H), vbH=yTop-yBot;
    function X(x){ return x-x0+(vbW-(x1-x0))/2; }
    function Y(y){ return yTop-y; }
    function q(a,b,wa,wb){
      var dx=b.x-a.x, dy=b.y-a.y, L=Math.hypot(dx,dy)||1, nx=-dy/L, ny=dx/L;
      return [[a.x+nx*wa/2,a.y+ny*wa/2],[b.x+nx*wb/2,b.y+ny*wb/2],
              [b.x-nx*wb/2,b.y-ny*wb/2],[a.x-nx*wa/2,a.y-ny*wa/2]]
        .map(function(t){ return X(t[0]).toFixed(2)+","+Y(t[1]).toFixed(2); }).join(" ");
    }
    function ln(a,b,st,w){ return '<line x1="'+X(a.x).toFixed(2)+'" y1="'+Y(a.y).toFixed(2)+'" x2="'+X(b.x).toFixed(2)+'" y2="'+Y(b.y).toFixed(2)+'" stroke="'+st+'" stroke-width="'+w+'" stroke-linecap="round"/>'; }
    function dot(pt,r,st,w){ return '<circle cx="'+X(pt.x).toFixed(2)+'" cy="'+Y(pt.y).toFixed(2)+'" r="'+r+'" fill="#0A1020" stroke="'+st+'" stroke-width="'+w+'"/>'; }
    var h="";
    h+='<defs><linearGradient id="mlLimb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2C384C"/><stop offset="1" stop-color="#1A2231"/></linearGradient><linearGradient id="mlBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#35425A"/><stop offset="1" stop-color="#1D2534"/></linearGradient><filter id="mlGlow" x="-70%" y="-70%" width="240%" height="240%"><feGaussianBlur stdDeviation="0.8" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>';
    h+='<line x1="'+X(x0)+'" y1="'+Y(0)+'" x2="'+X(x1)+'" y2="'+Y(0)+'" stroke="#2B3548" stroke-width="0.45"/>';
    h+='<line x1="'+X(p.support[0])+'" y1="'+Y(0.5)+'" x2="'+X(p.support[1])+'" y2="'+Y(0.5)+'" stroke="rgba(125,211,252,.5)" stroke-width="1.6" stroke-linecap="round"/>';
    (sk.legs||[]).forEach(function(l){
      h+='<polygon points="'+q(l.hip,l.knee,0.13*g.H,0.09*g.H)+'" fill="url(#mlLimb)"/>';
      h+='<polygon points="'+q(l.knee,l.ankle,0.09*g.H,0.06*g.H)+'" fill="url(#mlLimb)"/>';
    });
    h+='<polygon points="'+q(sk.hip,sk.shoulder,0.20*g.H,0.21*g.H)+'" fill="url(#mlBody)"/>';
    (sk.arms||[]).forEach(function(a){ h+=ln(a.sh,a.hand,"#22303F",0.05*g.H); });
    h+='<circle cx="'+X(sk.head.x).toFixed(2)+'" cy="'+Y(sk.head.y).toFixed(2)+'" r="'+(g.headH*0.42).toFixed(2)+'" fill="#26313F" stroke="#3A4860" stroke-width="0.25"/>';
    h+='<g id="mlMusG" filter="url(#mlGlow)"></g>';
    h+='<line x1="'+X(p.cm.x).toFixed(2)+'" y1="'+Y(p.cm.y).toFixed(2)+'" x2="'+X(p.cm.x).toFixed(2)+'" y2="'+Y(0)+'" stroke="#7DD3FC" stroke-width="0.3" stroke-dasharray="1 1" opacity=".85"/>';
    h+='<circle cx="'+X(p.cm.x).toFixed(2)+'" cy="'+Y(p.cm.y).toFixed(2)+'" r="'+(0.026*g.H).toFixed(2)+'" fill="#FF6B1A"/>';
    h+=dot(sk.hip,0.026*g.H,"#7DD3FC",0.4);
    (sk.legs||[]).forEach(function(l){ h+=dot(l.knee,0.028*g.H,"#FF6B1A",0.45); h+=dot(l.ankle,0.024*g.H,"#7DD3FC",0.4); });
    p.moments.slice(0,2).forEach(function(m,i){
      var J=(i===0)?((sk.legs&&sk.legs[1])?sk.legs[1].knee:sk.hip):sk.hip;
      h+='<line x1="'+X(J.x).toFixed(2)+'" y1="'+Y(J.y).toFixed(2)+'" x2="'+X(p.cm.x).toFixed(2)+'" y2="'+Y(J.y).toFixed(2)+'" stroke="#FFB347" stroke-width="0.26" stroke-dasharray="0.6 0.5"/>';
      h+='<text x="'+X((J.x+p.cm.x)/2).toFixed(2)+'" y="'+(Y(J.y)-0.8).toFixed(2)+'" text-anchor="middle" direction="ltr" unicode-bidi="isolate" font-family="Outfit,sans-serif" font-weight="700" font-size="'+(0.019*g.H*TXTSC).toFixed(2)+'" fill="#FFB347" stroke="#0A121F" stroke-width="0.85" paint-order="stroke">'+n0(Math.abs(m.M))+' N·m</text>';
    });
    ui.svg.setAttribute("viewBox","0 0 "+vbW.toFixed(1)+" "+vbH.toFixed(1));
    g.__x0=x0; g.__yTop=yTop; g.__xo=(vbW-(x1-x0))/2;
    ui.svg.style.aspectRatio=(vbW/vbH).toFixed(3);
    return h;
  }


  /* ---------- muscles, drawn on the muscle they belong to ---------- */
  function limbOf(sk,name){
    if(name==="thigh") return [sk.hip,sk.knee];
    if(name==="shank") return [sk.knee,sk.ankle];
    if(name==="torso") return [sk.hip,sk.shoulder];
    if(name==="up") return [sk.shoulder,sk.elbow];
    if(name==="fore") return [sk.elbow,sk.hand];
    return null;
  }
  function paintMuscles(){
    var layer=ui.svg.querySelector("#mlMusG"); if(!layer) return;
    layer.innerHTML="";
    if(!p||!mus) return;
    var g=p.g, sk=p.sk;
    var X=function(x){ return +(x-g.__x0+(g.__xo||0)).toFixed(2); };
    var Y=function(y){ return +(g.__yTop-y).toFixed(2); };
    var NS="http://www.w3.org/2000/svg";
    function band(key,primary){
      var r=MUS_REG[key]; if(!r) return;
      var ab=limbOf(sk,r.l); if(!ab) return;
      var a=ab[0], b=ab[1];
      if(!a||!b) return;
      var dx=b.x-a.x, dy=b.y-a.y, L=Math.sqrt(dx*dx+dy*dy)||1;
      var px=-dy/L, py=dx/L;
      if(px<0||(Math.abs(px)<0.2&&py<0)){ px=-px; py=-py; }   /* +off always means the front of the body */
      var p0={x:a.x+dx*r.t0+px*r.off*g.H, y:a.y+dy*r.t0+py*r.off*g.H};
      var p1={x:a.x+dx*r.t1+px*r.off*g.H, y:a.y+dy*r.t1+py*r.off*g.H};
      var e=document.createElementNS(NS,"line");
      e.setAttribute("x1",X(p0.x)); e.setAttribute("y1",Y(p0.y));
      e.setAttribute("x2",X(p1.x)); e.setAttribute("y2",Y(p1.y));
      e.setAttribute("stroke",primary?"#FF4D6D":"#7DD3FC");
      e.setAttribute("stroke-opacity",primary?0.92:0.34);
      e.setAttribute("stroke-width",(r.w*g.H*0.80).toFixed(2));
      e.setAttribute("stroke-linecap","round");
      e.setAttribute("clip-path","url(#"+MUS_CLIP[r.l]+")");
      layer.appendChild(e);
    }
    var pri={}, sec={};
    (mus.p||[]).forEach(function(k){ pri[k]=1; });
    (mus.s||[]).forEach(function(k){ if(!pri[k]) sec[k]=1; });
    Object.keys(sec).forEach(function(k){ band(k,false); });
    Object.keys(pri).forEach(function(k){ band(k,true); });
    paintMusList();
  }

  /* ---------- the thing being moved ---------- */
  function equipKind(){
    var n=String((cls&&cls.name)||"").toUpperCase();
    if(/DUMBBELL|\bDB\b/.test(n)) return "db";
    if(/CABLE|PUSHDOWN|PULLDOWN|ROPE|HANDLE/.test(n)) return "handle";
    if(/MACHINE|SMITH|PEC DECK|HACK/.test(n)) return "machine";
    if(/PULL-UP|CHIN-UP|INVERTED|TRX/.test(n)) return "bar";
    return EQUIP[P]||"bb";
  }
  function paintEquip(X,Y){
    var layer=ui.svg.querySelector("#mlEquip"); if(!layer) return;
    layer.innerHTML="";
    if(!p) return;
    var NS="http://www.w3.org/2000/svg", g=p.g, sk=p.sk, H=g.H;
    var kind=equipKind(), lp=p.loadPt||sk.hand||sk.shoulder;
    function el(tag,at){ var e=document.createElementNS(NS,tag); for(var k in at) e.setAttribute(k,at[k]); layer.appendChild(e); return e; }
    function plate(cx,cy,r){
      el("circle",{cx:X(cx),cy:Y(cy),r:r,fill:"url(#mlPlate)",stroke:"#4A5768","stroke-width":0.3});
      el("circle",{cx:X(cx),cy:Y(cy),r:(r*0.30).toFixed(2),fill:"#7C8798"});
    }
    if(kind==="bb"){
      var back=(p.pattern&&(p.pattern.family==="squat"||p.pattern.family==="lunge"))?-0.070*H:0;
      var cx0=lp.x+back, cy0=lp.y-(back?-0.015*H:0);
      el("line",{x1:X(cx0-0.10*H),y1:Y(cy0),x2:X(cx0+0.10*H),y2:Y(cy0),stroke:"#5A6779","stroke-width":(0.024*H).toFixed(2),"stroke-linecap":"round"});
      plate(cx0,cy0,(back?0.055*H:0.068*H).toFixed(2));
    }else if(kind==="db"){
      var ax=sk.hand.x-sk.elbow.x, ay=sk.hand.y-sk.elbow.y, L=Math.sqrt(ax*ax+ay*ay)||1;
      var px=-ay/L, py=ax/L;
      if(px<0){ px=-px; py=-py; }
      var hw=0.030*H, th=0.014*H;
      el("line",{x1:X(lp.x-px*hw),y1:Y(lp.y-py*hw),x2:X(lp.x+px*hw),y2:Y(lp.y+py*hw),
        stroke:"#69768A","stroke-width":(th).toFixed(2),"stroke-linecap":"round"});
      [-1,1].forEach(function(sg){
        var cx=lp.x+px*hw*sg, cy=lp.y+py*hw*sg;
        el("rect",{x:(X(cx)-0.013*H).toFixed(2),y:(Y(cy)-0.024*H).toFixed(2),
          width:(0.026*H).toFixed(2),height:(0.048*H).toFixed(2),rx:(0.009*H).toFixed(2),
          fill:"#3A4558",stroke:"#66738A","stroke-width":0.25});
      });
    }else if(kind==="handle"){
      el("circle",{cx:X(lp.x),cy:Y(lp.y),r:(0.020*H).toFixed(2),fill:"none",stroke:"#8A97AB","stroke-width":(0.012*H).toFixed(2)});
      var anchorY=(p.meta&&p.meta.kind==="pulldown")?lp.y+0.42*H:(p.meta&&p.meta.kind==="pushdown")?lp.y+0.30*H:lp.y+0.10*H;
      var anchorX=(p.meta&&p.meta.kind==="row_seated")?lp.x+0.55*H:lp.x-0.10*H;
      el("line",{x1:X(lp.x),y1:Y(lp.y),x2:X(anchorX),y2:Y(anchorY),stroke:"#3E4A5E","stroke-width":0.5,"stroke-dasharray":"1.4 1.1"});
    }else if(kind==="bar"){
      el("line",{x1:X(lp.x-0.42*H),y1:Y(lp.y),x2:X(lp.x+0.40*H),y2:Y(lp.y),stroke:"#6C7889","stroke-width":(0.026*H).toFixed(2),"stroke-linecap":"round"});
      el("line",{x1:X(lp.x-0.40*H),y1:Y(lp.y),x2:X(lp.x-0.40*H),y2:Y(lp.y-0.30*H),stroke:"#39445A","stroke-width":0.7});
      el("line",{x1:X(lp.x+0.38*H),y1:Y(lp.y),x2:X(lp.x+0.38*H),y2:Y(lp.y-0.30*H),stroke:"#39445A","stroke-width":0.7});
    }else if(kind==="bars"){
      el("line",{x1:X(lp.x-0.34*H),y1:Y(lp.y),x2:X(lp.x+0.26*H),y2:Y(lp.y),stroke:"#6C7889","stroke-width":(0.024*H).toFixed(2),"stroke-linecap":"round"});
      el("line",{x1:X(lp.x-0.32*H),y1:Y(lp.y),x2:X(lp.x-0.32*H),y2:Y(0),stroke:"#39445A","stroke-width":0.7});
      el("line",{x1:X(lp.x+0.24*H),y1:Y(lp.y),x2:X(lp.x+0.24*H),y2:Y(0),stroke:"#39445A","stroke-width":0.7});
    }else if(kind==="pad"){
      var px0=sk.hip.x-0.10*H, py0=sk.hip.y+0.01*H;
      el("rect",{x:(X(px0)-0.12*H).toFixed(2),y:(Y(py0)-0.03*H).toFixed(2),
        width:(0.24*H).toFixed(2),height:(0.05*H).toFixed(2),rx:(0.02*H).toFixed(2),
        fill:"#26313F",stroke:"#3A4761","stroke-width":0.25});
    }else if(kind==="machine"){
      /* a frame the body works inside: an upright behind, a top arm, a pad */
      var bx=sk.hip.x-0.34*H;
      el("line",{x1:X(bx),y1:Y(0),x2:X(bx),y2:Y(Math.max(sk.shoulder.y+0.22*H,1.3*H)),stroke:"#39445A","stroke-width":1.1,"stroke-linecap":"round"});
      el("line",{x1:X(bx),y1:Y(Math.max(sk.shoulder.y+0.22*H,1.3*H)),x2:X(sk.shoulder.x+0.02*H),y2:Y(Math.max(sk.shoulder.y+0.22*H,1.3*H)),stroke:"#39445A","stroke-width":0.9,"stroke-linecap":"round"});
      if(lp&&Math.abs(lp.x-sk.hip.x)>0.10*H){
        el("line",{x1:X(lp.x),y1:Y(lp.y),x2:X(bx),y2:Y(Math.max(sk.shoulder.y+0.22*H,1.3*H)),stroke:"#3E4A5E","stroke-width":0.5,"stroke-dasharray":"1.4 1.1"});
        plate(lp.x,lp.y,(0.062*H).toFixed(2));
      }
      el("rect",{x:(X(bx)-0.05*H).toFixed(2),y:(Y(0)-0.045*H).toFixed(2),width:(0.42*H).toFixed(2),height:(0.045*H).toFixed(2),rx:0.4,fill:"#1B2536",stroke:"#2E3B52","stroke-width":0.25});
    }
  }

  function paintMusList(){
    var box=host.querySelector("#mlMusl"); if(!box) return;
    var pr=(mus.p||[]).map(musName), se=(mus.s||[]).map(musName);
    if(!pr.length&&!se.length){ box.innerHTML=""; return; }
    box.innerHTML=
      (pr.length?'<div class="ml-mrow2"><b>أساسية</b><span>'+pr.join(" · ").toUpperCase()+'</span></div>':"")+
      (se.length?'<div class="ml-mrow2 sec"><b>مساعدة</b><span>'+se.join(" · ").toUpperCase()+'</span></div>':"");
  }

  function paintSvg(){
    var g=p.g, sk=p.sk;
    var xs=[], ys=[0];
    (ui.ext||[p]).forEach(function(q){
      if(!q||!q.sk) return;
      [q.sk.ankle,q.sk.knee,q.sk.hip,q.sk.shoulder,q.sk.head,q.sk.heel,q.sk.toe,q.loadPt||q.sk.shoulder,q.cm].forEach(function(pt){
        if(pt){ xs.push(pt.x); ys.push(pt.y); }
      });
    });
    var x0=Math.min.apply(null,xs)-0.10*g.H, x1=Math.max.apply(null,xs)+0.10*g.H;
    var yTop=Math.max.apply(null,ys)+0.09*g.H, yBot=-0.05*g.H;
    var vbW=x1-x0, vbH=yTop-yBot;
    function X(x){ return x-x0; }
    function Y(y){ return yTop-y; }
    ui.svg.setAttribute("viewBox","0 0 "+vbW.toFixed(1)+" "+vbH.toFixed(1));
    g.__x0=x0; g.__yTop=yTop; g.__xo=0;
    ui.svg.style.aspectRatio=(vbW/vbH).toFixed(3);
    function set(id,a){ var e=ui.svg.querySelector("#"+id); if(e) for(var kk in a) e.setAttribute(kk,a[kk]); }
    set("mlGround",{x1:X(x0),y1:Y(0),x2:X(x1),y2:Y(0)});
    set("mlSpan",{x1:X(p.support[0]),y1:Y(0.5),x2:X(p.support[1]),y2:Y(0.5)});
    set("mlShadow",{cx:X((p.support[0]+p.support[1])/2),cy:Y(0.06),rx:(p.support[1]-p.support[0])/2+2,ry:0.8});
    /* the equipment the body is on: a bench under the bench contacts, a bar where the
       hands are the only support. Without it a seated body looks like it is sitting in the air. */
    var bcs=(p.contacts||[]).filter(function(c){ return c.bench; });
    var hcs=(p.contacts||[]).filter(function(c){ return c.hand; });
    var prop=ui.svg.querySelector("#mlProp"), barX=ui.svg.querySelector("#mlBarX");
    if(bcs.length){
      var bx0=Math.min.apply(null,bcs.map(function(c){return c.x;}))-0.14*g.H;
      var bx1=Math.max.apply(null,bcs.map(function(c){return c.x;}))+0.20*g.H;
      var by=bcs[0].pt.y;
      prop.setAttribute("x",X(bx0).toFixed(2)); prop.setAttribute("y",Y(by).toFixed(2));
      prop.setAttribute("width",(bx1-bx0).toFixed(2)); prop.setAttribute("height",(0.045*g.H).toFixed(2));
      prop.setAttribute("opacity",1); barX.setAttribute("opacity",0);
    }else if(hcs.length&&!bcs.length){
      prop.setAttribute("opacity",0);
      barX.setAttribute("x1",X(hcs[0].x-0.40*g.H).toFixed(2)); barX.setAttribute("x2",X(hcs[0].x+0.34*g.H).toFixed(2));
      barX.setAttribute("y1",Y(hcs[0].pt.y).toFixed(2)); barX.setAttribute("y2",Y(hcs[0].pt.y).toFixed(2));
      barX.setAttribute("opacity",1);
    }else{ prop.setAttribute("opacity",0); barX.setAttribute("opacity",0); }
    /* ---- the body ---- */
    var thP=limbPath(sk.hip,sk.knee,0.056*g.H,0.042*g.H,0.010*g.H,X,Y);
    var shP=limbPath(sk.knee,sk.ankle,0.045*g.H,0.026*g.H,0.010*g.H,X,Y);
    var uaP=limbPath(sk.shoulder,sk.elbow,0.032*g.H,0.026*g.H,0.006*g.H,X,Y);
    var faP=limbPath(sk.elbow,sk.hand,0.025*g.H,0.018*g.H,0.004*g.H,X,Y);
    var toP=torsoPath(sk.hip,sk.shoulder,g,X,Y);
    var ftP=footPath(sk,g,X,Y);
    set("mlThigh",{d:thP}); set("mlShank",{d:shP});
    set("mlArmU",{d:uaP}); set("mlArmF",{d:faP});
    set("mlTorso",{d:toP}); set("mlFoot",{d:ftP});
    ui.svg.querySelector("#mlClThighP").setAttribute("d",thP);
    ui.svg.querySelector("#mlClShankP").setAttribute("d",shP);
    ui.svg.querySelector("#mlClTorsoP").setAttribute("d",toP);
    ui.svg.querySelector("#mlClUpP").setAttribute("d",uaP);
    ui.svg.querySelector("#mlClForeP").setAttribute("d",faP);
    if(sk.backKnee&&sk.backToe){
      var th2=ui.svg.querySelector("#mlThigh2"), sh2=ui.svg.querySelector("#mlShank2"), ft2=ui.svg.querySelector("#mlFoot2");
      th2.setAttribute("d",limbPath(sk.hip,sk.backKnee,0.050*g.H,0.038*g.H,0.008*g.H,X,Y)); th2.setAttribute("opacity",1);
      sh2.setAttribute("d",limbPath(sk.backKnee,sk.backToe,0.040*g.H,0.024*g.H,0.007*g.H,X,Y)); sh2.setAttribute("opacity",1);
      ft2.setAttribute("d",footPath({heel:{x:sk.backToe.x-0.055*g.H,y:sk.backToe.y},toe:sk.backToe},g,X,Y)); ft2.setAttribute("opacity",1);
    }else{
      ["mlThigh2","mlShank2","mlFoot2"].forEach(function(id){ ui.svg.querySelector("#"+id).setAttribute("opacity",0); });
    }
    /* neck and head sit on the torso axis */
    var tdx=sk.shoulder.x-sk.hip.x, tdy=sk.shoulder.y-sk.hip.y, tl=Math.sqrt(tdx*tdx+tdy*tdy)||1;
    var nux=tdx/tl, nuy=tdy/tl;
    /* the head sits a head's length above the shoulder even when the pose puts it closer */
    var ndx=sk.head.x-sk.shoulder.x, ndy=sk.head.y-sk.shoulder.y, nd=Math.sqrt(ndx*ndx+ndy*ndy)||1;
    var hr=0.046*g.H, minD=hr*2.10;
    var hx=sk.head.x, hy=sk.head.y;
    if(nd<minD){ var kk=minD/nd; hx=sk.shoulder.x+ndx*kk; hy=sk.shoulder.y+ndy*kk; }
    var hb={x:sk.shoulder.x+nux*0.006*g.H,y:sk.shoulder.y+nuy*0.006*g.H};
    var ht={x:hx-(hx-sk.shoulder.x)/Math.max(1e-6,Math.sqrt((hx-sk.shoulder.x)*(hx-sk.shoulder.x)+(hy-sk.shoulder.y)*(hy-sk.shoulder.y)))*hr*0.65,
            y:hy-(hy-sk.shoulder.y)/Math.max(1e-6,Math.sqrt((hx-sk.shoulder.x)*(hx-sk.shoulder.x)+(hy-sk.shoulder.y)*(hy-sk.shoulder.y)))*hr*0.65};
    set("mlNeck",{d:limbPath(hb,ht,0.024*g.H,0.020*g.H,0,X,Y)});
    var hcx=X(hx), hcy=Y(hy);
    set("mlHead",{cx:hcx,cy:hcy,rx:(hr*0.84).toFixed(2),ry:hr.toFixed(2)});
    /* the thing being moved */
    paintEquip(X,Y);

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
      /* labels live in the free column beside the plumb line, never over the body */
      var side=(p.cm.x>=m.J.x)?1:-1;
      /* when the load sits on the plumb line (a bar across the hips, a bar on the back) the
         label goes to the far side of it, so it never lands on the plate */
      var lp=p.loadPt||null;
      var shortArm=Math.abs(p.cm.x-m.J.x)<0.06*g.H;
      var slot=(i-1)*0.075*g.H;
      if(shortArm){
        /* a short arm leaves no room beside the joint: drop the label under it instead */
        var yy=m.J.y-0.115*g.H;
        if(yy<0.04*g.H) yy=m.J.y+0.105*g.H;      /* keep it off the floor */
        tx.setAttribute("x",X(m.J.x));
        tx.setAttribute("y",Y(yy)+slot*0.6);
        tx.setAttribute("text-anchor","middle");
      }else{
        if(lp&&Math.abs(lp.x-p.cm.x)<0.12*g.H) side=(lp.x>=p.cm.x)?-1:1;
        tx.setAttribute("x",X(p.cm.x+side*1.3));
        var ly=Y(m.J.y)+0.7+slot;
        if(m.J.y<0.14*g.H) ly=Y(m.J.y)-0.055*g.H-slot*0.5;   /* near the floor: put it above */
        tx.setAttribute("y",ly);
        tx.setAttribute("text-anchor",side>0?"start":"end");
      }
      tx.setAttribute("paint-order","stroke"); tx.setAttribute("stroke","#0A121F"); tx.setAttribute("stroke-width",0.85);
      tx.setAttribute("direction","ltr"); tx.setAttribute("unicode-bidi","isolate");
      tx.setAttribute("font-size",(0.019*g.H*TXTSC).toFixed(2));
      tx.textContent=n0(Math.abs(m.M))+" N·m";
    }
  }
  /* ---------- one rep ---------- */
  var playing=false;
  function play(){
    if(playing||!poseEngine(P)) return; playing=true;
    var btn=host.querySelector("#mlPlay"); btn.classList.add("is-playing");
    var prm=poseEngine(P).param, from=+host.querySelector("#mlParam").value;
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
      else{ idx++; t0=null; if(idx<seq.length) requestAnimationFrame(step); else{ playing=false; btn.classList.remove("is-playing"); } }
    }
    requestAnimationFrame(step);
  }
  if(opts.autoplay!==false) setTimeout(play,400);

  return {get state(){return S;},get pose(){return p;},setPattern:function(id,v){ P=id; variant=v||{}; render(); }};
}

window.MOFITMotion={PATTERNS:PATTERNS,POSES:POSE_LIST,EX_POSE:EX_POSE,classify:classify,geom:geom,solve:solve,diagnose:diagnose,mount:mount,SEG:SEG,poseMuscles:poseMuscles};
})();
