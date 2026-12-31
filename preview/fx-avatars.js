/* MOFIT client avatars: two-letter Latin initials in a filled disc, wrapped by a thin arc that
   counts the subscription down - orange for the weeks still left, a dim track for the weeks used,
   and the number of weeks left on a small tag at the disc's corner. One treatment everywhere a
   client name appears up top (coach list, clients screen, inbox, chat, subscriptions, client home).
   Each client keeps the same colour every time - it comes from the person's own id, never from
   their position in a list - and every fill clears AA against white text (4.60:1 at worst). Latin
   capitals only: Arabic names are transliterated letter by letter, so "محمد علي" reads MA.
   A client with no plan on file shows the empty track and no number: the badge never invents a
   countdown. Display only, nothing is written. */
(function(){
  if(window.__fxAv||typeof window.initials!=="function") return; window.__fxAv=1;

  /* the site palette, taken dark enough that white initials clear AA on every one */
  const PAL=["#C25100","#6B58FF","#028377","#E60350","#046DF9","#913CB5","#098738","#B3261E"];

  /* Arabic letter -> Latin, for the first letter of a name word */
  const AR={"ا":"A","أ":"A","إ":"A","آ":"A","ٱ":"A","ب":"B","ت":"T","ث":"T","ج":"J","ح":"H","خ":"K",
    "د":"D","ذ":"D","ر":"R","ز":"Z","س":"S","ش":"S","ص":"S","ض":"D","ط":"T","ظ":"Z","ع":"A","غ":"G",
    "ف":"F","ق":"Q","ك":"K","ل":"L","م":"M","ن":"N","ه":"H","و":"W","ي":"Y","ى":"Y","ة":"H","ئ":"E",
    "ؤ":"O","ء":""};
  const DIAC=/[\u064B-\u0652\u0670\u0640]/g;

  function letter(w){                       /* first letter of a word, in Latin capitals */
    for(const ch of Array.from((w||"").replace(DIAC,""))){
      if(/[A-Za-z]/.test(ch)) return ch.toUpperCase();
      if(AR[ch]) return AR[ch];
    }
    return "";
  }
  function firstTwo(w){                     /* a single word -> its first two letters */
    let out="";
    for(const ch of Array.from((w||"").replace(DIAC,""))){
      if(/[A-Za-z]/.test(ch)) out+=ch.toUpperCase();
      else if(AR[ch]) out+=AR[ch];
      if(out.length>=2) break;
    }
    return out;
  }
  /* role labels are not names: a chat with the coach shows the coach, not "AL" */
  const LABEL={"الكوتش":"K","كوتش":"K","العميل":"C","عميل":"C","coach":"K","client":"C"};

  function makeInitials(p){
    const name=((p&&p.full_name)||"").trim();
    if(LABEL[name]) return LABEL[name];
    const mail=((p&&p.email)||"").trim();
    const words=(name||mail.split("@")[0]||"?").split(/[\s._\-]+/).filter(Boolean);
    let txt=words.length>=2 ? letter(words[0])+letter(words[1]) : firstTwo(words[0]);
    if(txt.length<2){                       /* last resort: the mailbox */
      const local=(mail.split("@")[0]||"").replace(/[^A-Za-z]/g,"").toUpperCase();
      txt=(txt+local+"?").slice(0,2);
    }
    return txt.slice(0,2);
  }

  /* ---- the plan, read off the client record; a lookup by id covers the partial objects
         (chat header, chat rows) that carry only a name and an id ---- */
  function planOf(p){
    let c=p||{};
    try{
      const list=(typeof S!=="undefined"&&S&&S.coachClients)||[];
      const hit=p&&p.id?list.find(x=>x&&x.id===p.id):null;
      if(hit) c=Object.assign({},p,hit);
    }catch(e){}
    let tot=0,cur=0;
    try{ if(typeof planWeeks==="function") tot=planWeeks(c)||0; }catch(e){}
    try{ if(typeof currentWeek==="function") cur=currentWeek(c)||0; }catch(e){}
    if(!tot && c.sub_start && c.sub_end){
      const a=new Date(c.sub_start), b=new Date(c.sub_end);
      if(!isNaN(a)&&!isNaN(b)){
        tot=Math.max(1,Math.round((b-a)/6048e5));
        cur=Math.min(tot,Math.max(0,Math.round((Date.now()-a)/6048e5)));
      }
    }
    if(!tot||!isFinite(tot)) return null;               /* no plan on file: empty track, no number */
    const left=Math.max(0,tot-cur);
    return {tot:tot,left:left,pct:Math.round(left/tot*1000)/10};
  }

  const CSS=`@property --fxp{syntax:"<percentage>";inherits:false;initial-value:0%}
.av{position:relative;background:transparent!important;background-image:none!important;box-shadow:none!important;border:0;border-radius:50%!important}
.av>.avr{position:absolute;inset:0;border-radius:50%;--fxp:var(--p,0%);
background:conic-gradient(from -90deg,#FF7A1A 0 var(--fxp),rgba(244,241,234,.17) var(--fxp) 100%);
-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 2px),#000 calc(100% - 2px));
mask:radial-gradient(farthest-side,transparent calc(100% - 2px),#000 calc(100% - 2px));
animation:fxArc 1s cubic-bezier(.3,.9,.2,1) both}
.av>.avi{position:absolute;inset:3px;border-radius:50%;display:grid;place-items:center;color:#fff;font-weight:800;letter-spacing:.02em;line-height:1;font-style:normal;background:var(--a1,#C25100);box-shadow:inset 0 1px 0 rgba(255,255,255,.14);overflow:hidden}
.av>.avi.two{font-size:.96em}
.av>.avi:not(.two){font-size:1.04em}
.av>.avn{position:absolute;right:-4px;bottom:-3px;min-width:15px;height:15px;padding:0 3px;border-radius:8px;background:#0A0D13;border:1px solid rgba(255,122,26,.55);color:#FF7A1A;font:800 9px/1 system-ui,sans-serif;font-variant-numeric:tabular-nums;display:grid;place-items:center;letter-spacing:.02em}
@keyframes fxArc{from{--fxp:0%}}
@keyframes fxAvIn{from{scale:.6;opacity:0}to{scale:1;opacity:1}}
.av>.avi{animation:fxAvIn .55s var(--spring,cubic-bezier(.34,1.56,.64,1)) both}
@media(prefers-reduced-motion:reduce){.av>.avi,.av>.avr{animation:none}}`;
  const st=document.createElement("style"); st.textContent=CSS; document.head.appendChild(st);

  function hash(s){ let h=2166136261; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); } return h>>>0; }

  window.initials=function(p){
    const txt=makeInitials(p);
    const col=PAL[hash(String((p&&(p.id||p.email))||txt))%PAL.length];
    const safe=typeof window.esc==="function"?window.esc(txt):txt.replace(/[&<>"']/g,"");
    const pl=planOf(p);
    const pct=pl?pl.pct:0;
    const tag=pl?`<i class="avn" title="باقي ${pl.left} أسبوع من الاشتراك">${pl.left}</i>`:"";
    return `<i class="avr" style="--p:${pct}%"></i><i class="avi${txt.length>1?" two":""}" style="--a1:${col}">${safe}</i>${tag}`;
  };
})();
