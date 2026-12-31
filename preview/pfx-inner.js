/* MOFIT pfx-inner: per-screen particle shapes for the logged-in app (stage 2).
   Pure data: pfx.js asks PFXI.pick() which silhouette the current tab wants.
   No DOM writes, no data reads: it only looks at which tab is open. */
(function(){
"use strict";
function ring(g,cx,cy,r,a0,a1,lw){ g.lineWidth=lw; g.beginPath(); g.arc(cx,cy,r,a0,a1); g.stroke(); }
function ecgPath(g,x0,x1,y,amp,beats,n){ g.beginPath();
  for(var i=0;i<=n;i++){ var x=x0+(x1-x0)*i/n,k=(i/n)*beats%1,yy=y;
    if(k>.42&&k<.58) yy=y-Math.sin((k-.42)/.16*Math.PI)*amp; else if(k>.58&&k<.64) yy=y+Math.sin((k-.58)/.06*Math.PI)*amp*.3;
    i?g.lineTo(x,yy):g.moveTo(x,yy); } g.stroke(); }

/* home: a heartbeat inside the day ring */
function home(g,w,h){ var cx=w/2,cy=h*.46,r=Math.min(w,h)*.30;
  ring(g,cx,cy,r,-Math.PI/2,Math.PI*1.2,Math.min(w,h)*.022);
  g.lineWidth=h*.008; ecgPath(g,cx-r*.78,cx+r*.78,cy,r*.5,2,90); }
/* train: athlete under a loaded barbell */
function train(g,w,h){ var cx=w/2,cy=h*.60,u=Math.min(w,h*.55)*.8;
  var by=cy-h*.13; g.fillRect(cx-u*.46,by-h*.006,u*.92,h*.012);
  [-1,1].forEach(function(s){ g.fillRect(cx+s*u*.40-u*.02,by-h*.07,u*.04,h*.14); g.fillRect(cx+s*u*.34-u*.015,by-h*.055,u*.03,h*.11); });
  g.beginPath(); g.arc(cx,cy-h*.09,h*.036,0,7); g.fill();
  g.beginPath(); g.moveTo(cx-u*.12,cy-h*.05); g.lineTo(cx+u*.12,cy-h*.05); g.lineTo(cx+u*.08,cy+h*.08); g.lineTo(cx-u*.08,cy+h*.08); g.closePath(); g.fill();
  g.lineWidth=u*.035; [-1,1].forEach(function(s){ g.beginPath(); g.moveTo(cx+s*u*.11,cy-h*.04); g.lineTo(cx+s*u*.2,by); g.stroke();
    g.beginPath(); g.moveTo(cx+s*u*.05,cy+h*.08); g.lineTo(cx+s*u*.1,cy+h*.22); g.stroke(); }); }
/* food: the day's number with three macro arcs around it */
function food(g,w,h){ var cx=w/2,cy=h*.46,r=Math.min(w,h)*.33,lw=Math.min(w,h)*.02;
  ring(g,cx,cy,r,-2.2,-.2,lw); ring(g,cx,cy,r*.86,-.1,1.9,lw); ring(g,cx,cy,r*.72,2.0,4.0,lw);
  g.textAlign="center"; g.textBaseline="middle"; g.font="800 "+Math.round(r*1.25)+"px Changa, sans-serif"; g.fillText("٢٤٠٠",cx,cy); }
/* progress: a climbing weight line with its data points */
function body(g,w,h){ var x0=w*.12,x1=w*.88,y0=h*.62,y1=h*.28,n=7; g.lineWidth=h*.008; g.beginPath();
  for(var i=0;i<=n;i++){ var x=x0+(x1-x0)*i/n,y=y0+(y1-y0)*(i/n)+Math.sin(i*1.7)*h*.035; i?g.lineTo(x,y):g.moveTo(x,y);
    if(i) { /* dots drawn after */ } } g.stroke();
  for(var j=0;j<=n;j++){ var xx=x0+(x1-x0)*j/n,yy=y0+(y1-y0)*(j/n)+Math.sin(j*1.7)*h*.035; g.beginPath(); g.arc(xx,yy,h*.016,0,7); g.fill(); }
  g.fillRect(x0,h*.70,x1-x0,h*.004); }
/* chat: two bubbles */
function chat(g,w,h){ var u=Math.min(w,h);
  function bub(x,y,bw,bh,tail){ g.beginPath(); g.roundRect?g.roundRect(x,y,bw,bh,bh*.35):g.rect(x,y,bw,bh); g.lineWidth=u*.014; g.stroke();
    g.beginPath(); g.moveTo(x+tail*bw*.12,y+bh); g.lineTo(x+tail*bw*.12+(tail?-1:1)*bw*.06,y+bh+bh*.35); g.lineTo(x+tail*bw*.25,y+bh); g.stroke(); }
  bub(w*.14,h*.30,w*.5,h*.14,0); bub(w*.36,h*.52,w*.5,h*.14,1);
  g.fillRect(w*.2,h*.36,w*.3,h*.008); g.fillRect(w*.42,h*.58,w*.3,h*.008); }
/* habits: a streak chain of rings */
function habits(g,w,h){ var n=5,r=Math.min(w,h)*.06,x0=w*.2,x1=w*.8,cy=h*.46;
  for(var i=0;i<n;i++){ var x=x0+(x1-x0)*i/(n-1); ring(g,x,cy,r,0,7,Math.min(w,h)*.014); if(i<n-1){ g.fillRect(x+r,cy-h*.003,(x1-x0)/(n-1)-2*r,h*.006);} }
  g.beginPath(); g.arc(x1,cy,r*.5,0,7); g.fill(); }

/* supps: a capsule and a round tablet */
function supps(g,w,h){ var u=Math.min(w,h),cx=w/2,cy=h*.50; g.lineWidth=u*.016;
  g.save(); g.translate(cx-u*.1,cy-h*.03); g.rotate(-.5); g.beginPath(); g.roundRect?g.roundRect(-u*.2,-u*.07,u*.4,u*.14,u*.07):g.rect(-u*.2,-u*.07,u*.4,u*.14); g.stroke(); g.fillRect(-u*.004,-u*.07,u*.008,u*.14); g.restore();
  ring(g,cx+u*.2,cy+h*.1,u*.09,0,7,u*.016); g.fillRect(cx+u*.2-u*.09,cy+h*.1-u*.004,u*.18,u*.008); }
/* form: a camera frame with body points and angle arc */
function form(g,w,h){ var u=Math.min(w,h),cx=w/2,cy=h*.50,s=u*.34,L=u*.07; g.lineWidth=u*.014;
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(c){ var x=cx+c[0]*s,y=cy+c[1]*s*1.3; g.beginPath(); g.moveTo(x,y-c[1]*L); g.lineTo(x,y); g.lineTo(x-c[0]*L,y); g.stroke(); });
  var P=[[0,-.5],[0,-.15],[-.18,.1],[.18,.1],[-.12,.45],[.12,.45]]; g.lineWidth=u*.012;
  g.beginPath(); g.moveTo(cx,cy+P[0][1]*s*1.3); g.lineTo(cx,cy+P[1][1]*s*1.3); g.stroke();
  [[1,2],[1,3],[2,4],[3,5]].forEach(function(e){ g.beginPath(); g.moveTo(cx+P[e[0]][0]*s*2,cy+P[e[0]][1]*s*1.3); g.lineTo(cx+P[e[1]][0]*s*2,cy+P[e[1]][1]*s*1.3); g.stroke(); });
  P.forEach(function(p){ g.beginPath(); g.arc(cx+p[0]*s*2,cy+p[1]*s*1.3,u*.014,0,7); g.fill(); }); }
/* coach side: a radar sweep with client dots */
function coach(g,w,h){ var u=Math.min(w,h),cx=w/2,cy=h*.48,r=u*.34; ring(g,cx,cy,r,0,7,u*.012); ring(g,cx,cy,r*.62,0,7,u*.01); ring(g,cx,cy,r*.28,0,7,u*.01);
  g.lineWidth=u*.012; g.beginPath(); g.moveTo(cx,cy); g.lineTo(cx+r*Math.cos(-.8),cy+r*Math.sin(-.8)); g.stroke();
  [[.5,.3],[-.4,.5],[.2,-.6],[-.6,-.2],[.7,-.35]].forEach(function(p){ g.beginPath(); g.arc(cx+p[0]*r,cy+p[1]*r,u*.016,0,7); g.fill(); }); }

var MAP={home:["i-home",home],train:["i-train",train],food:["i-food",food],foods:["i-food",food],
  body:["i-body",body],ai:["i-chat",chat],chats:["i-chat",chat],habits:["i-habits",habits],supps:["i-supps",supps],form:["i-form",form],clients:["i-coach",coach],setup:["i-coach",coach]};
window.PFXI={ pick:function(tab){ return MAP[tab]||null; } };
})();
