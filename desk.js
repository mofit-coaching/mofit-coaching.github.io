/* ======================================================================
   COACH DESK (مكتب المدرب) — N1 triage board + N5 data audit.
   Additive module in the cockpit.js style: own coach-only tab, wraps
   tabs() and viewHome(), clients never see it. Nothing merged, preview.
   - N1: ranks every client by how much he needs the coach today, from
     real signals only (log gap, adherence, weight trend vs goal, unread
     chat, missing check-in), and gives one action per client.
   - N5: says how much of each client's week was actually logged before
     the coach changes anything, so no decision sits on half-empty logs.
   Data comes through DESK.collect() — one adapter, defensive field names,
   so it works whether rows come from coach_overview or raw tables.
   ====================================================================== */
ICON.desk='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/><path d="M7 11l2.5-2.5L12 11l2-3 2.5 3"/></svg>';

(function(){
  const css=`
  .dsk-wrap{padding-bottom:20px}
  .dsk-h{display:flex;align-items:flex-end;justify-content:space-between;margin:2px 0 10px}
  .dsk-h h2{margin:0;font-size:1.05rem}
  .dsk-h small{opacity:.7;font-size:.72rem;display:block;margin-top:2px}
  .dsk-seg{display:flex;gap:6px;margin:0 0 12px}
  .dsk-seg button{flex:1;border:1px solid var(--line,#e6e6e6);background:transparent;border-radius:12px;padding:8px 6px;font:inherit;font-size:.78rem;font-weight:700;cursor:pointer;opacity:.65}
  .dsk-seg button.on{opacity:1;border-color:var(--acc,#F97316);box-shadow:0 6px 16px -10px rgba(249,115,22,.7)}
  .dsk-card{background:var(--card,#fff);border:1px solid var(--line,#e6e6e6);border-radius:16px;padding:12px;margin-bottom:10px}
  .dsk-sum{display:flex;gap:8px;margin-bottom:12px}
  .dsk-sum div{flex:1;text-align:center;padding:10px 4px;border-radius:14px;border:1px solid var(--line,#e6e6e6)}
  .dsk-sum b{display:block;font-size:1.15rem}
  .dsk-sum small{font-size:.66rem;opacity:.65}
  .dsk-row{display:flex;gap:10px;align-items:flex-start;padding:10px 0;border-top:1px dashed var(--line,#eee)}
  .dsk-row:first-of-type{border-top:0}
  .dsk-rk{width:26px;height:26px;border-radius:9px;display:grid;place-items:center;font-weight:800;font-size:.75rem;flex:none}
  .dsk-r{background:#FDECEC;color:#C0392B}.dsk-a{background:#FFF3DC;color:#A9700F}.dsk-g{background:#E8F6EE;color:#1E7A4B}
  .dsk-n{font-weight:700;font-size:.85rem}
  .dsk-why{font-size:.72rem;opacity:.75;margin-top:2px;line-height:1.5}
  .dsk-act{display:flex;gap:6px;margin-top:6px;flex-wrap:wrap}
  .dsk-act button{border:1px solid var(--line,#e6e6e6);background:transparent;border-radius:999px;padding:5px 10px;font:inherit;font-size:.7rem;font-weight:700;cursor:pointer}
  .dsk-act button.p{background:var(--acc,#F97316);border-color:transparent;color:#fff}
  .dsk-bar{height:6px;border-radius:99px;background:var(--line,#eee);overflow:hidden;margin-top:6px}
  .dsk-bar i{display:block;height:100%;border-radius:99px}
  .dsk-note{font-size:.7rem;opacity:.65;line-height:1.5;margin-top:6px}
  `;
  const st=document.createElement("style"); st.id="dskCss"; st.textContent=css; document.head.appendChild(st);
})();

