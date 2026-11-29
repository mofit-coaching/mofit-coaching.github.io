/* ======================================================================
   MOFIT — "ابني تحولك" (build your transformation)
   A 3-question configurator that sits UNDER the price cards on the public
   prices tab (#prices). It never changes existing cards or their order:
   it appends one section after #plansBox.
   Prices are read from the same source as the cards (price_plans table,
   falling back to PLAN_DEFAULTS) — nothing is hard-coded here.
   ====================================================================== */
(function(){
  "use strict";
  if(window.__mofitConfigurator) return; window.__mofitConfigurator=1;

  var st=document.createElement("style"); st.textContent=`
  .cfg{margin-top:18px;border-radius:var(--r);padding:18px;background:linear-gradient(160deg,#0B1220,#162036 62%,#0B1220);color:#fff;box-shadow:0 24px 50px -22px rgba(11,18,32,.6);position:relative;overflow:hidden}
  .cfg:before{content:"";position:absolute;inset:-40% -20% auto auto;width:260px;height:260px;border-radius:50%;background:radial-gradient(circle,rgba(255,107,26,.35),transparent 65%);pointer-events:none}
  .cfg h3{font-size:1.05rem;margin:0;display:flex;align-items:center;gap:8px}
  .cfg .cfg-sub{color:#9FB0C6;font-size:.82rem;margin:6px 0 14px;line-height:1.6}
  .cfg-q{margin-top:14px}
  .cfg-q>label{display:block;font-size:.78rem;color:#93A4BA;margin-bottom:7px;font-weight:700}
  .cfg-opts{display:flex;gap:8px;flex-wrap:wrap}
  .cfg-o{border:1.5px solid rgba(255,255,255,.16);background:rgba(255,255,255,.04);color:#DCE6F5;border-radius:99px;padding:8px 15px;font-size:.84rem;font-weight:700;cursor:pointer;min-height:40px;transition:.18s}
  .cfg-o.on{border-color:var(--acc);background:rgba(255,107,26,.18);color:#fff;box-shadow:0 0 0 3px rgba(255,107,26,.12)}
  .cfg-res{margin-top:16px;border-top:1px solid rgba(255,255,255,.12);padding-top:14px}
  .cfg-tier{display:flex;align-items:center;justify-content:space-between;gap:10px}
  .cfg-tier b{font-size:.95rem}
  .cfg-tier span{font-size:.74rem;color:#FFC08A;background:rgba(255,107,26,.16);border:1px solid rgba(255,143,60,.4);border-radius:99px;padding:3px 10px}
  .cfg-price{display:flex;align-items:flex-end;gap:10px;margin-top:10px}
  .cfg-price b{font-family:var(--font-num);font-size:2.4rem;line-height:.9;letter-spacing:-.01em}
  .cfg-price small{color:#9FB0C6;font-size:.78rem;padding-bottom:5px}
  .cfg-old{color:#8FA0B6;text-decoration:line-through;font-size:.82rem}
  .cfg-pd{color:#9FB0C6;font-size:.78rem;margin-top:6px}
  .cfg-pd b{color:#fff}
  .cfg-bar{height:6px;border-radius:99px;background:rgba(255,255,255,.1);margin-top:14px;overflow:hidden}
  .cfg-bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,var(--acc),#FFB020);box-shadow:0 0 18px rgba(255,107,26,.7);transition:width .5s}
  .cfg-weeks{display:flex;justify-content:space-between;font-size:.68rem;color:#7E90A8;margin-top:6px}
  .cfg-cta{margin-top:14px;display:flex;align-items:center;justify-content:center;gap:8px;text-decoration:none;background:linear-gradient(180deg,#FF7A2A,#F25400);color:#160700;font-weight:800;border-radius:14px;padding:14px;box-shadow:0 16px 32px -14px rgba(255,90,0,.75)}
  .cfg-note{font-size:.7rem;color:#7E90A8;margin-top:10px;text-align:center}
  `; document.head.appendChild(st);

  var A={goal:"تضخيم", support:"s", months:6};

  function body(){
    return '<div class="cfg" id="cfgBox" dir="rtl">'
      +'<h3>🛠️ ابني تحولك</h3>'
      +'<p class="cfg-sub">جاوب على ٣ أسئلة، والسعر بيتحدد لوحده من باقات الكوتش — من غير ما تكلّم حد.</p>'
      +'<div class="cfg-q"><label>هدفك</label><div class="cfg-opts" data-k="goal">'
        +['تضخيم','تنشيف','قوة','صحة عامة'].map(function(g){return '<button type="button" class="cfg-o" data-v="'+g+'">'+g+'</button>';}).join("")
      +'</div></div>'
      +'<div class="cfg-q"><label>محتاج متابعة من الكوتش؟</label><div class="cfg-opts" data-k="support">'
        +'<button type="button" class="cfg-o" data-v="b">لأ، برنامج بس</button>'
        +'<button type="button" class="cfg-o" data-v="s">أسبوعية</button>'
        +'<button type="button" class="cfg-o" data-v="v">يومية VIP</button>'
      +'</div></div>'
      +'<div class="cfg-q"><label>مدة الالتزام</label><div class="cfg-opts" data-k="months"></div></div>'
      +'<div class="cfg-res" id="cfgRes"></div>'
      +'<div class="cfg-note">الأسعار نفس أسعار صفحة الباقات — بتتحدّث من لوحة الكوتش.</div>'
      +'</div>';
  }

  function pick(list){
    var want=null;
    if(A.support==="v") want=list.find(function(p){return p.tier==="v"&&+p.months===A.months;});
    if(A.support==="s") want=list.find(function(p){return p.tier==="s"&&+p.months===A.months;});
    if(A.support==="b") want=list.find(function(p){return p.tier==="b"&&+p.months===A.months;});
    if(!want) want=list.find(function(p){return +p.months===A.months&&planPrice(p);});
    if(!want) want=list.find(planPrice);
    return want;
  }

  function paint(list){
    var root=document.getElementById("cfgBox"); if(!root) return;
    root.querySelectorAll("[data-k]").forEach(function(g){
      var k=g.dataset.k;
      if(k==="months"){
        var ms=[...new Set(list.filter(planPrice).map(function(p){return +p.months;}))].sort(function(a,b){return a-b;});
        g.innerHTML=ms.map(function(m){return '<button type="button" class="cfg-o'+(+A.months===m?" on":"")+'" data-v="'+m+'">'+monthsAr(m)+'</button>';}).join("");
      }
      g.querySelectorAll(".cfg-o").forEach(function(b){
        var v=b.dataset.v, cur=A[k];
        b.classList.toggle("on", String(v)===String(cur));
        b.onclick=function(){ A[k]=(k==="months")?+v:v; paint(list); };
      });
    });
    var p=pick(list)||{};
    var res=document.getElementById("cfgRes");
    if(!p||!planPrice(p)){ res.innerHTML='<p class="cfg-sub" style="margin:0">مفيش باقة بالسعر ده دلوقتي — كلم الكوتش على واتساب.</p>'; return; }
    var t=planTier(p)||{}, months=(+p.months)+(+p.free_months||0), pm=(+p.price)/months, pd=pm/30;
    var save=p.old_price&&+p.old_price>+p.price?Math.round((1-(+p.price)/(+p.old_price))*100):0;
    var weeks=Math.round(months*4.33);
    res.innerHTML='<div class="cfg-tier"><b>'+esc(t.name||"باقة")+' · '+esc(planTitle(p))+'</b>'+(save?'<span>وفّر '+save+'%</span>':'')+'</div>'
      +'<div class="cfg-price"><b class="num">'+fmt(p.price)+'</b><small>'+esc(p.currency||"ج.م")+' إجمالي</small>'
      +(p.old_price?'<span class="cfg-old num">'+fmt(p.old_price)+'</span>':'')+'</div>'
      +'<div class="cfg-pd">يعني <b class="num">'+fmt(pm)+'</b> في الشهر · <b class="num">'+fmt(pd,1)+'</b> في اليوم</div>'
      +'<div class="cfg-bar"><i style="width:'+Math.min(100,Math.round(months/12*100))+'%"></i></div>'
      +'<div class="cfg-weeks"><span>الأسبوع 1</span><span>'+weeks+' أسبوع</span></div>'
      +'<a class="cfg-cta" href="'+esc(waLink(planMsg(p,""))) +'" target="_blank" rel="noopener">ابدأ الباقة دي على واتساب ←</a>';
  }

  async function mount(){
    var box=document.getElementById("plansBox"); if(!box) return;
    if(!document.getElementById("cfgBox")){
      var wrap=document.createElement("div"); wrap.innerHTML=body();
      box.appendChild(wrap.firstChild);
    }
    try{ paint(await loadPlans()); }catch(e){ paint(PLAN_DEFAULTS); }
  }

  var orig=window.drawPublicPlans;
  if(typeof orig==="function"){
    window.drawPublicPlans=async function(){ var r=await orig.apply(this,arguments); try{ await mount(); }catch(e){} return r; };
  }
  if(document.readyState!=="loading") setTimeout(function(){ if(!document.getElementById("plansPane")||!document.getElementById("plansPane").classList.contains("hidden")) mount(); },600);
})();