const DESK=(function(){
  const DAY=86400000;
  /* unknown date = null (never logged), never a fake 99 days. Real last activity from coach_overview wins. */
  const days=(t,c)=>{ if(!t&&c&&typeof S!=='undefined'){ const o=S.overview&&S.overview[c.id]; const la=o&&[o.last_set&&String(o.last_set).slice(0,10),o.last_habit,o.last_meal].filter(Boolean).sort().pop(); t=la||null; } if(!t) return null; const d=(Date.now()-new Date(t).getTime())/DAY; return isFinite(d)?Math.max(0,d):null; };
  /* one adapter: real rows in, plain numbers out. Missing fields = unknown, never invented. */
  function collect(){
    const C=(typeof S!=="undefined"&&(S.coachClients||S.clients))||[];
    return C.filter(c=>c.active!==false).map(c=>({
      id:c.id||c.user_id||c.email,
      name:c.name||c.full_name||c.email||"بدون اسم",
      goal:c.goal||c.target||"",
      logGap:days(c.last_log_at||c.lastLog||c.last_log,c),
      seen:days(c.last_seen_at||c.lastSeen||c.last_seen),
      adherence:num(c.adherence??c.adherence7??c.adherence_7)??((S.overview&&S.overview[c.id]&&S.overview[c.id].adherence7!=null)?+S.overview[c.id].adherence7*100:null),
      weightRate:num(c.weight_rate??c.rate),
      unread:num(c.unread??(typeof CHAT!=="undefined"&&CHAT.unread&&CHAT.unread[c.id])),
      checkin:days(c.last_checkin_at||c.checkin_at),
      logged:c.logged_meals_7??null, expected:c.expected_meals_7??null,
      weighed:num(c.weighed_share), // 0..1 share of logs entered by weight, not a guess
      raw:c
    }));
  }
  const num=(v)=>{ const n=Number(v); return isFinite(n)?n:null; };

  function score(c){
    let s=0; const why=[];
    if(c.logGap===null){ s+=40; why.push('لسه ما سجّلش أي حاجة'); }
    else if(c.logGap>=3){ s+=Math.min(40,18+c.logGap*4); why.push(`مفيش تسجيل من ${Math.round(c.logGap)} يوم`); }
    if(c.checkin!==null&&c.checkin>=7){ s+=18; why.push(`الـcheck-in واقف ${Math.round(c.checkin)} يوم`); }
    if(c.adherence!=null&&c.adherence<70){ s+=22; why.push(`التزام ${Math.round(c.adherence)}٪`); }
    if(c.weightRate!=null&&c.goal&&/تنشيف|خسارة|تخسيس/.test(c.goal)&&c.weightRate>-0.1){ s+=16; why.push("الوزن واقف والهدف نزول"); }
    if(c.unread>0){ s+=10; why.push(`${c.unread} رسالة مش مقروءة`); }
    if(!why.length) why.push("كله تمام — مفيش إشارة خطر");
    return {score:Math.min(99,Math.round(s)),why};
  }
  const bucket=(s)=> s>=60?"r":s>=30?"a":"g";
  const bname={r:"محتاجك النهارده",a:"تحت المراقبة",g:"تمام"};

  function triage(el){
    /* same buckets as الرادار (cockpit.js ckpRows) so both screens give the same counts */
    let RB=null; try{ if(typeof ckpRows==='function'){ RB={}; ckpRows().forEach(r=>{ RB[r.c.id]=r; }); } }catch(_){ RB=null; }
    const bmap={red:'r',yellow:'a',green:'g'};
    const list=collect().map(c=>{ const sc=score(c), r=RB&&RB[c.id];
      if(!r) return {...c,...sc};
      const b=bmap[r.bucket]||'g', why=r.a.length?r.a.slice(0,3).map(x=>x.text):['كله تمام — مفيش إشارة خطر'];
      return {...c,score:b==='r'?Math.max(60,sc.score):b==='a'?Math.min(59,Math.max(30,sc.score)):Math.min(29,sc.score),why}; }).sort((a,b)=>b.score-a.score);
    const red=list.filter(c=>bucket(c.score)==="r"), amb=list.filter(c=>bucket(c.score)==="a");
    const top=list.slice(0,4);
    el.innerHTML=`<div class="dsk-wrap">
      <div class="dsk-h"><div><h2>مين محتاجك النهارده</h2><small>${list.length} عميل · مرتبين بالإشارة مش بالاسم</small></div></div>
      <div class="dsk-sum">
        <div><b style="color:#C0392B">${red.length}</b><small>محتاجينك</small></div>
        <div><b style="color:#A9700F">${amb.length}</b><small>تحت المراقبة</small></div>
        <div><b style="color:#1E7A4B">${list.length-red.length-amb.length}</b><small>تمام</small></div>
      </div>
      <div class="dsk-card">${top.map((c,i)=>`<div class="dsk-row">
        <div class="dsk-rk dsk-${bucket(c.score)}">${i+1}</div>
        <div style="flex:1;min-width:0">
          <div class="dsk-n">${esc(c.name)} <span style="opacity:.55;font-weight:400;font-size:.72rem">${esc(bname[bucket(c.score)])}</span></div>
          <div class="dsk-why">${c.why.map(esc).join(" · ")}</div>
          <div class="dsk-act"><button class="p">ابعت رسالة</button><button>عدّل الخطة</button><button>اتصل</button></div>
        </div></div>`).join("")}
      </div>
      <div class="dsk-note">الترتيب بيتحسب من تسجيل الأكل، الالتزام، اتجاه الوزن مقابل الهدف، والرسايل. مفيش رقم مخترع.</div>
    </div>`;
  }

  function audit(el){
    const list=collect().map(c=>{
      const pct=(c.logged!=null&&c.expected)?Math.round(100*c.logged/c.expected):null;
      const quality=pct==null?"?":pct>=85?"ok":pct>=60?"mid":"bad";
      return {...c,pct,quality};
    }).sort((a,b)=>(a.pct??-1)-(b.pct??-1));
    const bad=list.filter(c=>c.quality==="bad"||c.quality==="?").length;
    const col={ok:"#1E7A4B",mid:"#A9700F",bad:"#C0392B","?":"#8A8A8A"};
    el.innerHTML=`<div class="dsk-wrap">
      <div class="dsk-h"><div><h2>قبل ما تغيّر أي حاجة</h2><small>جودة البيانات في آخر ٧ أيام</small></div></div>
      <div class="dsk-card" style="border-color:#C0392B33">
        <div style="font-weight:800;font-size:.9rem">${bad} عميل بياناتهم مش كفاية للتعديل</div>
        <div class="dsk-why">التعديل على أرقام ناقصة بيظلم العميل ويضيّع أسبوع. دوس على العميل تشوف الناقص بالظبط.</div>
      </div>
      ${list.map(c=>`<div class="dsk-card" style="padding:10px 12px">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <div class="dsk-n">${esc(c.name)}</div>
          <div style="font-weight:800;font-size:.8rem;color:${col[c.quality]}">${c.pct==null?"مفيش بيانات":c.pct+"٪"}</div>
        </div>
        <div class="dsk-bar"><i style="width:${c.pct||0}%;background:${col[c.quality]}"></i></div>
        <div class="dsk-note">${c.pct==null?"مفيش تسجيل خالص":`${c.logged} من ${c.expected} وجبة${c.weighed!=null?` · ${Math.round(c.weighed*100)}٪ منها بالوزن`:" · الباقي تقديري"}`}</div>
      </div>`).join("")}
      <div class="dsk-note">النسبة من وجبات الخطة × أيام الأسبوع. التقديري مش غلط، بس مش أساس قرار لوحده.</div>
    </div>`;
  }

  function render(el){
    const mode=(S.deskTab||"triage");
    const host=document.createElement("div");
    host.innerHTML=`<div class="dsk-seg"><button class="${mode==="triage"?"on":""}" data-m="triage">مين محتاجني</button><button class="${mode==="audit"?"on":""}" data-m="audit">جودة البيانات</button></div><div id="dskBody"></div>`;
    el.innerHTML=""; el.appendChild(host);
    (mode==="audit"?audit:triage)(host.querySelector("#dskBody"));
    host.querySelectorAll(".dsk-seg button").forEach(b=>b.onclick=()=>{ S.deskTab=b.dataset.m; render(el); });
  }
  return {collect,score,triage,audit,render};
})();

/* coach-only tab, right after الرادار */
(function(){ const _t=tabs;
  tabs=function(){ const t=_t();
    if(typeof S!=="undefined"&&S.me&&S.me.role==="coach"&&!S.client&&!t.some(x=>x[0]==="desk")){
      const i=t.findIndex(x=>x[0]==="cockpit"); t.splice(i>=0?i+1:Math.min(2,t.length),0,["desk","مكتب المدرب"]);
    }
    return t; };
})();
(function(){ const _v=viewHome;
  viewHome=async function(el){
    if(typeof S!=="undefined"&&S.me&&S.me.role==="coach"&&!S.client&&S.tab==="desk") return DESK.render(el);
    return _v.apply(this,arguments);
  };
})();
